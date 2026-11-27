// src/services/counterSettings.service.ts
//
// Per-company counter (device mapping) policy: which mode the company is in,
// how many counters it may register, whether cashiers may still sign in on the
// web. One place, cached for a few seconds, so the sign-in and the per-request
// checks stay cheap.
//
// Modes:
//   off      nothing changes for anyone (the default)
//   monitor  nothing is blocked; unregistered computers are only reported
//   enforce  only registered computers may be used for desktop / cashier
//            sign-in. With `enforceFrom` in the future it still behaves as
//            monitor until that moment (a grace period).
//
// Global switch (environment, no redeploy of code needed):
//   DEVICE_MAPPING=off      every company behaves as "off"
//   DEVICE_MAPPING=monitor  "enforce" is downgraded to "monitor" everywhere
import Tenant from "../db/models/tenant";
import Counter from "../db/models/counter";
import TenantCounterSettings, {
  CounterMode,
} from "../db/models/tenantCounterSettings";
import CounterPlanLimit from "../db/models/counterPlanLimit";
import { BadRequestError, NotFoundError } from "../utils/errors/app.error";

export interface TenantPolicy {
  tenantId: string;
  mode: CounterMode; // the mode that is actually applied right now
  configuredMode: CounterMode; // what the platform admin set
  enforceFrom: Date | null;
  inGrace: boolean;
  cashierWebLogin: boolean;
  maxPerBranch: number | null; // null = unlimited
  maxTotal: number | null;
  isInternal: boolean;
  limitSource: {
    perBranch: "tenant" | "plan" | "none";
    total: "tenant" | "plan" | "none";
  };
}

const CACHE_MS = 15_000;
const cache = new Map<string, { at: number; policy: TenantPolicy }>();

function globalSwitch(): "off" | "monitor" | "on" {
  const v = String(process.env.DEVICE_MAPPING || "")
    .trim()
    .toLowerCase();
  if (v === "off") return "off";
  if (v === "monitor") return "monitor";
  return "on";
}

const MODES: CounterMode[] = ["off", "monitor", "enforce"];

function cleanLimit(v: unknown, field: string): number | null {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  if (!Number.isInteger(n) || n < 0 || n > 10000) {
    throw new BadRequestError(
      `${field} must be a whole number (0 or more), or empty for unlimited`,
    );
  }
  return n;
}

class CounterSettingsService {
  globalOff(): boolean {
    return globalSwitch() === "off";
  }

  async policy(tenantId: string): Promise<TenantPolicy> {
    const hit = cache.get(tenantId);
    if (hit && Date.now() - hit.at < CACHE_MS) return hit.policy;

    const [tenant, st] = await Promise.all([
      Tenant.findByPk(tenantId, { attributes: ["id", "plan", "isInternal"] }),
      TenantCounterSettings.findByPk(tenantId),
    ]);
    const planRow = tenant?.plan
      ? await CounterPlanLimit.findByPk(tenant.plan)
      : null;

    const configured: CounterMode = (st?.deviceMode as CounterMode) || "off";
    const g = globalSwitch();
    let mode: CounterMode = configured;
    let inGrace = false;
    if (g === "off") mode = "off";
    else if (configured === "enforce") {
      if (g === "monitor") mode = "monitor";
      else if (st?.enforceFrom && st.enforceFrom.getTime() > Date.now()) {
        mode = "monitor";
        inGrace = true;
      }
    }

    const internal = !!tenant?.isInternal;
    const pick = (
      own: number | null | undefined,
      plan: number | null | undefined,
    ) =>
      internal
        ? { v: null as number | null, src: "none" as const }
        : own !== null && own !== undefined
          ? { v: own, src: "tenant" as const }
          : plan !== null && plan !== undefined
            ? { v: plan, src: "plan" as const }
            : { v: null as number | null, src: "none" as const };
    const pb = pick(st?.maxPerBranch, planRow?.maxPerBranch);
    const mt = pick(st?.maxTotal, planRow?.maxTotal);

    const policy: TenantPolicy = {
      tenantId,
      mode,
      configuredMode: configured,
      enforceFrom: st?.enforceFrom ?? null,
      inGrace,
      cashierWebLogin: st ? !!st.cashierWebLogin : true,
      maxPerBranch: pb.v,
      maxTotal: mt.v,
      isInternal: internal,
      limitSource: { perBranch: pb.src, total: mt.src },
    };
    cache.set(tenantId, { at: Date.now(), policy });
    if (cache.size > 5000) cache.clear();
    return policy;
  }

