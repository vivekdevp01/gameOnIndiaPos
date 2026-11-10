// import { QueryTypes } from "sequelize";
// import { randomUUID } from "crypto";
// import sequelize from "../db/models/sequelize";
// import Tenant from "../db/models/tenant";
// import whatsappService from "./whatsapp.service";
// import { BadRequestError, NotFoundError } from "../utils/errors/app.error";

// // ---------------------------------------------------------------------------
// // Birthday wish automation.
// //
// // Every day (between 10:00 and 19:59 IST) a scheduler tick asks: "whose
// // birthday is exactly N days from today (IST)?" and sends each of them ONE
// // WhatsApp template message inviting them to book a party at the branch.
// //
// // Safety properties (all enforced in the database, not in memory):
// //  - birthday_wish_log has UNIQUE(customer_id, birthday_year). A customer is
// //    "claimed" by inserting their row BEFORE the message goes out, so two
// //    server instances, a restart mid-run, or the 15-minute tick re-running
// //    can never double-send.
// //  - A crash after claiming but before the send result is recorded leaves
// //    the row in 'sending'. That row is deliberately NOT retried (we cannot
// //    know whether Meta accepted it) - a missed wish is better than a
// //    duplicate one.
// //  - A genuine send failure is retried at most 3 times, 30+ minutes apart.
// //  - "Template not found / not approved yet" errors do not burn attempts:
// //    the claim is released and the whole run stops.
// //  - The whole feature is OFF per tenant until an admin switches it on.
// // ---------------------------------------------------------------------------

// const MONTHS = [
//   "Jan",
//   "Feb",
//   "Mar",
//   "Apr",
//   "May",
//   "Jun",
//   "Jul",
//   "Aug",
//   "Sep",
//   "Oct",
//   "Nov",
//   "Dec",
// ];

// // Marketing-conversation rate used ONLY for the on-screen cost estimate
// // (INR, excl. GST). It is an estimate from public sources, not Meta's
// // invoice.
// const EST_COST_PER_MESSAGE_INR = 0.8631;

// const SEND_WINDOW_START_HOUR_IST = 10;
// const SEND_WINDOW_END_HOUR_IST = 19; // last tick allowed in the 19:xx hour
// const MAX_PER_RUN = 500;
// const MAX_ATTEMPTS = 3;
// const RETRY_AFTER_MINUTES = 30;
// const DELAY_BETWEEN_SENDS_MS = 200;

// export interface BirthdayWishSettings {
//   enabled: boolean;
//   daysBefore: number;
//   activeMonths: number; // 0 = every customer with a DOB, no activity filter
// }

// interface YMD {
//   y: number;
//   m: number; // 1-12
//   d: number;
// }

// interface Candidate {
//   customerId: string;
//   name: string;
//   phone: string;
//   dob: string;
//   locationId: string;
//   branchName: string;
// }

// const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// // "Now" in Asia/Kolkata, independent of the server's own timezone
// // (Railway servers run in UTC).
// function nowIST(): { ymd: YMD; hour: number } {
//   const parts = new Intl.DateTimeFormat("en-GB", {
//     timeZone: "Asia/Kolkata",
//     year: "numeric",
//     month: "2-digit",
//     day: "2-digit",
//     hour: "2-digit",
//     hourCycle: "h23",
//   }).formatToParts(new Date());
//   const get = (t: string) =>
//     Number(parts.find((p) => p.type === t)?.value ?? "0");
//   return {
//     ymd: { y: get("year"), m: get("month"), d: get("day") },
//     hour: get("hour"),
//   };
// }

// function addDays(ymd: YMD, days: number): YMD {
//   const dt = new Date(Date.UTC(ymd.y, ymd.m - 1, ymd.d + days));
//   return {
//     y: dt.getUTCFullYear(),
//     m: dt.getUTCMonth() + 1,
//     d: dt.getUTCDate(),
//   };
// }

// const pad = (n: number) => String(n).padStart(2, "0");
// const toIso = (v: YMD) => `${v.y}-${pad(v.m)}-${pad(v.d)}`;
// const isLeap = (y: number) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
// const dateLabel = (v: YMD) => `${v.d} ${MONTHS[v.m - 1]}`;

// // First word of the stored name, tidy-cased. WhatsApp template parameters
// // must be non-empty, so fall back to a neutral word.
// function firstName(full: string): string {
//   const first = (full || "").trim().split(/\s+/)[0] || "";
//   const cleaned = first.replace(/[^\p{L}\p{N}'.-]/gu, "").slice(0, 30);
//   if (!cleaned) return "there";
//   return cleaned.charAt(0).toUpperCase() + cleaned.slice(1).toLowerCase();
// }

// // Accepts a 10-digit Indian mobile (6-9 start) or 12 digits with the 91
// // prefix. Anything else is not sent (and is logged as skipped).
// function isSendablePhone(raw: string): boolean {
//   const digits = (raw || "").replace(/[^0-9]/g, "");
//   if (digits.length === 10) return /^[6-9]/.test(digits);
//   if (digits.length === 12 && digits.startsWith("91"))
//     return /^[6-9]/.test(digits.slice(2));
//   return false;
// }

// // Errors meaning "the template itself is not usable yet" - not the
// // customer's fault, so no attempt is consumed and the run stops.
// function isTemplateProblem(message: string): boolean {
//   return /template|132000|132001|132005|132007|132012|132015|132016|not configured/i.test(
//     message,
//   );
// }

// class BirthdayWishService {
//   // ---- settings -----------------------------------------------------------

//   async getSettings(tenantId: string): Promise<BirthdayWishSettings> {
//     const rows = await sequelize.query<any>(
//       `SELECT enabled, days_before AS daysBefore, active_months AS activeMonths
//        FROM birthday_wish_settings WHERE tenant_id = :tenantId LIMIT 1`,
//       { replacements: { tenantId }, type: QueryTypes.SELECT },
//     );
//     const r = rows[0];
//     if (!r) return { enabled: false, daysBefore: 3, activeMonths: 12 };
//     return {
//       enabled: !!r.enabled,
//       daysBefore: Number(r.daysBefore),
//       activeMonths: Number(r.activeMonths),
//     };
//   }

