// // // import cron from "node-cron";
// // // import priceScheduleService from "../services/priceSchedule.service";
// // // // NEW (Phase 1 - Instant Scheduler) - re-arms every pending/active
// // // // price schedule's precise timer on boot, so execution survives a
// // // // server restart without falling back to waiting for a poll tick.
// // // import { rearmAllActive as rearmPriceSchedules } from "./priceScheduleTimers";
// // // import automationRuleService from "../services/automationRule.service";
// // // import platformService from "../services/platform.service";
// // // import eodEmailService from "../services/eodEmail.service";
// // // import loginLogService from "../services/loginLog.service";
// // // import cashDrawerEmailService from "../services/cashDrawerEmail.service";
// // // import { reconcilePendingOrders } from "../services/payment.service";

// // // let started = false;

// // // export function startScheduler() {
// // //   if (started) return; // guards against double-registration if this ever gets imported twice
// // //   started = true;

// // //   // NEW (Phase 1) - arm every pending/active price schedule's precise
// // //   // timer as early as possible on boot. This is what makes execution
// // //   // exact-second even right after a deploy/restart - anything that
// // //   // was actually due while the server was down fires within moments
// // //   // of this running, not up to a whole poll-tick's worth of extra
// // //   // wait. Failure here shouldn't block the rest of startScheduler().
// // //   rearmPriceSchedules().catch((err) => {
// // //     console.error("[scheduler] price schedule re-arm on startup failed:", err);
// // //   });

// // //   cron.schedule("* * * * *", async () => {
// // //     try {
// // //       await automationRuleService.runDueRules();
// // //     } catch (err) {
// // //       console.error("[scheduler] automation rule tick failed:", err);
// // //     }
// // //     // Daily Sale Report emails. Each internal-tenant branch has its
// // //     // own eod_email_send_time ("HH:MM") - this checks every minute
// // //     // for a match, so one branch can send at 22:00 and another at
// // //     // 23:00 without a separate schedule per branch.
// // //     try {
// // //       const result = await eodEmailService.runDueSends();
// // //       if (result.sent > 0) {
// // //         console.log(
// // //           `[scheduler] EOD email tick: checked ${result.checked}, sent ${result.sent}`,
// // //         );
// // //       }
// // //     } catch (err) {
// // //       console.error("[scheduler] EOD email tick failed:", err);
// // //     }
// // //     // NEW - Cash Drawer Daily Report emails. Genuinely independent of
// // //     // the EOD-email tick above - each branch has its own
// // //     // cash_drawer_email_send_time, so it can fire at a completely
// // //     // different minute (or never, if disabled) regardless of when
// // //     // that same branch's EOD email goes out.
// // //     try {
// // //       const result = await cashDrawerEmailService.runDueSends();
// // //       if (result.sent > 0) {
// // //         console.log(
// // //           `[scheduler] Cash Drawer email tick: checked ${result.checked}, sent ${result.sent}`,
// // //         );
// // //       }
// // //     } catch (err) {
// // //       console.error("[scheduler] Cash Drawer email tick failed:", err);
// // //     }
// // //   });

// // //   // FIXED (Phase 1 - Instant Scheduler) - price schedules used to be
// // //   // checked inside the shared once-a-minute tick above, which was the
// // //   // PRIMARY (and only) way they ever fired - meaning up to ~60s of
// // //   // lag, worse under load. They now fire instantly from their own
// // //   // precise, per-schedule timer (priceScheduleTimers.ts, armed the
// // //   // moment a schedule is created, and re-armed on boot above). This
// // //   // tick is now only a SAFETY NET for the rare case a timer never got
// // //   // armed (a bug, or a crash in the exact wrong instant) - slowed
// // //   // down to every 3 minutes since it's no longer doing the real work.
// // //   cron.schedule("*/3 * * * *", async () => {
// // //     try {
// // //       await priceScheduleService.runDueSchedules();
// // //     } catch (err) {
// // //       console.error("[scheduler] price schedule safety-net tick failed:", err);
// // //     }
// // //   });

// // //   // CRITICAL - online payment reconciliation. Without this, ANY
// // //   // payment whose webhook is lost, delayed, or never sent at all
// // //   // (customer's internet dies at the wrong moment, our server happens
// // //   // to be mid-restart when the webhook arrives, Razorpay's one
// // //   // delivery attempt fails, etc.) stays stuck "pending" FOREVER with
// // //   // nobody ever finding out the customer actually paid - this was
// // //   // previously built (payment.service.ts's reconcilePendingOrders)
// // //   // but never actually scheduled anywhere, which made it dead code.
// // //   // Every 5 minutes - frequent enough that a stuck payment is caught
// // //   // and credited within minutes of its 15-minute expiry window
// // //   // closing, not hours.
// // //   cron.schedule("*/5 * * * *", async () => {
// // //     try {
// // //       const result = await reconcilePendingOrders();
// // //       if (result.checked > 0) {
// // //         console.log(
// // //           `[scheduler] payment reconciliation: checked ${result.checked}, credited ${result.credited}, failed ${result.failed}, expired ${result.expired}`,
// // //         );
// // //       }
// // //     } catch (err) {
// // //       console.error("[scheduler] payment reconciliation tick failed:", err);
// // //     }
// // //   });

