// // // src/cron/priceScheduleTimers.ts
// // //
// // // NEW (Phase 1 - Instant Scheduler). This is the "alarm clock" that
// // // replaces polling as the PRIMARY way price schedules fire. Instead
// // // of waiting for the next once-a-minute cron tick to notice "oh, it's
// // // 5pm now", a precise setTimeout is armed for the EXACT moment a
// // // schedule needs to act - apply, revert, or (for recurring rules) the
// // // next start/end boundary - so execution happens at that second, not
// // // up to a minute (or more, under load) later.
// // //
// // // priceSchedule.service.ts's old runDueSchedules() poll still exists
// // // (now on a slower, safety-net-only cadence from scheduler.ts) purely
// // // to catch the rare case a timer never got (re-)armed - e.g. a bug, or
// // // a gap between a crash and the next deploy. In normal operation this
// // // file is the only thing that actually fires a schedule.
// // //
// // // Deliberately ONE-DIRECTIONAL: this file does not import
// // // priceSchedule.service.ts. applyDevicePrices/revertDevicePrices live
// // // HERE and service.ts imports them from here (for both its precise
// // // create/cancel hooks and its backup poll), not the other way round -
// // // that keeps there from ever being an import cycle between the two.
// // import { Op } from "sequelize";
// // import PriceSchedule from "../db/models/priceSchedule";
// // import Device from "../db/models/device";

// // // Node's setTimeout silently overflows (fires almost immediately)
// // // past roughly 24.8 days (2^31-1 ms). A schedule set further out than
// // // that - a VIP price change planned months ahead, say - would
// // // otherwise fire WAY too early. Anything longer gets re-armed in
// // // chunks of this size until the real target time is within reach.
// // const MAX_TIMEOUT_MS = 2_000_000_000; // ~23.1 days, safely under the overflow point

// // // One entry per schedule id, holding every live timer handle
// // // currently armed for it (a one-off can have both an "apply" and a
// // // "revert" timer alive at once; a recurring rule always has exactly
// // // one - the next boundary). Kept so cancelSchedule() can kill
// // // everything pending for a schedule in one call.
// // const armedTimers = new Map<string, NodeJS.Timeout[]>();

// // function registerTimer(scheduleId: string, timer: NodeJS.Timeout) {
// //   const existing = armedTimers.get(scheduleId) ?? [];
// //   existing.push(timer);
// //   armedTimers.set(scheduleId, existing);
// // }

// // // Cancels every pending timer for a schedule (used by disarm() below,
// // // and internally before re-arming so we never end up with two
// // // competing timers for the same schedule).
// // function clearTimers(scheduleId: string) {
// //   const existing = armedTimers.get(scheduleId);
// //   if (existing) {
// //     for (const t of existing) clearTimeout(t);
// //     armedTimers.delete(scheduleId);
// //   }
// // }

// // // Arms a precise timer for `when`, chaining through MAX_TIMEOUT_MS-
// // // sized hops if it's further out than setTimeout can handle in one
// // // go. `when` in the past (server was down when it should have fired)
// // // fires on the very next event-loop tick - that's the "catch up
// // // instantly on restart" behaviour, not a separate code path.
// // function scheduleAt(
// //   scheduleId: string,
// //   when: Date,
// //   fn: () => void | Promise<void>,
// // ) {
// //   const armNextHop = () => {
// //     const remainingMs = when.getTime() - Date.now();
// //     if (remainingMs > MAX_TIMEOUT_MS) {
// //       registerTimer(scheduleId, setTimeout(armNextHop, MAX_TIMEOUT_MS));
// //       return;
// //     }
// //     registerTimer(
// //       scheduleId,
// //       setTimeout(
// //         () => {
// //           void fn();
// //         },
// //         Math.max(0, remainingMs),
// //       ),
// //     );
// //   };
// //   armNextHop();
// // }

// // // --- Device price mutation - the single source of truth for both --
// // // --- the instant timers below AND the backup poll in the service. --

// // export async function applyDevicePrices(schedule: PriceSchedule) {
// //   const devices = await Device.findAll({
// //     where: {
// //       id: { [Op.in]: schedule.deviceIds },
// //       tenantId: schedule.tenantId,
// //     },
// //   });
// //   for (const device of devices) {
// //     const updates: Record<string, string> = {};
// //     if (schedule.newPrice != null) updates.price = schedule.newPrice;
// //     // Only ever write a VIP price onto a device that already HAS one
// //     // configured - a device with no VIP tier never gets one just
// //     // because it was swept into a multi-device VIP schedule.
// //     if (schedule.newVipPrice != null && device.vipPrice != null) {
// //       updates.vipPrice = schedule.newVipPrice;
// //     }
// //     if (Object.keys(updates).length > 0) {
// //       await device.update(updates);
// //     }
// //   }
// // }

// // export async function revertDevicePrices(schedule: PriceSchedule) {
// //   // Each device reverts to ITS OWN original price (and, now, its own
// //   // original VIP price) - a multi-device schedule can span devices
// //   // that started at different values for either.
// //   for (const [deviceId, original] of Object.entries(schedule.originalPrices)) {
// //     const updates: Record<string, string> = {};
// //     if (schedule.newPrice != null) updates.price = original.price;
// //     if (schedule.newVipPrice != null && original.vipPrice != null) {
// //       updates.vipPrice = original.vipPrice;
// //     }
// //     if (Object.keys(updates).length > 0) {
// //       await Device.update(updates, {
// //         where: { id: deviceId, tenantId: schedule.tenantId },
// //       });
// //     }
// //   }
// // }

