import { Op, Transaction } from "sequelize";
import sequelize from "../db/models/sequelize";
import CashDrawerBalance from "../db/models/cashDrawerBalance";
import CashDrawerLedger, {
  CashMovementType,
} from "../db/models/cashDrawerLedger";
import CashDrawerDay from "../db/models/cashDrawerDay";
import User from "../db/models/user";
import {
  BadRequestError,
  ForbiddenError,
  //   NotFoundError,
} from "../utils/errors/app.error";

type Account = "main" | "petty";

interface CreatorContext {
  tenantId: string;
  userId: string;
  role: string;
  locationIds: string[];
}

interface ApplyMovementParams {
  tenantId: string;
  locationId: string;
  account: Account;
  amount: number; // signed - positive=inflow, negative=outflow
  movementType: CashMovementType;
  sourceType:
    | "wallet_transaction"
    | "expense"
    | "transfer"
    | "manual"
    | "opening";
  sourceId?: string | null;
  performedBy?: string | null;
  note?: string | null;
  entryDate?: string; // defaults to today
  allowNegative?: boolean;
}

class CashDrawerService {
  // ══════════════════════════════════════════════════════════════
  // THE SINGLE CHOKE POINT. Every cash movement in the ENTIRE app -
  // cash sales, expenses, transfers, manual adjustments, opening
  // seeds - goes through this one function. No other code anywhere
  // is allowed to touch cash_drawer_balances directly. This is what
  // makes the whole system tamper-resistant: there is exactly one
  // door, and it always writes an immutable ledger row alongside
  // updating the balance, inside a locked transaction.
  // ══════════════════════════════════════════════════════════════
  async applyCashMovement(
    params: ApplyMovementParams,
  ): Promise<CashDrawerLedger> {
    const entryDate = params.entryDate ?? new Date().toISOString().slice(0, 10);

    return sequelize.transaction(async (t: Transaction) => {
      // Reject writes into a day that's already been closed and
      // reconciled - a closed day is genuinely frozen history.
      const day = await CashDrawerDay.findOne({
        where: {
          tenantId: params.tenantId,
          locationId: params.locationId,
          drawerDate: entryDate,
        },
        transaction: t,
      });
      if (day && day.status === "closed") {
        throw new BadRequestError(
          `${entryDate} has already been closed and reconciled for this branch - this can't be modified. Contact a super admin if a correction is genuinely needed.`,
        );
      }

      // Row-lock the balance record - this is what makes two
      // simultaneous expenses/transfers safe. FOR UPDATE blocks any
      // other transaction from reading this same row until this one
      // commits or rolls back.
      let balanceRow = await CashDrawerBalance.findOne({
        where: {
          tenantId: params.tenantId,
          locationId: params.locationId,
          account: params.account,
        },
        transaction: t,
        lock: t.LOCK.UPDATE,
      });

      if (!balanceRow) {
        // First-ever movement for this branch+account - genuinely
        // only legitimate for an "opening" seed. Anything else
        // hitting an uninitialized drawer is a real error, not
        // something to silently paper over with a 0 starting point.
        if (params.sourceType !== "opening") {
          throw new BadRequestError(
            "This branch's cash drawer hasn't been set up yet - a super admin needs to set the opening balance first.",
          );
        }
        balanceRow = await CashDrawerBalance.create(
          {
            tenantId: params.tenantId,
            locationId: params.locationId,
            account: params.account,
            currentBalance: "0.00",
          } as any,
          { transaction: t },
        );
      }

      const currentBalance = parseFloat(balanceRow.currentBalance);
      const newBalance = Number((currentBalance + params.amount).toFixed(2));

      if (newBalance < 0 && !params.allowNegative) {
        throw new BadRequestError(
          `This would take the ${params.account === "main" ? "main cash" : "petty cash"} balance negative (currently ₹${currentBalance.toFixed(2)}, this would deduct ₹${Math.abs(params.amount).toFixed(2)}). Not allowed.`,
        );
      }

      await balanceRow.update(
        { currentBalance: newBalance.toFixed(2) },
        { transaction: t },
      );

      return CashDrawerLedger.create(
        {
          tenantId: params.tenantId,
          locationId: params.locationId,
          entryDate,
          account: params.account,
          movementType: params.movementType,
          amount: params.amount.toFixed(2),
          balanceAfter: newBalance.toFixed(2),
          sourceType: params.sourceType,
          sourceId: params.sourceId ?? null,
          performedBy: params.performedBy ?? null,
          note: params.note ?? null,
        } as any,
        { transaction: t },
      );
    });
  }

