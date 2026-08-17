// // // // // import packageRepository from "../repositories/package.repository";
// // // // // import { CreatePackageDTO } from "../dto/package.dto";
// // // // // import { NotFoundError } from "../utils/errors/app.error";

// // // // // class PackageService {
// // // // //   async listActivePackages(tenantId: string) {
// // // // //     const packages = await packageRepository.findActiveForTenant(tenantId);
// // // // //     return packages.map((p) => this.toSummary(p));
// // // // //   }

// // // // //   async getPackageById(tenantId: string, id: string) {
// // // // //     const pkg = await packageRepository.findByIdForTenant(tenantId, id);
// // // // //     if (!pkg) throw new NotFoundError("Package not found");
// // // // //     return this.toSummary(pkg);
// // // // //   }

// // // // //   async createPackage(tenantId: string, data: CreatePackageDTO) {
// // // // //     const pkg = await packageRepository.createForTenant(tenantId, {
// // // // //       name: data.name,
// // // // //       type: data.type,
// // // // //       basePrice: String(data.basePrice),
// // // // //       bonusValue: String(data.bonusValue ?? 0),
// // // // //       guestCount: data.guestCount ?? null,
// // // // //       validityDays: data.validityDays ?? null,
// // // // //     } as any);
// // // // //     return this.toSummary(pkg);
// // // // //   }

// // // // //   private toSummary(pkg: any) {
// // // // //     return {
// // // // //       id: pkg.id,
// // // // //       name: pkg.name,
// // // // //       type: pkg.type,
// // // // //       basePrice: pkg.basePrice,
// // // // //       bonusValue: pkg.bonusValue,
// // // // //       guestCount: pkg.guestCount,
// // // // //       validityDays: pkg.validityDays,
// // // // //       status: pkg.status,
// // // // //     };
// // // // //   }
// // // // // }

// // // // // export default new PackageService();

// // // // import packageRepository from "../repositories/package.repository";
// // // // import customerPackageRepository from "../repositories/customerPackage.repository";
// // // // import cardRepository from "../repositories/card.repository";
// // // // import walletTransactionRepository from "../repositories/wallettrnasaction.repository";
// // // // import sequelize from "../db/models/sequelize";
// // // // import {
// // // //   CreatePackageDTO,
// // // //   UpdatePackageDTO,
// // // //   AssignPackageDTO,
// // // // } from "../dto/package.dto";
// // // // import { BadRequestError, NotFoundError } from "../utils/errors/app.error";

// // // // interface CreatorContext {
// // // //   tenantId: string;
// // // //   userId: string;
// // // // }

// // // // class PackageService {
// // // //   async listActivePackages(tenantId: string) {
// // // //     const packages = await packageRepository.findActiveForTenant(tenantId);
// // // //     return packages.map((p) => this.toSummary(p));
// // // //   }

// // // //   async listAllPackages(tenantId: string) {
// // // //     const packages = await packageRepository.findAllIncludingInactive(tenantId);
// // // //     return packages.map((p) => this.toSummary(p));
// // // //   }

// // // //   async getPackageById(tenantId: string, id: string) {
// // // //     const pkg = await packageRepository.findByIdForTenant(tenantId, id);
// // // //     if (!pkg) throw new NotFoundError("Package not found");
// // // //     return this.toSummary(pkg);
// // // //   }

// // // //   async createPackage(tenantId: string, data: CreatePackageDTO) {
// // // //     const pkg = await packageRepository.createForTenant(tenantId, {
// // // //       name: data.name,
// // // //       type: data.type,
// // // //       basePrice: String(data.basePrice),
// // // //       bonusValue: String(data.bonusValue ?? 0),
// // // //       guestCount: data.guestCount ?? null,
// // // //       validityDays: data.validityDays ?? null,
// // // //       durationHours:
// // // //         data.durationHours != null ? String(data.durationHours) : null,
// // // //       validityHours: data.validityHours ?? null,
// // // //     } as any);
// // // //     return this.toSummary(pkg);
// // // //   }

// // // //   async updatePackage(tenantId: string, id: string, data: UpdatePackageDTO) {
// // // //     const existing = await packageRepository.findByIdForTenant(tenantId, id);
// // // //     if (!existing) throw new NotFoundError("Package not found");