// // // --- One-off: a precise alarm for effectiveAt, and (if present) --
// // // --- another for revertAt. ---------------------------------------

// // export function armOneOff(schedule: PriceSchedule) {
// //   clearTimers(schedule.id);

// //   if (schedule.status === "pending" && schedule.effectiveAt) {
// //     scheduleAt(schedule.id, schedule.effectiveAt, async () => {
// //       try {
// //         // Re-fetch rather than trust the closed-over instance - it
// //         // may have been cancelled (or already caught by the backup
// //         // poll) in the time between arming and firing.
// //         const fresh = await PriceSchedule.findByPk(schedule.id);
// //         if (!fresh || fresh.status !== "pending") return;

// //         await applyDevicePrices(fresh);
// //         await fresh.update({
// //           status: fresh.revertAt ? "active" : "applied",
// //           currentlyActive: true,
// //         });

// //         if (fresh.revertAt) {
// //           armRevertOnly(fresh.id, fresh.revertAt);
// //         } else {
// //           clearTimers(schedule.id);
// //         }
// //       } catch (err) {
// //         console.error(
// //           `[priceScheduleTimers] one-off apply failed for ${schedule.id}:`,
// //           err,
// //         );
// //       }
// //     });
// //   } else if (schedule.status === "active" && schedule.revertAt) {
// //     // Already applied (e.g. re-armed on server restart) - only the
// //     // revert is still outstanding.
// //     armRevertOnly(schedule.id, schedule.revertAt);
// //   }
// // }

// // function armRevertOnly(scheduleId: string, revertAt: Date) {
// //   scheduleAt(scheduleId, revertAt, async () => {
// //     try {
// //       const fresh = await PriceSchedule.findByPk(scheduleId);
// //       if (!fresh || fresh.status !== "active" || !fresh.currentlyActive) {
// //         return;
// //       }
// //       await revertDevicePrices(fresh);
// //       await fresh.update({ status: "reverted", currentlyActive: false });
// //     } catch (err) {
// //       console.error(
// //         `[priceScheduleTimers] one-off revert failed for ${scheduleId}:`,
// //         err,
// //       );
// //     } finally {
// //       clearTimers(scheduleId);
// //     }
// //   });
// // }

// // // --- Recurring: arm the NEXT start/end boundary exactly, and always
// // // --- re-arm again immediately after it fires - so a recurring rule
// // // --- keeps ticking at second-level precision forever, until
// // // --- cancelled. -----------------------------------------------------

// // // JS Date.getDay(): 0=Sun..6=Sat. The schedule's own daysOfWeek uses
// // // 0=Mon..6=Sun (matching the frontend's DAYS constant), so this
// // // converts rather than assuming they already line up - same
// // // conversion the old poll-based runRecurringSchedules used.
// // function toScheduleDayIndex(jsDay: number): number {
// //   return jsDay === 0 ? 6 : jsDay - 1;
// // }

// // function computeNextBoundary(
// //   schedule: PriceSchedule,
// //   from: Date,
// // ): { at: Date; action: "apply" | "revert" } | null {
// //   const days = schedule.daysOfWeek || [];
// //   if (days.length === 0 || !schedule.startTime || !schedule.endTime) {
// //     return null;
// //   }
// //   const [startH, startM] = schedule.startTime.split(":").map(Number);
// //   const [endH, endM] = schedule.endTime.split(":").map(Number);

// //   // Scan today plus the next 7 days - guarantees we find the next
// //   // valid occurrence even for a rule that only runs one day a week.
// //   for (let offset = 0; offset <= 7; offset++) {
// //     const day = new Date(from);
// //     day.setDate(day.getDate() + offset);
// //     if (!days.includes(toScheduleDayIndex(day.getDay()))) continue;

// //     const startAt = new Date(day);
// //     startAt.setHours(startH, startM, 0, 0);
// //     const endAt = new Date(day);
// //     endAt.setHours(endH, endM, 0, 0);

// //     if (startAt.getTime() > from.getTime()) {
// //       return { at: startAt, action: "apply" };
// //     }
// //     if (endAt.getTime() > from.getTime()) {
// //       return { at: endAt, action: "revert" };
// //     }
// //   }
// //   return null;
// // }

// // // Catches a recurring rule up to what should be true RIGHT NOW - e.g.
// // // it's created (or the server restarts) at 5:30pm, inside an already-
// // // open 5-8pm window, so the discount should already be live rather
// // // than waiting for tomorrow's 5pm boundary.
// // async function catchUpRecurringNow(schedule: PriceSchedule) {
// //   const now = new Date();
// //   const days = schedule.daysOfWeek || [];
// //   let shouldBeActive = false;
// //   if (
// //     days.includes(toScheduleDayIndex(now.getDay())) &&
// //     schedule.startTime &&
// //     schedule.endTime
// //   ) {
// //     const [startH, startM] = schedule.startTime.split(":").map(Number);
// //     const [endH, endM] = schedule.endTime.split(":").map(Number);
// //     const nowMinutes = now.getHours() * 60 + now.getMinutes();
// //     shouldBeActive =
// //       nowMinutes >= startH * 60 + startM && nowMinutes < endH * 60 + endM;
// //   }

// //   if (shouldBeActive && !schedule.currentlyActive) {
// //     await applyDevicePrices(schedule);
// //     await schedule.update({ status: "active", currentlyActive: true });
// //   } else if (!shouldBeActive && schedule.currentlyActive) {
// //     await revertDevicePrices(schedule);
// //     await schedule.update({ status: "active", currentlyActive: false });
// //   }
// // }

