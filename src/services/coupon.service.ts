// // import { Transaction } from "sequelize";
// // import sequelize from "../db/models/sequelize";
// // import couponRepository from "../repositories/coupon.repository";
// // import couponRedemptionRepository from "../repositories/couponRedemption.repository";
// // import {
// //   CreateCouponDTO,
// //   UpdateCouponDTO,
// //   ValidateCouponDTO,
// //   RecordCouponUsageDTO,
// // } from "../dto/coupon.dto";
// // import {
// //   BadRequestError,
// //   ConflictError,
// //   NotFoundError,
// // } from "../utils/errors/app.error";
// // import Coupon from "../db/models/coupon";

// // interface CreatorContext {
// //   tenantId: string;
// //   userId: string;
// // }

// // // Shared by validateCoupon() (read-only preview) and
// // // applyCouponWithinTransaction() (the real, locked, consuming check) -
// // // one formula so the two can never quietly disagree.
// // function computeDiscount(coupon: Coupon, amount: number): number {
// //   let discount =
// //     coupon.type === "percent"
// //       ? amount * (parseFloat(coupon.value) / 100)
// //       : parseFloat(coupon.value);
// //   if (coupon.maxDiscount != null) {
// //     discount = Math.min(discount, parseFloat(coupon.maxDiscount));
// //   }
// //   discount = Math.min(discount, amount); // never discount past the amount itself
// //   return Number(discount.toFixed(2));
// // }

// // class CouponService {
// //   async createCoupon(creator: CreatorContext, data: CreateCouponDTO) {
// //     const existing = await couponRepository.findByCodeForTenant(
// //       creator.tenantId,
// //       data.code,
// //     );
// //     if (existing) {
// //       throw new ConflictError(`Coupon code "${data.code}" already exists`);
// //     }

// //     const coupon = await couponRepository.createForTenant(creator.tenantId, {
// //       code: data.code,
// //       type: data.type,
// //       value: data.value.toFixed(2),
// //       minAmount: (data.min_amount ?? 0).toFixed(2),
// //       maxDiscount:
// //         data.max_discount != null ? data.max_discount.toFixed(2) : null,
// //       appliesTo: data.applies_to ?? "all",
// //       validFrom: data.valid_from ?? null,
// //       validTo: data.valid_to ?? null,
// //       usageLimit: data.usage_limit ?? 0,
// //       perCustomerLimit: data.per_customer_limit ?? 1,
// //       description: data.description ?? null,
// //       createdBy: creator.userId,
// //     } as any);

// //     return this.toSummary(coupon);
// //   }

// //   async listCoupons(tenantId: string, page?: number, pageSize?: number) {
// //     const isPaginated = page !== undefined || pageSize !== undefined;

// //     if (!isPaginated) {
// //       const coupons = await couponRepository.findAllForTenant(tenantId, {
// //         order: [["createdAt", "DESC"]],
// //       });
// //       return {
// //         coupons: coupons.map((c) => this.toSummary(c)),
// //         pagination: null,
// //       };
// //     }

// //     const actualPage = page && page > 0 ? page : 1;
// //     const actualPageSize = pageSize && pageSize > 0 ? pageSize : 25;

// //     const { rows, count } = await couponRepository.findAndCountForTenant(
// //       tenantId,
// //       {
// //         order: [["createdAt", "DESC"]],
// //         limit: actualPageSize,
// //         offset: (actualPage - 1) * actualPageSize,
// //       },
// //     );
// //     return {
// //       coupons: rows.map((c) => this.toSummary(c)),
// //       pagination: {
// //         page: actualPage,
// //         pageSize: actualPageSize,
// //         total: count,
// //         totalPages: Math.max(1, Math.ceil(count / actualPageSize)),
// //       },
// //     };
// //   }

// //   async getCouponById(tenantId: string, couponId: string) {
// //     const coupon = await couponRepository.findByIdForTenant(tenantId, couponId);
// //     if (!coupon) {
// //       throw new NotFoundError("Coupon not found");
// //     }
// //     return this.toSummary(coupon);
// //   }

// //   async updateCoupon(
// //     tenantId: string,
// //     couponId: string,
// //     data: UpdateCouponDTO,
// //   ) {
// //     const existing = await couponRepository.findByIdForTenant(
// //       tenantId,
// //       couponId,
// //     );
// //     if (!existing) {
// //       throw new NotFoundError("Coupon not found");
// //     }

// //     if (data.code && data.code !== existing.code) {
// //       const conflict = await couponRepository.findByCodeForTenant(
// //         tenantId,
// //         data.code,
// //       );
// //       if (conflict && conflict.id !== couponId) {
// //         throw new ConflictError(`Coupon code "${data.code}" already exists`);
// //       }
// //     }

// //     const updatePayload: any = {};
// //     if (data.code !== undefined) updatePayload.code = data.code;
// //     if (data.type !== undefined) updatePayload.type = data.type;
// //     if (data.value !== undefined) updatePayload.value = data.value.toFixed(2);
// //     if (data.min_amount !== undefined)
// //       updatePayload.minAmount = data.min_amount.toFixed(2);
// //     if (data.max_discount !== undefined) {
// //       updatePayload.maxDiscount =
// //         data.max_discount != null ? data.max_discount.toFixed(2) : null;
// //     }
// //     if (data.applies_to !== undefined)
// //       updatePayload.appliesTo = data.applies_to;
// //     if (data.valid_from !== undefined)
// //       updatePayload.validFrom = data.valid_from;
// //     if (data.valid_to !== undefined) updatePayload.validTo = data.valid_to;
// //     if (data.usage_limit !== undefined)
// //       updatePayload.usageLimit = data.usage_limit;
// //     if (data.per_customer_limit !== undefined)
// //       updatePayload.perCustomerLimit = data.per_customer_limit;
// //     if (data.description !== undefined)
// //       updatePayload.description = data.description;
// //     if (data.status !== undefined) updatePayload.status = data.status;

// //     const updated = await couponRepository.updateForTenant(
// //       tenantId,
// //       couponId,
// //       updatePayload,
// //     );
// //     return this.toSummary(updated!);
// //   }

// //   async deleteCoupon(tenantId: string, couponId: string) {
// //     const existing = await couponRepository.findByIdForTenant(
// //       tenantId,
// //       couponId,
// //     );
// //     if (!existing) {
// //       throw new NotFoundError("Coupon not found");
// //     }

// //     try {
// //       await couponRepository.deleteForTenant(tenantId, couponId);
// //     } catch (err: any) {
// //       if (err?.name === "SequelizeForeignKeyConstraintError") {
// //         throw new BadRequestError(
// //           "This coupon has already been used by customers - pause it instead of deleting, to keep that redemption history intact.",
// //         );
// //       }
// //       throw err;
// //     }
// //   }

// //   // The dry-run check a cashier's checkout screen calls BEFORE
// //   // submitting the sale - purely a preview, for showing "₹110 off"
// //   // on screen. Genuinely NOT locked and NEVER consumes a use - by
// //   // design, since a customer might ask "what if I use this code"
// //   // and then change their mind. The real, authoritative, consuming
// //   // check is applyCouponWithinTransaction() below, run again (for
// //   // real this time) at the moment the sale actually commits. A
// //   // coupon that looked valid here can still genuinely be rejected
// //   // there if, say, someone else used up the last redemption in the
// //   // few seconds in between - that's correct, not a bug.
// //   async validateCoupon(tenantId: string, data: ValidateCouponDTO) {
// //     const code = data.code.toUpperCase().trim();
// //     const coupon = await couponRepository.findByCodeForTenant(tenantId, code);
// //     if (!coupon) {
// //       throw new NotFoundError(`Coupon code "${code}" not found`);
// //     }

// //     if (coupon.status !== "active") {
// //       throw new BadRequestError("This coupon is not active");
// //     }

// //     const now = new Date();
// //     if (coupon.validFrom && now < new Date(coupon.validFrom)) {
// //       throw new BadRequestError("This coupon isn't valid yet");
// //     }
// //     if (coupon.validTo && now > new Date(coupon.validTo)) {
// //       throw new BadRequestError("This coupon has expired");
// //     }

// //     if (coupon.usageLimit > 0 && coupon.usedCount >= coupon.usageLimit) {
// //       throw new BadRequestError("This coupon has reached its usage limit");
// //     }

// //     if (data.customerId && coupon.perCustomerLimit > 0) {
// //       const priorUses = await couponRedemptionRepository.countForCustomer(
// //         tenantId,
// //         coupon.id,
// //         data.customerId,
// //       );
// //       if (priorUses >= coupon.perCustomerLimit) {
// //         throw new BadRequestError(
// //           `This customer has already used "${coupon.code}" the maximum ${coupon.perCustomerLimit} time(s) allowed.`,
// //         );
// //       }
// //     }

// //     if (
// //       data.applies_to &&
// //       coupon.appliesTo !== "all" &&
// //       coupon.appliesTo !== data.applies_to
// //     ) {
// //       throw new BadRequestError(
// //         `This coupon only applies to ${coupon.appliesTo}`,
// //       );
// //     }

// //     const minAmount = parseFloat(coupon.minAmount);
// //     if (data.amount < minAmount) {
// //       throw new BadRequestError(
// //         `This coupon requires a minimum amount of ₹${minAmount}`,
// //       );
// //     }

// //     const discount = computeDiscount(coupon, data.amount);

