import { Op, Transaction } from "sequelize";
import { randomUUID } from "crypto";
import sequelize from "../db/models/sequelize";
import Customer from "../db/models/customer";
import Location from "../db/models/location";
import User from "../db/models/user";
import ConversionRate, { ConvBucket } from "../db/models/conversionRate";
import CardConversion from "../db/models/cardConversion";
import cardRepository from "../repositories/card.repository";
import walletTransactionRepository from "../repositories/wallettrnasaction.repository";
import auditLogService from "./auditLog.service";
import { makeDocNumber } from "./cardRefund.service";
import { istTodayISO } from "../utils/date.util";
import {
  BadRequestError,
  ForbiddenError,
  NotFoundError,
} from "../utils/errors/app.error";

/**
 * Ticket / Bonus / Main conversions.
 *
 * Directions that exist (nothing else is possible):
 *   ticket -> bonus   (on by default once a rate is set)
 *   bonus  -> ticket
 *   main   -> ticket  (a separate switch, OFF until the owner turns it on)
 *   ticket -> main    NEVER (would turn game tickets into cash-like value)
 *
 * Rate: "fromUnits of source = toUnits of destination". Results are always
 * rounded DOWN and only what was actually used is taken from the source, so
 * the leftover stays on the card. A rate pair that makes money in a round
 * trip (ticket -> bonus -> ticket giving back more than you started with) is
 * refused when saving.
 */

export const CONV_DIRECTIONS: {
  from: ConvBucket;
  to: ConvBucket;
  key: string;
}[] = [
  { from: "ticket", to: "bonus", key: "ticket>bonus" },
  { from: "bonus", to: "ticket", key: "bonus>ticket" },
  { from: "main", to: "ticket", key: "main>ticket" },
];
const dirKey = (f: ConvBucket, t: ConvBucket) => `${f}>${t}`;

export type ConvSource = "ticket" | "bonus" | "main" | "bonus_main";

export interface ConvCreator {
  tenantId: string;
  userId: string;
  role: string;
  locationIds: string[];
}

export interface RateInput {
  fromBucket: ConvBucket;
  toBucket: ConvBucket;
  fromUnits: number;
  toUnits: number;
  isEnabled: boolean;
  minFrom?: number | null;
  maxFromPerTxn?: number | null;
  maxFromPerCardDay?: number | null;
}

export interface ConvertInput {
  locationId: string;
  source: ConvSource;
  /** How much of the SOURCE to convert (tickets, or rupees of bonus / main). */
  amount: number;
  clientRequestId?: string | null;
}

interface EffRate {
  fromBucket: ConvBucket;
  toBucket: ConvBucket;
  key: string;
  configured: boolean;
  isEnabled: boolean;
  fromUnits: number;
  toUnits: number;
  minFrom: number;
  maxFromPerTxn: number | null;
  maxFromPerCardDay: number | null;
  source: "location" | "tenant" | "none";
}

const r2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;
const floor2 = (n: number) => Math.floor(n * 100 + 1e-7) / 100;
const ceil2 = (n: number) => Math.ceil(n * 100 - 1e-7) / 100;

function assertBranch(creator: ConvCreator, locationId: string) {
  if (
    creator.role !== "tenant_super_admin" &&
    !creator.locationIds.includes(locationId)
  ) {
    throw new ForbiddenError("You can only do this at your own branch");
  }
}

function toEff(
  from: ConvBucket,
  to: ConvBucket,
  row: ConversionRate | undefined,
  src: "location" | "tenant",
): EffRate {
  const key = dirKey(from, to);
  if (!row) {
    return {
      fromBucket: from,
      toBucket: to,
      key,
      configured: false,
      isEnabled: false,
      fromUnits: 0,
      toUnits: 0,
      minFrom: 0,
      maxFromPerTxn: null,
      maxFromPerCardDay: null,
      source: "none",
    };
  }
  return {
    fromBucket: from,
    toBucket: to,
    key,
    configured: true,
    isEnabled: !!row.isEnabled,
    fromUnits: Number(row.fromUnits),
    toUnits: Number(row.toUnits),
    minFrom: Number(row.minFrom ?? 0),
    maxFromPerTxn: row.maxFromPerTxn != null ? Number(row.maxFromPerTxn) : null,
    maxFromPerCardDay:
      row.maxFromPerCardDay != null ? Number(row.maxFromPerCardDay) : null,
    source: src,
  };
}

