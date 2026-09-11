// // import couponRepository from "../repositories/coupon.repository";
// // import {
// //   CreateCouponDTO,
// //   UpdateCouponDTO,
// //   ValidateCouponDTO,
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

// //   // Tenant-wide, not branch-scoped - the frontend never sends a
// //   // locationId, matching a business-wide promo-code model.
// //   async listCoupons(tenantId: string) {
// //     const coupons = await couponRepository.findAllForTenant(tenantId, {
// //       order: [["createdAt", "DESC"]],
// //     });
// //     return coupons.map((c) => this.toSummary(c));
// //   }

// //   async getCouponById(tenantId: string, couponId: string) {
// //     const coupon = await couponRepository.findByIdForTenant(tenantId, couponId);
// //     if (!coupon) {
// //       throw new NotFoundError("Coupon not found");
// //     }
// //     return this.toSummary(coupon);
// //   }

// //   // Handles BOTH the full-edit PUT and the status-only PATCH toggle -
// //   // same underlying logic, just however many fields the caller sent.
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
// //     await couponRepository.deleteForTenant(tenantId, couponId);
// //   }

// //   // NEW - the piece that was completely missing before. Checks status
// //   // AND dynamically checks valid_from/valid_to against the current time,
// //   // so a coupon expires the instant valid_to passes, regardless of
// //   // whether anyone ever manually flips status to "inactive". Read-only -
// //   // does not touch usedCount, so checking a code (or a customer
// //   // abandoning checkout) never consumes a use.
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

// //     // usageLimit of 0 means unlimited, matching createCoupon's own
// //     // default (`data.usage_limit ?? 0`).
// //     if (coupon.usageLimit > 0 && coupon.usedCount >= coupon.usageLimit) {
// //       throw new BadRequestError("This coupon has reached its usage limit");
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

// //     let discount =
// //       coupon.type === "percent"
// //         ? data.amount * (parseFloat(coupon.value) / 100)
// //         : parseFloat(coupon.value);

// //     if (coupon.maxDiscount != null) {
// //       discount = Math.min(discount, parseFloat(coupon.maxDiscount));
// //     }
// //     discount = Math.min(discount, data.amount); // never discount past the amount itself

// //     return {
// //       coupon_id: coupon.id,
// //       code: coupon.code,
// //       discount_amount: Number(discount.toFixed(2)),
// //       final_amount: Number((data.amount - discount).toFixed(2)),
// //     };

// //     // NOT enforced here: per_customer_limit. There's no table tracking
// //     // which customer has used which coupon how many times in anything
// //     // I've seen of this schema - that column is currently decorative.
// //     // Needs a coupon_redemptions (or similar) join table + repository
// //     // before it means anything.
// //   }

// //   // NEW - the actual consumption step. Deliberately separate from
// //   // validateCoupon() - call this ONLY after a sale genuinely completes,
// //   // never on a bare validation check, or "checking a code" would itself
// //   // burn down the usage limit.
// //   async recordUsage(tenantId: string, couponId: string) {
// //     const coupon = await couponRepository.findByIdForTenant(tenantId, couponId);
// //     if (!coupon) return;
// //     await couponRepository.updateForTenant(tenantId, couponId, {
// //       usedCount: coupon.usedCount + 1,
// //     } as any);
// //   }

// //   // snake_case output, matching exactly what Coupons.jsx already reads
// //   // (c.min_amount, c.applies_to, c.used_count, etc.) - no frontend
// //   // changes needed to consume this.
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

//   async listCoupons(tenantId: string) {
//     const coupons = await couponRepository.findAllForTenant(tenantId, {
//       order: [["createdAt", "DESC"]],
//     });
//     return coupons.map((c) => this.toSummary(c));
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