// // async function armNextRecurringBoundary(scheduleId: string) {
// //   const schedule = await PriceSchedule.findByPk(scheduleId);
// //   if (!schedule || schedule.ruleType !== "recurring") return;
// //   if (schedule.status === "cancelled") return;

// //   const next = computeNextBoundary(schedule, new Date());
// //   if (!next) return; // no days/times configured yet - nothing to arm

// //   scheduleAt(scheduleId, next.at, async () => {
// //     try {
// //       const fresh = await PriceSchedule.findByPk(scheduleId);
// //       if (fresh && fresh.status !== "cancelled") {
// //         if (next.action === "apply" && !fresh.currentlyActive) {
// //           await applyDevicePrices(fresh);
// //           await fresh.update({ status: "active", currentlyActive: true });
// //         } else if (next.action === "revert" && fresh.currentlyActive) {
// //           await revertDevicePrices(fresh);
// //           await fresh.update({ status: "active", currentlyActive: false });
// //         }
// //       }
// //     } catch (err) {
// //       console.error(
// //         `[priceScheduleTimers] recurring tick failed for ${scheduleId}:`,
// //         err,
// //       );
// //     } finally {
// //       // Re-arm for the NEXT boundary no matter what just happened -
// //       // a recurring rule has to keep ticking forever until someone
// //       // explicitly cancels it.
// //       void armNextRecurringBoundary(scheduleId);
// //     }
// //   });
// // }

// // export async function armRecurring(scheduleId: string) {
// //   clearTimers(scheduleId);
// //   const schedule = await PriceSchedule.findByPk(scheduleId);
// //   if (!schedule || schedule.status === "cancelled") return;
// //   await catchUpRecurringNow(schedule);
// //   await armNextRecurringBoundary(scheduleId);
// // }

// // // --- Cancel support ---------------------------------------------------

// // export function disarm(scheduleId: string) {
// //   clearTimers(scheduleId);
// // }

// // // --- Startup re-arm (crash/restart recovery) --------------------------
// // //
// // // Called once from scheduler.ts's startScheduler(). In-memory timers
// // // don't survive a process restart, so every schedule that still has
// // // work left to do gets a fresh, precise timer armed again here -
// // // anything that was actually due while the server was down fires
// // // within moments of this running, not up to a backup-tick's worth of
// // // extra delay.
// // export async function rearmAllActive() {
// //   const oneOffs = await PriceSchedule.findAll({
// //     where: {
// //       ruleType: "one_off",
// //       status: { [Op.in]: ["pending", "active"] },
// //     },
// //   });
// //   for (const schedule of oneOffs) armOneOff(schedule);

// //   const recurring = await PriceSchedule.findAll({
// //     where: { ruleType: "recurring", status: { [Op.ne]: "cancelled" } },
// //   });
// //   for (const schedule of recurring) await armRecurring(schedule.id);

// //   console.log(
// //     `[priceScheduleTimers] re-armed ${oneOffs.length} one-off + ${recurring.length} recurring schedule(s) on startup`,
// //   );
// // }

// // src/cron/priceScheduleTimers.ts
// //
// // NEW (Phase 1 - Instant Scheduler). This is the "alarm clock" that
// // replaces polling as the PRIMARY way price schedules fire. Instead
// // of waiting for the next once-a-minute cron tick to notice "oh, it's
// // 5pm now", a precise setTimeout is armed for the EXACT moment a
// // schedule needs to act - apply, revert, or (for recurring rules) the
// // next start/end boundary - so execution happens at that second, not
// // up to a minute (or more, under load) later.
// //
// // priceSchedule.service.ts's old runDueSchedules() poll still exists
// // (now on a slower, safety-net-only cadence from scheduler.ts) purely
// // to catch the rare case a timer never got (re-)armed - e.g. a bug, or
// // a gap between a crash and the next deploy. In normal operation this
// // file is the only thing that actually fires a schedule.
// //
// // Deliberately ONE-DIRECTIONAL: this file does not import
// // priceSchedule.service.ts. applyDevicePrices/revertDevicePrices live
// // HERE and service.ts imports them from here (for both its precise
// // create/cancel hooks and its backup poll), not the other way round -
// // that keeps there from ever being an import cycle between the two.
// import { Op } from "sequelize";
// import PriceSchedule from "../db/models/priceSchedule";
// import Device from "../db/models/device";
// import redis from "../config/redis";

// // FIXED (Phase 1 bug - delayed revert/apply) - device.service.ts's
// // updateDevice() already does this exact redis.del() after any manual
// // price edit, with this exact comment: without it, a price change
// // "could take up to 2 minutes (the cache TTL) to actually reach the
// // physical reader, instead of its very next poll" - because
// // verifyDeviceSign.middleware.ts caches every device row in Redis for
// // DEVICE_CACHE_TTL_SECONDS (120s) and serves straight from that cache
// // on every single reader-gateway call (GET_BPARAM, CARD_SWIPE, etc.).
// // applyDevicePrices/revertDevicePrices below call Device.update(...)
// // directly and were never invalidating that same cache - so a
// // schedule firing, OR a cancel reverting mid-flight, changed the DB
// // instantly but the physical reader kept answering from its stale
// // cached price for up to 2 minutes, which is exactly the "revert
// // bahut time leta hai" delay being reported. Same fix, same cache
// // key, just applied here too.
// function invalidateReaderCache(deviceId: string | null) {
//   // device.deviceId (the reader's own vendor ID, as opposed to its
//   // internal DB id) is nullable on the model - nothing to invalidate
//   // for a device that was created without one yet.
//   if (!deviceId) return Promise.resolve();
//   return redis.del(`reader:device:${deviceId}`).catch(() => {
//     // Redis unreachable - never let a cache-invalidation failure
//     // block a price change that already succeeded in the DB.
//   });
// }

