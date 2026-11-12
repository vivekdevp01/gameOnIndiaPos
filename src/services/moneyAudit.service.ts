// // import { QueryTypes } from "sequelize";
// // import sequelize from "../db/models/sequelize";
// // import { ForbiddenError } from "../utils/errors/app.error";
// // import { istTodayISO, istStart, istEnd } from "../utils/date.util";

// // // Money Audit feed - ONE list of every money-related action with WHO did it.
// // //
// // // It reads the places where the app already records the actor, so nothing
// // // is double-counted and old history shows up without any backfill:
// // //   reversal           wallet_transactions  (reversed_by / reason / remarks)
// // //   payment_mode_edit  wallet_transactions  (payment_mode_edited_by / reason)
// // //   card_reset         card_reset_logs      (reset_by / reason / remarks)
// // //   recharge           wallet_transactions  (cashier_id)
// // //   wallet_other       wallet_transactions  (adjustment, refund, fees, credits)
// // //   money.*            audit_logs           (expense edit/delete, drawer
// // //                                            adjust/reopen, refund, merge,
// // //                                            add tickets, party void) written
// // //                                            by the auditMoney middleware.
// // export const MONEY_KINDS = [
// //   "reversal",
// //   "payment_mode_edit",
// //   "card_reset",
// //   "recharge",
// //   "wallet_other",
// //   "money.expense",
// //   "money.drawer",
// //   "money.refund",
// //   "money.merge",
// //   "money.tickets",
// //   "money.party_void",
// // ] as const;

// // interface Ctx {
// //   tenantId: string;
// //   role: string;
// // }
// // interface Filters {
// //   locationId?: string;
// //   actorId?: string;
// //   kind?: string; // one kind or comma list
// //   q?: string;
// //   startDate?: string;
// //   endDate?: string;
// //   page?: number;
// //   pageSize?: number;
// // }

// // const AUDIT_JSON_REASON =
// //   "NULLIF(JSON_UNQUOTE(JSON_EXTRACT(a.meta,'$.reason')),'null')";
// // const AUDIT_JSON_AMOUNT = "JSON_EXTRACT(a.meta,'$.amount')";

// // function unionSql(locFilter: boolean) {
// //   const loc = (col: string) => (locFilter ? ` AND ${col} = :locationId` : "");
// //   return `
// //   SELECT wt.id AS id, wt.reversed_at AS ts, 'reversal' AS kind, wt.reversed_by AS actor_id,
// //          NULL AS actor_name_fallback, NULL AS actor_role_fallback,
// //          wt.location_id AS location_id, wt.card_id AS card_id, NULL AS cust_id,
// //          wt.final_amount AS amount, wt.reversal_reason AS reason, wt.reversal_remarks AS remarks,
// //          CONCAT('Reversed a "', wt.type, '" entry', IFNULL(CONCAT(' (', wt.payment_mode, ')'), '')) AS detail
// //     FROM wallet_transactions wt
// //    WHERE wt.tenant_id = :tenantId AND wt.is_reversed = 1 AND wt.reversed_at IS NOT NULL
// //      AND wt.reversed_at BETWEEN :start AND :end${loc("wt.location_id")}
// //   UNION ALL
// //   SELECT CONCAT(wt.id,'-pm'), wt.payment_mode_edited_at, 'payment_mode_edit', wt.payment_mode_edited_by,
// //          NULL, NULL, wt.location_id, wt.card_id, NULL, wt.final_amount,
// //          wt.payment_mode_edit_reason, NULL,
// //          CONCAT('Payment mode changed ', IFNULL(wt.original_payment_mode,'?'), ' -> ', IFNULL(wt.payment_mode,'?'))
// //     FROM wallet_transactions wt
// //    WHERE wt.tenant_id = :tenantId AND wt.payment_mode_edited_at IS NOT NULL
// //      AND wt.payment_mode_edited_at BETWEEN :start AND :end${loc("wt.location_id")}
// //   UNION ALL
// //   SELECT r.id, r.created_at, 'card_reset', r.reset_by, NULL, NULL, r.location_id, r.card_id,
// //          r.previous_customer_id,
// //          (IFNULL(r.main_balance_at_reset,0) + IFNULL(r.bonus_balance_at_reset,0)),
// //          r.reason, r.remarks,
// //          CONCAT('Card reset/recycled. Balance wiped: main ', IFNULL(r.main_balance_at_reset,0),
// //                 ', bonus ', IFNULL(r.bonus_balance_at_reset,0),
// //                 ', tickets ', IFNULL(r.ticket_balance_at_reset,0))
// //     FROM card_reset_logs r
// //    WHERE r.tenant_id = :tenantId AND r.created_at BETWEEN :start AND :end${loc("r.location_id")}
// //   UNION ALL
// //   SELECT wt.id, wt.created_at, 'recharge', wt.cashier_id, NULL, NULL, wt.location_id, wt.card_id, NULL,
// //          wt.final_amount, NULL, NULL,
// //          CONCAT(IF(wt.payment_mode IS NULL, 'Recharge', CONCAT('Recharge via ', wt.payment_mode)),
// //                 IF(wt.is_reversed = 1, ' (later reversed)', ''))
// //     FROM wallet_transactions wt
// //    WHERE wt.tenant_id = :tenantId AND wt.type = 'recharge'
// //      AND wt.created_at BETWEEN :start AND :end${loc("wt.location_id")}
// //   UNION ALL
// //   SELECT wt.id, wt.created_at, 'wallet_other', wt.cashier_id, NULL, NULL, wt.location_id, wt.card_id, NULL,
// //          wt.final_amount, NULL, NULL, CONCAT('Wallet entry: ', wt.type)
// //     FROM wallet_transactions wt
// //    WHERE wt.tenant_id = :tenantId
// //      AND wt.type IN ('adjustment','refund','reissue_fee','migration_credit','merge_credit')
// //      AND wt.created_at BETWEEN :start AND :end${loc("wt.location_id")}
// //   UNION ALL
// //   SELECT a.id, a.created_at, a.entity_type, a.actor_id, a.actor_name, a.actor_role, a.location_id,
// //          NULL, NULL, ${AUDIT_JSON_AMOUNT}, ${AUDIT_JSON_REASON}, NULL, a.summary
// //     FROM audit_logs a
// //    WHERE a.tenant_id = :tenantId AND a.entity_type LIKE 'money.%'
// //      AND a.created_at BETWEEN :start AND :end${loc("a.location_id")}
// // `;
// // }

