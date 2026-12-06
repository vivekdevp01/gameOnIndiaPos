// // services/testDataPurge.service.ts
// //
// // Super-admin "Remove test data": permanently take ONE customer (and their
// // cards, sales, payments and cash-drawer entries) out of the live data so
// // they no longer appear in sales, EOD, the cash drawer or any report -
// // without leaving "reversed" rows behind.
// //
// // Safety rules (this is money, so it is deliberately strict):
// //   * super admin only; the admin must type the customer's name and give a
// //     real reason;
// //   * ONE database transaction - any problem rolls everything back;
// //   * a full JSON snapshot of everything removed is stored FIRST in
// //     data_purge_archive (nothing is ever really lost);
// //   * it refuses customers that own real operational data this tool does
// //     not handle (bookings, online payments, packages, direct sales,
// //     reissued cards, party assignments) or that have a long history;
// //   * the cash drawer is rebuilt exactly: removed entries are deleted, every
// //     later running balance, the drawer balance and the closing figures of
// //     the affected days are shifted by the same amount. If the ledger does
// //     not add up, or the drawer would go negative, it stops and changes
// //     nothing. A closed day is adjusted in place (no manual reopen needed).
// //   * the physical card is released back to stock exactly like "Reset Card"
// //     does, and the customer is soft-deleted.
// import { QueryTypes, Transaction } from "sequelize";
// import { v4 as uuidv4 } from "uuid";
// import sequelize from "../db/models/sequelize";
// import cardCategoryService from "./cardCategory.service";
// import auditLogService from "./auditLog.service";
// import {
//   BadRequestError,
//   ForbiddenError,
//   NotFoundError,
// } from "../utils/errors/app.error";
// import { PurgeCustomerDTO } from "../dto/testDataPurge.dto";

// interface Ctx {
//   tenantId: string;
//   userId: string;
//   role: string;
//   locationIds: string[];
// }

// type Row = Record<string, any>;

// // A real customer with a long history should never be removed by one click.
// const MAX_TXNS = 500;
// // Matches no real row; lets every "IN (...)" query run without empty-list special cases.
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

// // Some tables only exist in some deployments (legacy migration, soft play,
// // party cards ...). A table that is not there simply has no rows for this
// // customer, so it is skipped instead of failing the whole purge.
// const loadTables = async (t?: Transaction): Promise<Set<string>> => {
//   const rows = await select(
//     `SELECT table_name AS t FROM information_schema.tables WHERE table_schema = DATABASE()`,
//     {},
//     t,
//   );
//   return new Set(rows.map((r) => String(r.t).toLowerCase()));
// };

// const last4 = (p?: string | null) => {
//   const d = String(p ?? "").replace(/\D/g, "");
//   return d ? d.slice(-4) : null;
// };

// // ─────────────────────────────────────────────────────────────────────────
// // 1. Gather everything that belongs to the customer
// // ─────────────────────────────────────────────────────────────────────────
// async function collect(
//   ctx: Ctx,
//   customerId: string,
//   t?: Transaction,
//   lock = false,
// ) {
//   const customers = await select(
//     `SELECT id, tenant_id, location_id, name, phone, deleted_at
//        FROM customers WHERE id = :customerId AND tenant_id = :tenantId LIMIT 1`,
//     { customerId, tenantId: ctx.tenantId },
//     t,
//   );
//   const customer = customers[0];
//   if (!customer) throw new NotFoundError("Customer not found");
//   const tables = await loadTables(t);
//   const has = (name: string) => tables.has(name);
//   // the core tables must exist; if not, this is not a deployment this tool fits
//   for (const core of [
//     "cards",
//     "wallet_transactions",
//     "payment_splits",
//     "cash_drawer_ledger",
//     "cash_drawer_balances",
//     "cash_drawer_days",
//   ]) {
//     if (!has(core))
//       throw new BadRequestError(
//         `Table "${core}" is missing - this tool cannot run here.`,
//       );
//   }

//   const cards = await select(
//     `SELECT * FROM cards WHERE customer_id = :customerId AND tenant_id = :tenantId${lock ? " FOR UPDATE" : ""}`,
//     { customerId, tenantId: ctx.tenantId },
//     t,
//   );
//   const cardIds = cards.map((c) => String(c.id));
//   const ids = cardIds.length ? cardIds : [NIL];

//   const txns = await select(
//     `SELECT * FROM wallet_transactions
//       WHERE tenant_id = :tenantId AND card_id IN (:ids) ORDER BY created_at ASC`,
//     { tenantId: ctx.tenantId, ids },
//     t,
//   );
//   const txIds = txns.length ? txns.map((x) => String(x.id)) : [NIL];

//   const splits = await select(
//     `SELECT * FROM payment_splits WHERE transaction_id IN (:txIds)`,
//     { txIds },
//     t,
//   );
//   const ledger = await select(
//     `SELECT l.*, CAST(l.created_at AS CHAR) AS created_s,
//             DATE_FORMAT(l.entry_date, '%Y-%m-%d') AS entry_date_s
//        FROM cash_drawer_ledger l
//       WHERE l.tenant_id = :tenantId AND l.source_type = 'wallet_transaction'
//         AND l.source_id IN (:txIds)`,
//     { tenantId: ctx.tenantId, txIds },
//     t,
//   );
//   const couponRedemptions = has("coupon_redemptions")
//     ? await select(
//         `SELECT * FROM coupon_redemptions WHERE customer_id = :customerId OR card_id IN (:ids)`,
//         { customerId, ids },
//         t,
//       )
//     : [];
//   const entitlements = has("card_game_entitlements")
//     ? await select(
//         `SELECT * FROM card_game_entitlements WHERE card_id IN (:ids)`,
//         { ids },
//         t,
//       )
//     : [];
//   const softPlay = has("soft_play_sessions")
//     ? await select(
//         `SELECT * FROM soft_play_sessions WHERE card_id IN (:ids)`,
//         { ids },
//         t,
//       )
//     : [];
//   const redemptions = has("redemptions")
//     ? await select(
//         `SELECT * FROM redemptions WHERE card_id IN (:ids)`,
//         { ids },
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
//   const offlineLogs = has("offline_sync_logs")
//     ? await select(
//         `SELECT * FROM offline_sync_logs WHERE card_id IN (:ids)`,
//         { ids },
//         t,
//       )
//     : [];
//   // only exists where the secure legacy migration is installed
//   const claims = has("legacy_migration_claims")
//     ? await select(
//         `SELECT * FROM legacy_migration_claims
//           WHERE tenant_id = :tenantId AND (customer_id = :customerId OR card_id IN (:ids))`,
//         { tenantId: ctx.tenantId, customerId, ids },
//         t,
//       )
//     : [];

