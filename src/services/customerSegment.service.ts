// // // import { QueryTypes } from "sequelize";
// // // import sequelize from "../db/models/sequelize";
// // // import { ForbiddenError, BadRequestError } from "../utils/errors/app.error";

// // // interface CreatorContext {
// // //   tenantId: string;
// // //   role: string;
// // //   scopeLevel: "platform" | "tenant" | "location";
// // //   locationIds: string[];
// // // }

// // // export type SegmentKey =
// // //   | "inactive_30"
// // //   | "inactive_60"
// // //   | "inactive_90"
// // //   | "vip_inactive"
// // //   | "single_visit"
// // //   | "new_this_month"
// // //   | "birthday_this_month"
// // //   | "top_spender_month"
// // //   | "top_spender_lifetime"
// // //   | "frequent_visitor"
// // //   | "dormant_balance"
// // //   | "at_risk";

// // // const SEGMENT_LABELS: Record<SegmentKey, string> = {
// // //   inactive_30: "Inactive 30+ days",
// // //   inactive_60: "Inactive 60+ days",
// // //   inactive_90: "Inactive 90+ days",
// // //   vip_inactive: "VIP but inactive 30+ days",
// // //   single_visit: "Single-visit customers",
// // //   new_this_month: "New customers this month",
// // //   birthday_this_month: "Birthdays this month",
// // //   top_spender_month: "Top spenders this month",
// // //   top_spender_lifetime: "Top spenders (lifetime)",
// // //   frequent_visitor: "Frequent visitors (5+ purchases)",
// // //   dormant_balance: "Unused balance, inactive 30+ days",
// // //   at_risk: "At risk (active 90d, quiet last 30d)",
// // // };

// // // // Threshold constants - kept in one place so tuning any of these
// // // // later is a one-line change, not a hunt through the query logic.
// // // const FREQUENT_VISITOR_MIN_PURCHASES = 5;

// // // interface FullRow {
// // //   customerId: string;
// // //   name: string;
// // //   phone: string;
// // //   isVip: 0 | 1;
// // //   locationId: string;
// // //   dob: string | null;
// // //   customerCreatedAt: string;
// // //   lastTxnAt: string | null;
// // //   totalSpend: string | null;
// // //   purchaseCount: string | number;
// // //   totalBalance: string | null;
// // // }

// // // interface ClassifiedCustomer {
// // //   customerId: string;
// // //   name: string;
// // //   phone: string;
// // //   isVip: boolean;
// // //   locationId: string;
// // //   dob: string | null;
// // //   customerCreatedAt: string;
// // //   lastTxnAt: string | null;
// // //   daysSinceLastTxn: number | null;
// // //   totalSpend: number;
// // //   purchaseCount: number;
// // //   totalBalance: number;
// // //   segments: SegmentKey[];
// // // }

// // // // The custom-filter-builder's shape - this is the extensibility
// // // // point: any future "show me customers where X" need should be
// // // // expressible here without a new endpoint or a new fixed segment.
// // // export interface CustomFilter {
// // //   minSpend?: number;
// // //   maxSpend?: number;
// // //   minDaysInactive?: number;
// // //   maxDaysInactive?: number;
// // //   minPurchaseCount?: number;
// // //   maxPurchaseCount?: number;
// // //   isVip?: boolean;
// // //   hasBalance?: boolean; // totalBalance > 0
// // //   locationId?: string;
// // // }

// // // class CustomerSegmentService {
// // //   // The core aggregate query. THREE separate subqueries (transactions,
// // //   // balance) joined onto the customer row, rather than one flat join -
// // //   // this avoids a real fan-out bug: joining cards AND wallet_transactions
// // //   // in a single flat join, then trying to also SUM a per-card field
// // //   // like balance in that same result, would multiply the balance once
// // //   // per transaction row. Keeping transaction aggregates and balance
// // //   // aggregates in their own subqueries (each already grouped down to
// // //   // one row per customer) sidesteps that entirely.
// // //   private async fetchCustomerAggregates(
// // //     tenantId: string,
// // //     locationId: string | null,
// // //   ): Promise<FullRow[]> {
// // //     const where: string[] = ["c.tenant_id = :tenantId", "c.deleted_at IS NULL"];
// // //     const replacements: Record<string, unknown> = { tenantId };
// // //     if (locationId) {
// // //       where.push("c.location_id = :locationId");
// // //       replacements.locationId = locationId;
// // //     }

// // //     return sequelize.query<FullRow>(
// // //       `
// // //       SELECT
// // //         c.id AS customerId,
// // //         c.name AS name,
// // //         c.phone AS phone,
// // //         c.is_vip AS isVip,
// // //         c.location_id AS locationId,
// // //         c.dob AS dob,
// // //         c.created_at AS customerCreatedAt,
// // //         txn.lastTxnAt AS lastTxnAt,
// // //         txn.totalSpend AS totalSpend,
// // //         txn.purchaseCount AS purchaseCount,
// // //         bal.totalBalance AS totalBalance
// // //       FROM customers c
// // //       LEFT JOIN (
// // //         SELECT
// // //           cd.customer_id AS customerId,
// // //           MAX(wt.created_at) AS lastTxnAt,
// // //           SUM(
// // //             CASE WHEN wt.type IN ('recharge', 'reissue_fee') AND wt.is_reversed = 0
// // //             THEN wt.final_amount ELSE 0 END
// // //           ) AS totalSpend,
// // //           COUNT(
// // //             CASE WHEN wt.type IN ('recharge', 'reissue_fee') AND wt.is_reversed = 0
// // //             THEN 1 END
// // //           ) AS purchaseCount
// // //         FROM cards cd
// // //         JOIN wallet_transactions wt ON wt.card_id = cd.id
// // //         WHERE cd.customer_id IS NOT NULL
// // //         GROUP BY cd.customer_id
// // //       ) txn ON txn.customerId = c.id
// // //       LEFT JOIN (
// // //         SELECT customer_id AS customerId, SUM(main_balance + bonus_balance) AS totalBalance
// // //         FROM cards
// // //         WHERE customer_id IS NOT NULL
// // //         GROUP BY customer_id
// // //       ) bal ON bal.customerId = c.id
// // //       WHERE ${where.join(" AND ")}
// // //       `,
// // //       { replacements, type: QueryTypes.SELECT },
// // //     );
// // //   }

// // //   // Classification over already-aggregated rows (one per customer) -
// // //   // cheap regardless of how many transactions exist behind them.
// // //   private classify(rows: FullRow[]): ClassifiedCustomer[] {
// // //     const now = new Date();
// // //     const nowMs = now.getTime();
// // //     const day = 24 * 60 * 60 * 1000;
// // //     const thisMonth = now.getMonth();
// // //     const thisYear = now.getFullYear();

// // //     return rows.map((r) => {
// // //       const lastTxnAt = r.lastTxnAt ? new Date(r.lastTxnAt) : null;
// // //       const daysSinceLastTxn = lastTxnAt
// // //         ? Math.floor((nowMs - lastTxnAt.getTime()) / day)
// // //         : null;
// // //       const purchaseCount = Number(r.purchaseCount) || 0;
// // //       const totalSpend = Number(r.totalSpend) || 0;
// // //       const totalBalance = Number(r.totalBalance) || 0;
// // //       const isVip = !!r.isVip;
// // //       const createdAt = new Date(r.customerCreatedAt);

// // //       const segments: SegmentKey[] = [];
// // //       const inactive30 = daysSinceLastTxn !== null && daysSinceLastTxn >= 30;
// // //       const inactive60 = daysSinceLastTxn !== null && daysSinceLastTxn >= 60;
// // //       const inactive90 = daysSinceLastTxn !== null && daysSinceLastTxn >= 90;
// // //       const activeWithin90 = daysSinceLastTxn !== null && daysSinceLastTxn < 90;

// // //       if (inactive30) segments.push("inactive_30");
// // //       if (inactive60) segments.push("inactive_60");
// // //       if (inactive90) segments.push("inactive_90");
// // //       if (isVip && inactive30) segments.push("vip_inactive");
// // //       if (purchaseCount === 1) segments.push("single_visit");
// // //       if (
// // //         createdAt.getMonth() === thisMonth &&
// // //         createdAt.getFullYear() === thisYear
// // //       ) {
// // //         segments.push("new_this_month");
// // //       }
// // //       if (r.dob) {
// // //         const dobMonth = new Date(r.dob).getMonth();
// // //         if (dobMonth === thisMonth) segments.push("birthday_this_month");
// // //       }
// // //       if (purchaseCount >= FREQUENT_VISITOR_MIN_PURCHASES)
// // //         segments.push("frequent_visitor");
// // //       if (totalBalance > 0 && inactive30) segments.push("dormant_balance");
// // //       // "At risk" = was genuinely active in the last 90 days but has
// // //       // gone quiet in the last 30 - an early-warning signal distinct
// // //       // from inactive_30 (which also includes someone who's been gone
// // //       // 400 days - a very different, less recoverable situation).
// // //       if (activeWithin90 && inactive30) segments.push("at_risk");

// // //       return {
// // //         customerId: r.customerId,
// // //         name: r.name,
// // //         phone: r.phone,
// // //         isVip,
// // //         locationId: r.locationId,
// // //         dob: r.dob,
// // //         customerCreatedAt: r.customerCreatedAt,
// // //         lastTxnAt: r.lastTxnAt,
// // //         daysSinceLastTxn,
// // //         totalSpend,
// // //         purchaseCount,
// // //         totalBalance,
// // //         segments,
// // //       };
// // //     });
// // //   }

// // //   private resolveLocationScope(
// // //     creator: CreatorContext,
// // //     requestedLocationId?: string,
// // //   ): string | null {
// // //     if (creator.scopeLevel === "location") {
// // //       return creator.locationIds[0] ?? "__none__";
// // //     }
// // //     return requestedLocationId ?? null;
// // //   }

// // //   private assertCanView(creator: CreatorContext) {
// // //     if (
// // //       creator.scopeLevel === "location" &&
// // //       creator.role !== "location_admin"
// // //     ) {
// // //       throw new ForbiddenError(
// // //         "Only branch managers and above can view customer segments",
// // //       );
// // //     }
// // //   }

// // //   async listSegment(
// // //     creator: CreatorContext,
// // //     segment: SegmentKey,
// // //     filters: { locationId?: string; page?: number; pageSize?: number },
// // //   ) {
// // //     this.assertCanView(creator);
// // //     const effectiveLocationId = this.resolveLocationScope(
// // //       creator,
// // //       filters.locationId,
// // //     );

// // //     let matched: ClassifiedCustomer[];
// // //     if (segment === "top_spender_month") {
// // //       matched = await this.topSpenders(
// // //         creator.tenantId,
// // //         effectiveLocationId,
// // //         "month",
// // //       );
// // //     } else if (segment === "top_spender_lifetime") {
// // //       matched = await this.topSpenders(
// // //         creator.tenantId,
// // //         effectiveLocationId,
// // //         "lifetime",
// // //       );
// // //     } else {
// // //       const raw = await this.fetchCustomerAggregates(
// // //         creator.tenantId,
// // //         effectiveLocationId,
// // //       );
// // //       matched = this.classify(raw).filter((c) => c.segments.includes(segment));
// // //     }

// // //     return this.paginate(matched, filters.page, filters.pageSize, segment);
// // //   }

// // //   // NEW - the extensibility point. Any combination of thresholds
// // //   // becomes a segment without touching code - a store owner (or an
// // //   // internal team, via a future UI) can ask "customers who spent
// // //   // ₹2000-5000, inactive 15-45 days, not VIP, at Branch X" and get an
// // //   // answer immediately, without engineering having to hardcode a new
// // //   // fixed segment for it.
// // //   async listCustom(
// // //     creator: CreatorContext,
// // //     filter: CustomFilter,
// // //     paging: { page?: number; pageSize?: number },
// // //   ) {
// // //     this.assertCanView(creator);
// // //     if (
// // //       filter.minSpend !== undefined &&
// // //       filter.maxSpend !== undefined &&
// // //       filter.minSpend > filter.maxSpend
// // //     ) {
// // //       throw new BadRequestError("minSpend cannot be greater than maxSpend");
// // //     }

// // //     const effectiveLocationId = this.resolveLocationScope(
// // //       creator,
// // //       filter.locationId,
// // //     );
// // //     const raw = await this.fetchCustomerAggregates(
// // //       creator.tenantId,
// // //       effectiveLocationId,
// // //     );
// // //     const classified = this.classify(raw);

// // //     const matched = classified.filter((c) => {
// // //       if (filter.minSpend !== undefined && c.totalSpend < filter.minSpend)
// // //         return false;
// // //       if (filter.maxSpend !== undefined && c.totalSpend > filter.maxSpend)
// // //         return false;
// // //       if (
// // //         filter.minPurchaseCount !== undefined &&
// // //         c.purchaseCount < filter.minPurchaseCount
// // //       )
// // //         return false;
// // //       if (
// // //         filter.maxPurchaseCount !== undefined &&
// // //         c.purchaseCount > filter.maxPurchaseCount
// // //       )
// // //         return false;
// // //       if (filter.isVip !== undefined && c.isVip !== filter.isVip) return false;
// // //       if (filter.hasBalance !== undefined) {
// // //         const hasBal = c.totalBalance > 0;
// // //         if (hasBal !== filter.hasBalance) return false;
// // //       }
// // //       if (filter.minDaysInactive !== undefined) {
// // //         if (
// // //           c.daysSinceLastTxn === null ||
// // //           c.daysSinceLastTxn < filter.minDaysInactive
// // //         )
// // //           return false;
// // //       }
// // //       if (filter.maxDaysInactive !== undefined) {
// // //         if (
// // //           c.daysSinceLastTxn === null ||
// // //           c.daysSinceLastTxn > filter.maxDaysInactive
// // //         )
// // //           return false;
// // //       }
// // //       return true;
// // //     });

// // //     return this.paginate(
// // //       matched,
// // //       paging.page,
// // //       paging.pageSize,
// // //       null,
// // //       "Custom filter",
// // //     );
// // //   }

// // //   async getCounts(creator: CreatorContext, locationId?: string) {
// // //     this.assertCanView(creator);
// // //     const effectiveLocationId = this.resolveLocationScope(creator, locationId);
// // //     const raw = await this.fetchCustomerAggregates(
// // //       creator.tenantId,
// // //       effectiveLocationId,
// // //     );
// // //     const classified = this.classify(raw);
// // //     const topMonth = await this.topSpenders(
// // //       creator.tenantId,
// // //       effectiveLocationId,
// // //       "month",
// // //     );
// // //     const topLifetime = await this.topSpenders(
// // //       creator.tenantId,
// // //       effectiveLocationId,
// // //       "lifetime",
// // //     );

// // //     const countOf = (key: SegmentKey) =>
// // //       classified.filter((c) => c.segments.includes(key)).length;

// // //     return {
// // //       totalCustomers: classified.length,
// // //       counts: {
// // //         inactive_30: countOf("inactive_30"),
// // //         inactive_60: countOf("inactive_60"),
// // //         inactive_90: countOf("inactive_90"),
// // //         vip_inactive: countOf("vip_inactive"),
// // //         single_visit: countOf("single_visit"),
// // //         new_this_month: countOf("new_this_month"),
// // //         birthday_this_month: countOf("birthday_this_month"),
// // //         top_spender_month: topMonth.length,
// // //         top_spender_lifetime: topLifetime.length,
// // //         frequent_visitor: countOf("frequent_visitor"),
// // //         dormant_balance: countOf("dormant_balance"),
// // //         at_risk: countOf("at_risk"),
// // //       },
// // //     };
// // //   }

// // //   private async topSpenders(
// // //     tenantId: string,
// // //     locationId: string | null,
// // //     window: "month" | "lifetime",
// // //   ): Promise<ClassifiedCustomer[]> {
// // //     const where: string[] = [
// // //       "c.tenant_id = :tenantId",
// // //       "c.deleted_at IS NULL",
// // //       "wt.type IN ('recharge', 'reissue_fee')",
// // //       "wt.is_reversed = 0",
// // //     ];
// // //     const replacements: Record<string, unknown> = { tenantId };
// // //     if (window === "month") {
// // //       where.push("wt.created_at >= :monthStart");
// // //       replacements.monthStart = new Date(
// // //         new Date().getFullYear(),
// // //         new Date().getMonth(),
// // //         1,
// // //       );
// // //     }
// // //     if (locationId) {
// // //       where.push("c.location_id = :locationId");
// // //       replacements.locationId = locationId;
// // //     }

// // //     const rows = await sequelize.query<{
// // //       customerId: string;
// // //       name: string;
// // //       phone: string;
// // //       isVip: 0 | 1;
// // //       locationId: string;
// // //       totalSpend: string;
// // //       purchaseCount: string | number;
// // //     }>(
// // //       `
// // //       SELECT
// // //         c.id AS customerId, c.name AS name, c.phone AS phone,
// // //         c.is_vip AS isVip, c.location_id AS locationId,
// // //         SUM(wt.final_amount) AS totalSpend,
// // //         COUNT(*) AS purchaseCount
// // //       FROM customers c
// // //       JOIN cards cd ON cd.customer_id = c.id
// // //       JOIN wallet_transactions wt ON wt.card_id = cd.id
// // //       WHERE ${where.join(" AND ")}
// // //       GROUP BY c.id, c.name, c.phone, c.is_vip, c.location_id
// // //       ORDER BY totalSpend DESC
// // //       LIMIT 100
// // //       `,
// // //       { replacements, type: QueryTypes.SELECT },
// // //     );

// // //     const segmentKey: SegmentKey =
// // //       window === "month" ? "top_spender_month" : "top_spender_lifetime";
// // //     return rows.map((r) => ({
// // //       customerId: r.customerId,
// // //       name: r.name,
// // //       phone: r.phone,
// // //       isVip: !!r.isVip,
// // //       locationId: r.locationId,
// // //       dob: null,
// // //       customerCreatedAt: "",
// // //       totalSpend: Number(r.totalSpend) || 0,
// // //       purchaseCount: Number(r.purchaseCount) || 0,
// // //       totalBalance: 0,
// // //       lastTxnAt: null,
// // //       daysSinceLastTxn: null,
// // //       segments: [segmentKey],
// // //     }));
// // //   }