// // //   // Subscription expiry reminders. Runs once daily at 9am, not every
// // //   // minute like the ticks above - there's no need to re-check
// // //   // hundreds of tenants' expiry dates 1,440 times a day when the
// // //   // answer only meaningfully changes once every 24 hours.
// // //   cron.schedule("0 9 * * *", async () => {
// // //     try {
// // //       const result = await platformService.checkExpiringSubscriptions();
// // //       console.log(
// // //         `[scheduler] subscription reminders: checked ${result.checked}, sent ${result.sent}, failed ${result.failed}`,
// // //       );
// // //     } catch (err) {
// // //       console.error("[scheduler] subscription reminder tick failed:", err);
// // //     }
// // //   });

// // //   // login_logs cleanup. Runs once daily at 3am - retention is
// // //   // per-tenant (tenant.loginLogRetentionDays), loginLogService.
// // //   // cleanupExpiredLogs() loops over every tenant's own setting rather
// // //   // than applying one global number.
// // //   cron.schedule("0 3 * * *", async () => {
// // //     try {
// // //       const result = await loginLogService.cleanupExpiredLogs();
// // //       if (result.deletedCount > 0) {
// // //         console.log(
// // //           `[scheduler] login_logs cleanup: deleted ${result.deletedCount} rows across ${result.tenantsProcessed} tenants (per-tenant retention)`,
// // //         );
// // //       }
// // //     } catch (err) {
// // //       console.error("[scheduler] login_logs cleanup failed:", err);
// // //     }
// // //   });

// // //   console.log(
// // //     "[scheduler] started - price schedules fire instantly via precise timers (safety-net poll every 3 minutes), automation rules checked every minute, EOD emails every minute (per-branch time), Cash Drawer emails every minute (per-branch time), payment reconciliation every 5 minutes, subscription reminders daily at 9am, login-log cleanup daily at 3am",
// // //   );
// // // }

// // import cron from "node-cron";
// // import priceScheduleService from "../services/priceSchedule.service";
// // // NEW (Phase 1 - Instant Scheduler) - re-arms every pending/active
// // // price schedule's precise timer on boot, so execution survives a
// // // server restart without falling back to waiting for a poll tick.
// // import { rearmAllActive as rearmPriceSchedules } from "./priceScheduleTimers";
// // import automationRuleService from "../services/automationRule.service";
// // import platformService from "../services/platform.service";
// // import eodEmailService from "../services/eodEmail.service";
// // import loginLogService from "../services/loginLog.service";
// // import cashDrawerEmailService from "../services/cashDrawerEmail.service";
// // import birthdayWishService from "../services/birthdayWish.service";
// // import { reconcilePendingOrders } from "../services/payment.service";

// // let started = false;

// // export function startScheduler() {
// //   if (started) return; // guards against double-registration if this ever gets imported twice
// //   started = true;

// //   // NEW (Phase 1) - arm every pending/active price schedule's precise
// //   // timer as early as possible on boot. This is what makes execution
// //   // exact-second even right after a deploy/restart - anything that
// //   // was actually due while the server was down fires within moments
// //   // of this running, not up to a whole poll-tick's worth of extra
// //   // wait. Failure here shouldn't block the rest of startScheduler().
// //   rearmPriceSchedules().catch((err) => {
// //     console.error("[scheduler] price schedule re-arm on startup failed:", err);
// //   });

// //   cron.schedule("* * * * *", async () => {
// //     try {
// //       await automationRuleService.runDueRules();
// //     } catch (err) {
// //       console.error("[scheduler] automation rule tick failed:", err);
// //     }
// //     // Daily Sale Report emails. Each internal-tenant branch has its
// //     // own eod_email_send_time ("HH:MM") - this checks every minute
// //     // for a match, so one branch can send at 22:00 and another at
// //     // 23:00 without a separate schedule per branch.
// //     try {
// //       const result = await eodEmailService.runDueSends();
// //       if (result.sent > 0) {
// //         console.log(
// //           `[scheduler] EOD email tick: checked ${result.checked}, sent ${result.sent}`,
// //         );
// //       }
// //     } catch (err) {
// //       console.error("[scheduler] EOD email tick failed:", err);
// //     }
// //     // NEW - Cash Drawer Daily Report emails. Genuinely independent of
// //     // the EOD-email tick above - each branch has its own
// //     // cash_drawer_email_send_time, so it can fire at a completely
// //     // different minute (or never, if disabled) regardless of when
// //     // that same branch's EOD email goes out.
// //     try {
// //       const result = await cashDrawerEmailService.runDueSends();
// //       if (result.sent > 0) {
// //         console.log(
// //           `[scheduler] Cash Drawer email tick: checked ${result.checked}, sent ${result.sent}`,
// //         );
// //       }
// //     } catch (err) {
// //       console.error("[scheduler] Cash Drawer email tick failed:", err);
// //     }
// //   });

// //   // FIXED (Phase 1 - Instant Scheduler) - price schedules used to be
// //   // checked inside the shared once-a-minute tick above, which was the
// //   // PRIMARY (and only) way they ever fired - meaning up to ~60s of
// //   // lag, worse under load. They now fire instantly from their own
// //   // precise, per-schedule timer (priceScheduleTimers.ts, armed the
// //   // moment a schedule is created, and re-armed on boot above). This
// //   // tick is now only a SAFETY NET for the rare case a timer never got
// //   // armed (a bug, or a crash in the exact wrong instant) - slowed
// //   // down to every 3 minutes since it's no longer doing the real work.
// //   cron.schedule("*/3 * * * *", async () => {
// //     try {
// //       await priceScheduleService.runDueSchedules();
// //     } catch (err) {
// //       console.error("[scheduler] price schedule safety-net tick failed:", err);
// //     }
// //   });

