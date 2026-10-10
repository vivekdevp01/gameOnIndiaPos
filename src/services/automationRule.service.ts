// // // import { Op } from "sequelize";
// // // import CronExpressionParser from "cron-parser";
// // // import AutomationRule from "../db/models/automationRule";
// // // import AutomationRunLog from "../db/models/automationRunLog";
// // // import Booking from "../db/models/booking";
// // // import Employee from "../db/models/employee";
// // // import EmployeeAttendance from "../db/models/employeeAttendance";
// // // import Package from "../db/models/package";
// // // import WalletTransaction from "../db/models/walletTransaction";
// // // import {
// // //   BadRequestError,
// // //   ForbiddenError,
// // //   NotFoundError,
// // // } from "../utils/errors/app.error";
// // // import {
// // //   CreateRecurringRuleDTO,
// // //   SchedulePackageWindowDTO,
// // //   ListAutomationRulesDTO,
// // // } from "../dto/automationRule.dto";

// // // interface CreatorContext {
// // //   tenantId: string;
// // //   userId: string;
// // //   role: string;
// // //   locationIds: string[];
// // // }

// // // class AutomationRuleService {
// // //   private async assertLocationAllowed(
// // //     creator: CreatorContext,
// // //     locationId: string | null,
// // //   ) {
// // //     if (!locationId) {
// // //       // Tenant-wide rule (e.g. one EOD job covering every branch) -
// // //       // only a superadmin can create something that broad.
// // //       if (creator.role !== "tenant_super_admin") {
// // //         throw new ForbiddenError(
// // //           "Only a superadmin can create a tenant-wide rule",
// // //         );
// // //       }
// // //       return;
// // //     }
// // //     if (
// // //       creator.role !== "tenant_super_admin" &&
// // //       !creator.locationIds.includes(locationId)
// // //     ) {
// // //       throw new ForbiddenError("You can only automate your own branch");
// // //     }
// // //   }

// // //   async createRecurringRule(
// // //     creator: CreatorContext,
// // //     data: CreateRecurringRuleDTO,
// // //   ) {
// // //     const locationId = data.locationId ?? null;
// // //     await this.assertLocationAllowed(creator, locationId);

// // //     try {
// // //       CronExpressionParser.parse(data.cronExpression);
// // //     } catch {
// // //       throw new BadRequestError("That cron expression isn't valid");
// // //     }

// // //     return AutomationRule.create({
// // //       tenantId: creator.tenantId,
// // //       locationId,
// // //       jobType: data.jobType,
// // //       config: data.config,
// // //       scheduleType: "recurring",
// // //       cronExpression: data.cronExpression,
// // //       runAt: null,
// // //       status: "active",
// // //       createdBy: creator.userId,
// // //     } as any);
// // //   }

// // //   // Creates the linked activate+deactivate pair from one request - a
// // //   // store manager thinks of "Summer Special runs June 1 to Aug 31" as
// // //   // one action, even though the cron runner needs two independent,
// // //   // one-off rules to actually execute it.
// // //   async schedulePackageWindow(
// // //     creator: CreatorContext,
// // //     data: SchedulePackageWindowDTO,
// // //   ) {
// // //     const locationId =
// // //       creator.role === "tenant_super_admin"
// // //         ? (data.locationId ?? null)
// // //         : creator.locationIds[0];
// // //     if (locationId) await this.assertLocationAllowed(creator, locationId);

// // //     const pkg = await Package.findOne({
// // //       where: { id: data.packageId, tenantId: creator.tenantId },
// // //     });
// // //     if (!pkg) throw new NotFoundError("Package not found");

// // //     const activateRule = await AutomationRule.create({
// // //       tenantId: creator.tenantId,
// // //       locationId,
// // //       jobType: "package_activate",
// // //       config: { packageId: data.packageId },
// // //       scheduleType: "one_off",
// // //       cronExpression: null,
// // //       runAt: new Date(data.activateAt),
// // //       status: "active",
// // //       createdBy: creator.userId,
// // //     } as any);

// // //     const deactivateRule = await AutomationRule.create({
// // //       tenantId: creator.tenantId,
// // //       locationId,
// // //       jobType: "package_deactivate",
// // //       config: { packageId: data.packageId },
// // //       scheduleType: "one_off",
// // //       cronExpression: null,
// // //       runAt: new Date(data.deactivateAt),
// // //       status: "active",
// // //       createdBy: creator.userId,
// // //     } as any);

// // //     return { activateRule, deactivateRule };
// // //   }

// // //   async cancelRule(creator: CreatorContext, id: string) {
// // //     const rule = await AutomationRule.findOne({
// // //       where: { id, tenantId: creator.tenantId },
// // //     });
// // //     if (!rule) throw new NotFoundError("Rule not found");
// // //     await this.assertLocationAllowed(creator, rule.locationId);
// // //     if (["cancelled", "completed"].includes(rule.status)) {
// // //       throw new BadRequestError(`This rule is already ${rule.status}`);
// // //     }
// // //     await rule.update({ status: "cancelled" });
// // //     return rule;
// // //   }

// // //   // FIXED - the actual bug from the pagination audit. This was a bare
// // //   // findAll() with no limit/offset - every automation rule the
// // //   // tenant has ever created, every time. findAndCountAll now does
// // //   // the real limiting.
// // //   async listRules(creator: CreatorContext, filters: ListAutomationRulesDTO) {
// // //     const where: any = { tenantId: creator.tenantId };
// // //     if (creator.role === "tenant_super_admin") {
// // //       if (filters.locationId) where.locationId = filters.locationId;
// // //     } else {
// // //       // Tenant-wide rules (locationId null) are superadmin-only to
// // //       // CREATE, but a location_admin should still see them listed -
// // //       // an EOD job covering their branch is relevant to them even
// // //       // though they didn't set it up.
// // //       where[Op.or] = [
// // //         { locationId: { [Op.in]: creator.locationIds } },
// // //         { locationId: null },
// // //       ];
// // //     }
// // //     if (filters.jobType) where.jobType = filters.jobType;
// // //     if (filters.status) where.status = filters.status;

// // //     const page = filters.page && filters.page > 0 ? filters.page : 1;
// // //     const pageSize =
// // //       filters.pageSize && filters.pageSize > 0 ? filters.pageSize : 25;

// // //     const { rows, count } = await AutomationRule.findAndCountAll({
// // //       where,
// // //       order: [["createdAt", "DESC"]],
// // //       limit: pageSize,
// // //       offset: (page - 1) * pageSize,
// // //     });

// // //     return {
// // //       rules: rows,
// // //       pagination: {
// // //         page,
// // //         pageSize,
// // //         total: count,
// // //         totalPages: Math.max(1, Math.ceil(count / pageSize)),
// // //       },
// // //     };
// // //   }

// // //   async getRunLogs(creator: CreatorContext, ruleId: string) {
// // //     const rule = await AutomationRule.findOne({
// // //       where: { id: ruleId, tenantId: creator.tenantId },
// // //     });
// // //     if (!rule) throw new NotFoundError("Rule not found");
// // //     await this.assertLocationAllowed(creator, rule.locationId);

// // //     return AutomationRunLog.findAll({
// // //       where: { ruleId },
// // //       order: [["ranAt", "DESC"]],
// // //       limit: 50,
// // //     });
// // //   }

// // //   private async logRun(
// // //     rule: AutomationRule,
// // //     status: "success" | "failed",
// // //     message: string,
// // //     durationMs: number,
// // //   ) {
// // //     await AutomationRunLog.create({
// // //       tenantId: rule.tenantId,
// // //       ruleId: rule.id,
// // //       status,
// // //       message,
// // //       durationMs,
// // //     } as any);
// // //   }

// // //   // The cron entry point - called once a minute by the scheduler
// // //   // bootstrap, same as price schedules. Recurring rules are checked
// // //   // via cron-parser rather than node-cron itself, since node-cron
// // //   // schedules STATIC tasks registered at startup - it has no way to
// // //   // ask "does this expression, stored in the database and possibly
// // //   // created five minutes ago, match right now." cron-parser answers
// // //   // exactly that: "what's the most recent time this expression would
// // //   // have fired, and was that after this rule's lastRunAt."
// // //   async runDueRules() {
// // //     await this.runDueRecurringRules();
// // //     await this.runDueOneOffRules();
// // //   }

// // //   private async runDueRecurringRules() {
// // //     const rules = await AutomationRule.findAll({
// // //       where: { scheduleType: "recurring", status: "active" },
// // //     });

// // //     const now = new Date();
// // //     for (const rule of rules) {
// // //       if (!rule.cronExpression) continue;
// // //       let due = false;
// // //       try {
// // //         const interval = CronExpressionParser.parse(rule.cronExpression, {
// // //           currentDate: now,
// // //         });
// // //         const mostRecentFireTime = interval.prev().toDate();
// // //         due =
// // //           !rule.lastRunAt ||
// // //           mostRecentFireTime.getTime() > rule.lastRunAt.getTime();
// // //       } catch {
// // //         continue; // a corrupted cron expression shouldn't crash the whole tick
// // //       }
// // //       if (due) await this.executeRule(rule);
// // //     }
// // //   }

// // //   private async runDueOneOffRules() {
// // //     const rules = await AutomationRule.findAll({
// // //       where: {
// // //         scheduleType: "one_off",
// // //         status: "active",
// // //         runAt: { [Op.lte]: new Date() },
// // //       },
// // //     });
// // //     for (const rule of rules) {
// // //       await this.executeRule(rule);
// // //       await rule.update({ status: "completed" });
// // //     }
// // //   }

// // //   private async executeRule(rule: AutomationRule) {
// // //     const start = Date.now();
// // //     try {
// // //       const message = await this.dispatch(rule);
// // //       await rule.update({ lastRunAt: new Date() });
// // //       await this.logRun(rule, "success", message, Date.now() - start);
// // //     } catch (err: any) {
// // //       await this.logRun(
// // //         rule,
// // //         "failed",
// // //         err?.message || "Unknown error",
// // //         Date.now() - start,
// // //       );
// // //     }
// // //   }

// // //   private async dispatch(rule: AutomationRule): Promise<string> {
// // //     switch (rule.jobType) {
// // //       case "eod_report":
// // //         return this.runEodReportJob(rule);
// // //       case "booking_reminder":
// // //         return this.runBookingReminderJob(rule);
// // //       case "attendance_nag":
// // //         return this.runAttendanceNagJob(rule);
// // //       case "package_activate":
// // //         return this.runPackageActivateJob(rule);
// // //       case "package_deactivate":
// // //         return this.runPackageDeactivateJob(rule);
// // //       default:
// // //         throw new Error(`Unknown job type: ${rule.jobType}`);
// // //     }
// // //   }

// // //   // Gathers real, accurate booking counts for the branch(es) this
// // //   // rule covers - deliberately just counts and totals from actual
// // //   // rows, nothing adjusted or estimated. Actual PDF rendering and
// // //   // delivery needs a server-side PDF library and an email/notification
// // //   // channel, neither of which I have confirmed exists on this
// // //   // backend yet - see the TODOs below rather than a fabricated send.
// // //   private async runEodReportJob(rule: AutomationRule): Promise<string> {
// // //     const today = new Date().toISOString().slice(0, 10);
// // //     const bookingWhere: any = { tenantId: rule.tenantId, eventDate: today };
// // //     if (rule.locationId) bookingWhere.locationId = rule.locationId;

// // //     const todaysBookings = await Booking.findAll({ where: bookingWhere });
// // //     const completedBookings = todaysBookings.filter(
// // //       (b) => b.status === "completed",
// // //     );
// // //     const bookingRevenue = completedBookings.reduce(
// // //       (sum, b) => sum + parseFloat(b.price),
// // //       0,
// // //     );

// // //     const startOfDay = new Date();
// // //     startOfDay.setHours(0, 0, 0, 0);
// // //     const endOfDay = new Date();
// // //     endOfDay.setHours(23, 59, 59, 999);

// // //     const txWhere: any = {
// // //       tenantId: rule.tenantId,
// // //       createdAt: { [Op.between]: [startOfDay, endOfDay] },
// // //     };
// // //     if (rule.locationId) txWhere.locationId = rule.locationId;
// // //     const todaysTransactions = await WalletTransaction.findAll({
// // //       where: txWhere,
// // //     });

// // //     // Only recharge and reissue_fee represent actual new money coming
// // //     // in. "deduct" is a customer spending balance they already
// // //     // recharged earlier - counting it as revenue too would double-
// // //     // count the same rupee twice. ticket_redeem is a cost (prizes
// // //     // going out), not revenue. Reversed transactions are excluded
// // //     // outright - that money was given back, it never stuck.
// // //     const revenueTypes = new Set(["recharge", "reissue_fee"]);
// // //     const revenueTx = todaysTransactions.filter(
// // //       (t) => revenueTypes.has(t.type) && !t.isReversed,
// // //     );
// // //     const cardRevenue = revenueTx.reduce(
// // //       (sum, t) => sum + parseFloat(t.finalAmount),
// // //       0,
// // //     );

// // //     const byPaymentMode: Record<string, number> = {};
// // //     for (const t of revenueTx) {
// // //       const mode = t.paymentMode || "UNKNOWN";
// // //       byPaymentMode[mode] =
// // //         (byPaymentMode[mode] || 0) + parseFloat(t.finalAmount);
// // //     }
// // //     const paymentModeBreakdown = Object.entries(byPaymentMode)
// // //       .map(([mode, amt]) => `${mode}: ${amt.toFixed(2)}`)
// // //       .join(", ");

// // //     // Shown separately, not netted silently against revenue above -
// // //     // an EOD report should make refunds/reversals visible, not fold
// // //     // them into a single number that hides how much went back out.
// // //     const refundsAndReversals = todaysTransactions.filter((t) =>
// // //       ["refund", "reversal"].includes(t.type),
// // //     );
// // //     const totalRefunded = refundsAndReversals.reduce(
// // //       (sum, t) => sum + parseFloat(t.finalAmount),
// // //       0,
// // //     );

// // //     const totalRevenue = bookingRevenue + cardRevenue;

// // //     // TODO: render this summary to PDF (pdfkit is a reasonable,
// // //     // pure-Node choice - `npm install pdfkit`) and deliver it via
// // //     // whatever email/notification service this backend uses.
// // //     return (
// // //       `EOD summary for ${today}: ${todaysBookings.length} bookings (${completedBookings.length} completed, ` +
// // //       `${bookingRevenue.toFixed(2)} revenue) + ${cardRevenue.toFixed(2)} card revenue [${paymentModeBreakdown || "none"}] ` +
// // //       `= ${totalRevenue.toFixed(2)} total. ${refundsAndReversals.length} refund/reversal(s) totaling ${totalRefunded.toFixed(2)}. ` +
// // //       `PDF generation/delivery not yet wired - see TODO in runEodReportJob.`
// // //     );
// // //   }

