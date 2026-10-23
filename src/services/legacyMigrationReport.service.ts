// services/legacyMigrationReport.service.ts
//
// Read-only report of every legacy claim (who migrated what, how it was
// verified, who approved it) plus the risk flags. Separate from the old
// migration_credit report, which is left untouched.
//
// Upgraded: each row now carries the customer's name and a masked phone,
// the size of its migration group (a customer with 3 old cards = 3 rows
// sharing one group), and an explicit "reversed" marker. Reversed
// (voided) claims are never counted in the summary, and the table can be
// filtered by status / needs-review / free-text search.
import { Op, WhereOptions } from "sequelize";
import LegacyMigrationClaim from "../db/models/legacyMigrationClaim";
import Customer from "../db/models/customer";
import User from "../db/models/user";

interface Ctx {
  tenantId: string;
  userId: string;
  role: string;
  locationIds: string[];
}

export interface ClaimReportFilters {
  locationId?: string;
  startDate?: string; // YYYY-MM-DD (IST day)
  endDate?: string;
  page?: number;
  pageSize?: number;
  // NEW (all optional - leaving them out gives the old behaviour)
  status?: "active" | "voided" | "all";
  kind?: "verified" | "manual";
  needsReview?: boolean; // manual, self-approved, unused (dormant) or typed id
  search?: string; // customer name / phone digits / old card / cashier / approver
}

const istStart = (d: string) => new Date(`${d}T00:00:00+05:30`);
const istEnd = (d: string) => new Date(`${d}T23:59:59.999+05:30`);
const last4 = (p?: string | null) => {
  const d = String(p ?? "").replace(/\D/g, "");
  return d ? d.slice(-4) : null;
};