// //   // CRITICAL - online payment reconciliation. Without this, ANY
// //   // payment whose webhook is lost, delayed, or never sent at all
// //   // (customer's internet dies at the wrong moment, our server happens
// //   // to be mid-restart when the webhook arrives, Razorpay's one
// //   // delivery attempt fails, etc.) stays stuck "pending" FOREVER with
// //   // nobody ever finding out the customer actually paid - this was
// //   // previously built (payment.service.ts's reconcilePendingOrders)
// //   // but never actually scheduled anywhere, which made it dead code.
// //   // Every 5 minutes - frequent enough that a stuck payment is caught
// //   // and credited within minutes of its 15-minute expiry window
// //   // closing, not hours.
// //   cron.schedule("*/5 * * * *", async () => {
// //     try {
// //       const result = await reconcilePendingOrders();
// //       if (result.checked > 0) {
// //         console.log(
// //           `[scheduler] payment reconciliation: checked ${result.checked}, credited ${result.credited}, failed ${result.failed}, expired ${result.expired}`,
// //         );
// //       }
// //     } catch (err) {
// //       console.error("[scheduler] payment reconciliation tick failed:", err);
// //     }
// //   });

// //   // Subscription expiry reminders. Runs once daily at 9am, not every
// //   // minute like the ticks above - there's no need to re-check
// //   // hundreds of tenants' expiry dates 1,440 times a day when the
// //   // answer only meaningfully changes once every 24 hours.
// //   cron.schedule("0 9 * * *", async () => {
// //     try {
// //       const result = await platformService.checkExpiringSubscriptions();
// //       console.log(
// //         `[scheduler] subscription reminders: checked ${result.checked}, sent ${result.sent}, failed ${result.failed}`,
// //       );
// //     } catch (err) {
// //       console.error("[scheduler] subscription reminder tick failed:", err);
// //     }
// //   });

// //   // Birthday wishes (WhatsApp party invitation N days before a birthday).
// //   // Ticks every 15 minutes but only does real work between 10:00 and
// //   // 19:59 IST, for tenants that switched it on. Re-running is harmless:
// //   // birthday_wish_log's UNIQUE(customer, year) key guarantees one message
// //   // per birthday, and a restart simply lets the next tick finish the day.
// //   cron.schedule("*/15 * * * *", async () => {
// //     try {
// //       await birthdayWishService.runDueTick();
// //     } catch (err) {
// //       console.error("[scheduler] birthday wish tick failed:", err);
// //     }
// //   });

// //   // login_logs cleanup. Runs once daily at 3am - retention is
// //   // per-tenant (tenant.loginLogRetentionDays), loginLogService.
// //   // cleanupExpiredLogs() loops over every tenant's own setting rather
// //   // than applying one global number.
// //   cron.schedule("0 3 * * *", async () => {
// //     try {
// //       const result = await loginLogService.cleanupExpiredLogs();
// //       if (result.deletedCount > 0) {
// //         console.log(
// //           `[scheduler] login_logs cleanup: deleted ${result.deletedCount} rows across ${result.tenantsProcessed} tenants (per-tenant retention)`,
// //         );
// //       }
// //     } catch (err) {
// //       console.error("[scheduler] login_logs cleanup failed:", err);
// //     }
// //   });

// //   console.log(
// //     "[scheduler] started - price schedules fire instantly via precise timers (safety-net poll every 3 minutes), automation rules checked every minute, EOD emails every minute (per-branch time), Cash Drawer emails every minute (per-branch time), payment reconciliation every 5 minutes, subscription reminders daily at 9am, birthday wishes every 15 minutes (10:00-19:59 IST window), login-log cleanup daily at 3am",
// //   );
// // }

// // import cron from "node-cron";
// // import priceScheduleService from "../services/priceSchedule.service";
// // // NEW (Phase 1 - Instant Scheduler) - re-arms every pending/active
// // // price schedule's precise timer on boot, so execution survives a
// // // server restart without falling back to waiting for a poll tick.
// // import { rearmAllActive as rearmPriceSchedules } from "./priceScheduleTimers";
// // import automationRuleService from "../services/automationRule.service";
// // import platformService from "../services/platform.service";
// // import eodEmailService from "../services/eodEmail.service";
// // import loginLogService from "../services/loginLog.service";
// // import cashDrawerEmailService from "../services/cashDrawerEmail.service";
// // import { reconcilePendingOrders } from "../services/payment.service";

// // let started = false;

// // export function startScheduler() {
// //   if (started) return; // guards against double-registration if this ever gets imported twice
// //   started = true;

// //   // NEW (Phase 1) - arm every pending/active price schedule's precise
// //   // timer as early as possible on boot. This is what makes execution
// //   // exact-second even right after a deploy/restart - anything that
// //   // was actually due while the server was down fires within moments
// //   // of this running, not up to a whole poll-tick's worth of extra
// //   // wait. Failure here shouldn't block the rest of startScheduler().
// //   rearmPriceSchedules().catch((err) => {
// //     console.error("[scheduler] price schedule re-arm on startup failed:", err);
// //   });