// // Node's setTimeout silently overflows (fires almost immediately)
// // past roughly 24.8 days (2^31-1 ms). A schedule set further out than
// // that - a VIP price change planned months ahead, say - would
// // otherwise fire WAY too early. Anything longer gets re-armed in
// // chunks of this size until the real target time is within reach.
// const MAX_TIMEOUT_MS = 2_000_000_000; // ~23.1 days, safely under the overflow point

// // One entry per schedule id, holding every live timer handle
// // currently armed for it (a one-off can have both an "apply" and a
// // "revert" timer alive at once; a recurring rule always has exactly
// // one - the next boundary). Kept so cancelSchedule() can kill
// // everything pending for a schedule in one call.
// const armedTimers = new Map<string, NodeJS.Timeout[]>();

// function registerTimer(scheduleId: string, timer: NodeJS.Timeout) {
//   const existing = armedTimers.get(scheduleId) ?? [];
//   existing.push(timer);
//   armedTimers.set(scheduleId, existing);
// }

// // Cancels every pending timer for a schedule (used by disarm() below,
// // and internally before re-arming so we never end up with two
// // competing timers for the same schedule).
// function clearTimers(scheduleId: string) {
//   const existing = armedTimers.get(scheduleId);
//   if (existing) {
//     for (const t of existing) clearTimeout(t);
//     armedTimers.delete(scheduleId);
//   }
// }

// // Arms a precise timer for `when`, chaining through MAX_TIMEOUT_MS-
// // sized hops if it's further out than setTimeout can handle in one
// // go. `when` in the past (server was down when it should have fired)
// // fires on the very next event-loop tick - that's the "catch up
// // instantly on restart" behaviour, not a separate code path.
// function scheduleAt(
//   scheduleId: string,
//   when: Date,
//   fn: () => void | Promise<void>,
// ) {
//   const armNextHop = () => {
//     const remainingMs = when.getTime() - Date.now();
//     if (remainingMs > MAX_TIMEOUT_MS) {
//       registerTimer(scheduleId, setTimeout(armNextHop, MAX_TIMEOUT_MS));
//       return;
//     }
//     registerTimer(
//       scheduleId,
//       setTimeout(
//         () => {
//           void fn();
//         },
//         Math.max(0, remainingMs),
//       ),
//     );
//   };
//   armNextHop();
// }

// // --- Device price mutation - the single source of truth for both --
// // --- the instant timers below AND the backup poll in the service. --

// export async function applyDevicePrices(schedule: PriceSchedule) {
//   const devices = await Device.findAll({
//     where: {
//       id: { [Op.in]: schedule.deviceIds },
//       tenantId: schedule.tenantId,
//     },
//   });
//   for (const device of devices) {
//     const updates: Record<string, string> = {};
//     if (schedule.newPrice != null) updates.price = schedule.newPrice;
//     // Only ever write a VIP price onto a device that already HAS one
//     // configured - a device with no VIP tier never gets one just
//     // because it was swept into a multi-device VIP schedule.
//     if (schedule.newVipPrice != null && device.vipPrice != null) {
//       updates.vipPrice = schedule.newVipPrice;
//     }
//     if (Object.keys(updates).length > 0) {
//       await device.update(updates);
//       // FIXED - see invalidateReaderCache above. Without this, the
//       // physical reader kept serving the OLD price for up to 2
//       // minutes after a schedule applied the new one.
//       await invalidateReaderCache(device.deviceId);
//     }
//   }
// }

// export async function revertDevicePrices(schedule: PriceSchedule) {
//   // FIXED - was Device.update(...) straight off the deviceId key,
//   // which never loads the actual row, so there was nothing to read
//   // device.deviceId (the reader's own ID, the redis cache key) from
//   // to invalidate its cache afterwards. Now fetches the real rows
//   // first, same pattern as applyDevicePrices above, specifically so
//   // each one's cache can be cleared right after its update.
//   const deviceIds = Object.keys(schedule.originalPrices);
//   const devices = await Device.findAll({
//     where: { id: { [Op.in]: deviceIds }, tenantId: schedule.tenantId },
//   });

//   // Each device reverts to ITS OWN original price (and, now, its own
//   // original VIP price) - a multi-device schedule can span devices
//   // that started at different values for either.
//   for (const device of devices) {
//     const original = schedule.originalPrices[device.id];
//     if (!original) continue;
//     const updates: Record<string, string> = {};
//     if (schedule.newPrice != null) updates.price = original.price;
//     if (schedule.newVipPrice != null && original.vipPrice != null) {
//       updates.vipPrice = original.vipPrice;
//     }
//     if (Object.keys(updates).length > 0) {
//       await device.update(updates);
//       // FIXED - see invalidateReaderCache above. This is the actual
//       // bug being reported: cancelling (or a normal end-of-window
//       // revert) updated the DB instantly, but the reader kept
//       // charging the OLD (schedule) price for up to 2 minutes because
//       // nothing told its cached copy to drop.
//       await invalidateReaderCache(device.deviceId);
//     }
//   }
// }

// // --- One-off: a precise alarm for effectiveAt, and (if present) --
// // --- another for revertAt. ---------------------------------------

// export function armOneOff(schedule: PriceSchedule) {
//   clearTimers(schedule.id);

