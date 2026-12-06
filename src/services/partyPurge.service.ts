// // services/partyPurge.service.ts
// //
// // Super-admin "Remove test party": permanently take ONE party - its booking,
// // every payment collected on it, the matching cash-drawer entries and the
// // plays/tickets of its game cards - out of the live data, so a test party
// // (say a ₹1,00,000 dummy) never shows up in EOD, the cash drawer or any
// // report. Settled parties can be removed too; that is the point.
// //
// // Built on exactly the same safety rules and the same cash-drawer rebuild as
// // the existing "Remove test customer" tool (testDataPurge.service.ts):
// //   * super admin only; the party name must be typed and a real reason given;
// //   * ONE database transaction - any problem rolls everything back;
// //   * a full JSON snapshot of everything removed is stored FIRST in
// //     data_purge_archive (nothing is ever really lost);
// //   * the cash drawer is rebuilt exactly, or the whole thing stops;
// //   * the physical cards go back to plain unassigned cards (like Decommission),
// //     they are NOT deleted.
// // What it deliberately will NOT touch: other parties sharing the same booking,
// // and cards that were already decommissioned/reused (they may belong to a real
// // customer now).
// import { QueryTypes, Transaction } from "sequelize";
// import { v4 as uuidv4 } from "uuid";
// import sequelize from "../db/models/sequelize";
// import auditLogService from "./auditLog.service";
// import { planDrawer } from "./testDataPurge.service";
// import {
//   BadRequestError,
//   ForbiddenError,
//   NotFoundError,
// } from "../utils/errors/app.error";
// import { PurgePartyDTO } from "../dto/party.dto";

// interface Ctx {
//   tenantId: string;
//   userId: string;
//   role: string;
//   locationIds: string[];
// }
// type Row = Record<string, any>;

// const NIL = "00000000-0000-0000-0000-000000000000";
// const r2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;
// const num = (v: unknown) => Number(v ?? 0);

// const select = (
//   sql: string,
//   replacements: Record<string, unknown>,
//   t?: Transaction,
// ): Promise<Row[]> =>
//   sequelize.query(sql, {
//     replacements,
//     type: QueryTypes.SELECT,
//     transaction: t,
//   }) as unknown as Promise<Row[]>;

// const run = (
//   sql: string,
//   replacements: Record<string, unknown>,
//   t: Transaction,
// ) => sequelize.query(sql, { replacements, transaction: t });

// const loadTables = async (t?: Transaction): Promise<Set<string>> => {
//   const rows = await select(
//     `SELECT table_name AS t FROM information_schema.tables WHERE table_schema = DATABASE()`,
//     {},
//     t,
//   );
//   return new Set(rows.map((r) => String(r.t).toLowerCase()));
// };

// function assertSuperAdmin(ctx: Ctx) {
//   if (ctx.role !== "tenant_super_admin") {
//     throw new ForbiddenError("Only a super admin can remove a test party");
//   }
// }

// async function collect(
//   ctx: Ctx,
//   partyId: string,
//   t?: Transaction,
//   lock = false,
// ) {
//   const parties = await select(
//     `SELECT * FROM parties WHERE id = :partyId AND tenant_id = :tenantId LIMIT 1${lock ? " FOR UPDATE" : ""}`,
//     { partyId, tenantId: ctx.tenantId },
//     t,
//   );
//   const party = parties[0];
//   if (!party) throw new NotFoundError("Party not found");

//   const tables = await loadTables(t);
//   const has = (n: string) => tables.has(n);
//   for (const core of [
//     "cards",
//     "bookings",
//     "booking_payments",
//     "wallet_transactions",
//     "payment_splits",
//     "cash_drawer_ledger",
//     "cash_drawer_balances",
//     "cash_drawer_days",
//   ]) {
//     if (!has(core)) {
//       throw new BadRequestError(
//         `Table "${core}" is missing - this tool cannot run here.`,
//       );
//     }
//   }

//   const bookings = party.booking_id
//     ? await select(
//         `SELECT * FROM bookings WHERE id = :id AND tenant_id = :tenantId LIMIT 1${lock ? " FOR UPDATE" : ""}`,
//         { id: party.booking_id, tenantId: ctx.tenantId },
//         t,
//       )
//     : [];
//   const booking = bookings[0] ?? null;

//   const payments = booking
//     ? await select(
//         `SELECT * FROM booking_payments WHERE booking_id = :id AND tenant_id = :tenantId ORDER BY created_at ASC`,
//         { id: booking.id, tenantId: ctx.tenantId },
//         t,
//       )
//     : [];
//   const paymentIds = payments.length
//     ? payments.map((p) => String(p.id))
//     : [NIL];

//   // cards still attached to THIS party (decommissioned ones are left alone)
//   const cards = await select(
//     `SELECT * FROM cards WHERE party_id = :partyId AND tenant_id = :tenantId${lock ? " FOR UPDATE" : ""}`,
//     { partyId, tenantId: ctx.tenantId },
//     t,
//   );
//   const cardIds = cards.length ? cards.map((c) => String(c.id)) : [NIL];