// // //   private paginate(
// // //     matched: ClassifiedCustomer[],
// // //     page?: number,
// // //     pageSize?: number,
// // //     segment?: SegmentKey | null,
// // //     labelOverride?: string,
// // //   ) {
// // //     const p = page && page > 0 ? page : 1;
// // //     const ps = pageSize && pageSize > 0 ? pageSize : 25;
// // //     const total = matched.length;
// // //     const start = (p - 1) * ps;

// // //     return {
// // //       segment: segment ?? null,
// // //       label: labelOverride ?? (segment ? SEGMENT_LABELS[segment] : "Results"),
// // //       customers: matched.slice(start, start + ps),
// // //       pagination: {
// // //         page: p,
// // //         pageSize: ps,
// // //         total,
// // //         totalPages: Math.max(1, Math.ceil(total / ps)),
// // //       },
// // //     };
// // //   }
// // // }

// // // export default new CustomerSegmentService();

// // import { QueryTypes } from "sequelize";
// // import sequelize from "../db/models/sequelize";
// // import { ForbiddenError, BadRequestError } from "../utils/errors/app.error";

// // interface CreatorContext {
// //   tenantId: string;
// //   role: string;
// //   scopeLevel: "platform" | "tenant" | "location";
// //   locationIds: string[];
// // }

// // export type SegmentKey =
// //   | "inactive_30"
// //   | "inactive_60"
// //   | "inactive_90"
// //   | "vip_inactive"
// //   | "single_visit"
// //   | "new_this_month"
// //   | "birthday_this_month"
// //   | "top_spender_month"
// //   | "top_spender_lifetime"
// //   | "frequent_visitor"
// //   | "dormant_balance"
// //   | "at_risk";

// // const SEGMENT_LABELS: Record<SegmentKey, string> = {
// //   inactive_30: "Inactive 30+ days",
// //   inactive_60: "Inactive 60+ days",
// //   inactive_90: "Inactive 90+ days",
// //   vip_inactive: "VIP but inactive 30+ days",
// //   single_visit: "Single-visit customers",
// //   new_this_month: "New customers this month",
// //   birthday_this_month: "Birthdays this month",
// //   top_spender_month: "Top spenders this month",
// //   top_spender_lifetime: "Top spenders (lifetime)",
// //   frequent_visitor: "Frequent visitors (5+ purchases)",
// //   dormant_balance: "Unused balance, inactive 30+ days",
// //   at_risk: "At risk (active 90d, quiet last 30d)",
// // };

// // // Threshold constants - kept in one place so tuning any of these
// // // later is a one-line change, not a hunt through the query logic.
// // const FREQUENT_VISITOR_MIN_PURCHASES = 5;

// // interface FullRow {
// //   customerId: string;
// //   name: string;
// //   phone: string;
// //   isVip: 0 | 1;
// //   locationId: string;
// //   dob: string | null;
// //   customerCreatedAt: string;
// //   lastTxnAt: string | null;
// //   totalSpend: string | null;
// //   purchaseCount: string | number;
// //   totalBalance: string | null;
// // }

// // interface ClassifiedCustomer {
// //   customerId: string;
// //   name: string;
// //   phone: string;
// //   isVip: boolean;
// //   locationId: string;
// //   dob: string | null;
// //   customerCreatedAt: string;
// //   lastTxnAt: string | null;
// //   daysSinceLastTxn: number | null;
// //   totalSpend: number;
// //   purchaseCount: number;
// //   totalBalance: number;
// //   segments: SegmentKey[];
// // }

// // // The custom-filter-builder's shape - this is the extensibility
// // // point: any future "show me customers where X" need should be
// // // expressible here without a new endpoint or a new fixed segment.
// // export interface CustomFilter {
// //   minSpend?: number;
// //   maxSpend?: number;
// //   minDaysInactive?: number;
// //   maxDaysInactive?: number;
// //   minPurchaseCount?: number;
// //   maxPurchaseCount?: number;
// //   isVip?: boolean;
// //   hasBalance?: boolean; // totalBalance > 0
// //   locationId?: string;
// // }

// // class CustomerSegmentService {
// //   // The core aggregate query. THREE separate subqueries (transactions,
// //   // balance) joined onto the customer row, rather than one flat join -
// //   // this avoids a real fan-out bug: joining cards AND wallet_transactions
// //   // in a single flat join, then trying to also SUM a per-card field
// //   // like balance in that same result, would multiply the balance once
// //   // per transaction row. Keeping transaction aggregates and balance
// //   // aggregates in their own subqueries (each already grouped down to
// //   // one row per customer) sidesteps that entirely.
// //   private async fetchCustomerAggregates(
// //     tenantId: string,
// //     locationId: string | null,
// //   ): Promise<FullRow[]> {
// //     const where: string[] = ["c.tenant_id = :tenantId", "c.deleted_at IS NULL"];
// //     const replacements: Record<string, unknown> = { tenantId };
// //     if (locationId) {
// //       where.push("c.location_id = :locationId");
// //       replacements.locationId = locationId;
// //     }

// //     return sequelize.query<FullRow>(
// //       `
// //       SELECT
// //         c.id AS customerId,
// //         c.name AS name,
// //         c.phone AS phone,
// //         c.is_vip AS isVip,
// //         c.location_id AS locationId,
// //         c.dob AS dob,
// //         c.created_at AS customerCreatedAt,
// //         txn.lastTxnAt AS lastTxnAt,
// //         txn.totalSpend AS totalSpend,
// //         txn.purchaseCount AS purchaseCount,
// //         bal.totalBalance AS totalBalance
// //       FROM customers c
// //       LEFT JOIN (
// //         SELECT
// //           cd.customer_id AS customerId,
// //           MAX(wt.created_at) AS lastTxnAt,
// //           SUM(
// //             CASE WHEN wt.type IN ('recharge', 'reissue_fee') AND wt.is_reversed = 0
// //             THEN wt.final_amount ELSE 0 END
// //           ) AS totalSpend,
// //           COUNT(
// //             CASE WHEN wt.type IN ('recharge', 'reissue_fee') AND wt.is_reversed = 0
// //             THEN 1 END
// //           ) AS purchaseCount
// //         FROM cards cd
// //         JOIN wallet_transactions wt ON wt.card_id = cd.id
// //         WHERE cd.customer_id IS NOT NULL
// //         GROUP BY cd.customer_id
// //       ) txn ON txn.customerId = c.id
// //       LEFT JOIN (
// //         SELECT customer_id AS customerId, SUM(main_balance + bonus_balance) AS totalBalance
// //         FROM cards
// //         WHERE customer_id IS NOT NULL
// //         GROUP BY customer_id
// //       ) bal ON bal.customerId = c.id
// //       WHERE ${where.join(" AND ")}
// //       `,
// //       { replacements, type: QueryTypes.SELECT },
// //     );
// //   }

// //   // Classification over already-aggregated rows (one per customer) -
// //   // cheap regardless of how many transactions exist behind them.
// //   private classify(rows: FullRow[]): ClassifiedCustomer[] {
// //     const now = new Date();
// //     const nowMs = now.getTime();
// //     const day = 24 * 60 * 60 * 1000;
// //     const thisMonth = now.getMonth();
// //     const istMonth = new Date(nowMs + 5.5 * 60 * 60 * 1000).getUTCMonth();
// //     const thisYear = now.getFullYear();

// //     return rows.map((r) => {
// //       const lastTxnAt = r.lastTxnAt ? new Date(r.lastTxnAt) : null;
// //       const daysSinceLastTxn = lastTxnAt
// //         ? Math.floor((nowMs - lastTxnAt.getTime()) / day)
// //         : null;
// //       const purchaseCount = Number(r.purchaseCount) || 0;
// //       const totalSpend = Number(r.totalSpend) || 0;
// //       const totalBalance = Number(r.totalBalance) || 0;
// //       const isVip = !!r.isVip;
// //       const createdAt = new Date(r.customerCreatedAt);

// //       const segments: SegmentKey[] = [];
// //       const inactive30 = daysSinceLastTxn !== null && daysSinceLastTxn >= 30;
// //       const inactive60 = daysSinceLastTxn !== null && daysSinceLastTxn >= 60;
// //       const inactive90 = daysSinceLastTxn !== null && daysSinceLastTxn >= 90;
// //       const activeWithin90 = daysSinceLastTxn !== null && daysSinceLastTxn < 90;

// //       if (inactive30) segments.push("inactive_30");
// //       if (inactive60) segments.push("inactive_60");
// //       if (inactive90) segments.push("inactive_90");
// //       if (isVip && inactive30) segments.push("vip_inactive");
// //       if (purchaseCount === 1) segments.push("single_visit");
// //       if (
// //         createdAt.getMonth() === thisMonth &&
// //         createdAt.getFullYear() === thisYear
// //       ) {
// //         segments.push("new_this_month");
// //       }
// //       if (r.dob) {
// //         // FIXED - was new Date(r.dob).getMonth() compared with the server's
// //         // own month. dob is a plain "YYYY-MM-DD" date (no time zone) and the
// //         // shop runs on IST, but the server runs on UTC, so for ~5.5 hours at
// //         // every month boundary the wrong month matched. Read the month
// //         // straight from the string and compare with the month in IST.
// //         const dobMonth = Number(String(r.dob).slice(5, 7)) - 1;
// //         if (dobMonth === istMonth) segments.push("birthday_this_month");
// //       }
// //       if (purchaseCount >= FREQUENT_VISITOR_MIN_PURCHASES)
// //         segments.push("frequent_visitor");
// //       if (totalBalance > 0 && inactive30) segments.push("dormant_balance");
// //       // "At risk" = was genuinely active in the last 90 days but has
// //       // gone quiet in the last 30 - an early-warning signal distinct
// //       // from inactive_30 (which also includes someone who's been gone
// //       // 400 days - a very different, less recoverable situation).
// //       if (activeWithin90 && inactive30) segments.push("at_risk");

// //       return {
// //         customerId: r.customerId,
// //         name: r.name,
// //         phone: r.phone,
// //         isVip,
// //         locationId: r.locationId,
// //         dob: r.dob,
// //         customerCreatedAt: r.customerCreatedAt,
// //         lastTxnAt: r.lastTxnAt,
// //         daysSinceLastTxn,
// //         totalSpend,
// //         purchaseCount,
// //         totalBalance,
// //         segments,
// //       };
// //     });
// //   }

// //   private resolveLocationScope(
// //     creator: CreatorContext,
// //     requestedLocationId?: string,
// //   ): string | null {
// //     if (creator.scopeLevel === "location") {
// //       return creator.locationIds[0] ?? "__none__";
// //     }
// //     return requestedLocationId ?? null;
// //   }

// //   private assertCanView(creator: CreatorContext) {
// //     if (
// //       creator.scopeLevel === "location" &&
// //       creator.role !== "location_admin"
// //     ) {
// //       throw new ForbiddenError(
// //         "Only branch managers and above can view customer segments",
// //       );
// //     }
// //   }

// //   async listSegment(
// //     creator: CreatorContext,
// //     segment: SegmentKey,
// //     filters: { locationId?: string; page?: number; pageSize?: number },
// //   ) {
// //     this.assertCanView(creator);
// //     const effectiveLocationId = this.resolveLocationScope(
// //       creator,
// //       filters.locationId,
// //     );

// //     let matched: ClassifiedCustomer[];
// //     if (segment === "top_spender_month") {
// //       matched = await this.topSpenders(
// //         creator.tenantId,
// //         effectiveLocationId,
// //         "month",
// //       );
// //     } else if (segment === "top_spender_lifetime") {
// //       matched = await this.topSpenders(
// //         creator.tenantId,
// //         effectiveLocationId,
// //         "lifetime",
// //       );
// //     } else {
// //       const raw = await this.fetchCustomerAggregates(
// //         creator.tenantId,
// //         effectiveLocationId,
// //       );
// //       matched = this.classify(raw).filter((c) => c.segments.includes(segment));
// //       // Birthday list reads best in calendar order (1st, 2nd, ... 31st),
// //       // not in whatever order the database returned the rows.
// //       if (segment === "birthday_this_month") {
// //         const dayOf = (d: string | null) =>
// //           Number(String(d ?? "").slice(8, 10)) || 99;
// //         matched.sort(
// //           (a, b) => dayOf(a.dob) - dayOf(b.dob) || a.name.localeCompare(b.name),
// //         );
// //       }
// //     }

// //     return this.paginate(matched, filters.page, filters.pageSize, segment);
// //   }

// //   // NEW - the extensibility point. Any combination of thresholds
// //   // becomes a segment without touching code - a store owner (or an
// //   // internal team, via a future UI) can ask "customers who spent
// //   // ₹2000-5000, inactive 15-45 days, not VIP, at Branch X" and get an
// //   // answer immediately, without engineering having to hardcode a new
// //   // fixed segment for it.
// //   async listCustom(
// //     creator: CreatorContext,
// //     filter: CustomFilter,
// //     paging: { page?: number; pageSize?: number },
// //   ) {
// //     this.assertCanView(creator);
// //     if (
// //       filter.minSpend !== undefined &&
// //       filter.maxSpend !== undefined &&
// //       filter.minSpend > filter.maxSpend
// //     ) {
// //       throw new BadRequestError("minSpend cannot be greater than maxSpend");
// //     }

// //     const effectiveLocationId = this.resolveLocationScope(
// //       creator,
// //       filter.locationId,
// //     );
// //     const raw = await this.fetchCustomerAggregates(
// //       creator.tenantId,
// //       effectiveLocationId,
// //     );
// //     const classified = this.classify(raw);

// //     const matched = classified.filter((c) => {
// //       if (filter.minSpend !== undefined && c.totalSpend < filter.minSpend)
// //         return false;
// //       if (filter.maxSpend !== undefined && c.totalSpend > filter.maxSpend)
// //         return false;
// //       if (
// //         filter.minPurchaseCount !== undefined &&
// //         c.purchaseCount < filter.minPurchaseCount
// //       )
// //         return false;
// //       if (
// //         filter.maxPurchaseCount !== undefined &&
// //         c.purchaseCount > filter.maxPurchaseCount
// //       )
// //         return false;
// //       if (filter.isVip !== undefined && c.isVip !== filter.isVip) return false;
// //       if (filter.hasBalance !== undefined) {
// //         const hasBal = c.totalBalance > 0;
// //         if (hasBal !== filter.hasBalance) return false;
// //       }
// //       if (filter.minDaysInactive !== undefined) {
// //         if (
// //           c.daysSinceLastTxn === null ||
// //           c.daysSinceLastTxn < filter.minDaysInactive
// //         )
// //           return false;
// //       }
// //       if (filter.maxDaysInactive !== undefined) {
// //         if (
// //           c.daysSinceLastTxn === null ||
// //           c.daysSinceLastTxn > filter.maxDaysInactive
// //         )
// //           return false;
// //       }
// //       return true;
// //     });

// //     return this.paginate(
// //       matched,
// //       paging.page,
// //       paging.pageSize,
// //       null,
// //       "Custom filter",
// //     );
// //   }

// //   async getCounts(creator: CreatorContext, locationId?: string) {
// //     this.assertCanView(creator);
// //     const effectiveLocationId = this.resolveLocationScope(creator, locationId);
// //     const raw = await this.fetchCustomerAggregates(
// //       creator.tenantId,
// //       effectiveLocationId,
// //     );
// //     const classified = this.classify(raw);
// //     const topMonth = await this.topSpenders(
// //       creator.tenantId,
// //       effectiveLocationId,
// //       "month",
// //     );
// //     const topLifetime = await this.topSpenders(
// //       creator.tenantId,
// //       effectiveLocationId,
// //       "lifetime",
// //     );

// //     const countOf = (key: SegmentKey) =>
// //       classified.filter((c) => c.segments.includes(key)).length;

// //     return {
// //       totalCustomers: classified.length,
// //       counts: {
// //         inactive_30: countOf("inactive_30"),
// //         inactive_60: countOf("inactive_60"),
// //         inactive_90: countOf("inactive_90"),
// //         vip_inactive: countOf("vip_inactive"),
// //         single_visit: countOf("single_visit"),
// //         new_this_month: countOf("new_this_month"),
// //         birthday_this_month: countOf("birthday_this_month"),
// //         top_spender_month: topMonth.length,
// //         top_spender_lifetime: topLifetime.length,
// //         frequent_visitor: countOf("frequent_visitor"),
// //         dormant_balance: countOf("dormant_balance"),
// //         at_risk: countOf("at_risk"),
// //       },
// //     };
// //   }

// //   private async topSpenders(
// //     tenantId: string,
// //     locationId: string | null,
// //     window: "month" | "lifetime",
// //   ): Promise<ClassifiedCustomer[]> {
// //     const where: string[] = [
// //       "c.tenant_id = :tenantId",
// //       "c.deleted_at IS NULL",
// //       "wt.type IN ('recharge', 'reissue_fee')",
// //       "wt.is_reversed = 0",
// //     ];
// //     const replacements: Record<string, unknown> = { tenantId };
// //     if (window === "month") {
// //       where.push("wt.created_at >= :monthStart");
// //       replacements.monthStart = new Date(
// //         new Date().getFullYear(),
// //         new Date().getMonth(),
// //         1,
// //       );
// //     }
// //     if (locationId) {
// //       where.push("c.location_id = :locationId");
// //       replacements.locationId = locationId;
// //     }