class CardConversionService {
  // ───────────────────────── rates ────────────────────────────────────────

  /** The three directions as a branch really sees them (branch override first, else the owner's default). */
  async getEffectiveRates(
    tenantId: string,
    locationId: string,
  ): Promise<EffRate[]> {
    const rows = await ConversionRate.findAll({
      where: { tenantId, scopeKey: { [Op.in]: [locationId, "TENANT"] } },
    });
    return CONV_DIRECTIONS.map((d) => {
      const loc = rows.find(
        (r) =>
          r.scopeKey === locationId &&
          r.fromBucket === d.from &&
          r.toBucket === d.to,
      );
      if (loc) return toEff(d.from, d.to, loc, "location");
      const ten = rows.find(
        (r) =>
          r.scopeKey === "TENANT" &&
          r.fromBucket === d.from &&
          r.toBucket === d.to,
      );
      return toEff(d.from, d.to, ten, "tenant");
    });
  }

  /** Owner default rates + this branch's own overrides, for the settings screen. */
  async getRatesForSettings(tenantId: string, locationId: string | null) {
    const rows = await ConversionRate.findAll({ where: { tenantId } });
    const pick = (scope: string) =>
      CONV_DIRECTIONS.map((d) =>
        toEff(
          d.from,
          d.to,
          rows.find(
            (r) =>
              r.scopeKey === scope &&
              r.fromBucket === d.from &&
              r.toBucket === d.to,
          ),
          scope === "TENANT" ? "tenant" : "location",
        ),
      );
    return {
      tenantDefault: pick("TENANT"),
      branchOverride: locationId ? pick(locationId) : null,
      effective: locationId
        ? await this.getEffectiveRates(tenantId, locationId)
        : null,
    };
  }

  private validateRateInput(r: RateInput) {
    const ok = CONV_DIRECTIONS.some(
      (d) => d.from === r.fromBucket && d.to === r.toBucket,
    );
    if (!ok) {
      throw new BadRequestError(
        "This conversion direction is not allowed (tickets can never become main balance)",
      );
    }
    if (!(r.fromUnits > 0) || !(r.toUnits > 0)) {
      throw new BadRequestError("Both numbers of the rate must be above 0");
    }
    if (r.fromBucket === "ticket" && !Number.isInteger(r.fromUnits)) {
      throw new BadRequestError(
        "Ticket counts in a rate must be whole numbers",
      );
    }
    if (r.toBucket === "ticket" && !Number.isInteger(r.toUnits)) {
      throw new BadRequestError(
        "Ticket counts in a rate must be whole numbers",
      );
    }
    for (const [label, v] of [
      ["Minimum", r.minFrom],
      ["Per-conversion maximum", r.maxFromPerTxn],
      ["Per-card daily maximum", r.maxFromPerCardDay],
    ] as const) {
      if (v != null && !(v >= 0))
        throw new BadRequestError(`${label} cannot be negative`);
    }
    if (
      r.maxFromPerTxn != null &&
      r.maxFromPerTxn > 0 &&
      (r.minFrom ?? 0) > r.maxFromPerTxn
    ) {
      throw new BadRequestError(
        "Minimum cannot be more than the per-conversion maximum",
      );
    }
  }

  /** Round trip ticket -> bonus -> ticket must not give back more than you put in. */
  private assertNoArbitrage(eff: EffRate[], where: string) {
    const tb = eff.find((e) => e.key === "ticket>bonus");
    const bt = eff.find((e) => e.key === "bonus>ticket");
    if (!tb || !bt || !tb.isEnabled || !bt.isEnabled) return;
    if (!tb.configured || !bt.configured) return;
    const trip = (tb.toUnits / tb.fromUnits) * (bt.toUnits / bt.fromUnits);
    if (trip >= 1 - 1e-9) {
      throw new BadRequestError(
        `${where}: these two rates would let a customer gain tickets by converting back and forth ` +
          `(ticket→bonus→ticket returns ${(trip * 100).toFixed(1)}% of what was put in). ` +
          `Make one side a little less generous so a round trip loses something.`,
      );
    }
  }

