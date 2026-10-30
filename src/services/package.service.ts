// // // import packageRepository from "../repositories/package.repository";
// // // import customerPackageRepository from "../repositories/customerPackage.repository";
// // // import cardRepository from "../repositories/card.repository";
// // // import walletTransactionRepository from "../repositories/wallettrnasaction.repository";
// // // import paymentSplitRepository from "../repositories/paymentSplit.repository";
// // // import { LocationRepository } from "../repositories/location.repository";
// // // import sequelize from "../db/models/sequelize";
// // // import {
// // //   CreatePackageDTO,
// // //   UpdatePackageDTO,
// // //   AssignPackageDTO,
// // // } from "../dto/package.dto";
// // // import {
// // //   BadRequestError,
// // //   ForbiddenError,
// // //   NotFoundError,
// // // } from "../utils/errors/app.error";
// // // import Package from "../db/models/package";
// // // import Customer from "../db/models/customer";
// // // import Location from "../db/models/location";
// // // import { Transaction } from "sequelize";

// // // interface CreatorContext {
// // //   tenantId: string;
// // //   userId: string;
// // //   role: string;
// // //   locationIds: string[];
// // // }

// // // const locationRepository = new LocationRepository();

// // // class PackageService {
// // //   async createPackage(creator: CreatorContext, data: CreatePackageDTO) {
// // //     if (
// // //       creator.role !== "tenant_super_admin" &&
// // //       !creator.locationIds.includes(data.locationId)
// // //     ) {
// // //       throw new ForbiddenError(
// // //         "You can only create packages for your own branch",
// // //       );
// // //     }

// // //     const location = await locationRepository.findByIdForTenant(
// // //       creator.tenantId,
// // //       data.locationId,
// // //     );
// // //     if (!location) {
// // //       throw new BadRequestError(
// // //         `Location ${data.locationId} not found for this tenant`,
// // //       );
// // //     }

// // //     const pkg = await packageRepository.createForTenant(creator.tenantId, {
// // //       locationId: data.locationId,
// // //       name: data.name,
// // //       description: data.description ?? null,
// // //       imageUrl: data.imageUrl ?? null,
// // //       type: data.type,
// // //       pricingType: data.pricingType ?? "flat",
// // //       basePrice: String(data.basePrice),
// // //       bonusValue: String(data.bonusValue ?? 0),
// // //       guestCount: data.guestCount ?? null,
// // //       minGuests: data.minGuests ?? null,
// // //       maxGuests: data.maxGuests ?? null,
// // //       validityDays: data.validityDays ?? null,
// // //       durationHours:
// // //         data.durationHours != null ? String(data.durationHours) : null,
// // //       validityHours: data.validityHours ?? null,
// // //       inclusions: data.inclusions ?? null,
// // //       terms: data.terms ?? null,
// // //       highlightTag: data.highlightTag ?? null,
// // //       displayOrder: data.displayOrder ?? 0,
// // //       createdBy: creator.userId,
// // //     } as any);

// // //     return this.toSummary(pkg);
// // //   }

// // //   // tenant_super_admin sees every branch's packages (optionally narrowed
// // //   // to one via locationId), location_admin/cashier see only their own -
// // //   // identical visibility rule to Inventory, Expenses, Staff.
// // //   async listPackages(
// // //     creator: CreatorContext,
// // //     opts: { activeOnly: boolean; locationId?: string },
// // //   ) {
// // //     const where: any = {};
// // //     if (opts.activeOnly) where.status = "active";

// // //     if (creator.role === "tenant_super_admin") {
// // //       if (opts.locationId) where.locationId = opts.locationId;
// // //     } else {
// // //       where.locationId = creator.locationIds;
// // //     }

// // //     const packages = await packageRepository.findAllForTenantWithCreator(
// // //       creator.tenantId,
// // //       {
// // //         where,
// // //         order: [
// // //           ["displayOrder", "ASC"],
// // //           ["name", "ASC"],
// // //         ],
// // //       },
// // //     );
// // //     return packages.map((p) => this.toSummary(p));
// // //   }

// // //   async getPackageById(creator: CreatorContext, id: string) {
// // //     const pkg = await this.findAccessible(creator, id);
// // //     return this.toSummary(pkg);
// // //   }

// // //   async updatePackage(
// // //     creator: CreatorContext,
// // //     id: string,
// // //     data: UpdatePackageDTO,
// // //   ) {
// // //     await this.findAccessible(creator, id);

// // //     const updates: any = {};
// // //     if (data.name !== undefined) updates.name = data.name;
// // //     if (data.description !== undefined) updates.description = data.description;
// // //     if (data.imageUrl !== undefined) updates.imageUrl = data.imageUrl;
// // //     if (data.type !== undefined) updates.type = data.type;
// // //     if (data.pricingType !== undefined) updates.pricingType = data.pricingType;
// // //     if (data.basePrice !== undefined)
// // //       updates.basePrice = String(data.basePrice);
// // //     if (data.bonusValue !== undefined)
// // //       updates.bonusValue = String(data.bonusValue);
// // //     if (data.guestCount !== undefined) updates.guestCount = data.guestCount;
// // //     if (data.minGuests !== undefined) updates.minGuests = data.minGuests;
// // //     if (data.maxGuests !== undefined) updates.maxGuests = data.maxGuests;
// // //     if (data.validityDays !== undefined)
// // //       updates.validityDays = data.validityDays;
// // //     if (data.durationHours !== undefined) {
// // //       updates.durationHours =
// // //         data.durationHours != null ? String(data.durationHours) : null;
// // //     }
// // //     if (data.validityHours !== undefined)
// // //       updates.validityHours = data.validityHours;
// // //     if (data.inclusions !== undefined) updates.inclusions = data.inclusions;
// // //     if (data.terms !== undefined) updates.terms = data.terms;
// // //     if (data.highlightTag !== undefined)
// // //       updates.highlightTag = data.highlightTag;
// // //     if (data.displayOrder !== undefined)
// // //       updates.displayOrder = data.displayOrder;
// // //     if (data.status !== undefined) updates.status = data.status;

// // //     const updated = await packageRepository.updateForTenant(
// // //       creator.tenantId,
// // //       id,
// // //       updates,
// // //     );
// // //     return this.toSummary(updated!);
// // //   }

// // //   async deactivatePackage(creator: CreatorContext, id: string) {
// // //     const existing = await this.findAccessible(creator, id);
// // //     if (existing.status === "inactive")
// // //       throw new BadRequestError("Package is already inactive");
// // //     const updated = await packageRepository.updateForTenant(
// // //       creator.tenantId,
// // //       id,
// // //       { status: "inactive" } as any,
// // //     );
// // //     return this.toSummary(updated!);
// // //   }

// // //   async reactivatePackage(creator: CreatorContext, id: string) {
// // //     const existing = await this.findAccessible(creator, id);
// // //     if (existing.status === "active")
// // //       throw new BadRequestError("Package is already active");
// // //     const updated = await packageRepository.updateForTenant(
// // //       creator.tenantId,
// // //       id,
// // //       { status: "active" } as any,
// // //     );
// // //     return this.toSummary(updated!);
// // //   }

// // //   private async findAccessible(
// // //     creator: CreatorContext,
// // //     packageId: string,
// // //   ): Promise<Package> {
// // //     const pkg = await packageRepository.findByIdForTenant(
// // //       creator.tenantId,
// // //       packageId,
// // //     );
// // //     if (!pkg) throw new NotFoundError("Package not found");
// // //     if (
// // //       creator.role !== "tenant_super_admin" &&
// // //       !creator.locationIds.includes(pkg.locationId)
// // //     ) {
// // //       throw new ForbiddenError(
// // //         "You don't have access to this branch's packages",
// // //       );
// // //     }
// // //     return pkg;
// // //   }

// // //   private computeExpiry(pkg: {
// // //     validityHours: number | null;
// // //     validityDays: number | null;
// // //   }): Date | null {
// // //     if (pkg.validityHours)
// // //       return new Date(Date.now() + pkg.validityHours * 60 * 60 * 1000);
// // //     if (pkg.validityDays)
// // //       return new Date(Date.now() + pkg.validityDays * 24 * 60 * 60 * 1000);
// // //     return null;
// // //   }

// // //   private async evaluateVipStatusWithinTransaction(
// // //     tenantId: string,
// // //     customerId: string,
// // //     locationId: string,
// // //     transactionAmount: number,
// // //     transaction: Transaction,
// // //   ) {
// // //     const location = await Location.findOne({
// // //       where: { id: locationId, tenantId },
// // //       transaction,
// // //     });
// // //     const threshold = Number(location?.vipThreshold ?? 10000);
// // //     const shouldBeVip = transactionAmount >= threshold;

// // //     const customer = await Customer.findOne({
// // //       where: { id: customerId, tenantId },
// // //       transaction,
// // //     });
// // //     if (!customer || customer.isVip === shouldBeVip) return;

// // //     await customer.update({ isVip: shouldBeVip }, { transaction });
// // //   }

// // //   async assignPackage(creator: CreatorContext, data: AssignPackageDTO) {
// // //     const pkg = await packageRepository.findByIdForTenant(
// // //       creator.tenantId,
// // //       data.packageId,
// // //     );
// // //     if (!pkg) throw new NotFoundError("Package not found");
// // //     if (pkg.status !== "active")
// // //       throw new BadRequestError("This package is not active");

// // //     if (pkg.locationId !== data.locationId) {
// // //       throw new BadRequestError(
// // //         "This package belongs to a different branch and can't be assigned here",
// // //       );
// // //     }
// // //     if (
// // //       creator.role !== "tenant_super_admin" &&
// // //       !creator.locationIds.includes(data.locationId)
// // //     ) {
// // //       throw new ForbiddenError(
// // //         "You can only assign packages at your own branch",
// // //       );
// // //     }

// // //     const basePrice = parseFloat(pkg.basePrice);
// // //     const bonusValue = parseFloat(pkg.bonusValue);
// // //     const durationHours =
// // //       pkg.durationHours != null ? parseFloat(pkg.durationHours) : 0;
// // //     const expiresAt = this.computeExpiry(pkg);
// // //     const sessionExpiresAt =
// // //       durationHours > 0
// // //         ? new Date(Date.now() + durationHours * 60 * 60 * 1000)
// // //         : null;

// // //     if (basePrice > 0 && data.cardId && !data.paymentMode && !data.splits) {
// // //       throw new BadRequestError(
// // //         "paymentMode or splits is required when this package has a base price to collect",
// // //       );
// // //     }
// // //     if (data.splits) {
// // //       const splitTotal = Number(
// // //         data.splits.reduce((sum, s) => sum + s.amount, 0).toFixed(2),
// // //       );
// // //       if (splitTotal !== basePrice) {
// // //         throw new BadRequestError(
// // //           `Split amounts total ${splitTotal}, but ${basePrice} is the package price - they must match exactly`,
// // //         );
// // //       }
// // //     }

// // //     return sequelize.transaction(async (transaction) => {
// // //       let newMainBalance: string | null = null;
// // //       let newBonusBalance: string | null = null;
// // //       let newTimePlayBalance: string | null = null;

// // //       if (
// // //         data.cardId &&
// // //         (basePrice > 0 || bonusValue > 0 || durationHours > 0)
// // //       ) {
// // //         const card = await cardRepository.findByIdForUpdate(
// // //           creator.tenantId,
// // //           data.cardId,
// // //           transaction,
// // //         );
// // //         if (!card) throw new NotFoundError("Card not found");
// // //         if (card.status !== "active")
// // //           throw new BadRequestError(
// // //             `Card is ${card.status}, cannot assign package`,
// // //           );

// // //         const cardUpdates: any = {};
// // //         if (basePrice > 0) {
// // //           newMainBalance = (parseFloat(card.mainBalance) + basePrice).toFixed(
// // //             2,
// // //           );
// // //           cardUpdates.mainBalance = newMainBalance;
// // //         }
// // //         if (bonusValue > 0) {
// // //           newBonusBalance = (
// // //             parseFloat(card.bonusBalance) + bonusValue
// // //           ).toFixed(2);
// // //           cardUpdates.bonusBalance = newBonusBalance;
// // //         }
// // //         if (durationHours > 0) {
// // //           const currentTime = parseFloat((card as any).timePlayBalance ?? "0");
// // //           newTimePlayBalance = (currentTime + durationHours).toFixed(2);
// // //           cardUpdates.timePlayBalance = newTimePlayBalance;
// // //         }
// // //         await card.update(cardUpdates, { transaction });

