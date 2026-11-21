// import { Op, Transaction } from "sequelize";
// import Razorpay from "razorpay";
// import { createHmac, timingSafeEqual, randomUUID } from "crypto";
// import PaymentOrder from "../db/models/paymentOrder";
// import PaymentGatewayConfig from "../db/models/paymentGatewayConfig";
// import PaymentRefund from "../db/models/paymentRefund";
// import Customer from "../db/models/customer";
// import Card from "../db/models/card";
// import Location from "../db/models/location";
// import Package from "../db/models/package";
// import WalletTransaction from "../db/models/walletTransaction";
// import sequelize from "../db/models/sequelize";
// import { decryptSecret } from "../utils/crypto.util";
// import { BadRequestError, NotFoundError } from "../utils/errors/app.error";
// import expoPushService from "./expoPush.service";
// import { pickActiveCustomerCard } from "../utils/customerCard.util";

// const ORDER_EXPIRY_MINUTES = 15;
// // Razorpay rejects an expire_by under 15 minutes from now - this
// // buffer absorbs normal request latency so we never accidentally ask
// // for something Razorpay itself would reject as too soon.
// const GATEWAY_LINK_EXPIRY_MINUTES = ORDER_EXPIRY_MINUTES + 5;
// const MIN_RECHARGE_AMOUNT = 1000; // real business floor, in rupees
// const MAX_RECHARGE_AMOUNT = 50000; // real business ceiling, in rupees
// // How long we'll wait for Razorpay to respond before giving up and
// // marking the order failed, rather than leaving the customer staring
// // at a spinner indefinitely if Razorpay is slow or unreachable. The
// // order row already exists in "pending" status by this point, so a
// // timeout here is always safely recoverable - the customer just
// // retries (same clientOrderId) and reconciliation would also
// // eventually catch a genuinely-created-but-unconfirmed link.
// const GATEWAY_CALL_TIMEOUT_MS = 20_000;

// function withTimeout<T>(
//   promise: Promise<T>,
//   ms: number,
//   label: string,
// ): Promise<T> {
//   return Promise.race([
//     promise,
//     new Promise<T>((_, reject) =>
//       setTimeout(
//         () => reject(new Error(`${label} timed out after ${ms}ms`)),
//         ms,
//       ),
//     ),
//   ]);
// }

// function requireBaseUrl(): string {
//   const url = process.env.BACKEND_BASE_URL;
//   if (!url) {
//     // Fail LOUD, not with a broken "undefined/api/v1/..." URL silently
//     // handed to a paying customer. This is a deploy-config mistake,
//     // not a runtime/customer-facing condition - it should be caught
//     // in testing, never reach production traffic.
//     throw new Error(
//       "BACKEND_BASE_URL is not set - required to build Razorpay's callback_url",
//     );
//   }
//   return url.replace(/\/+$/, ""); // strip any trailing slash so URL-building below never double-slashes
// }

// // ════════════════════════════════════════════════════════════════
// // ORDER CREATION - the entry point for every "Recharge" tap in the app
// // ════════════════════════════════════════════════════════════════
// export async function createRechargeOrder(
//   tenantId: string,
//   phone: string,
//   customerId: string,
//   clientOrderId: string,
//   amount: number,
//   packageId?: string,
// ) {
//   // Ownership check - customerId must genuinely belong to the phone
//   // that's actually signed in (see authenticateCustomer.middleware.ts),
//   // never trusted from the request body alone. Stops one signed-in
//   // phone from recharging a card that isn't theirs by guessing a
//   // customerId.
//   const customer = await Customer.findOne({
//     where: { id: customerId, tenantId, phone },
//     include: [Card],
//   });
//   if (!customer) {
//     throw new NotFoundError("Profile not found");
//   }
//   // FIXED - this used to be `Cards?.[0]`. A customer can own several card
//   // rows (the old one stays behind as "lost" after a reissue), and
//   // `customer.Cards` has no guaranteed order - so the recharge could be
//   // attached to the LOST card (money credited to a dead card) or to a card
//   // other than the one the app is showing. Always the active card now - the
//   // same one the app displays (see pickDisplayCard in customerAuth.service).
//   const ownedCard = pickActiveCustomerCard<Card>((customer as any).Cards);
//   if (!ownedCard) {
//     throw new BadRequestError(
//       "This profile has no active card to recharge - please visit the counter",
//     );
//   }
//   const cardId = ownedCard.id;
//   const card = ownedCard;

//   // THE idempotency check. Runs before anything else - before
//   // touching Razorpay, before resolving a package - so a retried
//   // request is caught at the earliest possible point and returns
//   // whatever the FIRST attempt already produced, unchanged.
//   const existing = await PaymentOrder.findOne({
//     where: { tenantId, merchantOrderId: clientOrderId },
//   });
//   if (existing) {
//     // A terminal order (success/failed/cancelled/expired) is handed
//     // back as-is - the app is expected to generate a NEW
//     // clientOrderId for a genuinely fresh attempt, the same way a
//     // UUID is never reused for two different real-world events.
//     return existing;
//   }

//   let finalAmount = amount;
//   let bonusAmount = 0;
//   // Which branch this order is booked against (payment_orders.locationId,
//   // and from it the wallet transaction + online-payments report): always the
//   // branch of the card being credited - the same rule as a counter recharge
//   // (the sale belongs to the branch where the customer's card lives), for a
//   // free-form recharge and a package purchase alike.
//   const orderLocationId: string = card.issuedLocationId;
//   if (packageId) {
//     // The package's OWN stored basePrice/bonusValue are the real
//     // source of truth for what gets charged and credited - NEVER
//     // whatever `amount` the client sent. Closes a tampering path: a
//     // request can't claim a cheap package's ID while sending a
//     // different (higher) amount, or vice versa.
//     const pkg = await Package.findOne({
//       where: {
//         id: packageId,
//         tenantId,
//         type: { [Op.in]: ["recharge_bonus", "vip"] },
//         status: "active",
//         // NEW - a package the super admin hid from the customer app cannot be bought from it.
//         showInCustomerApp: true,
//         deletedAt: null,
//       },
//     });
//     if (!pkg) {
//       throw new NotFoundError("Package not found or no longer available");
//     }

//     // FIXED - this used to require `pkg.locationId === card.issuedLocationId`,
//     // but the app builds its package list from the customer's HOME branch
//     // (GET /customer-auth/branches/:homeBranchId/packages, where
//     // homeBranchId = customer.locationId). Those two used to drift apart
//     // after a card was reissued at another branch, so the app listed
//     // branch A's packages and this check looked for them in branch B, and
//     // every purchase failed with "Package not found".
//     //
//     // Reissue now moves the customer's home branch to the new card's branch
//     // (card.service.ts reissueCard), so for everyone going forward the two
//     // are the same. This check stays tolerant on purpose so a customer is
//     // never turned away over a stale screen: the package may belong to the
//     // customer's current home branch, OR to any branch one of THEIR OWN
//     // cards was ever issued at (an app that was left open across a reissue
//     // still shows the old branch's list; a customer reissued before the
//     // data fix is also covered). A package from a branch the customer has
//     // no connection with is still refused.
//     const customerBranchIds = new Set<string>([customer.locationId]);
//     for (const c of ((customer as any).Cards ?? []) as Card[]) {
//       if (c.issuedLocationId) customerBranchIds.add(c.issuedLocationId);
//     }
//     if (!customerBranchIds.has(pkg.locationId)) {
//       console.warn(
//         `[payment] package ${pkg.id} belongs to location ${pkg.locationId}, which is not one of customer ${customer.id}'s branches (home ${customer.locationId}; card ${card.id} issued at ${card.issuedLocationId})`,
//       );
//       throw new NotFoundError(
//         "This package isn't available for your profile - please refresh and try again",
//       );
//     }
//     finalAmount = Number(pkg.basePrice);
//     bonusAmount = Number(pkg.bonusValue);
//     // NOTE: the sale is booked to the branch of the card being credited
//     // (orderLocationId, set above) - the branch the customer currently
//     // belongs to - not to whichever branch's price list the package row
//     // came from. Prices are the same at every branch.
//   }

//   // The ₹1,000-₹50,000 policy floor/ceiling is for a FREE-FORM
//   // recharge only - a package's price was already a deliberate
//   // choice made when the package itself was created (a ₹1 test
//   // package, a promotional top-up, whatever a tenant configures), and
//   // isn't something this unrelated policy should second-guess. Same
//   // conditional exemption as initiateRechargeSchema's superRefine in
//   // payment.dto.ts - keep both in sync if this policy ever changes.
//   if (!packageId) {
//     if (finalAmount < MIN_RECHARGE_AMOUNT) {
//       throw new BadRequestError(
//         `Minimum recharge amount is ₹${MIN_RECHARGE_AMOUNT}`,
//       );
//     }
//     if (finalAmount > MAX_RECHARGE_AMOUNT) {
//       throw new BadRequestError(
//         `Maximum recharge amount is ₹${MAX_RECHARGE_AMOUNT}`,
//       );
//     }
//   }

//   // Exactly one active config row is expected per tenant - see
//   // tenantSettings.service.ts's setPaymentGatewayConfig, which
//   // deactivates EVERY other row for this tenant (any environment) the
//   // instant a new one is activated, specifically so this is always
//   // true. order: createdAt DESC is a defensive second layer on top of
//   // that, not a substitute for it - this is the ONE lookup in the
//   // whole codebase that decides which credentials a REAL customer's
//   // money actually goes through, so even if that invariant were ever
//   // violated again (a bug, a manual DB edit, a half-finished
//   // migration), this picks the most-recently-activated row rather
//   // than whatever order the database happens to return - "the one
//   // that was saved last" is the only sane default for money, and
//   // it's also what a person reading "which gateway is active" from
//   // the Settings page would expect.
//   const config = await PaymentGatewayConfig.findOne({
//     where: { tenantId, gateway: "razorpay", isActive: true },
//     order: [["createdAt", "DESC"]],
//   });
//   if (!config && process.env.PAYMENT_MOCK_MODE !== "true") {
//     throw new BadRequestError(
//       "Online recharge isn't set up for this branch yet - contact support.",
//     );
//   }

//   // The order is written to OUR database FIRST, in "pending" status,
//   // before Razorpay is ever contacted. This is what makes the whole
//   // flow recoverable: even if the call below fails outright (network
//   // down, Razorpay unreachable, timeout), there's already a real row
//   // a human or reconcilePendingOrders can look at and act on -
//   // nothing was silently lost, and nothing was charged without a
//   // matching row to explain it.
//   const order = await PaymentOrder.create({
//     tenantId,
//     customerId,
//     cardId,
//     packageId: packageId ?? null,
//     locationId: orderLocationId,
//     amount: finalAmount.toFixed(2),
//     bonusAmount: bonusAmount.toFixed(2),
//     status: "pending",
//     gateway: "razorpay",
//     environment: config?.environment ?? "sandbox",
//     merchantOrderId: clientOrderId,
//     expiresAt: new Date(Date.now() + ORDER_EXPIRY_MINUTES * 60 * 1000),
//   } as any);

//   try {
//     let checkoutUrl: string;

//     if (process.env.PAYMENT_MOCK_MODE === "true") {
//       // MOCK MODE - only active when PAYMENT_MOCK_MODE=true is
//       // explicitly set. Skips the real Razorpay call entirely and
//       // points straight at the in-app mock checkout page. Nothing
//       // else here, or in confirmPaymentSuccess, is mocked - flip the
//       // env var off and this goes back to calling Razorpay for real
//       // with zero other code changes.
//       checkoutUrl = `${requireBaseUrl()}/api/v1/payments/mock-checkout?merchantOrderId=${order.merchantOrderId}`;
//     } else {
//       checkoutUrl = await withTimeout(
//         callRazorpayCreatePaymentLink(config!, order, finalAmount, customer),
//         GATEWAY_CALL_TIMEOUT_MS,
//         "Razorpay payment link creation",
//       );
//     }

