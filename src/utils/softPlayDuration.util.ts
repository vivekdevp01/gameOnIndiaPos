import Location from "../db/models/location";
import type { Transaction } from "sequelize";

export const STANDARD_SOFT_PLAY_MINUTES = 60;

function positive(v: unknown): number | null {
  const n = Number(v);
  return v != null && Number.isFinite(n) && n > 0 ? Math.round(n) : null;
}

/**
 * Soft-play minutes for a new session. Order of precedence:
 *   1. the party's own time (party card)
 *   2. the reader's explicit config (softPlayDurationMinutes)
 *   3. the branch default set in Settings
 *   4. 60 minutes (standard, same as before)
 * Anything missing/invalid falls through to the next step.
 */
export function resolveSoftPlayMinutes(opts: {
  partyMinutes?: unknown;
  deviceMinutes?: unknown;
  branchMinutes?: unknown;
}): number {
  return (
    positive(opts.partyMinutes) ??
    positive(opts.deviceMinutes) ??
    positive(opts.branchMinutes) ??
    STANDARD_SOFT_PLAY_MINUTES
  );
}

/** The branch default (null if unset or the lookup fails: never blocks a session). */
export async function loadBranchSoftPlayDefault(
  tenantId: string,
  locationId: string,
  transaction?: Transaction,
): Promise<number | null> {
  try {
    const loc = await Location.findOne({
      where: { id: locationId, tenantId },
      attributes: ["id", "softPlayDefaultMinutes"],
      transaction,
    });
    return positive(loc?.softPlayDefaultMinutes);
  } catch {
    return null;
  }
}