  /**
   * scope "TENANT" = the owner's default for every branch; otherwise a branch id.
   * Who may do what is decided by the caller (controller): owner anywhere, a
   * manager with conversion.configure for their own branch only.
   */
  async setRate(creator: ConvCreator, scope: string, input: RateInput) {
    this.validateRateInput(input);
    const scopeKey = scope === "TENANT" ? "TENANT" : scope;
    if (scopeKey !== "TENANT") {
      const loc = await Location.findOne({
        where: { id: scopeKey, tenantId: creator.tenantId },
      });
      if (!loc) throw new NotFoundError("Branch not found");
    }

    await sequelize.transaction(async (t) => {
      const existing = await ConversionRate.findOne({
        where: {
          tenantId: creator.tenantId,
          scopeKey,
          fromBucket: input.fromBucket,
          toBucket: input.toBucket,
        },
        transaction: t,
        lock: t.LOCK.UPDATE,
      });
      const values = {
        fromUnits: r2(input.fromUnits).toFixed(2),
        toUnits: r2(input.toUnits).toFixed(2),
        isEnabled: input.isEnabled,
        minFrom: r2(input.minFrom ?? 0).toFixed(2),
        maxFromPerTxn:
          input.maxFromPerTxn && input.maxFromPerTxn > 0
            ? r2(input.maxFromPerTxn).toFixed(2)
            : null,
        maxFromPerCardDay:
          input.maxFromPerCardDay && input.maxFromPerCardDay > 0
            ? r2(input.maxFromPerCardDay).toFixed(2)
            : null,
        updatedBy: creator.userId,
      };
      if (existing) {
        await existing.update(values as any, { transaction: t });
      } else {
        await ConversionRate.create(
          {
            tenantId: creator.tenantId,
            scopeKey,
            locationId: scopeKey === "TENANT" ? null : scopeKey,
            fromBucket: input.fromBucket,
            toBucket: input.toBucket,
            ...values,
          } as any,
          { transaction: t },
        );
      }

      // Re-check the round trip for every branch this change can reach.
      const targets: string[] =
        scopeKey === "TENANT"
          ? [
              "TENANT",
              ...(
                await ConversionRate.findAll({
                  where: {
                    tenantId: creator.tenantId,
                    scopeKey: { [Op.ne]: "TENANT" },
                  },
                  attributes: ["scopeKey"],
                  transaction: t,
                })
              ).map((r) => r.scopeKey),
            ]
          : [scopeKey];
      for (const target of Array.from(new Set(targets))) {
        const rows = await ConversionRate.findAll({
          where: {
            tenantId: creator.tenantId,
            scopeKey: {
              [Op.in]: target === "TENANT" ? ["TENANT"] : [target, "TENANT"],
            },
          },
          transaction: t,
        });
        const eff = CONV_DIRECTIONS.map((d) => {
          const loc = rows.find(
            (r) =>
              r.scopeKey === target &&
              target !== "TENANT" &&
              r.fromBucket === d.from &&
              r.toBucket === d.to,
          );
          if (loc) return toEff(d.from, d.to, loc, "location");
          return toEff(
            d.from,
            d.to,
            rows.find(
              (r) =>
                r.scopeKey === "TENANT" &&
                r.fromBucket === d.from &&
                r.toBucket === d.to,
            ),
            "tenant",
          );
        });
        this.assertNoArbitrage(
          eff,
          target === "TENANT" ? "Default rates" : "This branch's rates",
        );
      }
    });

    void this.auditRate(creator, scopeKey, input);
    return this.getRatesForSettings(
      creator.tenantId,
      scopeKey === "TENANT" ? null : scopeKey,
    );
  }