//   async saveSettings(
//     tenantId: string,
//     userId: string,
//     data: BirthdayWishSettings,
//   ): Promise<BirthdayWishSettings> {
//     await sequelize.query(
//       `INSERT INTO birthday_wish_settings
//          (id, tenant_id, enabled, days_before, active_months, updated_by)
//        VALUES (:id, :tenantId, :enabled, :daysBefore, :activeMonths, :userId)
//        ON DUPLICATE KEY UPDATE
//          enabled = VALUES(enabled),
//          days_before = VALUES(days_before),
//          active_months = VALUES(active_months),
//          updated_by = VALUES(updated_by)`,
//       {
//         replacements: {
//           id: randomUUID(),
//           tenantId,
//           enabled: data.enabled ? 1 : 0,
//           daysBefore: data.daysBefore,
//           activeMonths: data.activeMonths,
//           userId,
//         },
//         type: QueryTypes.INSERT,
//       },
//     );
//     return this.getSettings(tenantId);
//   }

//   // ---- candidates ---------------------------------------------------------

//   // Customers whose birthday falls on `target` (IST) and who may be messaged.
//   // `excludeDone` hides customers already sent / being sent / skipped / out
//   // of retries - the live run uses it so repeated ticks cost almost nothing.
//   private async findCandidates(
//     tenantId: string,
//     settings: BirthdayWishSettings,
//     today: YMD,
//     target: YMD,
//     excludeDone: boolean,
//   ): Promise<{ rows: Candidate[]; optedOut: number }> {
//     // A 29 Feb birthday is celebrated on 28 Feb in non-leap years.
//     const leapFallback = target.m === 2 && target.d === 28 && !isLeap(target.y);
//     const since = new Date(
//       Date.UTC(today.y, today.m - 1 - settings.activeMonths, today.d),
//     );
//     const sinceIso = since.toISOString().slice(0, 10);
//     const bookingFrom = toIso(today);
//     const bookingTo = toIso(addDays(target, 30));

//     const base = `
//       FROM customers c
//       JOIN locations l ON l.id = c.location_id
//       WHERE c.tenant_id = :tenantId
//         AND c.deleted_at IS NULL
//         AND l.status = 'active'
//         AND c.dob IS NOT NULL
//         AND c.phone IS NOT NULL AND c.phone <> ''
//         AND MONTH(c.dob) = :m
//         AND (DAY(c.dob) = :d
//              OR (:leapFallback = 1 AND MONTH(c.dob) = 2 AND DAY(c.dob) = 29))`;

//     const replacements: Record<string, unknown> = {
//       tenantId,
//       m: target.m,
//       d: target.d,
//       leapFallback: leapFallback ? 1 : 0,
//       year: target.y,
//       since: sinceIso,
//       bookingFrom,
//       bookingTo,
//       maxAttempts: MAX_ATTEMPTS,
//     };

//     const optedOutRows = await sequelize.query<any>(
//       `SELECT COUNT(*) AS n ${base} AND c.marketing_opt_out = 1`,
//       { replacements, type: QueryTypes.SELECT },
//     );

//     const activeFilter =
//       settings.activeMonths > 0
//         ? `AND (c.created_at >= :since OR EXISTS (
//               SELECT 1 FROM cards cd
//               JOIN wallet_transactions wt ON wt.card_id = cd.id
//               WHERE cd.customer_id = c.id AND wt.created_at >= :since))`
//         : "";

//     // Someone who already has a live birthday-party booking coming up does
//     // not need an invitation to book one.
//     const bookingFilter = `AND NOT EXISTS (
//         SELECT 1 FROM bookings b
//         WHERE b.customer_id = c.id
//           AND b.category = 'birthday_party'
//           AND b.status IN ('requested', 'confirmed')
//           AND b.event_date BETWEEN :bookingFrom AND :bookingTo)`;

//     const doneFilter = excludeDone
//       ? `AND NOT EXISTS (
//           SELECT 1 FROM birthday_wish_log w
//           WHERE w.customer_id = c.id AND w.birthday_year = :year
//             AND (w.status IN ('sent', 'sending', 'skipped')
//                  OR w.attempts >= :maxAttempts))`
//       : "";

//     const rows = await sequelize.query<Candidate>(
//       `SELECT c.id AS customerId, c.name AS name, c.phone AS phone,
//               c.dob AS dob, c.location_id AS locationId, l.name AS branchName
//        ${base}
//          AND c.marketing_opt_out = 0
//          ${activeFilter}
//          ${bookingFilter}
//          ${doneFilter}
//        ORDER BY c.name ASC
//        LIMIT ${MAX_PER_RUN + 1}`,
//       { replacements, type: QueryTypes.SELECT },
//     );

//     return { rows, optedOut: Number(optedOutRows[0]?.n ?? 0) };
//   }

//   // ---- preview (no sending, no writes) -------------------------------------

//   async preview(tenantId: string) {
//     const settings = await this.getSettings(tenantId);
//     const { ymd: today } = nowIST();
//     const target = addDays(today, settings.daysBefore);
//     const { rows, optedOut } = await this.findCandidates(
//       tenantId,
//       settings,
//       today,
//       target,
//       true,
//     );
//     const eligible = Math.min(rows.length, MAX_PER_RUN);
//     return {
//       settings,
//       today: toIso(today),
//       targetBirthdayDate: toIso(target),
//       eligibleCount: eligible,
//       cappedAtMax: rows.length > MAX_PER_RUN,
//       optedOutCount: optedOut,
//       estimatedCostInr: Number(
//         (eligible * EST_COST_PER_MESSAGE_INR).toFixed(2),
//       ),
//       costNote: `Estimate at about Rs ${EST_COST_PER_MESSAGE_INR} per marketing message, GST extra`,
//       whatsappConfigured: whatsappService.isConfigured(),
//       sample: rows.slice(0, 10).map((r) => ({
//         name: r.name,
//         phone: r.phone.replace(/.(?=.{4})/g, "*"),
//         branch: r.branchName,
//       })),
//     };
//   }

//   // ---- the actual run ------------------------------------------------------