//   // Real operational data this tool does NOT handle -> refuse.
//   const blockers: { label: string; count: number }[] = [];
//   const probe = async (
//     label: string,
//     table: string,
//     sql: string,
//     rep: Record<string, unknown>,
//   ) => {
//     if (!has(table)) return;
//     const n = num((await select(sql, rep, t))[0]?.n);
//     if (n > 0) blockers.push({ label, count: n });
//   };
//   await probe(
//     "Bookings",
//     "bookings",
//     `SELECT COUNT(*) AS n FROM bookings WHERE customer_id = :customerId`,
//     { customerId },
//   );
//   await probe(
//     "Packages bought",
//     "customer_packages",
//     `SELECT COUNT(*) AS n FROM customer_packages WHERE customer_id = :customerId OR card_id IN (:ids)`,
//     { customerId, ids },
//   );
//   await probe(
//     "Direct (counter) sales",
//     "direct_sales",
//     `SELECT COUNT(*) AS n FROM direct_sales WHERE customer_id = :customerId`,
//     { customerId },
//   );
//   await probe(
//     "Online payments",
//     "payment_orders",
//     `SELECT COUNT(*) AS n FROM payment_orders WHERE customer_id = :customerId OR card_id IN (:ids)`,
//     { customerId, ids },
//   );
//   await probe(
//     "Reissued cards",
//     "card_reissues",
//     `SELECT COUNT(*) AS n FROM card_reissues
//       WHERE customer_id = :customerId OR old_card_id IN (:ids) OR new_card_id IN (:ids)`,
//     { customerId, ids },
//   );
//   await probe(
//     "Party card assignments",
//     "party_card_assignments",
//     `SELECT COUNT(*) AS n FROM party_card_assignments WHERE card_id IN (:ids)`,
//     { ids },
//   );
//   if (txns.length > MAX_TXNS) {
//     blockers.push({
//       label: `Long history (more than ${MAX_TXNS} transactions) - this does not look like test data`,
//       count: txns.length,
//     });
//   }

//   return {
//     customer,
//     cards,
//     txns,
//     splits,
//     ledger,
//     couponRedemptions,
//     entitlements,
//     softPlay,
//     redemptions,
//     redemptionItems,
//     offlineLogs,
//     claims,
//     blockers,
//     tables,
//   };
// }

// // ─────────────────────────────────────────────────────────────────────────
// // 2. Work out the exact cash-drawer rebuild (never writes)
// // ─────────────────────────────────────────────────────────────────────────
// interface DrawerPlan {
//   problems: string[];
//   removedLedgerIds: string[];
//   ledgerUpdates: { id: string; balanceAfter: number }[];
//   balanceUpdates: {
//     locationId: string;
//     account: string;
//     from: number;
//     to: number;
//   }[];
//   dayUpdates: {
//     id: string;
//     date: string;
//     wasClosed: boolean;
//     sets: Record<string, number>;
//   }[];
//   net: { main: number; petty: number };
//   closedDaysAffected: string[];
// }

// // Walk a (location, account) ledger from `base`, putting same-timestamp
// // entries into the only order that makes the running balance add up.
// export function walkChain(
//   rows: Row[],
//   base: number,
// ): { ok: boolean; ordered: Row[]; finalRun: number } {
//   const groups = new Map<string, Row[]>();
//   for (const r of rows) {
//     const k = String(r.created_s);
//     if (!groups.has(k)) groups.set(k, []);
//     groups.get(k)!.push(r);
//   }
//   const keys = [...groups.keys()].sort();
//   let run = base;
//   const ordered: Row[] = [];
//   for (const k of keys) {
//     const pool = [...groups.get(k)!];
//     while (pool.length) {
//       const i = pool.findIndex(
//         (r) => Math.abs(r2(run + num(r.amount)) - num(r.balance_after)) < 0.005,
//       );
//       if (i < 0) return { ok: false, ordered, finalRun: run };
//       const [r] = pool.splice(i, 1);
//       ordered.push(r);
//       run = num(r.balance_after);
//     }
//   }
//   return { ok: true, ordered, finalRun: run };
// }

// export async function planDrawer(
//   ctx: Ctx,
//   ledger: Row[],
//   t?: Transaction,
//   lock = false,
// ): Promise<DrawerPlan> {
//   const plan: DrawerPlan = {
//     problems: [],
//     removedLedgerIds: ledger.map((l) => String(l.id)),
//     ledgerUpdates: [],
//     balanceUpdates: [],
//     dayUpdates: [],
//     net: { main: 0, petty: 0 },
//     closedDaysAffected: [],
//   };
//   if (!ledger.length) return plan;

//   const removedSet = new Set(plan.removedLedgerIds);
//   const groups = new Map<string, Row[]>();
//   for (const l of ledger) {
//     const k = `${l.location_id}|${l.account}`;
//     if (!groups.has(k)) groups.set(k, []);
//     groups.get(k)!.push(l);
//   }

//   // net removed per location -> account -> date
//   const netByDay = new Map<string, Map<string, Map<string, number>>>();
//   const minDateByLoc = new Map<string, string>();

//   for (const [key, removed] of groups) {
//     const [locationId, account] = key.split("|");
//     const label = `${account === "petty" ? "petty" : "main"} cash drawer`;
//     const minCreated = removed.map((r) => String(r.created_s)).sort()[0];

//     const rows = await select(
//       `SELECT id, amount, balance_after, CAST(created_at AS CHAR) AS created_s,
//               DATE_FORMAT(entry_date, '%Y-%m-%d') AS entry_date_s
//          FROM cash_drawer_ledger
//         WHERE tenant_id = :tenantId AND location_id = :locationId
//           AND account = :account AND created_at >= :minCreated
//         ORDER BY created_at ASC`,
//       { tenantId: ctx.tenantId, locationId, account, minCreated },
//       t,
//     );

//     // The balance before the first entry we look at is unknown when several
//     // entries share one second, so try each of those as "first".
//     const firstTs = String(rows[0]?.created_s);
//     const firstGroup = rows.filter((r) => String(r.created_s) === firstTs);
//     let walked: ReturnType<typeof walkChain> | null = null;
//     for (const cand of firstGroup) {
//       const base = r2(num(cand.balance_after) - num(cand.amount));
//       const w = walkChain(rows, base);
//       if (w.ok) {
//         walked = { ...w };
//         (walked as any).base = base;
//         break;
//       }
//     }
//     if (!walked) {
//       plan.problems.push(
//         `The ${label} history does not add up (or has entries it cannot put in order). Nothing was changed - this needs a manual check.`,
//       );
//       continue;
//     }
//     const base = (walked as any).base as number;

//     const balRows = await select(
//       `SELECT current_balance FROM cash_drawer_balances
//         WHERE tenant_id = :tenantId AND location_id = :locationId AND account = :account
//         ${lock ? "FOR UPDATE" : ""}`,
//       { tenantId: ctx.tenantId, locationId, account },
//       t,
//     );
//     const currentBalance = num(balRows[0]?.current_balance);
//     if (!balRows.length || Math.abs(currentBalance - walked.finalRun) > 0.005) {
//       plan.problems.push(
//         `The ${label} balance (₹${currentBalance.toFixed(2)}) does not match its history (₹${walked.finalRun.toFixed(2)}). Nothing was changed - this needs a manual check.`,
//       );
//       continue;
//     }