//   const entitlements = has("card_game_entitlements")
//     ? await select(
//         `SELECT * FROM card_game_entitlements
//           WHERE card_id IN (:cardIds) AND created_at >= (SELECT created_at FROM parties WHERE id = :partyId)`,
//         { cardIds, partyId },
//         t,
//       )
//     : [];
//   const softPlay = has("soft_play_sessions")
//     ? await select(
//         `SELECT * FROM soft_play_sessions WHERE card_id IN (:cardIds) AND created_at >= (SELECT created_at FROM parties WHERE id = :partyId)`,
//         { cardIds, partyId },
//         t,
//       )
//     : [];
//   const offlineLogs = has("offline_sync_logs")
//     ? await select(
//         `SELECT * FROM offline_sync_logs WHERE card_id IN (:cardIds) AND COALESCE(applied_at, client_recorded_at) >= (SELECT created_at FROM parties WHERE id = :partyId)`,
//         { cardIds, partyId },
//         t,
//       )
//     : [];
//   const txns = await select(
//     `SELECT * FROM wallet_transactions
//       WHERE tenant_id = :tenantId AND card_id IN (:cardIds) AND created_at >= (SELECT created_at FROM parties WHERE id = :partyId)
//       ORDER BY created_at ASC`,
//     { tenantId: ctx.tenantId, cardIds, partyId },
//     t,
//   );
//   const txIds = txns.length ? txns.map((x) => String(x.id)) : [NIL];
//   const splits = await select(
//     `SELECT * FROM payment_splits WHERE transaction_id IN (:txIds)`,
//     { txIds },
//     t,
//   );
//   const redemptions = has("redemptions")
//     ? await select(
//         `SELECT * FROM redemptions WHERE card_id IN (:cardIds) AND created_at >= (SELECT created_at FROM parties WHERE id = :partyId)`,
//         { cardIds, partyId },
//         t,
//       )
//     : [];
//   const redemptionItems =
//     redemptions.length && has("redemption_items")
//       ? await select(
//           `SELECT * FROM redemption_items WHERE redemption_id IN (:rids)`,
//           { rids: redemptions.map((r) => String(r.id)) },
//           t,
//         )
//       : [];
//   const assignments = has("party_card_assignments")
//     ? await select(
//         `SELECT * FROM party_card_assignments WHERE party_id = :partyId`,
//         { partyId },
//         t,
//       )
//     : [];

//   // every cash-drawer row (original AND any reversal) of the payments / txns
//   const ledger = await select(
//     `SELECT l.*, CAST(l.created_at AS CHAR) AS created_s,
//             DATE_FORMAT(l.entry_date, '%Y-%m-%d') AS entry_date_s
//        FROM cash_drawer_ledger l
//       WHERE l.tenant_id = :tenantId
//         AND ((l.source_type = 'booking_payment' AND l.source_id IN (:paymentIds))
//           OR (l.source_type = 'wallet_transaction' AND l.source_id IN (:txIds)))`,
//     { tenantId: ctx.tenantId, paymentIds, txIds },
//     t,
//   );

//   // things this tool does not handle -> refuse rather than half-delete
//   const blockers: { label: string; count: number }[] = [];
//   if (booking) {
//     const others = await select(
//       `SELECT COUNT(*) AS n FROM parties WHERE booking_id = :bid AND id <> :pid`,
//       { bid: booking.id, pid: partyId },
//       t,
//     );
//     if (num(others[0]?.n) > 0) {
//       blockers.push({
//         label: "Other parties share this booking",
//         count: num(others[0]?.n),
//       });
//     }
//   }
//   if (party.customer_package_id) {
//     blockers.push({
//       label: "Linked to a customer package purchase (remove that separately)",
//       count: 1,
//     });
//   }

//   return {
//     party,
//     booking,
//     payments,
//     cards,
//     entitlements,
//     softPlay,
//     offlineLogs,
//     txns,
//     splits,
//     redemptions,
//     redemptionItems,
//     assignments,
//     ledger,
//     blockers,
//     tables,
//   };
// }

// function summarise(data: Awaited<ReturnType<typeof collect>>, plan: any) {
//   const byTender: Record<string, number> = {};
//   for (const p of data.payments) {
//     byTender[p.tender] = r2((byTender[p.tender] ?? 0) + num(p.amount));
//   }
//   return {
//     counts: {
//       bookings: data.booking ? 1 : 0,
//       bookingPayments: data.payments.length,
//       cards: data.cards.length,
//       gameEntitlements: data.entitlements.length,
//       softPlaySessions: data.softPlay.length,
//       transactions: data.txns.length,
//       redemptions: data.redemptions.length,
//       cashDrawerEntries: data.ledger.length,
//     },
//     paymentsByTender: byTender,
//     totalCollected: r2(data.payments.reduce((s, p) => s + num(p.amount), 0)),
//     drawer: {
//       netMain: plan.net.main,
//       netPetty: plan.net.petty,
//       entriesRebalanced: plan.ledgerUpdates.length,
//       closedDaysAffected: plan.closedDaysAffected,
//     },
//   };
// }