// //   cron.schedule("* * * * *", async () => {
// //     try {
// //       await automationRuleService.runDueRules();
// //     } catch (err) {
// //       console.error("[scheduler] automation rule tick failed:", err);
// //     }
// //     // Daily Sale Report emails. Each internal-tenant branch has its
// //     // own eod_email_send_time ("HH:MM") - this checks every minute
// //     // for a match, so one branch can send at 22:00 and another at
// //     // 23:00 without a separate schedule per branch.
// //     try {
// //       const result = await eodEmailService.runDueSends();
// //       if (result.sent > 0) {
// //         console.log(
// //           `[scheduler] EOD email tick: checked ${result.checked}, sent ${result.sent}`,
// //         );
// //       }
// //     } catch (err) {
// //       console.error("[scheduler] EOD email tick failed:", err);
// //     }
// //     // NEW - Cash Drawer Daily Report emails. Genuinely independent of
// //     // the EOD-email tick above - each branch has its own
// //     // cash_drawer_email_send_time, so it can fire at a completely
// //     // different minute (or never, if disabled) regardless of when
// //     // that same branch's EOD email goes out.
// //     try {
// //       const result = await cashDrawerEmailService.runDueSends();
// //       if (result.sent > 0) {
// //         console.log(
// //           `[scheduler] Cash Drawer email tick: checked ${result.checked}, sent ${result.sent}`,
// //         );
// //       }
// //     } catch (err) {
// //       console.error("[scheduler] Cash Drawer email tick failed:", err);
// //     }
// //   });

// //   // FIXED (Phase 1 - Instant Scheduler) - price schedules used to be
// //   // checked inside the shared once-a-minute tick above, which was the
// //   // PRIMARY (and only) way they ever fired - meaning up to ~60s of
// //   // lag, worse under load. They now fire instantly from their own
// //   // precise, per-schedule timer (priceScheduleTimers.ts, armed the
// //   // moment a schedule is created, and re-armed on boot above). This
// //   // tick is now only a SAFETY NET for the rare case a timer never got
// //   // armed (a bug, or a crash in the exact wrong instant) - slowed
// //   // down to every 3 minutes since it's no longer doing the real work.
// //   cron.schedule("*/3 * * * *", async () => {
// //     try {
// //       await priceScheduleService.runDueSchedules();
// //     } catch (err) {
// //       console.error("[scheduler] price schedule safety-net tick failed:", err);
// //     }
// //   });

// //   // CRITICAL - online payment reconciliation. Without this, ANY
// //   // payment whose webhook is lost, delayed, or never sent at all
// //   // (customer's internet dies at the wrong moment, our server happens
// //   // to be mid-restart when the webhook arrives, Razorpay's one
// //   // delivery attempt fails, etc.) stays stuck "pending" FOREVER with
// //   // nobody ever finding out the customer actually paid - this was
// //   // previously built (payment.service.ts's reconcilePendingOrders)
// //   // but never actually scheduled anywhere, which made it dead code.
// //   // Every 5 minutes - frequent enough that a stuck payment is caught
// //   // and credited within minutes of its 15-minute expiry window
// //   // closing, not hours.
// //   cron.schedule("*/5 * * * *", async () => {
// //     try {
// //       const result = await reconcilePendingOrders();
// //       if (result.checked > 0) {
// //         console.log(
// //           `[scheduler] payment reconciliation: checked ${result.checked}, credited ${result.credited}, failed ${result.failed}, expired ${result.expired}`,
// //         );
// //       }
// //     } catch (err) {
// //       console.error("[scheduler] payment reconciliation tick failed:", err);
// //     }
// //   });

// //   // Subscription expiry reminders. Runs once daily at 9am, not every
// //   // minute like the ticks above - there's no need to re-check
// //   // hundreds of tenants' expiry dates 1,440 times a day when the
// //   // answer only meaningfully changes once every 24 hours.
// //   cron.schedule("0 9 * * *", async () => {
// //     try {
// //       const result = await platformService.checkExpiringSubscriptions();
// //       console.log(
// //         `[scheduler] subscription reminders: checked ${result.checked}, sent ${result.sent}, failed ${result.failed}`,
// //       );
// //     } catch (err) {
// //       console.error("[scheduler] subscription reminder tick failed:", err);
// //     }
// //   });

// //   // login_logs cleanup. Runs once daily at 3am - retention is
// //   // per-tenant (tenant.loginLogRetentionDays), loginLogService.
// //   // cleanupExpiredLogs() loops over every tenant's own setting rather
// //   // than applying one global number.
// //   cron.schedule("0 3 * * *", async () => {
// //     try {
// //       const result = await loginLogService.cleanupExpiredLogs();
// //       if (result.deletedCount > 0) {
// //         console.log(
// //           `[scheduler] login_logs cleanup: deleted ${result.deletedCount} rows across ${result.tenantsProcessed} tenants (per-tenant retention)`,
// //         );
// //       }
// //     } catch (err) {
// //       console.error("[scheduler] login_logs cleanup failed:", err);
// //     }
// //   });

// //   console.log(
// //     "[scheduler] started - price schedules fire instantly via precise timers (safety-net poll every 3 minutes), automation rules checked every minute, EOD emails every minute (per-branch time), Cash Drawer emails every minute (per-branch time), payment reconciliation every 5 minutes, subscription reminders daily at 9am, login-log cleanup daily at 3am",
// //   );
// // }

