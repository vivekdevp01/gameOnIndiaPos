import { Op, Transaction } from "sequelize";
import { randomBytes, randomUUID } from "crypto";
import sequelize from "../db/models/sequelize";
import Card from "../db/models/card";
import Customer from "../db/models/customer";
import Location from "../db/models/location";
import User from "../db/models/user";
import WalletTransaction from "../db/models/walletTransaction";
import CardRefund from "../db/models/cardRefund";
import CardRefundSetting from "../db/models/cardRefundSetting";
import CashDrawerBalance from "../db/models/cashDrawerBalance";
import PaymentSplit from "../db/models/paymentSplit";
import cardRepository from "../repositories/card.repository";
import walletTransactionRepository from "../repositories/wallettrnasaction.repository";
import cashDrawerService from "./cashDrawer.service";
import auditLogService from "./auditLog.service";
import permissionsService from "./permissions.service";
import { istTodayISO, istStart, istEnd } from "../utils/date.util";
import {
  BadRequestError,
  ForbiddenError,
  NotFoundError,
} from "../utils/errors/app.error";

/**
 * Card balance refunds (and the "paid back" record when a sale is reversed).
 *
 * Rules (all enforced here, never only in the UI):
 *  - Only the MAIN balance can be refunded. Bonus and tickets never.
 *  - A refund can be partial but never more than what is on the card.
 *  - Cash refunds post a cash-out to the branch cash drawer in the SAME DB
 *    transaction (if the drawer is set up for that branch); UPI / card / bank
 *    refunds never touch the drawer.
 *  - Non-cash refunds need the bank / terminal reference (UTR / approval code).
 *  - Every refund gets a unique number, a ledger row (type "balance_refund")
 *    and a proof row (card_refunds). Nothing is ever edited or deleted.
 *  - A client request id makes a double-click / retry safe: the second call
 *    returns the first refund instead of paying twice.
 */

export type RefundMode = "CASH" | "UPI" | "CARD" | "BANK";
export const REFUND_MODES: RefundMode[] = ["CASH", "UPI", "CARD", "BANK"];

export const REFUND_REASONS = [
  "customer_request",
  "customer_leaving",
  "card_not_needed",
  "wrong_recharge",
  "goodwill",
  "other",
] as const;
export type RefundReason = (typeof REFUND_REASONS)[number];

export interface RefundCreator {
  tenantId: string;
  userId: string;
  role: string;
  locationIds: string[];
}

export interface RefundBalanceInput {
  locationId: string;
  amount: number;
  refundMode: RefundMode;
  reasonCode: RefundReason;
  remarks?: string | null;
  referenceNo?: string | null;
  clientRequestId?: string | null;
  closeCard?: boolean;
  resetReason?:
    | "customer_relocated"
    | "card_abandoned"
    | "customer_lost_card_permanently"
    | "other";
}

const r2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

const NUMBER_ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
function shortCode(len: number): string {
  const bytes = randomBytes(len);
  let out = "";
  for (let i = 0; i < len; i++)
    out += NUMBER_ALPHABET[bytes[i] % NUMBER_ALPHABET.length];
  return out;
}
export function makeDocNumber(prefix: string): string {
  const ist = istTodayISO().replace(/-/g, "").slice(2); // yymmdd
  return `${prefix}-${ist}-${shortCode(5)}`;
}

function assertBranch(creator: RefundCreator, locationId: string) {
  if (
    creator.role !== "tenant_super_admin" &&
    !creator.locationIds.includes(locationId)
  ) {
    throw new ForbiddenError("You can only do this at your own branch");
  }
}

class CardRefundService {
  // ───────────────────────── settings (optional refund limit) ─────────────

  async getSettings(tenantId: string, locationId: string) {
    const rows = await CardRefundSetting.findAll({
      where: { tenantId, scopeKey: { [Op.in]: [locationId, "TENANT"] } },
    });
    const loc = rows.find((r) => r.scopeKey === locationId);
    const ten = rows.find((r) => r.scopeKey === "TENANT");
    const eff = loc ?? ten ?? null;
    return {
      maxRefundAmount:
        eff?.maxRefundAmount != null ? Number(eff.maxRefundAmount) : null,
      source: loc ? "location" : ten ? "tenant" : "none",
      tenantDefault:
        ten?.maxRefundAmount != null ? Number(ten.maxRefundAmount) : null,
      branchOverride: loc
        ? loc.maxRefundAmount != null
          ? Number(loc.maxRefundAmount)
          : null
        : undefined,
    };
  }