// class PartyPurgeService {
//   // Dry run - changes nothing. The screen shows this before confirming.
//   async preview(ctx: Ctx, partyId: string) {
//     assertSuperAdmin(ctx);
//     const data = await collect(ctx, partyId);
//     const plan = await planDrawer(ctx as any, data.ledger);
//     const s = summarise(data, plan);
//     const problems = [
//       ...data.blockers.map((b) => `${b.label}: ${b.count}`),
//       ...plan.problems,
//     ];
//     return {
//       party: {
//         id: data.party.id,
//         label: data.party.label,
//         status: data.party.status,
//         settled: !!data.party.settled_at,
//         cardCount: data.party.card_count,
//         finalTotal: num(data.party.final_total),
//         createdAt: data.party.created_at,
//       },
//       ...s,
//       cardsStillOnParty: data.cards.length,
//       blockers: data.blockers,
//       problems,
//       canPurge: problems.length === 0,
//     };
//   }

//   async purge(ctx: Ctx, partyId: string, dto: PurgePartyDTO) {
//     assertSuperAdmin(ctx);
//     try {
//       return await sequelize
//         .transaction(async (t) => {
//           const data = await collect(ctx, partyId, t, true);

//           if (
//             String(data.party.label).trim().toLowerCase() !==
//             dto.confirmLabel.trim().toLowerCase()
//           ) {
//             throw new BadRequestError(
//               "The name you typed does not match this party. Nothing was removed.",
//             );
//           }
//           if (data.blockers.length) {
//             throw new BadRequestError(
//               `This party cannot be removed with this tool: ${data.blockers
//                 .map((b) => `${b.label} (${b.count})`)
//                 .join(", ")}.`,
//             );
//           }
//           const plan = await planDrawer(ctx as any, data.ledger, t, true);
//           if (plan.problems.length) {
//             throw new BadRequestError(plan.problems.join(" "));
//           }
//           const summary = summarise(data, plan);

//           // 1. full copy first
//           const archiveId = uuidv4();
//           const me = await select(
//             `SELECT name FROM users WHERE id = :id LIMIT 1`,
//             { id: ctx.userId },
//             t,
//           );
//           await run(
//             `INSERT INTO data_purge_archive
//              (id, tenant_id, entity_type, entity_id, entity_label, location_id,
//               reason, purged_by, purged_by_name, summary, snapshot)
//            VALUES (:id, :tenantId, 'party', :entityId, :label, :locationId,
//               :reason, :by, :byName, :summary, :snapshot)`,
//             {
//               id: archiveId,
//               tenantId: ctx.tenantId,
//               entityId: partyId,
//               label: String(data.party.label).slice(0, 200),
//               locationId: data.party.location_id ?? null,
//               reason: dto.reason,
//               by: ctx.userId,
//               byName: me[0]?.name ?? null,
//               summary: JSON.stringify(summary),
//               snapshot: JSON.stringify({
//                 party: data.party,
//                 booking: data.booking,
//                 booking_payments: data.payments,
//                 cards: data.cards,
//                 card_game_entitlements: data.entitlements,
//                 soft_play_sessions: data.softPlay,
//                 offline_sync_logs: data.offlineLogs,
//                 wallet_transactions: data.txns,
//                 payment_splits: data.splits,
//                 redemptions: data.redemptions,
//                 redemption_items: data.redemptionItems,
//                 party_card_assignments: data.assignments,
//                 cash_drawer_ledger: data.ledger,
//                 drawerPlan: plan,
//               }),
//             },
//             t,
//           );

//           const txIds = data.txns.length
//             ? data.txns.map((x) => String(x.id))
//             : [NIL];
//           const cardIds = data.cards.length
//             ? data.cards.map((c) => String(c.id))
//             : [NIL];
//           const has = (n: string) => data.tables.has(n);

//           // 2. cash drawer: remove the entries, then rebuild everything after
//           if (plan.removedLedgerIds.length) {
//             await run(
//               `DELETE FROM cash_drawer_ledger WHERE id IN (:ids) AND tenant_id = :tenantId`,
//               { ids: plan.removedLedgerIds, tenantId: ctx.tenantId },
//               t,
//             );
//           }
//           for (const u of plan.ledgerUpdates) {
//             await run(
//               `UPDATE cash_drawer_ledger SET balance_after = :b WHERE id = :id AND tenant_id = :tenantId`,
//               {
//                 b: u.balanceAfter.toFixed(2),
//                 id: u.id,
//                 tenantId: ctx.tenantId,
//               },
//               t,
//             );
//           }
//           for (const b of plan.balanceUpdates) {
//             await run(
//               `UPDATE cash_drawer_balances SET current_balance = :to
//                 WHERE tenant_id = :tenantId AND location_id = :loc AND account = :acc`,
//               {
//                 to: b.to.toFixed(2),
//                 tenantId: ctx.tenantId,
//                 loc: b.locationId,
//                 acc: b.account,
//               },
//               t,
//             );
//           }
//           const dayCols = new Set([
//             "opening_main",
//             "opening_petty",
//             "system_closing_main",
//             "system_closing_petty",
//             "variance_main",
//             "variance_petty",
//           ]);
//           for (const d of plan.dayUpdates) {
//             const cols = Object.keys(d.sets).filter((c) => dayCols.has(c));
//             if (!cols.length) continue;
//             const rep: Record<string, unknown> = {
//               id: d.id,
//               tenantId: ctx.tenantId,
//             };
//             const setSql = cols
//               .map((c) => {
//                 rep[`v_${c}`] = d.sets[c].toFixed(2);
//                 return `${c} = :v_${c}`;
//               })
//               .join(", ");
//             await run(
//               `UPDATE cash_drawer_days SET ${setSql} WHERE id = :id AND tenant_id = :tenantId`,
//               rep,
//               t,
//             );
//           }