// //     const rows = await sequelize.query<{
// //       customerId: string;
// //       name: string;
// //       phone: string;
// //       isVip: 0 | 1;
// //       locationId: string;
// //       dob: string | null;
// //       totalSpend: string;
// //       purchaseCount: string | number;
// //     }>(
// //       `
// //       SELECT
// //         c.id AS customerId, c.name AS name, c.phone AS phone,
// //         c.is_vip AS isVip, c.location_id AS locationId, c.dob AS dob,
// //         SUM(wt.final_amount) AS totalSpend,
// //         COUNT(*) AS purchaseCount
// //       FROM customers c
// //       JOIN cards cd ON cd.customer_id = c.id
// //       JOIN wallet_transactions wt ON wt.card_id = cd.id
// //       WHERE ${where.join(" AND ")}
// //       GROUP BY c.id, c.name, c.phone, c.is_vip, c.location_id, c.dob
// //       ORDER BY totalSpend DESC
// //       LIMIT 100
// //       `,
// //       { replacements, type: QueryTypes.SELECT },
// //     );

// //     const segmentKey: SegmentKey =
// //       window === "month" ? "top_spender_month" : "top_spender_lifetime";
// //     return rows.map((r) => ({
// //       customerId: r.customerId,
// //       name: r.name,
// //       phone: r.phone,
// //       isVip: !!r.isVip,
// //       locationId: r.locationId,
// //       dob: r.dob ?? null,
// //       customerCreatedAt: "",
// //       totalSpend: Number(r.totalSpend) || 0,
// //       purchaseCount: Number(r.purchaseCount) || 0,
// //       totalBalance: 0,
// //       lastTxnAt: null,
// //       daysSinceLastTxn: null,
// //       segments: [segmentKey],
// //     }));
// //   }

// //   private paginate(
// //     matched: ClassifiedCustomer[],
// //     page?: number,
// //     pageSize?: number,
// //     segment?: SegmentKey | null,
// //     labelOverride?: string,
// //   ) {
// //     const p = page && page > 0 ? page : 1;
// //     const ps = pageSize && pageSize > 0 ? pageSize : 25;
// //     const total = matched.length;
// //     const start = (p - 1) * ps;

// //     return {
// //       segment: segment ?? null,
// //       label: labelOverride ?? (segment ? SEGMENT_LABELS[segment] : "Results"),
// //       customers: matched.slice(start, start + ps),
// //       pagination: {
// //         page: p,
// //         pageSize: ps,
// //         total,
// //         totalPages: Math.max(1, Math.ceil(total / ps)),
// //       },
// //     };
// //   }
// // }

// // export default new CustomerSegmentService();

// // import { QueryTypes } from "sequelize";
// // import sequelize from "../db/models/sequelize";
// // import { ForbiddenError, BadRequestError } from "../utils/errors/app.error";

// // interface CreatorContext {
// //   tenantId: string;
// //   role: string;
// //   scopeLevel: "platform" | "tenant" | "location";
// //   locationIds: string[];
// // }

// // export type SegmentKey =
// //   | "inactive_30"
// //   | "inactive_60"
// //   | "inactive_90"
// //   | "vip_inactive"
// //   | "single_visit"
// //   | "new_this_month"
// //   | "birthday_this_month"
// //   | "top_spender_month"
// //   | "top_spender_lifetime"
// //   | "frequent_visitor"
// //   | "dormant_balance"
// //   | "at_risk";

// // const SEGMENT_LABELS: Record<SegmentKey, string> = {
// //   inactive_30: "Inactive 30+ days",
// //   inactive_60: "Inactive 60+ days",
// //   inactive_90: "Inactive 90+ days",
// //   vip_inactive: "VIP but inactive 30+ days",
// //   single_visit: "Single-visit customers",
// //   new_this_month: "New customers this month",
// //   birthday_this_month: "Birthdays this month",
// //   top_spender_month: "Top spenders this month",
// //   top_spender_lifetime: "Top spenders (lifetime)",
// //   frequent_visitor: "Frequent visitors (5+ purchases)",
// //   dormant_balance: "Unused balance, inactive 30+ days",
// //   at_risk: "At risk (active 90d, quiet last 30d)",
// // };

// // // Threshold constants - kept in one place so tuning any of these
// // // later is a one-line change, not a hunt through the query logic.
// // const FREQUENT_VISITOR_MIN_PURCHASES = 5;

// // interface FullRow {
// //   customerId: string;
// //   name: string;
// //   phone: string;
// //   isVip: 0 | 1;
// //   locationId: string;
// //   dob: string | null;
// //   customerCreatedAt: string;
// //   lastTxnAt: string | null;
// //   totalSpend: string | null;
// //   purchaseCount: string | number;
// //   totalBalance: string | null;
// // }

// // interface ClassifiedCustomer {
// //   customerId: string;
// //   name: string;
// //   phone: string;
// //   isVip: boolean;
// //   locationId: string;
// //   dob: string | null;
// //   customerCreatedAt: string;
// //   lastTxnAt: string | null;
// //   daysSinceLastTxn: number | null;
// //   totalSpend: number;
// //   purchaseCount: number;
// //   totalBalance: number;
// //   segments: SegmentKey[];
// // }

// // // The custom-filter-builder's shape - this is the extensibility
// // // point: any future "show me customers where X" need should be
// // // expressible here without a new endpoint or a new fixed segment.
// // export interface CustomFilter {
// //   minSpend?: number;
// //   maxSpend?: number;
// //   minDaysInactive?: number;
// //   maxDaysInactive?: number;
// //   minPurchaseCount?: number;
// //   maxPurchaseCount?: number;
// //   isVip?: boolean;
// //   hasBalance?: boolean; // totalBalance > 0
// //   locationId?: string;
// // }

// // class CustomerSegmentService {
// //   // The core aggregate query. THREE separate subqueries (transactions,
// //   // balance) joined onto the customer row, rather than one flat join -
// //   // this avoids a real fan-out bug: joining cards AND wallet_transactions
// //   // in a single flat join, then trying to also SUM a per-card field
// //   // like balance in that same result, would multiply the balance once
// //   // per transaction row. Keeping transaction aggregates and balance
// //   // aggregates in their own subqueries (each already grouped down to
// //   // one row per customer) sidesteps that entirely.
// //   private async fetchCustomerAggregates(
// //     tenantId: string,
// //     locationId: string | null,
// //   ): Promise<FullRow[]> {
// //     const where: string[] = ["c.tenant_id = :tenantId", "c.deleted_at IS NULL"];
// //     const replacements: Record<string, unknown> = { tenantId };
// //     if (locationId) {
// //       where.push("c.location_id = :locationId");
// //       replacements.locationId = locationId;
// //     }

// //     return sequelize.query<FullRow>(
// //       `
// //       SELECT
// //         c.id AS customerId,
// //         c.name AS name,
// //         c.phone AS phone,
// //         c.is_vip AS isVip,
// //         c.location_id AS locationId,
// //         c.dob AS dob,
// //         c.created_at AS customerCreatedAt,
// //         txn.lastTxnAt AS lastTxnAt,
// //         txn.totalSpend AS totalSpend,
// //         txn.purchaseCount AS purchaseCount,
// //         bal.totalBalance AS totalBalance
// //       FROM customers c
// //       LEFT JOIN (
// //         SELECT
// //           cd.customer_id AS customerId,
// //           MAX(wt.created_at) AS lastTxnAt,
// //           SUM(
// //             CASE WHEN wt.type IN ('recharge', 'reissue_fee') AND wt.is_reversed = 0
// //             THEN wt.final_amount ELSE 0 END
// //           ) AS totalSpend,
// //           COUNT(
// //             CASE WHEN wt.type IN ('recharge', 'reissue_fee') AND wt.is_reversed = 0
// //             THEN 1 END
// //           ) AS purchaseCount
// //         FROM cards cd
// //         JOIN wallet_transactions wt ON wt.card_id = cd.id
// //         WHERE cd.customer_id IS NOT NULL
// //         GROUP BY cd.customer_id
// //       ) txn ON txn.customerId = c.id
// //       LEFT JOIN (
// //         SELECT customer_id AS customerId, SUM(main_balance + bonus_balance) AS totalBalance
// //         FROM cards
// //         WHERE customer_id IS NOT NULL
// //         GROUP BY customer_id
// //       ) bal ON bal.customerId = c.id
// //       WHERE ${where.join(" AND ")}
// //       `,
// //       { replacements, type: QueryTypes.SELECT },
// //     );
// //   }

// //   // Classification over already-aggregated rows (one per customer) -
// //   // cheap regardless of how many transactions exist behind them.
// //   private classify(rows: FullRow[]): ClassifiedCustomer[] {
// //     const now = new Date();
// //     const nowMs = now.getTime();
// //     const day = 24 * 60 * 60 * 1000;
// //     const thisMonth = now.getMonth();
// //     const thisYear = now.getFullYear();

// //     return rows.map((r) => {
// //       const lastTxnAt = r.lastTxnAt ? new Date(r.lastTxnAt) : null;
// //       const daysSinceLastTxn = lastTxnAt
// //         ? Math.floor((nowMs - lastTxnAt.getTime()) / day)
// //         : null;
// //       const purchaseCount = Number(r.purchaseCount) || 0;
// //       const totalSpend = Number(r.totalSpend) || 0;
// //       const totalBalance = Number(r.totalBalance) || 0;
// //       const isVip = !!r.isVip;
// //       const createdAt = new Date(r.customerCreatedAt);

// //       const segments: SegmentKey[] = [];
// //       const inactive30 = daysSinceLastTxn !== null && daysSinceLastTxn >= 30;
// //       const inactive60 = daysSinceLastTxn !== null && daysSinceLastTxn >= 60;
// //       const inactive90 = daysSinceLastTxn !== null && daysSinceLastTxn >= 90;
// //       const activeWithin90 = daysSinceLastTxn !== null && daysSinceLastTxn < 90;

// //       if (inactive30) segments.push("inactive_30");
// //       if (inactive60) segments.push("inactive_60");
// //       if (inactive90) segments.push("inactive_90");
// //       if (isVip && inactive30) segments.push("vip_inactive");
// //       if (purchaseCount === 1) segments.push("single_visit");
// //       if (
// //         createdAt.getMonth() === thisMonth &&
// //         createdAt.getFullYear() === thisYear
// //       ) {
// //         segments.push("new_this_month");
// //       }
// //       if (r.dob) {
// //         const dobMonth = new Date(r.dob).getMonth();
// //         if (dobMonth === thisMonth) segments.push("birthday_this_month");
// //       }
// //       if (purchaseCount >= FREQUENT_VISITOR_MIN_PURCHASES)
// //         segments.push("frequent_visitor");
// //       if (totalBalance > 0 && inactive30) segments.push("dormant_balance");
// //       // "At risk" = was genuinely active in the last 90 days but has
// //       // gone quiet in the last 30 - an early-warning signal distinct
// //       // from inactive_30 (which also includes someone who's been gone
// //       // 400 days - a very different, less recoverable situation).
// //       if (activeWithin90 && inactive30) segments.push("at_risk");

// //       return {
// //         customerId: r.customerId,
// //         name: r.name,
// //         phone: r.phone,
// //         isVip,
// //         locationId: r.locationId,
// //         dob: r.dob,
// //         customerCreatedAt: r.customerCreatedAt,
// //         lastTxnAt: r.lastTxnAt,
// //         daysSinceLastTxn,
// //         totalSpend,
// //         purchaseCount,
// //         totalBalance,
// //         segments,
// //       };
// //     });
// //   }

// //   private resolveLocationScope(
// //     creator: CreatorContext,
// //     requestedLocationId?: string,
// //   ): string | null {
// //     if (creator.scopeLevel === "location") {
// //       return creator.locationIds[0] ?? "__none__";
// //     }
// //     return requestedLocationId ?? null;
// //   }

// //   private assertCanView(creator: CreatorContext) {
// //     if (
// //       creator.scopeLevel === "location" &&
// //       creator.role !== "location_admin"
// //     ) {
// //       throw new ForbiddenError(
// //         "Only branch managers and above can view customer segments",
// //       );
// //     }
// //   }

// //   async listSegment(
// //     creator: CreatorContext,
// //     segment: SegmentKey,
// //     filters: { locationId?: string; page?: number; pageSize?: number },
// //   ) {
// //     this.assertCanView(creator);
// //     const effectiveLocationId = this.resolveLocationScope(
// //       creator,
// //       filters.locationId,
// //     );

// //     let matched: ClassifiedCustomer[];
// //     if (segment === "top_spender_month") {
// //       matched = await this.topSpenders(
// //         creator.tenantId,
// //         effectiveLocationId,
// //         "month",
// //       );
// //     } else if (segment === "top_spender_lifetime") {
// //       matched = await this.topSpenders(
// //         creator.tenantId,
// //         effectiveLocationId,
// //         "lifetime",
// //       );
// //     } else {
// //       const raw = await this.fetchCustomerAggregates(
// //         creator.tenantId,
// //         effectiveLocationId,
// //       );
// //       matched = this.classify(raw).filter((c) => c.segments.includes(segment));
// //     }

// //     return this.paginate(matched, filters.page, filters.pageSize, segment);
// //   }

// //   // NEW - the extensibility point. Any combination of thresholds
// //   // becomes a segment without touching code - a store owner (or an
// //   // internal team, via a future UI) can ask "customers who spent
// //   // ₹2000-5000, inactive 15-45 days, not VIP, at Branch X" and get an
// //   // answer immediately, without engineering having to hardcode a new
// //   // fixed segment for it.
// //   async listCustom(
// //     creator: CreatorContext,
// //     filter: CustomFilter,
// //     paging: { page?: number; pageSize?: number },
// //   ) {
// //     this.assertCanView(creator);
// //     if (
// //       filter.minSpend !== undefined &&
// //       filter.maxSpend !== undefined &&
// //       filter.minSpend > filter.maxSpend
// //     ) {
// //       throw new BadRequestError("minSpend cannot be greater than maxSpend");
// //     }

// //     const effectiveLocationId = this.resolveLocationScope(
// //       creator,
// //       filter.locationId,
// //     );
// //     const raw = await this.fetchCustomerAggregates(
// //       creator.tenantId,
// //       effectiveLocationId,
// //     );
// //     const classified = this.classify(raw);

// //     const matched = classified.filter((c) => {
// //       if (filter.minSpend !== undefined && c.totalSpend < filter.minSpend)
// //         return false;
// //       if (filter.maxSpend !== undefined && c.totalSpend > filter.maxSpend)
// //         return false;
// //       if (
// //         filter.minPurchaseCount !== undefined &&
// //         c.purchaseCount < filter.minPurchaseCount
// //       )
// //         return false;
// //       if (
// //         filter.maxPurchaseCount !== undefined &&
// //         c.purchaseCount > filter.maxPurchaseCount
// //       )
// //         return false;
// //       if (filter.isVip !== undefined && c.isVip !== filter.isVip) return false;
// //       if (filter.hasBalance !== undefined) {
// //         const hasBal = c.totalBalance > 0;
// //         if (hasBal !== filter.hasBalance) return false;
// //       }
// //       if (filter.minDaysInactive !== undefined) {
// //         if (
// //           c.daysSinceLastTxn === null ||
// //           c.daysSinceLastTxn < filter.minDaysInactive
// //         )
// //           return false;
// //       }
// //       if (filter.maxDaysInactive !== undefined) {
// //         if (
// //           c.daysSinceLastTxn === null ||
// //           c.daysSinceLastTxn > filter.maxDaysInactive
// //         )
// //           return false;
// //       }
// //       return true;
// //     });

// //     return this.paginate(
// //       matched,
// //       paging.page,
// //       paging.pageSize,
// //       null,
// //       "Custom filter",
// //     );
// //   }

// //   async getCounts(creator: CreatorContext, locationId?: string) {
// //     this.assertCanView(creator);
// //     const effectiveLocationId = this.resolveLocationScope(creator, locationId);
// //     const raw = await this.fetchCustomerAggregates(
// //       creator.tenantId,
// //       effectiveLocationId,
// //     );
// //     const classified = this.classify(raw);
// //     const topMonth = await this.topSpenders(
// //       creator.tenantId,
// //       effectiveLocationId,
// //       "month",
// //     );
// //     const topLifetime = await this.topSpenders(
// //       creator.tenantId,
// //       effectiveLocationId,
// //       "lifetime",
// //     );

// //     const countOf = (key: SegmentKey) =>
// //       classified.filter((c) => c.segments.includes(key)).length;

// //     return {
// //       totalCustomers: classified.length,
// //       counts: {
// //         inactive_30: countOf("inactive_30"),
// //         inactive_60: countOf("inactive_60"),
// //         inactive_90: countOf("inactive_90"),
// //         vip_inactive: countOf("vip_inactive"),
// //         single_visit: countOf("single_visit"),
// //         new_this_month: countOf("new_this_month"),
// //         birthday_this_month: countOf("birthday_this_month"),
// //         top_spender_month: topMonth.length,
// //         top_spender_lifetime: topLifetime.length,
// //         frequent_visitor: countOf("frequent_visitor"),
// //         dormant_balance: countOf("dormant_balance"),
// //         at_risk: countOf("at_risk"),
// //       },
// //     };
// //   }

// //   private async topSpenders(
// //     tenantId: string,
// //     locationId: string | null,
// //     window: "month" | "lifetime",
// //   ): Promise<ClassifiedCustomer[]> {
// //     const where: string[] = [
// //       "c.tenant_id = :tenantId",
// //       "c.deleted_at IS NULL",
// //       "wt.type IN ('recharge', 'reissue_fee')",
// //       "wt.is_reversed = 0",
// //     ];
// //     const replacements: Record<string, unknown> = { tenantId };
// //     if (window === "month") {
// //       where.push("wt.created_at >= :monthStart");
// //       replacements.monthStart = new Date(
// //         new Date().getFullYear(),
// //         new Date().getMonth(),
// //         1,
// //       );
// //     }
// //     if (locationId) {
// //       where.push("c.location_id = :locationId");
// //       replacements.locationId = locationId;
// //     }