  /** Drop a branch's own rate for one direction so it follows the owner default again. */
  async removeBranchRate(
    creator: ConvCreator,
    locationId: string,
    from: ConvBucket,
    to: ConvBucket,
  ) {
    await ConversionRate.destroy({
      where: {
        tenantId: creator.tenantId,
        scopeKey: locationId,
        fromBucket: from,
        toBucket: to,
      },
    });
    return this.getRatesForSettings(creator.tenantId, locationId);
  }

  // ───────────────────────── preview + convert ────────────────────────────

  /** Pure maths used by both preview and the real thing. */
  private plan(
    card: { mainBalance: any; bonusBalance: any; ticketBalance: number },
    eff: EffRate[],
    source: ConvSource,
    amount: number,
    usedToday: Record<string, number>,
  ) {
    if (!(Number.isFinite(amount) && amount > 0)) {
      throw new BadRequestError("Enter how much to convert");
    }
    const get = (k: string) => eff.find((e) => e.key === k)!;
    const mainBal = Number(card.mainBalance);
    const bonusBal = Number(card.bonusBalance);
    const ticketBal = Number(card.ticketBalance);

    let toBucket: ConvBucket;
    let wanted: { bucket: ConvBucket; amount: number }[];
    if (source === "ticket") {
      toBucket = "bonus";
      if (!Number.isInteger(amount))
        throw new BadRequestError("Tickets must be a whole number");
      wanted = [{ bucket: "ticket", amount }];
    } else if (source === "bonus") {
      toBucket = "ticket";
      wanted = [{ bucket: "bonus", amount: r2(amount) }];
    } else if (source === "main") {
      toBucket = "ticket";
      wanted = [{ bucket: "main", amount: r2(amount) }];
    } else {
      toBucket = "ticket";
      const a = r2(amount);
      const fromBonus = Math.min(a, bonusBal);
      const fromMain = r2(a - fromBonus);
      wanted = [];
      if (fromBonus > 0)
        wanted.push({ bucket: "bonus", amount: r2(fromBonus) });
      if (fromMain > 0) wanted.push({ bucket: "main", amount: fromMain });
    }

    const parts: {
      bucket: ConvBucket;
      requested: number;
      used: number;
      gained: number;
      rate: { fromUnits: number; toUnits: number };
    }[] = [];

    for (const w of wanted) {
      const rate = get(dirKey(w.bucket, toBucket));
      const label =
        w.bucket === "ticket"
          ? "Tickets → Bonus"
          : w.bucket === "bonus"
            ? "Bonus → Tickets"
            : "Main → Tickets";
      if (!rate.configured) {
        throw new BadRequestError(
          `${label} is not set up yet. Ask the owner to set a rate.`,
        );
      }
      if (!rate.isEnabled) {
        throw new BadRequestError(`${label} is switched off for this branch.`);
      }
      const bal =
        w.bucket === "ticket"
          ? ticketBal
          : w.bucket === "bonus"
            ? bonusBal
            : mainBal;
      if (w.amount > bal + 0.004) {
        throw new BadRequestError(
          `Card has only ${w.bucket === "ticket" ? bal + " tickets" : "₹" + bal.toFixed(2) + " " + w.bucket} available`,
        );
      }
      if (w.amount + 1e-9 < rate.minFrom) {
        throw new BadRequestError(`${label}: minimum is ${rate.minFrom}`);
      }
      if (rate.maxFromPerTxn != null && w.amount > rate.maxFromPerTxn + 1e-9) {
        throw new BadRequestError(
          `${label}: maximum per conversion is ${rate.maxFromPerTxn}`,
        );
      }
      if (rate.maxFromPerCardDay != null) {
        const left = rate.maxFromPerCardDay - (usedToday[rate.key] ?? 0);
        if (w.amount > left + 1e-9) {
          throw new BadRequestError(
            `${label}: this card can convert only ${Math.max(0, r2(left))} more today (daily limit ${rate.maxFromPerCardDay})`,
          );
        }
      }

      const rawTo = (w.amount * rate.toUnits) / rate.fromUnits;
      const gained =
        toBucket === "ticket" ? Math.floor(rawTo + 1e-9) : floor2(rawTo);
      if (gained <= 0) {
        throw new BadRequestError(
          `${label}: ${w.amount} is too small to convert at this rate (${rate.fromUnits} = ${rate.toUnits})`,
        );
      }
      // Only take what is really needed for the whole units gained; the rest stays.
      let used = (gained * rate.fromUnits) / rate.toUnits;
      used = w.bucket === "ticket" ? Math.ceil(used - 1e-9) : ceil2(used);
      if (used > w.amount) used = w.amount;
      parts.push({
        bucket: w.bucket,
        requested: w.amount,
        used,
        gained,
        rate: { fromUnits: rate.fromUnits, toUnits: rate.toUnits },
      });
    }

    const totalGained =
      toBucket === "ticket"
        ? parts.reduce((s, p) => s + p.gained, 0)
        : r2(parts.reduce((s, p) => s + p.gained, 0));
    return { toBucket, parts, totalGained };
  }

