// Runs the REAL EOD service against a REAL local database and prints PASS / FAIL.
// Proves the daily WhatsApp / email rows (Cash, UPI, Card, App) now add up to
// the headline Total Sale, with counter sales, app (online) sales, direct sale,
// split payments and party payments all in the mix - and shows the OLD rows
// next to the NEW ones. It CREATES AND DELETES rows (tenants named "chk-*"),
// so it refuses to run anywhere except a local DB.
//
// Run (local MySQL with all migrations + seeds applied):
//   ALLOW_TEST_DB=yes npx ts-node --transpile-only scripts/check-eod-whatsapp-split.ts
import bcrypt from "bcryptjs";

const host = process.env.DB_HOST || "localhost";
if (
  process.env.ALLOW_TEST_DB !== "yes" ||
  !["localhost", "127.0.0.1"].includes(host)
) {
  console.error(
    "Refusing to run: set ALLOW_TEST_DB=yes and use a LOCAL database (DB_HOST=localhost or 127.0.0.1).",
  );
  process.exit(2);
}

/* eslint-disable @typescript-eslint/no-var-requires */
const Tenant = require("../src/db/models/tenant").default;
const Location = require("../src/db/models/location").default;
const Role = require("../src/db/models/role").default;
const User = require("../src/db/models/user").default;
const UserLocation = require("../src/db/models/userLocation").default;
const Customer = require("../src/db/models/customer").default;
const Card = require("../src/db/models/card").default;
const WalletTransaction = require("../src/db/models/walletTransaction").default;
const PaymentSplit = require("../src/db/models/paymentSplit").default;
const InventoryItem = require("../src/db/models/inventoryItem").default;
const CashDrawerBalance = require("../src/db/models/cashDrawerBalance").default;
const Booking = require("../src/db/models/booking").default;
const BookingPayment = require("../src/db/models/bookingPayment").default;
const sequelize = require("../src/db/models/sequelize").default;
const directSaleService = require("../src/services/directSale.service").default;
const eodService = require("../src/services/eod.service").default;
const {
  computeTenderSplit,
  buildEodWhatsappValues,
} = require("../src/utils/eodTenderSplit");
const {
  registerCashDrawerHooks,
} = require("../src/services/cashDrawerHooks.service");