// //     const rows = await sequelize.query<{
// //       customerId: string;
// //       name: string;
// //       phone: string;
// //       isVip: 0 | 1;
// //       locationId: string;
// //       totalSpend: string;
// //       purchaseCount: string | number;
// //     }>(
// //       `
// //       SELECT
// //         c.id AS customerId, c.name AS name, c.phone AS phone,
// //         c.is_vip AS isVip, c.location_id AS locationId,
// //         SUM(wt.final_amount) AS totalSpend,
// //         COUNT(*) AS purchaseCount
// //       FROM customers c
// //       JOIN cards cd ON cd.customer_id = c.id
// //       JOIN wallet_transactions wt ON wt.card_id = cd.id
// //       WHERE ${where.join(" AND ")}
// //       GROUP BY c.id, c.name, c.phone, c.is_vip, c.location_id
// //       ORDER BY totalSpend DESC
// //       LIMIT 100
// //       `,
// //       { replacements, type: QueryTypes.SELECT },
// //     );

// //     const segmentKey: SegmentKey =
// //       window === "month" ? "top_spender_month" : "top_spender_lifetime";
// //     return rows.map((r) => ({
// //       customerId: r.customerId,
// //       name: r.name,
// //       phone: r.phone,
// //       isVip: !!r.isVip,
// //       locationId: r.locationId,
// //       dob: null,
// //       customerCreatedAt: "",
// //       totalSpend: Number(r.totalSpend) || 0,
// //       purchaseCount: Number(r.purchaseCount) || 0,
// //       totalBalance: 0,
// //       lastTxnAt: null,
// //       daysSinceLastTxn: null,
// //       segments: [segmentKey],
// //     }));
// //   }

// //   private paginate(
// //     matched: ClassifiedCustomer[],
// //     page?: number,
// //     pageSize?: number,
// //     segment?: SegmentKey | null,
// //     labelOverride?: string,
// //   ) {
// //     const p = page && page > 0 ? page : 1;
// //     const ps = pageSize && pageSize > 0 ? pageSize : 25;
// //     const total = matched.length;
// //     const start = (p - 1) * ps;

// //     return {
// //       segment: segment ?? null,
// //       label: labelOverride ?? (segment ? SEGMENT_LABELS[segment] : "Results"),
// //       customers: matched.slice(start, start + ps),
// //       pagination: {
// //         page: p,
// //         pageSize: ps,
// //         total,
// //         totalPages: Math.max(1, Math.ceil(total / ps)),
// //       },
// //     };
// //   }
// // }

// // export default new CustomerSegmentService();

// import { isBranchScopedAdmin } from "../constants/roles.registry";
// import { QueryTypes } from "sequelize";
// import sequelize from "../db/models/sequelize";
// import { ForbiddenError, BadRequestError } from "../utils/errors/app.error";

// interface CreatorContext {
//   tenantId: string;
//   role: string;
//   scopeLevel: "platform" | "tenant" | "location";
//   locationIds: string[];
// }

// export type SegmentKey =
//   | "inactive_30"
//   | "inactive_60"
//   | "inactive_90"
//   | "vip_inactive"
//   | "single_visit"
//   | "new_this_month"
//   | "birthday_this_month"
//   | "top_spender_month"
//   | "top_spender_lifetime"
//   | "frequent_visitor"
//   | "dormant_balance"
//   | "at_risk";

// const SEGMENT_LABELS: Record<SegmentKey, string> = {
//   inactive_30: "Inactive 30+ days",
//   inactive_60: "Inactive 60+ days",
//   inactive_90: "Inactive 90+ days",
//   vip_inactive: "VIP but inactive 30+ days",
//   single_visit: "Single-visit customers",
//   new_this_month: "New customers this month",
//   birthday_this_month: "Birthdays this month",
//   top_spender_month: "Top spenders this month",
//   top_spender_lifetime: "Top spenders (lifetime)",
//   frequent_visitor: "Frequent visitors (5+ purchases)",
//   dormant_balance: "Unused balance, inactive 30+ days",
//   at_risk: "At risk (active 90d, quiet last 30d)",
// };

// // Threshold constants - kept in one place so tuning any of these
// // later is a one-line change, not a hunt through the query logic.
// const FREQUENT_VISITOR_MIN_PURCHASES = 5;

// interface FullRow {
//   customerId: string;
//   name: string;
//   phone: string;
//   isVip: 0 | 1;
//   locationId: string;
//   dob: string | null;
//   customerCreatedAt: string;
//   lastTxnAt: string | null;
//   totalSpend: string | null;
//   purchaseCount: string | number;
//   totalBalance: string | null;
// }

// interface ClassifiedCustomer {
//   customerId: string;
//   name: string;
//   phone: string;
//   isVip: boolean;
//   locationId: string;
//   dob: string | null;
//   customerCreatedAt: string;
//   lastTxnAt: string | null;
//   daysSinceLastTxn: number | null;
//   totalSpend: number;
//   purchaseCount: number;
//   totalBalance: number;
//   segments: SegmentKey[];
// }

// // The custom-filter-builder's shape - this is the extensibility
// // point: any future "show me customers where X" need should be
// // expressible here without a new endpoint or a new fixed segment.
// export interface CustomFilter {
//   minSpend?: number;
//   maxSpend?: number;
//   minDaysInactive?: number;
//   maxDaysInactive?: number;
//   minPurchaseCount?: number;
//   maxPurchaseCount?: number;
//   isVip?: boolean;
//   hasBalance?: boolean; // totalBalance > 0
//   locationId?: string;
// }

// class CustomerSegmentService {
//   // The core aggregate query. THREE separate subqueries (transactions,
//   // balance) joined onto the customer row, rather than one flat join -
//   // this avoids a real fan-out bug: joining cards AND wallet_transactions
//   // in a single flat join, then trying to also SUM a per-card field
//   // like balance in that same result, would multiply the balance once
//   // per transaction row. Keeping transaction aggregates and balance
//   // aggregates in their own subqueries (each already grouped down to
//   // one row per customer) sidesteps that entirely.
//   private async fetchCustomerAggregates(
//     tenantId: string,
//     locationId: string | null,
//   ): Promise<FullRow[]> {
//     const where: string[] = ["c.tenant_id = :tenantId", "c.deleted_at IS NULL"];
//     const replacements: Record<string, unknown> = { tenantId };
//     if (locationId) {
//       where.push("c.location_id = :locationId");
//       replacements.locationId = locationId;
//     }

//     return sequelize.query<FullRow>(
//       `
//       SELECT
//         c.id AS customerId,
//         c.name AS name,
//         c.phone AS phone,
//         c.is_vip AS isVip,
//         c.location_id AS locationId,
//         c.dob AS dob,
//         c.created_at AS customerCreatedAt,
//         txn.lastTxnAt AS lastTxnAt,
//         txn.totalSpend AS totalSpend,
//         txn.purchaseCount AS purchaseCount,
//         bal.totalBalance AS totalBalance
//       FROM customers c
//       LEFT JOIN (
//         SELECT
//           cd.customer_id AS customerId,
//           MAX(wt.created_at) AS lastTxnAt,
//           SUM(
//             CASE WHEN wt.type IN ('recharge', 'reissue_fee') AND wt.is_reversed = 0
//             THEN wt.final_amount ELSE 0 END
//           ) AS totalSpend,
//           COUNT(
//             CASE WHEN wt.type IN ('recharge', 'reissue_fee') AND wt.is_reversed = 0
//             THEN 1 END
//           ) AS purchaseCount
//         FROM cards cd
//         JOIN wallet_transactions wt ON wt.card_id = cd.id
//         WHERE cd.customer_id IS NOT NULL
//         GROUP BY cd.customer_id
//       ) txn ON txn.customerId = c.id
//       LEFT JOIN (
//         SELECT customer_id AS customerId, SUM(main_balance + bonus_balance) AS totalBalance
//         FROM cards
//         WHERE customer_id IS NOT NULL
//         GROUP BY customer_id
//       ) bal ON bal.customerId = c.id
//       WHERE ${where.join(" AND ")}
//       `,
//       { replacements, type: QueryTypes.SELECT },
//     );
//   }

//   // Classification over already-aggregated rows (one per customer) -
//   // cheap regardless of how many transactions exist behind them.
//   private classify(rows: FullRow[]): ClassifiedCustomer[] {
//     const now = new Date();
//     const nowMs = now.getTime();
//     const day = 24 * 60 * 60 * 1000;
//     const thisMonth = now.getMonth();
//     const istMonth = new Date(nowMs + 5.5 * 60 * 60 * 1000).getUTCMonth();
//     const thisYear = now.getFullYear();

//     return rows.map((r) => {
//       const lastTxnAt = r.lastTxnAt ? new Date(r.lastTxnAt) : null;
//       const daysSinceLastTxn = lastTxnAt
//         ? Math.floor((nowMs - lastTxnAt.getTime()) / day)
//         : null;
//       const purchaseCount = Number(r.purchaseCount) || 0;
//       const totalSpend = Number(r.totalSpend) || 0;
//       const totalBalance = Number(r.totalBalance) || 0;
//       const isVip = !!r.isVip;
//       const createdAt = new Date(r.customerCreatedAt);

//       const segments: SegmentKey[] = [];
//       const inactive30 = daysSinceLastTxn !== null && daysSinceLastTxn >= 30;
//       const inactive60 = daysSinceLastTxn !== null && daysSinceLastTxn >= 60;
//       const inactive90 = daysSinceLastTxn !== null && daysSinceLastTxn >= 90;
//       const activeWithin90 = daysSinceLastTxn !== null && daysSinceLastTxn < 90;

//       if (inactive30) segments.push("inactive_30");
//       if (inactive60) segments.push("inactive_60");
//       if (inactive90) segments.push("inactive_90");
//       if (isVip && inactive30) segments.push("vip_inactive");
//       if (purchaseCount === 1) segments.push("single_visit");
//       if (
//         createdAt.getMonth() === thisMonth &&
//         createdAt.getFullYear() === thisYear
//       ) {
//         segments.push("new_this_month");
//       }
//       if (r.dob) {
//         // FIXED - was new Date(r.dob).getMonth() compared with the server's
//         // own month. dob is a plain "YYYY-MM-DD" date (no time zone) and the
//         // shop runs on IST, but the server runs on UTC, so for ~5.5 hours at
//         // every month boundary the wrong month matched. Read the month
//         // straight from the string and compare with the month in IST.
//         const dobMonth = Number(String(r.dob).slice(5, 7)) - 1;
//         if (dobMonth === istMonth) segments.push("birthday_this_month");
//       }
//       if (purchaseCount >= FREQUENT_VISITOR_MIN_PURCHASES)
//         segments.push("frequent_visitor");
//       if (totalBalance > 0 && inactive30) segments.push("dormant_balance");
//       // "At risk" = was genuinely active in the last 90 days but has
//       // gone quiet in the last 30 - an early-warning signal distinct
//       // from inactive_30 (which also includes someone who's been gone
//       // 400 days - a very different, less recoverable situation).
//       if (activeWithin90 && inactive30) segments.push("at_risk");

//       return {
//         customerId: r.customerId,
//         name: r.name,
//         phone: r.phone,
//         isVip,
//         locationId: r.locationId,
//         dob: r.dob,
//         customerCreatedAt: r.customerCreatedAt,
//         lastTxnAt: r.lastTxnAt,
//         daysSinceLastTxn,
//         totalSpend,
//         purchaseCount,
//         totalBalance,
//         segments,
//       };
//     });
//   }

//   private resolveLocationScope(
//     creator: CreatorContext,
//     requestedLocationId?: string,
//   ): string | null {
//     if (creator.scopeLevel === "location") {
//       return creator.locationIds[0] ?? "__none__";
//     }
//     return requestedLocationId ?? null;
//   }

//   private assertCanView(creator: CreatorContext) {
//     if (
//       creator.scopeLevel === "location" &&
//       !isBranchScopedAdmin(creator.role)
//     ) {
//       throw new ForbiddenError(
//         "Only branch managers and above can view customer segments",
//       );
//     }
//   }

//   async listSegment(
//     creator: CreatorContext,
//     segment: SegmentKey,
//     filters: { locationId?: string; page?: number; pageSize?: number },
//   ) {
//     this.assertCanView(creator);
//     const effectiveLocationId = this.resolveLocationScope(
//       creator,
//       filters.locationId,
//     );

//     let matched: ClassifiedCustomer[];
//     if (segment === "top_spender_month") {
//       matched = await this.topSpenders(
//         creator.tenantId,
//         effectiveLocationId,
//         "month",
//       );
//     } else if (segment === "top_spender_lifetime") {
//       matched = await this.topSpenders(
//         creator.tenantId,
//         effectiveLocationId,
//         "lifetime",
//       );
//     } else {
//       const raw = await this.fetchCustomerAggregates(
//         creator.tenantId,
//         effectiveLocationId,
//       );
//       matched = this.classify(raw).filter((c) => c.segments.includes(segment));
//       // Birthday list reads best in calendar order (1st, 2nd, ... 31st),
//       // not in whatever order the database returned the rows.
//       if (segment === "birthday_this_month") {
//         const dayOf = (d: string | null) =>
//           Number(String(d ?? "").slice(8, 10)) || 99;
//         matched.sort(
//           (a, b) => dayOf(a.dob) - dayOf(b.dob) || a.name.localeCompare(b.name),
//         );
//       }
//     }

//     return this.paginate(matched, filters.page, filters.pageSize, segment);
//   }

//   // NEW - the extensibility point. Any combination of thresholds
//   // becomes a segment without touching code - a store owner (or an
//   // internal team, via a future UI) can ask "customers who spent
//   // ₹2000-5000, inactive 15-45 days, not VIP, at Branch X" and get an
//   // answer immediately, without engineering having to hardcode a new
//   // fixed segment for it.
//   async listCustom(
//     creator: CreatorContext,
//     filter: CustomFilter,
//     paging: { page?: number; pageSize?: number },
//   ) {
//     this.assertCanView(creator);
//     if (
//       filter.minSpend !== undefined &&
//       filter.maxSpend !== undefined &&
//       filter.minSpend > filter.maxSpend
//     ) {
//       throw new BadRequestError("minSpend cannot be greater than maxSpend");
//     }

//     const effectiveLocationId = this.resolveLocationScope(
//       creator,
//       filter.locationId,
//     );
//     const raw = await this.fetchCustomerAggregates(
//       creator.tenantId,
//       effectiveLocationId,
//     );
//     const classified = this.classify(raw);

//     const matched = classified.filter((c) => {
//       if (filter.minSpend !== undefined && c.totalSpend < filter.minSpend)
//         return false;
//       if (filter.maxSpend !== undefined && c.totalSpend > filter.maxSpend)
//         return false;
//       if (
//         filter.minPurchaseCount !== undefined &&
//         c.purchaseCount < filter.minPurchaseCount
//       )
//         return false;
//       if (
//         filter.maxPurchaseCount !== undefined &&
//         c.purchaseCount > filter.maxPurchaseCount
//       )
//         return false;
//       if (filter.isVip !== undefined && c.isVip !== filter.isVip) return false;
//       if (filter.hasBalance !== undefined) {
//         const hasBal = c.totalBalance > 0;
//         if (hasBal !== filter.hasBalance) return false;
//       }
//       if (filter.minDaysInactive !== undefined) {
//         if (
//           c.daysSinceLastTxn === null ||
//           c.daysSinceLastTxn < filter.minDaysInactive
//         )
//           return false;
//       }
//       if (filter.maxDaysInactive !== undefined) {
//         if (
//           c.daysSinceLastTxn === null ||
//           c.daysSinceLastTxn > filter.maxDaysInactive
//         )
//           return false;
//       }
//       return true;
//     });

//     return this.paginate(
//       matched,
//       paging.page,
//       paging.pageSize,
//       null,
//       "Custom filter",
//     );
//   }

//   async getCounts(creator: CreatorContext, locationId?: string) {
//     this.assertCanView(creator);
//     const effectiveLocationId = this.resolveLocationScope(creator, locationId);
//     const raw = await this.fetchCustomerAggregates(
//       creator.tenantId,
//       effectiveLocationId,
//     );
//     const classified = this.classify(raw);
//     const topMonth = await this.topSpenders(
//       creator.tenantId,
//       effectiveLocationId,
//       "month",
//     );
//     const topLifetime = await this.topSpenders(
//       creator.tenantId,
//       effectiveLocationId,
//       "lifetime",
//     );

//     const countOf = (key: SegmentKey) =>
//       classified.filter((c) => c.segments.includes(key)).length;

//     return {
//       totalCustomers: classified.length,
//       counts: {
//         inactive_30: countOf("inactive_30"),
//         inactive_60: countOf("inactive_60"),
//         inactive_90: countOf("inactive_90"),
//         vip_inactive: countOf("vip_inactive"),
//         single_visit: countOf("single_visit"),
//         new_this_month: countOf("new_this_month"),
//         birthday_this_month: countOf("birthday_this_month"),
//         top_spender_month: topMonth.length,
//         top_spender_lifetime: topLifetime.length,
//         frequent_visitor: countOf("frequent_visitor"),
//         dormant_balance: countOf("dormant_balance"),
//         at_risk: countOf("at_risk"),
//       },
//     };
//   }

//   private async topSpenders(
//     tenantId: string,
//     locationId: string | null,
//     window: "month" | "lifetime",
//   ): Promise<ClassifiedCustomer[]> {
//     const where: string[] = [
//       "c.tenant_id = :tenantId",
//       "c.deleted_at IS NULL",
//       "wt.type IN ('recharge', 'reissue_fee')",
//       "wt.is_reversed = 0",
//     ];
//     const replacements: Record<string, unknown> = { tenantId };
//     if (window === "month") {
//       where.push("wt.created_at >= :monthStart");
//       replacements.monthStart = new Date(
//         new Date().getFullYear(),
//         new Date().getMonth(),
//         1,
//       );
//     }
//     if (locationId) {
//       where.push("c.location_id = :locationId");
//       replacements.locationId = locationId;
//     }