  /** Super admin only (enforced by the route). scope "TENANT" or a location id. null max = no limit. */
  async setSettings(
    creator: RefundCreator,
    scope: "TENANT" | string,
    maxRefundAmount: number | null,
  ) {
    if (maxRefundAmount != null && !(maxRefundAmount > 0)) {
      throw new BadRequestError(
        "Refund limit must be above ₹0, or empty for no limit",
      );
    }
    const scopeKey = scope === "TENANT" ? "TENANT" : scope;
    if (scopeKey !== "TENANT") {
      const loc = await Location.findOne({
        where: { id: scopeKey, tenantId: creator.tenantId },
      });
      if (!loc) throw new NotFoundError("Branch not found");
    }
    const existing = await CardRefundSetting.findOne({
      where: { tenantId: creator.tenantId, scopeKey },
    });
    const value =
      maxRefundAmount == null ? null : r2(maxRefundAmount).toFixed(2);
    if (existing) {
      await existing.update({
        maxRefundAmount: value,
        updatedBy: creator.userId,
        updatedAt: new Date(),
      } as any);
    } else {
      await CardRefundSetting.create({
        tenantId: creator.tenantId,
        scopeKey,
        locationId: scopeKey === "TENANT" ? null : scopeKey,
        maxRefundAmount: value,
        updatedBy: creator.userId,
      } as any);
    }
    return this.getSettings(
      creator.tenantId,
      scopeKey === "TENANT" ? "TENANT" : scopeKey,
    );
  }

  async removeBranchOverride(creator: RefundCreator, locationId: string) {
    await CardRefundSetting.destroy({
      where: { tenantId: creator.tenantId, scopeKey: locationId },
    });
    return this.getSettings(creator.tenantId, locationId);
  }

  // ───────────────────────── "how was it paid" estimate ───────────────────

  /**
   * Looks at the card's most recent un-reversed recharges (newest first) to
   * estimate how the money that is still on the card was originally paid.
   * It is an ESTIMATE (main balance is not tracked per payment), shown to the
   * cashier as a hint and stored with the refund for the reports.
   */
  async estimatePaidVia(
    tenantId: string,
    cardId: string,
    amount: number,
    t?: Transaction,
  ) {
    const rows = await WalletTransaction.findAll({
      where: {
        tenantId,
        cardId,
        type: "recharge",
        isReversed: false,
      },
      order: [["createdAt", "DESC"]],
      limit: 60,
      transaction: t,
    });
    const parts: Record<string, number> = {};
    let remaining = amount;
    for (const row of rows) {
      if (remaining <= 0.004) break;
      const credited = Number(row.amountMain);
      if (!(credited > 0)) continue;
      const take = Math.min(remaining, credited);
      if (row.paymentMode === "MIXED") {
        const splits = await PaymentSplit.findAll({
          where: { transactionId: row.id, sourceType: "wallet_transaction" },
          transaction: t,
        });
        const total = splits.reduce((s, x) => s + Number(x.amount), 0);
        if (total > 0) {
          for (const sp of splits) {
            const share = take * (Number(sp.amount) / total);
            parts[sp.paymentMode] = (parts[sp.paymentMode] || 0) + share;
          }
        } else {
          parts.MIXED = (parts.MIXED || 0) + take;
        }
      } else {
        const key = row.paymentMode || "OTHER";
        parts[key] = (parts[key] || 0) + take;
      }
      remaining -= take;
    }
    if (remaining > 0.004) parts.OTHER = (parts.OTHER || 0) + remaining;
    const rounded: Record<string, number> = {};
    for (const [k, v] of Object.entries(parts)) {
      const rv = r2(v);
      if (rv > 0) rounded[k] = rv;
    }
    const digital = (rounded.UPI || 0) + (rounded.CARD || 0);
    const label = Object.entries(rounded)
      .map(([k, v]) => `${k} ₹${v}`)
      .join(", ");
    return { parts: rounded, digital: r2(digital), label };
  }

