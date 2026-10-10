// // src/services/priceSchedule.service.ts
// import { Op } from "sequelize";
// import PriceSchedule from "../db/models/priceSchedule";
// import Device from "../db/models/device";
// import {
//   BadRequestError,
//   ForbiddenError,
//   NotFoundError,
// } from "../utils/errors/app.error";
// import {
//   CreatePriceScheduleDTO,
//   ListPriceSchedulesDTO,
// } from "../dto/priceschedule.dto";

// interface CreatorContext {
//   tenantId: string;
//   userId: string;
//   role: string;
//   locationIds: string[];
// }

// class PriceScheduleService {
//   private async assertLocationAllowed(
//     creator: CreatorContext,
//     locationId: string,
//   ) {
//     if (
//       creator.role !== "tenant_super_admin" &&
//       !creator.locationIds.includes(locationId)
//     ) {
//       throw new ForbiddenError(
//         "You can only schedule prices at your own branch",
//       );
//     }
//   }

//   async createSchedule(creator: CreatorContext, data: CreatePriceScheduleDTO) {
//     const locationId =
//       creator.role === "tenant_super_admin"
//         ? data.locationId
//         : creator.locationIds[0];
//     if (!locationId) throw new BadRequestError("locationId is required");
//     await this.assertLocationAllowed(creator, locationId);

//     const devices = await Device.findAll({
//       where: {
//         id: { [Op.in]: data.deviceIds },
//         tenantId: creator.tenantId,
//         locationId,
//       },
//     });
//     if (devices.length !== data.deviceIds.length) {
//       throw new NotFoundError(
//         "One or more devices weren't found at this branch",
//       );
//     }

//     // Captured once, at creation - see the model's comment on this
//     // column for why it's per-device rather than a single value.
//     const originalPrices: Record<string, string> = {};
//     for (const d of devices) originalPrices[d.id] = d.price;

//     const schedule = await PriceSchedule.create({
//       tenantId: creator.tenantId,
//       locationId,
//       deviceIds: data.deviceIds,
//       ruleType: data.ruleType,
//       newPrice: String(data.newPrice),
//       note: data.note || null,
//       effectiveAt:
//         data.ruleType === "one_off" ? new Date(data.effectiveAt) : null,
//       revertAt:
//         data.ruleType === "one_off" && data.revertAt
//           ? new Date(data.revertAt)
//           : null,
//       daysOfWeek: data.ruleType === "recurring" ? data.daysOfWeek : null,
//       startTime: data.ruleType === "recurring" ? data.startTime : null,
//       endTime: data.ruleType === "recurring" ? data.endTime : null,
//       originalPrices,
//       status: "pending",
//       currentlyActive: false,
//       createdBy: creator.userId,
//     } as any);

//     return { schedule, count: devices.length };
//   }

//   async cancelSchedule(creator: CreatorContext, id: string) {
//     const schedule = await PriceSchedule.findOne({
//       where: { id, tenantId: creator.tenantId },
//     });
//     if (!schedule) throw new NotFoundError("Schedule not found");
//     await this.assertLocationAllowed(creator, schedule.locationId);
//     if (["cancelled", "reverted"].includes(schedule.status)) {
//       throw new BadRequestError(`This schedule is already ${schedule.status}`);
//     }

//     // If this rule currently has a price applied, revert it before
//     // cancelling - cancelling shouldn't leave devices stuck at a
//     // price nobody meant to keep in effect.
//     if (schedule.currentlyActive) {
//       await this.revertDevicePrices(schedule);
//     }

//     await schedule.update({ status: "cancelled", currentlyActive: false });
//     return schedule;
//   }

//   async listSchedules(creator: CreatorContext, filters: ListPriceSchedulesDTO) {
//     const where: any = { tenantId: creator.tenantId };
//     if (creator.role === "tenant_super_admin") {
//       if (filters.locationId) where.locationId = filters.locationId;
//     } else {
//       where.locationId = { [Op.in]: creator.locationIds };
//     }
//     if (filters.status) where.status = filters.status;
//     if (filters.ruleType) where.ruleType = filters.ruleType;

//     const schedules = await PriceSchedule.findAll({
//       where,
//       order: [["createdAt", "DESC"]],
//     });

//     // deviceIds is JSON, not a Sequelize association - resolve names
//     // with one batched query rather than N+1 per schedule.
//     const allDeviceIds = [...new Set(schedules.flatMap((s) => s.deviceIds))];
//     const devices = await Device.findAll({
//       where: { id: { [Op.in]: allDeviceIds } },
//       attributes: ["id", "name"],
//     });
//     const deviceNameById = new Map(devices.map((d) => [d.id, d.name]));