//     const rows = await sequelize.query<{
//       customerId: string;
//       name: string;
//       phone: string;
//       isVip: 0 | 1;
//       locationId: string;
//       dob: string | null;
//       totalSpend: string;
//       purchaseCount: string | number;
//     }>(
//       `
//       SELECT
//         c.id AS customerId, c.name AS name, c.phone AS phone,
//         c.is_vip AS isVip, c.location_id AS locationId, c.dob AS dob,
//         SUM(wt.final_amount) AS totalSpend,
//         COUNT(*) AS purchaseCount
//       FROM customers c
//       JOIN cards cd ON cd.customer_id = c.id
//       JOIN wallet_transactions wt ON wt.card_id = cd.id
//       WHERE ${where.join(" AND ")}
//       GROUP BY c.id, c.name, c.phone, c.is_vip, c.location_id, c.dob
//       ORDER BY totalSpend DESC
//       LIMIT 100
//       `,
//       { replacements, type: QueryTypes.SELECT },
//     );

//     const segmentKey: SegmentKey =
//       window === "month" ? "top_spender_month" : "top_spender_lifetime";
//     return rows.map((r) => ({
//       customerId: r.customerId,
//       name: r.name,
//       phone: r.phone,
//       isVip: !!r.isVip,
//       locationId: r.locationId,
//       dob: r.dob ?? null,
//       customerCreatedAt: "",
//       totalSpend: Number(r.totalSpend) || 0,
//       purchaseCount: Number(r.purchaseCount) || 0,
//       totalBalance: 0,
//       lastTxnAt: null,
//       daysSinceLastTxn: null,
//       segments: [segmentKey],
//     }));
//   }

//   private paginate(
//     matched: ClassifiedCustomer[],
//     page?: number,
//     pageSize?: number,
//     segment?: SegmentKey | null,
//     labelOverride?: string,
//   ) {
//     const p = page && page > 0 ? page : 1;
//     const ps = pageSize && pageSize > 0 ? pageSize : 25;
//     const total = matched.length;
//     const start = (p - 1) * ps;

//     return {
//       segment: segment ?? null,
//       label: labelOverride ?? (segment ? SEGMENT_LABELS[segment] : "Results"),
//       customers: matched.slice(start, start + ps),
//       pagination: {
//         page: p,
//         pageSize: ps,
//         total,
//         totalPages: Math.max(1, Math.ceil(total / ps)),
//       },
//     };
//   }
// }

// export default new CustomerSegmentService();

// // import { QueryTypes } from "sequelize";
// // import sequelize from "../db/models/sequelize";
// // import { ForbiddenError, BadRequestError } from "../utils/errors/app.error";

// // interface CreatorContext {
// //   tenantId: string;
// //   role: string;
// //   scopeLevel: "platform" | "tenant" | "location";
// //   locationIds: string[];
// // }

// // export type SegmentKey =
// //   | "inactive_30"
// //   | "inactive_60"
// //   | "inactive_90"
// //   | "vip_inactive"
// //   | "single_visit"
// //   | "new_this_month"
// //   | "birthday_this_month"
// //   | "top_spender_month"
// //   | "top_spender_lifetime"
// //   | "frequent_visitor"
// //   | "dormant_balance"
// //   | "at_risk";

// // const SEGMENT_LABELS: Record<SegmentKey, string> = {
// //   inactive_30: "Inactive 30+ days",
// //   inactive_60: "Inactive 60+ days",
// //   inactive_90: "Inactive 90+ days",
// //   vip_inactive: "VIP but inactive 30+ days",
// //   single_visit: "Single-visit customers",
// //   new_this_month: "New customers this month",
// //   birthday_this_month: "Birthdays this month",
// //   top_spender_month: "Top spenders this month",
// //   top_spender_lifetime: "Top spenders (lifetime)",
// //   frequent_visitor: "Frequent visitors (5+ purchases)",
// //   dormant_balance: "Unused balance, inactive 30+ days",
// //   at_risk: "At risk (active 90d, quiet last 30d)",
// // };

// // // Threshold constants - kept in one place so tuning any of these
// // // later is a one-line change, not a hunt through the query logic.
// // const FREQUENT_VISITOR_MIN_PURCHASES = 5;

// // interface FullRow {
// //   customerId: string;
// //   name: string;
// //   phone: string;
// //   isVip: 0 | 1;
// //   locationId: string;
// //   dob: string | null;
// //   customerCreatedAt: string;
// //   lastTxnAt: string | null;
// //   totalSpend: string | null;
// //   purchaseCount: string | number;
// //   totalBalance: string | null;
// // }

// // interface ClassifiedCustomer {
// //   customerId: string;
// //   name: string;
// //   phone: string;
// //   isVip: boolean;
// //   locationId: string;
// //   dob: string | null;
// //   customerCreatedAt: string;
// //   lastTxnAt: string | null;
// //   daysSinceLastTxn: number | null;
// //   totalSpend: number;
// //   purchaseCount: number;
// //   totalBalance: number;
// //   segments: SegmentKey[];
// // }

// // // The custom-filter-builder's shape - this is the extensibility
// // // point: any future "show me customers where X" need should be
// // // expressible here without a new endpoint or a new fixed segment.
// // export interface CustomFilter {
// //   minSpend?: number;
// //   maxSpend?: number;
// //   minDaysInactive?: number;
// //   maxDaysInactive?: number;
// //   minPurchaseCount?: number;
// //   maxPurchaseCount?: number;
// //   isVip?: boolean;
// //   hasBalance?: boolean; // totalBalance > 0
// //   locationId?: string;
// // }

// // class CustomerSegmentService {
// //   // The core aggregate query. THREE separate subqueries (transactions,
// //   // balance) joined onto the customer row, rather than one flat join -
// //   // this avoids a real fan-out bug: joining cards AND wallet_transactions
// //   // in a single flat join, then trying to also SUM a per-card field
// //   // like balance in that same result, would multiply the balance once
// //   // per transaction row. Keeping transaction aggregates and balance
// //   // aggregates in their own subqueries (each already grouped down to
// //   // one row per customer) sidesteps that entirely.
// //   private async fetchCustomerAggregates(
// //     tenantId: string,
// //     locationId: string | null,
// //   ): Promise<FullRow[]> {
// //     const where: string[] = ["c.tenant_id = :tenantId", "c.deleted_at IS NULL"];
// //     const replacements: Record<string, unknown> = { tenantId };
// //     if (locationId) {
// //       where.push("c.location_id = :locationId");
// //       replacements.locationId = locationId;
// //     }

// //     return sequelize.query<FullRow>(
// //       `
// //       SELECT
// //         c.id AS customerId,
// //         c.name AS name,
// //         c.phone AS phone,
// //         c.is_vip AS isVip,
// //         c.location_id AS locationId,
// //         c.dob AS dob,
// //         c.created_at AS customerCreatedAt,
// //         txn.lastTxnAt AS lastTxnAt,
// //         txn.totalSpend AS totalSpend,
// //         txn.purchaseCount AS purchaseCount,
// //         bal.totalBalance AS totalBalance
// //       FROM customers c
// //       LEFT JOIN (
// //         SELECT
// //           cd.customer_id AS customerId,
// //           MAX(wt.created_at) AS lastTxnAt,
// //           SUM(
// //             CASE WHEN wt.type IN ('recharge', 'reissue_fee') AND wt.is_reversed = 0
// //             THEN wt.final_amount ELSE 0 END
// //           ) AS totalSpend,
// //           COUNT(
// //             CASE WHEN wt.type IN ('recharge', 'reissue_fee') AND wt.is_reversed = 0
// //             THEN 1 END
// //           ) AS purchaseCount
// //         FROM cards cd
// //         JOIN wallet_transactions wt ON wt.card_id = cd.id
// //         WHERE cd.customer_id IS NOT NULL
// //         GROUP BY cd.customer_id
// //       ) txn ON txn.customerId = c.id
// //       LEFT JOIN (
// //         SELECT customer_id AS customerId, SUM(main_balance + bonus_balance) AS totalBalance
// //         FROM cards
// //         WHERE customer_id IS NOT NULL
// //         GROUP BY customer_id
// //       ) bal ON bal.customerId = c.id
// //       WHERE ${where.join(" AND ")}
// //       `,
// //       { replacements, type: QueryTypes.SELECT },
// //     );
// //   }

// //   // Classification over already-aggregated rows (one per customer) -
// //   // cheap regardless of how many transactions exist behind them.
// //   private classify(rows: FullRow[]): ClassifiedCustomer[] {
// //     const now = new Date();
// //     const nowMs = now.getTime();
// //     const day = 24 * 60 * 60 * 1000;
// //     const thisMonth = now.getMonth();
// //     const thisYear = now.getFullYear();

// //     return rows.map((r) => {
// //       const lastTxnAt = r.lastTxnAt ? new Date(r.lastTxnAt) : null;
// //       const daysSinceLastTxn = lastTxnAt
// //         ? Math.floor((nowMs - lastTxnAt.getTime()) / day)
// //         : null;
// //       const purchaseCount = Number(r.purchaseCount) || 0;
// //       const totalSpend = Number(r.totalSpend) || 0;
// //       const totalBalance = Number(r.totalBalance) || 0;
// //       const isVip = !!r.isVip;
// //       const createdAt = new Date(r.customerCreatedAt);

// //       const segments: SegmentKey[] = [];
// //       const inactive30 = daysSinceLastTxn !== null && daysSinceLastTxn >= 30;
// //       const inactive60 = daysSinceLastTxn !== null && daysSinceLastTxn >= 60;
// //       const inactive90 = daysSinceLastTxn !== null && daysSinceLastTxn >= 90;
// //       const activeWithin90 = daysSinceLastTxn !== null && daysSinceLastTxn < 90;

// //       if (inactive30) segments.push("inactive_30");
// //       if (inactive60) segments.push("inactive_60");
// //       if (inactive90) segments.push("inactive_90");
// //       if (isVip && inactive30) segments.push("vip_inactive");
// //       if (purchaseCount === 1) segments.push("single_visit");
// //       if (
// //         createdAt.getMonth() === thisMonth &&
// //         createdAt.getFullYear() === thisYear
// //       ) {
// //         segments.push("new_this_month");
// //       }
// //       if (r.dob) {
// //         const dobMonth = new Date(r.dob).getMonth();
// //         if (dobMonth === thisMonth) segments.push("birthday_this_month");
// //       }
// //       if (purchaseCount >= FREQUENT_VISITOR_MIN_PURCHASES)
// //         segments.push("frequent_visitor");
// //       if (totalBalance > 0 && inactive30) segments.push("dormant_balance");
// //       // "At risk" = was genuinely active in the last 90 days but has
// //       // gone quiet in the last 30 - an early-warning signal distinct
// //       // from inactive_30 (which also includes someone who's been gone
// //       // 400 days - a very different, less recoverable situation).
// //       if (activeWithin90 && inactive30) segments.push("at_risk");

// //       return {
// //         customerId: r.customerId,
// //         name: r.name,
// //         phone: r.phone,
// //         isVip,
// //         locationId: r.locationId,
// //         dob: r.dob,
// //         customerCreatedAt: r.customerCreatedAt,
// //         lastTxnAt: r.lastTxnAt,
// //         daysSinceLastTxn,
// //         totalSpend,
// //         purchaseCount,
// //         totalBalance,
// //         segments,
// //       };
// //     });
// //   }

// //   private resolveLocationScope(
// //     creator: CreatorContext,
// //     requestedLocationId?: string,
// //   ): string | null {
// //     if (creator.scopeLevel === "location") {
// //       return creator.locationIds[0] ?? "__none__";
// //     }
// //     return requestedLocationId ?? null;
// //   }

// //   private assertCanView(creator: CreatorContext) {
// //     if (
// //       creator.scopeLevel === "location" &&
// //       creator.role !== "location_admin"
// //     ) {
// //       throw new ForbiddenError(
// //         "Only branch managers and above can view customer segments",
// //       );
// //     }
// //   }

// //   async listSegment(
// //     creator: CreatorContext,
// //     segment: SegmentKey,
// //     filters: { locationId?: string; page?: number; pageSize?: number },
// //   ) {
// //     this.assertCanView(creator);
// //     const effectiveLocationId = this.resolveLocationScope(
// //       creator,
// //       filters.locationId,
// //     );

// //     let matched: ClassifiedCustomer[];
// //     if (segment === "top_spender_month") {
// //       matched = await this.topSpenders(
// //         creator.tenantId,
// //         effectiveLocationId,
// //         "month",
// //       );
// //     } else if (segment === "top_spender_lifetime") {
// //       matched = await this.topSpenders(
// //         creator.tenantId,
// //         effectiveLocationId,
// //         "lifetime",
// //       );
// //     } else {
// //       const raw = await this.fetchCustomerAggregates(
// //         creator.tenantId,
// //         effectiveLocationId,
// //       );
// //       matched = this.classify(raw).filter((c) => c.segments.includes(segment));
// //     }

// //     return this.paginate(matched, filters.page, filters.pageSize, segment);
// //   }

// //   // NEW - the extensibility point. Any combination of thresholds
// //   // becomes a segment without touching code - a store owner (or an
// //   // internal team, via a future UI) can ask "customers who spent
// //   // ₹2000-5000, inactive 15-45 days, not VIP, at Branch X" and get an
// //   // answer immediately, without engineering having to hardcode a new
// //   // fixed segment for it.
// //   async listCustom(
// //     creator: CreatorContext,
// //     filter: CustomFilter,
// //     paging: { page?: number; pageSize?: number },
// //   ) {
// //     this.assertCanView(creator);
// //     if (
// //       filter.minSpend !== undefined &&
// //       filter.maxSpend !== undefined &&
// //       filter.minSpend > filter.maxSpend
// //     ) {
// //       throw new BadRequestError("minSpend cannot be greater than maxSpend");
// //     }

// //     const effectiveLocationId = this.resolveLocationScope(
// //       creator,
// //       filter.locationId,
// //     );
// //     const raw = await this.fetchCustomerAggregates(
// //       creator.tenantId,
// //       effectiveLocationId,
// //     );
// //     const classified = this.classify(raw);

// //     const matched = classified.filter((c) => {
// //       if (filter.minSpend !== undefined && c.totalSpend < filter.minSpend)
// //         return false;
// //       if (filter.maxSpend !== undefined && c.totalSpend > filter.maxSpend)
// //         return false;
// //       if (
// //         filter.minPurchaseCount !== undefined &&
// //         c.purchaseCount < filter.minPurchaseCount
// //       )
// //         return false;
// //       if (
// //         filter.maxPurchaseCount !== undefined &&
// //         c.purchaseCount > filter.maxPurchaseCount
// //       )
// //         return false;
// //       if (filter.isVip !== undefined && c.isVip !== filter.isVip) return false;
// //       if (filter.hasBalance !== undefined) {
// //         const hasBal = c.totalBalance > 0;
// //         if (hasBal !== filter.hasBalance) return false;
// //       }
// //       if (filter.minDaysInactive !== undefined) {
// //         if (
// //           c.daysSinceLastTxn === null ||
// //           c.daysSinceLastTxn < filter.minDaysInactive
// //         )
// //           return false;
// //       }
// //       if (filter.maxDaysInactive !== undefined) {
// //         if (
// //           c.daysSinceLastTxn === null ||
// //           c.daysSinceLastTxn > filter.maxDaysInactive
// //         )
// //           return false;
// //       }
// //       return true;
// //     });

// //     return this.paginate(
// //       matched,
// //       paging.page,
// //       paging.pageSize,
// //       null,
// //       "Custom filter",
// //     );
// //   }

// //   async getCounts(creator: CreatorContext, locationId?: string) {
// //     this.assertCanView(creator);
// //     const effectiveLocationId = this.resolveLocationScope(creator, locationId);
// //     const raw = await this.fetchCustomerAggregates(
// //       creator.tenantId,
// //       effectiveLocationId,
// //     );
// //     const classified = this.classify(raw);
// //     const topMonth = await this.topSpenders(
// //       creator.tenantId,
// //       effectiveLocationId,
// //       "month",
// //     );
// //     const topLifetime = await this.topSpenders(
// //       creator.tenantId,
// //       effectiveLocationId,
// //       "lifetime",
// //     );

// //     const countOf = (key: SegmentKey) =>
// //       classified.filter((c) => c.segments.includes(key)).length;

// //     return {
// //       totalCustomers: classified.length,
// //       counts: {
// //         inactive_30: countOf("inactive_30"),
// //         inactive_60: countOf("inactive_60"),
// //         inactive_90: countOf("inactive_90"),
// //         vip_inactive: countOf("vip_inactive"),
// //         single_visit: countOf("single_visit"),
// //         new_this_month: countOf("new_this_month"),
// //         birthday_this_month: countOf("birthday_this_month"),
// //         top_spender_month: topMonth.length,
// //         top_spender_lifetime: topLifetime.length,
// //         frequent_visitor: countOf("frequent_visitor"),
// //         dormant_balance: countOf("dormant_balance"),
// //         at_risk: countOf("at_risk"),
// //       },
// //     };
// //   }

// //   private async topSpenders(
// //     tenantId: string,
// //     locationId: string | null,
// //     window: "month" | "lifetime",
// //   ): Promise<ClassifiedCustomer[]> {
// //     const where: string[] = [
// //       "c.tenant_id = :tenantId",
// //       "c.deleted_at IS NULL",
// //       "wt.type IN ('recharge', 'reissue_fee')",
// //       "wt.is_reversed = 0",
// //     ];
// //     const replacements: Record<string, unknown> = { tenantId };
// //     if (window === "month") {
// //       where.push("wt.created_at >= :monthStart");
// //       replacements.monthStart = new Date(
// //         new Date().getFullYear(),
// //         new Date().getMonth(),
// //         1,
// //       );
// //     }
// //     if (locationId) {
// //       where.push("c.location_id = :locationId");
// //       replacements.locationId = locationId;
// //     }