  // ───────────────────────── context for the refund screen ────────────────

  async getRefundContext(
    creator: RefundCreator,
    cardId: string,
    locationId: string,
  ) {
    assertBranch(creator, locationId);
    const card = await cardRepository.findByIdForTenant(
      creator.tenantId,
      cardId,
    );
    if (!card) throw new NotFoundError("Card not found");
    const main = Number(card.mainBalance);
    const settings = await this.getSettings(creator.tenantId, locationId);
    const est = await this.estimatePaidVia(creator.tenantId, card.id, main);
    // Cash currently in this branch's drawer, so the screen can warn when a cash
    // refund is bigger than what the drawer holds (e.g. the day's sale was UPI).
    const drawer = await CashDrawerBalance.findOne({
      where: { tenantId: creator.tenantId, locationId, account: "main" },
    });
    const customer = card.customerId
      ? await Customer.findByPk(card.customerId, {
          attributes: ["id", "name", "phone"],
        })
      : null;
    return {
      cardId: card.id,
      rfidUid: card.rfidUid,
      status: card.status,
      cardType: card.cardType,
      customer: customer
        ? { id: customer.id, name: customer.name, phone: customer.phone }
        : null,
      mainBalance: main,
      bonusBalance: Number(card.bonusBalance),
      ticketBalance: card.ticketBalance,
      maxRefundAmount: settings.maxRefundAmount,
      drawerBalance: drawer ? Number((drawer as any).currentBalance) : null,
      refundable: card.cardType === "customer" && !!card.customerId && main > 0,
      paidViaEstimate: est,
    };
  }

  // ───────────────────────── the refund ───────────────────────────────────

  async refundBalance(
    creator: RefundCreator,
    cardId: string,
    data: RefundBalanceInput,
  ) {
    assertBranch(creator, data.locationId);

    if (!REFUND_MODES.includes(data.refundMode)) {
      throw new BadRequestError(
        "Choose how the money was handed back (Cash / UPI / Card / Bank)",
      );
    }
    if (!REFUND_REASONS.includes(data.reasonCode)) {
      throw new BadRequestError("Choose a reason for the refund");
    }
    const remarks = (data.remarks ?? "").trim();
    if (data.reasonCode === "other" && remarks.length < 3) {
      throw new BadRequestError(
        'Please write a short remark for reason "Other"',
      );
    }
    const amount = r2(Number(data.amount));
    if (!Number.isFinite(amount) || amount <= 0) {
      throw new BadRequestError("Refund amount must be above ₹0");
    }
    const reference = (data.referenceNo ?? "").trim();
    if (data.refundMode !== "CASH" && reference.length < 4) {
      throw new BadRequestError(
        "For UPI / Card / Bank refunds, enter the UTR / approval code (at least 4 characters)",
      );
    }
    const clientRequestId = data.clientRequestId?.trim() || null;

    // Double-click / retry: same request id => return the refund that already exists.
    if (clientRequestId) {
      const dup = await CardRefund.findOne({
        where: { tenantId: creator.tenantId, clientRequestId },
      });
      if (dup) return { ...(await this.present(dup)), duplicate: true };
    }

    const settings = await this.getSettings(creator.tenantId, data.locationId);
    if (
      settings.maxRefundAmount != null &&
      amount > settings.maxRefundAmount + 0.004
    ) {
      throw new BadRequestError(
        `Refund limit for this branch is ₹${settings.maxRefundAmount}. Ask the owner to refund a larger amount.`,
      );
    }

    // Two identical requests can arrive at the same moment (double click). The
    // first wins; the other one hits the unique request id and gets the first
    // refund back instead of an error.
    let refundRow: CardRefund;
    try {
      refundRow = await this.refundTx(
        creator,
        cardId,
        data,
        clientRequestId,
        remarks,
        amount,
        reference,
      );
    } catch (e: any) {
      if (clientRequestId && e?.name === "SequelizeUniqueConstraintError") {
        const dup = await CardRefund.findOne({
          where: { tenantId: creator.tenantId, clientRequestId },
        });
        if (dup) return { ...(await this.present(dup)), duplicate: true };
      }
      throw e;
    }

    void this.audit(creator, refundRow, "Card balance refund");
    return this.finishRefund(creator, cardId, data, refundRow);
  }