//     // Persisted, not just returned - THIS is what makes a retry with
//     // the same clientOrderId safe. Without this, the `if (existing)`
//     // branch above would hand back an order with no checkout link at
//     // all on the second attempt.
//     await order.update({ checkoutUrl });
//     return order;
//   } catch (err: any) {
//     // The order row survives even if the call above fails - marked
//     // failed here rather than left "pending" forever, so it doesn't
//     // sit around looking like an unresolved payment that nobody ever
//     // explained. The real error is logged server-side (with the
//     // order id for correlation) but never exposed to the customer -
//     // they just see "please try again".
//     console.error(
//       `[payment] Razorpay call failed for order ${order.id} (${order.merchantOrderId}):`,
//       err?.message ?? err,
//     );
//     await order.update({
//       status: "failed",
//       failureReason: "Gateway request failed",
//     });
//     throw new BadRequestError(
//       "Couldn't start the payment right now - please try again in a moment.",
//     );
//   }
// }

// // ════════════════════════════════════════════════════════════════
// // RAZORPAY - gateway calls. Kept as plain, NOT-exported functions
// // (only this file calls them) so every other function here stays
// // focused on OUR business logic, not Razorpay's API shape.
// // ════════════════════════════════════════════════════════════════

// function razorpayClient(config: PaymentGatewayConfig): Razorpay {
//   const keySecret = decryptSecret(config.clientSecretEncrypted);
//   return new Razorpay({ key_id: config.clientId, key_secret: keySecret });
// }

// // Returns a Razorpay PAYMENT LINK url (a fully hosted checkout page,
// // e.g. https://rzp.io/i/xxxxx) - deliberately NOT Razorpay's Orders
// // API + Checkout.js widget, which needs a webpage that loads their JS
// // SDK client-side. A Payment Link needs none of that: it's a plain
// // URL the app's WebView can just open and watch for a redirect on.
// async function callRazorpayCreatePaymentLink(
//   config: PaymentGatewayConfig,
//   order: PaymentOrder,
//   amount: number,
//   customer: Customer,
// ): Promise<string> {
//   const razorpay = razorpayClient(config);

//   // Razorpay amounts are in PAISE - this conversion happens ONLY
//   // here, at the point of calling Razorpay, nowhere else in the
//   // codebase.
//   const amountInPaise = Math.round(amount * 100);
//   const expireBy = Math.floor(
//     (Date.now() + GATEWAY_LINK_EXPIRY_MINUTES * 60_000) / 1000,
//   );

//   const link = await razorpay.paymentLink.create({
//     amount: amountInPaise,
//     currency: "INR",
//     description: "GameOn wallet recharge",
//     // reference_id is OUR idempotency key - this is what the webhook
//     // payload hands back so we know which of OUR orders a given
//     // Razorpay event belongs to.
//     reference_id: order.merchantOrderId,
//     expire_by: expireBy,
//     customer: {
//       name: customer.name || undefined,
//       contact: customer.phone,
//       email: customer.email || undefined,
//     },
//     // We already show our own in-app success/failure state - Razorpay's
//     // own SMS/email receipt would be redundant and confusing (it'd
//     // reference Razorpay's own branding before our webhook has even
//     // confirmed anything).
//     notify: { sms: false, email: false },
//     reminder_enable: false,
//     callback_url: `${requireBaseUrl()}/api/v1/payments/razorpay/redirect?merchantOrderId=${order.merchantOrderId}`,
//     callback_method: "get",
//   });

//   // Stored immediately - the ONE piece of gateway-side state that
//   // exists from the moment the link is created, before any payment
//   // happens. Lets reconcilePendingOrders ask Razorpay directly "what
//   // happened to plink_xxx" without needing anything else.
//   await order.update({ gatewayOrderId: link.id });

//   return link.short_url;
// }

// // Used by reconcilePendingOrders AND available for an on-demand check
// // elsewhere if ever needed. Razorpay's payment_link.fetch() returns
// // status: "created" | "paid" | "cancelled" | "expired" | "partially_paid".
// async function fetchRazorpayPaymentLinkStatus(
//   config: PaymentGatewayConfig,
//   gatewayOrderId: string,
// ) {
//   const razorpay = razorpayClient(config);
//   return razorpay.paymentLink.fetch(gatewayOrderId);
// }

// // Pulls the real Razorpay payment id off a PAID payment link's
// // response. One cast-to-any, documented right here: Razorpay's ACTUAL
// // API returns `payments` as an ARRAY (confirmed against their live
// // Payment Links docs - a link can be paid in more than one attempt,
// // e.g. a failed try followed by a successful one, so it's a list of
// // every attempt). The `razorpay` npm package's BUNDLED TypeScript
// // types disagree and declare it as a single nullable object instead
// // (RazorpayPaymentBaseRequestBody | null) - that's the package's own
// // type definition being wrong, not the real API. Exactly the same
// // kind of docs-vs-shipped-types mismatch already documented elsewhere
// // in this codebase for PhonePe's OrderStatusResponse. Isolated to
// // this one function so the `any` doesn't leak anywhere else - if a
// // future version of the `razorpay` package ever fixes its types, only
// // this one line needs to change.
// function extractPaidPaymentId(link: unknown): string {
//   const payments = (link as any)?.payments;
//   if (Array.isArray(payments)) {
//     return payments[0]?.payment_id ?? "";
//   }
//   // Defensive fallback, in case a future package version genuinely
//   // does switch this to a single object - never crashes either way.
//   return payments?.payment_id ?? "";
// }

// // Called from payment.controller.ts's razorpayWebhookHandler BEFORE
// // anything in the request body is trusted. Razorpay signs every
// // webhook with HMAC-SHA256 over the RAW request body (not the
// // parsed-then-reserialized JSON - re-serializing can reorder keys or
// // change whitespace, which would make a genuinely valid signature
// // fail to verify) using a secret that's SEPARATE from key_secret
// // (Dashboard -> Settings -> Webhooks). timingSafeEqual (not ===)
// // prevents a timing attack from guessing the correct signature one
// // byte at a time.
// export function verifyRazorpayWebhookSignature(
//   rawBody: Buffer,
//   signatureHeader: string | undefined,
//   webhookSecret: string,
// ): boolean {
//   if (!signatureHeader) return false;
//   const expected = createHmac("sha256", webhookSecret)
//     .update(rawBody)
//     .digest("hex");
//   const expectedBuf = Buffer.from(expected, "utf8");
//   const receivedBuf = Buffer.from(signatureHeader, "utf8");
//   // Different-length buffers would throw inside timingSafeEqual
//   // itself - checked first so a malformed header is just "invalid",
//   // never a crash that could take the whole webhook route down.
//   if (expectedBuf.length !== receivedBuf.length) return false;
//   return timingSafeEqual(expectedBuf, receivedBuf);
// }

// // NOT exported - private helper. Refunds against the original
// // PAYMENT id (order.gatewayTransactionId, set by confirmPaymentSuccess
// // once the payment actually succeeded) - NOT the payment link id.
// // Razorpay's refund API lives under /v1/payments/:id/refund
// // specifically; there's no "refund a payment link" endpoint.
// async function callRazorpayRefund(
//   config: PaymentGatewayConfig,
//   order: PaymentOrder,
//   refund: PaymentRefund,
//   amount: number,
// ): Promise<string> {
//   if (!order.gatewayTransactionId) {
//     throw new BadRequestError(
//       "This order has no recorded Razorpay payment id - can't refund it",
//     );
//   }
//   const razorpay = razorpayClient(config);
//   const amountInPaise = Math.round(amount * 100);

//   const result = await withTimeout(
//     razorpay.payments.refund(order.gatewayTransactionId, {
//       amount: amountInPaise,
//       speed: "normal",
//       notes: {
//         reason: refund.reason ?? "",
//         merchant_refund_id: refund.merchantRefundId,
//       },
//     }),
//     GATEWAY_CALL_TIMEOUT_MS,
//     "Razorpay refund",
//   );

//   return result.id;
// }

// // ════════════════════════════════════════════════════════════════
// // RECONCILIATION - the safety net. Called on a schedule (see
// // cron/scheduler.ts, every 5 minutes) across EVERY tenant, not just
// // one - sweeps every payment_orders row still "pending" past its
// // expiry and asks Razorpay directly what actually happened, closing
// // the gap for any webhook that was ever lost, delayed, or never sent
// // at all.
// // ════════════════════════════════════════════════════════════════
// export async function reconcilePendingOrders(): Promise<{
//   checked: number;
//   credited: number;
//   failed: number;
//   expired: number;
// }> {
//   const stalePending = await PaymentOrder.findAll({
//     where: { status: "pending", expiresAt: { [Op.lt]: new Date() } },
//   });

//   let credited = 0;
//   let failed = 0;
//   let expired = 0;

//   for (const order of stalePending) {
//     try {
//       if (!order.gatewayOrderId) continue; // the link was never actually created - nothing to check

//       const config = await PaymentGatewayConfig.findOne({
//         where: {
//           tenantId: order.tenantId,
//           gateway: "razorpay",
//           environment: order.environment,
//           isActive: true,
//         },
//       });
//       if (!config) continue; // nothing to check against - leave it pending, don't guess

//       const link = await fetchRazorpayPaymentLinkStatus(
//         config,
//         order.gatewayOrderId,
//       );

//       if (link.status === "paid") {
//         await confirmPaymentSuccess(
//           order.merchantOrderId,
//           extractPaidPaymentId(link),
//           link as any,
//         );
//         credited++;
//       } else if (link.status === "cancelled" || link.status === "expired") {
//         await markPaymentFailed(
//           order.merchantOrderId,
//           link.status,
//           link as any,
//         );
//         failed++;
//       } else {
//         await order.update({ status: "expired" });
//         expired++;
//       }
//     } catch (err: any) {
//       // ONE stuck order (e.g. a transient Razorpay API error for just
//       // that call) must never stop the whole sweep - every other
//       // pending order still gets checked. Logged with the order id so
//       // it's traceable; this order simply stays "pending" and gets
//       // tried again on the next scheduled run.
//       console.error(
//         `[payment reconciliation] failed to reconcile order ${order.id}:`,
//         err?.message ?? err,
//       );
//     }
//   }

//   return { checked: stalePending.length, credited, failed, expired };
// }

// // Finds the live card that replaced `dead` (or, failing that, the customer's
// // current active card), for a payment that lands after the card it was
// // created against has been reissued. Follows the reissue chain first
// // (cards.previous_card_id points from each replacement to the card it
// // replaced), then falls back to "the customer's newest active card".
// // Runs inside the caller's transaction and locks the card it returns.
// async function findReplacementCard(
//   tenantId: string,
//   customerId: string,
//   dead: Card | null,
//   t: Transaction,
// ): Promise<Card | null> {
//   let cursor: Card | null = dead;
//   for (let hops = 0; cursor && hops < 10; hops++) {
//     const next: Card | null = await Card.findOne({
//       where: { tenantId, previousCardId: cursor.id },
//       transaction: t,
//     });
//     if (!next) break;
//     if (next.status === "active" && next.cardType === "customer") {
//       return Card.findOne({
//         where: { id: next.id },
//         lock: t.LOCK.UPDATE,
//         transaction: t,
//       });
//     }
//     cursor = next;
//   }
//   const customerCards = await Card.findAll({
//     where: { tenantId, customerId },
//     transaction: t,
//   });
//   const picked = pickActiveCustomerCard<Card>(customerCards);
//   if (!picked) return null;
//   return Card.findOne({
//     where: { id: picked.id },
//     lock: t.LOCK.UPDATE,
//     transaction: t,
//   });
// }

// // ════════════════════════════════════════════════════════════════
// // THE ONLY PLACE A WALLET IS EVER CREDITED FROM AN ONLINE RECHARGE.
// // Called from either the (verified) webhook handler or
// // reconcilePendingOrders above - never from anything the client/app
// // reports directly.
// // ════════════════════════════════════════════════════════════════
// export async function confirmPaymentSuccess(
//   merchantOrderId: string,
//   gatewayTransactionId: string,
//   rawWebhookPayload: object,
// ) {
//   const result = await sequelize.transaction(async (t: Transaction) => {
//     const order = await PaymentOrder.findOne({
//       where: { merchantOrderId },
//       lock: t.LOCK.UPDATE,
//       transaction: t,
//     });
//     if (!order) {
//       // Don't throw - an unknown order id in a webhook is logged, not
//       // fatal. Throwing would make Razorpay retry indefinitely for an
//       // order that will never exist (e.g. a webhook replayed long
//       // after a dev/test cleanup wiped the row).
//       console.error(
//         `[payment] confirmPaymentSuccess: unknown merchantOrderId ${merchantOrderId}`,
//       );
//       return { order: null, notifyCustomer: null, notifyAmount: 0 };
//     }