// import cron from "node-cron";
// import priceScheduleService from "../services/priceSchedule.service";
// // NEW (Phase 1 - Instant Scheduler) - re-arms every pending/active
// // price schedule's precise timer on boot, so execution survives a
// // server restart without falling back to waiting for a poll tick.
// import { rearmAllActive as rearmPriceSchedules } from "./priceScheduleTimers";
// import automationRuleService from "../services/automationRule.service";
// import platformService from "../services/platform.service";
// import eodEmailService from "../services/eodEmail.service";
// import loginLogService from "../services/loginLog.service";
// import cashDrawerEmailService from "../services/cashDrawerEmail.service";
// import periodicReportService from "../services/periodicReport.service";
// import birthdayWishService from "../services/birthdayWish.service";
// import { reconcilePendingOrders } from "../services/payment.service";

// let started = false;

// export function startScheduler() {
//   if (started) return; // guards against double-registration if this ever gets imported twice
//   started = true;

//   // NEW (Phase 1) - arm every pending/active price schedule's precise
//   // timer as early as possible on boot. This is what makes execution
//   // exact-second even right after a deploy/restart - anything that
//   // was actually due while the server was down fires within moments
//   // of this running, not up to a whole poll-tick's worth of extra
//   // wait. Failure here shouldn't block the rest of startScheduler().
//   rearmPriceSchedules().catch((err) => {
//     console.error("[scheduler] price schedule re-arm on startup failed:", err);
//   });

//   cron.schedule("* * * * *", async () => {
//     try {
//       await automationRuleService.runDueRules();
//     } catch (err) {
//       console.error("[scheduler] automation rule tick failed:", err);
//     }
//     // Daily Sale Report emails. Each internal-tenant branch has its
//     // own eod_email_send_time ("HH:MM") - this checks every minute
//     // for a match, so one branch can send at 22:00 and another at
//     // 23:00 without a separate schedule per branch.
//     try {
//       const result = await eodEmailService.runDueSends();
//       if (result.sent > 0) {
//         console.log(
//           `[scheduler] EOD email tick: checked ${result.checked}, sent ${result.sent}`,
//         );
//       }
//     } catch (err) {
//       console.error("[scheduler] EOD email tick failed:", err);
//     }
//     // NEW - Cash Drawer Daily Report emails. Genuinely independent of
//     // the EOD-email tick above - each branch has its own
//     // cash_drawer_email_send_time, so it can fire at a completely
//     // different minute (or never, if disabled) regardless of when
//     // that same branch's EOD email goes out.
//     try {
//       const result = await cashDrawerEmailService.runDueSends();
//       if (result.sent > 0) {
//         console.log(
//           `[scheduler] Cash Drawer email tick: checked ${result.checked}, sent ${result.sent}`,
//         );
//       }
//     } catch (err) {
//       console.error("[scheduler] Cash Drawer email tick failed:", err);
//     }
//     try {
//       const result = await periodicReportService.runDueSends();
//       if (result.sent > 0) {
//         console.log(
//           `[scheduler] Periodic report tick: checked ${result.checked}, sent ${result.sent}`,
//         );
//       }
//     } catch (err) {
//       console.error("[scheduler] Periodic report tick failed:", err);
//     }
//   });

//   // FIXED (Phase 1 - Instant Scheduler) - price schedules used to be
//   // checked inside the shared once-a-minute tick above, which was the
//   // PRIMARY (and only) way they ever fired - meaning up to ~60s of
//   // lag, worse under load. They now fire instantly from their own
//   // precise, per-schedule timer (priceScheduleTimers.ts, armed the
//   // moment a schedule is created, and re-armed on boot above). This
//   // tick is now only a SAFETY NET for the rare case a timer never got
//   // armed (a bug, or a crash in the exact wrong instant) - slowed
//   // down to every 3 minutes since it's no longer doing the real work.
//   cron.schedule("*/3 * * * *", async () => {
//     try {
//       await priceScheduleService.runDueSchedules();
//     } catch (err) {
//       console.error("[scheduler] price schedule safety-net tick failed:", err);
//     }
//   });

//   // CRITICAL - online payment reconciliation. Without this, ANY
//   // payment whose webhook is lost, delayed, or never sent at all
//   // (customer's internet dies at the wrong moment, our server happens
//   // to be mid-restart when the webhook arrives, Razorpay's one
//   // delivery attempt fails, etc.) stays stuck "pending" FOREVER with
//   // nobody ever finding out the customer actually paid - this was
//   // previously built (payment.service.ts's reconcilePendingOrders)
//   // but never actually scheduled anywhere, which made it dead code.
//   // Every 5 minutes - frequent enough that a stuck payment is caught
//   // and credited within minutes of its 15-minute expiry window
//   // closing, not hours.
//   cron.schedule("*/5 * * * *", async () => {
//     try {
//       const result = await reconcilePendingOrders();
//       if (result.checked > 0) {
//         console.log(
//           `[scheduler] payment reconciliation: checked ${result.checked}, credited ${result.credited}, failed ${result.failed}, expired ${result.expired}`,
//         );
//       }
//     } catch (err) {
//       console.error("[scheduler] payment reconciliation tick failed:", err);
//     }
//   });

//   // Subscription expiry reminders. Runs once daily at 9am, not every
//   // minute like the ticks above - there's no need to re-check
//   // hundreds of tenants' expiry dates 1,440 times a day when the
//   // answer only meaningfully changes once every 24 hours.
//   cron.schedule("0 9 * * *", async () => {
//     try {
//       const result = await platformService.checkExpiringSubscriptions();
//       console.log(
//         `[scheduler] subscription reminders: checked ${result.checked}, sent ${result.sent}, failed ${result.failed}`,
//       );
//     } catch (err) {
//       console.error("[scheduler] subscription reminder tick failed:", err);
//     }
//   });