  // Reverses every still-active ledger entry tied to a given source
  // (an expense being edited/deleted, a wallet transaction being
  // reversed) by inserting offsetting entries - never touches the
  // original rows. Idempotent: if there's nothing to reverse, it's a
  // no-op rather than an error, so callers don't need to check first.
  async reverseMovementsForSource(
    sourceType: "wallet_transaction" | "expense",
    sourceId: string,
    performedBy: string | null,
    note: string,
  ) {
    const entries = await CashDrawerLedger.findAll({
      where: { sourceType, sourceId },
    });
    // Only reverse entries that haven't ALREADY been reversed - sums
    // to zero net effect if this ever runs twice by mistake.
    const netByAccount: Record<string, number> = {};
    for (const e of entries) {
      netByAccount[e.account] =
        (netByAccount[e.account] || 0) + parseFloat(e.amount);
    }
    for (const [account, net] of Object.entries(netByAccount)) {
      if (Math.abs(net) < 0.005) continue; // already net-zero, nothing to reverse
      const sample = entries.find((e) => e.account === account)!;
      const reversalType: CashMovementType =
        sourceType === "wallet_transaction"
          ? "cash_sale_reversal"
          : "expense_reversal";
      await this.applyCashMovement({
        tenantId: sample.tenantId,
        locationId: sample.locationId,
        account: account as Account,
        amount: -net,
        movementType: reversalType,
        sourceType,
        sourceId,
        performedBy,
        note,
        allowNegative: true, // a reversal must always succeed even if it dips the balance below zero - the money genuinely never should have been there
      });
    }
  }

  // ══════════════════════════════════════════════════════════════
  // Called from WalletTransaction's Sequelize hooks (see
  // src/services/cashDrawerHooks.service.ts) - never called directly
  // by any controller. This is what makes cash sales genuinely
  // automatic: every code path that creates a cash recharge/
  // reissue-fee transaction (card creation, top-up, package purchase,
  // reissue) triggers this without that code ever knowing the cash
  // drawer exists.
  // ══════════════════════════════════════════════════════════════
  async recordCashSaleFromTransaction(tx: {
    id: string;
    tenantId: string;
    locationId: string;
    type: string;
    paymentMode: string | null;
    finalAmount: string;
    isReversed: boolean;
    cashierId: string | null;
  }) {
    const isRevenueType = tx.type === "recharge" || tx.type === "reissue_fee";
    if (!isRevenueType || tx.paymentMode !== "CASH" || tx.isReversed) return;

    // Idempotency guard - if this exact transaction already has a
    // cash_sale entry (e.g. a hook somehow firing twice), don't
    // double-count it.
    const already = await CashDrawerLedger.findOne({
      where: {
        sourceType: "wallet_transaction",
        sourceId: tx.id,
        movementType: "cash_sale",
      },
    });
    if (already) return;

    try {
      await this.applyCashMovement({
        tenantId: tx.tenantId,
        locationId: tx.locationId,
        account: "main",
        amount: Number(tx.finalAmount),
        movementType: "cash_sale",
        sourceType: "wallet_transaction",
        sourceId: tx.id,
        performedBy: tx.cashierId,
        note: `Cash ${tx.type}`,
        allowNegative: true, // a sale is always an inflow, this branch is defensive only
      });
    } catch (err) {
      // A cash sale must NEVER be blocked by the drawer system - if
      // the drawer isn't initialized yet for this branch, the sale
      // itself still succeeds; the drawer just won't reflect it
      // until a super admin sets up the opening balance. Logged, not
      // thrown, so this can never break the actual POS transaction.
      console.error("[CashDrawer] Failed to record cash sale:", err);
    }
  }

  async reverseCashSaleForTransaction(
    transactionId: string,
    performedBy: string | null,
  ) {
    try {
      await this.reverseMovementsForSource(
        "wallet_transaction",
        transactionId,
        performedBy,
        "Transaction reversed",
      );
    } catch (err) {
      console.error("[CashDrawer] Failed to reverse cash sale:", err);
    }
  }

  // ══════════════════════════════════════════════════════════════
  // Public API - called from cashDrawer.controller.ts
  // ══════════════════════════════════════════════════════════════

  private assertCanAccess(creator: CreatorContext, locationId: string) {
    if (
      creator.role !== "tenant_super_admin" &&
      !creator.locationIds.includes(locationId)
    ) {
      throw new ForbiddenError(
        "You can only manage your own branch's cash drawer",
      );
    }
  }