//     // THE idempotency guard for crediting - protects against a
//     // webhook firing more than once for the same payment, AND against
//     // the webhook and reconcilePendingOrders both trying to credit
//     // the same order if they ever run close together (safe because
//     // this whole function body runs under the row lock acquired
//     // above - a second caller blocks here until the first commits,
//     // then sees walletTransactionId already set and does nothing).
//     if (order.walletTransactionId) {
//       return { order, notifyCustomer: null, notifyAmount: 0 };
//     }

//     // The card is locked for the whole credit (same as every counter
//     // recharge/spend) so a spend at a machine can't interleave with this
//     // read-modify-write of the balance.
//     let card = await Card.findOne({
//       where: { id: order.cardId },
//       lock: t.LOCK.UPDATE,
//       transaction: t,
//     });

//     // FIXED - the card an order was created against can stop being the
//     // customer's live card before the payment lands: the customer opens a
//     // payment link, loses the card, gets it reissued at the counter, THEN
//     // pays (a Razorpay link stays payable for hours). The old code credited
//     // `order.cardId` blindly, so the money went onto the dead "lost" card
//     // (balances zeroed, nobody looks at it) while the customer's real card
//     // stayed empty. Follow the reissue to the card that replaced it.
//     if (!card || card.status !== "active") {
//       const replacement = await findReplacementCard(
//         order.tenantId,
//         order.customerId,
//         card,
//         t,
//       );
//       if (replacement) {
//         console.warn(
//           `[payment] order ${order.id}: card ${order.cardId} is ${card ? card.status : "missing"} - crediting the customer's current card ${replacement.id} instead`,
//         );
//         card = replacement;
//       } else if (!card) {
//         console.error(
//           `[payment] confirmPaymentSuccess: card not found for order ${order.id}`,
//         );
//         return { order: null, notifyCustomer: null, notifyAmount: 0 };
//       } else {
//         // No live card at all (e.g. a lost card that was never replaced).
//         // The money is already taken, so it is still credited to the card
//         // on the order - never dropped - and shouted about so staff can
//         // sort it out.
//         console.error(
//           `[payment] order ${order.id}: card ${card.id} is ${card.status} and the customer has no active card - crediting it anyway, needs staff attention`,
//         );
//       }
//     }
//     // Where this credit is booked. Normally identical to the order's own
//     // values; they differ only when the order was redirected above.
//     const creditCardId = card.id;
//     const creditLocationId =
//       card.id === order.cardId
//         ? (order.locationId ?? card.issuedLocationId)
//         : card.issuedLocationId;

//     const newMainBalance = (
//       Number(card.mainBalance) + Number(order.amount)
//     ).toFixed(2);
//     const newBonusBalance = (
//       Number(card.bonusBalance) + Number(order.bonusAmount)
//     ).toFixed(2);

//     const walletTransaction = await WalletTransaction.create(
//       {
//         tenantId: order.tenantId,
//         cardId: creditCardId,
//         locationId: creditLocationId,
//         cashierId: null, // online recharge - no cashier involved
//         type: "recharge",
//         amountMain: order.amount,
//         amountBonus: order.bonusAmount,
//         amountTickets: 0,
//         discountPct: "0.00",
//         finalAmount: order.amount,
//         // Kept as a plain "UPI" tag for the existing CASH/CARD/UPI/MIXED
//         // enum (see wallet_transaction's payment_mode column) - every
//         // online Razorpay payment (card, UPI, netbanking, wallet) is
//         // reported under this one bucket deliberately, since none of
//         // them are a cashier-collected CASH or in-person CARD-swipe
//         // tender; the raw webhook_payload on the order itself still
//         // carries Razorpay's own exact method for anyone who needs it.
//         paymentMode: "UPI",
//         packageId: null,
//         referenceId: order.merchantOrderId,
//         balanceAfterMain: newMainBalance,
//         balanceAfterBonus: newBonusBalance,
//         balanceAfterTickets: card.ticketBalance,
//       } as any,
//       { transaction: t },
//     );

//     const newExpireDate = new Date();
//     newExpireDate.setFullYear(newExpireDate.getFullYear() + 1);

//     await card.update(
//       {
//         mainBalance: newMainBalance,
//         bonusBalance: newBonusBalance,
//         expireDate: newExpireDate.toISOString().slice(0, 10),
//       },
//       { transaction: t },
//     );

//     await order.update(
//       {
//         status: "success",
//         gatewayTransactionId,
//         webhookPayload: rawWebhookPayload,
//         walletTransactionId: walletTransaction.id,
//         // Re-pointed to the card that was really credited, so a later
//         // refund claws the money back from THAT card (see initiateRefund).
//         cardId: creditCardId,
//         locationId: creditLocationId,
//       },
//       { transaction: t },
//     );

//     // VIP re-evaluation - same rule card.service.ts's cashier-initiated
//     // recharge path already applies (that method is private to that
//     // class, so duplicated here rather than imported - if that rule
//     // ever changes, both places need updating together).
//     const location = await Location.findOne({
//       where: {
//         id: creditLocationId,
//         tenantId: order.tenantId,
//       },
//       transaction: t,
//     });
//     const vipThreshold = Number(location?.vipThreshold ?? 10000);
//     const shouldBeVip = Number(order.amount) >= vipThreshold;
//     const customer = await Customer.findOne({
//       where: { id: order.customerId, tenantId: order.tenantId },
//       transaction: t,
//       // NEW - lock the row so a simultaneous superadmin VIP change is not overwritten.
//       lock: t.LOCK.UPDATE,
//     });
//     // NEW - a superadmin override ('on' / 'off') is never touched by the automatic rule.
//     if (
//       customer &&
//       (customer.vipMode ?? "auto") === "auto" &&
//       customer.isVip !== shouldBeVip
//     ) {
//       await customer.update({ isVip: shouldBeVip }, { transaction: t });
//     }

//     return {
//       order,
//       notifyCustomer: customer,
//       notifyAmount: Number(order.amount) + Number(order.bonusAmount),
//     };
//   });

//   const { order, notifyCustomer, notifyAmount } = result;

//   // Push notification, only AFTER the transaction has committed -
//   // never inside it, since a push isn't a database operation and a
//   // failed send should never roll back a real, successful recharge.
//   // Wrapped in its own try/catch too - expoPushService being down
//   // must never make this function (which the webhook/reconciliation
//   // path depends on returning cleanly) throw.
//   if (notifyCustomer?.pushToken && order) {
//     try {
//       await expoPushService.send({
//         to: notifyCustomer.pushToken,
//         title: "Recharge successful! 🎉",
//         body: `₹${notifyAmount.toFixed(0)} has been added to your GameOn wallet.`,
//         data: { type: "recharge_success", orderId: order.id },
//       });
//     } catch (err) {
//       console.error(
//         `[payment] push notification failed for order ${order.id}:`,
//         err,
//       );
//     }
//   }

//   return order;
// }

// // For the redirect page, and for a genuine gateway-confirmed failure
// // (webhook event, or reconciliation finding a cancelled/expired
// // link). Only touches orders still "pending" - a webhook/reconcile
// // pass that arrives after an order has already been resolved another
// // way (e.g. reconciliation beat a slightly-delayed webhook to it)
// // does nothing rather than overwriting a real outcome.
// export async function markPaymentFailed(
//   merchantOrderId: string,
//   reason: string,
//   rawWebhookPayload: object,
// ) {
//   const order = await PaymentOrder.findOne({ where: { merchantOrderId } });
//   if (!order || order.status !== "pending") return order;
//   await order.update({
//     status: "failed",
//     failureReason: reason,
//     webhookPayload: rawWebhookPayload,
//   });

//   const customer = await Customer.findOne({ where: { id: order.customerId } });
//   if (customer?.pushToken) {
//     try {
//       await expoPushService.send({
//         to: customer.pushToken,
//         title: "Recharge didn't go through",
//         body: "Your payment wasn't successful - no amount was deducted. Please try again.",
//         data: { type: "recharge_failed", orderId: order.id },
//       });
//     } catch (err) {
//       console.error(
//         `[payment] push notification failed for order ${order.id}:`,
//         err,
//       );
//     }
//   }

//   return order;
// }

// export async function getOrderStatus(merchantOrderId: string) {
//   return PaymentOrder.findOne({ where: { merchantOrderId } });
// }

// // Customer-facing status check - used right after the WebView closes,
// // so the app can tell the difference between success, failure, and
// // still-pending instead of assuming success the moment checkout ends.
// // Ownership-verified the same way createRechargeOrder is.
// export async function getOrderStatusForCustomer(
//   tenantId: string,
//   phone: string,
//   customerId: string,
//   merchantOrderId: string,
// ) {
//   const customer = await Customer.findOne({
//     where: { id: customerId, tenantId, phone },
//   });
//   if (!customer) {
//     throw new NotFoundError("Profile not found");
//   }
//   const order = await PaymentOrder.findOne({
//     where: { merchantOrderId, tenantId, customerId },
//   });
//   if (!order) {
//     throw new NotFoundError("Order not found");
//   }
//   return order;
// }

// // ════════════════════════════════════════════════════════════════
// // REFUNDS
// // ════════════════════════════════════════════════════════════════
// // NEW - the "before you type an amount" check. Staff opening the
// // refund modal sees this FIRST, so a refund that would exceed what's
// // actually still sitting in the customer's wallet is a visible,
// // informed choice at the moment it's made - not a surprise shortfall
// // discovered only after Razorpay has already been asked to send real
// // money to the customer's bank (which initiateRefund below cannot
// // undo once it's succeeded). Read-only - takes no lock, changes
// // nothing; the real clawback math in initiateRefund is deliberately
// // NOT duplicated here beyond what's needed to preview it, so there
// // is exactly one place (initiateRefund) that actually commits money
// // movement.
// export async function getRefundPreview(
//   tenantId: string,
//   paymentOrderId: string,
// ) {
//   const order = await PaymentOrder.findOne({
//     where: { id: paymentOrderId, tenantId },
//     include: [
//       { model: Customer, attributes: ["id", "name", "phone"] },
//       { model: Card, attributes: ["id", "mainBalance", "bonusBalance"] },
//     ],
//   });
//   if (!order) {
//     throw new NotFoundError("Payment order not found");
//   }
//   if (order.status !== "success") {
//     throw new BadRequestError(
//       "Can only refund a successfully completed payment",
//     );
//   }

//   // Same "how much is left to refund via Razorpay" math as
//   // initiateRefund's own check - shown here too so staff see BOTH
//   // ceilings (what Razorpay will still allow, and what the wallet can
//   // actually give back) before typing a number, not just one of them.
//   const priorRefunds = await PaymentRefund.findAll({
//     where: { paymentOrderId, status: { [Op.in]: ["success", "pending"] } },
//   });
//   const alreadyRefunded = priorRefunds.reduce(
//     (sum, r) => sum + Number(r.amount),
//     0,
//   );
//   const remainingRefundable = Number(
//     (Number(order.amount) - alreadyRefunded).toFixed(2),
//   );

//   const card = (order as any).Card;

//   return {
//     orderAmount: Number(order.amount),
//     orderBonusAmount: Number(order.bonusAmount),
//     alreadyRefunded: Number(alreadyRefunded.toFixed(2)),
//     remainingRefundable,
//     customerName: (order as any).Customer?.name ?? null,
//     // null (not 0) when the card itself is gone - the frontend needs
//     // to tell "card deleted, nothing recoverable" apart from
//     // "card exists with a genuine ₹0 balance", which a 0 could not
//     // distinguish on its own.
//     cardMainBalance: card ? Number(card.mainBalance) : null,
//     cardBonusBalance: card ? Number(card.bonusBalance) : null,
//   };
// }

// export async function initiateRefund(
//   tenantId: string,
//   paymentOrderId: string,
//   amount: number,
//   reason: string,
//   initiatedBy: string | null,
// ) {
//   if (amount <= 0) {
//     throw new BadRequestError("Refund amount must be greater than 0");
//   }

//   // Row-locked for the ENTIRE validation + creation, not just the
//   // final write - without this, two concurrent refund requests for
//   // the same order could both read "₹0 refunded so far" and both
//   // succeed, together refunding more than the customer ever paid.
//   const refund = await sequelize.transaction(async (t: Transaction) => {
//     const order = await PaymentOrder.findOne({
//       where: { id: paymentOrderId, tenantId },
//       lock: t.LOCK.UPDATE,
//       transaction: t,
//     });
//     if (!order) {
//       throw new NotFoundError("Payment order not found");
//     }
//     if (order.status !== "success") {
//       throw new BadRequestError(
//         "Can only refund a successfully completed payment",
//       );
//     }