  private async refundTx(
    creator: RefundCreator,
    cardId: string,
    data: RefundBalanceInput,
    clientRequestId: string | null,
    remarks: string,
    amount: number,
    reference: string,
  ): Promise<CardRefund> {
    return sequelize.transaction(async (t) => {
      const card = await cardRepository.findByIdForUpdate(
        creator.tenantId,
        cardId,
        t,
      );
      if (!card) throw new NotFoundError("Card not found");
      if (card.cardType !== "customer") {
        throw new BadRequestError("Only a customer money card can be refunded");
      }
      if (!card.customerId) {
        throw new BadRequestError("This card isn't linked to a customer");
      }

      const mainBefore = Number(card.mainBalance);
      if (amount > mainBefore + 0.004) {
        throw new BadRequestError(
          `Only ₹${mainBefore.toFixed(2)} main balance is on this card. Bonus and tickets can't be refunded.`,
        );
      }
      if (data.closeCard && Math.abs(amount - mainBefore) > 0.004) {
        throw new BadRequestError(
          "To close the card, refund the whole main balance first (card closing wipes what is left).",
        );
      }

      const mainAfter = r2(mainBefore - amount);
      const est = await this.estimatePaidVia(
        creator.tenantId,
        card.id,
        amount,
        t,
      );
      const cashAgainstDigital = data.refundMode === "CASH" ? est.digital : 0;

      const refundId = randomUUID();
      const refundNumber = await this.uniqueNumber("RF", t);

      await card.update({ mainBalance: mainAfter.toFixed(2) } as any, {
        transaction: t,
      });

      const txn = await walletTransactionRepository.createWithinTransaction(
        creator.tenantId,
        {
          cardId: card.id,
          locationId: data.locationId,
          cashierId: creator.userId,
          type: "balance_refund",
          amountMain: (-amount).toFixed(2),
          amountBonus: "0.00",
          amountTickets: 0,
          discountPct: "0.00",
          finalAmount: amount.toFixed(2),
          paymentMode: data.refundMode === "BANK" ? null : data.refundMode,
          packageId: null,
          referenceId: `balance-refund-${refundId}`,
          balanceAfterMain: mainAfter.toFixed(2),
          balanceAfterBonus: Number(card.bonusBalance).toFixed(2),
          balanceAfterTickets: card.ticketBalance,
        },
        t,
      );

      let drawerPosted = false;
      if (data.refundMode === "CASH") {
        drawerPosted = await this.postDrawerCashOut(
          {
            tenantId: creator.tenantId,
            locationId: data.locationId,
            amount,
            sourceId: txn.id,
            performedBy: creator.userId,
            note: `Card refund ${refundNumber} - ${card.rfidUid}`,
          },
          t,
        );
      }

      return CardRefund.create(
        {
          id: refundId,
          tenantId: creator.tenantId,
          locationId: data.locationId,
          cardId: card.id,
          customerId: card.customerId,
          kind: "balance",
          refundNumber,
          clientRequestId,
          amount: amount.toFixed(2),
          refundMode: data.refundMode,
          paidVia: est.label ? `${est.label} (estimated)`.slice(0, 160) : null,
          cashAgainstDigital: cashAgainstDigital.toFixed(2),
          referenceNo: reference || null,
          reasonCode: data.reasonCode,
          remarks: remarks || null,
          walletTransactionId: txn.id,
          originalTransactionId: null,
          balanceBefore: mainBefore.toFixed(2),
          balanceAfter: mainAfter.toFixed(2),
          drawerPosted,
          businessDate: istTodayISO(),
          createdBy: creator.userId,
        } as any,
        { transaction: t },
      );
    });
  }