// // //         if (basePrice > 0 || bonusValue > 0) {
// // //           const tx = await walletTransactionRepository.createWithinTransaction(
// // //             creator.tenantId,
// // //             {
// // //               cardId: data.cardId,
// // //               locationId: data.locationId,
// // //               cashierId: creator.userId,
// // //               type: "recharge",
// // //               amountMain: basePrice.toFixed(2),
// // //               amountBonus: bonusValue.toFixed(2),
// // //               amountTickets: 0,
// // //               discountPct: "0.00",
// // //               finalAmount: basePrice.toFixed(2),
// // //               paymentMode: data.splits ? "MIXED" : (data.paymentMode ?? null),
// // //               packageId: pkg.id,
// // //               referenceId: `package-${pkg.id}-${data.customerId}-${Date.now()}`,
// // //               balanceAfterMain: newMainBalance ?? card.mainBalance,
// // //               balanceAfterBonus: newBonusBalance ?? card.bonusBalance,
// // //               balanceAfterTickets: card.ticketBalance,
// // //             },
// // //             transaction,
// // //           );

// // //           if (data.splits) {
// // //             await paymentSplitRepository.createManyWithinTransaction(
// // //               creator.tenantId,
// // //               tx.id,
// // //               data.splits,
// // //               transaction,
// // //             );
// // //           }
// // //         }
// // //       }

// // //       if (basePrice > 0) {
// // //         await this.evaluateVipStatusWithinTransaction(
// // //           creator.tenantId,
// // //           data.customerId,
// // //           data.locationId,
// // //           basePrice,
// // //           transaction,
// // //         );
// // //       }

// // //       const record = await customerPackageRepository.createForTenant(
// // //         creator.tenantId,
// // //         {
// // //           locationId: data.locationId,
// // //           packageId: pkg.id,
// // //           customerId: data.customerId,
// // //           cardId: data.cardId ?? null,
// // //           assignedBy: creator.userId,
// // //           amountPaid: (data.amountPaid ?? basePrice).toFixed(2),
// // //           bonusCredited: bonusValue.toFixed(2),
// // //           guestCount: data.guestCount ?? pkg.guestCount,
// // //           durationHours: durationHours > 0 ? durationHours.toFixed(2) : null,
// // //           expiresAt,
// // //           sessionExpiresAt,
// // //         } as any,
// // //         { transaction },
// // //       );

// // //       return {
// // //         id: record.id,
// // //         packageId: pkg.id,
// // //         packageName: pkg.name,
// // //         customerId: data.customerId,
// // //         cardId: data.cardId ?? null,
// // //         bonusCredited: bonusValue.toFixed(2),
// // //         newMainBalance,
// // //         newBonusBalance,
// // //         durationHours: record.durationHours,
// // //         newTimePlayBalance,
// // //         guestCount: record.guestCount,
// // //         expiresAt: record.expiresAt,
// // //         sessionExpiresAt: record.sessionExpiresAt,
// // //         status: record.status,
// // //       };
// // //     });
// // //   }

// // //   async listCustomerPackages(tenantId: string, customerId: string) {
// // //     const records = await customerPackageRepository.findForCustomer(
// // //       tenantId,
// // //       customerId,
// // //     );
// // //     return records.map((r) => ({
// // //       id: r.id,
// // //       packageId: r.packageId,
// // //       packageName: (r as any).Package?.name,
// // //       packageType: (r as any).Package?.type,
// // //       amountPaid: r.amountPaid,
// // //       bonusCredited: r.bonusCredited,
// // //       durationHours: r.durationHours,
// // //       guestCount: r.guestCount,
// // //       expiresAt: r.expiresAt,
// // //       sessionExpiresAt: r.sessionExpiresAt,
// // //       status: r.status,
// // //       createdAt: r.createdAt,
// // //     }));
// // //   }

// // //   private toSummary(pkg: any) {
// // //     return {
// // //       id: pkg.id,
// // //       locationId: pkg.locationId,
// // //       name: pkg.name,
// // //       description: pkg.description,
// // //       imageUrl: pkg.imageUrl,
// // //       type: pkg.type,
// // //       pricingType: pkg.pricingType,
// // //       basePrice: pkg.basePrice,
// // //       bonusValue: pkg.bonusValue,
// // //       guestCount: pkg.guestCount,
// // //       minGuests: pkg.minGuests,
// // //       maxGuests: pkg.maxGuests,
// // //       validityDays: pkg.validityDays,
// // //       durationHours: pkg.durationHours,
// // //       validityHours: pkg.validityHours,
// // //       inclusions: pkg.inclusions ?? [],
// // //       terms: pkg.terms ?? [],
// // //       highlightTag: pkg.highlightTag,
// // //       displayOrder: pkg.displayOrder,
// // //       status: pkg.status,
// // //       createdBy: pkg.createdBy,
// // //       creatorName: pkg.creator?.name ?? null,
// // //     };
// // //   }
// // // }

// // // export default new PackageService();

// // import packageRepository from "../repositories/package.repository";
// // import customerPackageRepository from "../repositories/customerPackage.repository";
// // import cardRepository from "../repositories/card.repository";
// // import walletTransactionRepository from "../repositories/wallettrnasaction.repository";
// // import paymentSplitRepository from "../repositories/paymentSplit.repository";
// // import { LocationRepository } from "../repositories/location.repository";
// // import sequelize from "../db/models/sequelize";
// // import {
// //   CreatePackageDTO,
// //   UpdatePackageDTO,
// //   AssignPackageDTO,
// // } from "../dto/package.dto";
// // import {
// //   BadRequestError,
// //   ForbiddenError,
// //   NotFoundError,
// // } from "../utils/errors/app.error";
// // import Package from "../db/models/package";
// // import Customer from "../db/models/customer";
// // import Location from "../db/models/location";
// // import { Transaction } from "sequelize";

// // interface CreatorContext {
// //   tenantId: string;
// //   userId: string;
// //   role: string;
// //   locationIds: string[];
// // }

// // const locationRepository = new LocationRepository();

// // class PackageService {
// //   async createPackage(creator: CreatorContext, data: CreatePackageDTO) {
// //     if (
// //       creator.role !== "tenant_super_admin" &&
// //       !creator.locationIds.includes(data.locationId)
// //     ) {
// //       throw new ForbiddenError(
// //         "You can only create packages for your own branch",
// //       );
// //     }

// //     const location = await locationRepository.findByIdForTenant(
// //       creator.tenantId,
// //       data.locationId,
// //     );
// //     if (!location) {
// //       throw new BadRequestError(
// //         `Location ${data.locationId} not found for this tenant`,
// //       );
// //     }

// //     const pkg = await packageRepository.createForTenant(creator.tenantId, {
// //       locationId: data.locationId,
// //       name: data.name,
// //       description: data.description ?? null,
// //       imageUrl: data.imageUrl ?? null,
// //       type: data.type,
// //       pricingType: data.pricingType ?? "flat",
// //       basePrice: String(data.basePrice),
// //       bonusValue: String(data.bonusValue ?? 0),
// //       guestCount: data.guestCount ?? null,
// //       minGuests: data.minGuests ?? null,
// //       maxGuests: data.maxGuests ?? null,
// //       validityDays: data.validityDays ?? null,
// //       durationHours:
// //         data.durationHours != null ? String(data.durationHours) : null,
// //       validityHours: data.validityHours ?? null,
// //       inclusions: data.inclusions ?? null,
// //       terms: data.terms ?? null,
// //       highlightTag: data.highlightTag ?? null,
// //       displayOrder: data.displayOrder ?? 0,
// //       // NEW (Card Categories) - optional pin to a card category; null
// //       // when not set, same as every other optional field here.
// //       defaultCategoryId: data.defaultCategoryId ?? null,
// //       createdBy: creator.userId,
// //     } as any);

// //     return this.toSummary(pkg);
// //   }

// //   // tenant_super_admin sees every branch's packages (optionally narrowed
// //   // to one via locationId), location_admin/cashier see only their own -
// //   // identical visibility rule to Inventory, Expenses, Staff.
// //   async listPackages(
// //     creator: CreatorContext,
// //     opts: { activeOnly: boolean; locationId?: string },
// //   ) {
// //     const where: any = {};
// //     if (opts.activeOnly) where.status = "active";

// //     if (creator.role === "tenant_super_admin") {
// //       if (opts.locationId) where.locationId = opts.locationId;
// //     } else {
// //       where.locationId = creator.locationIds;
// //     }

// //     const packages = await packageRepository.findAllForTenantWithCreator(
// //       creator.tenantId,
// //       {
// //         where,
// //         order: [
// //           ["displayOrder", "ASC"],
// //           ["name", "ASC"],
// //         ],
// //       },
// //     );
// //     return packages.map((p) => this.toSummary(p));
// //   }

// //   async getPackageById(creator: CreatorContext, id: string) {
// //     const pkg = await this.findAccessible(creator, id);
// //     return this.toSummary(pkg);
// //   }

// //   async updatePackage(
// //     creator: CreatorContext,
// //     id: string,
// //     data: UpdatePackageDTO,
// //   ) {
// //     await this.findAccessible(creator, id);

// //     const updates: any = {};
// //     if (data.name !== undefined) updates.name = data.name;
// //     if (data.description !== undefined) updates.description = data.description;
// //     if (data.imageUrl !== undefined) updates.imageUrl = data.imageUrl;
// //     if (data.type !== undefined) updates.type = data.type;
// //     if (data.pricingType !== undefined) updates.pricingType = data.pricingType;
// //     if (data.basePrice !== undefined)
// //       updates.basePrice = String(data.basePrice);
// //     if (data.bonusValue !== undefined)
// //       updates.bonusValue = String(data.bonusValue);
// //     if (data.guestCount !== undefined) updates.guestCount = data.guestCount;
// //     if (data.minGuests !== undefined) updates.minGuests = data.minGuests;
// //     if (data.maxGuests !== undefined) updates.maxGuests = data.maxGuests;
// //     if (data.validityDays !== undefined)
// //       updates.validityDays = data.validityDays;
// //     if (data.durationHours !== undefined) {
// //       updates.durationHours =
// //         data.durationHours != null ? String(data.durationHours) : null;
// //     }
// //     if (data.validityHours !== undefined)
// //       updates.validityHours = data.validityHours;
// //     if (data.inclusions !== undefined) updates.inclusions = data.inclusions;
// //     if (data.terms !== undefined) updates.terms = data.terms;
// //     if (data.highlightTag !== undefined)
// //       updates.highlightTag = data.highlightTag;
// //     if (data.displayOrder !== undefined)
// //       updates.displayOrder = data.displayOrder;
// //     if (data.status !== undefined) updates.status = data.status;
// //     // NEW (Card Categories) - lets an admin pin/unpin/change which
// //     // category this package hands out. Explicit null clears the pin
// //     // (falls back to amount-range/manual resolution again).
// //     if (data.defaultCategoryId !== undefined)
// //       updates.defaultCategoryId = data.defaultCategoryId;

// //     const updated = await packageRepository.updateForTenant(
// //       creator.tenantId,
// //       id,
// //       updates,
// //     );
// //     return this.toSummary(updated!);
// //   }

// //   async deactivatePackage(creator: CreatorContext, id: string) {
// //     const existing = await this.findAccessible(creator, id);
// //     if (existing.status === "inactive")
// //       throw new BadRequestError("Package is already inactive");
// //     const updated = await packageRepository.updateForTenant(
// //       creator.tenantId,
// //       id,
// //       { status: "inactive" } as any,
// //     );
// //     return this.toSummary(updated!);
// //   }

// //   async reactivatePackage(creator: CreatorContext, id: string) {
// //     const existing = await this.findAccessible(creator, id);
// //     if (existing.status === "active")
// //       throw new BadRequestError("Package is already active");
// //     const updated = await packageRepository.updateForTenant(
// //       creator.tenantId,
// //       id,
// //       { status: "active" } as any,
// //     );
// //     return this.toSummary(updated!);
// //   }

// //   private async findAccessible(
// //     creator: CreatorContext,
// //     packageId: string,
// //   ): Promise<Package> {
// //     const pkg = await packageRepository.findByIdForTenant(
// //       creator.tenantId,
// //       packageId,
// //     );
// //     if (!pkg) throw new NotFoundError("Package not found");
// //     if (
// //       creator.role !== "tenant_super_admin" &&
// //       !creator.locationIds.includes(pkg.locationId)
// //     ) {
// //       throw new ForbiddenError(
// //         "You don't have access to this branch's packages",
// //       );
// //     }
// //     return pkg;
// //   }