//     // Sums every PRIOR successful/pending refund against this SAME
//     // order - a single refund amount under the original payment isn't
//     // enough to check on its own if earlier partial refunds already
//     // ate into it. "pending" is included deliberately: a refund
//     // that's still in flight could still succeed, so it must count
//     // against the remaining refundable balance too, not just
//     // already-confirmed ones.
//     const priorRefunds = await PaymentRefund.findAll({
//       where: { paymentOrderId, status: { [Op.in]: ["success", "pending"] } },
//       transaction: t,
//     });
//     const alreadyRefunded = priorRefunds.reduce(
//       (sum, r) => sum + Number(r.amount),
//       0,
//     );
//     const remaining = Number(order.amount) - alreadyRefunded;

//     if (amount > remaining) {
//       throw new BadRequestError(
//         `Only ₹${remaining.toFixed(2)} is left refundable on this payment (₹${alreadyRefunded.toFixed(2)} already refunded of ₹${order.amount}).`,
//       );
//     }

//     const merchantRefundId = randomUUID();
//     const created = await PaymentRefund.create(
//       {
//         tenantId,
//         paymentOrderId,
//         merchantRefundId,
//         amount: amount.toFixed(2),
//         reason,
//         status: "pending",
//         initiatedBy,
//       },
//       { transaction: t },
//     );

//     return created;
//   });

//   // The actual gateway call happens OUTSIDE the row lock - a slow
//   // Razorpay API call must never hold a database lock on the order
//   // row for its whole duration (which would block the order's own
//   // webhook/reconciliation from reaching it in the meantime).
//   const order = await PaymentOrder.findOne({
//     where: { id: paymentOrderId, tenantId },
//   });
//   if (!order) {
//     // Vanishingly unlikely (the row was just read inside the
//     // transaction above) but guarded anyway rather than assuming.
//     await refund.update({ status: "failed" });
//     throw new NotFoundError("Payment order not found");
//   }

//   const config = await PaymentGatewayConfig.findOne({
//     where: {
//       tenantId,
//       gateway: "razorpay",
//       environment: order.environment,
//       isActive: true,
//     },
//   });
//   if (!config) {
//     await refund.update({ status: "failed" });
//     throw new BadRequestError(
//       "No active Razorpay config found to process this refund",
//     );
//   }

//   try {
//     const gatewayRefundId = await callRazorpayRefund(
//       config,
//       order,
//       refund,
//       amount,
//     );
//     await refund.update({ status: "success", gatewayRefundId });
//   } catch (err: any) {
//     console.error(`[payment] refund ${refund.id} failed:`, err?.message ?? err);
//     await refund.update({ status: "failed" });
//     throw new BadRequestError(
//       "The refund couldn't be processed right now - please try again, or check Razorpay's dashboard if this keeps happening.",
//     );
//   }

//   // NEW - claws back the matching amount from the card's WALLET too.
//   // Without this, issuing a Razorpay refund sent the customer's money
//   // back to their bank while leaving the exact same amount still
//   // sitting in their GameOn wallet - a real double-benefit bug, not a
//   // cosmetic one. Only reached once the Razorpay refund has already
//   // succeeded above - never claw back a wallet balance for a refund
//   // that didn't actually go through.
//   //
//   // Proportional to how much of the ORIGINAL recharge this refund
//   // covers - a full refund (amount === order.amount) claws back the
//   // bonus that came with it too (the bonus was only ever earned
//   // because of this recharge), a partial refund claws back that same
//   // fraction of the bonus. order.amount is guaranteed > 0 here
//   // (enforced back when the order itself was created).
//   const refundFraction = amount / Number(order.amount);
//   const bonusToClaw = Number(
//     (Number(order.bonusAmount) * refundFraction).toFixed(2),
//   );
//   const mainToClaw = amount;

//   const walletResult = await sequelize.transaction(async (t: Transaction) => {
//     const card = await Card.findOne({
//       where: { id: order.cardId },
//       lock: t.LOCK.UPDATE,
//       transaction: t,
//     });
//     if (!card) {
//       // The card itself is gone (decommissioned, etc.) - the
//       // Razorpay-side refund already succeeded and must not be
//       // undone over this; there's just nothing left here to deduct
//       // from. Surfaced to the caller as a full shortfall so staff
//       // see it needs manual attention.
//       return { deductedMain: 0, deductedBonus: 0 };
//     }

//     // Deducts whatever is ACTUALLY available, which may be less than
//     // the full clawback target if the customer already spent some or
//     // all of it at a game machine before this refund was issued -
//     // that's an expected, normal case (not an error), surfaced to
//     // the caller as a shortfall rather than silently under- or
//     // over-drawing the wallet.
//     const availableMain = Number(card.mainBalance);
//     const availableBonus = Number(card.bonusBalance);
//     const deductedMain = Math.min(mainToClaw, availableMain);
//     const deductedBonus = Math.min(bonusToClaw, availableBonus);

//     if (deductedMain > 0 || deductedBonus > 0) {
//       const newMain = (availableMain - deductedMain).toFixed(2);
//       const newBonus = (availableBonus - deductedBonus).toFixed(2);

//       await card.update(
//         { mainBalance: newMain, bonusBalance: newBonus },
//         { transaction: t },
//       );

//       await WalletTransaction.create(
//         {
//           tenantId,
//           cardId: order.cardId,
//           locationId: order.locationId ?? card.issuedLocationId,
//           cashierId: initiatedBy,
//           type: "refund",
//           amountMain: deductedMain.toFixed(2),
//           amountBonus: deductedBonus.toFixed(2),
//           amountTickets: 0,
//           discountPct: "0.00",
//           finalAmount: (deductedMain + deductedBonus).toFixed(2),
//           paymentMode: null,
//           packageId: null,
//           referenceId: refund.merchantRefundId,
//           balanceAfterMain: newMain,
//           balanceAfterBonus: newBonus,
//           balanceAfterTickets: card.ticketBalance,
//         } as any,
//         { transaction: t },
//       );
//     }

//     return { deductedMain, deductedBonus };
//   });

//   const shortfallMain = Number(
//     (mainToClaw - walletResult.deductedMain).toFixed(2),
//   );
//   const shortfallBonus = Number(
//     (bonusToClaw - walletResult.deductedBonus).toFixed(2),
//   );

//   if (shortfallMain > 0 || shortfallBonus > 0) {
//     console.warn(
//       `[payment] refund ${refund.id}: wallet clawback incomplete - customer already used ₹${shortfallMain + shortfallBonus} of this recharge. Razorpay refund still succeeded.`,
//     );
//   }

//   return {
//     ...refund.toJSON(),
//     walletDeduction: {
//       attempted: Number((mainToClaw + bonusToClaw).toFixed(2)),
//       deducted: Number(
//         (walletResult.deductedMain + walletResult.deductedBonus).toFixed(2),
//       ),
//       shortfall: Number((shortfallMain + shortfallBonus).toFixed(2)),
//     },
//   };
// }

// // ════════════════════════════════════════════════════════════════
// // REPORTING - "which branch's online recharges succeeded/failed/are
// // still pending" (payment_orders.locationId is set from the card's
// // own issuedLocationId at order-creation time in createRechargeOrder
// // above, so every order is already branch-attributed with no extra
// // work needed here).
// // ════════════════════════════════════════════════════════════════
// interface OnlinePaymentsReportFilters {
//   locationId?: string;
//   status?: "pending" | "success" | "failed" | "cancelled" | "expired";
//   startDate?: string; // YYYY-MM-DD
//   endDate?: string; // YYYY-MM-DD
//   page?: number;
//   pageSize?: number;
// }

// export async function getOnlinePaymentsReport(
//   tenantId: string,
//   // Which locations this caller may see - a location_admin/cashier's
//   // own branch list (req.user.locationIds), or null for
//   // tenant_super_admin, who may see every branch (optionally narrowed
//   // by filters.locationId below).
//   allowedLocationIds: string[] | null,
//   filters: OnlinePaymentsReportFilters,
// ) {
//   const where: any = { tenantId };

//   if (allowedLocationIds) {
//     if (allowedLocationIds.length === 0) {
//       // A role with genuinely no assigned branches sees nothing,
//       // rather than this silently falling through to "no location
//       // filter at all" and showing every branch's payments.
//       return emptyReport();
//     }
//     where.locationId = { [Op.in]: allowedLocationIds };
//   }
//   // tenant_super_admin may further narrow to one specific branch.
//   if (filters.locationId) {
//     where.locationId = filters.locationId;
//   }
//   if (filters.status) {
//     where.status = filters.status;
//   }
//   if (filters.startDate || filters.endDate) {
//     where.createdAt = {};
//     if (filters.startDate)
//       where.createdAt[Op.gte] = new Date(`${filters.startDate}T00:00:00`);
//     if (filters.endDate)
//       where.createdAt[Op.lte] = new Date(`${filters.endDate}T23:59:59`);
//   }

//   const page = filters.page && filters.page > 0 ? filters.page : 1;
//   const pageSize =
//     filters.pageSize && filters.pageSize > 0 ? filters.pageSize : 25;

//   const { rows, count } = await PaymentOrder.findAndCountAll({
//     where,
//     include: [
//       { model: Customer, attributes: ["id", "name", "phone"] },
//       { model: Card, attributes: ["id", "rfidUid"] },
//       { model: Location, attributes: ["id", "name"] },
//     ],
//     order: [["createdAt", "DESC"]],
//     limit: pageSize,
//     offset: (page - 1) * pageSize,
//   });

//   // Status counts - computed over the SAME where clause (location/date
//   // scoped) but WITHOUT the status filter itself, so the summary
//   // always shows the full breakdown for the selected branch/date range
//   // regardless of which single status the list itself is currently
//   // filtered to.
//   const summaryWhere = { ...where };
//   delete summaryWhere.status;
//   const statusCounts = await PaymentOrder.findAll({
//     where: summaryWhere,
//     attributes: [
//       "status",
//       [sequelize.fn("COUNT", sequelize.col("id")), "count"],
//       [sequelize.fn("SUM", sequelize.col("amount")), "totalAmount"],
//     ],
//     group: ["status"],
//     raw: true,
//   });

//   const summary = {
//     pending: { count: 0, totalAmount: 0 },
//     success: { count: 0, totalAmount: 0 },
//     failed: { count: 0, totalAmount: 0 },
//     cancelled: { count: 0, totalAmount: 0 },
//     expired: { count: 0, totalAmount: 0 },
//   };
//   for (const row of statusCounts as any[]) {
//     if (summary[row.status as keyof typeof summary]) {
//       summary[row.status as keyof typeof summary] = {
//         count: Number(row.count),
//         totalAmount: Number(row.totalAmount ?? 0),
//       };
//     }
//   }

//   // NEW - one batch query for every order on THIS page, instead of
//   // the frontend having to open a refund-preview call per row just
//   // to find out "has this already been refunded" - that's exactly
//   // the kind of N+1 this report must avoid, since a page can show up
//   // to 100 rows. Grouped by paymentOrderId so each order's own
//   // already-refunded total is a single lookup afterward, not a
//   // separate query per row.
//   const orderIds = rows.map((o: any) => o.id);
//   const refundTotals =
//     orderIds.length > 0
//       ? await PaymentRefund.findAll({
//           where: { paymentOrderId: { [Op.in]: orderIds }, status: "success" },
//           attributes: [
//             "paymentOrderId",
//             [sequelize.fn("SUM", sequelize.col("amount")), "total"],
//           ],
//           group: ["paymentOrderId"],
//           raw: true,
//         })
//       : [];
//   const refundedByOrderId = new Map<string, number>(
//     (refundTotals as any[]).map((r) => [r.paymentOrderId, Number(r.total)]),
//   );