//   if (schedule.status === "pending" && schedule.effectiveAt) {
//     scheduleAt(schedule.id, schedule.effectiveAt, async () => {
//       try {
//         // Re-fetch rather than trust the closed-over instance - it
//         // may have been cancelled (or already caught by the backup
//         // poll) in the time between arming and firing.
//         const fresh = await PriceSchedule.findByPk(schedule.id);
//         if (!fresh || fresh.status !== "pending") return;

//         await applyDevicePrices(fresh);
//         await fresh.update({
//           status: fresh.revertAt ? "active" : "applied",
//           currentlyActive: true,
//         });

//         if (fresh.revertAt) {
//           armRevertOnly(fresh.id, fresh.revertAt);
//         } else {
//           clearTimers(schedule.id);
//         }
//       } catch (err) {
//         console.error(
//           `[priceScheduleTimers] one-off apply failed for ${schedule.id}:`,
//           err,
//         );
//       }
//     });
//   } else if (schedule.status === "active" && schedule.revertAt) {
//     // Already applied (e.g. re-armed on server restart) - only the
//     // revert is still outstanding.
//     armRevertOnly(schedule.id, schedule.revertAt);
//   }
// }

// function armRevertOnly(scheduleId: string, revertAt: Date) {
//   scheduleAt(scheduleId, revertAt, async () => {
//     try {
//       const fresh = await PriceSchedule.findByPk(scheduleId);
//       if (!fresh || fresh.status !== "active" || !fresh.currentlyActive) {
//         return;
//       }
//       await revertDevicePrices(fresh);
//       await fresh.update({ status: "reverted", currentlyActive: false });
//     } catch (err) {
//       console.error(
//         `[priceScheduleTimers] one-off revert failed for ${scheduleId}:`,
//         err,
//       );
//     } finally {
//       clearTimers(scheduleId);
//     }
//   });
// }

// // --- Recurring: arm the NEXT start/end boundary exactly, and always
// // --- re-arm again immediately after it fires - so a recurring rule
// // --- keeps ticking at second-level precision forever, until
// // --- cancelled. -----------------------------------------------------

// // JS Date.getDay(): 0=Sun..6=Sat. The schedule's own daysOfWeek uses
// // 0=Mon..6=Sun (matching the frontend's DAYS constant), so this
// // converts rather than assuming they already line up - same
// // conversion the old poll-based runRecurringSchedules used.
// function toScheduleDayIndex(jsDay: number): number {
//   return jsDay === 0 ? 6 : jsDay - 1;
// }

// function computeNextBoundary(
//   schedule: PriceSchedule,
//   from: Date,
// ): { at: Date; action: "apply" | "revert" } | null {
//   const days = schedule.daysOfWeek || [];
//   if (days.length === 0 || !schedule.startTime || !schedule.endTime) {
//     return null;
//   }
//   const [startH, startM] = schedule.startTime.split(":").map(Number);
//   const [endH, endM] = schedule.endTime.split(":").map(Number);

//   // Scan today plus the next 7 days - guarantees we find the next
//   // valid occurrence even for a rule that only runs one day a week.
//   for (let offset = 0; offset <= 7; offset++) {
//     const day = new Date(from);
//     day.setDate(day.getDate() + offset);
//     if (!days.includes(toScheduleDayIndex(day.getDay()))) continue;

//     const startAt = new Date(day);
//     startAt.setHours(startH, startM, 0, 0);
//     const endAt = new Date(day);
//     endAt.setHours(endH, endM, 0, 0);

//     if (startAt.getTime() > from.getTime()) {
//       return { at: startAt, action: "apply" };
//     }
//     if (endAt.getTime() > from.getTime()) {
//       return { at: endAt, action: "revert" };
//     }
//   }
//   return null;
// }

// // Catches a recurring rule up to what should be true RIGHT NOW - e.g.
// // it's created (or the server restarts) at 5:30pm, inside an already-
// // open 5-8pm window, so the discount should already be live rather
// // than waiting for tomorrow's 5pm boundary.
// async function catchUpRecurringNow(schedule: PriceSchedule) {
//   const now = new Date();
//   const days = schedule.daysOfWeek || [];
//   let shouldBeActive = false;
//   if (
//     days.includes(toScheduleDayIndex(now.getDay())) &&
//     schedule.startTime &&
//     schedule.endTime
//   ) {
//     const [startH, startM] = schedule.startTime.split(":").map(Number);
//     const [endH, endM] = schedule.endTime.split(":").map(Number);
//     const nowMinutes = now.getHours() * 60 + now.getMinutes();
//     shouldBeActive =
//       nowMinutes >= startH * 60 + startM && nowMinutes < endH * 60 + endM;
//   }

//   if (shouldBeActive && !schedule.currentlyActive) {
//     await applyDevicePrices(schedule);
//     await schedule.update({ status: "active", currentlyActive: true });
//   } else if (!shouldBeActive && schedule.currentlyActive) {
//     await revertDevicePrices(schedule);
//     await schedule.update({ status: "active", currentlyActive: false });
//   }
// }

// async function armNextRecurringBoundary(scheduleId: string) {
//   const schedule = await PriceSchedule.findByPk(scheduleId);
//   if (!schedule || schedule.ruleType !== "recurring") return;
//   if (schedule.status === "cancelled") return;

//   const next = computeNextBoundary(schedule, new Date());
//   if (!next) return; // no days/times configured yet - nothing to arm