//   // Birthday wishes (WhatsApp party invitation N days before a birthday).
//   // Ticks every 15 minutes but only does real work between 10:00 and
//   // 19:59 IST, for tenants that switched it on. Re-running is harmless:
//   // birthday_wish_log's UNIQUE(customer, year) key guarantees one message
//   // per birthday, and a restart simply lets the next tick finish the day.
//   cron.schedule("*/15 * * * *", async () => {
//     try {
//       await birthdayWishService.runDueTick();
//     } catch (err) {
//       console.error("[scheduler] birthday wish tick failed:", err);
//     }
//   });

//   // login_logs cleanup. Runs once daily at 3am - retention is
//   // per-tenant (tenant.loginLogRetentionDays), loginLogService.
//   // cleanupExpiredLogs() loops over every tenant's own setting rather
//   // than applying one global number.
//   cron.schedule("0 3 * * *", async () => {
//     try {
//       const result = await loginLogService.cleanupExpiredLogs();
//       if (result.deletedCount > 0) {
//         console.log(
//           `[scheduler] login_logs cleanup: deleted ${result.deletedCount} rows across ${result.tenantsProcessed} tenants (per-tenant retention)`,
//         );
//       }
//     } catch (err) {
//       console.error("[scheduler] login_logs cleanup failed:", err);
//     }
//   });

//   console.log(
//     "[scheduler] started - price schedules fire instantly via precise timers (safety-net poll every 3 minutes), automation rules checked every minute, EOD emails every minute (per-branch time), Cash Drawer emails every minute (per-branch time), payment reconciliation every 5 minutes, subscription reminders daily at 9am, birthday wishes every 15 minutes (10:00-19:59 IST window), login-log cleanup daily at 3am",
//   );
// }

// import cron from "node-cron";
// import priceScheduleService from "../services/priceSchedule.service";
// // NEW (Phase 1 - Instant Scheduler) - re-arms every pending/active
// // price schedule's precise timer on boot, so execution survives a
// // server restart without falling back to waiting for a poll tick.
// import { rearmAllActive as rearmPriceSchedules } from "./priceScheduleTimers";
// import automationRuleService from "../services/automationRule.service";
// import platformService from "../services/platform.service";
// import eodEmailService from "../services/eodEmail.service";
// import loginLogService from "../services/loginLog.service";
// import cashDrawerEmailService from "../services/cashDrawerEmail.service";
// import { reconcilePendingOrders } from "../services/payment.service";

// let started = false;

// export function startScheduler() {
//   if (started) return; // guards against double-registration if this ever gets imported twice
//   started = true;

//   // NEW (Phase 1) - arm every pending/active price schedule's precise
//   // timer as early as possible on boot. This is what makes execution
//   // exact-second even right after a deploy/restart - anything that
//   // was actually due while the server was down fires within moments
//   // of this running, not up to a whole poll-tick's worth of extra
//   // wait. Failure here shouldn't block the rest of startScheduler().
//   rearmPriceSchedules().catch((err) => {
//     console.error("[scheduler] price schedule re-arm on startup failed:", err);
//   });

//   cron.schedule("* * * * *", async () => {
//     try {
//       await automationRuleService.runDueRules();
//     } catch (err) {
//       console.error("[scheduler] automation rule tick failed:", err);
//     }
//     // Daily Sale Report emails. Each internal-tenant branch has its
//     // own eod_email_send_time ("HH:MM") - this checks every minute
//     // for a match, so one branch can send at 22:00 and another at
//     // 23:00 without a separate schedule per branch.
//     try {
//       const result = await eodEmailService.runDueSends();
//       if (result.sent > 0) {
//         console.log(
//           `[scheduler] EOD email tick: checked ${result.checked}, sent ${result.sent}`,
//         );
//       }
//     } catch (err) {
//       console.error("[scheduler] EOD email tick failed:", err);
//     }
//     // NEW - Cash Drawer Daily Report emails. Genuinely independent of
//     // the EOD-email tick above - each branch has its own
//     // cash_drawer_email_send_time, so it can fire at a completely
//     // different minute (or never, if disabled) regardless of when
//     // that same branch's EOD email goes out.
//     try {
//       const result = await cashDrawerEmailService.runDueSends();
//       if (result.sent > 0) {
//         console.log(
//           `[scheduler] Cash Drawer email tick: checked ${result.checked}, sent ${result.sent}`,
//         );
//       }
//     } catch (err) {
//       console.error("[scheduler] Cash Drawer email tick failed:", err);
//     }
//   });

//   // FIXED (Phase 1 - Instant Scheduler) - price schedules used to be
//   // checked inside the shared once-a-minute tick above, which was the
//   // PRIMARY (and only) way they ever fired - meaning up to ~60s of
//   // lag, worse under load. They now fire instantly from their own
//   // precise, per-schedule timer (priceScheduleTimers.ts, armed the
//   // moment a schedule is created, and re-armed on boot above). This
//   // tick is now only a SAFETY NET for the rare case a timer never got
//   // armed (a bug, or a crash in the exact wrong instant) - slowed
//   // down to every 3 minutes since it's no longer doing the real work.
//   cron.schedule("*/3 * * * *", async () => {
//     try {
//       await priceScheduleService.runDueSchedules();
//     } catch (err) {
//       console.error("[scheduler] price schedule safety-net tick failed:", err);
//     }
//   });

