import { Op } from "sequelize";
import Location from "../db/models/location";
import Customer from "../db/models/customer";
import { ForbiddenError, NotFoundError } from "../utils/errors/app.error";

/**
 * "Private branch" rules (locations.customers_private).
 *
 *  - A private branch's customers are seen ONLY by that branch's staff and the
 *    super admin.
 *  - Staff whose branches are ALL private see ONLY their own branch's customers.
 *  - Money guard: a recharge may only pair a private branch with its OWN
 *    customers, in both directions, so a sale can never land in the wrong
 *    branch's EOD / cash drawer.
 *
 * With no private branch in the tenant every function here is a no-op, so
 * nothing changes for anyone until a super admin switches a branch to private.
 */

export interface Viewer {
  tenantId: string;
  role: string;
  locationIds: string[];
}

export async function getPrivateLocationIds(
  tenantId: string,
): Promise<Set<string>> {
  const rows = await Location.findAll({
    where: { tenantId, customersPrivate: true },
    attributes: ["id"],
  });
  return new Set(rows.map((r) => r.id));
}

/**
 * "Retired" Walk-in Sales accounts: the branch was switched back to shared, so
 * its hidden account must disappear from every customer list / search / tap.
 * Nothing is deleted - sales history, EOD and cash drawer keep working, and
 * switching the branch to private again brings the SAME account back.
 */
const retiredCache = new Map<string, { at: number; ids: Set<string> }>();
export function clearRetiredAccountCache(tenantId?: string) {
  if (tenantId) retiredCache.delete(tenantId);
  else retiredCache.clear();
}
export async function getRetiredAccountIds(
  tenantId: string,
): Promise<Set<string>> {
  const hit = retiredCache.get(tenantId);
  if (hit && Date.now() - hit.at < 15_000) return hit.ids;
  const accounts = await Customer.findAll({
    where: { tenantId, isSystemAccount: true },
    attributes: ["id", "locationId"],
  });
  let ids = new Set<string>();
  if (accounts.length > 0) {
    const privateIds = await getPrivateLocationIds(tenantId);
    ids = new Set(
      accounts.filter((a) => !privateIds.has(a.locationId)).map((a) => a.id),
    );
  }
  retiredCache.set(tenantId, { at: Date.now(), ids });
  return ids;
}

/** Pure rule: may `viewer` see a customer that belongs to `customerLocationId`? */
export function canSeeLocation(
  viewer: Pick<Viewer, "role" | "locationIds">,
  privateIds: Set<string>,
  customerLocationId: string,
): boolean {
  if (viewer.role === "tenant_super_admin") return true;
  if (privateIds.size === 0) return true;
  const mine = viewer.locationIds ?? [];
  const isolatedOnly =
    mine.length > 0 && mine.every((id) => privateIds.has(id));
  if (isolatedOnly) return mine.includes(customerLocationId);
  if (privateIds.has(customerLocationId))
    return mine.includes(customerLocationId);
  return true;
}

/** Pure rule for a recharge: cashier's branch vs the customer's branch. */
export function rechargePairingOk(
  privateIds: Set<string>,
  cashierLocationId: string,
  customerLocationId: string,
): boolean {
  if (privateIds.size === 0) return true;
  if (cashierLocationId === customerLocationId) return true;
  return (
    !privateIds.has(cashierLocationId) && !privateIds.has(customerLocationId)
  );
}

/** Sequelize `where` fragment for customers.location_id, or null = no limit. */
export async function customerLocationWhere(
  viewer: Viewer,
): Promise<Record<string, unknown> | null> {
  if (viewer.role === "tenant_super_admin") return null;
  const privateIds = await getPrivateLocationIds(viewer.tenantId);
  if (privateIds.size === 0) return null;
  const mine = viewer.locationIds ?? [];
  const isolatedOnly =
    mine.length > 0 && mine.every((id) => privateIds.has(id));
  if (isolatedOnly) return { [Op.in]: mine };
  const hidden = [...privateIds].filter((id) => !mine.includes(id));
  if (hidden.length === 0) return null;
  return { [Op.notIn]: hidden };
}

/** Sequelize `id` fragment that leaves retired Walk-in accounts out, or null. */
export async function retiredCustomerWhere(
  tenantId: string,
): Promise<Record<string, unknown> | null> {
  const retired = await getRetiredAccountIds(tenantId);
  return retired.size > 0 ? { [Op.notIn]: [...retired] } : null;
}

/** Filters an already-loaded list (rows must expose the customer's locationId). */
export async function filterVisible<T>(
  viewer: Viewer,
  rows: T[],
  locationOf: (row: T) => string | null | undefined,
  customerIdOf?: (row: T) => string | null | undefined,
): Promise<T[]> {
  if (customerIdOf) {
    const retired = await getRetiredAccountIds(viewer.tenantId);
    if (retired.size > 0) {
      rows = rows.filter((r) => {
        const id = customerIdOf(r);
        return !id || !retired.has(id);
      });
    }
  }
  if (viewer.role === "tenant_super_admin") return rows;
  const privateIds = await getPrivateLocationIds(viewer.tenantId);
  if (privateIds.size === 0) return rows;
  return rows.filter((r) => {
    const loc = locationOf(r);
    return !loc || canSeeLocation(viewer, privateIds, loc);
  });
}

/** 404s (never reveals it exists) when `viewer` may not see this customer. */
export async function assertCustomerVisible(
  viewer: Viewer,
  customerLocationId: string,
  customerId?: string,
) {
  if (customerId) {
    const retired = await getRetiredAccountIds(viewer.tenantId);
    if (retired.has(customerId)) throw new NotFoundError("Customer not found");
  }
  if (viewer.role === "tenant_super_admin") return;
  const privateIds = await getPrivateLocationIds(viewer.tenantId);
  if (!canSeeLocation(viewer, privateIds, customerLocationId)) {
    throw new NotFoundError("Customer not found");
  }
}

/** Money guard used by recharge. `customerId` may be null (game cards). */
export async function assertRechargePairing(
  tenantId: string,
  cashierLocationId: string,
  customerId: string | null | undefined,
  transaction?: any,
) {
  if (!customerId) return;
  const privateIds = await getPrivateLocationIds(tenantId);
  if (privateIds.size === 0) return;
  const customer = await Customer.findOne({
    where: { id: customerId, tenantId },
    attributes: ["id", "locationId"],
    transaction,
  });
  if (!customer) return;
  if (!rechargePairingOk(privateIds, cashierLocationId, customer.locationId)) {
    throw new ForbiddenError(
      "This customer belongs to a private branch. Recharge it only from that branch.",
    );
  }
}

/** Card where-fragment that leaves Walk-in Sales accounts out of totals. */
export async function excludeSystemAccountCards(tenantId: string) {
  const rows = await Customer.findAll({
    where: { tenantId, isSystemAccount: true },
    attributes: ["id"],
  });
  if (rows.length === 0) return {};
  return {
    [Op.or]: [
      { customerId: null },
      { customerId: { [Op.notIn]: rows.map((r) => r.id) } },
    ],
  };
}