// // class MoneyAuditService {
// //   async list(creator: Ctx, f: Filters) {
// //     // Owner-only on purpose: this page shows every staff member's money actions.
// //     if (creator.role !== "tenant_super_admin") {
// //       throw new ForbiddenError("Only the Super Admin can open the Money Audit");
// //     }
// //     const [y, m] = istTodayISO().split("-");
// //     const start = f.startDate
// //       ? istStart(f.startDate)
// //       : istStart(`${y}-${m}-01`);
// //     const end = f.endDate ? istEnd(f.endDate) : new Date();
// //     const page = f.page && f.page > 0 ? f.page : 1;
// //     const pageSize = Math.min(
// //       f.pageSize && f.pageSize > 0 ? f.pageSize : 25,
// //       200,
// //     );

// //     const repl: Record<string, any> = {
// //       tenantId: creator.tenantId,
// //       start,
// //       end,
// //     };
// //     if (f.locationId) repl.locationId = f.locationId;

// //     const kinds = (f.kind || "")
// //       .split(",")
// //       .map((s) => s.trim())
// //       .filter((s) => (MONEY_KINDS as readonly string[]).includes(s));

// //     const base = unionSql(!!f.locationId);
// //     const where: string[] = [];
// //     if (kinds.length) {
// //       where.push("x.kind IN (:kinds)");
// //       repl.kinds = kinds;
// //     }
// //     if (f.actorId) {
// //       where.push("x.actor_id = :actorId");
// //       repl.actorId = f.actorId;
// //     }
// //     if (f.q && f.q.trim()) {
// //       where.push(
// //         `(c.rfid_uid LIKE :q OR cu.name LIKE :q OR cu.phone LIKE :q OR x.reason LIKE :q
// //           OR x.remarks LIKE :q OR x.detail LIKE :q OR u.name LIKE :q OR x.actor_name_fallback LIKE :q)`,
// //       );
// //       repl.q = `%${f.q.trim()}%`;
// //     }
// //     const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";
// //     const joins = `
// //       FROM (${base}) x
// //       LEFT JOIN users u ON u.id = x.actor_id
// //       LEFT JOIN roles r ON r.id = u.role_id
// //       LEFT JOIN cards c ON c.id = x.card_id
// //       LEFT JOIN customers cu ON cu.id = COALESCE(x.cust_id, c.customer_id)
// //       LEFT JOIN locations l ON l.id = x.location_id
// //       ${whereSql}`;

// //     const rows = await sequelize.query<any>(
// //       `SELECT x.id, x.ts, x.kind, x.actor_id,
// //               COALESCE(u.name, x.actor_name_fallback) AS actor_name,
// //               COALESCE(r.name, x.actor_role_fallback) AS actor_role,
// //               x.location_id, l.name AS location_name,
// //               x.card_id, c.rfid_uid AS card_uid, cu.name AS customer_name, cu.phone AS customer_phone,
// //               x.amount, x.reason, x.remarks, x.detail
// //          ${joins}
// //         ORDER BY x.ts DESC, x.id DESC
// //         LIMIT :limit OFFSET :offset`,
// //       {
// //         type: QueryTypes.SELECT,
// //         replacements: {
// //           ...repl,
// //           limit: pageSize,
// //           offset: (page - 1) * pageSize,
// //         },
// //       },
// //     );