//     let run = base;
//     let negative = false;
//     for (const r of walked.ordered) {
//       if (removedSet.has(String(r.id))) continue;
//       run = r2(run + num(r.amount));
//       if (run < -0.005) negative = true;
//       if (Math.abs(run - num(r.balance_after)) > 0.005) {
//         plan.ledgerUpdates.push({ id: String(r.id), balanceAfter: run });
//       }
//     }
//     if (negative) {
//       plan.problems.push(
//         `Removing this would make the ${label} go below zero - some of that cash was already spent or moved. Settle that first. Nothing was changed.`,
//       );
//       continue;
//     }
//     plan.balanceUpdates.push({
//       locationId,
//       account,
//       from: currentBalance,
//       to: run,
//     });

//     const removedNet = removed.reduce((s, r) => s + num(r.amount), 0);
//     if (account === "petty") plan.net.petty = r2(plan.net.petty + removedNet);
//     else plan.net.main = r2(plan.net.main + removedNet);

//     if (!netByDay.has(locationId)) netByDay.set(locationId, new Map());
//     const accMap = netByDay.get(locationId)!;
//     if (!accMap.has(account)) accMap.set(account, new Map());
//     const dayMap = accMap.get(account)!;
//     for (const r of removed) {
//       const d = String(r.entry_date_s);
//       dayMap.set(d, r2((dayMap.get(d) ?? 0) + num(r.amount)));
//       const cur = minDateByLoc.get(locationId);
//       if (!cur || d < cur) minDateByLoc.set(locationId, d);
//     }
//   }

//   // Daily opening / closing figures of the affected days.
//   for (const [locationId, minDate] of minDateByLoc) {
//     const days = await select(
//       `SELECT id, DATE_FORMAT(drawer_date, '%Y-%m-%d') AS d, status,
//               opening_main, opening_petty, system_closing_main, system_closing_petty,
//               counted_main, counted_petty
//          FROM cash_drawer_days
//         WHERE tenant_id = :tenantId AND location_id = :locationId AND drawer_date >= :minDate`,
//       { tenantId: ctx.tenantId, locationId, minDate },
//       t,
//     );
//     const accMap = netByDay.get(locationId)!;
//     for (const day of days) {
//       const sets: Record<string, number> = {};
//       for (const account of ["main", "petty"] as const) {
//         const dayMap = accMap.get(account);
//         if (!dayMap) continue;
//         let before = 0;
//         let upTo = 0;
//         for (const [d, v] of dayMap) {
//           if (d < day.d) before += v;
//           if (d <= day.d) upTo += v;
//         }
//         before = r2(before);
//         upTo = r2(upTo);
//         const op = day[`opening_${account}`];
//         if (op != null && Math.abs(before) > 0.004) {
//           sets[`opening_${account}`] = r2(num(op) - before);
//         }
//         const sc = day[`system_closing_${account}`];
//         if (sc != null && Math.abs(upTo) > 0.004) {
//           const newSc = r2(num(sc) - upTo);
//           sets[`system_closing_${account}`] = newSc;
//           const counted = day[`counted_${account}`];
//           if (counted != null) {
//             sets[`variance_${account}`] = r2(num(counted) - newSc);
//           }
//         }
//       }
//       if (Object.keys(sets).length) {
//         const wasClosed = day.status === "closed";
//         plan.dayUpdates.push({
//           id: String(day.id),
//           date: day.d,
//           wasClosed,
//           sets,
//         });
//         if (wasClosed) plan.closedDaysAffected.push(day.d);
//       }
//     }
//   }
//   return plan;
// }

// // ─────────────────────────────────────────────────────────────────────────
// // 3. Public API
// // ─────────────────────────────────────────────────────────────────────────
// function assertSuperAdmin(ctx: Ctx) {
//   if (ctx.role !== "tenant_super_admin") {
//     throw new ForbiddenError("Only a super admin can remove test data");
//   }
// }

// function summarise(
//   data: Awaited<ReturnType<typeof collect>>,
//   plan: DrawerPlan,
// ) {
//   const byMode: Record<string, number> = {};
//   for (const s of data.splits) {
//     byMode[s.payment_mode] = r2((byMode[s.payment_mode] ?? 0) + num(s.amount));
//   }
//   const byType: Record<string, number> = {};
//   for (const x of data.txns) byType[x.type] = (byType[x.type] ?? 0) + 1;
//   const dates = data.txns.map((x) => new Date(x.created_at).getTime());
//   return {
//     counts: {
//       cards: data.cards.length,
//       transactions: data.txns.length,
//       paymentSplits: data.splits.length,
//       cashDrawerEntries: data.ledger.length,
//       couponRedemptions: data.couponRedemptions.length,
//       gameEntitlements: data.entitlements.length,
//       softPlaySessions: data.softPlay.length,
//       redemptions: data.redemptions.length,
//       offlineSyncLogs: data.offlineLogs.length,
//       legacyMigrationClaims: data.claims.length,
//     },
//     transactionsByType: byType,
//     paymentsByMode: byMode,
//     firstActivityAt: dates.length
//       ? new Date(Math.min(...dates)).toISOString()
//       : null,
//     lastActivityAt: dates.length
//       ? new Date(Math.max(...dates)).toISOString()
//       : null,
//     drawer: {
//       netMain: plan.net.main,
//       netPetty: plan.net.petty,
//       entriesRebalanced: plan.ledgerUpdates.length,
//       closedDaysAffected: plan.closedDaysAffected,
//     },
//   };
// }

// class TestDataPurgeService {
//   // Dry run - changes nothing. The screen shows this before the admin confirms.
//   async previewCustomer(ctx: Ctx, customerId: string) {
//     assertSuperAdmin(ctx);
//     const data = await collect(ctx, customerId);
//     const plan = await planDrawer(ctx, data.ledger);
//     const s = summarise(data, plan);
//     const problems = [
//       ...data.blockers.map((b) => `${b.label}: ${b.count}`),
//       ...plan.problems,
//     ];
//     return {
//       customer: {
//         id: data.customer.id,
//         name: data.customer.name,
//         phoneLast4: last4(data.customer.phone),
//         alreadyDeleted: !!data.customer.deleted_at,
//       },
//       cards: data.cards.map((c) => ({
//         id: c.id,
//         rfidUid: c.rfid_uid,
//         status: c.status,
//         mainBalance: num(c.main_balance),
//         bonusBalance: num(c.bonus_balance),
//         ticketBalance: num(c.ticket_balance),
//       })),
//       ...s,
//       blockers: data.blockers,
//       problems,
//       canPurge: problems.length === 0,
//     };
//   }