// //   private computeExpiry(pkg: {
// //     validityHours: number | null;
// //     validityDays: number | null;
// //   }): Date | null {
// //     if (pkg.validityHours)
// //       return new Date(Date.now() + pkg.validityHours * 60 * 60 * 1000);
// //     if (pkg.validityDays)
// //       return new Date(Date.now() + pkg.validityDays * 24 * 60 * 60 * 1000);
// //     return null;
// //   }

// //   private async evaluateVipStatusWithinTransaction(
// //     tenantId: string,
// //     customerId: string,
// //     locationId: string,
// //     transactionAmount: number,
// //     transaction: Transaction,
// //   ) {
// //     const location = await Location.findOne({
// //       where: { id: locationId, tenantId },
// //       transaction,
// //     });
// //     const threshold = Number(location?.vipThreshold ?? 10000);
// //     const shouldBeVip = transactionAmount >= threshold;

// //     const customer = await Customer.findOne({
// //       where: { id: customerId, tenantId },
// //       transaction,
// //     });
// //     if (!customer || customer.isVip === shouldBeVip) return;

// //     await customer.update({ isVip: shouldBeVip }, { transaction });
// //   }

// //   async assignPackage(creator: CreatorContext, data: AssignPackageDTO) {
// //     const pkg = await packageRepository.findByIdForTenant(
// //       creator.tenantId,
// //       data.packageId,
// //     );
// //     if (!pkg) throw new NotFoundError("Package not found");
// //     if (pkg.status !== "active")
// //       throw new BadRequestError("This package is not active");

// //     if (pkg.locationId !== data.locationId) {
// //       throw new BadRequestError(
// //         "This package belongs to a different branch and can't be assigned here",
// //       );
// //     }
// //     if (
// //       creator.role !== "tenant_super_admin" &&
// //       !creator.locationIds.includes(data.locationId)
// //     ) {
// //       throw new ForbiddenError(
// //         "You can only assign packages at your own branch",
// //       );
// //     }

// //     const basePrice = parseFloat(pkg.basePrice);
// //     const bonusValue = parseFloat(pkg.bonusValue);
// //     const durationHours =
// //       pkg.durationHours != null ? parseFloat(pkg.durationHours) : 0;
// //     const expiresAt = this.computeExpiry(pkg);
// //     const sessionExpiresAt =
// //       durationHours > 0
// //         ? new Date(Date.now() + durationHours * 60 * 60 * 1000)
// //         : null;

// //     if (basePrice > 0 && data.cardId && !data.paymentMode && !data.splits) {
// //       throw new BadRequestError(
// //         "paymentMode or splits is required when this package has a base price to collect",
// //       );
// //     }
// //     if (data.splits) {
// //       const splitTotal = Number(
// //         data.splits.reduce((sum, s) => sum + s.amount, 0).toFixed(2),
// //       );
// //       if (splitTotal !== basePrice) {
// //         throw new BadRequestError(
// //           `Split amounts total ${splitTotal}, but ${basePrice} is the package price - they must match exactly`,
// //         );
// //       }
// //     }

// //     return sequelize.transaction(async (transaction) => {
// //       let newMainBalance: string | null = null;
// //       let newBonusBalance: string | null = null;
// //       let newTimePlayBalance: string | null = null;

// //       if (
// //         data.cardId &&
// //         (basePrice > 0 || bonusValue > 0 || durationHours > 0)
// //       ) {
// //         const card = await cardRepository.findByIdForUpdate(
// //           creator.tenantId,
// //           data.cardId,
// //           transaction,
// //         );
// //         if (!card) throw new NotFoundError("Card not found");
// //         if (card.status !== "active")
// //           throw new BadRequestError(
// //             `Card is ${card.status}, cannot assign package`,
// //           );

// //         const cardUpdates: any = {};
// //         if (basePrice > 0) {
// //           newMainBalance = (parseFloat(card.mainBalance) + basePrice).toFixed(
// //             2,
// //           );
// //           cardUpdates.mainBalance = newMainBalance;
// //         }
// //         if (bonusValue > 0) {
// //           newBonusBalance = (
// //             parseFloat(card.bonusBalance) + bonusValue
// //           ).toFixed(2);
// //           cardUpdates.bonusBalance = newBonusBalance;
// //         }
// //         if (durationHours > 0) {
// //           const currentTime = parseFloat((card as any).timePlayBalance ?? "0");
// //           newTimePlayBalance = (currentTime + durationHours).toFixed(2);
// //           cardUpdates.timePlayBalance = newTimePlayBalance;
// //         }
// //         await card.update(cardUpdates, { transaction });

// //         if (basePrice > 0 || bonusValue > 0) {
// //           const tx = await walletTransactionRepository.createWithinTransaction(
// //             creator.tenantId,
// //             {
// //               cardId: data.cardId,
// //               locationId: data.locationId,
// //               cashierId: creator.userId,
// //               type: "recharge",
// //               amountMain: basePrice.toFixed(2),
// //               amountBonus: bonusValue.toFixed(2),
// //               amountTickets: 0,
// //               discountPct: "0.00",
// //               finalAmount: basePrice.toFixed(2),
// //               paymentMode: data.splits ? "MIXED" : (data.paymentMode ?? null),
// //               packageId: pkg.id,
// //               referenceId: `package-${pkg.id}-${data.customerId}-${Date.now()}`,
// //               balanceAfterMain: newMainBalance ?? card.mainBalance,
// //               balanceAfterBonus: newBonusBalance ?? card.bonusBalance,
// //               balanceAfterTickets: card.ticketBalance,
// //             },
// //             transaction,
// //           );

// //           if (data.splits) {
// //             await paymentSplitRepository.createManyWithinTransaction(
// //               creator.tenantId,
// //               tx.id,
// //               data.splits,
// //               transaction,
// //             );
// //           }
// //         }
// //       }

// //       if (basePrice > 0) {
// //         await this.evaluateVipStatusWithinTransaction(
// //           creator.tenantId,
// //           data.customerId,
// //           data.locationId,
// //           basePrice,
// //           transaction,
// //         );
// //       }

// //       const record = await customerPackageRepository.createForTenant(
// //         creator.tenantId,
// //         {
// //           locationId: data.locationId,
// //           packageId: pkg.id,
// //           customerId: data.customerId,
// //           cardId: data.cardId ?? null,
// //           assignedBy: creator.userId,
// //           amountPaid: (data.amountPaid ?? basePrice).toFixed(2),
// //           bonusCredited: bonusValue.toFixed(2),
// //           guestCount: data.guestCount ?? pkg.guestCount,
// //           durationHours: durationHours > 0 ? durationHours.toFixed(2) : null,
// //           expiresAt,
// //           sessionExpiresAt,
// //         } as any,
// //         { transaction },
// //       );

// //       return {
// //         id: record.id,
// //         packageId: pkg.id,
// //         packageName: pkg.name,
// //         customerId: data.customerId,
// //         cardId: data.cardId ?? null,
// //         bonusCredited: bonusValue.toFixed(2),
// //         newMainBalance,
// //         newBonusBalance,
// //         durationHours: record.durationHours,
// //         newTimePlayBalance,
// //         guestCount: record.guestCount,
// //         expiresAt: record.expiresAt,
// //         sessionExpiresAt: record.sessionExpiresAt,
// //         status: record.status,
// //       };
// //     });
// //   }

// //   async listCustomerPackages(tenantId: string, customerId: string) {
// //     const records = await customerPackageRepository.findForCustomer(
// //       tenantId,
// //       customerId,
// //     );
// //     return records.map((r) => ({
// //       id: r.id,
// //       packageId: r.packageId,
// //       packageName: (r as any).Package?.name,
// //       packageType: (r as any).Package?.type,
// //       amountPaid: r.amountPaid,
// //       bonusCredited: r.bonusCredited,
// //       durationHours: r.durationHours,
// //       guestCount: r.guestCount,
// //       expiresAt: r.expiresAt,
// //       sessionExpiresAt: r.sessionExpiresAt,
// //       status: r.status,
// //       createdAt: r.createdAt,
// //     }));
// //   }

// //   private toSummary(pkg: any) {
// //     return {
// //       id: pkg.id,
// //       locationId: pkg.locationId,
// //       name: pkg.name,
// //       description: pkg.description,
// //       imageUrl: pkg.imageUrl,
// //       type: pkg.type,
// //       pricingType: pkg.pricingType,
// //       basePrice: pkg.basePrice,
// //       bonusValue: pkg.bonusValue,
// //       guestCount: pkg.guestCount,
// //       minGuests: pkg.minGuests,
// //       maxGuests: pkg.maxGuests,
// //       validityDays: pkg.validityDays,
// //       durationHours: pkg.durationHours,
// //       validityHours: pkg.validityHours,
// //       inclusions: pkg.inclusions ?? [],
// //       terms: pkg.terms ?? [],
// //       highlightTag: pkg.highlightTag,
// //       displayOrder: pkg.displayOrder,
// //       // NEW (Card Categories) - so the admin package list/edit form
// //       // can show and pre-fill which category (if any) this package is
// //       // pinned to.
// //       defaultCategoryId: pkg.defaultCategoryId ?? null,
// //       status: pkg.status,
// //       createdBy: pkg.createdBy,
// //       creatorName: pkg.creator?.name ?? null,
// //     };
// //   }
// // }

// // export default new PackageService();

// // import packageRepository from "../repositories/package.repository";
// // import customerPackageRepository from "../repositories/customerPackage.repository";
// // import cardRepository from "../repositories/card.repository";
// // import walletTransactionRepository from "../repositories/wallettrnasaction.repository";
// // import paymentSplitRepository from "../repositories/paymentSplit.repository";
// // import { LocationRepository } from "../repositories/location.repository";
// // import sequelize from "../db/models/sequelize";
// // import {
// //   CreatePackageDTO,
// //   UpdatePackageDTO,
// //   AssignPackageDTO,
// // } from "../dto/package.dto";
// // import {
// //   BadRequestError,
// //   ForbiddenError,
// //   NotFoundError,
// // } from "../utils/errors/app.error";
// // import Package from "../db/models/package";
// // import Customer from "../db/models/customer";
// // import Location from "../db/models/location";
// // import { Transaction } from "sequelize";

// // interface CreatorContext {
// //   tenantId: string;
// //   userId: string;
// //   role: string;
// //   locationIds: string[];
// // }

// // const locationRepository = new LocationRepository();

// // class PackageService {
// //   async createPackage(creator: CreatorContext, data: CreatePackageDTO) {
// //     if (
// //       creator.role !== "tenant_super_admin" &&
// //       !creator.locationIds.includes(data.locationId)
// //     ) {
// //       throw new ForbiddenError(
// //         "You can only create packages for your own branch",
// //       );
// //     }

// //     const location = await locationRepository.findByIdForTenant(
// //       creator.tenantId,
// //       data.locationId,
// //     );
// //     if (!location) {
// //       throw new BadRequestError(
// //         `Location ${data.locationId} not found for this tenant`,
// //       );
// //     }

// //     const pkg = await packageRepository.createForTenant(creator.tenantId, {
// //       locationId: data.locationId,
// //       name: data.name,
// //       description: data.description ?? null,
// //       imageUrl: data.imageUrl ?? null,
// //       type: data.type,
// //       pricingType: data.pricingType ?? "flat",
// //       basePrice: String(data.basePrice),
// //       bonusValue: String(data.bonusValue ?? 0),
// //       guestCount: data.guestCount ?? null,
// //       minGuests: data.minGuests ?? null,
// //       maxGuests: data.maxGuests ?? null,
// //       validityDays: data.validityDays ?? null,
// //       durationHours:
// //         data.durationHours != null ? String(data.durationHours) : null,
// //       validityHours: data.validityHours ?? null,
// //       inclusions: data.inclusions ?? null,
// //       terms: data.terms ?? null,
// //       highlightTag: data.highlightTag ?? null,
// //       displayOrder: data.displayOrder ?? 0,
// //       createdBy: creator.userId,
// //     } as any);

// //     return this.toSummary(pkg);
// //   }

// //   // tenant_super_admin sees every branch's packages (optionally narrowed
// //   // to one via locationId), location_admin/cashier see only their own -
// //   // identical visibility rule to Inventory, Expenses, Staff.
// //   async listPackages(
// //     creator: CreatorContext,
// //     opts: { activeOnly: boolean; locationId?: string },
// //   ) {
// //     const where: any = {};
// //     if (opts.activeOnly) where.status = "active";

// //     if (creator.role === "tenant_super_admin") {
// //       if (opts.locationId) where.locationId = opts.locationId;
// //     } else {
// //       where.locationId = creator.locationIds;
// //     }

// //     const packages = await packageRepository.findAllForTenantWithCreator(
// //       creator.tenantId,
// //       {
// //         where,
// //         order: [
// //           ["displayOrder", "ASC"],
// //           ["name", "ASC"],
// //         ],
// //       },
// //     );
// //     return packages.map((p) => this.toSummary(p));
// //   }