  async getBalances(creator: CreatorContext, locationId: string) {
    this.assertCanAccess(creator, locationId);
    const rows = await CashDrawerBalance.findAll({
      where: { tenantId: creator.tenantId, locationId },
    });
    const main = rows.find((r) => r.account === "main");
    const petty = rows.find((r) => r.account === "petty");
    return {
      initialized: rows.length > 0,
      main: main ? Number(main.currentBalance) : 0,
      petty: petty ? Number(petty.currentBalance) : 0,
    };
  }

  // First-time setup for a branch - genuinely a one-time action.
  // Blocked once a balance already exists, since re-running this
  // would silently wipe out real transaction history rather than
  // seed a fresh drawer. A correction after go-live must use
  // manualAdjustment() instead, which is fully audited.
  async initializeDrawer(
    creator: CreatorContext,
    locationId: string,
    openingMain: number,
    openingPetty: number,
  ) {
    if (creator.role !== "tenant_super_admin") {
      throw new ForbiddenError(
        "Only a super admin can set up a branch's cash drawer",
      );
    }
    const existing = await CashDrawerBalance.findOne({
      where: { tenantId: creator.tenantId, locationId },
    });
    if (existing) {
      throw new BadRequestError(
        "This branch's cash drawer is already set up. Use an adjustment entry for corrections instead.",
      );
    }
    if (openingMain < 0 || openingPetty < 0) {
      throw new BadRequestError("Opening amounts can't be negative");
    }

    await this.applyCashMovement({
      tenantId: creator.tenantId,
      locationId,
      account: "main",
      amount: openingMain,
      movementType: "opening_balance",
      sourceType: "opening",
      performedBy: creator.userId,
      note: "Initial drawer setup",
      allowNegative: true,
    });
    await this.applyCashMovement({
      tenantId: creator.tenantId,
      locationId,
      account: "petty",
      amount: openingPetty,
      movementType: "opening_balance",
      sourceType: "opening",
      performedBy: creator.userId,
      note: "Initial drawer setup",
      allowNegative: true,
    });

    return this.getBalances(creator, locationId);
  }

  // Main -> Petty transfer. Two ledger entries, one atomic DB
  // transaction - genuinely can't half-succeed (money leaving main
  // without landing in petty, or vice versa).
  async transferToPetty(
    creator: CreatorContext,
    locationId: string,
    amount: number,
    note?: string,
  ) {
    this.assertCanAccess(creator, locationId);
    if (amount <= 0)
      throw new BadRequestError("Transfer amount must be positive");

    return sequelize.transaction(async () => {
      await this.applyCashMovement({
        tenantId: creator.tenantId,
        locationId,
        account: "main",
        amount: -amount,
        movementType: "transfer_out",
        sourceType: "transfer",
        performedBy: creator.userId,
        note: note || "Transfer to petty cash",
      });
      await this.applyCashMovement({
        tenantId: creator.tenantId,
        locationId,
        account: "petty",
        amount,
        movementType: "transfer_in",
        sourceType: "transfer",
        performedBy: creator.userId,
        note: note || "Transfer from main cash",
        allowNegative: true, // the inflow side never needs the negative guard
      });
      return this.getBalances(creator, locationId);
    });
  }

  // Super-admin-only, always requires a reason - for genuinely rare
  // corrections (e.g. a physical cash count off by a small amount
  // that needs a documented fix outside the normal reconciliation
  // flow).
  async manualAdjustment(
    creator: CreatorContext,
    locationId: string,
    account: Account,
    amount: number,
    reason: string,
  ) {
    if (creator.role !== "tenant_super_admin") {
      throw new ForbiddenError(
        "Only a super admin can make a manual cash adjustment",
      );
    }
    if (!reason || reason.trim().length < 5) {
      throw new BadRequestError(
        "A genuine reason (5+ characters) is required for a manual adjustment",
      );
    }
    await this.applyCashMovement({
      tenantId: creator.tenantId,
      locationId,
      account,
      amount,
      movementType: "manual_adjustment",
      sourceType: "manual",
      performedBy: creator.userId,
      note: reason,
      allowNegative: true,
    });
    return this.getBalances(creator, locationId);
  }

  // ══════════════════════════════════════════════════════════════
  // Daily open/close/reconcile
  // ══════════════════════════════════════════════════════════════