//   async runForTenant(
//     tenantId: string,
//     trigger: "auto" | "manual",
//   ): Promise<{
//     ran: boolean;
//     reason?: string;
//     sent: number;
//     failed: number;
//     skipped: number;
//     candidates: number;
//   }> {
//     const empty = { sent: 0, failed: 0, skipped: 0, candidates: 0 };
//     const settings = await this.getSettings(tenantId);
//     if (trigger === "auto" && !settings.enabled)
//       return { ran: false, reason: "disabled", ...empty };

//     // The WhatsApp number belongs to the company, so (like the EOD report)
//     // only internal tenants may send through it.
//     const tenant = await Tenant.findByPk(tenantId);
//     if (!tenant) throw new NotFoundError("Tenant not found");
//     if (!tenant.isInternal || tenant.status !== "active")
//       return { ran: false, reason: "tenant_not_eligible", ...empty };

//     if (!whatsappService.isConfigured())
//       return { ran: false, reason: "whatsapp_not_configured", ...empty };

//     const { ymd: today } = nowIST();
//     const target = addDays(today, settings.daysBefore);
//     const { rows } = await this.findCandidates(
//       tenantId,
//       settings,
//       today,
//       target,
//       true,
//     );
//     const batch = rows.slice(0, MAX_PER_RUN);
//     const targetIso = toIso(target);
//     const label = dateLabel(target);

//     let sent = 0;
//     let failed = 0;
//     let skipped = 0;
//     let consecutiveFailures = 0;

//     for (const c of batch) {
//       const claimId = await this.claim(tenantId, c, target, targetIso, trigger);
//       if (!claimId) continue; // someone else (or an earlier tick) has it

//       if (!isSendablePhone(c.phone)) {
//         await this.finish(claimId, "skipped", "invalid_phone");
//         skipped++;
//         continue;
//       }

//       try {
//         await whatsappService.sendBirthdayWish(c.phone, {
//           customerName: firstName(c.name),
//           branchLabel: c.branchName,
//           dateLabel: label,
//         });
//         await this.finish(claimId, "sent", null);
//         sent++;
//         consecutiveFailures = 0;
//       } catch (err: any) {
//         const msg = String(err?.message ?? err).slice(0, 250);
//         if (isTemplateProblem(msg)) {
//           // Not the customer's fault - release the claim, stop the run.
//           await sequelize.query(
//             `DELETE FROM birthday_wish_log WHERE id = :id`,
//             {
//               replacements: { id: claimId },
//               type: QueryTypes.DELETE,
//             },
//           );
//           console.error("[birthday-wish] template problem, run stopped:", msg);
//           return {
//             ran: true,
//             reason: "template_unavailable",
//             sent,
//             failed,
//             skipped,
//             candidates: batch.length,
//           };
//         }
//         await this.finish(claimId, "failed", msg);
//         failed++;
//         consecutiveFailures++;
//         if (consecutiveFailures >= 5) {
//           console.error("[birthday-wish] 5 failures in a row, run stopped");
//           break;
//         }
//       }
//       await sleep(DELAY_BETWEEN_SENDS_MS);
//     }

//     return { ran: true, sent, failed, skipped, candidates: batch.length };
//   }

//   // Atomically take ownership of one (customer, year). Returns the log row
//   // id when WE own the send, or null when it is already handled elsewhere.
//   private async claim(
//     tenantId: string,
//     c: Candidate,
//     target: YMD,
//     targetIso: string,
//     trigger: "auto" | "manual",
//   ): Promise<string | null> {
//     const id = randomUUID();
//     const [, inserted]: any = await sequelize.query(
//       `INSERT IGNORE INTO birthday_wish_log
//          (id, tenant_id, location_id, customer_id, birthday_year,
//           birthday_date, phone, status, attempts, trigger_type)
//        VALUES (:id, :tenantId, :locationId, :customerId, :year,
//                :birthdayDate, :phone, 'sending', 1, :trigger)`,
//       {
//         replacements: {
//           id,
//           tenantId,
//           locationId: c.locationId,
//           customerId: c.customerId,
//           year: target.y,
//           birthdayDate: targetIso,
//           phone: c.phone.slice(0, 20),
//           trigger,
//         },
//         type: QueryTypes.INSERT,
//       },
//     );
//     if (inserted === 1) return id;

//     // Row exists. Only a previously FAILED one, with attempts left and old
//     // enough, may be taken over for a retry.
//     const [, updated]: any = await sequelize.query(
//       `UPDATE birthday_wish_log
//          SET status = 'sending', attempts = attempts + 1, error = NULL,
//              trigger_type = :trigger
//        WHERE customer_id = :customerId AND birthday_year = :year
//          AND status = 'failed' AND attempts < :maxAttempts
//          AND updated_at < (NOW() - INTERVAL ${RETRY_AFTER_MINUTES} MINUTE)`,
//       {
//         replacements: {
//           customerId: c.customerId,
//           year: target.y,
//           maxAttempts: MAX_ATTEMPTS,
//           trigger,
//         },
//         type: QueryTypes.UPDATE,
//       },
//     );
//     if (Number(updated) !== 1) return null;
//     const rows = await sequelize.query<any>(
//       `SELECT id FROM birthday_wish_log
//        WHERE customer_id = :customerId AND birthday_year = :year LIMIT 1`,
//       {
//         replacements: { customerId: c.customerId, year: target.y },
//         type: QueryTypes.SELECT,
//       },
//     );
//     return rows[0]?.id ?? null;
//   }

//   private async finish(
//     id: string,
//     status: "sent" | "failed" | "skipped",
//     error: string | null,
//   ) {
//     await sequelize.query(
//       `UPDATE birthday_wish_log
//          SET status = :status, error = :error,
//              sent_at = CASE WHEN :status = 'sent' THEN NOW() ELSE sent_at END
//        WHERE id = :id`,
//       { replacements: { id, status, error }, type: QueryTypes.UPDATE },
//     );
//   }

//   // ---- scheduler entry point ----------------------------------------------