// //   async getPackageById(creator: CreatorContext, id: string) {
// //     const pkg = await this.findAccessible(creator, id);
// //     return this.toSummary(pkg);
// //   }

// //   async updatePackage(
// //     creator: CreatorContext,
// //     id: string,
// //     data: UpdatePackageDTO,
// //   ) {
// //     await this.findAccessible(creator, id);

// //     const updates: any = {};
// //     if (data.name !== undefined) updates.name = data.name;
// //     if (data.description !== undefined) updates.description = data.description;
// //     if (data.imageUrl !== undefined) updates.imageUrl = data.imageUrl;
// //     if (data.type !== undefined) updates.type = data.type;
// //     if (data.pricingType !== undefined) updates.pricingType = data.pricingType;
// //     if (data.basePrice !== undefined)
// //       updates.basePrice = String(data.basePrice);
// //     if (data.bonusValue !== undefined)
// //       updates.bonusValue = String(data.bonusValue);
// //     if (data.guestCount !== undefined) updates.guestCount = data.guestCount;
// //     if (data.minGuests !== undefined) updates.minGuests = data.minGuests;
// //     if (data.maxGuests !== undefined) updates.maxGuests = data.maxGuests;
// //     if (data.validityDays !== undefined)
// //       updates.validityDays = data.validityDays;
// //     if (data.durationHours !== undefined) {
// //       updates.durationHours =
// //         data.durationHours != null ? String(data.durationHours) : null;
// //     }
// //     if (data.validityHours !== undefined)
// //       updates.validityHours = data.validityHours;
// //     if (data.inclusions !== undefined) updates.inclusions = data.inclusions;
// //     if (data.terms !== undefined) updates.terms = data.terms;
// //     if (data.highlightTag !== undefined)
// //       updates.highlightTag = data.highlightTag;
// //     if (data.displayOrder !== undefined)
// //       updates.displayOrder = data.displayOrder;
// //     if (data.status !== undefined) updates.status = data.status;

// //     const updated = await packageRepository.updateForTenant(
// //       creator.tenantId,
// //       id,
// //       updates,
// //     );
// //     return this.toSummary(updated!);
// //   }

// //   async deactivatePackage(creator: CreatorContext, id: string) {
// //     const existing = await this.findAccessible(creator, id);
// //     if (existing.status === "inactive")
// //       throw new BadRequestError("Package is already inactive");
// //     const updated = await packageRepository.updateForTenant(
// //       creator.tenantId,
// //       id,
// //       { status: "inactive" } as any,
// //     );
// //     return this.toSummary(updated!);
// //   }

// //   async reactivatePackage(creator: CreatorContext, id: string) {
// //     const existing = await this.findAccessible(creator, id);
// //     if (existing.status === "active")
// //       throw new BadRequestError("Package is already active");
// //     const updated = await packageRepository.updateForTenant(
// //       creator.tenantId,
// //       id,
// //       { status: "active" } as any,
// //     );
// //     return this.toSummary(updated!);
// //   }

// //   private async findAccessible(
// //     creator: CreatorContext,
// //     packageId: string,
// //   ): Promise<Package> {
// //     const pkg = await packageRepository.findByIdForTenant(
// //       creator.tenantId,
// //       packageId,
// //     );
// //     if (!pkg) throw new NotFoundError("Package not found");
// //     if (
// //       creator.role !== "tenant_super_admin" &&
// //       !creator.locationIds.includes(pkg.locationId)
// //     ) {
// //       throw new ForbiddenError(
// //         "You don't have access to this branch's packages",
// //       );
// //     }
// //     return pkg;
// //   }

// //   private computeExpiry(pkg: {
// //     validityHours: number | null;
// //     validityDays: number | null;
// //   }): Date | null {
// //     if (pkg.validityHours)
// //       return new Date(Date.now() + pkg.validityHours * 60 * 60 * 1000);
// //     if (pkg.validityDays)
// //       return new Date(Date.now() + pkg.validityDays * 24 * 60 * 60 * 1000);
// //     return null;
// //   }

// //   private async evaluateVipStatusWithinTransaction(
// //     tenantId: string,
// //     customerId: string,
// //     locationId: string,
// //     transactionAmount: number,
// //     transaction: Transaction,
// //   ) {
// //     const location = await Location.findOne({
// //       where: { id: locationId, tenantId },
// //       transaction,
// //     });
// //     const threshold = Number(location?.vipThreshold ?? 10000);
// //     const shouldBeVip = transactionAmount >= threshold;

// //     const customer = await Customer.findOne({
// //       where: { id: customerId, tenantId },
// //       transaction,
// //     });
// //     if (!customer || customer.isVip === shouldBeVip) return;

// //     await customer.update({ isVip: shouldBeVip }, { transaction });
// //   }

// //   async assignPackage(creator: CreatorContext, data: AssignPackageDTO) {
// //     const pkg = await packageRepository.findByIdForTenant(
// //       creator.tenantId,
// //       data.packageId,
// //     );
// //     if (!pkg) throw new NotFoundError("Package not found");
// //     if (pkg.status !== "active")
// //       throw new BadRequestError("This package is not active");

// //     if (pkg.locationId !== data.locationId) {
// //       throw new BadRequestError(
// //         "This package belongs to a different branch and can't be assigned here",
// //       );
// //     }
// //     if (
// //       creator.role !== "tenant_super_admin" &&
// //       !creator.locationIds.includes(data.locationId)
// //     ) {
// //       throw new ForbiddenError(
// //         "You can only assign packages at your own branch",
// //       );
// //     }

// //     const basePrice = parseFloat(pkg.basePrice);
// //     const bonusValue = parseFloat(pkg.bonusValue);
// //     const durationHours =
// //       pkg.durationHours != null ? parseFloat(pkg.durationHours) : 0;
// //     const expiresAt = this.computeExpiry(pkg);
// //     const sessionExpiresAt =
// //       durationHours > 0
// //         ? new Date(Date.now() + durationHours * 60 * 60 * 1000)
// //         : null;

// //     if (basePrice > 0 && data.cardId && !data.paymentMode && !data.splits) {
// //       throw new BadRequestError(
// //         "paymentMode or splits is required when this package has a base price to collect",
// //       );
// //     }
// //     if (data.splits) {
// //       const splitTotal = Number(
// //         data.splits.reduce((sum, s) => sum + s.amount, 0).toFixed(2),
// //       );
// //       if (splitTotal !== basePrice) {
// //         throw new BadRequestError(
// //           `Split amounts total ${splitTotal}, but ${basePrice} is the package price - they must match exactly`,
// //         );
// //       }
// //     }

// //     return sequelize.transaction(async (transaction) => {
// //       let newMainBalance: string | null = null;
// //       let newBonusBalance: string | null = null;
// //       let newTimePlayBalance: string | null = null;

// //       if (
// //         data.cardId &&
// //         (basePrice > 0 || bonusValue > 0 || durationHours > 0)
// //       ) {
// //         const card = await cardRepository.findByIdForUpdate(
// //           creator.tenantId,
// //           data.cardId,
// //           transaction,
// //         );
// //         if (!card) throw new NotFoundError("Card not found");
// //         if (card.status !== "active")
// //           throw new BadRequestError(
// //             `Card is ${card.status}, cannot assign package`,
// //           );

// //         const cardUpdates: any = {};
// //         if (basePrice > 0) {
// //           newMainBalance = (parseFloat(card.mainBalance) + basePrice).toFixed(
// //             2,
// //           );
// //           cardUpdates.mainBalance = newMainBalance;
// //         }
// //         if (bonusValue > 0) {
// //           newBonusBalance = (
// //             parseFloat(card.bonusBalance) + bonusValue
// //           ).toFixed(2);
// //           cardUpdates.bonusBalance = newBonusBalance;
// //         }
// //         if (durationHours > 0) {
// //           const currentTime = parseFloat((card as any).timePlayBalance ?? "0");
// //           newTimePlayBalance = (currentTime + durationHours).toFixed(2);
// //           cardUpdates.timePlayBalance = newTimePlayBalance;
// //         }
// //         await card.update(cardUpdates, { transaction });

// //         if (basePrice > 0 || bonusValue > 0) {
// //           const tx = await walletTransactionRepository.createWithinTransaction(
// //             creator.tenantId,
// //             {
// //               cardId: data.cardId,
// //               locationId: data.locationId,
// //               cashierId: creator.userId,
// //               type: "recharge",
// //               amountMain: basePrice.toFixed(2),
// //               amountBonus: bonusValue.toFixed(2),
// //               amountTickets: 0,
// //               discountPct: "0.00",
// //               finalAmount: basePrice.toFixed(2),
// //               paymentMode: data.splits ? "MIXED" : (data.paymentMode ?? null),
// //               packageId: pkg.id,
// //               referenceId: `package-${pkg.id}-${data.customerId}-${Date.now()}`,
// //               balanceAfterMain: newMainBalance ?? card.mainBalance,
// //               balanceAfterBonus: newBonusBalance ?? card.bonusBalance,
// //               balanceAfterTickets: card.ticketBalance,
// //             },
// //             transaction,
// //           );

// //           if (data.splits) {
// //             await paymentSplitRepository.createManyWithinTransaction(
// //               creator.tenantId,
// //               tx.id,
// //               data.splits,
// //               transaction,
// //             );
// //           }
// //         }
// //       }

// //       if (basePrice > 0) {
// //         await this.evaluateVipStatusWithinTransaction(
// //           creator.tenantId,
// //           data.customerId,
// //           data.locationId,
// //           basePrice,
// //           transaction,
// //         );
// //       }

// //       const record = await customerPackageRepository.createForTenant(
// //         creator.tenantId,
// //         {
// //           locationId: data.locationId,
// //           packageId: pkg.id,
// //           customerId: data.customerId,
// //           cardId: data.cardId ?? null,
// //           assignedBy: creator.userId,
// //           amountPaid: (data.amountPaid ?? basePrice).toFixed(2),
// //           bonusCredited: bonusValue.toFixed(2),
// //           guestCount: data.guestCount ?? pkg.guestCount,
// //           durationHours: durationHours > 0 ? durationHours.toFixed(2) : null,
// //           expiresAt,
// //           sessionExpiresAt,
// //         } as any,
// //         { transaction },
// //       );

// //       return {
// //         id: record.id,
// //         packageId: pkg.id,
// //         packageName: pkg.name,
// //         customerId: data.customerId,
// //         cardId: data.cardId ?? null,
// //         bonusCredited: bonusValue.toFixed(2),
// //         newMainBalance,
// //         newBonusBalance,
// //         durationHours: record.durationHours,
// //         newTimePlayBalance,
// //         guestCount: record.guestCount,
// //         expiresAt: record.expiresAt,
// //         sessionExpiresAt: record.sessionExpiresAt,
// //         status: record.status,
// //       };
// //     });
// //   }

// //   async listCustomerPackages(tenantId: string, customerId: string) {
// //     const records = await customerPackageRepository.findForCustomer(
// //       tenantId,
// //       customerId,
// //     );
// //     return records.map((r) => ({
// //       id: r.id,
// //       packageId: r.packageId,
// //       packageName: (r as any).Package?.name,
// //       packageType: (r as any).Package?.type,
// //       amountPaid: r.amountPaid,
// //       bonusCredited: r.bonusCredited,
// //       durationHours: r.durationHours,
// //       guestCount: r.guestCount,
// //       expiresAt: r.expiresAt,
// //       sessionExpiresAt: r.sessionExpiresAt,
// //       status: r.status,
// //       createdAt: r.createdAt,
// //     }));
// //   }

// //   private toSummary(pkg: any) {
// //     return {
// //       id: pkg.id,
// //       locationId: pkg.locationId,
// //       name: pkg.name,
// //       description: pkg.description,
// //       imageUrl: pkg.imageUrl,
// //       type: pkg.type,
// //       pricingType: pkg.pricingType,
// //       basePrice: pkg.basePrice,
// //       bonusValue: pkg.bonusValue,
// //       guestCount: pkg.guestCount,
// //       minGuests: pkg.minGuests,
// //       maxGuests: pkg.maxGuests,
// //       validityDays: pkg.validityDays,
// //       durationHours: pkg.durationHours,
// //       validityHours: pkg.validityHours,
// //       inclusions: pkg.inclusions ?? [],
// //       terms: pkg.terms ?? [],
// //       highlightTag: pkg.highlightTag,
// //       displayOrder: pkg.displayOrder,
// //       status: pkg.status,
// //       createdBy: pkg.createdBy,
// //       creatorName: pkg.creator?.name ?? null,
// //     };
// //   }
// // }