//           // 3. the party card records (children before parents)
//           if (data.splits.length) {
//             await run(
//               `DELETE FROM payment_splits WHERE transaction_id IN (:txIds)`,
//               { txIds },
//               t,
//             );
//           }
//           if (data.redemptions.length) {
//             const rids = data.redemptions.map((r) => String(r.id));
//             if (has("redemption_items")) {
//               await run(
//                 `DELETE FROM redemption_items WHERE redemption_id IN (:rids)`,
//                 { rids },
//                 t,
//               );
//             }
//             await run(
//               `DELETE FROM redemptions WHERE id IN (:rids)`,
//               { rids },
//               t,
//             );
//           }
//           if (data.entitlements.length) {
//             await run(
//               `DELETE FROM card_game_entitlements WHERE id IN (:ids)`,
//               { ids: data.entitlements.map((e) => String(e.id)) },
//               t,
//             );
//           }
//           if (data.softPlay.length) {
//             await run(
//               `DELETE FROM soft_play_sessions WHERE id IN (:ids)`,
//               { ids: data.softPlay.map((e) => String(e.id)) },
//               t,
//             );
//           }
//           if (data.offlineLogs.length) {
//             await run(
//               `DELETE FROM offline_sync_logs WHERE id IN (:ids)`,
//               { ids: data.offlineLogs.map((e) => String(e.id)) },
//               t,
//             );
//           }
//           if (data.txns.length) {
//             await run(
//               `DELETE FROM wallet_transactions WHERE tenant_id = :tenantId AND id IN (:txIds)`,
//               { tenantId: ctx.tenantId, txIds },
//               t,
//             );
//           }
//           if (data.assignments.length) {
//             await run(
//               `DELETE FROM party_card_assignments WHERE party_id = :partyId`,
//               { partyId },
//               t,
//             );
//           }

//           // 4. the physical cards go back to plain unassigned cards (same
//           //    fields Decommission resets) - they are not deleted
//           if (data.cards.length) {
//             await run(
//               `UPDATE cards SET card_type = 'customer', status = 'unassigned',
//                     party_label = NULL, expires_at = NULL, customer_package_id = NULL,
//                     party_id = NULL, assigned_at = NULL
//               WHERE id IN (:cardIds) AND tenant_id = :tenantId`,
//               { cardIds, tenantId: ctx.tenantId },
//               t,
//             );
//           }

//           // 5. money + the party + its booking
//           if (data.payments.length) {
//             await run(
//               `DELETE FROM booking_payments WHERE id IN (:ids) AND tenant_id = :tenantId`,
//               {
//                 ids: data.payments.map((p) => String(p.id)),
//                 tenantId: ctx.tenantId,
//               },
//               t,
//             );
//           }
//           await run(
//             `DELETE FROM parties WHERE id = :partyId AND tenant_id = :tenantId`,
//             { partyId, tenantId: ctx.tenantId },
//             t,
//           );
//           if (data.booking) {
//             await run(
//               `DELETE FROM bookings WHERE id = :id AND tenant_id = :tenantId`,
//               { id: data.booking.id, tenantId: ctx.tenantId },
//               t,
//             );
//           }

//           return { archiveId, party: data.party, summary };
//         })
//         .then(async (res) => {
//           await auditLogService.log({
//             tenantId: ctx.tenantId,
//             locationId: res.party.location_id ?? null,
//             actorId: ctx.userId,
//             actorRole: ctx.role,
//             action: "delete",
//             entityType: "party",
//             entityId: partyId,
//             summary:
//               `Removed test party "${String(res.party.label).slice(0, 120)}" (₹${res.summary.totalCollected} collected, ${res.summary.counts.cashDrawerEntries} cash drawer entries)`.slice(
//                 0,
//                 300,
//               ),
//             meta: {
//               event: "test_party_purged",
//               archiveId: res.archiveId,
//               reason: dto.reason,
//               counts: res.summary.counts,
//               drawer: res.summary.drawer,
//             },
//           });
//           return {
//             archiveId: res.archiveId,
//             removed: res.summary.counts,
//             totalCollected: res.summary.totalCollected,
//             drawer: {
//               netMain: res.summary.drawer.netMain,
//               netPetty: res.summary.drawer.netPetty,
//               entriesRebalanced: res.summary.drawer.entriesRebalanced,
//               closedDaysAdjusted: res.summary.drawer.closedDaysAffected,
//             },
//           };
//         });
//     } catch (err: any) {
//       if (err?.name === "SequelizeForeignKeyConstraintError") {
//         throw new BadRequestError(
//           "This party is linked to other records this tool does not handle yet. Nothing was removed.",
//         );
//       }
//       throw err;
//     }
//   }
// }