//   // CRITICAL - online payment reconciliation. Without this, ANY
//   // payment whose webhook is lost, delayed, or never sent at all
//   // (customer's internet dies at the wrong moment, our server happens
//   // to be mid-restart when the webhook arrives, Razorpay's one
//   // delivery attempt fails, etc.) stays stuck "pending" FOREVER with
//   // nobody ever finding out the customer actually paid - this was
//   // previously built (payment.service.ts's reconcilePendingOrders)
//   // but never actually scheduled anywhere, which made it dead code.
//   // Every 5 minutes - frequent enough that a stuck payment is caught
//   // and credited within minutes of its 15-minute expiry window
//   // closing, not hours.
//   cron.schedule("*/5 * * * *", async () => {
//     try {
//       const result = await reconcilePendingOrders();
//       if (result.checked > 0) {
//         console.log(
//           `[scheduler] payment reconciliation: checked ${result.checked}, credited ${result.credited}, failed ${result.failed}, expired ${result.expired}`,
//         );
//       }
//     } catch (err) {
//       console.error("[scheduler] payment reconciliation tick failed:", err);
//     }
//   });

//   // Subscription expiry reminders. Runs once daily at 9am, not every
//   // minute like the ticks above - there's no need to re-check
//   // hundreds of tenants' expiry dates 1,440 times a day when the
//   // answer only meaningfully changes once every 24 hours.
//   cron.schedule("0 9 * * *", async () => {
//     try {
//       const result = await platformService.checkExpiringSubscriptions();
//       console.log(
//         `[scheduler] subscription reminders: checked ${result.checked}, sent ${result.sent}, failed ${result.failed}`,
//       );
//     } catch (err) {
//       console.error("[scheduler] subscription reminder tick failed:", err);
//     }
//   });

//   // login_logs cleanup. Runs once daily at 3am - retention is
//   // per-tenant (tenant.loginLogRetentionDays), loginLogService.
//   // cleanupExpiredLogs() loops over every tenant's own setting rather
//   // than applying one global number.
//   cron.schedule("0 3 * * *", async () => {
//     try {
//       const result = await loginLogService.cleanupExpiredLogs();
//       if (result.deletedCount > 0) {
//         console.log(
//           `[scheduler] login_logs cleanup: deleted ${result.deletedCount} rows across ${result.tenantsProcessed} tenants (per-tenant retention)`,
//         );
//       }
//     } catch (err) {
//       console.error("[scheduler] login_logs cleanup failed:", err);
//     }
//   });

//   console.log(
//     "[scheduler] started - price schedules fire instantly via precise timers (safety-net poll every 3 minutes), automation rules checked every minute, EOD emails every minute (per-branch time), Cash Drawer emails every minute (per-branch time), payment reconciliation every 5 minutes, subscription reminders daily at 9am, login-log cleanup daily at 3am",
//   );
// }

import cron from "node-cron";
import priceScheduleService from "../services/priceSchedule.service";
// NEW (Phase 1 - Instant Scheduler) - re-arms every pending/active
// price schedule's precise timer on boot, so execution survives a
// server restart without falling back to waiting for a poll tick.
import { rearmAllActive as rearmPriceSchedules } from "./priceScheduleTimers";
import automationRuleService from "../services/automationRule.service";
import platformService from "../services/platform.service";
import eodEmailService from "../services/eodEmail.service";
import loginLogService from "../services/loginLog.service";
import cashDrawerEmailService from "../services/cashDrawerEmail.service";
import periodicReportService from "../services/periodicReport.service";
import birthdayWishService from "../services/birthdayWish.service";
import { reconcilePendingOrders } from "../services/payment.service";
import supportService from "../services/support.service";
import liveAccessService from "../services/liveAccess.service";

let started = false;