//   // Called every 15 minutes. Does real work only inside the daytime send
//   // window, and only for tenants that switched the feature on.
//   async runDueTick(): Promise<{
//     tenants: number;
//     sent: number;
//     failed: number;
//   }> {
//     const { hour } = nowIST();
//     if (hour < SEND_WINDOW_START_HOUR_IST || hour > SEND_WINDOW_END_HOUR_IST)
//       return { tenants: 0, sent: 0, failed: 0 };

//     const tenants = await sequelize.query<{ tenantId: string }>(
//       `SELECT tenant_id AS tenantId FROM birthday_wish_settings WHERE enabled = 1`,
//       { type: QueryTypes.SELECT },
//     );
//     let sent = 0;
//     let failed = 0;
//     for (const t of tenants) {
//       try {
//         const r = await this.runForTenant(t.tenantId, "auto");
//         sent += r.sent;
//         failed += r.failed;
//         if (r.sent > 0 || r.failed > 0 || r.reason === "template_unavailable") {
//           console.log(
//             `[birthday-wish] tenant ${t.tenantId}: sent ${r.sent}, failed ${r.failed}, skipped ${r.skipped}${r.reason ? `, ${r.reason}` : ""}`,
//           );
//         }
//       } catch (err) {
//         console.error(`[birthday-wish] tenant ${t.tenantId} failed:`, err);
//       }
//     }
//     return { tenants: tenants.length, sent, failed };
//   }

//   // ---- one-off test message -------------------------------------------------

//   // Sends ONE real message with sample values to a number the owner types in
//   // (normally their own), so the approved template can be checked end to end
//   // before the automation is switched on for customers. Writes nothing to
//   // the log and never touches customers.
//   async sendTest(tenantId: string, phone: string) {
//     if (!whatsappService.isConfigured())
//       throw new BadRequestError(
//         "WhatsApp is not configured on the server (WHATSAPP_ACCESS_TOKEN / WHATSAPP_PHONE_NUMBER_ID)",
//       );
//     const tenant = await Tenant.findByPk(tenantId);
//     if (!tenant) throw new NotFoundError("Tenant not found");
//     if (!tenant.isInternal || tenant.status !== "active")
//       throw new BadRequestError("This company cannot send WhatsApp messages");
//     if (!isSendablePhone(phone))
//       throw new BadRequestError("Enter a valid 10-digit Indian mobile number");

//     const loc = await sequelize.query<{ name: string }>(
//       `SELECT name FROM locations WHERE tenant_id = :tenantId AND status = 'active'
//        ORDER BY created_at ASC LIMIT 1`,
//       { replacements: { tenantId }, type: QueryTypes.SELECT },
//     );
//     const target = addDays(nowIST().ymd, 3);
//     const sample = {
//       customerName: "Test",
//       branchLabel: loc[0]?.name ?? "GAME ON",
//       dateLabel: dateLabel(target),
//     };
//     try {
//       await whatsappService.sendBirthdayWish(phone, sample);
//     } catch (err: any) {
//       throw new BadRequestError(
//         `WhatsApp rejected the test message: ${String(err?.message ?? err).slice(0, 200)}`,
//       );
//     }
//     return { sentTo: phone.replace(/.(?=.{4})/g, "*"), sample };
//   }

//   // ---- log + opt-out ---------------------------------------------------------

//   async listLog(tenantId: string, limit = 50) {
//     const safe = Math.min(Math.max(Math.floor(limit) || 50, 1), 200);
//     const rows = await sequelize.query<any>(
//       `SELECT w.id, w.status, w.attempts, w.trigger_type AS triggerType,
//               w.error, w.birthday_date AS birthdayDate, w.sent_at AS sentAt,
//               w.created_at AS createdAt, c.name AS customerName,
//               l.name AS branchName
//        FROM birthday_wish_log w
//        LEFT JOIN customers c ON c.id = w.customer_id
//        LEFT JOIN locations l ON l.id = w.location_id
//        WHERE w.tenant_id = :tenantId
//        ORDER BY w.created_at DESC
//        LIMIT ${safe}`,
//       { replacements: { tenantId }, type: QueryTypes.SELECT },
//     );
//     const totals = await sequelize.query<any>(
//       `SELECT status, COUNT(*) AS n FROM birthday_wish_log
//        WHERE tenant_id = :tenantId AND birthday_year = :year GROUP BY status`,
//       {
//         replacements: { tenantId, year: nowIST().ymd.y },
//         type: QueryTypes.SELECT,
//       },
//     );
//     const thisYear: Record<string, number> = {};
//     for (const t of totals) thisYear[t.status] = Number(t.n);
//     return { rows, thisYear };
//   }

//   async setOptOut(
//     tenantId: string,
//     customerId: string,
//     optOut: boolean,
//     allowedLocationIds: string[] | null,
//   ) {
//     const rows = await sequelize.query<any>(
//       `SELECT id, location_id AS locationId FROM customers
//        WHERE id = :customerId AND tenant_id = :tenantId AND deleted_at IS NULL
//        LIMIT 1`,
//       { replacements: { customerId, tenantId }, type: QueryTypes.SELECT },
//     );
//     const c = rows[0];
//     if (!c) throw new NotFoundError("Customer not found");
//     if (allowedLocationIds && !allowedLocationIds.includes(c.locationId))
//       throw new BadRequestError("This customer belongs to another branch");
//     await sequelize.query(
//       `UPDATE customers SET marketing_opt_out = :v WHERE id = :customerId`,
//       {
//         replacements: { v: optOut ? 1 : 0, customerId },
//         type: QueryTypes.UPDATE,
//       },
//     );
//     return { customerId, marketingOptOut: optOut };
//   }
// }

// export default new BirthdayWishService();

import { QueryTypes } from "sequelize";
import { randomUUID } from "crypto";
import sequelize from "../db/models/sequelize";
import Tenant from "../db/models/tenant";
import whatsappService from "./whatsapp.service";
import { BadRequestError, NotFoundError } from "../utils/errors/app.error";

