// import sequelize from "../db/models/sequelize";
// import Location from "../db/models/location";
// import { NotFoundError, ForbiddenError } from "../utils/errors/app.error";
// import { UpdateLocationReceiptSettingsDTO } from "../dto/locationReceiptSettings.dto";

// interface CreatorContext {
//   tenantId: string;
//   role: string;
//   locationIds: string[];
// }

// class LocationReceiptSettingsService {
//   private assertSettingsAccess(creator: CreatorContext, locationId: string) {
//     if (creator.role === "tenant_super_admin") return;
//     if (
//       creator.role === "location_admin" &&
//       creator.locationIds.includes(locationId)
//     )
//       return;
//     throw new ForbiddenError("You don't have access to this branch's settings");
//   }

//   // Looser check for consuming the bill counter - a cashier actually
//   // running a recharge needs this too, not just managers.
//   private assertGenerateAccess(creator: CreatorContext, locationId: string) {
//     if (creator.role === "tenant_super_admin") return;
//     if (creator.locationIds.includes(locationId)) return;
//     throw new ForbiddenError(
//       "You don't have access to generate bills for this branch",
//     );
//   }

//   async get(creator: CreatorContext, locationId: string) {
//     this.assertSettingsAccess(creator, locationId);
//     const location = await Location.findOne({
//       where: { id: locationId, tenantId: creator.tenantId },
//     });
//     if (!location) throw new NotFoundError("Branch not found");
//     return this.toSummary(location);
//   }

//   async update(
//     creator: CreatorContext,
//     locationId: string,
//     data: UpdateLocationReceiptSettingsDTO,
//   ) {
//     this.assertSettingsAccess(creator, locationId);
//     const location = await Location.findOne({
//       where: { id: locationId, tenantId: creator.tenantId },
//     });
//     if (!location) throw new NotFoundError("Branch not found");

//     const updates: any = {};
//     if (data.phone !== undefined) updates.phone = data.phone;
//     if (data.gstin !== undefined) updates.gstin = data.gstin;
//     if (data.receiptFooterText !== undefined)
//       updates.receiptFooterText = data.receiptFooterText;
//     if (data.receiptTermsText !== undefined)
//       updates.receiptTermsText = data.receiptTermsText;
//     if (data.paperWidthMm !== undefined)
//       updates.paperWidthMm = data.paperWidthMm;
//     // FIXED - branchCode only ever persists for a super admin. A store
//     // manager submitting it (even accidentally, via a shared form)
//     // silently has no effect, rather than a 403 for an otherwise-valid save.
//     if (
//       data.branchCode !== undefined &&
//       creator.role === "tenant_super_admin"
//     ) {
//       updates.branchCode = data.branchCode;
//     }

//     await location.update(updates);
//     return this.toSummary(location);
//   }

//   // NEW - atomically increments the branch's counter and returns the
//   // formatted bill number (e.g. "JAL1"). Uses a row lock (SELECT ...
//   // FOR UPDATE) inside a transaction so two cashiers printing at the
//   // exact same moment on the same branch can NEVER get the same
//   // number or silently skip one - the second request simply waits a
//   // few milliseconds for the first to finish, then gets the next number.
//   async generateReceiptNumber(
//     creator: CreatorContext,
//     locationId: string,
//   ): Promise<string> {
//     this.assertGenerateAccess(creator, locationId);

//     return sequelize.transaction(async (t) => {
//       const location = await Location.findOne({
//         where: { id: locationId, tenantId: creator.tenantId },
//         lock: t.LOCK.UPDATE,
//         transaction: t,
//       });
//       if (!location) throw new NotFoundError("Branch not found");

//       const nextNumber = location.lastReceiptNumber + 1;
//       await location.update(
//         { lastReceiptNumber: nextNumber },
//         { transaction: t },
//       );

//       const prefix = location.branchCode || "BR";
//       return `${prefix}${nextNumber}`;
//     });
//   }

//   private toSummary(location: Location) {
//     return {
//       id: location.id,
//       name: location.name,
//       address: location.address,
//       phone: location.phone,
//       gstin: location.gstin,
//       receiptFooterText: location.receiptFooterText,
//       receiptTermsText: location.receiptTermsText,
//       paperWidthMm: location.paperWidthMm,
//       branchCode: location.branchCode,
//     };
//   }
// }
// export default new LocationReceiptSettingsService();