//   // Checks status AND dynamically checks valid_from/valid_to against the
//   // current time, so a coupon expires the instant valid_to passes,
//   // regardless of whether anyone ever manually flips status to
//   // "inactive". Now also checks per_customer_limit via
//   // coupon_redemptions - the piece that was completely missing before.
//   // Read-only - does not touch usedCount or write a redemption row, so
//   // checking a code never itself consumes a use.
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

//     // usageLimit of 0 means unlimited, matching createCoupon's own
//     // default (`data.usage_limit ?? 0`).
//     if (coupon.usageLimit > 0 && coupon.usedCount >= coupon.usageLimit) {
//       throw new BadRequestError("This coupon has reached its usage limit");
//     }

//     // NEW - the actual per-customer enforcement. Only runs when a real,
//     // already-existing customer is provided - skipped during brand-new
//     // customer signup, where the customer doesn't exist yet at the
//     // moment a coupon is being checked.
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

//     let discount =
//       coupon.type === "percent"
//         ? data.amount * (parseFloat(coupon.value) / 100)
//         : parseFloat(coupon.value);

//     if (coupon.maxDiscount != null) {
//       discount = Math.min(discount, parseFloat(coupon.maxDiscount));
//     }
//     discount = Math.min(discount, data.amount); // never discount past the amount itself

//     return {
//       coupon_id: coupon.id,
//       code: coupon.code,
//       discount_amount: Number(discount.toFixed(2)),
//       final_amount: Number((data.amount - discount).toFixed(2)),
//     };
//   }

//   // The actual consumption step - deliberately separate from
//   // validateCoupon(), called only after a sale genuinely completes.
//   // Now records a real, attributable redemption row (who, which coupon,
//   // which card) instead of just bumping an anonymous global counter -
//   // this is what makes per_customer_limit checkable at all.
//   async recordUsage(
//     tenantId: string,
//     couponId: string,
//     data: RecordCouponUsageDTO,
//   ) {
//     const coupon = await couponRepository.findByIdForTenant(tenantId, couponId);
//     if (!coupon) return;

//     await couponRepository.updateForTenant(tenantId, couponId, {
//       usedCount: coupon.usedCount + 1,
//     } as any);

//     await couponRedemptionRepository.createForTenant(tenantId, {
//       couponId,
//       customerId: data.customerId,
//       cardId: data.cardId ?? null,
//       referenceId: `coupon-${couponId}-${data.customerId}-${Date.now()}`,
//     } as any);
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

// import couponRepository from "../repositories/coupon.repository";
// import {
//   CreateCouponDTO,
//   UpdateCouponDTO,
//   ValidateCouponDTO,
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

//   // Tenant-wide, not branch-scoped - the frontend never sends a
//   // locationId, matching a business-wide promo-code model.
//   async listCoupons(tenantId: string) {
//     const coupons = await couponRepository.findAllForTenant(tenantId, {
//       order: [["createdAt", "DESC"]],
//     });
//     return coupons.map((c) => this.toSummary(c));
//   }

//   async getCouponById(tenantId: string, couponId: string) {
//     const coupon = await couponRepository.findByIdForTenant(tenantId, couponId);
//     if (!coupon) {
//       throw new NotFoundError("Coupon not found");
//     }
//     return this.toSummary(coupon);
//   }

//   // Handles BOTH the full-edit PUT and the status-only PATCH toggle -
//   // same underlying logic, just however many fields the caller sent.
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
//     await couponRepository.deleteForTenant(tenantId, couponId);
//   }

//   // NEW - the piece that was completely missing before. Checks status
//   // AND dynamically checks valid_from/valid_to against the current time,
//   // so a coupon expires the instant valid_to passes, regardless of
//   // whether anyone ever manually flips status to "inactive". Read-only -
//   // does not touch usedCount, so checking a code (or a customer
//   // abandoning checkout) never consumes a use.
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

//     // usageLimit of 0 means unlimited, matching createCoupon's own
//     // default (`data.usage_limit ?? 0`).
//     if (coupon.usageLimit > 0 && coupon.usedCount >= coupon.usageLimit) {
//       throw new BadRequestError("This coupon has reached its usage limit");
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