// //     const [{ total }] = await sequelize.query<any>(
// //       `SELECT COUNT(*) AS total ${joins}`,
// //       { type: QueryTypes.SELECT, replacements: repl },
// //     );
// //     const byKind = await sequelize.query<any>(
// //       `SELECT x.kind AS kind, COUNT(*) AS n, COALESCE(SUM(x.amount),0) AS amount ${joins} GROUP BY x.kind`,
// //       { type: QueryTypes.SELECT, replacements: repl },
// //     );
// //     const byActor = await sequelize.query<any>(
// //       `SELECT x.actor_id AS actor_id, COALESCE(u.name, x.actor_name_fallback, 'Unknown') AS actor_name,
// //               COUNT(*) AS n
// //          ${joins}
// //         GROUP BY x.actor_id, COALESCE(u.name, x.actor_name_fallback, 'Unknown')
// //         ORDER BY n DESC LIMIT 30`,
// //       { type: QueryTypes.SELECT, replacements: repl },
// //     );

// //     return {
// //       entries: rows.map((r) => ({
// //         id: r.id,
// //         at: r.ts,
// //         kind: r.kind,
// //         actorId: r.actor_id,
// //         actorName: r.actor_name,
// //         actorRole: r.actor_role,
// //         locationId: r.location_id,
// //         locationName: r.location_name,
// //         cardId: r.card_id,
// //         cardUid: r.card_uid,
// //         customerName: r.customer_name,
// //         customerPhone: r.customer_phone,
// //         amount:
// //           r.amount === null || r.amount === undefined ? null : Number(r.amount),
// //         reason: r.reason,
// //         remarks: r.remarks,
// //         detail: r.detail,
// //       })),
// //       pagination: {
// //         page,
// //         pageSize,
// //         total: Number(total),
// //         totalPages: Math.max(1, Math.ceil(Number(total) / pageSize)),
// //       },
// //       stats: {
// //         byKind: byKind.map((k) => ({
// //           kind: k.kind,
// //           count: Number(k.n),
// //           amount: Number(k.amount),
// //         })),
// //         byActor: byActor.map((a) => ({
// //           actorId: a.actor_id,
// //           actorName: a.actor_name,
// //           count: Number(a.n),
// //         })),
// //       },
// //     };
// //   }
// // }

// // export default new MoneyAuditService();

// import { QueryTypes } from "sequelize";
// import sequelize from "../db/models/sequelize";
// import { ForbiddenError } from "../utils/errors/app.error";
// import { istTodayISO, istStart, istEnd } from "../utils/date.util";

// // Money Audit feed - ONE list of every money-related action with WHO did it.
// //
// // It reads the places where the app already records the actor, so nothing
// // is double-counted and old history shows up without any backfill:
// //   reversal           wallet_transactions  (reversed_by / reason / remarks)
// //   payment_mode_edit  wallet_transactions  (payment_mode_edited_by / reason)
// //   card_reset         card_reset_logs      (reset_by / reason / remarks)
// //   recharge           wallet_transactions  (cashier_id)
// //   wallet_other       wallet_transactions  (adjustment, refund, fees, credits)
// //   money.*            audit_logs           (expense edit/delete, drawer
// //                                            adjust/reopen, refund, merge,
// //                                            add tickets, party void) written
// //                                            by the auditMoney middleware.
// export const MONEY_KINDS = [
//   "reversal",
//   "payment_mode_edit",
//   "card_reset",
//   "recharge",
//   "wallet_other",
//   "money.expense",
//   "money.drawer",
//   "money.refund",
//   "money.merge",
//   "money.tickets",
//   "money.party_void",
// ] as const;

// interface Ctx {
//   tenantId: string;
//   role: string;
// }
// interface Filters {
//   locationId?: string;
//   actorId?: string;
//   kind?: string; // one kind or comma list
//   q?: string;
//   startDate?: string;
//   endDate?: string;
//   page?: number;
//   pageSize?: number;
// }

// const AUDIT_JSON_REASON =
//   "NULLIF(JSON_UNQUOTE(JSON_EXTRACT(a.meta,'$.reason')),'null')";
// const AUDIT_JSON_AMOUNT = "JSON_EXTRACT(a.meta,'$.amount')";
// const AUDIT_JSON_TICKETS = "JSON_EXTRACT(a.meta,'$.tickets')";
// // Tickets / merge entries carry the card id in their meta, so the page can
// // show WHICH card and customer they were for.
// const AUDIT_CARD_ID = `CASE WHEN a.entity_type IN ('money.tickets','money.merge')
//     THEN COALESCE(NULLIF(JSON_UNQUOTE(JSON_EXTRACT(a.meta,'$.cardId')),'null'),
//                   NULLIF(JSON_UNQUOTE(JSON_EXTRACT(a.meta,'$.targetCardId')),'null'),
//                   a.entity_id)
//     END`;