// // // //     const updates: any = {};
// // // //     if (data.name !== undefined) updates.name = data.name;
// // // //     if (data.type !== undefined) updates.type = data.type;
// // // //     if (data.basePrice !== undefined)
// // // //       updates.basePrice = String(data.basePrice);
// // // //     if (data.bonusValue !== undefined)
// // // //       updates.bonusValue = String(data.bonusValue);
// // // //     if (data.guestCount !== undefined) updates.guestCount = data.guestCount;
// // // //     if (data.validityDays !== undefined)
// // // //       updates.validityDays = data.validityDays;
// // // //     if (data.durationHours !== undefined) {
// // // //       updates.durationHours =
// // // //         data.durationHours != null ? String(data.durationHours) : null;
// // // //     }
// // // //     if (data.validityHours !== undefined)
// // // //       updates.validityHours = data.validityHours;
// // // //     if (data.status !== undefined) updates.status = data.status;

// // // //     const updated = await packageRepository.updateForTenant(
// // // //       tenantId,
// // // //       id,
// // // //       updates,
// // // //     );
// // // //     return this.toSummary(updated!);
// // // //   }

// // // //   async deactivatePackage(tenantId: string, id: string) {
// // // //     const existing = await packageRepository.findByIdForTenant(tenantId, id);
// // // //     if (!existing) throw new NotFoundError("Package not found");
// // // //     if (existing.status === "inactive")
// // // //       throw new BadRequestError("Package is already inactive");
// // // //     const updated = await packageRepository.updateForTenant(tenantId, id, {
// // // //       status: "inactive",
// // // //     } as any);
// // // //     return this.toSummary(updated!);
// // // //   }

// // // //   async reactivatePackage(tenantId: string, id: string) {
// // // //     const existing = await packageRepository.findByIdForTenant(tenantId, id);
// // // //     if (!existing) throw new NotFoundError("Package not found");
// // // //     if (existing.status === "active")
// // // //       throw new BadRequestError("Package is already active");
// // // //     const updated = await packageRepository.updateForTenant(tenantId, id, {
// // // //       status: "active",
// // // //     } as any);
// // // //     return this.toSummary(updated!);
// // // //   }

// // // //   private computeExpiry(pkg: {
// // // //     validityHours: number | null;
// // // //     validityDays: number | null;
// // // //   }): Date | null {
// // // //     if (pkg.validityHours)
// // // //       return new Date(Date.now() + pkg.validityHours * 60 * 60 * 1000);
// // // //     if (pkg.validityDays)
// // // //       return new Date(Date.now() + pkg.validityDays * 24 * 60 * 60 * 1000);
// // // //     return null;
// // // //   }

// // // //   // CORRECTED - the wallet_transactions insert now matches the REAL
// // // //   // schema confirmed directly from card.service.ts's recharge() method
// // // //   // (cashierId, not operatorId; plus locationId, amountMain,
// // // //   // amountTickets, discountPct, finalAmount, balanceAfterMain,
// // // //   // balanceAfterTickets - all required, all missing from the earlier
// // // //   // draft of this method).
// // // //   async assignPackage(
// // // //     creator: { tenantId: string; userId: string },
// // // //     data: AssignPackageDTO,
// // // //   ) {
// // // //     const pkg = await packageRepository.findByIdForTenant(
// // // //       creator.tenantId,
// // // //       data.packageId,
// // // //     );
// // // //     if (!pkg) throw new NotFoundError("Package not found");
// // // //     if (pkg.status !== "active")
// // // //       throw new BadRequestError("This package is not active");

// // // //     const bonusValue = parseFloat(pkg.bonusValue);
// // // //     const durationHours =
// // // //       pkg.durationHours != null ? parseFloat(pkg.durationHours) : 0;
// // // //     const expiresAt = this.computeExpiry(pkg);
// // // //     const sessionExpiresAt =
// // // //       durationHours > 0
// // // //         ? new Date(Date.now() + durationHours * 60 * 60 * 1000)
// // // //         : null;

// // // //     return sequelize.transaction(async (transaction) => {
// // // //       let newBonusBalance: string | null = null;
// // // //       let newTimePlayBalance: string | null = null;