  private async finishRefund(
    creator: RefundCreator,
    cardId: string,
    data: RefundBalanceInput,
    refundRow: CardRefund,
  ) {
    let closed: { closed: boolean; error?: string } = { closed: false };
    if (data.closeCard) {
      try {
        // loaded here (not at the top) to avoid a circular import with card.service
        const { default: cardService } = await import("./card.service");
        await cardService.resetCard(creator as any, cardId, {
          locationId: data.locationId,
          reason: data.resetReason ?? "other",
          remarks: `Closed after refund ${refundRow.refundNumber}`,
          forceZeroBalance: true,
        } as any);
        closed = { closed: true };
      } catch (e: any) {
        // The refund itself is already safely recorded; only the close failed.
        closed = {
          closed: false,
          error: e?.message || "Could not close the card",
        };
      }
    }

    return {
      ...(await this.present(refundRow)),
      duplicate: false,
      cardClosed: closed,
    };
  }

  // ───────────────────────── paid-back record on a reversal ───────────────

  /**
   * Called from the existing reverse flow (inside its DB transaction) when the
   * cashier says how the money went back to the customer. Never changes how a
   * reversal itself works - it only adds the proof row and, when needed, the
   * matching cash-drawer movement.
   *
   *   mode NONE  - the customer never actually paid (cashier mistake).
   *   mode CASH  - cash was handed back.
   *   mode UPI / CARD / BANK - paid back digitally (needs the reference).
   *
   * Drawer rules (the existing reversal hook already pulls the CASH part of
   * the original sale back out of the drawer, so we only fix what it can't):
   *   - UPI/CARD original, CASH paid back  => cash-out of the digital part.
   *   - CASH original, UPI/CARD/BANK paid back => put the cash back (the
   *     drawer hook assumed cash left, but it did not).
   */
  /**
   * Recording a pay-back while reversing a sale is part of the refund feature,
   * so it needs the same permission ("cards.refund"). The owner always passes.
   * The reversal screen hides the pay-back fields from everyone else; this is
   * the server-side guard so the API cannot be used to bypass that.
   */
  async assertCanRecordPayout(creator: RefundCreator) {
    if (creator.role === "tenant_super_admin") return;
    const { permissions } = await permissionsService.getMyPermissions(
      creator.tenantId,
      creator.role,
      creator.userId,
    );
    if (!permissions.includes("cards.refund")) {
      throw new ForbiddenError(
        'Recording how the money was paid back needs the "cards.refund" permission',
      );
    }
  }