// function unionSql(locFilter: boolean) {
//   const loc = (col: string) => (locFilter ? ` AND ${col} = :locationId` : "");
//   return `
//   SELECT wt.id AS id, wt.reversed_at AS ts, 'reversal' AS kind, wt.reversed_by AS actor_id,
//          NULL AS actor_name_fallback, NULL AS actor_role_fallback,
//          wt.location_id AS location_id, wt.card_id AS card_id, NULL AS cust_id,
//          wt.final_amount AS amount, wt.reversal_reason AS reason, wt.reversal_remarks AS remarks,
//          CONCAT('Reversed a "', wt.type, '" entry', IFNULL(CONCAT(' (', wt.payment_mode, ')'), '')) AS detail,
//          NULL AS qty
//     FROM wallet_transactions wt
//    WHERE wt.tenant_id = :tenantId AND wt.is_reversed = 1 AND wt.reversed_at IS NOT NULL
//      AND wt.reversed_at BETWEEN :start AND :end${loc("wt.location_id")}
//   UNION ALL
//   SELECT CONCAT(wt.id,'-pm'), wt.payment_mode_edited_at, 'payment_mode_edit', wt.payment_mode_edited_by,
//          NULL, NULL, wt.location_id, wt.card_id, NULL, wt.final_amount,
//          wt.payment_mode_edit_reason, NULL,
//          CONCAT('Payment mode changed ', IFNULL(wt.original_payment_mode,'?'), ' -> ', IFNULL(wt.payment_mode,'?')),
//          NULL
//     FROM wallet_transactions wt
//    WHERE wt.tenant_id = :tenantId AND wt.payment_mode_edited_at IS NOT NULL
//      AND wt.payment_mode_edited_at BETWEEN :start AND :end${loc("wt.location_id")}
//   UNION ALL
//   SELECT r.id, r.created_at, 'card_reset', r.reset_by, NULL, NULL, r.location_id, r.card_id,
//          r.previous_customer_id,
//          (IFNULL(r.main_balance_at_reset,0) + IFNULL(r.bonus_balance_at_reset,0)),
//          r.reason, r.remarks,
//          CONCAT('Card reset/recycled. Balance wiped: main ', IFNULL(r.main_balance_at_reset,0),
//                 ', bonus ', IFNULL(r.bonus_balance_at_reset,0),
//                 ', tickets ', IFNULL(r.ticket_balance_at_reset,0)),
//          NULL
//     FROM card_reset_logs r
//    WHERE r.tenant_id = :tenantId AND r.created_at BETWEEN :start AND :end${loc("r.location_id")}
//   UNION ALL
//   SELECT wt.id, wt.created_at, 'recharge', wt.cashier_id, NULL, NULL, wt.location_id, wt.card_id, NULL,
//          wt.final_amount, NULL, NULL,
//          CONCAT(IF(wt.payment_mode IS NULL, 'Recharge', CONCAT('Recharge via ', wt.payment_mode)),
//                 IF(wt.is_reversed = 1, ' (later reversed)', '')),
//          NULL
//     FROM wallet_transactions wt
//    WHERE wt.tenant_id = :tenantId AND wt.type = 'recharge'
//      AND wt.created_at BETWEEN :start AND :end${loc("wt.location_id")}
//   UNION ALL
//   SELECT wt.id, wt.created_at, 'wallet_other', wt.cashier_id, NULL, NULL, wt.location_id, wt.card_id, NULL,
//          wt.final_amount, NULL, NULL, CONCAT('Wallet entry: ', wt.type), NULL
//     FROM wallet_transactions wt
//    WHERE wt.tenant_id = :tenantId
//      AND wt.type IN ('adjustment','refund','reissue_fee','migration_credit','merge_credit')
//      AND wt.created_at BETWEEN :start AND :end${loc("wt.location_id")}
//   UNION ALL
//   SELECT a.id, a.created_at, a.entity_type, a.actor_id, a.actor_name, a.actor_role, a.location_id,
//          ${AUDIT_CARD_ID}, NULL, ${AUDIT_JSON_AMOUNT}, ${AUDIT_JSON_REASON}, NULL, a.summary,
//          ${AUDIT_JSON_TICKETS}
//     FROM audit_logs a
//    WHERE a.tenant_id = :tenantId AND a.entity_type LIKE 'money.%'
//      AND a.created_at BETWEEN :start AND :end${loc("a.location_id")}
// `;
// }

// class MoneyAuditService {
//   async list(creator: Ctx, f: Filters) {
//     // Owner-only on purpose: this page shows every staff member's money actions.
//     if (creator.role !== "tenant_super_admin") {
//       throw new ForbiddenError("Only the Super Admin can open the Money Audit");
//     }
//     const [y, m] = istTodayISO().split("-");
//     const start = f.startDate
//       ? istStart(f.startDate)
//       : istStart(`${y}-${m}-01`);
//     const end = f.endDate ? istEnd(f.endDate) : new Date();
//     const page = f.page && f.page > 0 ? f.page : 1;
//     const pageSize = Math.min(
//       f.pageSize && f.pageSize > 0 ? f.pageSize : 25,
//       200,
//     );