//   scheduleAt(scheduleId, next.at, async () => {
//     try {
//       const fresh = await PriceSchedule.findByPk(scheduleId);
//       if (fresh && fresh.status !== "cancelled") {
//         if (next.action === "apply" && !fresh.currentlyActive) {
//           await applyDevicePrices(fresh);
//           await fresh.update({ status: "active", currentlyActive: true });
//         } else if (next.action === "revert" && fresh.currentlyActive) {
//           await revertDevicePrices(fresh);
//           await fresh.update({ status: "active", currentlyActive: false });
//         }
//       }
//     } catch (err) {
//       console.error(
//         `[priceScheduleTimers] recurring tick failed for ${scheduleId}:`,
//         err,
//       );
//     } finally {
//       // Re-arm for the NEXT boundary no matter what just happened -
//       // a recurring rule has to keep ticking forever until someone
//       // explicitly cancels it.
//       void armNextRecurringBoundary(scheduleId);
//     }
//   });
// }

// export async function armRecurring(scheduleId: string) {
//   clearTimers(scheduleId);
//   const schedule = await PriceSchedule.findByPk(scheduleId);
//   if (!schedule || schedule.status === "cancelled") return;
//   await catchUpRecurringNow(schedule);
//   await armNextRecurringBoundary(scheduleId);
// }

// // --- Cancel support ---------------------------------------------------

// export function disarm(scheduleId: string) {
//   clearTimers(scheduleId);
// }

// // --- Startup re-arm (crash/restart recovery) --------------------------
// //
// // Called once from scheduler.ts's startScheduler(). In-memory timers
// // don't survive a process restart, so every schedule that still has
// // work left to do gets a fresh, precise timer armed again here -
// // anything that was actually due while the server was down fires
// // within moments of this running, not up to a backup-tick's worth of
// // extra delay.
// export async function rearmAllActive() {
//   const oneOffs = await PriceSchedule.findAll({
//     where: {
//       ruleType: "one_off",
//       status: { [Op.in]: ["pending", "active"] },
//     },
//   });
//   for (const schedule of oneOffs) armOneOff(schedule);

//   const recurring = await PriceSchedule.findAll({
//     where: { ruleType: "recurring", status: { [Op.ne]: "cancelled" } },
//   });
//   for (const schedule of recurring) await armRecurring(schedule.id);

//   console.log(
//     `[priceScheduleTimers] re-armed ${oneOffs.length} one-off + ${recurring.length} recurring schedule(s) on startup`,
//   );
// }

// // src/cron/priceScheduleTimers.ts
// //
// // NEW (Phase 1 - Instant Scheduler). This is the "alarm clock" that
// // replaces polling as the PRIMARY way price schedules fire. Instead
// // of waiting for the next once-a-minute cron tick to notice "oh, it's
// // 5pm now", a precise setTimeout is armed for the EXACT moment a
// // schedule needs to act - apply, revert, or (for recurring rules) the
// // next start/end boundary - so execution happens at that second, not
// // up to a minute (or more, under load) later.
// //
// // priceSchedule.service.ts's old runDueSchedules() poll still exists
// // (now on a slower, safety-net-only cadence from scheduler.ts) purely
// // to catch the rare case a timer never got (re-)armed - e.g. a bug, or
// // a gap between a crash and the next deploy. In normal operation this
// // file is the only thing that actually fires a schedule.
// //
// // Deliberately ONE-DIRECTIONAL: this file does not import
// // priceSchedule.service.ts. applyDevicePrices/revertDevicePrices live
// // HERE and service.ts imports them from here (for both its precise
// // create/cancel hooks and its backup poll), not the other way round -
// // that keeps there from ever being an import cycle between the two.
// import { Op } from "sequelize";
// import PriceSchedule from "../db/models/priceSchedule";
// import Device from "../db/models/device";

// // Node's setTimeout silently overflows (fires almost immediately)
// // past roughly 24.8 days (2^31-1 ms). A schedule set further out than
// // that - a VIP price change planned months ahead, say - would
// // otherwise fire WAY too early. Anything longer gets re-armed in
// // chunks of this size until the real target time is within reach.
// const MAX_TIMEOUT_MS = 2_000_000_000; // ~23.1 days, safely under the overflow point

// // One entry per schedule id, holding every live timer handle
// // currently armed for it (a one-off can have both an "apply" and a
// // "revert" timer alive at once; a recurring rule always has exactly
// // one - the next boundary). Kept so cancelSchedule() can kill
// // everything pending for a schedule in one call.
// const armedTimers = new Map<string, NodeJS.Timeout[]>();

// function registerTimer(scheduleId: string, timer: NodeJS.Timeout) {
//   const existing = armedTimers.get(scheduleId) ?? [];
//   existing.push(timer);
//   armedTimers.set(scheduleId, existing);
// }

// // Cancels every pending timer for a schedule (used by disarm() below,
// // and internally before re-arming so we never end up with two
// // competing timers for the same schedule).
// function clearTimers(scheduleId: string) {
//   const existing = armedTimers.get(scheduleId);
//   if (existing) {
//     for (const t of existing) clearTimeout(t);
//     armedTimers.delete(scheduleId);
//   }
// }

