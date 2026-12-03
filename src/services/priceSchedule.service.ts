// // // src/services/priceSchedule.service.ts
// // import { Op } from "sequelize";
// // import PriceSchedule from "../db/models/priceSchedule";
// // import Device from "../db/models/device";
// // import {
// //   BadRequestError,
// //   ForbiddenError,
// //   NotFoundError,
// // } from "../utils/errors/app.error";
// // import {
// //   CreatePriceScheduleDTO,
// //   ListPriceSchedulesDTO,
// // } from "../dto/priceschedule.dto";

// // interface CreatorContext {
// //   tenantId: string;
// //   userId: string;
// //   role: string;
// //   locationIds: string[];
// // }

// // class PriceScheduleService {
// //   private async assertLocationAllowed(
// //     creator: CreatorContext,
// //     locationId: string,
// //   ) {
// //     if (
// //       creator.role !== "tenant_super_admin" &&
// //       !creator.locationIds.includes(locationId)
// //     ) {
// //       throw new ForbiddenError(
// //         "You can only schedule prices at your own branch",
// //       );
// //     }
// //   }

// //   async createSchedule(creator: CreatorContext, data: CreatePriceScheduleDTO) {
// //     const locationId =
// //       creator.role === "tenant_super_admin"
// //         ? data.locationId
// //         : creator.locationIds[0];
// //     if (!locationId) throw new BadRequestError("locationId is required");
// //     await this.assertLocationAllowed(creator, locationId);

// //     const devices = await Device.findAll({
// //       where: {
// //         id: { [Op.in]: data.deviceIds },
// //         tenantId: creator.tenantId,
// //         locationId,
// //       },
// //     });
// //     if (devices.length !== data.deviceIds.length) {
// //       throw new NotFoundError(
// //         "One or more devices weren't found at this branch",
// //       );
// //     }

// //     // Captured once, at creation - see the model's comment on this
// //     // column for why it's per-device rather than a single value.
// //     const originalPrices: Record<string, string> = {};
// //     for (const d of devices) originalPrices[d.id] = d.price;

// //     const schedule = await PriceSchedule.create({
// //       tenantId: creator.tenantId,
// //       locationId,
// //       deviceIds: data.deviceIds,
// //       ruleType: data.ruleType,
// //       newPrice: String(data.newPrice),
// //       note: data.note || null,
// //       effectiveAt:
// //         data.ruleType === "one_off" ? new Date(data.effectiveAt) : null,
// //       revertAt:
// //         data.ruleType === "one_off" && data.revertAt
// //           ? new Date(data.revertAt)
// //           : null,
// //       daysOfWeek: data.ruleType === "recurring" ? data.daysOfWeek : null,
// //       startTime: data.ruleType === "recurring" ? data.startTime : null,
// //       endTime: data.ruleType === "recurring" ? data.endTime : null,
// //       originalPrices,
// //       status: "pending",
// //       currentlyActive: false,
// //       createdBy: creator.userId,
// //     } as any);

// //     return { schedule, count: devices.length };
// //   }

// //   async cancelSchedule(creator: CreatorContext, id: string) {
// //     const schedule = await PriceSchedule.findOne({
// //       where: { id, tenantId: creator.tenantId },
// //     });
// //     if (!schedule) throw new NotFoundError("Schedule not found");
// //     await this.assertLocationAllowed(creator, schedule.locationId);
// //     if (["cancelled", "reverted"].includes(schedule.status)) {
// //       throw new BadRequestError(`This schedule is already ${schedule.status}`);
// //     }

// //     // If this rule currently has a price applied, revert it before
// //     // cancelling - cancelling shouldn't leave devices stuck at a
// //     // price nobody meant to keep in effect.
// //     if (schedule.currentlyActive) {
// //       await this.revertDevicePrices(schedule);
// //     }

// //     await schedule.update({ status: "cancelled", currentlyActive: false });
// //     return schedule;
// //   }