// export default new PartyPurgeService();

// services/partyPurge.service.ts
//
// Super-admin "Remove test party": permanently take ONE party - its booking,
// every payment collected on it, the matching cash-drawer entries and the
// plays/tickets of its game cards - out of the live data, so a test party
// (say a ₹1,00,000 dummy) never shows up in EOD, the cash drawer or any
// report. Settled parties can be removed too; that is the point.
//
// Built on exactly the same safety rules and the same cash-drawer rebuild as
// the existing "Remove test customer" tool (testDataPurge.service.ts):
//   * super admin only; the party name must be typed and a real reason given;
//   * ONE database transaction - any problem rolls everything back;
//   * a full JSON snapshot of everything removed is stored FIRST in
//     data_purge_archive (nothing is ever really lost);
//   * the cash drawer is rebuilt exactly, or the whole thing stops;
//   * the physical cards go back to plain unassigned cards (like Decommission),
//     they are NOT deleted.
// What it deliberately will NOT touch: other parties sharing the same booking,
// and cards that were already decommissioned/reused (they may belong to a real
// customer now).
import { QueryTypes, Transaction } from "sequelize";
import { v4 as uuidv4 } from "uuid";
import sequelize from "../db/models/sequelize";
import auditLogService from "./auditLog.service";
import { planDrawer } from "./testDataPurge.service";
import {
  BadRequestError,
  ForbiddenError,
  NotFoundError,
} from "../utils/errors/app.error";
import { PurgePartyDTO } from "../dto/party.dto";

interface Ctx {
  tenantId: string;
  userId: string;
  role: string;
  locationIds: string[];
}
type Row = Record<string, any>;

const NIL = "00000000-0000-0000-0000-000000000000";
const r2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;
const num = (v: unknown) => Number(v ?? 0);

const select = (
  sql: string,
  replacements: Record<string, unknown>,
  t?: Transaction,
): Promise<Row[]> =>
  sequelize.query(sql, {
    replacements,
    type: QueryTypes.SELECT,
    transaction: t,
  }) as unknown as Promise<Row[]>;

const run = (
  sql: string,
  replacements: Record<string, unknown>,
  t: Transaction,
) => sequelize.query(sql, { replacements, transaction: t });

const loadTables = async (t?: Transaction): Promise<Set<string>> => {
  const rows = await select(
    `SELECT table_name AS t FROM information_schema.tables WHERE table_schema = DATABASE()`,
    {},
    t,
  );
  return new Set(rows.map((r) => String(r.t).toLowerCase()));
};

function assertSuperAdmin(ctx: Ctx) {
  if (ctx.role !== "tenant_super_admin") {
    throw new ForbiddenError("Only a super admin can remove a test party");
  }
}

