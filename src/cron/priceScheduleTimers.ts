
// Deliberately ONE-DIRECTIONAL: this file does not import
// priceSchedule.service.ts. applyDevicePrices/revertDevicePrices live
// HERE and service.ts imports them from here (for both its precise
// create/cancel hooks and its backup poll), not the other way round -
// that keeps there from ever being an import cycle between the two.
import { Op } from "sequelize";
import PriceSchedule from "../db/models/priceSchedule";
import Device from "../db/models/device";
import Location from "../db/models/location";
import redis from "../config/redis";
import {
  RecurringSpec,
  isInsideWindow,
  nextBoundary,
  normalizeTime,
} from "../utils/scheduleWindow";
import { serverTimeZone } from "../utils/tz";
import { computeScheduledPrices } from "../utils/schedulePricing";
import { samePrice } from "../utils/vipPrice";

// device.service.ts's updateDevice() drops the reader-gateway's cached copy of
// a device (verifyDeviceSign.middleware.ts caches every device row in Redis
// for ~2 minutes) after a manual price edit. A schedule changes prices
// through Device.update(...) directly, so it has to drop that same cache -
// otherwise the physical reader keeps charging the old price for up to 2
// minutes after a schedule applies or reverts.
function invalidateReaderCache(deviceId: string | null) {
  if (!deviceId) return Promise.resolve();
  return redis.del(`reader:device:${deviceId}`).catch(() => {
    // Redis unreachable - never let a cache failure block a price change
    // that already succeeded in the DB.
  });
}

// Node's setTimeout silently overflows (fires almost immediately) past ~24.8
// days. Anything further out is re-armed in chunks of this size.
const MAX_TIMEOUT_MS = 2_000_000_000; // ~23.1 days

// Every live timer handle per schedule, so cancel can kill them all.
const armedTimers = new Map<string, NodeJS.Timeout[]>();

function registerTimer(scheduleId: string, timer: NodeJS.Timeout) {
  const existing = armedTimers.get(scheduleId) ?? [];
  existing.push(timer);
  armedTimers.set(scheduleId, existing);
}

function clearTimers(scheduleId: string) {
  const existing = armedTimers.get(scheduleId);
  if (existing) {
    for (const t of existing) clearTimeout(t);
    armedTimers.delete(scheduleId);
  }
}

// Arms a precise timer for `when`. A time in the past fires on the next
// event-loop tick - that is the "catch up instantly after a restart" path.
function scheduleAt(
  scheduleId: string,
  when: Date,
  fn: () => void | Promise<void>,
) {
  const armNextHop = () => {
    const remainingMs = when.getTime() - Date.now();
    if (remainingMs > MAX_TIMEOUT_MS) {
      registerTimer(scheduleId, setTimeout(armNextHop, MAX_TIMEOUT_MS));
      return;
    }
    registerTimer(
      scheduleId,
      setTimeout(
        () => {
          void fn();
        },
        Math.max(0, remainingMs),
      ),
    );
  };
  armNextHop();
}

/** The time rule of a recurring schedule, in the zone it was created in. */
export function specOf(s: PriceSchedule): RecurringSpec {
  return {
    daysOfWeek: s.daysOfWeek || [],
    startTime: normalizeTime(s.startTime),
    endTime: normalizeTime(s.endTime),
    validFrom: s.validFrom,
    validUntil: s.validUntil,
    // Legacy rules (no stored zone) keep running on the server clock exactly
    // as they always did; new rules store the tenant's zone.
    timezone: s.timezone || serverTimeZone(),
  };
}

// --- Device price mutation - the single source of truth ----------------

/**
 * Applies a schedule to its devices and remembers, per device, what the price
 * was RIGHT NOW (apply time) so reverting restores the real price - not
 * whatever it happened to be when the schedule was created weeks ago.
 */
