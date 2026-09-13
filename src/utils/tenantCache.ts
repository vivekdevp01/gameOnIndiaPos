// utils/tenantCache.ts
//
// Extends the original tenant-status-only cache to also carry
// isInternal and plan - authenticate.middleware.ts already fetches
// the Tenant row once per cache miss; reusing that same lookup for
// feature-gating (requireFeature.middleware.ts) means the feature
// check costs nothing extra on top of the suspension check that was
// already happening, instead of a second separate DB round-trip.
const CACHE_TTL_MS = 30_000;

interface TenantCacheEntry {
  status: string;
  isInternal: boolean;
  plan: string;
  cachedAt: number;
}

const cache = new Map<string, TenantCacheEntry>();

export function getCachedTenant(
  tenantId: string,
): Omit<TenantCacheEntry, "cachedAt"> | null {
  const entry = cache.get(tenantId);
  if (!entry) return null;
  if (Date.now() - entry.cachedAt > CACHE_TTL_MS) {
    cache.delete(tenantId);
    return null;
  }
  return {
    status: entry.status,
    isInternal: entry.isInternal,
    plan: entry.plan,
  };
}

export function setCachedTenant(
  tenantId: string,
  data: { status: string; isInternal: boolean; plan: string },
): void {
  cache.set(tenantId, { ...data, cachedAt: Date.now() });
}

// Called by suspendTenant()/reactivateTenant()/updateTenant() (plan
// changes) in platform.service.ts right after the DB update, so the
// NEXT request from that tenant's staff sees the change immediately
// instead of waiting for the TTL.
export function invalidateTenantCache(tenantId: string): void {
  cache.delete(tenantId);
}

// NEW - a separate cache for plan features, keyed by plan ID rather
// than tenant ID. There are only ever a handful of plans total, and
// their feature lists change even less often than a tenant's own
// status - a longer TTL is fine here.
const PLAN_CACHE_TTL_MS = 5 * 60_000;
interface PlanCacheEntry {
  features: string[];
  cachedAt: number;
}
const planCache = new Map<string, PlanCacheEntry>();

export function getCachedPlanFeatures(planId: string): string[] | null {
  const entry = planCache.get(planId);
  if (!entry) return null;
  if (Date.now() - entry.cachedAt > PLAN_CACHE_TTL_MS) {
    planCache.delete(planId);
    return null;
  }
  return entry.features;
}

export function setCachedPlanFeatures(
  planId: string,
  features: string[],
): void {
  planCache.set(planId, { features, cachedAt: Date.now() });
}

// Called by updatePlan() in platform.service.ts right after a
// platform admin edits a plan's feature list, so the change takes
// effect on the next request instead of waiting up to 5 minutes.
export function invalidatePlanCache(planId: string): void {
  planCache.delete(planId);
}