// //     return {
// //       coupon_id: coupon.id,
// //       code: coupon.code,
// //       discount_amount: discount,
// //       final_amount: Number((data.amount - discount).toFixed(2)),
// //     };
// //   }

// //   // ══════════════════════════════════════════════════════════════
// //   // NEW (Phase A3) - the real thing. Called from INSIDE a sale's own
// //   // database transaction (card.service.ts recharge() /
// //   // registerCustomerWithCard()), after the client sent a couponCode
// //   // instead of a client-computed discountPct. This is the ONLY place
// //   // a coupon-driven discount is ever decided - the server looks the
// //   // code up itself and does every check again, genuinely, under a
// //   // row lock:
// //   //   1. SELECT ... FOR UPDATE on the coupon row - this single lock
// //   //      is what makes the WHOLE thing race-free. A second concurrent
// //   //      sale on the same code can't even start reading usedCount
// //   //      until this transaction commits or rolls back.
// //   //   2. Every validity check validateCoupon() does (status, dates,
// //   //      usage limit, per-customer limit, appliesTo, minAmount) -
// //   //      genuinely re-run here, not trusted from an earlier preview
// //   //      call, because that earlier call (if any) was never locked
// //   //      and the world may have changed since.
// //   //   3. usedCount is incremented HERE, still under the lock, in the
// //   //      same transaction as the sale itself - if anything later in
// //   //      that sale fails and the whole transaction rolls back, this
// //   //      increment rolls back with it. A coupon is never "half
// //   //      consumed".
// //   // Deliberately does NOT create the CouponRedemption row itself -
// //   // that needs the wallet transaction's id, which doesn't exist yet
// //   // at this point in the caller. The caller creates it right after,
// //   // in the same transaction, once that id is known.
// //   // ══════════════════════════════════════════════════════════════
// //   async applyCouponWithinTransaction(
// //     tenantId: string,
// //     params: {
// //       code: string;
// //       customerId: string;
// //       amount: number;
// //       appliesTo?: "recharge" | "package" | "deposit";
// //     },
// //     transaction: Transaction,
// //   ): Promise<{
// //     couponId: string;
// //     discountAmount: number;
// //     finalAmount: number;
// //   }> {
// //     const code = params.code.toUpperCase().trim();
// //     const coupon = await couponRepository.findByCodeForTenantLocked(
// //       tenantId,
// //       code,
// //       transaction,
// //     );
// //     if (!coupon) {
// //       throw new NotFoundError(`Coupon code "${code}" not found`);
// //     }

// //     if (coupon.status !== "active") {
// //       throw new BadRequestError("This coupon is not active");
// //     }

// //     const now = new Date();
// //     if (coupon.validFrom && now < new Date(coupon.validFrom)) {
// //       throw new BadRequestError("This coupon isn't valid yet");
// //     }
// //     if (coupon.validTo && now > new Date(coupon.validTo)) {
// //       throw new BadRequestError("This coupon has expired");
// //     }

// //     if (coupon.usageLimit > 0 && coupon.usedCount >= coupon.usageLimit) {
// //       throw new BadRequestError("This coupon has reached its usage limit");
// //     }

// //     if (coupon.perCustomerLimit > 0) {
// //       const priorUses = await couponRedemptionRepository.countForCustomer(
// //         tenantId,
// //         coupon.id,
// //         params.customerId,
// //         { transaction },
// //       );
// //       if (priorUses >= coupon.perCustomerLimit) {
// //         throw new BadRequestError(
// //           `This customer has already used "${coupon.code}" the maximum ${coupon.perCustomerLimit} time(s) allowed.`,
// //         );
// //       }
// //     }

// //     if (
// //       params.appliesTo &&
// //       coupon.appliesTo !== "all" &&
// //       coupon.appliesTo !== params.appliesTo
// //     ) {
// //       throw new BadRequestError(
// //         `This coupon only applies to ${coupon.appliesTo}`,
// //       );
// //     }

// //     const minAmount = parseFloat(coupon.minAmount);
// //     if (params.amount < minAmount) {
// //       throw new BadRequestError(
// //         `This coupon requires a minimum amount of ₹${minAmount}`,
// //       );
// //     }

// //     const discountAmount = computeDiscount(coupon, params.amount);

// //     await coupon.update({ usedCount: coupon.usedCount + 1 }, { transaction });

// //     return {
// //       couponId: coupon.id,
// //       discountAmount,
// //       finalAmount: Number((params.amount - discountAmount).toFixed(2)),
// //     };
// //   }

// //   // The legacy, standalone "mark this coupon used" endpoint
// //   // (POST /coupons/:id/use) - kept working for any client that
// //   // hasn't moved to sending couponCode at sale time yet (Phase A5).
// //   // FIXED - genuinely race-free now. Before, this read
// //   // `coupon.usedCount` and wrote `coupon.usedCount + 1` as two
// //   // separate, unlocked steps - two simultaneous calls could both
// //   // read the same starting count and both write the same "+1"
// //   // result, silently losing one use. Now wrapped in its own
// //   // transaction with the same SELECT ... FOR UPDATE lock
// //   // applyCouponWithinTransaction uses, so it's safe even though
// //   // this endpoint has no sale/transaction of its own to piggyback
// //   // on - it makes one.
// //   async recordUsage(
// //     tenantId: string,
// //     couponId: string,
// //     data: RecordCouponUsageDTO,
// //   ) {
// //     return sequelize.transaction(async (transaction) => {
// //       const coupon = await Coupon.findOne({
// //         where: { id: couponId, tenantId },
// //         transaction,
// //         lock: transaction.LOCK.UPDATE,
// //       });
// //       if (!coupon) return;

// //       await coupon.update({ usedCount: coupon.usedCount + 1 }, { transaction });

// //       await couponRedemptionRepository.createForTenant(
// //         tenantId,
// //         {
// //           couponId,
// //           customerId: data.customerId,
// //           cardId: data.cardId ?? null,
// //           referenceId: `coupon-${couponId}-${data.customerId}-${Date.now()}`,
// //         } as any,
// //         { transaction },
// //       );
// //     });
// //   }

// //   // snake_case output, matching exactly what Coupons.jsx already reads.
// //   private toSummary(coupon: Coupon) {
// //     return {
// //       id: coupon.id,
// //       code: coupon.code,
// //       type: coupon.type,
// //       value: coupon.value,
// //       min_amount: coupon.minAmount,
// //       max_discount: coupon.maxDiscount,
// //       applies_to: coupon.appliesTo,
// //       valid_from: coupon.validFrom,
// //       valid_to: coupon.validTo,
// //       usage_limit: coupon.usageLimit,
// //       per_customer_limit: coupon.perCustomerLimit,
// //       used_count: coupon.usedCount,
// //       description: coupon.description,
// //       status: coupon.status,
// //     };
// //   }
// // }

// // export default new CouponService();
// import { Op, Transaction } from "sequelize";
// import sequelize from "../db/models/sequelize";
// import couponRepository from "../repositories/coupon.repository";
// import couponRedemptionRepository from "../repositories/couponRedemption.repository";
// import {
//   CreateCouponDTO,
//   UpdateCouponDTO,
//   ValidateCouponDTO,
//   RecordCouponUsageDTO,
// } from "../dto/coupon.dto";
// import {
//   BadRequestError,
//   ConflictError,
//   ForbiddenError,
//   NotFoundError,
// } from "../utils/errors/app.error";
// import Coupon from "../db/models/coupon";
// // NEW - looked up to confirm a super admin's chosen branch genuinely
// // belongs to this tenant before a coupon gets scoped to it.
// import Location from "../db/models/location";

// interface CreatorContext {
//   tenantId: string;
//   userId: string;
//   // NEW - needed to decide what branch (if any) a coupon this creator
//   // writes gets scoped to, and which coupons they're even allowed to
//   // see or touch. Every call site below already has these on
//   // req.user (see coupon.controller.ts) - this was always available,
//   // just never read by this service before.
//   role: string;
//   locationIds: string[];
// }

// // Shared by validateCoupon() (read-only preview) and
// // applyCouponWithinTransaction() (the real, locked, consuming check) -
// // one formula so the two can never quietly disagree.
// function computeDiscount(coupon: Coupon, amount: number): number {
//   let discount =
//     coupon.type === "percent"
//       ? amount * (parseFloat(coupon.value) / 100)
//       : parseFloat(coupon.value);
//   if (coupon.maxDiscount != null) {
//     discount = Math.min(discount, parseFloat(coupon.maxDiscount));
//   }
//   discount = Math.min(discount, amount); // never discount past the amount itself
//   return Number(discount.toFixed(2));
// }

// class CouponService {
//   // ══════════════════════════════════════════════════════════════
//   // NEW - decides what locationId a coupon being created/edited ends
//   // up with, and is the one place that enforces "a store manager's
//   // coupon is always their own branch, never All Branches and never
//   // someone else's branch."
//   //   - location_admin: forced onto their own single branch. They
//   //     can't send a different branch (rejected) and can't leave it
//   //     blank to get a tenant-wide coupon (there's no "leave it
//   //     blank" case for them - their own branch is used automatically
//   //     since they only ever have the one).
//   //   - tenant_super_admin: free to leave it blank (null -> "All
//   //     Branches", today's only behavior) or pick any branch, as long
//   //     as that branch genuinely belongs to their tenant.
//   // ══════════════════════════════════════════════════════════════
//   private async resolveLocationId(
//     creator: CreatorContext,
//     requestedLocationId: string | null | undefined,
//   ): Promise<string | null> {
//     if (creator.role === "location_admin") {
//       const ownLocationId = creator.locationIds[0];
//       if (!ownLocationId) {
//         throw new ForbiddenError("Your account isn't assigned to a branch");
//       }
//       if (requestedLocationId && requestedLocationId !== ownLocationId) {
//         throw new ForbiddenError(
//           "You can only create or edit coupons for your own branch",
//         );
//       }
//       return ownLocationId;
//     }