  async recordReversalPayout(
    creator: RefundCreator,
    original: WalletTransaction,
    reversalTxnId: string,
    payout: {
      mode: RefundMode | "NONE";
      referenceNo?: string | null;
      remarks?: string | null;
      clientRequestId?: string | null;
    },
    t: Transaction,
  ) {
    const mode = payout.mode;
    if (mode !== "NONE" && !REFUND_MODES.includes(mode)) {
      throw new BadRequestError("Invalid pay-back mode");
    }
    if (original.type !== "recharge" && original.type !== "reissue_fee") {
      throw new BadRequestError(
        "Pay-back details only apply to a recharge or reissue-fee reversal",
      );
    }
    const reference = (payout.referenceNo ?? "").trim();
    if (
      (mode === "UPI" || mode === "CARD" || mode === "BANK") &&
      reference.length < 4
    ) {
      throw new BadRequestError(
        "For a UPI / Card / Bank pay-back, enter the UTR / approval code (at least 4 characters)",
      );
    }

    const paid = Number(original.finalAmount);
    const origMode = original.paymentMode;
    let cashLeg = 0;
    let digitalLeg = 0;
    if (origMode === "CASH") cashLeg = paid;
    else if (origMode === "UPI" || origMode === "CARD") digitalLeg = paid;
    else if (origMode === "MIXED") {
      const splits = await PaymentSplit.findAll({
        where: { transactionId: original.id, sourceType: "wallet_transaction" },
        transaction: t,
      });
      for (const sp of splits) {
        if (sp.paymentMode === "CASH") cashLeg += Number(sp.amount);
        else digitalLeg += Number(sp.amount);
      }
    }
    cashLeg = r2(cashLeg);
    digitalLeg = r2(digitalLeg);

    let drawerPosted = false;
    let cashAgainstDigital = 0;
    let cashKept = 0;
    const refundNumber = await this.uniqueNumber("RP", t);

    if (mode === "CASH" && digitalLeg > 0) {
      cashAgainstDigital = digitalLeg;
      drawerPosted = await this.postDrawerCashOut(
        {
          tenantId: creator.tenantId,
          locationId: original.locationId,
          amount: digitalLeg,
          sourceId: reversalTxnId,
          performedBy: creator.userId,
          note: `Cash paid back against ${origMode} sale reversal ${refundNumber}`,
        },
        t,
      );
    } else if (
      (mode === "UPI" || mode === "CARD" || mode === "BANK") &&
      cashLeg > 0
    ) {
      // The reversal hook will take cashLeg out of the drawer afterwards. No cash
      // actually left, so put the same amount back (offsetting entry).
      cashKept = cashLeg;
      drawerPosted = await this.postDrawerCashIn(
        {
          tenantId: creator.tenantId,
          locationId: original.locationId,
          amount: cashLeg,
          sourceId: reversalTxnId,
          performedBy: creator.userId,
          note: `Cash sale reversed but paid back by ${mode} ${refundNumber}`,
        },
        t,
      );
    }

    const card = await Card.findByPk(original.cardId, { transaction: t });
    return CardRefund.create(
      {
        tenantId: creator.tenantId,
        locationId: original.locationId,
        cardId: original.cardId,
        customerId: card?.customerId ?? null,
        kind: "reversal_payout",
        refundNumber,
        clientRequestId: payout.clientRequestId?.trim() || null,
        amount: paid.toFixed(2),
        refundMode: mode,
        paidVia: origMode ? `${origMode} ₹${paid}` : null,
        cashAgainstDigital: cashAgainstDigital.toFixed(2),
        cashKept: cashKept.toFixed(2),
        referenceNo: reference || null,
        reasonCode: "sale_reversal",
        remarks: (payout.remarks ?? "").trim().slice(0, 500) || null,
        walletTransactionId: reversalTxnId,
        originalTransactionId: original.id,
        balanceBefore: null,
        balanceAfter: null,
        drawerPosted,
        businessDate: istTodayISO(),
        createdBy: creator.userId,
      } as any,
      { transaction: t },
    );
  }

  // ───────────────────────── listing / proof / receipt ────────────────────

  async list(
    creator: RefundCreator,
    q: {
      locationId?: string;
      from?: string;
      to?: string;
      kind?: "balance" | "reversal_payout";
      mode?: string;
      cardId?: string;
      page?: number;
      pageSize?: number;
    },
  ) {
    const where: any = { tenantId: creator.tenantId };
    if (creator.role !== "tenant_super_admin") {
      const allowed = creator.locationIds;
      if (q.locationId) {
        if (!allowed.includes(q.locationId))
          throw new ForbiddenError("Not your branch");
        where.locationId = q.locationId;
      } else
        where.locationId = { [Op.in]: allowed.length ? allowed : ["none"] };
    } else if (q.locationId) where.locationId = q.locationId;
    if (q.kind) where.kind = q.kind;
    if (q.mode) where.refundMode = q.mode;
    if (q.cardId) where.cardId = q.cardId;
    if (q.from || q.to) {
      where.createdAt = {};
      if (q.from) where.createdAt[Op.gte] = istStart(q.from);
      if (q.to) where.createdAt[Op.lte] = istEnd(q.to);
    }
    const pageSize = Math.min(Math.max(Number(q.pageSize) || 25, 1), 100);
    const page = Math.max(Number(q.page) || 1, 1);
    const { rows, count } = await CardRefund.findAndCountAll({
      where,
      order: [["createdAt", "DESC"]],
      limit: pageSize,
      offset: (page - 1) * pageSize,
    });
    const items = await Promise.all(rows.map((r) => this.present(r)));
    const sums = await CardRefund.findAll({
      where,
      attributes: [
        "kind",
        "refundMode",
        [sequelize.fn("SUM", sequelize.col("amount")), "total"],
        [sequelize.fn("SUM", sequelize.col("cash_against_digital")), "cad"],
        [sequelize.fn("COUNT", sequelize.col("id")), "n"],
      ],
      group: ["kind", "refund_mode"],
      raw: true,
    });
    return { items, total: count, page, pageSize, sums };
  }