//   return {
//     orders: rows.map((o: any) => {
//       const refundedAmount = refundedByOrderId.get(o.id) ?? 0;
//       return {
//         id: o.id,
//         merchantOrderId: o.merchantOrderId,
//         gateway: o.gateway,
//         status: o.status,
//         amount: Number(o.amount),
//         bonusAmount: Number(o.bonusAmount),
//         failureReason: o.failureReason,
//         customerName: o.Customer?.name ?? null,
//         customerPhone: o.Customer?.phone ?? null,
//         cardRfid: o.Card?.rfidUid ?? null,
//         locationId: o.locationId,
//         locationName: o.Location?.name ?? "—",
//         createdAt: o.createdAt,
//         // NEW - lets the frontend hide/disable the Refund action
//         // without a round-trip: 0 means never refunded, equal to
//         // `amount` means fully refunded (nothing left to click), and
//         // anything in between is a partial refund (the action stays
//         // available, just for a smaller remaining amount).
//         refundedAmount,
//         remainingRefundable: Number(
//           (Number(o.amount) - refundedAmount).toFixed(2),
//         ),
//       };
//     }),
//     summary,
//     pagination: {
//       page,
//       pageSize,
//       total: count,
//       totalPages: Math.max(1, Math.ceil(count / pageSize)),
//     },
//   };
// }

// function emptyReport() {
//   return {
//     orders: [],
//     summary: {
//       pending: { count: 0, totalAmount: 0 },
//       success: { count: 0, totalAmount: 0 },
//       failed: { count: 0, totalAmount: 0 },
//       cancelled: { count: 0, totalAmount: 0 },
//       expired: { count: 0, totalAmount: 0 },
//     },
//     pagination: { page: 1, pageSize: 25, total: 0, totalPages: 1 },
//   };
// }

import { Op, Transaction } from "sequelize";
import Razorpay from "razorpay";
import { createHmac, timingSafeEqual, randomUUID } from "crypto";
import PaymentOrder from "../db/models/paymentOrder";
import PaymentGatewayConfig from "../db/models/paymentGatewayConfig";
import PaymentRefund from "../db/models/paymentRefund";
import Customer from "../db/models/customer";
import Card from "../db/models/card";
import Location from "../db/models/location";
import Package from "../db/models/package";
import WalletTransaction from "../db/models/walletTransaction";
import sequelize from "../db/models/sequelize";
import { decryptSecret } from "../utils/crypto.util";
import { BadRequestError, NotFoundError } from "../utils/errors/app.error";
import expoPushService from "./expoPush.service";
import { pickActiveCustomerCard } from "../utils/customerCard.util";

const ORDER_EXPIRY_MINUTES = 15;
// Razorpay rejects an expire_by under 15 minutes from now - this
// buffer absorbs normal request latency so we never accidentally ask
// for something Razorpay itself would reject as too soon.
const GATEWAY_LINK_EXPIRY_MINUTES = ORDER_EXPIRY_MINUTES + 5;
const MIN_RECHARGE_AMOUNT = 1000; // real business floor, in rupees
const MAX_RECHARGE_AMOUNT = 50000; // real business ceiling, in rupees
// How long we'll wait for Razorpay to respond before giving up and
// marking the order failed, rather than leaving the customer staring
// at a spinner indefinitely if Razorpay is slow or unreachable. The
// order row already exists in "pending" status by this point, so a
// timeout here is always safely recoverable - the customer just
// retries (same clientOrderId) and reconciliation would also
// eventually catch a genuinely-created-but-unconfirmed link.
const GATEWAY_CALL_TIMEOUT_MS = 20_000;

function withTimeout<T>(
  promise: Promise<T>,
  ms: number,
  label: string,
): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) =>
      setTimeout(
        () => reject(new Error(`${label} timed out after ${ms}ms`)),
        ms,
      ),
    ),
  ]);
}

function requireBaseUrl(): string {
  const url = process.env.BACKEND_BASE_URL;
  if (!url) {
    // Fail LOUD, not with a broken "undefined/api/v1/..." URL silently
    // handed to a paying customer. This is a deploy-config mistake,
    // not a runtime/customer-facing condition - it should be caught
    // in testing, never reach production traffic.
    throw new Error(
      "BACKEND_BASE_URL is not set - required to build Razorpay's callback_url",
    );
  }
  return url.replace(/\/+$/, ""); // strip any trailing slash so URL-building below never double-slashes
}

// ════════════════════════════════════════════════════════════════
// ORDER CREATION - the entry point for every "Recharge" tap in the app
// ════════════════════════════════════════════════════════════════
export async function createRechargeOrder(
  tenantId: string,
  phone: string,
  customerId: string,
  clientOrderId: string,
  amount: number,
  packageId?: string,
) {
  // Ownership check - customerId must genuinely belong to the phone
  // that's actually signed in (see authenticateCustomer.middleware.ts),
  // never trusted from the request body alone. Stops one signed-in
  // phone from recharging a card that isn't theirs by guessing a
  // customerId.
  const customer = await Customer.findOne({
    where: { id: customerId, tenantId, phone },
    include: [Card],
  });
  if (!customer) {
    throw new NotFoundError("Profile not found");
  }
  // FIXED - this used to be `Cards?.[0]`. A customer can own several card
  // rows (the old one stays behind as "lost" after a reissue), and
  // `customer.Cards` has no guaranteed order - so the recharge could be
  // attached to the LOST card (money credited to a dead card) or to a card
  // other than the one the app is showing. Always the active card now - the
  // same one the app displays (see pickDisplayCard in customerAuth.service).
  const ownedCard = pickActiveCustomerCard<Card>((customer as any).Cards);
  if (!ownedCard) {
    throw new BadRequestError(
      "This profile has no active card to recharge - please visit the counter",
    );
  }
  const cardId = ownedCard.id;
  const card = ownedCard;

  // THE idempotency check. Runs before anything else - before
  // touching Razorpay, before resolving a package - so a retried
  // request is caught at the earliest possible point and returns
  // whatever the FIRST attempt already produced, unchanged.
  const existing = await PaymentOrder.findOne({
    where: { tenantId, merchantOrderId: clientOrderId },
  });
  if (existing) {
    // A terminal order (success/failed/cancelled/expired) is handed
    // back as-is - the app is expected to generate a NEW
    // clientOrderId for a genuinely fresh attempt, the same way a
    // UUID is never reused for two different real-world events.
    return existing;
  }

  let finalAmount = amount;
  let bonusAmount = 0;
  // Which branch this order is booked against (payment_orders.locationId,
  // and from it the wallet transaction + online-payments report): always the
  // branch of the card being credited - the same rule as a counter recharge
  // (the sale belongs to the branch where the customer's card lives), for a
  // free-form recharge and a package purchase alike.
  const orderLocationId: string = card.issuedLocationId;
  if (packageId) {
    // The package's OWN stored basePrice/bonusValue are the real
    // source of truth for what gets charged and credited - NEVER
    // whatever `amount` the client sent. Closes a tampering path: a
    // request can't claim a cheap package's ID while sending a
    // different (higher) amount, or vice versa.
    const pkg = await Package.findOne({
      where: {
        id: packageId,
        tenantId,
        type: { [Op.in]: ["recharge_bonus", "vip"] },
        status: "active",
        // NEW - a package the super admin hid from the customer app cannot be bought from it.
        showInCustomerApp: true,
        deletedAt: null,
      },
    });
    if (!pkg) {
      throw new NotFoundError("Package not found or no longer available");
    }

    // FIXED - this used to require `pkg.locationId === card.issuedLocationId`,
    // but the app builds its package list from the customer's HOME branch
    // (GET /customer-auth/branches/:homeBranchId/packages, where
    // homeBranchId = customer.locationId). Those two used to drift apart
    // after a card was reissued at another branch, so the app listed
    // branch A's packages and this check looked for them in branch B, and
    // every purchase failed with "Package not found".
    //
    // Reissue now moves the customer's home branch to the new card's branch
    // (card.service.ts reissueCard), so for everyone going forward the two
    // are the same. This check stays tolerant on purpose so a customer is
    // never turned away over a stale screen: the package may belong to the
    // customer's current home branch, OR to any branch one of THEIR OWN
    // cards was ever issued at (an app that was left open across a reissue
    // still shows the old branch's list; a customer reissued before the
    // data fix is also covered). A package from a branch the customer has
    // no connection with is still refused.
    const customerBranchIds = new Set<string>([customer.locationId]);
    for (const c of ((customer as any).Cards ?? []) as Card[]) {
      if (c.issuedLocationId) customerBranchIds.add(c.issuedLocationId);
    }
    if (!customerBranchIds.has(pkg.locationId)) {
      console.warn(
        `[payment] package ${pkg.id} belongs to location ${pkg.locationId}, which is not one of customer ${customer.id}'s branches (home ${customer.locationId}; card ${card.id} issued at ${card.issuedLocationId})`,
      );
      throw new NotFoundError(
        "This package isn't available for your profile - please refresh and try again",
      );
    }
    finalAmount = Number(pkg.basePrice);
    bonusAmount = Number(pkg.bonusValue);
    // NOTE: the sale is booked to the branch of the card being credited
    // (orderLocationId, set above) - the branch the customer currently
    // belongs to - not to whichever branch's price list the package row
    // came from. Prices are the same at every branch.
  }

  // The ₹1,000-₹50,000 policy floor/ceiling is for a FREE-FORM
  // recharge only - a package's price was already a deliberate
  // choice made when the package itself was created (a ₹1 test
  // package, a promotional top-up, whatever a tenant configures), and
  // isn't something this unrelated policy should second-guess. Same
  // conditional exemption as initiateRechargeSchema's superRefine in
  // payment.dto.ts - keep both in sync if this policy ever changes.
  if (!packageId) {
    if (finalAmount < MIN_RECHARGE_AMOUNT) {
      throw new BadRequestError(
        `Minimum recharge amount is ₹${MIN_RECHARGE_AMOUNT}`,
      );
    }
    if (finalAmount > MAX_RECHARGE_AMOUNT) {
      throw new BadRequestError(
        `Maximum recharge amount is ₹${MAX_RECHARGE_AMOUNT}`,
      );
    }
  }

  // Exactly one active config row is expected per tenant - see
  // tenantSettings.service.ts's setPaymentGatewayConfig, which
  // deactivates EVERY other row for this tenant (any environment) the
  // instant a new one is activated, specifically so this is always
  // true. order: createdAt DESC is a defensive second layer on top of
  // that, not a substitute for it - this is the ONE lookup in the
  // whole codebase that decides which credentials a REAL customer's
  // money actually goes through, so even if that invariant were ever
  // violated again (a bug, a manual DB edit, a half-finished
  // migration), this picks the most-recently-activated row rather
  // than whatever order the database happens to return - "the one
  // that was saved last" is the only sane default for money, and
  // it's also what a person reading "which gateway is active" from
  // the Settings page would expect.
  const config = await PaymentGatewayConfig.findOne({
    where: { tenantId, gateway: "razorpay", isActive: true },
    order: [["createdAt", "DESC"]],
  });
  if (!config && process.env.PAYMENT_MOCK_MODE !== "true") {
    throw new BadRequestError(
      "Online recharge isn't set up for this branch yet - contact support.",
    );
  }

  // The order is written to OUR database FIRST, in "pending" status,
  // before Razorpay is ever contacted. This is what makes the whole
  // flow recoverable: even if the call below fails outright (network
  // down, Razorpay unreachable, timeout), there's already a real row
  // a human or reconcilePendingOrders can look at and act on -
  // nothing was silently lost, and nothing was charged without a
  // matching row to explain it.
  const order = await PaymentOrder.create({
    tenantId,
    customerId,
    cardId,
    packageId: packageId ?? null,
    locationId: orderLocationId,
    amount: finalAmount.toFixed(2),
    bonusAmount: bonusAmount.toFixed(2),
    status: "pending",
    gateway: "razorpay",
    environment: config?.environment ?? "sandbox",
    merchantOrderId: clientOrderId,
    expiresAt: new Date(Date.now() + ORDER_EXPIRY_MINUTES * 60 * 1000),
  } as any);

  try {
    let checkoutUrl: string;

    if (process.env.PAYMENT_MOCK_MODE === "true") {
      // MOCK MODE - only active when PAYMENT_MOCK_MODE=true is
      // explicitly set. Skips the real Razorpay call entirely and
      // points straight at the in-app mock checkout page. Nothing
      // else here, or in confirmPaymentSuccess, is mocked - flip the
      // env var off and this goes back to calling Razorpay for real
      // with zero other code changes.
      checkoutUrl = `${requireBaseUrl()}/api/v1/payments/mock-checkout?merchantOrderId=${order.merchantOrderId}`;
    } else {
      checkoutUrl = await withTimeout(
        callRazorpayCreatePaymentLink(config!, order, finalAmount, customer),
        GATEWAY_CALL_TIMEOUT_MS,
        "Razorpay payment link creation",
      );
    }

    // Persisted, not just returned - THIS is what makes a retry with
    // the same clientOrderId safe. Without this, the `if (existing)`
    // branch above would hand back an order with no checkout link at
    // all on the second attempt.
    await order.update({ checkoutUrl });
    return order;
  } catch (err: any) {
    // The order row survives even if the call above fails - marked
    // failed here rather than left "pending" forever, so it doesn't
    // sit around looking like an unresolved payment that nobody ever
    // explained. The real error is logged server-side (with the
    // order id for correlation) but never exposed to the customer -
    // they just see "please try again".
    console.error(
      `[payment] Razorpay call failed for order ${order.id} (${order.merchantOrderId}):`,
      err?.message ?? err,
    );
    await order.update({
      status: "failed",
      failureReason: "Gateway request failed",
    });
    throw new BadRequestError(
      "Couldn't start the payment right now - please try again in a moment.",
    );
  }
}