//   async purgeCustomer(ctx: Ctx, customerId: string, dto: PurgeCustomerDTO) {
//     assertSuperAdmin(ctx);
//     try {
//       return await sequelize
//         .transaction(async (t) => {
//           const data = await collect(ctx, customerId, t, true);

//           if (
//             String(data.customer.name).trim().toLowerCase() !==
//             dto.confirmName.trim().toLowerCase()
//           ) {
//             throw new BadRequestError(
//               "The name you typed does not match this customer. Nothing was removed.",
//             );
//           }
//           if (data.blockers.length) {
//             throw new BadRequestError(
//               `This customer cannot be removed with this tool: ${data.blockers
//                 .map((b) => `${b.label} (${b.count})`)
//                 .join(", ")}.`,
//             );
//           }

//           const plan = await planDrawer(ctx, data.ledger, t, true);
//           if (plan.problems.length) {
//             throw new BadRequestError(plan.problems.join(" "));
//           }

//           const summary = summarise(data, plan);

//           // 1. keep a full copy first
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
//            VALUES (:id, :tenantId, 'customer', :entityId, :label, :locationId,
//               :reason, :by, :byName, :summary, :snapshot)`,
//             {
//               id: archiveId,
//               tenantId: ctx.tenantId,
//               entityId: customerId,
//               label: String(data.customer.name).slice(0, 200),
//               locationId: data.customer.location_id ?? null,
//               reason: dto.reason,
//               by: ctx.userId,
//               byName: me[0]?.name ?? null,
//               summary: JSON.stringify(summary),
//               snapshot: JSON.stringify({
//                 customer: data.customer,
//                 cards: data.cards,
//                 wallet_transactions: data.txns,
//                 payment_splits: data.splits,
//                 cash_drawer_ledger: data.ledger,
//                 coupon_redemptions: data.couponRedemptions,
//                 card_game_entitlements: data.entitlements,
//                 soft_play_sessions: data.softPlay,
//                 redemptions: data.redemptions,
//                 redemption_items: data.redemptionItems,
//                 offline_sync_logs: data.offlineLogs,
//                 legacy_migration_claims: data.claims,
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

//           // 2. cash drawer: remove the entries, then rebuild everything after them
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
//               WHERE tenant_id = :tenantId AND location_id = :loc AND account = :acc`,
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

//           // 3. the customer's own records (children before parents)
//           await run(
//             `DELETE FROM payment_splits WHERE transaction_id IN (:txIds)`,
//             { txIds },
//             t,
//           );
//           const has = (name: string) => data.tables.has(name);
//           if (has("coupon_redemptions")) {
//             await run(
//               `DELETE FROM coupon_redemptions WHERE customer_id = :customerId OR card_id IN (:cardIds)`,
//               { customerId, cardIds },
//               t,
//             );
//           }
//           if (has("legacy_migration_claims")) {
//             await run(
//               `DELETE FROM legacy_migration_claims
//               WHERE tenant_id = :tenantId AND (customer_id = :customerId OR card_id IN (:cardIds))`,
//               { tenantId: ctx.tenantId, customerId, cardIds },
//               t,
//             );
//           }
//           if (data.redemptions.length && has("redemptions")) {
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
//           if (has("card_game_entitlements")) {
//             await run(
//               `DELETE FROM card_game_entitlements WHERE card_id IN (:cardIds)`,
//               { cardIds },
//               t,
//             );
//           }
//           if (has("soft_play_sessions")) {
//             await run(
//               `DELETE FROM soft_play_sessions WHERE card_id IN (:cardIds)`,
//               { cardIds },
//               t,
//             );
//           }
//           if (has("offline_sync_logs")) {
//             await run(
//               `DELETE FROM offline_sync_logs WHERE card_id IN (:cardIds)`,
//               { cardIds },
//               t,
//             );
//           }
//           await run(
//             `DELETE FROM wallet_transactions WHERE tenant_id = :tenantId AND card_id IN (:cardIds)`,
//             { tenantId: ctx.tenantId, cardIds },
//             t,
//           );

//           // 4. give the physical cards back to stock, exactly like "Reset Card"
//           for (const c of data.cards) {
//             if (c.status !== "unassigned") {
//               const releaseCategoryId = c.issued_location_id
//                 ? await cardCategoryService.resolveCrossBranchCategoryId(
//                     ctx.tenantId,
//                     String(c.issued_location_id),
//                     c.category_id ?? null,
//                   )
//                 : null;
//               await run(
//                 `UPDATE cards SET customer_id = NULL, main_balance = 0, bonus_balance = 0,
//                       ticket_balance = 0, time_play_balance = 0, status = 'unassigned',
//                       assigned_at = NULL, previous_card_id = NULL
//                 WHERE id = :id AND tenant_id = :tenantId`,
//                 { id: c.id, tenantId: ctx.tenantId },
//                 t,
//               );
//               if (releaseCategoryId && c.issued_location_id) {
//                 await cardCategoryService.releaseStockWithinTransaction(
//                   ctx.tenantId,
//                   String(c.issued_location_id),
//                   releaseCategoryId,
//                   t,
//                 );
//               }
//             } else {
//               await run(
//                 `UPDATE cards SET customer_id = NULL WHERE id = :id AND tenant_id = :tenantId`,
//                 { id: c.id, tenantId: ctx.tenantId },
//                 t,
//               );
//             }
//           }

//           // 5. the customer (soft delete, same as Reset Card does)
//           await run(
//             `UPDATE customers SET deleted_at = NOW() WHERE id = :customerId AND tenant_id = :tenantId`,
//             { customerId, tenantId: ctx.tenantId },
//             t,
//           );

//           return { archiveId, customer: data.customer, summary, plan };
//         })
//         .then(async (res) => {
//           // After the commit. Never throws, never blocks.
//           await auditLogService.log({
//             tenantId: ctx.tenantId,
//             locationId: res.customer.location_id ?? null,
//             actorId: ctx.userId,
//             actorRole: ctx.role,
//             action: "delete",
//             entityType: "customer",
//             entityId: customerId,
//             summary:
//               `Removed test data of customer "${String(res.customer.name).slice(0, 120)}" (${res.summary.counts.transactions} transactions, ${res.summary.counts.cashDrawerEntries} cash drawer entries)`.slice(
//                 0,
//                 300,
//               ),
//             meta: {
//               event: "test_data_purged",
//               archiveId: res.archiveId,
//               reason: dto.reason,
//               counts: res.summary.counts,
//               drawer: res.summary.drawer,
//             },
//           });
//           return {
//             archiveId: res.archiveId,
//             removed: res.summary.counts,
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
//           "This customer's data is linked to other records this tool does not handle yet. Nothing was removed.",
//         );
//       }
//       throw err;
//     }
//   }
// }

// export default new TestDataPurgeService();