//     return schedules.map((s) => ({
//       ...s.toJSON(),
//       deviceNames: s.deviceIds.map(
//         (id) => deviceNameById.get(id) || "Unknown device",
//       ),
//     }));
//   }

//   private async applyDevicePrices(schedule: PriceSchedule) {
//     await Device.update(
//       { price: schedule.newPrice },
//       {
//         where: {
//           id: { [Op.in]: schedule.deviceIds },
//           tenantId: schedule.tenantId,
//         },
//       },
//     );
//   }

//   private async revertDevicePrices(schedule: PriceSchedule) {
//     // Each device reverts to ITS OWN original price, not a single
//     // shared value - a multi-device schedule can span devices that
//     // started at different prices.
//     for (const [deviceId, originalPrice] of Object.entries(
//       schedule.originalPrices,
//     )) {
//       await Device.update(
//         { price: originalPrice },
//         { where: { id: deviceId, tenantId: schedule.tenantId } },
//       );
//     }
//   }

//   // The actual cron entry point - called once a minute by the
//   // scheduler bootstrap. Every check here is deliberately idempotent:
//   // running this twice in the same minute, or catching up after a
//   // missed tick, never double-applies or double-reverts a price,
//   // since every action is gated on currentlyActive actually changing.
//   async runDueSchedules() {
//     const now = new Date();
//     await this.runOneOffSchedules(now);
//     await this.runRecurringSchedules(now);
//   }

//   private async runOneOffSchedules(now: Date) {
//     const toApply = await PriceSchedule.findAll({
//       where: {
//         ruleType: "one_off",
//         status: "pending",
//         effectiveAt: { [Op.lte]: now },
//       },
//     });
//     for (const schedule of toApply) {
//       await this.applyDevicePrices(schedule);
//       // No revertAt means this one_off is done the moment it's
//       // applied - "applied" is its final state. One WITH a revertAt
//       // becomes "active": currently in effect, will revert later.
//       await schedule.update({
//         status: schedule.revertAt ? "active" : "applied",
//         currentlyActive: true,
//       });
//     }

//     const toRevert = await PriceSchedule.findAll({
//       where: {
//         ruleType: "one_off",
//         status: "active",
//         revertAt: { [Op.lte]: now, [Op.ne]: null as any },
//       },
//     });
//     for (const schedule of toRevert) {
//       await this.revertDevicePrices(schedule);
//       await schedule.update({ status: "reverted", currentlyActive: false });
//     }
//   }

//   private async runRecurringSchedules(now: Date) {
//     const activeRecurring = await PriceSchedule.findAll({
//       where: { ruleType: "recurring", status: { [Op.notIn]: ["cancelled"] } },
//     });

//     // JS Date.getDay(): 0=Sun..6=Sat. The mockup's own DAYS constant
//     // uses 0=Mon..6=Sun, so this converts rather than assuming they
//     // already line up.
//     const jsDay = now.getDay();
//     const todayIndex = jsDay === 0 ? 6 : jsDay - 1;
//     const nowMinutes = now.getHours() * 60 + now.getMinutes();

//     for (const schedule of activeRecurring) {
//       const daysOfWeek = schedule.daysOfWeek || [];
//       const inWindowToday = daysOfWeek.includes(todayIndex);

//       let shouldBeActive = false;
//       if (inWindowToday && schedule.startTime && schedule.endTime) {
//         const [startH, startM] = schedule.startTime.split(":").map(Number);
//         const [endH, endM] = schedule.endTime.split(":").map(Number);
//         const startMinutes = startH * 60 + startM;
//         const endMinutes = endH * 60 + endM;
//         shouldBeActive = nowMinutes >= startMinutes && nowMinutes < endMinutes;
//       }

//       if (shouldBeActive && !schedule.currentlyActive) {
//         await this.applyDevicePrices(schedule);
//         await schedule.update({ status: "active", currentlyActive: true });
//       } else if (!shouldBeActive && schedule.currentlyActive) {
//         await this.revertDevicePrices(schedule);
//         await schedule.update({ status: "active", currentlyActive: false });
//       }
//     }
//   }
// }

// export default new PriceScheduleService();

