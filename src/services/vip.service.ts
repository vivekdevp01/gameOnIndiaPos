// NEW FILE - src/services/vip.service.ts
//
// One place for "who is VIP and why".
//
// customers.vip_mode:
//   'auto' (default) - the existing automatic rule decides: a recharge of
//                      >= the branch's vipThreshold makes the customer VIP,
//                      a smaller one removes it (unchanged behaviour).
//   'on'             - superadmin forced VIP. Automatic rule never touches it.
//   'off'            - superadmin forced NON-VIP. Automatic rule never touches it.
//
// customers.is_vip stays the single flag every other screen / API / reader
// already reads, so nothing else in the app has to change.
import { Transaction } from "sequelize";
import Customer from "../db/models/customer";
import Card from "../db/models/card";
import Location from "../db/models/location";
import WalletTransaction from "../db/models/walletTransaction";
import sequelize from "../db/models/sequelize";
import auditLogService from "./auditLog.service";
import { NotFoundError } from "../utils/errors/app.error";

export type VipMode = "auto" | "on" | "off";

interface ActorContext {
  tenantId: string;
  userId?: string | null;
  role?: string | null;
}

class VipService {
  // The automatic rule, recomputed from what is STILL valid: the customer's
  // most recent recharge that has not been reversed. Used after a reversal
  // (a mistaken Rs 30,000 recharge that was reversed must not leave the
  // customer VIP) and when a superadmin switches a customer back to 'auto'.
  // Never touches a customer whose mode is 'on' / 'off'.
  async recomputeAutoWithinTransaction(
    tenantId: string,
    customerId: string,
    transaction: Transaction,
  ): Promise<boolean | null> {
    const customer = await Customer.findOne({
      where: { id: customerId, tenantId },
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!customer) return null;
    if ((customer.vipMode ?? "auto") !== "auto") return customer.isVip;

    const cards = await Card.findAll({
      where: { tenantId, customerId },
      attributes: ["id"],
      transaction,
    });
    let shouldBeVip = false;
    if (cards.length > 0) {
      const latest = await WalletTransaction.findOne({
        where: {
          tenantId,
          cardId: cards.map((c) => c.id),
          type: "recharge",
          isReversed: false,
        } as any,
        order: [
          ["createdAt", "DESC"],
          ["id", "DESC"],
        ],
        transaction,
      });
      if (latest) {
        const location = await Location.findOne({
          where: { id: latest.locationId, tenantId },
          transaction,
        });
        const threshold = Number(location?.vipThreshold ?? 10000);
        shouldBeVip = Number(latest.amountMain) >= threshold;
      }
    }
    if (customer.isVip !== shouldBeVip) {
      await customer.update({ isVip: shouldBeVip }, { transaction });
    }
    return shouldBeVip;
  }

  // Superadmin only (enforced by the route). Works for any customer, any time.
  async setMode(actor: ActorContext, customerId: string, mode: VipMode) {
    const result = await sequelize.transaction(async (transaction) => {
      const customer = await Customer.findOne({
        where: { id: customerId, tenantId: actor.tenantId },
        transaction,
        lock: transaction.LOCK.UPDATE,
      });
      if (!customer) throw new NotFoundError("Customer not found");

      const before = {
        isVip: customer.isVip,
        vipMode: customer.vipMode ?? "auto",
      };
      if (mode === "on") {
        await customer.update({ vipMode: "on", isVip: true }, { transaction });
      } else if (mode === "off") {
        await customer.update(
          { vipMode: "off", isVip: false },
          { transaction },
        );
      } else {
        await customer.update({ vipMode: "auto" }, { transaction });
        await this.recomputeAutoWithinTransaction(
          actor.tenantId,
          customerId,
          transaction,
        );
        await customer.reload({ transaction });
      }
      return { customer, before };
    });

    const { customer, before } = result;
    await auditLogService.log({
      tenantId: actor.tenantId,
      locationId: customer.locationId,
      actorId: actor.userId ?? null,
      actorRole: actor.role ?? null,
      action: "update",
      entityType: "customer",
      entityId: customer.id,
      summary:
        `VIP for "${customer.name}" set to ${mode.toUpperCase()} ` +
        `(was ${before.vipMode}, VIP ${before.isVip ? "yes" : "no"} -> ${customer.isVip ? "yes" : "no"})`.slice(
          0,
          300,
        ),
      meta: {
        event: "vip_mode_changed",
        before,
        after: { isVip: customer.isVip, vipMode: mode },
      },
    } as any);

    return {
      id: customer.id,
      isVip: customer.isVip,
      vipMode: customer.vipMode,
    };
  }
}

export default new VipService();
