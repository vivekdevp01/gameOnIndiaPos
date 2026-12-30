import packageRepository from "../repositories/package.repository";
import permissionsService from "./permissions.service";
import auditLogService from "./auditLog.service";
import User from "../db/models/user";
import { ForbiddenError } from "../utils/errors/app.error";

/**
 * Who may type their own amount (and bonus) when loading money onto a card.
 *
 * Two opt-in permissions, both OFF for everyone except the Super Admin until
 * the owner ticks them for a role or for one person (Permissions screen):
 *   recharge.custom_amount  - an amount that is not a package / preset tile
 *   recharge.custom_bonus   - a non-zero bonus on top of such a custom amount
 *
 * What counts as "not custom" (always allowed, no permission needed):
 *   - exactly the price + bonus of an active recharge package the user can see
 *   - exactly the price + bonus of the package named by packageId
 *     (new-customer packages, party wallet packages, ...)
 *   - exactly one of the built-in preset tiles, but ONLY while the user can see
 *     no recharge package at all (that is when the POS shows those tiles)
 *   - nothing at all (0 main + 0 bonus)
 *
 * This is checked in the HTTP handlers (recharge, register-with-customer), NOT
 * inside cardService.recharge - Walk-in Quick Sales call that service method
 * with any amount and must keep working for every cashier.
 */

export const CUSTOM_AMOUNT_PERMISSION = "recharge.custom_amount";
export const CUSTOM_BONUS_PERMISSION = "recharge.custom_bonus";

// Same six tiles the POS (CashierPOS FALLBACK_PRESETS) shows when a tenant has
// no recharge packages. Keep the two lists identical.
export const FALLBACK_RECHARGE_PRESETS: ReadonlyArray<{
  amount: number;
  bonus: number;
}> = [
  { amount: 500, bonus: 0 },
  { amount: 1000, bonus: 0 },
  { amount: 2000, bonus: 500 },
  { amount: 3000, bonus: 1000 },
  { amount: 5000, bonus: 2500 },
  { amount: 10000, bonus: 5000 },
];

export type AmountKind = "none" | "package" | "preset" | "custom";

export interface GuardCreator {
  tenantId: string;
  userId: string;
  role: string;
  locationIds: string[];
}

export interface GuardInput {
  amountMain: number;
  amountBonus?: number | null;
  packageId?: string | null;
  locationId?: string | null;
}

interface PriceBonus {
  basePrice: string | number;
  bonusValue?: string | number | null;
}

// Anything that touches the database is injectable so the rules can be tested
// without a database.
export interface GuardDeps {
  // active recharge packages the user can see (any location they work at)
  visibleRechargePackages(
    creator: GuardCreator,
    locationId?: string | null,
  ): Promise<PriceBonus[]>;
  packageById(tenantId: string, id: string): Promise<PriceBonus | null>;
  can(creator: GuardCreator, permissionKey: string): Promise<boolean>;
}

const cents = (v: unknown): number => Math.round(Number(v || 0) * 100);

const realDeps: GuardDeps = {
  async visibleRechargePackages(creator, locationId) {
    const where: any = { status: "active", type: "recharge_bonus" };
    if (creator.role !== "tenant_super_admin") {
      const ids = new Set<string>(creator.locationIds);
      if (locationId) ids.add(locationId);
      where.locationId = Array.from(ids);
    }
    return packageRepository.findAllForTenant(creator.tenantId, { where });
  },
  async packageById(tenantId, id) {
    return packageRepository.findByIdForTenant(tenantId, id);
  },
  async can(creator, key) {
    return permissionsService.can(
      creator.tenantId,
      creator.role,
      key,
      creator.userId,
    );
  },
};

class RechargeGuardService {
  async classify(
    creator: GuardCreator,
    input: GuardInput,
    deps: GuardDeps = realDeps,
  ): Promise<AmountKind> {
    const main = cents(input.amountMain);
    const bonus = cents(input.amountBonus);
    if (main <= 0 && bonus <= 0) return "none";

    const visible = await deps.visibleRechargePackages(
      creator,
      input.locationId,
    );
    if (
      visible.some(
        (p) => cents(p.basePrice) === main && cents(p.bonusValue) === bonus,
      )
    ) {
      return "package";
    }

    if (input.packageId) {
      const pkg = await deps.packageById(creator.tenantId, input.packageId);
      if (
        pkg &&
        cents(pkg.basePrice) === main &&
        cents(pkg.bonusValue) === bonus
      ) {
        return "package";
      }
    }

    if (
      visible.length === 0 &&
      FALLBACK_RECHARGE_PRESETS.some(
        (f) => cents(f.amount) === main && cents(f.bonus) === bonus,
      )
    ) {
      return "preset";
    }
    return "custom";
  }

  /**
   * Throws 403 when this user is not allowed to load this amount / bonus.
   * Returns what kind of amount it was (the caller logs "custom" ones).
   */
  async assertAllowed(
    creator: GuardCreator,
    input: GuardInput,
    deps: GuardDeps = realDeps,
  ): Promise<{ kind: AmountKind; hasBonus: boolean }> {
    const kind = await this.classify(creator, input, deps);
    const hasBonus = cents(input.amountBonus) > 0;
    if (kind !== "custom" || creator.role === "tenant_super_admin") {
      return { kind, hasBonus };
    }
    if (!(await deps.can(creator, CUSTOM_AMOUNT_PERMISSION))) {
      throw new ForbiddenError(
        'You can only recharge with a package. Ask the owner for the "custom amount" permission to enter your own amount.',
      );
    }
    if (hasBonus && !(await deps.can(creator, CUSTOM_BONUS_PERMISSION))) {
      throw new ForbiddenError(
        'You don\'t have permission to give a custom bonus. Use a package, or ask the owner for the "custom bonus" permission.',
      );
    }
    return { kind, hasBonus };
  }

  /** Audit-log a custom amount that went through. Never throws. */
  async auditCustom(
    creator: GuardCreator,
    info: {
      locationId?: string | null;
      entityId?: string | null;
      amountMain: number;
      amountBonus?: number | null;
      source: "recharge" | "new_card";
    },
  ): Promise<void> {
    try {
      let actorName: string | null = null;
      try {
        const u = await User.findByPk(creator.userId, { attributes: ["name"] });
        actorName = (u as any)?.name ?? null;
      } catch {
        actorName = null;
      }
      const bonus = Number(info.amountBonus || 0);
      await auditLogService.log({
        tenantId: creator.tenantId,
        locationId: info.locationId ?? null,
        actorId: creator.userId,
        actorName,
        actorRole: creator.role,
        action: "create",
        entityType: "custom_recharge",
        entityId: info.entityId ?? null,
        summary: `Custom ${
          info.source === "new_card" ? "new-card load" : "recharge"
        } of ${Number(info.amountMain).toFixed(2)}${
          bonus > 0 ? ` with ${bonus.toFixed(2)} bonus` : ""
        } (not from a package)`,
        meta: {
          source: info.source,
          amountMain: Number(info.amountMain),
          amountBonus: bonus,
        },
      });
    } catch (err) {
      console.error("[RechargeGuard] audit failed:", err);
    }
  }
}

export default new RechargeGuardService();