// //   async listSchedules(creator: CreatorContext, filters: ListPriceSchedulesDTO) {
// //     const where: any = { tenantId: creator.tenantId };
// //     if (creator.role === "tenant_super_admin") {
// //       if (filters.locationId) where.locationId = filters.locationId;
// //     } else {
// //       where.locationId = { [Op.in]: creator.locationIds };
// //     }
// //     if (filters.status) where.status = filters.status;
// //     if (filters.ruleType) where.ruleType = filters.ruleType;

// //     const schedules = await PriceSchedule.findAll({
// //       where,
// //       order: [["createdAt", "DESC"]],
// //     });

// //     // deviceIds is JSON, not a Sequelize association - resolve names
// //     // with one batched query rather than N+1 per schedule.
// //     const allDeviceIds = [...new Set(schedules.flatMap((s) => s.deviceIds))];
// //     const devices = await Device.findAll({
// //       where: { id: { [Op.in]: allDeviceIds } },
// //       attributes: ["id", "name"],
// //     });
// //     const deviceNameById = new Map(devices.map((d) => [d.id, d.name]));

// //     return schedules.map((s) => ({
// //       ...s.toJSON(),
// //       deviceNames: s.deviceIds.map(
// //         (id) => deviceNameById.get(id) || "Unknown device",
// //       ),
// //     }));
// //   }

// //   private async applyDevicePrices(schedule: PriceSchedule) {
// //     await Device.update(
// //       { price: schedule.newPrice },
// //       {
// //         where: {
// //           id: { [Op.in]: schedule.deviceIds },
// //           tenantId: schedule.tenantId,
// //         },
// //       },
// //     );
// //   }

// //   private async revertDevicePrices(schedule: PriceSchedule) {
// //     // Each device reverts to ITS OWN original price, not a single
// //     // shared value - a multi-device schedule can span devices that
// //     // started at different prices.
// //     for (const [deviceId, originalPrice] of Object.entries(
// //       schedule.originalPrices,
// //     )) {
// //       await Device.update(
// //         { price: originalPrice },
// //         { where: { id: deviceId, tenantId: schedule.tenantId } },
// //       );
// //     }
// //   }

// //   // The actual cron entry point - called once a minute by the
// //   // scheduler bootstrap. Every check here is deliberately idempotent:
// //   // running this twice in the same minute, or catching up after a
// //   // missed tick, never double-applies or double-reverts a price,
// //   // since every action is gated on currentlyActive actually changing.
// //   async runDueSchedules() {
// //     const now = new Date();
// //     await this.runOneOffSchedules(now);
// //     await this.runRecurringSchedules(now);
// //   }

// //   private async runOneOffSchedules(now: Date) {
// //     const toApply = await PriceSchedule.findAll({
// //       where: {
// //         ruleType: "one_off",
// //         status: "pending",
// //         effectiveAt: { [Op.lte]: now },
// //       },
// //     });
// //     for (const schedule of toApply) {
// //       await this.applyDevicePrices(schedule);
// //       // No revertAt means this one_off is done the moment it's
// //       // applied - "applied" is its final state. One WITH a revertAt
// //       // becomes "active": currently in effect, will revert later.
// //       await schedule.update({
// //         status: schedule.revertAt ? "active" : "applied",
// //         currentlyActive: true,
// //       });
// //     }

// //     const toRevert = await PriceSchedule.findAll({
// //       where: {
// //         ruleType: "one_off",
// //         status: "active",
// //         revertAt: { [Op.lte]: now, [Op.ne]: null as any },
// //       },
// //     });
// //     for (const schedule of toRevert) {
// //       await this.revertDevicePrices(schedule);
// //       await schedule.update({ status: "reverted", currentlyActive: false });
// //     }
// //   }

// //   private async runRecurringSchedules(now: Date) {
// //     const activeRecurring = await PriceSchedule.findAll({
// //       where: { ruleType: "recurring", status: { [Op.notIn]: ["cancelled"] } },
// //     });