// // //   // Finds exactly who needs reminding - real data, real query.
// // //   // Sending the actual reminder needs an SMS/notification channel;
// // //   // this codebase already uses Fast2SMS for OTP, which is the most
// // //   // likely place to wire this in, but I don't have that service's
// // //   // exact method signature confirmed here.
// // //   private async runBookingReminderJob(rule: AutomationRule): Promise<string> {
// // //     const tomorrow = new Date();
// // //     tomorrow.setDate(tomorrow.getDate() + 1);
// // //     const tomorrowStr = tomorrow.toISOString().slice(0, 10);

// // //     const where: any = {
// // //       tenantId: rule.tenantId,
// // //       eventDate: tomorrowStr,
// // //       status: "confirmed",
// // //     };
// // //     if (rule.locationId) where.locationId = rule.locationId;

// // //     const upcoming = await Booking.findAll({ where });
// // //     // TODO: send each of these via your SMS/notification service -
// // //     // upcoming[i].customerId or guestPhone identifies who to reach.
// // //     return `${upcoming.length} confirmed booking(s) for ${tomorrowStr} found and ready to remind. Actual send not yet wired - see TODO in runBookingReminderJob.`;
// // //   }

// // //   // Finds active employees at the covered branch(es) with no
// // //   // attendance row for today, only once the configured cutoff has
// // //   // actually passed - real query against real data.
// // //   private async runAttendanceNagJob(rule: AutomationRule): Promise<string> {
// // //     const cutoffTime = rule.config?.cutoffTime as string | undefined;
// // //     if (!cutoffTime) return "No cutoffTime configured - skipped.";

// // //     const now = new Date();
// // //     const [cutoffH, cutoffM] = cutoffTime.split(":").map(Number);
// // //     const nowMinutes = now.getHours() * 60 + now.getMinutes();
// // //     const cutoffMinutes = cutoffH * 60 + cutoffM;
// // //     if (nowMinutes < cutoffMinutes) {
// // //       return `Before today's ${cutoffTime} cutoff - skipped.`;
// // //     }

// // //     const today = now.toISOString().slice(0, 10);
// // //     const employeeWhere: any = { tenantId: rule.tenantId, status: "active" };
// // //     if (rule.locationId) employeeWhere.locationId = rule.locationId;

// // //     const employees = await Employee.findAll({ where: employeeWhere });
// // //     const marked = await EmployeeAttendance.findAll({
// // //       where: {
// // //         tenantId: rule.tenantId,
// // //         attendanceDate: today,
// // //         employeeId: { [Op.in]: employees.map((e) => e.id) },
// // //       },
// // //       attributes: ["employeeId"],
// // //     });
// // //     const markedIds = new Set(marked.map((m) => m.employeeId));
// // //     const unmarked = employees.filter((e) => !markedIds.has(e.id));

// // //     // TODO: notify the store manager for this branch via whatever
// // //     // channel makes sense (SMS, in-app, email) - unmarked employees
// // //     // are already correctly identified above.
// // //     return `${unmarked.length} of ${employees.length} employees unmarked past ${cutoffTime}. Notification not yet wired - see TODO in runAttendanceNagJob.`;
// // //   }

// // //   private async runPackageActivateJob(rule: AutomationRule): Promise<string> {
// // //     const packageId = rule.config?.packageId as string | undefined;
// // //     if (!packageId) throw new Error("No packageId in config");
// // //     const [count] = await Package.update(
// // //       { status: "active" },
// // //       { where: { id: packageId, tenantId: rule.tenantId } },
// // //     );
// // //     if (count === 0) throw new Error("Package not found");
// // //     return `Package ${packageId} activated`;
// // //   }

// // //   private async runPackageDeactivateJob(rule: AutomationRule): Promise<string> {
// // //     const packageId = rule.config?.packageId as string | undefined;
// // //     if (!packageId) throw new Error("No packageId in config");
// // //     const [count] = await Package.update(
// // //       { status: "inactive" },
// // //       { where: { id: packageId, tenantId: rule.tenantId } },
// // //     );
// // //     if (count === 0) throw new Error("Package not found");
// // //     return `Package ${packageId} deactivated`;
// // //   }
// // // }

// // // export default new AutomationRuleService();

// // import { Op } from "sequelize";
// // import CronExpressionParser from "cron-parser";
// // import AutomationRule from "../db/models/automationRule";
// // import AutomationRunLog from "../db/models/automationRunLog";
// // import Booking from "../db/models/booking";
// // import Employee from "../db/models/employee";
// // import EmployeeAttendance from "../db/models/employeeAttendance";
// // import Package from "../db/models/package";
// // import WalletTransaction from "../db/models/walletTransaction";
// // import { istTodayISO, istDateLabel } from "../utils/date.util";
// // import {
// //   BadRequestError,
// //   ForbiddenError,
// //   NotFoundError,
// // } from "../utils/errors/app.error";
// // import {
// //   CreateRecurringRuleDTO,
// //   SchedulePackageWindowDTO,
// //   ListAutomationRulesDTO,
// // } from "../dto/automationRule.dto";

// // interface CreatorContext {
// //   tenantId: string;
// //   userId: string;
// //   role: string;
// //   locationIds: string[];
// // }

// // class AutomationRuleService {
// //   private async assertLocationAllowed(
// //     creator: CreatorContext,
// //     locationId: string | null,
// //   ) {
// //     if (!locationId) {
// //       // Tenant-wide rule (e.g. one EOD job covering every branch) -
// //       // only a superadmin can create something that broad.
// //       if (creator.role !== "tenant_super_admin") {
// //         throw new ForbiddenError(
// //           "Only a superadmin can create a tenant-wide rule",
// //         );
// //       }
// //       return;
// //     }
// //     if (
// //       creator.role !== "tenant_super_admin" &&
// //       !creator.locationIds.includes(locationId)
// //     ) {
// //       throw new ForbiddenError("You can only automate your own branch");
// //     }
// //   }

// //   async createRecurringRule(
// //     creator: CreatorContext,
// //     data: CreateRecurringRuleDTO,
// //   ) {
// //     const locationId = data.locationId ?? null;
// //     await this.assertLocationAllowed(creator, locationId);

// //     try {
// //       CronExpressionParser.parse(data.cronExpression);
// //     } catch {
// //       throw new BadRequestError("That cron expression isn't valid");
// //     }

// //     return AutomationRule.create({
// //       tenantId: creator.tenantId,
// //       locationId,
// //       jobType: data.jobType,
// //       config: data.config,
// //       scheduleType: "recurring",
// //       cronExpression: data.cronExpression,
// //       runAt: null,
// //       status: "active",
// //       createdBy: creator.userId,
// //     } as any);
// //   }

// //   // Creates the linked activate+deactivate pair from one request - a
// //   // store manager thinks of "Summer Special runs June 1 to Aug 31" as
// //   // one action, even though the cron runner needs two independent,
// //   // one-off rules to actually execute it.
// //   async schedulePackageWindow(
// //     creator: CreatorContext,
// //     data: SchedulePackageWindowDTO,
// //   ) {
// //     const locationId =
// //       creator.role === "tenant_super_admin"
// //         ? (data.locationId ?? null)
// //         : creator.locationIds[0];
// //     if (locationId) await this.assertLocationAllowed(creator, locationId);

// //     const pkg = await Package.findOne({
// //       where: { id: data.packageId, tenantId: creator.tenantId },
// //     });
// //     if (!pkg) throw new NotFoundError("Package not found");

// //     const activateRule = await AutomationRule.create({
// //       tenantId: creator.tenantId,
// //       locationId,
// //       jobType: "package_activate",
// //       config: { packageId: data.packageId },
// //       scheduleType: "one_off",
// //       cronExpression: null,
// //       runAt: new Date(data.activateAt),
// //       status: "active",
// //       createdBy: creator.userId,
// //     } as any);

// //     const deactivateRule = await AutomationRule.create({
// //       tenantId: creator.tenantId,
// //       locationId,
// //       jobType: "package_deactivate",
// //       config: { packageId: data.packageId },
// //       scheduleType: "one_off",
// //       cronExpression: null,
// //       runAt: new Date(data.deactivateAt),
// //       status: "active",
// //       createdBy: creator.userId,
// //     } as any);

// //     return { activateRule, deactivateRule };
// //   }

// //   async cancelRule(creator: CreatorContext, id: string) {
// //     const rule = await AutomationRule.findOne({
// //       where: { id, tenantId: creator.tenantId },
// //     });
// //     if (!rule) throw new NotFoundError("Rule not found");
// //     await this.assertLocationAllowed(creator, rule.locationId);
// //     if (["cancelled", "completed"].includes(rule.status)) {
// //       throw new BadRequestError(`This rule is already ${rule.status}`);
// //     }
// //     await rule.update({ status: "cancelled" });
// //     return rule;
// //   }

// //   // FIXED - the actual bug from the pagination audit. This was a bare
// //   // findAll() with no limit/offset - every automation rule the
// //   // tenant has ever created, every time. findAndCountAll now does
// //   // the real limiting.
// //   async listRules(creator: CreatorContext, filters: ListAutomationRulesDTO) {
// //     const where: any = { tenantId: creator.tenantId };
// //     if (creator.role === "tenant_super_admin") {
// //       if (filters.locationId) where.locationId = filters.locationId;
// //     } else {
// //       // Tenant-wide rules (locationId null) are superadmin-only to
// //       // CREATE, but a location_admin should still see them listed -
// //       // an EOD job covering their branch is relevant to them even
// //       // though they didn't set it up.
// //       where[Op.or] = [
// //         { locationId: { [Op.in]: creator.locationIds } },
// //         { locationId: null },
// //       ];
// //     }
// //     if (filters.jobType) where.jobType = filters.jobType;
// //     if (filters.status) where.status = filters.status;

// //     const page = filters.page && filters.page > 0 ? filters.page : 1;
// //     const pageSize =
// //       filters.pageSize && filters.pageSize > 0 ? filters.pageSize : 25;

// //     const { rows, count } = await AutomationRule.findAndCountAll({
// //       where,
// //       order: [["createdAt", "DESC"]],
// //       limit: pageSize,
// //       offset: (page - 1) * pageSize,
// //     });

// //     return {
// //       rules: rows,
// //       pagination: {
// //         page,
// //         pageSize,
// //         total: count,
// //         totalPages: Math.max(1, Math.ceil(count / pageSize)),
// //       },
// //     };
// //   }

// //   async getRunLogs(creator: CreatorContext, ruleId: string) {
// //     const rule = await AutomationRule.findOne({
// //       where: { id: ruleId, tenantId: creator.tenantId },
// //     });
// //     if (!rule) throw new NotFoundError("Rule not found");
// //     await this.assertLocationAllowed(creator, rule.locationId);

// //     return AutomationRunLog.findAll({
// //       where: { ruleId },
// //       order: [["ranAt", "DESC"]],
// //       limit: 50,
// //     });
// //   }

// //   private async logRun(
// //     rule: AutomationRule,
// //     status: "success" | "failed",
// //     message: string,
// //     durationMs: number,
// //   ) {
// //     await AutomationRunLog.create({
// //       tenantId: rule.tenantId,
// //       ruleId: rule.id,
// //       status,
// //       message,
// //       durationMs,
// //     } as any);
// //   }

// //   // The cron entry point - called once a minute by the scheduler
// //   // bootstrap, same as price schedules. Recurring rules are checked
// //   // via cron-parser rather than node-cron itself, since node-cron
// //   // schedules STATIC tasks registered at startup - it has no way to
// //   // ask "does this expression, stored in the database and possibly
// //   // created five minutes ago, match right now." cron-parser answers
// //   // exactly that: "what's the most recent time this expression would
// //   // have fired, and was that after this rule's lastRunAt."
// //   async runDueRules() {
// //     await this.runDueRecurringRules();
// //     await this.runDueOneOffRules();
// //   }

// //   private async runDueRecurringRules() {
// //     const rules = await AutomationRule.findAll({
// //       where: { scheduleType: "recurring", status: "active" },
// //     });

// //     const now = new Date();
// //     for (const rule of rules) {
// //       if (!rule.cronExpression) continue;
// //       let due = false;
// //       try {
// //         const interval = CronExpressionParser.parse(rule.cronExpression, {
// //           currentDate: now,
// //         });
// //         const mostRecentFireTime = interval.prev().toDate();
// //         due =
// //           !rule.lastRunAt ||
// //           mostRecentFireTime.getTime() > rule.lastRunAt.getTime();
// //       } catch {
// //         continue; // a corrupted cron expression shouldn't crash the whole tick
// //       }
// //       if (due) await this.executeRule(rule);
// //     }
// //   }

// //   private async runDueOneOffRules() {
// //     const rules = await AutomationRule.findAll({
// //       where: {
// //         scheduleType: "one_off",
// //         status: "active",
// //         runAt: { [Op.lte]: new Date() },
// //       },
// //     });
// //     for (const rule of rules) {
// //       await this.executeRule(rule);
// //       await rule.update({ status: "completed" });
// //     }
// //   }

// //   private async executeRule(rule: AutomationRule) {
// //     const start = Date.now();
// //     try {
// //       const message = await this.dispatch(rule);
// //       await rule.update({ lastRunAt: new Date() });
// //       await this.logRun(rule, "success", message, Date.now() - start);
// //     } catch (err: any) {
// //       await this.logRun(
// //         rule,
// //         "failed",
// //         err?.message || "Unknown error",
// //         Date.now() - start,
// //       );
// //     }
// //   }

// //   private async dispatch(rule: AutomationRule): Promise<string> {
// //     switch (rule.jobType) {
// //       case "eod_report":
// //         return this.runEodReportJob(rule);
// //       case "booking_reminder":
// //         return this.runBookingReminderJob(rule);
// //       case "attendance_nag":
// //         return this.runAttendanceNagJob(rule);
// //       case "package_activate":
// //         return this.runPackageActivateJob(rule);
// //       case "package_deactivate":
// //         return this.runPackageDeactivateJob(rule);
// //       default:
// //         throw new Error(`Unknown job type: ${rule.jobType}`);
// //     }
// //   }

// //   // Gathers real, accurate booking counts for the branch(es) this
// //   // rule covers - deliberately just counts and totals from actual
// //   // rows, nothing adjusted or estimated. Actual PDF rendering and
// //   // delivery needs a server-side PDF library and an email/notification
// //   // channel, neither of which I have confirmed exists on this
// //   // backend yet - see the TODOs below rather than a fabricated send.
// //   private async runEodReportJob(rule: AutomationRule): Promise<string> {
// //     const today = istTodayISO();
// //     const bookingWhere: any = { tenantId: rule.tenantId, eventDate: today };
// //     if (rule.locationId) bookingWhere.locationId = rule.locationId;