// services/testDataPurge.service.ts
//
// Super-admin "Remove test data": permanently take ONE customer (and their
// cards, sales, payments and cash-drawer entries) out of the live data so
// they no longer appear in sales, EOD, the cash drawer or any report -
// without leaving "reversed" rows behind.
//
// Safety rules (this is money, so it is deliberately strict):
//   * super admin only; the admin must type the customer's name and give a
//     real reason;
//   * ONE database transaction - any problem rolls everything back;
//   * a full JSON snapshot of everything removed is stored FIRST in
//     data_purge_archive (nothing is ever really lost);
//   * it refuses customers that own real operational data this tool does
//     not handle (bookings, online payments, packages, direct sales,
//     reissued cards, a card still attached to a party) or that have a
//     long history;
//   * a card that was a PARTY card earlier and was later decommissioned and
//     given to this (test) customer is fine: only what happened from the
//     moment the customer was created is removed. The party-era history
//     (party_card_assignments, old plays) is never touched, because the
//     party's own sale lives in booking_payments and stays exactly as it was;
//   * the cash drawer is rebuilt exactly: removed entries are deleted, every
//     later running balance, the drawer balance and the closing figures of
//     the affected days are shifted by the same amount. If the ledger does
//     not add up, or the drawer would go negative, it stops and changes
//     nothing. A closed day is adjusted in place (no manual reopen needed).
//   * the physical card is released back to stock exactly like "Reset Card"
//     does, and the customer is soft-deleted.
import { QueryTypes, Transaction } from "sequelize";
import { v4 as uuidv4 } from "uuid";
import sequelize from "../db/models/sequelize";
import cardCategoryService from "./cardCategory.service";
import auditLogService from "./auditLog.service";
import {
  BadRequestError,
  ForbiddenError,
  NotFoundError,
} from "../utils/errors/app.error";
import { PurgeCustomerDTO } from "../dto/testDataPurge.dto";

interface Ctx {
  tenantId: string;
  userId: string;
  role: string;
  locationIds: string[];
}

type Row = Record<string, any>;

// A real customer with a long history should never be removed by one click.
const MAX_TXNS = 500;
// Matches no real row; lets every "IN (...)" query run without empty-list special cases.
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

// Some tables only exist in some deployments (legacy migration, soft play,
// party cards ...). A table that is not there simply has no rows for this
// customer, so it is skipped instead of failing the whole purge.
const loadTables = async (t?: Transaction): Promise<Set<string>> => {
  const rows = await select(
    `SELECT table_name AS t FROM information_schema.tables WHERE table_schema = DATABASE()`,
    {},
    t,
  );
  return new Set(rows.map((r) => String(r.t).toLowerCase()));
};

const last4 = (p?: string | null) => {
  const d = String(p ?? "").replace(/\D/g, "");
  return d ? d.slice(-4) : null;
};