//     if (!requestedLocationId) return null; // tenant_super_admin's "All Branches"

//     const location = await Location.findOne({
//       where: { id: requestedLocationId, tenantId: creator.tenantId },
//       attributes: ["id"],
//     });
//     if (!location) {
//       throw new BadRequestError("That branch wasn't found for this tenant");
//     }
//     return requestedLocationId;
//   }

//   // NEW - guards update/delete on a coupon that ALREADY exists. A
//   // location_admin may only manage a coupon that's already scoped to
//   // their own branch - not a tenant-wide ("All Branches") coupon, and
//   // not another branch's. tenant_super_admin can manage anything in
//   // their tenant, same as before.
//   private assertCanManage(
//     creator: CreatorContext,
//     existingLocationId: string | null,
//   ) {
//     if (creator.role === "tenant_super_admin") return;
//     if (
//       existingLocationId == null ||
//       !creator.locationIds.includes(existingLocationId)
//     ) {
//       throw new ForbiddenError(
//         "You can only manage coupons for your own branch",
//       );
//     }
//   }

//   // NEW - the where-clause half of branch-scoped visibility, shared
//   // by listCoupons() and getCouponById(). tenant_super_admin (or no
//   // scope passed at all, for any caller that hasn't been updated to
//   // pass one) sees everything - exactly today's unfiltered behavior.
//   // A location_admin only sees coupons that actually affect them:
//   // tenant-wide ones plus their own branch's.
//   private visibilityWhere(scope?: { role: string; locationIds: string[] }) {
//     if (!scope || scope.role === "tenant_super_admin") return {};
//     return {
//       [Op.or]: [
//         { locationId: null },
//         { locationId: { [Op.in]: scope.locationIds } },
//       ],
//     } as any;
//   }

//   async createCoupon(creator: CreatorContext, data: CreateCouponDTO) {
//     // NEW - see resolveLocationId's own comment for the full rule.
//     const locationId = await this.resolveLocationId(creator, data.location_id);

//     const existing = await couponRepository.findByCodeForTenant(
//       creator.tenantId,
//       data.code,
//     );
//     if (existing) {
//       throw new ConflictError(`Coupon code "${data.code}" already exists`);
//     }

//     const coupon = await couponRepository.createForTenant(creator.tenantId, {
//       // NEW
//       locationId,
//       code: data.code,
//       type: data.type,
//       value: data.value.toFixed(2),
//       minAmount: (data.min_amount ?? 0).toFixed(2),
//       maxDiscount:
//         data.max_discount != null ? data.max_discount.toFixed(2) : null,
//       appliesTo: data.applies_to ?? "all",
//       validFrom: data.valid_from ?? null,
//       validTo: data.valid_to ?? null,
//       usageLimit: data.usage_limit ?? 0,
//       perCustomerLimit: data.per_customer_limit ?? 1,
//       description: data.description ?? null,
//       createdBy: creator.userId,
//     } as any);

//     return this.toSummary(coupon);
//   }

//   // CHANGED - now takes an optional `scope` (the viewer's role +
//   // locationIds) to filter what comes back. Omitting it (no fourth
//   // argument) behaves exactly as before - every coupon, unfiltered -
//   // so this is backward compatible with any caller not yet updated.
//   async listCoupons(
//     tenantId: string,
//     page?: number,
//     pageSize?: number,
//     scope?: { role: string; locationIds: string[] },
//   ) {
//     const isPaginated = page !== undefined || pageSize !== undefined;
//     const where = this.visibilityWhere(scope);

//     if (!isPaginated) {
//       const coupons = await couponRepository.findAllForTenant(tenantId, {
//         where,
//         order: [["createdAt", "DESC"]],
//       } as any);
//       return {
//         coupons: coupons.map((c) => this.toSummary(c)),
//         pagination: null,
//       };
//     }

//     const actualPage = page && page > 0 ? page : 1;
//     const actualPageSize = pageSize && pageSize > 0 ? pageSize : 25;

//     const { rows, count } = await couponRepository.findAndCountForTenant(
//       tenantId,
//       {
//         where,
//         order: [["createdAt", "DESC"]],
//         limit: actualPageSize,
//         offset: (actualPage - 1) * actualPageSize,
//       } as any,
//     );
//     return {
//       coupons: rows.map((c) => this.toSummary(c)),
//       pagination: {
//         page: actualPage,
//         pageSize: actualPageSize,
//         total: count,
//         totalPages: Math.max(1, Math.ceil(count / actualPageSize)),
//       },
//     };
//   }

//   // CHANGED - same optional `scope` as listCoupons, same backward
//   // compatibility when omitted. With a scope, a location_admin asking
//   // for another branch's coupon by ID gets a 404 (not a 403) - same
//   // "pretend it doesn't exist" treatment NotFoundError already gives
//   // every other not-found lookup in this service, rather than leaking
//   // that a coupon with that ID exists at all.
//   async getCouponById(
//     tenantId: string,
//     couponId: string,
//     scope?: { role: string; locationIds: string[] },
//   ) {
//     const coupon = await couponRepository.findByIdForTenant(tenantId, couponId);
//     if (!coupon) {
//       throw new NotFoundError("Coupon not found");
//     }
//     // FIXED - this used to also 404 on an "All Branches" coupon
//     // (coupon.locationId == null) for a location_admin, which
//     // directly contradicted visibilityWhere() above: that function
//     // explicitly includes { locationId: null } as visible to every
//     // location_admin, so a tenant-wide coupon would show up in the
//     // LIST but then 404 the moment they opened it by id. A
//     // location_admin should only be blocked from a coupon that is
//     // scoped to a DIFFERENT branch, never from a tenant-wide one.
//     if (
//       scope &&
//       scope.role !== "tenant_super_admin" &&
//       coupon.locationId != null &&
//       !scope.locationIds.includes(coupon.locationId)
//     ) {
//       throw new NotFoundError("Coupon not found");
//     }
//     return this.toSummary(coupon);
//   }

//   async updateCoupon(
//     creator: CreatorContext,
//     couponId: string,
//     data: UpdateCouponDTO,
//   ) {
//     const existing = await couponRepository.findByIdForTenant(
//       creator.tenantId,
//       couponId,
//     );
//     if (!existing) {
//       throw new NotFoundError("Coupon not found");
//     }
//     // NEW - can this creator touch THIS coupon at all.
//     this.assertCanManage(creator, existing.locationId);

//     if (data.code && data.code !== existing.code) {
//       const conflict = await couponRepository.findByCodeForTenant(
//         creator.tenantId,
//         data.code,
//       );
//       if (conflict && conflict.id !== couponId) {
//         throw new ConflictError(`Coupon code "${data.code}" already exists`);
//       }
//     }

//     const updatePayload: any = {};
//     if (data.code !== undefined) updatePayload.code = data.code;
//     if (data.type !== undefined) updatePayload.type = data.type;
//     if (data.value !== undefined) updatePayload.value = data.value.toFixed(2);
//     if (data.min_amount !== undefined)
//       updatePayload.minAmount = data.min_amount.toFixed(2);
//     if (data.max_discount !== undefined) {
//       updatePayload.maxDiscount =
//         data.max_discount != null ? data.max_discount.toFixed(2) : null;
//     }
//     if (data.applies_to !== undefined)
//       updatePayload.appliesTo = data.applies_to;
//     if (data.valid_from !== undefined)
//       updatePayload.validFrom = data.valid_from;
//     if (data.valid_to !== undefined) updatePayload.validTo = data.valid_to;
//     if (data.usage_limit !== undefined)
//       updatePayload.usageLimit = data.usage_limit;
//     if (data.per_customer_limit !== undefined)
//       updatePayload.perCustomerLimit = data.per_customer_limit;
//     if (data.description !== undefined)
//       updatePayload.description = data.description;
//     if (data.status !== undefined) updatePayload.status = data.status;
//     // NEW - only resolved/re-validated when the caller actually sent
//     // a location_id in this request; omitting the field entirely
//     // leaves the coupon's existing branch scope untouched (same
//     // "undefined = don't touch" convention every other field above
//     // already follows).
//     if (data.location_id !== undefined) {
//       updatePayload.locationId = await this.resolveLocationId(
//         creator,
//         data.location_id,
//       );
//     }

//     const updated = await couponRepository.updateForTenant(
//       creator.tenantId,
//       couponId,
//       updatePayload,
//     );
//     return this.toSummary(updated!);
//   }

//   async deleteCoupon(creator: CreatorContext, couponId: string) {
//     const existing = await couponRepository.findByIdForTenant(
//       creator.tenantId,
//       couponId,
//     );
//     if (!existing) {
//       throw new NotFoundError("Coupon not found");
//     }
//     // NEW - same rule as updateCoupon: can this creator touch THIS
//     // coupon at all.
//     this.assertCanManage(creator, existing.locationId);

//     try {
//       await couponRepository.deleteForTenant(creator.tenantId, couponId);
//     } catch (err: any) {
//       if (err?.name === "SequelizeForeignKeyConstraintError") {
//         throw new BadRequestError(
//           "This coupon has already been used by customers - pause it instead of deleting, to keep that redemption history intact.",
//         );
//       }
//       throw err;
//     }
//   }