//     let discount =
//       coupon.type === "percent"
//         ? data.amount * (parseFloat(coupon.value) / 100)
//         : parseFloat(coupon.value);

//     if (coupon.maxDiscount != null) {
//       discount = Math.min(discount, parseFloat(coupon.maxDiscount));
//     }
//     discount = Math.min(discount, data.amount); // never discount past the amount itself

//     return {
//       coupon_id: coupon.id,
//       code: coupon.code,
//       discount_amount: Number(discount.toFixed(2)),
//       final_amount: Number((data.amount - discount).toFixed(2)),
//     };

//     // NOT enforced here: per_customer_limit. There's no table tracking
//     // which customer has used which coupon how many times in anything
//     // I've seen of this schema - that column is currently decorative.
//     // Needs a coupon_redemptions (or similar) join table + repository
//     // before it means anything.
//   }

//   // NEW - the actual consumption step. Deliberately separate from
//   // validateCoupon() - call this ONLY after a sale genuinely completes,
//   // never on a bare validation check, or "checking a code" would itself
//   // burn down the usage limit.
//   async recordUsage(tenantId: string, couponId: string) {
//     const coupon = await couponRepository.findByIdForTenant(tenantId, couponId);
//     if (!coupon) return;
//     await couponRepository.updateForTenant(tenantId, couponId, {
//       usedCount: coupon.usedCount + 1,
//     } as any);
//   }

//   // snake_case output, matching exactly what Coupons.jsx already reads
//   // (c.min_amount, c.applies_to, c.used_count, etc.) - no frontend
//   // changes needed to consume this.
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
  NotFoundError,
} from "../utils/errors/app.error";
import Coupon from "../db/models/coupon";

interface CreatorContext {
  tenantId: string;
  userId: string;
}