// //     const todaysBookings = await Booking.findAll({ where: bookingWhere });
// //     const completedBookings = todaysBookings.filter(
// //       (b) => b.status === "completed",
// //     );
// //     const bookingRevenue = completedBookings.reduce(
// //       (sum, b) => sum + parseFloat(b.price),
// //       0,
// //     );

// //     const startOfDay = new Date();
// //     startOfDay.setHours(0, 0, 0, 0);
// //     const endOfDay = new Date();
// //     endOfDay.setHours(23, 59, 59, 999);

// //     const txWhere: any = {
// //       tenantId: rule.tenantId,
// //       createdAt: { [Op.between]: [startOfDay, endOfDay] },
// //     };
// //     if (rule.locationId) txWhere.locationId = rule.locationId;
// //     const todaysTransactions = await WalletTransaction.findAll({
// //       where: txWhere,
// //     });

// //     // Only recharge and reissue_fee represent actual new money coming
// //     // in. "deduct" is a customer spending balance they already
// //     // recharged earlier - counting it as revenue too would double-
// //     // count the same rupee twice. ticket_redeem is a cost (prizes
// //     // going out), not revenue. Reversed transactions are excluded
// //     // outright - that money was given back, it never stuck.
// //     const revenueTypes = new Set(["recharge", "reissue_fee"]);
// //     const revenueTx = todaysTransactions.filter(
// //       (t) => revenueTypes.has(t.type) && !t.isReversed,
// //     );
// //     const cardRevenue = revenueTx.reduce(
// //       (sum, t) => sum + parseFloat(t.finalAmount),
// //       0,
// //     );

// //     const byPaymentMode: Record<string, number> = {};
// //     for (const t of revenueTx) {
// //       const mode = t.paymentMode || "UNKNOWN";
// //       byPaymentMode[mode] =
// //         (byPaymentMode[mode] || 0) + parseFloat(t.finalAmount);
// //     }
// //     const paymentModeBreakdown = Object.entries(byPaymentMode)
// //       .map(([mode, amt]) => `${mode}: ${amt.toFixed(2)}`)
// //       .join(", ");

// //     // Shown separately, not netted silently against revenue above -
// //     // an EOD report should make refunds/reversals visible, not fold
// //     // them into a single number that hides how much went back out.
// //     const refundsAndReversals = todaysTransactions.filter((t) =>
// //       ["refund", "reversal"].includes(t.type),
// //     );
// //     const totalRefunded = refundsAndReversals.reduce(
// //       (sum, t) => sum + parseFloat(t.finalAmount),
// //       0,
// //     );

// //     const totalRevenue = bookingRevenue + cardRevenue;

// //     // TODO: render this summary to PDF (pdfkit is a reasonable,
// //     // pure-Node choice - `npm install pdfkit`) and deliver it via
// //     // whatever email/notification service this backend uses.
// //     return (
// //       `EOD summary for ${today}: ${todaysBookings.length} bookings (${completedBookings.length} completed, ` +
// //       `${bookingRevenue.toFixed(2)} revenue) + ${cardRevenue.toFixed(2)} card revenue [${paymentModeBreakdown || "none"}] ` +
// //       `= ${totalRevenue.toFixed(2)} total. ${refundsAndReversals.length} refund/reversal(s) totaling ${totalRefunded.toFixed(2)}. ` +
// //       `PDF generation/delivery not yet wired - see TODO in runEodReportJob.`
// //     );
// //   }

// //   // Finds exactly who needs reminding - real data, real query.
// //   // Sending the actual reminder needs an SMS/notification channel;
// //   // this codebase already uses Fast2SMS for OTP, which is the most
// //   // likely place to wire this in, but I don't have that service's
// //   // exact method signature confirmed here.
// //   private async runBookingReminderJob(rule: AutomationRule): Promise<string> {
// //     // FIXED (Phase D1) - used to be plain `new Date()` + setDate(+1) +
// //     // a naive UTC .toISOString() slice - "tomorrow" near midnight IST
// //     // could land on the WRONG calendar day entirely (today's late
// //     // evening could compute a "tomorrow" that's actually still
// //     // today in IST, or vice versa). Derived from istTodayISO() now,
// //     // so it's always exactly one real IST calendar day ahead.
// //     const tomorrowStr = istDateLabel(
// //       new Date(Date.parse(`${istTodayISO()}T00:00:00+05:30`) + 86_400_000),
// //     );

// //     const where: any = {
// //       tenantId: rule.tenantId,
// //       eventDate: tomorrowStr,
// //       status: "confirmed",
// //     };
// //     if (rule.locationId) where.locationId = rule.locationId;

// //     const upcoming = await Booking.findAll({ where });
// //     // TODO: send each of these via your SMS/notification service -
// //     // upcoming[i].customerId or guestPhone identifies who to reach.
// //     return `${upcoming.length} confirmed booking(s) for ${tomorrowStr} found and ready to remind. Actual send not yet wired - see TODO in runBookingReminderJob.`;
// //   }

// //   // Finds active employees at the covered branch(es) with no
// //   // attendance row for today, only once the configured cutoff has
// //   // actually passed - real query against real data.
// //   private async runAttendanceNagJob(rule: AutomationRule): Promise<string> {
// //     const cutoffTime = rule.config?.cutoffTime as string | undefined;
// //     if (!cutoffTime) return "No cutoffTime configured - skipped.";

// //     const now = new Date();
// //     const [cutoffH, cutoffM] = cutoffTime.split(":").map(Number);
// //     // FIXED (Phase D1) - this is a deeper bug than just the date
// //     // string below: cutoffTime ("22:00", say) is a time a manager set
// //     // meaning IST, but now.getHours()/getMinutes() read the SERVER's
// //     // local clock (UTC on Railway) - comparing an IST cutoff against
// //     // a UTC current time is comparing two different clocks entirely,
// //     // off by 5.5 hours. Confirmed by reading this comparison
// //     // directly. Now reads the actual current IST hour/minute.
// //     const nowIst = now.toLocaleTimeString("en-GB", {
// //       timeZone: "Asia/Kolkata",
// //       hour: "2-digit",
// //       minute: "2-digit",
// //       hour12: false,
// //     });
// //     const [nowH, nowM] = nowIst.split(":").map(Number);
// //     const nowMinutes = nowH * 60 + nowM;
// //     const cutoffMinutes = cutoffH * 60 + cutoffM;
// //     if (nowMinutes < cutoffMinutes) {
// //       return `Before today's ${cutoffTime} cutoff - skipped.`;
// //     }

// //     const today = istDateLabel(now);
// //     const employeeWhere: any = { tenantId: rule.tenantId, status: "active" };
// //     if (rule.locationId) employeeWhere.locationId = rule.locationId;

// //     const employees = await Employee.findAll({ where: employeeWhere });
// //     const marked = await EmployeeAttendance.findAll({
// //       where: {
// //         tenantId: rule.tenantId,
// //         attendanceDate: today,
// //         employeeId: { [Op.in]: employees.map((e) => e.id) },
// //       },
// //       attributes: ["employeeId"],
// //     });
// //     const markedIds = new Set(marked.map((m) => m.employeeId));
// //     const unmarked = employees.filter((e) => !markedIds.has(e.id));

// //     // TODO: notify the store manager for this branch via whatever
// //     // channel makes sense (SMS, in-app, email) - unmarked employees
// //     // are already correctly identified above.
// //     return `${unmarked.length} of ${employees.length} employees unmarked past ${cutoffTime}. Notification not yet wired - see TODO in runAttendanceNagJob.`;
// //   }

// //   private async runPackageActivateJob(rule: AutomationRule): Promise<string> {
// //     const packageId = rule.config?.packageId as string | undefined;
// //     if (!packageId) throw new Error("No packageId in config");
// //     const [count] = await Package.update(
// //       { status: "active" },
// //       { where: { id: packageId, tenantId: rule.tenantId } },
// //     );
// //     if (count === 0) throw new Error("Package not found");
// //     return `Package ${packageId} activated`;
// //   }

// //   private async runPackageDeactivateJob(rule: AutomationRule): Promise<string> {
// //     const packageId = rule.config?.packageId as string | undefined;
// //     if (!packageId) throw new Error("No packageId in config");
// //     const [count] = await Package.update(
// //       { status: "inactive" },
// //       { where: { id: packageId, tenantId: rule.tenantId } },
// //     );
// //     if (count === 0) throw new Error("Package not found");
// //     return `Package ${packageId} deactivated`;
// //   }
// // }

// // export default new AutomationRuleService();

// // import { Op } from "sequelize";
// // import CronExpressionParser from "cron-parser";
// // import AutomationRule from "../db/models/automationRule";
// // import AutomationRunLog from "../db/models/automationRunLog";
// // import Booking from "../db/models/booking";
// // import Employee from "../db/models/employee";
// // import EmployeeAttendance from "../db/models/employeeAttendance";
// // import Package from "../db/models/package";
// // import WalletTransaction from "../db/models/walletTransaction";
// // import {
// //   BadRequestError,
// //   ForbiddenError,
// //   NotFoundError,
// // } from "../utils/errors/app.error";
// // import {
// //   CreateRecurringRuleDTO,
// //   SchedulePackageWindowDTO,
// //   ListAutomationRulesDTO,
// // } from "../dto/automationRule.dto";

// // interface CreatorContext {
// //   tenantId: string;
// //   userId: string;
// //   role: string;
// //   locationIds: string[];
// // }

// // class AutomationRuleService {
// //   private async assertLocationAllowed(
// //     creator: CreatorContext,
// //     locationId: string | null,
// //   ) {
// //     if (!locationId) {
// //       // Tenant-wide rule (e.g. one EOD job covering every branch) -
// //       // only a superadmin can create something that broad.
// //       if (creator.role !== "tenant_super_admin") {
// //         throw new ForbiddenError(
// //           "Only a superadmin can create a tenant-wide rule",
// //         );
// //       }
// //       return;
// //     }
// //     if (
// //       creator.role !== "tenant_super_admin" &&
// //       !creator.locationIds.includes(locationId)
// //     ) {
// //       throw new ForbiddenError("You can only automate your own branch");
// //     }
// //   }

// //   async createRecurringRule(
// //     creator: CreatorContext,
// //     data: CreateRecurringRuleDTO,
// //   ) {
// //     const locationId = data.locationId ?? null;
// //     await this.assertLocationAllowed(creator, locationId);

// //     try {
// //       CronExpressionParser.parse(data.cronExpression);
// //     } catch {
// //       throw new BadRequestError("That cron expression isn't valid");
// //     }

// //     return AutomationRule.create({
// //       tenantId: creator.tenantId,
// //       locationId,
// //       jobType: data.jobType,
// //       config: data.config,
// //       scheduleType: "recurring",
// //       cronExpression: data.cronExpression,
// //       runAt: null,
// //       status: "active",
// //       createdBy: creator.userId,
// //     } as any);
// //   }

// //   // Creates the linked activate+deactivate pair from one request - a
// //   // store manager thinks of "Summer Special runs June 1 to Aug 31" as
// //   // one action, even though the cron runner needs two independent,
// //   // one-off rules to actually execute it.
// //   async schedulePackageWindow(
// //     creator: CreatorContext,
// //     data: SchedulePackageWindowDTO,
// //   ) {
// //     const locationId =
// //       creator.role === "tenant_super_admin"
// //         ? (data.locationId ?? null)
// //         : creator.locationIds[0];
// //     if (locationId) await this.assertLocationAllowed(creator, locationId);

// //     const pkg = await Package.findOne({
// //       where: { id: data.packageId, tenantId: creator.tenantId },
// //     });
// //     if (!pkg) throw new NotFoundError("Package not found");

// //     const activateRule = await AutomationRule.create({
// //       tenantId: creator.tenantId,
// //       locationId,
// //       jobType: "package_activate",
// //       config: { packageId: data.packageId },
// //       scheduleType: "one_off",
// //       cronExpression: null,
// //       runAt: new Date(data.activateAt),
// //       status: "active",
// //       createdBy: creator.userId,
// //     } as any);

// //     const deactivateRule = await AutomationRule.create({
// //       tenantId: creator.tenantId,
// //       locationId,
// //       jobType: "package_deactivate",
// //       config: { packageId: data.packageId },
// //       scheduleType: "one_off",
// //       cronExpression: null,
// //       runAt: new Date(data.deactivateAt),
// //       status: "active",
// //       createdBy: creator.userId,
// //     } as any);

// //     return { activateRule, deactivateRule };
// //   }

// //   async cancelRule(creator: CreatorContext, id: string) {
// //     const rule = await AutomationRule.findOne({
// //       where: { id, tenantId: creator.tenantId },
// //     });
// //     if (!rule) throw new NotFoundError("Rule not found");
// //     await this.assertLocationAllowed(creator, rule.locationId);
// //     if (["cancelled", "completed"].includes(rule.status)) {
// //       throw new BadRequestError(`This rule is already ${rule.status}`);
// //     }
// //     await rule.update({ status: "cancelled" });
// //     return rule;
// //   }

// //   // FIXED - the actual bug from the pagination audit. This was a bare
// //   // findAll() with no limit/offset - every automation rule the
// //   // tenant has ever created, every time. findAndCountAll now does
// //   // the real limiting.
// //   async listRules(creator: CreatorContext, filters: ListAutomationRulesDTO) {
// //     const where: any = { tenantId: creator.tenantId };
// //     if (creator.role === "tenant_super_admin") {
// //       if (filters.locationId) where.locationId = filters.locationId;
// //     } else {
// //       // Tenant-wide rules (locationId null) are superadmin-only to
// //       // CREATE, but a location_admin should still see them listed -
// //       // an EOD job covering their branch is relevant to them even
// //       // though they didn't set it up.
// //       where[Op.or] = [
// //         { locationId: { [Op.in]: creator.locationIds } },
// //         { locationId: null },
// //       ];
// //     }
// //     if (filters.jobType) where.jobType = filters.jobType;
// //     if (filters.status) where.status = filters.status;

// //     const page = filters.page && filters.page > 0 ? filters.page : 1;
// //     const pageSize =
// //       filters.pageSize && filters.pageSize > 0 ? filters.pageSize : 25;

// //     const { rows, count } = await AutomationRule.findAndCountAll({
// //       where,
// //       order: [["createdAt", "DESC"]],
// //       limit: pageSize,
// //       offset: (page - 1) * pageSize,
// //     });

