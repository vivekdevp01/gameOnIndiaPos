// NEW FILE - src/services/orphanSaleReversal.service.ts
//
// For ONE specific mistake: a cash recharge was taken, then the card
// was RESET (balance wiped) before that recharge was reversed. The
// normal Reverse can't work any more - it subtracts the recharge from
// the card's balance, which is already 0 (or belongs to someone else
// by now), so it fails or, worse, would take money from the wrong
// customer.
//
// This marks that sale reversed WITHOUT touching the card at all. The
// existing wallet-transaction hook then reverses the cash-drawer entry
// by itself, exactly like a normal reversal does.
//
// Safe by construction - it only runs when ALL of these are true:
//   - the sale is a recharge, from today, not already reversed
//   - a card-reset log exists for that card AFTER the sale (proof the
//     balance was already wiped by the reset)
//   - the user is allowed at the sale's own branch
// It never changes any card, customer or balance.
import WalletTransaction from "../db/models/walletTransaction";
import CardResetLog from "../db/models/cardResetingLog";
import Card from "../db/models/card";
import Customer from "../db/models/customer";
import User from "../db/models/user";
import sequelize from "../db/models/sequelize";
import { Op } from "sequelize";
import { istStart, istTodayISO } from "../utils/date.util";
import {
  BadRequestError,
  ForbiddenError,
  NotFoundError,
} from "../utils/errors/app.error";

// Marks reversals made through this route, so a later check can add up
// how much of a reset's wiped balance has already been "used" to
// reverse sales (stops one wiped balance being used twice).
const REVERSED_AFTER_RESET_TAG =
  "[Reversed after card reset - card balance untouched]";

interface CreatorContext {
  tenantId: string;
  userId: string;
  role: string;
  locationIds: string[];
}

interface ReverseDTO {
  reason:
    | "wrong_package"
    | "cashier_error"
    | "customer_changed_mind"
    | "duplicate_charge"
    | "other";
  remarks?: string;
}

class OrphanSaleReversalService {
  // Read-only. Powers the "Fix sale" button on the Reset History tab:
  // for ONE reset, lists today's still-unreversed recharges that were
  // taken on that card BEFORE it was reset - i.e. the sales whose
  // balance the reset wiped. Nothing here changes any data.
  async listReversibleSalesForReset(
    creator: CreatorContext,
    resetLogId: string,
  ) {
    const reset = await CardResetLog.findOne({
      where: { id: resetLogId, tenantId: creator.tenantId },
    });
    if (!reset) throw new NotFoundError("Reset record not found");

    const resetLocationId = (reset as any).locationId as string | null;
    if (
      creator.role !== "tenant_super_admin" &&
      resetLocationId &&
      !creator.locationIds.includes(resetLocationId)
    ) {
      throw new ForbiddenError(
        "You can only look at resets from your own branch",
      );
    }

    const resetAt = new Date((reset as any).createdAt);
    const todayStart = istStart(istTodayISO());

    const rows = await WalletTransaction.findAll({
      where: {
        tenantId: creator.tenantId,
        cardId: reset.cardId,
        type: "recharge",
        isReversed: false,
        createdAt: { [Op.gte]: todayStart, [Op.lte]: resetAt },
      },
      order: [["createdAt", "ASC"]],
    });

    // Only sales the reset's wiped balance genuinely covers can be
    // reversed here. If the customer had already spent that balance
    // before the reset, the normal safety rule ("some of that balance
    // has already been spent") still applies - not bypassed.
    const wipedMain = parseFloat((reset as any).mainBalanceAtReset ?? "0");
    const wipedBonus = parseFloat((reset as any).bonusBalanceAtReset ?? "0");
    const alreadyUsed = await WalletTransaction.findAll({
      where: {
        tenantId: creator.tenantId,
        cardId: reset.cardId,
        isReversed: true,
        reversalRemarks: { [Op.like]: `${REVERSED_AFTER_RESET_TAG}%` },
        createdAt: { [Op.gte]: todayStart, [Op.lte]: resetAt },
      },
    });
    let runMain = alreadyUsed.reduce((n, r) => n + parseFloat(r.amountMain), 0);
    let runBonus = alreadyUsed.reduce(
      (n, r) => n + parseFloat(r.amountBonus),
      0,
    );
    const covered: typeof rows = [];
    let skippedSpent = 0;
    for (const r of rows) {
      const m = parseFloat(r.amountMain);
      const b = parseFloat(r.amountBonus);
      if (
        runMain + m <= wipedMain + 0.005 &&
        runBonus + b <= wipedBonus + 0.005
      ) {
        covered.push(r);
        runMain += m;
        runBonus += b;
      } else {
        skippedSpent += 1;
      }
    }

    const prev = await Customer.findOne({
      where: { id: (reset as any).previousCustomerId },
      paranoid: false,
    });
    const cashierIds = [
      ...new Set(covered.map((r) => r.cashierId).filter(Boolean)),
    ] as string[];
    const cashiers = cashierIds.length
      ? await User.findAll({
          where: { id: cashierIds },
          attributes: ["id", "name"],
        })
      : [];
    const cashierName = new Map(cashiers.map((u) => [u.id, u.name]));

    return {
      reset: {
        id: reset.id,
        resetAt,
        previousCustomerName: (prev as any)?.name ?? null,
        previousCustomerPhone: (prev as any)?.phone ?? null,
      },
      skippedSpent,
      sales: covered.map((r) => ({
        id: r.id,
        at: r.createdAt,
        amount: Number(r.finalAmount),
        paymentMode: r.paymentMode,
        cashierName: r.cashierId
          ? (cashierName.get(r.cashierId) ?? null)
          : null,
        receiptNumber: (r as any).receiptNumber ?? null,
      })),
    };
  }