export async function applyDevicePrices(schedule: PriceSchedule) {
  // Already applied (snapshot exists) - never apply twice, or a percent
  // discount would compound and the "original" would be overwritten.
  if (schedule.appliedSnapshot != null) return;

  const branch = await Location.findByPk(schedule.locationId, {
    attributes: ["id", "vipDiscountPercent"],
  });
  const devices = await Device.findAll({
    where: {
      id: { [Op.in]: schedule.deviceIds },
      tenantId: schedule.tenantId,
    },
  });

  const snapshot: NonNullable<PriceSchedule["appliedSnapshot"]> = {};
  for (const device of devices) {
    const original = { price: device.price, vipPrice: device.vipPrice };
    const result = computeScheduledPrices(
      schedule,
      original,
      branch?.vipDiscountPercent,
    );
    const updates: Record<string, string> = {};
    if (result.price != null) updates.price = result.price;
    if (result.vipPrice != null) updates.vipPrice = result.vipPrice;
    if (Object.keys(updates).length === 0) continue;

    await device.update(updates);
    await invalidateReaderCache(device.deviceId);
    snapshot[device.id] = {
      price: original.price,
      vipPrice: original.vipPrice,
      appliedPrice: result.price,
      appliedVipPrice: result.vipPrice,
    };
  }
  await schedule.update({ appliedSnapshot: snapshot });
}

// Rows that were applied by the previous version have no apply-time snapshot;
// they are reverted exactly the way they always were.
async function legacyRevert(schedule: PriceSchedule) {
  const deviceIds = Object.keys(schedule.originalPrices || {});
  const devices = await Device.findAll({
    where: { id: { [Op.in]: deviceIds }, tenantId: schedule.tenantId },
  });
  for (const device of devices) {
    const original = schedule.originalPrices[device.id];
    if (!original) continue;
    const updates: Record<string, string> = {};
    if (schedule.newPrice != null) updates.price = original.price;
    if (schedule.newVipPrice != null && original.vipPrice != null) {
      updates.vipPrice = original.vipPrice;
    }
    if (Object.keys(updates).length > 0) {
      await device.update(updates);
      await invalidateReaderCache(device.deviceId);
    }
  }
}

/**
 * Restores the prices captured at apply time. A price is only put back if it
 * is still the price this schedule set: if someone edited the device by hand
 * while the schedule was live, their edit wins and is left alone.
 */
export async function revertDevicePrices(schedule: PriceSchedule) {
  const snapshot = schedule.appliedSnapshot;
  if (snapshot == null) {
    await legacyRevert(schedule);
    return;
  }
  const devices = await Device.findAll({
    where: {
      id: { [Op.in]: Object.keys(snapshot) },
      tenantId: schedule.tenantId,
    },
  });
  for (const device of devices) {
    const entry = snapshot[device.id];
    if (!entry) continue;
    const updates: Record<string, string | null> = {};
    if (
      entry.appliedPrice != null &&
      samePrice(device.price, entry.appliedPrice)
    ) {
      updates.price = entry.price;
    }
    if (
      entry.appliedVipPrice != null &&
      samePrice(device.vipPrice, entry.appliedVipPrice)
    ) {
      updates.vipPrice = entry.vipPrice;
    }
    if (Object.keys(updates).length > 0) {
      await device.update(updates);
      await invalidateReaderCache(device.deviceId);
    }
  }
  await schedule.update({ appliedSnapshot: null });
}

// --- Atomic claims -------------------------------------------------------
// The precise timers and the backup poll can both notice the same boundary.
// Flipping `currentlyActive` with a conditional UPDATE means exactly one of
// them wins, so a discount can never be applied (or reverted) twice.

async function claimActive(id: string, active: boolean): Promise<boolean> {
  const [affected] = await PriceSchedule.update(
    { currentlyActive: active },
    { where: { id, currentlyActive: !active } },
  );
  return affected > 0;
}