// //     // JS Date.getDay(): 0=Sun..6=Sat. The mockup's own DAYS constant
// //     // uses 0=Mon..6=Sun, so this converts rather than assuming they
// //     // already line up.
// //     const jsDay = now.getDay();
// //     const todayIndex = jsDay === 0 ? 6 : jsDay - 1;
// //     const nowMinutes = now.getHours() * 60 + now.getMinutes();

// //     for (const schedule of activeRecurring) {
// //       const daysOfWeek = schedule.daysOfWeek || [];
// //       const inWindowToday = daysOfWeek.includes(todayIndex);

// //       let shouldBeActive = false;
// //       if (inWindowToday && schedule.startTime && schedule.endTime) {
// //         const [startH, startM] = schedule.startTime.split(":").map(Number);
// //         const [endH, endM] = schedule.endTime.split(":").map(Number);
// //         const startMinutes = startH * 60 + startM;
// //         const endMinutes = endH * 60 + endM;
// //         shouldBeActive = nowMinutes >= startMinutes && nowMinutes < endMinutes;
// //       }

// //       if (shouldBeActive && !schedule.currentlyActive) {
// //         await this.applyDevicePrices(schedule);
// //         await schedule.update({ status: "active", currentlyActive: true });
// //       } else if (!shouldBeActive && schedule.currentlyActive) {
// //         await this.revertDevicePrices(schedule);
// //         await schedule.update({ status: "active", currentlyActive: false });
// //       }
// //     }
// //   }
// // }

// // export default new PriceScheduleService();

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
// // NEW (Phase 1 - Instant Scheduler) - applyDevicePrices/revertDevicePrices
// // now live in priceScheduleTimers.ts (shared by both the precise
// // setTimeout-based firing AND this file's backup poll, so there's
// // only one implementation of the VIP-aware price mutation logic).
// // armOneOff/armRecurring/disarm are the hooks that make create/cancel
// // arm or clear a schedule's precise timer.
// import {
//   applyDevicePrices,
//   revertDevicePrices,
//   armOneOff,
//   armRecurring,
//   disarm,
// } from "../cron/priceScheduleTimers";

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

//     // FIXED (Phase 1) - captured both price AND vipPrice now, keyed by
//     // device id - see the model's comment on this column for why it's
//     // per-device rather than a single shared value, and why it now
//     // carries both fields rather than just the regular price.
//     const originalPrices: Record<
//       string,
//       { price: string; vipPrice: string | null }
//     > = {};
//     for (const d of devices) {
//       originalPrices[d.id] = { price: d.price, vipPrice: d.vipPrice ?? null };
//     }

//     const schedule = await PriceSchedule.create({
//       tenantId: creator.tenantId,
//       locationId,
//       deviceIds: data.deviceIds,
//       ruleType: data.ruleType,
//       newPrice: data.newPrice != null ? String(data.newPrice) : null,
//       // NEW (Phase 1)
//       newVipPrice: data.newVipPrice != null ? String(data.newVipPrice) : null,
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

//     // NEW (Phase 1) - arm a precise, instant timer for this schedule
//     // right away, instead of waiting for the next poll tick to notice
//     // it exists. This is what actually makes "5:00:00 PM" fire at
//     // 5:00:00 PM rather than up to a minute-or-more later.
//     if (schedule.ruleType === "one_off") {
//       armOneOff(schedule);
//     } else {
//       void armRecurring(schedule.id);
//     }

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
//       await revertDevicePrices(schedule);
//     }

//     // NEW (Phase 1) - kill any pending timer for this schedule so a
//     // cancelled rule can never fire again later (e.g. a one-off whose
//     // revert timer was already armed before it got cancelled).
//     disarm(schedule.id);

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

