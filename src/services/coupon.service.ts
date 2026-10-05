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

//   // FIXED - the actual bug from the pagination audit, but built
//   // carefully backward-compatible. CashierPOS.jsx's coupon browser
//   // widget calls useCoupons() with zero params and needs EVERY active
//   // coupon at once for its own client-side validity filtering, not a
//   // paginated subset - confirmed directly in CashierPOS.jsx before
//   // touching this. So: no page/pageSize passed at all keeps the exact
//   // old behavior (every coupon, no limit). Only when a caller
//   // explicitly passes page/pageSize (the new Coupons.jsx management
//   // page) does real pagination kick in.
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

import { Transaction } from "sequelize";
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
  NotFoundError,
} from "../utils/errors/app.error";
import Coupon from "../db/models/coupon";

interface CreatorContext {
  tenantId: string;
  userId: string;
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
  // ══════════════════════════════════════════════════════════════
  async applyCouponWithinTransaction(
    tenantId: string,
    params: {
      code: string;
      customerId: string;
      amount: number;
      appliesTo?: "recharge" | "package" | "deposit";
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