// // // //       if (data.cardId && (bonusValue > 0 || durationHours > 0)) {
// // // //         const card = await cardRepository.findByIdForUpdate(
// // // //           creator.tenantId,
// // // //           data.cardId,
// // // //           transaction,
// // // //         );
// // // //         if (!card) throw new NotFoundError("Card not found");
// // // //         if (card.status !== "active")
// // // //           throw new BadRequestError(
// // // //             `Card is ${card.status}, cannot assign package`,
// // // //           );

// // // //         const cardUpdates: any = {};
// // // //         if (bonusValue > 0) {
// // // //           newBonusBalance = (
// // // //             parseFloat(card.bonusBalance) + bonusValue
// // // //           ).toFixed(2);
// // // //           cardUpdates.bonusBalance = newBonusBalance;
// // // //         }
// // // //         if (durationHours > 0) {
// // // //           const currentTime = parseFloat((card as any).timePlayBalance ?? "0");
// // // //           newTimePlayBalance = (currentTime + durationHours).toFixed(2);
// // // //           cardUpdates.timePlayBalance = newTimePlayBalance;
// // // //         }
// // // //         await card.update(cardUpdates, { transaction });

// // // //         if (bonusValue > 0) {
// // // //           await walletTransactionRepository.createWithinTransaction(
// // // //             creator.tenantId,
// // // //             {
// // // //               cardId: data.cardId,
// // // //               locationId: data.locationId,
// // // //               cashierId: creator.userId,
// // // //               type: "recharge",
// // // //               amountMain: "0.00",
// // // //               amountBonus: bonusValue.toFixed(2),
// // // //               amountTickets: 0,
// // // //               discountPct: "0.00",
// // // //               finalAmount: "0.00",
// // // //               paymentMode: null,
// // // //               packageId: pkg.id,
// // // //               referenceId: `package-${pkg.id}-${data.customerId}-${Date.now()}`,
// // // //               balanceAfterMain: card.mainBalance,
// // // //               balanceAfterBonus: newBonusBalance,
// // // //               balanceAfterTickets: card.ticketBalance,
// // // //             },
// // // //             transaction,
// // // //           );
// // // //         }
// // // //       }

// // // //       const record = await customerPackageRepository.createForTenant(
// // // //         creator.tenantId,
// // // //         {
// // // //           locationId: data.locationId,
// // // //           packageId: pkg.id,
// // // //           customerId: data.customerId,
// // // //           cardId: data.cardId ?? null,
// // // //           assignedBy: creator.userId,
// // // //           amountPaid: (data.amountPaid ?? parseFloat(pkg.basePrice)).toFixed(2),
// // // //           bonusCredited: bonusValue.toFixed(2),
// // // //           guestCount: data.guestCount ?? pkg.guestCount,
// // // //           durationHours: durationHours > 0 ? durationHours.toFixed(2) : null,
// // // //           expiresAt,
// // // //           sessionExpiresAt,
// // // //         } as any,
// // // //         { transaction },
// // // //       );

// // // //       return {
// // // //         id: record.id,
// // // //         packageId: pkg.id,
// // // //         packageName: pkg.name,
// // // //         customerId: data.customerId,
// // // //         cardId: data.cardId ?? null,
// // // //         bonusCredited: bonusValue.toFixed(2),
// // // //         newBonusBalance,
// // // //         durationHours: record.durationHours,
// // // //         newTimePlayBalance,
// // // //         guestCount: record.guestCount,
// // // //         expiresAt: record.expiresAt,
// // // //         sessionExpiresAt: record.sessionExpiresAt,
// // // //         status: record.status,
// // // //       };
// // // //     });
// // // //   }

// // // //   async listCustomerPackages(tenantId: string, customerId: string) {
// // // //     const records = await customerPackageRepository.findForCustomer(
// // // //       tenantId,
// // // //       customerId,
// // // //     );
// // // //     return records.map((r) => ({
// // // //       id: r.id,
// // // //       packageId: r.packageId,
// // // //       packageName: (r as any).Package?.name,
// // // //       packageType: (r as any).Package?.type,
// // // //       amountPaid: r.amountPaid,
// // // //       bonusCredited: r.bonusCredited,
// // // //       durationHours: r.durationHours,
// // // //       guestCount: r.guestCount,
// // // //       expiresAt: r.expiresAt,
// // // //       sessionExpiresAt: r.sessionExpiresAt,
// // // //       status: r.status,
// // // //       createdAt: r.createdAt,
// // // //     }));
// // // //   }

