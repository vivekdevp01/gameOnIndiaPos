import couponRepository from "../repositories/coupon.repository";
import { CreateCouponDTO, UpdateCouponDTO } from "../dto/coupon.dto";
import { ConflictError, NotFoundError } from "../utils/errors/app.error";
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

  // Tenant-wide, not branch-scoped - the frontend never sends a
  // locationId, matching a business-wide promo-code model.
  async listCoupons(tenantId: string) {
    const coupons = await couponRepository.findAllForTenant(tenantId, {
      order: [["createdAt", "DESC"]],
    });
    return coupons.map((c) => this.toSummary(c));
  }

  async getCouponById(tenantId: string, couponId: string) {
    const coupon = await couponRepository.findByIdForTenant(tenantId, couponId);
    if (!coupon) {
      throw new NotFoundError("Coupon not found");
    }
    return this.toSummary(coupon);
  }

  // Handles BOTH the full-edit PUT and the status-only PATCH toggle -
  // same underlying logic, just however many fields the caller sent.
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
    await couponRepository.deleteForTenant(tenantId, couponId);
  }

  // snake_case output, matching exactly what Coupons.jsx already reads
  // (c.min_amount, c.applies_to, c.used_count, etc.) - no frontend
  // changes needed to consume this.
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