// //     return {
// //       rules: rows,
// //       pagination: {
// //         page,
// //         pageSize,
// //         total: count,
// //         totalPages: Math.max(1, Math.ceil(count / pageSize)),
// //       },
// //     };
// //   }

// //   async getRunLogs(creator: CreatorContext, ruleId: string) {
// //     const rule = await AutomationRule.findOne({
// //       where: { id: ruleId, tenantId: creator.tenantId },
// //     });
// //     if (!rule) throw new NotFoundError("Rule not found");
// //     await this.assertLocationAllowed(creator, rule.locationId);

// //     return AutomationRunLog.findAll({
// //       where: { ruleId },
// //       order: [["ranAt", "DESC"]],
// //       limit: 50,
// //     });
// //   }

// //   private async logRun(
// //     rule: AutomationRule,
// //     status: "success" | "failed",
// //     message: string,
// //     durationMs: number,
// //   ) {
// //     await AutomationRunLog.create({
// //       tenantId: rule.tenantId,
// //       ruleId: rule.id,
// //       status,
// //       message,
// //       durationMs,
// //     } as any);
// //   }

// //   // The cron entry point - called once a minute by the scheduler
// //   // bootstrap, same as price schedules. Recurring rules are checked
// //   // via cron-parser rather than node-cron itself, since node-cron
// //   // schedules STATIC tasks registered at startup - it has no way to
// //   // ask "does this expression, stored in the database and possibly
// //   // created five minutes ago, match right now." cron-parser answers
// //   // exactly that: "what's the most recent time this expression would
// //   // have fired, and was that after this rule's lastRunAt."
// //   async runDueRules() {
// //     await this.runDueRecurringRules();
// //     await this.runDueOneOffRules();
// //   }

// //   private async runDueRecurringRules() {
// //     const rules = await AutomationRule.findAll({
// //       where: { scheduleType: "recurring", status: "active" },
// //     });

// //     const now = new Date();
// //     for (const rule of rules) {
// //       if (!rule.cronExpression) continue;
// //       let due = false;
// //       try {
// //         const interval = CronExpressionParser.parse(rule.cronExpression, {
// //           currentDate: now,
// //         });
// //         const mostRecentFireTime = interval.prev().toDate();
// //         due =
// //           !rule.lastRunAt ||
// //           mostRecentFireTime.getTime() > rule.lastRunAt.getTime();
// //       } catch {
// //         continue; // a corrupted cron expression shouldn't crash the whole tick
// //       }
// //       if (due) await this.executeRule(rule);
// //     }
// //   }

// //   private async runDueOneOffRules() {
// //     const rules = await AutomationRule.findAll({
// //       where: {
// //         scheduleType: "one_off",
// //         status: "active",
// //         runAt: { [Op.lte]: new Date() },
// //       },
// //     });
// //     for (const rule of rules) {
// //       await this.executeRule(rule);
// //       await rule.update({ status: "completed" });
// //     }
// //   }

// //   private async executeRule(rule: AutomationRule) {
// //     const start = Date.now();
// //     try {
// //       const message = await this.dispatch(rule);
// //       await rule.update({ lastRunAt: new Date() });
// //       await this.logRun(rule, "success", message, Date.now() - start);
// //     } catch (err: any) {
// //       await this.logRun(
// //         rule,
// //         "failed",
// //         err?.message || "Unknown error",
// //         Date.now() - start,
// //       );
// //     }
// //   }

// //   private async dispatch(rule: AutomationRule): Promise<string> {
// //     switch (rule.jobType) {
// //       case "eod_report":
// //         return this.runEodReportJob(rule);
// //       case "booking_reminder":
// //         return this.runBookingReminderJob(rule);
// //       case "attendance_nag":
// //         return this.runAttendanceNagJob(rule);
// //       case "package_activate":
// //         return this.runPackageActivateJob(rule);
// //       case "package_deactivate":
// //         return this.runPackageDeactivateJob(rule);
// //       default:
// //         throw new Error(`Unknown job type: ${rule.jobType}`);
// //     }
// //   }

// //   // Gathers real, accurate booking counts for the branch(es) this
// //   // rule covers - deliberately just counts and totals from actual
// //   // rows, nothing adjusted or estimated. Actual PDF rendering and
// //   // delivery needs a server-side PDF library and an email/notification
// //   // channel, neither of which I have confirmed exists on this
// //   // backend yet - see the TODOs below rather than a fabricated send.
// //   private async runEodReportJob(rule: AutomationRule): Promise<string> {
// //     const today = new Date().toISOString().slice(0, 10);
// //     const bookingWhere: any = { tenantId: rule.tenantId, eventDate: today };
// //     if (rule.locationId) bookingWhere.locationId = rule.locationId;

// //     const todaysBookings = await Booking.findAll({ where: bookingWhere });
// //     const completedBookings = todaysBookings.filter(
// //       (b) => b.status === "completed",
// //     );
// //     const bookingRevenue = completedBookings.reduce(
// //       (sum, b) => sum + parseFloat(b.price),
// //       0,
// //     );

// //     const startOfDay = new Date();
// //     startOfDay.setHours(0, 0, 0, 0);
// //     const endOfDay = new Date();
// //     endOfDay.setHours(23, 59, 59, 999);

// //     const txWhere: any = {
// //       tenantId: rule.tenantId,
// //       createdAt: { [Op.between]: [startOfDay, endOfDay] },
// //     };
// //     if (rule.locationId) txWhere.locationId = rule.locationId;
// //     const todaysTransactions = await WalletTransaction.findAll({
// //       where: txWhere,
// //     });

// //     // Only recharge and reissue_fee represent actual new money coming
// //     // in. "deduct" is a customer spending balance they already
// //     // recharged earlier - counting it as revenue too would double-
// //     // count the same rupee twice. ticket_redeem is a cost (prizes
// //     // going out), not revenue. Reversed transactions are excluded
// //     // outright - that money was given back, it never stuck.
// //     const revenueTypes = new Set(["recharge", "reissue_fee"]);
// //     const revenueTx = todaysTransactions.filter(
// //       (t) => revenueTypes.has(t.type) && !t.isReversed,
// //     );
// //     const cardRevenue = revenueTx.reduce(
// //       (sum, t) => sum + parseFloat(t.finalAmount),
// //       0,
// //     );

// //     const byPaymentMode: Record<string, number> = {};
// //     for (const t of revenueTx) {
// //       const mode = t.paymentMode || "UNKNOWN";
// //       byPaymentMode[mode] =
// //         (byPaymentMode[mode] || 0) + parseFloat(t.finalAmount);
// //     }
// //     const paymentModeBreakdown = Object.entries(byPaymentMode)
// //       .map(([mode, amt]) => `${mode}: ${amt.toFixed(2)}`)
// //       .join(", ");

// //     // Shown separately, not netted silently against revenue above -
// //     // an EOD report should make refunds/reversals visible, not fold
// //     // them into a single number that hides how much went back out.
// //     const refundsAndReversals = todaysTransactions.filter((t) =>
// //       ["refund", "reversal"].includes(t.type),
// //     );
// //     const totalRefunded = refundsAndReversals.reduce(
// //       (sum, t) => sum + parseFloat(t.finalAmount),
// //       0,
// //     );

// //     const totalRevenue = bookingRevenue + cardRevenue;

// //     // TODO: render this summary to PDF (pdfkit is a reasonable,
// //     // pure-Node choice - `npm install pdfkit`) and deliver it via
// //     // whatever email/notification service this backend uses.
// //     return (
// //       `EOD summary for ${today}: ${todaysBookings.length} bookings (${completedBookings.length} completed, ` +
// //       `${bookingRevenue.toFixed(2)} revenue) + ${cardRevenue.toFixed(2)} card revenue [${paymentModeBreakdown || "none"}] ` +
// //       `= ${totalRevenue.toFixed(2)} total. ${refundsAndReversals.length} refund/reversal(s) totaling ${totalRefunded.toFixed(2)}. ` +
// //       `PDF generation/delivery not yet wired - see TODO in runEodReportJob.`
// //     );
// //   }

// //   // Finds exactly who needs reminding - real data, real query.
// //   // Sending the actual reminder needs an SMS/notification channel;
// //   // this codebase already uses Fast2SMS for OTP, which is the most
// //   // likely place to wire this in, but I don't have that service's
// //   // exact method signature confirmed here.
// //   private async runBookingReminderJob(rule: AutomationRule): Promise<string> {
// //     const tomorrow = new Date();
// //     tomorrow.setDate(tomorrow.getDate() + 1);
// //     const tomorrowStr = tomorrow.toISOString().slice(0, 10);

// //     const where: any = {
// //       tenantId: rule.tenantId,
// //       eventDate: tomorrowStr,
// //       status: "confirmed",
// //     };
// //     if (rule.locationId) where.locationId = rule.locationId;

// //     const upcoming = await Booking.findAll({ where });
// //     // TODO: send each of these via your SMS/notification service -
// //     // upcoming[i].customerId or guestPhone identifies who to reach.
// //     return `${upcoming.length} confirmed booking(s) for ${tomorrowStr} found and ready to remind. Actual send not yet wired - see TODO in runBookingReminderJob.`;
// //   }

// //   // Finds active employees at the covered branch(es) with no
// //   // attendance row for today, only once the configured cutoff has
// //   // actually passed - real query against real data.
// //   private async runAttendanceNagJob(rule: AutomationRule): Promise<string> {
// //     const cutoffTime = rule.config?.cutoffTime as string | undefined;
// //     if (!cutoffTime) return "No cutoffTime configured - skipped.";

// //     const now = new Date();
// //     const [cutoffH, cutoffM] = cutoffTime.split(":").map(Number);
// //     const nowMinutes = now.getHours() * 60 + now.getMinutes();
// //     const cutoffMinutes = cutoffH * 60 + cutoffM;
// //     if (nowMinutes < cutoffMinutes) {
// //       return `Before today's ${cutoffTime} cutoff - skipped.`;
// //     }

// //     const today = now.toISOString().slice(0, 10);
// //     const employeeWhere: any = { tenantId: rule.tenantId, status: "active" };
// //     if (rule.locationId) employeeWhere.locationId = rule.locationId;

// //     const employees = await Employee.findAll({ where: employeeWhere });
// //     const marked = await EmployeeAttendance.findAll({
// //       where: {
// //         tenantId: rule.tenantId,
// //         attendanceDate: today,
// //         employeeId: { [Op.in]: employees.map((e) => e.id) },
// //       },
// //       attributes: ["employeeId"],
// //     });
// //     const markedIds = new Set(marked.map((m) => m.employeeId));
// //     const unmarked = employees.filter((e) => !markedIds.has(e.id));

// //     // TODO: notify the store manager for this branch via whatever
// //     // channel makes sense (SMS, in-app, email) - unmarked employees
// //     // are already correctly identified above.
// //     return `${unmarked.length} of ${employees.length} employees unmarked past ${cutoffTime}. Notification not yet wired - see TODO in runAttendanceNagJob.`;
// //   }

// //   private async runPackageActivateJob(rule: AutomationRule): Promise<string> {
// //     const packageId = rule.config?.packageId as string | undefined;
// //     if (!packageId) throw new Error("No packageId in config");
// //     const [count] = await Package.update(
// //       { status: "active" },
// //       { where: { id: packageId, tenantId: rule.tenantId } },
// //     );
// //     if (count === 0) throw new Error("Package not found");
// //     return `Package ${packageId} activated`;
// //   }

// //   private async runPackageDeactivateJob(rule: AutomationRule): Promise<string> {
// //     const packageId = rule.config?.packageId as string | undefined;
// //     if (!packageId) throw new Error("No packageId in config");
// //     const [count] = await Package.update(
// //       { status: "inactive" },
// //       { where: { id: packageId, tenantId: rule.tenantId } },
// //     );
// //     if (count === 0) throw new Error("Package not found");
// //     return `Package ${packageId} deactivated`;
// //   }
// // }

// // export default new AutomationRuleService();

// import { Op } from "sequelize";
// import CronExpressionParser from "cron-parser";
// import AutomationRule from "../db/models/automationRule";
// import AutomationRunLog from "../db/models/automationRunLog";
// import Booking from "../db/models/booking";
// import Customer from "../db/models/customer";
// import Location from "../db/models/location";
// import Employee from "../db/models/employee";
// import EmployeeAttendance from "../db/models/employeeAttendance";
// import Package from "../db/models/package";
// import WalletTransaction from "../db/models/walletTransaction";
// import whatsappService from "./whatsapp.service";
// import { istTodayISO, istDateLabel } from "../utils/date.util";
// import {
//   BadRequestError,
//   ForbiddenError,
//   NotFoundError,
// } from "../utils/errors/app.error";
// import {
//   CreateRecurringRuleDTO,
//   SchedulePackageWindowDTO,
//   ListAutomationRulesDTO,
// } from "../dto/automationRule.dto";

// interface CreatorContext {
//   tenantId: string;
//   userId: string;
//   role: string;
//   locationIds: string[];
// }

// class AutomationRuleService {
//   private async assertLocationAllowed(
//     creator: CreatorContext,
//     locationId: string | null,
//   ) {
//     if (!locationId) {
//       // Tenant-wide rule (e.g. one EOD job covering every branch) -
//       // only a superadmin can create something that broad.
//       if (creator.role !== "tenant_super_admin") {
//         throw new ForbiddenError(
//           "Only a superadmin can create a tenant-wide rule",
//         );
//       }
//       return;
//     }
//     if (
//       creator.role !== "tenant_super_admin" &&
//       !creator.locationIds.includes(locationId)
//     ) {
//       throw new ForbiddenError("You can only automate your own branch");
//     }
//   }

//   async createRecurringRule(
//     creator: CreatorContext,
//     data: CreateRecurringRuleDTO,
//   ) {
//     const locationId = data.locationId ?? null;
//     await this.assertLocationAllowed(creator, locationId);

//     try {
//       CronExpressionParser.parse(data.cronExpression);
//     } catch {
//       throw new BadRequestError("That cron expression isn't valid");
//     }

//     return AutomationRule.create({
//       tenantId: creator.tenantId,
//       locationId,
//       jobType: data.jobType,
//       config: data.config,
//       scheduleType: "recurring",
//       cronExpression: data.cronExpression,
//       runAt: null,
//       status: "active",
//       createdBy: creator.userId,
//     } as any);
//   }

//   // Creates the linked activate+deactivate pair from one request - a
//   // store manager thinks of "Summer Special runs June 1 to Aug 31" as
//   // one action, even though the cron runner needs two independent,
//   // one-off rules to actually execute it.
//   async schedulePackageWindow(
//     creator: CreatorContext,
//     data: SchedulePackageWindowDTO,
//   ) {
//     const locationId =
//       creator.role === "tenant_super_admin"
//         ? (data.locationId ?? null)
//         : creator.locationIds[0];
//     if (locationId) await this.assertLocationAllowed(creator, locationId);