export function startScheduler() {
  if (started) return; // guards against double-registration if this ever gets imported twice
  started = true;

  // NEW (Phase 1) - arm every pending/active price schedule's precise
  // timer as early as possible on boot. This is what makes execution
  // exact-second even right after a deploy/restart - anything that
  // was actually due while the server was down fires within moments
  // of this running, not up to a whole poll-tick's worth of extra
  // wait. Failure here shouldn't block the rest of startScheduler().
  rearmPriceSchedules().catch((err) => {
    console.error("[scheduler] price schedule re-arm on startup failed:", err);
  });

  cron.schedule("* * * * *", async () => {
    try {
      await automationRuleService.runDueRules();
    } catch (err) {
      console.error("[scheduler] automation rule tick failed:", err);
    }
    // Daily Sale Report emails. Each internal-tenant branch has its
    // own eod_email_send_time ("HH:MM") - this checks every minute
    // for a match, so one branch can send at 22:00 and another at
    // 23:00 without a separate schedule per branch.
    try {
      const result = await eodEmailService.runDueSends();
      if (result.sent > 0) {
        console.log(
          `[scheduler] EOD email tick: checked ${result.checked}, sent ${result.sent}`,
        );
      }
    } catch (err) {
      console.error("[scheduler] EOD email tick failed:", err);
    }
    // NEW - Cash Drawer Daily Report emails. Genuinely independent of
    // the EOD-email tick above - each branch has its own
    // cash_drawer_email_send_time, so it can fire at a completely
    // different minute (or never, if disabled) regardless of when
    // that same branch's EOD email goes out.
    try {
      const result = await cashDrawerEmailService.runDueSends();
      if (result.sent > 0) {
        console.log(
          `[scheduler] Cash Drawer email tick: checked ${result.checked}, sent ${result.sent}`,
        );
      }
    } catch (err) {
      console.error("[scheduler] Cash Drawer email tick failed:", err);
    }
    try {
      const result = await periodicReportService.runDueSends();
      if (result.sent > 0) {
        console.log(
          `[scheduler] Periodic report tick: checked ${result.checked}, sent ${result.sent}`,
        );
      }
    } catch (err) {
      console.error("[scheduler] Periodic report tick failed:", err);
    }
  });

  // FIXED (Phase 1 - Instant Scheduler) - price schedules used to be
  // checked inside the shared once-a-minute tick above, which was the
  // PRIMARY (and only) way they ever fired - meaning up to ~60s of
  // lag, worse under load. They now fire instantly from their own
  // precise, per-schedule timer (priceScheduleTimers.ts, armed the
  // moment a schedule is created, and re-armed on boot above). This
  // tick is now only a SAFETY NET for the rare case a timer never got
  // armed (a bug, or a crash in the exact wrong instant) - slowed
  // down to every 3 minutes since it's no longer doing the real work.
  // Support Center: expire stale live-access requests every 2 minutes, and
  // (every 10 minutes) overdue-ticket alerts, "waiting on you" reminders and
  // auto-closing tickets that stayed resolved for 7 days.
  cron.schedule("*/2 * * * *", async () => {
    try {
      await liveAccessService.expireDue();
    } catch (err) {
      console.error("[scheduler] live access expiry failed:", err);
    }
  });
  cron.schedule("*/10 * * * *", async () => {
    try {
      await supportService.runMaintenance();
    } catch (err) {
      console.error("[scheduler] support maintenance failed:", err);
    }
  });

  cron.schedule("*/3 * * * *", async () => {
    try {
      await priceScheduleService.runDueSchedules();
    } catch (err) {
      console.error("[scheduler] price schedule safety-net tick failed:", err);
    }
  });

  // CRITICAL - online payment reconciliation. Without this, ANY
  // payment whose webhook is lost, delayed, or never sent at all
  // (customer's internet dies at the wrong moment, our server happens
  // to be mid-restart when the webhook arrives, Razorpay's one
  // delivery attempt fails, etc.) stays stuck "pending" FOREVER with
  // nobody ever finding out the customer actually paid - this was
  // previously built (payment.service.ts's reconcilePendingOrders)
  // but never actually scheduled anywhere, which made it dead code.
  // Every 5 minutes - frequent enough that a stuck payment is caught
  // and credited within minutes of its 15-minute expiry window
  // closing, not hours.
  cron.schedule("*/5 * * * *", async () => {
    try {
      const result = await reconcilePendingOrders();
      if (result.checked > 0) {
        console.log(
          `[scheduler] payment reconciliation: checked ${result.checked}, credited ${result.credited}, failed ${result.failed}, expired ${result.expired}`,
        );
      }
    } catch (err) {
      console.error("[scheduler] payment reconciliation tick failed:", err);
    }
  });

  // Subscription expiry reminders. Runs once daily at 9am, not every
  // minute like the ticks above - there's no need to re-check
  // hundreds of tenants' expiry dates 1,440 times a day when the
  // answer only meaningfully changes once every 24 hours.
  cron.schedule("0 9 * * *", async () => {
    try {
      const result = await platformService.checkExpiringSubscriptions();
      console.log(
        `[scheduler] subscription reminders: checked ${result.checked}, sent ${result.sent}, failed ${result.failed}`,
      );
    } catch (err) {
      console.error("[scheduler] subscription reminder tick failed:", err);
    }
  });

  // Birthday wishes (WhatsApp party invitation N days before a birthday).
  // Ticks every 15 minutes but only does real work between 10:00 and
  // 19:59 IST, for tenants that switched it on. Re-running is harmless:
  // birthday_wish_log's UNIQUE(customer, year) key guarantees one message
  // per birthday, and a restart simply lets the next tick finish the day.
  cron.schedule("*/15 * * * *", async () => {
    try {
      await birthdayWishService.runDueTick();
    } catch (err) {
      console.error("[scheduler] birthday wish tick failed:", err);
    }
  });

  // login_logs cleanup. Runs once daily at 3am - retention is
  // per-tenant (tenant.loginLogRetentionDays), loginLogService.
  // cleanupExpiredLogs() loops over every tenant's own setting rather
  // than applying one global number.
  cron.schedule("0 3 * * *", async () => {
    try {
      const result = await loginLogService.cleanupExpiredLogs();
      if (result.deletedCount > 0) {
        console.log(
          `[scheduler] login_logs cleanup: deleted ${result.deletedCount} rows across ${result.tenantsProcessed} tenants (per-tenant retention)`,
        );
      }
    } catch (err) {
      console.error("[scheduler] login_logs cleanup failed:", err);
    }
  });

  console.log(
    "[scheduler] started - price schedules fire instantly via precise timers (safety-net poll every 3 minutes), automation rules checked every minute, EOD emails every minute (per-branch time), Cash Drawer emails every minute (per-branch time), payment reconciliation every 5 minutes, subscription reminders daily at 9am, birthday wishes every 15 minutes (10:00-19:59 IST window), login-log cleanup daily at 3am",
  );
}