//   // BACKUP SAFETY-NET ONLY (Phase 1) - in normal operation, every
//   // schedule fires from its own precise timer in priceScheduleTimers.ts
//   // the instant it's due, not from this poll. This still exists, and
//   // scheduler.ts still calls it, purely to catch the rare case a
//   // timer never got armed (e.g. a bug, or a gap between a crash and
//   // the next deploy) - now on a slower, safety-net-only cadence
//   // instead of being the primary mechanism. Every check here is still
//   // deliberately idempotent for that reason: running this twice, or
//   // catching up after a missed tick, never double-applies or
//   // double-reverts a price, since every action is gated on
//   // currentlyActive actually changing.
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
//       await applyDevicePrices(schedule);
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
//       await revertDevicePrices(schedule);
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
//         await applyDevicePrices(schedule);
//         await schedule.update({ status: "active", currentlyActive: true });
//       } else if (!shouldBeActive && schedule.currentlyActive) {
//         await revertDevicePrices(schedule);
//         await schedule.update({ status: "active", currentlyActive: false });
//       }
//     }
//   }
// }

// export default new PriceScheduleService();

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
import Location from "../db/models/location";
import Tenant from "../db/models/tenant";
import {
  BadRequestError,
  ForbiddenError,
  NotFoundError,
} from "../utils/errors/app.error";
import {
  CreatePriceScheduleDTO,
  ListPriceSchedulesDTO,
} from "../dto/priceschedule.dto";
import {
  armOneOff,
  armRecurring,
  disarm,
  revertScheduleIfActive,
  runBackupPoll,
  specOf,
} from "../cron/priceScheduleTimers";
import {
  RecurringSpec,
  activeWindowAt,
  normalizeTime,
  upcomingWindows,
} from "../utils/scheduleWindow";
import {
  DescribeInput,
  computeScheduledPrices,
  describeSchedule,
  resolveVipMode,
} from "../utils/schedulePricing";
import {
  DEFAULT_TIME_ZONE,
  isValidTimeZone,
  serverTimeZone,
  zoneLabel,
} from "../utils/tz";
import { isActivePercent } from "../utils/vipPrice";

interface CreatorContext {
  tenantId: string;
  userId: string;
  role: string;
  locationIds: string[];
}

interface Interval {
  start: Date;
  end: Date;
}

// What a schedule occupies on the calendar. A one-off with no revert time is a
// permanent price change at one instant, so it blocks nothing.
function intervalsOf(
  s: {
    ruleType: string;
    effectiveAt?: Date | string | null;
    revertAt?: Date | string | null;
  },
  spec: RecurringSpec | null,
  now: Date,
): Interval[] {
  if (s.ruleType === "recurring" && spec) {
    return upcomingWindows(spec, now, 60).map((w) => ({
      start: w.start,
      end: w.end,
    }));
  }
  if (s.effectiveAt && s.revertAt) {
    return [{ start: new Date(s.effectiveAt), end: new Date(s.revertAt) }];
  }
  return [];
}