// ---------------------------------------------------------------------------
// Birthday wish automation.
//
// Every day (between 10:00 and 19:59 IST) a scheduler tick asks: "whose
// birthday is exactly N days from today (IST)?" and sends each of them ONE
// WhatsApp template message inviting them to book a party at the branch.
//
// Safety properties (all enforced in the database, not in memory):
//  - birthday_wish_log has UNIQUE(customer_id, birthday_year). A customer is
//    "claimed" by inserting their row BEFORE the message goes out, so two
//    server instances, a restart mid-run, or the 15-minute tick re-running
//    can never double-send.
//  - A crash after claiming but before the send result is recorded leaves
//    the row in 'sending'. That row is deliberately NOT retried (we cannot
//    know whether Meta accepted it) - a missed wish is better than a
//    duplicate one.
//  - A genuine send failure is retried at most 3 times, 30+ minutes apart.
//  - "Template not found / not approved yet" errors do not burn attempts:
//    the claim is released and the whole run stops.
//  - The whole feature is OFF per tenant until an admin switches it on.
// ---------------------------------------------------------------------------

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

// Marketing-conversation rate used ONLY for the on-screen cost estimate
// (INR, excl. GST). It is an estimate from public sources, not Meta's
// invoice.
const EST_COST_PER_MESSAGE_INR = 0.8631;

const SEND_WINDOW_START_HOUR_IST = 10;
const SEND_WINDOW_END_HOUR_IST = 19; // last tick allowed in the 19:xx hour
const MAX_PER_RUN = 500;
const MAX_ATTEMPTS = 3;
const RETRY_AFTER_MINUTES = 30;
const DELAY_BETWEEN_SENDS_MS = 200;

export interface BirthdayWishSettings {
  enabled: boolean;
  daysBefore: number;
  activeMonths: number; // 0 = every customer with a DOB, no activity filter
}

interface YMD {
  y: number;
  m: number; // 1-12
  d: number;
}

interface LogQuery {
  page?: number;
  pageSize?: number;
  status?: string | null;
  allowedLocationIds?: string[] | null;
}

interface Candidate {
  customerId: string;
  name: string;
  phone: string;
  dob: string;
  locationId: string;
  branchName: string;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// "Now" in Asia/Kolkata, independent of the server's own timezone
// (Railway servers run in UTC).
function nowIST(): { ymd: YMD; hour: number } {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date());
  const get = (t: string) =>
    Number(parts.find((p) => p.type === t)?.value ?? "0");
  return {
    ymd: { y: get("year"), m: get("month"), d: get("day") },
    hour: get("hour"),
  };
}

function addDays(ymd: YMD, days: number): YMD {
  const dt = new Date(Date.UTC(ymd.y, ymd.m - 1, ymd.d + days));
  return {
    y: dt.getUTCFullYear(),
    m: dt.getUTCMonth() + 1,
    d: dt.getUTCDate(),
  };
}

const pad = (n: number) => String(n).padStart(2, "0");
const toIso = (v: YMD) => `${v.y}-${pad(v.m)}-${pad(v.d)}`;
const isLeap = (y: number) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
const dateLabel = (v: YMD) => `${v.d} ${MONTHS[v.m - 1]}`;