// // export default new PackageService();

// import packageRepository from "../repositories/package.repository";
// import customerPackageRepository from "../repositories/customerPackage.repository";
// import cardRepository from "../repositories/card.repository";
// import walletTransactionRepository from "../repositories/wallettrnasaction.repository";
// import paymentSplitRepository from "../repositories/paymentSplit.repository";
// import { LocationRepository } from "../repositories/location.repository";
// import sequelize from "../db/models/sequelize";
// import {
//   CreatePackageDTO,
//   UpdatePackageDTO,
//   AssignPackageDTO,
// } from "../dto/package.dto";
// import {
//   BadRequestError,
//   ForbiddenError,
//   NotFoundError,
// } from "../utils/errors/app.error";
// import Package from "../db/models/package";
// import Customer from "../db/models/customer";
// import Location from "../db/models/location";
// import { Transaction } from "sequelize";
// import { assertDevicesUsable } from "../utils/deviceAccess.util";

// interface CreatorContext {
//   tenantId: string;
//   userId: string;
//   role: string;
//   locationIds: string[];
// }

// const locationRepository = new LocationRepository();

// class PackageService {
//   async createPackage(creator: CreatorContext, data: CreatePackageDTO) {
//     if (
//       creator.role !== "tenant_super_admin" &&
//       !creator.locationIds.includes(data.locationId)
//     ) {
//       throw new ForbiddenError(
//         "You can only create packages for your own branch",
//       );
//     }

//     const location = await locationRepository.findByIdForTenant(
//       creator.tenantId,
//       data.locationId,
//     );
//     if (!location) {
//       throw new BadRequestError(
//         `Location ${data.locationId} not found for this tenant`,
//       );
//     }

//     // NEW - preset games may span branches (super admin) - validate them.
//     if (data.defaultDevices && data.defaultDevices.length > 0) {
//       await assertDevicesUsable(
//         creator,
//         data.defaultDevices.map((d: any) => d.deviceId),
//       );
//     }

//     const pkg = await packageRepository.createForTenant(creator.tenantId, {
//       locationId: data.locationId,
//       name: data.name,
//       description: data.description ?? null,
//       imageUrl: data.imageUrl ?? null,
//       type: data.type,
//       pricingType: data.pricingType ?? "flat",
//       basePrice: String(data.basePrice),
//       bonusValue: String(data.bonusValue ?? 0),
//       guestCount: data.guestCount ?? null,
//       minGuests: data.minGuests ?? null,
//       maxGuests: data.maxGuests ?? null,
//       validityDays: data.validityDays ?? null,
//       durationHours:
//         data.durationHours != null ? String(data.durationHours) : null,
//       validityHours: data.validityHours ?? null,
//       inclusions: data.inclusions ?? null,
//       terms: data.terms ?? null,
//       highlightTag: data.highlightTag ?? null,
//       displayOrder: data.displayOrder ?? 0,
//       // NEW (Card Categories) - optional pin to a card category; null
//       // when not set, same as every other optional field here.
//       defaultCategoryId: data.defaultCategoryId ?? null,
//       // NEW - optional preset game list for parties.
//       defaultDevices: data.defaultDevices ?? null,
//       createdBy: creator.userId,
//     } as any);

//     return this.toSummary(pkg);
//   }

//   // tenant_super_admin sees every branch's packages (optionally narrowed
//   // to one via locationId), location_admin/cashier see only their own -
//   // identical visibility rule to Inventory, Expenses, Staff.
//   async listPackages(
//     creator: CreatorContext,
//     opts: { activeOnly: boolean; locationId?: string },
//   ) {
//     const where: any = {};
//     if (opts.activeOnly) where.status = "active";

//     if (creator.role === "tenant_super_admin") {
//       if (opts.locationId) where.locationId = opts.locationId;
//     } else {
//       where.locationId = creator.locationIds;
//     }

//     const packages = await packageRepository.findAllForTenantWithCreator(
//       creator.tenantId,
//       {
//         where,
//         order: [
//           ["displayOrder", "ASC"],
//           ["name", "ASC"],
//         ],
//       },
//     );
//     return packages.map((p) => this.toSummary(p));
//   }

//   async getPackageById(creator: CreatorContext, id: string) {
//     const pkg = await this.findAccessible(creator, id);
//     return this.toSummary(pkg);
//   }

//   async updatePackage(
//     creator: CreatorContext,
//     id: string,
//     data: UpdatePackageDTO,
//   ) {
//     await this.findAccessible(creator, id);

//     const updates: any = {};
//     if (data.name !== undefined) updates.name = data.name;
//     if (data.description !== undefined) updates.description = data.description;
//     if (data.imageUrl !== undefined) updates.imageUrl = data.imageUrl;
//     if (data.type !== undefined) updates.type = data.type;
//     if (data.pricingType !== undefined) updates.pricingType = data.pricingType;
//     if (data.basePrice !== undefined)
//       updates.basePrice = String(data.basePrice);
//     if (data.bonusValue !== undefined)
//       updates.bonusValue = String(data.bonusValue);
//     if (data.guestCount !== undefined) updates.guestCount = data.guestCount;
//     if (data.minGuests !== undefined) updates.minGuests = data.minGuests;
//     if (data.maxGuests !== undefined) updates.maxGuests = data.maxGuests;
//     if (data.validityDays !== undefined)
//       updates.validityDays = data.validityDays;
//     if (data.durationHours !== undefined) {
//       updates.durationHours =
//         data.durationHours != null ? String(data.durationHours) : null;
//     }
//     if (data.validityHours !== undefined)
//       updates.validityHours = data.validityHours;
//     if (data.inclusions !== undefined) updates.inclusions = data.inclusions;
//     if (data.terms !== undefined) updates.terms = data.terms;
//     if (data.highlightTag !== undefined)
//       updates.highlightTag = data.highlightTag;
//     if (data.displayOrder !== undefined)
//       updates.displayOrder = data.displayOrder;
//     if (data.status !== undefined) updates.status = data.status;
//     // NEW (Card Categories) - lets an admin pin/unpin/change which
//     // category this package hands out. Explicit null clears the pin
//     // (falls back to amount-range/manual resolution again).
//     if (data.defaultCategoryId !== undefined)
//       updates.defaultCategoryId = data.defaultCategoryId;
//     // NEW
//     if (data.defaultDevices !== undefined) {
//       await assertDevicesUsable(
//         creator,
//         (data.defaultDevices ?? []).map((d: any) => d.deviceId),
//       );
//       updates.defaultDevices = data.defaultDevices;
//     }

//     const updated = await packageRepository.updateForTenant(
//       creator.tenantId,
//       id,
//       updates,
//     );
//     return this.toSummary(updated!);
//   }

//   async deactivatePackage(creator: CreatorContext, id: string) {
//     const existing = await this.findAccessible(creator, id);
//     if (existing.status === "inactive")
//       throw new BadRequestError("Package is already inactive");
//     const updated = await packageRepository.updateForTenant(
//       creator.tenantId,
//       id,
//       { status: "inactive" } as any,
//     );
//     return this.toSummary(updated!);
//   }

//   async reactivatePackage(creator: CreatorContext, id: string) {
//     const existing = await this.findAccessible(creator, id);
//     if (existing.status === "active")
//       throw new BadRequestError("Package is already active");
//     const updated = await packageRepository.updateForTenant(
//       creator.tenantId,
//       id,
//       { status: "active" } as any,
//     );
//     return this.toSummary(updated!);
//   }

//   private async findAccessible(
//     creator: CreatorContext,
//     packageId: string,
//   ): Promise<Package> {
//     const pkg = await packageRepository.findByIdForTenant(
//       creator.tenantId,
//       packageId,
//     );
//     if (!pkg) throw new NotFoundError("Package not found");
//     if (
//       creator.role !== "tenant_super_admin" &&
//       !creator.locationIds.includes(pkg.locationId)
//     ) {
//       throw new ForbiddenError(
//         "You don't have access to this branch's packages",
//       );
//     }
//     return pkg;
//   }

//   private computeExpiry(pkg: {
//     validityHours: number | null;
//     validityDays: number | null;
//   }): Date | null {
//     if (pkg.validityHours)
//       return new Date(Date.now() + pkg.validityHours * 60 * 60 * 1000);
//     if (pkg.validityDays)
//       return new Date(Date.now() + pkg.validityDays * 24 * 60 * 60 * 1000);
//     return null;
//   }

//   private async evaluateVipStatusWithinTransaction(
//     tenantId: string,
//     customerId: string,
//     locationId: string,
//     transactionAmount: number,
//     transaction: Transaction,
//   ) {
//     const location = await Location.findOne({
//       where: { id: locationId, tenantId },
//       transaction,
//     });
//     const threshold = Number(location?.vipThreshold ?? 10000);
//     const shouldBeVip = transactionAmount >= threshold;

//     const customer = await Customer.findOne({
//       where: { id: customerId, tenantId },
//       transaction,
//     });
//     if (!customer || customer.isVip === shouldBeVip) return;

//     await customer.update({ isVip: shouldBeVip }, { transaction });
//   }

//   async assignPackage(creator: CreatorContext, data: AssignPackageDTO) {
//     const pkg = await packageRepository.findByIdForTenant(
//       creator.tenantId,
//       data.packageId,
//     );
//     if (!pkg) throw new NotFoundError("Package not found");
//     if (pkg.status !== "active")
//       throw new BadRequestError("This package is not active");

//     if (pkg.locationId !== data.locationId) {
//       throw new BadRequestError(
//         "This package belongs to a different branch and can't be assigned here",
//       );
//     }
//     if (
//       creator.role !== "tenant_super_admin" &&
//       !creator.locationIds.includes(data.locationId)
//     ) {
//       throw new ForbiddenError(
//         "You can only assign packages at your own branch",
//       );
//     }

//     const basePrice = parseFloat(pkg.basePrice);
//     const bonusValue = parseFloat(pkg.bonusValue);
//     const durationHours =
//       pkg.durationHours != null ? parseFloat(pkg.durationHours) : 0;
//     const expiresAt = this.computeExpiry(pkg);
//     const sessionExpiresAt =
//       durationHours > 0
//         ? new Date(Date.now() + durationHours * 60 * 60 * 1000)
//         : null;

//     if (basePrice > 0 && data.cardId && !data.paymentMode && !data.splits) {
//       throw new BadRequestError(
//         "paymentMode or splits is required when this package has a base price to collect",
//       );
//     }
//     if (data.splits) {
//       const splitTotal = Number(
//         data.splits.reduce((sum, s) => sum + s.amount, 0).toFixed(2),
//       );
//       if (splitTotal !== basePrice) {
//         throw new BadRequestError(
//           `Split amounts total ${splitTotal}, but ${basePrice} is the package price - they must match exactly`,
//         );
//       }
//     }

//     return sequelize.transaction(async (transaction) => {
//       let newMainBalance: string | null = null;
//       let newBonusBalance: string | null = null;
//       let newTimePlayBalance: string | null = null;

//       if (
//         data.cardId &&
//         (basePrice > 0 || bonusValue > 0 || durationHours > 0)
//       ) {
//         const card = await cardRepository.findByIdForUpdate(
//           creator.tenantId,
//           data.cardId,
//           transaction,
//         );
//         if (!card) throw new NotFoundError("Card not found");
//         if (card.status !== "active")
//           throw new BadRequestError(
//             `Card is ${card.status}, cannot assign package`,
//           );

//         const cardUpdates: any = {};
//         if (basePrice > 0) {
//           newMainBalance = (parseFloat(card.mainBalance) + basePrice).toFixed(
//             2,
//           );
//           cardUpdates.mainBalance = newMainBalance;
//         }
//         if (bonusValue > 0) {
//           newBonusBalance = (
//             parseFloat(card.bonusBalance) + bonusValue
//           ).toFixed(2);
//           cardUpdates.bonusBalance = newBonusBalance;
//         }
//         if (durationHours > 0) {
//           const currentTime = parseFloat((card as any).timePlayBalance ?? "0");
//           newTimePlayBalance = (currentTime + durationHours).toFixed(2);
//           cardUpdates.timePlayBalance = newTimePlayBalance;
//         }
//         await card.update(cardUpdates, { transaction });