// ─────────────────────────────────────────────────────────────────────────
// 1. Gather everything that belongs to the customer
// ─────────────────────────────────────────────────────────────────────────
async function collect(
  ctx: Ctx,
  customerId: string,
  t?: Transaction,
  lock = false,
) {
  const customers = await select(
    `SELECT id, tenant_id, location_id, name, phone, deleted_at,
            CAST(created_at AS CHAR) AS created_s
       FROM customers WHERE id = :customerId AND tenant_id = :tenantId LIMIT 1`,
    { customerId, tenantId: ctx.tenantId },
    t,
  );
  const customer = customers[0];
  if (!customer) throw new NotFoundError("Customer not found");
  const tables = await loadTables(t);
  const has = (name: string) => tables.has(name);
  // the core tables must exist; if not, this is not a deployment this tool fits
  for (const core of [
    "cards",
    "wallet_transactions",
    "payment_splits",
    "cash_drawer_ledger",
    "cash_drawer_balances",
    "cash_drawer_days",
  ]) {
    if (!has(core))
      throw new BadRequestError(
        `Table "${core}" is missing - this tool cannot run here.`,
      );
  }

  const cards = await select(
    `SELECT * FROM cards WHERE customer_id = :customerId AND tenant_id = :tenantId${lock ? " FOR UPDATE" : ""}`,
    { customerId, tenantId: ctx.tenantId },
    t,
  );
  const cardIds = cards.map((c) => String(c.id));
  const ids = cardIds.length ? cardIds : [NIL];

  // Cards that were ever a party card keep their party-era history. For
  // those cards only rows created since this customer exists are ours; for
  // every other card nothing changes (all rows belong to the customer).
  const partyRows =
    has("party_card_assignments") && cardIds.length
      ? await select(
          `SELECT DISTINCT card_id FROM party_card_assignments WHERE card_id IN (:ids)`,
          { ids },
          t,
        )
      : [];
  const partyCardSet = new Set(partyRows.map((r) => String(r.card_id)));
  const partyIds = cardIds.filter((c) => partyCardSet.has(c));
  const plainIds = cardIds.filter((c) => !partyCardSet.has(c));
  const scopeRep = {
    plainIds: plainIds.length ? plainIds : [NIL],
    partyIds: partyIds.length ? partyIds : [NIL],
    since: String(customer.created_s),
  };
  // SQL: "this card row is part of the customer's own life"
  const mine = (cardCol: string, timeCol: string) =>
    `(${cardCol} IN (:plainIds) OR (${cardCol} IN (:partyIds) AND ${timeCol} >= :since))`;

  const txns = await select(
    `SELECT * FROM wallet_transactions
      WHERE tenant_id = :tenantId AND ${mine("card_id", "created_at")} ORDER BY created_at ASC`,
    { tenantId: ctx.tenantId, ...scopeRep },
    t,
  );
  const txIds = txns.length ? txns.map((x) => String(x.id)) : [NIL];

  const splits = await select(
    `SELECT * FROM payment_splits WHERE transaction_id IN (:txIds)`,
    { txIds },
    t,
  );
  const ledger = await select(
    `SELECT l.*, CAST(l.created_at AS CHAR) AS created_s,
            DATE_FORMAT(l.entry_date, '%Y-%m-%d') AS entry_date_s
       FROM cash_drawer_ledger l
      WHERE l.tenant_id = :tenantId AND l.source_type = 'wallet_transaction'
        AND l.source_id IN (:txIds)`,
    { tenantId: ctx.tenantId, txIds },
    t,
  );
  const couponRedemptions = has("coupon_redemptions")
    ? await select(
        `SELECT * FROM coupon_redemptions WHERE customer_id = :customerId OR ${mine("card_id", "created_at")}`,
        { customerId, ...scopeRep },
        t,
      )
    : [];
  const entitlements = has("card_game_entitlements")
    ? await select(
        `SELECT * FROM card_game_entitlements WHERE ${mine("card_id", "created_at")}`,
        { ...scopeRep },
        t,
      )
    : [];
  const softPlay = has("soft_play_sessions")
    ? await select(
        `SELECT * FROM soft_play_sessions WHERE ${mine("card_id", "created_at")}`,
        { ...scopeRep },
        t,
      )
    : [];
  const redemptions = has("redemptions")
    ? await select(
        `SELECT * FROM redemptions WHERE ${mine("card_id", "created_at")}`,
        { ...scopeRep },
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
  const offlineLogs = has("offline_sync_logs")
    ? await select(
        `SELECT * FROM offline_sync_logs WHERE ${mine("card_id", "applied_at")}`,
        { ...scopeRep },
        t,
      )
    : [];
  // only exists where the secure legacy migration is installed
  const claims = has("legacy_migration_claims")
    ? await select(
        `SELECT * FROM legacy_migration_claims
          WHERE tenant_id = :tenantId AND (customer_id = :customerId OR card_id IN (:ids))`,
        { tenantId: ctx.tenantId, customerId, ids },
        t,
      )
    : [];

  // Real operational data this tool does NOT handle -> refuse.
  const blockers: { label: string; count: number }[] = [];
  const probe = async (
    label: string,
    table: string,
    sql: string,
    rep: Record<string, unknown>,
  ) => {
    if (!has(table)) return;
    const n = num((await select(sql, rep, t))[0]?.n);
    if (n > 0) blockers.push({ label, count: n });
  };
  await probe(
    "Bookings",
    "bookings",
    `SELECT COUNT(*) AS n FROM bookings WHERE customer_id = :customerId`,
    { customerId },
  );
  await probe(
    "Packages bought",
    "customer_packages",
    `SELECT COUNT(*) AS n FROM customer_packages WHERE customer_id = :customerId OR card_id IN (:ids)`,
    { customerId, ids },
  );
  await probe(
    "Direct (counter) sales",
    "direct_sales",
    `SELECT COUNT(*) AS n FROM direct_sales WHERE customer_id = :customerId`,
    { customerId },
  );
  await probe(
    "Online payments",
    "payment_orders",
    `SELECT COUNT(*) AS n FROM payment_orders WHERE customer_id = :customerId OR card_id IN (:ids)`,
    { customerId, ids },
  );
  await probe(
    "Reissued cards",
    "card_reissues",
    `SELECT COUNT(*) AS n FROM card_reissues
      WHERE customer_id = :customerId OR old_card_id IN (:ids) OR new_card_id IN (:ids)`,
    { customerId, ids },
  );
  // A card that WAS a party card is fine (its party history stays). A card
  // that is STILL attached to a party / is still a game card is not.
  const stillParty = cards.filter(
    (c) =>
      c.party_id != null || String(c.card_type ?? "customer") !== "customer",
  );
  if (stillParty.length) {
    blockers.push({
      label: "Card is still a party / game card (decommission it first)",
      count: stillParty.length,
    });
  }
  if (txns.length > MAX_TXNS) {
    blockers.push({
      label: `Long history (more than ${MAX_TXNS} transactions) - this does not look like test data`,
      count: txns.length,
    });
  }

  return {
    customer,
    cards,
    txns,
    splits,
    ledger,
    couponRedemptions,
    entitlements,
    softPlay,
    redemptions,
    redemptionItems,
    offlineLogs,
    claims,
    blockers,
    tables,
    partyHistoryKept: partyIds.length,
  };
}

// ─────────────────────────────────────────────────────────────────────────
// 2. Work out the exact cash-drawer rebuild (never writes)
// ─────────────────────────────────────────────────────────────────────────
interface DrawerPlan {
  problems: string[];
  removedLedgerIds: string[];
  ledgerUpdates: { id: string; balanceAfter: number }[];
  balanceUpdates: {
    locationId: string;
    account: string;
    from: number;
    to: number;
  }[];
  dayUpdates: {
    id: string;
    date: string;
    wasClosed: boolean;
    sets: Record<string, number>;
  }[];
  net: { main: number; petty: number };
  closedDaysAffected: string[];
}

// Walk a (location, account) ledger from `base`, putting same-timestamp
// entries into the only order that makes the running balance add up.
export function walkChain(
  rows: Row[],
  base: number,
): { ok: boolean; ordered: Row[]; finalRun: number } {
  const groups = new Map<string, Row[]>();
  for (const r of rows) {
    const k = String(r.created_s);
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k)!.push(r);
  }
  const keys = [...groups.keys()].sort();
  let run = base;
  const ordered: Row[] = [];
  for (const k of keys) {
    const pool = [...groups.get(k)!];
    while (pool.length) {
      const i = pool.findIndex(
        (r) => Math.abs(r2(run + num(r.amount)) - num(r.balance_after)) < 0.005,
      );
      if (i < 0) return { ok: false, ordered, finalRun: run };
      const [r] = pool.splice(i, 1);
      ordered.push(r);
      run = num(r.balance_after);
    }
  }
  return { ok: true, ordered, finalRun: run };
}