async function applyRecurring(id: string) {
  if (!(await claimActive(id, true))) return;
  try {
    const fresh = await PriceSchedule.findByPk(id);
    if (!fresh) return;
    await applyDevicePrices(fresh);
    await fresh.update({ status: "active" });
  } catch (err) {
    await PriceSchedule.update({ currentlyActive: false }, { where: { id } });
    throw err;
  }
}

async function revertRecurring(id: string) {
  if (!(await claimActive(id, false))) return;
  try {
    const fresh = await PriceSchedule.findByPk(id);
    if (!fresh) return;
    await revertDevicePrices(fresh);
  } catch (err) {
    // Prices were not restored - stay "active" so the next tick retries.
    await PriceSchedule.update({ currentlyActive: true }, { where: { id } });
    throw err;
  }
}

/** Used by cancel: puts prices back if this schedule currently has them applied. */
export async function revertScheduleIfActive(id: string) {
  if (!(await claimActive(id, false))) return;
  try {
    const fresh = await PriceSchedule.findByPk(id);
    if (fresh) await revertDevicePrices(fresh);
  } catch (err) {
    await PriceSchedule.update({ currentlyActive: true }, { where: { id } });
    throw err;
  }
}

// --- One-off ----------------------------------------------------------------

async function applyOneOff(id: string) {
  const claimed = await PriceSchedule.findByPk(id);
  if (!claimed || claimed.status !== "pending") return;
  const [won] = await PriceSchedule.update(
    {
      status: claimed.revertAt ? "active" : "applied",
      currentlyActive: true,
    },
    { where: { id, status: "pending" } },
  );
  if (won === 0) return;
  try {
    const fresh = await PriceSchedule.findByPk(id);
    if (fresh) await applyDevicePrices(fresh);
  } catch (err) {
    await PriceSchedule.update(
      { status: "pending", currentlyActive: false },
      { where: { id } },
    );
    throw err;
  }
}

async function revertOneOff(id: string) {
  const [won] = await PriceSchedule.update(
    { status: "reverted", currentlyActive: false },
    { where: { id, status: "active" } },
  );
  if (won === 0) return;
  try {
    const fresh = await PriceSchedule.findByPk(id);
    if (fresh) await revertDevicePrices(fresh);
  } catch (err) {
    await PriceSchedule.update(
      { status: "active", currentlyActive: true },
      { where: { id } },
    );
    throw err;
  }
}

export function armOneOff(schedule: PriceSchedule) {
  clearTimers(schedule.id);

  if (schedule.status === "pending" && schedule.effectiveAt) {
    scheduleAt(schedule.id, schedule.effectiveAt, async () => {
      try {
        await applyOneOff(schedule.id);
        const fresh = await PriceSchedule.findByPk(schedule.id);
        if (fresh?.status === "active" && fresh.revertAt) {
          armRevertOnly(fresh.id, fresh.revertAt);
        } else {
          clearTimers(schedule.id);
        }
      } catch (err) {
        console.error(
          `[priceScheduleTimers] one-off apply failed for ${schedule.id}:`,
          err,
        );
      }
    });
  } else if (schedule.status === "active" && schedule.revertAt) {
    armRevertOnly(schedule.id, schedule.revertAt);
  }
}

function armRevertOnly(scheduleId: string, revertAt: Date) {
  scheduleAt(scheduleId, revertAt, async () => {
    try {
      await revertOneOff(scheduleId);
    } catch (err) {
      console.error(
        `[priceScheduleTimers] one-off revert failed for ${scheduleId}:`,
        err,
      );
    } finally {
      clearTimers(scheduleId);
    }
  });
}

// --- Recurring ------------------------------------------------------------

async function finishRecurring(id: string) {
  await PriceSchedule.update(
    { status: "reverted", currentlyActive: false },
    { where: { id, status: { [Op.notIn]: ["cancelled", "reverted"] } } },
  );
  clearTimers(id);
}