// src/services/priceSchedule.service.ts
import { Op } from "sequelize";
import PriceSchedule from "../db/models/priceSchedule";
import Device from "../db/models/device";
import {
  BadRequestError,
  ForbiddenError,
  NotFoundError,
} from "../utils/errors/app.error";
import {
  CreatePriceScheduleDTO,
  ListPriceSchedulesDTO,
} from "../dto/priceschedule.dto";
// NEW (Phase 1 - Instant Scheduler) - applyDevicePrices/revertDevicePrices
// now live in priceScheduleTimers.ts (shared by both the precise
// setTimeout-based firing AND this file's backup poll, so there's
// only one implementation of the VIP-aware price mutation logic).
// armOneOff/armRecurring/disarm are the hooks that make create/cancel
// arm or clear a schedule's precise timer.
import {
  applyDevicePrices,
  revertDevicePrices,
  armOneOff,
  armRecurring,
  disarm,
} from "../cron/priceScheduleTimers";

interface CreatorContext {
  tenantId: string;
  userId: string;
  role: string;
  locationIds: string[];
}

class PriceScheduleService {
  private async assertLocationAllowed(
    creator: CreatorContext,
    locationId: string,
  ) {
    if (
      creator.role !== "tenant_super_admin" &&
      !creator.locationIds.includes(locationId)
    ) {
      throw new ForbiddenError(
        "You can only schedule prices at your own branch",
      );
    }
  }

  async createSchedule(creator: CreatorContext, data: CreatePriceScheduleDTO) {
    const locationId =
      creator.role === "tenant_super_admin"
        ? data.locationId
        : creator.locationIds[0];
    if (!locationId) throw new BadRequestError("locationId is required");
    await this.assertLocationAllowed(creator, locationId);

    const devices = await Device.findAll({
      where: {
        id: { [Op.in]: data.deviceIds },
        tenantId: creator.tenantId,
        locationId,
      },
    });
    if (devices.length !== data.deviceIds.length) {
      throw new NotFoundError(
        "One or more devices weren't found at this branch",
      );
    }

    // FIXED (Phase 1) - captured both price AND vipPrice now, keyed by
    // device id - see the model's comment on this column for why it's
    // per-device rather than a single shared value, and why it now
    // carries both fields rather than just the regular price.
    const originalPrices: Record<
      string,
      { price: string; vipPrice: string | null }
    > = {};
    for (const d of devices) {
      originalPrices[d.id] = { price: d.price, vipPrice: d.vipPrice ?? null };
    }

    const schedule = await PriceSchedule.create({
      tenantId: creator.tenantId,
      locationId,
      deviceIds: data.deviceIds,
      ruleType: data.ruleType,
      newPrice: data.newPrice != null ? String(data.newPrice) : null,
      // NEW (Phase 1)
      newVipPrice: data.newVipPrice != null ? String(data.newVipPrice) : null,
      note: data.note || null,
      effectiveAt:
        data.ruleType === "one_off" ? new Date(data.effectiveAt) : null,
      revertAt:
        data.ruleType === "one_off" && data.revertAt
          ? new Date(data.revertAt)
          : null,
      daysOfWeek: data.ruleType === "recurring" ? data.daysOfWeek : null,
      startTime: data.ruleType === "recurring" ? data.startTime : null,
      endTime: data.ruleType === "recurring" ? data.endTime : null,
      originalPrices,
      status: "pending",
      currentlyActive: false,
      createdBy: creator.userId,
    } as any);

    // NEW (Phase 1) - arm a precise, instant timer for this schedule
    // right away, instead of waiting for the next poll tick to notice
    // it exists. This is what actually makes "5:00:00 PM" fire at
    // 5:00:00 PM rather than up to a minute-or-more later.
    if (schedule.ruleType === "one_off") {
      armOneOff(schedule);
    } else {
      void armRecurring(schedule.id);
    }

    return { schedule, count: devices.length };
  }

  async cancelSchedule(creator: CreatorContext, id: string) {
    const schedule = await PriceSchedule.findOne({
      where: { id, tenantId: creator.tenantId },
    });
    if (!schedule) throw new NotFoundError("Schedule not found");
    await this.assertLocationAllowed(creator, schedule.locationId);
    if (["cancelled", "reverted"].includes(schedule.status)) {
      throw new BadRequestError(`This schedule is already ${schedule.status}`);
    }

    // If this rule currently has a price applied, revert it before
    // cancelling - cancelling shouldn't leave devices stuck at a
    // price nobody meant to keep in effect.
    if (schedule.currentlyActive) {
      await revertDevicePrices(schedule);
    }

    // NEW (Phase 1) - kill any pending timer for this schedule so a
    // cancelled rule can never fire again later (e.g. a one-off whose
    // revert timer was already armed before it got cancelled).
    disarm(schedule.id);

    await schedule.update({ status: "cancelled", currentlyActive: false });
    return schedule;
  }