//     const pkg = await Package.findOne({
//       where: { id: data.packageId, tenantId: creator.tenantId },
//     });
//     if (!pkg) throw new NotFoundError("Package not found");

//     const activateRule = await AutomationRule.create({
//       tenantId: creator.tenantId,
//       locationId,
//       jobType: "package_activate",
//       config: { packageId: data.packageId },
//       scheduleType: "one_off",
//       cronExpression: null,
//       runAt: new Date(data.activateAt),
//       status: "active",
//       createdBy: creator.userId,
//     } as any);

//     const deactivateRule = await AutomationRule.create({
//       tenantId: creator.tenantId,
//       locationId,
//       jobType: "package_deactivate",
//       config: { packageId: data.packageId },
//       scheduleType: "one_off",
//       cronExpression: null,
//       runAt: new Date(data.deactivateAt),
//       status: "active",
//       createdBy: creator.userId,
//     } as any);

//     return { activateRule, deactivateRule };
//   }

//   async cancelRule(creator: CreatorContext, id: string) {
//     const rule = await AutomationRule.findOne({
//       where: { id, tenantId: creator.tenantId },
//     });
//     if (!rule) throw new NotFoundError("Rule not found");
//     await this.assertLocationAllowed(creator, rule.locationId);
//     if (["cancelled", "completed"].includes(rule.status)) {
//       throw new BadRequestError(`This rule is already ${rule.status}`);
//     }
//     await rule.update({ status: "cancelled" });
//     return rule;
//   }

//   // FIXED - the actual bug from the pagination audit. This was a bare
//   // findAll() with no limit/offset - every automation rule the
//   // tenant has ever created, every time. findAndCountAll now does
//   // the real limiting.
//   async listRules(creator: CreatorContext, filters: ListAutomationRulesDTO) {
//     const where: any = { tenantId: creator.tenantId };
//     if (creator.role === "tenant_super_admin") {
//       if (filters.locationId) where.locationId = filters.locationId;
//     } else {
//       // Tenant-wide rules (locationId null) are superadmin-only to
//       // CREATE, but a location_admin should still see them listed -
//       // an EOD job covering their branch is relevant to them even
//       // though they didn't set it up.
//       where[Op.or] = [
//         { locationId: { [Op.in]: creator.locationIds } },
//         { locationId: null },
//       ];
//     }
//     if (filters.jobType) where.jobType = filters.jobType;
//     if (filters.status) where.status = filters.status;

//     const page = filters.page && filters.page > 0 ? filters.page : 1;
//     const pageSize =
//       filters.pageSize && filters.pageSize > 0 ? filters.pageSize : 25;

//     const { rows, count } = await AutomationRule.findAndCountAll({
//       where,
//       order: [["createdAt", "DESC"]],
//       limit: pageSize,
//       offset: (page - 1) * pageSize,
//     });

//     return {
//       rules: rows,
//       pagination: {
//         page,
//         pageSize,
//         total: count,
//         totalPages: Math.max(1, Math.ceil(count / pageSize)),
//       },
//     };
//   }

//   async getRunLogs(creator: CreatorContext, ruleId: string) {
//     const rule = await AutomationRule.findOne({
//       where: { id: ruleId, tenantId: creator.tenantId },
//     });
//     if (!rule) throw new NotFoundError("Rule not found");
//     await this.assertLocationAllowed(creator, rule.locationId);

//     return AutomationRunLog.findAll({
//       where: { ruleId },
//       order: [["ranAt", "DESC"]],
//       limit: 50,
//     });
//   }

//   private async logRun(
//     rule: AutomationRule,
//     status: "success" | "failed",
//     message: string,
//     durationMs: number,
//   ) {
//     await AutomationRunLog.create({
//       tenantId: rule.tenantId,
//       ruleId: rule.id,
//       status,
//       message,
//       durationMs,
//     } as any);
//   }

//   // The cron entry point - called once a minute by the scheduler
//   // bootstrap, same as price schedules. Recurring rules are checked
//   // via cron-parser rather than node-cron itself, since node-cron
//   // schedules STATIC tasks registered at startup - it has no way to
//   // ask "does this expression, stored in the database and possibly
//   // created five minutes ago, match right now." cron-parser answers
//   // exactly that: "what's the most recent time this expression would
//   // have fired, and was that after this rule's lastRunAt."
//   async runDueRules() {
//     await this.runDueRecurringRules();
//     await this.runDueOneOffRules();
//   }

//   private async runDueRecurringRules() {
//     const rules = await AutomationRule.findAll({
//       where: { scheduleType: "recurring", status: "active" },
//     });

//     const now = new Date();
//     for (const rule of rules) {
//       if (!rule.cronExpression) continue;
//       let due = false;
//       try {
//         const interval = CronExpressionParser.parse(rule.cronExpression, {
//           currentDate: now,
//         });
//         const mostRecentFireTime = interval.prev().toDate();
//         due =
//           !rule.lastRunAt ||
//           mostRecentFireTime.getTime() > rule.lastRunAt.getTime();
//       } catch {
//         continue; // a corrupted cron expression shouldn't crash the whole tick
//       }
//       if (due) await this.executeRule(rule);
//     }
//   }

//   private async runDueOneOffRules() {
//     const rules = await AutomationRule.findAll({
//       where: {
//         scheduleType: "one_off",
//         status: "active",
//         runAt: { [Op.lte]: new Date() },
//       },
//     });
//     for (const rule of rules) {
//       await this.executeRule(rule);
//       await rule.update({ status: "completed" });
//     }
//   }

//   private async executeRule(rule: AutomationRule) {
//     const start = Date.now();
//     try {
//       const message = await this.dispatch(rule);
//       await rule.update({ lastRunAt: new Date() });
//       await this.logRun(rule, "success", message, Date.now() - start);
//     } catch (err: any) {
//       await this.logRun(
//         rule,
//         "failed",
//         err?.message || "Unknown error",
//         Date.now() - start,
//       );
//     }
//   }

//   private async dispatch(rule: AutomationRule): Promise<string> {
//     switch (rule.jobType) {
//       case "eod_report":
//         return this.runEodReportJob(rule);
//       case "booking_reminder":
//         return this.runBookingReminderJob(rule);
//       case "attendance_nag":
//         return this.runAttendanceNagJob(rule);
//       case "package_activate":
//         return this.runPackageActivateJob(rule);
//       case "package_deactivate":
//         return this.runPackageDeactivateJob(rule);
//       default:
//         throw new Error(`Unknown job type: ${rule.jobType}`);
//     }
//   }

//   // Gathers real, accurate booking counts for the branch(es) this
//   // rule covers - deliberately just counts and totals from actual
//   // rows, nothing adjusted or estimated. Actual PDF rendering and
//   // delivery needs a server-side PDF library and an email/notification
//   // channel, neither of which I have confirmed exists on this
//   // backend yet - see the TODOs below rather than a fabricated send.
//   private async runEodReportJob(rule: AutomationRule): Promise<string> {
//     const today = istTodayISO();
//     const bookingWhere: any = { tenantId: rule.tenantId, eventDate: today };
//     if (rule.locationId) bookingWhere.locationId = rule.locationId;

//     const todaysBookings = await Booking.findAll({ where: bookingWhere });
//     const completedBookings = todaysBookings.filter(
//       (b) => b.status === "completed",
//     );
//     const bookingRevenue = completedBookings.reduce(
//       (sum, b) => sum + parseFloat(b.price),
//       0,
//     );

//     const startOfDay = new Date();
//     startOfDay.setHours(0, 0, 0, 0);
//     const endOfDay = new Date();
//     endOfDay.setHours(23, 59, 59, 999);

//     const txWhere: any = {
//       tenantId: rule.tenantId,
//       createdAt: { [Op.between]: [startOfDay, endOfDay] },
//     };
//     if (rule.locationId) txWhere.locationId = rule.locationId;
//     const todaysTransactions = await WalletTransaction.findAll({
//       where: txWhere,
//     });

//     // Only recharge and reissue_fee represent actual new money coming
//     // in. "deduct" is a customer spending balance they already
//     // recharged earlier - counting it as revenue too would double-
//     // count the same rupee twice. ticket_redeem is a cost (prizes
//     // going out), not revenue. Reversed transactions are excluded
//     // outright - that money was given back, it never stuck.
//     const revenueTypes = new Set(["recharge", "reissue_fee"]);
//     const revenueTx = todaysTransactions.filter(
//       (t) => revenueTypes.has(t.type) && !t.isReversed,
//     );
//     const cardRevenue = revenueTx.reduce(
//       (sum, t) => sum + parseFloat(t.finalAmount),
//       0,
//     );

//     const byPaymentMode: Record<string, number> = {};
//     for (const t of revenueTx) {
//       const mode = t.paymentMode || "UNKNOWN";
//       byPaymentMode[mode] =
//         (byPaymentMode[mode] || 0) + parseFloat(t.finalAmount);
//     }
//     const paymentModeBreakdown = Object.entries(byPaymentMode)
//       .map(([mode, amt]) => `${mode}: ${amt.toFixed(2)}`)
//       .join(", ");

//     // Shown separately, not netted silently against revenue above -
//     // an EOD report should make refunds/reversals visible, not fold
//     // them into a single number that hides how much went back out.
//     const refundsAndReversals = todaysTransactions.filter((t) =>
//       ["refund", "reversal"].includes(t.type),
//     );
//     const totalRefunded = refundsAndReversals.reduce(
//       (sum, t) => sum + parseFloat(t.finalAmount),
//       0,
//     );

//     const totalRevenue = bookingRevenue + cardRevenue;

//     // TODO: render this summary to PDF (pdfkit is a reasonable,
//     // pure-Node choice - `npm install pdfkit`) and deliver it via
//     // whatever email/notification service this backend uses.
//     return (
//       `EOD summary for ${today}: ${todaysBookings.length} bookings (${completedBookings.length} completed, ` +
//       `${bookingRevenue.toFixed(2)} revenue) + ${cardRevenue.toFixed(2)} card revenue [${paymentModeBreakdown || "none"}] ` +
//       `= ${totalRevenue.toFixed(2)} total. ${refundsAndReversals.length} refund/reversal(s) totaling ${totalRefunded.toFixed(2)}. ` +
//       `PDF generation/delivery not yet wired - see TODO in runEodReportJob.`
//     );
//   }

//   // Formats a DATEONLY string ("2026-10-11") into something a
//   // customer would actually want to read in a WhatsApp message - the
//   // DB/query form stays the ISO string (tomorrowStr below), this is
//   // display-only.
//   private formatBookingDateLabel(dateStr: string): string {
//     return new Date(`${dateStr}T00:00:00+05:30`).toLocaleDateString("en-IN", {
//       day: "2-digit",
//       month: "short",
//       year: "numeric",
//       timeZone: "Asia/Kolkata",
//     });
//   }

//   // "14:00:00" (Booking.startTime, a TIME column) -> "2:00 PM".
//   private formatBookingTimeLabel(timeStr: string): string {
//     const [h, m] = timeStr.split(":").map(Number);
//     const d = new Date();
//     d.setHours(h, m, 0, 0);
//     return d.toLocaleTimeString("en-IN", {
//       hour: "numeric",
//       minute: "2-digit",
//       hour12: true,
//     });
//   }

//   // NEW (Phase 2 - Automation) - finds who needs reminding (same real
//   // query as before) and now actually sends each one a WhatsApp
//   // "booking_reminder" template message via whatsapp.service.ts,
//   // rather than just counting and returning a TODO string. One
//   // booking's send failing (bad/missing phone, WhatsApp API error,
//   // etc.) is caught per-booking so it can't take down the rest of the
//   // batch - the run log message reports sent vs failed vs skipped so
//   // it's visible from the Automations screen, not just server logs.
//   private async runBookingReminderJob(rule: AutomationRule): Promise<string> {
//     // FIXED (Phase D1) - used to be plain `new Date()` + setDate(+1) +
//     // a naive UTC .toISOString() slice - "tomorrow" near midnight IST
//     // could land on the WRONG calendar day entirely (today's late
//     // evening could compute a "tomorrow" that's actually still
//     // today in IST, or vice versa). Derived from istTodayISO() now,
//     // so it's always exactly one real IST calendar day ahead.
//     const tomorrowStr = istDateLabel(
//       new Date(Date.parse(`${istTodayISO()}T00:00:00+05:30`) + 86_400_000),
//     );

//     const where: any = {
//       tenantId: rule.tenantId,
//       eventDate: tomorrowStr,
//       status: "confirmed",
//     };
//     if (rule.locationId) where.locationId = rule.locationId;

//     const upcoming = await Booking.findAll({ where });
//     if (upcoming.length === 0) {
//       return `No confirmed bookings for ${tomorrowStr} - nothing to remind.`;
//     }

//     // FIXED (best-practice pass) - was one Customer.findByPk + one
//     // Location.findByPk INSIDE the loop, i.e. up to 2 extra queries
//     // PER booking (N+1). A branch with 50 bookings tomorrow meant 100+
//     // extra round-trips for one daily job. Batched into exactly 2
//     // queries total up front instead, keyed into Maps for O(1) lookup
//     // per booking below - same result, far fewer DB hits.
//     const customerIds = [
//       ...new Set(upcoming.map((b) => b.customerId).filter(Boolean)),
//     ] as string[];
//     const customers = customerIds.length
//       ? await Customer.findAll({ where: { id: { [Op.in]: customerIds } } })
//       : [];
//     const customerById = new Map(customers.map((c) => [c.id, c]));

//     const locationIds = [
//       ...new Set(upcoming.map((b) => b.locationId).filter(Boolean)),
//     ] as string[];
//     const locations = locationIds.length
//       ? await Location.findAll({ where: { id: { [Op.in]: locationIds } } })
//       : [];
//     const locationNameById = new Map(locations.map((l) => [l.id, l.name]));

//     const dateLabel = this.formatBookingDateLabel(tomorrowStr);

//     let sent = 0;
//     let skipped = 0;
//     let failed = 0;

//     for (const booking of upcoming) {
//       // A guest (walk-in, no account) books with just a name+phone
//       // typed in at the counter; a registered customer's are on their
//       // Customer record instead. Exactly one of these is ever set
//       // (enforced at booking-creation time) - this just reads
//       // whichever one actually applies.
//       const customer = booking.customerId
//         ? customerById.get(booking.customerId)
//         : undefined;
//       const customerName = customer?.name ?? booking.guestName;
//       const phone = customer?.phone ?? booking.guestPhone;