// // // //   private toSummary(pkg: any) {
// // // //     return {
// // // //       id: pkg.id,
// // // //       name: pkg.name,
// // // //       type: pkg.type,
// // // //       basePrice: pkg.basePrice,
// // // //       bonusValue: pkg.bonusValue,
// // // //       guestCount: pkg.guestCount,
// // // //       validityDays: pkg.validityDays,
// // // //       durationHours: pkg.durationHours,
// // // //       validityHours: pkg.validityHours,
// // // //       status: pkg.status,
// // // //     };
// // // //   }
// // // // }

// // // // export default new PackageService();

// // // import packageRepository from "../repositories/package.repository";
// // // import customerPackageRepository from "../repositories/customerPackage.repository";
// // // import cardRepository from "../repositories/card.repository";
// // // import walletTransactionRepository from "../repositories/wallettrnasaction.repository";
// // // import { LocationRepository } from "../repositories/location.repository";
// // // import sequelize from "../db/models/sequelize";
// // // import {
// // //   CreatePackageDTO,
// // //   UpdatePackageDTO,
// // //   AssignPackageDTO,
// // // } from "../dto/package.dto";
// // // import { BadRequestError, ForbiddenError, NotFoundError } from "../utils/errors/app.error";
// // // import Package from "../db/models/package";

// // // interface CreatorContext {
// // //   tenantId: string;
// // //   userId: string;
// // //   role: string;
// // //   locationIds: string[];
// // // }

// // // const locationRepository = new LocationRepository();

// // // class PackageService {
// // //   // Same rule as Inventory/Expenses/Customers - a Store Manager can only
// // //   // create packages for their own branch, tenant_super_admin isn't
// // //   // restricted to any one.
// // //   async createPackage(creator: CreatorContext, data: CreatePackageDTO) {
// // //     if (
// // //       creator.role !== "tenant_super_admin" &&
// // //       !creator.locationIds.includes(data.locationId)
// // //     ) {
// // //       throw new ForbiddenError("You can only create packages for your own branch");
// // //     }

// // //     const location = await locationRepository.findByIdForTenant(creator.tenantId, data.locationId);
// // //     if (!location) {
// // //       throw new BadRequestError(`Location ${data.locationId} not found for this tenant`);
// // //     }

// // //     const pkg = await packageRepository.createForTenant(creator.tenantId, {
// // //       locationId: data.locationId,
// // //       name: data.name,
// // //       type: data.type,
// // //       basePrice: String(data.basePrice),
// // //       bonusValue: String(data.bonusValue ?? 0),
// // //       guestCount: data.guestCount ?? null,
// // //       validityDays: data.validityDays ?? null,
// // //       durationHours: data.durationHours != null ? String(data.durationHours) : null,
// // //       validityHours: data.validityHours ?? null,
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
// // //       // else: no locationId filter - sees every branch combined
// // //     } else {
// // //       where.locationId = creator.locationIds;
// // //     }

// // //     const packages = await packageRepository.findAllForTenantWithCreator(creator.tenantId, {
// // //       where,
// // //       order: [["name", "ASC"]],
// // //     });
// // //     return packages.map((p) => this.toSummary(p));
// // //   }

// // //   async getPackageById(creator: CreatorContext, id: string) {
// // //     const pkg = await this.findAccessible(creator, id);
// // //     return this.toSummary(pkg);
// // //   }

// // //   async updatePackage(creator: CreatorContext, id: string, data: UpdatePackageDTO) {
// // //     await this.findAccessible(creator, id);