  async get(creator: RefundCreator, id: string) {
    const row = await CardRefund.findOne({
      where: { id, tenantId: creator.tenantId },
    });
    if (!row) throw new NotFoundError("Refund not found");
    assertBranch(creator, row.locationId);
    return this.present(row);
  }

  // ───────────────────────── numbers for EOD / counter panel ──────────────

  /**
   * Refund figures for a time window. Used by the EOD report and the cashier
   * panel so every screen shows the same numbers.
   *  - balance:  money refunded out of card balances (reduces Net Collection)
   *  - payouts:  money handed back when a SALE was reversed (the reversal
   *              itself already reduced Net, so this is only about HOW the
   *              money went back - it never reduces Net a second time)
   */
  async summarize(
    tenantId: string,
    locationScope: string[] | null,
    start: Date,
    end: Date,
  ) {
    const rows = (await CardRefund.findAll({
      where: {
        tenantId,
        createdAt: { [Op.between]: [start, end] },
        ...(locationScope ? { locationId: { [Op.in]: locationScope } } : {}),
      },
      attributes: [
        "kind",
        "refundMode",
        "amount",
        "cashAgainstDigital",
        "cashKept",
      ],
      raw: true,
    })) as any[];

    const empty = () =>
      ({ CASH: 0, UPI: 0, CARD: 0, BANK: 0 }) as Record<string, number>;
    const balance = {
      total: 0,
      count: 0,
      byMode: empty(),
      cashAgainstDigital: 0,
    };
    const payouts = {
      total: 0,
      count: 0,
      byMode: empty(),
      cashAgainstDigital: 0,
      cashKept: 0,
      neverPaid: { total: 0, count: 0 },
    };
    for (const r of rows) {
      const amt = Number(r.amount);
      if (r.kind === "balance") {
        balance.total += amt;
        balance.count += 1;
        balance.byMode[r.refundMode] =
          (balance.byMode[r.refundMode] || 0) + amt;
        balance.cashAgainstDigital += Number(r.cashAgainstDigital);
      } else if (r.refundMode === "NONE") {
        payouts.neverPaid.total += amt;
        payouts.neverPaid.count += 1;
      } else {
        payouts.total += amt;
        payouts.count += 1;
        payouts.byMode[r.refundMode] =
          (payouts.byMode[r.refundMode] || 0) + amt;
        payouts.cashAgainstDigital += Number(r.cashAgainstDigital);
        payouts.cashKept += Number(r.cashKept);
      }
    }
    const fix = (o: Record<string, number>) => {
      for (const k of Object.keys(o)) o[k] = r2(o[k]);
    };
    balance.total = r2(balance.total);
    balance.cashAgainstDigital = r2(balance.cashAgainstDigital);
    fix(balance.byMode);
    payouts.total = r2(payouts.total);
    payouts.cashAgainstDigital = r2(payouts.cashAgainstDigital);
    payouts.cashKept = r2(payouts.cashKept);
    payouts.neverPaid.total = r2(payouts.neverPaid.total);
    fix(payouts.byMode);
    // Cash that physically left (+) or stayed in (-) the drawer because of
    // refunds, on top of what the normal reversal handling already does.
    const drawerCashOut = r2(
      balance.byMode.CASH + payouts.cashAgainstDigital - payouts.cashKept,
    );
    return { balance, payouts, drawerCashOut };
  }

  // ───────────────────────── helpers ──────────────────────────────────────