  async listSchedules(creator: CreatorContext, filters: ListPriceSchedulesDTO) {
    const where: any = { tenantId: creator.tenantId };
    if (creator.role === "tenant_super_admin") {
      if (filters.locationId) where.locationId = filters.locationId;
    } else {
      where.locationId = { [Op.in]: creator.locationIds };
    }
    if (filters.status) where.status = filters.status;
    if (filters.ruleType) where.ruleType = filters.ruleType;

    const schedules = await PriceSchedule.findAll({
      where,
      order: [["createdAt", "DESC"]],
    });

    // deviceIds is JSON, not a Sequelize association - resolve names
    // with one batched query rather than N+1 per schedule.
    const allDeviceIds = [...new Set(schedules.flatMap((s) => s.deviceIds))];
    const devices = await Device.findAll({
      where: { id: { [Op.in]: allDeviceIds } },
      attributes: ["id", "name"],
    });
    const deviceNameById = new Map(devices.map((d) => [d.id, d.name]));

    return schedules.map((s) => ({
      ...s.toJSON(),
      deviceNames: s.deviceIds.map(
        (id) => deviceNameById.get(id) || "Unknown device",
      ),
    }));
  }

  // BACKUP SAFETY-NET ONLY (Phase 1) - in normal operation, every
  // schedule fires from its own precise timer in priceScheduleTimers.ts
  // the instant it's due, not from this poll. This still exists, and
  // scheduler.ts still calls it, purely to catch the rare case a
  // timer never got armed (e.g. a bug, or a gap between a crash and
  // the next deploy) - now on a slower, safety-net-only cadence
  // instead of being the primary mechanism. Every check here is still
  // deliberately idempotent for that reason: running this twice, or
  // catching up after a missed tick, never double-applies or
  // double-reverts a price, since every action is gated on
  // currentlyActive actually changing.
  async runDueSchedules() {
    const now = new Date();
    await this.runOneOffSchedules(now);
    await this.runRecurringSchedules(now);
  }

  private async runOneOffSchedules(now: Date) {
    const toApply = await PriceSchedule.findAll({
      where: {
        ruleType: "one_off",
        status: "pending",
        effectiveAt: { [Op.lte]: now },
      },
    });
    for (const schedule of toApply) {
      await applyDevicePrices(schedule);
      // No revertAt means this one_off is done the moment it's
      // applied - "applied" is its final state. One WITH a revertAt
      // becomes "active": currently in effect, will revert later.
      await schedule.update({
        status: schedule.revertAt ? "active" : "applied",
        currentlyActive: true,
      });
    }

    const toRevert = await PriceSchedule.findAll({
      where: {
        ruleType: "one_off",
        status: "active",
        revertAt: { [Op.lte]: now, [Op.ne]: null as any },
      },
    });
    for (const schedule of toRevert) {
      await revertDevicePrices(schedule);
      await schedule.update({ status: "reverted", currentlyActive: false });
    }
  }

  private async runRecurringSchedules(now: Date) {
    const activeRecurring = await PriceSchedule.findAll({
      where: { ruleType: "recurring", status: { [Op.notIn]: ["cancelled"] } },
    });

    // JS Date.getDay(): 0=Sun..6=Sat. The mockup's own DAYS constant
    // uses 0=Mon..6=Sun, so this converts rather than assuming they
    // already line up.
    const jsDay = now.getDay();
    const todayIndex = jsDay === 0 ? 6 : jsDay - 1;
    const nowMinutes = now.getHours() * 60 + now.getMinutes();

    for (const schedule of activeRecurring) {
      const daysOfWeek = schedule.daysOfWeek || [];
      const inWindowToday = daysOfWeek.includes(todayIndex);

      let shouldBeActive = false;
      if (inWindowToday && schedule.startTime && schedule.endTime) {
        const [startH, startM] = schedule.startTime.split(":").map(Number);
        const [endH, endM] = schedule.endTime.split(":").map(Number);
        const startMinutes = startH * 60 + startM;
        const endMinutes = endH * 60 + endM;
        shouldBeActive = nowMinutes >= startMinutes && nowMinutes < endMinutes;
      }

      if (shouldBeActive && !schedule.currentlyActive) {
        await applyDevicePrices(schedule);
        await schedule.update({ status: "active", currentlyActive: true });
      } else if (!shouldBeActive && schedule.currentlyActive) {
        await revertDevicePrices(schedule);
        await schedule.update({ status: "active", currentlyActive: false });
      }
    }
  }
}

export default new PriceScheduleService();