//   // The dry-run check a cashier's checkout screen calls BEFORE
//   // submitting the sale - purely a preview, for showing "₹110 off"
//   // on screen. Genuinely NOT locked and NEVER consumes a use - by
//   // design, since a customer might ask "what if I use this code"
//   // and then change their mind. The real, authoritative, consuming
//   // check is applyCouponWithinTransaction() below, run again (for
//   // real this time) at the moment the sale actually commits. A
//   // coupon that looked valid here can still genuinely be rejected
//   // there if, say, someone else used up the last redemption in the
//   // few seconds in between - that's correct, not a bug.
//   async validateCoupon(tenantId: string, data: ValidateCouponDTO) {
//     const code = data.code.toUpperCase().trim();
//     const coupon = await couponRepository.findByCodeForTenant(tenantId, code);
//     if (!coupon) {
//       throw new NotFoundError(`Coupon code "${code}" not found`);
//     }

//     if (coupon.status !== "active") {
//       throw new BadRequestError("This coupon is not active");
//     }

//     // NEW - a branch-scoped coupon only works at its own branch.
//     // Only enforced when the caller actually tells us which branch
//     // the sale is happening at (data.locationId) - a caller that
//     // hasn't been updated to send it yet sees exactly today's
//     // behavior (no branch check at all), not a surprise rejection.
//     if (
//       coupon.locationId &&
//       data.locationId &&
//       coupon.locationId !== data.locationId
//     ) {
//       throw new BadRequestError("This coupon isn't valid at this branch");
//     }

//     const now = new Date();
//     if (coupon.validFrom && now < new Date(coupon.validFrom)) {
//       throw new BadRequestError("This coupon isn't valid yet");
//     }
//     if (coupon.validTo && now > new Date(coupon.validTo)) {
//       throw new BadRequestError("This coupon has expired");
//     }

//     if (coupon.usageLimit > 0 && coupon.usedCount >= coupon.usageLimit) {
//       throw new BadRequestError("This coupon has reached its usage limit");
//     }

//     if (data.customerId && coupon.perCustomerLimit > 0) {
//       const priorUses = await couponRedemptionRepository.countForCustomer(
//         tenantId,
//         coupon.id,
//         data.customerId,
//       );
//       if (priorUses >= coupon.perCustomerLimit) {
//         throw new BadRequestError(
//           `This customer has already used "${coupon.code}" the maximum ${coupon.perCustomerLimit} time(s) allowed.`,
//         );
//       }
//     }

//     if (
//       data.applies_to &&
//       coupon.appliesTo !== "all" &&
//       coupon.appliesTo !== data.applies_to
//     ) {
//       throw new BadRequestError(
//         `This coupon only applies to ${coupon.appliesTo}`,
//       );
//     }

//     const minAmount = parseFloat(coupon.minAmount);
//     if (data.amount < minAmount) {
//       throw new BadRequestError(
//         `This coupon requires a minimum amount of ₹${minAmount}`,
//       );
//     }

//     const discount = computeDiscount(coupon, data.amount);

//     return {
//       coupon_id: coupon.id,
//       code: coupon.code,
//       discount_amount: discount,
//       final_amount: Number((data.amount - discount).toFixed(2)),
//     };
//   }

//   // ══════════════════════════════════════════════════════════════
//   // NEW (Phase A3) - the real thing. Called from INSIDE a sale's own
//   // database transaction (card.service.ts recharge() /
//   // registerCustomerWithCard()), after the client sent a couponCode
//   // instead of a client-computed discountPct. This is the ONLY place
//   // a coupon-driven discount is ever decided - the server looks the
//   // code up itself and does every check again, genuinely, under a
//   // row lock:
//   //   1. SELECT ... FOR UPDATE on the coupon row - this single lock
//   //      is what makes the WHOLE thing race-free. A second concurrent
//   //      sale on the same code can't even start reading usedCount
//   //      until this transaction commits or rolls back.
//   //   2. Every validity check validateCoupon() does (status, dates,
//   //      usage limit, per-customer limit, appliesTo, minAmount) -
//   //      genuinely re-run here, not trusted from an earlier preview
//   //      call, because that earlier call (if any) was never locked
//   //      and the world may have changed since.
//   //   3. usedCount is incremented HERE, still under the lock, in the
//   //      same transaction as the sale itself - if anything later in
//   //      that sale fails and the whole transaction rolls back, this
//   //      increment rolls back with it. A coupon is never "half
//   //      consumed".
//   // Deliberately does NOT create the CouponRedemption row itself -
//   // that needs the wallet transaction's id, which doesn't exist yet
//   // at this point in the caller. The caller creates it right after,
//   // in the same transaction, once that id is known.
//   //
//   // NEW - params.locationId is optional and additive. card.service.ts
//   // doesn't pass it yet (see the changelog note on this delivery), so
//   // today it's still accepted as undefined and the branch check below
//   // is simply skipped - identical to current behavior. Once
//   // card.service.ts is updated to pass the branch the sale is
//   // actually happening at (it already computes this as
//   // `data.locationId`, already permission-checked via
//   // assertLocationAllowed before this function is ever reached), a
//   // branch-scoped coupon becomes genuinely unusable outside its own
//   // branch, not just discouraged by the UI.
//   // ══════════════════════════════════════════════════════════════
//   async applyCouponWithinTransaction(
//     tenantId: string,
//     params: {
//       code: string;
//       customerId: string;
//       amount: number;
//       appliesTo?: "recharge" | "package" | "deposit";
//       locationId?: string;
//     },
//     transaction: Transaction,
//   ): Promise<{
//     couponId: string;
//     discountAmount: number;
//     finalAmount: number;
//   }> {
//     const code = params.code.toUpperCase().trim();
//     const coupon = await couponRepository.findByCodeForTenantLocked(
//       tenantId,
//       code,
//       transaction,
//     );
//     if (!coupon) {
//       throw new NotFoundError(`Coupon code "${code}" not found`);
//     }

//     if (coupon.status !== "active") {
//       throw new BadRequestError("This coupon is not active");
//     }

//     // NEW - same branch-scoping rule as validateCoupon() above, now
//     // enforced here too since this is the call that actually
//     // consumes the coupon.
//     if (
//       coupon.locationId &&
//       params.locationId &&
//       coupon.locationId !== params.locationId
//     ) {
//       throw new BadRequestError("This coupon isn't valid at this branch");
//     }

//     const now = new Date();
//     if (coupon.validFrom && now < new Date(coupon.validFrom)) {
//       throw new BadRequestError("This coupon isn't valid yet");
//     }
//     if (coupon.validTo && now > new Date(coupon.validTo)) {
//       throw new BadRequestError("This coupon has expired");
//     }

//     if (coupon.usageLimit > 0 && coupon.usedCount >= coupon.usageLimit) {
//       throw new BadRequestError("This coupon has reached its usage limit");
//     }

//     if (coupon.perCustomerLimit > 0) {
//       const priorUses = await couponRedemptionRepository.countForCustomer(
//         tenantId,
//         coupon.id,
//         params.customerId,
//         { transaction },
//       );
//       if (priorUses >= coupon.perCustomerLimit) {
//         throw new BadRequestError(
//           `This customer has already used "${coupon.code}" the maximum ${coupon.perCustomerLimit} time(s) allowed.`,
//         );
//       }
//     }

//     if (
//       params.appliesTo &&
//       coupon.appliesTo !== "all" &&
//       coupon.appliesTo !== params.appliesTo
//     ) {
//       throw new BadRequestError(
//         `This coupon only applies to ${coupon.appliesTo}`,
//       );
//     }

//     const minAmount = parseFloat(coupon.minAmount);
//     if (params.amount < minAmount) {
//       throw new BadRequestError(
//         `This coupon requires a minimum amount of ₹${minAmount}`,
//       );
//     }

//     const discountAmount = computeDiscount(coupon, params.amount);

//     await coupon.update({ usedCount: coupon.usedCount + 1 }, { transaction });

//     return {
//       couponId: coupon.id,
//       discountAmount,
//       finalAmount: Number((params.amount - discountAmount).toFixed(2)),
//     };
//   }

//   // The legacy, standalone "mark this coupon used" endpoint
//   // (POST /coupons/:id/use) - kept working for any client that
//   // hasn't moved to sending couponCode at sale time yet (Phase A5).
//   // FIXED - genuinely race-free now. Before, this read
//   // `coupon.usedCount` and wrote `coupon.usedCount + 1` as two
//   // separate, unlocked steps - two simultaneous calls could both
//   // read the same starting count and both write the same "+1"
//   // result, silently losing one use. Now wrapped in its own
//   // transaction with the same SELECT ... FOR UPDATE lock
//   // applyCouponWithinTransaction uses, so it's safe even though
//   // this endpoint has no sale/transaction of its own to piggyback
//   // on - it makes one.
//   async recordUsage(
//     tenantId: string,
//     couponId: string,
//     data: RecordCouponUsageDTO,
//   ) {
//     return sequelize.transaction(async (transaction) => {
//       const coupon = await Coupon.findOne({
//         where: { id: couponId, tenantId },
//         transaction,
//         lock: transaction.LOCK.UPDATE,
//       });
//       if (!coupon) return;

//       await coupon.update({ usedCount: coupon.usedCount + 1 }, { transaction });