export async function planDrawer(
  ctx: Ctx,
  ledger: Row[],
  t?: Transaction,
  lock = false,
): Promise<DrawerPlan> {
  const plan: DrawerPlan = {
    problems: [],
    removedLedgerIds: ledger.map((l) => String(l.id)),
    ledgerUpdates: [],
    balanceUpdates: [],
    dayUpdates: [],
    net: { main: 0, petty: 0 },
    closedDaysAffected: [],
  };
  if (!ledger.length) return plan;

  const removedSet = new Set(plan.removedLedgerIds);
  const groups = new Map<string, Row[]>();
  for (const l of ledger) {
    const k = `${l.location_id}|${l.account}`;
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k)!.push(l);
  }

  // net removed per location -> account -> date
  const netByDay = new Map<string, Map<string, Map<string, number>>>();
  const minDateByLoc = new Map<string, string>();

  for (const [key, removed] of groups) {
    const [locationId, account] = key.split("|");
    const label = `${account === "petty" ? "petty" : "main"} cash drawer`;
    const minCreated = removed.map((r) => String(r.created_s)).sort()[0];

    const rows = await select(
      `SELECT id, amount, balance_after, CAST(created_at AS CHAR) AS created_s,
              DATE_FORMAT(entry_date, '%Y-%m-%d') AS entry_date_s
         FROM cash_drawer_ledger
        WHERE tenant_id = :tenantId AND location_id = :locationId
          AND account = :account AND created_at >= :minCreated
        ORDER BY created_at ASC`,
      { tenantId: ctx.tenantId, locationId, account, minCreated },
      t,
    );

    // The balance before the first entry we look at is unknown when several
    // entries share one second, so try each of those as "first".
    const firstTs = String(rows[0]?.created_s);
    const firstGroup = rows.filter((r) => String(r.created_s) === firstTs);
    let walked: ReturnType<typeof walkChain> | null = null;
    for (const cand of firstGroup) {
      const base = r2(num(cand.balance_after) - num(cand.amount));
      const w = walkChain(rows, base);
      if (w.ok) {
        walked = { ...w };
        (walked as any).base = base;
        break;
      }
    }
    if (!walked) {
      plan.problems.push(
        `The ${label} history does not add up (or has entries it cannot put in order). Nothing was changed - this needs a manual check.`,
      );
      continue;
    }
    const base = (walked as any).base as number;

    const balRows = await select(
      `SELECT current_balance FROM cash_drawer_balances
        WHERE tenant_id = :tenantId AND location_id = :locationId AND account = :account
        ${lock ? "FOR UPDATE" : ""}`,
      { tenantId: ctx.tenantId, locationId, account },
      t,
    );
    const currentBalance = num(balRows[0]?.current_balance);
    if (!balRows.length || Math.abs(currentBalance - walked.finalRun) > 0.005) {
      plan.problems.push(
        `The ${label} balance (₹${currentBalance.toFixed(2)}) does not match its history (₹${walked.finalRun.toFixed(2)}). Nothing was changed - this needs a manual check.`,
      );
      continue;
    }

    let run = base;
    let negative = false;
    for (const r of walked.ordered) {
      if (removedSet.has(String(r.id))) continue;
      run = r2(run + num(r.amount));
      if (run < -0.005) negative = true;
      if (Math.abs(run - num(r.balance_after)) > 0.005) {
        plan.ledgerUpdates.push({ id: String(r.id), balanceAfter: run });
      }
    }
    if (negative) {
      plan.problems.push(
        `Removing this would make the ${label} go below zero - some of that cash was already spent or moved. Settle that first. Nothing was changed.`,
      );
      continue;
    }
    plan.balanceUpdates.push({
      locationId,
      account,
      from: currentBalance,
      to: run,
    });

    const removedNet = removed.reduce((s, r) => s + num(r.amount), 0);
    if (account === "petty") plan.net.petty = r2(plan.net.petty + removedNet);
    else plan.net.main = r2(plan.net.main + removedNet);

    if (!netByDay.has(locationId)) netByDay.set(locationId, new Map());
    const accMap = netByDay.get(locationId)!;
    if (!accMap.has(account)) accMap.set(account, new Map());
    const dayMap = accMap.get(account)!;
    for (const r of removed) {
      const d = String(r.entry_date_s);
      dayMap.set(d, r2((dayMap.get(d) ?? 0) + num(r.amount)));
      const cur = minDateByLoc.get(locationId);
      if (!cur || d < cur) minDateByLoc.set(locationId, d);
    }
  }

  // Daily opening / closing figures of the affected days.
  for (const [locationId, minDate] of minDateByLoc) {
    const days = await select(
      `SELECT id, DATE_FORMAT(drawer_date, '%Y-%m-%d') AS d, status,
              opening_main, opening_petty, system_closing_main, system_closing_petty,
              counted_main, counted_petty
         FROM cash_drawer_days
        WHERE tenant_id = :tenantId AND location_id = :locationId AND drawer_date >= :minDate`,
      { tenantId: ctx.tenantId, locationId, minDate },
      t,
    );
    const accMap = netByDay.get(locationId)!;
    for (const day of days) {
      const sets: Record<string, number> = {};
      for (const account of ["main", "petty"] as const) {
        const dayMap = accMap.get(account);
        if (!dayMap) continue;
        let before = 0;
        let upTo = 0;
        for (const [d, v] of dayMap) {
          if (d < day.d) before += v;
          if (d <= day.d) upTo += v;
        }
        before = r2(before);
        upTo = r2(upTo);
        const op = day[`opening_${account}`];
        if (op != null && Math.abs(before) > 0.004) {
          sets[`opening_${account}`] = r2(num(op) - before);
        }
        const sc = day[`system_closing_${account}`];
        if (sc != null && Math.abs(upTo) > 0.004) {
          const newSc = r2(num(sc) - upTo);
          sets[`system_closing_${account}`] = newSc;
          const counted = day[`counted_${account}`];
          if (counted != null) {
            sets[`variance_${account}`] = r2(num(counted) - newSc);
          }
        }
      }
      if (Object.keys(sets).length) {
        const wasClosed = day.status === "closed";
        plan.dayUpdates.push({
          id: String(day.id),
          date: day.d,
          wasClosed,
          sets,
        });
        if (wasClosed) plan.closedDaysAffected.push(day.d);
      }
    }
  }
  return plan;
}

// ─────────────────────────────────────────────────────────────────────────
// 3. Public API
// ─────────────────────────────────────────────────────────────────────────
function assertSuperAdmin(ctx: Ctx) {
  if (ctx.role !== "tenant_super_admin") {
    throw new ForbiddenError("Only a super admin can remove test data");
  }
}

function summarise(
  data: Awaited<ReturnType<typeof collect>>,
  plan: DrawerPlan,
) {
  const byMode: Record<string, number> = {};
  for (const s of data.splits) {
    byMode[s.payment_mode] = r2((byMode[s.payment_mode] ?? 0) + num(s.amount));
  }
  const byType: Record<string, number> = {};
  for (const x of data.txns) byType[x.type] = (byType[x.type] ?? 0) + 1;
  const dates = data.txns.map((x) => new Date(x.created_at).getTime());
  return {
    counts: {
      cards: data.cards.length,
      transactions: data.txns.length,
      paymentSplits: data.splits.length,
      cashDrawerEntries: data.ledger.length,
      couponRedemptions: data.couponRedemptions.length,
      gameEntitlements: data.entitlements.length,
      softPlaySessions: data.softPlay.length,
      redemptions: data.redemptions.length,
      offlineSyncLogs: data.offlineLogs.length,
      legacyMigrationClaims: data.claims.length,
    },
    transactionsByType: byType,
    paymentsByMode: byMode,
    firstActivityAt: dates.length
      ? new Date(Math.min(...dates)).toISOString()
      : null,
    lastActivityAt: dates.length
      ? new Date(Math.max(...dates)).toISOString()
      : null,
    drawer: {
      netMain: plan.net.main,
      netPetty: plan.net.petty,
      entriesRebalanced: plan.ledgerUpdates.length,
      closedDaysAffected: plan.closedDaysAffected,
    },
  };
}

class TestDataPurgeService {
  // Dry run - changes nothing. The screen shows this before the admin confirms.
  async previewCustomer(ctx: Ctx, customerId: string) {
    assertSuperAdmin(ctx);
    const data = await collect(ctx, customerId);
    const plan = await planDrawer(ctx, data.ledger);
    const s = summarise(data, plan);
    const problems = [
      ...data.blockers.map((b) => `${b.label}: ${b.count}`),
      ...plan.problems,
    ];
    return {
      customer: {
        id: data.customer.id,
        name: data.customer.name,
        phoneLast4: last4(data.customer.phone),
        alreadyDeleted: !!data.customer.deleted_at,
      },
      cards: data.cards.map((c) => ({
        id: c.id,
        rfidUid: c.rfid_uid,
        status: c.status,
        mainBalance: num(c.main_balance),
        bonusBalance: num(c.bonus_balance),
        ticketBalance: num(c.ticket_balance),
      })),
      ...s,
      blockers: data.blockers,
      problems,
      canPurge: problems.length === 0,
    };
  }