// //     const rows = await sequelize.query<{
// //       customerId: string;
// //       name: string;
// //       phone: string;
// //       isVip: 0 | 1;
// //       locationId: string;
// //       totalSpend: string;
// //       purchaseCount: string | number;
// //     }>(
// //       `
// //       SELECT
// //         c.id AS customerId, c.name AS name, c.phone AS phone,
// //         c.is_vip AS isVip, c.location_id AS locationId,
// //         SUM(wt.final_amount) AS totalSpend,
// //         COUNT(*) AS purchaseCount
// //       FROM customers c
// //       JOIN cards cd ON cd.customer_id = c.id
// //       JOIN wallet_transactions wt ON wt.card_id = cd.id
// //       WHERE ${where.join(" AND ")}
// //       GROUP BY c.id, c.name, c.phone, c.is_vip, c.location_id
// //       ORDER BY totalSpend DESC
// //       LIMIT 100
// //       `,
// //       { replacements, type: QueryTypes.SELECT },
// //     );

// //     const segmentKey: SegmentKey =
// //       window === "month" ? "top_spender_month" : "top_spender_lifetime";
// //     return rows.map((r) => ({
// //       customerId: r.customerId,
// //       name: r.name,
// //       phone: r.phone,
// //       isVip: !!r.isVip,
// //       locationId: r.locationId,
// //       dob: null,
// //       customerCreatedAt: "",
// //       totalSpend: Number(r.totalSpend) || 0,
// //       purchaseCount: Number(r.purchaseCount) || 0,
// //       totalBalance: 0,
// //       lastTxnAt: null,
// //       daysSinceLastTxn: null,
// //       segments: [segmentKey],
// //     }));
// //   }

// //   private paginate(
// //     matched: ClassifiedCustomer[],
// //     page?: number,
// //     pageSize?: number,
// //     segment?: SegmentKey | null,
// //     labelOverride?: string,
// //   ) {
// //     const p = page && page > 0 ? page : 1;
// //     const ps = pageSize && pageSize > 0 ? pageSize : 25;
// //     const total = matched.length;
// //     const start = (p - 1) * ps;

// //     return {
// //       segment: segment ?? null,
// //       label: labelOverride ?? (segment ? SEGMENT_LABELS[segment] : "Results"),
// //       customers: matched.slice(start, start + ps),
// //       pagination: {
// //         page: p,
// //         pageSize: ps,
// //         total,
// //         totalPages: Math.max(1, Math.ceil(total / ps)),
// //       },
// //     };
// //   }
// // }

// // export default new CustomerSegmentService();

// import { QueryTypes } from "sequelize";
// import sequelize from "../db/models/sequelize";
// import { ForbiddenError, BadRequestError } from "../utils/errors/app.error";

// interface CreatorContext {
//   tenantId: string;
//   role: string;
//   scopeLevel: "platform" | "tenant" | "location";
//   locationIds: string[];
// }

// export type SegmentKey =
//   | "inactive_30"
//   | "inactive_60"
//   | "inactive_90"
//   | "vip_inactive"
//   | "single_visit"
//   | "new_this_month"
//   | "birthday_this_month"
//   | "top_spender_month"
//   | "top_spender_lifetime"
//   | "frequent_visitor"
//   | "dormant_balance"
//   | "at_risk";

// const SEGMENT_LABELS: Record<SegmentKey, string> = {
//   inactive_30: "Inactive 30+ days",
//   inactive_60: "Inactive 60+ days",
//   inactive_90: "Inactive 90+ days",
//   vip_inactive: "VIP but inactive 30+ days",
//   single_visit: "Single-visit customers",
//   new_this_month: "New customers this month",
//   birthday_this_month: "Birthdays this month",
//   top_spender_month: "Top spenders this month",
//   top_spender_lifetime: "Top spenders (lifetime)",
//   frequent_visitor: "Frequent visitors (5+ purchases)",
//   dormant_balance: "Unused balance, inactive 30+ days",
//   at_risk: "At risk (active 90d, quiet last 30d)",
// };

// // Threshold constants - kept in one place so tuning any of these
// // later is a one-line change, not a hunt through the query logic.
// const FREQUENT_VISITOR_MIN_PURCHASES = 5;

// interface FullRow {
//   customerId: string;
//   name: string;
//   phone: string;
//   isVip: 0 | 1;
//   locationId: string;
//   dob: string | null;
//   customerCreatedAt: string;
//   lastTxnAt: string | null;
//   totalSpend: string | null;
//   purchaseCount: string | number;
//   totalBalance: string | null;
// }

// interface ClassifiedCustomer {
//   customerId: string;
//   name: string;
//   phone: string;
//   isVip: boolean;
//   locationId: string;
//   dob: string | null;
//   customerCreatedAt: string;
//   lastTxnAt: string | null;
//   daysSinceLastTxn: number | null;
//   totalSpend: number;
//   purchaseCount: number;
//   totalBalance: number;
//   segments: SegmentKey[];
// }

// // The custom-filter-builder's shape - this is the extensibility
// // point: any future "show me customers where X" need should be
// // expressible here without a new endpoint or a new fixed segment.
// export interface CustomFilter {
//   minSpend?: number;
//   maxSpend?: number;
//   minDaysInactive?: number;
//   maxDaysInactive?: number;
//   minPurchaseCount?: number;
//   maxPurchaseCount?: number;
//   isVip?: boolean;
//   hasBalance?: boolean; // totalBalance > 0
//   locationId?: string;
// }

// class CustomerSegmentService {
//   // The core aggregate query. THREE separate subqueries (transactions,
//   // balance) joined onto the customer row, rather than one flat join -
//   // this avoids a real fan-out bug: joining cards AND wallet_transactions
//   // in a single flat join, then trying to also SUM a per-card field
//   // like balance in that same result, would multiply the balance once
//   // per transaction row. Keeping transaction aggregates and balance
//   // aggregates in their own subqueries (each already grouped down to
//   // one row per customer) sidesteps that entirely.
//   private async fetchCustomerAggregates(
//     tenantId: string,
//     locationId: string | null,
//   ): Promise<FullRow[]> {
//     const where: string[] = ["c.tenant_id = :tenantId", "c.deleted_at IS NULL"];
//     const replacements: Record<string, unknown> = { tenantId };
//     if (locationId) {
//       where.push("c.location_id = :locationId");
//       replacements.locationId = locationId;
//     }

//     return sequelize.query<FullRow>(
//       `
//       SELECT
//         c.id AS customerId,
//         c.name AS name,
//         c.phone AS phone,
//         c.is_vip AS isVip,
//         c.location_id AS locationId,
//         c.dob AS dob,
//         c.created_at AS customerCreatedAt,
//         txn.lastTxnAt AS lastTxnAt,
//         txn.totalSpend AS totalSpend,
//         txn.purchaseCount AS purchaseCount,
//         bal.totalBalance AS totalBalance
//       FROM customers c
//       LEFT JOIN (
//         SELECT
//           cd.customer_id AS customerId,
//           MAX(wt.created_at) AS lastTxnAt,
//           SUM(
//             CASE WHEN wt.type IN ('recharge', 'reissue_fee') AND wt.is_reversed = 0
//             THEN wt.final_amount ELSE 0 END
//           ) AS totalSpend,
//           COUNT(
//             CASE WHEN wt.type IN ('recharge', 'reissue_fee') AND wt.is_reversed = 0
//             THEN 1 END
//           ) AS purchaseCount
//         FROM cards cd
//         JOIN wallet_transactions wt ON wt.card_id = cd.id
//         WHERE cd.customer_id IS NOT NULL
//         GROUP BY cd.customer_id
//       ) txn ON txn.customerId = c.id
//       LEFT JOIN (
//         SELECT customer_id AS customerId, SUM(main_balance + bonus_balance) AS totalBalance
//         FROM cards
//         WHERE customer_id IS NOT NULL
//         GROUP BY customer_id
//       ) bal ON bal.customerId = c.id
//       WHERE ${where.join(" AND ")}
//       `,
//       { replacements, type: QueryTypes.SELECT },
//     );
//   }

//   // Classification over already-aggregated rows (one per customer) -
//   // cheap regardless of how many transactions exist behind them.
//   private classify(rows: FullRow[]): ClassifiedCustomer[] {
//     const now = new Date();
//     const nowMs = now.getTime();
//     const day = 24 * 60 * 60 * 1000;
//     const thisMonth = now.getMonth();
//     const istMonth = new Date(nowMs + 5.5 * 60 * 60 * 1000).getUTCMonth();
//     const thisYear = now.getFullYear();

//     return rows.map((r) => {
//       const lastTxnAt = r.lastTxnAt ? new Date(r.lastTxnAt) : null;
//       const daysSinceLastTxn = lastTxnAt
//         ? Math.floor((nowMs - lastTxnAt.getTime()) / day)
//         : null;
//       const purchaseCount = Number(r.purchaseCount) || 0;
//       const totalSpend = Number(r.totalSpend) || 0;
//       const totalBalance = Number(r.totalBalance) || 0;
//       const isVip = !!r.isVip;
//       const createdAt = new Date(r.customerCreatedAt);

//       const segments: SegmentKey[] = [];
//       const inactive30 = daysSinceLastTxn !== null && daysSinceLastTxn >= 30;
//       const inactive60 = daysSinceLastTxn !== null && daysSinceLastTxn >= 60;
//       const inactive90 = daysSinceLastTxn !== null && daysSinceLastTxn >= 90;
//       const activeWithin90 = daysSinceLastTxn !== null && daysSinceLastTxn < 90;

//       if (inactive30) segments.push("inactive_30");
//       if (inactive60) segments.push("inactive_60");
//       if (inactive90) segments.push("inactive_90");
//       if (isVip && inactive30) segments.push("vip_inactive");
//       if (purchaseCount === 1) segments.push("single_visit");
//       if (
//         createdAt.getMonth() === thisMonth &&
//         createdAt.getFullYear() === thisYear
//       ) {
//         segments.push("new_this_month");
//       }
//       if (r.dob) {
//         // FIXED - was new Date(r.dob).getMonth() compared with the server's
//         // own month. dob is a plain "YYYY-MM-DD" date (no time zone) and the
//         // shop runs on IST, but the server runs on UTC, so for ~5.5 hours at
//         // every month boundary the wrong month matched. Read the month
//         // straight from the string and compare with the month in IST.
//         const dobMonth = Number(String(r.dob).slice(5, 7)) - 1;
//         if (dobMonth === istMonth) segments.push("birthday_this_month");
//       }
//       if (purchaseCount >= FREQUENT_VISITOR_MIN_PURCHASES)
//         segments.push("frequent_visitor");
//       if (totalBalance > 0 && inactive30) segments.push("dormant_balance");
//       // "At risk" = was genuinely active in the last 90 days but has
//       // gone quiet in the last 30 - an early-warning signal distinct
//       // from inactive_30 (which also includes someone who's been gone
//       // 400 days - a very different, less recoverable situation).
//       if (activeWithin90 && inactive30) segments.push("at_risk");

//       return {
//         customerId: r.customerId,
//         name: r.name,
//         phone: r.phone,
//         isVip,
//         locationId: r.locationId,
//         dob: r.dob,
//         customerCreatedAt: r.customerCreatedAt,
//         lastTxnAt: r.lastTxnAt,
//         daysSinceLastTxn,
//         totalSpend,
//         purchaseCount,
//         totalBalance,
//         segments,
//       };
//     });
//   }

//   private resolveLocationScope(
//     creator: CreatorContext,
//     requestedLocationId?: string,
//   ): string | null {
//     if (creator.scopeLevel === "location") {
//       return creator.locationIds[0] ?? "__none__";
//     }
//     return requestedLocationId ?? null;
//   }

//   private assertCanView(creator: CreatorContext) {
//     if (
//       creator.scopeLevel === "location" &&
//       creator.role !== "location_admin"
//     ) {
//       throw new ForbiddenError(
//         "Only branch managers and above can view customer segments",
//       );
//     }
//   }

//   async listSegment(
//     creator: CreatorContext,
//     segment: SegmentKey,
//     filters: { locationId?: string; page?: number; pageSize?: number },
//   ) {
//     this.assertCanView(creator);
//     const effectiveLocationId = this.resolveLocationScope(
//       creator,
//       filters.locationId,
//     );

//     let matched: ClassifiedCustomer[];
//     if (segment === "top_spender_month") {
//       matched = await this.topSpenders(
//         creator.tenantId,
//         effectiveLocationId,
//         "month",
//       );
//     } else if (segment === "top_spender_lifetime") {
//       matched = await this.topSpenders(
//         creator.tenantId,
//         effectiveLocationId,
//         "lifetime",
//       );
//     } else {
//       const raw = await this.fetchCustomerAggregates(
//         creator.tenantId,
//         effectiveLocationId,
//       );
//       matched = this.classify(raw).filter((c) => c.segments.includes(segment));
//       // Birthday list reads best in calendar order (1st, 2nd, ... 31st),
//       // not in whatever order the database returned the rows.
//       if (segment === "birthday_this_month") {
//         const dayOf = (d: string | null) =>
//           Number(String(d ?? "").slice(8, 10)) || 99;
//         matched.sort(
//           (a, b) => dayOf(a.dob) - dayOf(b.dob) || a.name.localeCompare(b.name),
//         );
//       }
//     }

//     return this.paginate(matched, filters.page, filters.pageSize, segment);
//   }

//   // NEW - the extensibility point. Any combination of thresholds
//   // becomes a segment without touching code - a store owner (or an
//   // internal team, via a future UI) can ask "customers who spent
//   // ₹2000-5000, inactive 15-45 days, not VIP, at Branch X" and get an
//   // answer immediately, without engineering having to hardcode a new
//   // fixed segment for it.
//   async listCustom(
//     creator: CreatorContext,
//     filter: CustomFilter,
//     paging: { page?: number; pageSize?: number },
//   ) {
//     this.assertCanView(creator);
//     if (
//       filter.minSpend !== undefined &&
//       filter.maxSpend !== undefined &&
//       filter.minSpend > filter.maxSpend
//     ) {
//       throw new BadRequestError("minSpend cannot be greater than maxSpend");
//     }

//     const effectiveLocationId = this.resolveLocationScope(
//       creator,
//       filter.locationId,
//     );
//     const raw = await this.fetchCustomerAggregates(
//       creator.tenantId,
//       effectiveLocationId,
//     );
//     const classified = this.classify(raw);

//     const matched = classified.filter((c) => {
//       if (filter.minSpend !== undefined && c.totalSpend < filter.minSpend)
//         return false;
//       if (filter.maxSpend !== undefined && c.totalSpend > filter.maxSpend)
//         return false;
//       if (
//         filter.minPurchaseCount !== undefined &&
//         c.purchaseCount < filter.minPurchaseCount
//       )
//         return false;
//       if (
//         filter.maxPurchaseCount !== undefined &&
//         c.purchaseCount > filter.maxPurchaseCount
//       )
//         return false;
//       if (filter.isVip !== undefined && c.isVip !== filter.isVip) return false;
//       if (filter.hasBalance !== undefined) {
//         const hasBal = c.totalBalance > 0;
//         if (hasBal !== filter.hasBalance) return false;
//       }
//       if (filter.minDaysInactive !== undefined) {
//         if (
//           c.daysSinceLastTxn === null ||
//           c.daysSinceLastTxn < filter.minDaysInactive
//         )
//           return false;
//       }
//       if (filter.maxDaysInactive !== undefined) {
//         if (
//           c.daysSinceLastTxn === null ||
//           c.daysSinceLastTxn > filter.maxDaysInactive
//         )
//           return false;
//       }
//       return true;
//     });

//     return this.paginate(
//       matched,
//       paging.page,
//       paging.pageSize,
//       null,
//       "Custom filter",
//     );
//   }

//   async getCounts(creator: CreatorContext, locationId?: string) {
//     this.assertCanView(creator);
//     const effectiveLocationId = this.resolveLocationScope(creator, locationId);
//     const raw = await this.fetchCustomerAggregates(
//       creator.tenantId,
//       effectiveLocationId,
//     );
//     const classified = this.classify(raw);
//     const topMonth = await this.topSpenders(
//       creator.tenantId,
//       effectiveLocationId,
//       "month",
//     );
//     const topLifetime = await this.topSpenders(
//       creator.tenantId,
//       effectiveLocationId,
//       "lifetime",
//     );

//     const countOf = (key: SegmentKey) =>
//       classified.filter((c) => c.segments.includes(key)).length;

//     return {
//       totalCustomers: classified.length,
//       counts: {
//         inactive_30: countOf("inactive_30"),
//         inactive_60: countOf("inactive_60"),
//         inactive_90: countOf("inactive_90"),
//         vip_inactive: countOf("vip_inactive"),
//         single_visit: countOf("single_visit"),
//         new_this_month: countOf("new_this_month"),
//         birthday_this_month: countOf("birthday_this_month"),
//         top_spender_month: topMonth.length,
//         top_spender_lifetime: topLifetime.length,
//         frequent_visitor: countOf("frequent_visitor"),
//         dormant_balance: countOf("dormant_balance"),
//         at_risk: countOf("at_risk"),
//       },
//     };
//   }

//   private async topSpenders(
//     tenantId: string,
//     locationId: string | null,
//     window: "month" | "lifetime",
//   ): Promise<ClassifiedCustomer[]> {
//     const where: string[] = [
//       "c.tenant_id = :tenantId",
//       "c.deleted_at IS NULL",
//       "wt.type IN ('recharge', 'reissue_fee')",
//       "wt.is_reversed = 0",
//     ];
//     const replacements: Record<string, unknown> = { tenantId };
//     if (window === "month") {
//       where.push("wt.created_at >= :monthStart");
//       replacements.monthStart = new Date(
//         new Date().getFullYear(),
//         new Date().getMonth(),
//         1,
//       );
//     }
//     if (locationId) {
//       where.push("c.location_id = :locationId");
//       replacements.locationId = locationId;
//     }