//         if (basePrice > 0 || bonusValue > 0) {
//           const tx = await walletTransactionRepository.createWithinTransaction(
//             creator.tenantId,
//             {
//               cardId: data.cardId,
//               locationId: data.locationId,
//               cashierId: creator.userId,
//               type: "recharge",
//               amountMain: basePrice.toFixed(2),
//               amountBonus: bonusValue.toFixed(2),
//               amountTickets: 0,
//               discountPct: "0.00",
//               finalAmount: basePrice.toFixed(2),
//               paymentMode: data.splits ? "MIXED" : (data.paymentMode ?? null),
//               packageId: pkg.id,
//               referenceId: `package-${pkg.id}-${data.customerId}-${Date.now()}`,
//               balanceAfterMain: newMainBalance ?? card.mainBalance,
//               balanceAfterBonus: newBonusBalance ?? card.bonusBalance,
//               balanceAfterTickets: card.ticketBalance,
//             },
//             transaction,
//           );

//           if (data.splits) {
//             await paymentSplitRepository.createManyWithinTransaction(
//               creator.tenantId,
//               tx.id,
//               data.splits,
//               transaction,
//             );
//           }
//         }
//       }

//       if (basePrice > 0) {
//         await this.evaluateVipStatusWithinTransaction(
//           creator.tenantId,
//           data.customerId,
//           data.locationId,
//           basePrice,
//           transaction,
//         );
//       }

//       const record = await customerPackageRepository.createForTenant(
//         creator.tenantId,
//         {
//           locationId: data.locationId,
//           packageId: pkg.id,
//           customerId: data.customerId,
//           cardId: data.cardId ?? null,
//           assignedBy: creator.userId,
//           amountPaid: (data.amountPaid ?? basePrice).toFixed(2),
//           bonusCredited: bonusValue.toFixed(2),
//           guestCount: data.guestCount ?? pkg.guestCount,
//           durationHours: durationHours > 0 ? durationHours.toFixed(2) : null,
//           expiresAt,
//           sessionExpiresAt,
//         } as any,
//         { transaction },
//       );

//       return {
//         id: record.id,
//         packageId: pkg.id,
//         packageName: pkg.name,
//         customerId: data.customerId,
//         cardId: data.cardId ?? null,
//         bonusCredited: bonusValue.toFixed(2),
//         newMainBalance,
//         newBonusBalance,
//         durationHours: record.durationHours,
//         newTimePlayBalance,
//         guestCount: record.guestCount,
//         expiresAt: record.expiresAt,
//         sessionExpiresAt: record.sessionExpiresAt,
//         status: record.status,
//       };
//     });
//   }

//   async listCustomerPackages(tenantId: string, customerId: string) {
//     const records = await customerPackageRepository.findForCustomer(
//       tenantId,
//       customerId,
//     );
//     return records.map((r) => ({
//       id: r.id,
//       packageId: r.packageId,
//       packageName: (r as any).Package?.name,
//       packageType: (r as any).Package?.type,
//       amountPaid: r.amountPaid,
//       bonusCredited: r.bonusCredited,
//       durationHours: r.durationHours,
//       guestCount: r.guestCount,
//       expiresAt: r.expiresAt,
//       sessionExpiresAt: r.sessionExpiresAt,
//       status: r.status,
//       createdAt: r.createdAt,
//     }));
//   }

//   private toSummary(pkg: any) {
//     return {
//       id: pkg.id,
//       locationId: pkg.locationId,
//       name: pkg.name,
//       description: pkg.description,
//       imageUrl: pkg.imageUrl,
//       type: pkg.type,
//       pricingType: pkg.pricingType,
//       basePrice: pkg.basePrice,
//       bonusValue: pkg.bonusValue,
//       guestCount: pkg.guestCount,
//       minGuests: pkg.minGuests,
//       maxGuests: pkg.maxGuests,
//       validityDays: pkg.validityDays,
//       durationHours: pkg.durationHours,
//       validityHours: pkg.validityHours,
//       inclusions: pkg.inclusions ?? [],
//       terms: pkg.terms ?? [],
//       highlightTag: pkg.highlightTag,
//       displayOrder: pkg.displayOrder,
//       // NEW (Card Categories) - so the admin package list/edit form
//       // can show and pre-fill which category (if any) this package is
//       // pinned to.
//       defaultCategoryId: pkg.defaultCategoryId ?? null,
//       // NEW
//       defaultDevices: pkg.defaultDevices ?? [],
//       status: pkg.status,
//       createdBy: pkg.createdBy,
//       creatorName: pkg.creator?.name ?? null,
//     };
//   }
// }

// export default new PackageService();

// import packageRepository from "../repositories/package.repository";
// import customerPackageRepository from "../repositories/customerPackage.repository";
// import cardRepository from "../repositories/card.repository";
// import walletTransactionRepository from "../repositories/wallettrnasaction.repository";
// import paymentSplitRepository from "../repositories/paymentSplit.repository";
// import { LocationRepository } from "../repositories/location.repository";
// import sequelize from "../db/models/sequelize";
// import {
//   CreatePackageDTO,
//   UpdatePackageDTO,
//   AssignPackageDTO,
// } from "../dto/package.dto";
// import {
//   BadRequestError,
//   ForbiddenError,
//   NotFoundError,
// } from "../utils/errors/app.error";
// import Package from "../db/models/package";
// import Customer from "../db/models/customer";
// import Location from "../db/models/location";
// import { Transaction } from "sequelize";

// interface CreatorContext {
//   tenantId: string;
//   userId: string;
//   role: string;
//   locationIds: string[];
// }

// const locationRepository = new LocationRepository();

// class PackageService {
//   async createPackage(creator: CreatorContext, data: CreatePackageDTO) {
//     if (
//       creator.role !== "tenant_super_admin" &&
//       !creator.locationIds.includes(data.locationId)
//     ) {
//       throw new ForbiddenError(
//         "You can only create packages for your own branch",
//       );
//     }

//     const location = await locationRepository.findByIdForTenant(
//       creator.tenantId,
//       data.locationId,
//     );
//     if (!location) {
//       throw new BadRequestError(
//         `Location ${data.locationId} not found for this tenant`,
//       );
//     }

//     const pkg = await packageRepository.createForTenant(creator.tenantId, {
//       locationId: data.locationId,
//       name: data.name,
//       description: data.description ?? null,
//       imageUrl: data.imageUrl ?? null,
//       type: data.type,
//       pricingType: data.pricingType ?? "flat",
//       basePrice: String(data.basePrice),
//       bonusValue: String(data.bonusValue ?? 0),
//       guestCount: data.guestCount ?? null,
//       minGuests: data.minGuests ?? null,
//       maxGuests: data.maxGuests ?? null,
//       validityDays: data.validityDays ?? null,
//       durationHours:
//         data.durationHours != null ? String(data.durationHours) : null,
//       validityHours: data.validityHours ?? null,
//       inclusions: data.inclusions ?? null,
//       terms: data.terms ?? null,
//       highlightTag: data.highlightTag ?? null,
//       displayOrder: data.displayOrder ?? 0,
//       createdBy: creator.userId,
//     } as any);

//     return this.toSummary(pkg);
//   }

//   // tenant_super_admin sees every branch's packages (optionally narrowed
//   // to one via locationId), location_admin/cashier see only their own -
//   // identical visibility rule to Inventory, Expenses, Staff.
//   async listPackages(
//     creator: CreatorContext,
//     opts: { activeOnly: boolean; locationId?: string },
//   ) {
//     const where: any = {};
//     if (opts.activeOnly) where.status = "active";

//     if (creator.role === "tenant_super_admin") {
//       if (opts.locationId) where.locationId = opts.locationId;
//     } else {
//       where.locationId = creator.locationIds;
//     }

//     const packages = await packageRepository.findAllForTenantWithCreator(
//       creator.tenantId,
//       {
//         where,
//         order: [
//           ["displayOrder", "ASC"],
//           ["name", "ASC"],
//         ],
//       },
//     );
//     return packages.map((p) => this.toSummary(p));
//   }

//   async getPackageById(creator: CreatorContext, id: string) {
//     const pkg = await this.findAccessible(creator, id);
//     return this.toSummary(pkg);
//   }

//   async updatePackage(
//     creator: CreatorContext,
//     id: string,
//     data: UpdatePackageDTO,
//   ) {
//     await this.findAccessible(creator, id);

//     const updates: any = {};
//     if (data.name !== undefined) updates.name = data.name;
//     if (data.description !== undefined) updates.description = data.description;
//     if (data.imageUrl !== undefined) updates.imageUrl = data.imageUrl;
//     if (data.type !== undefined) updates.type = data.type;
//     if (data.pricingType !== undefined) updates.pricingType = data.pricingType;
//     if (data.basePrice !== undefined)
//       updates.basePrice = String(data.basePrice);
//     if (data.bonusValue !== undefined)
//       updates.bonusValue = String(data.bonusValue);
//     if (data.guestCount !== undefined) updates.guestCount = data.guestCount;
//     if (data.minGuests !== undefined) updates.minGuests = data.minGuests;
//     if (data.maxGuests !== undefined) updates.maxGuests = data.maxGuests;
//     if (data.validityDays !== undefined)
//       updates.validityDays = data.validityDays;
//     if (data.durationHours !== undefined) {
//       updates.durationHours =
//         data.durationHours != null ? String(data.durationHours) : null;
//     }
//     if (data.validityHours !== undefined)
//       updates.validityHours = data.validityHours;
//     if (data.inclusions !== undefined) updates.inclusions = data.inclusions;
//     if (data.terms !== undefined) updates.terms = data.terms;
//     if (data.highlightTag !== undefined)
//       updates.highlightTag = data.highlightTag;
//     if (data.displayOrder !== undefined)
//       updates.displayOrder = data.displayOrder;
//     if (data.status !== undefined) updates.status = data.status;

//     const updated = await packageRepository.updateForTenant(
//       creator.tenantId,
//       id,
//       updates,
//     );
//     return this.toSummary(updated!);
//   }

//   async deactivatePackage(creator: CreatorContext, id: string) {
//     const existing = await this.findAccessible(creator, id);
//     if (existing.status === "inactive")
//       throw new BadRequestError("Package is already inactive");
//     const updated = await packageRepository.updateForTenant(
//       creator.tenantId,
//       id,
//       { status: "inactive" } as any,
//     );
//     return this.toSummary(updated!);
//   }

//   async reactivatePackage(creator: CreatorContext, id: string) {
//     const existing = await this.findAccessible(creator, id);
//     if (existing.status === "active")
//       throw new BadRequestError("Package is already active");
//     const updated = await packageRepository.updateForTenant(
//       creator.tenantId,
//       id,
//       { status: "active" } as any,
//     );
//     return this.toSummary(updated!);
//   }

//   private async findAccessible(
//     creator: CreatorContext,
//     packageId: string,
//   ): Promise<Package> {
//     const pkg = await packageRepository.findByIdForTenant(
//       creator.tenantId,
//       packageId,
//     );
//     if (!pkg) throw new NotFoundError("Package not found");
//     if (
//       creator.role !== "tenant_super_admin" &&
//       !creator.locationIds.includes(pkg.locationId)
//     ) {
//       throw new ForbiddenError(
//         "You don't have access to this branch's packages",
//       );
//     }
//     return pkg;
//   }

//   private computeExpiry(pkg: {
//     validityHours: number | null;
//     validityDays: number | null;
//   }): Date | null {
//     if (pkg.validityHours)
//       return new Date(Date.now() + pkg.validityHours * 60 * 60 * 1000);
//     if (pkg.validityDays)
//       return new Date(Date.now() + pkg.validityDays * 24 * 60 * 60 * 1000);
//     return null;
//   }

//   private async evaluateVipStatusWithinTransaction(
//     tenantId: string,
//     customerId: string,
//     locationId: string,
//     transactionAmount: number,
//     transaction: Transaction,
//   ) {
//     const location = await Location.findOne({
//       where: { id: locationId, tenantId },
//       transaction,
//     });
//     const threshold = Number(location?.vipThreshold ?? 10000);
//     const shouldBeVip = transactionAmount >= threshold;

//     const customer = await Customer.findOne({
//       where: { id: customerId, tenantId },
//       transaction,
//     });
//     if (!customer || customer.isVip === shouldBeVip) return;

//     await customer.update({ isVip: shouldBeVip }, { transaction });
//   }

//   async assignPackage(creator: CreatorContext, data: AssignPackageDTO) {
//     const pkg = await packageRepository.findByIdForTenant(
//       creator.tenantId,
//       data.packageId,
//     );
//     if (!pkg) throw new NotFoundError("Package not found");
//     if (pkg.status !== "active")
//       throw new BadRequestError("This package is not active");

//     if (pkg.locationId !== data.locationId) {
//       throw new BadRequestError(
//         "This package belongs to a different branch and can't be assigned here",
//       );
//     }
//     if (
//       creator.role !== "tenant_super_admin" &&
//       !creator.locationIds.includes(data.locationId)
//     ) {
//       throw new ForbiddenError(
//         "You can only assign packages at your own branch",
//       );
//     }