//       if (!phone) {
//         skipped++;
//         continue;
//       }

//       // Each booking's own branch, not just the rule's - relevant for
//       // a tenant-wide rule (rule.locationId null) covering several
//       // branches in one run, where every booking still needs ITS OWN
//       // branch name on the message, not one shared guess.
//       const branchLabel =
//         locationNameById.get(booking.locationId) ?? "your branch";

//       try {
//         // NEW (category-aware template selection) - a birthday_party
//         // booking uses the dedicated birthday template (addressed to
//         // the booker, not assuming they're the birthday person -
//         // Booking has no separate celebrant-name field); every other
//         // category keeps using the plain booking_reminder template.
//         // Both templates share the same 4 positional placeholders, so
//         // the data object passed in is identical either way.
//         const reminderData = {
//           customerName: customerName || "there",
//           branchLabel,
//           dateLabel,
//           timeLabel: this.formatBookingTimeLabel(booking.startTime),
//         };

//         if (booking.category === "birthday_party") {
//           await whatsappService.sendBirthdayPartyBookingReminder(
//             phone,
//             reminderData,
//           );
//         } else {
//           await whatsappService.sendBookingReminder(phone, reminderData);
//         }
//         sent++;
//       } catch (err) {
//         console.error(
//           `[AutomationRule] booking reminder send failed for booking ${booking.id}:`,
//           err,
//         );
//         failed++;
//       }
//     }

//     return (
//       `Booking reminders for ${tomorrowStr}: ${upcoming.length} confirmed booking(s) found - ` +
//       `${sent} sent, ${failed} failed, ${skipped} skipped (no phone on file).`
//     );
//   }

//   // Finds active employees at the covered branch(es) with no
//   // attendance row for today, only once the configured cutoff has
//   // actually passed - real query against real data.
//   private async runAttendanceNagJob(rule: AutomationRule): Promise<string> {
//     const cutoffTime = rule.config?.cutoffTime as string | undefined;
//     if (!cutoffTime) return "No cutoffTime configured - skipped.";

//     const now = new Date();
//     const [cutoffH, cutoffM] = cutoffTime.split(":").map(Number);
//     // FIXED (Phase D1) - this is a deeper bug than just the date
//     // string below: cutoffTime ("22:00", say) is a time a manager set
//     // meaning IST, but now.getHours()/getMinutes() read the SERVER's
//     // local clock (UTC on Railway) - comparing an IST cutoff against
//     // a UTC current time is comparing two different clocks entirely,
//     // off by 5.5 hours. Confirmed by reading this comparison
//     // directly. Now reads the actual current IST hour/minute.
//     const nowIst = now.toLocaleTimeString("en-GB", {
//       timeZone: "Asia/Kolkata",
//       hour: "2-digit",
//       minute: "2-digit",
//       hour12: false,
//     });
//     const [nowH, nowM] = nowIst.split(":").map(Number);
//     const nowMinutes = nowH * 60 + nowM;
//     const cutoffMinutes = cutoffH * 60 + cutoffM;
//     if (nowMinutes < cutoffMinutes) {
//       return `Before today's ${cutoffTime} cutoff - skipped.`;
//     }

//     const today = istDateLabel(now);
//     const employeeWhere: any = { tenantId: rule.tenantId, status: "active" };
//     if (rule.locationId) employeeWhere.locationId = rule.locationId;

//     const employees = await Employee.findAll({ where: employeeWhere });
//     const marked = await EmployeeAttendance.findAll({
//       where: {
//         tenantId: rule.tenantId,
//         attendanceDate: today,
//         employeeId: { [Op.in]: employees.map((e) => e.id) },
//       },
//       attributes: ["employeeId"],
//     });
//     const markedIds = new Set(marked.map((m) => m.employeeId));
//     const unmarked = employees.filter((e) => !markedIds.has(e.id));

//     // TODO: notify the store manager for this branch via whatever
//     // channel makes sense (SMS, in-app, email) - unmarked employees
//     // are already correctly identified above.
//     return `${unmarked.length} of ${employees.length} employees unmarked past ${cutoffTime}. Notification not yet wired - see TODO in runAttendanceNagJob.`;
//   }

//   private async runPackageActivateJob(rule: AutomationRule): Promise<string> {
//     const packageId = rule.config?.packageId as string | undefined;
//     if (!packageId) throw new Error("No packageId in config");
//     const [count] = await Package.update(
//       { status: "active" },
//       { where: { id: packageId, tenantId: rule.tenantId } },
//     );
//     if (count === 0) throw new Error("Package not found");
//     return `Package ${packageId} activated`;
//   }

//   private async runPackageDeactivateJob(rule: AutomationRule): Promise<string> {
//     const packageId = rule.config?.packageId as string | undefined;
//     if (!packageId) throw new Error("No packageId in config");
//     const [count] = await Package.update(
//       { status: "inactive" },
//       { where: { id: packageId, tenantId: rule.tenantId } },
//     );
//     if (count === 0) throw new Error("Package not found");
//     return `Package ${packageId} deactivated`;
//   }
// }

// export default new AutomationRuleService();

// import { Op } from "sequelize";
// import CronExpressionParser from "cron-parser";
// import AutomationRule from "../db/models/automationRule";
// import AutomationRunLog from "../db/models/automationRunLog";
// import Booking from "../db/models/booking";
// import Employee from "../db/models/employee";
// import EmployeeAttendance from "../db/models/employeeAttendance";
// import Package from "../db/models/package";
// import WalletTransaction from "../db/models/walletTransaction";
// import {
//   BadRequestError,
//   ForbiddenError,
//   NotFoundError,
// } from "../utils/errors/app.error";
// import {
//   CreateRecurringRuleDTO,
//   SchedulePackageWindowDTO,
//   ListAutomationRulesDTO,
// } from "../dto/automationRule.dto";

// interface CreatorContext {
//   tenantId: string;
//   userId: string;
//   role: string;
//   locationIds: string[];
// }

// class AutomationRuleService {
//   private async assertLocationAllowed(
//     creator: CreatorContext,
//     locationId: string | null,
//   ) {
//     if (!locationId) {
//       // Tenant-wide rule (e.g. one EOD job covering every branch) -
//       // only a superadmin can create something that broad.
//       if (creator.role !== "tenant_super_admin") {
//         throw new ForbiddenError(
//           "Only a superadmin can create a tenant-wide rule",
//         );
//       }
//       return;
//     }
//     if (
//       creator.role !== "tenant_super_admin" &&
//       !creator.locationIds.includes(locationId)
//     ) {
//       throw new ForbiddenError("You can only automate your own branch");
//     }
//   }

//   async createRecurringRule(
//     creator: CreatorContext,
//     data: CreateRecurringRuleDTO,
//   ) {
//     const locationId = data.locationId ?? null;
//     await this.assertLocationAllowed(creator, locationId);

//     try {
//       CronExpressionParser.parse(data.cronExpression);
//     } catch {
//       throw new BadRequestError("That cron expression isn't valid");
//     }

//     return AutomationRule.create({
//       tenantId: creator.tenantId,
//       locationId,
//       jobType: data.jobType,
//       config: data.config,
//       scheduleType: "recurring",
//       cronExpression: data.cronExpression,
//       runAt: null,
//       status: "active",
//       createdBy: creator.userId,
//     } as any);
//   }

//   // Creates the linked activate+deactivate pair from one request - a
//   // store manager thinks of "Summer Special runs June 1 to Aug 31" as
//   // one action, even though the cron runner needs two independent,
//   // one-off rules to actually execute it.
//   async schedulePackageWindow(
//     creator: CreatorContext,
//     data: SchedulePackageWindowDTO,
//   ) {
//     const locationId =
//       creator.role === "tenant_super_admin"
//         ? (data.locationId ?? null)
//         : creator.locationIds[0];
//     if (locationId) await this.assertLocationAllowed(creator, locationId);

//     const pkg = await Package.findOne({
//       where: { id: data.packageId, tenantId: creator.tenantId },
//     });
//     if (!pkg) throw new NotFoundError("Package not found");

//     const activateRule = await AutomationRule.create({
//       tenantId: creator.tenantId,
//       locationId,
//       jobType: "package_activate",
//       config: { packageId: data.packageId },
//       scheduleType: "one_off",
//       cronExpression: null,
//       runAt: new Date(data.activateAt),
//       status: "active",
//       createdBy: creator.userId,
//     } as any);

//     const deactivateRule = await AutomationRule.create({
//       tenantId: creator.tenantId,
//       locationId,
//       jobType: "package_deactivate",
//       config: { packageId: data.packageId },
//       scheduleType: "one_off",
//       cronExpression: null,
//       runAt: new Date(data.deactivateAt),
//       status: "active",
//       createdBy: creator.userId,
//     } as any);

//     return { activateRule, deactivateRule };
//   }

//   async cancelRule(creator: CreatorContext, id: string) {
//     const rule = await AutomationRule.findOne({
//       where: { id, tenantId: creator.tenantId },
//     });
//     if (!rule) throw new NotFoundError("Rule not found");
//     await this.assertLocationAllowed(creator, rule.locationId);
//     if (["cancelled", "completed"].includes(rule.status)) {
//       throw new BadRequestError(`This rule is already ${rule.status}`);
//     }
//     await rule.update({ status: "cancelled" });
//     return rule;
//   }

//   // FIXED - the actual bug from the pagination audit. This was a bare
//   // findAll() with no limit/offset - every automation rule the
//   // tenant has ever created, every time. findAndCountAll now does
//   // the real limiting.
//   async listRules(creator: CreatorContext, filters: ListAutomationRulesDTO) {
//     const where: any = { tenantId: creator.tenantId };
//     if (creator.role === "tenant_super_admin") {
//       if (filters.locationId) where.locationId = filters.locationId;
//     } else {
//       // Tenant-wide rules (locationId null) are superadmin-only to
//       // CREATE, but a location_admin should still see them listed -
//       // an EOD job covering their branch is relevant to them even
//       // though they didn't set it up.
//       where[Op.or] = [
//         { locationId: { [Op.in]: creator.locationIds } },
//         { locationId: null },
//       ];
//     }
//     if (filters.jobType) where.jobType = filters.jobType;
//     if (filters.status) where.status = filters.status;

//     const page = filters.page && filters.page > 0 ? filters.page : 1;
//     const pageSize =
//       filters.pageSize && filters.pageSize > 0 ? filters.pageSize : 25;

//     const { rows, count } = await AutomationRule.findAndCountAll({
//       where,
//       order: [["createdAt", "DESC"]],
//       limit: pageSize,
//       offset: (page - 1) * pageSize,
//     });

//     return {
//       rules: rows,
//       pagination: {
//         page,
//         pageSize,
//         total: count,
//         totalPages: Math.max(1, Math.ceil(count / pageSize)),
//       },
//     };
//   }

//   async getRunLogs(creator: CreatorContext, ruleId: string) {
//     const rule = await AutomationRule.findOne({
//       where: { id: ruleId, tenantId: creator.tenantId },
//     });
//     if (!rule) throw new NotFoundError("Rule not found");
//     await this.assertLocationAllowed(creator, rule.locationId);

//     return AutomationRunLog.findAll({
//       where: { ruleId },
//       order: [["ranAt", "DESC"]],
//       limit: 50,
//     });
//   }

//   private async logRun(
//     rule: AutomationRule,
//     status: "success" | "failed",
//     message: string,
//     durationMs: number,
//   ) {
//     await AutomationRunLog.create({
//       tenantId: rule.tenantId,
//       ruleId: rule.id,
//       status,
//       message,
//       durationMs,
//     } as any);
//   }

//   // The cron entry point - called once a minute by the scheduler
//   // bootstrap, same as price schedules. Recurring rules are checked
//   // via cron-parser rather than node-cron itself, since node-cron
//   // schedules STATIC tasks registered at startup - it has no way to
//   // ask "does this expression, stored in the database and possibly
//   // created five minutes ago, match right now." cron-parser answers
//   // exactly that: "what's the most recent time this expression would
//   // have fired, and was that after this rule's lastRunAt."
//   async runDueRules() {
//     await this.runDueRecurringRules();
//     await this.runDueOneOffRules();
//   }

//   private async runDueRecurringRules() {
//     const rules = await AutomationRule.findAll({
//       where: { scheduleType: "recurring", status: "active" },
//     });

//     const now = new Date();
//     for (const rule of rules) {
//       if (!rule.cronExpression) continue;
//       let due = false;
//       try {
//         const interval = CronExpressionParser.parse(rule.cronExpression, {
//           currentDate: now,
//         });
//         const mostRecentFireTime = interval.prev().toDate();
//         due =
//           !rule.lastRunAt ||
//           mostRecentFireTime.getTime() > rule.lastRunAt.getTime();
//       } catch {
//         continue; // a corrupted cron expression shouldn't crash the whole tick
//       }
//       if (due) await this.executeRule(rule);
//     }
//   }

//   private async runDueOneOffRules() {
//     const rules = await AutomationRule.findAll({
//       where: {
//         scheduleType: "one_off",
//         status: "active",
//         runAt: { [Op.lte]: new Date() },
//       },
//     });
//     for (const rule of rules) {
//       await this.executeRule(rule);
//       await rule.update({ status: "completed" });
//     }
//   }

//   private async executeRule(rule: AutomationRule) {
//     const start = Date.now();
//     try {
//       const message = await this.dispatch(rule);
//       await rule.update({ lastRunAt: new Date() });
//       await this.logRun(rule, "success", message, Date.now() - start);
//     } catch (err: any) {
//       await this.logRun(
//         rule,
//         "failed",
//         err?.message || "Unknown error",
//         Date.now() - start,
//       );
//     }
//   }

//   private async dispatch(rule: AutomationRule): Promise<string> {
//     switch (rule.jobType) {
//       case "eod_report":
//         return this.runEodReportJob(rule);
//       case "booking_reminder":
//         return this.runBookingReminderJob(rule);
//       case "attendance_nag":
//         return this.runAttendanceNagJob(rule);
//       case "package_activate":
//         return this.runPackageActivateJob(rule);
//       case "package_deactivate":
//         return this.runPackageDeactivateJob(rule);
//       default:
//         throw new Error(`Unknown job type: ${rule.jobType}`);
//     }
//   }

//   // Gathers real, accurate booking counts for the branch(es) this
//   // rule covers - deliberately just counts and totals from actual
//   // rows, nothing adjusted or estimated. Actual PDF rendering and
//   // delivery needs a server-side PDF library and an email/notification
//   // channel, neither of which I have confirmed exists on this
//   // backend yet - see the TODOs below rather than a fabricated send.
//   private async runEodReportJob(rule: AutomationRule): Promise<string> {
//     const today = new Date().toISOString().slice(0, 10);
//     const bookingWhere: any = { tenantId: rule.tenantId, eventDate: today };
//     if (rule.locationId) bookingWhere.locationId = rule.locationId;