//       await couponRedemptionRepository.createForTenant(
//         tenantId,
//         {
//           couponId,
//           customerId: data.customerId,
//           cardId: data.cardId ?? null,
//           referenceId: `coupon-${couponId}-${data.customerId}-${Date.now()}`,
//         } as any,
//         { transaction },
//       );
//     });
//   }

//   // snake_case output, matching exactly what Coupons.jsx already reads.
//   private toSummary(coupon: Coupon) {
//     return {
//       id: coupon.id,
//       // NEW - null means "All Branches", same meaning the field has
//       // everywhere else in this delivery. Frontend already has every
//       // branch's name via its own locations list, so this is deliberately
//       // just the id, not a joined/denormalized name.
//       location_id: coupon.locationId,
//       code: coupon.code,
//       type: coupon.type,
//       value: coupon.value,
//       min_amount: coupon.minAmount,
//       max_discount: coupon.maxDiscount,
//       applies_to: coupon.appliesTo,
//       valid_from: coupon.validFrom,
//       valid_to: coupon.validTo,
//       usage_limit: coupon.usageLimit,
//       per_customer_limit: coupon.perCustomerLimit,
//       used_count: coupon.usedCount,
//       description: coupon.description,
//       status: coupon.status,
//     };
//   }
// }

// export default new CouponService();

// import { Transaction } from "sequelize";
// import sequelize from "../db/models/sequelize";
// import couponRepository from "../repositories/coupon.repository";
// import couponRedemptionRepository from "../repositories/couponRedemption.repository";
// import {
//   CreateCouponDTO,
//   UpdateCouponDTO,
//   ValidateCouponDTO,
//   RecordCouponUsageDTO,
// } from "../dto/coupon.dto";
// import {
//   BadRequestError,
//   ConflictError,
//   NotFoundError,
// } from "../utils/errors/app.error";
// import Coupon from "../db/models/coupon";

// interface CreatorContext {
//   tenantId: string;
//   userId: string;
// }

// // Shared by validateCoupon() (read-only preview) and
// // applyCouponWithinTransaction() (the real, locked, consuming check) -
// // one formula so the two can never quietly disagree.
// function computeDiscount(coupon: Coupon, amount: number): number {
//   let discount =
//     coupon.type === "percent"
//       ? amount * (parseFloat(coupon.value) / 100)
//       : parseFloat(coupon.value);
//   if (coupon.maxDiscount != null) {
//     discount = Math.min(discount, parseFloat(coupon.maxDiscount));
//   }
//   discount = Math.min(discount, amount); // never discount past the amount itself
//   return Number(discount.toFixed(2));
// }

// class CouponService {
//   async createCoupon(creator: CreatorContext, data: CreateCouponDTO) {
//     const existing = await couponRepository.findByCodeForTenant(
//       creator.tenantId,
//       data.code,
//     );
//     if (existing) {
//       throw new ConflictError(`Coupon code "${data.code}" already exists`);
//     }

//     const coupon = await couponRepository.createForTenant(creator.tenantId, {
//       code: data.code,
//       type: data.type,
//       value: data.value.toFixed(2),
//       minAmount: (data.min_amount ?? 0).toFixed(2),
//       maxDiscount:
//         data.max_discount != null ? data.max_discount.toFixed(2) : null,
//       appliesTo: data.applies_to ?? "all",
//       validFrom: data.valid_from ?? null,
//       validTo: data.valid_to ?? null,
//       usageLimit: data.usage_limit ?? 0,
//       perCustomerLimit: data.per_customer_limit ?? 1,
//       description: data.description ?? null,
//       createdBy: creator.userId,
//     } as any);

//     return this.toSummary(coupon);
//   }

//   async listCoupons(tenantId: string, page?: number, pageSize?: number) {
//     const isPaginated = page !== undefined || pageSize !== undefined;

//     if (!isPaginated) {
//       const coupons = await couponRepository.findAllForTenant(tenantId, {
//         order: [["createdAt", "DESC"]],
//       });
//       return {
//         coupons: coupons.map((c) => this.toSummary(c)),
//         pagination: null,
//       };
//     }

//     const actualPage = page && page > 0 ? page : 1;
//     const actualPageSize = pageSize && pageSize > 0 ? pageSize : 25;

//     const { rows, count } = await couponRepository.findAndCountForTenant(
//       tenantId,
//       {
//         order: [["createdAt", "DESC"]],
//         limit: actualPageSize,
//         offset: (actualPage - 1) * actualPageSize,
//       },
//     );
//     return {
//       coupons: rows.map((c) => this.toSummary(c)),
//       pagination: {
//         page: actualPage,
//         pageSize: actualPageSize,
//         total: count,
//         totalPages: Math.max(1, Math.ceil(count / actualPageSize)),
//       },
//     };
//   }

//   async getCouponById(tenantId: string, couponId: string) {
//     const coupon = await couponRepository.findByIdForTenant(tenantId, couponId);
//     if (!coupon) {
//       throw new NotFoundError("Coupon not found");
//     }
//     return this.toSummary(coupon);
//   }

//   async updateCoupon(
//     tenantId: string,
//     couponId: string,
//     data: UpdateCouponDTO,
//   ) {
//     const existing = await couponRepository.findByIdForTenant(
//       tenantId,
//       couponId,
//     );
//     if (!existing) {
//       throw new NotFoundError("Coupon not found");
//     }

//     if (data.code && data.code !== existing.code) {
//       const conflict = await couponRepository.findByCodeForTenant(
//         tenantId,
//         data.code,
//       );
//       if (conflict && conflict.id !== couponId) {
//         throw new ConflictError(`Coupon code "${data.code}" already exists`);
//       }
//     }

//     const updatePayload: any = {};
//     if (data.code !== undefined) updatePayload.code = data.code;
//     if (data.type !== undefined) updatePayload.type = data.type;
//     if (data.value !== undefined) updatePayload.value = data.value.toFixed(2);
//     if (data.min_amount !== undefined)
//       updatePayload.minAmount = data.min_amount.toFixed(2);
//     if (data.max_discount !== undefined) {
//       updatePayload.maxDiscount =
//         data.max_discount != null ? data.max_discount.toFixed(2) : null;
//     }
//     if (data.applies_to !== undefined)
//       updatePayload.appliesTo = data.applies_to;
//     if (data.valid_from !== undefined)
//       updatePayload.validFrom = data.valid_from;
//     if (data.valid_to !== undefined) updatePayload.validTo = data.valid_to;
//     if (data.usage_limit !== undefined)
//       updatePayload.usageLimit = data.usage_limit;
//     if (data.per_customer_limit !== undefined)
//       updatePayload.perCustomerLimit = data.per_customer_limit;
//     if (data.description !== undefined)
//       updatePayload.description = data.description;
//     if (data.status !== undefined) updatePayload.status = data.status;

//     const updated = await couponRepository.updateForTenant(
//       tenantId,
//       couponId,
//       updatePayload,
//     );
//     return this.toSummary(updated!);
//   }

//   async deleteCoupon(tenantId: string, couponId: string) {
//     const existing = await couponRepository.findByIdForTenant(
//       tenantId,
//       couponId,
//     );
//     if (!existing) {
//       throw new NotFoundError("Coupon not found");
//     }

//     try {
//       await couponRepository.deleteForTenant(tenantId, couponId);
//     } catch (err: any) {
//       if (err?.name === "SequelizeForeignKeyConstraintError") {
//         throw new BadRequestError(
//           "This coupon has already been used by customers - pause it instead of deleting, to keep that redemption history intact.",
//         );
//       }
//       throw err;
//     }
//   }

//   // The dry-run check a cashier's checkout screen calls BEFORE
//   // submitting the sale - purely a preview, for showing "₹110 off"
//   // on screen. Genuinely NOT locked and NEVER consumes a use - by
//   // design, since a customer might ask "what if I use this code"
//   // and then change their mind. The real, authoritative, consuming
//   // check is applyCouponWithinTransaction() below, run again (for
//   // real this time) at the moment the sale actually commits. A
//   // coupon that looked valid here can still genuinely be rejected
//   // there if, say, someone else used up the last redemption in the
//   // few seconds in between - that's correct, not a bug.
//   async validateCoupon(tenantId: string, data: ValidateCouponDTO) {
//     const code = data.code.toUpperCase().trim();
//     const coupon = await couponRepository.findByCodeForTenant(tenantId, code);
//     if (!coupon) {
//       throw new NotFoundError(`Coupon code "${code}" not found`);
//     }

//     if (coupon.status !== "active") {
//       throw new BadRequestError("This coupon is not active");
//     }

//     const now = new Date();
//     if (coupon.validFrom && now < new Date(coupon.validFrom)) {
//       throw new BadRequestError("This coupon isn't valid yet");
//     }
//     if (coupon.validTo && now > new Date(coupon.validTo)) {
//       throw new BadRequestError("This coupon has expired");
//     }

//     if (coupon.usageLimit > 0 && coupon.usedCount >= coupon.usageLimit) {
//       throw new BadRequestError("This coupon has reached its usage limit");
//     }

//     if (data.customerId && coupon.perCustomerLimit > 0) {
//       const priorUses = await couponRedemptionRepository.countForCustomer(
//         tenantId,
//         coupon.id,
//         data.customerId,
//       );
//       if (priorUses >= coupon.perCustomerLimit) {
//         throw new BadRequestError(
//           `This customer has already used "${coupon.code}" the maximum ${coupon.perCustomerLimit} time(s) allowed.`,
//         );
//       }
//     }