  private async usedToday(
    cardId: string,
    businessDate: string,
    t?: Transaction,
  ) {
    const rows = await CardConversion.findAll({
      where: { cardId, businessDate, reversedAt: null },
      transaction: t,
    });
    const out: Record<string, number> = {};
    for (const r of rows) {
      try {
        const p = JSON.parse(r.parts);
        for (const part of p.parts ?? []) {
          const k = dirKey(part.bucket, p.toBucket);
          out[k] = (out[k] ?? 0) + Number(part.used);
        }
      } catch {
        /* ignore a malformed row */
      }
    }
    return out;
  }

  async getContext(creator: ConvCreator, cardId: string, locationId: string) {
    assertBranch(creator, locationId);
    const card = await cardRepository.findByIdForTenant(
      creator.tenantId,
      cardId,
    );
    if (!card) throw new NotFoundError("Card not found");
    const eff = await this.getEffectiveRates(creator.tenantId, locationId);
    const used = await this.usedToday(card.id, istTodayISO());
    const customer = card.customerId
      ? await Customer.findByPk(card.customerId, {
          attributes: ["id", "name", "phone"],
        })
      : null;
    return {
      cardId: card.id,
      rfidUid: card.rfidUid,
      cardType: card.cardType,
      status: card.status,
      customer: customer
        ? { id: customer.id, name: customer.name, phone: customer.phone }
        : null,
      mainBalance: Number(card.mainBalance),
      bonusBalance: Number(card.bonusBalance),
      ticketBalance: card.ticketBalance,
      rates: eff,
      usedToday: used,
      note: "Spending order on a card is: package → main → bonus, so converted bonus is spent after main.",
    };
  }

  private async prepare(
    creator: ConvCreator,
    cardId: string,
    data: ConvertInput,
    t?: Transaction,
  ) {
    const card = t
      ? await cardRepository.findByIdForUpdate(creator.tenantId, cardId, t)
      : await cardRepository.findByIdForTenant(creator.tenantId, cardId);
    if (!card) throw new NotFoundError("Card not found");
    if (card.cardType !== "customer") {
      throw new BadRequestError("Only a customer card can be converted");
    }
    if (!card.customerId)
      throw new BadRequestError("This card isn't linked to a customer");
    if (card.status !== "active") {
      throw new BadRequestError(
        `This card is ${card.status} - conversion isn't possible`,
      );
    }
    const eff = await this.getEffectiveRates(creator.tenantId, data.locationId);
    const used = await this.usedToday(card.id, istTodayISO(), t);
    const plan = this.plan(
      card as any,
      eff,
      data.source,
      Number(data.amount),
      used,
    );
    return { card, plan };
  }

  /** Shows exactly what will happen, changes nothing. */
  async preview(creator: ConvCreator, cardId: string, data: ConvertInput) {
    assertBranch(creator, data.locationId);
    const { card, plan } = await this.prepare(creator, cardId, data);
    return this.shape(card as any, plan);
  }