//     const rows = await sequelize.query<{
//       customerId: string;
//       name: string;
//       phone: string;
//       isVip: 0 | 1;
//       locationId: string;
//       dob: string | null;
//       totalSpend: string;
//       purchaseCount: string | number;
//     }>(
//       `
//       SELECT
//         c.id AS customerId, c.name AS name, c.phone AS phone,
//         c.is_vip AS isVip, c.location_id AS locationId, c.dob AS dob,
//         SUM(wt.final_amount) AS totalSpend,
//         COUNT(*) AS purchaseCount
//       FROM customers c
//       JOIN cards cd ON cd.customer_id = c.id
//       JOIN wallet_transactions wt ON wt.card_id = cd.id
//       WHERE ${where.join(" AND ")}
//       GROUP BY c.id, c.name, c.phone, c.is_vip, c.location_id, c.dob
//       ORDER BY totalSpend DESC
//       LIMIT 100
//       `,
//       { replacements, type: QueryTypes.SELECT },
//     );

//     const segmentKey: SegmentKey =
//       window === "month" ? "top_spender_month" : "top_spender_lifetime";
//     return rows.map((r) => ({
//       customerId: r.customerId,
//       name: r.name,
//       phone: r.phone,
//       isVip: !!r.isVip,
//       locationId: r.locationId,
//       dob: r.dob ?? null,
//       customerCreatedAt: "",
//       totalSpend: Number(r.totalSpend) || 0,
//       purchaseCount: Number(r.purchaseCount) || 0,
//       totalBalance: 0,
//       lastTxnAt: null,
//       daysSinceLastTxn: null,
//       segments: [segmentKey],
//     }));
//   }

//   private paginate(
//     matched: ClassifiedCustomer[],
//     page?: number,
//     pageSize?: number,
//     segment?: SegmentKey | null,
//     labelOverride?: string,
//   ) {
//     const p = page && page > 0 ? page : 1;
//     const ps = pageSize && pageSize > 0 ? pageSize : 25;
//     const total = matched.length;
//     const start = (p - 1) * ps;

//     return {
//       segment: segment ?? null,
//       label: labelOverride ?? (segment ? SEGMENT_LABELS[segment] : "Results"),
//       customers: matched.slice(start, start + ps),
//       pagination: {
//         page: p,
//         pageSize: ps,
//         total,
//         totalPages: Math.max(1, Math.ceil(total / ps)),
//       },
//     };
//   }
// }

// export default new CustomerSegmentService();

// import { QueryTypes } from "sequelize";
// import sequelize from "../db/models/sequelize";
// import { ForbiddenError, BadRequestError } from "../utils/errors/app.error";

// interface CreatorContext {
//   tenantId: string;
//   role: string;
//   scopeLevel: "platform" | "tenant" | "location";
//   locationIds: string[];
// }

// export type SegmentKey =
//   | "inactive_30"
//   | "inactive_60"
//   | "inactive_90"
//   | "vip_inactive"
//   | "single_visit"
//   | "new_this_month"
//   | "birthday_this_month"
//   | "top_spender_month"
//   | "top_spender_lifetime"
//   | "frequent_visitor"
//   | "dormant_balance"
//   | "at_risk";

// const SEGMENT_LABELS: Record<SegmentKey, string> = {
//   inactive_30: "Inactive 30+ days",
//   inactive_60: "Inactive 60+ days",
//   inactive_90: "Inactive 90+ days",
//   vip_inactive: "VIP but inactive 30+ days",
//   single_visit: "Single-visit customers",
//   new_this_month: "New customers this month",
//   birthday_this_month: "Birthdays this month",
//   top_spender_month: "Top spenders this month",
//   top_spender_lifetime: "Top spenders (lifetime)",
//   frequent_visitor: "Frequent visitors (5+ purchases)",
//   dormant_balance: "Unused balance, inactive 30+ days",
//   at_risk: "At risk (active 90d, quiet last 30d)",
// };

// // Threshold constants - kept in one place so tuning any of these
// // later is a one-line change, not a hunt through the query logic.
// const FREQUENT_VISITOR_MIN_PURCHASES = 5;

// interface FullRow {
//   customerId: string;
//   name: string;
//   phone: string;
//   isVip: 0 | 1;
//   locationId: string;
//   dob: string | null;
//   customerCreatedAt: string;
//   lastTxnAt: string | null;
//   totalSpend: string | null;
//   purchaseCount: string | number;
//   totalBalance: string | null;
// }

// interface ClassifiedCustomer {
//   customerId: string;
//   name: string;
//   phone: string;
//   isVip: boolean;
//   locationId: string;
//   dob: string | null;
//   customerCreatedAt: string;
//   lastTxnAt: string | null;
//   daysSinceLastTxn: number | null;
//   totalSpend: number;
//   purchaseCount: number;
//   totalBalance: number;
//   segments: SegmentKey[];
// }

// // The custom-filter-builder's shape - this is the extensibility
// // point: any future "show me customers where X" need should be
// // expressible here without a new endpoint or a new fixed segment.
// export interface CustomFilter {
//   minSpend?: number;
//   maxSpend?: number;
//   minDaysInactive?: number;
//   maxDaysInactive?: number;
//   minPurchaseCount?: number;
//   maxPurchaseCount?: number;
//   isVip?: boolean;
//   hasBalance?: boolean; // totalBalance > 0
//   locationId?: string;
// }

// class CustomerSegmentService {
//   // The core aggregate query. THREE separate subqueries (transactions,
//   // balance) joined onto the customer row, rather than one flat join -
//   // this avoids a real fan-out bug: joining cards AND wallet_transactions
//   // in a single flat join, then trying to also SUM a per-card field
//   // like balance in that same result, would multiply the balance once
//   // per transaction row. Keeping transaction aggregates and balance
//   // aggregates in their own subqueries (each already grouped down to
//   // one row per customer) sidesteps that entirely.
//   private async fetchCustomerAggregates(
//     tenantId: string,
//     locationId: string | null,
//   ): Promise<FullRow[]> {
//     const where: string[] = ["c.tenant_id = :tenantId", "c.deleted_at IS NULL"];
//     const replacements: Record<string, unknown> = { tenantId };
//     if (locationId) {
//       where.push("c.location_id = :locationId");
//       replacements.locationId = locationId;
//     }

//     return sequelize.query<FullRow>(
//       `
//       SELECT
//         c.id AS customerId,
//         c.name AS name,
//         c.phone AS phone,
//         c.is_vip AS isVip,
//         c.location_id AS locationId,
//         c.dob AS dob,
//         c.created_at AS customerCreatedAt,
//         txn.lastTxnAt AS lastTxnAt,
//         txn.totalSpend AS totalSpend,
//         txn.purchaseCount AS purchaseCount,
//         bal.totalBalance AS totalBalance
//       FROM customers c
//       LEFT JOIN (
//         SELECT
//           cd.customer_id AS customerId,
//           MAX(wt.created_at) AS lastTxnAt,
//           SUM(
//             CASE WHEN wt.type IN ('recharge', 'reissue_fee') AND wt.is_reversed = 0
//             THEN wt.final_amount ELSE 0 END
//           ) AS totalSpend,
//           COUNT(
//             CASE WHEN wt.type IN ('recharge', 'reissue_fee') AND wt.is_reversed = 0
//             THEN 1 END
//           ) AS purchaseCount
//         FROM cards cd
//         JOIN wallet_transactions wt ON wt.card_id = cd.id
//         WHERE cd.customer_id IS NOT NULL
//         GROUP BY cd.customer_id
//       ) txn ON txn.customerId = c.id
//       LEFT JOIN (
//         SELECT customer_id AS customerId, SUM(main_balance + bonus_balance) AS totalBalance
//         FROM cards
//         WHERE customer_id IS NOT NULL
//         GROUP BY customer_id
//       ) bal ON bal.customerId = c.id
//       WHERE ${where.join(" AND ")}
//       `,
//       { replacements, type: QueryTypes.SELECT },
//     );
//   }

//   // Classification over already-aggregated rows (one per customer) -
//   // cheap regardless of how many transactions exist behind them.
//   private classify(rows: FullRow[]): ClassifiedCustomer[] {
//     const now = new Date();
//     const nowMs = now.getTime();
//     const day = 24 * 60 * 60 * 1000;
//     const thisMonth = now.getMonth();
//     const thisYear = now.getFullYear();

//     return rows.map((r) => {
//       const lastTxnAt = r.lastTxnAt ? new Date(r.lastTxnAt) : null;
//       const daysSinceLastTxn = lastTxnAt
//         ? Math.floor((nowMs - lastTxnAt.getTime()) / day)
//         : null;
//       const purchaseCount = Number(r.purchaseCount) || 0;
//       const totalSpend = Number(r.totalSpend) || 0;
//       const totalBalance = Number(r.totalBalance) || 0;
//       const isVip = !!r.isVip;
//       const createdAt = new Date(r.customerCreatedAt);

//       const segments: SegmentKey[] = [];
//       const inactive30 = daysSinceLastTxn !== null && daysSinceLastTxn >= 30;
//       const inactive60 = daysSinceLastTxn !== null && daysSinceLastTxn >= 60;
//       const inactive90 = daysSinceLastTxn !== null && daysSinceLastTxn >= 90;
//       const activeWithin90 = daysSinceLastTxn !== null && daysSinceLastTxn < 90;

//       if (inactive30) segments.push("inactive_30");
//       if (inactive60) segments.push("inactive_60");
//       if (inactive90) segments.push("inactive_90");
//       if (isVip && inactive30) segments.push("vip_inactive");
//       if (purchaseCount === 1) segments.push("single_visit");
//       if (
//         createdAt.getMonth() === thisMonth &&
//         createdAt.getFullYear() === thisYear
//       ) {
//         segments.push("new_this_month");
//       }
//       if (r.dob) {
//         const dobMonth = new Date(r.dob).getMonth();
//         if (dobMonth === thisMonth) segments.push("birthday_this_month");
//       }
//       if (purchaseCount >= FREQUENT_VISITOR_MIN_PURCHASES)
//         segments.push("frequent_visitor");
//       if (totalBalance > 0 && inactive30) segments.push("dormant_balance");
//       // "At risk" = was genuinely active in the last 90 days but has
//       // gone quiet in the last 30 - an early-warning signal distinct
//       // from inactive_30 (which also includes someone who's been gone
//       // 400 days - a very different, less recoverable situation).
//       if (activeWithin90 && inactive30) segments.push("at_risk");

//       return {
//         customerId: r.customerId,
//         name: r.name,
//         phone: r.phone,
//         isVip,
//         locationId: r.locationId,
//         dob: r.dob,
//         customerCreatedAt: r.customerCreatedAt,
//         lastTxnAt: r.lastTxnAt,
//         daysSinceLastTxn,
//         totalSpend,
//         purchaseCount,
//         totalBalance,
//         segments,
//       };
//     });
//   }

//   private resolveLocationScope(
//     creator: CreatorContext,
//     requestedLocationId?: string,
//   ): string | null {
//     if (creator.scopeLevel === "location") {
//       return creator.locationIds[0] ?? "__none__";
//     }
//     return requestedLocationId ?? null;
//   }

//   private assertCanView(creator: CreatorContext) {
//     if (
//       creator.scopeLevel === "location" &&
//       creator.role !== "location_admin"
//     ) {
//       throw new ForbiddenError(
//         "Only branch managers and above can view customer segments",
//       );
//     }
//   }

//   async listSegment(
//     creator: CreatorContext,
//     segment: SegmentKey,
//     filters: { locationId?: string; page?: number; pageSize?: number },
//   ) {
//     this.assertCanView(creator);
//     const effectiveLocationId = this.resolveLocationScope(
//       creator,
//       filters.locationId,
//     );

//     let matched: ClassifiedCustomer[];
//     if (segment === "top_spender_month") {
//       matched = await this.topSpenders(
//         creator.tenantId,
//         effectiveLocationId,
//         "month",
//       );
//     } else if (segment === "top_spender_lifetime") {
//       matched = await this.topSpenders(
//         creator.tenantId,
//         effectiveLocationId,
//         "lifetime",
//       );
//     } else {
//       const raw = await this.fetchCustomerAggregates(
//         creator.tenantId,
//         effectiveLocationId,
//       );
//       matched = this.classify(raw).filter((c) => c.segments.includes(segment));
//     }

//     return this.paginate(matched, filters.page, filters.pageSize, segment);
//   }

//   // NEW - the extensibility point. Any combination of thresholds
//   // becomes a segment without touching code - a store owner (or an
//   // internal team, via a future UI) can ask "customers who spent
//   // ₹2000-5000, inactive 15-45 days, not VIP, at Branch X" and get an
//   // answer immediately, without engineering having to hardcode a new
//   // fixed segment for it.
//   async listCustom(
//     creator: CreatorContext,
//     filter: CustomFilter,
//     paging: { page?: number; pageSize?: number },
//   ) {
//     this.assertCanView(creator);
//     if (
//       filter.minSpend !== undefined &&
//       filter.maxSpend !== undefined &&
//       filter.minSpend > filter.maxSpend
//     ) {
//       throw new BadRequestError("minSpend cannot be greater than maxSpend");
//     }

//     const effectiveLocationId = this.resolveLocationScope(
//       creator,
//       filter.locationId,
//     );
//     const raw = await this.fetchCustomerAggregates(
//       creator.tenantId,
//       effectiveLocationId,
//     );
//     const classified = this.classify(raw);

//     const matched = classified.filter((c) => {
//       if (filter.minSpend !== undefined && c.totalSpend < filter.minSpend)
//         return false;
//       if (filter.maxSpend !== undefined && c.totalSpend > filter.maxSpend)
//         return false;
//       if (
//         filter.minPurchaseCount !== undefined &&
//         c.purchaseCount < filter.minPurchaseCount
//       )
//         return false;
//       if (
//         filter.maxPurchaseCount !== undefined &&
//         c.purchaseCount > filter.maxPurchaseCount
//       )
//         return false;
//       if (filter.isVip !== undefined && c.isVip !== filter.isVip) return false;
//       if (filter.hasBalance !== undefined) {
//         const hasBal = c.totalBalance > 0;
//         if (hasBal !== filter.hasBalance) return false;
//       }
//       if (filter.minDaysInactive !== undefined) {
//         if (
//           c.daysSinceLastTxn === null ||
//           c.daysSinceLastTxn < filter.minDaysInactive
//         )
//           return false;
//       }
//       if (filter.maxDaysInactive !== undefined) {
//         if (
//           c.daysSinceLastTxn === null ||
//           c.daysSinceLastTxn > filter.maxDaysInactive
//         )
//           return false;
//       }
//       return true;
//     });

//     return this.paginate(
//       matched,
//       paging.page,
//       paging.pageSize,
//       null,
//       "Custom filter",
//     );
//   }

//   async getCounts(creator: CreatorContext, locationId?: string) {
//     this.assertCanView(creator);
//     const effectiveLocationId = this.resolveLocationScope(creator, locationId);
//     const raw = await this.fetchCustomerAggregates(
//       creator.tenantId,
//       effectiveLocationId,
//     );
//     const classified = this.classify(raw);
//     const topMonth = await this.topSpenders(
//       creator.tenantId,
//       effectiveLocationId,
//       "month",
//     );
//     const topLifetime = await this.topSpenders(
//       creator.tenantId,
//       effectiveLocationId,
//       "lifetime",
//     );

//     const countOf = (key: SegmentKey) =>
//       classified.filter((c) => c.segments.includes(key)).length;

//     return {
//       totalCustomers: classified.length,
//       counts: {
//         inactive_30: countOf("inactive_30"),
//         inactive_60: countOf("inactive_60"),
//         inactive_90: countOf("inactive_90"),
//         vip_inactive: countOf("vip_inactive"),
//         single_visit: countOf("single_visit"),
//         new_this_month: countOf("new_this_month"),
//         birthday_this_month: countOf("birthday_this_month"),
//         top_spender_month: topMonth.length,
//         top_spender_lifetime: topLifetime.length,
//         frequent_visitor: countOf("frequent_visitor"),
//         dormant_balance: countOf("dormant_balance"),
//         at_risk: countOf("at_risk"),
//       },
//     };
//   }

//   private async topSpenders(
//     tenantId: string,
//     locationId: string | null,
//     window: "month" | "lifetime",
//   ): Promise<ClassifiedCustomer[]> {
//     const where: string[] = [
//       "c.tenant_id = :tenantId",
//       "c.deleted_at IS NULL",
//       "wt.type IN ('recharge', 'reissue_fee')",
//       "wt.is_reversed = 0",
//     ];
//     const replacements: Record<string, unknown> = { tenantId };
//     if (window === "month") {
//       where.push("wt.created_at >= :monthStart");
//       replacements.monthStart = new Date(
//         new Date().getFullYear(),
//         new Date().getMonth(),
//         1,
//       );
//     }
//     if (locationId) {
//       where.push("c.location_id = :locationId");
//       replacements.locationId = locationId;
//     }

//     const rows = await sequelize.query<{
//       customerId: string;
//       name: string;
//       phone: string;
//       isVip: 0 | 1;
//       locationId: string;
//       totalSpend: string;
//       purchaseCount: string | number;
//     }>(
//       `
//       SELECT
//         c.id AS customerId, c.name AS name, c.phone AS phone,
//         c.is_vip AS isVip, c.location_id AS locationId,
//         SUM(wt.final_amount) AS totalSpend,
//         COUNT(*) AS purchaseCount
//       FROM customers c
//       JOIN cards cd ON cd.customer_id = c.id
//       JOIN wallet_transactions wt ON wt.card_id = cd.id
//       WHERE ${where.join(" AND ")}
//       GROUP BY c.id, c.name, c.phone, c.is_vip, c.location_id
//       ORDER BY totalSpend DESC
//       LIMIT 100
//       `,
//       { replacements, type: QueryTypes.SELECT },
//     );

//     const segmentKey: SegmentKey =
//       window === "month" ? "top_spender_month" : "top_spender_lifetime";
//     return rows.map((r) => ({
//       customerId: r.customerId,
//       name: r.name,
//       phone: r.phone,
//       isVip: !!r.isVip,
//       locationId: r.locationId,
//       dob: null,
//       customerCreatedAt: "",
//       totalSpend: Number(r.totalSpend) || 0,
//       purchaseCount: Number(r.purchaseCount) || 0,
//       totalBalance: 0,
//       lastTxnAt: null,
//       daysSinceLastTxn: null,
//       segments: [segmentKey],
//     }));
//   }