//     if (
//       data.applies_to &&
//       coupon.appliesTo !== "all" &&
//       coupon.appliesTo !== data.applies_to
//     ) {
//       throw new BadRequestError(
//         `This coupon only applies to ${coupon.appliesTo}`,
//       );
//     }

//     const minAmount = parseFloat(coupon.minAmount);
//     if (data.amount < minAmount) {
//       throw new BadRequestError(
//         `This coupon requires a minimum amount of ₹${minAmount}`,
//       );
//     }

//     const discount = computeDiscount(coupon, data.amount);

//     return {
//       coupon_id: coupon.id,
//       code: coupon.code,
//       discount_amount: discount,
//       final_amount: Number((data.amount - discount).toFixed(2)),
//     };
//   }

//   // ══════════════════════════════════════════════════════════════
//   // NEW (Phase A3) - the real thing. Called from INSIDE a sale's own
//   // database transaction (card.service.ts recharge() /
//   // registerCustomerWithCard()), after the client sent a couponCode
//   // instead of a client-computed discountPct. This is the ONLY place
//   // a coupon-driven discount is ever decided - the server looks the
//   // code up itself and does every check again, genuinely, under a
//   // row lock:
//   //   1. SELECT ... FOR UPDATE on the coupon row - this single lock
//   //      is what makes the WHOLE thing race-free. A second concurrent
//   //      sale on the same code can't even start reading usedCount
//   //      until this transaction commits or rolls back.
//   //   2. Every validity check validateCoupon() does (status, dates,
//   //      usage limit, per-customer limit, appliesTo, minAmount) -
//   //      genuinely re-run here, not trusted from an earlier preview
//   //      call, because that earlier call (if any) was never locked
//   //      and the world may have changed since.
//   //   3. usedCount is incremented HERE, still under the lock, in the
//   //      same transaction as the sale itself - if anything later in
//   //      that sale fails and the whole transaction rolls back, this
//   //      increment rolls back with it. A coupon is never "half
//   //      consumed".
//   // Deliberately does NOT create the CouponRedemption row itself -
//   // that needs the wallet transaction's id, which doesn't exist yet
//   // at this point in the caller. The caller creates it right after,
//   // in the same transaction, once that id is known.
//   // ══════════════════════════════════════════════════════════════
//   async applyCouponWithinTransaction(
//     tenantId: string,
//     params: {
//       code: string;
//       customerId: string;
//       amount: number;
//       appliesTo?: "recharge" | "package" | "deposit";
//     },
//     transaction: Transaction,
//   ): Promise<{
//     couponId: string;
//     discountAmount: number;
//     finalAmount: number;
//   }> {
//     const code = params.code.toUpperCase().trim();
//     const coupon = await couponRepository.findByCodeForTenantLocked(
//       tenantId,
//       code,
//       transaction,
//     );
//     if (!coupon) {
//       throw new NotFoundError(`Coupon code "${code}" not found`);
//     }

//     if (coupon.status !== "active") {
//       throw new BadRequestError("This coupon is not active");
//     }

//     const now = new Date();
//     if (coupon.validFrom && now < new Date(coupon.validFrom)) {
//       throw new BadRequestError("This coupon isn't valid yet");
//     }
//     if (coupon.validTo && now > new Date(coupon.validTo)) {
//       throw new BadRequestError("This coupon has expired");
//     }

//     if (coupon.usageLimit > 0 && coupon.usedCount >= coupon.usageLimit) {
//       throw new BadRequestError("This coupon has reached its usage limit");
//     }

//     if (coupon.perCustomerLimit > 0) {
//       const priorUses = await couponRedemptionRepository.countForCustomer(
//         tenantId,
//         coupon.id,
//         params.customerId,
//         { transaction },
//       );
//       if (priorUses >= coupon.perCustomerLimit) {
//         throw new BadRequestError(
//           `This customer has already used "${coupon.code}" the maximum ${coupon.perCustomerLimit} time(s) allowed.`,
//         );
//       }
//     }

//     if (
//       params.appliesTo &&
//       coupon.appliesTo !== "all" &&
//       coupon.appliesTo !== params.appliesTo
//     ) {
//       throw new BadRequestError(
//         `This coupon only applies to ${coupon.appliesTo}`,
//       );
//     }

//     const minAmount = parseFloat(coupon.minAmount);
//     if (params.amount < minAmount) {
//       throw new BadRequestError(
//         `This coupon requires a minimum amount of ₹${minAmount}`,
//       );
//     }

//     const discountAmount = computeDiscount(coupon, params.amount);

//     await coupon.update({ usedCount: coupon.usedCount + 1 }, { transaction });

//     return {
//       couponId: coupon.id,
//       discountAmount,
//       finalAmount: Number((params.amount - discountAmount).toFixed(2)),
//     };
//   }

//   // The legacy, standalone "mark this coupon used" endpoint
//   // (POST /coupons/:id/use) - kept working for any client that
//   // hasn't moved to sending couponCode at sale time yet (Phase A5).
//   // FIXED - genuinely race-free now. Before, this read
//   // `coupon.usedCount` and wrote `coupon.usedCount + 1` as two
//   // separate, unlocked steps - two simultaneous calls could both
//   // read the same starting count and both write the same "+1"
//   // result, silently losing one use. Now wrapped in its own
//   // transaction with the same SELECT ... FOR UPDATE lock
//   // applyCouponWithinTransaction uses, so it's safe even though
//   // this endpoint has no sale/transaction of its own to piggyback
//   // on - it makes one.
//   async recordUsage(
//     tenantId: string,
//     couponId: string,
//     data: RecordCouponUsageDTO,
//   ) {
//     return sequelize.transaction(async (transaction) => {
//       const coupon = await Coupon.findOne({
//         where: { id: couponId, tenantId },
//         transaction,
//         lock: transaction.LOCK.UPDATE,
//       });
//       if (!coupon) return;

//       await coupon.update({ usedCount: coupon.usedCount + 1 }, { transaction });

//       await couponRedemptionRepository.createForTenant(
//         tenantId,
//         {
//           couponId,
//           customerId: data.customerId,
//           cardId: data.cardId ?? null,
//           referenceId: `coupon-${couponId}-${data.customerId}-${Date.now()}`,
//         } as any,
//         { transaction },
//       );
//     });
//   }

//   // snake_case output, matching exactly what Coupons.jsx already reads.
//   private toSummary(coupon: Coupon) {
//     return {
//       id: coupon.id,
//       code: coupon.code,
//       type: coupon.type,
//       value: coupon.value,
//       min_amount: coupon.minAmount,
//       max_discount: coupon.maxDiscount,
//       applies_to: coupon.appliesTo,
//       valid_from: coupon.validFrom,
//       valid_to: coupon.validTo,
//       usage_limit: coupon.usageLimit,
//       per_customer_limit: coupon.perCustomerLimit,
//       used_count: coupon.usedCount,
//       description: coupon.description,
//       status: coupon.status,
//     };
//   }
// }

// export default new CouponService();
import { isBranchScopedAdmin } from "../constants/roles.registry";
import { Op, Transaction } from "sequelize";
import sequelize from "../db/models/sequelize";
import couponRepository from "../repositories/coupon.repository";
import couponRedemptionRepository from "../repositories/couponRedemption.repository";
import {
  CreateCouponDTO,
  UpdateCouponDTO,
  ValidateCouponDTO,
  RecordCouponUsageDTO,
} from "../dto/coupon.dto";
import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from "../utils/errors/app.error";
import Coupon from "../db/models/coupon";
// NEW - looked up to confirm a super admin's chosen branch genuinely
// belongs to this tenant before a coupon gets scoped to it.
import Location from "../db/models/location";

interface CreatorContext {
  tenantId: string;
  userId: string;
  // NEW - needed to decide what branch (if any) a coupon this creator
  // writes gets scoped to, and which coupons they're even allowed to
  // see or touch. Every call site below already has these on
  // req.user (see coupon.controller.ts) - this was always available,
  // just never read by this service before.
  role: string;
  locationIds: string[];
}

// Shared by validateCoupon() (read-only preview) and
// applyCouponWithinTransaction() (the real, locked, consuming check) -
// one formula so the two can never quietly disagree.
function computeDiscount(coupon: Coupon, amount: number): number {
  let discount =
    coupon.type === "percent"
      ? amount * (parseFloat(coupon.value) / 100)
      : parseFloat(coupon.value);
  if (coupon.maxDiscount != null) {
    discount = Math.min(discount, parseFloat(coupon.maxDiscount));
  }
  discount = Math.min(discount, amount); // never discount past the amount itself
  return Number(discount.toFixed(2));
}

class CouponService {
  // ══════════════════════════════════════════════════════════════
  // NEW - decides what locationId a coupon being created/edited ends
  // up with, and is the one place that enforces "a store manager's
  // coupon is always their own branch, never All Branches and never
  // someone else's branch."
  //   - location_admin: forced onto their own single branch. They
  //     can't send a different branch (rejected) and can't leave it
  //     blank to get a tenant-wide coupon (there's no "leave it
  //     blank" case for them - their own branch is used automatically
  //     since they only ever have the one).
  //   - tenant_super_admin: free to leave it blank (null -> "All
  //     Branches", today's only behavior) or pick any branch, as long
  //     as that branch genuinely belongs to their tenant.
  // ══════════════════════════════════════════════════════════════
  private async resolveLocationId(
    creator: CreatorContext,
    requestedLocationId: string | null | undefined,
  ): Promise<string | null> {
    if (isBranchScopedAdmin(creator.role)) {
      const ownLocationId = creator.locationIds[0];
      if (!ownLocationId) {
        throw new ForbiddenError("Your account isn't assigned to a branch");
      }
      if (requestedLocationId && requestedLocationId !== ownLocationId) {
        throw new ForbiddenError(
          "You can only create or edit coupons for your own branch",
        );
      }
      return ownLocationId;
    }

    if (!requestedLocationId) return null; // tenant_super_admin's "All Branches"

    const location = await Location.findOne({
      where: { id: requestedLocationId, tenantId: creator.tenantId },
      attributes: ["id"],
    });
    if (!location) {
      throw new BadRequestError("That branch wasn't found for this tenant");
    }
    return requestedLocationId;
  }

