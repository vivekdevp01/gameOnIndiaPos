// src/services/card.service.ts
import sequelize from "../db/models/sequelize";
import { v4 as uuidv4 } from "uuid";
import cardRepository from "../repositories/card.repository";
import customerRepository from "../repositories/customer.repository";
import { LocationRepository } from "../repositories/location.repository";
import walletTransactionRepository from "../repositories/wallettrnasaction.repository";
import packageRepository from "../repositories/package.repository";
import {
  IssueCardDTO,
  RegisterCustomerWithCardDTO,
  ReissueCardDTO,
} from "../dto/card.dto";
import { RechargeCardDTO } from "../dto/wallet.dto";
import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from "../utils/errors/app.error";
import Card from "../db/models/card";

const locationRepository = new LocationRepository();
interface CreatorContext {
  tenantId: string;
  userId: string;
  role: string;
  locationIds: string[];
}

class CardService {
  async lookupByRfid(tenantId: string, rfidUid: string) {
    const card = await cardRepository.findByRfidForTenant(tenantId, rfidUid);
    if (!card) {
      throw new NotFoundError("No card registered for this RFID yet");
    }
    return this.enrichWithCustomerAndLocation(tenantId, card);
  }

  async issueCard(creator: CreatorContext, data: IssueCardDTO) {
    await this.assertLocationAllowed(creator, data.locationId);

    const customer = await customerRepository.findByIdForTenant(
      creator.tenantId,
      data.customerId,
    );
    if (!customer) {
      throw new NotFoundError("Customer not found");
    }

    const rfidTaken = await cardRepository.isRfidTaken(
      creator.tenantId,
      data.rfidUid,
    );
    if (rfidTaken) {
      throw new ConflictError(
        `RFID "${data.rfidUid}" is already registered to a card`,
      );
    }

    const card = await cardRepository.createForTenant(creator.tenantId, {
      customerId: data.customerId,
      issuedLocationId: data.locationId,
      rfidUid: data.rfidUid,
      expireDate: data.expireDate ?? this.defaultExpireDate(),
      mainBalance: String(data.initialMainAmount ?? 0),
      bonusBalance: String(data.initialBonusAmount ?? 0),
      legacyGuid: null,
    } as any);

    return this.toSummary(card);
  }

  // Replaces a lost card - locks the old card row, moves its balance and
  // ticket count to a brand new card, and marks the old one "lost", all
  // inside one transaction. The customer never loses money to a
  // misplaced card.
  async reissueCard(creator: CreatorContext, data: ReissueCardDTO) {
    await this.assertLocationAllowed(creator, data.locationId);

    const rfidTaken = await cardRepository.isRfidTaken(
      creator.tenantId,
      data.newRfidUid,
    );
    if (rfidTaken) {
      throw new ConflictError(
        `RFID "${data.newRfidUid}" is already registered to a card`,
      );
    }

    const result = await sequelize.transaction(async (transaction) => {
      const oldCard = await cardRepository.findByIdForUpdate(
        creator.tenantId,
        data.oldCardId,
        transaction,
      );
      if (!oldCard) {
        throw new NotFoundError("Card not found");
      }
      if (oldCard.status === "lost") {
        throw new BadRequestError("This card has already been reported lost");
      }

      const carryOverMain = oldCard.mainBalance;
      const carryOverBonus = oldCard.bonusBalance;
      const carryOverTickets = oldCard.ticketBalance; // was: oldCard.points

      await cardRepository.updateForTenant(
        creator.tenantId,
        oldCard.id,
        {
          status: "lost",
          mainBalance: "0.00",
          bonusBalance: "0.00",
          ticketBalance: 0, // was: points: 0
        } as any,
        { transaction },
      );

      const newCard = await cardRepository.createForTenant(
        creator.tenantId,
        {
          customerId: oldCard.customerId,
          issuedLocationId: data.locationId,
          rfidUid: data.newRfidUid,
          mainBalance: carryOverMain,
          bonusBalance: carryOverBonus,
          ticketBalance: carryOverTickets, // was: points: carryOverPoints
          expireDate: oldCard.expireDate,
          legacyGuid: null,
        } as any,
        { transaction },
      );

      return newCard;
    });

    return this.enrichWithCustomerAndLocation(creator.tenantId, result);
  }