  async reverseSaleAfterReset(
    creator: CreatorContext,
    transactionId: string,
    data: ReverseDTO,
  ) {
    return sequelize.transaction(async (transaction) => {
      const txn = await WalletTransaction.findOne({
        where: { id: transactionId, tenantId: creator.tenantId },
        transaction,
        lock: transaction.LOCK.UPDATE,
      });
      if (!txn) throw new NotFoundError("Transaction not found");

      if (
        creator.role !== "tenant_super_admin" &&
        !creator.locationIds.includes(txn.locationId)
      ) {
        throw new ForbiddenError(
          "You can only reverse a transaction that happened at your own branch",
        );
      }
      if (txn.type !== "recharge") {
        throw new BadRequestError("Only a recharge can be reversed this way");
      }
      if (txn.isReversed) {
        throw new BadRequestError("This transaction has already been reversed");
      }
      if (new Date(txn.createdAt) < istStart(istTodayISO())) {
        throw new BadRequestError(
          "Only today's transactions can be reversed this way - once a day has passed, it's locked.",
        );
      }

      // Proof the card's balance was already wiped by a reset that
      // happened AFTER this sale. Without it, use the normal Reverse.
      const resetAfter = await CardResetLog.findOne({
        where: {
          tenantId: creator.tenantId,
          cardId: txn.cardId,
          createdAt: { [Op.gte]: txn.createdAt },
        },
        order: [["createdAt", "ASC"]],
        transaction,
      });
      if (!resetAfter) {
        throw new BadRequestError(
          "This card hasn't been reset since this sale - use the normal Reverse instead.",
        );
      }

      // The reset must have wiped at least this sale's worth of balance
      // (and not already have been "used up" by other sales reversed
      // this way). Otherwise the customer spent it first, and the normal
      // rule stands - this route must not become a way around it.
      const wipedMain = parseFloat(
        (resetAfter as any).mainBalanceAtReset ?? "0",
      );
      const wipedBonus = parseFloat(
        (resetAfter as any).bonusBalanceAtReset ?? "0",
      );
      const alreadyUsed = await WalletTransaction.findAll({
        where: {
          tenantId: creator.tenantId,
          cardId: txn.cardId,
          isReversed: true,
          reversalRemarks: { [Op.like]: `${REVERSED_AFTER_RESET_TAG}%` },
          createdAt: {
            [Op.gte]: istStart(istTodayISO()),
            [Op.lte]: new Date((resetAfter as any).createdAt),
          },
        },
        transaction,
      });
      const usedMain = alreadyUsed.reduce(
        (n, r) => n + parseFloat(r.amountMain),
        0,
      );
      const usedBonus = alreadyUsed.reduce(
        (n, r) => n + parseFloat(r.amountBonus),
        0,
      );
      if (
        usedMain + parseFloat(txn.amountMain) > wipedMain + 0.005 ||
        usedBonus + parseFloat(txn.amountBonus) > wipedBonus + 0.005
      ) {
        throw new BadRequestError(
          "The card's balance at reset doesn't cover this sale - some of it was already spent before the reset, so it can't be reversed this way.",
        );
      }

      // Read-only: the card is only looked at to copy its CURRENT
      // balances onto the reversal row; it is never updated.
      const card = await Card.findOne({
        where: { id: txn.cardId, tenantId: creator.tenantId },
        paranoid: false,
        transaction,
      });
      if (!card) throw new NotFoundError("Card not found");

      const deltaMain = -parseFloat(txn.amountMain);
      const deltaBonus = -parseFloat(txn.amountBonus);
      const deltaTickets = -(txn.amountTickets ?? 0);

      // Triggers WalletTransaction's afterUpdate hook (isReversed ->
      // true), which reverses the cash-drawer entry on commit - the
      // same path a normal reversal takes.
      txn.set({
        isReversed: true,
        reversedAt: new Date(),
        reversedBy: creator.userId,
        reversalReason: data.reason,
        reversalRemarks:
          `${REVERSED_AFTER_RESET_TAG} ${data.remarks ?? ""}`.trim(),
      } as any);
      await txn.save({ transaction });

      await WalletTransaction.create(
        {
          tenantId: creator.tenantId,
          cardId: txn.cardId,
          locationId: txn.locationId,
          cashierId: creator.userId,
          type: "reversal",
          amountMain: deltaMain.toFixed(2),
          amountBonus: deltaBonus.toFixed(2),
          amountTickets: deltaTickets,
          discountPct: "0.00",
          finalAmount: Math.abs(Number(txn.finalAmount)).toFixed(2),
          paymentMode: null,
          packageId: txn.packageId ?? null,
          referenceId: `reversal-${txn.id}`,
          balanceAfterMain: card.mainBalance,
          balanceAfterBonus: card.bonusBalance,
          balanceAfterTickets: card.ticketBalance,
        } as any,
        { transaction },
      );

      return {
        transactionId: txn.id,
        reversed: true,
        cardBalanceTouched: false,
        amount: Math.abs(Number(txn.finalAmount)),
      };
    });
  }
}

export default new OrphanSaleReversalService();