//     const repl: Record<string, any> = {
//       tenantId: creator.tenantId,
//       start,
//       end,
//     };
//     if (f.locationId) repl.locationId = f.locationId;

//     const kinds = (f.kind || "")
//       .split(",")
//       .map((s) => s.trim())
//       .filter((s) => (MONEY_KINDS as readonly string[]).includes(s));

//     const base = unionSql(!!f.locationId);
//     const where: string[] = [];
//     if (kinds.length) {
//       where.push("x.kind IN (:kinds)");
//       repl.kinds = kinds;
//     }
//     if (f.actorId) {
//       where.push("x.actor_id = :actorId");
//       repl.actorId = f.actorId;
//     }
//     if (f.q && f.q.trim()) {
//       where.push(
//         `(c.rfid_uid LIKE :q OR cu.name LIKE :q OR cu.phone LIKE :q OR x.reason LIKE :q
//           OR x.remarks LIKE :q OR x.detail LIKE :q OR u.name LIKE :q OR x.actor_name_fallback LIKE :q)`,
//       );
//       repl.q = `%${f.q.trim()}%`;
//     }
//     const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";
//     const joins = `
//       FROM (${base}) x
//       LEFT JOIN users u ON u.id = x.actor_id
//       LEFT JOIN roles r ON r.id = u.role_id
//       LEFT JOIN cards c ON c.id = x.card_id
//       LEFT JOIN customers cu ON cu.id = COALESCE(x.cust_id, c.customer_id)
//       LEFT JOIN locations l ON l.id = x.location_id
//       ${whereSql}`;

//     const rows = await sequelize.query<any>(
//       `SELECT x.id, x.ts, x.kind, x.actor_id,
//               COALESCE(u.name, x.actor_name_fallback) AS actor_name,
//               COALESCE(r.name, x.actor_role_fallback) AS actor_role,
//               x.location_id, l.name AS location_name,
//               x.card_id, c.rfid_uid AS card_uid, cu.name AS customer_name, cu.phone AS customer_phone,
//               x.amount, x.reason, x.remarks, x.detail, x.qty
//          ${joins}
//         ORDER BY x.ts DESC, x.id DESC
//         LIMIT :limit OFFSET :offset`,
//       {
//         type: QueryTypes.SELECT,
//         replacements: {
//           ...repl,
//           limit: pageSize,
//           offset: (page - 1) * pageSize,
//         },
//       },
//     );

//     const [{ total }] = await sequelize.query<any>(
//       `SELECT COUNT(*) AS total ${joins}`,
//       { type: QueryTypes.SELECT, replacements: repl },
//     );
//     const byKind = await sequelize.query<any>(
//       `SELECT x.kind AS kind, COUNT(*) AS n, COALESCE(SUM(x.amount),0) AS amount ${joins} GROUP BY x.kind`,
//       { type: QueryTypes.SELECT, replacements: repl },
//     );
//     const byActor = await sequelize.query<any>(
//       `SELECT x.actor_id AS actor_id, COALESCE(u.name, x.actor_name_fallback, 'Unknown') AS actor_name,
//               COUNT(*) AS n
//          ${joins}
//         GROUP BY x.actor_id, COALESCE(u.name, x.actor_name_fallback, 'Unknown')
//         ORDER BY n DESC LIMIT 30`,
//       { type: QueryTypes.SELECT, replacements: repl },
//     );

//     return {
//       entries: rows.map((r) => ({
//         id: r.id,
//         at: r.ts,
//         kind: r.kind,
//         actorId: r.actor_id,
//         actorName: r.actor_name,
//         actorRole: r.actor_role,
//         locationId: r.location_id,
//         locationName: r.location_name,
//         cardId: r.card_id,
//         cardUid: r.card_uid,
//         customerName: r.customer_name,
//         customerPhone: r.customer_phone,
//         amount:
//           r.amount === null || r.amount === undefined ? null : Number(r.amount),
//         reason: r.reason,
//         remarks: r.remarks,
//         detail: r.detail,
//         qty: r.qty === null || r.qty === undefined ? null : Number(r.qty),
//       })),
//       pagination: {
//         page,
//         pageSize,
//         total: Number(total),
//         totalPages: Math.max(1, Math.ceil(Number(total) / pageSize)),
//       },
//       stats: {
//         byKind: byKind.map((k) => ({
//           kind: k.kind,
//           count: Number(k.n),
//           amount: Number(k.amount),
//         })),
//         byActor: byActor.map((a) => ({
//           actorId: a.actor_id,
//           actorName: a.actor_name,
//           count: Number(a.n),
//         })),
//       },
//     };
//   }
// }

// export default new MoneyAuditService();

import { QueryTypes } from "sequelize";
import sequelize from "../db/models/sequelize";
import { ForbiddenError } from "../utils/errors/app.error";
import { istTodayISO, istStart, istEnd } from "../utils/date.util";