// // Arms a precise timer for `when`, chaining through MAX_TIMEOUT_MS-
// // sized hops if it's further out than setTimeout can handle in one
// // go. `when` in the past (server was down when it should have fired)
// // fires on the very next event-loop tick - that's the "catch up
// // instantly on restart" behaviour, not a separate code path.
// function scheduleAt(
//   scheduleId: string,
//   when: Date,
//   fn: () => void | Promise<void>,
// ) {
//   const armNextHop = () => {
//     const remainingMs = when.getTime() - Date.now();
//     if (remainingMs > MAX_TIMEOUT_MS) {
//       registerTimer(scheduleId, setTimeout(armNextHop, MAX_TIMEOUT_MS));
//       return;
//     }
//     registerTimer(
//       scheduleId,
//       setTimeout(
//         () => {
//           void fn();
//         },
//         Math.max(0, remainingMs),
//       ),
//     );
//   };
//   armNextHop();
// }

// // --- Device price mutation - the single source of truth for both --
// // --- the instant timers below AND the backup poll in the service. --

// export async function applyDevicePrices(schedule: PriceSchedule) {
//   const devices = await Device.findAll({
//     where: {
//       id: { [Op.in]: schedule.deviceIds },
//       tenantId: schedule.tenantId,
//     },
//   });
//   for (const device of devices) {
//     const updates: Record<string, string> = {};
//     if (schedule.newPrice != null) updates.price = schedule.newPrice;
//     // Only ever write a VIP price onto a device that already HAS one
//     // configured - a device with no VIP tier never gets one just
//     // because it was swept into a multi-device VIP schedule.
//     if (schedule.newVipPrice != null && device.vipPrice != null) {
//       updates.vipPrice = schedule.newVipPrice;
//     }
//     if (Object.keys(updates).length > 0) {
//       await device.update(updates);
//     }
//   }
// }

// export async function revertDevicePrices(schedule: PriceSchedule) {
//   // Each device reverts to ITS OWN original price (and, now, its own
//   // original VIP price) - a multi-device schedule can span devices
//   // that started at different values for either.
//   for (const [deviceId, original] of Object.entries(schedule.originalPrices)) {
//     const updates: Record<string, string> = {};
//     if (schedule.newPrice != null) updates.price = original.price;
//     if (schedule.newVipPrice != null && original.vipPrice != null) {
//       updates.vipPrice = original.vipPrice;
//     }
//     if (Object.keys(updates).length > 0) {
//       await Device.update(updates, {
//         where: { id: deviceId, tenantId: schedule.tenantId },
//       });
//     }
//   }
// }

// // --- One-off: a precise alarm for effectiveAt, and (if present) --
// // --- another for revertAt. ---------------------------------------

// export function armOneOff(schedule: PriceSchedule) {
//   clearTimers(schedule.id);

//   if (schedule.status === "pending" && schedule.effectiveAt) {
//     scheduleAt(schedule.id, schedule.effectiveAt, async () => {
//       try {
//         // Re-fetch rather than trust the closed-over instance - it
//         // may have been cancelled (or already caught by the backup
//         // poll) in the time between arming and firing.
//         const fresh = await PriceSchedule.findByPk(schedule.id);
//         if (!fresh || fresh.status !== "pending") return;

//         await applyDevicePrices(fresh);
//         await fresh.update({
//           status: fresh.revertAt ? "active" : "applied",
//           currentlyActive: true,
//         });

//         if (fresh.revertAt) {
//           armRevertOnly(fresh.id, fresh.revertAt);
//         } else {
//           clearTimers(schedule.id);
//         }
//       } catch (err) {
//         console.error(
//           `[priceScheduleTimers] one-off apply failed for ${schedule.id}:`,
//           err,
//         );
//       }
//     });
//   } else if (schedule.status === "active" && schedule.revertAt) {
//     // Already applied (e.g. re-armed on server restart) - only the
//     // revert is still outstanding.
//     armRevertOnly(schedule.id, schedule.revertAt);
//   }
// }

// function armRevertOnly(scheduleId: string, revertAt: Date) {
//   scheduleAt(scheduleId, revertAt, async () => {
//     try {
//       const fresh = await PriceSchedule.findByPk(scheduleId);
//       if (!fresh || fresh.status !== "active" || !fresh.currentlyActive) {
//         return;
//       }
//       await revertDevicePrices(fresh);
//       await fresh.update({ status: "reverted", currentlyActive: false });
//     } catch (err) {
//       console.error(
//         `[priceScheduleTimers] one-off revert failed for ${scheduleId}:`,
//         err,
//       );
//     } finally {
//       clearTimers(scheduleId);
//     }
//   });
// }

// // --- Recurring: arm the NEXT start/end boundary exactly, and always
// // --- re-arm again immediately after it fires - so a recurring rule
// // --- keeps ticking at second-level precision forever, until
// // --- cancelled. -----------------------------------------------------

// // JS Date.getDay(): 0=Sun..6=Sat. The schedule's own daysOfWeek uses
// // 0=Mon..6=Sun (matching the frontend's DAYS constant), so this
// // converts rather than assuming they already line up - same
// // conversion the old poll-based runRecurringSchedules used.
// function toScheduleDayIndex(jsDay: number): number {
//   return jsDay === 0 ? 6 : jsDay - 1;
// }

// function computeNextBoundary(
//   schedule: PriceSchedule,
//   from: Date,
// ): { at: Date; action: "apply" | "revert" } | null {
//   const days = schedule.daysOfWeek || [];
//   if (days.length === 0 || !schedule.startTime || !schedule.endTime) {
//     return null;
//   }
//   const [startH, startM] = schedule.startTime.split(":").map(Number);
//   const [endH, endM] = schedule.endTime.split(":").map(Number);

//   // Scan today plus the next 7 days - guarantees we find the next
//   // valid occurrence even for a rule that only runs one day a week.
//   for (let offset = 0; offset <= 7; offset++) {
//     const day = new Date(from);
//     day.setDate(day.getDate() + offset);
//     if (!days.includes(toScheduleDayIndex(day.getDay()))) continue;