async function collect(
  ctx: Ctx,
  partyId: string,
  t?: Transaction,
  lock = false,
) {
  const parties = await select(
    `SELECT * FROM parties WHERE id = :partyId AND tenant_id = :tenantId LIMIT 1${lock ? " FOR UPDATE" : ""}`,
    { partyId, tenantId: ctx.tenantId },
    t,
  );
  const party = parties[0];
  if (!party) throw new NotFoundError("Party not found");

  const tables = await loadTables(t);
  const has = (n: string) => tables.has(n);
  for (const core of [
    "cards",
    "bookings",
    "booking_payments",
    "wallet_transactions",
    "payment_splits",
    "cash_drawer_ledger",
    "cash_drawer_balances",
    "cash_drawer_days",
  ]) {
    if (!has(core)) {
      throw new BadRequestError(
        `Table "${core}" is missing - this tool cannot run here.`,
      );
    }
  }

  const bookings = party.booking_id
    ? await select(
        `SELECT * FROM bookings WHERE id = :id AND tenant_id = :tenantId LIMIT 1${lock ? " FOR UPDATE" : ""}`,
        { id: party.booking_id, tenantId: ctx.tenantId },
        t,
      )
    : [];
  const booking = bookings[0] ?? null;

  const payments = booking
    ? await select(
        `SELECT * FROM booking_payments WHERE booking_id = :id AND tenant_id = :tenantId ORDER BY created_at ASC`,
        { id: booking.id, tenantId: ctx.tenantId },
        t,
      )
    : [];
  const paymentIds = payments.length
    ? payments.map((p) => String(p.id))
    : [NIL];

  // cards still attached to THIS party (decommissioned ones are left alone)
  const cards = await select(
    `SELECT * FROM cards WHERE party_id = :partyId AND tenant_id = :tenantId${lock ? " FOR UPDATE" : ""}`,
    { partyId, tenantId: ctx.tenantId },
    t,
  );
  const cardIds = cards.length ? cards.map((c) => String(c.id)) : [NIL];

  const entitlements = has("card_game_entitlements")
    ? await select(
        `SELECT * FROM card_game_entitlements
          WHERE card_id IN (:cardIds) AND created_at >= (SELECT created_at FROM parties WHERE id = :partyId)`,
        { cardIds, partyId },
        t,
      )
    : [];
  const softPlay = has("soft_play_sessions")
    ? await select(
        `SELECT * FROM soft_play_sessions WHERE card_id IN (:cardIds) AND created_at >= (SELECT created_at FROM parties WHERE id = :partyId)`,
        { cardIds, partyId },
        t,
      )
    : [];
  const offlineLogs = has("offline_sync_logs")
    ? await select(
        `SELECT * FROM offline_sync_logs WHERE card_id IN (:cardIds) AND COALESCE(applied_at, client_recorded_at) >= (SELECT created_at FROM parties WHERE id = :partyId)`,
        { cardIds, partyId },
        t,
      )
    : [];
  const txns = await select(
    `SELECT * FROM wallet_transactions
      WHERE tenant_id = :tenantId AND card_id IN (:cardIds) AND created_at >= (SELECT created_at FROM parties WHERE id = :partyId)
      ORDER BY created_at ASC`,
    { tenantId: ctx.tenantId, cardIds, partyId },
    t,
  );
  const txIds = txns.length ? txns.map((x) => String(x.id)) : [NIL];
  const splits = await select(
    `SELECT * FROM payment_splits WHERE transaction_id IN (:txIds)`,
    { txIds },
    t,
  );
  const redemptions = has("redemptions")
    ? await select(
        `SELECT * FROM redemptions WHERE card_id IN (:cardIds) AND created_at >= (SELECT created_at FROM parties WHERE id = :partyId)`,
        { cardIds, partyId },
        t,
      )
    : [];
  const redemptionItems =
    redemptions.length && has("redemption_items")
      ? await select(
          `SELECT * FROM redemption_items WHERE redemption_id IN (:rids)`,
          { rids: redemptions.map((r) => String(r.id)) },
          t,
        )
      : [];
  const assignments = has("party_card_assignments")
    ? await select(
        `SELECT * FROM party_card_assignments WHERE party_id = :partyId`,
        { partyId },
        t,
      )
    : [];

  // every cash-drawer row (original AND any reversal) of the payments / txns
  const ledger = await select(
    `SELECT l.*, CAST(l.created_at AS CHAR) AS created_s,
            DATE_FORMAT(l.entry_date, '%Y-%m-%d') AS entry_date_s
       FROM cash_drawer_ledger l
      WHERE l.tenant_id = :tenantId
        AND ((l.source_type = 'booking_payment' AND l.source_id IN (:paymentIds))
          OR (l.source_type = 'wallet_transaction' AND l.source_id IN (:txIds)))`,
    { tenantId: ctx.tenantId, paymentIds, txIds },
    t,
  );

  // things this tool does not handle -> refuse rather than half-delete
  const blockers: { label: string; count: number }[] = [];
  if (booking) {
    const others = await select(
      `SELECT COUNT(*) AS n FROM parties WHERE booking_id = :bid AND id <> :pid`,
      { bid: booking.id, pid: partyId },
      t,
    );
    if (num(others[0]?.n) > 0) {
      blockers.push({
        label: "Other parties share this booking",
        count: num(others[0]?.n),
      });
    }
  }
  if (party.customer_package_id) {
    blockers.push({
      label: "Linked to a customer package purchase (remove that separately)",
      count: 1,
    });
  }

  return {
    party,
    booking,
    payments,
    cards,
    entitlements,
    softPlay,
    offlineLogs,
    txns,
    splits,
    redemptions,
    redemptionItems,
    assignments,
    ledger,
    blockers,
    tables,
  };
}

function summarise(data: Awaited<ReturnType<typeof collect>>, plan: any) {
  const byTender: Record<string, number> = {};
  for (const p of data.payments) {
    byTender[p.tender] = r2((byTender[p.tender] ?? 0) + num(p.amount));
  }
  return {
    counts: {
      bookings: data.booking ? 1 : 0,
      bookingPayments: data.payments.length,
      cards: data.cards.length,
      gameEntitlements: data.entitlements.length,
      softPlaySessions: data.softPlay.length,
      transactions: data.txns.length,
      redemptions: data.redemptions.length,
      cashDrawerEntries: data.ledger.length,
    },
    paymentsByTender: byTender,
    totalCollected: r2(data.payments.reduce((s, p) => s + num(p.amount), 0)),
    drawer: {
      netMain: plan.net.main,
      netPetty: plan.net.petty,
      entriesRebalanced: plan.ledgerUpdates.length,
      closedDaysAffected: plan.closedDaysAffected,
    },
  };
}