  private shape(card: any, plan: ReturnType<CardConversionService["plan"]>) {
    const main = Number(card.mainBalance);
    const bonus = Number(card.bonusBalance);
    const tickets = Number(card.ticketBalance);
    let m = main,
      b = bonus,
      k = tickets;
    for (const p of plan.parts) {
      if (p.bucket === "main") m = r2(m - p.used);
      if (p.bucket === "bonus") b = r2(b - p.used);
      if (p.bucket === "ticket") k -= p.used;
    }
    if (plan.toBucket === "bonus") b = r2(b + plan.totalGained);
    else k += plan.totalGained;
    return {
      toBucket: plan.toBucket,
      parts: plan.parts,
      totalGained: plan.totalGained,
      before: { main, bonus, tickets },
      after: { main: m, bonus: b, tickets: k },
      leftover: plan.parts.map((p) => ({
        bucket: p.bucket,
        stays: r2(p.requested - p.used),
      })),
    };
  }

  async convert(creator: ConvCreator, cardId: string, data: ConvertInput) {
    assertBranch(creator, data.locationId);
    const clientRequestId = data.clientRequestId?.trim() || null;
    if (clientRequestId) {
      const dup = await CardConversion.findOne({
        where: { tenantId: creator.tenantId, clientRequestId },
      });
      if (dup) return { ...(await this.present(dup)), duplicate: true };
    }

    let row: CardConversion;
    try {
      row = await this.convertTx(creator, cardId, data, clientRequestId);
    } catch (e: any) {
      // identical request landed at the same moment - hand back the first result
      if (clientRequestId && e?.name === "SequelizeUniqueConstraintError") {
        const dup = await CardConversion.findOne({
          where: { tenantId: creator.tenantId, clientRequestId },
        });
        if (dup) return { ...(await this.present(dup)), duplicate: true };
      }
      throw e;
    }

    void this.audit(creator, row, "Card conversion");
    return { ...(await this.present(row)), duplicate: false };
  }

  private async convertTx(
    creator: ConvCreator,
    cardId: string,
    data: ConvertInput,
    clientRequestId: string | null,
  ): Promise<CardConversion> {
    return sequelize.transaction(async (t) => {
      const { card, plan } = await this.prepare(creator, cardId, data, t);
      const after = this.shape(card as any, plan).after;

      await card.update(
        {
          mainBalance: after.main.toFixed(2),
          bonusBalance: after.bonus.toFixed(2),
          ticketBalance: after.tickets,
        } as any,
        { transaction: t },
      );

      const convId = randomUUID();
      const number = await this.uniqueNumber(t);
      // deltas
      let dm = 0,
        db = 0,
        dk = 0;
      for (const p of plan.parts) {
        if (p.bucket === "main") dm -= p.used;
        if (p.bucket === "bonus") db -= p.used;
        if (p.bucket === "ticket") dk -= p.used;
      }
      if (plan.toBucket === "bonus") db += plan.totalGained;
      else dk += plan.totalGained;

      const txn = await walletTransactionRepository.createWithinTransaction(
        creator.tenantId,
        {
          cardId: card.id,
          locationId: data.locationId,
          cashierId: creator.userId,
          type: "conversion",
          amountMain: r2(dm).toFixed(2),
          amountBonus: r2(db).toFixed(2),
          amountTickets: dk,
          discountPct: "0.00",
          finalAmount: "0.00",
          paymentMode: null,
          packageId: null,
          referenceId: `conversion-${convId}`,
          balanceAfterMain: after.main.toFixed(2),
          balanceAfterBonus: after.bonus.toFixed(2),
          balanceAfterTickets: after.tickets,
        },
        t,
      );

      return CardConversion.create(
        {
          id: convId,
          tenantId: creator.tenantId,
          locationId: data.locationId,
          cardId: card.id,
          customerId: card.customerId,
          conversionNumber: number,
          clientRequestId,
          toBucket: plan.toBucket,
          totalTo: plan.totalGained.toFixed(2),
          parts: JSON.stringify({ toBucket: plan.toBucket, parts: plan.parts }),
          walletTransactionId: txn.id,
          performedBy: creator.userId,
          businessDate: istTodayISO(),
        } as any,
        { transaction: t },
      );
    });
  }

