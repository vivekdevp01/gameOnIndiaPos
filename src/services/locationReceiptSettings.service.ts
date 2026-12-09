// // import sequelize from "../db/models/sequelize";
// // import Location from "../db/models/location";
// // import { NotFoundError, ForbiddenError } from "../utils/errors/app.error";
// // import { UpdateLocationReceiptSettingsDTO } from "../dto/locationReceiptSettings.dto";

// // interface CreatorContext {
// //   tenantId: string;
// //   role: string;
// //   locationIds: string[];
// // }

// // class LocationReceiptSettingsService {
// //   // FIXED - this is a READ-and-write guard shared by get() and
// //   // update() above, but only get() (reading settings) is reachable by
// //   // a cashier now - the router still keeps PATCH update() restricted
// //   // to tenant_super_admin/location_admin (see
// //   // locationReceiptSettings.router.ts), so a cashier can never reach
// //   // update() regardless of what this function allows. Before this fix
// //   // a cashier was blocked here even for get() (only
// //   // tenant_super_admin or a matching location_admin passed), which is
// //   // exactly why CashierPOS.jsx's branchSettings read kept 403'ing even
// //   // after the router itself started authorizing "cashier" - this
// //   // inner check is a second, separate gate that has to agree with it.
// //   // Scoped the same way assertGenerateAccess just below already scopes
// //   // a cashier's receipt-number generation: any role is fine as long as
// //   // the locationId is one of their own.
// //   private assertSettingsAccess(creator: CreatorContext, locationId: string) {
// //     if (creator.role === "tenant_super_admin") return;
// //     if (creator.locationIds.includes(locationId)) return;
// //     throw new ForbiddenError("You don't have access to this branch's settings");
// //   }

// //   private assertGenerateAccess(creator: CreatorContext, locationId: string) {
// //     if (creator.role === "tenant_super_admin") return;
// //     if (creator.locationIds.includes(locationId)) return;
// //     throw new ForbiddenError(
// //       "You don't have access to generate bills for this branch",
// //     );
// //   }

// //   async get(creator: CreatorContext, locationId: string) {
// //     this.assertSettingsAccess(creator, locationId);
// //     const location = await Location.findOne({
// //       where: { id: locationId, tenantId: creator.tenantId },
// //     });
// //     if (!location) throw new NotFoundError("Branch not found");
// //     return this.toSummary(location);
// //   }

// //   async update(
// //     creator: CreatorContext,
// //     locationId: string,
// //     data: UpdateLocationReceiptSettingsDTO,
// //   ) {
// //     this.assertSettingsAccess(creator, locationId);
// //     const location = await Location.findOne({
// //       where: { id: locationId, tenantId: creator.tenantId },
// //     });
// //     if (!location) throw new NotFoundError("Branch not found");

// //     const updates: any = {};
// //     if (data.phone !== undefined) updates.phone = data.phone;
// //     if (data.gstin !== undefined) updates.gstin = data.gstin;
// //     if (data.receiptFooterText !== undefined)
// //       updates.receiptFooterText = data.receiptFooterText;
// //     if (data.receiptTermsText !== undefined)
// //       updates.receiptTermsText = data.receiptTermsText;
// //     if (data.paperWidthMm !== undefined)
// //       updates.paperWidthMm = data.paperWidthMm;
// //     if (
// //       data.branchCode !== undefined &&
// //       creator.role === "tenant_super_admin"
// //     ) {
// //       updates.branchCode = data.branchCode;
// //     }

// //     await location.update(updates);
// //     return this.toSummary(location);
// //   }

// //   // Public entry point - used by the standalone POST endpoint (e.g. a
// //   // manual reprint with no larger transaction already in flight).
// //   async generateReceiptNumber(
// //     creator: CreatorContext,
// //     locationId: string,
// //   ): Promise<string> {
// //     this.assertGenerateAccess(creator, locationId);
// //     return sequelize.transaction((t) =>
// //       this.generateReceiptNumberWithinTransaction(
// //         creator.tenantId,
// //         locationId,
// //         t,
// //       ),
// //     );
// //   }

// //   // NEW - transaction-aware core, callable from WITHIN an already-open
// //   // transaction (e.g. card.service.ts's recharge()). Sharing the
// //   // caller's transaction rather than opening a second, nested one is
// //   // what makes the bill number and the money movement genuinely
// //   // atomic - a rollback undoes both together, so the sequence never
// //   // gets a gap from a failed recharge.
// //   async generateReceiptNumberWithinTransaction(
// //     tenantId: string,
// //     locationId: string,
// //     transaction: any,
// //   ): Promise<string> {
// //     const location = await Location.findOne({
// //       where: { id: locationId, tenantId },
// //       lock: transaction.LOCK.UPDATE,
// //       transaction,
// //     });
// //     if (!location) throw new NotFoundError("Branch not found");

// //     const nextNumber = location.lastReceiptNumber + 1;
// //     await location.update({ lastReceiptNumber: nextNumber }, { transaction });