class PartyPurgeService {
  // Dry run - changes nothing. The screen shows this before confirming.
  async preview(ctx: Ctx, partyId: string) {
    assertSuperAdmin(ctx);
    const data = await collect(ctx, partyId);
    const plan = await planDrawer(ctx as any, data.ledger);
    const s = summarise(data, plan);
    const problems = [
      ...data.blockers.map((b) => `${b.label}: ${b.count}`),
      ...plan.problems,
    ];
    return {
      party: {
        id: data.party.id,
        label: data.party.label,
        status: data.party.status,
        settled: !!data.party.settled_at,
        cardCount: data.party.card_count,
        finalTotal: num(data.party.final_total),
        createdAt: data.party.created_at,
      },
      ...s,
      cardsStillOnParty: data.cards.length,
      blockers: data.blockers,
      problems,
      canPurge: problems.length === 0,
    };
  }

  async purge(ctx: Ctx, partyId: string, dto: PurgePartyDTO) {
    assertSuperAdmin(ctx);
    try {
      return await sequelize
        .transaction(async (t) => {
          const data = await collect(ctx, partyId, t, true);

          if (
            String(data.party.label).trim().toLowerCase() !==
            dto.confirmLabel.trim().toLowerCase()
          ) {
            throw new BadRequestError(
              "The name you typed does not match this party. Nothing was removed.",
            );
          }
          if (data.blockers.length) {
            throw new BadRequestError(
              `This party cannot be removed with this tool: ${data.blockers
                .map((b) => `${b.label} (${b.count})`)
                .join(", ")}.`,
            );
          }
          const plan = await planDrawer(ctx as any, data.ledger, t, true);
          if (plan.problems.length) {
            throw new BadRequestError(plan.problems.join(" "));
          }
          const summary = summarise(data, plan);

          // 1. full copy first
          const archiveId = uuidv4();
          const me = await select(
            `SELECT name FROM users WHERE id = :id LIMIT 1`,
            { id: ctx.userId },
            t,
          );
          await run(
            `INSERT INTO data_purge_archive
             (id, tenant_id, entity_type, entity_id, entity_label, location_id,
              reason, purged_by, purged_by_name, summary, snapshot)
           VALUES (:id, :tenantId, 'party', :entityId, :label, :locationId,
              :reason, :by, :byName, :summary, :snapshot)`,
            {
              id: archiveId,
              tenantId: ctx.tenantId,
              entityId: partyId,
              label: String(data.party.label).slice(0, 200),
              locationId: data.party.location_id ?? null,
              reason: dto.reason,
              by: ctx.userId,
              byName: me[0]?.name ?? null,
              summary: JSON.stringify(summary),
              snapshot: JSON.stringify({
                party: data.party,
                booking: data.booking,
                booking_payments: data.payments,
                cards: data.cards,
                card_game_entitlements: data.entitlements,
                soft_play_sessions: data.softPlay,
                offline_sync_logs: data.offlineLogs,
                wallet_transactions: data.txns,
                payment_splits: data.splits,
                redemptions: data.redemptions,
                redemption_items: data.redemptionItems,
                party_card_assignments: data.assignments,
                cash_drawer_ledger: data.ledger,
                drawerPlan: plan,
              }),
            },
            t,
          );

          const txIds = data.txns.length
            ? data.txns.map((x) => String(x.id))
            : [NIL];
          const cardIds = data.cards.length
            ? data.cards.map((c) => String(c.id))
            : [NIL];
          const has = (n: string) => data.tables.has(n);

          // 2. cash drawer: remove the entries, then rebuild everything after
          if (plan.removedLedgerIds.length) {
            await run(
              `DELETE FROM cash_drawer_ledger WHERE id IN (:ids) AND tenant_id = :tenantId`,
              { ids: plan.removedLedgerIds, tenantId: ctx.tenantId },
              t,
            );
          }
          for (const u of plan.ledgerUpdates) {
            await run(
              `UPDATE cash_drawer_ledger SET balance_after = :b WHERE id = :id AND tenant_id = :tenantId`,
              {
                b: u.balanceAfter.toFixed(2),
                id: u.id,
                tenantId: ctx.tenantId,
              },
              t,
            );
          }
          for (const b of plan.balanceUpdates) {
            await run(
              `UPDATE cash_drawer_balances SET current_balance = :to
                WHERE tenant_id = :tenantId AND location_id = :loc AND account = :acc`,
              {
                to: b.to.toFixed(2),
                tenantId: ctx.tenantId,
                loc: b.locationId,
                acc: b.account,
              },
              t,
            );
          }
          const dayCols = new Set([
            "opening_main",
            "opening_petty",
            "system_closing_main",
            "system_closing_petty",
            "variance_main",
            "variance_petty",
          ]);
          for (const d of plan.dayUpdates) {
            const cols = Object.keys(d.sets).filter((c) => dayCols.has(c));
            if (!cols.length) continue;
            const rep: Record<string, unknown> = {
              id: d.id,
              tenantId: ctx.tenantId,
            };
            const setSql = cols
              .map((c) => {
                rep[`v_${c}`] = d.sets[c].toFixed(2);
                return `${c} = :v_${c}`;
              })
              .join(", ");
            await run(
              `UPDATE cash_drawer_days SET ${setSql} WHERE id = :id AND tenant_id = :tenantId`,
              rep,
              t,
            );
          }

          // 3. the party card records (children before parents)
          if (data.splits.length) {
            await run(
              `DELETE FROM payment_splits WHERE transaction_id IN (:txIds)`,
              { txIds },
              t,
            );
          }
          if (data.redemptions.length) {
            const rids = data.redemptions.map((r) => String(r.id));
            if (has("redemption_items")) {
              await run(
                `DELETE FROM redemption_items WHERE redemption_id IN (:rids)`,
                { rids },
                t,
              );
            }
            await run(
              `DELETE FROM redemptions WHERE id IN (:rids)`,
              { rids },
              t,
            );
          }
          if (data.entitlements.length) {
            await run(
              `DELETE FROM card_game_entitlements WHERE id IN (:ids)`,
              { ids: data.entitlements.map((e) => String(e.id)) },
              t,
            );
          }
          if (data.softPlay.length) {
            await run(
              `DELETE FROM soft_play_sessions WHERE id IN (:ids)`,
              { ids: data.softPlay.map((e) => String(e.id)) },
              t,
            );
          }
          if (data.offlineLogs.length) {
            await run(
              `DELETE FROM offline_sync_logs WHERE id IN (:ids)`,
              { ids: data.offlineLogs.map((e) => String(e.id)) },
              t,
            );
          }
          if (data.txns.length) {
            await run(
              `DELETE FROM wallet_transactions WHERE tenant_id = :tenantId AND id IN (:txIds)`,
              { tenantId: ctx.tenantId, txIds },
              t,
            );
          }
          if (data.assignments.length) {
            await run(
              `DELETE FROM party_card_assignments WHERE party_id = :partyId`,
              { partyId },
              t,
            );
          }

          // 4. the physical cards go back to plain unassigned cards (same
          //    fields Decommission resets) - they are not deleted
          if (data.cards.length) {
            await run(
              `UPDATE cards SET card_type = 'customer', status = 'unassigned',
                    party_label = NULL, expires_at = NULL, customer_package_id = NULL,
                    party_id = NULL, assigned_at = NULL,
                    ticket_balance = 0, time_play_balance = 0,
                    last_punch_at = NULL, expire_date = NULL, previous_card_id = NULL
              WHERE id IN (:cardIds) AND tenant_id = :tenantId`,
              { cardIds, tenantId: ctx.tenantId },
              t,
            );
          }

          // 5. money + the party + its booking
          if (data.payments.length) {
            await run(
              `DELETE FROM booking_payments WHERE id IN (:ids) AND tenant_id = :tenantId`,
              {
                ids: data.payments.map((p) => String(p.id)),
                tenantId: ctx.tenantId,
              },
              t,
            );
          }
          await run(
            `DELETE FROM parties WHERE id = :partyId AND tenant_id = :tenantId`,
            { partyId, tenantId: ctx.tenantId },
            t,
          );
          if (data.booking) {
            await run(
              `DELETE FROM bookings WHERE id = :id AND tenant_id = :tenantId`,
              { id: data.booking.id, tenantId: ctx.tenantId },
              t,
            );
          }

          return { archiveId, party: data.party, summary };
        })
        .then(async (res) => {
          await auditLogService.log({
            tenantId: ctx.tenantId,
            locationId: res.party.location_id ?? null,
            actorId: ctx.userId,
            actorRole: ctx.role,
            action: "delete",
            entityType: "party",
            entityId: partyId,
            summary:
              `Removed test party "${String(res.party.label).slice(0, 120)}" (₹${res.summary.totalCollected} collected, ${res.summary.counts.cashDrawerEntries} cash drawer entries)`.slice(
                0,
                300,
              ),
            meta: {
              event: "test_party_purged",
              archiveId: res.archiveId,
              reason: dto.reason,
              counts: res.summary.counts,
              drawer: res.summary.drawer,
            },
          });
          return {
            archiveId: res.archiveId,
            removed: res.summary.counts,
            totalCollected: res.summary.totalCollected,
            drawer: {
              netMain: res.summary.drawer.netMain,
              netPetty: res.summary.drawer.netPetty,
              entriesRebalanced: res.summary.drawer.entriesRebalanced,
              closedDaysAdjusted: res.summary.drawer.closedDaysAffected,
            },
          };
        });
    } catch (err: any) {
      if (err?.name === "SequelizeForeignKeyConstraintError") {
        throw new BadRequestError(
          "This party is linked to other records this tool does not handle yet. Nothing was removed.",
        );
      }
      throw err;
    }
  }
}

export default new PartyPurgeService();