let failures = 0;
function check(name: string, ok: boolean, detail = "") {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok ? "" : `  ${detail}`}`);
  if (!ok) failures++;
}

async function main() {
  registerCashDrawerHooks();
  const stamp = Date.now().toString(36);
  const t = await Tenant.create({
    name: `chk-wa-${stamp}`,
    slug: `chk-wa-${stamp}`,
    plan: "enterprise",
    billingEmail: `chk-wa-${stamp}@example.com`,
    isInternal: false,
  });
  const loc = await Location.create({
    tenantId: t.id,
    name: "chk branch",
    city: "x",
  });
  for (const account of ["main", "petty"]) {
    await CashDrawerBalance.create({
      tenantId: t.id,
      locationId: loc.id,
      account,
      currentBalance: "0.00",
    });
  }
  const role = await Role.findOne({ where: { name: "cashier" } });
  const cashier = await User.create({
    tenantId: t.id,
    roleId: role.id,
    name: `chk-c-${stamp}`,
    username: `chk-c-${stamp}`,
    passwordHash: bcrypt.hashSync("Correct-Horse-1", 4),
  });
  await UserLocation.create({ userId: cashier.id, locationId: loc.id });
  const cust = await Customer.create({
    tenantId: t.id,
    locationId: loc.id,
    name: "Chk Customer",
    phone: `9${Date.now().toString().slice(-9)}`,
  });
  const card = await Card.create({
    tenantId: t.id,
    issuedLocationId: loc.id,
    rfidUid: `CHK${stamp}`,
    cardType: "customer",
    status: "active",
    mainBalance: "0.00",
    bonusBalance: "0.00",
    customerId: cust.id,
  });
  const ctx = {
    tenantId: t.id,
    userId: cashier.id,
    role: "cashier",
    locationIds: [loc.id],
  };
  const admin = {
    tenantId: t.id,
    userId: cashier.id,
    role: "tenant_super_admin",
    locationIds: [loc.id],
  };

  const tx = (type: string, mode: string, amount: string, extra: any = {}) =>
    WalletTransaction.create({
      tenantId: t.id,
      cardId: card.id,
      locationId: loc.id,
      cashierId: cashier.id,
      type,
      amountMain: type === "recharge" ? amount : "0.00",
      amountBonus: "0.00",
      finalAmount: amount,
      paymentMode: mode,
      referenceId: `chk-${type}-${Math.random().toString(36).slice(2)}`,
      balanceAfterMain: "0.00",
      balanceAfterBonus: "0.00",
      ...extra,
    });

  // 1) card money: recharges
  await tx("recharge", "CASH", "2000.00");
  await tx("recharge", "UPI", "5000.00");
  // 2) card replacement fees: one plain cash, one split 60 cash + 40 card
  await tx("reissue_fee", "CASH", "50.00");
  const mixedFee = await tx("reissue_fee", "MIXED", "100.00");
  await PaymentSplit.create({
    tenantId: t.id,
    transactionId: mixedFee.id,
    sourceType: "wallet_transaction",
    paymentMode: "CASH",
    amount: "60.00",
  });
  await PaymentSplit.create({
    tenantId: t.id,
    transactionId: mixedFee.id,
    sourceType: "wallet_transaction",
    paymentMode: "CARD",
    amount: "40.00",
  });
  // 3) direct sales: cash 15, card 5, UPI 800, and a split 30 cash + 20 UPI
  const water = await InventoryItem.create({
    tenantId: t.id,
    locationId: loc.id,
    name: "Water",
    stockQty: 500,
    salePrice: "5.00",
    costPrice: "2.00",
  });
  const sell = (qty: number, price: number, extra: any) =>
    directSaleService.createDirectSale(ctx, {
      locationId: loc.id,
      items: [
        {
          itemType: "inventory",
          inventoryItemId: water.id,
          qty,
          unitPrice: price,
        },
      ],
      ...extra,
    });
  await sell(3, 5, { paymentMode: "CASH" });
  await sell(1, 5, { paymentMode: "CARD" });
  await sell(160, 5, { paymentMode: "UPI" });
  await sell(10, 5, {
    splits: [
      { paymentMode: "CASH", amount: 30 },
      { paymentMode: "UPI", amount: 20 },
    ],
  });

  // 4) an app (online) recharge - no cashier involved
  await tx("recharge", "UPI", "1500.00", { cashierId: null });
  await tx("recharge", "CARD", "500.00", { cashierId: null });
  // 5) a recharge that was reversed (counted only when "include reversed" is on)
  const reversedRecharge = await tx("recharge", "CASH", "300.00", {
    isReversed: true,
  });
  // ...and the matching "reversal" row, exactly as card.service.ts writes it
  await tx("reversal", null as any, "300.00", {
    amountMain: "-300.00",
    paymentMode: null,
    referenceId: `reversal-${reversedRecharge.id}`,
  });
  // 6) party money: cash 3000 + UPI 2000 on a live party, and 700 cash on a
  //    party that was cancelled afterwards (voided - never counted as collected)
  const mkBooking = (status: string) =>
    Booking.create({
      tenantId: t.id,
      locationId: loc.id,
      guestName: "Chk Party",
      eventDate: "2026-12-20",
      startTime: "14:00:00",
      durationHours: "2.0",
      price: "10000.00",
      status,
    });
  const live = await mkBooking("confirmed");
  const cancelled = await mkBooking("cancelled");
  const pay = (bookingId: string, amount: string, tender: string) =>
    BookingPayment.create({
      tenantId: t.id,
      bookingId,
      amount,
      tender,
      recordedBy: cashier.id,
    });
  await pay(live.id, "3000.00", "cash");
  await pay(live.id, "2000.00", "upi");
  await pay(cancelled.id, "700.00", "cash");
  // a party refund: 500 cash handed back on the live party (stored negative, kind "refund")
  await BookingPayment.create({
    tenantId: t.id,
    bookingId: live.id,
    amount: "-500.00",
    tender: "cash",
    kind: "refund",
    recordedBy: cashier.id,
  });

  const today = new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 10);
  const summary = await eodService.getEODSummary(admin, {
    locationId: loc.id,
    startDate: today,
  });
  const fin = summary.financial;
  const old = fin.saleModes;
  const s = computeTenderSplit(fin);
  const net = Number(fin.netTotalCollection);
  console.log("\nnetTotalCollection :", net);
  console.log("OLD message rows   :", JSON.stringify(old));
  console.log("NEW message rows   :", JSON.stringify(s));

  console.log("\n--- the message now adds up ---");
  const sum = s.cash + s.upi + s.card + s.app + s.other;
  check(
    "Cash+UPI+Card+App+Other == Total Sale",
    Math.abs(sum - net) < 0.01,
    `${sum} vs ${net}`,
  );
  check(
    "helper total == netTotalCollection",
    Math.abs(s.total - net) < 0.01,
    `${s.total} vs ${net}`,
  );
  const oldSum = ["cash", "upi", "card", "app", "other"].reduce(
    (a, k) => a + Number(old[k]?.amount ?? 0),
    0,
  );
  check(
    "(proof of the bug) old rows did NOT add up to the Total",
    Math.abs(oldSum - net) > 0.01,
    `${oldSum} vs ${net}`,
  );

  console.log("\n--- each source lands in the right row ---");
  // cash: 2000 recharge + 50 fee + 60 split + 15 + 30 direct + (3000 party - 500 refund) ; reversed 300 never counted
  check(
    "App = 2000 (app UPI 1500 + app card 500)",
    s.app === 2000,
    String(s.app),
  );
  check("UPI = 5000 + 800 + 20 + 2000 party", s.upi === 7820, String(s.upi));
  check("Card = 40 split + 5 direct", s.card === 45, String(s.card));
  check(
    "Cash includes direct sale, split part and party cash net of the 500 refund (no cancelled-party 700)",
    s.cash === 2000 + 50 + 60 + 15 + 30 + 3000 - 500,
    String(s.cash),
  );
  check("Other is 0", s.other === 0, String(s.other));

  console.log("\n--- the 11 WhatsApp values (eod_daily_sale_report_v2) ---");
  const w = buildEodWhatsappValues(fin);
  console.log(JSON.stringify(w, null, 2));
  const num = (x: string) => Number(x.replace(/,/g, "").split(" ")[0]);
  check("{{3}} total == netTotalCollection", num(w.total) === net, w.total);
  check(
    "{{4}}+{{5}}+{{6}}+{{7}} == {{3}}",
    Math.abs(
      num(w.cash) +
        num(w.upi) +
        num(w.card) +
        num(w.appAndOther) -
        num(w.total),
    ) < 0.01,
  );
  check(
    "{{8}}+{{9}}+{{10}} == {{3}}",
    Math.abs(
      num(w.cardsAndRecharges) +
        num(w.directSaleAndFees) +
        num(w.party) -
        num(w.total),
    ) < 0.01,
    `${w.cardsAndRecharges}+${w.directSaleAndFees}+${w.party}`,
  );
  check(
    "{{7}} shows the app tender detail",
    w.appAndOther === "2,000 (UPI 1,500 · Card 500)",
    w.appAndOther,
  );
  check(
    "{{10}} party is net of the refund (4,500)",
    w.party === "4,500",
    w.party,
  );
  check(
    "{{9}} direct sale & fees = 150 fees + 870 sales",
    w.directSaleAndFees === "1,020",
    w.directSaleAndFees,
  );
  check(
    "{{11}} reversals is money only",
    /^[0-9,.]+$/.test(w.reversals),
    w.reversals,
  );
  check(
    "no value has a new line / tab / 4 spaces (WhatsApp rule)",
    Object.values(w).every((v) => !/[\n\t]|\s{4,}/.test(String(v))),
  );

  console.log("\n--- a day with nothing in it ---");
  const emptyLoc = await Location.create({
    tenantId: t.id,
    name: "chk empty",
    city: "x",
  });
  const emptySummary = await eodService.getEODSummary(admin, {
    locationId: emptyLoc.id,
    startDate: today,
  });
  const we = buildEodWhatsappValues(emptySummary.financial);
  check(
    "zero day: every value is exactly 0",
    Object.values(we).every((v) => v === "0"),
    JSON.stringify(we),
  );

  console.log(
    "\n--- which template is used (WhatsApp send is stubbed, nothing leaves this machine) ---",
  );
  const whatsappService = require("../src/services/whatsapp.service").default;
  const eodEmailService = require("../src/services/eodEmail.service").default;
  await loc.update({ eodWhatsappNumbers: ["919999999999"] });
  const calls: { template: string; params: string[] }[] = [];
  let failV2 = false;
  whatsappService.sendTemplateMessage = async (
    _to: string,
    template: string,
    _lang: string,
    params: string[],
  ) => {
    if (failV2) throw new Error("template error");
    calls.push({ template, params });
  };

  // default: no env var needed - the edited Meta template "eod_daily_sale_report", 11 params
  delete process.env.EOD_WHATSAPP_TEMPLATE;
  calls.length = 0;
  await eodEmailService.sendWhatsappTest(t.id, loc.id);
  check(
    "default -> template eod_daily_sale_report with 11 params",
    calls.length === 1 &&
      calls[0].template === "eod_daily_sale_report" &&
      calls[0].params.length === 11,
    JSON.stringify(calls),
  );
  check(
    "params: branch, date first, total third",
    calls[0].params[0] === "chk branch" && calls[0].params[2] === "14,520",
    JSON.stringify(calls[0].params),
  );
  const nums = calls[0].params.map((x) =>
    Number(String(x).replace(/,/g, "").split(" ")[0]),
  );
  check(
    "on the wire: Cash+UPI+Card+App & Other == Total",
    Math.abs(nums[3] + nums[4] + nums[5] + nums[6] - nums[2]) < 0.01,
    JSON.stringify(calls[0].params),
  );
  check(
    "on the wire: Cards + Direct Sale + Party == Total",
    Math.abs(nums[7] + nums[8] + nums[9] - nums[2]) < 0.01,
    JSON.stringify(calls[0].params),
  );
  check(
    "no param has a new line / tab / 4 spaces",
    calls[0].params.every((x) => !/[\n\t]|\s{4,}/.test(String(x))),
  );

  // optional override by env (only if a different template is ever used)
  process.env.EOD_WHATSAPP_TEMPLATE = "some_other_template";
  calls.length = 0;
  await eodEmailService.sendWhatsappTest(t.id, loc.id);
  check(
    "env override changes only the template name",
    calls.length === 1 &&
      calls[0].template === "some_other_template" &&
      calls[0].params.length === 11,
    JSON.stringify(calls),
  );
  delete process.env.EOD_WHATSAPP_TEMPLATE;

  // a Meta/WhatsApp error is surfaced, not swallowed (the test button shows it; the scheduled send logs it per number)
  failV2 = true;
  let threw = false;
  try {
    await eodEmailService.sendWhatsappTest(t.id, loc.id);
  } catch {
    threw = true;
  }
  check("send error is thrown to the caller (not hidden)", threw);
  failV2 = false;

  // cleanup (this script only ever runs against a local DB)
  await sequelize.query("SET FOREIGN_KEY_CHECKS=0");
  for (const m of [
    BookingPayment,
    Booking,
    PaymentSplit,
    WalletTransaction,
    InventoryItem,
    Card,
    Customer,
    CashDrawerBalance,
    User,
    Location,
  ]) {
    await m.destroy({ where: { tenantId: t.id }, force: true }).catch(() => {});
  }
  await UserLocation.destroy({
    where: { userId: cashier.id },
    force: true,
  }).catch(() => {});
  await sequelize.query("SET FOREIGN_KEY_CHECKS=1");
  console.log(failures === 0 ? "\nALL PASS" : `\n${failures} FAILED`);
  await sequelize.close();
  process.exit(failures ? 1 : 0);
}
main().catch((e) => {
  console.error(e);
  process.exit(1);
});