  // NEW - guards update/delete on a coupon that ALREADY exists. A
  // location_admin may only manage a coupon that's already scoped to
  // their own branch - not a tenant-wide ("All Branches") coupon, and
  // not another branch's. tenant_super_admin can manage anything in
  // their tenant, same as before.
  private assertCanManage(
    creator: CreatorContext,
    existingLocationId: string | null,
  ) {
    if (creator.role === "tenant_super_admin") return;
    if (
      existingLocationId == null ||
      !creator.locationIds.includes(existingLocationId)
    ) {
      throw new ForbiddenError(
        "You can only manage coupons for your own branch",
      );
    }
  }

  // NEW - the where-clause half of branch-scoped visibility, shared
  // by listCoupons() and getCouponById(). tenant_super_admin (or no
  // scope passed at all, for any caller that hasn't been updated to
  // pass one) sees everything - exactly today's unfiltered behavior.
  // A location_admin only sees coupons that actually affect them:
  // tenant-wide ones plus their own branch's.
  private visibilityWhere(scope?: { role: string; locationIds: string[] }) {
    if (!scope || scope.role === "tenant_super_admin") return {};
    return {
      [Op.or]: [
        { locationId: null },
        { locationId: { [Op.in]: scope.locationIds } },
      ],
    } as any;
  }

  async createCoupon(creator: CreatorContext, data: CreateCouponDTO) {
    // NEW - see resolveLocationId's own comment for the full rule.
    const locationId = await this.resolveLocationId(creator, data.location_id);

    const existing = await couponRepository.findByCodeForTenant(
      creator.tenantId,
      data.code,
    );
    if (existing) {
      throw new ConflictError(`Coupon code "${data.code}" already exists`);
    }

    const coupon = await couponRepository.createForTenant(creator.tenantId, {
      // NEW
      locationId,
      code: data.code,
      type: data.type,
      value: data.value.toFixed(2),
      minAmount: (data.min_amount ?? 0).toFixed(2),
      maxDiscount:
        data.max_discount != null ? data.max_discount.toFixed(2) : null,
      appliesTo: data.applies_to ?? "all",
      validFrom: data.valid_from ?? null,
      validTo: data.valid_to ?? null,
      usageLimit: data.usage_limit ?? 0,
      perCustomerLimit: data.per_customer_limit ?? 1,
      description: data.description ?? null,
      createdBy: creator.userId,
    } as any);

    return this.toSummary(coupon);
  }

  // CHANGED - now takes an optional `scope` (the viewer's role +
  // locationIds) to filter what comes back. Omitting it (no fourth
  // argument) behaves exactly as before - every coupon, unfiltered -
  // so this is backward compatible with any caller not yet updated.
  async listCoupons(
    tenantId: string,
    page?: number,
    pageSize?: number,
    scope?: { role: string; locationIds: string[] },
  ) {
    const isPaginated = page !== undefined || pageSize !== undefined;
    const where = this.visibilityWhere(scope);

    if (!isPaginated) {
      const coupons = await couponRepository.findAllForTenant(tenantId, {
        where,
        order: [["createdAt", "DESC"]],
      } as any);
      return {
        coupons: coupons.map((c) => this.toSummary(c)),
        pagination: null,
      };
    }

    const actualPage = page && page > 0 ? page : 1;
    const actualPageSize = pageSize && pageSize > 0 ? pageSize : 25;

    const { rows, count } = await couponRepository.findAndCountForTenant(
      tenantId,
      {
        where,
        order: [["createdAt", "DESC"]],
        limit: actualPageSize,
        offset: (actualPage - 1) * actualPageSize,
      } as any,
    );
    return {
      coupons: rows.map((c) => this.toSummary(c)),
      pagination: {
        page: actualPage,
        pageSize: actualPageSize,
        total: count,
        totalPages: Math.max(1, Math.ceil(count / actualPageSize)),
      },
    };
  }

  // CHANGED - same optional `scope` as listCoupons, same backward
  // compatibility when omitted. With a scope, a location_admin asking
  // for another branch's coupon by ID gets a 404 (not a 403) - same
  // "pretend it doesn't exist" treatment NotFoundError already gives
  // every other not-found lookup in this service, rather than leaking
  // that a coupon with that ID exists at all.
  async getCouponById(
    tenantId: string,
    couponId: string,
    scope?: { role: string; locationIds: string[] },
  ) {
    const coupon = await couponRepository.findByIdForTenant(tenantId, couponId);
    if (!coupon) {
      throw new NotFoundError("Coupon not found");
    }
    // FIXED - this used to also 404 on an "All Branches" coupon
    // (coupon.locationId == null) for a location_admin, which
    // directly contradicted visibilityWhere() above: that function
    // explicitly includes { locationId: null } as visible to every
    // location_admin, so a tenant-wide coupon would show up in the
    // LIST but then 404 the moment they opened it by id. A
    // location_admin should only be blocked from a coupon that is
    // scoped to a DIFFERENT branch, never from a tenant-wide one.
    if (
      scope &&
      scope.role !== "tenant_super_admin" &&
      coupon.locationId != null &&
      !scope.locationIds.includes(coupon.locationId)
    ) {
      throw new NotFoundError("Coupon not found");
    }
    return this.toSummary(coupon);
  }

  async updateCoupon(
    creator: CreatorContext,
    couponId: string,
    data: UpdateCouponDTO,
  ) {
    const existing = await couponRepository.findByIdForTenant(
      creator.tenantId,
      couponId,
    );
    if (!existing) {
      throw new NotFoundError("Coupon not found");
    }
    // NEW - can this creator touch THIS coupon at all.
    this.assertCanManage(creator, existing.locationId);

    if (data.code && data.code !== existing.code) {
      const conflict = await couponRepository.findByCodeForTenant(
        creator.tenantId,
        data.code,
      );
      if (conflict && conflict.id !== couponId) {
        throw new ConflictError(`Coupon code "${data.code}" already exists`);
      }
    }

    const updatePayload: any = {};
    if (data.code !== undefined) updatePayload.code = data.code;
    if (data.type !== undefined) updatePayload.type = data.type;
    if (data.value !== undefined) updatePayload.value = data.value.toFixed(2);
    if (data.min_amount !== undefined)
      updatePayload.minAmount = data.min_amount.toFixed(2);
    if (data.max_discount !== undefined) {
      updatePayload.maxDiscount =
        data.max_discount != null ? data.max_discount.toFixed(2) : null;
    }
    if (data.applies_to !== undefined)
      updatePayload.appliesTo = data.applies_to;
    if (data.valid_from !== undefined)
      updatePayload.validFrom = data.valid_from;
    if (data.valid_to !== undefined) updatePayload.validTo = data.valid_to;
    if (data.usage_limit !== undefined)
      updatePayload.usageLimit = data.usage_limit;
    if (data.per_customer_limit !== undefined)
      updatePayload.perCustomerLimit = data.per_customer_limit;
    if (data.description !== undefined)
      updatePayload.description = data.description;
    if (data.status !== undefined) updatePayload.status = data.status;
    // NEW - only resolved/re-validated when the caller actually sent
    // a location_id in this request; omitting the field entirely
    // leaves the coupon's existing branch scope untouched (same
    // "undefined = don't touch" convention every other field above
    // already follows).
    if (data.location_id !== undefined) {
      updatePayload.locationId = await this.resolveLocationId(
        creator,
        data.location_id,
      );
    }

    const updated = await couponRepository.updateForTenant(
      creator.tenantId,
      couponId,
      updatePayload,
    );
    return this.toSummary(updated!);
  }

  async deleteCoupon(creator: CreatorContext, couponId: string) {
    const existing = await couponRepository.findByIdForTenant(
      creator.tenantId,
      couponId,
    );
    if (!existing) {
      throw new NotFoundError("Coupon not found");
    }
    // NEW - same rule as updateCoupon: can this creator touch THIS
    // coupon at all.
    this.assertCanManage(creator, existing.locationId);

    try {
      await couponRepository.deleteForTenant(creator.tenantId, couponId);
    } catch (err: any) {
      if (err?.name === "SequelizeForeignKeyConstraintError") {
        throw new BadRequestError(
          "This coupon has already been used by customers - pause it instead of deleting, to keep that redemption history intact.",
        );
      }
      throw err;
    }
  }