// // //     const updates: any = {};
// // //     if (data.name !== undefined) updates.name = data.name;
// // //     if (data.type !== undefined) updates.type = data.type;
// // //     if (data.basePrice !== undefined) updates.basePrice = String(data.basePrice);
// // //     if (data.bonusValue !== undefined) updates.bonusValue = String(data.bonusValue);
// // //     if (data.guestCount !== undefined) updates.guestCount = data.guestCount;
// // //     if (data.validityDays !== undefined) updates.validityDays = data.validityDays;
// // //     if (data.durationHours !== undefined) {
// // //       updates.durationHours = data.durationHours != null ? String(data.durationHours) : null;
// // //     }
// // //     if (data.validityHours !== undefined) updates.validityHours = data.validityHours;
// // //     if (data.status !== undefined) updates.status = data.status;

// // //     const updated = await packageRepository.updateForTenant(creator.tenantId, id, updates);
// // //     return this.toSummary(updated!);
// // //   }

// // //   async deactivatePackage(creator: CreatorContext, id: string) {
// // //     const existing = await this.findAccessible(creator, id);
// // //     if (existing.status === "inactive") throw new BadRequestError("Package is already inactive");
// // //     const updated = await packageRepository.updateForTenant(creator.tenantId, id, { status: "inactive" } as any);
// // //     return this.toSummary(updated!);
// // //   }

// // //   async reactivatePackage(creator: CreatorContext, id: string) {
// // //     const existing = await this.findAccessible(creator, id);
// // //     if (existing.status === "active") throw new BadRequestError("Package is already active");
// // //     const updated = await packageRepository.updateForTenant(creator.tenantId, id, { status: "active" } as any);
// // //     return this.toSummary(updated!);
// // //   }

// // //   // Reused by get/update/deactivate/reactivate so all four enforce the
// // //   // exact same branch boundary, matching Inventory's findAccessible.
// // //   private async findAccessible(creator: CreatorContext, packageId: string): Promise<Package> {
// // //     const pkg = await packageRepository.findByIdForTenant(creator.tenantId, packageId);
// // //     if (!pkg) throw new NotFoundError("Package not found");
// // //     if (
// // //       creator.role !== "tenant_super_admin" &&
// // //       !creator.locationIds.includes(pkg.locationId)
// // //     ) {
// // //       throw new ForbiddenError("You don't have access to this branch's packages");
// // //     }
// // //     return pkg;
// // //   }

// // //   private computeExpiry(pkg: { validityHours: number | null; validityDays: number | null }): Date | null {
// // //     if (pkg.validityHours) return new Date(Date.now() + pkg.validityHours * 60 * 60 * 1000);
// // //     if (pkg.validityDays) return new Date(Date.now() + pkg.validityDays * 24 * 60 * 60 * 1000);
// // //     return null;
// // //   }

// // //   async assignPackage(creator: CreatorContext, data: AssignPackageDTO) {
// // //     const pkg = await packageRepository.findByIdForTenant(creator.tenantId, data.packageId);
// // //     if (!pkg) throw new NotFoundError("Package not found");
// // //     if (pkg.status !== "active") throw new BadRequestError("This package is not active");

// // //     // NEW - a package now belongs to one specific branch, so it can only
// // //     // be redeemed there, not at a different center that happens to also
// // //     // be part of the same tenant.
// // //     if (pkg.locationId !== data.locationId) {
// // //       throw new BadRequestError("This package belongs to a different branch and can't be assigned here");
// // //     }
// // //     if (
// // //       creator.role !== "tenant_super_admin" &&
// // //       !creator.locationIds.includes(data.locationId)
// // //     ) {
// // //       throw new ForbiddenError("You can only assign packages at your own branch");
// // //     }

// // //     const bonusValue = parseFloat(pkg.bonusValue);
// // //     const durationHours = pkg.durationHours != null ? parseFloat(pkg.durationHours) : 0;
// // //     const expiresAt = this.computeExpiry(pkg);
// // //     const sessionExpiresAt = durationHours > 0 ? new Date(Date.now() + durationHours * 60 * 60 * 1000) : null;

// // //     return sequelize.transaction(async (transaction) => {
// // //       let newBonusBalance: string | null = null;
// // //       let newTimePlayBalance: string | null = null;

// // //       if (data.cardId && (bonusValue > 0 || durationHours > 0)) {
// // //         const card = await cardRepository.findByIdForUpdate(creator.tenantId, data.cardId, transaction);
// // //         if (!card) throw new NotFoundError("Card not found");
// // //         if (card.status !== "active") throw new BadRequestError(`Card is ${card.status}, cannot assign package`);