  async getOrOpenToday(creator: CreatorContext, locationId: string) {
    this.assertCanAccess(creator, locationId);
    const today = new Date().toISOString().slice(0, 10);

    let day = await CashDrawerDay.findOne({
      where: { tenantId: creator.tenantId, locationId, drawerDate: today },
    });
    if (day) return day;

    const balances = await this.getBalances(creator, locationId);
    if (!balances.initialized) {
      throw new BadRequestError(
        "This branch's cash drawer hasn't been set up yet - a super admin needs to set the opening balance first.",
      );
    }

    day = await CashDrawerDay.create({
      tenantId: creator.tenantId,
      locationId,
      drawerDate: today,
      // Today's opening = whatever the balance currently is, i.e.
      // yesterday's closing. Genuinely just a snapshot for display -
      // the authoritative number is still the ledger/balance row.
      openingMain: balances.main.toFixed(2),
      openingPetty: balances.petty.toFixed(2),
    } as any);
    return day;
  }

  async closeDay(
    creator: CreatorContext,
    locationId: string,
    countedMain: number,
    countedPetty: number,
    varianceNote?: string,
  ) {
    this.assertCanAccess(creator, locationId);
    const day = await this.getOrOpenToday(creator, locationId);
    if (day.status === "closed") {
      throw new BadRequestError("Today's drawer is already closed");
    }

    const balances = await this.getBalances(creator, locationId);
    const varianceMain = Number((countedMain - balances.main).toFixed(2));
    const variancePetty = Number((countedPetty - balances.petty).toFixed(2));
    const hasVariance =
      Math.abs(varianceMain) >= 0.01 || Math.abs(variancePetty) >= 0.01;

    if (hasVariance && (!varianceNote || varianceNote.trim().length < 5)) {
      throw new BadRequestError(
        `There's a variance (Main: ₹${varianceMain}, Petty: ₹${variancePetty}) - a note explaining it is required before closing.`,
      );
    }

    await day.update({
      status: "closed",
      systemClosingMain: balances.main.toFixed(2),
      systemClosingPetty: balances.petty.toFixed(2),
      countedMain: countedMain.toFixed(2),
      countedPetty: countedPetty.toFixed(2),
      varianceMain: varianceMain.toFixed(2),
      variancePetty: variancePetty.toFixed(2),
      varianceNote: varianceNote || null,
      closedBy: creator.userId,
      closedAt: new Date(),
    });

    return day;
  }

  // ══════════════════════════════════════════════════════════════
  // Reports / listing
  // ══════════════════════════════════════════════════════════════

  async listLedger(
    creator: CreatorContext,
    filters: {
      locationId?: string;
      account?: Account;
      movementType?: CashMovementType;
      startDate?: string;
      endDate?: string;
      page?: number;
      pageSize?: number;
    },
  ) {
    const where: any = { tenantId: creator.tenantId };

    if (creator.role !== "tenant_super_admin") {
      where.locationId = { [Op.in]: creator.locationIds };
    } else if (filters.locationId) {
      where.locationId = filters.locationId;
    }

    if (filters.account) where.account = filters.account;
    if (filters.movementType) where.movementType = filters.movementType;

    const now = new Date();
    const defaultStart = new Date(now.getFullYear(), now.getMonth(), 1)
      .toISOString()
      .slice(0, 10);
    where.entryDate = {
      [Op.between]: [
        filters.startDate || defaultStart,
        filters.endDate || now.toISOString().slice(0, 10),
      ],
    };

    const page = filters.page && filters.page > 0 ? filters.page : 1;
    const pageSize =
      filters.pageSize && filters.pageSize > 0 ? filters.pageSize : 25;

    const { rows, count } = await CashDrawerLedger.findAndCountAll({
      where,
      include: [{ model: User, as: "performer", attributes: ["id", "name"] }],
      order: [["createdAt", "DESC"]],
      limit: pageSize,
      offset: (page - 1) * pageSize,
    });

    return {
      entries: rows,
      pagination: {
        page,
        pageSize,
        total: count,
        totalPages: Math.max(1, Math.ceil(count / pageSize)),
      },
    };
  }