class LegacyMigrationReportService {
  async getClaimsReport(ctx: Ctx, f: ClaimReportFilters = {}) {
    const page = f.page && f.page > 0 ? f.page : 1;
    const pageSize =
      f.pageSize && f.pageSize > 0 ? Math.min(f.pageSize, 200) : 25;

    const where: any = { tenantId: ctx.tenantId };
    if (ctx.role !== "tenant_super_admin") {
      where.locationId = { [Op.in]: ctx.locationIds };
    }
    if (
      f.locationId &&
      (ctx.role === "tenant_super_admin" ||
        ctx.locationIds.includes(f.locationId))
    ) {
      where.locationId = f.locationId;
    }
    if (f.startDate || f.endDate) {
      where.claimedAt = {};
      if (f.startDate) where.claimedAt[Op.gte] = istStart(f.startDate);
      if (f.endDate) where.claimedAt[Op.lte] = istEnd(f.endDate);
    }

    const all = await LegacyMigrationClaim.findAll({
      where: where as WhereOptions,
      order: [["claimedAt", "DESC"]],
    });

    const userIds = new Set<string>();
    const customerIds = new Set<string>();
    all.forEach((c) => {
      userIds.add(c.claimedBy);
      if (c.approvedBy) userIds.add(c.approvedBy);
      if (c.customerId) customerIds.add(c.customerId);
    });
    const users = userIds.size
      ? await User.findAll({
          where: { id: { [Op.in]: [...userIds] }, tenantId: ctx.tenantId },
        })
      : [];
    const nameOf = new Map(users.map((u: any) => [u.id, u.name ?? u.username]));

    // Customers can be soft-deleted later; their name should still show here.
    const customers = customerIds.size
      ? await Customer.findAll({
          where: { id: { [Op.in]: [...customerIds] }, tenantId: ctx.tenantId },
          attributes: ["id", "name", "phone"],
          paranoid: false,
        })
      : [];
    const customerOf = new Map(customers.map((c: any) => [c.id, c]));

    // How many old cards were migrated together (one group = one migration).
    const groupSize = new Map<string, number>();
    all.forEach((c) =>
      groupSize.set(c.groupId, (groupSize.get(c.groupId) ?? 0) + 1),
    );

    const rows = all.map((c) => {
      const m = (c.meta ?? {}) as Record<string, any>;
      const cust: any = c.customerId ? customerOf.get(c.customerId) : null;
      return {
        id: c.id,
        claimedAt: c.claimedAt,
        locationId: c.locationId,
        kind: c.kind,
        status: c.status,
        reversed: c.status === "voided",
        oldRfid: c.oldRfid,
        main: Number(c.amountMain),
        bonus: Number(c.amountBonus),
        tickets: c.amountTickets,
        customerId: c.customerId,
        customerName: cust?.name ?? null,
        customerPhoneLast4: last4(cust?.phone),
        cardId: c.cardId,
        groupId: c.groupId,
        groupSize: groupSize.get(c.groupId) ?? 1,
        claimedBy: c.claimedBy,
        claimedByName: nameOf.get(c.claimedBy) ?? null,
        approvedBy: c.approvedBy,
        approvedByName: c.approvedBy
          ? (nameOf.get(c.approvedBy) ?? null)
          : null,
        reason: c.reason,
        noCard: !!m.noCard,
        otpUsed: !!m.otpChallengeId,
        selfWaivedApproval: !!m.selfWaivedApproval,
        phoneState: m.phoneState ?? null,
        dormant: !!m.dormant,
        typedInput: !!m.flags?.typedInput,
        additional: !!m.additional,
        idProofType: m.idProof?.type ?? null,
      };
    });

    // The summary always describes the whole date range (active claims only),
    // whatever the table filters below are, so the tiles do not jump around.
    const active = rows.filter((r) => r.status === "active");
    const sum = (xs: typeof rows, k: "main" | "bonus" | "tickets") =>
      xs.reduce((a, r) => a + r[k], 0);
    const byCashier: Record<
      string,
      { name: string | null; count: number; total: number }
    > = {};
    for (const r of active) {
      const e = (byCashier[r.claimedBy] ??= {
        name: r.claimedByName,
        count: 0,
        total: 0,
      });
      e.count += 1;
      e.total += r.main + r.bonus;
    }

    // ---- table filters (new, optional) ----
    const needsReview = (r: (typeof rows)[number]) =>
      r.kind === "manual" || r.selfWaivedApproval || r.dormant || r.typedInput;
    const q = (f.search ?? "").trim().toLowerCase();
    const qDigits = q.replace(/\D/g, "");
    let shown = rows;
    if (f.status === "active" || f.status === "voided")
      shown = shown.filter((r) => r.status === f.status);
    if (f.kind === "verified" || f.kind === "manual")
      shown = shown.filter((r) => r.kind === f.kind);
    if (f.needsReview) shown = shown.filter(needsReview);
    if (q) {
      shown = shown.filter(
        (r) =>
          (r.customerName ?? "").toLowerCase().includes(q) ||
          (r.oldRfid ?? "").toLowerCase().includes(q) ||
          (r.claimedByName ?? "").toLowerCase().includes(q) ||
          (r.approvedByName ?? "").toLowerCase().includes(q) ||
          (qDigits.length >= 3 &&
            (r.customerPhoneLast4 ?? "").includes(qDigits.slice(-4))),
      );
    }

    const start = (page - 1) * pageSize;
    return {
      summary: {
        claims: active.length,
        main: sum(active, "main"),
        bonus: sum(active, "bonus"),
        tickets: sum(active, "tickets"),
        manual: active.filter((r) => r.kind === "manual").length,
        noCard: active.filter((r) => r.noCard).length,
        selfWaived: active.filter((r) => r.selfWaivedApproval).length,
        typedInput: active.filter((r) => r.typedInput).length,
        dormant: active.filter((r) => r.dormant).length,
        withApproval: active.filter(
          (r) => r.approvedBy && !r.selfWaivedApproval,
        ).length,
        // NEW
        reversed: rows.filter((r) => r.status === "voided").length,
        needsReview: active.filter(needsReview).length,
        byCashier: Object.entries(byCashier).map(([userId, v]) => ({
          userId,
          ...v,
        })),
      },
      claims: shown.slice(start, start + pageSize),
      pagination: { page, pageSize, total: shown.length },
    };
  }
}

export default new LegacyMigrationReportService();