class CouponService {
  async createCoupon(creator: CreatorContext, data: CreateCouponDTO) {
    const existing = await couponRepository.findByCodeForTenant(
      creator.tenantId,
      data.code,
    );
    if (existing) {
      throw new ConflictError(`Coupon code "${data.code}" already exists`);
    }

    const coupon = await couponRepository.createForTenant(creator.tenantId, {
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

  // FIXED - the actual bug from the pagination audit, but built
  // carefully backward-compatible. CashierPOS.jsx's coupon browser
  // widget calls useCoupons() with zero params and needs EVERY active
  // coupon at once for its own client-side validity filtering, not a
  // paginated subset - confirmed directly in CashierPOS.jsx before
  // touching this. So: no page/pageSize passed at all keeps the exact
  // old behavior (every coupon, no limit). Only when a caller
  // explicitly passes page/pageSize (the new Coupons.jsx management
  // page) does real pagination kick in.
  async listCoupons(tenantId: string, page?: number, pageSize?: number) {
    const isPaginated = page !== undefined || pageSize !== undefined;

    if (!isPaginated) {
      const coupons = await couponRepository.findAllForTenant(tenantId, {
        order: [["createdAt", "DESC"]],
      });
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
        order: [["createdAt", "DESC"]],
        limit: actualPageSize,
        offset: (actualPage - 1) * actualPageSize,
      },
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

  async getCouponById(tenantId: string, couponId: string) {
    const coupon = await couponRepository.findByIdForTenant(tenantId, couponId);
    if (!coupon) {
      throw new NotFoundError("Coupon not found");
    }
    return this.toSummary(coupon);
  }

  async updateCoupon(
    tenantId: string,
    couponId: string,
    data: UpdateCouponDTO,
  ) {
    const existing = await couponRepository.findByIdForTenant(
      tenantId,
      couponId,
    );
    if (!existing) {
      throw new NotFoundError("Coupon not found");
    }

    if (data.code && data.code !== existing.code) {
      const conflict = await couponRepository.findByCodeForTenant(
        tenantId,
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

    const updated = await couponRepository.updateForTenant(
      tenantId,
      couponId,
      updatePayload,
    );
    return this.toSummary(updated!);
  }

  async deleteCoupon(tenantId: string, couponId: string) {
    const existing = await couponRepository.findByIdForTenant(
      tenantId,
      couponId,
    );
    if (!existing) {
      throw new NotFoundError("Coupon not found");
    }

    try {
      await couponRepository.deleteForTenant(tenantId, couponId);
    } catch (err: any) {
      if (err?.name === "SequelizeForeignKeyConstraintError") {
        throw new BadRequestError(
          "This coupon has already been used by customers - pause it instead of deleting, to keep that redemption history intact.",
        );
      }
      throw err;
    }
  }

  // Checks status AND dynamically checks valid_from/valid_to against the
  // current time, so a coupon expires the instant valid_to passes,
  // regardless of whether anyone ever manually flips status to
  // "inactive". Now also checks per_customer_limit via
  // coupon_redemptions - the piece that was completely missing before.
  // Read-only - does not touch usedCount or write a redemption row, so
  // checking a code never itself consumes a use.
  async validateCoupon(tenantId: string, data: ValidateCouponDTO) {
    const code = data.code.toUpperCase().trim();
    const coupon = await couponRepository.findByCodeForTenant(tenantId, code);
    if (!coupon) {
      throw new NotFoundError(`Coupon code "${code}" not found`);
    }

    if (coupon.status !== "active") {
      throw new BadRequestError("This coupon is not active");
    }

    const now = new Date();
    if (coupon.validFrom && now < new Date(coupon.validFrom)) {
      throw new BadRequestError("This coupon isn't valid yet");
    }
    if (coupon.validTo && now > new Date(coupon.validTo)) {
      throw new BadRequestError("This coupon has expired");
    }

    // usageLimit of 0 means unlimited, matching createCoupon's own
    // default (`data.usage_limit ?? 0`).
    if (coupon.usageLimit > 0 && coupon.usedCount >= coupon.usageLimit) {
      throw new BadRequestError("This coupon has reached its usage limit");
    }

    // NEW - the actual per-customer enforcement. Only runs when a real,
    // already-existing customer is provided - skipped during brand-new
    // customer signup, where the customer doesn't exist yet at the
    // moment a coupon is being checked.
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

    let discount =
      coupon.type === "percent"
        ? data.amount * (parseFloat(coupon.value) / 100)
        : parseFloat(coupon.value);

    if (coupon.maxDiscount != null) {
      discount = Math.min(discount, parseFloat(coupon.maxDiscount));
    }
    discount = Math.min(discount, data.amount); // never discount past the amount itself

    return {
      coupon_id: coupon.id,
      code: coupon.code,
      discount_amount: Number(discount.toFixed(2)),
      final_amount: Number((data.amount - discount).toFixed(2)),
    };
  }

  // The actual consumption step - deliberately separate from
  // validateCoupon(), called only after a sale genuinely completes.
  // Now records a real, attributable redemption row (who, which coupon,
  // which card) instead of just bumping an anonymous global counter -
  // this is what makes per_customer_limit checkable at all.
  async recordUsage(
    tenantId: string,
    couponId: string,
    data: RecordCouponUsageDTO,
  ) {
    const coupon = await couponRepository.findByIdForTenant(tenantId, couponId);
    if (!coupon) return;

    await couponRepository.updateForTenant(tenantId, couponId, {
      usedCount: coupon.usedCount + 1,
    } as any);

    await couponRedemptionRepository.createForTenant(tenantId, {
      couponId,
      customerId: data.customerId,
      cardId: data.cardId ?? null,
      referenceId: `coupon-${couponId}-${data.customerId}-${Date.now()}`,
    } as any);
  }

  // snake_case output, matching exactly what Coupons.jsx already reads.
  private toSummary(coupon: Coupon) {
    return {
      id: coupon.id,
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