// // //         const cardUpdates: any = {};
// // //         if (bonusValue > 0) {
// // //           newBonusBalance = (parseFloat(card.bonusBalance) + bonusValue).toFixed(2);
// // //           cardUpdates.bonusBalance = newBonusBalance;
// // //         }
// // //         if (durationHours > 0) {
// // //           const currentTime = parseFloat((card as any).timePlayBalance ?? "0");
// // //           newTimePlayBalance = (currentTime + durationHours).toFixed(2);
// // //           cardUpdates.timePlayBalance = newTimePlayBalance;
// // //         }
// // //         await card.update(cardUpdates, { transaction });

// // //         if (bonusValue > 0) {
// // //           await walletTransactionRepository.createWithinTransaction(
// // //             creator.tenantId,
// // //             {
// // //               cardId: data.cardId,
// // //               locationId: data.locationId,
// // //               cashierId: creator.userId,
// // //               type: "recharge",
// // //               amountMain: "0.00",
// // //               amountBonus: bonusValue.toFixed(2),
// // //               amountTickets: 0,
// // //               discountPct: "0.00",
// // //               finalAmount: "0.00",
// // //               paymentMode: null,
// // //               packageId: pkg.id,
// // //               referenceId: `package-${pkg.id}-${data.customerId}-${Date.now()}`,
// // //               balanceAfterMain: card.mainBalance,
// // //               balanceAfterBonus: newBonusBalance,
// // //               balanceAfterTickets: card.ticketBalance,
// // //             },
// // //             transaction,
// // //           );
// // //         }
// // //       }

// // //       const record = await customerPackageRepository.createForTenant(
// // //         creator.tenantId,
// // //         {
// // //           locationId: data.locationId,
// // //           packageId: pkg.id,
// // //           customerId: data.customerId,
// // //           cardId: data.cardId ?? null,
// // //           assignedBy: creator.userId,
// // //           amountPaid: (data.amountPaid ?? parseFloat(pkg.basePrice)).toFixed(2),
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
// // //     const records = await customerPackageRepository.findForCustomer(tenantId, customerId);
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
// // //       type: pkg.type,
// // //       basePrice: pkg.basePrice,
// // //       bonusValue: pkg.bonusValue,
// // //       guestCount: pkg.guestCount,
// // //       validityDays: pkg.validityDays,
// // //       durationHours: pkg.durationHours,
// // //       validityHours: pkg.validityHours,
// // //       status: pkg.status,
// // //       createdBy: pkg.createdBy,
// // //       creatorName: pkg.creator?.name ?? null, // only populated where eager-loaded (listPackages)
// // //     };
// // //   }
// // // }

// // // export default new PackageService();
// // import packageRepository from "../repositories/package.repository";
// // import customerPackageRepository from "../repositories/customerPackage.repository";
// // import cardRepository from "../repositories/card.repository";
// // import walletTransactionRepository from "../repositories/wallettrnasaction.repository";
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

// // interface CreatorContext {
// //   tenantId: string;
// //   userId: string;
// //   role: string;
// //   locationIds: string[];
// // }

// // const locationRepository = new LocationRepository();

// // class PackageService {
// //   // Same rule as Inventory/Expenses/Customers - a Store Manager can only
// //   // create packages for their own branch, tenant_super_admin isn't
// //   // restricted to any one.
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
// //       type: data.type,
// //       basePrice: String(data.basePrice),
// //       bonusValue: String(data.bonusValue ?? 0),
// //       guestCount: data.guestCount ?? null,
// //       validityDays: data.validityDays ?? null,
// //       durationHours:
// //         data.durationHours != null ? String(data.durationHours) : null,
// //       validityHours: data.validityHours ?? null,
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
// //       // else: no locationId filter - sees every branch combined
// //     } else {
// //       where.locationId = creator.locationIds;
// //     }