// First word of the stored name, tidy-cased. WhatsApp template parameters
// must be non-empty, so fall back to a neutral word.
function firstName(full: string): string {
  const first = (full || "").trim().split(/\s+/)[0] || "";
  const cleaned = first.replace(/[^\p{L}\p{N}'.-]/gu, "").slice(0, 30);
  if (!cleaned) return "there";
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1).toLowerCase();
}

// Accepts a 10-digit Indian mobile (6-9 start) or 12 digits with the 91
// prefix. Anything else is not sent (and is logged as skipped).
function isSendablePhone(raw: string): boolean {
  const digits = (raw || "").replace(/[^0-9]/g, "");
  if (digits.length === 10) return /^[6-9]/.test(digits);
  if (digits.length === 12 && digits.startsWith("91"))
    return /^[6-9]/.test(digits.slice(2));
  return false;
}

// Errors meaning "the template itself is not usable yet" - not the
// customer's fault, so no attempt is consumed and the run stops.
function isTemplateProblem(message: string): boolean {
  return /template|132000|132001|132005|132007|132012|132015|132016|not configured/i.test(
    message,
  );
}

class BirthdayWishService {
  // ---- settings -----------------------------------------------------------

  async getSettings(tenantId: string): Promise<BirthdayWishSettings> {
    const rows = await sequelize.query<any>(
      `SELECT enabled, days_before AS daysBefore, active_months AS activeMonths
       FROM birthday_wish_settings WHERE tenant_id = :tenantId LIMIT 1`,
      { replacements: { tenantId }, type: QueryTypes.SELECT },
    );
    const r = rows[0];
    if (!r) return { enabled: false, daysBefore: 3, activeMonths: 12 };
    return {
      enabled: !!r.enabled,
      daysBefore: Number(r.daysBefore),
      activeMonths: Number(r.activeMonths),
    };
  }

  async saveSettings(
    tenantId: string,
    userId: string,
    data: BirthdayWishSettings,
  ): Promise<BirthdayWishSettings> {
    await sequelize.query(
      `INSERT INTO birthday_wish_settings
         (id, tenant_id, enabled, days_before, active_months, updated_by)
       VALUES (:id, :tenantId, :enabled, :daysBefore, :activeMonths, :userId)
       ON DUPLICATE KEY UPDATE
         enabled = VALUES(enabled),
         days_before = VALUES(days_before),
         active_months = VALUES(active_months),
         updated_by = VALUES(updated_by)`,
      {
        replacements: {
          id: randomUUID(),
          tenantId,
          enabled: data.enabled ? 1 : 0,
          daysBefore: data.daysBefore,
          activeMonths: data.activeMonths,
          userId,
        },
        type: QueryTypes.INSERT,
      },
    );
    return this.getSettings(tenantId);
  }

  // ---- candidates ---------------------------------------------------------

  // Customers whose birthday falls on `target` (IST) and who may be messaged.
  // `excludeDone` hides customers already sent / being sent / skipped / out
  // of retries - the live run uses it so repeated ticks cost almost nothing.
  private async findCandidates(
    tenantId: string,
    settings: BirthdayWishSettings,
    today: YMD,
    target: YMD,
    excludeDone: boolean,
  ): Promise<{ rows: Candidate[]; optedOut: number }> {
    // A 29 Feb birthday is celebrated on 28 Feb in non-leap years.
    const leapFallback = target.m === 2 && target.d === 28 && !isLeap(target.y);
    const since = new Date(
      Date.UTC(today.y, today.m - 1 - settings.activeMonths, today.d),
    );
    const sinceIso = since.toISOString().slice(0, 10);
    const bookingFrom = toIso(today);
    const bookingTo = toIso(addDays(target, 30));

    const base = `
      FROM customers c
      JOIN locations l ON l.id = c.location_id
      WHERE c.tenant_id = :tenantId
        AND c.deleted_at IS NULL
        AND l.status = 'active'
        AND c.dob IS NOT NULL
        AND c.phone IS NOT NULL AND c.phone <> ''
        AND MONTH(c.dob) = :m
        AND (DAY(c.dob) = :d
             OR (:leapFallback = 1 AND MONTH(c.dob) = 2 AND DAY(c.dob) = 29))`;

    const replacements: Record<string, unknown> = {
      tenantId,
      m: target.m,
      d: target.d,
      leapFallback: leapFallback ? 1 : 0,
      year: target.y,
      since: sinceIso,
      bookingFrom,
      bookingTo,
      maxAttempts: MAX_ATTEMPTS,
    };

    const optedOutRows = await sequelize.query<any>(
      `SELECT COUNT(*) AS n ${base} AND c.marketing_opt_out = 1`,
      { replacements, type: QueryTypes.SELECT },
    );

    const activeFilter =
      settings.activeMonths > 0
        ? `AND (c.created_at >= :since OR EXISTS (
              SELECT 1 FROM cards cd
              JOIN wallet_transactions wt ON wt.card_id = cd.id
              WHERE cd.customer_id = c.id AND wt.created_at >= :since))`
        : "";

    // Someone who already has a live birthday-party booking coming up does
    // not need an invitation to book one.
    const bookingFilter = `AND NOT EXISTS (
        SELECT 1 FROM bookings b
        WHERE b.customer_id = c.id
          AND b.category = 'birthday_party'
          AND b.status IN ('requested', 'confirmed')
          AND b.event_date BETWEEN :bookingFrom AND :bookingTo)`;

    const doneFilter = excludeDone
      ? `AND NOT EXISTS (
          SELECT 1 FROM birthday_wish_log w
          WHERE w.customer_id = c.id AND w.birthday_year = :year
            AND (w.status IN ('sent', 'sending', 'skipped')
                 OR w.attempts >= :maxAttempts))`
      : "";

    const rows = await sequelize.query<Candidate>(
      `SELECT c.id AS customerId, c.name AS name, c.phone AS phone,
              c.dob AS dob, c.location_id AS locationId, l.name AS branchName
       ${base}
         AND c.marketing_opt_out = 0
         ${activeFilter}
         ${bookingFilter}
         ${doneFilter}
       ORDER BY c.name ASC
       LIMIT ${MAX_PER_RUN + 1}`,
      { replacements, type: QueryTypes.SELECT },
    );

    return { rows, optedOut: Number(optedOutRows[0]?.n ?? 0) };
  }

  // ---- preview (no sending, no writes) -------------------------------------

  async preview(tenantId: string) {
    const settings = await this.getSettings(tenantId);
    const { ymd: today } = nowIST();
    const target = addDays(today, settings.daysBefore);
    const { rows, optedOut } = await this.findCandidates(
      tenantId,
      settings,
      today,
      target,
      true,
    );
    const eligible = Math.min(rows.length, MAX_PER_RUN);
    return {
      settings,
      today: toIso(today),
      targetBirthdayDate: toIso(target),
      eligibleCount: eligible,
      cappedAtMax: rows.length > MAX_PER_RUN,
      optedOutCount: optedOut,
      estimatedCostInr: Number(
        (eligible * EST_COST_PER_MESSAGE_INR).toFixed(2),
      ),
      costNote: `Estimate at about Rs ${EST_COST_PER_MESSAGE_INR} per marketing message, GST extra`,
      whatsappConfigured: whatsappService.isConfigured(),
      // The whole eligible list (max 500, masked numbers) - the screen pages
      // through it, so nothing is hidden behind "...and N more".
      sample: rows.slice(0, MAX_PER_RUN).map((r) => ({
        name: r.name,
        phone: r.phone.replace(/.(?=.{4})/g, "*"),
        branch: r.branchName,
      })),
    };
  }

  // ---- the actual run ------------------------------------------------------

  async runForTenant(
    tenantId: string,
    trigger: "auto" | "manual",
  ): Promise<{
    ran: boolean;
    reason?: string;
    sent: number;
    failed: number;
    skipped: number;
    candidates: number;
  }> {
    const empty = { sent: 0, failed: 0, skipped: 0, candidates: 0 };
    const settings = await this.getSettings(tenantId);
    if (trigger === "auto" && !settings.enabled)
      return { ran: false, reason: "disabled", ...empty };

    // The WhatsApp number belongs to the company, so (like the EOD report)
    // only internal tenants may send through it.
    const tenant = await Tenant.findByPk(tenantId);
    if (!tenant) throw new NotFoundError("Tenant not found");
    if (!tenant.isInternal || tenant.status !== "active")
      return { ran: false, reason: "tenant_not_eligible", ...empty };

    if (!whatsappService.isConfigured())
      return { ran: false, reason: "whatsapp_not_configured", ...empty };

    const { ymd: today } = nowIST();
    const target = addDays(today, settings.daysBefore);
    const { rows } = await this.findCandidates(
      tenantId,
      settings,
      today,
      target,
      true,
    );
    const batch = rows.slice(0, MAX_PER_RUN);
    const targetIso = toIso(target);
    const label = dateLabel(target);

    let sent = 0;
    let failed = 0;
    let skipped = 0;
    let consecutiveFailures = 0;

    for (const c of batch) {
      const claimId = await this.claim(tenantId, c, target, targetIso, trigger);
      if (!claimId) continue; // someone else (or an earlier tick) has it

      if (!isSendablePhone(c.phone)) {
        await this.finish(claimId, "skipped", "invalid_phone");
        skipped++;
        continue;
      }

      try {
        await whatsappService.sendBirthdayWish(c.phone, {
          customerName: firstName(c.name),
          branchLabel: c.branchName,
          dateLabel: label,
        });
        await this.finish(claimId, "sent", null);
        sent++;
        consecutiveFailures = 0;
      } catch (err: any) {
        const msg = String(err?.message ?? err).slice(0, 250);
        if (isTemplateProblem(msg)) {
          // Not the customer's fault - release the claim, stop the run.
          await sequelize.query(
            `DELETE FROM birthday_wish_log WHERE id = :id`,
            {
              replacements: { id: claimId },
              type: QueryTypes.DELETE,
            },
          );
          console.error("[birthday-wish] template problem, run stopped:", msg);
          return {
            ran: true,
            reason: "template_unavailable",
            sent,
            failed,
            skipped,
            candidates: batch.length,
          };
        }
        await this.finish(claimId, "failed", msg);
        failed++;
        consecutiveFailures++;
        if (consecutiveFailures >= 5) {
          console.error("[birthday-wish] 5 failures in a row, run stopped");
          break;
        }
      }
      await sleep(DELAY_BETWEEN_SENDS_MS);
    }

    return { ran: true, sent, failed, skipped, candidates: batch.length };
  }

  // Atomically take ownership of one (customer, year). Returns the log row
  // id when WE own the send, or null when it is already handled elsewhere.
  private async claim(
    tenantId: string,
    c: Candidate,
    target: YMD,
    targetIso: string,
    trigger: "auto" | "manual",
  ): Promise<string | null> {
    const id = randomUUID();
    const [, inserted]: any = await sequelize.query(
      `INSERT IGNORE INTO birthday_wish_log
         (id, tenant_id, location_id, customer_id, birthday_year,
          birthday_date, phone, status, attempts, trigger_type)
       VALUES (:id, :tenantId, :locationId, :customerId, :year,
               :birthdayDate, :phone, 'sending', 1, :trigger)`,
      {
        replacements: {
          id,
          tenantId,
          locationId: c.locationId,
          customerId: c.customerId,
          year: target.y,
          birthdayDate: targetIso,
          phone: c.phone.slice(0, 20),
          trigger,
        },
        type: QueryTypes.INSERT,
      },
    );
    if (inserted === 1) return id;

    // Row exists. Only a previously FAILED one, with attempts left and old
    // enough, may be taken over for a retry.
    const [, updated]: any = await sequelize.query(
      `UPDATE birthday_wish_log
         SET status = 'sending', attempts = attempts + 1, error = NULL,
             trigger_type = :trigger
       WHERE customer_id = :customerId AND birthday_year = :year
         AND status = 'failed' AND attempts < :maxAttempts
         AND updated_at < (NOW() - INTERVAL ${RETRY_AFTER_MINUTES} MINUTE)`,
      {
        replacements: {
          customerId: c.customerId,
          year: target.y,
          maxAttempts: MAX_ATTEMPTS,
          trigger,
        },
        type: QueryTypes.UPDATE,
      },
    );
    if (Number(updated) !== 1) return null;
    const rows = await sequelize.query<any>(
      `SELECT id FROM birthday_wish_log
       WHERE customer_id = :customerId AND birthday_year = :year LIMIT 1`,
      {
        replacements: { customerId: c.customerId, year: target.y },
        type: QueryTypes.SELECT,
      },
    );
    return rows[0]?.id ?? null;
  }

  private async finish(
    id: string,
    status: "sent" | "failed" | "skipped",
    error: string | null,
  ) {
    await sequelize.query(
      `UPDATE birthday_wish_log
         SET status = :status, error = :error,
             sent_at = CASE WHEN :status = 'sent' THEN NOW() ELSE sent_at END
       WHERE id = :id`,
      { replacements: { id, status, error }, type: QueryTypes.UPDATE },
    );
  }

  // ---- scheduler entry point ----------------------------------------------

  // Called every 15 minutes. Does real work only inside the daytime send
  // window, and only for tenants that switched the feature on.
  async runDueTick(): Promise<{
    tenants: number;
    sent: number;
    failed: number;
  }> {
    const { hour } = nowIST();
    if (hour < SEND_WINDOW_START_HOUR_IST || hour > SEND_WINDOW_END_HOUR_IST)
      return { tenants: 0, sent: 0, failed: 0 };

    const tenants = await sequelize.query<{ tenantId: string }>(
      `SELECT tenant_id AS tenantId FROM birthday_wish_settings WHERE enabled = 1`,
      { type: QueryTypes.SELECT },
    );
    let sent = 0;
    let failed = 0;
    for (const t of tenants) {
      try {
        const r = await this.runForTenant(t.tenantId, "auto");
        sent += r.sent;
        failed += r.failed;
        if (r.sent > 0 || r.failed > 0 || r.reason === "template_unavailable") {
          console.log(
            `[birthday-wish] tenant ${t.tenantId}: sent ${r.sent}, failed ${r.failed}, skipped ${r.skipped}${r.reason ? `, ${r.reason}` : ""}`,
          );
        }
      } catch (err) {
        console.error(`[birthday-wish] tenant ${t.tenantId} failed:`, err);
      }
    }
    return { tenants: tenants.length, sent, failed };
  }

  // ---- one-off test message -------------------------------------------------

  // Sends ONE real message with sample values to a number the owner types in
  // (normally their own), so the approved template can be checked end to end
  // before the automation is switched on for customers. Writes nothing to
  // the log and never touches customers.
  async sendTest(tenantId: string, phone: string) {
    if (!whatsappService.isConfigured())
      throw new BadRequestError(
        "WhatsApp is not configured on the server (WHATSAPP_ACCESS_TOKEN / WHATSAPP_PHONE_NUMBER_ID)",
      );
    const tenant = await Tenant.findByPk(tenantId);
    if (!tenant) throw new NotFoundError("Tenant not found");
    if (!tenant.isInternal || tenant.status !== "active")
      throw new BadRequestError("This company cannot send WhatsApp messages");
    if (!isSendablePhone(phone))
      throw new BadRequestError("Enter a valid 10-digit Indian mobile number");

    const loc = await sequelize.query<{ name: string }>(
      `SELECT name FROM locations WHERE tenant_id = :tenantId AND status = 'active'
       ORDER BY created_at ASC LIMIT 1`,
      { replacements: { tenantId }, type: QueryTypes.SELECT },
    );
    const target = addDays(nowIST().ymd, 3);
    const sample = {
      customerName: "Test",
      branchLabel: loc[0]?.name ?? "GAME ON",
      dateLabel: dateLabel(target),
    };
    try {
      await whatsappService.sendBirthdayWish(phone, sample);
    } catch (err: any) {
      throw new BadRequestError(
        `WhatsApp rejected the test message: ${String(err?.message ?? err).slice(0, 200)}`,
      );
    }
    return { sentTo: phone.replace(/.(?=.{4})/g, "*"), sample };
  }

  // ---- log + opt-out ---------------------------------------------------------

  // Paged log. `allowedLocationIds` = null for the owner (everything), or the
  // branch admin's own branches (only their customers' messages).
  // Passing a plain number keeps the old "last N rows" call working.
  async listLog(
    tenantId: string,
    opts: number | LogQuery = {},
  ): Promise<{
    rows: any[];
    thisYear: Record<string, number>;
    pagination: {
      page: number;
      pageSize: number;
      total: number;
      totalPages: number;
    };
  }> {
    const o: LogQuery = typeof opts === "number" ? { pageSize: opts } : opts;
    const pageSize = Math.min(
      Math.max(Math.floor(o.pageSize ?? 10) || 10, 1),
      100,
    );
    const page = Math.max(Math.floor(o.page ?? 1) || 1, 1);
    const allowed = o.allowedLocationIds ?? null;
    const status =
      o.status && ["sent", "failed", "skipped", "sending"].includes(o.status)
        ? o.status
        : null;

    const empty = {
      rows: [],
      thisYear: {},
      pagination: { page: 1, pageSize, total: 0, totalPages: 1 },
    };
    if (allowed && allowed.length === 0) return empty;

    const scope = allowed ? "AND w.location_id IN (:locationIds)" : "";
    const statusSql = status ? "AND w.status = :status" : "";
    const replacements = {
      tenantId,
      locationIds: allowed ?? [],
      status,
      year: nowIST().ymd.y,
      limit: pageSize,
      offset: (page - 1) * pageSize,
    };

    const countRows = await sequelize.query<any>(
      `SELECT COUNT(*) AS n FROM birthday_wish_log w
       WHERE w.tenant_id = :tenantId ${scope} ${statusSql}`,
      { replacements, type: QueryTypes.SELECT },
    );
    const total = Number(countRows[0]?.n ?? 0);

    const raw = await sequelize.query<any>(
      `SELECT w.id, w.status, w.attempts, w.trigger_type AS triggerType,
              w.error, w.birthday_date AS birthdayDate, w.sent_at AS sentAt,
              w.created_at AS createdAt, w.phone AS phone,
              c.name AS customerName, l.name AS branchName
       FROM birthday_wish_log w
       LEFT JOIN customers c ON c.id = w.customer_id
       LEFT JOIN locations l ON l.id = w.location_id
       WHERE w.tenant_id = :tenantId ${scope} ${statusSql}
       ORDER BY w.created_at DESC, w.id DESC
       LIMIT :limit OFFSET :offset`,
      { replacements, type: QueryTypes.SELECT },
    );
    const rows = raw.map((r) => ({
      ...r,
      phone: r.phone ? String(r.phone).replace(/.(?=.{4})/g, "*") : null,
    }));

    const totals = await sequelize.query<any>(
      `SELECT w.status AS status, COUNT(*) AS n FROM birthday_wish_log w
       WHERE w.tenant_id = :tenantId AND w.birthday_year = :year ${scope}
       GROUP BY w.status`,
      { replacements, type: QueryTypes.SELECT },
    );
    const thisYear: Record<string, number> = {};
    for (const t of totals) thisYear[t.status] = Number(t.n);

    return {
      rows,
      thisYear,
      pagination: {
        page,
        pageSize,
        total,
        totalPages: Math.max(Math.ceil(total / pageSize), 1),
      },
    };
  }

  // ids of every customer currently opted out of marketing messages - the
  // Customer Segments screen uses it to show each row's on/off state. A
  // branch admin only sees customers of their own branches.
  async listOptOutIds(
    tenantId: string,
    allowedLocationIds: string[] | null,
  ): Promise<string[]> {
    if (allowedLocationIds && allowedLocationIds.length === 0) return [];
    const rows = await sequelize.query<{ id: string }>(
      `SELECT id FROM customers
       WHERE tenant_id = :tenantId AND deleted_at IS NULL
         AND marketing_opt_out = 1
         ${allowedLocationIds ? "AND location_id IN (:locationIds)" : ""}
       LIMIT 10000`,
      {
        replacements: { tenantId, locationIds: allowedLocationIds ?? [] },
        type: QueryTypes.SELECT,
      },
    );
    return rows.map((r) => r.id);
  }

  async setOptOut(
    tenantId: string,
    customerId: string,
    optOut: boolean,
    allowedLocationIds: string[] | null,
  ) {
    const rows = await sequelize.query<any>(
      `SELECT id, location_id AS locationId FROM customers
       WHERE id = :customerId AND tenant_id = :tenantId AND deleted_at IS NULL
       LIMIT 1`,
      { replacements: { customerId, tenantId }, type: QueryTypes.SELECT },
    );
    const c = rows[0];
    if (!c) throw new NotFoundError("Customer not found");
    if (allowedLocationIds && !allowedLocationIds.includes(c.locationId))
      throw new BadRequestError("This customer belongs to another branch");
    await sequelize.query(
      `UPDATE customers SET marketing_opt_out = :v WHERE id = :customerId`,
      {
        replacements: { v: optOut ? 1 : 0, customerId },
        type: QueryTypes.UPDATE,
      },
    );
    return { customerId, marketingOptOut: optOut };
  }
}

export default new BirthdayWishService();