  private async present(r: CardRefund) {
    const [card, customer, loc, by] = await Promise.all([
      Card.findByPk(r.cardId, { attributes: ["id", "rfidUid"] }),
      r.customerId
        ? Customer.findByPk(r.customerId, {
            attributes: ["id", "name", "phone"],
          })
        : null,
      Location.findByPk(r.locationId, { attributes: ["id", "name"] }),
      r.createdBy
        ? User.findByPk(r.createdBy, { attributes: ["id", "name"] })
        : null,
    ]);
    return {
      id: r.id,
      refundNumber: r.refundNumber,
      kind: r.kind,
      amount: Number(r.amount),
      refundMode: r.refundMode,
      paidVia: r.paidVia,
      cashAgainstDigital: Number(r.cashAgainstDigital),
      cashKept: Number(r.cashKept),
      referenceNo: r.referenceNo,
      reasonCode: r.reasonCode,
      remarks: r.remarks,
      balanceBefore: r.balanceBefore != null ? Number(r.balanceBefore) : null,
      balanceAfter: r.balanceAfter != null ? Number(r.balanceAfter) : null,
      drawerPosted: !!r.drawerPosted,
      businessDate: r.businessDate,
      createdAt: r.createdAt,
      cardId: r.cardId,
      rfidUid: card?.rfidUid ?? null,
      customer: customer
        ? { id: customer.id, name: customer.name, phone: customer.phone }
        : null,
      location: loc ? { id: loc.id, name: loc.name } : null,
      createdBy: by ? { id: by.id, name: by.name } : null,
      originalTransactionId: r.originalTransactionId,
    };
  }

  private async uniqueNumber(prefix: string, t: Transaction): Promise<string> {
    for (let i = 0; i < 6; i++) {
      const n = makeDocNumber(prefix);
      const clash = await CardRefund.findOne({
        where: { refundNumber: n },
        transaction: t,
      });
      if (!clash) return n;
    }
    throw new BadRequestError(
      "Could not generate a refund number, please try again",
    );
  }

  /** Returns true when a drawer entry was posted. A branch whose drawer was never set up simply has no drawer to update. */
  private async postDrawerCashOut(
    p: {
      tenantId: string;
      locationId: string;
      amount: number;
      sourceId: string;
      performedBy: string;
      note: string;
    },
    t: Transaction,
  ): Promise<boolean> {
    const bal = await CashDrawerBalance.findOne({
      where: {
        tenantId: p.tenantId,
        locationId: p.locationId,
        account: "main",
      },
      transaction: t,
    });
    if (!bal) return false;
    await cashDrawerService.applyCashMovementInTx(
      {
        tenantId: p.tenantId,
        locationId: p.locationId,
        account: "main",
        amount: -p.amount,
        movementType: "cash_sale_reversal",
        sourceType: "wallet_transaction",
        sourceId: p.sourceId,
        performedBy: p.performedBy,
        note: p.note.slice(0, 200),
        allowNegative: true,
      },
      t,
    );
    return true;
  }

  private async postDrawerCashIn(
    p: {
      tenantId: string;
      locationId: string;
      amount: number;
      sourceId: string;
      performedBy: string;
      note: string;
    },
    t: Transaction,
  ): Promise<boolean> {
    const bal = await CashDrawerBalance.findOne({
      where: {
        tenantId: p.tenantId,
        locationId: p.locationId,
        account: "main",
      },
      transaction: t,
    });
    if (!bal) return false;
    await cashDrawerService.applyCashMovementInTx(
      {
        tenantId: p.tenantId,
        locationId: p.locationId,
        account: "main",
        amount: p.amount,
        movementType: "cash_sale",
        sourceType: "wallet_transaction",
        sourceId: p.sourceId,
        performedBy: p.performedBy,
        note: p.note.slice(0, 200),
        allowNegative: true,
      },
      t,
    );
    return true;
  }

  private async audit(creator: RefundCreator, r: CardRefund, label: string) {
    try {
      const u = await User.findByPk(creator.userId, { attributes: ["name"] });
      await auditLogService.log({
        tenantId: creator.tenantId,
        locationId: r.locationId,
        actorId: creator.userId,
        actorName: (u as any)?.name ?? null,
        actorRole: creator.role,
        action: "create",
        entityType: "money.card_refund",
        entityId: r.id,
        summary: `${label} ${r.refundNumber}: ₹${r.amount} via ${r.refundMode}`,
        meta: {
          amount: Number(r.amount),
          reason: r.reasonCode,
          refundMode: r.refundMode,
          paidVia: r.paidVia,
          referenceNo: r.referenceNo,
          cashAgainstDigital: Number(r.cashAgainstDigital),
          cardId: r.cardId,
        },
      } as any);
    } catch {
      /* auditing must never affect the refund */
    }
  }
}

export default new CardRefundService();