//     const startAt = new Date(day);
//     startAt.setHours(startH, startM, 0, 0);
//     const endAt = new Date(day);
//     endAt.setHours(endH, endM, 0, 0);

//     if (startAt.getTime() > from.getTime()) {
//       return { at: startAt, action: "apply" };
//     }
//     if (endAt.getTime() > from.getTime()) {
//       return { at: endAt, action: "revert" };
//     }
//   }
//   return null;
// }

// // Catches a recurring rule up to what should be true RIGHT NOW - e.g.
// // it's created (or the server restarts) at 5:30pm, inside an already-
// // open 5-8pm window, so the discount should already be live rather
// // than waiting for tomorrow's 5pm boundary.
// async function catchUpRecurringNow(schedule: PriceSchedule) {
//   const now = new Date();
//   const days = schedule.daysOfWeek || [];
//   let shouldBeActive = false;
//   if (
//     days.includes(toScheduleDayIndex(now.getDay())) &&
//     schedule.startTime &&
//     schedule.endTime
//   ) {
//     const [startH, startM] = schedule.startTime.split(":").map(Number);
//     const [endH, endM] = schedule.endTime.split(":").map(Number);
//     const nowMinutes = now.getHours() * 60 + now.getMinutes();
//     shouldBeActive =
//       nowMinutes >= startH * 60 + startM && nowMinutes < endH * 60 + endM;
//   }

//   if (shouldBeActive && !schedule.currentlyActive) {
//     await applyDevicePrices(schedule);
//     await schedule.update({ status: "active", currentlyActive: true });
//   } else if (!shouldBeActive && schedule.currentlyActive) {
//     await revertDevicePrices(schedule);
//     await schedule.update({ status: "active", currentlyActive: false });
//   }
// }

// async function armNextRecurringBoundary(scheduleId: string) {
//   const schedule = await PriceSchedule.findByPk(scheduleId);
//   if (!schedule || schedule.ruleType !== "recurring") return;
//   if (schedule.status === "cancelled") return;

//   const next = computeNextBoundary(schedule, new Date());
//   if (!next) return; // no days/times configured yet - nothing to arm

//   scheduleAt(scheduleId, next.at, async () => {
//     try {
//       const fresh = await PriceSchedule.findByPk(scheduleId);
//       if (fresh && fresh.status !== "cancelled") {
//         if (next.action === "apply" && !fresh.currentlyActive) {
//           await applyDevicePrices(fresh);
//           await fresh.update({ status: "active", currentlyActive: true });
//         } else if (next.action === "revert" && fresh.currentlyActive) {
//           await revertDevicePrices(fresh);
//           await fresh.update({ status: "active", currentlyActive: false });
//         }
//       }
//     } catch (err) {
//       console.error(
//         `[priceScheduleTimers] recurring tick failed for ${scheduleId}:`,
//         err,
//       );
//     } finally {
//       // Re-arm for the NEXT boundary no matter what just happened -
//       // a recurring rule has to keep ticking forever until someone
//       // explicitly cancels it.
//       void armNextRecurringBoundary(scheduleId);
//     }
//   });
// }

// export async function armRecurring(scheduleId: string) {
//   clearTimers(scheduleId);
//   const schedule = await PriceSchedule.findByPk(scheduleId);
//   if (!schedule || schedule.status === "cancelled") return;
//   await catchUpRecurringNow(schedule);
//   await armNextRecurringBoundary(scheduleId);
// }

// // --- Cancel support ---------------------------------------------------

// export function disarm(scheduleId: string) {
//   clearTimers(scheduleId);
// }

// // --- Startup re-arm (crash/restart recovery) --------------------------
// //
// // Called once from scheduler.ts's startScheduler(). In-memory timers
// // don't survive a process restart, so every schedule that still has
// // work left to do gets a fresh, precise timer armed again here -
// // anything that was actually due while the server was down fires
// // within moments of this running, not up to a backup-tick's worth of
// // extra delay.
// export async function rearmAllActive() {
//   const oneOffs = await PriceSchedule.findAll({
//     where: {
//       ruleType: "one_off",
//       status: { [Op.in]: ["pending", "active"] },
//     },
//   });
//   for (const schedule of oneOffs) armOneOff(schedule);

//   const recurring = await PriceSchedule.findAll({
//     where: { ruleType: "recurring", status: { [Op.ne]: "cancelled" } },
//   });
//   for (const schedule of recurring) await armRecurring(schedule.id);

//   console.log(
//     `[priceScheduleTimers] re-armed ${oneOffs.length} one-off + ${recurring.length} recurring schedule(s) on startup`,
//   );
// }

// src/cron/priceScheduleTimers.ts
//
// NEW (Phase 1 - Instant Scheduler). This is the "alarm clock" that
// replaces polling as the PRIMARY way price schedules fire. Instead
// of waiting for the next once-a-minute cron tick to notice "oh, it's
// 5pm now", a precise setTimeout is armed for the EXACT moment a
// schedule needs to act - apply, revert, or (for recurring rules) the
// next start/end boundary - so execution happens at that second, not
// up to a minute (or more, under load) later.
//
// priceSchedule.service.ts's old runDueSchedules() poll still exists
// (now on a slower, safety-net-only cadence from scheduler.ts) purely
// to catch the rare case a timer never got (re-)armed - e.g. a bug, or
// a gap between a crash and the next deploy. In normal operation this
// file is the only thing that actually fires a schedule.
//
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