//     const basePrice = parseFloat(pkg.basePrice);
//     const bonusValue = parseFloat(pkg.bonusValue);
//     const durationHours =
//       pkg.durationHours != null ? parseFloat(pkg.durationHours) : 0;
//     const expiresAt = this.computeExpiry(pkg);
//     const sessionExpiresAt =
//       durationHours > 0
//         ? new Date(Date.now() + durationHours * 60 * 60 * 1000)
//         : null;

//     if (basePrice > 0 && data.cardId && !data.paymentMode && !data.splits) {
//       throw new BadRequestError(
//         "paymentMode or splits is required when this package has a base price to collect",
//       );
//     }
//     if (data.splits) {
//       const splitTotal = Number(
//         data.splits.reduce((sum, s) => sum + s.amount, 0).toFixed(2),
//       );
//       if (splitTotal !== basePrice) {
//         throw new BadRequestError(
//           `Split amounts total ${splitTotal}, but ${basePrice} is the package price - they must match exactly`,
//         );
//       }
//     }

//     return sequelize.transaction(async (transaction) => {
//       let newMainBalance: string | null = null;
//       let newBonusBalance: string | null = null;
//       let newTimePlayBalance: string | null = null;

//       if (
//         data.cardId &&
//         (basePrice > 0 || bonusValue > 0 || durationHours > 0)
//       ) {
//         const card = await cardRepository.findByIdForUpdate(
//           creator.tenantId,
//           data.cardId,
//           transaction,
//         );
//         if (!card) throw new NotFoundError("Card not found");
//         if (card.status !== "active")
//           throw new BadRequestError(
//             `Card is ${card.status}, cannot assign package`,
//           );

//         const cardUpdates: any = {};
//         if (basePrice > 0) {
//           newMainBalance = (parseFloat(card.mainBalance) + basePrice).toFixed(
//             2,
//           );
//           cardUpdates.mainBalance = newMainBalance;
//         }
//         if (bonusValue > 0) {
//           newBonusBalance = (
//             parseFloat(card.bonusBalance) + bonusValue
//           ).toFixed(2);
//           cardUpdates.bonusBalance = newBonusBalance;
//         }
//         if (durationHours > 0) {
//           const currentTime = parseFloat((card as any).timePlayBalance ?? "0");
//           newTimePlayBalance = (currentTime + durationHours).toFixed(2);
//           cardUpdates.timePlayBalance = newTimePlayBalance;
//         }
//         await card.update(cardUpdates, { transaction });

//         if (basePrice > 0 || bonusValue > 0) {
//           const tx = await walletTransactionRepository.createWithinTransaction(
//             creator.tenantId,
//             {
//               cardId: data.cardId,
//               locationId: data.locationId,
//               cashierId: creator.userId,
//               type: "recharge",
//               amountMain: basePrice.toFixed(2),
//               amountBonus: bonusValue.toFixed(2),
//               amountTickets: 0,
//               discountPct: "0.00",
//               finalAmount: basePrice.toFixed(2),
//               paymentMode: data.splits ? "MIXED" : (data.paymentMode ?? null),
//               packageId: pkg.id,
//               referenceId: `package-${pkg.id}-${data.customerId}-${Date.now()}`,
//               balanceAfterMain: newMainBalance ?? card.mainBalance,
//               balanceAfterBonus: newBonusBalance ?? card.bonusBalance,
//               balanceAfterTickets: card.ticketBalance,
//             },
//             transaction,
//           );

//           if (data.splits) {
//             await paymentSplitRepository.createManyWithinTransaction(
//               creator.tenantId,
//               tx.id,
//               data.splits,
//               transaction,
//             );
//           }
//         }
//       }

//       if (basePrice > 0) {
//         await this.evaluateVipStatusWithinTransaction(
//           creator.tenantId,
//           data.customerId,
//           data.locationId,
//           basePrice,
//           transaction,
//         );
//       }

//       const record = await customerPackageRepository.createForTenant(
//         creator.tenantId,
//         {
//           locationId: data.locationId,
//           packageId: pkg.id,
//           customerId: data.customerId,
//           cardId: data.cardId ?? null,
//           assignedBy: creator.userId,
//           amountPaid: (data.amountPaid ?? basePrice).toFixed(2),
//           bonusCredited: bonusValue.toFixed(2),
//           guestCount: data.guestCount ?? pkg.guestCount,
//           durationHours: durationHours > 0 ? durationHours.toFixed(2) : null,
//           expiresAt,
//           sessionExpiresAt,
//         } as any,
//         { transaction },
//       );

//       return {
//         id: record.id,
//         packageId: pkg.id,
//         packageName: pkg.name,
//         customerId: data.customerId,
//         cardId: data.cardId ?? null,
//         bonusCredited: bonusValue.toFixed(2),
//         newMainBalance,
//         newBonusBalance,
//         durationHours: record.durationHours,
//         newTimePlayBalance,
//         guestCount: record.guestCount,
//         expiresAt: record.expiresAt,
//         sessionExpiresAt: record.sessionExpiresAt,
//         status: record.status,
//       };
//     });
//   }

//   async listCustomerPackages(tenantId: string, customerId: string) {
//     const records = await customerPackageRepository.findForCustomer(
//       tenantId,
//       customerId,
//     );
//     return records.map((r) => ({
//       id: r.id,
//       packageId: r.packageId,
//       packageName: (r as any).Package?.name,
//       packageType: (r as any).Package?.type,
//       amountPaid: r.amountPaid,
//       bonusCredited: r.bonusCredited,
//       durationHours: r.durationHours,
//       guestCount: r.guestCount,
//       expiresAt: r.expiresAt,
//       sessionExpiresAt: r.sessionExpiresAt,
//       status: r.status,
//       createdAt: r.createdAt,
//     }));
//   }

//   private toSummary(pkg: any) {
//     return {
//       id: pkg.id,
//       locationId: pkg.locationId,
//       name: pkg.name,
//       description: pkg.description,
//       imageUrl: pkg.imageUrl,
//       type: pkg.type,
//       pricingType: pkg.pricingType,
//       basePrice: pkg.basePrice,
//       bonusValue: pkg.bonusValue,
//       guestCount: pkg.guestCount,
//       minGuests: pkg.minGuests,
//       maxGuests: pkg.maxGuests,
//       validityDays: pkg.validityDays,
//       durationHours: pkg.durationHours,
//       validityHours: pkg.validityHours,
//       inclusions: pkg.inclusions ?? [],
//       terms: pkg.terms ?? [],
//       highlightTag: pkg.highlightTag,
//       displayOrder: pkg.displayOrder,
//       status: pkg.status,
//       createdBy: pkg.createdBy,
//       creatorName: pkg.creator?.name ?? null,
//     };
//   }
// }

// export default new PackageService();

import packageRepository from "../repositories/package.repository";
import customerPackageRepository from "../repositories/customerPackage.repository";
import cardRepository from "../repositories/card.repository";
import walletTransactionRepository from "../repositories/wallettrnasaction.repository";
import paymentSplitRepository from "../repositories/paymentSplit.repository";
import { LocationRepository } from "../repositories/location.repository";
import sequelize from "../db/models/sequelize";
import {
  CreatePackageDTO,
  UpdatePackageDTO,
  AssignPackageDTO,
} from "../dto/package.dto";
import {
  BadRequestError,
  ForbiddenError,
  NotFoundError,
} from "../utils/errors/app.error";
import Package from "../db/models/package";
import Customer from "../db/models/customer";
import Location from "../db/models/location";
import { Transaction } from "sequelize";
import { assertDevicesUsable } from "../utils/deviceAccess.util";
import auditLogService from "./auditLog.service";

interface CreatorContext {
  tenantId: string;
  userId: string;
  role: string;
  locationIds: string[];
}

const locationRepository = new LocationRepository();

class PackageService {
  async createPackage(creator: CreatorContext, data: CreatePackageDTO) {
    if (
      creator.role !== "tenant_super_admin" &&
      !creator.locationIds.includes(data.locationId)
    ) {
      throw new ForbiddenError(
        "You can only create packages for your own branch",
      );
    }

    const location = await locationRepository.findByIdForTenant(
      creator.tenantId,
      data.locationId,
    );
    if (!location) {
      throw new BadRequestError(
        `Location ${data.locationId} not found for this tenant`,
      );
    }

    // NEW - preset games may span branches (super admin) - validate them.
    if (data.defaultDevices && data.defaultDevices.length > 0) {
      await assertDevicesUsable(
        creator,
        data.defaultDevices.map((d: any) => d.deviceId),
      );
    }

    const pkg = await packageRepository.createForTenant(creator.tenantId, {
      locationId: data.locationId,
      name: data.name,
      description: data.description ?? null,
      imageUrl: data.imageUrl ?? null,
      type: data.type,
      pricingType: data.pricingType ?? "flat",
      basePrice: String(data.basePrice),
      bonusValue: String(data.bonusValue ?? 0),
      guestCount: data.guestCount ?? null,
      minGuests: data.minGuests ?? null,
      maxGuests: data.maxGuests ?? null,
      validityDays: data.validityDays ?? null,
      durationHours:
        data.durationHours != null ? String(data.durationHours) : null,
      validityHours: data.validityHours ?? null,
      inclusions: data.inclusions ?? null,
      terms: data.terms ?? null,
      highlightTag: data.highlightTag ?? null,
      displayOrder: data.displayOrder ?? 0,
      // NEW (Card Categories) - optional pin to a card category; null
      // when not set, same as every other optional field here.
      defaultCategoryId: data.defaultCategoryId ?? null,
      // NEW - optional preset game list for parties.
      defaultDevices: data.defaultDevices ?? null,
      createdBy: creator.userId,
    } as any);

    return this.toSummary(pkg);
  }

  // tenant_super_admin sees every branch's packages (optionally narrowed
  // to one via locationId), location_admin/cashier see only their own -
  // identical visibility rule to Inventory, Expenses, Staff.
  async listPackages(
    creator: CreatorContext,
    opts: { activeOnly: boolean; locationId?: string },
  ) {
    const where: any = {};
    if (opts.activeOnly) where.status = "active";

    if (creator.role === "tenant_super_admin") {
      if (opts.locationId) where.locationId = opts.locationId;
    } else {
      where.locationId = creator.locationIds;
    }

    const packages = await packageRepository.findAllForTenantWithCreator(
      creator.tenantId,
      {
        where,
        order: [
          ["displayOrder", "ASC"],
          ["name", "ASC"],
        ],
      },
    );
    return packages.map((p) => this.toSummary(p));
  }

  async getPackageById(creator: CreatorContext, id: string) {
    const pkg = await this.findAccessible(creator, id);
    return this.toSummary(pkg);
  }

  async updatePackage(
    creator: CreatorContext,
    id: string,
    data: UpdatePackageDTO,
  ) {
    await this.findAccessible(creator, id);

    const updates: any = {};
    if (data.name !== undefined) updates.name = data.name;
    if (data.description !== undefined) updates.description = data.description;
    if (data.imageUrl !== undefined) updates.imageUrl = data.imageUrl;
    if (data.type !== undefined) updates.type = data.type;
    if (data.pricingType !== undefined) updates.pricingType = data.pricingType;
    if (data.basePrice !== undefined)
      updates.basePrice = String(data.basePrice);
    if (data.bonusValue !== undefined)
      updates.bonusValue = String(data.bonusValue);
    if (data.guestCount !== undefined) updates.guestCount = data.guestCount;
    if (data.minGuests !== undefined) updates.minGuests = data.minGuests;
    if (data.maxGuests !== undefined) updates.maxGuests = data.maxGuests;
    if (data.validityDays !== undefined)
      updates.validityDays = data.validityDays;
    if (data.durationHours !== undefined) {
      updates.durationHours =
        data.durationHours != null ? String(data.durationHours) : null;
    }
    if (data.validityHours !== undefined)
      updates.validityHours = data.validityHours;
    if (data.inclusions !== undefined) updates.inclusions = data.inclusions;
    if (data.terms !== undefined) updates.terms = data.terms;
    if (data.highlightTag !== undefined)
      updates.highlightTag = data.highlightTag;
    if (data.displayOrder !== undefined)
      updates.displayOrder = data.displayOrder;
    if (data.status !== undefined) updates.status = data.status;
    // NEW (Card Categories) - lets an admin pin/unpin/change which
    // category this package hands out. Explicit null clears the pin
    // (falls back to amount-range/manual resolution again).
    if (data.defaultCategoryId !== undefined)
      updates.defaultCategoryId = data.defaultCategoryId;
    // NEW
    if (data.defaultDevices !== undefined) {
      await assertDevicesUsable(
        creator,
        (data.defaultDevices ?? []).map((d: any) => d.deviceId),
      );
      updates.defaultDevices = data.defaultDevices;
    }

    const updated = await packageRepository.updateForTenant(
      creator.tenantId,
      id,
      updates,
    );
    return this.toSummary(updated!);
  }