// //     const prefix = location.branchCode || "BR";
// //     return `${prefix}${nextNumber}`;
// //   }

// //   private toSummary(location: Location) {
// //     return {
// //       id: location.id,
// //       name: location.name,
// //       address: location.address,
// //       phone: location.phone,
// //       gstin: location.gstin,
// //       receiptFooterText: location.receiptFooterText,
// //       receiptTermsText: location.receiptTermsText,
// //       paperWidthMm: location.paperWidthMm,
// //       branchCode: location.branchCode,
// //     };
// //   }
// // }
// // export default new LocationReceiptSettingsService();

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
//   // FIXED - this used to only let tenant_super_admin or location_admin
//   // through, so a cashier hit this same "You don't have access to
//   // this branch's settings" 403 even on a plain GET, even though the
//   // ROUTER already authorizes cashier for GET (see
//   // locationReceiptSettings.router.ts's FIXED comment on that route).
//   // Both layers have to agree, and this one didn't. Now any role is
//   // allowed through as long as it's their own branch (or
//   // tenant_super_admin, any branch) - the router is still what keeps
//   // PATCH/upload/clear admin-only, since cashier is never authorized
//   // to reach those routes in the first place.
//   private assertSettingsAccess(creator: CreatorContext, locationId: string) {
//     if (creator.role === "tenant_super_admin") return;
//     if (creator.locationIds.includes(locationId)) return;
//     throw new ForbiddenError("You don't have access to this branch's settings");
//   }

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
//     if (
//       data.branchCode !== undefined &&
//       creator.role === "tenant_super_admin"
//     ) {
//       updates.branchCode = data.branchCode;
//     }

//     await location.update(updates);
//     return this.toSummary(location);
//   }

//   // NEW (soft-play chime per branch) - lets a store manager (their own
//   // branch only) or super admin (any branch) set/replace or clear the
//   // custom "timer's up" alert sound the soft-play display plays for
//   // THIS branch. Same access rule as everything else here.
//   async setSoftPlayChime(
//     creator: CreatorContext,
//     locationId: string,
//     url: string,
//   ) {
//     this.assertSettingsAccess(creator, locationId);
//     const location = await Location.findOne({
//       where: { id: locationId, tenantId: creator.tenantId },
//     });
//     if (!location) throw new NotFoundError("Branch not found");
//     await location.update({ softPlayChimeUrl: url });
//     return this.toSummary(location);
//   }

//   async clearSoftPlayChime(creator: CreatorContext, locationId: string) {
//     this.assertSettingsAccess(creator, locationId);
//     const location = await Location.findOne({
//       where: { id: locationId, tenantId: creator.tenantId },
//     });
//     if (!location) throw new NotFoundError("Branch not found");
//     await location.update({ softPlayChimeUrl: null });
//     return this.toSummary(location);
//   }

//   // Public entry point - used by the standalone POST endpoint (e.g. a
//   // manual reprint with no larger transaction already in flight).
//   async generateReceiptNumber(
//     creator: CreatorContext,
//     locationId: string,
//   ): Promise<string> {
//     this.assertGenerateAccess(creator, locationId);
//     return sequelize.transaction((t) =>
//       this.generateReceiptNumberWithinTransaction(
//         creator.tenantId,
//         locationId,
//         t,
//       ),
//     );
//   }

//   // NEW - transaction-aware core, callable from WITHIN an already-open
//   // transaction (e.g. card.service.ts's recharge()). Sharing the
//   // caller's transaction rather than opening a second, nested one is
//   // what makes the bill number and the money movement genuinely
//   // atomic - a rollback undoes both together, so the sequence never
//   // gets a gap from a failed recharge.
//   async generateReceiptNumberWithinTransaction(
//     tenantId: string,
//     locationId: string,
//     transaction: any,
//   ): Promise<string> {
//     const location = await Location.findOne({
//       where: { id: locationId, tenantId },
//       lock: transaction.LOCK.UPDATE,
//       transaction,
//     });
//     if (!location) throw new NotFoundError("Branch not found");

//     const nextNumber = location.lastReceiptNumber + 1;
//     await location.update({ lastReceiptNumber: nextNumber }, { transaction });