  // ───────────────────────── same-day reversal ────────────────────────────

  async reverse(creator: ConvCreator, conversionId: string, reason: string) {
    const why = (reason ?? "").trim();
    if (why.length < 3)
      throw new BadRequestError("Please write the reason for reversing");

    const row = await sequelize.transaction(async (t) => {
      const conv = await CardConversion.findOne({
        where: { id: conversionId, tenantId: creator.tenantId },
        transaction: t,
        lock: t.LOCK.UPDATE,
      });
      if (!conv) throw new NotFoundError("Conversion not found");
      assertBranch(creator, conv.locationId);
      if (conv.reversedAt)
        throw new BadRequestError("This conversion is already reversed");
      if (conv.businessDate !== istTodayISO()) {
        throw new BadRequestError(
          "A conversion can only be reversed on the same day",
        );
      }
      const card = await cardRepository.findByIdForUpdate(
        creator.tenantId,
        conv.cardId,
        t,
      );
      if (!card) throw new NotFoundError("Card not found");

      const parsed = JSON.parse(conv.parts) as {
        toBucket: ConvBucket;
        parts: { bucket: ConvBucket; used: number }[];
      };
      const gained = Number(conv.totalTo);
      let main = Number(card.mainBalance);
      let bonus = Number(card.bonusBalance);
      let tickets = Number(card.ticketBalance);

      if (parsed.toBucket === "bonus") {
        if (bonus + 1e-9 < gained) {
          throw new BadRequestError(
            "The converted bonus has already been spent, so this can't be reversed",
          );
        }
        bonus = r2(bonus - gained);
      } else {
        if (tickets < gained) {
          throw new BadRequestError(
            "The converted tickets have already been spent, so this can't be reversed",
          );
        }
        tickets -= gained;
      }
      let dm = 0,
        db = parsed.toBucket === "bonus" ? -gained : 0,
        dk = parsed.toBucket === "ticket" ? -gained : 0;
      for (const p of parsed.parts) {
        if (p.bucket === "main") {
          main = r2(main + p.used);
          dm += p.used;
        } else if (p.bucket === "bonus") {
          bonus = r2(bonus + p.used);
          db += p.used;
        } else {
          tickets += p.used;
          dk += p.used;
        }
      }

      await card.update(
        {
          mainBalance: main.toFixed(2),
          bonusBalance: bonus.toFixed(2),
          ticketBalance: tickets,
        } as any,
        { transaction: t },
      );
      await walletTransactionRepository.createWithinTransaction(
        creator.tenantId,
        {
          cardId: card.id,
          locationId: conv.locationId,
          cashierId: creator.userId,
          type: "conversion",
          amountMain: r2(dm).toFixed(2),
          amountBonus: r2(db).toFixed(2),
          amountTickets: dk,
          discountPct: "0.00",
          finalAmount: "0.00",
          paymentMode: null,
          packageId: null,
          referenceId: `conversion-reversal-${conv.id}`,
          balanceAfterMain: main.toFixed(2),
          balanceAfterBonus: bonus.toFixed(2),
          balanceAfterTickets: tickets,
        },
        t,
      );
      await conv.update(
        {
          reversedAt: new Date(),
          reversedBy: creator.userId,
          reversalReason: why.slice(0, 300),
        } as any,
        { transaction: t },
      );
      return conv;
    });

    void this.audit(creator, row, "Card conversion reversed");
    return this.present(row);
  }

  // ───────────────────────── history ──────────────────────────────────────