  invalidate(tenantId?: string) {
    if (tenantId) cache.delete(tenantId);
    else cache.clear();
  }

  // Platform admin: change one company's counter switches.
  async update(
    tenantId: string,
    patch: {
      deviceMode?: unknown;
      enforceFrom?: unknown;
      cashierWebLogin?: unknown;
      maxPerBranch?: unknown;
      maxTotal?: unknown;
      force?: unknown;
    },
    actorId: string,
  ) {
    const tenant = await Tenant.findByPk(tenantId, { attributes: ["id"] });
    if (!tenant) throw new NotFoundError("Company not found");
    const existing = await TenantCounterSettings.findByPk(tenantId);

    const next: any = {
      deviceMode: existing?.deviceMode ?? "off",
      enforceFrom: existing?.enforceFrom ?? null,
      cashierWebLogin: existing ? !!existing.cashierWebLogin : true,
      maxPerBranch: existing?.maxPerBranch ?? null,
      maxTotal: existing?.maxTotal ?? null,
    };

    if (patch.deviceMode !== undefined) {
      if (!MODES.includes(patch.deviceMode as CounterMode)) {
        throw new BadRequestError("deviceMode must be off, monitor or enforce");
      }
      next.deviceMode = patch.deviceMode;
    }
    if (patch.enforceFrom !== undefined) {
      if (patch.enforceFrom === null || patch.enforceFrom === "")
        next.enforceFrom = null;
      else {
        const d = new Date(String(patch.enforceFrom));
        if (Number.isNaN(d.getTime()))
          throw new BadRequestError("enforceFrom is not a valid date");
        next.enforceFrom = d;
      }
    }
    if (patch.cashierWebLogin !== undefined) {
      if (typeof patch.cashierWebLogin !== "boolean") {
        throw new BadRequestError("cashierWebLogin must be true or false");
      }
      next.cashierWebLogin = patch.cashierWebLogin;
    }
    if (patch.maxPerBranch !== undefined)
      next.maxPerBranch = cleanLimit(patch.maxPerBranch, "maxPerBranch");
    if (patch.maxTotal !== undefined)
      next.maxTotal = cleanLimit(patch.maxTotal, "maxTotal");

    // Safety: "enforce" with no registered counter would lock every desktop
    // out. Refuse unless the platform admin says force.
    if (next.deviceMode === "enforce") {
      const active = await Counter.count({
        where: { tenantId, status: "active" },
      });
      if (active === 0 && patch.force !== true) {
        throw new BadRequestError(
          "This company has no registered counter yet. Switching to enforce would lock out every computer. Register at least one counter first (or send force: true).",
        );
      }
    }

    await TenantCounterSettings.upsert({
      tenantId,
      deviceMode: next.deviceMode,
      enforceFrom: next.enforceFrom,
      cashierWebLogin: next.cashierWebLogin,
      maxPerBranch: next.maxPerBranch,
      maxTotal: next.maxTotal,
      updatedBy: actorId,
      updatedAt: new Date(),
    } as any);
    this.invalidate(tenantId);
    return this.policy(tenantId);
  }

  async getPlanLimits(): Promise<CounterPlanLimit[]> {
    return CounterPlanLimit.findAll({ order: [["planId", "ASC"]] });
  }

  async setPlanLimits(
    planId: string,
    patch: { maxPerBranch?: unknown; maxTotal?: unknown },
    actorId: string,
  ) {
    const id = String(planId || "").trim();
    if (!id || id.length > 50) throw new BadRequestError("planId is required");
    const existing = await CounterPlanLimit.findByPk(id);
    await CounterPlanLimit.upsert({
      planId: id,
      maxPerBranch:
        patch.maxPerBranch !== undefined
          ? cleanLimit(patch.maxPerBranch, "maxPerBranch")
          : (existing?.maxPerBranch ?? null),
      maxTotal:
        patch.maxTotal !== undefined
          ? cleanLimit(patch.maxTotal, "maxTotal")
          : (existing?.maxTotal ?? null),
      updatedBy: actorId,
      updatedAt: new Date(),
    } as any);
    this.invalidate(); // plan limits touch many companies
    return CounterPlanLimit.findByPk(id);
  }

  // Active counters of a company (optionally one branch) - used by the limit
  // check and the dashboard.
  async activeCount(tenantId: string, locationId?: string): Promise<number> {
    return Counter.count({
      where: {
        tenantId,
        status: "active",
        ...(locationId ? { locationId } : {}),
      },
    });
  }

  // test helper
  _clear() {
    cache.clear();
  }
}

export default new CounterSettingsService();