//     const todaysBookings = await Booking.findAll({ where: bookingWhere });
//     const completedBookings = todaysBookings.filter(
//       (b) => b.status === "completed",
//     );
//     const bookingRevenue = completedBookings.reduce(
//       (sum, b) => sum + parseFloat(b.price),
//       0,
//     );

//     const startOfDay = new Date();
//     startOfDay.setHours(0, 0, 0, 0);
//     const endOfDay = new Date();
//     endOfDay.setHours(23, 59, 59, 999);

//     const txWhere: any = {
//       tenantId: rule.tenantId,
//       createdAt: { [Op.between]: [startOfDay, endOfDay] },
//     };
//     if (rule.locationId) txWhere.locationId = rule.locationId;
//     const todaysTransactions = await WalletTransaction.findAll({
//       where: txWhere,
//     });

//     // Only recharge and reissue_fee represent actual new money coming
//     // in. "deduct" is a customer spending balance they already
//     // recharged earlier - counting it as revenue too would double-
//     // count the same rupee twice. ticket_redeem is a cost (prizes
//     // going out), not revenue. Reversed transactions are excluded
//     // outright - that money was given back, it never stuck.
//     const revenueTypes = new Set(["recharge", "reissue_fee"]);
//     const revenueTx = todaysTransactions.filter(
//       (t) => revenueTypes.has(t.type) && !t.isReversed,
//     );
//     const cardRevenue = revenueTx.reduce(
//       (sum, t) => sum + parseFloat(t.finalAmount),
//       0,
//     );

//     const byPaymentMode: Record<string, number> = {};
//     for (const t of revenueTx) {
//       const mode = t.paymentMode || "UNKNOWN";
//       byPaymentMode[mode] =
//         (byPaymentMode[mode] || 0) + parseFloat(t.finalAmount);
//     }
//     const paymentModeBreakdown = Object.entries(byPaymentMode)
//       .map(([mode, amt]) => `${mode}: ${amt.toFixed(2)}`)
//       .join(", ");

//     // Shown separately, not netted silently against revenue above -
//     // an EOD report should make refunds/reversals visible, not fold
//     // them into a single number that hides how much went back out.
//     const refundsAndReversals = todaysTransactions.filter((t) =>
//       ["refund", "reversal"].includes(t.type),
//     );
//     const totalRefunded = refundsAndReversals.reduce(
//       (sum, t) => sum + parseFloat(t.finalAmount),
//       0,
//     );

//     const totalRevenue = bookingRevenue + cardRevenue;

//     // TODO: render this summary to PDF (pdfkit is a reasonable,
//     // pure-Node choice - `npm install pdfkit`) and deliver it via
//     // whatever email/notification service this backend uses.
//     return (
//       `EOD summary for ${today}: ${todaysBookings.length} bookings (${completedBookings.length} completed, ` +
//       `${bookingRevenue.toFixed(2)} revenue) + ${cardRevenue.toFixed(2)} card revenue [${paymentModeBreakdown || "none"}] ` +
//       `= ${totalRevenue.toFixed(2)} total. ${refundsAndReversals.length} refund/reversal(s) totaling ${totalRefunded.toFixed(2)}. ` +
//       `PDF generation/delivery not yet wired - see TODO in runEodReportJob.`
//     );
//   }

//   // Finds exactly who needs reminding - real data, real query.
//   // Sending the actual reminder needs an SMS/notification channel;
//   // this codebase already uses Fast2SMS for OTP, which is the most
//   // likely place to wire this in, but I don't have that service's
//   // exact method signature confirmed here.
//   private async runBookingReminderJob(rule: AutomationRule): Promise<string> {
//     const tomorrow = new Date();
//     tomorrow.setDate(tomorrow.getDate() + 1);
//     const tomorrowStr = tomorrow.toISOString().slice(0, 10);

//     const where: any = {
//       tenantId: rule.tenantId,
//       eventDate: tomorrowStr,
//       status: "confirmed",
//     };
//     if (rule.locationId) where.locationId = rule.locationId;

//     const upcoming = await Booking.findAll({ where });
//     // TODO: send each of these via your SMS/notification service -
//     // upcoming[i].customerId or guestPhone identifies who to reach.
//     return `${upcoming.length} confirmed booking(s) for ${tomorrowStr} found and ready to remind. Actual send not yet wired - see TODO in runBookingReminderJob.`;
//   }

//   // Finds active employees at the covered branch(es) with no
//   // attendance row for today, only once the configured cutoff has
//   // actually passed - real query against real data.
//   private async runAttendanceNagJob(rule: AutomationRule): Promise<string> {
//     const cutoffTime = rule.config?.cutoffTime as string | undefined;
//     if (!cutoffTime) return "No cutoffTime configured - skipped.";

//     const now = new Date();
//     const [cutoffH, cutoffM] = cutoffTime.split(":").map(Number);
//     const nowMinutes = now.getHours() * 60 + now.getMinutes();
//     const cutoffMinutes = cutoffH * 60 + cutoffM;
//     if (nowMinutes < cutoffMinutes) {
//       return `Before today's ${cutoffTime} cutoff - skipped.`;
//     }

//     const today = now.toISOString().slice(0, 10);
//     const employeeWhere: any = { tenantId: rule.tenantId, status: "active" };
//     if (rule.locationId) employeeWhere.locationId = rule.locationId;

//     const employees = await Employee.findAll({ where: employeeWhere });
//     const marked = await EmployeeAttendance.findAll({
//       where: {
//         tenantId: rule.tenantId,
//         attendanceDate: today,
//         employeeId: { [Op.in]: employees.map((e) => e.id) },
//       },
//       attributes: ["employeeId"],
//     });
//     const markedIds = new Set(marked.map((m) => m.employeeId));
//     const unmarked = employees.filter((e) => !markedIds.has(e.id));

//     // TODO: notify the store manager for this branch via whatever
//     // channel makes sense (SMS, in-app, email) - unmarked employees
//     // are already correctly identified above.
//     return `${unmarked.length} of ${employees.length} employees unmarked past ${cutoffTime}. Notification not yet wired - see TODO in runAttendanceNagJob.`;
//   }

//   private async runPackageActivateJob(rule: AutomationRule): Promise<string> {
//     const packageId = rule.config?.packageId as string | undefined;
//     if (!packageId) throw new Error("No packageId in config");
//     const [count] = await Package.update(
//       { status: "active" },
//       { where: { id: packageId, tenantId: rule.tenantId } },
//     );
//     if (count === 0) throw new Error("Package not found");
//     return `Package ${packageId} activated`;
//   }

//   private async runPackageDeactivateJob(rule: AutomationRule): Promise<string> {
//     const packageId = rule.config?.packageId as string | undefined;
//     if (!packageId) throw new Error("No packageId in config");
//     const [count] = await Package.update(
//       { status: "inactive" },
//       { where: { id: packageId, tenantId: rule.tenantId } },
//     );
//     if (count === 0) throw new Error("Package not found");
//     return `Package ${packageId} deactivated`;
//   }
// }

// export default new AutomationRuleService();

import { Op } from "sequelize";
import CronExpressionParser from "cron-parser";
import AutomationRule from "../db/models/automationRule";
import AutomationRunLog from "../db/models/automationRunLog";
import Booking from "../db/models/booking";
import Customer from "../db/models/customer";
import Location from "../db/models/location";
import Employee from "../db/models/employee";
import EmployeeAttendance from "../db/models/employeeAttendance";
import Package from "../db/models/package";
import WalletTransaction from "../db/models/walletTransaction";
import whatsappService from "./whatsapp.service";
import { istTodayISO, istDateLabel } from "../utils/date.util";
import {
  BadRequestError,
  ForbiddenError,
  NotFoundError,
} from "../utils/errors/app.error";
import {
  CreateRecurringRuleDTO,
  SchedulePackageWindowDTO,
  ListAutomationRulesDTO,
} from "../dto/automationRule.dto";

interface CreatorContext {
  tenantId: string;
  userId: string;
  role: string;
  locationIds: string[];
}

class AutomationRuleService {
  private async assertLocationAllowed(
    creator: CreatorContext,
    locationId: string | null,
  ) {
    if (!locationId) {
      // Tenant-wide rule (e.g. one EOD job covering every branch) -
      // only a superadmin can create something that broad.
      if (creator.role !== "tenant_super_admin") {
        throw new ForbiddenError(
          "Only a superadmin can create a tenant-wide rule",
        );
      }
      return;
    }
    if (
      creator.role !== "tenant_super_admin" &&
      !creator.locationIds.includes(locationId)
    ) {
      throw new ForbiddenError("You can only automate your own branch");
    }
  }

  async createRecurringRule(
    creator: CreatorContext,
    data: CreateRecurringRuleDTO,
  ) {
    const locationId = data.locationId ?? null;
    await this.assertLocationAllowed(creator, locationId);

    try {
      CronExpressionParser.parse(data.cronExpression);
    } catch {
      throw new BadRequestError("That cron expression isn't valid");
    }

    return AutomationRule.create({
      tenantId: creator.tenantId,
      locationId,
      jobType: data.jobType,
      config: data.config,
      scheduleType: "recurring",
      cronExpression: data.cronExpression,
      runAt: null,
      status: "active",
      createdBy: creator.userId,
    } as any);
  }

  // Creates the linked activate+deactivate pair from one request - a
  // store manager thinks of "Summer Special runs June 1 to Aug 31" as
  // one action, even though the cron runner needs two independent,
  // one-off rules to actually execute it.
  async schedulePackageWindow(
    creator: CreatorContext,
    data: SchedulePackageWindowDTO,
  ) {
    const locationId =
      creator.role === "tenant_super_admin"
        ? (data.locationId ?? null)
        : creator.locationIds[0];
    if (locationId) await this.assertLocationAllowed(creator, locationId);

    const pkg = await Package.findOne({
      where: { id: data.packageId, tenantId: creator.tenantId },
    });
    if (!pkg) throw new NotFoundError("Package not found");

    const activateRule = await AutomationRule.create({
      tenantId: creator.tenantId,
      locationId,
      jobType: "package_activate",
      config: { packageId: data.packageId },
      scheduleType: "one_off",
      cronExpression: null,
      runAt: new Date(data.activateAt),
      status: "active",
      createdBy: creator.userId,
    } as any);

    const deactivateRule = await AutomationRule.create({
      tenantId: creator.tenantId,
      locationId,
      jobType: "package_deactivate",
      config: { packageId: data.packageId },
      scheduleType: "one_off",
      cronExpression: null,
      runAt: new Date(data.deactivateAt),
      status: "active",
      createdBy: creator.userId,
    } as any);

    return { activateRule, deactivateRule };
  }

  async cancelRule(creator: CreatorContext, id: string) {
    const rule = await AutomationRule.findOne({
      where: { id, tenantId: creator.tenantId },
    });
    if (!rule) throw new NotFoundError("Rule not found");
    await this.assertLocationAllowed(creator, rule.locationId);
    if (["cancelled", "completed"].includes(rule.status)) {
      throw new BadRequestError(`This rule is already ${rule.status}`);
    }
    await rule.update({ status: "cancelled" });
    return rule;
  }

  // NEW - the "Test Now" equivalent for automation rules, same idea
  // as eodEmail.service.ts's sendForLocation/sendWhatsappTest being
  // reused directly for that feature's test button: this fires the
  // SAME executeRule() the cron tick uses (dispatch -> real job ->
  // logRun), just triggered on demand instead of waiting for the
  // schedule. No separate "fake send" path - if this succeeds, a real
  // WhatsApp message genuinely went out, exactly like the scheduled
  // run would. lastRunAt does get updated same as any real run (see
  // executeRule), which is correct, not a side-effect to work around -
  // it just means today's already-due scheduled fire (if later today)
  // won't double-send on top of this test.
  async runRuleNow(creator: CreatorContext, id: string) {
    const rule = await AutomationRule.findOne({
      where: { id, tenantId: creator.tenantId },
    });
    if (!rule) throw new NotFoundError("Rule not found");
    await this.assertLocationAllowed(creator, rule.locationId);

    await this.executeRule(rule);

    // executeRule() always writes a log row (success or failed) before
    // returning - reading it back is how the caller gets an immediate
    // "X sent, Y failed" result instead of just "triggered, go check
    // history yourself."
    const [latestLog] = await AutomationRunLog.findAll({
      where: { ruleId: rule.id },
      order: [["ranAt", "DESC"]],
      limit: 1,
    });

    return { rule, log: latestLog ?? null };
  }

  // FIXED - the actual bug from the pagination audit. This was a bare
  // findAll() with no limit/offset - every automation rule the
  // tenant has ever created, every time. findAndCountAll now does
  // the real limiting.
  async listRules(creator: CreatorContext, filters: ListAutomationRulesDTO) {
    const where: any = { tenantId: creator.tenantId };
    if (creator.role === "tenant_super_admin") {
      if (filters.locationId) where.locationId = filters.locationId;
    } else {
      // Tenant-wide rules (locationId null) are superadmin-only to
      // CREATE, but a location_admin should still see them listed -
      // an EOD job covering their branch is relevant to them even
      // though they didn't set it up.
      where[Op.or] = [
        { locationId: { [Op.in]: creator.locationIds } },
        { locationId: null },
      ];
    }
    if (filters.jobType) where.jobType = filters.jobType;
    if (filters.status) where.status = filters.status;

    const page = filters.page && filters.page > 0 ? filters.page : 1;
    const pageSize =
      filters.pageSize && filters.pageSize > 0 ? filters.pageSize : 25;

    const { rows, count } = await AutomationRule.findAndCountAll({
      where,
      order: [["createdAt", "DESC"]],
      limit: pageSize,
      offset: (page - 1) * pageSize,
    });

    return {
      rules: rows,
      pagination: {
        page,
        pageSize,
        total: count,
        totalPages: Math.max(1, Math.ceil(count / pageSize)),
      },
    };
  }

  async getRunLogs(creator: CreatorContext, ruleId: string) {
    const rule = await AutomationRule.findOne({
      where: { id: ruleId, tenantId: creator.tenantId },
    });
    if (!rule) throw new NotFoundError("Rule not found");
    await this.assertLocationAllowed(creator, rule.locationId);

    return AutomationRunLog.findAll({
      where: { ruleId },
      order: [["ranAt", "DESC"]],
      limit: 50,
    });
  }