  // The dry-run check a cashier's checkout screen calls BEFORE
  // submitting the sale - purely a preview, for showing "₹110 off"
  // on screen. Genuinely NOT locked and NEVER consumes a use - by
  // design, since a customer might ask "what if I use this code"
  // and then change their mind. The real, authoritative, consuming
  // check is applyCouponWithinTransaction() below, run again (for
  // real this time) at the moment the sale actually commits. A
  // coupon that looked valid here can still genuinely be rejected
  // there if, say, someone else used up the last redemption in the
  // few seconds in between - that's correct, not a bug.
  async validateCoupon(tenantId: string, data: ValidateCouponDTO) {
    const code = data.code.toUpperCase().trim();
    const coupon = await couponRepository.findByCodeForTenant(tenantId, code);
    if (!coupon) {
      throw new NotFoundError(`Coupon code "${code}" not found`);
    }

    if (coupon.status !== "active") {
      throw new BadRequestError("This coupon is not active");
    }

    // NEW - a branch-scoped coupon only works at its own branch.
    // Only enforced when the caller actually tells us which branch
    // the sale is happening at (data.locationId) - a caller that
    // hasn't been updated to send it yet sees exactly today's
    // behavior (no branch check at all), not a surprise rejection.
    if (
      coupon.locationId &&
      data.locationId &&
      coupon.locationId !== data.locationId
    ) {
      throw new BadRequestError("This coupon isn't valid at this branch");
    }

    const now = new Date();
    if (coupon.validFrom && now < new Date(coupon.validFrom)) {
      throw new BadRequestError("This coupon isn't valid yet");
    }
    if (coupon.validTo && now > new Date(coupon.validTo)) {
      throw new BadRequestError("This coupon has expired");
    }

    if (coupon.usageLimit > 0 && coupon.usedCount >= coupon.usageLimit) {
      throw new BadRequestError("This coupon has reached its usage limit");
    }

    if (data.customerId && coupon.perCustomerLimit > 0) {
      const priorUses = await couponRedemptionRepository.countForCustomer(
        tenantId,
        coupon.id,
        data.customerId,
      );
      if (priorUses >= coupon.perCustomerLimit) {
        throw new BadRequestError(
          `This customer has already used "${coupon.code}" the maximum ${coupon.perCustomerLimit} time(s) allowed.`,
        );
      }
    }

    if (
      data.applies_to &&
      coupon.appliesTo !== "all" &&
      coupon.appliesTo !== data.applies_to
    ) {
      throw new BadRequestError(
        `This coupon only applies to ${coupon.appliesTo}`,
      );
    }

    const minAmount = parseFloat(coupon.minAmount);
    if (data.amount < minAmount) {
      throw new BadRequestError(
        `This coupon requires a minimum amount of ₹${minAmount}`,
      );
    }

    const discount = computeDiscount(coupon, data.amount);

    return {
      coupon_id: coupon.id,
      code: coupon.code,
      discount_amount: discount,
      final_amount: Number((data.amount - discount).toFixed(2)),
    };
  }

  // ══════════════════════════════════════════════════════════════
  // NEW (Phase A3) - the real thing. Called from INSIDE a sale's own
  // database transaction (card.service.ts recharge() /
  // registerCustomerWithCard()), after the client sent a couponCode
  // instead of a client-computed discountPct. This is the ONLY place
  // a coupon-driven discount is ever decided - the server looks the
  // code up itself and does every check again, genuinely, under a
  // row lock:
  //   1. SELECT ... FOR UPDATE on the coupon row - this single lock
  //      is what makes the WHOLE thing race-free. A second concurrent
  //      sale on the same code can't even start reading usedCount
  //      until this transaction commits or rolls back.
  //   2. Every validity check validateCoupon() does (status, dates,
  //      usage limit, per-customer limit, appliesTo, minAmount) -
  //      genuinely re-run here, not trusted from an earlier preview
  //      call, because that earlier call (if any) was never locked
  //      and the world may have changed since.
  //   3. usedCount is incremented HERE, still under the lock, in the
  //      same transaction as the sale itself - if anything later in
  //      that sale fails and the whole transaction rolls back, this
  //      increment rolls back with it. A coupon is never "half
  //      consumed".
  // Deliberately does NOT create the CouponRedemption row itself -
  // that needs the wallet transaction's id, which doesn't exist yet
  // at this point in the caller. The caller creates it right after,
  // in the same transaction, once that id is known.
  //
  // NEW - params.locationId is optional and additive. card.service.ts
  // doesn't pass it yet (see the changelog note on this delivery), so
  // today it's still accepted as undefined and the branch check below
  // is simply skipped - identical to current behavior. Once
  // card.service.ts is updated to pass the branch the sale is
  // actually happening at (it already computes this as
  // `data.locationId`, already permission-checked via
  // assertLocationAllowed before this function is ever reached), a
  // branch-scoped coupon becomes genuinely unusable outside its own
  // branch, not just discouraged by the UI.
  // ══════════════════════════════════════════════════════════════
  async applyCouponWithinTransaction(
    tenantId: string,
    params: {
      code: string;
      customerId: string;
      amount: number;
      appliesTo?: "recharge" | "package" | "deposit";
      locationId?: string;
    },
    transaction: Transaction,
  ): Promise<{
    couponId: string;
    discountAmount: number;
    finalAmount: number;
  }> {
    const code = params.code.toUpperCase().trim();
    const coupon = await couponRepository.findByCodeForTenantLocked(
      tenantId,
      code,
      transaction,
    );
    if (!coupon) {
      throw new NotFoundError(`Coupon code "${code}" not found`);
    }

    if (coupon.status !== "active") {
      throw new BadRequestError("This coupon is not active");
    }

    // NEW - same branch-scoping rule as validateCoupon() above, now
    // enforced here too since this is the call that actually
    // consumes the coupon.
    if (
      coupon.locationId &&
      params.locationId &&
      coupon.locationId !== params.locationId
    ) {
      throw new BadRequestError("This coupon isn't valid at this branch");
    }

    const now = new Date();
    if (coupon.validFrom && now < new Date(coupon.validFrom)) {
      throw new BadRequestError("This coupon isn't valid yet");
    }
    if (coupon.validTo && now > new Date(coupon.validTo)) {
      throw new BadRequestError("This coupon has expired");
    }

    if (coupon.usageLimit > 0 && coupon.usedCount >= coupon.usageLimit) {
      throw new BadRequestError("This coupon has reached its usage limit");
    }

    if (coupon.perCustomerLimit > 0) {
      const priorUses = await couponRedemptionRepository.countForCustomer(
        tenantId,
        coupon.id,
        params.customerId,
        { transaction },
      );
      if (priorUses >= coupon.perCustomerLimit) {
        throw new BadRequestError(
          `This customer has already used "${coupon.code}" the maximum ${coupon.perCustomerLimit} time(s) allowed.`,
        );
      }
    }

    if (
      params.appliesTo &&
      coupon.appliesTo !== "all" &&
      coupon.appliesTo !== params.appliesTo
    ) {
      throw new BadRequestError(
        `This coupon only applies to ${coupon.appliesTo}`,
      );
    }

    const minAmount = parseFloat(coupon.minAmount);
    if (params.amount < minAmount) {
      throw new BadRequestError(
        `This coupon requires a minimum amount of ₹${minAmount}`,
      );
    }

    const discountAmount = computeDiscount(coupon, params.amount);

    await coupon.update({ usedCount: coupon.usedCount + 1 }, { transaction });

    return {
      couponId: coupon.id,
      discountAmount,
      finalAmount: Number((params.amount - discountAmount).toFixed(2)),
    };
  }

  // The legacy, standalone "mark this coupon used" endpoint
  // (POST /coupons/:id/use) - kept working for any client that
  // hasn't moved to sending couponCode at sale time yet (Phase A5).
  // FIXED - genuinely race-free now. Before, this read
  // `coupon.usedCount` and wrote `coupon.usedCount + 1` as two
  // separate, unlocked steps - two simultaneous calls could both
  // read the same starting count and both write the same "+1"
  // result, silently losing one use. Now wrapped in its own
  // transaction with the same SELECT ... FOR UPDATE lock
  // applyCouponWithinTransaction uses, so it's safe even though
  // this endpoint has no sale/transaction of its own to piggyback
  // on - it makes one.
  async recordUsage(
    tenantId: string,
    couponId: string,
    data: RecordCouponUsageDTO,
  ) {
    return sequelize.transaction(async (transaction) => {
      const coupon = await Coupon.findOne({
        where: { id: couponId, tenantId },
        transaction,
        lock: transaction.LOCK.UPDATE,
      });
      if (!coupon) return;

      await coupon.update({ usedCount: coupon.usedCount + 1 }, { transaction });

      await couponRedemptionRepository.createForTenant(
        tenantId,
        {
          couponId,
          customerId: data.customerId,
          cardId: data.cardId ?? null,
          referenceId: `coupon-${couponId}-${data.customerId}-${Date.now()}`,
        } as any,
        { transaction },
      );
    });
  }

  // snake_case output, matching exactly what Coupons.jsx already reads.
  private toSummary(coupon: Coupon) {
    return {
      id: coupon.id,
      // NEW - null means "All Branches", same meaning the field has
      // everywhere else in this delivery. Frontend already has every
      // branch's name via its own locations list, so this is deliberately
      // just the id, not a joined/denormalized name.
      location_id: coupon.locationId,
      code: coupon.code,
      type: coupon.type,
      value: coupon.value,
      min_amount: coupon.minAmount,
      max_discount: coupon.maxDiscount,
      applies_to: coupon.appliesTo,
      valid_from: coupon.validFrom,
      valid_to: coupon.validTo,
      usage_limit: coupon.usageLimit,
      per_customer_limit: coupon.perCustomerLimit,
      used_count: coupon.usedCount,
      description: coupon.description,
      status: coupon.status,
    };
  }
}

export default new CouponService();