// ════════════════════════════════════════════════════════════════
// RAZORPAY - gateway calls. Kept as plain, NOT-exported functions
// (only this file calls them) so every other function here stays
// focused on OUR business logic, not Razorpay's API shape.
// ════════════════════════════════════════════════════════════════

function razorpayClient(config: PaymentGatewayConfig): Razorpay {
  const keySecret = decryptSecret(config.clientSecretEncrypted);
  return new Razorpay({ key_id: config.clientId, key_secret: keySecret });
}

// Returns a Razorpay PAYMENT LINK url (a fully hosted checkout page,
// e.g. https://rzp.io/i/xxxxx) - deliberately NOT Razorpay's Orders
// API + Checkout.js widget, which needs a webpage that loads their JS
// SDK client-side. A Payment Link needs none of that: it's a plain
// URL the app's WebView can just open and watch for a redirect on.
async function callRazorpayCreatePaymentLink(
  config: PaymentGatewayConfig,
  order: PaymentOrder,
  amount: number,
  customer: Customer,
): Promise<string> {
  const razorpay = razorpayClient(config);

  // Razorpay amounts are in PAISE - this conversion happens ONLY
  // here, at the point of calling Razorpay, nowhere else in the
  // codebase.
  const amountInPaise = Math.round(amount * 100);
  const expireBy = Math.floor(
    (Date.now() + GATEWAY_LINK_EXPIRY_MINUTES * 60_000) / 1000,
  );

  const link = await razorpay.paymentLink.create({
    amount: amountInPaise,
    currency: "INR",
    description: "GameOn wallet recharge",
    // reference_id is OUR idempotency key - this is what the webhook
    // payload hands back so we know which of OUR orders a given
    // Razorpay event belongs to.
    reference_id: order.merchantOrderId,
    expire_by: expireBy,
    customer: {
      name: customer.name || undefined,
      contact: customer.phone,
      email: customer.email || undefined,
    },
    // We already show our own in-app success/failure state - Razorpay's
    // own SMS/email receipt would be redundant and confusing (it'd
    // reference Razorpay's own branding before our webhook has even
    // confirmed anything).
    notify: { sms: false, email: false },
    reminder_enable: false,
    callback_url: `${requireBaseUrl()}/api/v1/payments/razorpay/redirect?merchantOrderId=${order.merchantOrderId}`,
    callback_method: "get",
  });

  // Stored immediately - the ONE piece of gateway-side state that
  // exists from the moment the link is created, before any payment
  // happens. Lets reconcilePendingOrders ask Razorpay directly "what
  // happened to plink_xxx" without needing anything else.
  await order.update({ gatewayOrderId: link.id });

  return link.short_url;
}

// Used by reconcilePendingOrders AND available for an on-demand check
// elsewhere if ever needed. Razorpay's payment_link.fetch() returns
// status: "created" | "paid" | "cancelled" | "expired" | "partially_paid".
async function fetchRazorpayPaymentLinkStatus(
  config: PaymentGatewayConfig,
  gatewayOrderId: string,
) {
  const razorpay = razorpayClient(config);
  return razorpay.paymentLink.fetch(gatewayOrderId);
}

// Pulls the real Razorpay payment id off a PAID payment link's
// response. One cast-to-any, documented right here: Razorpay's ACTUAL
// API returns `payments` as an ARRAY (confirmed against their live
// Payment Links docs - a link can be paid in more than one attempt,
// e.g. a failed try followed by a successful one, so it's a list of
// every attempt). The `razorpay` npm package's BUNDLED TypeScript
// types disagree and declare it as a single nullable object instead
// (RazorpayPaymentBaseRequestBody | null) - that's the package's own
// type definition being wrong, not the real API. Exactly the same
// kind of docs-vs-shipped-types mismatch already documented elsewhere
// in this codebase for PhonePe's OrderStatusResponse. Isolated to
// this one function so the `any` doesn't leak anywhere else - if a
// future version of the `razorpay` package ever fixes its types, only
// this one line needs to change.
function extractPaidPaymentId(link: unknown): string {
  const payments = (link as any)?.payments;
  if (Array.isArray(payments)) {
    return payments[0]?.payment_id ?? "";
  }
  // Defensive fallback, in case a future package version genuinely
  // does switch this to a single object - never crashes either way.
  return payments?.payment_id ?? "";
}

// Called from payment.controller.ts's razorpayWebhookHandler BEFORE
// anything in the request body is trusted. Razorpay signs every
// webhook with HMAC-SHA256 over the RAW request body (not the
// parsed-then-reserialized JSON - re-serializing can reorder keys or
// change whitespace, which would make a genuinely valid signature
// fail to verify) using a secret that's SEPARATE from key_secret
// (Dashboard -> Settings -> Webhooks). timingSafeEqual (not ===)
// prevents a timing attack from guessing the correct signature one
// byte at a time.
export function verifyRazorpayWebhookSignature(
  rawBody: Buffer,
  signatureHeader: string | undefined,
  webhookSecret: string,
): boolean {
  if (!signatureHeader) return false;
  const expected = createHmac("sha256", webhookSecret)
    .update(rawBody)
    .digest("hex");
  const expectedBuf = Buffer.from(expected, "utf8");
  const receivedBuf = Buffer.from(signatureHeader, "utf8");
  // Different-length buffers would throw inside timingSafeEqual
  // itself - checked first so a malformed header is just "invalid",
  // never a crash that could take the whole webhook route down.
  if (expectedBuf.length !== receivedBuf.length) return false;
  return timingSafeEqual(expectedBuf, receivedBuf);
}

// NOT exported - private helper. Refunds against the original
// PAYMENT id (order.gatewayTransactionId, set by confirmPaymentSuccess
// once the payment actually succeeded) - NOT the payment link id.
// Razorpay's refund API lives under /v1/payments/:id/refund
// specifically; there's no "refund a payment link" endpoint.
async function callRazorpayRefund(
  config: PaymentGatewayConfig,
  order: PaymentOrder,
  refund: PaymentRefund,
  amount: number,
): Promise<string> {
  if (!order.gatewayTransactionId) {
    throw new BadRequestError(
      "This order has no recorded Razorpay payment id - can't refund it",
    );
  }
  const razorpay = razorpayClient(config);
  const amountInPaise = Math.round(amount * 100);

  const result = await withTimeout(
    razorpay.payments.refund(order.gatewayTransactionId, {
      amount: amountInPaise,
      speed: "normal",
      notes: {
        reason: refund.reason ?? "",
        merchant_refund_id: refund.merchantRefundId,
      },
    }),
    GATEWAY_CALL_TIMEOUT_MS,
    "Razorpay refund",
  );

  return result.id;
}

// ════════════════════════════════════════════════════════════════
// RECONCILIATION - the safety net. Called on a schedule (see
// cron/scheduler.ts, every 5 minutes) across EVERY tenant, not just
// one - sweeps every payment_orders row still "pending" past its
// expiry and asks Razorpay directly what actually happened, closing
// the gap for any webhook that was ever lost, delayed, or never sent
// at all.
// ════════════════════════════════════════════════════════════════
export async function reconcilePendingOrders(): Promise<{
  checked: number;
  credited: number;
  failed: number;
  expired: number;
}> {
  const stalePending = await PaymentOrder.findAll({
    where: { status: "pending", expiresAt: { [Op.lt]: new Date() } },
  });

  let credited = 0;
  let failed = 0;
  let expired = 0;

  for (const order of stalePending) {
    try {
      if (!order.gatewayOrderId) continue; // the link was never actually created - nothing to check

      const config = await PaymentGatewayConfig.findOne({
        where: {
          tenantId: order.tenantId,
          gateway: "razorpay",
          environment: order.environment,
          isActive: true,
        },
      });
      if (!config) continue; // nothing to check against - leave it pending, don't guess

      const link = await fetchRazorpayPaymentLinkStatus(
        config,
        order.gatewayOrderId,
      );

      if (link.status === "paid") {
        await confirmPaymentSuccess(
          order.merchantOrderId,
          extractPaidPaymentId(link),
          link as any,
        );
        credited++;
      } else if (link.status === "cancelled" || link.status === "expired") {
        await markPaymentFailed(
          order.merchantOrderId,
          link.status,
          link as any,
        );
        failed++;
      } else {
        await order.update({ status: "expired" });
        expired++;
      }
    } catch (err: any) {
      // ONE stuck order (e.g. a transient Razorpay API error for just
      // that call) must never stop the whole sweep - every other
      // pending order still gets checked. Logged with the order id so
      // it's traceable; this order simply stays "pending" and gets
      // tried again on the next scheduled run.
      console.error(
        `[payment reconciliation] failed to reconcile order ${order.id}:`,
        err?.message ?? err,
      );
    }
  }

  return { checked: stalePending.length, credited, failed, expired };
}

// Finds the live card that replaced `dead` (or, failing that, the customer's
// current active card), for a payment that lands after the card it was
// created against has been reissued. Follows the reissue chain first
// (cards.previous_card_id points from each replacement to the card it
// replaced), then falls back to "the customer's newest active card".
// Runs inside the caller's transaction and locks the card it returns.
async function findReplacementCard(
  tenantId: string,
  customerId: string,
  dead: Card | null,
  t: Transaction,
): Promise<Card | null> {
  let cursor: Card | null = dead;
  for (let hops = 0; cursor && hops < 10; hops++) {
    const next: Card | null = await Card.findOne({
      where: { tenantId, previousCardId: cursor.id },
      transaction: t,
    });
    if (!next) break;
    if (next.status === "active" && next.cardType === "customer") {
      return Card.findOne({
        where: { id: next.id },
        lock: t.LOCK.UPDATE,
        transaction: t,
      });
    }
    cursor = next;
  }
  const customerCards = await Card.findAll({
    where: { tenantId, customerId },
    transaction: t,
  });
  const picked = pickActiveCustomerCard<Card>(customerCards);
  if (!picked) return null;
  return Card.findOne({
    where: { id: picked.id },
    lock: t.LOCK.UPDATE,
    transaction: t,
  });
}

// ════════════════════════════════════════════════════════════════
// THE ONLY PLACE A WALLET IS EVER CREDITED FROM AN ONLINE RECHARGE.
// Called from either the (verified) webhook handler or
// reconcilePendingOrders above - never from anything the client/app
// reports directly.
// ════════════════════════════════════════════════════════════════
// NEW - which of the three tenders an online Razorpay payment belongs to.
// Every online payment used to be saved as "UPI", so a customer who paid
// by CARD in the app showed up as UPI and staff had to flip it by hand
// afterwards. Razorpay tells us the real method: the webhook carries it at
// payload.payment.entity.method, and the reconcile lookup (payment link)
// at payments[0].method. "card" -> CARD; everything else (upi,
// netbanking, wallet, emi, paylater, or nothing at all) stays "UPI" exactly
// as before, so an unknown payload can never change behaviour.
function tenderFromRazorpayPayload(raw: any): "CARD" | "UPI" {
  const method =
    raw?.payload?.payment?.entity?.method ??
    raw?.payments?.[0]?.method ??
    raw?.method;
  return String(method ?? "").toLowerCase() === "card" ? "CARD" : "UPI";
}