  private async logRun(
    rule: AutomationRule,
    status: "success" | "failed",
    message: string,
    durationMs: number,
  ) {
    await AutomationRunLog.create({
      tenantId: rule.tenantId,
      ruleId: rule.id,
      status,
      message,
      durationMs,
    } as any);
  }

  // The cron entry point - called once a minute by the scheduler
  // bootstrap, same as price schedules. Recurring rules are checked
  // via cron-parser rather than node-cron itself, since node-cron
  // schedules STATIC tasks registered at startup - it has no way to
  // ask "does this expression, stored in the database and possibly
  // created five minutes ago, match right now." cron-parser answers
  // exactly that: "what's the most recent time this expression would
  // have fired, and was that after this rule's lastRunAt."
  async runDueRules() {
    await this.runDueRecurringRules();
    await this.runDueOneOffRules();
  }

  private async runDueRecurringRules() {
    const rules = await AutomationRule.findAll({
      where: { scheduleType: "recurring", status: "active" },
    });

    const now = new Date();
    for (const rule of rules) {
      if (!rule.cronExpression) continue;
      let due = false;
      try {
        const interval = CronExpressionParser.parse(rule.cronExpression, {
          currentDate: now,
        });
        const mostRecentFireTime = interval.prev().toDate();
        due =
          !rule.lastRunAt ||
          mostRecentFireTime.getTime() > rule.lastRunAt.getTime();
      } catch {
        continue; // a corrupted cron expression shouldn't crash the whole tick
      }
      if (due) await this.executeRule(rule);
    }
  }

  private async runDueOneOffRules() {
    const rules = await AutomationRule.findAll({
      where: {
        scheduleType: "one_off",
        status: "active",
        runAt: { [Op.lte]: new Date() },
      },
    });
    for (const rule of rules) {
      await this.executeRule(rule);
      await rule.update({ status: "completed" });
    }
  }

  private async executeRule(rule: AutomationRule) {
    const start = Date.now();
    try {
      const message = await this.dispatch(rule);
      await rule.update({ lastRunAt: new Date() });
      await this.logRun(rule, "success", message, Date.now() - start);
    } catch (err: any) {
      await this.logRun(
        rule,
        "failed",
        err?.message || "Unknown error",
        Date.now() - start,
      );
    }
  }

  private async dispatch(rule: AutomationRule): Promise<string> {
    switch (rule.jobType) {
      case "eod_report":
        return this.runEodReportJob(rule);
      case "booking_reminder":
        return this.runBookingReminderJob(rule);
      case "attendance_nag":
        return this.runAttendanceNagJob(rule);
      case "package_activate":
        return this.runPackageActivateJob(rule);
      case "package_deactivate":
        return this.runPackageDeactivateJob(rule);
      default:
        throw new Error(`Unknown job type: ${rule.jobType}`);
    }
  }

  // Gathers real, accurate booking counts for the branch(es) this
  // rule covers - deliberately just counts and totals from actual
  // rows, nothing adjusted or estimated. Actual PDF rendering and
  // delivery needs a server-side PDF library and an email/notification
  // channel, neither of which I have confirmed exists on this
  // backend yet - see the TODOs below rather than a fabricated send.
  private async runEodReportJob(rule: AutomationRule): Promise<string> {
    const today = istTodayISO();
    const bookingWhere: any = { tenantId: rule.tenantId, eventDate: today };
    if (rule.locationId) bookingWhere.locationId = rule.locationId;

    const todaysBookings = await Booking.findAll({ where: bookingWhere });
    const completedBookings = todaysBookings.filter(
      (b) => b.status === "completed",
    );
    const bookingRevenue = completedBookings.reduce(
      (sum, b) => sum + parseFloat(b.price),
      0,
    );

    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date();
    endOfDay.setHours(23, 59, 59, 999);

    const txWhere: any = {
      tenantId: rule.tenantId,
      createdAt: { [Op.between]: [startOfDay, endOfDay] },
    };
    if (rule.locationId) txWhere.locationId = rule.locationId;
    const todaysTransactions = await WalletTransaction.findAll({
      where: txWhere,
    });

    // Only recharge and reissue_fee represent actual new money coming
    // in. "deduct" is a customer spending balance they already
    // recharged earlier - counting it as revenue too would double-
    // count the same rupee twice. ticket_redeem is a cost (prizes
    // going out), not revenue. Reversed transactions are excluded
    // outright - that money was given back, it never stuck.
    const revenueTypes = new Set(["recharge", "reissue_fee"]);
    const revenueTx = todaysTransactions.filter(
      (t) => revenueTypes.has(t.type) && !t.isReversed,
    );
    const cardRevenue = revenueTx.reduce(
      (sum, t) => sum + parseFloat(t.finalAmount),
      0,
    );

    const byPaymentMode: Record<string, number> = {};
    for (const t of revenueTx) {
      const mode = t.paymentMode || "UNKNOWN";
      byPaymentMode[mode] =
        (byPaymentMode[mode] || 0) + parseFloat(t.finalAmount);
    }
    const paymentModeBreakdown = Object.entries(byPaymentMode)
      .map(([mode, amt]) => `${mode}: ${amt.toFixed(2)}`)
      .join(", ");

    // Shown separately, not netted silently against revenue above -
    // an EOD report should make refunds/reversals visible, not fold
    // them into a single number that hides how much went back out.
    const refundsAndReversals = todaysTransactions.filter((t) =>
      ["refund", "reversal"].includes(t.type),
    );
    const totalRefunded = refundsAndReversals.reduce(
      (sum, t) => sum + parseFloat(t.finalAmount),
      0,
    );

    const totalRevenue = bookingRevenue + cardRevenue;

    // TODO: render this summary to PDF (pdfkit is a reasonable,
    // pure-Node choice - `npm install pdfkit`) and deliver it via
    // whatever email/notification service this backend uses.
    return (
      `EOD summary for ${today}: ${todaysBookings.length} bookings (${completedBookings.length} completed, ` +
      `${bookingRevenue.toFixed(2)} revenue) + ${cardRevenue.toFixed(2)} card revenue [${paymentModeBreakdown || "none"}] ` +
      `= ${totalRevenue.toFixed(2)} total. ${refundsAndReversals.length} refund/reversal(s) totaling ${totalRefunded.toFixed(2)}. ` +
      `PDF generation/delivery not yet wired - see TODO in runEodReportJob.`
    );
  }

  // Formats a DATEONLY string ("2026-10-11") into something a
  // customer would actually want to read in a WhatsApp message - the
  // DB/query form stays the ISO string (tomorrowStr below), this is
  // display-only.
  private formatBookingDateLabel(dateStr: string): string {
    return new Date(`${dateStr}T00:00:00+05:30`).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      timeZone: "Asia/Kolkata",
    });
  }

  // "14:00:00" (Booking.startTime, a TIME column) -> "2:00 PM".
  private formatBookingTimeLabel(timeStr: string): string {
    const [h, m] = timeStr.split(":").map(Number);
    const d = new Date();
    d.setHours(h, m, 0, 0);
    return d.toLocaleTimeString("en-IN", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    });
  }

  // NEW (Phase 2 - Automation) - finds who needs reminding (same real
  // query as before) and now actually sends each one a WhatsApp
  // "booking_reminder" template message via whatsapp.service.ts,
  // rather than just counting and returning a TODO string. One
  // booking's send failing (bad/missing phone, WhatsApp API error,
  // etc.) is caught per-booking so it can't take down the rest of the
  // batch - the run log message reports sent vs failed vs skipped so
  // it's visible from the Automations screen, not just server logs.
  private async runBookingReminderJob(rule: AutomationRule): Promise<string> {
    // FIXED (Phase D1) - used to be plain `new Date()` + setDate(+1) +
    // a naive UTC .toISOString() slice - "tomorrow" near midnight IST
    // could land on the WRONG calendar day entirely (today's late
    // evening could compute a "tomorrow" that's actually still
    // today in IST, or vice versa). Derived from istTodayISO() now,
    // so it's always exactly one real IST calendar day ahead.
    const tomorrowStr = istDateLabel(
      new Date(Date.parse(`${istTodayISO()}T00:00:00+05:30`) + 86_400_000),
    );

    const where: any = {
      tenantId: rule.tenantId,
      eventDate: tomorrowStr,
      status: "confirmed",
    };
    if (rule.locationId) where.locationId = rule.locationId;

    const upcoming = await Booking.findAll({ where });
    if (upcoming.length === 0) {
      return `No confirmed bookings for ${tomorrowStr} - nothing to remind.`;
    }

    // FIXED (best-practice pass) - was one Customer.findByPk + one
    // Location.findByPk INSIDE the loop, i.e. up to 2 extra queries
    // PER booking (N+1). A branch with 50 bookings tomorrow meant 100+
    // extra round-trips for one daily job. Batched into exactly 2
    // queries total up front instead, keyed into Maps for O(1) lookup
    // per booking below - same result, far fewer DB hits.
    const customerIds = [
      ...new Set(upcoming.map((b) => b.customerId).filter(Boolean)),
    ] as string[];
    const customers = customerIds.length
      ? await Customer.findAll({ where: { id: { [Op.in]: customerIds } } })
      : [];
    const customerById = new Map(customers.map((c) => [c.id, c]));

    const locationIds = [
      ...new Set(upcoming.map((b) => b.locationId).filter(Boolean)),
    ] as string[];
    const locations = locationIds.length
      ? await Location.findAll({ where: { id: { [Op.in]: locationIds } } })
      : [];
    const locationNameById = new Map(locations.map((l) => [l.id, l.name]));

    const dateLabel = this.formatBookingDateLabel(tomorrowStr);

    let sent = 0;
    let skipped = 0;
    let failed = 0;

    for (const booking of upcoming) {
      // A guest (walk-in, no account) books with just a name+phone
      // typed in at the counter; a registered customer's are on their
      // Customer record instead. Exactly one of these is ever set
      // (enforced at booking-creation time) - this just reads
      // whichever one actually applies.
      const customer = booking.customerId
        ? customerById.get(booking.customerId)
        : undefined;
      const customerName = customer?.name ?? booking.guestName;
      const phone = customer?.phone ?? booking.guestPhone;

      if (!phone) {
        skipped++;
        continue;
      }

      // Each booking's own branch, not just the rule's - relevant for
      // a tenant-wide rule (rule.locationId null) covering several
      // branches in one run, where every booking still needs ITS OWN
      // branch name on the message, not one shared guess.
      const branchLabel =
        locationNameById.get(booking.locationId) ?? "your branch";

      try {
        // NEW (category-aware template selection) - a birthday_party
        // booking uses the dedicated birthday template (addressed to
        // the booker, not assuming they're the birthday person -
        // Booking has no separate celebrant-name field); every other
        // category keeps using the plain booking_reminder template.
        // Both templates share the same 4 positional placeholders, so
        // the data object passed in is identical either way.
        const reminderData = {
          customerName: customerName || "there",
          branchLabel,
          dateLabel,
          timeLabel: this.formatBookingTimeLabel(booking.startTime),
        };

        if (booking.category === "birthday_party") {
          await whatsappService.sendBirthdayPartyBookingReminder(
            phone,
            reminderData,
          );
        } else {
          await whatsappService.sendBookingReminder(phone, reminderData);
        }
        sent++;
      } catch (err) {
        console.error(
          `[AutomationRule] booking reminder send failed for booking ${booking.id}:`,
          err,
        );
        failed++;
      }
    }

    return (
      `Booking reminders for ${tomorrowStr}: ${upcoming.length} confirmed booking(s) found - ` +
      `${sent} sent, ${failed} failed, ${skipped} skipped (no phone on file).`
    );
  }

  // Finds active employees at the covered branch(es) with no
  // attendance row for today, only once the configured cutoff has
  // actually passed - real query against real data.
  private async runAttendanceNagJob(rule: AutomationRule): Promise<string> {
    const cutoffTime = rule.config?.cutoffTime as string | undefined;
    if (!cutoffTime) return "No cutoffTime configured - skipped.";

    const now = new Date();
    const [cutoffH, cutoffM] = cutoffTime.split(":").map(Number);
    // FIXED (Phase D1) - this is a deeper bug than just the date
    // string below: cutoffTime ("22:00", say) is a time a manager set
    // meaning IST, but now.getHours()/getMinutes() read the SERVER's
    // local clock (UTC on Railway) - comparing an IST cutoff against
    // a UTC current time is comparing two different clocks entirely,
    // off by 5.5 hours. Confirmed by reading this comparison
    // directly. Now reads the actual current IST hour/minute.
    const nowIst = now.toLocaleTimeString("en-GB", {
      timeZone: "Asia/Kolkata",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });
    const [nowH, nowM] = nowIst.split(":").map(Number);
    const nowMinutes = nowH * 60 + nowM;
    const cutoffMinutes = cutoffH * 60 + cutoffM;
    if (nowMinutes < cutoffMinutes) {
      return `Before today's ${cutoffTime} cutoff - skipped.`;
    }

    const today = istDateLabel(now);
    const employeeWhere: any = { tenantId: rule.tenantId, status: "active" };
    if (rule.locationId) employeeWhere.locationId = rule.locationId;

    const employees = await Employee.findAll({ where: employeeWhere });
    const marked = await EmployeeAttendance.findAll({
      where: {
        tenantId: rule.tenantId,
        attendanceDate: today,
        employeeId: { [Op.in]: employees.map((e) => e.id) },
      },
      attributes: ["employeeId"],
    });
    const markedIds = new Set(marked.map((m) => m.employeeId));
    const unmarked = employees.filter((e) => !markedIds.has(e.id));

    // TODO: notify the store manager for this branch via whatever
    // channel makes sense (SMS, in-app, email) - unmarked employees
    // are already correctly identified above.
    return `${unmarked.length} of ${employees.length} employees unmarked past ${cutoffTime}. Notification not yet wired - see TODO in runAttendanceNagJob.`;
  }

  private async runPackageActivateJob(rule: AutomationRule): Promise<string> {
    const packageId = rule.config?.packageId as string | undefined;
    if (!packageId) throw new Error("No packageId in config");
    const [count] = await Package.update(
      { status: "active" },
      { where: { id: packageId, tenantId: rule.tenantId } },
    );
    if (count === 0) throw new Error("Package not found");
    return `Package ${packageId} activated`;
  }

  private async runPackageDeactivateJob(rule: AutomationRule): Promise<string> {
    const packageId = rule.config?.packageId as string | undefined;
    if (!packageId) throw new Error("No packageId in config");
    const [count] = await Package.update(
      { status: "inactive" },
      { where: { id: packageId, tenantId: rule.tenantId } },
    );
    if (count === 0) throw new Error("Package not found");
    return `Package ${packageId} deactivated`;
  }
}

export default new AutomationRuleService();