  async recharge(
    creator: CreatorContext,
    cardId: string,
    data: RechargeCardDTO,
  ) {
    await this.assertLocationAllowed(creator, data.locationId);

    const referenceId = data.referenceId ?? uuidv4();
    const alreadyProcessed = await walletTransactionRepository.referenceExists(
      creator.tenantId,
      referenceId,
    );
    if (alreadyProcessed) {
      throw new ConflictError(
        `Transaction "${referenceId}" was already processed - not applying it twice`,
      );
    }

    if (data.packageId) {
      const pkg = await packageRepository.findByIdForTenant(
        creator.tenantId,
        data.packageId,
      );
      if (!pkg) {
        throw new BadRequestError(
          `Package ${data.packageId} not found for this tenant`,
        );
      }
    }

    const result = await sequelize.transaction(async (transaction) => {
      const card = await cardRepository.findByIdForUpdate(
        creator.tenantId,
        cardId,
        transaction,
      );
      if (!card) {
        throw new NotFoundError("Card not found");
      }
      if (card.status !== "active") {
        throw new BadRequestError(`Card is ${card.status}, cannot recharge`);
      }

      const amountMain = data.amountMain;
      const amountBonus = data.amountBonus ?? 0;
      const discountPct = data.discountPct ?? 0;
      const finalAmount = Number(
        (amountMain * (1 - discountPct / 100)).toFixed(2),
      );

      const newMainBalance = Number(
        (parseFloat(card.mainBalance) + amountMain).toFixed(2),
      );
      const newBonusBalance = Number(
        (parseFloat(card.bonusBalance) + amountBonus).toFixed(2),
      );

      await cardRepository.updateForTenant(
        creator.tenantId,
        cardId,
        {
          mainBalance: newMainBalance.toFixed(2),
          bonusBalance: newBonusBalance.toFixed(2),
          lastPunchAt: new Date(),
        } as any,
        { transaction },
      );

      const tx = await walletTransactionRepository.createWithinTransaction(
        creator.tenantId,
        {
          cardId,
          locationId: data.locationId,
          cashierId: creator.userId,
          type: "recharge",
          amountMain: amountMain.toFixed(2),
          amountBonus: amountBonus.toFixed(2),
          amountTickets: 0,
          discountPct: discountPct.toFixed(2),
          finalAmount: finalAmount.toFixed(2),
          paymentMode: data.paymentMode,
          packageId: data.packageId ?? null,
          referenceId,
          balanceAfterMain: newMainBalance.toFixed(2),
          balanceAfterBonus: newBonusBalance.toFixed(2),
          balanceAfterTickets: card.ticketBalance,
        },
        transaction,
      );

      return { card, tx };
    });

    return {
      transactionId: result.tx.id,
      finalAmount: result.tx.finalAmount,
      newMainBalance: result.tx.balanceAfterMain,
      newBonusBalance: result.tx.balanceAfterBonus,
    };
  }

  async getTransactionHistory(tenantId: string, cardId: string) {
    return walletTransactionRepository.findByCardForTenant(tenantId, cardId);
  }

  async registerCustomerWithCard(
    creator: CreatorContext,
    data: RegisterCustomerWithCardDTO,
  ) {
    await this.assertLocationAllowed(creator, data.locationId);

    const location = await locationRepository.findByIdForTenant(
      creator.tenantId,
      data.locationId,
    );
    if (!location) {
      throw new BadRequestError(
        `Location ${data.locationId} not found for this tenant`,
      );
    }

    const rfidTaken = await cardRepository.isRfidTaken(
      creator.tenantId,
      data.rfidUid,
    );
    if (rfidTaken) {
      throw new ConflictError(
        `RFID "${data.rfidUid}" is already registered to a card`,
      );
    }

    const result = await sequelize.transaction(async (transaction) => {
      const customer = await customerRepository.createForTenant(
        creator.tenantId,
        {
          locationId: data.locationId,
          name: data.name,
          phone: data.phone,
          email: data.email ?? null,
          dob: data.dob ?? null,
          createdBy: creator.userId,
          legacyGuid: null,
        } as any,
        { transaction },
      );

      const card = await cardRepository.createForTenant(
        creator.tenantId,
        {
          customerId: customer.id,
          issuedLocationId: data.locationId,
          rfidUid: data.rfidUid,
          expireDate: data.expireDate ?? this.defaultExpireDate(),
          mainBalance: String(data.initialMainAmount ?? 0),
          bonusBalance: String(data.initialBonusAmount ?? 0),
          legacyGuid: null,
        } as any,
        { transaction },
      );

      return { customer, card };
    });

    return {
      customer: {
        id: result.customer.id,
        name: result.customer.name,
        phone: result.customer.phone,
      },
      card: this.toSummary(result.card),
    };
  }

  private async assertLocationAllowed(
    creator: CreatorContext,
    locationId: string,
  ) {
    if (
      creator.role !== "tenant_super_admin" &&
      !creator.locationIds.includes(locationId)
    ) {
      throw new ForbiddenError("You can only issue cards at your own branch");
    }
  }

  private defaultExpireDate(): string {
    const date = new Date();
    date.setFullYear(date.getFullYear() + 1);
    return date.toISOString().slice(0, 10);
  }

  private toSummary(card: Card) {
    return {
      id: card.id,
      customerId: card.customerId,
      rfidUid: card.rfidUid,
      mainBalance: card.mainBalance,
      bonusBalance: card.bonusBalance,
      ticketBalance: card.ticketBalance, // was: points: card.points
      status: card.status,
      expireDate: card.expireDate,
      lastPunchAt: card.lastPunchAt,
    };
  }

  private async enrichWithCustomerAndLocation(tenantId: string, card: Card) {
    const [customer, location] = await Promise.all([
      customerRepository.findByIdForTenant(tenantId, card.customerId),
      locationRepository.findByIdForTenant(tenantId, card.issuedLocationId),
    ]);

    return {
      ...this.toSummary(card),
      customerName: customer?.name ?? null,
      customerPhone: customer?.phone ?? null,
      locationId: card.issuedLocationId,
      locationName: location?.name ?? null,
    };
  }
}

export default new CardService();