  // Daily-report data - reused both by an API endpoint AND by the
  // EOD email pipeline (see eodEmail.service.ts integration).
  async getDailySummary(tenantId: string, locationId: string, date: string) {
    const entries = await CashDrawerLedger.findAll({
      where: { tenantId, locationId, entryDate: date },
      order: [["createdAt", "ASC"]],
    });

    const sumOf = (type: CashMovementType, account: Account) =>
      entries
        .filter((e) => e.movementType === type && e.account === account)
        .reduce((s, e) => s + parseFloat(e.amount), 0);

    const day = await CashDrawerDay.findOne({
      where: { tenantId, locationId, drawerDate: date },
    });

    return {
      date,
      openingMain: day ? Number(day.openingMain) : null,
      openingPetty: day ? Number(day.openingPetty) : null,
      cashSalesTotal:
        sumOf("cash_sale", "main") + sumOf("cash_sale_reversal", "main"),
      expensesFromMain: Math.abs(
        sumOf("expense", "main") + sumOf("expense_reversal", "main"),
      ),
      expensesFromPetty: Math.abs(
        sumOf("expense", "petty") + sumOf("expense_reversal", "petty"),
      ),
      transferredToPetty: sumOf("transfer_in", "petty"),
      closingMain:
        day?.systemClosingMain != null ? Number(day.systemClosingMain) : null,
      closingPetty:
        day?.systemClosingPetty != null ? Number(day.systemClosingPetty) : null,
      isClosed: day?.status === "closed",
      varianceMain: day?.varianceMain != null ? Number(day.varianceMain) : null,
      variancePetty:
        day?.variancePetty != null ? Number(day.variancePetty) : null,
    };
  }

  // NEW - a proper date-range report, mirroring expenseReport.
  // service.ts's shape (summary + dailyBreakdown) so the frontend
  // feels consistent with every other report in the app. Covers cash
  // sales, expenses (both buckets), transfers and adjustments across
  // the whole range - genuinely different from expenseReport.service.
  // ts, which only ever knew about expenses, never about cash sales
  // or transfers.
  async getRangeReport(
    creator: CreatorContext,
    filters: { locationId?: string; startDate?: string; endDate?: string },
  ) {
    if (
      filters.locationId &&
      creator.role !== "tenant_super_admin" &&
      !creator.locationIds.includes(filters.locationId)
    ) {
      throw new ForbiddenError(
        "You don't have access to this branch's cash drawer",
      );
    }

    const where: any = { tenantId: creator.tenantId };
    if (creator.role !== "tenant_super_admin") {
      where.locationId = { [Op.in]: creator.locationIds };
    } else if (filters.locationId) {
      where.locationId = filters.locationId;
    }

    const now = new Date();
    const defaultStart = new Date(now.getFullYear(), now.getMonth(), 1)
      .toISOString()
      .slice(0, 10);
    const startDate = filters.startDate || defaultStart;
    const endDate = filters.endDate || now.toISOString().slice(0, 10);
    where.entryDate = { [Op.between]: [startDate, endDate] };

    const entries = await CashDrawerLedger.findAll({ where });

    const sumOf = (type: CashMovementType, account: Account) =>
      entries
        .filter((e) => e.movementType === type && e.account === account)
        .reduce((s, e) => s + parseFloat(e.amount), 0);

    const dayWhere: any = {
      tenantId: creator.tenantId,
      drawerDate: { [Op.between]: [startDate, endDate] },
    };
    if (where.locationId) dayWhere.locationId = where.locationId;

    const days = await CashDrawerDay.findAll({
      where: dayWhere,
      order: [["drawerDate", "ASC"]],
    });

    return {
      startDate,
      endDate,
      summary: {
        totalCashSales:
          sumOf("cash_sale", "main") + sumOf("cash_sale_reversal", "main"),
        totalExpensesFromMain: Math.abs(
          sumOf("expense", "main") + sumOf("expense_reversal", "main"),
        ),
        totalExpensesFromPetty: Math.abs(
          sumOf("expense", "petty") + sumOf("expense_reversal", "petty"),
        ),
        totalTransferredToPetty: sumOf("transfer_in", "petty"),
        totalManualAdjustments:
          sumOf("manual_adjustment", "main") +
          sumOf("manual_adjustment", "petty"),
        daysWithVariance: days.filter(
          (d) =>
            (d.varianceMain != null &&
              Math.abs(Number(d.varianceMain)) >= 0.01) ||
            (d.variancePetty != null &&
              Math.abs(Number(d.variancePetty)) >= 0.01),
        ).length,
      },
      dailyBreakdown: days.map((d) => ({
        date: d.drawerDate,
        openingMain: Number(d.openingMain),
        openingPetty: Number(d.openingPetty),
        closingMain:
          d.systemClosingMain != null ? Number(d.systemClosingMain) : null,
        closingPetty:
          d.systemClosingPetty != null ? Number(d.systemClosingPetty) : null,
        countedMain: d.countedMain != null ? Number(d.countedMain) : null,
        countedPetty: d.countedPetty != null ? Number(d.countedPetty) : null,
        varianceMain: d.varianceMain != null ? Number(d.varianceMain) : null,
        variancePetty: d.variancePetty != null ? Number(d.variancePetty) : null,
        status: d.status,
      })),
    };
  }
}

export default new CashDrawerService();