  async list(
    creator: ConvCreator,
    q: {
      locationId?: string;
      cardId?: string;
      from?: string;
      to?: string;
      page?: number;
      pageSize?: number;
    },
  ) {
    const where: any = { tenantId: creator.tenantId };
    if (creator.role !== "tenant_super_admin") {
      const own = creator.locationIds;
      if (q.locationId && !own.includes(q.locationId)) {
        throw new ForbiddenError("You can only view your own branch");
      }
      where.locationId = q.locationId ? q.locationId : { [Op.in]: own };
    } else if (q.locationId) {
      where.locationId = q.locationId;
    }
    if (q.cardId) where.cardId = q.cardId;
    if (q.from || q.to) {
      where.businessDate = {
        ...(q.from ? { [Op.gte]: q.from } : {}),
        ...(q.to ? { [Op.lte]: q.to } : {}),
      };
    }
    // query-string values arrive as text
    const page = Math.max(Number(q.page) || 1, 1);
    const pageSize = Math.min(Math.max(Number(q.pageSize) || 25, 1), 100);
    const { rows, count } = await CardConversion.findAndCountAll({
      where,
      order: [["created_at", "DESC"]],
      limit: pageSize,
      offset: (page - 1) * pageSize,
    });
    const items = [];
    for (const r of rows) items.push(await this.present(r));
    return { items, total: count, page, pageSize };
  }

  private async present(r: CardConversion) {
    const [customer, by] = await Promise.all([
      r.customerId
        ? Customer.findByPk(r.customerId, { attributes: ["name", "phone"] })
        : null,
      r.performedBy
        ? User.findByPk(r.performedBy, { attributes: ["name"] })
        : null,
    ]);
    let detail: any = null;
    try {
      detail = JSON.parse(r.parts);
    } catch {
      detail = null;
    }
    return {
      id: r.id,
      conversionNumber: r.conversionNumber,
      locationId: r.locationId,
      cardId: r.cardId,
      customerName: (customer as any)?.name ?? null,
      customerPhone: (customer as any)?.phone ?? null,
      toBucket: r.toBucket,
      totalTo: Number(r.totalTo),
      parts: detail?.parts ?? [],
      performedBy: (by as any)?.name ?? null,
      businessDate: r.businessDate,
      createdAt: r.createdAt,
      reversed: !!r.reversedAt,
      reversedAt: r.reversedAt,
      reversalReason: r.reversalReason,
    };
  }

  private async uniqueNumber(t: Transaction): Promise<string> {
    for (let i = 0; i < 6; i++) {
      const n = makeDocNumber("CV");
      const clash = await CardConversion.findOne({
        where: { conversionNumber: n },
        transaction: t,
      });
      if (!clash) return n;
    }
    throw new BadRequestError(
      "Could not generate a conversion number, please try again",
    );
  }

  private async audit(creator: ConvCreator, r: CardConversion, label: string) {
    try {
      const u = await User.findByPk(creator.userId, { attributes: ["name"] });
      await auditLogService.log({
        tenantId: creator.tenantId,
        locationId: r.locationId,
        actorId: creator.userId,
        actorName: (u as any)?.name ?? null,
        actorRole: creator.role,
        action: "create",
        entityType: "money.card_conversion",
        entityId: r.id,
        summary: `${label} ${r.conversionNumber}: +${r.totalTo} ${r.toBucket}`,
        meta: {
          cardId: r.cardId,
          toBucket: r.toBucket,
          totalTo: Number(r.totalTo),
          parts: r.parts,
        },
      } as any);
    } catch {
      /* auditing must never affect the conversion */
    }
  }

  private async auditRate(
    creator: ConvCreator,
    scopeKey: string,
    input: RateInput,
  ) {
    try {
      const u = await User.findByPk(creator.userId, { attributes: ["name"] });
      await auditLogService.log({
        tenantId: creator.tenantId,
        locationId: scopeKey === "TENANT" ? null : scopeKey,
        actorId: creator.userId,
        actorName: (u as any)?.name ?? null,
        actorRole: creator.role,
        action: "update",
        entityType: "money.conversion_rate",
        entityId: scopeKey,
        summary: `Conversion rate ${input.fromBucket}→${input.toBucket} ${input.fromUnits}=${input.toUnits} (${input.isEnabled ? "on" : "off"}) for ${scopeKey === "TENANT" ? "all branches" : "one branch"}`,
        meta: input,
      } as any);
    } catch {
      /* never affects the save */
    }
  }
}

export default new CardConversionService();