export async function confirmPaymentSuccess(
  merchantOrderId: string,
  gatewayTransactionId: string,
  rawWebhookPayload: object,
) {
  const result = await sequelize.transaction(async (t: Transaction) => {
    const order = await PaymentOrder.findOne({
      where: { merchantOrderId },
      lock: t.LOCK.UPDATE,
      transaction: t,
    });
    if (!order) {
      // Don't throw - an unknown order id in a webhook is logged, not
      // fatal. Throwing would make Razorpay retry indefinitely for an
      // order that will never exist (e.g. a webhook replayed long
      // after a dev/test cleanup wiped the row).
      console.error(
        `[payment] confirmPaymentSuccess: unknown merchantOrderId ${merchantOrderId}`,
      );
      return { order: null, notifyCustomer: null, notifyAmount: 0 };
    }

    // THE idempotency guard for crediting - protects against a
    // webhook firing more than once for the same payment, AND against
    // the webhook and reconcilePendingOrders both trying to credit
    // the same order if they ever run close together (safe because
    // this whole function body runs under the row lock acquired
    // above - a second caller blocks here until the first commits,
    // then sees walletTransactionId already set and does nothing).
    if (order.walletTransactionId) {
      return { order, notifyCustomer: null, notifyAmount: 0 };
    }

    // The card is locked for the whole credit (same as every counter
    // recharge/spend) so a spend at a machine can't interleave with this
    // read-modify-write of the balance.
    let card = await Card.findOne({
      where: { id: order.cardId },
      lock: t.LOCK.UPDATE,
      transaction: t,
    });

    // FIXED - the card an order was created against can stop being the
    // customer's live card before the payment lands: the customer opens a
    // payment link, loses the card, gets it reissued at the counter, THEN
    // pays (a Razorpay link stays payable for hours). The old code credited
    // `order.cardId` blindly, so the money went onto the dead "lost" card
    // (balances zeroed, nobody looks at it) while the customer's real card
    // stayed empty. Follow the reissue to the card that replaced it.
    if (!card || card.status !== "active") {
      const replacement = await findReplacementCard(
        order.tenantId,
        order.customerId,
        card,
        t,
      );
      if (replacement) {
        console.warn(
          `[payment] order ${order.id}: card ${order.cardId} is ${card ? card.status : "missing"} - crediting the customer's current card ${replacement.id} instead`,
        );
        card = replacement;
      } else if (!card) {
        console.error(
          `[payment] confirmPaymentSuccess: card not found for order ${order.id}`,
        );
        return { order: null, notifyCustomer: null, notifyAmount: 0 };
      } else {
        // No live card at all (e.g. a lost card that was never replaced).
        // The money is already taken, so it is still credited to the card
        // on the order - never dropped - and shouted about so staff can
        // sort it out.
        console.error(
          `[payment] order ${order.id}: card ${card.id} is ${card.status} and the customer has no active card - crediting it anyway, needs staff attention`,
        );
      }
    }
    // Where this credit is booked. Normally identical to the order's own
    // values; they differ only when the order was redirected above.
    const creditCardId = card.id;
    const creditLocationId =
      card.id === order.cardId
        ? (order.locationId ?? card.issuedLocationId)
        : card.issuedLocationId;

    const newMainBalance = (
      Number(card.mainBalance) + Number(order.amount)
    ).toFixed(2);
    const newBonusBalance = (
      Number(card.bonusBalance) + Number(order.bonusAmount)
    ).toFixed(2);

    const walletTransaction = await WalletTransaction.create(
      {
        tenantId: order.tenantId,
        cardId: creditCardId,
        locationId: creditLocationId,
        cashierId: null, // online recharge - no cashier involved
        type: "recharge",
        amountMain: order.amount,
        amountBonus: order.bonusAmount,
        amountTickets: 0,
        discountPct: "0.00",
        finalAmount: order.amount,
        // Online money is never cash. Card payments are tagged CARD and
        // everything else (UPI, netbanking, wallet) UPI, so they roll into
        // the CASH/CARD/UPI/MIXED enum; the raw webhook_payload on the
        // order still carries Razorpay's own exact method.
        // CHANGED - was always "UPI"; now the real method (card/UPI)
        // reported by Razorpay. See tenderFromRazorpayPayload above.
        paymentMode: tenderFromRazorpayPayload(rawWebhookPayload),
        packageId: null,
        referenceId: order.merchantOrderId,
        balanceAfterMain: newMainBalance,
        balanceAfterBonus: newBonusBalance,
        balanceAfterTickets: card.ticketBalance,
      } as any,
      { transaction: t },
    );

    const newExpireDate = new Date();
    newExpireDate.setFullYear(newExpireDate.getFullYear() + 1);

    await card.update(
      {
        mainBalance: newMainBalance,
        bonusBalance: newBonusBalance,
        expireDate: newExpireDate.toISOString().slice(0, 10),
      },
      { transaction: t },
    );

    await order.update(
      {
        status: "success",
        gatewayTransactionId,
        webhookPayload: rawWebhookPayload,
        walletTransactionId: walletTransaction.id,
        // Re-pointed to the card that was really credited, so a later
        // refund claws the money back from THAT card (see initiateRefund).
        cardId: creditCardId,
        locationId: creditLocationId,
      },
      { transaction: t },
    );

    // VIP re-evaluation - same rule card.service.ts's cashier-initiated
    // recharge path already applies (that method is private to that
    // class, so duplicated here rather than imported - if that rule
    // ever changes, both places need updating together).
    const location = await Location.findOne({
      where: {
        id: creditLocationId,
        tenantId: order.tenantId,
      },
      transaction: t,
    });
    const vipThreshold = Number(location?.vipThreshold ?? 10000);
    const shouldBeVip = Number(order.amount) >= vipThreshold;
    const customer = await Customer.findOne({
      where: { id: order.customerId, tenantId: order.tenantId },
      transaction: t,
      // NEW - lock the row so a simultaneous superadmin VIP change is not overwritten.
      lock: t.LOCK.UPDATE,
    });
    // NEW - a superadmin override ('on' / 'off') is never touched by the automatic rule.
    if (
      customer &&
      (customer.vipMode ?? "auto") === "auto" &&
      customer.isVip !== shouldBeVip
    ) {
      await customer.update({ isVip: shouldBeVip }, { transaction: t });
    }

    return {
      order,
      notifyCustomer: customer,
      notifyAmount: Number(order.amount) + Number(order.bonusAmount),
    };
  });

  const { order, notifyCustomer, notifyAmount } = result;

  // Push notification, only AFTER the transaction has committed -
  // never inside it, since a push isn't a database operation and a
  // failed send should never roll back a real, successful recharge.
  // Wrapped in its own try/catch too - expoPushService being down
  // must never make this function (which the webhook/reconciliation
  // path depends on returning cleanly) throw.
  if (notifyCustomer?.pushToken && order) {
    try {
      await expoPushService.send({
        to: notifyCustomer.pushToken,
        title: "Recharge successful! 🎉",
        body: `₹${notifyAmount.toFixed(0)} has been added to your GameOn wallet.`,
        data: { type: "recharge_success", orderId: order.id },
      });
    } catch (err) {
      console.error(
        `[payment] push notification failed for order ${order.id}:`,
        err,
      );
    }
  }

  return order;
}

// For the redirect page, and for a genuine gateway-confirmed failure
// (webhook event, or reconciliation finding a cancelled/expired
// link). Only touches orders still "pending" - a webhook/reconcile
// pass that arrives after an order has already been resolved another
// way (e.g. reconciliation beat a slightly-delayed webhook to it)
// does nothing rather than overwriting a real outcome.
export async function markPaymentFailed(
  merchantOrderId: string,
  reason: string,
  rawWebhookPayload: object,
) {
  const order = await PaymentOrder.findOne({ where: { merchantOrderId } });
  if (!order || order.status !== "pending") return order;
  await order.update({
    status: "failed",
    failureReason: reason,
    webhookPayload: rawWebhookPayload,
  });

  const customer = await Customer.findOne({ where: { id: order.customerId } });
  if (customer?.pushToken) {
    try {
      await expoPushService.send({
        to: customer.pushToken,
        title: "Recharge didn't go through",
        body: "Your payment wasn't successful - no amount was deducted. Please try again.",
        data: { type: "recharge_failed", orderId: order.id },
      });
    } catch (err) {
      console.error(
        `[payment] push notification failed for order ${order.id}:`,
        err,
      );
    }
  }

  return order;
}

export async function getOrderStatus(merchantOrderId: string) {
  return PaymentOrder.findOne({ where: { merchantOrderId } });
}

// Customer-facing status check - used right after the WebView closes,
// so the app can tell the difference between success, failure, and
// still-pending instead of assuming success the moment checkout ends.
// Ownership-verified the same way createRechargeOrder is.
export async function getOrderStatusForCustomer(
  tenantId: string,
  phone: string,
  customerId: string,
  merchantOrderId: string,
) {
  const customer = await Customer.findOne({
    where: { id: customerId, tenantId, phone },
  });
  if (!customer) {
    throw new NotFoundError("Profile not found");
  }
  const order = await PaymentOrder.findOne({
    where: { merchantOrderId, tenantId, customerId },
  });
  if (!order) {
    throw new NotFoundError("Order not found");
  }
  return order;
}

// ════════════════════════════════════════════════════════════════
// REFUNDS
// ════════════════════════════════════════════════════════════════
// NEW - the "before you type an amount" check. Staff opening the
// refund modal sees this FIRST, so a refund that would exceed what's
// actually still sitting in the customer's wallet is a visible,
// informed choice at the moment it's made - not a surprise shortfall
// discovered only after Razorpay has already been asked to send real
// money to the customer's bank (which initiateRefund below cannot
// undo once it's succeeded). Read-only - takes no lock, changes
// nothing; the real clawback math in initiateRefund is deliberately
// NOT duplicated here beyond what's needed to preview it, so there
// is exactly one place (initiateRefund) that actually commits money
// movement.
export async function getRefundPreview(
  tenantId: string,
  paymentOrderId: string,
) {
  const order = await PaymentOrder.findOne({
    where: { id: paymentOrderId, tenantId },
    include: [
      { model: Customer, attributes: ["id", "name", "phone"] },
      { model: Card, attributes: ["id", "mainBalance", "bonusBalance"] },
    ],
  });
  if (!order) {
    throw new NotFoundError("Payment order not found");
  }
  if (order.status !== "success") {
    throw new BadRequestError(
      "Can only refund a successfully completed payment",
    );
  }

  // Same "how much is left to refund via Razorpay" math as
  // initiateRefund's own check - shown here too so staff see BOTH
  // ceilings (what Razorpay will still allow, and what the wallet can
  // actually give back) before typing a number, not just one of them.
  const priorRefunds = await PaymentRefund.findAll({
    where: { paymentOrderId, status: { [Op.in]: ["success", "pending"] } },
  });
  const alreadyRefunded = priorRefunds.reduce(
    (sum, r) => sum + Number(r.amount),
    0,
  );
  const remainingRefundable = Number(
    (Number(order.amount) - alreadyRefunded).toFixed(2),
  );

  const card = (order as any).Card;

  return {
    orderAmount: Number(order.amount),
    orderBonusAmount: Number(order.bonusAmount),
    alreadyRefunded: Number(alreadyRefunded.toFixed(2)),
    remainingRefundable,
    customerName: (order as any).Customer?.name ?? null,
    // null (not 0) when the card itself is gone - the frontend needs
    // to tell "card deleted, nothing recoverable" apart from
    // "card exists with a genuine ₹0 balance", which a 0 could not
    // distinguish on its own.
    cardMainBalance: card ? Number(card.mainBalance) : null,
    cardBonusBalance: card ? Number(card.bonusBalance) : null,
  };
}