  async purgeCustomer(ctx: Ctx, customerId: string, dto: PurgeCustomerDTO) {
    assertSuperAdmin(ctx);
    try {
      return await sequelize
        .transaction(async (t) => {
          const data = await collect(ctx, customerId, t, true);

          if (
            String(data.customer.name).trim().toLowerCase() !==
            dto.confirmName.trim().toLowerCase()
          ) {
            throw new BadRequestError(
              "The name you typed does not match this customer. Nothing was removed.",
            );
          }
          if (data.blockers.length) {
            throw new BadRequestError(
              `This customer cannot be removed with this tool: ${data.blockers
                .map((b) => `${b.label} (${b.count})`)
                .join(", ")}.`,
            );
          }

          const plan = await planDrawer(ctx, data.ledger, t, true);
          if (plan.problems.length) {
            throw new BadRequestError(plan.problems.join(" "));
          }

          const summary = summarise(data, plan);

          // 1. keep a full copy first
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
           VALUES (:id, :tenantId, 'customer', :entityId, :label, :locationId,
              :reason, :by, :byName, :summary, :snapshot)`,
            {
              id: archiveId,
              tenantId: ctx.tenantId,
              entityId: customerId,
              label: String(data.customer.name).slice(0, 200),
              locationId: data.customer.location_id ?? null,
              reason: dto.reason,
              by: ctx.userId,
              byName: me[0]?.name ?? null,
              summary: JSON.stringify(summary),
              snapshot: JSON.stringify({
                customer: data.customer,
                cards: data.cards,
                wallet_transactions: data.txns,
                payment_splits: data.splits,
                cash_drawer_ledger: data.ledger,
                coupon_redemptions: data.couponRedemptions,
                card_game_entitlements: data.entitlements,
                soft_play_sessions: data.softPlay,
                redemptions: data.redemptions,
                redemption_items: data.redemptionItems,
                offline_sync_logs: data.offlineLogs,
                legacy_migration_claims: data.claims,
                partyHistoryKeptOnCards: data.partyHistoryKept,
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

          // 2. cash drawer: remove the entries, then rebuild everything after them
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

          // 3. the customer's own records (children before parents)
          await run(
            `DELETE FROM payment_splits WHERE transaction_id IN (:txIds)`,
            { txIds },
            t,
          );
          const has = (name: string) => data.tables.has(name);
          const idsOf = (rows: Row[]) =>
            rows.length ? rows.map((r) => String(r.id)) : [NIL];
          if (data.couponRedemptions.length && has("coupon_redemptions")) {
            await run(
              `DELETE FROM coupon_redemptions WHERE id IN (:ids)`,
              { ids: idsOf(data.couponRedemptions) },
              t,
            );
          }
          if (has("legacy_migration_claims")) {
            await run(
              `DELETE FROM legacy_migration_claims
              WHERE tenant_id = :tenantId AND (customer_id = :customerId OR card_id IN (:cardIds))`,
              { tenantId: ctx.tenantId, customerId, cardIds },
              t,
            );
          }
          if (data.redemptions.length && has("redemptions")) {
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
          if (data.entitlements.length && has("card_game_entitlements")) {
            await run(
              `DELETE FROM card_game_entitlements WHERE id IN (:ids)`,
              { ids: idsOf(data.entitlements) },
              t,
            );
          }
          if (data.softPlay.length && has("soft_play_sessions")) {
            await run(
              `DELETE FROM soft_play_sessions WHERE id IN (:ids)`,
              { ids: idsOf(data.softPlay) },
              t,
            );
          }
          if (data.offlineLogs.length && has("offline_sync_logs")) {
            await run(
              `DELETE FROM offline_sync_logs WHERE id IN (:ids)`,
              { ids: idsOf(data.offlineLogs) },
              t,
            );
          }
          if (data.txns.length) {
            await run(
              `DELETE FROM wallet_transactions WHERE tenant_id = :tenantId AND id IN (:ids)`,
              { tenantId: ctx.tenantId, ids: idsOf(data.txns) },
              t,
            );
          }

          // 4. give the physical cards back to stock, exactly like "Reset Card"
          for (const c of data.cards) {
            if (c.status !== "unassigned") {
              const releaseCategoryId = c.issued_location_id
                ? await cardCategoryService.resolveCrossBranchCategoryId(
                    ctx.tenantId,
                    String(c.issued_location_id),
                    c.category_id ?? null,
                  )
                : null;
              await run(
                `UPDATE cards SET customer_id = NULL, main_balance = 0, bonus_balance = 0,
                      ticket_balance = 0, time_play_balance = 0, status = 'unassigned',
                      assigned_at = NULL, previous_card_id = NULL,
                      last_punch_at = NULL, expire_date = NULL
                WHERE id = :id AND tenant_id = :tenantId`,
                { id: c.id, tenantId: ctx.tenantId },
                t,
              );
              if (releaseCategoryId && c.issued_location_id) {
                await cardCategoryService.releaseStockWithinTransaction(
                  ctx.tenantId,
                  String(c.issued_location_id),
                  releaseCategoryId,
                  t,
                );
              }
            } else {
              await run(
                `UPDATE cards SET customer_id = NULL WHERE id = :id AND tenant_id = :tenantId`,
                { id: c.id, tenantId: ctx.tenantId },
                t,
              );
            }
          }

          // 5. the customer (soft delete, same as Reset Card does)
          await run(
            `UPDATE customers SET deleted_at = NOW() WHERE id = :customerId AND tenant_id = :tenantId`,
            { customerId, tenantId: ctx.tenantId },
            t,
          );

          return { archiveId, customer: data.customer, summary, plan };
        })
        .then(async (res) => {
          // After the commit. Never throws, never blocks.
          await auditLogService.log({
            tenantId: ctx.tenantId,
            locationId: res.customer.location_id ?? null,
            actorId: ctx.userId,
            actorRole: ctx.role,
            action: "delete",
            entityType: "customer",
            entityId: customerId,
            summary:
              `Removed test data of customer "${String(res.customer.name).slice(0, 120)}" (${res.summary.counts.transactions} transactions, ${res.summary.counts.cashDrawerEntries} cash drawer entries)`.slice(
                0,
                300,
              ),
            meta: {
              event: "test_data_purged",
              archiveId: res.archiveId,
              reason: dto.reason,
              counts: res.summary.counts,
              drawer: res.summary.drawer,
            },
          });
          return {
            archiveId: res.archiveId,
            removed: res.summary.counts,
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
          "This customer's data is linked to other records this tool does not handle yet. Nothing was removed.",
        );
      }
      throw err;
    }
  }
}

export default new TestDataPurgeService();