// Money Audit feed - ONE list of every money-related action with WHO did it.
//
// It reads the places where the app already records the actor, so nothing
// is double-counted and old history shows up without any backfill:
//   reversal_money    wallet_transactions  (a recharge / fee / credit that was reversed)
//   reversal_game     wallet_transactions  (a game / play charge that was refunded)
//                     both use reversed_by / reason / remarks
//   payment_mode_edit  wallet_transactions  (payment_mode_edited_by / reason)
//   card_reset         card_reset_logs      (reset_by / reason / remarks)
//   recharge           wallet_transactions  (cashier_id)
//   migration          wallet_transactions  (balance moved over from the old software)
//   wallet_other       wallet_transactions  (adjustment, refund, fees, merge credit)
//   money.*            audit_logs           (expense edit/delete, drawer
//                                            adjust/reopen, refund, merge,
//                                            add tickets, party void) written
//                                            by the auditMoney middleware.
export const MONEY_KINDS = [
  "reversal_money",
  "reversal_game",
  "payment_mode_edit",
  "card_reset",
  "recharge",
  "migration",
  "wallet_other",
  "money.expense",
  "money.drawer",
  "money.refund",
  "money.merge",
  "money.tickets",
  "money.party_void",
] as const;

interface Ctx {
  tenantId: string;
  role: string;
}
interface Filters {
  locationId?: string;
  actorId?: string;
  kind?: string; // one kind or comma list
  q?: string;
  startDate?: string;
  endDate?: string;
  page?: number;
  pageSize?: number;
}

const AUDIT_JSON_REASON =
  "NULLIF(JSON_UNQUOTE(JSON_EXTRACT(a.meta,'$.reason')),'null')";
const AUDIT_JSON_AMOUNT = "JSON_EXTRACT(a.meta,'$.amount')";
const AUDIT_JSON_TICKETS = "JSON_EXTRACT(a.meta,'$.tickets')";
// Tickets / merge entries carry the card id in their meta, so the page can
// show WHICH card and customer they were for.
const AUDIT_CARD_ID = `CASE WHEN a.entity_type IN ('money.tickets','money.merge')
    THEN COALESCE(NULLIF(JSON_UNQUOTE(JSON_EXTRACT(a.meta,'$.cardId')),'null'),
                  NULLIF(JSON_UNQUOTE(JSON_EXTRACT(a.meta,'$.targetCardId')),'null'),
                  a.entity_id)
    END`;