export async function initiateRefund(
  tenantId: string,
  paymentOrderId: string,
  amount: number,
  reason: string,
  initiatedBy: string | null,
) {
  if (amount <= 0) {
    throw new BadRequestError("Refund amount must be greater than 0");
  }

  // Row-locked for the ENTIRE validation + creation, not just the
  // final write - without this, two concurrent refund requests for
  // the same order could both read "₹0 refunded so far" and both
  // succeed, together refunding more than the customer ever paid.
  const refund = await sequelize.transaction(async (t: Transaction) => {
    const order = await PaymentOrder.findOne({
      where: { id: paymentOrderId, tenantId },
      lock: t.LOCK.UPDATE,
      transaction: t,
    });
    if (!order) {
      throw new NotFoundError("Payment order not found");
    }
    if (order.status !== "success") {
      throw new BadRequestError(
        "Can only refund a successfully completed payment",
      );
    }

    // Sums every PRIOR successful/pending refund against this SAME
    // order - a single refund amount under the original payment isn't
    // enough to check on its own if earlier partial refunds already
    // ate into it. "pending" is included deliberately: a refund
    // that's still in flight could still succeed, so it must count
    // against the remaining refundable balance too, not just
    // already-confirmed ones.
    const priorRefunds = await PaymentRefund.findAll({
      where: { paymentOrderId, status: { [Op.in]: ["success", "pending"] } },
      transaction: t,
    });
    const alreadyRefunded = priorRefunds.reduce(
      (sum, r) => sum + Number(r.amount),
      0,
    );
    const remaining = Number(order.amount) - alreadyRefunded;

    if (amount > remaining) {
      throw new BadRequestError(
        `Only ₹${remaining.toFixed(2)} is left refundable on this payment (₹${alreadyRefunded.toFixed(2)} already refunded of ₹${order.amount}).`,
      );
    }

    const merchantRefundId = randomUUID();
    const created = await PaymentRefund.create(
      {
        tenantId,
        paymentOrderId,
        merchantRefundId,
        amount: amount.toFixed(2),
        reason,
        status: "pending",
        initiatedBy,
      },
      { transaction: t },
    );

    return created;
  });

  // The actual gateway call happens OUTSIDE the row lock - a slow
  // Razorpay API call must never hold a database lock on the order
  // row for its whole duration (which would block the order's own
  // webhook/reconciliation from reaching it in the meantime).
  const order = await PaymentOrder.findOne({
    where: { id: paymentOrderId, tenantId },
  });
  if (!order) {
    // Vanishingly unlikely (the row was just read inside the
    // transaction above) but guarded anyway rather than assuming.
    await refund.update({ status: "failed" });
    throw new NotFoundError("Payment order not found");
  }

  const config = await PaymentGatewayConfig.findOne({
    where: {
      tenantId,
      gateway: "razorpay",
      environment: order.environment,
      isActive: true,
    },
  });
  if (!config) {
    await refund.update({ status: "failed" });
    throw new BadRequestError(
      "No active Razorpay config found to process this refund",
    );
  }

  try {
    const gatewayRefundId = await callRazorpayRefund(
      config,
      order,
      refund,
      amount,
    );
    await refund.update({ status: "success", gatewayRefundId });
  } catch (err: any) {
    console.error(`[payment] refund ${refund.id} failed:`, err?.message ?? err);
    await refund.update({ status: "failed" });
    throw new BadRequestError(
      "The refund couldn't be processed right now - please try again, or check Razorpay's dashboard if this keeps happening.",
    );
  }

  // NEW - claws back the matching amount from the card's WALLET too.
  // Without this, issuing a Razorpay refund sent the customer's money
  // back to their bank while leaving the exact same amount still
  // sitting in their GameOn wallet - a real double-benefit bug, not a
  // cosmetic one. Only reached once the Razorpay refund has already
  // succeeded above - never claw back a wallet balance for a refund
  // that didn't actually go through.
  //
  // Proportional to how much of the ORIGINAL recharge this refund
  // covers - a full refund (amount === order.amount) claws back the
  // bonus that came with it too (the bonus was only ever earned
  // because of this recharge), a partial refund claws back that same
  // fraction of the bonus. order.amount is guaranteed > 0 here
  // (enforced back when the order itself was created).
  const refundFraction = amount / Number(order.amount);
  const bonusToClaw = Number(
    (Number(order.bonusAmount) * refundFraction).toFixed(2),
  );
  const mainToClaw = amount;

  const walletResult = await sequelize.transaction(async (t: Transaction) => {
    const card = await Card.findOne({
      where: { id: order.cardId },
      lock: t.LOCK.UPDATE,
      transaction: t,
    });
    if (!card) {
      // The card itself is gone (decommissioned, etc.) - the
      // Razorpay-side refund already succeeded and must not be
      // undone over this; there's just nothing left here to deduct
      // from. Surfaced to the caller as a full shortfall so staff
      // see it needs manual attention.
      return { deductedMain: 0, deductedBonus: 0 };
    }

    // Deducts whatever is ACTUALLY available, which may be less than
    // the full clawback target if the customer already spent some or
    // all of it at a game machine before this refund was issued -
    // that's an expected, normal case (not an error), surfaced to
    // the caller as a shortfall rather than silently under- or
    // over-drawing the wallet.
    const availableMain = Number(card.mainBalance);
    const availableBonus = Number(card.bonusBalance);
    const deductedMain = Math.min(mainToClaw, availableMain);
    const deductedBonus = Math.min(bonusToClaw, availableBonus);

    if (deductedMain > 0 || deductedBonus > 0) {
      const newMain = (availableMain - deductedMain).toFixed(2);
      const newBonus = (availableBonus - deductedBonus).toFixed(2);

      await card.update(
        { mainBalance: newMain, bonusBalance: newBonus },
        { transaction: t },
      );

      await WalletTransaction.create(
        {
          tenantId,
          cardId: order.cardId,
          locationId: order.locationId ?? card.issuedLocationId,
          cashierId: initiatedBy,
          type: "refund",
          amountMain: deductedMain.toFixed(2),
          amountBonus: deductedBonus.toFixed(2),
          amountTickets: 0,
          discountPct: "0.00",
          finalAmount: (deductedMain + deductedBonus).toFixed(2),
          paymentMode: null,
          packageId: null,
          referenceId: refund.merchantRefundId,
          balanceAfterMain: newMain,
          balanceAfterBonus: newBonus,
          balanceAfterTickets: card.ticketBalance,
        } as any,
        { transaction: t },
      );
    }

    return { deductedMain, deductedBonus };
  });

  const shortfallMain = Number(
    (mainToClaw - walletResult.deductedMain).toFixed(2),
  );
  const shortfallBonus = Number(
    (bonusToClaw - walletResult.deductedBonus).toFixed(2),
  );

  if (shortfallMain > 0 || shortfallBonus > 0) {
    console.warn(
      `[payment] refund ${refund.id}: wallet clawback incomplete - customer already used ₹${shortfallMain + shortfallBonus} of this recharge. Razorpay refund still succeeded.`,
    );
  }

  return {
    ...refund.toJSON(),
    walletDeduction: {
      attempted: Number((mainToClaw + bonusToClaw).toFixed(2)),
      deducted: Number(
        (walletResult.deductedMain + walletResult.deductedBonus).toFixed(2),
      ),
      shortfall: Number((shortfallMain + shortfallBonus).toFixed(2)),
    },
  };
}

// ════════════════════════════════════════════════════════════════
// REPORTING - "which branch's online recharges succeeded/failed/are
// still pending" (payment_orders.locationId is set from the card's
// own issuedLocationId at order-creation time in createRechargeOrder
// above, so every order is already branch-attributed with no extra
// work needed here).
// ════════════════════════════════════════════════════════════════
interface OnlinePaymentsReportFilters {
  locationId?: string;
  status?: "pending" | "success" | "failed" | "cancelled" | "expired";
  startDate?: string; // YYYY-MM-DD
  endDate?: string; // YYYY-MM-DD
  page?: number;
  pageSize?: number;
}

export async function getOnlinePaymentsReport(
  tenantId: string,
  // Which locations this caller may see - a location_admin/cashier's
  // own branch list (req.user.locationIds), or null for
  // tenant_super_admin, who may see every branch (optionally narrowed
  // by filters.locationId below).
  allowedLocationIds: string[] | null,
  filters: OnlinePaymentsReportFilters,
) {
  const where: any = { tenantId };

  if (allowedLocationIds) {
    if (allowedLocationIds.length === 0) {
      // A role with genuinely no assigned branches sees nothing,
      // rather than this silently falling through to "no location
      // filter at all" and showing every branch's payments.
      return emptyReport();
    }
    where.locationId = { [Op.in]: allowedLocationIds };
  }
  // tenant_super_admin may further narrow to one specific branch.
  if (filters.locationId) {
    where.locationId = filters.locationId;
  }
  if (filters.status) {
    where.status = filters.status;
  }
  if (filters.startDate || filters.endDate) {
    where.createdAt = {};
    if (filters.startDate)
      where.createdAt[Op.gte] = new Date(`${filters.startDate}T00:00:00`);
    if (filters.endDate)
      where.createdAt[Op.lte] = new Date(`${filters.endDate}T23:59:59`);
  }

  const page = filters.page && filters.page > 0 ? filters.page : 1;
  const pageSize =
    filters.pageSize && filters.pageSize > 0 ? filters.pageSize : 25;

  const { rows, count } = await PaymentOrder.findAndCountAll({
    where,
    include: [
      { model: Customer, attributes: ["id", "name", "phone"] },
      { model: Card, attributes: ["id", "rfidUid"] },
      { model: Location, attributes: ["id", "name"] },
    ],
    order: [["createdAt", "DESC"]],
    limit: pageSize,
    offset: (page - 1) * pageSize,
  });

  // Status counts - computed over the SAME where clause (location/date
  // scoped) but WITHOUT the status filter itself, so the summary
  // always shows the full breakdown for the selected branch/date range
  // regardless of which single status the list itself is currently
  // filtered to.
  const summaryWhere = { ...where };
  delete summaryWhere.status;
  const statusCounts = await PaymentOrder.findAll({
    where: summaryWhere,
    attributes: [
      "status",
      [sequelize.fn("COUNT", sequelize.col("id")), "count"],
      [sequelize.fn("SUM", sequelize.col("amount")), "totalAmount"],
    ],
    group: ["status"],
    raw: true,
  });

  const summary = {
    pending: { count: 0, totalAmount: 0 },
    success: { count: 0, totalAmount: 0 },
    failed: { count: 0, totalAmount: 0 },
    cancelled: { count: 0, totalAmount: 0 },
    expired: { count: 0, totalAmount: 0 },
  };
  for (const row of statusCounts as any[]) {
    if (summary[row.status as keyof typeof summary]) {
      summary[row.status as keyof typeof summary] = {
        count: Number(row.count),
        totalAmount: Number(row.totalAmount ?? 0),
      };
    }
  }

  // NEW - one batch query for every order on THIS page, instead of
  // the frontend having to open a refund-preview call per row just
  // to find out "has this already been refunded" - that's exactly
  // the kind of N+1 this report must avoid, since a page can show up
  // to 100 rows. Grouped by paymentOrderId so each order's own
  // already-refunded total is a single lookup afterward, not a
  // separate query per row.
  const orderIds = rows.map((o: any) => o.id);
  const refundTotals =
    orderIds.length > 0
      ? await PaymentRefund.findAll({
          where: { paymentOrderId: { [Op.in]: orderIds }, status: "success" },
          attributes: [
            "paymentOrderId",
            [sequelize.fn("SUM", sequelize.col("amount")), "total"],
          ],
          group: ["paymentOrderId"],
          raw: true,
        })
      : [];
  const refundedByOrderId = new Map<string, number>(
    (refundTotals as any[]).map((r) => [r.paymentOrderId, Number(r.total)]),
  );

  return {
    orders: rows.map((o: any) => {
      const refundedAmount = refundedByOrderId.get(o.id) ?? 0;
      return {
        id: o.id,
        merchantOrderId: o.merchantOrderId,
        gateway: o.gateway,
        status: o.status,
        amount: Number(o.amount),
        bonusAmount: Number(o.bonusAmount),
        failureReason: o.failureReason,
        customerName: o.Customer?.name ?? null,
        customerPhone: o.Customer?.phone ?? null,
        cardRfid: o.Card?.rfidUid ?? null,
        locationId: o.locationId,
        locationName: o.Location?.name ?? "—",
        createdAt: o.createdAt,
        // NEW - lets the frontend hide/disable the Refund action
        // without a round-trip: 0 means never refunded, equal to
        // `amount` means fully refunded (nothing left to click), and
        // anything in between is a partial refund (the action stays
        // available, just for a smaller remaining amount).
        refundedAmount,
        remainingRefundable: Number(
          (Number(o.amount) - refundedAmount).toFixed(2),
        ),
      };
    }),
    summary,
    pagination: {
      page,
      pageSize,
      total: count,
      totalPages: Math.max(1, Math.ceil(count / pageSize)),
    },
  };
}

function emptyReport() {
  return {
    orders: [],
    summary: {
      pending: { count: 0, totalAmount: 0 },
      success: { count: 0, totalAmount: 0 },
      failed: { count: 0, totalAmount: 0 },
      cancelled: { count: 0, totalAmount: 0 },
      expired: { count: 0, totalAmount: 0 },
    },
    pagination: { page: 1, pageSize: 25, total: 0, totalPages: 1 },
  };
}