//   private paginate(
//     matched: ClassifiedCustomer[],
//     page?: number,
//     pageSize?: number,
//     segment?: SegmentKey | null,
//     labelOverride?: string,
//   ) {
//     const p = page && page > 0 ? page : 1;
//     const ps = pageSize && pageSize > 0 ? pageSize : 25;
//     const total = matched.length;
//     const start = (p - 1) * ps;

//     return {
//       segment: segment ?? null,
//       label: labelOverride ?? (segment ? SEGMENT_LABELS[segment] : "Results"),
//       customers: matched.slice(start, start + ps),
//       pagination: {
//         page: p,
//         pageSize: ps,
//         total,
//         totalPages: Math.max(1, Math.ceil(total / ps)),
//       },
//     };
//   }
// }

// export default new CustomerSegmentService();

import { isBranchScopedAdmin } from "../constants/roles.registry";
import { QueryTypes } from "sequelize";
import sequelize from "../db/models/sequelize";
import { ForbiddenError, BadRequestError } from "../utils/errors/app.error";

interface CreatorContext {
  tenantId: string;
  role: string;
  scopeLevel: "platform" | "tenant" | "location";
  locationIds: string[];
}

export type SegmentKey =
  | "inactive_30"
  | "inactive_60"
  | "inactive_90"
  | "vip_inactive"
  | "single_visit"
  | "new_this_month"
  | "birthday_this_month"
  | "top_spender_month"
  | "top_spender_lifetime"
  | "frequent_visitor"
  | "dormant_balance"
  | "at_risk";

const SEGMENT_LABELS: Record<SegmentKey, string> = {
  inactive_30: "Inactive 30+ days",
  inactive_60: "Inactive 60+ days",
  inactive_90: "Inactive 90+ days",
  vip_inactive: "VIP but inactive 30+ days",
  single_visit: "Single-visit customers",
  new_this_month: "New customers this month",
  birthday_this_month: "Birthdays this month",
  top_spender_month: "Top spenders this month",
  top_spender_lifetime: "Top spenders (lifetime)",
  frequent_visitor: "Frequent visitors (5+ purchases)",
  dormant_balance: "Unused balance, inactive 30+ days",
  at_risk: "At risk (active 90d, quiet last 30d)",
};

// Threshold constants - kept in one place so tuning any of these
// later is a one-line change, not a hunt through the query logic.
const FREQUENT_VISITOR_MIN_PURCHASES = 5;

interface FullRow {
  customerId: string;
  name: string;
  phone: string;
  isVip: 0 | 1;
  locationId: string;
  dob: string | null;
  customerCreatedAt: string;
  lastTxnAt: string | null;
  totalSpend: string | null;
  purchaseCount: string | number;
  totalBalance: string | null;
}

interface ClassifiedCustomer {
  customerId: string;
  name: string;
  phone: string;
  isVip: boolean;
  locationId: string;
  dob: string | null;
  customerCreatedAt: string;
  lastTxnAt: string | null;
  daysSinceLastTxn: number | null;
  totalSpend: number;
  purchaseCount: number;
  totalBalance: number;
  segments: SegmentKey[];
}

// The custom-filter-builder's shape - this is the extensibility
// point: any future "show me customers where X" need should be
// expressible here without a new endpoint or a new fixed segment.
export interface CustomFilter {
  minSpend?: number;
  maxSpend?: number;
  minDaysInactive?: number;
  maxDaysInactive?: number;
  minPurchaseCount?: number;
  maxPurchaseCount?: number;
  isVip?: boolean;
  hasBalance?: boolean; // totalBalance > 0
  locationId?: string;
}

class CustomerSegmentService {
  // The core aggregate query. THREE separate subqueries (transactions,
  // balance) joined onto the customer row, rather than one flat join -
  // this avoids a real fan-out bug: joining cards AND wallet_transactions
  // in a single flat join, then trying to also SUM a per-card field
  // like balance in that same result, would multiply the balance once
  // per transaction row. Keeping transaction aggregates and balance
  // aggregates in their own subqueries (each already grouped down to
  // one row per customer) sidesteps that entirely.
  private async fetchCustomerAggregates(
    tenantId: string,
    locationId: string | null,
  ): Promise<FullRow[]> {
    const where: string[] = [
      "c.tenant_id = :tenantId",
      "c.deleted_at IS NULL",
      "c.is_system_account = 0", // Walk-in Sales accounts are not real customers
    ];
    const replacements: Record<string, unknown> = { tenantId };
    if (locationId) {
      where.push("c.location_id = :locationId");
      replacements.locationId = locationId;
    }

    return sequelize.query<FullRow>(
      `
      SELECT
        c.id AS customerId,
        c.name AS name,
        c.phone AS phone,
        c.is_vip AS isVip,
        c.location_id AS locationId,
        c.dob AS dob,
        c.created_at AS customerCreatedAt,
        txn.lastTxnAt AS lastTxnAt,
        txn.totalSpend AS totalSpend,
        txn.purchaseCount AS purchaseCount,
        bal.totalBalance AS totalBalance
      FROM customers c
      LEFT JOIN (
        SELECT
          cd.customer_id AS customerId,
          MAX(wt.created_at) AS lastTxnAt,
          SUM(
            CASE WHEN wt.type IN ('recharge', 'reissue_fee') AND wt.is_reversed = 0
            THEN wt.final_amount ELSE 0 END
          ) AS totalSpend,
          COUNT(
            CASE WHEN wt.type IN ('recharge', 'reissue_fee') AND wt.is_reversed = 0
            THEN 1 END
          ) AS purchaseCount
        FROM cards cd
        JOIN wallet_transactions wt ON wt.card_id = cd.id
        WHERE cd.customer_id IS NOT NULL
        GROUP BY cd.customer_id
      ) txn ON txn.customerId = c.id
      LEFT JOIN (
        SELECT customer_id AS customerId, SUM(main_balance + bonus_balance) AS totalBalance
        FROM cards
        WHERE customer_id IS NOT NULL
        GROUP BY customer_id
      ) bal ON bal.customerId = c.id
      WHERE ${where.join(" AND ")}
      `,
      { replacements, type: QueryTypes.SELECT },
    );
  }

  // Classification over already-aggregated rows (one per customer) -
  // cheap regardless of how many transactions exist behind them.
  private classify(rows: FullRow[]): ClassifiedCustomer[] {
    const now = new Date();
    const nowMs = now.getTime();
    const day = 24 * 60 * 60 * 1000;
    const thisMonth = now.getMonth();
    const istMonth = new Date(nowMs + 5.5 * 60 * 60 * 1000).getUTCMonth();
    const thisYear = now.getFullYear();

    return rows.map((r) => {
      const lastTxnAt = r.lastTxnAt ? new Date(r.lastTxnAt) : null;
      const daysSinceLastTxn = lastTxnAt
        ? Math.floor((nowMs - lastTxnAt.getTime()) / day)
        : null;
      const purchaseCount = Number(r.purchaseCount) || 0;
      const totalSpend = Number(r.totalSpend) || 0;
      const totalBalance = Number(r.totalBalance) || 0;
      const isVip = !!r.isVip;
      const createdAt = new Date(r.customerCreatedAt);

      const segments: SegmentKey[] = [];
      const inactive30 = daysSinceLastTxn !== null && daysSinceLastTxn >= 30;
      const inactive60 = daysSinceLastTxn !== null && daysSinceLastTxn >= 60;
      const inactive90 = daysSinceLastTxn !== null && daysSinceLastTxn >= 90;
      const activeWithin90 = daysSinceLastTxn !== null && daysSinceLastTxn < 90;

      if (inactive30) segments.push("inactive_30");
      if (inactive60) segments.push("inactive_60");
      if (inactive90) segments.push("inactive_90");
      if (isVip && inactive30) segments.push("vip_inactive");
      if (purchaseCount === 1) segments.push("single_visit");
      if (
        createdAt.getMonth() === thisMonth &&
        createdAt.getFullYear() === thisYear
      ) {
        segments.push("new_this_month");
      }
      if (r.dob) {
        // FIXED - was new Date(r.dob).getMonth() compared with the server's
        // own month. dob is a plain "YYYY-MM-DD" date (no time zone) and the
        // shop runs on IST, but the server runs on UTC, so for ~5.5 hours at
        // every month boundary the wrong month matched. Read the month
        // straight from the string and compare with the month in IST.
        const dobMonth = Number(String(r.dob).slice(5, 7)) - 1;
        if (dobMonth === istMonth) segments.push("birthday_this_month");
      }
      if (purchaseCount >= FREQUENT_VISITOR_MIN_PURCHASES)
        segments.push("frequent_visitor");
      if (totalBalance > 0 && inactive30) segments.push("dormant_balance");
      // "At risk" = was genuinely active in the last 90 days but has
      // gone quiet in the last 30 - an early-warning signal distinct
      // from inactive_30 (which also includes someone who's been gone
      // 400 days - a very different, less recoverable situation).
      if (activeWithin90 && inactive30) segments.push("at_risk");

      return {
        customerId: r.customerId,
        name: r.name,
        phone: r.phone,
        isVip,
        locationId: r.locationId,
        dob: r.dob,
        customerCreatedAt: r.customerCreatedAt,
        lastTxnAt: r.lastTxnAt,
        daysSinceLastTxn,
        totalSpend,
        purchaseCount,
        totalBalance,
        segments,
      };
    });
  }

  private resolveLocationScope(
    creator: CreatorContext,
    requestedLocationId?: string,
  ): string | null {
    if (creator.scopeLevel === "location") {
      return creator.locationIds[0] ?? "__none__";
    }
    return requestedLocationId ?? null;
  }

  private assertCanView(creator: CreatorContext) {
    if (
      creator.scopeLevel === "location" &&
      !isBranchScopedAdmin(creator.role)
    ) {
      throw new ForbiddenError(
        "Only branch managers and above can view customer segments",
      );
    }
  }

  async listSegment(
    creator: CreatorContext,
    segment: SegmentKey,
    filters: { locationId?: string; page?: number; pageSize?: number },
  ) {
    this.assertCanView(creator);
    const effectiveLocationId = this.resolveLocationScope(
      creator,
      filters.locationId,
    );

    let matched: ClassifiedCustomer[];
    if (segment === "top_spender_month") {
      matched = await this.topSpenders(
        creator.tenantId,
        effectiveLocationId,
        "month",
      );
    } else if (segment === "top_spender_lifetime") {
      matched = await this.topSpenders(
        creator.tenantId,
        effectiveLocationId,
        "lifetime",
      );
    } else {
      const raw = await this.fetchCustomerAggregates(
        creator.tenantId,
        effectiveLocationId,
      );
      matched = this.classify(raw).filter((c) => c.segments.includes(segment));
      // Birthday list reads best in calendar order (1st, 2nd, ... 31st),
      // not in whatever order the database returned the rows.
      if (segment === "birthday_this_month") {
        const dayOf = (d: string | null) =>
          Number(String(d ?? "").slice(8, 10)) || 99;
        matched.sort(
          (a, b) => dayOf(a.dob) - dayOf(b.dob) || a.name.localeCompare(b.name),
        );
      }
    }

    return this.paginate(matched, filters.page, filters.pageSize, segment);
  }

  // NEW - the extensibility point. Any combination of thresholds
  // becomes a segment without touching code - a store owner (or an
  // internal team, via a future UI) can ask "customers who spent
  // ₹2000-5000, inactive 15-45 days, not VIP, at Branch X" and get an
  // answer immediately, without engineering having to hardcode a new
  // fixed segment for it.
  async listCustom(
    creator: CreatorContext,
    filter: CustomFilter,
    paging: { page?: number; pageSize?: number },
  ) {
    this.assertCanView(creator);
    if (
      filter.minSpend !== undefined &&
      filter.maxSpend !== undefined &&
      filter.minSpend > filter.maxSpend
    ) {
      throw new BadRequestError("minSpend cannot be greater than maxSpend");
    }

    const effectiveLocationId = this.resolveLocationScope(
      creator,
      filter.locationId,
    );
    const raw = await this.fetchCustomerAggregates(
      creator.tenantId,
      effectiveLocationId,
    );
    const classified = this.classify(raw);

    const matched = classified.filter((c) => {
      if (filter.minSpend !== undefined && c.totalSpend < filter.minSpend)
        return false;
      if (filter.maxSpend !== undefined && c.totalSpend > filter.maxSpend)
        return false;
      if (
        filter.minPurchaseCount !== undefined &&
        c.purchaseCount < filter.minPurchaseCount
      )
        return false;
      if (
        filter.maxPurchaseCount !== undefined &&
        c.purchaseCount > filter.maxPurchaseCount
      )
        return false;
      if (filter.isVip !== undefined && c.isVip !== filter.isVip) return false;
      if (filter.hasBalance !== undefined) {
        const hasBal = c.totalBalance > 0;
        if (hasBal !== filter.hasBalance) return false;
      }
      if (filter.minDaysInactive !== undefined) {
        if (
          c.daysSinceLastTxn === null ||
          c.daysSinceLastTxn < filter.minDaysInactive
        )
          return false;
      }
      if (filter.maxDaysInactive !== undefined) {
        if (
          c.daysSinceLastTxn === null ||
          c.daysSinceLastTxn > filter.maxDaysInactive
        )
          return false;
      }
      return true;
    });

    return this.paginate(
      matched,
      paging.page,
      paging.pageSize,
      null,
      "Custom filter",
    );
  }

  async getCounts(creator: CreatorContext, locationId?: string) {
    this.assertCanView(creator);
    const effectiveLocationId = this.resolveLocationScope(creator, locationId);
    const raw = await this.fetchCustomerAggregates(
      creator.tenantId,
      effectiveLocationId,
    );
    const classified = this.classify(raw);
    const topMonth = await this.topSpenders(
      creator.tenantId,
      effectiveLocationId,
      "month",
    );
    const topLifetime = await this.topSpenders(
      creator.tenantId,
      effectiveLocationId,
      "lifetime",
    );

    const countOf = (key: SegmentKey) =>
      classified.filter((c) => c.segments.includes(key)).length;

    return {
      totalCustomers: classified.length,
      counts: {
        inactive_30: countOf("inactive_30"),
        inactive_60: countOf("inactive_60"),
        inactive_90: countOf("inactive_90"),
        vip_inactive: countOf("vip_inactive"),
        single_visit: countOf("single_visit"),
        new_this_month: countOf("new_this_month"),
        birthday_this_month: countOf("birthday_this_month"),
        top_spender_month: topMonth.length,
        top_spender_lifetime: topLifetime.length,
        frequent_visitor: countOf("frequent_visitor"),
        dormant_balance: countOf("dormant_balance"),
        at_risk: countOf("at_risk"),
      },
    };
  }

  private async topSpenders(
    tenantId: string,
    locationId: string | null,
    window: "month" | "lifetime",
  ): Promise<ClassifiedCustomer[]> {
    const where: string[] = [
      "c.tenant_id = :tenantId",
      "c.deleted_at IS NULL",
      "c.is_system_account = 0",
      "wt.type IN ('recharge', 'reissue_fee')",
      "wt.is_reversed = 0",
    ];
    const replacements: Record<string, unknown> = { tenantId };
    if (window === "month") {
      where.push("wt.created_at >= :monthStart");
      replacements.monthStart = new Date(
        new Date().getFullYear(),
        new Date().getMonth(),
        1,
      );
    }
    if (locationId) {
      where.push("c.location_id = :locationId");
      replacements.locationId = locationId;
    }

    const rows = await sequelize.query<{
      customerId: string;
      name: string;
      phone: string;
      isVip: 0 | 1;
      locationId: string;
      dob: string | null;
      totalSpend: string;
      purchaseCount: string | number;
    }>(
      `
      SELECT
        c.id AS customerId, c.name AS name, c.phone AS phone,
        c.is_vip AS isVip, c.location_id AS locationId, c.dob AS dob,
        SUM(wt.final_amount) AS totalSpend,
        COUNT(*) AS purchaseCount
      FROM customers c
      JOIN cards cd ON cd.customer_id = c.id
      JOIN wallet_transactions wt ON wt.card_id = cd.id
      WHERE ${where.join(" AND ")}
      GROUP BY c.id, c.name, c.phone, c.is_vip, c.location_id, c.dob
      ORDER BY totalSpend DESC
      LIMIT 100
      `,
      { replacements, type: QueryTypes.SELECT },
    );

    const segmentKey: SegmentKey =
      window === "month" ? "top_spender_month" : "top_spender_lifetime";
    return rows.map((r) => ({
      customerId: r.customerId,
      name: r.name,
      phone: r.phone,
      isVip: !!r.isVip,
      locationId: r.locationId,
      dob: r.dob ?? null,
      customerCreatedAt: "",
      totalSpend: Number(r.totalSpend) || 0,
      purchaseCount: Number(r.purchaseCount) || 0,
      totalBalance: 0,
      lastTxnAt: null,
      daysSinceLastTxn: null,
      segments: [segmentKey],
    }));
  }

  private paginate(
    matched: ClassifiedCustomer[],
    page?: number,
    pageSize?: number,
    segment?: SegmentKey | null,
    labelOverride?: string,
  ) {
    const p = page && page > 0 ? page : 1;
    const ps = pageSize && pageSize > 0 ? pageSize : 25;
    const total = matched.length;
    const start = (p - 1) * ps;

    return {
      segment: segment ?? null,
      label: labelOverride ?? (segment ? SEGMENT_LABELS[segment] : "Results"),
      customers: matched.slice(start, start + ps),
      pagination: {
        page: p,
        pageSize: ps,
        total,
        totalPages: Math.max(1, Math.ceil(total / ps)),
      },
    };
  }
}

export default new CustomerSegmentService();