function unionSql(locFilter: boolean) {
  const loc = (col: string) => (locFilter ? ` AND ${col} = :locationId` : "");
  return `
  SELECT wt.id AS id, wt.reversed_at AS ts,
         IF(wt.type = 'deduct', 'reversal_game', 'reversal_money') AS kind, wt.reversed_by AS actor_id,
         NULL AS actor_name_fallback, NULL AS actor_role_fallback,
         wt.location_id AS location_id, wt.card_id AS card_id, NULL AS cust_id,
         ABS(IF(IFNULL(wt.final_amount,0) <> 0, wt.final_amount,
                IFNULL(wt.amount_main,0) + IFNULL(wt.amount_bonus,0))) AS amount,
         wt.reversal_reason AS reason, wt.reversal_remarks AS remarks,
         IF(wt.type = 'deduct',
            'Game / play charge refunded back to the card',
            CONCAT('Money reversed: ',
                   CASE wt.type WHEN 'recharge' THEN 'recharge'
                                WHEN 'reissue_fee' THEN 'card re-issue fee'
                                WHEN 'adjustment' THEN 'balance adjustment'
                                ELSE REPLACE(wt.type, '_', ' ') END,
                   IFNULL(CONCAT(' (', wt.payment_mode, ')'), ''))) AS detail,
         NULL AS qty
    FROM wallet_transactions wt
   WHERE wt.tenant_id = :tenantId AND wt.is_reversed = 1 AND wt.reversed_at IS NOT NULL
     AND wt.reversed_at BETWEEN :start AND :end${loc("wt.location_id")}
  UNION ALL
  SELECT CONCAT(wt.id,'-pm'), wt.payment_mode_edited_at, 'payment_mode_edit', wt.payment_mode_edited_by,
         NULL, NULL, wt.location_id, wt.card_id, NULL, wt.final_amount,
         wt.payment_mode_edit_reason, NULL,
         CONCAT('Payment mode changed ', IFNULL(wt.original_payment_mode,'?'), ' -> ', IFNULL(wt.payment_mode,'?')),
         NULL
    FROM wallet_transactions wt
   WHERE wt.tenant_id = :tenantId AND wt.payment_mode_edited_at IS NOT NULL
     AND wt.payment_mode_edited_at BETWEEN :start AND :end${loc("wt.location_id")}
  UNION ALL
  SELECT r.id, r.created_at, 'card_reset', r.reset_by, NULL, NULL, r.location_id, r.card_id,
         r.previous_customer_id,
         (IFNULL(r.main_balance_at_reset,0) + IFNULL(r.bonus_balance_at_reset,0)),
         r.reason, r.remarks,
         CONCAT('Card reset/recycled. Balance wiped: main ', IFNULL(r.main_balance_at_reset,0),
                ', bonus ', IFNULL(r.bonus_balance_at_reset,0),
                ', tickets ', IFNULL(r.ticket_balance_at_reset,0)),
         NULL
    FROM card_reset_logs r
   WHERE r.tenant_id = :tenantId AND r.created_at BETWEEN :start AND :end${loc("r.location_id")}
  UNION ALL
  SELECT wt.id, wt.created_at, 'recharge', wt.cashier_id, NULL, NULL, wt.location_id, wt.card_id, NULL,
         wt.final_amount, NULL, NULL,
         CONCAT(IF(wt.payment_mode IS NULL, 'Recharge', CONCAT('Recharge via ', wt.payment_mode)),
                IF(wt.is_reversed = 1, ' (later reversed)', '')),
         NULL
    FROM wallet_transactions wt
   WHERE wt.tenant_id = :tenantId AND wt.type = 'recharge'
     AND wt.created_at BETWEEN :start AND :end${loc("wt.location_id")}
  UNION ALL
  SELECT wt.id, wt.created_at, 'migration', wt.cashier_id, NULL, NULL, wt.location_id, wt.card_id, NULL,
         (IFNULL(wt.amount_main,0) + IFNULL(wt.amount_bonus,0)), NULL, NULL,
         CONCAT('Balance moved from old software: main ', IFNULL(wt.amount_main,0),
                ', bonus ', IFNULL(wt.amount_bonus,0),
                ', tickets ', IFNULL(wt.amount_tickets,0)),
         NULLIF(IFNULL(wt.amount_tickets,0), 0)
    FROM wallet_transactions wt
   WHERE wt.tenant_id = :tenantId AND wt.type = 'migration_credit'
     AND wt.created_at BETWEEN :start AND :end${loc("wt.location_id")}
  UNION ALL
  SELECT wt.id, wt.created_at, 'wallet_other', wt.cashier_id, NULL, NULL, wt.location_id, wt.card_id, NULL,
         IF(IFNULL(wt.final_amount,0) = 0, IFNULL(wt.amount_main,0) + IFNULL(wt.amount_bonus,0), wt.final_amount),
         NULL, NULL,
         CONCAT(CASE wt.type
                  WHEN 'adjustment' THEN 'Manual balance adjustment'
                  WHEN 'refund' THEN 'Refund to card'
                  WHEN 'reissue_fee' THEN 'Card re-issue fee'
                  WHEN 'merge_credit' THEN 'Balance moved in from a merged card'
                  ELSE wt.type END,
                ': main ', IFNULL(wt.amount_main,0), ', bonus ', IFNULL(wt.amount_bonus,0)),
         NULLIF(IFNULL(wt.amount_tickets,0), 0)
    FROM wallet_transactions wt
   WHERE wt.tenant_id = :tenantId
     AND wt.type IN ('adjustment','refund','reissue_fee','merge_credit')
     AND wt.created_at BETWEEN :start AND :end${loc("wt.location_id")}
  UNION ALL
  SELECT a.id, a.created_at, a.entity_type, a.actor_id, a.actor_name, a.actor_role, a.location_id,
         ${AUDIT_CARD_ID}, NULL, ${AUDIT_JSON_AMOUNT}, ${AUDIT_JSON_REASON}, NULL, a.summary,
         ${AUDIT_JSON_TICKETS}
    FROM audit_logs a
   WHERE a.tenant_id = :tenantId AND a.entity_type LIKE 'money.%'
     AND a.created_at BETWEEN :start AND :end${loc("a.location_id")}
`;
}

