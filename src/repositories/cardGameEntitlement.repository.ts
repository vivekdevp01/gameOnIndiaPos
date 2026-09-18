import { Transaction, Op } from "sequelize";
import CardGameEntitlement from "../db/models/cardEntitlement";

class CardGameEntitlementRepository {
  async findActiveForCardAndDevice(
    tenantId: string,
    cardId: string,
    deviceId: string,
  ) {
    return CardGameEntitlement.findOne({
      where: {
        tenantId,
        cardId,
        isActive: true,
        [Op.or]: [{ deviceId }, { deviceId: null }],
      },
    });
  }

  async findActiveForCardAndDeviceForUpdate(
    tenantId: string,
    cardId: string,
    deviceId: string,
    transaction: Transaction,
  ) {
    return CardGameEntitlement.findOne({
      where: {
        tenantId,
        cardId,
        isActive: true,
        [Op.or]: [{ deviceId }, { deviceId: null }],
      },
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
  }

  async incrementPlaysUsed(entitlementId: string, transaction: Transaction) {
    await CardGameEntitlement.increment("playsUsed", {
      by: 1,
      where: { id: entitlementId },
      transaction,
    });
  }

  // NEW - used any time a card's device list changes: initial issue
  // (master gets one deviceId: null row, everyone else gets one row
  // per selected device), an edit, or a party reset. Rows are never
  // deleted - this keeps history intact.
  async deactivateAllForCard(
    tenantId: string,
    cardId: string,
    transaction: Transaction,
  ) {
    await CardGameEntitlement.update(
      { isActive: false },
      { where: { tenantId, cardId, isActive: true }, transaction },
    );
  }

  async createManyForCard(
    tenantId: string,
    cardId: string,
    entitlements: Array<{ deviceId: string | null; maxPlays?: number | null }>,
    transaction: Transaction,
  ) {
    await CardGameEntitlement.bulkCreate(
      entitlements.map((e) => ({
        tenantId,
        cardId,
        deviceId: e.deviceId,
        maxPlays: e.maxPlays ?? null,
      })),
      { transaction },
    );
  }
}

export default new CardGameEntitlementRepository();