// //     const packages = await packageRepository.findAllForTenantWithCreator(
// //       creator.tenantId,
// //       {
// //         where,
// //         order: [["name", "ASC"]],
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
// //     if (data.type !== undefined) updates.type = data.type;
// //     if (data.basePrice !== undefined)
// //       updates.basePrice = String(data.basePrice);
// //     if (data.bonusValue !== undefined)
// //       updates.bonusValue = String(data.bonusValue);
// //     if (data.guestCount !== undefined) updates.guestCount = data.guestCount;
// //     if (data.validityDays !== undefined)
// //       updates.validityDays = data.validityDays;
// //     if (data.durationHours !== undefined) {
// //       updates.durationHours =
// //         data.durationHours != null ? String(data.durationHours) : null;
// //     }
// //     if (data.validityHours !== undefined)
// //       updates.validityHours = data.validityHours;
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

// //   // Reused by get/update/deactivate/reactivate so all four enforce the
// //   // exact same branch boundary, matching Inventory's findAccessible.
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

// //   async assignPackage(creator: CreatorContext, data: AssignPackageDTO) {
// //     const pkg = await packageRepository.findByIdForTenant(
// //       creator.tenantId,
// //       data.packageId,
// //     );
// //     if (!pkg) throw new NotFoundError("Package not found");
// //     if (pkg.status !== "active")
// //       throw new BadRequestError("This package is not active");

// //     // NEW - a package now belongs to one specific branch, so it can only
// //     // be redeemed there, not at a different center that happens to also
// //     // be part of the same tenant.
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

// //     const bonusValue = parseFloat(pkg.bonusValue);
// //     const durationHours =
// //       pkg.durationHours != null ? parseFloat(pkg.durationHours) : 0;
// //     const expiresAt = this.computeExpiry(pkg);
// //     const sessionExpiresAt =
// //       durationHours > 0
// //         ? new Date(Date.now() + durationHours * 60 * 60 * 1000)
// //         : null;

// //     return sequelize.transaction(async (transaction) => {
// //       let newBonusBalance: string | null = null;
// //       let newTimePlayBalance: string | null = null;

// //       if (data.cardId && (bonusValue > 0 || durationHours > 0)) {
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

// //         if (bonusValue > 0) {
// //           await walletTransactionRepository.createWithinTransaction(
// //             creator.tenantId,
// //             {
// //               cardId: data.cardId,
// //               locationId: data.locationId,
// //               cashierId: creator.userId,
// //               type: "recharge",
// //               amountMain: "0.00",
// //               amountBonus: bonusValue.toFixed(2),
// //               amountTickets: 0,
// //               discountPct: "0.00",
// //               finalAmount: "0.00",
// //               paymentMode: null,
// //               packageId: pkg.id,
// //               referenceId: `package-${pkg.id}-${data.customerId}-${Date.now()}`,
// //               balanceAfterMain: card.mainBalance,
// //               balanceAfterBonus: newBonusBalance,
// //               balanceAfterTickets: card.ticketBalance,
// //             },
// //             transaction,
// //           );
// //         }
// //       }

// //       const record = await customerPackageRepository.createForTenant(
// //         creator.tenantId,
// //         {
// //           locationId: data.locationId,
// //           packageId: pkg.id,
// //           customerId: data.customerId,
// //           cardId: data.cardId ?? null,
// //           assignedBy: creator.userId,
// //           amountPaid: (data.amountPaid ?? parseFloat(pkg.basePrice)).toFixed(2),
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
// //       type: pkg.type,
// //       basePrice: pkg.basePrice,
// //       bonusValue: pkg.bonusValue,
// //       guestCount: pkg.guestCount,
// //       validityDays: pkg.validityDays,
// //       durationHours: pkg.durationHours,
// //       validityHours: pkg.validityHours,
// //       status: pkg.status,
// //       createdBy: pkg.createdBy,
// //       creatorName: pkg.creator?.name ?? null, // only populated where eager-loaded (listPackages)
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
//       type: data.type,
//       basePrice: String(data.basePrice),
//       bonusValue: String(data.bonusValue ?? 0),
//       guestCount: data.guestCount ?? null,
//       validityDays: data.validityDays ?? null,
//       durationHours:
//         data.durationHours != null ? String(data.durationHours) : null,
//       validityHours: data.validityHours ?? null,
//       createdBy: creator.userId,
//     } as any);