import sequelize from "../db/models/sequelize";
import Location from "../db/models/location";
import { NotFoundError, ForbiddenError } from "../utils/errors/app.error";
import { UpdateLocationReceiptSettingsDTO } from "../dto/locationReceiptSettings.dto";

interface CreatorContext {
  tenantId: string;
  role: string;
  locationIds: string[];
}

class LocationReceiptSettingsService {
  private assertSettingsAccess(creator: CreatorContext, locationId: string) {
    if (creator.role === "tenant_super_admin") return;
    if (
      creator.role === "location_admin" &&
      creator.locationIds.includes(locationId)
    )
      return;
    throw new ForbiddenError("You don't have access to this branch's settings");
  }

  private assertGenerateAccess(creator: CreatorContext, locationId: string) {
    if (creator.role === "tenant_super_admin") return;
    if (creator.locationIds.includes(locationId)) return;
    throw new ForbiddenError(
      "You don't have access to generate bills for this branch",
    );
  }

  async get(creator: CreatorContext, locationId: string) {
    this.assertSettingsAccess(creator, locationId);
    const location = await Location.findOne({
      where: { id: locationId, tenantId: creator.tenantId },
    });
    if (!location) throw new NotFoundError("Branch not found");
    return this.toSummary(location);
  }

  async update(
    creator: CreatorContext,
    locationId: string,
    data: UpdateLocationReceiptSettingsDTO,
  ) {
    this.assertSettingsAccess(creator, locationId);
    const location = await Location.findOne({
      where: { id: locationId, tenantId: creator.tenantId },
    });
    if (!location) throw new NotFoundError("Branch not found");

    const updates: any = {};
    if (data.phone !== undefined) updates.phone = data.phone;
    if (data.gstin !== undefined) updates.gstin = data.gstin;
    if (data.receiptFooterText !== undefined)
      updates.receiptFooterText = data.receiptFooterText;
    if (data.receiptTermsText !== undefined)
      updates.receiptTermsText = data.receiptTermsText;
    if (data.paperWidthMm !== undefined)
      updates.paperWidthMm = data.paperWidthMm;
    if (
      data.branchCode !== undefined &&
      creator.role === "tenant_super_admin"
    ) {
      updates.branchCode = data.branchCode;
    }

    await location.update(updates);
    return this.toSummary(location);
  }

  // Public entry point - used by the standalone POST endpoint (e.g. a
  // manual reprint with no larger transaction already in flight).
  async generateReceiptNumber(
    creator: CreatorContext,
    locationId: string,
  ): Promise<string> {
    this.assertGenerateAccess(creator, locationId);
    return sequelize.transaction((t) =>
      this.generateReceiptNumberWithinTransaction(
        creator.tenantId,
        locationId,
        t,
      ),
    );
  }

  // NEW - transaction-aware core, callable from WITHIN an already-open
  // transaction (e.g. card.service.ts's recharge()). Sharing the
  // caller's transaction rather than opening a second, nested one is
  // what makes the bill number and the money movement genuinely
  // atomic - a rollback undoes both together, so the sequence never
  // gets a gap from a failed recharge.
  async generateReceiptNumberWithinTransaction(
    tenantId: string,
    locationId: string,
    transaction: any,
  ): Promise<string> {
    const location = await Location.findOne({
      where: { id: locationId, tenantId },
      lock: transaction.LOCK.UPDATE,
      transaction,
    });
    if (!location) throw new NotFoundError("Branch not found");

    const nextNumber = location.lastReceiptNumber + 1;
    await location.update({ lastReceiptNumber: nextNumber }, { transaction });

    const prefix = location.branchCode || "BR";
    return `${prefix}${nextNumber}`;
  }

  private toSummary(location: Location) {
    return {
      id: location.id,
      name: location.name,
      address: location.address,
      phone: location.phone,
      gstin: location.gstin,
      receiptFooterText: location.receiptFooterText,
      receiptTermsText: location.receiptTermsText,
      paperWidthMm: location.paperWidthMm,
      branchCode: location.branchCode,
    };
  }
}
export default new LocationReceiptSettingsService();
