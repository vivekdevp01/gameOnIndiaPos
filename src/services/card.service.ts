import sequelize from "../db/models/sequelize";
import cardRepository from "../repositories/card.repository";
import customerRepository from "../repositories/customer.repository";
import { LocationRepository } from "../repositories/location.repository";
import {
  IssueCardDTO,
  RegisterCustomerWithCardDTO,
  ReissueCardDTO,
} from "../dto/card.dto";
import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from "../utils/errors/app.error";
import Card from "../db/models/card";

interface CreatorContext {
  tenantId: string;
  userId: string;
  role: string;
  locationIds: string[];
}
const locationRepository = new LocationRepository();

class CardService {
  // The lookup the frontend calls right after a tap auto-fills the RFID
  // field - answers "does this card already exist" so the UI knows
  // whether to show the customer's balance or the registration form.
  async lookupByRfid(tenantId: string, rfidUid: string) {
    const card = await cardRepository.findByRfidForTenant(tenantId, rfidUid);
    if (!card) {
      throw new NotFoundError("No card registered for this RFID yet");
    }
    return this.toSummary(card);
  }

  // Issue an additional/replacement card to a customer who already exists.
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
      expireDate: data.expireDate ?? null,
      legacyGuid: null,
    } as any);

    return this.toSummary(card);
  }
  // Replaces a lost card - locks the old card row, moves its balance and
  // points to a brand new card, and marks the old one "lost", all inside
  // one transaction. The customer never loses money to a misplaced card.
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
      // Row-locked read - stops a recharge or deduction from landing on
      // this card between the read here and the update below.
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
      const carryOverPoints = oldCard.points;

      await cardRepository.updateForTenant(
        creator.tenantId,
        oldCard.id,
        {
          status: "lost",
          mainBalance: "0.00",
          bonusBalance: "0.00",
          points: 0,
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
          points: carryOverPoints,
          expireDate: oldCard.expireDate,
          legacyGuid: null,
        } as any,
        { transaction },
      );

      return newCard;
    });

    return this.toSummary(result);
  }
  // The one-screen "tap card, fill form, submit" flow - customer AND
  // card are created together, inside a single database transaction.
  // If anything fails (duplicate RFID, invalid location), NEITHER row
  // is left behind - there's no such thing as a customer with no card
  // or a card with no owner as a result of this method.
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
          expireDate: null,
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

  private toSummary(card: Card) {
    return {
      id: card.id,
      customerId: card.customerId,
      rfidUid: card.rfidUid,
      mainBalance: card.mainBalance,
      bonusBalance: card.bonusBalance,
      points: card.points,
      status: card.status,
      expireDate: card.expireDate,
      lastPunchAt: card.lastPunchAt,
    };
  }
}

export default new CardService();