  async deactivatePackage(creator: CreatorContext, id: string) {
    const existing = await this.findAccessible(creator, id);
    if (existing.status === "inactive")
      throw new BadRequestError("Package is already inactive");
    const updated = await packageRepository.updateForTenant(
      creator.tenantId,
      id,
      { status: "inactive" } as any,
    );
    return this.toSummary(updated!);
  }

  // NEW - permanently delete a package that was NEVER used (e.g. a test
  // package). A package that has ANY history is refused - deactivate it
  // instead - because the database would otherwise silently blank the
  // package link on old bookings / parties / payments / wallet entries
  // (ON DELETE SET NULL) and rewrite history.
  async deletePackage(creator: CreatorContext, id: string) {
    const existing = await this.findAccessible(creator, id);

    await sequelize.transaction(async (t) => {
      // lock the package row so nobody can start using it mid-check
      const locked = await Package.findOne({
        where: { id, tenantId: creator.tenantId },
        transaction: t,
        lock: t.LOCK.UPDATE,
      });
      if (!locked) throw new NotFoundError("Package not found");

      const checks: Array<[string, string, string]> = [
        [
          "bookings",
          "booking(s)",
          "SELECT COUNT(*) AS n FROM bookings WHERE package_id = :id",
        ],
        [
          "parties",
          "party(ies)",
          "SELECT COUNT(*) AS n FROM parties WHERE package_id = :id",
        ],
        [
          "wallet_transactions",
          "wallet entry(ies)",
          "SELECT COUNT(*) AS n FROM wallet_transactions WHERE package_id = :id",
        ],
        [
          "payment_orders",
          "online payment(s)",
          "SELECT COUNT(*) AS n FROM payment_orders WHERE package_id = :id",
        ],
        [
          "customer_packages",
          "customer purchase(s)",
          "SELECT COUNT(*) AS n FROM customer_packages WHERE package_id = :id",
        ],
        [
          "automation_rules",
          "automation rule(s)",
          "SELECT COUNT(*) AS n FROM automation_rules WHERE config LIKE CONCAT('%', :id, '%')",
        ],
      ];
      const used: string[] = [];
      for (const [, label, sql] of checks) {
        const [rows] = (await sequelize.query(sql, {
          replacements: { id },
          transaction: t,
        })) as any;
        const n = Number(rows?.[0]?.n ?? 0);
        if (n > 0) used.push(`${n} ${label}`);
      }
      if (used.length > 0) {
        throw new BadRequestError(
          `This package has already been used (${used.join(", ")}), so it can't be deleted - deactivate it instead. ` +
            `(If those are only test parties, remove the test party first from its Bill screen, then delete the package.)`,
        );
      }

      await Package.destroy({
        where: { id, tenantId: creator.tenantId },
        transaction: t,
      });
    });

    await auditLogService.log({
      tenantId: creator.tenantId,
      locationId: existing.locationId,
      actorId: creator.userId,
      actorRole: creator.role,
      action: "delete",
      entityType: "package",
      entityId: id,
      summary: `Package "${existing.name}" deleted (never used)`.slice(0, 300),
      meta: { event: "package_deleted", name: existing.name },
    } as any);

    return { id, deleted: true };
  }

  async reactivatePackage(creator: CreatorContext, id: string) {
    const existing = await this.findAccessible(creator, id);
    if (existing.status === "active")
      throw new BadRequestError("Package is already active");
    const updated = await packageRepository.updateForTenant(
      creator.tenantId,
      id,
      { status: "active" } as any,
    );
    return this.toSummary(updated!);
  }

  private async findAccessible(
    creator: CreatorContext,
    packageId: string,
  ): Promise<Package> {
    const pkg = await packageRepository.findByIdForTenant(
      creator.tenantId,
      packageId,
    );
    if (!pkg) throw new NotFoundError("Package not found");
    if (
      creator.role !== "tenant_super_admin" &&
      !creator.locationIds.includes(pkg.locationId)
    ) {
      throw new ForbiddenError(
        "You don't have access to this branch's packages",
      );
    }
    return pkg;
  }

  private computeExpiry(pkg: {
    validityHours: number | null;
    validityDays: number | null;
  }): Date | null {
    if (pkg.validityHours)
      return new Date(Date.now() + pkg.validityHours * 60 * 60 * 1000);
    if (pkg.validityDays)
      return new Date(Date.now() + pkg.validityDays * 24 * 60 * 60 * 1000);
    return null;
  }

  private async evaluateVipStatusWithinTransaction(
    tenantId: string,
    customerId: string,
    locationId: string,
    transactionAmount: number,
    transaction: Transaction,
  ) {
    const location = await Location.findOne({
      where: { id: locationId, tenantId },
      transaction,
    });
    const threshold = Number(location?.vipThreshold ?? 10000);
    const shouldBeVip = transactionAmount >= threshold;

    const customer = await Customer.findOne({
      where: { id: customerId, tenantId },
      transaction,
    });
    if (!customer || customer.isVip === shouldBeVip) return;

    await customer.update({ isVip: shouldBeVip }, { transaction });
  }

  async assignPackage(creator: CreatorContext, data: AssignPackageDTO) {
    const pkg = await packageRepository.findByIdForTenant(
      creator.tenantId,
      data.packageId,
    );
    if (!pkg) throw new NotFoundError("Package not found");
    if (pkg.status !== "active")
      throw new BadRequestError("This package is not active");

    if (pkg.locationId !== data.locationId) {
      throw new BadRequestError(
        "This package belongs to a different branch and can't be assigned here",
      );
    }
    if (
      creator.role !== "tenant_super_admin" &&
      !creator.locationIds.includes(data.locationId)
    ) {
      throw new ForbiddenError(
        "You can only assign packages at your own branch",
      );
    }

    const basePrice = parseFloat(pkg.basePrice);
    const bonusValue = parseFloat(pkg.bonusValue);
    const durationHours =
      pkg.durationHours != null ? parseFloat(pkg.durationHours) : 0;
    const expiresAt = this.computeExpiry(pkg);
    const sessionExpiresAt =
      durationHours > 0
        ? new Date(Date.now() + durationHours * 60 * 60 * 1000)
        : null;

    if (basePrice > 0 && data.cardId && !data.paymentMode && !data.splits) {
      throw new BadRequestError(
        "paymentMode or splits is required when this package has a base price to collect",
      );
    }
    if (data.splits) {
      const splitTotal = Number(
        data.splits.reduce((sum, s) => sum + s.amount, 0).toFixed(2),
      );
      if (splitTotal !== basePrice) {
        throw new BadRequestError(
          `Split amounts total ${splitTotal}, but ${basePrice} is the package price - they must match exactly`,
        );
      }
    }

    return sequelize.transaction(async (transaction) => {
      let newMainBalance: string | null = null;
      let newBonusBalance: string | null = null;
      let newTimePlayBalance: string | null = null;

      if (
        data.cardId &&
        (basePrice > 0 || bonusValue > 0 || durationHours > 0)
      ) {
        const card = await cardRepository.findByIdForUpdate(
          creator.tenantId,
          data.cardId,
          transaction,
        );
        if (!card) throw new NotFoundError("Card not found");
        if (card.status !== "active")
          throw new BadRequestError(
            `Card is ${card.status}, cannot assign package`,
          );

        const cardUpdates: any = {};
        if (basePrice > 0) {
          newMainBalance = (parseFloat(card.mainBalance) + basePrice).toFixed(
            2,
          );
          cardUpdates.mainBalance = newMainBalance;
        }
        if (bonusValue > 0) {
          newBonusBalance = (
            parseFloat(card.bonusBalance) + bonusValue
          ).toFixed(2);
          cardUpdates.bonusBalance = newBonusBalance;
        }
        if (durationHours > 0) {
          const currentTime = parseFloat((card as any).timePlayBalance ?? "0");
          newTimePlayBalance = (currentTime + durationHours).toFixed(2);
          cardUpdates.timePlayBalance = newTimePlayBalance;
        }
        await card.update(cardUpdates, { transaction });

        if (basePrice > 0 || bonusValue > 0) {
          const tx = await walletTransactionRepository.createWithinTransaction(
            creator.tenantId,
            {
              cardId: data.cardId,
              locationId: data.locationId,
              cashierId: creator.userId,
              type: "recharge",
              amountMain: basePrice.toFixed(2),
              amountBonus: bonusValue.toFixed(2),
              amountTickets: 0,
              discountPct: "0.00",
              finalAmount: basePrice.toFixed(2),
              paymentMode: data.splits ? "MIXED" : (data.paymentMode ?? null),
              packageId: pkg.id,
              referenceId: `package-${pkg.id}-${data.customerId}-${Date.now()}`,
              balanceAfterMain: newMainBalance ?? card.mainBalance,
              balanceAfterBonus: newBonusBalance ?? card.bonusBalance,
              balanceAfterTickets: card.ticketBalance,
            },
            transaction,
          );

          if (data.splits) {
            await paymentSplitRepository.createManyWithinTransaction(
              creator.tenantId,
              tx.id,
              data.splits,
              transaction,
            );
          }
        }
      }

      if (basePrice > 0) {
        await this.evaluateVipStatusWithinTransaction(
          creator.tenantId,
          data.customerId,
          data.locationId,
          basePrice,
          transaction,
        );
      }

      const record = await customerPackageRepository.createForTenant(
        creator.tenantId,
        {
          locationId: data.locationId,
          packageId: pkg.id,
          customerId: data.customerId,
          cardId: data.cardId ?? null,
          assignedBy: creator.userId,
          amountPaid: (data.amountPaid ?? basePrice).toFixed(2),
          bonusCredited: bonusValue.toFixed(2),
          guestCount: data.guestCount ?? pkg.guestCount,
          durationHours: durationHours > 0 ? durationHours.toFixed(2) : null,
          expiresAt,
          sessionExpiresAt,
        } as any,
        { transaction },
      );

      return {
        id: record.id,
        packageId: pkg.id,
        packageName: pkg.name,
        customerId: data.customerId,
        cardId: data.cardId ?? null,
        bonusCredited: bonusValue.toFixed(2),
        newMainBalance,
        newBonusBalance,
        durationHours: record.durationHours,
        newTimePlayBalance,
        guestCount: record.guestCount,
        expiresAt: record.expiresAt,
        sessionExpiresAt: record.sessionExpiresAt,
        status: record.status,
      };
    });
  }

  async listCustomerPackages(tenantId: string, customerId: string) {
    const records = await customerPackageRepository.findForCustomer(
      tenantId,
      customerId,
    );
    return records.map((r) => ({
      id: r.id,
      packageId: r.packageId,
      packageName: (r as any).Package?.name,
      packageType: (r as any).Package?.type,
      amountPaid: r.amountPaid,
      bonusCredited: r.bonusCredited,
      durationHours: r.durationHours,
      guestCount: r.guestCount,
      expiresAt: r.expiresAt,
      sessionExpiresAt: r.sessionExpiresAt,
      status: r.status,
      createdAt: r.createdAt,
    }));
  }

  private toSummary(pkg: any) {
    return {
      id: pkg.id,
      locationId: pkg.locationId,
      name: pkg.name,
      description: pkg.description,
      imageUrl: pkg.imageUrl,
      type: pkg.type,
      pricingType: pkg.pricingType,
      basePrice: pkg.basePrice,
      bonusValue: pkg.bonusValue,
      guestCount: pkg.guestCount,
      minGuests: pkg.minGuests,
      maxGuests: pkg.maxGuests,
      validityDays: pkg.validityDays,
      durationHours: pkg.durationHours,
      validityHours: pkg.validityHours,
      inclusions: pkg.inclusions ?? [],
      terms: pkg.terms ?? [],
      highlightTag: pkg.highlightTag,
      displayOrder: pkg.displayOrder,
      // NEW (Card Categories) - so the admin package list/edit form
      // can show and pre-fill which category (if any) this package is
      // pinned to.
      defaultCategoryId: pkg.defaultCategoryId ?? null,
      // NEW
      defaultDevices: pkg.defaultDevices ?? [],
      status: pkg.status,
      createdBy: pkg.createdBy,
      creatorName: pkg.creator?.name ?? null,
    };
  }
}

export default new PackageService();