class MoneyAuditService {
  async list(creator: Ctx, f: Filters) {
    // Owner-only on purpose: this page shows every staff member's money actions.
    if (creator.role !== "tenant_super_admin") {
      throw new ForbiddenError("Only the Super Admin can open the Money Audit");
    }
    const [y, m] = istTodayISO().split("-");
    const start = f.startDate
      ? istStart(f.startDate)
      : istStart(`${y}-${m}-01`);
    const end = f.endDate ? istEnd(f.endDate) : new Date();
    const page = f.page && f.page > 0 ? f.page : 1;
    const pageSize = Math.min(
      f.pageSize && f.pageSize > 0 ? f.pageSize : 25,
      200,
    );

    const repl: Record<string, any> = {
      tenantId: creator.tenantId,
      start,
      end,
    };
    if (f.locationId) repl.locationId = f.locationId;

    const kinds = (f.kind || "")
      .split(",")
      .map((s) => s.trim())
      .filter((s) => (MONEY_KINDS as readonly string[]).includes(s));

    const base = unionSql(!!f.locationId);
    // Conditions that narrow the LIST. The chips / summary cards above the
    // list are computed WITHOUT the "kind" (and staff) condition, so picking
    // one chip never makes the other chips and counts disappear.
    const where: string[] = [];
    const whereSummary: string[] = [];
    if (kinds.length) {
      where.push("x.kind IN (:kinds)");
      repl.kinds = kinds;
    }
    if (f.actorId) {
      where.push("x.actor_id = :actorId");
      whereSummary.push("x.actor_id = :actorId");
      repl.actorId = f.actorId;
    }
    if (f.q && f.q.trim()) {
      const qCond = `(c.rfid_uid LIKE :q OR cu.name LIKE :q OR cu.phone LIKE :q OR x.reason LIKE :q
          OR x.remarks LIKE :q OR x.detail LIKE :q OR u.name LIKE :q OR x.actor_name_fallback LIKE :q)`;
      whereSummary.push(qCond);
      where.push(
        `(c.rfid_uid LIKE :q OR cu.name LIKE :q OR cu.phone LIKE :q OR x.reason LIKE :q
          OR x.remarks LIKE :q OR x.detail LIKE :q OR u.name LIKE :q OR x.actor_name_fallback LIKE :q)`,
      );
      repl.q = `%${f.q.trim()}%`;
    }
    const joinsFor = (conds: string[]) => `
      FROM (${base}) x
      LEFT JOIN users u ON u.id = x.actor_id
      LEFT JOIN roles r ON r.id = u.role_id
      LEFT JOIN cards c ON c.id = x.card_id
      LEFT JOIN customers cu ON cu.id = COALESCE(x.cust_id, c.customer_id)
      LEFT JOIN locations l ON l.id = x.location_id
      ${conds.length ? `WHERE ${conds.join(" AND ")}` : ""}`;
    const joins = joinsFor(where);
    const joinsSummary = joinsFor(whereSummary);
    // staff dropdown must keep listing everyone, so it ignores the staff filter too
    const joinsActors = joinsFor(
      whereSummary.filter((c) => !c.startsWith("x.actor_id")),
    );

    const rows = await sequelize.query<any>(
      `SELECT x.id, x.ts, x.kind, x.actor_id,
              COALESCE(u.name, x.actor_name_fallback) AS actor_name,
              COALESCE(r.name, x.actor_role_fallback) AS actor_role,
              x.location_id, l.name AS location_name,
              x.card_id, c.rfid_uid AS card_uid, cu.name AS customer_name, cu.phone AS customer_phone,
              x.amount, x.reason, x.remarks, x.detail, x.qty
         ${joins}
        ORDER BY x.ts DESC, x.id DESC
        LIMIT :limit OFFSET :offset`,
      {
        type: QueryTypes.SELECT,
        replacements: {
          ...repl,
          limit: pageSize,
          offset: (page - 1) * pageSize,
        },
      },
    );

    const [{ total }] = await sequelize.query<any>(
      `SELECT COUNT(*) AS total ${joins}`,
      { type: QueryTypes.SELECT, replacements: repl },
    );
    const byKind = await sequelize.query<any>(
      `SELECT x.kind AS kind, COUNT(*) AS n, COALESCE(SUM(x.amount),0) AS amount ${joinsSummary} GROUP BY x.kind`,
      { type: QueryTypes.SELECT, replacements: repl },
    );
    const byActor = await sequelize.query<any>(
      `SELECT x.actor_id AS actor_id, COALESCE(u.name, x.actor_name_fallback, 'Unknown') AS actor_name,
              COUNT(*) AS n
         ${joinsActors}
        GROUP BY x.actor_id, COALESCE(u.name, x.actor_name_fallback, 'Unknown')
        ORDER BY n DESC LIMIT 30`,
      { type: QueryTypes.SELECT, replacements: repl },
    );

    return {
      entries: rows.map((r) => ({
        id: r.id,
        at: r.ts,
        kind: r.kind,
        actorId: r.actor_id,
        actorName: r.actor_name,
        actorRole: r.actor_role,
        locationId: r.location_id,
        locationName: r.location_name,
        cardId: r.card_id,
        cardUid: r.card_uid,
        customerName: r.customer_name,
        customerPhone: r.customer_phone,
        amount:
          r.amount === null || r.amount === undefined ? null : Number(r.amount),
        reason: r.reason,
        remarks: r.remarks,
        detail: r.detail,
        qty: r.qty === null || r.qty === undefined ? null : Number(r.qty),
      })),
      pagination: {
        page,
        pageSize,
        total: Number(total),
        totalPages: Math.max(1, Math.ceil(Number(total) / pageSize)),
      },
      stats: {
        byKind: byKind.map((k) => ({
          kind: k.kind,
          count: Number(k.n),
          amount: Number(k.amount),
        })),
        byActor: byActor.map((a) => ({
          actorId: a.actor_id,
          actorName: a.actor_name,
          count: Number(a.n),
        })),
      },
    };
  }
}

export default new MoneyAuditService();