//     return this.toSummary(pkg);
//   }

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
//         order: [["name", "ASC"]],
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
//     if (data.type !== undefined) updates.type = data.type;
//     if (data.basePrice !== undefined)
//       updates.basePrice = String(data.basePrice);
//     if (data.bonusValue !== undefined)
//       updates.bonusValue = String(data.bonusValue);
//     if (data.guestCount !== undefined) updates.guestCount = data.guestCount;
//     if (data.validityDays !== undefined)
//       updates.validityDays = data.validityDays;
//     if (data.durationHours !== undefined) {
//       updates.durationHours =
//         data.durationHours != null ? String(data.durationHours) : null;
//     }
//     if (data.validityHours !== undefined)
//       updates.validityHours = data.validityHours;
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

//   // FIXED - basePrice is now actually parsed and credited to
//   // mainBalance. Previously only bonusValue and durationHours were ever
//   // applied - basePrice was recorded for amountPaid/reporting purposes
//   // only, never credited to the wallet. This is why a package's main
//   // portion never showed up on the card, despite the UI describing it
//   // as "basePrice + bonusValue bonus" everywhere.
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
//       type: pkg.type,
//       basePrice: pkg.basePrice,
//       bonusValue: pkg.bonusValue,
//       guestCount: pkg.guestCount,
//       validityDays: pkg.validityDays,
//       durationHours: pkg.durationHours,
//       validityHours: pkg.validityHours,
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

    const pkg = await packageRepository.createForTenant(creator.tenantId, {
      locationId: data.locationId,
      name: data.name,
      type: data.type,
      basePrice: String(data.basePrice),
      bonusValue: String(data.bonusValue ?? 0),
      guestCount: data.guestCount ?? null,
      validityDays: data.validityDays ?? null,
      durationHours:
        data.durationHours != null ? String(data.durationHours) : null,
      validityHours: data.validityHours ?? null,
      createdBy: creator.userId,
    } as any);

    return this.toSummary(pkg);
  }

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
        order: [["name", "ASC"]],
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
    if (data.type !== undefined) updates.type = data.type;
    if (data.basePrice !== undefined)
      updates.basePrice = String(data.basePrice);
    if (data.bonusValue !== undefined)
      updates.bonusValue = String(data.bonusValue);
    if (data.guestCount !== undefined) updates.guestCount = data.guestCount;
    if (data.validityDays !== undefined)
      updates.validityDays = data.validityDays;
    if (data.durationHours !== undefined) {
      updates.durationHours =
        data.durationHours != null ? String(data.durationHours) : null;
    }
    if (data.validityHours !== undefined)
      updates.validityHours = data.validityHours;
    if (data.status !== undefined) updates.status = data.status;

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

  // NEW - identical logic to card.service.ts's private method of the
  // same name (duplicated rather than shared, to avoid a cross-service
  // import for one small helper). Re-evaluates VIP status based purely
  // on THIS transaction's amount against the branch's configurable
  // vipThreshold - see location.service.ts's updateVipThreshold.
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

  // FIXED - basePrice is now actually parsed and credited to
  // mainBalance. Previously only bonusValue and durationHours were ever
  // applied - basePrice was recorded for amountPaid/reporting purposes
  // only, never credited to the wallet. This is why a package's main
  // portion never showed up on the card, despite the UI describing it
  // as "basePrice + bonusValue bonus" everywhere.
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

      // NEW - same VIP evaluation as card.service.ts's recharge(),
      // using the package's basePrice as "the transaction amount". A
      // ₹10,000+ package (VIP-type or otherwise) grants VIP the same
      // way an equivalent recharge would; a cheaper package the same
      // size drops it. Only runs when a price was actually collected -
      // a free/complimentary package (basePrice 0) never touches VIP
      // status either way.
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
      type: pkg.type,
      basePrice: pkg.basePrice,
      bonusValue: pkg.bonusValue,
      guestCount: pkg.guestCount,
      validityDays: pkg.validityDays,
      durationHours: pkg.durationHours,
      validityHours: pkg.validityHours,
      status: pkg.status,
      createdBy: pkg.createdBy,
      creatorName: pkg.creator?.name ?? null,
    };
  }
}

export default new PackageService();