function intervalsOverlap(a: Interval[], b: Interval[]): boolean {
  for (const x of a) {
    for (const y of b) {
      if (x.start < y.end && y.start < x.end) return true;
    }
  }
  return false;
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

  // The zone new rules are created in: the tenant's own time zone (IST by
  // default) - never the server's, which is UTC on Railway.
  private async tenantZone(tenantId: string): Promise<string> {
    const tenant = await Tenant.findByPk(tenantId, {
      attributes: ["id", "timezone"],
    });
    return isValidTimeZone(tenant?.timezone)
      ? (tenant!.timezone as string)
      : DEFAULT_TIME_ZONE;
  }

  private async resolveContext(
    creator: CreatorContext,
    data: CreatePriceScheduleDTO,
  ) {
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
      order: [["name", "ASC"]],
    });
    if (devices.length !== new Set(data.deviceIds).size) {
      throw new NotFoundError(
        "One or more devices weren't found at this branch",
      );
    }
    const branch = await Location.findOne({
      where: { id: locationId, tenantId: creator.tenantId },
      attributes: ["id", "name", "vipDiscountPercent"],
    });
    const timezone = await this.tenantZone(creator.tenantId);

    const vipMode =
      data.vipMode ?? (data.newVipPrice !== undefined ? "fixed" : "none");
    if (vipMode === "follow" && !isActivePercent(branch?.vipDiscountPercent)) {
      throw new BadRequestError(
        "Set the branch VIP discount % in Floor & Devices first, or choose another VIP option",
      );
    }
    return { locationId, devices, branch, timezone, vipMode };
  }

  // Other live schedules that would be running on the same device at the same
  // time. Two schedules fighting over one device would leave it at the wrong
  // price after the first one ends, so this is refused up front.
  private async findConflicts(
    creator: CreatorContext,
    locationId: string,
    devices: Device[],
    incoming: {
      ruleType: string;
      effectiveAt?: Date | string | null;
      revertAt?: Date | string | null;
    },
    incomingSpec: RecurringSpec | null,
  ) {
    const now = new Date();
    const mine = intervalsOf(incoming, incomingSpec, now);
    if (mine.length === 0) return [];

    const others = await PriceSchedule.findAll({
      where: {
        tenantId: creator.tenantId,
        locationId,
        status: { [Op.in]: ["pending", "active"] },
      },
    });
    const byId = new Map(devices.map((d) => [d.id, d.name]));
    const out: Array<{
      scheduleId: string;
      summary: string;
      devices: string[];
    }> = [];
    for (const other of others) {
      const shared = (other.deviceIds || []).filter((id) => byId.has(id));
      if (shared.length === 0) continue;
      const theirs = intervalsOf(
        other,
        other.ruleType === "recurring" ? specOf(other) : null,
        now,
      );
      if (!intervalsOverlap(mine, theirs)) continue;
      out.push({
        scheduleId: other.id,
        summary: this.describe(other, null).full,
        devices: shared.map((id) => byId.get(id)!),
      });
    }
    return out;
  }

  private describe(
    s: PriceSchedule,
    branchVipPercent: string | null | undefined,
  ) {
    const input: DescribeInput = {
      ruleType: s.ruleType,
      daysOfWeek: s.daysOfWeek,
      startTime: s.startTime,
      endTime: s.endTime,
      effectiveAt: s.effectiveAt,
      revertAt: s.revertAt,
      validFrom: s.validFrom,
      validUntil: s.validUntil,
      timezone: s.timezone || serverTimeZone(),
      discountType: s.discountType,
      discountPercent: s.discountPercent,
      newPrice: s.newPrice,
      newVipPrice: s.newVipPrice,
      vipMode: s.vipMode,
    };
    return describeSchedule(input, branchVipPercent);
  }

  // Shows what a schedule WOULD do - per device prices, the next run times,
  // overlaps - without saving anything. Uses the very same maths as the real
  // apply, so the preview and the result can never differ.
  async previewSchedule(creator: CreatorContext, data: CreatePriceScheduleDTO) {
    const { locationId, devices, branch, timezone, vipMode } =
      await this.resolveContext(creator, data);

    const draft = {
      discountType: data.discountType ?? "fixed",
      discountPercent: data.discountPercent ?? null,
      newPrice: data.newPrice ?? null,
      newVipPrice: data.newVipPrice ?? null,
      vipMode,
    } as const;

    const rows = devices.map((d) => {
      const r = computeScheduledPrices(
        draft,
        { price: d.price, vipPrice: d.vipPrice },
        branch?.vipDiscountPercent,
      );
      return {
        id: d.id,
        name: d.name,
        price: d.price,
        vipPrice: d.vipPrice,
        newPrice: r.price,
        newVipPrice: r.vipPrice,
        vipNote: r.vipNote ?? null,
      };
    });

    const spec: RecurringSpec | null =
      data.ruleType === "recurring"
        ? {
            daysOfWeek: data.daysOfWeek,
            startTime: data.startTime,
            endTime: data.endTime,
            validFrom: data.validFrom ?? null,
            validUntil: data.validUntil ?? null,
            timezone,
          }
        : null;

    const description = describeSchedule(
      {
        ruleType: data.ruleType,
        daysOfWeek: spec?.daysOfWeek,
        startTime: spec?.startTime,
        endTime: spec?.endTime,
        effectiveAt: data.ruleType === "one_off" ? data.effectiveAt : null,
        revertAt: data.ruleType === "one_off" ? (data.revertAt ?? null) : null,
        validFrom: spec?.validFrom,
        validUntil: spec?.validUntil,
        timezone,
        ...draft,
      },
      branch?.vipDiscountPercent,
    );

    const nextRuns =
      spec != null
        ? upcomingWindows(spec, new Date(), 5).map((w) => ({
            startsAt: w.start.toISOString(),
            endsAt: w.end.toISOString(),
            crossesMidnight: w.crossesMidnight,
          }))
        : [
            {
              startsAt: new Date((data as any).effectiveAt).toISOString(),
              endsAt: (data as any).revertAt
                ? new Date((data as any).revertAt).toISOString()
                : null,
              crossesMidnight: false,
            },
          ];

    const conflicts = await this.findConflicts(
      creator,
      locationId,
      devices,
      {
        ruleType: data.ruleType,
        effectiveAt: data.ruleType === "one_off" ? data.effectiveAt : null,
        revertAt: data.ruleType === "one_off" ? (data.revertAt ?? null) : null,
      },
      spec,
    );

    const warnings: string[] = [];
    const unchanged = rows.filter(
      (r) => r.newPrice == null && r.newVipPrice == null,
    );
    if (unchanged.length > 0) {
      warnings.push(
        `${unchanged.length} device(s) would not change (already at that price, or nothing to apply).`,
      );
    }
    const vipAboveRegular = rows.filter((r) => {
      const regular = r.newPrice ?? r.price;
      const vip = r.newVipPrice ?? r.vipPrice;
      return vip != null && Number(vip) > Number(regular);
    });
    if (vipAboveRegular.length > 0) {
      warnings.push(
        `On ${vipAboveRegular.length} device(s) the VIP price would be higher than the regular price. Consider "VIP follows the branch VIP discount".`,
      );
    }
    const noVip = rows.filter(
      (r) => r.vipNote === "No VIP price on this device",
    );
    if (noVip.length > 0) {
      warnings.push(
        `${noVip.length} device(s) have no VIP price, so VIP is not applied there.`,
      );
    }

    return {
      timezone,
      timezoneLabel: zoneLabel(timezone),
      branchName: branch?.name ?? null,
      branchVipPercent: isActivePercent(branch?.vipDiscountPercent)
        ? Number(branch!.vipDiscountPercent)
        : null,
      summary: description,
      devices: rows,
      deviceCount: rows.length,
      nextRuns,
      conflicts,
      warnings,
    };
  }

  async createSchedule(creator: CreatorContext, data: CreatePriceScheduleDTO) {
    const { locationId, devices, branch, timezone, vipMode } =
      await this.resolveContext(creator, data);

    const spec: RecurringSpec | null =
      data.ruleType === "recurring"
        ? {
            daysOfWeek: data.daysOfWeek,
            startTime: data.startTime,
            endTime: data.endTime,
            validFrom: data.validFrom ?? null,
            validUntil: data.validUntil ?? null,
            timezone,
          }
        : null;

    const conflicts = await this.findConflicts(
      creator,
      locationId,
      devices,
      {
        ruleType: data.ruleType,
        effectiveAt: data.ruleType === "one_off" ? data.effectiveAt : null,
        revertAt: data.ruleType === "one_off" ? (data.revertAt ?? null) : null,
      },
      spec,
    );
    if (conflicts.length > 0) {
      const first = conflicts[0];
      throw new BadRequestError(
        `${first.devices.slice(0, 3).join(", ")}${
          first.devices.length > 3 ? " and others" : ""
        } already ${first.devices.length === 1 ? "has" : "have"} a schedule that overlaps this one (${first.summary}). Cancel it or change the time, then try again.`,
      );
    }

    // Kept for old screens and as the fallback for reverting; the REAL
    // "before" prices are captured when the schedule actually applies.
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
      discountType: data.discountType ?? "fixed",
      discountPercent:
        data.discountPercent != null ? String(data.discountPercent) : null,
      newPrice: data.newPrice != null ? String(data.newPrice) : null,
      newVipPrice: data.newVipPrice != null ? String(data.newVipPrice) : null,
      vipMode,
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
      validFrom:
        data.ruleType === "recurring" ? (data.validFrom ?? null) : null,
      validUntil:
        data.ruleType === "recurring" ? (data.validUntil ?? null) : null,
      timezone,
      originalPrices,
      appliedSnapshot: null,
      status: "pending",
      currentlyActive: false,
      createdBy: creator.userId,
    } as any);

    if (schedule.ruleType === "one_off") {
      armOneOff(schedule);
    } else {
      void armRecurring(schedule.id);
    }

    return {
      schedule,
      count: devices.length,
      summary: this.describe(schedule, branch?.vipDiscountPercent).full,
    };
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

    // Stop every pending timer first, so a cancelled rule can never fire again.
    disarm(schedule.id);

    // If prices are currently applied, put them back before cancelling.
    await revertScheduleIfActive(schedule.id);

    await PriceSchedule.update(
      { status: "cancelled", currentlyActive: false },
      { where: { id: schedule.id } },
    );
    return (await PriceSchedule.findByPk(schedule.id)) ?? schedule;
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

    // deviceIds is JSON, not an association - resolve names in one batch.
    const allDeviceIds = [...new Set(schedules.flatMap((s) => s.deviceIds))];
    const devices = allDeviceIds.length
      ? await Device.findAll({
          where: { id: { [Op.in]: allDeviceIds } },
          attributes: ["id", "name"],
        })
      : [];
    const deviceNameById = new Map(devices.map((d) => [d.id, d.name]));

    const locationIds = [...new Set(schedules.map((s) => s.locationId))];
    const locations = locationIds.length
      ? await Location.findAll({
          where: { id: { [Op.in]: locationIds } },
          attributes: ["id", "name", "vipDiscountPercent"],
        })
      : [];
    const locationById = new Map(locations.map((l) => [l.id, l]));

    const now = new Date();
    return schedules.map((s) => {
      const branch = locationById.get(s.locationId);
      const tz = s.timezone || serverTimeZone();
      const base = s.toJSON() as any;
      let nextRuns: Array<{ startsAt: string; endsAt: string }> = [];
      let liveUntil: string | null = null;
      if (
        s.ruleType === "recurring" &&
        !["cancelled", "reverted"].includes(s.status)
      ) {
        const spec = specOf(s);
        nextRuns = upcomingWindows(spec, now, 3).map((w) => ({
          startsAt: w.start.toISOString(),
          endsAt: w.end.toISOString(),
        }));
        const live = activeWindowAt(spec, now);
        liveUntil = live && s.currentlyActive ? live.end.toISOString() : null;
      }
      return {
        ...base,
        startTime: s.startTime ? normalizeTime(s.startTime) : null,
        endTime: s.endTime ? normalizeTime(s.endTime) : null,
        vipMode: resolveVipMode(s),
        deviceNames: s.deviceIds.map(
          (id) => deviceNameById.get(id) || "Unknown device",
        ),
        locationName: branch?.name ?? null,
        timezone: s.timezone,
        timezoneLabel: zoneLabel(tz),
        // Created before time zones were stored: still runs on the server
        // clock (UTC), exactly as it always did.
        usesServerClock: s.ruleType === "recurring" && !s.timezone,
        summary: this.describe(s, branch?.vipDiscountPercent),
        nextRuns,
        liveUntil,
        // never ship the internal snapshot to the browser
        appliedSnapshot: undefined,
      };
    });
  }

  // BACKUP SAFETY-NET ONLY - in normal operation every schedule fires from its
  // own precise timer (priceScheduleTimers.ts). Every step is atomic and
  // idempotent, so running it twice or catching up after a missed tick never
  // double-applies or double-reverts a price.
  async runDueSchedules() {
    await runBackupPoll(new Date());
  }
}

export default new PriceScheduleService();