/**
 * Brings a recurring rule in line with what should be true right now:
 * inside a window -> applied, outside -> reverted, past its end date -> done.
 * Used when a rule is created, when the server restarts and by the backup poll.
 */
export async function syncRecurringNow(id: string, now: Date = new Date()) {
  const s = await PriceSchedule.findByPk(id);
  if (!s || s.ruleType !== "recurring") return;
  if (["cancelled", "reverted"].includes(s.status)) return;

  const spec = specOf(s);
  const inside = isInsideWindow(spec, now);
  if (inside && !s.currentlyActive) {
    await applyRecurring(id);
  } else if (!inside && s.currentlyActive) {
    await revertRecurring(id);
  }

  // A rule with an end date finishes once its last window is over.
  if (!inside && s.validUntil && !nextBoundary(spec, now)) {
    await finishRecurring(id);
  }
}

async function armNextRecurringBoundary(scheduleId: string) {
  const schedule = await PriceSchedule.findByPk(scheduleId);
  if (!schedule || schedule.ruleType !== "recurring") return;
  if (["cancelled", "reverted"].includes(schedule.status)) return;

  const next = nextBoundary(specOf(schedule), new Date());
  if (!next) {
    if (schedule.validUntil) await finishRecurring(scheduleId);
    return;
  }

  scheduleAt(scheduleId, next.at, async () => {
    try {
      if (next.action === "apply") await applyRecurring(scheduleId);
      else await revertRecurring(scheduleId);
    } catch (err) {
      console.error(
        `[priceScheduleTimers] recurring tick failed for ${scheduleId}:`,
        err,
      );
    } finally {
      // Always arm the following boundary - a recurring rule keeps ticking
      // until it is cancelled or passes its end date.
      void armNextRecurringBoundary(scheduleId);
    }
  });
}

export async function armRecurring(scheduleId: string) {
  clearTimers(scheduleId);
  const schedule = await PriceSchedule.findByPk(scheduleId);
  if (!schedule || ["cancelled", "reverted"].includes(schedule.status)) return;
  await syncRecurringNow(scheduleId);
  await armNextRecurringBoundary(scheduleId);
}

export function disarm(scheduleId: string) {
  clearTimers(scheduleId);
}

// --- Backup poll (safety net; scheduler.ts calls it on a slow cadence) ------

export async function runBackupPoll(now: Date = new Date()) {
  const toApply = await PriceSchedule.findAll({
    where: {
      ruleType: "one_off",
      status: "pending",
      effectiveAt: { [Op.lte]: now },
    },
  });
  for (const s of toApply) await applyOneOff(s.id);

  const toRevert = await PriceSchedule.findAll({
    where: {
      ruleType: "one_off",
      status: "active",
      revertAt: { [Op.lte]: now, [Op.ne]: null as any },
    },
  });
  for (const s of toRevert) await revertOneOff(s.id);

  const recurring = await PriceSchedule.findAll({
    where: {
      ruleType: "recurring",
      status: { [Op.notIn]: ["cancelled", "reverted"] },
    },
  });
  for (const s of recurring) await syncRecurringNow(s.id, now);
}

// --- Startup re-arm (crash/restart recovery) --------------------------------

export async function rearmAllActive() {
  const oneOffs = await PriceSchedule.findAll({
    where: {
      ruleType: "one_off",
      status: { [Op.in]: ["pending", "active"] },
    },
  });
  for (const schedule of oneOffs) armOneOff(schedule);

  const recurring = await PriceSchedule.findAll({
    where: {
      ruleType: "recurring",
      status: { [Op.notIn]: ["cancelled", "reverted"] },
    },
  });
  for (const schedule of recurring) await armRecurring(schedule.id);

  console.log(
    `[priceScheduleTimers] re-armed ${oneOffs.length} one-off + ${recurring.length} recurring schedule(s) on startup`,
  );
}