//     const prefix = location.branchCode || "BR";
//     return `${prefix}${nextNumber}`;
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
//       softPlayChimeUrl: location.softPlayChimeUrl,
//     };
//   }
// }
// export default new LocationReceiptSettingsService();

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
//   // FIXED - this is a READ-and-write guard shared by get() and
//   // update() above, but only get() (reading settings) is reachable by
//   // a cashier now - the router still keeps PATCH update() restricted
//   // to tenant_super_admin/location_admin (see
//   // locationReceiptSettings.router.ts), so a cashier can never reach
//   // update() regardless of what this function allows. Before this fix
//   // a cashier was blocked here even for get() (only
//   // tenant_super_admin or a matching location_admin passed), which is
//   // exactly why CashierPOS.jsx's branchSettings read kept 403'ing even
//   // after the router itself started authorizing "cashier" - this
//   // inner check is a second, separate gate that has to agree with it.
//   // Scoped the same way assertGenerateAccess just below already scopes
//   // a cashier's receipt-number generation: any role is fine as long as
//   // the locationId is one of their own.
//   private assertSettingsAccess(creator: CreatorContext, locationId: string) {
//     if (creator.role === "tenant_super_admin") return;
//     if (creator.locationIds.includes(locationId)) return;
//     throw new ForbiddenError("You don't have access to this branch's settings");
//   }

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
//     if (
//       data.branchCode !== undefined &&
//       creator.role === "tenant_super_admin"
//     ) {
//       updates.branchCode = data.branchCode;
//     }

//     await location.update(updates);
//     return this.toSummary(location);
//   }

//   // Public entry point - used by the standalone POST endpoint (e.g. a
//   // manual reprint with no larger transaction already in flight).
//   async generateReceiptNumber(
//     creator: CreatorContext,
//     locationId: string,
//   ): Promise<string> {
//     this.assertGenerateAccess(creator, locationId);
//     return sequelize.transaction((t) =>
//       this.generateReceiptNumberWithinTransaction(
//         creator.tenantId,
//         locationId,
//         t,
//       ),
//     );
//   }

//   // NEW - transaction-aware core, callable from WITHIN an already-open
//   // transaction (e.g. card.service.ts's recharge()). Sharing the
//   // caller's transaction rather than opening a second, nested one is
//   // what makes the bill number and the money movement genuinely
//   // atomic - a rollback undoes both together, so the sequence never
//   // gets a gap from a failed recharge.
//   async generateReceiptNumberWithinTransaction(
//     tenantId: string,
//     locationId: string,
//     transaction: any,
//   ): Promise<string> {
//     const location = await Location.findOne({
//       where: { id: locationId, tenantId },
//       lock: transaction.LOCK.UPDATE,
//       transaction,
//     });
//     if (!location) throw new NotFoundError("Branch not found");

//     const nextNumber = location.lastReceiptNumber + 1;
//     await location.update({ lastReceiptNumber: nextNumber }, { transaction });

//     const prefix = location.branchCode || "BR";
//     return `${prefix}${nextNumber}`;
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
  // FIXED - this used to only let tenant_super_admin or location_admin
  // through, so a cashier hit this same "You don't have access to
  // this branch's settings" 403 even on a plain GET, even though the
  // ROUTER already authorizes cashier for GET (see
  // locationReceiptSettings.router.ts's FIXED comment on that route).
  // Both layers have to agree, and this one didn't. Now any role is
  // allowed through as long as it's their own branch (or
  // tenant_super_admin, any branch) - the router is still what keeps
  // PATCH/upload/clear admin-only, since cashier is never authorized
  // to reach those routes in the first place.
  private assertSettingsAccess(creator: CreatorContext, locationId: string) {
    if (creator.role === "tenant_super_admin") return;
    if (creator.locationIds.includes(locationId)) return;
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

  // NEW (soft-play chime per branch) - lets a store manager (their own
  // branch only) or super admin (any branch) set/replace or clear the
  // custom "timer's up" alert sound the soft-play display plays for
  // THIS branch. Same access rule as everything else here.
  async setSoftPlayChime(
    creator: CreatorContext,
    locationId: string,
    url: string,
  ) {
    this.assertSettingsAccess(creator, locationId);
    const location = await Location.findOne({
      where: { id: locationId, tenantId: creator.tenantId },
    });
    if (!location) throw new NotFoundError("Branch not found");
    await location.update({ softPlayChimeUrl: url });
    return this.toSummary(location);
  }

  async clearSoftPlayChime(creator: CreatorContext, locationId: string) {
    this.assertSettingsAccess(creator, locationId);
    const location = await Location.findOne({
      where: { id: locationId, tenantId: creator.tenantId },
    });
    if (!location) throw new NotFoundError("Branch not found");
    await location.update({ softPlayChimeUrl: null });
    return this.toSummary(location);
  }

  // Public entry point - used by the standalone POST endpoint (e.g. a
  // manual reprint with no larger transaction already in flight).
  /** Branch default soft-play time (null clears it). Same access rule as the rest of the branch settings. */
  async setSoftPlayDefault(
    creator: CreatorContext,
    locationId: string,
    minutes: number | null,
  ) {
    this.assertSettingsAccess(creator, locationId);
    const location = await Location.findOne({
      where: { id: locationId, tenantId: creator.tenantId },
    });
    if (!location) throw new NotFoundError("Branch not found");
    await location.update({ softPlayDefaultMinutes: minutes });
    return this.toSummary(location);
  }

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
      softPlayChimeUrl: location.softPlayChimeUrl,
      softPlayDefaultMinutes: location.softPlayDefaultMinutes ?? null,
    };
  }
}
export default new LocationReceiptSettingsService();
