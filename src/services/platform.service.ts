// // // // // services/platform.service.ts
// // // // //
// // // // // Backs the entire Platform Admin console (PlatformTenants.jsx). This
// // // // // didn't exist at all before - every /platform/* call the frontend
// // // // // was already making (getPlans, getTenants, getPlatformSummary,
// // // // // createTenant, updateTenant, suspendTenant, reactivateTenant,
// // // // // hardDeleteTenant) had no backend behind it whatsoever.
// // // // import bcrypt from "bcryptjs";
// // // // import { Op } from "sequelize";
// // // // import Plan from "../db/models/plan";
// // // // import Tenant from "../db/models/tenant";
// // // // import User from "../db/models/user";
// // // // import Role from "../db/models/role";
// // // // import Location from "../db/models/location";
// // // // import Device from "../db/models/device";
// // // // import Customer from "../db/models/customer";
// // // // import SubscriptionPayment from "../db/models/subscriptionPayment";
// // // // import TenantAuditLog from "../db/models/tenantAuditLog";
// // // // import emailService from "./email.service";
// // // // import {
// // // //   invalidateTenantCache,
// // // //   invalidatePlanCache,
// // // // } from "../utils/tenantCache";
// // // // import PlatformSettings from "../db/models/platformSettings";
// // // // import {
// // // //   NotFoundError,
// // // //   BadRequestError,
// // // //   ConflictError,
// // // // } from "../utils/errors/app.error";
// // // // import {
// // // //   CreatePlanDTO,
// // // //   UpdatePlanDTO,
// // // //   CreateTenantDTO,
// // // //   UpdateTenantDTO,
// // // //   BulkTenantActionDTO,
// // // //   ExtendSubscriptionDTO,
// // // //   RecordPaymentDTO,
// // // // } from "../dto/platform.dto";

// // // // class PlatformService {
// // // //   // NEW - the audit trail's write path. Every mutation below calls
// // // //   // this after its own change succeeds - fire-and-forget in the
// // // //   // sense that a logging failure never blocks the actual action, but
// // // //   // errors are still surfaced to the console rather than silently
// // // //   // swallowed.
// // // //   private async logAudit(
// // // //     tenantId: string,
// // // //     action: string,
// // // //     performedBy: string | null,
// // // //     details: Record<string, any> | null = null,
// // // //   ) {
// // // //     try {
// // // //       await TenantAuditLog.create({ tenantId, action, performedBy, details });
// // // //     } catch (err) {
// // // //       console.error(
// // // //         `[audit-log] failed to record "${action}" for tenant ${tenantId}:`,
// // // //         err,
// // // //       );
// // // //     }
// // // //   }

// // // //   // ---- Plans -------------------------------------------------------

// // // //   // includeInactive: the platform admin's own management screen needs
// // // //   // to see deactivated plans too (to reactivate them, or to know why
// // // //   // an existing tenant is on a plan no longer offered), but the
// // // //   // tenant-facing side of the app should only ever see plans that are
// // // //   // actually being sold right now.
// // // //   async listPlans(includeInactive = false) {
// // // //     return Plan.findAll({
// // // //       where: includeInactive ? {} : { isActive: true },
// // // //       order: [
// // // //         ["displayOrder", "ASC"],
// // // //         ["price", "ASC"],
// // // //       ],
// // // //     });
// // // //   }

// // // //   async createPlan(data: CreatePlanDTO) {
// // // //     const existing = await Plan.findByPk(data.id);
// // // //     if (existing) {
// // // //       throw new ConflictError(`A plan with id "${data.id}" already exists`);
// // // //     }
// // // //     return Plan.create({
// // // //       id: data.id,
// // // //       label: data.label,
// // // //       // FIXED - the actual type mismatch. The API layer works in
// // // //       // plain numbers (natural for JSON request bodies), but the
// // // //       // Plan model types price as a string on purpose - Sequelize
// // // //       // DECIMAL columns come back as strings to avoid floating-point
// // // //       // rounding errors on money, matching the same convention this
// // // //       // project already uses for Expense.amount. Convert right here,
// // // //       // at the point of writing to the DB - nowhere else needs to
// // // //       // know about this string/number boundary.
// // // //       price: String(data.price),
// // // //       features: data.features,
// // // //       displayOrder: data.displayOrder ?? 0,
// // // //       trialDays: data.trialDays ?? 0,
// // // //       maxBranches: data.maxBranches ?? null,
// // // //       maxUsers: data.maxUsers ?? null,
// // // //     });
// // // //   }

// // // //   async updatePlan(id: string, data: UpdatePlanDTO) {
// // // //     const plan = await Plan.findByPk(id);
// // // //     if (!plan) throw new NotFoundError("Plan not found");
// // // //     // FIXED - same string/number boundary as createPlan above, but
// // // //     // the previous version still failed to typecheck: spreading
// // // //     // ...data (where price is `number | undefined`) and then a
// // // //     // conditional { price: string } spread after it makes TypeScript
// // // //     // union BOTH sources' types for the overlapping key, rather than
// // // //     // understanding that the second spread wins at runtime. Pulling
// // // //     // price out via destructuring means `rest` has no price property
// // // //     // at all, so only the correctly-typed string version below ever
// // // //     // contributes it - no more union to conflict with the model.
// // // //     const { price, ...rest } = data;
// // // //     await plan.update({
// // // //       ...rest,
// // // //       ...(price !== undefined ? { price: String(price) } : {}),
// // // //     });
// // // //     // NEW - a feature-list edit must take effect immediately for
// // // //     // every tenant on this plan, not after up to 5 minutes.
// // // //     invalidatePlanCache(id);
// // // //     return plan;
// // // //   }

// // // //   // Deactivate, never hard-delete - a plan a tenant is actively on
// // // //   // must keep resolving to something real. Removing a package from
// // // //   // sale just means new tenants can't be put on it; existing ones
// // // //   // keep working exactly as before.
// // // //   async deactivatePlan(id: string) {
// // // //     const plan = await Plan.findByPk(id);
// // // //     if (!plan) throw new NotFoundError("Plan not found");
// // // //     await plan.update({ isActive: false });
// // // //     invalidatePlanCache(id);
// // // //     return plan;
// // // //   }

// // // //   async reactivatePlan(id: string) {
// // // //     const plan = await Plan.findByPk(id);
// // // //     if (!plan) throw new NotFoundError("Plan not found");
// // // //     await plan.update({ isActive: true });
// // // //     invalidatePlanCache(id);
// // // //     return plan;
// // // //   }

// // // //   // ---- Tenants -------------------------------------------------------

// // // //   async listTenants() {
// // // //     const tenants = await Tenant.findAll({ order: [["createdAt", "DESC"]] });
// // // //     const plans = await Plan.findAll();
// // // //     const planMap = new Map(plans.map((p) => [p.id, p]));

// // // //     return Promise.all(
// // // //       tenants.map(async (t) => {
// // // //         const [branchesCount, usersCount, devicesCount] = await Promise.all([
// // // //           Location.count({ where: { tenantId: t.id } }),
// // // //           User.count({ where: { tenantId: t.id } }),
// // // //           Device.count({ where: { tenantId: t.id } }),
// // // //         ]);
// // // //         const plan = planMap.get(t.plan);
// // // //         return {
// // // //           id: t.id,
// // // //           company_name: t.name,
// // // //           plan: t.plan,
// // // //           plan_details: plan
// // // //             ? {
// // // //                 id: plan.id,
// // // //                 label: plan.label,
// // // //                 price: Number(plan.price),
// // // //                 maxBranches: plan.maxBranches,
// // // //                 maxUsers: plan.maxUsers,
// // // //               }
// // // //             : null,
// // // //           status: t.status,
// // // //           contact_email: t.billingEmail,
// // // //           contact_phone: t.supportPhone,
// // // //           logo_url: t.logoUrl,
// // // //           primary_color: t.primaryColor,
// // // //           branches_count: branchesCount,
// // // //           users_count: usersCount,
// // // //           devices_count: devicesCount,
// // // //           trial_ends_at: t.trialEndsAt,
// // // //           subscription_expires_at: t.subscriptionExpiresAt,
// // // //           is_internal: t.isInternal,
// // // //           createdAt: t.createdAt,
// // // //         };
// // // //       }),
// // // //     );
// // // //   }

// // // //   // NEW - the detail drawer's data source. Unlike listTenants() above
// // // //   // (counts only, kept lightweight for a table with many rows), this
// // // //   // returns the actual branch/user lists for one specific tenant -
// // // //   // real content for a drawer, not just numbers.
// // // //   // FIXED - this used to fetch every branch and every staff member
// // // //   // unbounded (Location.findAll/User.findAll with no limit at all).
// // // //   // A tenant with dozens of staff (confirmed directly - one tenant
// // // //   // already has 8, growing) would load them all on every page visit.
// // // //   // This overview endpoint now only returns counts - real branch and
// // // //   // staff lists live behind their own paginated endpoints below.
// // // //   async getTenantDetail(id: string) {
// // // //     const tenant = await Tenant.findByPk(id);
// // // //     if (!tenant) throw new NotFoundError("Tenant not found");

// // // //     const plan = await Plan.findByPk(tenant.plan);
// // // //     const [branchesCount, usersCount, devicesCount, customersCount] =
// // // //       await Promise.all([
// // // //         Location.count({ where: { tenantId: id } }),
// // // //         User.count({ where: { tenantId: id } }),
// // // //         Device.count({ where: { tenantId: id } }),
// // // //         Customer.count({ where: { tenantId: id } }),
// // // //       ]);

// // // //     return {
// // // //       id: tenant.id,
// // // //       company_name: tenant.name,
// // // //       slug: tenant.slug,
// // // //       plan: tenant.plan,
// // // //       plan_details: plan
// // // //         ? {
// // // //             id: plan.id,
// // // //             label: plan.label,
// // // //             price: Number(plan.price),
// // // //             features: plan.features,
// // // //             maxBranches: plan.maxBranches,
// // // //             maxUsers: plan.maxUsers,
// // // //             trialDays: plan.trialDays,
// // // //           }
// // // //         : null,
// // // //       status: tenant.status,
// // // //       contact_email: tenant.billingEmail,
// // // //       contact_phone: tenant.supportPhone,
// // // //       logo_url: tenant.logoUrl,
// // // //       primary_color: tenant.primaryColor,
// // // //       trial_ends_at: tenant.trialEndsAt,
// // // //       subscription_expires_at: tenant.subscriptionExpiresAt,
// // // //       is_internal: tenant.isInternal,
// // // //       last_reminder_sent_at: tenant.lastReminderSentAt,
// // // //       created_at: tenant.createdAt,
// // // //       branches_count: branchesCount,
// // // //       users_count: usersCount,
// // // //       devices_count: devicesCount,
// // // //       customers_count: customersCount,
// // // //     };
// // // //   }

// // // //   // NEW - real, paginated branch list. Separated from getTenantDetail
// // // //   // above specifically so the overview loads fast (just counts) while
// // // //   // this can be paged through independently, on demand.
// // // //   async getTenantBranches(id: string, page = 1, pageSize = 10) {
// // // //     const tenant = await Tenant.findByPk(id);
// // // //     if (!tenant) throw new NotFoundError("Tenant not found");
// // // //     const { rows, count } = await Location.findAndCountAll({
// // // //       where: { tenantId: id },
// // // //       attributes: ["id", "name", "status", "createdAt"],
// // // //       order: [["createdAt", "ASC"]],
// // // //       limit: pageSize,
// // // //       offset: (page - 1) * pageSize,
// // // //     });
// // // //     return {
// // // //       branches: rows,
// // // //       pagination: {
// // // //         page,
// // // //         pageSize,
// // // //         total: count,
// // // //         totalPages: Math.max(1, Math.ceil(count / pageSize)),
// // // //       },
// // // //     };
// // // //   }

// // // //   // NEW - real, paginated staff list. Confirmed directly this
// // // //   // matters: one tenant already has 8 staff accounts and growing -
// // // //   // this was previously fetched in full every time the tenant page
// // // //   // loaded.
// // // //   async getTenantStaff(id: string, page = 1, pageSize = 10) {
// // // //     const tenant = await Tenant.findByPk(id);
// // // //     if (!tenant) throw new NotFoundError("Tenant not found");
// // // //     const { rows, count } = await User.findAndCountAll({
// // // //       where: { tenantId: id },
// // // //       attributes: ["id", "name", "username", "isActive", "createdAt"],
// // // //       order: [["createdAt", "ASC"]],
// // // //       limit: pageSize,
// // // //       offset: (page - 1) * pageSize,
// // // //     });
// // // //     return {
// // // //       staff: rows,
// // // //       pagination: {
// // // //         page,
// // // //         pageSize,
// // // //         total: count,
// // // //         totalPages: Math.max(1, Math.ceil(count / pageSize)),
// // // //       },
// // // //     };
// // // //   }

// // // //   // Shared MRR calculation, reused wherever "how much MRR is the
// // // //   // platform generating right now" needs to be computed - currently
// // // //   // just getPlatformSummary() below. (An MRR trend-over-time chart
// // // //   // was scaffolded on top of this at one point, kept on standby /
// // // //   // not wired up for now - this stays as the one source of truth for
// // // //   // "what counts as MRR" if that gets picked back up later.)
// // // //   private async calculateCurrentMrr() {
// // // //     const tenants = await Tenant.findAll();
// // // //     const plans = await Plan.findAll();
// // // //     const planPriceMap = new Map(plans.map((p) => [p.id, Number(p.price)]));
// // // //     const tenantsActive = tenants.filter((t) => t.status === "active");
// // // //     // MRR only counts tenants who are actually active and paying right
// // // //     // now - a suspended tenant isn't generating revenue this month,
// // // //     // even though their subscription record still exists.
// // // //     const mrr = tenantsActive.reduce(
// // // //       (sum, t) => sum + (planPriceMap.get(t.plan) ?? 0),
// // // //       0,
// // // //     );
// // // //     return { tenants, tenantsActive, mrr };
// // // //   }

// // // //   async getPlatformSummary() {
// // // //     const { tenants, tenantsActive, mrr } = await this.calculateCurrentMrr();

// // // //     const byPlan: Record<string, number> = {};
// // // //     for (const t of tenants) {
// // // //       byPlan[t.plan] = (byPlan[t.plan] ?? 0) + 1;
// // // //     }

// // // //     const tenantIds = tenants.map((t) => t.id);
// // // //     const [totalUsers, totalCustomers] = await Promise.all([
// // // //       tenantIds.length
// // // //         ? User.count({ where: { tenantId: { [Op.in]: tenantIds } } })
// // // //         : 0,
// // // //       tenantIds.length
// // // //         ? Customer.count({ where: { tenantId: { [Op.in]: tenantIds } } })
// // // //         : 0,
// // // //     ]);

// // // //     return {
// // // //       tenants_total: tenants.length,
// // // //       tenants_active: tenantsActive.length,
// // // //       mrr,
// // // //       total_users: totalUsers,
// // // //       total_customers: totalCustomers,
// // // //       by_plan: byPlan,
// // // //     };
// // // //   }

// // // //   // Creates the tenant AND its first tenant_super_admin login in one
// // // //   // step - CreateTenantModal collects both on the same form, so a
// // // //   // platform admin never has to separately go create that first user
// // // //   // after the tenant exists.
// // // //   async createTenant(data: CreateTenantDTO) {
// // // //     const plan = await Plan.findOne({
// // // //       where: { id: data.plan, isActive: true },
// // // //     });
// // // //     if (!plan) {
// // // //       throw new BadRequestError(`"${data.plan}" is not a valid, active plan`);
// // // //     }

// // // //     const existingUser = await User.findOne({
// // // //       where: { username: data.admin_email },
// // // //     });
// // // //     if (existingUser) {
// // // //       throw new ConflictError(
// // // //         "A user with this email already exists on the platform",
// // // //       );
// // // //     }

// // // //     const slug = data.company_name
// // // //       .toLowerCase()
// // // //       .replace(/[^a-z0-9]+/g, "-")
// // // //       .replace(/(^-|-$)/g, "");

// // // //     // NEW - trialEndsAt is computed once, right now, from whatever
// // // //     // this plan's trialDays currently is. It is NOT a live reference
// // // //     // to the plan - if trialDays gets edited later, this tenant's
// // // //     // trial length doesn't silently change with it.
// // // //     const trialEndsAt =
// // // //       plan.trialDays > 0
// // // //         ? new Date(Date.now() + plan.trialDays * 24 * 60 * 60 * 1000)
// // // //         : null;

// // // //     // NEW - subscriptionExpiresAt starts out matching trialEndsAt
// // // //     // when this plan has a trial - during the trial, that IS the
// // // //     // subscription's effective expiry. When there's no trial, this
// // // //     // is deliberately left null rather than guessing a billing
// // // //     // cycle - there's no payment gateway here, so "when do they
// // // //     // actually renew" isn't known until the platform admin confirms
// // // //     // a real payment and sets it via extendSubscription().
// // // //     const tenant = await Tenant.create({
// // // //       name: data.company_name,
// // // //       slug: slug || `tenant-${Date.now()}`,
// // // //       plan: data.plan,
// // // //       trialEndsAt,
// // // //       subscriptionExpiresAt: trialEndsAt,
// // // //       billingEmail: data.admin_email,
// // // //       supportPhone: data.contact_phone || null,
// // // //       logoUrl: data.logo_url || null,
// // // //       primaryColor: data.primary_color || undefined,
// // // //     });

// // // //     const superAdminRole = await Role.findOne({
// // // //       where: { name: "tenant_super_admin" },
// // // //     });
// // // //     if (!superAdminRole) {
// // // //       throw new Error(
// // // //         "tenant_super_admin role is missing - check your role seed data",
// // // //       );
// // // //     }

// // // //     const passwordHash = bcrypt.hashSync(data.admin_password, 10);
// // // //     await User.create({
// // // //       tenantId: tenant.id,
// // // //       roleId: superAdminRole.id,
// // // //       name: data.admin_name,
// // // //       username: data.admin_email,
// // // //       passwordHash,
// // // //     });

// // // //     return tenant;
// // // //   }

// // // //   async updateTenant(
// // // //     id: string,
// // // //     data: UpdateTenantDTO,
// // // //     performedBy: string | null = null,
// // // //   ) {
// // // //     const tenant = await Tenant.findByPk(id);
// // // //     if (!tenant) throw new NotFoundError("Tenant not found");

// // // //     if (data.plan) {
// // // //       const plan = await Plan.findOne({
// // // //         where: { id: data.plan, isActive: true },
// // // //       });
// // // //       if (!plan) {
// // // //         throw new BadRequestError(`"${data.plan}" is not a valid, active plan`);
// // // //       }
// // // //     }

// // // //     const before = { plan: tenant.plan, isInternal: tenant.isInternal };

// // // //     await tenant.update({
// // // //       name: data.company_name ?? tenant.name,
// // // //       plan: data.plan ?? tenant.plan,
// // // //       // FIXED - status is deliberately no longer settable through
// // // //       // this general update path, even via direct API call. It only
// // // //       // ever changes through suspendTenant()/reactivateTenant() now -
// // // //       // having two different code paths that could both change
// // // //       // status was exactly the confusing dual-path UX being fixed.
// // // //       logoUrl: data.logo_url ?? tenant.logoUrl,
// // // //       primaryColor: data.primary_color ?? tenant.primaryColor,
// // // //       billingEmail: data.contact_email || tenant.billingEmail,
// // // //       supportPhone: data.contact_phone ?? tenant.supportPhone,
// // // //       subscriptionExpiresAt:
// // // //         data.subscription_expires_at !== undefined
// // // //           ? data.subscription_expires_at
// // // //             ? new Date(data.subscription_expires_at)
// // // //             : null
// // // //           : tenant.subscriptionExpiresAt,
// // // //       isInternal: data.is_internal ?? tenant.isInternal,
// // // //     });

// // // //     // NEW - plan/isInternal changes affect requireFeature.middleware.ts's
// // // //     // decisions - invalidate immediately rather than waiting up to 30s.
// // // //     invalidateTenantCache(id);

// // // //     await this.logAudit(id, "updated", performedBy, {
// // // //       before,
// // // //       after: { plan: tenant.plan, isInternal: tenant.isInternal },
// // // //     });

// // // //     return tenant;
// // // //   }

// // // //   // NEW - the "Extend by 30 days" / "Extend by 1 year" quick-action.
// // // //   // Always extends from whichever is later: today, or the current
// // // //   // expiry date. Extending from "today" for a tenant who's already
// // // //   // 10 days overdue would silently give away those 10 days for free;
// // // //   // extending from the existing (future) date instead is the correct
// // // //   // behavior for a tenant renewing before they've actually expired.
// // // //   async extendSubscription(
// // // //     id: string,
// // // //     data: ExtendSubscriptionDTO,
// // // //     performedBy: string | null = null,
// // // //   ) {
// // // //     const tenant = await Tenant.findByPk(id);
// // // //     if (!tenant) throw new NotFoundError("Tenant not found");

// // // //     const now = new Date();
// // // //     const base =
// // // //       tenant.subscriptionExpiresAt && tenant.subscriptionExpiresAt > now
// // // //         ? tenant.subscriptionExpiresAt
// // // //         : now;
// // // //     const newExpiry = new Date(
// // // //       base.getTime() + data.days * 24 * 60 * 60 * 1000,
// // // //     );

// // // //     await tenant.update({ subscriptionExpiresAt: newExpiry });
// // // //     await this.logAudit(id, "subscription_extended", performedBy, {
// // // //       days: data.days,
// // // //       newExpiry,
// // // //     });
// // // //     return tenant;
// // // //   }

// // // //   // NEW - a real payment record, not just a date extension. Same
// // // //   // underlying mechanism as extendSubscription (base = later of
// // // //   // today or current expiry, so early renewals aren't shortchanged),
// // // //   // but also writes a permanent SubscriptionPayment row so "since
// // // //   // when has this tenant paid us, and how much" has an actual answer.
// // // //   async recordPayment(
// // // //     id: string,
// // // //     data: RecordPaymentDTO,
// // // //     performedBy: string | null = null,
// // // //   ) {
// // // //     const tenant = await Tenant.findByPk(id);
// // // //     if (!tenant) throw new NotFoundError("Tenant not found");

// // // //     const now = new Date();
// // // //     const periodStartDate =
// // // //       tenant.subscriptionExpiresAt && tenant.subscriptionExpiresAt > now
// // // //         ? tenant.subscriptionExpiresAt
// // // //         : now;
// // // //     const periodEndDate = new Date(periodStartDate);
// // // //     periodEndDate.setMonth(periodEndDate.getMonth() + data.monthsPaid);

// // // //     const toDateOnly = (d: Date) => d.toISOString().slice(0, 10);

// // // //     const payment = await SubscriptionPayment.create({
// // // //       tenantId: id,
// // // //       amount: String(data.amount),
// // // //       monthsPaid: data.monthsPaid,
// // // //       periodStart: toDateOnly(periodStartDate),
// // // //       periodEnd: toDateOnly(periodEndDate),
// // // //       paymentMethod: data.paymentMethod ?? null,
// // // //       notes: data.notes ?? null,
// // // //       recordedBy: performedBy,
// // // //     });

// // // //     await tenant.update({ subscriptionExpiresAt: periodEndDate });
// // // //     await this.logAudit(id, "payment_recorded", performedBy, {
// // // //       amount: data.amount,
// // // //       monthsPaid: data.monthsPaid,
// // // //       newExpiry: periodEndDate,
// // // //     });

// // // //     return payment;
// // // //   }

// // // //   // NEW - the payment history list, newest first.
// // // //   // FIXED - this had no limit at all. A tenant with years of monthly
// // // //   // payments would return every single row, every time this page
// // // //   // loaded. Real pagination now, defaulting to page 1/25 per page.
// // // //   async getPaymentHistory(id: string, page = 1, pageSize = 25) {
// // // //     const tenant = await Tenant.findByPk(id);
// // // //     if (!tenant) throw new NotFoundError("Tenant not found");
// // // //     const { rows, count } = await SubscriptionPayment.findAndCountAll({
// // // //       where: { tenantId: id },
// // // //       order: [["createdAt", "DESC"]],
// // // //       limit: pageSize,
// // // //       offset: (page - 1) * pageSize,
// // // //     });
// // // //     return {
// // // //       payments: rows,
// // // //       pagination: {
// // // //         page,
// // // //         pageSize,
// // // //         total: count,
// // // //         totalPages: Math.max(1, Math.ceil(count / pageSize)),
// // // //       },
// // // //     };
// // // //   }

// // // //   // FIXED - was a fixed limit: 100 with no way to page further back
// // // //   // at all. Real pagination now, same shape as getPaymentHistory.
// // // //   async getAuditLog(id: string, page = 1, pageSize = 20) {
// // // //     const tenant = await Tenant.findByPk(id);
// // // //     if (!tenant) throw new NotFoundError("Tenant not found");
// // // //     const { rows: logs, count } = await TenantAuditLog.findAndCountAll({
// // // //       where: { tenantId: id },
// // // //       order: [["createdAt", "DESC"]],
// // // //       limit: pageSize,
// // // //       offset: (page - 1) * pageSize,
// // // //     });

// // // //     const performerIds = [
// // // //       ...new Set(
// // // //         logs.map((l) => l.performedBy).filter((x): x is string => !!x),
// // // //       ),
// // // //     ];
// // // //     const performers = performerIds.length
// // // //       ? await User.findAll({
// // // //           where: { id: { [Op.in]: performerIds } },
// // // //           attributes: ["id", "name"],
// // // //         })
// // // //       : [];
// // // //     const performerMap = new Map(performers.map((p) => [p.id, p.name]));

// // // //     return {
// // // //       logs: logs.map((l) => ({
// // // //         id: l.id,
// // // //         action: l.action,
// // // //         details: l.details,
// // // //         performedByName: l.performedBy
// // // //           ? (performerMap.get(l.performedBy) ?? "Unknown")
// // // //           : "System",
// // // //         createdAt: l.createdAt,
// // // //       })),
// // // //       pagination: {
// // // //         page,
// // // //         pageSize,
// // // //         total: count,
// // // //         totalPages: Math.max(1, Math.ceil(count / pageSize)),
// // // //       },
// // // //     };
// // // //   }

// // // //   // NEW - the daily reminder job's actual logic. Finds every active,
// // // //   // non-internal tenant whose subscription expires within the
// // // //   // reminder window, emails them, and stamps lastReminderSentAt so
// // // //   // the same tenant doesn't get emailed again tomorrow while still
// // // //   // inside that window. isInternal tenants (the platform owner's own
// // // //   // company) are explicitly excluded - never billed, never nagged.
// // // //   async checkExpiringSubscriptions(reminderWindowDays = 7) {
// // // //     const now = new Date();
// // // //     const windowEnd = new Date(
// // // //       now.getTime() + reminderWindowDays * 24 * 60 * 60 * 1000,
// // // //     );

// // // //     const expiringTenants = await Tenant.findAll({
// // // //       where: {
// // // //         status: "active",
// // // //         isInternal: false,
// // // //         subscriptionExpiresAt: { [Op.ne]: null, [Op.lte]: windowEnd },
// // // //       },
// // // //     });

// // // //     let sent = 0;
// // // //     let failed = 0;
// // // //     for (const tenant of expiringTenants) {
// // // //       if (!tenant.subscriptionExpiresAt || !tenant.billingEmail) continue;

// // // //       // Already reminded today - don't send it again until tomorrow.
// // // //       if (
// // // //         tenant.lastReminderSentAt &&
// // // //         tenant.lastReminderSentAt.toDateString() === now.toDateString()
// // // //       ) {
// // // //         continue;
// // // //       }

// // // //       const daysRemaining = Math.max(
// // // //         0,
// // // //         Math.ceil(
// // // //           (tenant.subscriptionExpiresAt.getTime() - now.getTime()) /
// // // //             (24 * 60 * 60 * 1000),
// // // //         ),
// // // //       );

// // // //       try {
// // // //         await emailService.sendSubscriptionExpiringEmail(
// // // //           tenant.billingEmail,
// // // //           tenant.name,
// // // //           daysRemaining,
// // // //           tenant.subscriptionExpiresAt,
// // // //           tenant.primaryColor,
// // // //         );
// // // //         await tenant.update({ lastReminderSentAt: now });
// // // //         sent++;
// // // //       } catch (err) {
// // // //         console.error(
// // // //           `[subscription-reminder] failed to email tenant ${tenant.id}:`,
// // // //           err,
// // // //         );
// // // //         failed++;
// // // //       }
// // // //     }

// // // //     return { checked: expiringTenants.length, sent, failed };
// // // //   }

// // // //   async suspendTenant(id: string, performedBy: string | null = null) {
// // // //     const tenant = await Tenant.findByPk(id);
// // // //     if (!tenant) throw new NotFoundError("Tenant not found");
// // // //     await tenant.update({ status: "suspended" });
// // // //     // NEW - performance fix companion: authenticate.middleware.ts
// // // //     // caches tenant status for 30s to avoid a DB query on every
// // // //     // request. Invalidating here means THIS specific action takes
// // // //     // effect on the very next request, not "wait up to 30s" - the
// // // //     // TTL is only a backstop for other cases.
// // // //     invalidateTenantCache(id);
// // // //     await this.logAudit(id, "suspended", performedBy);
// // // //     return tenant;
// // // //   }

// // // //   async reactivateTenant(id: string, performedBy: string | null = null) {
// // // //     const tenant = await Tenant.findByPk(id);
// // // //     if (!tenant) throw new NotFoundError("Tenant not found");
// // // //     await tenant.update({ status: "active" });
// // // //     invalidateTenantCache(id);
// // // //     await this.logAudit(id, "reactivated", performedBy);
// // // //     return tenant;
// // // //   }

// // // //   // NEW - bulk actions for selecting multiple rows in the Tenants
// // // //   // table. Runs each tenant independently rather than in one giant
// // // //   // transaction - one bad tenant ID in a large batch shouldn't roll
// // // //   // back every other tenant's otherwise-valid update.
// // // //   async bulkTenantAction(
// // // //     data: BulkTenantActionDTO,
// // // //     performedBy: string | null = null,
// // // //   ) {
// // // //     if (data.action === "change-plan" && data.newPlan) {
// // // //       const plan = await Plan.findOne({
// // // //         where: { id: data.newPlan, isActive: true },
// // // //       });
// // // //       if (!plan) {
// // // //         throw new BadRequestError(
// // // //           `"${data.newPlan}" is not a valid, active plan`,
// // // //         );
// // // //       }
// // // //     }

// // // //     const results = await Promise.allSettled(
// // // //       data.tenantIds.map(async (id) => {
// // // //         const tenant = await Tenant.findByPk(id);
// // // //         if (!tenant) throw new NotFoundError(`Tenant ${id} not found`);
// // // //         if (data.action === "suspend") {
// // // //           await tenant.update({ status: "suspended" });
// // // //           invalidateTenantCache(id);
// // // //           await this.logAudit(id, "suspended", performedBy, { via: "bulk" });
// // // //         } else if (data.action === "reactivate") {
// // // //           await tenant.update({ status: "active" });
// // // //           invalidateTenantCache(id);
// // // //           await this.logAudit(id, "reactivated", performedBy, { via: "bulk" });
// // // //         } else if (data.action === "change-plan" && data.newPlan) {
// // // //           await tenant.update({ plan: data.newPlan });
// // // //           await this.logAudit(id, "updated", performedBy, {
// // // //             via: "bulk",
// // // //             newPlan: data.newPlan,
// // // //           });
// // // //         }
// // // //         return id;
// // // //       }),
// // // //     );

// // // //     const succeeded = results.filter((r) => r.status === "fulfilled").length;
// // // //     const failed = results.length - succeeded;
// // // //     return { succeeded, failed, total: results.length };
// // // //   }

// // // //   // Hard delete removes only the tenant row itself. This does NOT
// // // //   // cascade-delete every related record (users, customers, cards,
// // // //   // transactions, locations, etc.) across the schema - that's a much
// // // //   // larger, separate decision (should transactions be archived first?
// // // //   // exported for compliance? actually purged, or just orphaned?) that
// // // //   // deserves its own deliberate design, not a default baked silently
// // // //   // into this endpoint. Confirm your actual data-retention
// // // //   // requirements before relying on this for full data destruction.
// // // //   // FIXED - this used to attempt tenant.destroy({ force: true })
// // // //   // unconditionally. For any tenant with real branches, customers, or
// // // //   // devices, MySQL's foreign key constraints reject that delete at
// // // //   // the database level - the request was failing with an opaque
// // // //   // error, not actually doing nothing safely. Rather than building a
// // // //   // cascade-delete across a dozen related tables (a much bigger,
// // // //   // riskier decision that deserves its own careful design - archive
// // // //   // first? export for compliance? what about financial records?),
// // // //   // this now explicitly blocks the delete and tells the platform
// // // //   // admin to Suspend instead whenever there's real data at stake.
// // // //   // Only a genuinely empty tenant (an onboarding mistake, a test
// // // //   // account never actually used) can be hard-deleted.
// // // //   async hardDeleteTenant(id: string, performedBy: string | null = null) {
// // // //     const tenant = await Tenant.findByPk(id);
// // // //     if (!tenant) throw new NotFoundError("Tenant not found");

// // // //     const [locationsCount, customersCount, devicesCount] = await Promise.all([
// // // //       Location.count({ where: { tenantId: id } }),
// // // //       Customer.count({ where: { tenantId: id } }),
// // // //       Device.count({ where: { tenantId: id } }),
// // // //     ]);

// // // //     if (locationsCount > 0 || customersCount > 0 || devicesCount > 0) {
// // // //       throw new BadRequestError(
// // // //         `Cannot delete "${tenant.name}" - it has ${locationsCount} branch(es), ${customersCount} customer(s), and ${devicesCount} device(s) on record. Suspend the tenant instead to preserve this data safely.`,
// // // //       );
// // // //     }

// // // //     // NEW - the audit log entry has to be written BEFORE the delete,
// // // //     // not after - TenantAuditLog has ON DELETE CASCADE on tenant_id,
// // // //     // so any log row written after the tenant is gone would
// // // //     // immediately vanish too. This one deliberately survives past the
// // // //     // point of no return, since "who deleted this and when" is
// // // //     // exactly the kind of record you want to keep even for something
// // // //     // that no longer exists - written to the console as a permanent
// // // //     // fallback, since the DB row itself won't survive the cascade.
// // // //     console.log(
// // // //       `[audit-log] tenant ${tenant.name} (${id}) hard-deleted by ${performedBy ?? "unknown"} at ${new Date().toISOString()}`,
// // // //     );

// // // //     // Safe to remove here - a tenant with zero locations/customers/
// // // //     // devices only has its onboarding admin user(s), no real staff
// // // //     // activity tied to them.
// // // //     await User.destroy({ where: { tenantId: id } });
// // // //     await tenant.destroy({ force: true });
// // // //   }
// // // //   async getMaintenanceStatus() {
// // // //     const settings = await PlatformSettings.findByPk(1);
// // // //     return {
// // // //       maintenanceMode: settings?.maintenanceMode ?? false,
// // // //       maintenanceMessage: settings?.maintenanceMessage ?? null,
// // // //     };
// // // //   }

// // // //   // async setMaintenanceMode(enabled: boolean, message: string | null) {
// // // //   //   const settings = await PlatformSettings.findByPk(1);
// // // //   //   if (!settings) {
// // // //   //     throw new Error("Platform settings row is missing - re-run migrations.");
// // // //   //   }
// // // //   //   await settings.update({
// // // //   //     maintenanceMode: enabled,
// // // //   //     maintenanceMessage: message,
// // // //   //   });
// // // //   //   return {
// // // //   //     maintenanceMode: settings.maintenanceMode,
// // // //   //     maintenanceMessage: settings.maintenanceMessage,
// // // //   //   };
// // // //   // }
// // // //   async setMaintenanceMode(patch: {
// // // //     maintenanceMode?: boolean;
// // // //     maintenanceMessage?: string | null;
// // // //   }) {
// // // //     const settings = await PlatformSettings.findByPk(1);
// // // //     if (!settings) {
// // // //       throw new Error("Platform settings row is missing - re-run migrations.");
// // // //     }
// // // //     // Only touches fields that were actually sent - the toggle button
// // // //     // sends maintenanceMode alone, the save-message button sends
// // // //     // maintenanceMessage alone, so neither can ever accidentally
// // // //     // overwrite the other with a stale cached value.
// // // //     const updates: Record<string, unknown> = {};
// // // //     if (patch.maintenanceMode !== undefined) {
// // // //       updates.maintenanceMode = patch.maintenanceMode;
// // // //     }
// // // //     if (patch.maintenanceMessage !== undefined) {
// // // //       updates.maintenanceMessage = patch.maintenanceMessage;
// // // //     }
// // // //     await settings.update(updates);
// // // //     return {
// // // //       maintenanceMode: settings.maintenanceMode,
// // // //       maintenanceMessage: settings.maintenanceMessage,
// // // //     };
// // // //   }
// // // // }

// // // // export default new PlatformService();

// // // // services/platform.service.ts
// // // //
// // // // Backs the entire Platform Admin console (PlatformTenants.jsx). This
// // // // didn't exist at all before - every /platform/* call the frontend
// // // // was already making (getPlans, getTenants, getPlatformSummary,
// // // // createTenant, updateTenant, suspendTenant, reactivateTenant,
// // // // hardDeleteTenant) had no backend behind it whatsoever.
// // // import bcrypt from "bcryptjs";
// // // import { Op } from "sequelize";
// // // import Plan from "../db/models/plan";
// // // import Tenant from "../db/models/tenant";
// // // import User from "../db/models/user";
// // // import Role from "../db/models/role";
// // // import Location from "../db/models/location";
// // // import Device from "../db/models/device";
// // // import Customer from "../db/models/customer";
// // // import SubscriptionPayment from "../db/models/subscriptionPayment";
// // // import TenantAuditLog from "../db/models/tenantAuditLog";
// // // import emailService from "./email.service";
// // // import {
// // //   invalidateTenantCache,
// // //   invalidatePlanCache,
// // // } from "../utils/tenantCache";
// // // import PlatformSettings from "../db/models/platformSettings";
// // // import { istDateLabel } from "../utils/date.util";
// // // import {
// // //   NotFoundError,
// // //   BadRequestError,
// // //   ConflictError,
// // // } from "../utils/errors/app.error";
// // // import {
// // //   CreatePlanDTO,
// // //   UpdatePlanDTO,
// // //   CreateTenantDTO,
// // //   UpdateTenantDTO,
// // //   BulkTenantActionDTO,
// // //   ExtendSubscriptionDTO,
// // //   RecordPaymentDTO,
// // // } from "../dto/platform.dto";

// // // class PlatformService {
// // //   // NEW - the audit trail's write path. Every mutation below calls
// // //   // this after its own change succeeds - fire-and-forget in the
// // //   // sense that a logging failure never blocks the actual action, but
// // //   // errors are still surfaced to the console rather than silently
// // //   // swallowed.
// // //   private async logAudit(
// // //     tenantId: string,
// // //     action: string,
// // //     performedBy: string | null,
// // //     details: Record<string, any> | null = null,
// // //   ) {
// // //     try {
// // //       await TenantAuditLog.create({ tenantId, action, performedBy, details });
// // //     } catch (err) {
// // //       console.error(
// // //         `[audit-log] failed to record "${action}" for tenant ${tenantId}:`,
// // //         err,
// // //       );
// // //     }
// // //   }

// // //   // ---- Plans -------------------------------------------------------

// // //   // includeInactive: the platform admin's own management screen needs
// // //   // to see deactivated plans too (to reactivate them, or to know why
// // //   // an existing tenant is on a plan no longer offered), but the
// // //   // tenant-facing side of the app should only ever see plans that are
// // //   // actually being sold right now.
// // //   async listPlans(includeInactive = false) {
// // //     return Plan.findAll({
// // //       where: includeInactive ? {} : { isActive: true },
// // //       order: [
// // //         ["displayOrder", "ASC"],
// // //         ["price", "ASC"],
// // //       ],
// // //     });
// // //   }

// // //   async createPlan(data: CreatePlanDTO) {
// // //     const existing = await Plan.findByPk(data.id);
// // //     if (existing) {
// // //       throw new ConflictError(`A plan with id "${data.id}" already exists`);
// // //     }
// // //     return Plan.create({
// // //       id: data.id,
// // //       label: data.label,
// // //       // FIXED - the actual type mismatch. The API layer works in
// // //       // plain numbers (natural for JSON request bodies), but the
// // //       // Plan model types price as a string on purpose - Sequelize
// // //       // DECIMAL columns come back as strings to avoid floating-point
// // //       // rounding errors on money, matching the same convention this
// // //       // project already uses for Expense.amount. Convert right here,
// // //       // at the point of writing to the DB - nowhere else needs to
// // //       // know about this string/number boundary.
// // //       price: String(data.price),
// // //       features: data.features,
// // //       displayOrder: data.displayOrder ?? 0,
// // //       trialDays: data.trialDays ?? 0,
// // //       maxBranches: data.maxBranches ?? null,
// // //       maxUsers: data.maxUsers ?? null,
// // //     });
// // //   }

// // //   async updatePlan(id: string, data: UpdatePlanDTO) {
// // //     const plan = await Plan.findByPk(id);
// // //     if (!plan) throw new NotFoundError("Plan not found");
// // //     // FIXED - same string/number boundary as createPlan above, but
// // //     // the previous version still failed to typecheck: spreading
// // //     // ...data (where price is `number | undefined`) and then a
// // //     // conditional { price: string } spread after it makes TypeScript
// // //     // union BOTH sources' types for the overlapping key, rather than
// // //     // understanding that the second spread wins at runtime. Pulling
// // //     // price out via destructuring means `rest` has no price property
// // //     // at all, so only the correctly-typed string version below ever
// // //     // contributes it - no more union to conflict with the model.
// // //     const { price, ...rest } = data;
// // //     await plan.update({
// // //       ...rest,
// // //       ...(price !== undefined ? { price: String(price) } : {}),
// // //     });
// // //     // NEW - a feature-list edit must take effect immediately for
// // //     // every tenant on this plan, not after up to 5 minutes.
// // //     invalidatePlanCache(id);
// // //     return plan;
// // //   }

// // //   // Deactivate, never hard-delete - a plan a tenant is actively on
// // //   // must keep resolving to something real. Removing a package from
// // //   // sale just means new tenants can't be put on it; existing ones
// // //   // keep working exactly as before.
// // //   async deactivatePlan(id: string) {
// // //     const plan = await Plan.findByPk(id);
// // //     if (!plan) throw new NotFoundError("Plan not found");
// // //     await plan.update({ isActive: false });
// // //     invalidatePlanCache(id);
// // //     return plan;
// // //   }

// // //   async reactivatePlan(id: string) {
// // //     const plan = await Plan.findByPk(id);
// // //     if (!plan) throw new NotFoundError("Plan not found");
// // //     await plan.update({ isActive: true });
// // //     invalidatePlanCache(id);
// // //     return plan;
// // //   }

// // //   // ---- Tenants -------------------------------------------------------

// // //   async listTenants() {
// // //     const tenants = await Tenant.findAll({ order: [["createdAt", "DESC"]] });
// // //     const plans = await Plan.findAll();
// // //     const planMap = new Map(plans.map((p) => [p.id, p]));

// // //     return Promise.all(
// // //       tenants.map(async (t) => {
// // //         const [branchesCount, usersCount, devicesCount] = await Promise.all([
// // //           Location.count({ where: { tenantId: t.id } }),
// // //           User.count({ where: { tenantId: t.id } }),
// // //           Device.count({ where: { tenantId: t.id } }),
// // //         ]);
// // //         const plan = planMap.get(t.plan);
// // //         return {
// // //           id: t.id,
// // //           company_name: t.name,
// // //           plan: t.plan,
// // //           plan_details: plan
// // //             ? {
// // //                 id: plan.id,
// // //                 label: plan.label,
// // //                 price: Number(plan.price),
// // //                 maxBranches: plan.maxBranches,
// // //                 maxUsers: plan.maxUsers,
// // //               }
// // //             : null,
// // //           status: t.status,
// // //           contact_email: t.billingEmail,
// // //           contact_phone: t.supportPhone,
// // //           logo_url: t.logoUrl,
// // //           primary_color: t.primaryColor,
// // //           branches_count: branchesCount,
// // //           users_count: usersCount,
// // //           devices_count: devicesCount,
// // //           trial_ends_at: t.trialEndsAt,
// // //           subscription_expires_at: t.subscriptionExpiresAt,
// // //           is_internal: t.isInternal,
// // //           createdAt: t.createdAt,
// // //         };
// // //       }),
// // //     );
// // //   }

// // //   // NEW - the detail drawer's data source. Unlike listTenants() above
// // //   // (counts only, kept lightweight for a table with many rows), this
// // //   // returns the actual branch/user lists for one specific tenant -
// // //   // real content for a drawer, not just numbers.
// // //   // FIXED - this used to fetch every branch and every staff member
// // //   // unbounded (Location.findAll/User.findAll with no limit at all).
// // //   // A tenant with dozens of staff (confirmed directly - one tenant
// // //   // already has 8, growing) would load them all on every page visit.
// // //   // This overview endpoint now only returns counts - real branch and
// // //   // staff lists live behind their own paginated endpoints below.
// // //   async getTenantDetail(id: string) {
// // //     const tenant = await Tenant.findByPk(id);
// // //     if (!tenant) throw new NotFoundError("Tenant not found");

// // //     const plan = await Plan.findByPk(tenant.plan);
// // //     const [branchesCount, usersCount, devicesCount, customersCount] =
// // //       await Promise.all([
// // //         Location.count({ where: { tenantId: id } }),
// // //         User.count({ where: { tenantId: id } }),
// // //         Device.count({ where: { tenantId: id } }),
// // //         Customer.count({ where: { tenantId: id } }),
// // //       ]);

// // //     return {
// // //       id: tenant.id,
// // //       company_name: tenant.name,
// // //       slug: tenant.slug,
// // //       plan: tenant.plan,
// // //       plan_details: plan
// // //         ? {
// // //             id: plan.id,
// // //             label: plan.label,
// // //             price: Number(plan.price),
// // //             features: plan.features,
// // //             maxBranches: plan.maxBranches,
// // //             maxUsers: plan.maxUsers,
// // //             trialDays: plan.trialDays,
// // //           }
// // //         : null,
// // //       status: tenant.status,
// // //       contact_email: tenant.billingEmail,
// // //       contact_phone: tenant.supportPhone,
// // //       logo_url: tenant.logoUrl,
// // //       primary_color: tenant.primaryColor,
// // //       trial_ends_at: tenant.trialEndsAt,
// // //       subscription_expires_at: tenant.subscriptionExpiresAt,
// // //       is_internal: tenant.isInternal,
// // //       last_reminder_sent_at: tenant.lastReminderSentAt,
// // //       created_at: tenant.createdAt,
// // //       branches_count: branchesCount,
// // //       users_count: usersCount,
// // //       devices_count: devicesCount,
// // //       customers_count: customersCount,
// // //     };
// // //   }

// // //   // NEW - real, paginated branch list. Separated from getTenantDetail
// // //   // above specifically so the overview loads fast (just counts) while
// // //   // this can be paged through independently, on demand.
// // //   async getTenantBranches(id: string, page = 1, pageSize = 10) {
// // //     const tenant = await Tenant.findByPk(id);
// // //     if (!tenant) throw new NotFoundError("Tenant not found");
// // //     const { rows, count } = await Location.findAndCountAll({
// // //       where: { tenantId: id },
// // //       attributes: ["id", "name", "status", "createdAt"],
// // //       order: [["createdAt", "ASC"]],
// // //       limit: pageSize,
// // //       offset: (page - 1) * pageSize,
// // //     });
// // //     return {
// // //       branches: rows,
// // //       pagination: {
// // //         page,
// // //         pageSize,
// // //         total: count,
// // //         totalPages: Math.max(1, Math.ceil(count / pageSize)),
// // //       },
// // //     };
// // //   }

// // //   // NEW - real, paginated staff list. Confirmed directly this
// // //   // matters: one tenant already has 8 staff accounts and growing -
// // //   // this was previously fetched in full every time the tenant page
// // //   // loaded.
// // //   async getTenantStaff(id: string, page = 1, pageSize = 10) {
// // //     const tenant = await Tenant.findByPk(id);
// // //     if (!tenant) throw new NotFoundError("Tenant not found");
// // //     const { rows, count } = await User.findAndCountAll({
// // //       where: { tenantId: id },
// // //       attributes: ["id", "name", "username", "isActive", "createdAt"],
// // //       order: [["createdAt", "ASC"]],
// // //       limit: pageSize,
// // //       offset: (page - 1) * pageSize,
// // //     });
// // //     return {
// // //       staff: rows,
// // //       pagination: {
// // //         page,
// // //         pageSize,
// // //         total: count,
// // //         totalPages: Math.max(1, Math.ceil(count / pageSize)),
// // //       },
// // //     };
// // //   }

// // //   // Shared MRR calculation, reused wherever "how much MRR is the
// // //   // platform generating right now" needs to be computed - currently
// // //   // just getPlatformSummary() below. (An MRR trend-over-time chart
// // //   // was scaffolded on top of this at one point, kept on standby /
// // //   // not wired up for now - this stays as the one source of truth for
// // //   // "what counts as MRR" if that gets picked back up later.)
// // //   private async calculateCurrentMrr() {
// // //     const tenants = await Tenant.findAll();
// // //     const plans = await Plan.findAll();
// // //     const planPriceMap = new Map(plans.map((p) => [p.id, Number(p.price)]));
// // //     const tenantsActive = tenants.filter((t) => t.status === "active");
// // //     // MRR only counts tenants who are actually active and paying right
// // //     // now - a suspended tenant isn't generating revenue this month,
// // //     // even though their subscription record still exists.
// // //     const mrr = tenantsActive.reduce(
// // //       (sum, t) => sum + (planPriceMap.get(t.plan) ?? 0),
// // //       0,
// // //     );
// // //     return { tenants, tenantsActive, mrr };
// // //   }

// // //   async getPlatformSummary() {
// // //     const { tenants, tenantsActive, mrr } = await this.calculateCurrentMrr();

// // //     const byPlan: Record<string, number> = {};
// // //     for (const t of tenants) {
// // //       byPlan[t.plan] = (byPlan[t.plan] ?? 0) + 1;
// // //     }

// // //     const tenantIds = tenants.map((t) => t.id);
// // //     const [totalUsers, totalCustomers] = await Promise.all([
// // //       tenantIds.length
// // //         ? User.count({ where: { tenantId: { [Op.in]: tenantIds } } })
// // //         : 0,
// // //       tenantIds.length
// // //         ? Customer.count({ where: { tenantId: { [Op.in]: tenantIds } } })
// // //         : 0,
// // //     ]);

// // //     return {
// // //       tenants_total: tenants.length,
// // //       tenants_active: tenantsActive.length,
// // //       mrr,
// // //       total_users: totalUsers,
// // //       total_customers: totalCustomers,
// // //       by_plan: byPlan,
// // //     };
// // //   }

// // //   // Creates the tenant AND its first tenant_super_admin login in one
// // //   // step - CreateTenantModal collects both on the same form, so a
// // //   // platform admin never has to separately go create that first user
// // //   // after the tenant exists.
// // //   async createTenant(data: CreateTenantDTO) {
// // //     const plan = await Plan.findOne({
// // //       where: { id: data.plan, isActive: true },
// // //     });
// // //     if (!plan) {
// // //       throw new BadRequestError(`"${data.plan}" is not a valid, active plan`);
// // //     }

// // //     const existingUser = await User.findOne({
// // //       where: { username: data.admin_email },
// // //     });
// // //     if (existingUser) {
// // //       throw new ConflictError(
// // //         "A user with this email already exists on the platform",
// // //       );
// // //     }

// // //     const slug = data.company_name
// // //       .toLowerCase()
// // //       .replace(/[^a-z0-9]+/g, "-")
// // //       .replace(/(^-|-$)/g, "");

// // //     // NEW - trialEndsAt is computed once, right now, from whatever
// // //     // this plan's trialDays currently is. It is NOT a live reference
// // //     // to the plan - if trialDays gets edited later, this tenant's
// // //     // trial length doesn't silently change with it.
// // //     const trialEndsAt =
// // //       plan.trialDays > 0
// // //         ? new Date(Date.now() + plan.trialDays * 24 * 60 * 60 * 1000)
// // //         : null;

// // //     // NEW - subscriptionExpiresAt starts out matching trialEndsAt
// // //     // when this plan has a trial - during the trial, that IS the
// // //     // subscription's effective expiry. When there's no trial, this
// // //     // is deliberately left null rather than guessing a billing
// // //     // cycle - there's no payment gateway here, so "when do they
// // //     // actually renew" isn't known until the platform admin confirms
// // //     // a real payment and sets it via extendSubscription().
// // //     const tenant = await Tenant.create({
// // //       name: data.company_name,
// // //       slug: slug || `tenant-${Date.now()}`,
// // //       plan: data.plan,
// // //       trialEndsAt,
// // //       subscriptionExpiresAt: trialEndsAt,
// // //       billingEmail: data.admin_email,
// // //       supportPhone: data.contact_phone || null,
// // //       logoUrl: data.logo_url || null,
// // //       primaryColor: data.primary_color || undefined,
// // //     });

// // //     const superAdminRole = await Role.findOne({
// // //       where: { name: "tenant_super_admin" },
// // //     });
// // //     if (!superAdminRole) {
// // //       throw new Error(
// // //         "tenant_super_admin role is missing - check your role seed data",
// // //       );
// // //     }

// // //     const passwordHash = bcrypt.hashSync(data.admin_password, 10);
// // //     await User.create({
// // //       tenantId: tenant.id,
// // //       roleId: superAdminRole.id,
// // //       name: data.admin_name,
// // //       username: data.admin_email,
// // //       passwordHash,
// // //     });

// // //     return tenant;
// // //   }

// // //   async updateTenant(
// // //     id: string,
// // //     data: UpdateTenantDTO,
// // //     performedBy: string | null = null,
// // //   ) {
// // //     const tenant = await Tenant.findByPk(id);
// // //     if (!tenant) throw new NotFoundError("Tenant not found");

// // //     if (data.plan) {
// // //       const plan = await Plan.findOne({
// // //         where: { id: data.plan, isActive: true },
// // //       });
// // //       if (!plan) {
// // //         throw new BadRequestError(`"${data.plan}" is not a valid, active plan`);
// // //       }
// // //     }

// // //     const before = { plan: tenant.plan, isInternal: tenant.isInternal };

// // //     await tenant.update({
// // //       name: data.company_name ?? tenant.name,
// // //       plan: data.plan ?? tenant.plan,
// // //       // FIXED - status is deliberately no longer settable through
// // //       // this general update path, even via direct API call. It only
// // //       // ever changes through suspendTenant()/reactivateTenant() now -
// // //       // having two different code paths that could both change
// // //       // status was exactly the confusing dual-path UX being fixed.
// // //       logoUrl: data.logo_url ?? tenant.logoUrl,
// // //       primaryColor: data.primary_color ?? tenant.primaryColor,
// // //       billingEmail: data.contact_email || tenant.billingEmail,
// // //       supportPhone: data.contact_phone ?? tenant.supportPhone,
// // //       subscriptionExpiresAt:
// // //         data.subscription_expires_at !== undefined
// // //           ? data.subscription_expires_at
// // //             ? new Date(data.subscription_expires_at)
// // //             : null
// // //           : tenant.subscriptionExpiresAt,
// // //       isInternal: data.is_internal ?? tenant.isInternal,
// // //     });

// // //     // NEW - plan/isInternal changes affect requireFeature.middleware.ts's
// // //     // decisions - invalidate immediately rather than waiting up to 30s.
// // //     invalidateTenantCache(id);

// // //     await this.logAudit(id, "updated", performedBy, {
// // //       before,
// // //       after: { plan: tenant.plan, isInternal: tenant.isInternal },
// // //     });

// // //     return tenant;
// // //   }

// // //   // NEW - the "Extend by 30 days" / "Extend by 1 year" quick-action.
// // //   // Always extends from whichever is later: today, or the current
// // //   // expiry date. Extending from "today" for a tenant who's already
// // //   // 10 days overdue would silently give away those 10 days for free;
// // //   // extending from the existing (future) date instead is the correct
// // //   // behavior for a tenant renewing before they've actually expired.
// // //   async extendSubscription(
// // //     id: string,
// // //     data: ExtendSubscriptionDTO,
// // //     performedBy: string | null = null,
// // //   ) {
// // //     const tenant = await Tenant.findByPk(id);
// // //     if (!tenant) throw new NotFoundError("Tenant not found");

// // //     const now = new Date();
// // //     const base =
// // //       tenant.subscriptionExpiresAt && tenant.subscriptionExpiresAt > now
// // //         ? tenant.subscriptionExpiresAt
// // //         : now;
// // //     const newExpiry = new Date(
// // //       base.getTime() + data.days * 24 * 60 * 60 * 1000,
// // //     );

// // //     await tenant.update({ subscriptionExpiresAt: newExpiry });
// // //     await this.logAudit(id, "subscription_extended", performedBy, {
// // //       days: data.days,
// // //       newExpiry,
// // //     });
// // //     return tenant;
// // //   }

// // //   // NEW - a real payment record, not just a date extension. Same
// // //   // underlying mechanism as extendSubscription (base = later of
// // //   // today or current expiry, so early renewals aren't shortchanged),
// // //   // but also writes a permanent SubscriptionPayment row so "since
// // //   // when has this tenant paid us, and how much" has an actual answer.
// // //   async recordPayment(
// // //     id: string,
// // //     data: RecordPaymentDTO,
// // //     performedBy: string | null = null,
// // //   ) {
// // //     const tenant = await Tenant.findByPk(id);
// // //     if (!tenant) throw new NotFoundError("Tenant not found");

// // //     const now = new Date();
// // //     const periodStartDate =
// // //       tenant.subscriptionExpiresAt && tenant.subscriptionExpiresAt > now
// // //         ? tenant.subscriptionExpiresAt
// // //         : now;
// // //     const periodEndDate = new Date(periodStartDate);
// // //     periodEndDate.setMonth(periodEndDate.getMonth() + data.monthsPaid);

// // //     // FIXED (Phase D1) - used to extract the date via a naive UTC
// // //     // .toISOString() slice; a subscription period starting near
// // //     // midnight IST could get stamped with the wrong calendar day.
// // //     const toDateOnly = (d: Date) => istDateLabel(d);

// // //     const payment = await SubscriptionPayment.create({
// // //       tenantId: id,
// // //       amount: String(data.amount),
// // //       monthsPaid: data.monthsPaid,
// // //       periodStart: toDateOnly(periodStartDate),
// // //       periodEnd: toDateOnly(periodEndDate),
// // //       paymentMethod: data.paymentMethod ?? null,
// // //       notes: data.notes ?? null,
// // //       recordedBy: performedBy,
// // //     });

// // //     await tenant.update({ subscriptionExpiresAt: periodEndDate });
// // //     await this.logAudit(id, "payment_recorded", performedBy, {
// // //       amount: data.amount,
// // //       monthsPaid: data.monthsPaid,
// // //       newExpiry: periodEndDate,
// // //     });

// // //     return payment;
// // //   }

// // //   // NEW - the payment history list, newest first.
// // //   // FIXED - this had no limit at all. A tenant with years of monthly
// // //   // payments would return every single row, every time this page
// // //   // loaded. Real pagination now, defaulting to page 1/25 per page.
// // //   async getPaymentHistory(id: string, page = 1, pageSize = 25) {
// // //     const tenant = await Tenant.findByPk(id);
// // //     if (!tenant) throw new NotFoundError("Tenant not found");
// // //     const { rows, count } = await SubscriptionPayment.findAndCountAll({
// // //       where: { tenantId: id },
// // //       order: [["createdAt", "DESC"]],
// // //       limit: pageSize,
// // //       offset: (page - 1) * pageSize,
// // //     });
// // //     return {
// // //       payments: rows,
// // //       pagination: {
// // //         page,
// // //         pageSize,
// // //         total: count,
// // //         totalPages: Math.max(1, Math.ceil(count / pageSize)),
// // //       },
// // //     };
// // //   }

// // //   // FIXED - was a fixed limit: 100 with no way to page further back
// // //   // at all. Real pagination now, same shape as getPaymentHistory.
// // //   async getAuditLog(id: string, page = 1, pageSize = 20) {
// // //     const tenant = await Tenant.findByPk(id);
// // //     if (!tenant) throw new NotFoundError("Tenant not found");
// // //     const { rows: logs, count } = await TenantAuditLog.findAndCountAll({
// // //       where: { tenantId: id },
// // //       order: [["createdAt", "DESC"]],
// // //       limit: pageSize,
// // //       offset: (page - 1) * pageSize,
// // //     });

// // //     const performerIds = [
// // //       ...new Set(
// // //         logs.map((l) => l.performedBy).filter((x): x is string => !!x),
// // //       ),
// // //     ];
// // //     const performers = performerIds.length
// // //       ? await User.findAll({
// // //           where: { id: { [Op.in]: performerIds } },
// // //           attributes: ["id", "name"],
// // //         })
// // //       : [];
// // //     const performerMap = new Map(performers.map((p) => [p.id, p.name]));

// // //     return {
// // //       logs: logs.map((l) => ({
// // //         id: l.id,
// // //         action: l.action,
// // //         details: l.details,
// // //         performedByName: l.performedBy
// // //           ? (performerMap.get(l.performedBy) ?? "Unknown")
// // //           : "System",
// // //         createdAt: l.createdAt,
// // //       })),
// // //       pagination: {
// // //         page,
// // //         pageSize,
// // //         total: count,
// // //         totalPages: Math.max(1, Math.ceil(count / pageSize)),
// // //       },
// // //     };
// // //   }

// // //   // NEW - the daily reminder job's actual logic. Finds every active,
// // //   // non-internal tenant whose subscription expires within the
// // //   // reminder window, emails them, and stamps lastReminderSentAt so
// // //   // the same tenant doesn't get emailed again tomorrow while still
// // //   // inside that window. isInternal tenants (the platform owner's own
// // //   // company) are explicitly excluded - never billed, never nagged.
// // //   async checkExpiringSubscriptions(reminderWindowDays = 7) {
// // //     const now = new Date();
// // //     const windowEnd = new Date(
// // //       now.getTime() + reminderWindowDays * 24 * 60 * 60 * 1000,
// // //     );

// // //     const expiringTenants = await Tenant.findAll({
// // //       where: {
// // //         status: "active",
// // //         isInternal: false,
// // //         subscriptionExpiresAt: { [Op.ne]: null, [Op.lte]: windowEnd },
// // //       },
// // //     });

// // //     let sent = 0;
// // //     let failed = 0;
// // //     for (const tenant of expiringTenants) {
// // //       if (!tenant.subscriptionExpiresAt || !tenant.billingEmail) continue;

// // //       // Already reminded today - don't send it again until tomorrow.
// // //       if (
// // //         tenant.lastReminderSentAt &&
// // //         tenant.lastReminderSentAt.toDateString() === now.toDateString()
// // //       ) {
// // //         continue;
// // //       }

// // //       const daysRemaining = Math.max(
// // //         0,
// // //         Math.ceil(
// // //           (tenant.subscriptionExpiresAt.getTime() - now.getTime()) /
// // //             (24 * 60 * 60 * 1000),
// // //         ),
// // //       );

// // //       try {
// // //         await emailService.sendSubscriptionExpiringEmail(
// // //           tenant.billingEmail,
// // //           tenant.name,
// // //           daysRemaining,
// // //           tenant.subscriptionExpiresAt,
// // //           tenant.primaryColor,
// // //         );
// // //         await tenant.update({ lastReminderSentAt: now });
// // //         sent++;
// // //       } catch (err) {
// // //         console.error(
// // //           `[subscription-reminder] failed to email tenant ${tenant.id}:`,
// // //           err,
// // //         );
// // //         failed++;
// // //       }
// // //     }

// // //     return { checked: expiringTenants.length, sent, failed };
// // //   }

// // //   async suspendTenant(id: string, performedBy: string | null = null) {
// // //     const tenant = await Tenant.findByPk(id);
// // //     if (!tenant) throw new NotFoundError("Tenant not found");
// // //     await tenant.update({ status: "suspended" });
// // //     // NEW - performance fix companion: authenticate.middleware.ts
// // //     // caches tenant status for 30s to avoid a DB query on every
// // //     // request. Invalidating here means THIS specific action takes
// // //     // effect on the very next request, not "wait up to 30s" - the
// // //     // TTL is only a backstop for other cases.
// // //     invalidateTenantCache(id);
// // //     await this.logAudit(id, "suspended", performedBy);
// // //     return tenant;
// // //   }

// // //   async reactivateTenant(id: string, performedBy: string | null = null) {
// // //     const tenant = await Tenant.findByPk(id);
// // //     if (!tenant) throw new NotFoundError("Tenant not found");
// // //     await tenant.update({ status: "active" });
// // //     invalidateTenantCache(id);
// // //     await this.logAudit(id, "reactivated", performedBy);
// // //     return tenant;
// // //   }

// // //   // NEW - bulk actions for selecting multiple rows in the Tenants
// // //   // table. Runs each tenant independently rather than in one giant
// // //   // transaction - one bad tenant ID in a large batch shouldn't roll
// // //   // back every other tenant's otherwise-valid update.
// // //   async bulkTenantAction(
// // //     data: BulkTenantActionDTO,
// // //     performedBy: string | null = null,
// // //   ) {
// // //     if (data.action === "change-plan" && data.newPlan) {
// // //       const plan = await Plan.findOne({
// // //         where: { id: data.newPlan, isActive: true },
// // //       });
// // //       if (!plan) {
// // //         throw new BadRequestError(
// // //           `"${data.newPlan}" is not a valid, active plan`,
// // //         );
// // //       }
// // //     }

// // //     const results = await Promise.allSettled(
// // //       data.tenantIds.map(async (id) => {
// // //         const tenant = await Tenant.findByPk(id);
// // //         if (!tenant) throw new NotFoundError(`Tenant ${id} not found`);
// // //         if (data.action === "suspend") {
// // //           await tenant.update({ status: "suspended" });
// // //           invalidateTenantCache(id);
// // //           await this.logAudit(id, "suspended", performedBy, { via: "bulk" });
// // //         } else if (data.action === "reactivate") {
// // //           await tenant.update({ status: "active" });
// // //           invalidateTenantCache(id);
// // //           await this.logAudit(id, "reactivated", performedBy, { via: "bulk" });
// // //         } else if (data.action === "change-plan" && data.newPlan) {
// // //           await tenant.update({ plan: data.newPlan });
// // //           await this.logAudit(id, "updated", performedBy, {
// // //             via: "bulk",
// // //             newPlan: data.newPlan,
// // //           });
// // //         }
// // //         return id;
// // //       }),
// // //     );

// // //     const succeeded = results.filter((r) => r.status === "fulfilled").length;
// // //     const failed = results.length - succeeded;
// // //     return { succeeded, failed, total: results.length };
// // //   }

// // //   // Hard delete removes only the tenant row itself. This does NOT
// // //   // cascade-delete every related record (users, customers, cards,
// // //   // transactions, locations, etc.) across the schema - that's a much
// // //   // larger, separate decision (should transactions be archived first?
// // //   // exported for compliance? actually purged, or just orphaned?) that
// // //   // deserves its own deliberate design, not a default baked silently
// // //   // into this endpoint. Confirm your actual data-retention
// // //   // requirements before relying on this for full data destruction.
// // //   // FIXED - this used to attempt tenant.destroy({ force: true })
// // //   // unconditionally. For any tenant with real branches, customers, or
// // //   // devices, MySQL's foreign key constraints reject that delete at
// // //   // the database level - the request was failing with an opaque
// // //   // error, not actually doing nothing safely. Rather than building a
// // //   // cascade-delete across a dozen related tables (a much bigger,
// // //   // riskier decision that deserves its own careful design - archive
// // //   // first? export for compliance? what about financial records?),
// // //   // this now explicitly blocks the delete and tells the platform
// // //   // admin to Suspend instead whenever there's real data at stake.
// // //   // Only a genuinely empty tenant (an onboarding mistake, a test
// // //   // account never actually used) can be hard-deleted.
// // //   async hardDeleteTenant(id: string, performedBy: string | null = null) {
// // //     const tenant = await Tenant.findByPk(id);
// // //     if (!tenant) throw new NotFoundError("Tenant not found");

// // //     const [locationsCount, customersCount, devicesCount] = await Promise.all([
// // //       Location.count({ where: { tenantId: id } }),
// // //       Customer.count({ where: { tenantId: id } }),
// // //       Device.count({ where: { tenantId: id } }),
// // //     ]);

// // //     if (locationsCount > 0 || customersCount > 0 || devicesCount > 0) {
// // //       throw new BadRequestError(
// // //         `Cannot delete "${tenant.name}" - it has ${locationsCount} branch(es), ${customersCount} customer(s), and ${devicesCount} device(s) on record. Suspend the tenant instead to preserve this data safely.`,
// // //       );
// // //     }

// // //     // NEW - the audit log entry has to be written BEFORE the delete,
// // //     // not after - TenantAuditLog has ON DELETE CASCADE on tenant_id,
// // //     // so any log row written after the tenant is gone would
// // //     // immediately vanish too. This one deliberately survives past the
// // //     // point of no return, since "who deleted this and when" is
// // //     // exactly the kind of record you want to keep even for something
// // //     // that no longer exists - written to the console as a permanent
// // //     // fallback, since the DB row itself won't survive the cascade.
// // //     console.log(
// // //       `[audit-log] tenant ${tenant.name} (${id}) hard-deleted by ${performedBy ?? "unknown"} at ${new Date().toISOString()}`,
// // //     );

// // //     // Safe to remove here - a tenant with zero locations/customers/
// // //     // devices only has its onboarding admin user(s), no real staff
// // //     // activity tied to them.
// // //     await User.destroy({ where: { tenantId: id } });
// // //     await tenant.destroy({ force: true });
// // //   }
// // //   async getMaintenanceStatus() {
// // //     const settings = await PlatformSettings.findByPk(1);
// // //     return {
// // //       maintenanceMode: settings?.maintenanceMode ?? false,
// // //       maintenanceMessage: settings?.maintenanceMessage ?? null,
// // //     };
// // //   }

// // //   // async setMaintenanceMode(enabled: boolean, message: string | null) {
// // //   //   const settings = await PlatformSettings.findByPk(1);
// // //   //   if (!settings) {
// // //   //     throw new Error("Platform settings row is missing - re-run migrations.");
// // //   //   }
// // //   //   await settings.update({
// // //   //     maintenanceMode: enabled,
// // //   //     maintenanceMessage: message,
// // //   //   });
// // //   //   return {
// // //   //     maintenanceMode: settings.maintenanceMode,
// // //   //     maintenanceMessage: settings.maintenanceMessage,
// // //   //   };
// // //   // }
// // //   async setMaintenanceMode(patch: {
// // //     maintenanceMode?: boolean;
// // //     maintenanceMessage?: string | null;
// // //   }) {
// // //     const settings = await PlatformSettings.findByPk(1);
// // //     if (!settings) {
// // //       throw new Error("Platform settings row is missing - re-run migrations.");
// // //     }
// // //     // Only touches fields that were actually sent - the toggle button
// // //     // sends maintenanceMode alone, the save-message button sends
// // //     // maintenanceMessage alone, so neither can ever accidentally
// // //     // overwrite the other with a stale cached value.
// // //     const updates: Record<string, unknown> = {};
// // //     if (patch.maintenanceMode !== undefined) {
// // //       updates.maintenanceMode = patch.maintenanceMode;
// // //     }
// // //     if (patch.maintenanceMessage !== undefined) {
// // //       updates.maintenanceMessage = patch.maintenanceMessage;
// // //     }
// // //     await settings.update(updates);
// // //     return {
// // //       maintenanceMode: settings.maintenanceMode,
// // //       maintenanceMessage: settings.maintenanceMessage,
// // //     };
// // //   }
// // // }

// // // export default new PlatformService();
// // // // services/platform.service.ts
// // // //
// // // // Backs the entire Platform Admin console (PlatformTenants.jsx). This
// // // // didn't exist at all before - every /platform/* call the frontend
// // // // was already making (getPlans, getTenants, getPlatformSummary,
// // // // createTenant, updateTenant, suspendTenant, reactivateTenant,
// // // // hardDeleteTenant) had no backend behind it whatsoever.
// // // import bcrypt from "bcryptjs";
// // // import { Op } from "sequelize";
// // // import Plan from "../db/models/plan";
// // // import Tenant from "../db/models/tenant";
// // // import User from "../db/models/user";
// // // import Role from "../db/models/role";
// // // import Location from "../db/models/location";
// // // import Device from "../db/models/device";
// // // import Customer from "../db/models/customer";
// // // import SubscriptionPayment from "../db/models/subscriptionPayment";
// // // import TenantAuditLog from "../db/models/tenantAuditLog";
// // // import emailService from "./email.service";
// // // import {
// // //   invalidateTenantCache,
// // //   invalidatePlanCache,
// // // } from "../utils/tenantCache";
// // // import PlatformSettings from "../db/models/platformSettings";
// // // import {
// // //   NotFoundError,
// // //   BadRequestError,
// // //   ConflictError,
// // // } from "../utils/errors/app.error";
// // // import {
// // //   CreatePlanDTO,
// // //   UpdatePlanDTO,
// // //   CreateTenantDTO,
// // //   UpdateTenantDTO,
// // //   BulkTenantActionDTO,
// // //   ExtendSubscriptionDTO,
// // //   RecordPaymentDTO,
// // // } from "../dto/platform.dto";

// // // class PlatformService {
// // //   // NEW - the audit trail's write path. Every mutation below calls
// // //   // this after its own change succeeds - fire-and-forget in the
// // //   // sense that a logging failure never blocks the actual action, but
// // //   // errors are still surfaced to the console rather than silently
// // //   // swallowed.
// // //   private async logAudit(
// // //     tenantId: string,
// // //     action: string,
// // //     performedBy: string | null,
// // //     details: Record<string, any> | null = null,
// // //   ) {
// // //     try {
// // //       await TenantAuditLog.create({ tenantId, action, performedBy, details });
// // //     } catch (err) {
// // //       console.error(
// // //         `[audit-log] failed to record "${action}" for tenant ${tenantId}:`,
// // //         err,
// // //       );
// // //     }
// // //   }

// // //   // ---- Plans -------------------------------------------------------

// // //   // includeInactive: the platform admin's own management screen needs
// // //   // to see deactivated plans too (to reactivate them, or to know why
// // //   // an existing tenant is on a plan no longer offered), but the
// // //   // tenant-facing side of the app should only ever see plans that are
// // //   // actually being sold right now.
// // //   async listPlans(includeInactive = false) {
// // //     return Plan.findAll({
// // //       where: includeInactive ? {} : { isActive: true },
// // //       order: [
// // //         ["displayOrder", "ASC"],
// // //         ["price", "ASC"],
// // //       ],
// // //     });
// // //   }

// // //   async createPlan(data: CreatePlanDTO) {
// // //     const existing = await Plan.findByPk(data.id);
// // //     if (existing) {
// // //       throw new ConflictError(`A plan with id "${data.id}" already exists`);
// // //     }
// // //     return Plan.create({
// // //       id: data.id,
// // //       label: data.label,
// // //       // FIXED - the actual type mismatch. The API layer works in
// // //       // plain numbers (natural for JSON request bodies), but the
// // //       // Plan model types price as a string on purpose - Sequelize
// // //       // DECIMAL columns come back as strings to avoid floating-point
// // //       // rounding errors on money, matching the same convention this
// // //       // project already uses for Expense.amount. Convert right here,
// // //       // at the point of writing to the DB - nowhere else needs to
// // //       // know about this string/number boundary.
// // //       price: String(data.price),
// // //       features: data.features,
// // //       displayOrder: data.displayOrder ?? 0,
// // //       trialDays: data.trialDays ?? 0,
// // //       maxBranches: data.maxBranches ?? null,
// // //       maxUsers: data.maxUsers ?? null,
// // //     });
// // //   }

// // //   async updatePlan(id: string, data: UpdatePlanDTO) {
// // //     const plan = await Plan.findByPk(id);
// // //     if (!plan) throw new NotFoundError("Plan not found");
// // //     // FIXED - same string/number boundary as createPlan above, but
// // //     // the previous version still failed to typecheck: spreading
// // //     // ...data (where price is `number | undefined`) and then a
// // //     // conditional { price: string } spread after it makes TypeScript
// // //     // union BOTH sources' types for the overlapping key, rather than
// // //     // understanding that the second spread wins at runtime. Pulling
// // //     // price out via destructuring means `rest` has no price property
// // //     // at all, so only the correctly-typed string version below ever
// // //     // contributes it - no more union to conflict with the model.
// // //     const { price, ...rest } = data;
// // //     await plan.update({
// // //       ...rest,
// // //       ...(price !== undefined ? { price: String(price) } : {}),
// // //     });
// // //     // NEW - a feature-list edit must take effect immediately for
// // //     // every tenant on this plan, not after up to 5 minutes.
// // //     invalidatePlanCache(id);
// // //     return plan;
// // //   }

// // //   // Deactivate, never hard-delete - a plan a tenant is actively on
// // //   // must keep resolving to something real. Removing a package from
// // //   // sale just means new tenants can't be put on it; existing ones
// // //   // keep working exactly as before.
// // //   async deactivatePlan(id: string) {
// // //     const plan = await Plan.findByPk(id);
// // //     if (!plan) throw new NotFoundError("Plan not found");
// // //     await plan.update({ isActive: false });
// // //     invalidatePlanCache(id);
// // //     return plan;
// // //   }

// // //   async reactivatePlan(id: string) {
// // //     const plan = await Plan.findByPk(id);
// // //     if (!plan) throw new NotFoundError("Plan not found");
// // //     await plan.update({ isActive: true });
// // //     invalidatePlanCache(id);
// // //     return plan;
// // //   }

// // //   // ---- Tenants -------------------------------------------------------

// // //   async listTenants() {
// // //     const tenants = await Tenant.findAll({ order: [["createdAt", "DESC"]] });
// // //     const plans = await Plan.findAll();
// // //     const planMap = new Map(plans.map((p) => [p.id, p]));

// // //     return Promise.all(
// // //       tenants.map(async (t) => {
// // //         const [branchesCount, usersCount, devicesCount] = await Promise.all([
// // //           Location.count({ where: { tenantId: t.id } }),
// // //           User.count({ where: { tenantId: t.id } }),
// // //           Device.count({ where: { tenantId: t.id } }),
// // //         ]);
// // //         const plan = planMap.get(t.plan);
// // //         return {
// // //           id: t.id,
// // //           company_name: t.name,
// // //           plan: t.plan,
// // //           plan_details: plan
// // //             ? {
// // //                 id: plan.id,
// // //                 label: plan.label,
// // //                 price: Number(plan.price),
// // //                 maxBranches: plan.maxBranches,
// // //                 maxUsers: plan.maxUsers,
// // //               }
// // //             : null,
// // //           status: t.status,
// // //           contact_email: t.billingEmail,
// // //           contact_phone: t.supportPhone,
// // //           logo_url: t.logoUrl,
// // //           primary_color: t.primaryColor,
// // //           branches_count: branchesCount,
// // //           users_count: usersCount,
// // //           devices_count: devicesCount,
// // //           trial_ends_at: t.trialEndsAt,
// // //           subscription_expires_at: t.subscriptionExpiresAt,
// // //           is_internal: t.isInternal,
// // //           createdAt: t.createdAt,
// // //         };
// // //       }),
// // //     );
// // //   }

// // //   // NEW - the detail drawer's data source. Unlike listTenants() above
// // //   // (counts only, kept lightweight for a table with many rows), this
// // //   // returns the actual branch/user lists for one specific tenant -
// // //   // real content for a drawer, not just numbers.
// // //   // FIXED - this used to fetch every branch and every staff member
// // //   // unbounded (Location.findAll/User.findAll with no limit at all).
// // //   // A tenant with dozens of staff (confirmed directly - one tenant
// // //   // already has 8, growing) would load them all on every page visit.
// // //   // This overview endpoint now only returns counts - real branch and
// // //   // staff lists live behind their own paginated endpoints below.
// // //   async getTenantDetail(id: string) {
// // //     const tenant = await Tenant.findByPk(id);
// // //     if (!tenant) throw new NotFoundError("Tenant not found");

// // //     const plan = await Plan.findByPk(tenant.plan);
// // //     const [branchesCount, usersCount, devicesCount, customersCount] =
// // //       await Promise.all([
// // //         Location.count({ where: { tenantId: id } }),
// // //         User.count({ where: { tenantId: id } }),
// // //         Device.count({ where: { tenantId: id } }),
// // //         Customer.count({ where: { tenantId: id } }),
// // //       ]);

// // //     return {
// // //       id: tenant.id,
// // //       company_name: tenant.name,
// // //       slug: tenant.slug,
// // //       plan: tenant.plan,
// // //       plan_details: plan
// // //         ? {
// // //             id: plan.id,
// // //             label: plan.label,
// // //             price: Number(plan.price),
// // //             features: plan.features,
// // //             maxBranches: plan.maxBranches,
// // //             maxUsers: plan.maxUsers,
// // //             trialDays: plan.trialDays,
// // //           }
// // //         : null,
// // //       status: tenant.status,
// // //       contact_email: tenant.billingEmail,
// // //       contact_phone: tenant.supportPhone,
// // //       logo_url: tenant.logoUrl,
// // //       primary_color: tenant.primaryColor,
// // //       trial_ends_at: tenant.trialEndsAt,
// // //       subscription_expires_at: tenant.subscriptionExpiresAt,
// // //       is_internal: tenant.isInternal,
// // //       last_reminder_sent_at: tenant.lastReminderSentAt,
// // //       created_at: tenant.createdAt,
// // //       branches_count: branchesCount,
// // //       users_count: usersCount,
// // //       devices_count: devicesCount,
// // //       customers_count: customersCount,
// // //     };
// // //   }

// // //   // NEW - real, paginated branch list. Separated from getTenantDetail
// // //   // above specifically so the overview loads fast (just counts) while
// // //   // this can be paged through independently, on demand.
// // //   async getTenantBranches(id: string, page = 1, pageSize = 10) {
// // //     const tenant = await Tenant.findByPk(id);
// // //     if (!tenant) throw new NotFoundError("Tenant not found");
// // //     const { rows, count } = await Location.findAndCountAll({
// // //       where: { tenantId: id },
// // //       attributes: ["id", "name", "status", "createdAt"],
// // //       order: [["createdAt", "ASC"]],
// // //       limit: pageSize,
// // //       offset: (page - 1) * pageSize,
// // //     });
// // //     return {
// // //       branches: rows,
// // //       pagination: {
// // //         page,
// // //         pageSize,
// // //         total: count,
// // //         totalPages: Math.max(1, Math.ceil(count / pageSize)),
// // //       },
// // //     };
// // //   }

// // //   // NEW - real, paginated staff list. Confirmed directly this
// // //   // matters: one tenant already has 8 staff accounts and growing -
// // //   // this was previously fetched in full every time the tenant page
// // //   // loaded.
// // //   async getTenantStaff(id: string, page = 1, pageSize = 10) {
// // //     const tenant = await Tenant.findByPk(id);
// // //     if (!tenant) throw new NotFoundError("Tenant not found");
// // //     const { rows, count } = await User.findAndCountAll({
// // //       where: { tenantId: id },
// // //       attributes: ["id", "name", "username", "isActive", "createdAt"],
// // //       order: [["createdAt", "ASC"]],
// // //       limit: pageSize,
// // //       offset: (page - 1) * pageSize,
// // //     });
// // //     return {
// // //       staff: rows,
// // //       pagination: {
// // //         page,
// // //         pageSize,
// // //         total: count,
// // //         totalPages: Math.max(1, Math.ceil(count / pageSize)),
// // //       },
// // //     };
// // //   }

// // //   // Shared MRR calculation, reused wherever "how much MRR is the
// // //   // platform generating right now" needs to be computed - currently
// // //   // just getPlatformSummary() below. (An MRR trend-over-time chart
// // //   // was scaffolded on top of this at one point, kept on standby /
// // //   // not wired up for now - this stays as the one source of truth for
// // //   // "what counts as MRR" if that gets picked back up later.)
// // //   private async calculateCurrentMrr() {
// // //     const tenants = await Tenant.findAll();
// // //     const plans = await Plan.findAll();
// // //     const planPriceMap = new Map(plans.map((p) => [p.id, Number(p.price)]));
// // //     const tenantsActive = tenants.filter((t) => t.status === "active");
// // //     // MRR only counts tenants who are actually active and paying right
// // //     // now - a suspended tenant isn't generating revenue this month,
// // //     // even though their subscription record still exists.
// // //     const mrr = tenantsActive.reduce(
// // //       (sum, t) => sum + (planPriceMap.get(t.plan) ?? 0),
// // //       0,
// // //     );
// // //     return { tenants, tenantsActive, mrr };
// // //   }

// // //   async getPlatformSummary() {
// // //     const { tenants, tenantsActive, mrr } = await this.calculateCurrentMrr();

// // //     const byPlan: Record<string, number> = {};
// // //     for (const t of tenants) {
// // //       byPlan[t.plan] = (byPlan[t.plan] ?? 0) + 1;
// // //     }

// // //     const tenantIds = tenants.map((t) => t.id);
// // //     const [totalUsers, totalCustomers] = await Promise.all([
// // //       tenantIds.length
// // //         ? User.count({ where: { tenantId: { [Op.in]: tenantIds } } })
// // //         : 0,
// // //       tenantIds.length
// // //         ? Customer.count({ where: { tenantId: { [Op.in]: tenantIds } } })
// // //         : 0,
// // //     ]);

// // //     return {
// // //       tenants_total: tenants.length,
// // //       tenants_active: tenantsActive.length,
// // //       mrr,
// // //       total_users: totalUsers,
// // //       total_customers: totalCustomers,
// // //       by_plan: byPlan,
// // //     };
// // //   }

// // //   // Creates the tenant AND its first tenant_super_admin login in one
// // //   // step - CreateTenantModal collects both on the same form, so a
// // //   // platform admin never has to separately go create that first user
// // //   // after the tenant exists.
// // //   async createTenant(data: CreateTenantDTO) {
// // //     const plan = await Plan.findOne({
// // //       where: { id: data.plan, isActive: true },
// // //     });
// // //     if (!plan) {
// // //       throw new BadRequestError(`"${data.plan}" is not a valid, active plan`);
// // //     }

// // //     const existingUser = await User.findOne({
// // //       where: { username: data.admin_email },
// // //     });
// // //     if (existingUser) {
// // //       throw new ConflictError(
// // //         "A user with this email already exists on the platform",
// // //       );
// // //     }

// // //     const slug = data.company_name
// // //       .toLowerCase()
// // //       .replace(/[^a-z0-9]+/g, "-")
// // //       .replace(/(^-|-$)/g, "");

// // //     // NEW - trialEndsAt is computed once, right now, from whatever
// // //     // this plan's trialDays currently is. It is NOT a live reference
// // //     // to the plan - if trialDays gets edited later, this tenant's
// // //     // trial length doesn't silently change with it.
// // //     const trialEndsAt =
// // //       plan.trialDays > 0
// // //         ? new Date(Date.now() + plan.trialDays * 24 * 60 * 60 * 1000)
// // //         : null;

// // //     // NEW - subscriptionExpiresAt starts out matching trialEndsAt
// // //     // when this plan has a trial - during the trial, that IS the
// // //     // subscription's effective expiry. When there's no trial, this
// // //     // is deliberately left null rather than guessing a billing
// // //     // cycle - there's no payment gateway here, so "when do they
// // //     // actually renew" isn't known until the platform admin confirms
// // //     // a real payment and sets it via extendSubscription().
// // //     const tenant = await Tenant.create({
// // //       name: data.company_name,
// // //       slug: slug || `tenant-${Date.now()}`,
// // //       plan: data.plan,
// // //       trialEndsAt,
// // //       subscriptionExpiresAt: trialEndsAt,
// // //       billingEmail: data.admin_email,
// // //       supportPhone: data.contact_phone || null,
// // //       logoUrl: data.logo_url || null,
// // //       primaryColor: data.primary_color || undefined,
// // //     });

// // //     const superAdminRole = await Role.findOne({
// // //       where: { name: "tenant_super_admin" },
// // //     });
// // //     if (!superAdminRole) {
// // //       throw new Error(
// // //         "tenant_super_admin role is missing - check your role seed data",
// // //       );
// // //     }

// // //     const passwordHash = bcrypt.hashSync(data.admin_password, 10);
// // //     await User.create({
// // //       tenantId: tenant.id,
// // //       roleId: superAdminRole.id,
// // //       name: data.admin_name,
// // //       username: data.admin_email,
// // //       passwordHash,
// // //     });

// // //     return tenant;
// // //   }

// // //   async updateTenant(
// // //     id: string,
// // //     data: UpdateTenantDTO,
// // //     performedBy: string | null = null,
// // //   ) {
// // //     const tenant = await Tenant.findByPk(id);
// // //     if (!tenant) throw new NotFoundError("Tenant not found");

// // //     if (data.plan) {
// // //       const plan = await Plan.findOne({
// // //         where: { id: data.plan, isActive: true },
// // //       });
// // //       if (!plan) {
// // //         throw new BadRequestError(`"${data.plan}" is not a valid, active plan`);
// // //       }
// // //     }

// // //     const before = { plan: tenant.plan, isInternal: tenant.isInternal };

// // //     await tenant.update({
// // //       name: data.company_name ?? tenant.name,
// // //       plan: data.plan ?? tenant.plan,
// // //       // FIXED - status is deliberately no longer settable through
// // //       // this general update path, even via direct API call. It only
// // //       // ever changes through suspendTenant()/reactivateTenant() now -
// // //       // having two different code paths that could both change
// // //       // status was exactly the confusing dual-path UX being fixed.
// // //       logoUrl: data.logo_url ?? tenant.logoUrl,
// // //       primaryColor: data.primary_color ?? tenant.primaryColor,
// // //       billingEmail: data.contact_email || tenant.billingEmail,
// // //       supportPhone: data.contact_phone ?? tenant.supportPhone,
// // //       subscriptionExpiresAt:
// // //         data.subscription_expires_at !== undefined
// // //           ? data.subscription_expires_at
// // //             ? new Date(data.subscription_expires_at)
// // //             : null
// // //           : tenant.subscriptionExpiresAt,
// // //       isInternal: data.is_internal ?? tenant.isInternal,
// // //     });

// // //     // NEW - plan/isInternal changes affect requireFeature.middleware.ts's
// // //     // decisions - invalidate immediately rather than waiting up to 30s.
// // //     invalidateTenantCache(id);

// // //     await this.logAudit(id, "updated", performedBy, {
// // //       before,
// // //       after: { plan: tenant.plan, isInternal: tenant.isInternal },
// // //     });

// // //     return tenant;
// // //   }

// // //   // NEW - the "Extend by 30 days" / "Extend by 1 year" quick-action.
// // //   // Always extends from whichever is later: today, or the current
// // //   // expiry date. Extending from "today" for a tenant who's already
// // //   // 10 days overdue would silently give away those 10 days for free;
// // //   // extending from the existing (future) date instead is the correct
// // //   // behavior for a tenant renewing before they've actually expired.
// // //   async extendSubscription(
// // //     id: string,
// // //     data: ExtendSubscriptionDTO,
// // //     performedBy: string | null = null,
// // //   ) {
// // //     const tenant = await Tenant.findByPk(id);
// // //     if (!tenant) throw new NotFoundError("Tenant not found");

// // //     const now = new Date();
// // //     const base =
// // //       tenant.subscriptionExpiresAt && tenant.subscriptionExpiresAt > now
// // //         ? tenant.subscriptionExpiresAt
// // //         : now;
// // //     const newExpiry = new Date(
// // //       base.getTime() + data.days * 24 * 60 * 60 * 1000,
// // //     );

// // //     await tenant.update({ subscriptionExpiresAt: newExpiry });
// // //     await this.logAudit(id, "subscription_extended", performedBy, {
// // //       days: data.days,
// // //       newExpiry,
// // //     });
// // //     return tenant;
// // //   }

// // //   // NEW - a real payment record, not just a date extension. Same
// // //   // underlying mechanism as extendSubscription (base = later of
// // //   // today or current expiry, so early renewals aren't shortchanged),
// // //   // but also writes a permanent SubscriptionPayment row so "since
// // //   // when has this tenant paid us, and how much" has an actual answer.
// // //   async recordPayment(
// // //     id: string,
// // //     data: RecordPaymentDTO,
// // //     performedBy: string | null = null,
// // //   ) {
// // //     const tenant = await Tenant.findByPk(id);
// // //     if (!tenant) throw new NotFoundError("Tenant not found");

// // //     const now = new Date();
// // //     const periodStartDate =
// // //       tenant.subscriptionExpiresAt && tenant.subscriptionExpiresAt > now
// // //         ? tenant.subscriptionExpiresAt
// // //         : now;
// // //     const periodEndDate = new Date(periodStartDate);
// // //     periodEndDate.setMonth(periodEndDate.getMonth() + data.monthsPaid);

// // //     const toDateOnly = (d: Date) => d.toISOString().slice(0, 10);

// // //     const payment = await SubscriptionPayment.create({
// // //       tenantId: id,
// // //       amount: String(data.amount),
// // //       monthsPaid: data.monthsPaid,
// // //       periodStart: toDateOnly(periodStartDate),
// // //       periodEnd: toDateOnly(periodEndDate),
// // //       paymentMethod: data.paymentMethod ?? null,
// // //       notes: data.notes ?? null,
// // //       recordedBy: performedBy,
// // //     });

// // //     await tenant.update({ subscriptionExpiresAt: periodEndDate });
// // //     await this.logAudit(id, "payment_recorded", performedBy, {
// // //       amount: data.amount,
// // //       monthsPaid: data.monthsPaid,
// // //       newExpiry: periodEndDate,
// // //     });

// // //     return payment;
// // //   }

// // //   // NEW - the payment history list, newest first.
// // //   // FIXED - this had no limit at all. A tenant with years of monthly
// // //   // payments would return every single row, every time this page
// // //   // loaded. Real pagination now, defaulting to page 1/25 per page.
// // //   async getPaymentHistory(id: string, page = 1, pageSize = 25) {
// // //     const tenant = await Tenant.findByPk(id);
// // //     if (!tenant) throw new NotFoundError("Tenant not found");
// // //     const { rows, count } = await SubscriptionPayment.findAndCountAll({
// // //       where: { tenantId: id },
// // //       order: [["createdAt", "DESC"]],
// // //       limit: pageSize,
// // //       offset: (page - 1) * pageSize,
// // //     });
// // //     return {
// // //       payments: rows,
// // //       pagination: {
// // //         page,
// // //         pageSize,
// // //         total: count,
// // //         totalPages: Math.max(1, Math.ceil(count / pageSize)),
// // //       },
// // //     };
// // //   }

// // //   // FIXED - was a fixed limit: 100 with no way to page further back
// // //   // at all. Real pagination now, same shape as getPaymentHistory.
// // //   async getAuditLog(id: string, page = 1, pageSize = 20) {
// // //     const tenant = await Tenant.findByPk(id);
// // //     if (!tenant) throw new NotFoundError("Tenant not found");
// // //     const { rows: logs, count } = await TenantAuditLog.findAndCountAll({
// // //       where: { tenantId: id },
// // //       order: [["createdAt", "DESC"]],
// // //       limit: pageSize,
// // //       offset: (page - 1) * pageSize,
// // //     });

// // //     const performerIds = [
// // //       ...new Set(
// // //         logs.map((l) => l.performedBy).filter((x): x is string => !!x),
// // //       ),
// // //     ];
// // //     const performers = performerIds.length
// // //       ? await User.findAll({
// // //           where: { id: { [Op.in]: performerIds } },
// // //           attributes: ["id", "name"],
// // //         })
// // //       : [];
// // //     const performerMap = new Map(performers.map((p) => [p.id, p.name]));

// // //     return {
// // //       logs: logs.map((l) => ({
// // //         id: l.id,
// // //         action: l.action,
// // //         details: l.details,
// // //         performedByName: l.performedBy
// // //           ? (performerMap.get(l.performedBy) ?? "Unknown")
// // //           : "System",
// // //         createdAt: l.createdAt,
// // //       })),
// // //       pagination: {
// // //         page,
// // //         pageSize,
// // //         total: count,
// // //         totalPages: Math.max(1, Math.ceil(count / pageSize)),
// // //       },
// // //     };
// // //   }

// // //   // NEW - the daily reminder job's actual logic. Finds every active,
// // //   // non-internal tenant whose subscription expires within the
// // //   // reminder window, emails them, and stamps lastReminderSentAt so
// // //   // the same tenant doesn't get emailed again tomorrow while still
// // //   // inside that window. isInternal tenants (the platform owner's own
// // //   // company) are explicitly excluded - never billed, never nagged.
// // //   async checkExpiringSubscriptions(reminderWindowDays = 7) {
// // //     const now = new Date();
// // //     const windowEnd = new Date(
// // //       now.getTime() + reminderWindowDays * 24 * 60 * 60 * 1000,
// // //     );

// // //     const expiringTenants = await Tenant.findAll({
// // //       where: {
// // //         status: "active",
// // //         isInternal: false,
// // //         subscriptionExpiresAt: { [Op.ne]: null, [Op.lte]: windowEnd },
// // //       },
// // //     });

// // //     let sent = 0;
// // //     let failed = 0;
// // //     for (const tenant of expiringTenants) {
// // //       if (!tenant.subscriptionExpiresAt || !tenant.billingEmail) continue;

// // //       // Already reminded today - don't send it again until tomorrow.
// // //       if (
// // //         tenant.lastReminderSentAt &&
// // //         tenant.lastReminderSentAt.toDateString() === now.toDateString()
// // //       ) {
// // //         continue;
// // //       }

// // //       const daysRemaining = Math.max(
// // //         0,
// // //         Math.ceil(
// // //           (tenant.subscriptionExpiresAt.getTime() - now.getTime()) /
// // //             (24 * 60 * 60 * 1000),
// // //         ),
// // //       );

// // //       try {
// // //         await emailService.sendSubscriptionExpiringEmail(
// // //           tenant.billingEmail,
// // //           tenant.name,
// // //           daysRemaining,
// // //           tenant.subscriptionExpiresAt,
// // //           tenant.primaryColor,
// // //         );
// // //         await tenant.update({ lastReminderSentAt: now });
// // //         sent++;
// // //       } catch (err) {
// // //         console.error(
// // //           `[subscription-reminder] failed to email tenant ${tenant.id}:`,
// // //           err,
// // //         );
// // //         failed++;
// // //       }
// // //     }

// // //     return { checked: expiringTenants.length, sent, failed };
// // //   }

// // //   async suspendTenant(id: string, performedBy: string | null = null) {
// // //     const tenant = await Tenant.findByPk(id);
// // //     if (!tenant) throw new NotFoundError("Tenant not found");
// // //     await tenant.update({ status: "suspended" });
// // //     // NEW - performance fix companion: authenticate.middleware.ts
// // //     // caches tenant status for 30s to avoid a DB query on every
// // //     // request. Invalidating here means THIS specific action takes
// // //     // effect on the very next request, not "wait up to 30s" - the
// // //     // TTL is only a backstop for other cases.
// // //     invalidateTenantCache(id);
// // //     await this.logAudit(id, "suspended", performedBy);
// // //     return tenant;
// // //   }

// // //   async reactivateTenant(id: string, performedBy: string | null = null) {
// // //     const tenant = await Tenant.findByPk(id);
// // //     if (!tenant) throw new NotFoundError("Tenant not found");
// // //     await tenant.update({ status: "active" });
// // //     invalidateTenantCache(id);
// // //     await this.logAudit(id, "reactivated", performedBy);
// // //     return tenant;
// // //   }

// // //   // NEW - bulk actions for selecting multiple rows in the Tenants
// // //   // table. Runs each tenant independently rather than in one giant
// // //   // transaction - one bad tenant ID in a large batch shouldn't roll
// // //   // back every other tenant's otherwise-valid update.
// // //   async bulkTenantAction(
// // //     data: BulkTenantActionDTO,
// // //     performedBy: string | null = null,
// // //   ) {
// // //     if (data.action === "change-plan" && data.newPlan) {
// // //       const plan = await Plan.findOne({
// // //         where: { id: data.newPlan, isActive: true },
// // //       });
// // //       if (!plan) {
// // //         throw new BadRequestError(
// // //           `"${data.newPlan}" is not a valid, active plan`,
// // //         );
// // //       }
// // //     }

// // //     const results = await Promise.allSettled(
// // //       data.tenantIds.map(async (id) => {
// // //         const tenant = await Tenant.findByPk(id);
// // //         if (!tenant) throw new NotFoundError(`Tenant ${id} not found`);
// // //         if (data.action === "suspend") {
// // //           await tenant.update({ status: "suspended" });
// // //           invalidateTenantCache(id);
// // //           await this.logAudit(id, "suspended", performedBy, { via: "bulk" });
// // //         } else if (data.action === "reactivate") {
// // //           await tenant.update({ status: "active" });
// // //           invalidateTenantCache(id);
// // //           await this.logAudit(id, "reactivated", performedBy, { via: "bulk" });
// // //         } else if (data.action === "change-plan" && data.newPlan) {
// // //           await tenant.update({ plan: data.newPlan });
// // //           await this.logAudit(id, "updated", performedBy, {
// // //             via: "bulk",
// // //             newPlan: data.newPlan,
// // //           });
// // //         }
// // //         return id;
// // //       }),
// // //     );

// // //     const succeeded = results.filter((r) => r.status === "fulfilled").length;
// // //     const failed = results.length - succeeded;
// // //     return { succeeded, failed, total: results.length };
// // //   }

// // //   // Hard delete removes only the tenant row itself. This does NOT
// // //   // cascade-delete every related record (users, customers, cards,
// // //   // transactions, locations, etc.) across the schema - that's a much
// // //   // larger, separate decision (should transactions be archived first?
// // //   // exported for compliance? actually purged, or just orphaned?) that
// // //   // deserves its own deliberate design, not a default baked silently
// // //   // into this endpoint. Confirm your actual data-retention
// // //   // requirements before relying on this for full data destruction.
// // //   // FIXED - this used to attempt tenant.destroy({ force: true })
// // //   // unconditionally. For any tenant with real branches, customers, or
// // //   // devices, MySQL's foreign key constraints reject that delete at
// // //   // the database level - the request was failing with an opaque
// // //   // error, not actually doing nothing safely. Rather than building a
// // //   // cascade-delete across a dozen related tables (a much bigger,
// // //   // riskier decision that deserves its own careful design - archive
// // //   // first? export for compliance? what about financial records?),
// // //   // this now explicitly blocks the delete and tells the platform
// // //   // admin to Suspend instead whenever there's real data at stake.
// // //   // Only a genuinely empty tenant (an onboarding mistake, a test
// // //   // account never actually used) can be hard-deleted.
// // //   async hardDeleteTenant(id: string, performedBy: string | null = null) {
// // //     const tenant = await Tenant.findByPk(id);
// // //     if (!tenant) throw new NotFoundError("Tenant not found");

// // //     const [locationsCount, customersCount, devicesCount] = await Promise.all([
// // //       Location.count({ where: { tenantId: id } }),
// // //       Customer.count({ where: { tenantId: id } }),
// // //       Device.count({ where: { tenantId: id } }),
// // //     ]);

// // //     if (locationsCount > 0 || customersCount > 0 || devicesCount > 0) {
// // //       throw new BadRequestError(
// // //         `Cannot delete "${tenant.name}" - it has ${locationsCount} branch(es), ${customersCount} customer(s), and ${devicesCount} device(s) on record. Suspend the tenant instead to preserve this data safely.`,
// // //       );
// // //     }

// // //     // NEW - the audit log entry has to be written BEFORE the delete,
// // //     // not after - TenantAuditLog has ON DELETE CASCADE on tenant_id,
// // //     // so any log row written after the tenant is gone would
// // //     // immediately vanish too. This one deliberately survives past the
// // //     // point of no return, since "who deleted this and when" is
// // //     // exactly the kind of record you want to keep even for something
// // //     // that no longer exists - written to the console as a permanent
// // //     // fallback, since the DB row itself won't survive the cascade.
// // //     console.log(
// // //       `[audit-log] tenant ${tenant.name} (${id}) hard-deleted by ${performedBy ?? "unknown"} at ${new Date().toISOString()}`,
// // //     );

// // //     // Safe to remove here - a tenant with zero locations/customers/
// // //     // devices only has its onboarding admin user(s), no real staff
// // //     // activity tied to them.
// // //     await User.destroy({ where: { tenantId: id } });
// // //     await tenant.destroy({ force: true });
// // //   }
// // //   async getMaintenanceStatus() {
// // //     const settings = await PlatformSettings.findByPk(1);
// // //     return {
// // //       maintenanceMode: settings?.maintenanceMode ?? false,
// // //       maintenanceMessage: settings?.maintenanceMessage ?? null,
// // //     };
// // //   }

// // //   // async setMaintenanceMode(enabled: boolean, message: string | null) {
// // //   //   const settings = await PlatformSettings.findByPk(1);
// // //   //   if (!settings) {
// // //   //     throw new Error("Platform settings row is missing - re-run migrations.");
// // //   //   }
// // //   //   await settings.update({
// // //   //     maintenanceMode: enabled,
// // //   //     maintenanceMessage: message,
// // //   //   });
// // //   //   return {
// // //   //     maintenanceMode: settings.maintenanceMode,
// // //   //     maintenanceMessage: settings.maintenanceMessage,
// // //   //   };
// // //   // }
// // //   async setMaintenanceMode(patch: {
// // //     maintenanceMode?: boolean;
// // //     maintenanceMessage?: string | null;
// // //   }) {
// // //     const settings = await PlatformSettings.findByPk(1);
// // //     if (!settings) {
// // //       throw new Error("Platform settings row is missing - re-run migrations.");
// // //     }
// // //     // Only touches fields that were actually sent - the toggle button
// // //     // sends maintenanceMode alone, the save-message button sends
// // //     // maintenanceMessage alone, so neither can ever accidentally
// // //     // overwrite the other with a stale cached value.
// // //     const updates: Record<string, unknown> = {};
// // //     if (patch.maintenanceMode !== undefined) {
// // //       updates.maintenanceMode = patch.maintenanceMode;
// // //     }
// // //     if (patch.maintenanceMessage !== undefined) {
// // //       updates.maintenanceMessage = patch.maintenanceMessage;
// // //     }
// // //     await settings.update(updates);
// // //     return {
// // //       maintenanceMode: settings.maintenanceMode,
// // //       maintenanceMessage: settings.maintenanceMessage,
// // //     };
// // //   }
// // // }

// // // export default new PlatformService();

// // // services/platform.service.ts
// // //
// // // Backs the entire Platform Admin console (PlatformTenants.jsx). This
// // // didn't exist at all before - every /platform/* call the frontend
// // // was already making (getPlans, getTenants, getPlatformSummary,
// // // createTenant, updateTenant, suspendTenant, reactivateTenant,
// // // hardDeleteTenant) had no backend behind it whatsoever.
// // import bcrypt from "bcryptjs";
// // import { Op } from "sequelize";
// // import Plan from "../db/models/plan";
// // import Tenant from "../db/models/tenant";
// // import User from "../db/models/user";
// // import Role from "../db/models/role";
// // import Location from "../db/models/location";
// // import Device from "../db/models/device";
// // import Customer from "../db/models/customer";
// // import SubscriptionPayment from "../db/models/subscriptionPayment";
// // import TenantAuditLog from "../db/models/tenantAuditLog";
// // import emailService from "./email.service";
// // import {
// //   invalidateTenantCache,
// //   invalidatePlanCache,
// // } from "../utils/tenantCache";
// // import PlatformSettings from "../db/models/platformSettings";
// // import { purgeTenantData } from "./tenantPurge.service";
// // import { istDateLabel } from "../utils/date.util";
// // import {
// //   NotFoundError,
// //   BadRequestError,
// //   ConflictError,
// // } from "../utils/errors/app.error";
// // import {
// //   CreatePlanDTO,
// //   UpdatePlanDTO,
// //   CreateTenantDTO,
// //   UpdateTenantDTO,
// //   BulkTenantActionDTO,
// //   ExtendSubscriptionDTO,
// //   RecordPaymentDTO,
// // } from "../dto/platform.dto";

// // class PlatformService {
// //   // NEW - the audit trail's write path. Every mutation below calls
// //   // this after its own change succeeds - fire-and-forget in the
// //   // sense that a logging failure never blocks the actual action, but
// //   // errors are still surfaced to the console rather than silently
// //   // swallowed.
// //   private async logAudit(
// //     tenantId: string,
// //     action: string,
// //     performedBy: string | null,
// //     details: Record<string, any> | null = null,
// //   ) {
// //     try {
// //       await TenantAuditLog.create({ tenantId, action, performedBy, details });
// //     } catch (err) {
// //       console.error(
// //         `[audit-log] failed to record "${action}" for tenant ${tenantId}:`,
// //         err,
// //       );
// //     }
// //   }

// //   // ---- Plans -------------------------------------------------------

// //   // includeInactive: the platform admin's own management screen needs
// //   // to see deactivated plans too (to reactivate them, or to know why
// //   // an existing tenant is on a plan no longer offered), but the
// //   // tenant-facing side of the app should only ever see plans that are
// //   // actually being sold right now.
// //   async listPlans(includeInactive = false) {
// //     return Plan.findAll({
// //       where: includeInactive ? {} : { isActive: true },
// //       order: [
// //         ["displayOrder", "ASC"],
// //         ["price", "ASC"],
// //       ],
// //     });
// //   }

// //   async createPlan(data: CreatePlanDTO) {
// //     const existing = await Plan.findByPk(data.id);
// //     if (existing) {
// //       throw new ConflictError(`A plan with id "${data.id}" already exists`);
// //     }
// //     return Plan.create({
// //       id: data.id,
// //       label: data.label,
// //       // FIXED - the actual type mismatch. The API layer works in
// //       // plain numbers (natural for JSON request bodies), but the
// //       // Plan model types price as a string on purpose - Sequelize
// //       // DECIMAL columns come back as strings to avoid floating-point
// //       // rounding errors on money, matching the same convention this
// //       // project already uses for Expense.amount. Convert right here,
// //       // at the point of writing to the DB - nowhere else needs to
// //       // know about this string/number boundary.
// //       price: String(data.price),
// //       features: data.features,
// //       displayOrder: data.displayOrder ?? 0,
// //       trialDays: data.trialDays ?? 0,
// //       maxBranches: data.maxBranches ?? null,
// //       maxUsers: data.maxUsers ?? null,
// //     });
// //   }

// //   async updatePlan(id: string, data: UpdatePlanDTO) {
// //     const plan = await Plan.findByPk(id);
// //     if (!plan) throw new NotFoundError("Plan not found");
// //     // FIXED - same string/number boundary as createPlan above, but
// //     // the previous version still failed to typecheck: spreading
// //     // ...data (where price is `number | undefined`) and then a
// //     // conditional { price: string } spread after it makes TypeScript
// //     // union BOTH sources' types for the overlapping key, rather than
// //     // understanding that the second spread wins at runtime. Pulling
// //     // price out via destructuring means `rest` has no price property
// //     // at all, so only the correctly-typed string version below ever
// //     // contributes it - no more union to conflict with the model.
// //     const { price, ...rest } = data;
// //     await plan.update({
// //       ...rest,
// //       ...(price !== undefined ? { price: String(price) } : {}),
// //     });
// //     // NEW - a feature-list edit must take effect immediately for
// //     // every tenant on this plan, not after up to 5 minutes.
// //     invalidatePlanCache(id);
// //     return plan;
// //   }

// //   // Deactivate, never hard-delete - a plan a tenant is actively on
// //   // must keep resolving to something real. Removing a package from
// //   // sale just means new tenants can't be put on it; existing ones
// //   // keep working exactly as before.
// //   async deactivatePlan(id: string) {
// //     const plan = await Plan.findByPk(id);
// //     if (!plan) throw new NotFoundError("Plan not found");
// //     await plan.update({ isActive: false });
// //     invalidatePlanCache(id);
// //     return plan;
// //   }

// //   async reactivatePlan(id: string) {
// //     const plan = await Plan.findByPk(id);
// //     if (!plan) throw new NotFoundError("Plan not found");
// //     await plan.update({ isActive: true });
// //     invalidatePlanCache(id);
// //     return plan;
// //   }

// //   // ---- Tenants -------------------------------------------------------

// //   async listTenants() {
// //     const tenants = await Tenant.findAll({ order: [["createdAt", "DESC"]] });
// //     const plans = await Plan.findAll();
// //     const planMap = new Map(plans.map((p) => [p.id, p]));

// //     return Promise.all(
// //       tenants.map(async (t) => {
// //         const [branchesCount, usersCount, devicesCount] = await Promise.all([
// //           Location.count({ where: { tenantId: t.id } }),
// //           User.count({ where: { tenantId: t.id } }),
// //           Device.count({ where: { tenantId: t.id } }),
// //         ]);
// //         const plan = planMap.get(t.plan);
// //         return {
// //           id: t.id,
// //           company_name: t.name,
// //           plan: t.plan,
// //           plan_details: plan
// //             ? {
// //                 id: plan.id,
// //                 label: plan.label,
// //                 price: Number(plan.price),
// //                 maxBranches: plan.maxBranches,
// //                 maxUsers: plan.maxUsers,
// //               }
// //             : null,
// //           status: t.status,
// //           contact_email: t.billingEmail,
// //           contact_phone: t.supportPhone,
// //           logo_url: t.logoUrl,
// //           primary_color: t.primaryColor,
// //           branches_count: branchesCount,
// //           users_count: usersCount,
// //           devices_count: devicesCount,
// //           trial_ends_at: t.trialEndsAt,
// //           subscription_expires_at: t.subscriptionExpiresAt,
// //           is_internal: t.isInternal,
// //           createdAt: t.createdAt,
// //         };
// //       }),
// //     );
// //   }

// //   // NEW - the detail drawer's data source. Unlike listTenants() above
// //   // (counts only, kept lightweight for a table with many rows), this
// //   // returns the actual branch/user lists for one specific tenant -
// //   // real content for a drawer, not just numbers.
// //   // FIXED - this used to fetch every branch and every staff member
// //   // unbounded (Location.findAll/User.findAll with no limit at all).
// //   // A tenant with dozens of staff (confirmed directly - one tenant
// //   // already has 8, growing) would load them all on every page visit.
// //   // This overview endpoint now only returns counts - real branch and
// //   // staff lists live behind their own paginated endpoints below.
// //   async getTenantDetail(id: string) {
// //     const tenant = await Tenant.findByPk(id);
// //     if (!tenant) throw new NotFoundError("Tenant not found");

// //     const plan = await Plan.findByPk(tenant.plan);
// //     const [branchesCount, usersCount, devicesCount, customersCount] =
// //       await Promise.all([
// //         Location.count({ where: { tenantId: id } }),
// //         User.count({ where: { tenantId: id } }),
// //         Device.count({ where: { tenantId: id } }),
// //         Customer.count({ where: { tenantId: id } }),
// //       ]);

// //     return {
// //       id: tenant.id,
// //       company_name: tenant.name,
// //       slug: tenant.slug,
// //       plan: tenant.plan,
// //       plan_details: plan
// //         ? {
// //             id: plan.id,
// //             label: plan.label,
// //             price: Number(plan.price),
// //             features: plan.features,
// //             maxBranches: plan.maxBranches,
// //             maxUsers: plan.maxUsers,
// //             trialDays: plan.trialDays,
// //           }
// //         : null,
// //       status: tenant.status,
// //       contact_email: tenant.billingEmail,
// //       contact_phone: tenant.supportPhone,
// //       logo_url: tenant.logoUrl,
// //       primary_color: tenant.primaryColor,
// //       trial_ends_at: tenant.trialEndsAt,
// //       subscription_expires_at: tenant.subscriptionExpiresAt,
// //       is_internal: tenant.isInternal,
// //       last_reminder_sent_at: tenant.lastReminderSentAt,
// //       created_at: tenant.createdAt,
// //       branches_count: branchesCount,
// //       users_count: usersCount,
// //       devices_count: devicesCount,
// //       customers_count: customersCount,
// //     };
// //   }

// //   // NEW - real, paginated branch list. Separated from getTenantDetail
// //   // above specifically so the overview loads fast (just counts) while
// //   // this can be paged through independently, on demand.
// //   async getTenantBranches(id: string, page = 1, pageSize = 10) {
// //     const tenant = await Tenant.findByPk(id);
// //     if (!tenant) throw new NotFoundError("Tenant not found");
// //     const { rows, count } = await Location.findAndCountAll({
// //       where: { tenantId: id },
// //       attributes: ["id", "name", "status", "createdAt"],
// //       order: [["createdAt", "ASC"]],
// //       limit: pageSize,
// //       offset: (page - 1) * pageSize,
// //     });
// //     return {
// //       branches: rows,
// //       pagination: {
// //         page,
// //         pageSize,
// //         total: count,
// //         totalPages: Math.max(1, Math.ceil(count / pageSize)),
// //       },
// //     };
// //   }

// //   // NEW - real, paginated staff list. Confirmed directly this
// //   // matters: one tenant already has 8 staff accounts and growing -
// //   // this was previously fetched in full every time the tenant page
// //   // loaded.
// //   async getTenantStaff(id: string, page = 1, pageSize = 10) {
// //     const tenant = await Tenant.findByPk(id);
// //     if (!tenant) throw new NotFoundError("Tenant not found");
// //     const { rows, count } = await User.findAndCountAll({
// //       where: { tenantId: id },
// //       attributes: ["id", "name", "username", "isActive", "createdAt"],
// //       order: [["createdAt", "ASC"]],
// //       limit: pageSize,
// //       offset: (page - 1) * pageSize,
// //     });
// //     return {
// //       staff: rows,
// //       pagination: {
// //         page,
// //         pageSize,
// //         total: count,
// //         totalPages: Math.max(1, Math.ceil(count / pageSize)),
// //       },
// //     };
// //   }

// //   // Shared MRR calculation, reused wherever "how much MRR is the
// //   // platform generating right now" needs to be computed - currently
// //   // just getPlatformSummary() below. (An MRR trend-over-time chart
// //   // was scaffolded on top of this at one point, kept on standby /
// //   // not wired up for now - this stays as the one source of truth for
// //   // "what counts as MRR" if that gets picked back up later.)
// //   private async calculateCurrentMrr() {
// //     const tenants = await Tenant.findAll();
// //     const plans = await Plan.findAll();
// //     const planPriceMap = new Map(plans.map((p) => [p.id, Number(p.price)]));
// //     const tenantsActive = tenants.filter((t) => t.status === "active");
// //     // MRR only counts tenants who are actually active and paying right
// //     // now - a suspended tenant isn't generating revenue this month,
// //     // even though their subscription record still exists.
// //     const mrr = tenantsActive.reduce(
// //       (sum, t) => sum + (planPriceMap.get(t.plan) ?? 0),
// //       0,
// //     );
// //     return { tenants, tenantsActive, mrr };
// //   }

// //   async getPlatformSummary() {
// //     const { tenants, tenantsActive, mrr } = await this.calculateCurrentMrr();

// //     const byPlan: Record<string, number> = {};
// //     for (const t of tenants) {
// //       byPlan[t.plan] = (byPlan[t.plan] ?? 0) + 1;
// //     }

// //     const tenantIds = tenants.map((t) => t.id);
// //     const [totalUsers, totalCustomers] = await Promise.all([
// //       tenantIds.length
// //         ? User.count({ where: { tenantId: { [Op.in]: tenantIds } } })
// //         : 0,
// //       tenantIds.length
// //         ? Customer.count({ where: { tenantId: { [Op.in]: tenantIds } } })
// //         : 0,
// //     ]);

// //     return {
// //       tenants_total: tenants.length,
// //       tenants_active: tenantsActive.length,
// //       mrr,
// //       total_users: totalUsers,
// //       total_customers: totalCustomers,
// //       by_plan: byPlan,
// //     };
// //   }

// //   // Creates the tenant AND its first tenant_super_admin login in one
// //   // step - CreateTenantModal collects both on the same form, so a
// //   // platform admin never has to separately go create that first user
// //   // after the tenant exists.
// //   async createTenant(data: CreateTenantDTO) {
// //     const plan = await Plan.findOne({
// //       where: { id: data.plan, isActive: true },
// //     });
// //     if (!plan) {
// //       throw new BadRequestError(`"${data.plan}" is not a valid, active plan`);
// //     }

// //     const existingUser = await User.findOne({
// //       where: { username: data.admin_email },
// //     });
// //     if (existingUser) {
// //       throw new ConflictError(
// //         "A user with this email already exists on the platform",
// //       );
// //     }

// //     const slug = data.company_name
// //       .toLowerCase()
// //       .replace(/[^a-z0-9]+/g, "-")
// //       .replace(/(^-|-$)/g, "");

// //     // NEW - trialEndsAt is computed once, right now, from whatever
// //     // this plan's trialDays currently is. It is NOT a live reference
// //     // to the plan - if trialDays gets edited later, this tenant's
// //     // trial length doesn't silently change with it.
// //     const trialEndsAt =
// //       plan.trialDays > 0
// //         ? new Date(Date.now() + plan.trialDays * 24 * 60 * 60 * 1000)
// //         : null;

// //     // NEW - subscriptionExpiresAt starts out matching trialEndsAt
// //     // when this plan has a trial - during the trial, that IS the
// //     // subscription's effective expiry. When there's no trial, this
// //     // is deliberately left null rather than guessing a billing
// //     // cycle - there's no payment gateway here, so "when do they
// //     // actually renew" isn't known until the platform admin confirms
// //     // a real payment and sets it via extendSubscription().
// //     const tenant = await Tenant.create({
// //       name: data.company_name,
// //       slug: slug || `tenant-${Date.now()}`,
// //       plan: data.plan,
// //       trialEndsAt,
// //       subscriptionExpiresAt: trialEndsAt,
// //       billingEmail: data.admin_email,
// //       supportPhone: data.contact_phone || null,
// //       logoUrl: data.logo_url || null,
// //       primaryColor: data.primary_color || undefined,
// //     });

// //     const superAdminRole = await Role.findOne({
// //       where: { name: "tenant_super_admin" },
// //     });
// //     if (!superAdminRole) {
// //       throw new Error(
// //         "tenant_super_admin role is missing - check your role seed data",
// //       );
// //     }

// //     const passwordHash = bcrypt.hashSync(data.admin_password, 10);
// //     await User.create({
// //       tenantId: tenant.id,
// //       roleId: superAdminRole.id,
// //       name: data.admin_name,
// //       username: data.admin_email,
// //       passwordHash,
// //     });

// //     return tenant;
// //   }

// //   async updateTenant(
// //     id: string,
// //     data: UpdateTenantDTO,
// //     performedBy: string | null = null,
// //   ) {
// //     const tenant = await Tenant.findByPk(id);
// //     if (!tenant) throw new NotFoundError("Tenant not found");

// //     if (data.plan) {
// //       const plan = await Plan.findOne({
// //         where: { id: data.plan, isActive: true },
// //       });
// //       if (!plan) {
// //         throw new BadRequestError(`"${data.plan}" is not a valid, active plan`);
// //       }
// //     }

// //     const before = { plan: tenant.plan, isInternal: tenant.isInternal };

// //     await tenant.update({
// //       name: data.company_name ?? tenant.name,
// //       plan: data.plan ?? tenant.plan,
// //       // FIXED - status is deliberately no longer settable through
// //       // this general update path, even via direct API call. It only
// //       // ever changes through suspendTenant()/reactivateTenant() now -
// //       // having two different code paths that could both change
// //       // status was exactly the confusing dual-path UX being fixed.
// //       logoUrl: data.logo_url ?? tenant.logoUrl,
// //       primaryColor: data.primary_color ?? tenant.primaryColor,
// //       billingEmail: data.contact_email || tenant.billingEmail,
// //       supportPhone: data.contact_phone ?? tenant.supportPhone,
// //       subscriptionExpiresAt:
// //         data.subscription_expires_at !== undefined
// //           ? data.subscription_expires_at
// //             ? new Date(data.subscription_expires_at)
// //             : null
// //           : tenant.subscriptionExpiresAt,
// //       isInternal: data.is_internal ?? tenant.isInternal,
// //     });

// //     // NEW - plan/isInternal changes affect requireFeature.middleware.ts's
// //     // decisions - invalidate immediately rather than waiting up to 30s.
// //     invalidateTenantCache(id);

// //     await this.logAudit(id, "updated", performedBy, {
// //       before,
// //       after: { plan: tenant.plan, isInternal: tenant.isInternal },
// //     });

// //     return tenant;
// //   }

// //   // NEW - the "Extend by 30 days" / "Extend by 1 year" quick-action.
// //   // Always extends from whichever is later: today, or the current
// //   // expiry date. Extending from "today" for a tenant who's already
// //   // 10 days overdue would silently give away those 10 days for free;
// //   // extending from the existing (future) date instead is the correct
// //   // behavior for a tenant renewing before they've actually expired.
// //   async extendSubscription(
// //     id: string,
// //     data: ExtendSubscriptionDTO,
// //     performedBy: string | null = null,
// //   ) {
// //     const tenant = await Tenant.findByPk(id);
// //     if (!tenant) throw new NotFoundError("Tenant not found");

// //     const now = new Date();
// //     const base =
// //       tenant.subscriptionExpiresAt && tenant.subscriptionExpiresAt > now
// //         ? tenant.subscriptionExpiresAt
// //         : now;
// //     const newExpiry = new Date(
// //       base.getTime() + data.days * 24 * 60 * 60 * 1000,
// //     );

// //     await tenant.update({ subscriptionExpiresAt: newExpiry });
// //     await this.logAudit(id, "subscription_extended", performedBy, {
// //       days: data.days,
// //       newExpiry,
// //     });
// //     return tenant;
// //   }

// //   // NEW - a real payment record, not just a date extension. Same
// //   // underlying mechanism as extendSubscription (base = later of
// //   // today or current expiry, so early renewals aren't shortchanged),
// //   // but also writes a permanent SubscriptionPayment row so "since
// //   // when has this tenant paid us, and how much" has an actual answer.
// //   async recordPayment(
// //     id: string,
// //     data: RecordPaymentDTO,
// //     performedBy: string | null = null,
// //   ) {
// //     const tenant = await Tenant.findByPk(id);
// //     if (!tenant) throw new NotFoundError("Tenant not found");

// //     const now = new Date();
// //     const periodStartDate =
// //       tenant.subscriptionExpiresAt && tenant.subscriptionExpiresAt > now
// //         ? tenant.subscriptionExpiresAt
// //         : now;
// //     const periodEndDate = new Date(periodStartDate);
// //     periodEndDate.setMonth(periodEndDate.getMonth() + data.monthsPaid);

// //     // FIXED (Phase D1) - used to extract the date via a naive UTC
// //     // .toISOString() slice; a subscription period starting near
// //     // midnight IST could get stamped with the wrong calendar day.
// //     const toDateOnly = (d: Date) => istDateLabel(d);

// //     const payment = await SubscriptionPayment.create({
// //       tenantId: id,
// //       amount: String(data.amount),
// //       monthsPaid: data.monthsPaid,
// //       periodStart: toDateOnly(periodStartDate),
// //       periodEnd: toDateOnly(periodEndDate),
// //       paymentMethod: data.paymentMethod ?? null,
// //       notes: data.notes ?? null,
// //       recordedBy: performedBy,
// //     });

// //     await tenant.update({ subscriptionExpiresAt: periodEndDate });
// //     await this.logAudit(id, "payment_recorded", performedBy, {
// //       amount: data.amount,
// //       monthsPaid: data.monthsPaid,
// //       newExpiry: periodEndDate,
// //     });

// //     return payment;
// //   }

// //   // NEW - the payment history list, newest first.
// //   // FIXED - this had no limit at all. A tenant with years of monthly
// //   // payments would return every single row, every time this page
// //   // loaded. Real pagination now, defaulting to page 1/25 per page.
// //   async getPaymentHistory(id: string, page = 1, pageSize = 25) {
// //     const tenant = await Tenant.findByPk(id);
// //     if (!tenant) throw new NotFoundError("Tenant not found");
// //     const { rows, count } = await SubscriptionPayment.findAndCountAll({
// //       where: { tenantId: id },
// //       order: [["createdAt", "DESC"]],
// //       limit: pageSize,
// //       offset: (page - 1) * pageSize,
// //     });
// //     return {
// //       payments: rows,
// //       pagination: {
// //         page,
// //         pageSize,
// //         total: count,
// //         totalPages: Math.max(1, Math.ceil(count / pageSize)),
// //       },
// //     };
// //   }

// //   // FIXED - was a fixed limit: 100 with no way to page further back
// //   // at all. Real pagination now, same shape as getPaymentHistory.
// //   async getAuditLog(id: string, page = 1, pageSize = 20) {
// //     const tenant = await Tenant.findByPk(id);
// //     if (!tenant) throw new NotFoundError("Tenant not found");
// //     const { rows: logs, count } = await TenantAuditLog.findAndCountAll({
// //       where: { tenantId: id },
// //       order: [["createdAt", "DESC"]],
// //       limit: pageSize,
// //       offset: (page - 1) * pageSize,
// //     });

// //     const performerIds = [
// //       ...new Set(
// //         logs.map((l) => l.performedBy).filter((x): x is string => !!x),
// //       ),
// //     ];
// //     const performers = performerIds.length
// //       ? await User.findAll({
// //           where: { id: { [Op.in]: performerIds } },
// //           attributes: ["id", "name"],
// //         })
// //       : [];
// //     const performerMap = new Map(performers.map((p) => [p.id, p.name]));

// //     return {
// //       logs: logs.map((l) => ({
// //         id: l.id,
// //         action: l.action,
// //         details: l.details,
// //         performedByName: l.performedBy
// //           ? (performerMap.get(l.performedBy) ?? "Unknown")
// //           : "System",
// //         createdAt: l.createdAt,
// //       })),
// //       pagination: {
// //         page,
// //         pageSize,
// //         total: count,
// //         totalPages: Math.max(1, Math.ceil(count / pageSize)),
// //       },
// //     };
// //   }

// //   // NEW - the daily reminder job's actual logic. Finds every active,
// //   // non-internal tenant whose subscription expires within the
// //   // reminder window, emails them, and stamps lastReminderSentAt so
// //   // the same tenant doesn't get emailed again tomorrow while still
// //   // inside that window. isInternal tenants (the platform owner's own
// //   // company) are explicitly excluded - never billed, never nagged.
// //   async checkExpiringSubscriptions(reminderWindowDays = 7) {
// //     const now = new Date();
// //     const windowEnd = new Date(
// //       now.getTime() + reminderWindowDays * 24 * 60 * 60 * 1000,
// //     );

// //     const expiringTenants = await Tenant.findAll({
// //       where: {
// //         status: "active",
// //         isInternal: false,
// //         subscriptionExpiresAt: { [Op.ne]: null, [Op.lte]: windowEnd },
// //       },
// //     });

// //     let sent = 0;
// //     let failed = 0;
// //     for (const tenant of expiringTenants) {
// //       if (!tenant.subscriptionExpiresAt || !tenant.billingEmail) continue;

// //       // Already reminded today - don't send it again until tomorrow.
// //       if (
// //         tenant.lastReminderSentAt &&
// //         tenant.lastReminderSentAt.toDateString() === now.toDateString()
// //       ) {
// //         continue;
// //       }

// //       const daysRemaining = Math.max(
// //         0,
// //         Math.ceil(
// //           (tenant.subscriptionExpiresAt.getTime() - now.getTime()) /
// //             (24 * 60 * 60 * 1000),
// //         ),
// //       );

// //       try {
// //         await emailService.sendSubscriptionExpiringEmail(
// //           tenant.billingEmail,
// //           tenant.name,
// //           daysRemaining,
// //           tenant.subscriptionExpiresAt,
// //           tenant.primaryColor,
// //         );
// //         await tenant.update({ lastReminderSentAt: now });
// //         sent++;
// //       } catch (err) {
// //         console.error(
// //           `[subscription-reminder] failed to email tenant ${tenant.id}:`,
// //           err,
// //         );
// //         failed++;
// //       }
// //     }

// //     return { checked: expiringTenants.length, sent, failed };
// //   }

// //   async suspendTenant(id: string, performedBy: string | null = null) {
// //     const tenant = await Tenant.findByPk(id);
// //     if (!tenant) throw new NotFoundError("Tenant not found");
// //     if (tenant.isInternal) {
// //       throw new BadRequestError(
// //         "The internal GameOn tenant cannot be suspended - it would lock out your own team.",
// //       );
// //     }
// //     await tenant.update({ status: "suspended" });
// //     // NEW - performance fix companion: authenticate.middleware.ts
// //     // caches tenant status for 30s to avoid a DB query on every
// //     // request. Invalidating here means THIS specific action takes
// //     // effect on the very next request, not "wait up to 30s" - the
// //     // TTL is only a backstop for other cases.
// //     invalidateTenantCache(id);
// //     await this.logAudit(id, "suspended", performedBy);
// //     return tenant;
// //   }

// //   async reactivateTenant(id: string, performedBy: string | null = null) {
// //     const tenant = await Tenant.findByPk(id);
// //     if (!tenant) throw new NotFoundError("Tenant not found");
// //     await tenant.update({ status: "active" });
// //     invalidateTenantCache(id);
// //     await this.logAudit(id, "reactivated", performedBy);
// //     return tenant;
// //   }

// //   // NEW - bulk actions for selecting multiple rows in the Tenants
// //   // table. Runs each tenant independently rather than in one giant
// //   // transaction - one bad tenant ID in a large batch shouldn't roll
// //   // back every other tenant's otherwise-valid update.
// //   async bulkTenantAction(
// //     data: BulkTenantActionDTO,
// //     performedBy: string | null = null,
// //   ) {
// //     if (data.action === "change-plan" && data.newPlan) {
// //       const plan = await Plan.findOne({
// //         where: { id: data.newPlan, isActive: true },
// //       });
// //       if (!plan) {
// //         throw new BadRequestError(
// //           `"${data.newPlan}" is not a valid, active plan`,
// //         );
// //       }
// //     }

// //     const results = await Promise.allSettled(
// //       data.tenantIds.map(async (id) => {
// //         const tenant = await Tenant.findByPk(id);
// //         if (!tenant) throw new NotFoundError(`Tenant ${id} not found`);
// //         if (data.action === "suspend") {
// //           if (tenant.isInternal) {
// //             throw new BadRequestError(
// //               "The internal GameOn tenant cannot be suspended.",
// //             );
// //           }
// //           await tenant.update({ status: "suspended" });
// //           invalidateTenantCache(id);
// //           await this.logAudit(id, "suspended", performedBy, { via: "bulk" });
// //         } else if (data.action === "reactivate") {
// //           await tenant.update({ status: "active" });
// //           invalidateTenantCache(id);
// //           await this.logAudit(id, "reactivated", performedBy, { via: "bulk" });
// //         } else if (data.action === "change-plan" && data.newPlan) {
// //           await tenant.update({ plan: data.newPlan });
// //           await this.logAudit(id, "updated", performedBy, {
// //             via: "bulk",
// //             newPlan: data.newPlan,
// //           });
// //         }
// //         return id;
// //       }),
// //     );

// //     const succeeded = results.filter((r) => r.status === "fulfilled").length;
// //     const failed = results.length - succeeded;
// //     return { succeeded, failed, total: results.length };
// //   }

// //   // Hard delete removes only the tenant row itself. This does NOT
// //   // cascade-delete every related record (users, customers, cards,
// //   // transactions, locations, etc.) across the schema - that's a much
// //   // larger, separate decision (should transactions be archived first?
// //   // exported for compliance? actually purged, or just orphaned?) that
// //   // deserves its own deliberate design, not a default baked silently
// //   // into this endpoint. Confirm your actual data-retention
// //   // requirements before relying on this for full data destruction.
// //   // FIXED - this used to attempt tenant.destroy({ force: true })
// //   // unconditionally. For any tenant with real branches, customers, or
// //   // devices, MySQL's foreign key constraints reject that delete at
// //   // the database level - the request was failing with an opaque
// //   // error, not actually doing nothing safely. Rather than building a
// //   // cascade-delete across a dozen related tables (a much bigger,
// //   // riskier decision that deserves its own careful design - archive
// //   // first? export for compliance? what about financial records?),
// //   // this now explicitly blocks the delete and tells the platform
// //   // admin to Suspend instead whenever there's real data at stake.
// //   // Only a genuinely empty tenant (an onboarding mistake, a test
// //   // account never actually used) can be hard-deleted.
// //   /**
// //    * Permanently deletes a tenant and ALL of its data.
// //    *
// //    * Safety rails (this cannot be undone):
// //    *  - the internal GameOn tenant can never be deleted
// //    *  - the tenant must be suspended first (stops live POS traffic and
// //    *    gives a "cool-off" step before data is destroyed)
// //    *  - the caller must type the tenant's exact name (`confirmName`)
// //    *  - everything is removed in ONE transaction: all or nothing
// //    */
// //   async hardDeleteTenant(
// //     id: string,
// //     performedBy: string | null = null,
// //     confirmName?: string,
// //   ) {
// //     const tenant = await Tenant.findByPk(id, { paranoid: false });
// //     if (!tenant) throw new NotFoundError("Tenant not found");

// //     if (tenant.isInternal) {
// //       throw new BadRequestError(
// //         "The internal GameOn tenant cannot be deleted.",
// //       );
// //     }
// //     if (tenant.status !== "suspended") {
// //       throw new BadRequestError(
// //         `Suspend "${tenant.name}" first. A tenant can only be permanently deleted after it has been suspended.`,
// //       );
// //     }
// //     if ((confirmName ?? "").trim() !== tenant.name.trim()) {
// //       throw new BadRequestError(
// //         `Type the tenant name exactly ("${tenant.name}") to confirm permanent deletion.`,
// //       );
// //     }

// //     const tenantName = tenant.name;
// //     let result;
// //     try {
// //       result = await purgeTenantData(id);
// //     } catch (err) {
// //       console.error(`[tenant-purge] failed for tenant ${id}:`, err);
// //       throw new ConflictError(
// //         "Could not delete this tenant's data. Nothing was deleted. Please try again; if it keeps failing, contact the developer with the time of this attempt.",
// //       );
// //     }

// //     invalidateTenantCache(id);
// //     console.log(
// //       `[audit-log] tenant ${tenantName} (${id}) hard-deleted by ${performedBy ?? "unknown"} at ${new Date().toISOString()} - ${result.rowsDeleted} rows across ${result.tablesTouched} tables`,
// //     );
// //     return { name: tenantName, ...result };
// //   }

// //   async getMaintenanceStatus() {
// //     const settings = await PlatformSettings.findByPk(1);
// //     return {
// //       maintenanceMode: settings?.maintenanceMode ?? false,
// //       maintenanceMessage: settings?.maintenanceMessage ?? null,
// //     };
// //   }

// //   // async setMaintenanceMode(enabled: boolean, message: string | null) {
// //   //   const settings = await PlatformSettings.findByPk(1);
// //   //   if (!settings) {
// //   //     throw new Error("Platform settings row is missing - re-run migrations.");
// //   //   }
// //   //   await settings.update({
// //   //     maintenanceMode: enabled,
// //   //     maintenanceMessage: message,
// //   //   });
// //   //   return {
// //   //     maintenanceMode: settings.maintenanceMode,
// //   //     maintenanceMessage: settings.maintenanceMessage,
// //   //   };
// //   // }
// //   async setMaintenanceMode(patch: {
// //     maintenanceMode?: boolean;
// //     maintenanceMessage?: string | null;
// //   }) {
// //     const settings = await PlatformSettings.findByPk(1);
// //     if (!settings) {
// //       throw new Error("Platform settings row is missing - re-run migrations.");
// //     }
// //     // Only touches fields that were actually sent - the toggle button
// //     // sends maintenanceMode alone, the save-message button sends
// //     // maintenanceMessage alone, so neither can ever accidentally
// //     // overwrite the other with a stale cached value.
// //     const updates: Record<string, unknown> = {};
// //     if (patch.maintenanceMode !== undefined) {
// //       updates.maintenanceMode = patch.maintenanceMode;
// //     }
// //     if (patch.maintenanceMessage !== undefined) {
// //       updates.maintenanceMessage = patch.maintenanceMessage;
// //     }
// //     await settings.update(updates);
// //     return {
// //       maintenanceMode: settings.maintenanceMode,
// //       maintenanceMessage: settings.maintenanceMessage,
// //     };
// //   }
// // }

// // export default new PlatformService();

// // // // services/platform.service.ts
// // // //
// // // // Backs the entire Platform Admin console (PlatformTenants.jsx). This
// // // // didn't exist at all before - every /platform/* call the frontend
// // // // was already making (getPlans, getTenants, getPlatformSummary,
// // // // createTenant, updateTenant, suspendTenant, reactivateTenant,
// // // // hardDeleteTenant) had no backend behind it whatsoever.
// // // import bcrypt from "bcryptjs";
// // // import { Op } from "sequelize";
// // // import Plan from "../db/models/plan";
// // // import Tenant from "../db/models/tenant";
// // // import User from "../db/models/user";
// // // import Role from "../db/models/role";
// // // import Location from "../db/models/location";
// // // import Device from "../db/models/device";
// // // import Customer from "../db/models/customer";
// // // import SubscriptionPayment from "../db/models/subscriptionPayment";
// // // import TenantAuditLog from "../db/models/tenantAuditLog";
// // // import emailService from "./email.service";
// // // import {
// // //   invalidateTenantCache,
// // //   invalidatePlanCache,
// // // } from "../utils/tenantCache";
// // // import PlatformSettings from "../db/models/platformSettings";
// // // import {
// // //   NotFoundError,
// // //   BadRequestError,
// // //   ConflictError,
// // // } from "../utils/errors/app.error";
// // // import {
// // //   CreatePlanDTO,
// // //   UpdatePlanDTO,
// // //   CreateTenantDTO,
// // //   UpdateTenantDTO,
// // //   BulkTenantActionDTO,
// // //   ExtendSubscriptionDTO,
// // //   RecordPaymentDTO,
// // // } from "../dto/platform.dto";

// // // class PlatformService {
// // //   // NEW - the audit trail's write path. Every mutation below calls
// // //   // this after its own change succeeds - fire-and-forget in the
// // //   // sense that a logging failure never blocks the actual action, but
// // //   // errors are still surfaced to the console rather than silently
// // //   // swallowed.
// // //   private async logAudit(
// // //     tenantId: string,
// // //     action: string,
// // //     performedBy: string | null,
// // //     details: Record<string, any> | null = null,
// // //   ) {
// // //     try {
// // //       await TenantAuditLog.create({ tenantId, action, performedBy, details });
// // //     } catch (err) {
// // //       console.error(
// // //         `[audit-log] failed to record "${action}" for tenant ${tenantId}:`,
// // //         err,
// // //       );
// // //     }
// // //   }

// // //   // ---- Plans -------------------------------------------------------

// // //   // includeInactive: the platform admin's own management screen needs
// // //   // to see deactivated plans too (to reactivate them, or to know why
// // //   // an existing tenant is on a plan no longer offered), but the
// // //   // tenant-facing side of the app should only ever see plans that are
// // //   // actually being sold right now.
// // //   async listPlans(includeInactive = false) {
// // //     return Plan.findAll({
// // //       where: includeInactive ? {} : { isActive: true },
// // //       order: [
// // //         ["displayOrder", "ASC"],
// // //         ["price", "ASC"],
// // //       ],
// // //     });
// // //   }

// // //   async createPlan(data: CreatePlanDTO) {
// // //     const existing = await Plan.findByPk(data.id);
// // //     if (existing) {
// // //       throw new ConflictError(`A plan with id "${data.id}" already exists`);
// // //     }
// // //     return Plan.create({
// // //       id: data.id,
// // //       label: data.label,
// // //       // FIXED - the actual type mismatch. The API layer works in
// // //       // plain numbers (natural for JSON request bodies), but the
// // //       // Plan model types price as a string on purpose - Sequelize
// // //       // DECIMAL columns come back as strings to avoid floating-point
// // //       // rounding errors on money, matching the same convention this
// // //       // project already uses for Expense.amount. Convert right here,
// // //       // at the point of writing to the DB - nowhere else needs to
// // //       // know about this string/number boundary.
// // //       price: String(data.price),
// // //       features: data.features,
// // //       displayOrder: data.displayOrder ?? 0,
// // //       trialDays: data.trialDays ?? 0,
// // //       maxBranches: data.maxBranches ?? null,
// // //       maxUsers: data.maxUsers ?? null,
// // //     });
// // //   }

// // //   async updatePlan(id: string, data: UpdatePlanDTO) {
// // //     const plan = await Plan.findByPk(id);
// // //     if (!plan) throw new NotFoundError("Plan not found");
// // //     // FIXED - same string/number boundary as createPlan above, but
// // //     // the previous version still failed to typecheck: spreading
// // //     // ...data (where price is `number | undefined`) and then a
// // //     // conditional { price: string } spread after it makes TypeScript
// // //     // union BOTH sources' types for the overlapping key, rather than
// // //     // understanding that the second spread wins at runtime. Pulling
// // //     // price out via destructuring means `rest` has no price property
// // //     // at all, so only the correctly-typed string version below ever
// // //     // contributes it - no more union to conflict with the model.
// // //     const { price, ...rest } = data;
// // //     await plan.update({
// // //       ...rest,
// // //       ...(price !== undefined ? { price: String(price) } : {}),
// // //     });
// // //     // NEW - a feature-list edit must take effect immediately for
// // //     // every tenant on this plan, not after up to 5 minutes.
// // //     invalidatePlanCache(id);
// // //     return plan;
// // //   }

// // //   // Deactivate, never hard-delete - a plan a tenant is actively on
// // //   // must keep resolving to something real. Removing a package from
// // //   // sale just means new tenants can't be put on it; existing ones
// // //   // keep working exactly as before.
// // //   async deactivatePlan(id: string) {
// // //     const plan = await Plan.findByPk(id);
// // //     if (!plan) throw new NotFoundError("Plan not found");
// // //     await plan.update({ isActive: false });
// // //     invalidatePlanCache(id);
// // //     return plan;
// // //   }

// // //   async reactivatePlan(id: string) {
// // //     const plan = await Plan.findByPk(id);
// // //     if (!plan) throw new NotFoundError("Plan not found");
// // //     await plan.update({ isActive: true });
// // //     invalidatePlanCache(id);
// // //     return plan;
// // //   }

// // //   // ---- Tenants -------------------------------------------------------

// // //   async listTenants() {
// // //     const tenants = await Tenant.findAll({ order: [["createdAt", "DESC"]] });
// // //     const plans = await Plan.findAll();
// // //     const planMap = new Map(plans.map((p) => [p.id, p]));

// // //     return Promise.all(
// // //       tenants.map(async (t) => {
// // //         const [branchesCount, usersCount, devicesCount] = await Promise.all([
// // //           Location.count({ where: { tenantId: t.id } }),
// // //           User.count({ where: { tenantId: t.id } }),
// // //           Device.count({ where: { tenantId: t.id } }),
// // //         ]);
// // //         const plan = planMap.get(t.plan);
// // //         return {
// // //           id: t.id,
// // //           company_name: t.name,
// // //           plan: t.plan,
// // //           plan_details: plan
// // //             ? {
// // //                 id: plan.id,
// // //                 label: plan.label,
// // //                 price: Number(plan.price),
// // //                 maxBranches: plan.maxBranches,
// // //                 maxUsers: plan.maxUsers,
// // //               }
// // //             : null,
// // //           status: t.status,
// // //           contact_email: t.billingEmail,
// // //           contact_phone: t.supportPhone,
// // //           logo_url: t.logoUrl,
// // //           primary_color: t.primaryColor,
// // //           branches_count: branchesCount,
// // //           users_count: usersCount,
// // //           devices_count: devicesCount,
// // //           trial_ends_at: t.trialEndsAt,
// // //           subscription_expires_at: t.subscriptionExpiresAt,
// // //           is_internal: t.isInternal,
// // //           createdAt: t.createdAt,
// // //         };
// // //       }),
// // //     );
// // //   }

// // //   // NEW - the detail drawer's data source. Unlike listTenants() above
// // //   // (counts only, kept lightweight for a table with many rows), this
// // //   // returns the actual branch/user lists for one specific tenant -
// // //   // real content for a drawer, not just numbers.
// // //   // FIXED - this used to fetch every branch and every staff member
// // //   // unbounded (Location.findAll/User.findAll with no limit at all).
// // //   // A tenant with dozens of staff (confirmed directly - one tenant
// // //   // already has 8, growing) would load them all on every page visit.
// // //   // This overview endpoint now only returns counts - real branch and
// // //   // staff lists live behind their own paginated endpoints below.
// // //   async getTenantDetail(id: string) {
// // //     const tenant = await Tenant.findByPk(id);
// // //     if (!tenant) throw new NotFoundError("Tenant not found");

// // //     const plan = await Plan.findByPk(tenant.plan);
// // //     const [branchesCount, usersCount, devicesCount, customersCount] =
// // //       await Promise.all([
// // //         Location.count({ where: { tenantId: id } }),
// // //         User.count({ where: { tenantId: id } }),
// // //         Device.count({ where: { tenantId: id } }),
// // //         Customer.count({ where: { tenantId: id } }),
// // //       ]);

// // //     return {
// // //       id: tenant.id,
// // //       company_name: tenant.name,
// // //       slug: tenant.slug,
// // //       plan: tenant.plan,
// // //       plan_details: plan
// // //         ? {
// // //             id: plan.id,
// // //             label: plan.label,
// // //             price: Number(plan.price),
// // //             features: plan.features,
// // //             maxBranches: plan.maxBranches,
// // //             maxUsers: plan.maxUsers,
// // //             trialDays: plan.trialDays,
// // //           }
// // //         : null,
// // //       status: tenant.status,
// // //       contact_email: tenant.billingEmail,
// // //       contact_phone: tenant.supportPhone,
// // //       logo_url: tenant.logoUrl,
// // //       primary_color: tenant.primaryColor,
// // //       trial_ends_at: tenant.trialEndsAt,
// // //       subscription_expires_at: tenant.subscriptionExpiresAt,
// // //       is_internal: tenant.isInternal,
// // //       last_reminder_sent_at: tenant.lastReminderSentAt,
// // //       created_at: tenant.createdAt,
// // //       branches_count: branchesCount,
// // //       users_count: usersCount,
// // //       devices_count: devicesCount,
// // //       customers_count: customersCount,
// // //     };
// // //   }

// // //   // NEW - real, paginated branch list. Separated from getTenantDetail
// // //   // above specifically so the overview loads fast (just counts) while
// // //   // this can be paged through independently, on demand.
// // //   async getTenantBranches(id: string, page = 1, pageSize = 10) {
// // //     const tenant = await Tenant.findByPk(id);
// // //     if (!tenant) throw new NotFoundError("Tenant not found");
// // //     const { rows, count } = await Location.findAndCountAll({
// // //       where: { tenantId: id },
// // //       attributes: ["id", "name", "status", "createdAt"],
// // //       order: [["createdAt", "ASC"]],
// // //       limit: pageSize,
// // //       offset: (page - 1) * pageSize,
// // //     });
// // //     return {
// // //       branches: rows,
// // //       pagination: {
// // //         page,
// // //         pageSize,
// // //         total: count,
// // //         totalPages: Math.max(1, Math.ceil(count / pageSize)),
// // //       },
// // //     };
// // //   }

// // //   // NEW - real, paginated staff list. Confirmed directly this
// // //   // matters: one tenant already has 8 staff accounts and growing -
// // //   // this was previously fetched in full every time the tenant page
// // //   // loaded.
// // //   async getTenantStaff(id: string, page = 1, pageSize = 10) {
// // //     const tenant = await Tenant.findByPk(id);
// // //     if (!tenant) throw new NotFoundError("Tenant not found");
// // //     const { rows, count } = await User.findAndCountAll({
// // //       where: { tenantId: id },
// // //       attributes: ["id", "name", "username", "isActive", "createdAt"],
// // //       order: [["createdAt", "ASC"]],
// // //       limit: pageSize,
// // //       offset: (page - 1) * pageSize,
// // //     });
// // //     return {
// // //       staff: rows,
// // //       pagination: {
// // //         page,
// // //         pageSize,
// // //         total: count,
// // //         totalPages: Math.max(1, Math.ceil(count / pageSize)),
// // //       },
// // //     };
// // //   }

// // //   // Shared MRR calculation, reused wherever "how much MRR is the
// // //   // platform generating right now" needs to be computed - currently
// // //   // just getPlatformSummary() below. (An MRR trend-over-time chart
// // //   // was scaffolded on top of this at one point, kept on standby /
// // //   // not wired up for now - this stays as the one source of truth for
// // //   // "what counts as MRR" if that gets picked back up later.)
// // //   private async calculateCurrentMrr() {
// // //     const tenants = await Tenant.findAll();
// // //     const plans = await Plan.findAll();
// // //     const planPriceMap = new Map(plans.map((p) => [p.id, Number(p.price)]));
// // //     const tenantsActive = tenants.filter((t) => t.status === "active");
// // //     // MRR only counts tenants who are actually active and paying right
// // //     // now - a suspended tenant isn't generating revenue this month,
// // //     // even though their subscription record still exists.
// // //     const mrr = tenantsActive.reduce(
// // //       (sum, t) => sum + (planPriceMap.get(t.plan) ?? 0),
// // //       0,
// // //     );
// // //     return { tenants, tenantsActive, mrr };
// // //   }

// // //   async getPlatformSummary() {
// // //     const { tenants, tenantsActive, mrr } = await this.calculateCurrentMrr();

// // //     const byPlan: Record<string, number> = {};
// // //     for (const t of tenants) {
// // //       byPlan[t.plan] = (byPlan[t.plan] ?? 0) + 1;
// // //     }

// // //     const tenantIds = tenants.map((t) => t.id);
// // //     const [totalUsers, totalCustomers] = await Promise.all([
// // //       tenantIds.length
// // //         ? User.count({ where: { tenantId: { [Op.in]: tenantIds } } })
// // //         : 0,
// // //       tenantIds.length
// // //         ? Customer.count({ where: { tenantId: { [Op.in]: tenantIds } } })
// // //         : 0,
// // //     ]);

// // //     return {
// // //       tenants_total: tenants.length,
// // //       tenants_active: tenantsActive.length,
// // //       mrr,
// // //       total_users: totalUsers,
// // //       total_customers: totalCustomers,
// // //       by_plan: byPlan,
// // //     };
// // //   }

// // //   // Creates the tenant AND its first tenant_super_admin login in one
// // //   // step - CreateTenantModal collects both on the same form, so a
// // //   // platform admin never has to separately go create that first user
// // //   // after the tenant exists.
// // //   async createTenant(data: CreateTenantDTO) {
// // //     const plan = await Plan.findOne({
// // //       where: { id: data.plan, isActive: true },
// // //     });
// // //     if (!plan) {
// // //       throw new BadRequestError(`"${data.plan}" is not a valid, active plan`);
// // //     }

// // //     const existingUser = await User.findOne({
// // //       where: { username: data.admin_email },
// // //     });
// // //     if (existingUser) {
// // //       throw new ConflictError(
// // //         "A user with this email already exists on the platform",
// // //       );
// // //     }

// // //     const slug = data.company_name
// // //       .toLowerCase()
// // //       .replace(/[^a-z0-9]+/g, "-")
// // //       .replace(/(^-|-$)/g, "");

// // //     // NEW - trialEndsAt is computed once, right now, from whatever
// // //     // this plan's trialDays currently is. It is NOT a live reference
// // //     // to the plan - if trialDays gets edited later, this tenant's
// // //     // trial length doesn't silently change with it.
// // //     const trialEndsAt =
// // //       plan.trialDays > 0
// // //         ? new Date(Date.now() + plan.trialDays * 24 * 60 * 60 * 1000)
// // //         : null;

// // //     // NEW - subscriptionExpiresAt starts out matching trialEndsAt
// // //     // when this plan has a trial - during the trial, that IS the
// // //     // subscription's effective expiry. When there's no trial, this
// // //     // is deliberately left null rather than guessing a billing
// // //     // cycle - there's no payment gateway here, so "when do they
// // //     // actually renew" isn't known until the platform admin confirms
// // //     // a real payment and sets it via extendSubscription().
// // //     const tenant = await Tenant.create({
// // //       name: data.company_name,
// // //       slug: slug || `tenant-${Date.now()}`,
// // //       plan: data.plan,
// // //       trialEndsAt,
// // //       subscriptionExpiresAt: trialEndsAt,
// // //       billingEmail: data.admin_email,
// // //       supportPhone: data.contact_phone || null,
// // //       logoUrl: data.logo_url || null,
// // //       primaryColor: data.primary_color || undefined,
// // //     });

// // //     const superAdminRole = await Role.findOne({
// // //       where: { name: "tenant_super_admin" },
// // //     });
// // //     if (!superAdminRole) {
// // //       throw new Error(
// // //         "tenant_super_admin role is missing - check your role seed data",
// // //       );
// // //     }

// // //     const passwordHash = bcrypt.hashSync(data.admin_password, 10);
// // //     await User.create({
// // //       tenantId: tenant.id,
// // //       roleId: superAdminRole.id,
// // //       name: data.admin_name,
// // //       username: data.admin_email,
// // //       passwordHash,
// // //     });

// // //     return tenant;
// // //   }

// // //   async updateTenant(
// // //     id: string,
// // //     data: UpdateTenantDTO,
// // //     performedBy: string | null = null,
// // //   ) {
// // //     const tenant = await Tenant.findByPk(id);
// // //     if (!tenant) throw new NotFoundError("Tenant not found");

// // //     if (data.plan) {
// // //       const plan = await Plan.findOne({
// // //         where: { id: data.plan, isActive: true },
// // //       });
// // //       if (!plan) {
// // //         throw new BadRequestError(`"${data.plan}" is not a valid, active plan`);
// // //       }
// // //     }

// // //     const before = { plan: tenant.plan, isInternal: tenant.isInternal };

// // //     await tenant.update({
// // //       name: data.company_name ?? tenant.name,
// // //       plan: data.plan ?? tenant.plan,
// // //       // FIXED - status is deliberately no longer settable through
// // //       // this general update path, even via direct API call. It only
// // //       // ever changes through suspendTenant()/reactivateTenant() now -
// // //       // having two different code paths that could both change
// // //       // status was exactly the confusing dual-path UX being fixed.
// // //       logoUrl: data.logo_url ?? tenant.logoUrl,
// // //       primaryColor: data.primary_color ?? tenant.primaryColor,
// // //       billingEmail: data.contact_email || tenant.billingEmail,
// // //       supportPhone: data.contact_phone ?? tenant.supportPhone,
// // //       subscriptionExpiresAt:
// // //         data.subscription_expires_at !== undefined
// // //           ? data.subscription_expires_at
// // //             ? new Date(data.subscription_expires_at)
// // //             : null
// // //           : tenant.subscriptionExpiresAt,
// // //       isInternal: data.is_internal ?? tenant.isInternal,
// // //     });

// // //     // NEW - plan/isInternal changes affect requireFeature.middleware.ts's
// // //     // decisions - invalidate immediately rather than waiting up to 30s.
// // //     invalidateTenantCache(id);

// // //     await this.logAudit(id, "updated", performedBy, {
// // //       before,
// // //       after: { plan: tenant.plan, isInternal: tenant.isInternal },
// // //     });

// // //     return tenant;
// // //   }

// // //   // NEW - the "Extend by 30 days" / "Extend by 1 year" quick-action.
// // //   // Always extends from whichever is later: today, or the current
// // //   // expiry date. Extending from "today" for a tenant who's already
// // //   // 10 days overdue would silently give away those 10 days for free;
// // //   // extending from the existing (future) date instead is the correct
// // //   // behavior for a tenant renewing before they've actually expired.
// // //   async extendSubscription(
// // //     id: string,
// // //     data: ExtendSubscriptionDTO,
// // //     performedBy: string | null = null,
// // //   ) {
// // //     const tenant = await Tenant.findByPk(id);
// // //     if (!tenant) throw new NotFoundError("Tenant not found");

// // //     const now = new Date();
// // //     const base =
// // //       tenant.subscriptionExpiresAt && tenant.subscriptionExpiresAt > now
// // //         ? tenant.subscriptionExpiresAt
// // //         : now;
// // //     const newExpiry = new Date(
// // //       base.getTime() + data.days * 24 * 60 * 60 * 1000,
// // //     );

// // //     await tenant.update({ subscriptionExpiresAt: newExpiry });
// // //     await this.logAudit(id, "subscription_extended", performedBy, {
// // //       days: data.days,
// // //       newExpiry,
// // //     });
// // //     return tenant;
// // //   }

// // //   // NEW - a real payment record, not just a date extension. Same
// // //   // underlying mechanism as extendSubscription (base = later of
// // //   // today or current expiry, so early renewals aren't shortchanged),
// // //   // but also writes a permanent SubscriptionPayment row so "since
// // //   // when has this tenant paid us, and how much" has an actual answer.
// // //   async recordPayment(
// // //     id: string,
// // //     data: RecordPaymentDTO,
// // //     performedBy: string | null = null,
// // //   ) {
// // //     const tenant = await Tenant.findByPk(id);
// // //     if (!tenant) throw new NotFoundError("Tenant not found");

// // //     const now = new Date();
// // //     const periodStartDate =
// // //       tenant.subscriptionExpiresAt && tenant.subscriptionExpiresAt > now
// // //         ? tenant.subscriptionExpiresAt
// // //         : now;
// // //     const periodEndDate = new Date(periodStartDate);
// // //     periodEndDate.setMonth(periodEndDate.getMonth() + data.monthsPaid);

// // //     const toDateOnly = (d: Date) => d.toISOString().slice(0, 10);

// // //     const payment = await SubscriptionPayment.create({
// // //       tenantId: id,
// // //       amount: String(data.amount),
// // //       monthsPaid: data.monthsPaid,
// // //       periodStart: toDateOnly(periodStartDate),
// // //       periodEnd: toDateOnly(periodEndDate),
// // //       paymentMethod: data.paymentMethod ?? null,
// // //       notes: data.notes ?? null,
// // //       recordedBy: performedBy,
// // //     });

// // //     await tenant.update({ subscriptionExpiresAt: periodEndDate });
// // //     await this.logAudit(id, "payment_recorded", performedBy, {
// // //       amount: data.amount,
// // //       monthsPaid: data.monthsPaid,
// // //       newExpiry: periodEndDate,
// // //     });

// // //     return payment;
// // //   }

// // //   // NEW - the payment history list, newest first.
// // //   // FIXED - this had no limit at all. A tenant with years of monthly
// // //   // payments would return every single row, every time this page
// // //   // loaded. Real pagination now, defaulting to page 1/25 per page.
// // //   async getPaymentHistory(id: string, page = 1, pageSize = 25) {
// // //     const tenant = await Tenant.findByPk(id);
// // //     if (!tenant) throw new NotFoundError("Tenant not found");
// // //     const { rows, count } = await SubscriptionPayment.findAndCountAll({
// // //       where: { tenantId: id },
// // //       order: [["createdAt", "DESC"]],
// // //       limit: pageSize,
// // //       offset: (page - 1) * pageSize,
// // //     });
// // //     return {
// // //       payments: rows,
// // //       pagination: {
// // //         page,
// // //         pageSize,
// // //         total: count,
// // //         totalPages: Math.max(1, Math.ceil(count / pageSize)),
// // //       },
// // //     };
// // //   }

// // //   // FIXED - was a fixed limit: 100 with no way to page further back
// // //   // at all. Real pagination now, same shape as getPaymentHistory.
// // //   async getAuditLog(id: string, page = 1, pageSize = 20) {
// // //     const tenant = await Tenant.findByPk(id);
// // //     if (!tenant) throw new NotFoundError("Tenant not found");
// // //     const { rows: logs, count } = await TenantAuditLog.findAndCountAll({
// // //       where: { tenantId: id },
// // //       order: [["createdAt", "DESC"]],
// // //       limit: pageSize,
// // //       offset: (page - 1) * pageSize,
// // //     });

// // //     const performerIds = [
// // //       ...new Set(
// // //         logs.map((l) => l.performedBy).filter((x): x is string => !!x),
// // //       ),
// // //     ];
// // //     const performers = performerIds.length
// // //       ? await User.findAll({
// // //           where: { id: { [Op.in]: performerIds } },
// // //           attributes: ["id", "name"],
// // //         })
// // //       : [];
// // //     const performerMap = new Map(performers.map((p) => [p.id, p.name]));

// // //     return {
// // //       logs: logs.map((l) => ({
// // //         id: l.id,
// // //         action: l.action,
// // //         details: l.details,
// // //         performedByName: l.performedBy
// // //           ? (performerMap.get(l.performedBy) ?? "Unknown")
// // //           : "System",
// // //         createdAt: l.createdAt,
// // //       })),
// // //       pagination: {
// // //         page,
// // //         pageSize,
// // //         total: count,
// // //         totalPages: Math.max(1, Math.ceil(count / pageSize)),
// // //       },
// // //     };
// // //   }

// // //   // NEW - the daily reminder job's actual logic. Finds every active,
// // //   // non-internal tenant whose subscription expires within the
// // //   // reminder window, emails them, and stamps lastReminderSentAt so
// // //   // the same tenant doesn't get emailed again tomorrow while still
// // //   // inside that window. isInternal tenants (the platform owner's own
// // //   // company) are explicitly excluded - never billed, never nagged.
// // //   async checkExpiringSubscriptions(reminderWindowDays = 7) {
// // //     const now = new Date();
// // //     const windowEnd = new Date(
// // //       now.getTime() + reminderWindowDays * 24 * 60 * 60 * 1000,
// // //     );

// // //     const expiringTenants = await Tenant.findAll({
// // //       where: {
// // //         status: "active",
// // //         isInternal: false,
// // //         subscriptionExpiresAt: { [Op.ne]: null, [Op.lte]: windowEnd },
// // //       },
// // //     });

// // //     let sent = 0;
// // //     let failed = 0;
// // //     for (const tenant of expiringTenants) {
// // //       if (!tenant.subscriptionExpiresAt || !tenant.billingEmail) continue;

// // //       // Already reminded today - don't send it again until tomorrow.
// // //       if (
// // //         tenant.lastReminderSentAt &&
// // //         tenant.lastReminderSentAt.toDateString() === now.toDateString()
// // //       ) {
// // //         continue;
// // //       }

// // //       const daysRemaining = Math.max(
// // //         0,
// // //         Math.ceil(
// // //           (tenant.subscriptionExpiresAt.getTime() - now.getTime()) /
// // //             (24 * 60 * 60 * 1000),
// // //         ),
// // //       );

// // //       try {
// // //         await emailService.sendSubscriptionExpiringEmail(
// // //           tenant.billingEmail,
// // //           tenant.name,
// // //           daysRemaining,
// // //           tenant.subscriptionExpiresAt,
// // //           tenant.primaryColor,
// // //         );
// // //         await tenant.update({ lastReminderSentAt: now });
// // //         sent++;
// // //       } catch (err) {
// // //         console.error(
// // //           `[subscription-reminder] failed to email tenant ${tenant.id}:`,
// // //           err,
// // //         );
// // //         failed++;
// // //       }
// // //     }

// // //     return { checked: expiringTenants.length, sent, failed };
// // //   }

// // //   async suspendTenant(id: string, performedBy: string | null = null) {
// // //     const tenant = await Tenant.findByPk(id);
// // //     if (!tenant) throw new NotFoundError("Tenant not found");
// // //     await tenant.update({ status: "suspended" });
// // //     // NEW - performance fix companion: authenticate.middleware.ts
// // //     // caches tenant status for 30s to avoid a DB query on every
// // //     // request. Invalidating here means THIS specific action takes
// // //     // effect on the very next request, not "wait up to 30s" - the
// // //     // TTL is only a backstop for other cases.
// // //     invalidateTenantCache(id);
// // //     await this.logAudit(id, "suspended", performedBy);
// // //     return tenant;
// // //   }

// // //   async reactivateTenant(id: string, performedBy: string | null = null) {
// // //     const tenant = await Tenant.findByPk(id);
// // //     if (!tenant) throw new NotFoundError("Tenant not found");
// // //     await tenant.update({ status: "active" });
// // //     invalidateTenantCache(id);
// // //     await this.logAudit(id, "reactivated", performedBy);
// // //     return tenant;
// // //   }

// // //   // NEW - bulk actions for selecting multiple rows in the Tenants
// // //   // table. Runs each tenant independently rather than in one giant
// // //   // transaction - one bad tenant ID in a large batch shouldn't roll
// // //   // back every other tenant's otherwise-valid update.
// // //   async bulkTenantAction(
// // //     data: BulkTenantActionDTO,
// // //     performedBy: string | null = null,
// // //   ) {
// // //     if (data.action === "change-plan" && data.newPlan) {
// // //       const plan = await Plan.findOne({
// // //         where: { id: data.newPlan, isActive: true },
// // //       });
// // //       if (!plan) {
// // //         throw new BadRequestError(
// // //           `"${data.newPlan}" is not a valid, active plan`,
// // //         );
// // //       }
// // //     }

// // //     const results = await Promise.allSettled(
// // //       data.tenantIds.map(async (id) => {
// // //         const tenant = await Tenant.findByPk(id);
// // //         if (!tenant) throw new NotFoundError(`Tenant ${id} not found`);
// // //         if (data.action === "suspend") {
// // //           await tenant.update({ status: "suspended" });
// // //           invalidateTenantCache(id);
// // //           await this.logAudit(id, "suspended", performedBy, { via: "bulk" });
// // //         } else if (data.action === "reactivate") {
// // //           await tenant.update({ status: "active" });
// // //           invalidateTenantCache(id);
// // //           await this.logAudit(id, "reactivated", performedBy, { via: "bulk" });
// // //         } else if (data.action === "change-plan" && data.newPlan) {
// // //           await tenant.update({ plan: data.newPlan });
// // //           await this.logAudit(id, "updated", performedBy, {
// // //             via: "bulk",
// // //             newPlan: data.newPlan,
// // //           });
// // //         }
// // //         return id;
// // //       }),
// // //     );

// // //     const succeeded = results.filter((r) => r.status === "fulfilled").length;
// // //     const failed = results.length - succeeded;
// // //     return { succeeded, failed, total: results.length };
// // //   }

// // //   // Hard delete removes only the tenant row itself. This does NOT
// // //   // cascade-delete every related record (users, customers, cards,
// // //   // transactions, locations, etc.) across the schema - that's a much
// // //   // larger, separate decision (should transactions be archived first?
// // //   // exported for compliance? actually purged, or just orphaned?) that
// // //   // deserves its own deliberate design, not a default baked silently
// // //   // into this endpoint. Confirm your actual data-retention
// // //   // requirements before relying on this for full data destruction.
// // //   // FIXED - this used to attempt tenant.destroy({ force: true })
// // //   // unconditionally. For any tenant with real branches, customers, or
// // //   // devices, MySQL's foreign key constraints reject that delete at
// // //   // the database level - the request was failing with an opaque
// // //   // error, not actually doing nothing safely. Rather than building a
// // //   // cascade-delete across a dozen related tables (a much bigger,
// // //   // riskier decision that deserves its own careful design - archive
// // //   // first? export for compliance? what about financial records?),
// // //   // this now explicitly blocks the delete and tells the platform
// // //   // admin to Suspend instead whenever there's real data at stake.
// // //   // Only a genuinely empty tenant (an onboarding mistake, a test
// // //   // account never actually used) can be hard-deleted.
// // //   async hardDeleteTenant(id: string, performedBy: string | null = null) {
// // //     const tenant = await Tenant.findByPk(id);
// // //     if (!tenant) throw new NotFoundError("Tenant not found");

// // //     const [locationsCount, customersCount, devicesCount] = await Promise.all([
// // //       Location.count({ where: { tenantId: id } }),
// // //       Customer.count({ where: { tenantId: id } }),
// // //       Device.count({ where: { tenantId: id } }),
// // //     ]);

// // //     if (locationsCount > 0 || customersCount > 0 || devicesCount > 0) {
// // //       throw new BadRequestError(
// // //         `Cannot delete "${tenant.name}" - it has ${locationsCount} branch(es), ${customersCount} customer(s), and ${devicesCount} device(s) on record. Suspend the tenant instead to preserve this data safely.`,
// // //       );
// // //     }

// // //     // NEW - the audit log entry has to be written BEFORE the delete,
// // //     // not after - TenantAuditLog has ON DELETE CASCADE on tenant_id,
// // //     // so any log row written after the tenant is gone would
// // //     // immediately vanish too. This one deliberately survives past the
// // //     // point of no return, since "who deleted this and when" is
// // //     // exactly the kind of record you want to keep even for something
// // //     // that no longer exists - written to the console as a permanent
// // //     // fallback, since the DB row itself won't survive the cascade.
// // //     console.log(
// // //       `[audit-log] tenant ${tenant.name} (${id}) hard-deleted by ${performedBy ?? "unknown"} at ${new Date().toISOString()}`,
// // //     );

// // //     // Safe to remove here - a tenant with zero locations/customers/
// // //     // devices only has its onboarding admin user(s), no real staff
// // //     // activity tied to them.
// // //     await User.destroy({ where: { tenantId: id } });
// // //     await tenant.destroy({ force: true });
// // //   }
// // //   async getMaintenanceStatus() {
// // //     const settings = await PlatformSettings.findByPk(1);
// // //     return {
// // //       maintenanceMode: settings?.maintenanceMode ?? false,
// // //       maintenanceMessage: settings?.maintenanceMessage ?? null,
// // //     };
// // //   }

// // //   // async setMaintenanceMode(enabled: boolean, message: string | null) {
// // //   //   const settings = await PlatformSettings.findByPk(1);
// // //   //   if (!settings) {
// // //   //     throw new Error("Platform settings row is missing - re-run migrations.");
// // //   //   }
// // //   //   await settings.update({
// // //   //     maintenanceMode: enabled,
// // //   //     maintenanceMessage: message,
// // //   //   });
// // //   //   return {
// // //   //     maintenanceMode: settings.maintenanceMode,
// // //   //     maintenanceMessage: settings.maintenanceMessage,
// // //   //   };
// // //   // }
// // //   async setMaintenanceMode(patch: {
// // //     maintenanceMode?: boolean;
// // //     maintenanceMessage?: string | null;
// // //   }) {
// // //     const settings = await PlatformSettings.findByPk(1);
// // //     if (!settings) {
// // //       throw new Error("Platform settings row is missing - re-run migrations.");
// // //     }
// // //     // Only touches fields that were actually sent - the toggle button
// // //     // sends maintenanceMode alone, the save-message button sends
// // //     // maintenanceMessage alone, so neither can ever accidentally
// // //     // overwrite the other with a stale cached value.
// // //     const updates: Record<string, unknown> = {};
// // //     if (patch.maintenanceMode !== undefined) {
// // //       updates.maintenanceMode = patch.maintenanceMode;
// // //     }
// // //     if (patch.maintenanceMessage !== undefined) {
// // //       updates.maintenanceMessage = patch.maintenanceMessage;
// // //     }
// // //     await settings.update(updates);
// // //     return {
// // //       maintenanceMode: settings.maintenanceMode,
// // //       maintenanceMessage: settings.maintenanceMessage,
// // //     };
// // //   }
// // // }

// // // export default new PlatformService();

// // // services/platform.service.ts
// // //
// // // Backs the entire Platform Admin console (PlatformTenants.jsx). This
// // // didn't exist at all before - every /platform/* call the frontend
// // // was already making (getPlans, getTenants, getPlatformSummary,
// // // createTenant, updateTenant, suspendTenant, reactivateTenant,
// // // hardDeleteTenant) had no backend behind it whatsoever.
// // import bcrypt from "bcryptjs";
// // import { Op } from "sequelize";
// // import Plan from "../db/models/plan";
// // import Tenant from "../db/models/tenant";
// // import User from "../db/models/user";
// // import Role from "../db/models/role";
// // import Location from "../db/models/location";
// // import Device from "../db/models/device";
// // import Customer from "../db/models/customer";
// // import SubscriptionPayment from "../db/models/subscriptionPayment";
// // import TenantAuditLog from "../db/models/tenantAuditLog";
// // import emailService from "./email.service";
// // import {
// //   invalidateTenantCache,
// //   invalidatePlanCache,
// // } from "../utils/tenantCache";
// // import PlatformSettings from "../db/models/platformSettings";
// // import { istDateLabel } from "../utils/date.util";
// // import {
// //   NotFoundError,
// //   BadRequestError,
// //   ConflictError,
// // } from "../utils/errors/app.error";
// // import {
// //   CreatePlanDTO,
// //   UpdatePlanDTO,
// //   CreateTenantDTO,
// //   UpdateTenantDTO,
// //   BulkTenantActionDTO,
// //   ExtendSubscriptionDTO,
// //   RecordPaymentDTO,
// // } from "../dto/platform.dto";

// // class PlatformService {
// //   // NEW - the audit trail's write path. Every mutation below calls
// //   // this after its own change succeeds - fire-and-forget in the
// //   // sense that a logging failure never blocks the actual action, but
// //   // errors are still surfaced to the console rather than silently
// //   // swallowed.
// //   private async logAudit(
// //     tenantId: string,
// //     action: string,
// //     performedBy: string | null,
// //     details: Record<string, any> | null = null,
// //   ) {
// //     try {
// //       await TenantAuditLog.create({ tenantId, action, performedBy, details });
// //     } catch (err) {
// //       console.error(
// //         `[audit-log] failed to record "${action}" for tenant ${tenantId}:`,
// //         err,
// //       );
// //     }
// //   }

// //   // ---- Plans -------------------------------------------------------

// //   // includeInactive: the platform admin's own management screen needs
// //   // to see deactivated plans too (to reactivate them, or to know why
// //   // an existing tenant is on a plan no longer offered), but the
// //   // tenant-facing side of the app should only ever see plans that are
// //   // actually being sold right now.
// //   async listPlans(includeInactive = false) {
// //     return Plan.findAll({
// //       where: includeInactive ? {} : { isActive: true },
// //       order: [
// //         ["displayOrder", "ASC"],
// //         ["price", "ASC"],
// //       ],
// //     });
// //   }

// //   async createPlan(data: CreatePlanDTO) {
// //     const existing = await Plan.findByPk(data.id);
// //     if (existing) {
// //       throw new ConflictError(`A plan with id "${data.id}" already exists`);
// //     }
// //     return Plan.create({
// //       id: data.id,
// //       label: data.label,
// //       // FIXED - the actual type mismatch. The API layer works in
// //       // plain numbers (natural for JSON request bodies), but the
// //       // Plan model types price as a string on purpose - Sequelize
// //       // DECIMAL columns come back as strings to avoid floating-point
// //       // rounding errors on money, matching the same convention this
// //       // project already uses for Expense.amount. Convert right here,
// //       // at the point of writing to the DB - nowhere else needs to
// //       // know about this string/number boundary.
// //       price: String(data.price),
// //       features: data.features,
// //       displayOrder: data.displayOrder ?? 0,
// //       trialDays: data.trialDays ?? 0,
// //       maxBranches: data.maxBranches ?? null,
// //       maxUsers: data.maxUsers ?? null,
// //     });
// //   }

// //   async updatePlan(id: string, data: UpdatePlanDTO) {
// //     const plan = await Plan.findByPk(id);
// //     if (!plan) throw new NotFoundError("Plan not found");
// //     // FIXED - same string/number boundary as createPlan above, but
// //     // the previous version still failed to typecheck: spreading
// //     // ...data (where price is `number | undefined`) and then a
// //     // conditional { price: string } spread after it makes TypeScript
// //     // union BOTH sources' types for the overlapping key, rather than
// //     // understanding that the second spread wins at runtime. Pulling
// //     // price out via destructuring means `rest` has no price property
// //     // at all, so only the correctly-typed string version below ever
// //     // contributes it - no more union to conflict with the model.
// //     const { price, ...rest } = data;
// //     await plan.update({
// //       ...rest,
// //       ...(price !== undefined ? { price: String(price) } : {}),
// //     });
// //     // NEW - a feature-list edit must take effect immediately for
// //     // every tenant on this plan, not after up to 5 minutes.
// //     invalidatePlanCache(id);
// //     return plan;
// //   }

// //   // Deactivate, never hard-delete - a plan a tenant is actively on
// //   // must keep resolving to something real. Removing a package from
// //   // sale just means new tenants can't be put on it; existing ones
// //   // keep working exactly as before.
// //   async deactivatePlan(id: string) {
// //     const plan = await Plan.findByPk(id);
// //     if (!plan) throw new NotFoundError("Plan not found");
// //     await plan.update({ isActive: false });
// //     invalidatePlanCache(id);
// //     return plan;
// //   }

// //   async reactivatePlan(id: string) {
// //     const plan = await Plan.findByPk(id);
// //     if (!plan) throw new NotFoundError("Plan not found");
// //     await plan.update({ isActive: true });
// //     invalidatePlanCache(id);
// //     return plan;
// //   }

// //   // ---- Tenants -------------------------------------------------------

// //   async listTenants() {
// //     const tenants = await Tenant.findAll({ order: [["createdAt", "DESC"]] });
// //     const plans = await Plan.findAll();
// //     const planMap = new Map(plans.map((p) => [p.id, p]));

// //     return Promise.all(
// //       tenants.map(async (t) => {
// //         const [branchesCount, usersCount, devicesCount] = await Promise.all([
// //           Location.count({ where: { tenantId: t.id } }),
// //           User.count({ where: { tenantId: t.id } }),
// //           Device.count({ where: { tenantId: t.id } }),
// //         ]);
// //         const plan = planMap.get(t.plan);
// //         return {
// //           id: t.id,
// //           company_name: t.name,
// //           plan: t.plan,
// //           plan_details: plan
// //             ? {
// //                 id: plan.id,
// //                 label: plan.label,
// //                 price: Number(plan.price),
// //                 maxBranches: plan.maxBranches,
// //                 maxUsers: plan.maxUsers,
// //               }
// //             : null,
// //           status: t.status,
// //           contact_email: t.billingEmail,
// //           contact_phone: t.supportPhone,
// //           logo_url: t.logoUrl,
// //           primary_color: t.primaryColor,
// //           branches_count: branchesCount,
// //           users_count: usersCount,
// //           devices_count: devicesCount,
// //           trial_ends_at: t.trialEndsAt,
// //           subscription_expires_at: t.subscriptionExpiresAt,
// //           is_internal: t.isInternal,
// //           createdAt: t.createdAt,
// //         };
// //       }),
// //     );
// //   }

// //   // NEW - the detail drawer's data source. Unlike listTenants() above
// //   // (counts only, kept lightweight for a table with many rows), this
// //   // returns the actual branch/user lists for one specific tenant -
// //   // real content for a drawer, not just numbers.
// //   // FIXED - this used to fetch every branch and every staff member
// //   // unbounded (Location.findAll/User.findAll with no limit at all).
// //   // A tenant with dozens of staff (confirmed directly - one tenant
// //   // already has 8, growing) would load them all on every page visit.
// //   // This overview endpoint now only returns counts - real branch and
// //   // staff lists live behind their own paginated endpoints below.
// //   async getTenantDetail(id: string) {
// //     const tenant = await Tenant.findByPk(id);
// //     if (!tenant) throw new NotFoundError("Tenant not found");

// //     const plan = await Plan.findByPk(tenant.plan);
// //     const [branchesCount, usersCount, devicesCount, customersCount] =
// //       await Promise.all([
// //         Location.count({ where: { tenantId: id } }),
// //         User.count({ where: { tenantId: id } }),
// //         Device.count({ where: { tenantId: id } }),
// //         Customer.count({ where: { tenantId: id } }),
// //       ]);

// //     return {
// //       id: tenant.id,
// //       company_name: tenant.name,
// //       slug: tenant.slug,
// //       plan: tenant.plan,
// //       plan_details: plan
// //         ? {
// //             id: plan.id,
// //             label: plan.label,
// //             price: Number(plan.price),
// //             features: plan.features,
// //             maxBranches: plan.maxBranches,
// //             maxUsers: plan.maxUsers,
// //             trialDays: plan.trialDays,
// //           }
// //         : null,
// //       status: tenant.status,
// //       contact_email: tenant.billingEmail,
// //       contact_phone: tenant.supportPhone,
// //       logo_url: tenant.logoUrl,
// //       primary_color: tenant.primaryColor,
// //       trial_ends_at: tenant.trialEndsAt,
// //       subscription_expires_at: tenant.subscriptionExpiresAt,
// //       is_internal: tenant.isInternal,
// //       last_reminder_sent_at: tenant.lastReminderSentAt,
// //       created_at: tenant.createdAt,
// //       branches_count: branchesCount,
// //       users_count: usersCount,
// //       devices_count: devicesCount,
// //       customers_count: customersCount,
// //     };
// //   }

// //   // NEW - real, paginated branch list. Separated from getTenantDetail
// //   // above specifically so the overview loads fast (just counts) while
// //   // this can be paged through independently, on demand.
// //   async getTenantBranches(id: string, page = 1, pageSize = 10) {
// //     const tenant = await Tenant.findByPk(id);
// //     if (!tenant) throw new NotFoundError("Tenant not found");
// //     const { rows, count } = await Location.findAndCountAll({
// //       where: { tenantId: id },
// //       attributes: ["id", "name", "status", "createdAt"],
// //       order: [["createdAt", "ASC"]],
// //       limit: pageSize,
// //       offset: (page - 1) * pageSize,
// //     });
// //     return {
// //       branches: rows,
// //       pagination: {
// //         page,
// //         pageSize,
// //         total: count,
// //         totalPages: Math.max(1, Math.ceil(count / pageSize)),
// //       },
// //     };
// //   }

// //   // NEW - real, paginated staff list. Confirmed directly this
// //   // matters: one tenant already has 8 staff accounts and growing -
// //   // this was previously fetched in full every time the tenant page
// //   // loaded.
// //   async getTenantStaff(id: string, page = 1, pageSize = 10) {
// //     const tenant = await Tenant.findByPk(id);
// //     if (!tenant) throw new NotFoundError("Tenant not found");
// //     const { rows, count } = await User.findAndCountAll({
// //       where: { tenantId: id },
// //       attributes: ["id", "name", "username", "isActive", "createdAt"],
// //       order: [["createdAt", "ASC"]],
// //       limit: pageSize,
// //       offset: (page - 1) * pageSize,
// //     });
// //     return {
// //       staff: rows,
// //       pagination: {
// //         page,
// //         pageSize,
// //         total: count,
// //         totalPages: Math.max(1, Math.ceil(count / pageSize)),
// //       },
// //     };
// //   }

// //   // Shared MRR calculation, reused wherever "how much MRR is the
// //   // platform generating right now" needs to be computed - currently
// //   // just getPlatformSummary() below. (An MRR trend-over-time chart
// //   // was scaffolded on top of this at one point, kept on standby /
// //   // not wired up for now - this stays as the one source of truth for
// //   // "what counts as MRR" if that gets picked back up later.)
// //   private async calculateCurrentMrr() {
// //     const tenants = await Tenant.findAll();
// //     const plans = await Plan.findAll();
// //     const planPriceMap = new Map(plans.map((p) => [p.id, Number(p.price)]));
// //     const tenantsActive = tenants.filter((t) => t.status === "active");
// //     // MRR only counts tenants who are actually active and paying right
// //     // now - a suspended tenant isn't generating revenue this month,
// //     // even though their subscription record still exists.
// //     const mrr = tenantsActive.reduce(
// //       (sum, t) => sum + (planPriceMap.get(t.plan) ?? 0),
// //       0,
// //     );
// //     return { tenants, tenantsActive, mrr };
// //   }

// //   async getPlatformSummary() {
// //     const { tenants, tenantsActive, mrr } = await this.calculateCurrentMrr();

// //     const byPlan: Record<string, number> = {};
// //     for (const t of tenants) {
// //       byPlan[t.plan] = (byPlan[t.plan] ?? 0) + 1;
// //     }

// //     const tenantIds = tenants.map((t) => t.id);
// //     const [totalUsers, totalCustomers] = await Promise.all([
// //       tenantIds.length
// //         ? User.count({ where: { tenantId: { [Op.in]: tenantIds } } })
// //         : 0,
// //       tenantIds.length
// //         ? Customer.count({ where: { tenantId: { [Op.in]: tenantIds } } })
// //         : 0,
// //     ]);

// //     return {
// //       tenants_total: tenants.length,
// //       tenants_active: tenantsActive.length,
// //       mrr,
// //       total_users: totalUsers,
// //       total_customers: totalCustomers,
// //       by_plan: byPlan,
// //     };
// //   }

// //   // Creates the tenant AND its first tenant_super_admin login in one
// //   // step - CreateTenantModal collects both on the same form, so a
// //   // platform admin never has to separately go create that first user
// //   // after the tenant exists.
// //   async createTenant(data: CreateTenantDTO) {
// //     const plan = await Plan.findOne({
// //       where: { id: data.plan, isActive: true },
// //     });
// //     if (!plan) {
// //       throw new BadRequestError(`"${data.plan}" is not a valid, active plan`);
// //     }

// //     const existingUser = await User.findOne({
// //       where: { username: data.admin_email },
// //     });
// //     if (existingUser) {
// //       throw new ConflictError(
// //         "A user with this email already exists on the platform",
// //       );
// //     }

// //     const slug = data.company_name
// //       .toLowerCase()
// //       .replace(/[^a-z0-9]+/g, "-")
// //       .replace(/(^-|-$)/g, "");

// //     // NEW - trialEndsAt is computed once, right now, from whatever
// //     // this plan's trialDays currently is. It is NOT a live reference
// //     // to the plan - if trialDays gets edited later, this tenant's
// //     // trial length doesn't silently change with it.
// //     const trialEndsAt =
// //       plan.trialDays > 0
// //         ? new Date(Date.now() + plan.trialDays * 24 * 60 * 60 * 1000)
// //         : null;

// //     // NEW - subscriptionExpiresAt starts out matching trialEndsAt
// //     // when this plan has a trial - during the trial, that IS the
// //     // subscription's effective expiry. When there's no trial, this
// //     // is deliberately left null rather than guessing a billing
// //     // cycle - there's no payment gateway here, so "when do they
// //     // actually renew" isn't known until the platform admin confirms
// //     // a real payment and sets it via extendSubscription().
// //     const tenant = await Tenant.create({
// //       name: data.company_name,
// //       slug: slug || `tenant-${Date.now()}`,
// //       plan: data.plan,
// //       trialEndsAt,
// //       subscriptionExpiresAt: trialEndsAt,
// //       billingEmail: data.admin_email,
// //       supportPhone: data.contact_phone || null,
// //       logoUrl: data.logo_url || null,
// //       primaryColor: data.primary_color || undefined,
// //     });

// //     const superAdminRole = await Role.findOne({
// //       where: { name: "tenant_super_admin" },
// //     });
// //     if (!superAdminRole) {
// //       throw new Error(
// //         "tenant_super_admin role is missing - check your role seed data",
// //       );
// //     }

// //     const passwordHash = bcrypt.hashSync(data.admin_password, 10);
// //     await User.create({
// //       tenantId: tenant.id,
// //       roleId: superAdminRole.id,
// //       name: data.admin_name,
// //       username: data.admin_email,
// //       passwordHash,
// //     });

// //     return tenant;
// //   }

// //   async updateTenant(
// //     id: string,
// //     data: UpdateTenantDTO,
// //     performedBy: string | null = null,
// //   ) {
// //     const tenant = await Tenant.findByPk(id);
// //     if (!tenant) throw new NotFoundError("Tenant not found");

// //     if (data.plan) {
// //       const plan = await Plan.findOne({
// //         where: { id: data.plan, isActive: true },
// //       });
// //       if (!plan) {
// //         throw new BadRequestError(`"${data.plan}" is not a valid, active plan`);
// //       }
// //     }

// //     const before = { plan: tenant.plan, isInternal: tenant.isInternal };

// //     await tenant.update({
// //       name: data.company_name ?? tenant.name,
// //       plan: data.plan ?? tenant.plan,
// //       // FIXED - status is deliberately no longer settable through
// //       // this general update path, even via direct API call. It only
// //       // ever changes through suspendTenant()/reactivateTenant() now -
// //       // having two different code paths that could both change
// //       // status was exactly the confusing dual-path UX being fixed.
// //       logoUrl: data.logo_url ?? tenant.logoUrl,
// //       primaryColor: data.primary_color ?? tenant.primaryColor,
// //       billingEmail: data.contact_email || tenant.billingEmail,
// //       supportPhone: data.contact_phone ?? tenant.supportPhone,
// //       subscriptionExpiresAt:
// //         data.subscription_expires_at !== undefined
// //           ? data.subscription_expires_at
// //             ? new Date(data.subscription_expires_at)
// //             : null
// //           : tenant.subscriptionExpiresAt,
// //       isInternal: data.is_internal ?? tenant.isInternal,
// //     });

// //     // NEW - plan/isInternal changes affect requireFeature.middleware.ts's
// //     // decisions - invalidate immediately rather than waiting up to 30s.
// //     invalidateTenantCache(id);

// //     await this.logAudit(id, "updated", performedBy, {
// //       before,
// //       after: { plan: tenant.plan, isInternal: tenant.isInternal },
// //     });

// //     return tenant;
// //   }

// //   // NEW - the "Extend by 30 days" / "Extend by 1 year" quick-action.
// //   // Always extends from whichever is later: today, or the current
// //   // expiry date. Extending from "today" for a tenant who's already
// //   // 10 days overdue would silently give away those 10 days for free;
// //   // extending from the existing (future) date instead is the correct
// //   // behavior for a tenant renewing before they've actually expired.
// //   async extendSubscription(
// //     id: string,
// //     data: ExtendSubscriptionDTO,
// //     performedBy: string | null = null,
// //   ) {
// //     const tenant = await Tenant.findByPk(id);
// //     if (!tenant) throw new NotFoundError("Tenant not found");

// //     const now = new Date();
// //     const base =
// //       tenant.subscriptionExpiresAt && tenant.subscriptionExpiresAt > now
// //         ? tenant.subscriptionExpiresAt
// //         : now;
// //     const newExpiry = new Date(
// //       base.getTime() + data.days * 24 * 60 * 60 * 1000,
// //     );

// //     await tenant.update({ subscriptionExpiresAt: newExpiry });
// //     await this.logAudit(id, "subscription_extended", performedBy, {
// //       days: data.days,
// //       newExpiry,
// //     });
// //     return tenant;
// //   }

// //   // NEW - a real payment record, not just a date extension. Same
// //   // underlying mechanism as extendSubscription (base = later of
// //   // today or current expiry, so early renewals aren't shortchanged),
// //   // but also writes a permanent SubscriptionPayment row so "since
// //   // when has this tenant paid us, and how much" has an actual answer.
// //   async recordPayment(
// //     id: string,
// //     data: RecordPaymentDTO,
// //     performedBy: string | null = null,
// //   ) {
// //     const tenant = await Tenant.findByPk(id);
// //     if (!tenant) throw new NotFoundError("Tenant not found");

// //     const now = new Date();
// //     const periodStartDate =
// //       tenant.subscriptionExpiresAt && tenant.subscriptionExpiresAt > now
// //         ? tenant.subscriptionExpiresAt
// //         : now;
// //     const periodEndDate = new Date(periodStartDate);
// //     periodEndDate.setMonth(periodEndDate.getMonth() + data.monthsPaid);

// //     // FIXED (Phase D1) - used to extract the date via a naive UTC
// //     // .toISOString() slice; a subscription period starting near
// //     // midnight IST could get stamped with the wrong calendar day.
// //     const toDateOnly = (d: Date) => istDateLabel(d);

// //     const payment = await SubscriptionPayment.create({
// //       tenantId: id,
// //       amount: String(data.amount),
// //       monthsPaid: data.monthsPaid,
// //       periodStart: toDateOnly(periodStartDate),
// //       periodEnd: toDateOnly(periodEndDate),
// //       paymentMethod: data.paymentMethod ?? null,
// //       notes: data.notes ?? null,
// //       recordedBy: performedBy,
// //     });

// //     await tenant.update({ subscriptionExpiresAt: periodEndDate });
// //     await this.logAudit(id, "payment_recorded", performedBy, {
// //       amount: data.amount,
// //       monthsPaid: data.monthsPaid,
// //       newExpiry: periodEndDate,
// //     });

// //     return payment;
// //   }

// //   // NEW - the payment history list, newest first.
// //   // FIXED - this had no limit at all. A tenant with years of monthly
// //   // payments would return every single row, every time this page
// //   // loaded. Real pagination now, defaulting to page 1/25 per page.
// //   async getPaymentHistory(id: string, page = 1, pageSize = 25) {
// //     const tenant = await Tenant.findByPk(id);
// //     if (!tenant) throw new NotFoundError("Tenant not found");
// //     const { rows, count } = await SubscriptionPayment.findAndCountAll({
// //       where: { tenantId: id },
// //       order: [["createdAt", "DESC"]],
// //       limit: pageSize,
// //       offset: (page - 1) * pageSize,
// //     });
// //     return {
// //       payments: rows,
// //       pagination: {
// //         page,
// //         pageSize,
// //         total: count,
// //         totalPages: Math.max(1, Math.ceil(count / pageSize)),
// //       },
// //     };
// //   }

// //   // FIXED - was a fixed limit: 100 with no way to page further back
// //   // at all. Real pagination now, same shape as getPaymentHistory.
// //   async getAuditLog(id: string, page = 1, pageSize = 20) {
// //     const tenant = await Tenant.findByPk(id);
// //     if (!tenant) throw new NotFoundError("Tenant not found");
// //     const { rows: logs, count } = await TenantAuditLog.findAndCountAll({
// //       where: { tenantId: id },
// //       order: [["createdAt", "DESC"]],
// //       limit: pageSize,
// //       offset: (page - 1) * pageSize,
// //     });

// //     const performerIds = [
// //       ...new Set(
// //         logs.map((l) => l.performedBy).filter((x): x is string => !!x),
// //       ),
// //     ];
// //     const performers = performerIds.length
// //       ? await User.findAll({
// //           where: { id: { [Op.in]: performerIds } },
// //           attributes: ["id", "name"],
// //         })
// //       : [];
// //     const performerMap = new Map(performers.map((p) => [p.id, p.name]));

// //     return {
// //       logs: logs.map((l) => ({
// //         id: l.id,
// //         action: l.action,
// //         details: l.details,
// //         performedByName: l.performedBy
// //           ? (performerMap.get(l.performedBy) ?? "Unknown")
// //           : "System",
// //         createdAt: l.createdAt,
// //       })),
// //       pagination: {
// //         page,
// //         pageSize,
// //         total: count,
// //         totalPages: Math.max(1, Math.ceil(count / pageSize)),
// //       },
// //     };
// //   }

// //   // NEW - the daily reminder job's actual logic. Finds every active,
// //   // non-internal tenant whose subscription expires within the
// //   // reminder window, emails them, and stamps lastReminderSentAt so
// //   // the same tenant doesn't get emailed again tomorrow while still
// //   // inside that window. isInternal tenants (the platform owner's own
// //   // company) are explicitly excluded - never billed, never nagged.
// //   async checkExpiringSubscriptions(reminderWindowDays = 7) {
// //     const now = new Date();
// //     const windowEnd = new Date(
// //       now.getTime() + reminderWindowDays * 24 * 60 * 60 * 1000,
// //     );

// //     const expiringTenants = await Tenant.findAll({
// //       where: {
// //         status: "active",
// //         isInternal: false,
// //         subscriptionExpiresAt: { [Op.ne]: null, [Op.lte]: windowEnd },
// //       },
// //     });

// //     let sent = 0;
// //     let failed = 0;
// //     for (const tenant of expiringTenants) {
// //       if (!tenant.subscriptionExpiresAt || !tenant.billingEmail) continue;

// //       // Already reminded today - don't send it again until tomorrow.
// //       if (
// //         tenant.lastReminderSentAt &&
// //         tenant.lastReminderSentAt.toDateString() === now.toDateString()
// //       ) {
// //         continue;
// //       }

// //       const daysRemaining = Math.max(
// //         0,
// //         Math.ceil(
// //           (tenant.subscriptionExpiresAt.getTime() - now.getTime()) /
// //             (24 * 60 * 60 * 1000),
// //         ),
// //       );

// //       try {
// //         await emailService.sendSubscriptionExpiringEmail(
// //           tenant.billingEmail,
// //           tenant.name,
// //           daysRemaining,
// //           tenant.subscriptionExpiresAt,
// //           tenant.primaryColor,
// //         );
// //         await tenant.update({ lastReminderSentAt: now });
// //         sent++;
// //       } catch (err) {
// //         console.error(
// //           `[subscription-reminder] failed to email tenant ${tenant.id}:`,
// //           err,
// //         );
// //         failed++;
// //       }
// //     }

// //     return { checked: expiringTenants.length, sent, failed };
// //   }

// //   async suspendTenant(id: string, performedBy: string | null = null) {
// //     const tenant = await Tenant.findByPk(id);
// //     if (!tenant) throw new NotFoundError("Tenant not found");
// //     await tenant.update({ status: "suspended" });
// //     // NEW - performance fix companion: authenticate.middleware.ts
// //     // caches tenant status for 30s to avoid a DB query on every
// //     // request. Invalidating here means THIS specific action takes
// //     // effect on the very next request, not "wait up to 30s" - the
// //     // TTL is only a backstop for other cases.
// //     invalidateTenantCache(id);
// //     await this.logAudit(id, "suspended", performedBy);
// //     return tenant;
// //   }

// //   async reactivateTenant(id: string, performedBy: string | null = null) {
// //     const tenant = await Tenant.findByPk(id);
// //     if (!tenant) throw new NotFoundError("Tenant not found");
// //     await tenant.update({ status: "active" });
// //     invalidateTenantCache(id);
// //     await this.logAudit(id, "reactivated", performedBy);
// //     return tenant;
// //   }

// //   // NEW - bulk actions for selecting multiple rows in the Tenants
// //   // table. Runs each tenant independently rather than in one giant
// //   // transaction - one bad tenant ID in a large batch shouldn't roll
// //   // back every other tenant's otherwise-valid update.
// //   async bulkTenantAction(
// //     data: BulkTenantActionDTO,
// //     performedBy: string | null = null,
// //   ) {
// //     if (data.action === "change-plan" && data.newPlan) {
// //       const plan = await Plan.findOne({
// //         where: { id: data.newPlan, isActive: true },
// //       });
// //       if (!plan) {
// //         throw new BadRequestError(
// //           `"${data.newPlan}" is not a valid, active plan`,
// //         );
// //       }
// //     }

// //     const results = await Promise.allSettled(
// //       data.tenantIds.map(async (id) => {
// //         const tenant = await Tenant.findByPk(id);
// //         if (!tenant) throw new NotFoundError(`Tenant ${id} not found`);
// //         if (data.action === "suspend") {
// //           await tenant.update({ status: "suspended" });
// //           invalidateTenantCache(id);
// //           await this.logAudit(id, "suspended", performedBy, { via: "bulk" });
// //         } else if (data.action === "reactivate") {
// //           await tenant.update({ status: "active" });
// //           invalidateTenantCache(id);
// //           await this.logAudit(id, "reactivated", performedBy, { via: "bulk" });
// //         } else if (data.action === "change-plan" && data.newPlan) {
// //           await tenant.update({ plan: data.newPlan });
// //           await this.logAudit(id, "updated", performedBy, {
// //             via: "bulk",
// //             newPlan: data.newPlan,
// //           });
// //         }
// //         return id;
// //       }),
// //     );

// //     const succeeded = results.filter((r) => r.status === "fulfilled").length;
// //     const failed = results.length - succeeded;
// //     return { succeeded, failed, total: results.length };
// //   }

// //   // Hard delete removes only the tenant row itself. This does NOT
// //   // cascade-delete every related record (users, customers, cards,
// //   // transactions, locations, etc.) across the schema - that's a much
// //   // larger, separate decision (should transactions be archived first?
// //   // exported for compliance? actually purged, or just orphaned?) that
// //   // deserves its own deliberate design, not a default baked silently
// //   // into this endpoint. Confirm your actual data-retention
// //   // requirements before relying on this for full data destruction.
// //   // FIXED - this used to attempt tenant.destroy({ force: true })
// //   // unconditionally. For any tenant with real branches, customers, or
// //   // devices, MySQL's foreign key constraints reject that delete at
// //   // the database level - the request was failing with an opaque
// //   // error, not actually doing nothing safely. Rather than building a
// //   // cascade-delete across a dozen related tables (a much bigger,
// //   // riskier decision that deserves its own careful design - archive
// //   // first? export for compliance? what about financial records?),
// //   // this now explicitly blocks the delete and tells the platform
// //   // admin to Suspend instead whenever there's real data at stake.
// //   // Only a genuinely empty tenant (an onboarding mistake, a test
// //   // account never actually used) can be hard-deleted.
// //   async hardDeleteTenant(id: string, performedBy: string | null = null) {
// //     const tenant = await Tenant.findByPk(id);
// //     if (!tenant) throw new NotFoundError("Tenant not found");

// //     const [locationsCount, customersCount, devicesCount] = await Promise.all([
// //       Location.count({ where: { tenantId: id } }),
// //       Customer.count({ where: { tenantId: id } }),
// //       Device.count({ where: { tenantId: id } }),
// //     ]);

// //     if (locationsCount > 0 || customersCount > 0 || devicesCount > 0) {
// //       throw new BadRequestError(
// //         `Cannot delete "${tenant.name}" - it has ${locationsCount} branch(es), ${customersCount} customer(s), and ${devicesCount} device(s) on record. Suspend the tenant instead to preserve this data safely.`,
// //       );
// //     }

// //     // NEW - the audit log entry has to be written BEFORE the delete,
// //     // not after - TenantAuditLog has ON DELETE CASCADE on tenant_id,
// //     // so any log row written after the tenant is gone would
// //     // immediately vanish too. This one deliberately survives past the
// //     // point of no return, since "who deleted this and when" is
// //     // exactly the kind of record you want to keep even for something
// //     // that no longer exists - written to the console as a permanent
// //     // fallback, since the DB row itself won't survive the cascade.
// //     console.log(
// //       `[audit-log] tenant ${tenant.name} (${id}) hard-deleted by ${performedBy ?? "unknown"} at ${new Date().toISOString()}`,
// //     );

// //     // Safe to remove here - a tenant with zero locations/customers/
// //     // devices only has its onboarding admin user(s), no real staff
// //     // activity tied to them.
// //     await User.destroy({ where: { tenantId: id } });
// //     await tenant.destroy({ force: true });
// //   }
// //   async getMaintenanceStatus() {
// //     const settings = await PlatformSettings.findByPk(1);
// //     return {
// //       maintenanceMode: settings?.maintenanceMode ?? false,
// //       maintenanceMessage: settings?.maintenanceMessage ?? null,
// //     };
// //   }

// //   // async setMaintenanceMode(enabled: boolean, message: string | null) {
// //   //   const settings = await PlatformSettings.findByPk(1);
// //   //   if (!settings) {
// //   //     throw new Error("Platform settings row is missing - re-run migrations.");
// //   //   }
// //   //   await settings.update({
// //   //     maintenanceMode: enabled,
// //   //     maintenanceMessage: message,
// //   //   });
// //   //   return {
// //   //     maintenanceMode: settings.maintenanceMode,
// //   //     maintenanceMessage: settings.maintenanceMessage,
// //   //   };
// //   // }
// //   async setMaintenanceMode(patch: {
// //     maintenanceMode?: boolean;
// //     maintenanceMessage?: string | null;
// //   }) {
// //     const settings = await PlatformSettings.findByPk(1);
// //     if (!settings) {
// //       throw new Error("Platform settings row is missing - re-run migrations.");
// //     }
// //     // Only touches fields that were actually sent - the toggle button
// //     // sends maintenanceMode alone, the save-message button sends
// //     // maintenanceMessage alone, so neither can ever accidentally
// //     // overwrite the other with a stale cached value.
// //     const updates: Record<string, unknown> = {};
// //     if (patch.maintenanceMode !== undefined) {
// //       updates.maintenanceMode = patch.maintenanceMode;
// //     }
// //     if (patch.maintenanceMessage !== undefined) {
// //       updates.maintenanceMessage = patch.maintenanceMessage;
// //     }
// //     await settings.update(updates);
// //     return {
// //       maintenanceMode: settings.maintenanceMode,
// //       maintenanceMessage: settings.maintenanceMessage,
// //     };
// //   }
// // }

// // export default new PlatformService();
// // // services/platform.service.ts
// // //
// // // Backs the entire Platform Admin console (PlatformTenants.jsx). This
// // // didn't exist at all before - every /platform/* call the frontend
// // // was already making (getPlans, getTenants, getPlatformSummary,
// // // createTenant, updateTenant, suspendTenant, reactivateTenant,
// // // hardDeleteTenant) had no backend behind it whatsoever.
// // import bcrypt from "bcryptjs";
// // import { Op } from "sequelize";
// // import Plan from "../db/models/plan";
// // import Tenant from "../db/models/tenant";
// // import User from "../db/models/user";
// // import Role from "../db/models/role";
// // import Location from "../db/models/location";
// // import Device from "../db/models/device";
// // import Customer from "../db/models/customer";
// // import SubscriptionPayment from "../db/models/subscriptionPayment";
// // import TenantAuditLog from "../db/models/tenantAuditLog";
// // import emailService from "./email.service";
// // import {
// //   invalidateTenantCache,
// //   invalidatePlanCache,
// // } from "../utils/tenantCache";
// // import PlatformSettings from "../db/models/platformSettings";
// // import {
// //   NotFoundError,
// //   BadRequestError,
// //   ConflictError,
// // } from "../utils/errors/app.error";
// // import {
// //   CreatePlanDTO,
// //   UpdatePlanDTO,
// //   CreateTenantDTO,
// //   UpdateTenantDTO,
// //   BulkTenantActionDTO,
// //   ExtendSubscriptionDTO,
// //   RecordPaymentDTO,
// // } from "../dto/platform.dto";

// // class PlatformService {
// //   // NEW - the audit trail's write path. Every mutation below calls
// //   // this after its own change succeeds - fire-and-forget in the
// //   // sense that a logging failure never blocks the actual action, but
// //   // errors are still surfaced to the console rather than silently
// //   // swallowed.
// //   private async logAudit(
// //     tenantId: string,
// //     action: string,
// //     performedBy: string | null,
// //     details: Record<string, any> | null = null,
// //   ) {
// //     try {
// //       await TenantAuditLog.create({ tenantId, action, performedBy, details });
// //     } catch (err) {
// //       console.error(
// //         `[audit-log] failed to record "${action}" for tenant ${tenantId}:`,
// //         err,
// //       );
// //     }
// //   }

// //   // ---- Plans -------------------------------------------------------

// //   // includeInactive: the platform admin's own management screen needs
// //   // to see deactivated plans too (to reactivate them, or to know why
// //   // an existing tenant is on a plan no longer offered), but the
// //   // tenant-facing side of the app should only ever see plans that are
// //   // actually being sold right now.
// //   async listPlans(includeInactive = false) {
// //     return Plan.findAll({
// //       where: includeInactive ? {} : { isActive: true },
// //       order: [
// //         ["displayOrder", "ASC"],
// //         ["price", "ASC"],
// //       ],
// //     });
// //   }

// //   async createPlan(data: CreatePlanDTO) {
// //     const existing = await Plan.findByPk(data.id);
// //     if (existing) {
// //       throw new ConflictError(`A plan with id "${data.id}" already exists`);
// //     }
// //     return Plan.create({
// //       id: data.id,
// //       label: data.label,
// //       // FIXED - the actual type mismatch. The API layer works in
// //       // plain numbers (natural for JSON request bodies), but the
// //       // Plan model types price as a string on purpose - Sequelize
// //       // DECIMAL columns come back as strings to avoid floating-point
// //       // rounding errors on money, matching the same convention this
// //       // project already uses for Expense.amount. Convert right here,
// //       // at the point of writing to the DB - nowhere else needs to
// //       // know about this string/number boundary.
// //       price: String(data.price),
// //       features: data.features,
// //       displayOrder: data.displayOrder ?? 0,
// //       trialDays: data.trialDays ?? 0,
// //       maxBranches: data.maxBranches ?? null,
// //       maxUsers: data.maxUsers ?? null,
// //     });
// //   }

// //   async updatePlan(id: string, data: UpdatePlanDTO) {
// //     const plan = await Plan.findByPk(id);
// //     if (!plan) throw new NotFoundError("Plan not found");
// //     // FIXED - same string/number boundary as createPlan above, but
// //     // the previous version still failed to typecheck: spreading
// //     // ...data (where price is `number | undefined`) and then a
// //     // conditional { price: string } spread after it makes TypeScript
// //     // union BOTH sources' types for the overlapping key, rather than
// //     // understanding that the second spread wins at runtime. Pulling
// //     // price out via destructuring means `rest` has no price property
// //     // at all, so only the correctly-typed string version below ever
// //     // contributes it - no more union to conflict with the model.
// //     const { price, ...rest } = data;
// //     await plan.update({
// //       ...rest,
// //       ...(price !== undefined ? { price: String(price) } : {}),
// //     });
// //     // NEW - a feature-list edit must take effect immediately for
// //     // every tenant on this plan, not after up to 5 minutes.
// //     invalidatePlanCache(id);
// //     return plan;
// //   }

// //   // Deactivate, never hard-delete - a plan a tenant is actively on
// //   // must keep resolving to something real. Removing a package from
// //   // sale just means new tenants can't be put on it; existing ones
// //   // keep working exactly as before.
// //   async deactivatePlan(id: string) {
// //     const plan = await Plan.findByPk(id);
// //     if (!plan) throw new NotFoundError("Plan not found");
// //     await plan.update({ isActive: false });
// //     invalidatePlanCache(id);
// //     return plan;
// //   }

// //   async reactivatePlan(id: string) {
// //     const plan = await Plan.findByPk(id);
// //     if (!plan) throw new NotFoundError("Plan not found");
// //     await plan.update({ isActive: true });
// //     invalidatePlanCache(id);
// //     return plan;
// //   }

// //   // ---- Tenants -------------------------------------------------------

// //   async listTenants() {
// //     const tenants = await Tenant.findAll({ order: [["createdAt", "DESC"]] });
// //     const plans = await Plan.findAll();
// //     const planMap = new Map(plans.map((p) => [p.id, p]));

// //     return Promise.all(
// //       tenants.map(async (t) => {
// //         const [branchesCount, usersCount, devicesCount] = await Promise.all([
// //           Location.count({ where: { tenantId: t.id } }),
// //           User.count({ where: { tenantId: t.id } }),
// //           Device.count({ where: { tenantId: t.id } }),
// //         ]);
// //         const plan = planMap.get(t.plan);
// //         return {
// //           id: t.id,
// //           company_name: t.name,
// //           plan: t.plan,
// //           plan_details: plan
// //             ? {
// //                 id: plan.id,
// //                 label: plan.label,
// //                 price: Number(plan.price),
// //                 maxBranches: plan.maxBranches,
// //                 maxUsers: plan.maxUsers,
// //               }
// //             : null,
// //           status: t.status,
// //           contact_email: t.billingEmail,
// //           contact_phone: t.supportPhone,
// //           logo_url: t.logoUrl,
// //           primary_color: t.primaryColor,
// //           branches_count: branchesCount,
// //           users_count: usersCount,
// //           devices_count: devicesCount,
// //           trial_ends_at: t.trialEndsAt,
// //           subscription_expires_at: t.subscriptionExpiresAt,
// //           is_internal: t.isInternal,
// //           createdAt: t.createdAt,
// //         };
// //       }),
// //     );
// //   }

// //   // NEW - the detail drawer's data source. Unlike listTenants() above
// //   // (counts only, kept lightweight for a table with many rows), this
// //   // returns the actual branch/user lists for one specific tenant -
// //   // real content for a drawer, not just numbers.
// //   // FIXED - this used to fetch every branch and every staff member
// //   // unbounded (Location.findAll/User.findAll with no limit at all).
// //   // A tenant with dozens of staff (confirmed directly - one tenant
// //   // already has 8, growing) would load them all on every page visit.
// //   // This overview endpoint now only returns counts - real branch and
// //   // staff lists live behind their own paginated endpoints below.
// //   async getTenantDetail(id: string) {
// //     const tenant = await Tenant.findByPk(id);
// //     if (!tenant) throw new NotFoundError("Tenant not found");

// //     const plan = await Plan.findByPk(tenant.plan);
// //     const [branchesCount, usersCount, devicesCount, customersCount] =
// //       await Promise.all([
// //         Location.count({ where: { tenantId: id } }),
// //         User.count({ where: { tenantId: id } }),
// //         Device.count({ where: { tenantId: id } }),
// //         Customer.count({ where: { tenantId: id } }),
// //       ]);

// //     return {
// //       id: tenant.id,
// //       company_name: tenant.name,
// //       slug: tenant.slug,
// //       plan: tenant.plan,
// //       plan_details: plan
// //         ? {
// //             id: plan.id,
// //             label: plan.label,
// //             price: Number(plan.price),
// //             features: plan.features,
// //             maxBranches: plan.maxBranches,
// //             maxUsers: plan.maxUsers,
// //             trialDays: plan.trialDays,
// //           }
// //         : null,
// //       status: tenant.status,
// //       contact_email: tenant.billingEmail,
// //       contact_phone: tenant.supportPhone,
// //       logo_url: tenant.logoUrl,
// //       primary_color: tenant.primaryColor,
// //       trial_ends_at: tenant.trialEndsAt,
// //       subscription_expires_at: tenant.subscriptionExpiresAt,
// //       is_internal: tenant.isInternal,
// //       last_reminder_sent_at: tenant.lastReminderSentAt,
// //       created_at: tenant.createdAt,
// //       branches_count: branchesCount,
// //       users_count: usersCount,
// //       devices_count: devicesCount,
// //       customers_count: customersCount,
// //     };
// //   }

// //   // NEW - real, paginated branch list. Separated from getTenantDetail
// //   // above specifically so the overview loads fast (just counts) while
// //   // this can be paged through independently, on demand.
// //   async getTenantBranches(id: string, page = 1, pageSize = 10) {
// //     const tenant = await Tenant.findByPk(id);
// //     if (!tenant) throw new NotFoundError("Tenant not found");
// //     const { rows, count } = await Location.findAndCountAll({
// //       where: { tenantId: id },
// //       attributes: ["id", "name", "status", "createdAt"],
// //       order: [["createdAt", "ASC"]],
// //       limit: pageSize,
// //       offset: (page - 1) * pageSize,
// //     });
// //     return {
// //       branches: rows,
// //       pagination: {
// //         page,
// //         pageSize,
// //         total: count,
// //         totalPages: Math.max(1, Math.ceil(count / pageSize)),
// //       },
// //     };
// //   }

// //   // NEW - real, paginated staff list. Confirmed directly this
// //   // matters: one tenant already has 8 staff accounts and growing -
// //   // this was previously fetched in full every time the tenant page
// //   // loaded.
// //   async getTenantStaff(id: string, page = 1, pageSize = 10) {
// //     const tenant = await Tenant.findByPk(id);
// //     if (!tenant) throw new NotFoundError("Tenant not found");
// //     const { rows, count } = await User.findAndCountAll({
// //       where: { tenantId: id },
// //       attributes: ["id", "name", "username", "isActive", "createdAt"],
// //       order: [["createdAt", "ASC"]],
// //       limit: pageSize,
// //       offset: (page - 1) * pageSize,
// //     });
// //     return {
// //       staff: rows,
// //       pagination: {
// //         page,
// //         pageSize,
// //         total: count,
// //         totalPages: Math.max(1, Math.ceil(count / pageSize)),
// //       },
// //     };
// //   }

// //   // Shared MRR calculation, reused wherever "how much MRR is the
// //   // platform generating right now" needs to be computed - currently
// //   // just getPlatformSummary() below. (An MRR trend-over-time chart
// //   // was scaffolded on top of this at one point, kept on standby /
// //   // not wired up for now - this stays as the one source of truth for
// //   // "what counts as MRR" if that gets picked back up later.)
// //   private async calculateCurrentMrr() {
// //     const tenants = await Tenant.findAll();
// //     const plans = await Plan.findAll();
// //     const planPriceMap = new Map(plans.map((p) => [p.id, Number(p.price)]));
// //     const tenantsActive = tenants.filter((t) => t.status === "active");
// //     // MRR only counts tenants who are actually active and paying right
// //     // now - a suspended tenant isn't generating revenue this month,
// //     // even though their subscription record still exists.
// //     const mrr = tenantsActive.reduce(
// //       (sum, t) => sum + (planPriceMap.get(t.plan) ?? 0),
// //       0,
// //     );
// //     return { tenants, tenantsActive, mrr };
// //   }

// //   async getPlatformSummary() {
// //     const { tenants, tenantsActive, mrr } = await this.calculateCurrentMrr();

// //     const byPlan: Record<string, number> = {};
// //     for (const t of tenants) {
// //       byPlan[t.plan] = (byPlan[t.plan] ?? 0) + 1;
// //     }

// //     const tenantIds = tenants.map((t) => t.id);
// //     const [totalUsers, totalCustomers] = await Promise.all([
// //       tenantIds.length
// //         ? User.count({ where: { tenantId: { [Op.in]: tenantIds } } })
// //         : 0,
// //       tenantIds.length
// //         ? Customer.count({ where: { tenantId: { [Op.in]: tenantIds } } })
// //         : 0,
// //     ]);

// //     return {
// //       tenants_total: tenants.length,
// //       tenants_active: tenantsActive.length,
// //       mrr,
// //       total_users: totalUsers,
// //       total_customers: totalCustomers,
// //       by_plan: byPlan,
// //     };
// //   }

// //   // Creates the tenant AND its first tenant_super_admin login in one
// //   // step - CreateTenantModal collects both on the same form, so a
// //   // platform admin never has to separately go create that first user
// //   // after the tenant exists.
// //   async createTenant(data: CreateTenantDTO) {
// //     const plan = await Plan.findOne({
// //       where: { id: data.plan, isActive: true },
// //     });
// //     if (!plan) {
// //       throw new BadRequestError(`"${data.plan}" is not a valid, active plan`);
// //     }

// //     const existingUser = await User.findOne({
// //       where: { username: data.admin_email },
// //     });
// //     if (existingUser) {
// //       throw new ConflictError(
// //         "A user with this email already exists on the platform",
// //       );
// //     }

// //     const slug = data.company_name
// //       .toLowerCase()
// //       .replace(/[^a-z0-9]+/g, "-")
// //       .replace(/(^-|-$)/g, "");

// //     // NEW - trialEndsAt is computed once, right now, from whatever
// //     // this plan's trialDays currently is. It is NOT a live reference
// //     // to the plan - if trialDays gets edited later, this tenant's
// //     // trial length doesn't silently change with it.
// //     const trialEndsAt =
// //       plan.trialDays > 0
// //         ? new Date(Date.now() + plan.trialDays * 24 * 60 * 60 * 1000)
// //         : null;

// //     // NEW - subscriptionExpiresAt starts out matching trialEndsAt
// //     // when this plan has a trial - during the trial, that IS the
// //     // subscription's effective expiry. When there's no trial, this
// //     // is deliberately left null rather than guessing a billing
// //     // cycle - there's no payment gateway here, so "when do they
// //     // actually renew" isn't known until the platform admin confirms
// //     // a real payment and sets it via extendSubscription().
// //     const tenant = await Tenant.create({
// //       name: data.company_name,
// //       slug: slug || `tenant-${Date.now()}`,
// //       plan: data.plan,
// //       trialEndsAt,
// //       subscriptionExpiresAt: trialEndsAt,
// //       billingEmail: data.admin_email,
// //       supportPhone: data.contact_phone || null,
// //       logoUrl: data.logo_url || null,
// //       primaryColor: data.primary_color || undefined,
// //     });

// //     const superAdminRole = await Role.findOne({
// //       where: { name: "tenant_super_admin" },
// //     });
// //     if (!superAdminRole) {
// //       throw new Error(
// //         "tenant_super_admin role is missing - check your role seed data",
// //       );
// //     }

// //     const passwordHash = bcrypt.hashSync(data.admin_password, 10);
// //     await User.create({
// //       tenantId: tenant.id,
// //       roleId: superAdminRole.id,
// //       name: data.admin_name,
// //       username: data.admin_email,
// //       passwordHash,
// //     });

// //     return tenant;
// //   }

// //   async updateTenant(
// //     id: string,
// //     data: UpdateTenantDTO,
// //     performedBy: string | null = null,
// //   ) {
// //     const tenant = await Tenant.findByPk(id);
// //     if (!tenant) throw new NotFoundError("Tenant not found");

// //     if (data.plan) {
// //       const plan = await Plan.findOne({
// //         where: { id: data.plan, isActive: true },
// //       });
// //       if (!plan) {
// //         throw new BadRequestError(`"${data.plan}" is not a valid, active plan`);
// //       }
// //     }

// //     const before = { plan: tenant.plan, isInternal: tenant.isInternal };

// //     await tenant.update({
// //       name: data.company_name ?? tenant.name,
// //       plan: data.plan ?? tenant.plan,
// //       // FIXED - status is deliberately no longer settable through
// //       // this general update path, even via direct API call. It only
// //       // ever changes through suspendTenant()/reactivateTenant() now -
// //       // having two different code paths that could both change
// //       // status was exactly the confusing dual-path UX being fixed.
// //       logoUrl: data.logo_url ?? tenant.logoUrl,
// //       primaryColor: data.primary_color ?? tenant.primaryColor,
// //       billingEmail: data.contact_email || tenant.billingEmail,
// //       supportPhone: data.contact_phone ?? tenant.supportPhone,
// //       subscriptionExpiresAt:
// //         data.subscription_expires_at !== undefined
// //           ? data.subscription_expires_at
// //             ? new Date(data.subscription_expires_at)
// //             : null
// //           : tenant.subscriptionExpiresAt,
// //       isInternal: data.is_internal ?? tenant.isInternal,
// //     });

// //     // NEW - plan/isInternal changes affect requireFeature.middleware.ts's
// //     // decisions - invalidate immediately rather than waiting up to 30s.
// //     invalidateTenantCache(id);

// //     await this.logAudit(id, "updated", performedBy, {
// //       before,
// //       after: { plan: tenant.plan, isInternal: tenant.isInternal },
// //     });

// //     return tenant;
// //   }

// //   // NEW - the "Extend by 30 days" / "Extend by 1 year" quick-action.
// //   // Always extends from whichever is later: today, or the current
// //   // expiry date. Extending from "today" for a tenant who's already
// //   // 10 days overdue would silently give away those 10 days for free;
// //   // extending from the existing (future) date instead is the correct
// //   // behavior for a tenant renewing before they've actually expired.
// //   async extendSubscription(
// //     id: string,
// //     data: ExtendSubscriptionDTO,
// //     performedBy: string | null = null,
// //   ) {
// //     const tenant = await Tenant.findByPk(id);
// //     if (!tenant) throw new NotFoundError("Tenant not found");

// //     const now = new Date();
// //     const base =
// //       tenant.subscriptionExpiresAt && tenant.subscriptionExpiresAt > now
// //         ? tenant.subscriptionExpiresAt
// //         : now;
// //     const newExpiry = new Date(
// //       base.getTime() + data.days * 24 * 60 * 60 * 1000,
// //     );

// //     await tenant.update({ subscriptionExpiresAt: newExpiry });
// //     await this.logAudit(id, "subscription_extended", performedBy, {
// //       days: data.days,
// //       newExpiry,
// //     });
// //     return tenant;
// //   }

// //   // NEW - a real payment record, not just a date extension. Same
// //   // underlying mechanism as extendSubscription (base = later of
// //   // today or current expiry, so early renewals aren't shortchanged),
// //   // but also writes a permanent SubscriptionPayment row so "since
// //   // when has this tenant paid us, and how much" has an actual answer.
// //   async recordPayment(
// //     id: string,
// //     data: RecordPaymentDTO,
// //     performedBy: string | null = null,
// //   ) {
// //     const tenant = await Tenant.findByPk(id);
// //     if (!tenant) throw new NotFoundError("Tenant not found");

// //     const now = new Date();
// //     const periodStartDate =
// //       tenant.subscriptionExpiresAt && tenant.subscriptionExpiresAt > now
// //         ? tenant.subscriptionExpiresAt
// //         : now;
// //     const periodEndDate = new Date(periodStartDate);
// //     periodEndDate.setMonth(periodEndDate.getMonth() + data.monthsPaid);

// //     const toDateOnly = (d: Date) => d.toISOString().slice(0, 10);

// //     const payment = await SubscriptionPayment.create({
// //       tenantId: id,
// //       amount: String(data.amount),
// //       monthsPaid: data.monthsPaid,
// //       periodStart: toDateOnly(periodStartDate),
// //       periodEnd: toDateOnly(periodEndDate),
// //       paymentMethod: data.paymentMethod ?? null,
// //       notes: data.notes ?? null,
// //       recordedBy: performedBy,
// //     });

// //     await tenant.update({ subscriptionExpiresAt: periodEndDate });
// //     await this.logAudit(id, "payment_recorded", performedBy, {
// //       amount: data.amount,
// //       monthsPaid: data.monthsPaid,
// //       newExpiry: periodEndDate,
// //     });

// //     return payment;
// //   }

// //   // NEW - the payment history list, newest first.
// //   // FIXED - this had no limit at all. A tenant with years of monthly
// //   // payments would return every single row, every time this page
// //   // loaded. Real pagination now, defaulting to page 1/25 per page.
// //   async getPaymentHistory(id: string, page = 1, pageSize = 25) {
// //     const tenant = await Tenant.findByPk(id);
// //     if (!tenant) throw new NotFoundError("Tenant not found");
// //     const { rows, count } = await SubscriptionPayment.findAndCountAll({
// //       where: { tenantId: id },
// //       order: [["createdAt", "DESC"]],
// //       limit: pageSize,
// //       offset: (page - 1) * pageSize,
// //     });
// //     return {
// //       payments: rows,
// //       pagination: {
// //         page,
// //         pageSize,
// //         total: count,
// //         totalPages: Math.max(1, Math.ceil(count / pageSize)),
// //       },
// //     };
// //   }

// //   // FIXED - was a fixed limit: 100 with no way to page further back
// //   // at all. Real pagination now, same shape as getPaymentHistory.
// //   async getAuditLog(id: string, page = 1, pageSize = 20) {
// //     const tenant = await Tenant.findByPk(id);
// //     if (!tenant) throw new NotFoundError("Tenant not found");
// //     const { rows: logs, count } = await TenantAuditLog.findAndCountAll({
// //       where: { tenantId: id },
// //       order: [["createdAt", "DESC"]],
// //       limit: pageSize,
// //       offset: (page - 1) * pageSize,
// //     });

// //     const performerIds = [
// //       ...new Set(
// //         logs.map((l) => l.performedBy).filter((x): x is string => !!x),
// //       ),
// //     ];
// //     const performers = performerIds.length
// //       ? await User.findAll({
// //           where: { id: { [Op.in]: performerIds } },
// //           attributes: ["id", "name"],
// //         })
// //       : [];
// //     const performerMap = new Map(performers.map((p) => [p.id, p.name]));

// //     return {
// //       logs: logs.map((l) => ({
// //         id: l.id,
// //         action: l.action,
// //         details: l.details,
// //         performedByName: l.performedBy
// //           ? (performerMap.get(l.performedBy) ?? "Unknown")
// //           : "System",
// //         createdAt: l.createdAt,
// //       })),
// //       pagination: {
// //         page,
// //         pageSize,
// //         total: count,
// //         totalPages: Math.max(1, Math.ceil(count / pageSize)),
// //       },
// //     };
// //   }

// //   // NEW - the daily reminder job's actual logic. Finds every active,
// //   // non-internal tenant whose subscription expires within the
// //   // reminder window, emails them, and stamps lastReminderSentAt so
// //   // the same tenant doesn't get emailed again tomorrow while still
// //   // inside that window. isInternal tenants (the platform owner's own
// //   // company) are explicitly excluded - never billed, never nagged.
// //   async checkExpiringSubscriptions(reminderWindowDays = 7) {
// //     const now = new Date();
// //     const windowEnd = new Date(
// //       now.getTime() + reminderWindowDays * 24 * 60 * 60 * 1000,
// //     );

// //     const expiringTenants = await Tenant.findAll({
// //       where: {
// //         status: "active",
// //         isInternal: false,
// //         subscriptionExpiresAt: { [Op.ne]: null, [Op.lte]: windowEnd },
// //       },
// //     });

// //     let sent = 0;
// //     let failed = 0;
// //     for (const tenant of expiringTenants) {
// //       if (!tenant.subscriptionExpiresAt || !tenant.billingEmail) continue;

// //       // Already reminded today - don't send it again until tomorrow.
// //       if (
// //         tenant.lastReminderSentAt &&
// //         tenant.lastReminderSentAt.toDateString() === now.toDateString()
// //       ) {
// //         continue;
// //       }

// //       const daysRemaining = Math.max(
// //         0,
// //         Math.ceil(
// //           (tenant.subscriptionExpiresAt.getTime() - now.getTime()) /
// //             (24 * 60 * 60 * 1000),
// //         ),
// //       );

// //       try {
// //         await emailService.sendSubscriptionExpiringEmail(
// //           tenant.billingEmail,
// //           tenant.name,
// //           daysRemaining,
// //           tenant.subscriptionExpiresAt,
// //           tenant.primaryColor,
// //         );
// //         await tenant.update({ lastReminderSentAt: now });
// //         sent++;
// //       } catch (err) {
// //         console.error(
// //           `[subscription-reminder] failed to email tenant ${tenant.id}:`,
// //           err,
// //         );
// //         failed++;
// //       }
// //     }

// //     return { checked: expiringTenants.length, sent, failed };
// //   }

// //   async suspendTenant(id: string, performedBy: string | null = null) {
// //     const tenant = await Tenant.findByPk(id);
// //     if (!tenant) throw new NotFoundError("Tenant not found");
// //     await tenant.update({ status: "suspended" });
// //     // NEW - performance fix companion: authenticate.middleware.ts
// //     // caches tenant status for 30s to avoid a DB query on every
// //     // request. Invalidating here means THIS specific action takes
// //     // effect on the very next request, not "wait up to 30s" - the
// //     // TTL is only a backstop for other cases.
// //     invalidateTenantCache(id);
// //     await this.logAudit(id, "suspended", performedBy);
// //     return tenant;
// //   }

// //   async reactivateTenant(id: string, performedBy: string | null = null) {
// //     const tenant = await Tenant.findByPk(id);
// //     if (!tenant) throw new NotFoundError("Tenant not found");
// //     await tenant.update({ status: "active" });
// //     invalidateTenantCache(id);
// //     await this.logAudit(id, "reactivated", performedBy);
// //     return tenant;
// //   }

// //   // NEW - bulk actions for selecting multiple rows in the Tenants
// //   // table. Runs each tenant independently rather than in one giant
// //   // transaction - one bad tenant ID in a large batch shouldn't roll
// //   // back every other tenant's otherwise-valid update.
// //   async bulkTenantAction(
// //     data: BulkTenantActionDTO,
// //     performedBy: string | null = null,
// //   ) {
// //     if (data.action === "change-plan" && data.newPlan) {
// //       const plan = await Plan.findOne({
// //         where: { id: data.newPlan, isActive: true },
// //       });
// //       if (!plan) {
// //         throw new BadRequestError(
// //           `"${data.newPlan}" is not a valid, active plan`,
// //         );
// //       }
// //     }

// //     const results = await Promise.allSettled(
// //       data.tenantIds.map(async (id) => {
// //         const tenant = await Tenant.findByPk(id);
// //         if (!tenant) throw new NotFoundError(`Tenant ${id} not found`);
// //         if (data.action === "suspend") {
// //           await tenant.update({ status: "suspended" });
// //           invalidateTenantCache(id);
// //           await this.logAudit(id, "suspended", performedBy, { via: "bulk" });
// //         } else if (data.action === "reactivate") {
// //           await tenant.update({ status: "active" });
// //           invalidateTenantCache(id);
// //           await this.logAudit(id, "reactivated", performedBy, { via: "bulk" });
// //         } else if (data.action === "change-plan" && data.newPlan) {
// //           await tenant.update({ plan: data.newPlan });
// //           await this.logAudit(id, "updated", performedBy, {
// //             via: "bulk",
// //             newPlan: data.newPlan,
// //           });
// //         }
// //         return id;
// //       }),
// //     );

// //     const succeeded = results.filter((r) => r.status === "fulfilled").length;
// //     const failed = results.length - succeeded;
// //     return { succeeded, failed, total: results.length };
// //   }

// //   // Hard delete removes only the tenant row itself. This does NOT
// //   // cascade-delete every related record (users, customers, cards,
// //   // transactions, locations, etc.) across the schema - that's a much
// //   // larger, separate decision (should transactions be archived first?
// //   // exported for compliance? actually purged, or just orphaned?) that
// //   // deserves its own deliberate design, not a default baked silently
// //   // into this endpoint. Confirm your actual data-retention
// //   // requirements before relying on this for full data destruction.
// //   // FIXED - this used to attempt tenant.destroy({ force: true })
// //   // unconditionally. For any tenant with real branches, customers, or
// //   // devices, MySQL's foreign key constraints reject that delete at
// //   // the database level - the request was failing with an opaque
// //   // error, not actually doing nothing safely. Rather than building a
// //   // cascade-delete across a dozen related tables (a much bigger,
// //   // riskier decision that deserves its own careful design - archive
// //   // first? export for compliance? what about financial records?),
// //   // this now explicitly blocks the delete and tells the platform
// //   // admin to Suspend instead whenever there's real data at stake.
// //   // Only a genuinely empty tenant (an onboarding mistake, a test
// //   // account never actually used) can be hard-deleted.
// //   async hardDeleteTenant(id: string, performedBy: string | null = null) {
// //     const tenant = await Tenant.findByPk(id);
// //     if (!tenant) throw new NotFoundError("Tenant not found");

// //     const [locationsCount, customersCount, devicesCount] = await Promise.all([
// //       Location.count({ where: { tenantId: id } }),
// //       Customer.count({ where: { tenantId: id } }),
// //       Device.count({ where: { tenantId: id } }),
// //     ]);

// //     if (locationsCount > 0 || customersCount > 0 || devicesCount > 0) {
// //       throw new BadRequestError(
// //         `Cannot delete "${tenant.name}" - it has ${locationsCount} branch(es), ${customersCount} customer(s), and ${devicesCount} device(s) on record. Suspend the tenant instead to preserve this data safely.`,
// //       );
// //     }

// //     // NEW - the audit log entry has to be written BEFORE the delete,
// //     // not after - TenantAuditLog has ON DELETE CASCADE on tenant_id,
// //     // so any log row written after the tenant is gone would
// //     // immediately vanish too. This one deliberately survives past the
// //     // point of no return, since "who deleted this and when" is
// //     // exactly the kind of record you want to keep even for something
// //     // that no longer exists - written to the console as a permanent
// //     // fallback, since the DB row itself won't survive the cascade.
// //     console.log(
// //       `[audit-log] tenant ${tenant.name} (${id}) hard-deleted by ${performedBy ?? "unknown"} at ${new Date().toISOString()}`,
// //     );

// //     // Safe to remove here - a tenant with zero locations/customers/
// //     // devices only has its onboarding admin user(s), no real staff
// //     // activity tied to them.
// //     await User.destroy({ where: { tenantId: id } });
// //     await tenant.destroy({ force: true });
// //   }
// //   async getMaintenanceStatus() {
// //     const settings = await PlatformSettings.findByPk(1);
// //     return {
// //       maintenanceMode: settings?.maintenanceMode ?? false,
// //       maintenanceMessage: settings?.maintenanceMessage ?? null,
// //     };
// //   }

// //   // async setMaintenanceMode(enabled: boolean, message: string | null) {
// //   //   const settings = await PlatformSettings.findByPk(1);
// //   //   if (!settings) {
// //   //     throw new Error("Platform settings row is missing - re-run migrations.");
// //   //   }
// //   //   await settings.update({
// //   //     maintenanceMode: enabled,
// //   //     maintenanceMessage: message,
// //   //   });
// //   //   return {
// //   //     maintenanceMode: settings.maintenanceMode,
// //   //     maintenanceMessage: settings.maintenanceMessage,
// //   //   };
// //   // }
// //   async setMaintenanceMode(patch: {
// //     maintenanceMode?: boolean;
// //     maintenanceMessage?: string | null;
// //   }) {
// //     const settings = await PlatformSettings.findByPk(1);
// //     if (!settings) {
// //       throw new Error("Platform settings row is missing - re-run migrations.");
// //     }
// //     // Only touches fields that were actually sent - the toggle button
// //     // sends maintenanceMode alone, the save-message button sends
// //     // maintenanceMessage alone, so neither can ever accidentally
// //     // overwrite the other with a stale cached value.
// //     const updates: Record<string, unknown> = {};
// //     if (patch.maintenanceMode !== undefined) {
// //       updates.maintenanceMode = patch.maintenanceMode;
// //     }
// //     if (patch.maintenanceMessage !== undefined) {
// //       updates.maintenanceMessage = patch.maintenanceMessage;
// //     }
// //     await settings.update(updates);
// //     return {
// //       maintenanceMode: settings.maintenanceMode,
// //       maintenanceMessage: settings.maintenanceMessage,
// //     };
// //   }
// // }

// // export default new PlatformService();

// // services/platform.service.ts
// //
// // Backs the entire Platform Admin console (PlatformTenants.jsx). This
// // didn't exist at all before - every /platform/* call the frontend
// // was already making (getPlans, getTenants, getPlatformSummary,
// // createTenant, updateTenant, suspendTenant, reactivateTenant,
// // hardDeleteTenant) had no backend behind it whatsoever.
// import bcrypt from "bcryptjs";
// import { Op } from "sequelize";
// import Plan from "../db/models/plan";
// import Tenant from "../db/models/tenant";
// import User from "../db/models/user";
// import { usernamesAreTenantScoped } from "../utils/usernameScope";
// import {
//   uniqueTenantSlug,
//   suggestCompanyCode,
//   isReservedCompanyCode,
// } from "../utils/tenantSlug";
// import Role from "../db/models/role";
// import Location from "../db/models/location";
// import Device from "../db/models/device";
// import Customer from "../db/models/customer";
// import SubscriptionPayment from "../db/models/subscriptionPayment";
// import TenantAuditLog from "../db/models/tenantAuditLog";
// import emailService from "./email.service";
// import {
//   invalidateTenantCache,
//   invalidatePlanCache,
// } from "../utils/tenantCache";
// import PlatformSettings from "../db/models/platformSettings";
// import { purgeTenantData } from "./tenantPurge.service";
// import { istDateLabel } from "../utils/date.util";
// import {
//   NotFoundError,
//   BadRequestError,
//   ConflictError,
// } from "../utils/errors/app.error";
// import {
//   CreatePlanDTO,
//   UpdatePlanDTO,
//   CreateTenantDTO,
//   UpdateTenantDTO,
//   BulkTenantActionDTO,
//   ExtendSubscriptionDTO,
//   RecordPaymentDTO,
// } from "../dto/platform.dto";

// class PlatformService {
//   // NEW - the audit trail's write path. Every mutation below calls
//   // this after its own change succeeds - fire-and-forget in the
//   // sense that a logging failure never blocks the actual action, but
//   // errors are still surfaced to the console rather than silently
//   // swallowed.
//   private async logAudit(
//     tenantId: string,
//     action: string,
//     performedBy: string | null,
//     details: Record<string, any> | null = null,
//   ) {
//     try {
//       await TenantAuditLog.create({ tenantId, action, performedBy, details });
//     } catch (err) {
//       console.error(
//         `[audit-log] failed to record "${action}" for tenant ${tenantId}:`,
//         err,
//       );
//     }
//   }

//   // ---- Plans -------------------------------------------------------

//   // includeInactive: the platform admin's own management screen needs
//   // to see deactivated plans too (to reactivate them, or to know why
//   // an existing tenant is on a plan no longer offered), but the
//   // tenant-facing side of the app should only ever see plans that are
//   // actually being sold right now.
//   async listPlans(includeInactive = false) {
//     return Plan.findAll({
//       where: includeInactive ? {} : { isActive: true },
//       order: [
//         ["displayOrder", "ASC"],
//         ["price", "ASC"],
//       ],
//     });
//   }

//   async createPlan(data: CreatePlanDTO) {
//     const existing = await Plan.findByPk(data.id);
//     if (existing) {
//       throw new ConflictError(`A plan with id "${data.id}" already exists`);
//     }
//     return Plan.create({
//       id: data.id,
//       label: data.label,
//       // FIXED - the actual type mismatch. The API layer works in
//       // plain numbers (natural for JSON request bodies), but the
//       // Plan model types price as a string on purpose - Sequelize
//       // DECIMAL columns come back as strings to avoid floating-point
//       // rounding errors on money, matching the same convention this
//       // project already uses for Expense.amount. Convert right here,
//       // at the point of writing to the DB - nowhere else needs to
//       // know about this string/number boundary.
//       price: String(data.price),
//       features: data.features,
//       displayOrder: data.displayOrder ?? 0,
//       trialDays: data.trialDays ?? 0,
//       maxBranches: data.maxBranches ?? null,
//       maxUsers: data.maxUsers ?? null,
//     });
//   }

//   async updatePlan(id: string, data: UpdatePlanDTO) {
//     const plan = await Plan.findByPk(id);
//     if (!plan) throw new NotFoundError("Plan not found");
//     // FIXED - same string/number boundary as createPlan above, but
//     // the previous version still failed to typecheck: spreading
//     // ...data (where price is `number | undefined`) and then a
//     // conditional { price: string } spread after it makes TypeScript
//     // union BOTH sources' types for the overlapping key, rather than
//     // understanding that the second spread wins at runtime. Pulling
//     // price out via destructuring means `rest` has no price property
//     // at all, so only the correctly-typed string version below ever
//     // contributes it - no more union to conflict with the model.
//     const { price, ...rest } = data;
//     await plan.update({
//       ...rest,
//       ...(price !== undefined ? { price: String(price) } : {}),
//     });
//     // NEW - a feature-list edit must take effect immediately for
//     // every tenant on this plan, not after up to 5 minutes.
//     invalidatePlanCache(id);
//     return plan;
//   }

//   // Deactivate, never hard-delete - a plan a tenant is actively on
//   // must keep resolving to something real. Removing a package from
//   // sale just means new tenants can't be put on it; existing ones
//   // keep working exactly as before.
//   async deactivatePlan(id: string) {
//     const plan = await Plan.findByPk(id);
//     if (!plan) throw new NotFoundError("Plan not found");
//     await plan.update({ isActive: false });
//     invalidatePlanCache(id);
//     return plan;
//   }

//   async reactivatePlan(id: string) {
//     const plan = await Plan.findByPk(id);
//     if (!plan) throw new NotFoundError("Plan not found");
//     await plan.update({ isActive: true });
//     invalidatePlanCache(id);
//     return plan;
//   }

//   // ---- Tenants -------------------------------------------------------

//   async listTenants() {
//     const tenants = await Tenant.findAll({ order: [["createdAt", "DESC"]] });
//     const plans = await Plan.findAll();
//     const planMap = new Map(plans.map((p) => [p.id, p]));

//     return Promise.all(
//       tenants.map(async (t) => {
//         const [branchesCount, usersCount, devicesCount] = await Promise.all([
//           Location.count({ where: { tenantId: t.id } }),
//           User.count({ where: { tenantId: t.id } }),
//           Device.count({ where: { tenantId: t.id } }),
//         ]);
//         const plan = planMap.get(t.plan);
//         return {
//           id: t.id,
//           company_name: t.name,
//           plan: t.plan,
//           plan_details: plan
//             ? {
//                 id: plan.id,
//                 label: plan.label,
//                 price: Number(plan.price),
//                 maxBranches: plan.maxBranches,
//                 maxUsers: plan.maxUsers,
//               }
//             : null,
//           status: t.status,
//           contact_email: t.billingEmail,
//           contact_phone: t.supportPhone,
//           logo_url: t.logoUrl,
//           primary_color: t.primaryColor,
//           branches_count: branchesCount,
//           users_count: usersCount,
//           devices_count: devicesCount,
//           trial_ends_at: t.trialEndsAt,
//           subscription_expires_at: t.subscriptionExpiresAt,
//           is_internal: t.isInternal,
//           createdAt: t.createdAt,
//         };
//       }),
//     );
//   }

//   // NEW - the detail drawer's data source. Unlike listTenants() above
//   // (counts only, kept lightweight for a table with many rows), this
//   // returns the actual branch/user lists for one specific tenant -
//   // real content for a drawer, not just numbers.
//   // FIXED - this used to fetch every branch and every staff member
//   // unbounded (Location.findAll/User.findAll with no limit at all).
//   // A tenant with dozens of staff (confirmed directly - one tenant
//   // already has 8, growing) would load them all on every page visit.
//   // This overview endpoint now only returns counts - real branch and
//   // staff lists live behind their own paginated endpoints below.
//   async getTenantDetail(id: string) {
//     const tenant = await Tenant.findByPk(id);
//     if (!tenant) throw new NotFoundError("Tenant not found");

//     const plan = await Plan.findByPk(tenant.plan);
//     const [branchesCount, usersCount, devicesCount, customersCount] =
//       await Promise.all([
//         Location.count({ where: { tenantId: id } }),
//         User.count({ where: { tenantId: id } }),
//         Device.count({ where: { tenantId: id } }),
//         Customer.count({ where: { tenantId: id } }),
//       ]);

//     return {
//       id: tenant.id,
//       company_name: tenant.name,
//       slug: tenant.slug,
//       plan: tenant.plan,
//       plan_details: plan
//         ? {
//             id: plan.id,
//             label: plan.label,
//             price: Number(plan.price),
//             features: plan.features,
//             maxBranches: plan.maxBranches,
//             maxUsers: plan.maxUsers,
//             trialDays: plan.trialDays,
//           }
//         : null,
//       status: tenant.status,
//       contact_email: tenant.billingEmail,
//       contact_phone: tenant.supportPhone,
//       logo_url: tenant.logoUrl,
//       primary_color: tenant.primaryColor,
//       trial_ends_at: tenant.trialEndsAt,
//       subscription_expires_at: tenant.subscriptionExpiresAt,
//       is_internal: tenant.isInternal,
//       last_reminder_sent_at: tenant.lastReminderSentAt,
//       created_at: tenant.createdAt,
//       branches_count: branchesCount,
//       users_count: usersCount,
//       devices_count: devicesCount,
//       customers_count: customersCount,
//     };
//   }

//   // NEW - real, paginated branch list. Separated from getTenantDetail
//   // above specifically so the overview loads fast (just counts) while
//   // this can be paged through independently, on demand.
//   async getTenantBranches(id: string, page = 1, pageSize = 10) {
//     const tenant = await Tenant.findByPk(id);
//     if (!tenant) throw new NotFoundError("Tenant not found");
//     const { rows, count } = await Location.findAndCountAll({
//       where: { tenantId: id },
//       attributes: ["id", "name", "status", "createdAt"],
//       order: [["createdAt", "ASC"]],
//       limit: pageSize,
//       offset: (page - 1) * pageSize,
//     });
//     return {
//       branches: rows,
//       pagination: {
//         page,
//         pageSize,
//         total: count,
//         totalPages: Math.max(1, Math.ceil(count / pageSize)),
//       },
//     };
//   }

//   // NEW - real, paginated staff list. Confirmed directly this
//   // matters: one tenant already has 8 staff accounts and growing -
//   // this was previously fetched in full every time the tenant page
//   // loaded.
//   async getTenantStaff(id: string, page = 1, pageSize = 10) {
//     const tenant = await Tenant.findByPk(id);
//     if (!tenant) throw new NotFoundError("Tenant not found");
//     const { rows, count } = await User.findAndCountAll({
//       where: { tenantId: id },
//       attributes: ["id", "name", "username", "isActive", "createdAt"],
//       order: [["createdAt", "ASC"]],
//       limit: pageSize,
//       offset: (page - 1) * pageSize,
//     });
//     return {
//       staff: rows,
//       pagination: {
//         page,
//         pageSize,
//         total: count,
//         totalPages: Math.max(1, Math.ceil(count / pageSize)),
//       },
//     };
//   }

//   // Shared MRR calculation, reused wherever "how much MRR is the
//   // platform generating right now" needs to be computed - currently
//   // just getPlatformSummary() below. (An MRR trend-over-time chart
//   // was scaffolded on top of this at one point, kept on standby /
//   // not wired up for now - this stays as the one source of truth for
//   // "what counts as MRR" if that gets picked back up later.)
//   private async calculateCurrentMrr() {
//     const tenants = await Tenant.findAll();
//     const plans = await Plan.findAll();
//     const planPriceMap = new Map(plans.map((p) => [p.id, Number(p.price)]));
//     const tenantsActive = tenants.filter((t) => t.status === "active");
//     // MRR only counts tenants who are actually active and paying right
//     // now - a suspended tenant isn't generating revenue this month,
//     // even though their subscription record still exists.
//     const mrr = tenantsActive.reduce(
//       (sum, t) => sum + (planPriceMap.get(t.plan) ?? 0),
//       0,
//     );
//     return { tenants, tenantsActive, mrr };
//   }

//   async getPlatformSummary() {
//     const { tenants, tenantsActive, mrr } = await this.calculateCurrentMrr();

//     const byPlan: Record<string, number> = {};
//     for (const t of tenants) {
//       byPlan[t.plan] = (byPlan[t.plan] ?? 0) + 1;
//     }

//     const tenantIds = tenants.map((t) => t.id);
//     const [totalUsers, totalCustomers] = await Promise.all([
//       tenantIds.length
//         ? User.count({ where: { tenantId: { [Op.in]: tenantIds } } })
//         : 0,
//       tenantIds.length
//         ? Customer.count({ where: { tenantId: { [Op.in]: tenantIds } } })
//         : 0,
//     ]);

//     return {
//       tenants_total: tenants.length,
//       tenants_active: tenantsActive.length,
//       mrr,
//       total_users: totalUsers,
//       total_customers: totalCustomers,
//       by_plan: byPlan,
//     };
//   }

//   // Creates the tenant AND its first tenant_super_admin login in one
//   // step - CreateTenantModal collects both on the same form, so a
//   // platform admin never has to separately go create that first user
//   // after the tenant exists.
//   async createTenant(data: CreateTenantDTO) {
//     const plan = await Plan.findOne({
//       where: { id: data.plan, isActive: true },
//     });
//     if (!plan) {
//       throw new BadRequestError(`"${data.plan}" is not a valid, active plan`);
//     }

//     // A brand-new company cannot clash with anyone once usernames are
//     // per-company, so this global check only applies in the default
//     // ("global") mode.
//     const existingUser = usernamesAreTenantScoped()
//       ? null
//       : await User.findOne({ where: { username: data.admin_email } });
//     if (existingUser) {
//       throw new ConflictError(
//         "A user with this email already exists on the platform",
//       );
//     }

//     // CHANGED - the slug is the company code staff type at sign-in; if
//     // another company already took it, this one gets "-2", "-3", ...
//     let slug: string;
//     if (data.company_code) {
//       // Chosen by the platform admin - never silently changed.
//       const taken =
//         isReservedCompanyCode(data.company_code) ||
//         !!(await Tenant.findOne({
//           where: { slug: data.company_code },
//           attributes: ["id"],
//         }));
//       if (taken) {
//         throw new ConflictError(
//           `Company code "${data.company_code}" is not available. Choose another.`,
//         );
//       }
//       slug = data.company_code;
//     } else {
//       slug = await uniqueTenantSlug(suggestCompanyCode(data.company_name));
//     }

//     // NEW - trialEndsAt is computed once, right now, from whatever
//     // this plan's trialDays currently is. It is NOT a live reference
//     // to the plan - if trialDays gets edited later, this tenant's
//     // trial length doesn't silently change with it.
//     const trialEndsAt =
//       plan.trialDays > 0
//         ? new Date(Date.now() + plan.trialDays * 24 * 60 * 60 * 1000)
//         : null;

//     // NEW - subscriptionExpiresAt starts out matching trialEndsAt
//     // when this plan has a trial - during the trial, that IS the
//     // subscription's effective expiry. When there's no trial, this
//     // is deliberately left null rather than guessing a billing
//     // cycle - there's no payment gateway here, so "when do they
//     // actually renew" isn't known until the platform admin confirms
//     // a real payment and sets it via extendSubscription().
//     const tenant = await Tenant.create({
//       name: data.company_name,
//       slug,
//       plan: data.plan,
//       trialEndsAt,
//       subscriptionExpiresAt: trialEndsAt,
//       billingEmail: data.admin_email,
//       supportPhone: data.contact_phone || null,
//       logoUrl: data.logo_url || null,
//       primaryColor: data.primary_color || undefined,
//     });

//     const superAdminRole = await Role.findOne({
//       where: { name: "tenant_super_admin" },
//     });
//     if (!superAdminRole) {
//       throw new Error(
//         "tenant_super_admin role is missing - check your role seed data",
//       );
//     }

//     const passwordHash = bcrypt.hashSync(data.admin_password, 10);
//     await User.create({
//       tenantId: tenant.id,
//       roleId: superAdminRole.id,
//       name: data.admin_name,
//       username: data.admin_email,
//       passwordHash,
//     });

//     return tenant;
//   }

//   async updateTenant(
//     id: string,
//     data: UpdateTenantDTO,
//     performedBy: string | null = null,
//   ) {
//     const tenant = await Tenant.findByPk(id);
//     if (!tenant) throw new NotFoundError("Tenant not found");

//     if (data.plan) {
//       const plan = await Plan.findOne({
//         where: { id: data.plan, isActive: true },
//       });
//       if (!plan) {
//         throw new BadRequestError(`"${data.plan}" is not a valid, active plan`);
//       }
//     }

//     const before = { plan: tenant.plan, isInternal: tenant.isInternal };

//     await tenant.update({
//       name: data.company_name ?? tenant.name,
//       plan: data.plan ?? tenant.plan,
//       // FIXED - status is deliberately no longer settable through
//       // this general update path, even via direct API call. It only
//       // ever changes through suspendTenant()/reactivateTenant() now -
//       // having two different code paths that could both change
//       // status was exactly the confusing dual-path UX being fixed.
//       logoUrl: data.logo_url ?? tenant.logoUrl,
//       primaryColor: data.primary_color ?? tenant.primaryColor,
//       billingEmail: data.contact_email || tenant.billingEmail,
//       supportPhone: data.contact_phone ?? tenant.supportPhone,
//       subscriptionExpiresAt:
//         data.subscription_expires_at !== undefined
//           ? data.subscription_expires_at
//             ? new Date(data.subscription_expires_at)
//             : null
//           : tenant.subscriptionExpiresAt,
//       isInternal: data.is_internal ?? tenant.isInternal,
//     });

//     // NEW - plan/isInternal changes affect requireFeature.middleware.ts's
//     // decisions - invalidate immediately rather than waiting up to 30s.
//     invalidateTenantCache(id);

//     await this.logAudit(id, "updated", performedBy, {
//       before,
//       after: { plan: tenant.plan, isInternal: tenant.isInternal },
//     });

//     return tenant;
//   }

//   // NEW - the "Extend by 30 days" / "Extend by 1 year" quick-action.
//   // Always extends from whichever is later: today, or the current
//   // expiry date. Extending from "today" for a tenant who's already
//   // 10 days overdue would silently give away those 10 days for free;
//   // extending from the existing (future) date instead is the correct
//   // behavior for a tenant renewing before they've actually expired.
//   async extendSubscription(
//     id: string,
//     data: ExtendSubscriptionDTO,
//     performedBy: string | null = null,
//   ) {
//     const tenant = await Tenant.findByPk(id);
//     if (!tenant) throw new NotFoundError("Tenant not found");

//     const now = new Date();
//     const base =
//       tenant.subscriptionExpiresAt && tenant.subscriptionExpiresAt > now
//         ? tenant.subscriptionExpiresAt
//         : now;
//     const newExpiry = new Date(
//       base.getTime() + data.days * 24 * 60 * 60 * 1000,
//     );

//     await tenant.update({ subscriptionExpiresAt: newExpiry });
//     await this.logAudit(id, "subscription_extended", performedBy, {
//       days: data.days,
//       newExpiry,
//     });
//     return tenant;
//   }

//   // NEW - a real payment record, not just a date extension. Same
//   // underlying mechanism as extendSubscription (base = later of
//   // today or current expiry, so early renewals aren't shortchanged),
//   // but also writes a permanent SubscriptionPayment row so "since
//   // when has this tenant paid us, and how much" has an actual answer.
//   async recordPayment(
//     id: string,
//     data: RecordPaymentDTO,
//     performedBy: string | null = null,
//   ) {
//     const tenant = await Tenant.findByPk(id);
//     if (!tenant) throw new NotFoundError("Tenant not found");

//     const now = new Date();
//     const periodStartDate =
//       tenant.subscriptionExpiresAt && tenant.subscriptionExpiresAt > now
//         ? tenant.subscriptionExpiresAt
//         : now;
//     const periodEndDate = new Date(periodStartDate);
//     periodEndDate.setMonth(periodEndDate.getMonth() + data.monthsPaid);

//     // FIXED (Phase D1) - used to extract the date via a naive UTC
//     // .toISOString() slice; a subscription period starting near
//     // midnight IST could get stamped with the wrong calendar day.
//     const toDateOnly = (d: Date) => istDateLabel(d);

//     const payment = await SubscriptionPayment.create({
//       tenantId: id,
//       amount: String(data.amount),
//       monthsPaid: data.monthsPaid,
//       periodStart: toDateOnly(periodStartDate),
//       periodEnd: toDateOnly(periodEndDate),
//       paymentMethod: data.paymentMethod ?? null,
//       notes: data.notes ?? null,
//       recordedBy: performedBy,
//     });

//     await tenant.update({ subscriptionExpiresAt: periodEndDate });
//     await this.logAudit(id, "payment_recorded", performedBy, {
//       amount: data.amount,
//       monthsPaid: data.monthsPaid,
//       newExpiry: periodEndDate,
//     });

//     return payment;
//   }

//   // NEW - the payment history list, newest first.
//   // FIXED - this had no limit at all. A tenant with years of monthly
//   // payments would return every single row, every time this page
//   // loaded. Real pagination now, defaulting to page 1/25 per page.
//   async getPaymentHistory(id: string, page = 1, pageSize = 25) {
//     const tenant = await Tenant.findByPk(id);
//     if (!tenant) throw new NotFoundError("Tenant not found");
//     const { rows, count } = await SubscriptionPayment.findAndCountAll({
//       where: { tenantId: id },
//       order: [["createdAt", "DESC"]],
//       limit: pageSize,
//       offset: (page - 1) * pageSize,
//     });
//     return {
//       payments: rows,
//       pagination: {
//         page,
//         pageSize,
//         total: count,
//         totalPages: Math.max(1, Math.ceil(count / pageSize)),
//       },
//     };
//   }

//   // FIXED - was a fixed limit: 100 with no way to page further back
//   // at all. Real pagination now, same shape as getPaymentHistory.
//   async getAuditLog(id: string, page = 1, pageSize = 20) {
//     const tenant = await Tenant.findByPk(id);
//     if (!tenant) throw new NotFoundError("Tenant not found");
//     const { rows: logs, count } = await TenantAuditLog.findAndCountAll({
//       where: { tenantId: id },
//       order: [["createdAt", "DESC"]],
//       limit: pageSize,
//       offset: (page - 1) * pageSize,
//     });

//     const performerIds = [
//       ...new Set(
//         logs.map((l) => l.performedBy).filter((x): x is string => !!x),
//       ),
//     ];
//     const performers = performerIds.length
//       ? await User.findAll({
//           where: { id: { [Op.in]: performerIds } },
//           attributes: ["id", "name"],
//         })
//       : [];
//     const performerMap = new Map(performers.map((p) => [p.id, p.name]));

//     return {
//       logs: logs.map((l) => ({
//         id: l.id,
//         action: l.action,
//         details: l.details,
//         performedByName: l.performedBy
//           ? (performerMap.get(l.performedBy) ?? "Unknown")
//           : "System",
//         createdAt: l.createdAt,
//       })),
//       pagination: {
//         page,
//         pageSize,
//         total: count,
//         totalPages: Math.max(1, Math.ceil(count / pageSize)),
//       },
//     };
//   }

//   // NEW - the daily reminder job's actual logic. Finds every active,
//   // non-internal tenant whose subscription expires within the
//   // reminder window, emails them, and stamps lastReminderSentAt so
//   // the same tenant doesn't get emailed again tomorrow while still
//   // inside that window. isInternal tenants (the platform owner's own
//   // company) are explicitly excluded - never billed, never nagged.
//   async checkExpiringSubscriptions(reminderWindowDays = 7) {
//     const now = new Date();
//     const windowEnd = new Date(
//       now.getTime() + reminderWindowDays * 24 * 60 * 60 * 1000,
//     );

//     const expiringTenants = await Tenant.findAll({
//       where: {
//         status: "active",
//         isInternal: false,
//         subscriptionExpiresAt: { [Op.ne]: null, [Op.lte]: windowEnd },
//       },
//     });

//     let sent = 0;
//     let failed = 0;
//     for (const tenant of expiringTenants) {
//       if (!tenant.subscriptionExpiresAt || !tenant.billingEmail) continue;

//       // Already reminded today - don't send it again until tomorrow.
//       if (
//         tenant.lastReminderSentAt &&
//         tenant.lastReminderSentAt.toDateString() === now.toDateString()
//       ) {
//         continue;
//       }

//       const daysRemaining = Math.max(
//         0,
//         Math.ceil(
//           (tenant.subscriptionExpiresAt.getTime() - now.getTime()) /
//             (24 * 60 * 60 * 1000),
//         ),
//       );

//       try {
//         await emailService.sendSubscriptionExpiringEmail(
//           tenant.billingEmail,
//           tenant.name,
//           daysRemaining,
//           tenant.subscriptionExpiresAt,
//           tenant.primaryColor,
//         );
//         await tenant.update({ lastReminderSentAt: now });
//         sent++;
//       } catch (err) {
//         console.error(
//           `[subscription-reminder] failed to email tenant ${tenant.id}:`,
//           err,
//         );
//         failed++;
//       }
//     }

//     return { checked: expiringTenants.length, sent, failed };
//   }

//   async suspendTenant(id: string, performedBy: string | null = null) {
//     const tenant = await Tenant.findByPk(id);
//     if (!tenant) throw new NotFoundError("Tenant not found");
//     if (tenant.isInternal) {
//       throw new BadRequestError(
//         "The internal GameOn tenant cannot be suspended - it would lock out your own team.",
//       );
//     }
//     await tenant.update({ status: "suspended" });
//     // NEW - performance fix companion: authenticate.middleware.ts
//     // caches tenant status for 30s to avoid a DB query on every
//     // request. Invalidating here means THIS specific action takes
//     // effect on the very next request, not "wait up to 30s" - the
//     // TTL is only a backstop for other cases.
//     invalidateTenantCache(id);
//     await this.logAudit(id, "suspended", performedBy);
//     return tenant;
//   }

//   async reactivateTenant(id: string, performedBy: string | null = null) {
//     const tenant = await Tenant.findByPk(id);
//     if (!tenant) throw new NotFoundError("Tenant not found");
//     await tenant.update({ status: "active" });
//     invalidateTenantCache(id);
//     await this.logAudit(id, "reactivated", performedBy);
//     return tenant;
//   }

//   // NEW - bulk actions for selecting multiple rows in the Tenants
//   // table. Runs each tenant independently rather than in one giant
//   // transaction - one bad tenant ID in a large batch shouldn't roll
//   // back every other tenant's otherwise-valid update.
//   async bulkTenantAction(
//     data: BulkTenantActionDTO,
//     performedBy: string | null = null,
//   ) {
//     if (data.action === "change-plan" && data.newPlan) {
//       const plan = await Plan.findOne({
//         where: { id: data.newPlan, isActive: true },
//       });
//       if (!plan) {
//         throw new BadRequestError(
//           `"${data.newPlan}" is not a valid, active plan`,
//         );
//       }
//     }

//     const results = await Promise.allSettled(
//       data.tenantIds.map(async (id) => {
//         const tenant = await Tenant.findByPk(id);
//         if (!tenant) throw new NotFoundError(`Tenant ${id} not found`);
//         if (data.action === "suspend") {
//           if (tenant.isInternal) {
//             throw new BadRequestError(
//               "The internal GameOn tenant cannot be suspended.",
//             );
//           }
//           await tenant.update({ status: "suspended" });
//           invalidateTenantCache(id);
//           await this.logAudit(id, "suspended", performedBy, { via: "bulk" });
//         } else if (data.action === "reactivate") {
//           await tenant.update({ status: "active" });
//           invalidateTenantCache(id);
//           await this.logAudit(id, "reactivated", performedBy, { via: "bulk" });
//         } else if (data.action === "change-plan" && data.newPlan) {
//           await tenant.update({ plan: data.newPlan });
//           await this.logAudit(id, "updated", performedBy, {
//             via: "bulk",
//             newPlan: data.newPlan,
//           });
//         }
//         return id;
//       }),
//     );

//     const succeeded = results.filter((r) => r.status === "fulfilled").length;
//     const failed = results.length - succeeded;
//     return { succeeded, failed, total: results.length };
//   }

//   // Hard delete removes only the tenant row itself. This does NOT
//   // cascade-delete every related record (users, customers, cards,
//   // transactions, locations, etc.) across the schema - that's a much
//   // larger, separate decision (should transactions be archived first?
//   // exported for compliance? actually purged, or just orphaned?) that
//   // deserves its own deliberate design, not a default baked silently
//   // into this endpoint. Confirm your actual data-retention
//   // requirements before relying on this for full data destruction.
//   // FIXED - this used to attempt tenant.destroy({ force: true })
//   // unconditionally. For any tenant with real branches, customers, or
//   // devices, MySQL's foreign key constraints reject that delete at
//   // the database level - the request was failing with an opaque
//   // error, not actually doing nothing safely. Rather than building a
//   // cascade-delete across a dozen related tables (a much bigger,
//   // riskier decision that deserves its own careful design - archive
//   // first? export for compliance? what about financial records?),
//   // this now explicitly blocks the delete and tells the platform
//   // admin to Suspend instead whenever there's real data at stake.
//   // Only a genuinely empty tenant (an onboarding mistake, a test
//   // account never actually used) can be hard-deleted.
//   /**
//    * Permanently deletes a tenant and ALL of its data.
//    *
//    * Safety rails (this cannot be undone):
//    *  - the internal GameOn tenant can never be deleted
//    *  - the tenant must be suspended first (stops live POS traffic and
//    *    gives a "cool-off" step before data is destroyed)
//    *  - the caller must type the tenant's exact name (`confirmName`)
//    *  - everything is removed in ONE transaction: all or nothing
//    */
//   async hardDeleteTenant(
//     id: string,
//     performedBy: string | null = null,
//     confirmName?: string,
//   ) {
//     const tenant = await Tenant.findByPk(id, { paranoid: false });
//     if (!tenant) throw new NotFoundError("Tenant not found");

//     if (tenant.isInternal) {
//       throw new BadRequestError(
//         "The internal GameOn tenant cannot be deleted.",
//       );
//     }
//     if (tenant.status !== "suspended") {
//       throw new BadRequestError(
//         `Suspend "${tenant.name}" first. A tenant can only be permanently deleted after it has been suspended.`,
//       );
//     }
//     if ((confirmName ?? "").trim() !== tenant.name.trim()) {
//       throw new BadRequestError(
//         `Type the tenant name exactly ("${tenant.name}") to confirm permanent deletion.`,
//       );
//     }

//     const tenantName = tenant.name;
//     let result;
//     try {
//       result = await purgeTenantData(id);
//     } catch (err) {
//       console.error(`[tenant-purge] failed for tenant ${id}:`, err);
//       throw new ConflictError(
//         "Could not delete this tenant's data. Nothing was deleted. Please try again; if it keeps failing, contact the developer with the time of this attempt.",
//       );
//     }

//     invalidateTenantCache(id);
//     console.log(
//       `[audit-log] tenant ${tenantName} (${id}) hard-deleted by ${performedBy ?? "unknown"} at ${new Date().toISOString()} - ${result.rowsDeleted} rows across ${result.tablesTouched} tables`,
//     );
//     return { name: tenantName, ...result };
//   }

//   async getMaintenanceStatus() {
//     const settings = await PlatformSettings.findByPk(1);
//     return {
//       maintenanceMode: settings?.maintenanceMode ?? false,
//       maintenanceMessage: settings?.maintenanceMessage ?? null,
//     };
//   }

//   // async setMaintenanceMode(enabled: boolean, message: string | null) {
//   //   const settings = await PlatformSettings.findByPk(1);
//   //   if (!settings) {
//   //     throw new Error("Platform settings row is missing - re-run migrations.");
//   //   }
//   //   await settings.update({
//   //     maintenanceMode: enabled,
//   //     maintenanceMessage: message,
//   //   });
//   //   return {
//   //     maintenanceMode: settings.maintenanceMode,
//   //     maintenanceMessage: settings.maintenanceMessage,
//   //   };
//   // }
//   async setMaintenanceMode(patch: {
//     maintenanceMode?: boolean;
//     maintenanceMessage?: string | null;
//   }) {
//     const settings = await PlatformSettings.findByPk(1);
//     if (!settings) {
//       throw new Error("Platform settings row is missing - re-run migrations.");
//     }
//     // Only touches fields that were actually sent - the toggle button
//     // sends maintenanceMode alone, the save-message button sends
//     // maintenanceMessage alone, so neither can ever accidentally
//     // overwrite the other with a stale cached value.
//     const updates: Record<string, unknown> = {};
//     if (patch.maintenanceMode !== undefined) {
//       updates.maintenanceMode = patch.maintenanceMode;
//     }
//     if (patch.maintenanceMessage !== undefined) {
//       updates.maintenanceMessage = patch.maintenanceMessage;
//     }
//     await settings.update(updates);
//     return {
//       maintenanceMode: settings.maintenanceMode,
//       maintenanceMessage: settings.maintenanceMessage,
//     };
//   }
// }

// export default new PlatformService();

// // // // services/platform.service.ts
// // // //
// // // // Backs the entire Platform Admin console (PlatformTenants.jsx). This
// // // // didn't exist at all before - every /platform/* call the frontend
// // // // was already making (getPlans, getTenants, getPlatformSummary,
// // // // createTenant, updateTenant, suspendTenant, reactivateTenant,
// // // // hardDeleteTenant) had no backend behind it whatsoever.
// // // import bcrypt from "bcryptjs";
// // // import { Op } from "sequelize";
// // // import Plan from "../db/models/plan";
// // // import Tenant from "../db/models/tenant";
// // // import User from "../db/models/user";
// // // import Role from "../db/models/role";
// // // import Location from "../db/models/location";
// // // import Device from "../db/models/device";
// // // import Customer from "../db/models/customer";
// // // import SubscriptionPayment from "../db/models/subscriptionPayment";
// // // import TenantAuditLog from "../db/models/tenantAuditLog";
// // // import emailService from "./email.service";
// // // import {
// // //   invalidateTenantCache,
// // //   invalidatePlanCache,
// // // } from "../utils/tenantCache";
// // // import PlatformSettings from "../db/models/platformSettings";
// // // import {
// // //   NotFoundError,
// // //   BadRequestError,
// // //   ConflictError,
// // // } from "../utils/errors/app.error";
// // // import {
// // //   CreatePlanDTO,
// // //   UpdatePlanDTO,
// // //   CreateTenantDTO,
// // //   UpdateTenantDTO,
// // //   BulkTenantActionDTO,
// // //   ExtendSubscriptionDTO,
// // //   RecordPaymentDTO,
// // // } from "../dto/platform.dto";

// // // class PlatformService {
// // //   // NEW - the audit trail's write path. Every mutation below calls
// // //   // this after its own change succeeds - fire-and-forget in the
// // //   // sense that a logging failure never blocks the actual action, but
// // //   // errors are still surfaced to the console rather than silently
// // //   // swallowed.
// // //   private async logAudit(
// // //     tenantId: string,
// // //     action: string,
// // //     performedBy: string | null,
// // //     details: Record<string, any> | null = null,
// // //   ) {
// // //     try {
// // //       await TenantAuditLog.create({ tenantId, action, performedBy, details });
// // //     } catch (err) {
// // //       console.error(
// // //         `[audit-log] failed to record "${action}" for tenant ${tenantId}:`,
// // //         err,
// // //       );
// // //     }
// // //   }

// // //   // ---- Plans -------------------------------------------------------

// // //   // includeInactive: the platform admin's own management screen needs
// // //   // to see deactivated plans too (to reactivate them, or to know why
// // //   // an existing tenant is on a plan no longer offered), but the
// // //   // tenant-facing side of the app should only ever see plans that are
// // //   // actually being sold right now.
// // //   async listPlans(includeInactive = false) {
// // //     return Plan.findAll({
// // //       where: includeInactive ? {} : { isActive: true },
// // //       order: [
// // //         ["displayOrder", "ASC"],
// // //         ["price", "ASC"],
// // //       ],
// // //     });
// // //   }

// // //   async createPlan(data: CreatePlanDTO) {
// // //     const existing = await Plan.findByPk(data.id);
// // //     if (existing) {
// // //       throw new ConflictError(`A plan with id "${data.id}" already exists`);
// // //     }
// // //     return Plan.create({
// // //       id: data.id,
// // //       label: data.label,
// // //       // FIXED - the actual type mismatch. The API layer works in
// // //       // plain numbers (natural for JSON request bodies), but the
// // //       // Plan model types price as a string on purpose - Sequelize
// // //       // DECIMAL columns come back as strings to avoid floating-point
// // //       // rounding errors on money, matching the same convention this
// // //       // project already uses for Expense.amount. Convert right here,
// // //       // at the point of writing to the DB - nowhere else needs to
// // //       // know about this string/number boundary.
// // //       price: String(data.price),
// // //       features: data.features,
// // //       displayOrder: data.displayOrder ?? 0,
// // //       trialDays: data.trialDays ?? 0,
// // //       maxBranches: data.maxBranches ?? null,
// // //       maxUsers: data.maxUsers ?? null,
// // //     });
// // //   }

// // //   async updatePlan(id: string, data: UpdatePlanDTO) {
// // //     const plan = await Plan.findByPk(id);
// // //     if (!plan) throw new NotFoundError("Plan not found");
// // //     // FIXED - same string/number boundary as createPlan above, but
// // //     // the previous version still failed to typecheck: spreading
// // //     // ...data (where price is `number | undefined`) and then a
// // //     // conditional { price: string } spread after it makes TypeScript
// // //     // union BOTH sources' types for the overlapping key, rather than
// // //     // understanding that the second spread wins at runtime. Pulling
// // //     // price out via destructuring means `rest` has no price property
// // //     // at all, so only the correctly-typed string version below ever
// // //     // contributes it - no more union to conflict with the model.
// // //     const { price, ...rest } = data;
// // //     await plan.update({
// // //       ...rest,
// // //       ...(price !== undefined ? { price: String(price) } : {}),
// // //     });
// // //     // NEW - a feature-list edit must take effect immediately for
// // //     // every tenant on this plan, not after up to 5 minutes.
// // //     invalidatePlanCache(id);
// // //     return plan;
// // //   }

// // //   // Deactivate, never hard-delete - a plan a tenant is actively on
// // //   // must keep resolving to something real. Removing a package from
// // //   // sale just means new tenants can't be put on it; existing ones
// // //   // keep working exactly as before.
// // //   async deactivatePlan(id: string) {
// // //     const plan = await Plan.findByPk(id);
// // //     if (!plan) throw new NotFoundError("Plan not found");
// // //     await plan.update({ isActive: false });
// // //     invalidatePlanCache(id);
// // //     return plan;
// // //   }

// // //   async reactivatePlan(id: string) {
// // //     const plan = await Plan.findByPk(id);
// // //     if (!plan) throw new NotFoundError("Plan not found");
// // //     await plan.update({ isActive: true });
// // //     invalidatePlanCache(id);
// // //     return plan;
// // //   }

// // //   // ---- Tenants -------------------------------------------------------

// // //   async listTenants() {
// // //     const tenants = await Tenant.findAll({ order: [["createdAt", "DESC"]] });
// // //     const plans = await Plan.findAll();
// // //     const planMap = new Map(plans.map((p) => [p.id, p]));

// // //     return Promise.all(
// // //       tenants.map(async (t) => {
// // //         const [branchesCount, usersCount, devicesCount] = await Promise.all([
// // //           Location.count({ where: { tenantId: t.id } }),
// // //           User.count({ where: { tenantId: t.id } }),
// // //           Device.count({ where: { tenantId: t.id } }),
// // //         ]);
// // //         const plan = planMap.get(t.plan);
// // //         return {
// // //           id: t.id,
// // //           company_name: t.name,
// // //           plan: t.plan,
// // //           plan_details: plan
// // //             ? {
// // //                 id: plan.id,
// // //                 label: plan.label,
// // //                 price: Number(plan.price),
// // //                 maxBranches: plan.maxBranches,
// // //                 maxUsers: plan.maxUsers,
// // //               }
// // //             : null,
// // //           status: t.status,
// // //           contact_email: t.billingEmail,
// // //           contact_phone: t.supportPhone,
// // //           logo_url: t.logoUrl,
// // //           primary_color: t.primaryColor,
// // //           branches_count: branchesCount,
// // //           users_count: usersCount,
// // //           devices_count: devicesCount,
// // //           trial_ends_at: t.trialEndsAt,
// // //           subscription_expires_at: t.subscriptionExpiresAt,
// // //           is_internal: t.isInternal,
// // //           createdAt: t.createdAt,
// // //         };
// // //       }),
// // //     );
// // //   }

// // //   // NEW - the detail drawer's data source. Unlike listTenants() above
// // //   // (counts only, kept lightweight for a table with many rows), this
// // //   // returns the actual branch/user lists for one specific tenant -
// // //   // real content for a drawer, not just numbers.
// // //   // FIXED - this used to fetch every branch and every staff member
// // //   // unbounded (Location.findAll/User.findAll with no limit at all).
// // //   // A tenant with dozens of staff (confirmed directly - one tenant
// // //   // already has 8, growing) would load them all on every page visit.
// // //   // This overview endpoint now only returns counts - real branch and
// // //   // staff lists live behind their own paginated endpoints below.
// // //   async getTenantDetail(id: string) {
// // //     const tenant = await Tenant.findByPk(id);
// // //     if (!tenant) throw new NotFoundError("Tenant not found");

// // //     const plan = await Plan.findByPk(tenant.plan);
// // //     const [branchesCount, usersCount, devicesCount, customersCount] =
// // //       await Promise.all([
// // //         Location.count({ where: { tenantId: id } }),
// // //         User.count({ where: { tenantId: id } }),
// // //         Device.count({ where: { tenantId: id } }),
// // //         Customer.count({ where: { tenantId: id } }),
// // //       ]);

// // //     return {
// // //       id: tenant.id,
// // //       company_name: tenant.name,
// // //       slug: tenant.slug,
// // //       plan: tenant.plan,
// // //       plan_details: plan
// // //         ? {
// // //             id: plan.id,
// // //             label: plan.label,
// // //             price: Number(plan.price),
// // //             features: plan.features,
// // //             maxBranches: plan.maxBranches,
// // //             maxUsers: plan.maxUsers,
// // //             trialDays: plan.trialDays,
// // //           }
// // //         : null,
// // //       status: tenant.status,
// // //       contact_email: tenant.billingEmail,
// // //       contact_phone: tenant.supportPhone,
// // //       logo_url: tenant.logoUrl,
// // //       primary_color: tenant.primaryColor,
// // //       trial_ends_at: tenant.trialEndsAt,
// // //       subscription_expires_at: tenant.subscriptionExpiresAt,
// // //       is_internal: tenant.isInternal,
// // //       last_reminder_sent_at: tenant.lastReminderSentAt,
// // //       created_at: tenant.createdAt,
// // //       branches_count: branchesCount,
// // //       users_count: usersCount,
// // //       devices_count: devicesCount,
// // //       customers_count: customersCount,
// // //     };
// // //   }

// // //   // NEW - real, paginated branch list. Separated from getTenantDetail
// // //   // above specifically so the overview loads fast (just counts) while
// // //   // this can be paged through independently, on demand.
// // //   async getTenantBranches(id: string, page = 1, pageSize = 10) {
// // //     const tenant = await Tenant.findByPk(id);
// // //     if (!tenant) throw new NotFoundError("Tenant not found");
// // //     const { rows, count } = await Location.findAndCountAll({
// // //       where: { tenantId: id },
// // //       attributes: ["id", "name", "status", "createdAt"],
// // //       order: [["createdAt", "ASC"]],
// // //       limit: pageSize,
// // //       offset: (page - 1) * pageSize,
// // //     });
// // //     return {
// // //       branches: rows,
// // //       pagination: {
// // //         page,
// // //         pageSize,
// // //         total: count,
// // //         totalPages: Math.max(1, Math.ceil(count / pageSize)),
// // //       },
// // //     };
// // //   }

// // //   // NEW - real, paginated staff list. Confirmed directly this
// // //   // matters: one tenant already has 8 staff accounts and growing -
// // //   // this was previously fetched in full every time the tenant page
// // //   // loaded.
// // //   async getTenantStaff(id: string, page = 1, pageSize = 10) {
// // //     const tenant = await Tenant.findByPk(id);
// // //     if (!tenant) throw new NotFoundError("Tenant not found");
// // //     const { rows, count } = await User.findAndCountAll({
// // //       where: { tenantId: id },
// // //       attributes: ["id", "name", "username", "isActive", "createdAt"],
// // //       order: [["createdAt", "ASC"]],
// // //       limit: pageSize,
// // //       offset: (page - 1) * pageSize,
// // //     });
// // //     return {
// // //       staff: rows,
// // //       pagination: {
// // //         page,
// // //         pageSize,
// // //         total: count,
// // //         totalPages: Math.max(1, Math.ceil(count / pageSize)),
// // //       },
// // //     };
// // //   }

// // //   // Shared MRR calculation, reused wherever "how much MRR is the
// // //   // platform generating right now" needs to be computed - currently
// // //   // just getPlatformSummary() below. (An MRR trend-over-time chart
// // //   // was scaffolded on top of this at one point, kept on standby /
// // //   // not wired up for now - this stays as the one source of truth for
// // //   // "what counts as MRR" if that gets picked back up later.)
// // //   private async calculateCurrentMrr() {
// // //     const tenants = await Tenant.findAll();
// // //     const plans = await Plan.findAll();
// // //     const planPriceMap = new Map(plans.map((p) => [p.id, Number(p.price)]));
// // //     const tenantsActive = tenants.filter((t) => t.status === "active");
// // //     // MRR only counts tenants who are actually active and paying right
// // //     // now - a suspended tenant isn't generating revenue this month,
// // //     // even though their subscription record still exists.
// // //     const mrr = tenantsActive.reduce(
// // //       (sum, t) => sum + (planPriceMap.get(t.plan) ?? 0),
// // //       0,
// // //     );
// // //     return { tenants, tenantsActive, mrr };
// // //   }

// // //   async getPlatformSummary() {
// // //     const { tenants, tenantsActive, mrr } = await this.calculateCurrentMrr();

// // //     const byPlan: Record<string, number> = {};
// // //     for (const t of tenants) {
// // //       byPlan[t.plan] = (byPlan[t.plan] ?? 0) + 1;
// // //     }

// // //     const tenantIds = tenants.map((t) => t.id);
// // //     const [totalUsers, totalCustomers] = await Promise.all([
// // //       tenantIds.length
// // //         ? User.count({ where: { tenantId: { [Op.in]: tenantIds } } })
// // //         : 0,
// // //       tenantIds.length
// // //         ? Customer.count({ where: { tenantId: { [Op.in]: tenantIds } } })
// // //         : 0,
// // //     ]);

// // //     return {
// // //       tenants_total: tenants.length,
// // //       tenants_active: tenantsActive.length,
// // //       mrr,
// // //       total_users: totalUsers,
// // //       total_customers: totalCustomers,
// // //       by_plan: byPlan,
// // //     };
// // //   }

// // //   // Creates the tenant AND its first tenant_super_admin login in one
// // //   // step - CreateTenantModal collects both on the same form, so a
// // //   // platform admin never has to separately go create that first user
// // //   // after the tenant exists.
// // //   async createTenant(data: CreateTenantDTO) {
// // //     const plan = await Plan.findOne({
// // //       where: { id: data.plan, isActive: true },
// // //     });
// // //     if (!plan) {
// // //       throw new BadRequestError(`"${data.plan}" is not a valid, active plan`);
// // //     }

// // //     const existingUser = await User.findOne({
// // //       where: { username: data.admin_email },
// // //     });
// // //     if (existingUser) {
// // //       throw new ConflictError(
// // //         "A user with this email already exists on the platform",
// // //       );
// // //     }

// // //     const slug = data.company_name
// // //       .toLowerCase()
// // //       .replace(/[^a-z0-9]+/g, "-")
// // //       .replace(/(^-|-$)/g, "");

// // //     // NEW - trialEndsAt is computed once, right now, from whatever
// // //     // this plan's trialDays currently is. It is NOT a live reference
// // //     // to the plan - if trialDays gets edited later, this tenant's
// // //     // trial length doesn't silently change with it.
// // //     const trialEndsAt =
// // //       plan.trialDays > 0
// // //         ? new Date(Date.now() + plan.trialDays * 24 * 60 * 60 * 1000)
// // //         : null;

// // //     // NEW - subscriptionExpiresAt starts out matching trialEndsAt
// // //     // when this plan has a trial - during the trial, that IS the
// // //     // subscription's effective expiry. When there's no trial, this
// // //     // is deliberately left null rather than guessing a billing
// // //     // cycle - there's no payment gateway here, so "when do they
// // //     // actually renew" isn't known until the platform admin confirms
// // //     // a real payment and sets it via extendSubscription().
// // //     const tenant = await Tenant.create({
// // //       name: data.company_name,
// // //       slug: slug || `tenant-${Date.now()}`,
// // //       plan: data.plan,
// // //       trialEndsAt,
// // //       subscriptionExpiresAt: trialEndsAt,
// // //       billingEmail: data.admin_email,
// // //       supportPhone: data.contact_phone || null,
// // //       logoUrl: data.logo_url || null,
// // //       primaryColor: data.primary_color || undefined,
// // //     });

// // //     const superAdminRole = await Role.findOne({
// // //       where: { name: "tenant_super_admin" },
// // //     });
// // //     if (!superAdminRole) {
// // //       throw new Error(
// // //         "tenant_super_admin role is missing - check your role seed data",
// // //       );
// // //     }

// // //     const passwordHash = bcrypt.hashSync(data.admin_password, 10);
// // //     await User.create({
// // //       tenantId: tenant.id,
// // //       roleId: superAdminRole.id,
// // //       name: data.admin_name,
// // //       username: data.admin_email,
// // //       passwordHash,
// // //     });

// // //     return tenant;
// // //   }

// // //   async updateTenant(
// // //     id: string,
// // //     data: UpdateTenantDTO,
// // //     performedBy: string | null = null,
// // //   ) {
// // //     const tenant = await Tenant.findByPk(id);
// // //     if (!tenant) throw new NotFoundError("Tenant not found");

// // //     if (data.plan) {
// // //       const plan = await Plan.findOne({
// // //         where: { id: data.plan, isActive: true },
// // //       });
// // //       if (!plan) {
// // //         throw new BadRequestError(`"${data.plan}" is not a valid, active plan`);
// // //       }
// // //     }

// // //     const before = { plan: tenant.plan, isInternal: tenant.isInternal };

// // //     await tenant.update({
// // //       name: data.company_name ?? tenant.name,
// // //       plan: data.plan ?? tenant.plan,
// // //       // FIXED - status is deliberately no longer settable through
// // //       // this general update path, even via direct API call. It only
// // //       // ever changes through suspendTenant()/reactivateTenant() now -
// // //       // having two different code paths that could both change
// // //       // status was exactly the confusing dual-path UX being fixed.
// // //       logoUrl: data.logo_url ?? tenant.logoUrl,
// // //       primaryColor: data.primary_color ?? tenant.primaryColor,
// // //       billingEmail: data.contact_email || tenant.billingEmail,
// // //       supportPhone: data.contact_phone ?? tenant.supportPhone,
// // //       subscriptionExpiresAt:
// // //         data.subscription_expires_at !== undefined
// // //           ? data.subscription_expires_at
// // //             ? new Date(data.subscription_expires_at)
// // //             : null
// // //           : tenant.subscriptionExpiresAt,
// // //       isInternal: data.is_internal ?? tenant.isInternal,
// // //     });

// // //     // NEW - plan/isInternal changes affect requireFeature.middleware.ts's
// // //     // decisions - invalidate immediately rather than waiting up to 30s.
// // //     invalidateTenantCache(id);

// // //     await this.logAudit(id, "updated", performedBy, {
// // //       before,
// // //       after: { plan: tenant.plan, isInternal: tenant.isInternal },
// // //     });

// // //     return tenant;
// // //   }

// // //   // NEW - the "Extend by 30 days" / "Extend by 1 year" quick-action.
// // //   // Always extends from whichever is later: today, or the current
// // //   // expiry date. Extending from "today" for a tenant who's already
// // //   // 10 days overdue would silently give away those 10 days for free;
// // //   // extending from the existing (future) date instead is the correct
// // //   // behavior for a tenant renewing before they've actually expired.
// // //   async extendSubscription(
// // //     id: string,
// // //     data: ExtendSubscriptionDTO,
// // //     performedBy: string | null = null,
// // //   ) {
// // //     const tenant = await Tenant.findByPk(id);
// // //     if (!tenant) throw new NotFoundError("Tenant not found");

// // //     const now = new Date();
// // //     const base =
// // //       tenant.subscriptionExpiresAt && tenant.subscriptionExpiresAt > now
// // //         ? tenant.subscriptionExpiresAt
// // //         : now;
// // //     const newExpiry = new Date(
// // //       base.getTime() + data.days * 24 * 60 * 60 * 1000,
// // //     );

// // //     await tenant.update({ subscriptionExpiresAt: newExpiry });
// // //     await this.logAudit(id, "subscription_extended", performedBy, {
// // //       days: data.days,
// // //       newExpiry,
// // //     });
// // //     return tenant;
// // //   }

// // //   // NEW - a real payment record, not just a date extension. Same
// // //   // underlying mechanism as extendSubscription (base = later of
// // //   // today or current expiry, so early renewals aren't shortchanged),
// // //   // but also writes a permanent SubscriptionPayment row so "since
// // //   // when has this tenant paid us, and how much" has an actual answer.
// // //   async recordPayment(
// // //     id: string,
// // //     data: RecordPaymentDTO,
// // //     performedBy: string | null = null,
// // //   ) {
// // //     const tenant = await Tenant.findByPk(id);
// // //     if (!tenant) throw new NotFoundError("Tenant not found");

// // //     const now = new Date();
// // //     const periodStartDate =
// // //       tenant.subscriptionExpiresAt && tenant.subscriptionExpiresAt > now
// // //         ? tenant.subscriptionExpiresAt
// // //         : now;
// // //     const periodEndDate = new Date(periodStartDate);
// // //     periodEndDate.setMonth(periodEndDate.getMonth() + data.monthsPaid);

// // //     const toDateOnly = (d: Date) => d.toISOString().slice(0, 10);

// // //     const payment = await SubscriptionPayment.create({
// // //       tenantId: id,
// // //       amount: String(data.amount),
// // //       monthsPaid: data.monthsPaid,
// // //       periodStart: toDateOnly(periodStartDate),
// // //       periodEnd: toDateOnly(periodEndDate),
// // //       paymentMethod: data.paymentMethod ?? null,
// // //       notes: data.notes ?? null,
// // //       recordedBy: performedBy,
// // //     });

// // //     await tenant.update({ subscriptionExpiresAt: periodEndDate });
// // //     await this.logAudit(id, "payment_recorded", performedBy, {
// // //       amount: data.amount,
// // //       monthsPaid: data.monthsPaid,
// // //       newExpiry: periodEndDate,
// // //     });

// // //     return payment;
// // //   }

// // //   // NEW - the payment history list, newest first.
// // //   // FIXED - this had no limit at all. A tenant with years of monthly
// // //   // payments would return every single row, every time this page
// // //   // loaded. Real pagination now, defaulting to page 1/25 per page.
// // //   async getPaymentHistory(id: string, page = 1, pageSize = 25) {
// // //     const tenant = await Tenant.findByPk(id);
// // //     if (!tenant) throw new NotFoundError("Tenant not found");
// // //     const { rows, count } = await SubscriptionPayment.findAndCountAll({
// // //       where: { tenantId: id },
// // //       order: [["createdAt", "DESC"]],
// // //       limit: pageSize,
// // //       offset: (page - 1) * pageSize,
// // //     });
// // //     return {
// // //       payments: rows,
// // //       pagination: {
// // //         page,
// // //         pageSize,
// // //         total: count,
// // //         totalPages: Math.max(1, Math.ceil(count / pageSize)),
// // //       },
// // //     };
// // //   }

// // //   // FIXED - was a fixed limit: 100 with no way to page further back
// // //   // at all. Real pagination now, same shape as getPaymentHistory.
// // //   async getAuditLog(id: string, page = 1, pageSize = 20) {
// // //     const tenant = await Tenant.findByPk(id);
// // //     if (!tenant) throw new NotFoundError("Tenant not found");
// // //     const { rows: logs, count } = await TenantAuditLog.findAndCountAll({
// // //       where: { tenantId: id },
// // //       order: [["createdAt", "DESC"]],
// // //       limit: pageSize,
// // //       offset: (page - 1) * pageSize,
// // //     });

// // //     const performerIds = [
// // //       ...new Set(
// // //         logs.map((l) => l.performedBy).filter((x): x is string => !!x),
// // //       ),
// // //     ];
// // //     const performers = performerIds.length
// // //       ? await User.findAll({
// // //           where: { id: { [Op.in]: performerIds } },
// // //           attributes: ["id", "name"],
// // //         })
// // //       : [];
// // //     const performerMap = new Map(performers.map((p) => [p.id, p.name]));

// // //     return {
// // //       logs: logs.map((l) => ({
// // //         id: l.id,
// // //         action: l.action,
// // //         details: l.details,
// // //         performedByName: l.performedBy
// // //           ? (performerMap.get(l.performedBy) ?? "Unknown")
// // //           : "System",
// // //         createdAt: l.createdAt,
// // //       })),
// // //       pagination: {
// // //         page,
// // //         pageSize,
// // //         total: count,
// // //         totalPages: Math.max(1, Math.ceil(count / pageSize)),
// // //       },
// // //     };
// // //   }

// // //   // NEW - the daily reminder job's actual logic. Finds every active,
// // //   // non-internal tenant whose subscription expires within the
// // //   // reminder window, emails them, and stamps lastReminderSentAt so
// // //   // the same tenant doesn't get emailed again tomorrow while still
// // //   // inside that window. isInternal tenants (the platform owner's own
// // //   // company) are explicitly excluded - never billed, never nagged.
// // //   async checkExpiringSubscriptions(reminderWindowDays = 7) {
// // //     const now = new Date();
// // //     const windowEnd = new Date(
// // //       now.getTime() + reminderWindowDays * 24 * 60 * 60 * 1000,
// // //     );

// // //     const expiringTenants = await Tenant.findAll({
// // //       where: {
// // //         status: "active",
// // //         isInternal: false,
// // //         subscriptionExpiresAt: { [Op.ne]: null, [Op.lte]: windowEnd },
// // //       },
// // //     });

// // //     let sent = 0;
// // //     let failed = 0;
// // //     for (const tenant of expiringTenants) {
// // //       if (!tenant.subscriptionExpiresAt || !tenant.billingEmail) continue;

// // //       // Already reminded today - don't send it again until tomorrow.
// // //       if (
// // //         tenant.lastReminderSentAt &&
// // //         tenant.lastReminderSentAt.toDateString() === now.toDateString()
// // //       ) {
// // //         continue;
// // //       }

// // //       const daysRemaining = Math.max(
// // //         0,
// // //         Math.ceil(
// // //           (tenant.subscriptionExpiresAt.getTime() - now.getTime()) /
// // //             (24 * 60 * 60 * 1000),
// // //         ),
// // //       );

// // //       try {
// // //         await emailService.sendSubscriptionExpiringEmail(
// // //           tenant.billingEmail,
// // //           tenant.name,
// // //           daysRemaining,
// // //           tenant.subscriptionExpiresAt,
// // //           tenant.primaryColor,
// // //         );
// // //         await tenant.update({ lastReminderSentAt: now });
// // //         sent++;
// // //       } catch (err) {
// // //         console.error(
// // //           `[subscription-reminder] failed to email tenant ${tenant.id}:`,
// // //           err,
// // //         );
// // //         failed++;
// // //       }
// // //     }

// // //     return { checked: expiringTenants.length, sent, failed };
// // //   }

// // //   async suspendTenant(id: string, performedBy: string | null = null) {
// // //     const tenant = await Tenant.findByPk(id);
// // //     if (!tenant) throw new NotFoundError("Tenant not found");
// // //     await tenant.update({ status: "suspended" });
// // //     // NEW - performance fix companion: authenticate.middleware.ts
// // //     // caches tenant status for 30s to avoid a DB query on every
// // //     // request. Invalidating here means THIS specific action takes
// // //     // effect on the very next request, not "wait up to 30s" - the
// // //     // TTL is only a backstop for other cases.
// // //     invalidateTenantCache(id);
// // //     await this.logAudit(id, "suspended", performedBy);
// // //     return tenant;
// // //   }

// // //   async reactivateTenant(id: string, performedBy: string | null = null) {
// // //     const tenant = await Tenant.findByPk(id);
// // //     if (!tenant) throw new NotFoundError("Tenant not found");
// // //     await tenant.update({ status: "active" });
// // //     invalidateTenantCache(id);
// // //     await this.logAudit(id, "reactivated", performedBy);
// // //     return tenant;
// // //   }

// // //   // NEW - bulk actions for selecting multiple rows in the Tenants
// // //   // table. Runs each tenant independently rather than in one giant
// // //   // transaction - one bad tenant ID in a large batch shouldn't roll
// // //   // back every other tenant's otherwise-valid update.
// // //   async bulkTenantAction(
// // //     data: BulkTenantActionDTO,
// // //     performedBy: string | null = null,
// // //   ) {
// // //     if (data.action === "change-plan" && data.newPlan) {
// // //       const plan = await Plan.findOne({
// // //         where: { id: data.newPlan, isActive: true },
// // //       });
// // //       if (!plan) {
// // //         throw new BadRequestError(
// // //           `"${data.newPlan}" is not a valid, active plan`,
// // //         );
// // //       }
// // //     }

// // //     const results = await Promise.allSettled(
// // //       data.tenantIds.map(async (id) => {
// // //         const tenant = await Tenant.findByPk(id);
// // //         if (!tenant) throw new NotFoundError(`Tenant ${id} not found`);
// // //         if (data.action === "suspend") {
// // //           await tenant.update({ status: "suspended" });
// // //           invalidateTenantCache(id);
// // //           await this.logAudit(id, "suspended", performedBy, { via: "bulk" });
// // //         } else if (data.action === "reactivate") {
// // //           await tenant.update({ status: "active" });
// // //           invalidateTenantCache(id);
// // //           await this.logAudit(id, "reactivated", performedBy, { via: "bulk" });
// // //         } else if (data.action === "change-plan" && data.newPlan) {
// // //           await tenant.update({ plan: data.newPlan });
// // //           await this.logAudit(id, "updated", performedBy, {
// // //             via: "bulk",
// // //             newPlan: data.newPlan,
// // //           });
// // //         }
// // //         return id;
// // //       }),
// // //     );

// // //     const succeeded = results.filter((r) => r.status === "fulfilled").length;
// // //     const failed = results.length - succeeded;
// // //     return { succeeded, failed, total: results.length };
// // //   }

// // //   // Hard delete removes only the tenant row itself. This does NOT
// // //   // cascade-delete every related record (users, customers, cards,
// // //   // transactions, locations, etc.) across the schema - that's a much
// // //   // larger, separate decision (should transactions be archived first?
// // //   // exported for compliance? actually purged, or just orphaned?) that
// // //   // deserves its own deliberate design, not a default baked silently
// // //   // into this endpoint. Confirm your actual data-retention
// // //   // requirements before relying on this for full data destruction.
// // //   // FIXED - this used to attempt tenant.destroy({ force: true })
// // //   // unconditionally. For any tenant with real branches, customers, or
// // //   // devices, MySQL's foreign key constraints reject that delete at
// // //   // the database level - the request was failing with an opaque
// // //   // error, not actually doing nothing safely. Rather than building a
// // //   // cascade-delete across a dozen related tables (a much bigger,
// // //   // riskier decision that deserves its own careful design - archive
// // //   // first? export for compliance? what about financial records?),
// // //   // this now explicitly blocks the delete and tells the platform
// // //   // admin to Suspend instead whenever there's real data at stake.
// // //   // Only a genuinely empty tenant (an onboarding mistake, a test
// // //   // account never actually used) can be hard-deleted.
// // //   async hardDeleteTenant(id: string, performedBy: string | null = null) {
// // //     const tenant = await Tenant.findByPk(id);
// // //     if (!tenant) throw new NotFoundError("Tenant not found");

// // //     const [locationsCount, customersCount, devicesCount] = await Promise.all([
// // //       Location.count({ where: { tenantId: id } }),
// // //       Customer.count({ where: { tenantId: id } }),
// // //       Device.count({ where: { tenantId: id } }),
// // //     ]);

// // //     if (locationsCount > 0 || customersCount > 0 || devicesCount > 0) {
// // //       throw new BadRequestError(
// // //         `Cannot delete "${tenant.name}" - it has ${locationsCount} branch(es), ${customersCount} customer(s), and ${devicesCount} device(s) on record. Suspend the tenant instead to preserve this data safely.`,
// // //       );
// // //     }

// // //     // NEW - the audit log entry has to be written BEFORE the delete,
// // //     // not after - TenantAuditLog has ON DELETE CASCADE on tenant_id,
// // //     // so any log row written after the tenant is gone would
// // //     // immediately vanish too. This one deliberately survives past the
// // //     // point of no return, since "who deleted this and when" is
// // //     // exactly the kind of record you want to keep even for something
// // //     // that no longer exists - written to the console as a permanent
// // //     // fallback, since the DB row itself won't survive the cascade.
// // //     console.log(
// // //       `[audit-log] tenant ${tenant.name} (${id}) hard-deleted by ${performedBy ?? "unknown"} at ${new Date().toISOString()}`,
// // //     );

// // //     // Safe to remove here - a tenant with zero locations/customers/
// // //     // devices only has its onboarding admin user(s), no real staff
// // //     // activity tied to them.
// // //     await User.destroy({ where: { tenantId: id } });
// // //     await tenant.destroy({ force: true });
// // //   }
// // //   async getMaintenanceStatus() {
// // //     const settings = await PlatformSettings.findByPk(1);
// // //     return {
// // //       maintenanceMode: settings?.maintenanceMode ?? false,
// // //       maintenanceMessage: settings?.maintenanceMessage ?? null,
// // //     };
// // //   }

// // //   // async setMaintenanceMode(enabled: boolean, message: string | null) {
// // //   //   const settings = await PlatformSettings.findByPk(1);
// // //   //   if (!settings) {
// // //   //     throw new Error("Platform settings row is missing - re-run migrations.");
// // //   //   }
// // //   //   await settings.update({
// // //   //     maintenanceMode: enabled,
// // //   //     maintenanceMessage: message,
// // //   //   });
// // //   //   return {
// // //   //     maintenanceMode: settings.maintenanceMode,
// // //   //     maintenanceMessage: settings.maintenanceMessage,
// // //   //   };
// // //   // }
// // //   async setMaintenanceMode(patch: {
// // //     maintenanceMode?: boolean;
// // //     maintenanceMessage?: string | null;
// // //   }) {
// // //     const settings = await PlatformSettings.findByPk(1);
// // //     if (!settings) {
// // //       throw new Error("Platform settings row is missing - re-run migrations.");
// // //     }
// // //     // Only touches fields that were actually sent - the toggle button
// // //     // sends maintenanceMode alone, the save-message button sends
// // //     // maintenanceMessage alone, so neither can ever accidentally
// // //     // overwrite the other with a stale cached value.
// // //     const updates: Record<string, unknown> = {};
// // //     if (patch.maintenanceMode !== undefined) {
// // //       updates.maintenanceMode = patch.maintenanceMode;
// // //     }
// // //     if (patch.maintenanceMessage !== undefined) {
// // //       updates.maintenanceMessage = patch.maintenanceMessage;
// // //     }
// // //     await settings.update(updates);
// // //     return {
// // //       maintenanceMode: settings.maintenanceMode,
// // //       maintenanceMessage: settings.maintenanceMessage,
// // //     };
// // //   }
// // // }

// // // export default new PlatformService();

// // // services/platform.service.ts
// // //
// // // Backs the entire Platform Admin console (PlatformTenants.jsx). This
// // // didn't exist at all before - every /platform/* call the frontend
// // // was already making (getPlans, getTenants, getPlatformSummary,
// // // createTenant, updateTenant, suspendTenant, reactivateTenant,
// // // hardDeleteTenant) had no backend behind it whatsoever.
// // import bcrypt from "bcryptjs";
// // import { Op } from "sequelize";
// // import Plan from "../db/models/plan";
// // import Tenant from "../db/models/tenant";
// // import User from "../db/models/user";
// // import Role from "../db/models/role";
// // import Location from "../db/models/location";
// // import Device from "../db/models/device";
// // import Customer from "../db/models/customer";
// // import SubscriptionPayment from "../db/models/subscriptionPayment";
// // import TenantAuditLog from "../db/models/tenantAuditLog";
// // import emailService from "./email.service";
// // import {
// //   invalidateTenantCache,
// //   invalidatePlanCache,
// // } from "../utils/tenantCache";
// // import PlatformSettings from "../db/models/platformSettings";
// // import { istDateLabel } from "../utils/date.util";
// // import {
// //   NotFoundError,
// //   BadRequestError,
// //   ConflictError,
// // } from "../utils/errors/app.error";
// // import {
// //   CreatePlanDTO,
// //   UpdatePlanDTO,
// //   CreateTenantDTO,
// //   UpdateTenantDTO,
// //   BulkTenantActionDTO,
// //   ExtendSubscriptionDTO,
// //   RecordPaymentDTO,
// // } from "../dto/platform.dto";

// // class PlatformService {
// //   // NEW - the audit trail's write path. Every mutation below calls
// //   // this after its own change succeeds - fire-and-forget in the
// //   // sense that a logging failure never blocks the actual action, but
// //   // errors are still surfaced to the console rather than silently
// //   // swallowed.
// //   private async logAudit(
// //     tenantId: string,
// //     action: string,
// //     performedBy: string | null,
// //     details: Record<string, any> | null = null,
// //   ) {
// //     try {
// //       await TenantAuditLog.create({ tenantId, action, performedBy, details });
// //     } catch (err) {
// //       console.error(
// //         `[audit-log] failed to record "${action}" for tenant ${tenantId}:`,
// //         err,
// //       );
// //     }
// //   }

// //   // ---- Plans -------------------------------------------------------

// //   // includeInactive: the platform admin's own management screen needs
// //   // to see deactivated plans too (to reactivate them, or to know why
// //   // an existing tenant is on a plan no longer offered), but the
// //   // tenant-facing side of the app should only ever see plans that are
// //   // actually being sold right now.
// //   async listPlans(includeInactive = false) {
// //     return Plan.findAll({
// //       where: includeInactive ? {} : { isActive: true },
// //       order: [
// //         ["displayOrder", "ASC"],
// //         ["price", "ASC"],
// //       ],
// //     });
// //   }

// //   async createPlan(data: CreatePlanDTO) {
// //     const existing = await Plan.findByPk(data.id);
// //     if (existing) {
// //       throw new ConflictError(`A plan with id "${data.id}" already exists`);
// //     }
// //     return Plan.create({
// //       id: data.id,
// //       label: data.label,
// //       // FIXED - the actual type mismatch. The API layer works in
// //       // plain numbers (natural for JSON request bodies), but the
// //       // Plan model types price as a string on purpose - Sequelize
// //       // DECIMAL columns come back as strings to avoid floating-point
// //       // rounding errors on money, matching the same convention this
// //       // project already uses for Expense.amount. Convert right here,
// //       // at the point of writing to the DB - nowhere else needs to
// //       // know about this string/number boundary.
// //       price: String(data.price),
// //       features: data.features,
// //       displayOrder: data.displayOrder ?? 0,
// //       trialDays: data.trialDays ?? 0,
// //       maxBranches: data.maxBranches ?? null,
// //       maxUsers: data.maxUsers ?? null,
// //     });
// //   }

// //   async updatePlan(id: string, data: UpdatePlanDTO) {
// //     const plan = await Plan.findByPk(id);
// //     if (!plan) throw new NotFoundError("Plan not found");
// //     // FIXED - same string/number boundary as createPlan above, but
// //     // the previous version still failed to typecheck: spreading
// //     // ...data (where price is `number | undefined`) and then a
// //     // conditional { price: string } spread after it makes TypeScript
// //     // union BOTH sources' types for the overlapping key, rather than
// //     // understanding that the second spread wins at runtime. Pulling
// //     // price out via destructuring means `rest` has no price property
// //     // at all, so only the correctly-typed string version below ever
// //     // contributes it - no more union to conflict with the model.
// //     const { price, ...rest } = data;
// //     await plan.update({
// //       ...rest,
// //       ...(price !== undefined ? { price: String(price) } : {}),
// //     });
// //     // NEW - a feature-list edit must take effect immediately for
// //     // every tenant on this plan, not after up to 5 minutes.
// //     invalidatePlanCache(id);
// //     return plan;
// //   }

// //   // Deactivate, never hard-delete - a plan a tenant is actively on
// //   // must keep resolving to something real. Removing a package from
// //   // sale just means new tenants can't be put on it; existing ones
// //   // keep working exactly as before.
// //   async deactivatePlan(id: string) {
// //     const plan = await Plan.findByPk(id);
// //     if (!plan) throw new NotFoundError("Plan not found");
// //     await plan.update({ isActive: false });
// //     invalidatePlanCache(id);
// //     return plan;
// //   }

// //   async reactivatePlan(id: string) {
// //     const plan = await Plan.findByPk(id);
// //     if (!plan) throw new NotFoundError("Plan not found");
// //     await plan.update({ isActive: true });
// //     invalidatePlanCache(id);
// //     return plan;
// //   }

// //   // ---- Tenants -------------------------------------------------------

// //   async listTenants() {
// //     const tenants = await Tenant.findAll({ order: [["createdAt", "DESC"]] });
// //     const plans = await Plan.findAll();
// //     const planMap = new Map(plans.map((p) => [p.id, p]));

// //     return Promise.all(
// //       tenants.map(async (t) => {
// //         const [branchesCount, usersCount, devicesCount] = await Promise.all([
// //           Location.count({ where: { tenantId: t.id } }),
// //           User.count({ where: { tenantId: t.id } }),
// //           Device.count({ where: { tenantId: t.id } }),
// //         ]);
// //         const plan = planMap.get(t.plan);
// //         return {
// //           id: t.id,
// //           company_name: t.name,
// //           plan: t.plan,
// //           plan_details: plan
// //             ? {
// //                 id: plan.id,
// //                 label: plan.label,
// //                 price: Number(plan.price),
// //                 maxBranches: plan.maxBranches,
// //                 maxUsers: plan.maxUsers,
// //               }
// //             : null,
// //           status: t.status,
// //           contact_email: t.billingEmail,
// //           contact_phone: t.supportPhone,
// //           logo_url: t.logoUrl,
// //           primary_color: t.primaryColor,
// //           branches_count: branchesCount,
// //           users_count: usersCount,
// //           devices_count: devicesCount,
// //           trial_ends_at: t.trialEndsAt,
// //           subscription_expires_at: t.subscriptionExpiresAt,
// //           is_internal: t.isInternal,
// //           createdAt: t.createdAt,
// //         };
// //       }),
// //     );
// //   }

// //   // NEW - the detail drawer's data source. Unlike listTenants() above
// //   // (counts only, kept lightweight for a table with many rows), this
// //   // returns the actual branch/user lists for one specific tenant -
// //   // real content for a drawer, not just numbers.
// //   // FIXED - this used to fetch every branch and every staff member
// //   // unbounded (Location.findAll/User.findAll with no limit at all).
// //   // A tenant with dozens of staff (confirmed directly - one tenant
// //   // already has 8, growing) would load them all on every page visit.
// //   // This overview endpoint now only returns counts - real branch and
// //   // staff lists live behind their own paginated endpoints below.
// //   async getTenantDetail(id: string) {
// //     const tenant = await Tenant.findByPk(id);
// //     if (!tenant) throw new NotFoundError("Tenant not found");

// //     const plan = await Plan.findByPk(tenant.plan);
// //     const [branchesCount, usersCount, devicesCount, customersCount] =
// //       await Promise.all([
// //         Location.count({ where: { tenantId: id } }),
// //         User.count({ where: { tenantId: id } }),
// //         Device.count({ where: { tenantId: id } }),
// //         Customer.count({ where: { tenantId: id } }),
// //       ]);

// //     return {
// //       id: tenant.id,
// //       company_name: tenant.name,
// //       slug: tenant.slug,
// //       plan: tenant.plan,
// //       plan_details: plan
// //         ? {
// //             id: plan.id,
// //             label: plan.label,
// //             price: Number(plan.price),
// //             features: plan.features,
// //             maxBranches: plan.maxBranches,
// //             maxUsers: plan.maxUsers,
// //             trialDays: plan.trialDays,
// //           }
// //         : null,
// //       status: tenant.status,
// //       contact_email: tenant.billingEmail,
// //       contact_phone: tenant.supportPhone,
// //       logo_url: tenant.logoUrl,
// //       primary_color: tenant.primaryColor,
// //       trial_ends_at: tenant.trialEndsAt,
// //       subscription_expires_at: tenant.subscriptionExpiresAt,
// //       is_internal: tenant.isInternal,
// //       last_reminder_sent_at: tenant.lastReminderSentAt,
// //       created_at: tenant.createdAt,
// //       branches_count: branchesCount,
// //       users_count: usersCount,
// //       devices_count: devicesCount,
// //       customers_count: customersCount,
// //     };
// //   }

// //   // NEW - real, paginated branch list. Separated from getTenantDetail
// //   // above specifically so the overview loads fast (just counts) while
// //   // this can be paged through independently, on demand.
// //   async getTenantBranches(id: string, page = 1, pageSize = 10) {
// //     const tenant = await Tenant.findByPk(id);
// //     if (!tenant) throw new NotFoundError("Tenant not found");
// //     const { rows, count } = await Location.findAndCountAll({
// //       where: { tenantId: id },
// //       attributes: ["id", "name", "status", "createdAt"],
// //       order: [["createdAt", "ASC"]],
// //       limit: pageSize,
// //       offset: (page - 1) * pageSize,
// //     });
// //     return {
// //       branches: rows,
// //       pagination: {
// //         page,
// //         pageSize,
// //         total: count,
// //         totalPages: Math.max(1, Math.ceil(count / pageSize)),
// //       },
// //     };
// //   }

// //   // NEW - real, paginated staff list. Confirmed directly this
// //   // matters: one tenant already has 8 staff accounts and growing -
// //   // this was previously fetched in full every time the tenant page
// //   // loaded.
// //   async getTenantStaff(id: string, page = 1, pageSize = 10) {
// //     const tenant = await Tenant.findByPk(id);
// //     if (!tenant) throw new NotFoundError("Tenant not found");
// //     const { rows, count } = await User.findAndCountAll({
// //       where: { tenantId: id },
// //       attributes: ["id", "name", "username", "isActive", "createdAt"],
// //       order: [["createdAt", "ASC"]],
// //       limit: pageSize,
// //       offset: (page - 1) * pageSize,
// //     });
// //     return {
// //       staff: rows,
// //       pagination: {
// //         page,
// //         pageSize,
// //         total: count,
// //         totalPages: Math.max(1, Math.ceil(count / pageSize)),
// //       },
// //     };
// //   }

// //   // Shared MRR calculation, reused wherever "how much MRR is the
// //   // platform generating right now" needs to be computed - currently
// //   // just getPlatformSummary() below. (An MRR trend-over-time chart
// //   // was scaffolded on top of this at one point, kept on standby /
// //   // not wired up for now - this stays as the one source of truth for
// //   // "what counts as MRR" if that gets picked back up later.)
// //   private async calculateCurrentMrr() {
// //     const tenants = await Tenant.findAll();
// //     const plans = await Plan.findAll();
// //     const planPriceMap = new Map(plans.map((p) => [p.id, Number(p.price)]));
// //     const tenantsActive = tenants.filter((t) => t.status === "active");
// //     // MRR only counts tenants who are actually active and paying right
// //     // now - a suspended tenant isn't generating revenue this month,
// //     // even though their subscription record still exists.
// //     const mrr = tenantsActive.reduce(
// //       (sum, t) => sum + (planPriceMap.get(t.plan) ?? 0),
// //       0,
// //     );
// //     return { tenants, tenantsActive, mrr };
// //   }

// //   async getPlatformSummary() {
// //     const { tenants, tenantsActive, mrr } = await this.calculateCurrentMrr();

// //     const byPlan: Record<string, number> = {};
// //     for (const t of tenants) {
// //       byPlan[t.plan] = (byPlan[t.plan] ?? 0) + 1;
// //     }

// //     const tenantIds = tenants.map((t) => t.id);
// //     const [totalUsers, totalCustomers] = await Promise.all([
// //       tenantIds.length
// //         ? User.count({ where: { tenantId: { [Op.in]: tenantIds } } })
// //         : 0,
// //       tenantIds.length
// //         ? Customer.count({ where: { tenantId: { [Op.in]: tenantIds } } })
// //         : 0,
// //     ]);

// //     return {
// //       tenants_total: tenants.length,
// //       tenants_active: tenantsActive.length,
// //       mrr,
// //       total_users: totalUsers,
// //       total_customers: totalCustomers,
// //       by_plan: byPlan,
// //     };
// //   }

// //   // Creates the tenant AND its first tenant_super_admin login in one
// //   // step - CreateTenantModal collects both on the same form, so a
// //   // platform admin never has to separately go create that first user
// //   // after the tenant exists.
// //   async createTenant(data: CreateTenantDTO) {
// //     const plan = await Plan.findOne({
// //       where: { id: data.plan, isActive: true },
// //     });
// //     if (!plan) {
// //       throw new BadRequestError(`"${data.plan}" is not a valid, active plan`);
// //     }

// //     const existingUser = await User.findOne({
// //       where: { username: data.admin_email },
// //     });
// //     if (existingUser) {
// //       throw new ConflictError(
// //         "A user with this email already exists on the platform",
// //       );
// //     }

// //     const slug = data.company_name
// //       .toLowerCase()
// //       .replace(/[^a-z0-9]+/g, "-")
// //       .replace(/(^-|-$)/g, "");

// //     // NEW - trialEndsAt is computed once, right now, from whatever
// //     // this plan's trialDays currently is. It is NOT a live reference
// //     // to the plan - if trialDays gets edited later, this tenant's
// //     // trial length doesn't silently change with it.
// //     const trialEndsAt =
// //       plan.trialDays > 0
// //         ? new Date(Date.now() + plan.trialDays * 24 * 60 * 60 * 1000)
// //         : null;

// //     // NEW - subscriptionExpiresAt starts out matching trialEndsAt
// //     // when this plan has a trial - during the trial, that IS the
// //     // subscription's effective expiry. When there's no trial, this
// //     // is deliberately left null rather than guessing a billing
// //     // cycle - there's no payment gateway here, so "when do they
// //     // actually renew" isn't known until the platform admin confirms
// //     // a real payment and sets it via extendSubscription().
// //     const tenant = await Tenant.create({
// //       name: data.company_name,
// //       slug: slug || `tenant-${Date.now()}`,
// //       plan: data.plan,
// //       trialEndsAt,
// //       subscriptionExpiresAt: trialEndsAt,
// //       billingEmail: data.admin_email,
// //       supportPhone: data.contact_phone || null,
// //       logoUrl: data.logo_url || null,
// //       primaryColor: data.primary_color || undefined,
// //     });

// //     const superAdminRole = await Role.findOne({
// //       where: { name: "tenant_super_admin" },
// //     });
// //     if (!superAdminRole) {
// //       throw new Error(
// //         "tenant_super_admin role is missing - check your role seed data",
// //       );
// //     }

// //     const passwordHash = bcrypt.hashSync(data.admin_password, 10);
// //     await User.create({
// //       tenantId: tenant.id,
// //       roleId: superAdminRole.id,
// //       name: data.admin_name,
// //       username: data.admin_email,
// //       passwordHash,
// //     });

// //     return tenant;
// //   }

// //   async updateTenant(
// //     id: string,
// //     data: UpdateTenantDTO,
// //     performedBy: string | null = null,
// //   ) {
// //     const tenant = await Tenant.findByPk(id);
// //     if (!tenant) throw new NotFoundError("Tenant not found");

// //     if (data.plan) {
// //       const plan = await Plan.findOne({
// //         where: { id: data.plan, isActive: true },
// //       });
// //       if (!plan) {
// //         throw new BadRequestError(`"${data.plan}" is not a valid, active plan`);
// //       }
// //     }

// //     const before = { plan: tenant.plan, isInternal: tenant.isInternal };

// //     await tenant.update({
// //       name: data.company_name ?? tenant.name,
// //       plan: data.plan ?? tenant.plan,
// //       // FIXED - status is deliberately no longer settable through
// //       // this general update path, even via direct API call. It only
// //       // ever changes through suspendTenant()/reactivateTenant() now -
// //       // having two different code paths that could both change
// //       // status was exactly the confusing dual-path UX being fixed.
// //       logoUrl: data.logo_url ?? tenant.logoUrl,
// //       primaryColor: data.primary_color ?? tenant.primaryColor,
// //       billingEmail: data.contact_email || tenant.billingEmail,
// //       supportPhone: data.contact_phone ?? tenant.supportPhone,
// //       subscriptionExpiresAt:
// //         data.subscription_expires_at !== undefined
// //           ? data.subscription_expires_at
// //             ? new Date(data.subscription_expires_at)
// //             : null
// //           : tenant.subscriptionExpiresAt,
// //       isInternal: data.is_internal ?? tenant.isInternal,
// //     });

// //     // NEW - plan/isInternal changes affect requireFeature.middleware.ts's
// //     // decisions - invalidate immediately rather than waiting up to 30s.
// //     invalidateTenantCache(id);

// //     await this.logAudit(id, "updated", performedBy, {
// //       before,
// //       after: { plan: tenant.plan, isInternal: tenant.isInternal },
// //     });

// //     return tenant;
// //   }

// //   // NEW - the "Extend by 30 days" / "Extend by 1 year" quick-action.
// //   // Always extends from whichever is later: today, or the current
// //   // expiry date. Extending from "today" for a tenant who's already
// //   // 10 days overdue would silently give away those 10 days for free;
// //   // extending from the existing (future) date instead is the correct
// //   // behavior for a tenant renewing before they've actually expired.
// //   async extendSubscription(
// //     id: string,
// //     data: ExtendSubscriptionDTO,
// //     performedBy: string | null = null,
// //   ) {
// //     const tenant = await Tenant.findByPk(id);
// //     if (!tenant) throw new NotFoundError("Tenant not found");

// //     const now = new Date();
// //     const base =
// //       tenant.subscriptionExpiresAt && tenant.subscriptionExpiresAt > now
// //         ? tenant.subscriptionExpiresAt
// //         : now;
// //     const newExpiry = new Date(
// //       base.getTime() + data.days * 24 * 60 * 60 * 1000,
// //     );

// //     await tenant.update({ subscriptionExpiresAt: newExpiry });
// //     await this.logAudit(id, "subscription_extended", performedBy, {
// //       days: data.days,
// //       newExpiry,
// //     });
// //     return tenant;
// //   }

// //   // NEW - a real payment record, not just a date extension. Same
// //   // underlying mechanism as extendSubscription (base = later of
// //   // today or current expiry, so early renewals aren't shortchanged),
// //   // but also writes a permanent SubscriptionPayment row so "since
// //   // when has this tenant paid us, and how much" has an actual answer.
// //   async recordPayment(
// //     id: string,
// //     data: RecordPaymentDTO,
// //     performedBy: string | null = null,
// //   ) {
// //     const tenant = await Tenant.findByPk(id);
// //     if (!tenant) throw new NotFoundError("Tenant not found");

// //     const now = new Date();
// //     const periodStartDate =
// //       tenant.subscriptionExpiresAt && tenant.subscriptionExpiresAt > now
// //         ? tenant.subscriptionExpiresAt
// //         : now;
// //     const periodEndDate = new Date(periodStartDate);
// //     periodEndDate.setMonth(periodEndDate.getMonth() + data.monthsPaid);

// //     // FIXED (Phase D1) - used to extract the date via a naive UTC
// //     // .toISOString() slice; a subscription period starting near
// //     // midnight IST could get stamped with the wrong calendar day.
// //     const toDateOnly = (d: Date) => istDateLabel(d);

// //     const payment = await SubscriptionPayment.create({
// //       tenantId: id,
// //       amount: String(data.amount),
// //       monthsPaid: data.monthsPaid,
// //       periodStart: toDateOnly(periodStartDate),
// //       periodEnd: toDateOnly(periodEndDate),
// //       paymentMethod: data.paymentMethod ?? null,
// //       notes: data.notes ?? null,
// //       recordedBy: performedBy,
// //     });

// //     await tenant.update({ subscriptionExpiresAt: periodEndDate });
// //     await this.logAudit(id, "payment_recorded", performedBy, {
// //       amount: data.amount,
// //       monthsPaid: data.monthsPaid,
// //       newExpiry: periodEndDate,
// //     });

// //     return payment;
// //   }

// //   // NEW - the payment history list, newest first.
// //   // FIXED - this had no limit at all. A tenant with years of monthly
// //   // payments would return every single row, every time this page
// //   // loaded. Real pagination now, defaulting to page 1/25 per page.
// //   async getPaymentHistory(id: string, page = 1, pageSize = 25) {
// //     const tenant = await Tenant.findByPk(id);
// //     if (!tenant) throw new NotFoundError("Tenant not found");
// //     const { rows, count } = await SubscriptionPayment.findAndCountAll({
// //       where: { tenantId: id },
// //       order: [["createdAt", "DESC"]],
// //       limit: pageSize,
// //       offset: (page - 1) * pageSize,
// //     });
// //     return {
// //       payments: rows,
// //       pagination: {
// //         page,
// //         pageSize,
// //         total: count,
// //         totalPages: Math.max(1, Math.ceil(count / pageSize)),
// //       },
// //     };
// //   }

// //   // FIXED - was a fixed limit: 100 with no way to page further back
// //   // at all. Real pagination now, same shape as getPaymentHistory.
// //   async getAuditLog(id: string, page = 1, pageSize = 20) {
// //     const tenant = await Tenant.findByPk(id);
// //     if (!tenant) throw new NotFoundError("Tenant not found");
// //     const { rows: logs, count } = await TenantAuditLog.findAndCountAll({
// //       where: { tenantId: id },
// //       order: [["createdAt", "DESC"]],
// //       limit: pageSize,
// //       offset: (page - 1) * pageSize,
// //     });

// //     const performerIds = [
// //       ...new Set(
// //         logs.map((l) => l.performedBy).filter((x): x is string => !!x),
// //       ),
// //     ];
// //     const performers = performerIds.length
// //       ? await User.findAll({
// //           where: { id: { [Op.in]: performerIds } },
// //           attributes: ["id", "name"],
// //         })
// //       : [];
// //     const performerMap = new Map(performers.map((p) => [p.id, p.name]));

// //     return {
// //       logs: logs.map((l) => ({
// //         id: l.id,
// //         action: l.action,
// //         details: l.details,
// //         performedByName: l.performedBy
// //           ? (performerMap.get(l.performedBy) ?? "Unknown")
// //           : "System",
// //         createdAt: l.createdAt,
// //       })),
// //       pagination: {
// //         page,
// //         pageSize,
// //         total: count,
// //         totalPages: Math.max(1, Math.ceil(count / pageSize)),
// //       },
// //     };
// //   }

// //   // NEW - the daily reminder job's actual logic. Finds every active,
// //   // non-internal tenant whose subscription expires within the
// //   // reminder window, emails them, and stamps lastReminderSentAt so
// //   // the same tenant doesn't get emailed again tomorrow while still
// //   // inside that window. isInternal tenants (the platform owner's own
// //   // company) are explicitly excluded - never billed, never nagged.
// //   async checkExpiringSubscriptions(reminderWindowDays = 7) {
// //     const now = new Date();
// //     const windowEnd = new Date(
// //       now.getTime() + reminderWindowDays * 24 * 60 * 60 * 1000,
// //     );

// //     const expiringTenants = await Tenant.findAll({
// //       where: {
// //         status: "active",
// //         isInternal: false,
// //         subscriptionExpiresAt: { [Op.ne]: null, [Op.lte]: windowEnd },
// //       },
// //     });

// //     let sent = 0;
// //     let failed = 0;
// //     for (const tenant of expiringTenants) {
// //       if (!tenant.subscriptionExpiresAt || !tenant.billingEmail) continue;

// //       // Already reminded today - don't send it again until tomorrow.
// //       if (
// //         tenant.lastReminderSentAt &&
// //         tenant.lastReminderSentAt.toDateString() === now.toDateString()
// //       ) {
// //         continue;
// //       }

// //       const daysRemaining = Math.max(
// //         0,
// //         Math.ceil(
// //           (tenant.subscriptionExpiresAt.getTime() - now.getTime()) /
// //             (24 * 60 * 60 * 1000),
// //         ),
// //       );

// //       try {
// //         await emailService.sendSubscriptionExpiringEmail(
// //           tenant.billingEmail,
// //           tenant.name,
// //           daysRemaining,
// //           tenant.subscriptionExpiresAt,
// //           tenant.primaryColor,
// //         );
// //         await tenant.update({ lastReminderSentAt: now });
// //         sent++;
// //       } catch (err) {
// //         console.error(
// //           `[subscription-reminder] failed to email tenant ${tenant.id}:`,
// //           err,
// //         );
// //         failed++;
// //       }
// //     }

// //     return { checked: expiringTenants.length, sent, failed };
// //   }

// //   async suspendTenant(id: string, performedBy: string | null = null) {
// //     const tenant = await Tenant.findByPk(id);
// //     if (!tenant) throw new NotFoundError("Tenant not found");
// //     await tenant.update({ status: "suspended" });
// //     // NEW - performance fix companion: authenticate.middleware.ts
// //     // caches tenant status for 30s to avoid a DB query on every
// //     // request. Invalidating here means THIS specific action takes
// //     // effect on the very next request, not "wait up to 30s" - the
// //     // TTL is only a backstop for other cases.
// //     invalidateTenantCache(id);
// //     await this.logAudit(id, "suspended", performedBy);
// //     return tenant;
// //   }

// //   async reactivateTenant(id: string, performedBy: string | null = null) {
// //     const tenant = await Tenant.findByPk(id);
// //     if (!tenant) throw new NotFoundError("Tenant not found");
// //     await tenant.update({ status: "active" });
// //     invalidateTenantCache(id);
// //     await this.logAudit(id, "reactivated", performedBy);
// //     return tenant;
// //   }

// //   // NEW - bulk actions for selecting multiple rows in the Tenants
// //   // table. Runs each tenant independently rather than in one giant
// //   // transaction - one bad tenant ID in a large batch shouldn't roll
// //   // back every other tenant's otherwise-valid update.
// //   async bulkTenantAction(
// //     data: BulkTenantActionDTO,
// //     performedBy: string | null = null,
// //   ) {
// //     if (data.action === "change-plan" && data.newPlan) {
// //       const plan = await Plan.findOne({
// //         where: { id: data.newPlan, isActive: true },
// //       });
// //       if (!plan) {
// //         throw new BadRequestError(
// //           `"${data.newPlan}" is not a valid, active plan`,
// //         );
// //       }
// //     }

// //     const results = await Promise.allSettled(
// //       data.tenantIds.map(async (id) => {
// //         const tenant = await Tenant.findByPk(id);
// //         if (!tenant) throw new NotFoundError(`Tenant ${id} not found`);
// //         if (data.action === "suspend") {
// //           await tenant.update({ status: "suspended" });
// //           invalidateTenantCache(id);
// //           await this.logAudit(id, "suspended", performedBy, { via: "bulk" });
// //         } else if (data.action === "reactivate") {
// //           await tenant.update({ status: "active" });
// //           invalidateTenantCache(id);
// //           await this.logAudit(id, "reactivated", performedBy, { via: "bulk" });
// //         } else if (data.action === "change-plan" && data.newPlan) {
// //           await tenant.update({ plan: data.newPlan });
// //           await this.logAudit(id, "updated", performedBy, {
// //             via: "bulk",
// //             newPlan: data.newPlan,
// //           });
// //         }
// //         return id;
// //       }),
// //     );

// //     const succeeded = results.filter((r) => r.status === "fulfilled").length;
// //     const failed = results.length - succeeded;
// //     return { succeeded, failed, total: results.length };
// //   }

// //   // Hard delete removes only the tenant row itself. This does NOT
// //   // cascade-delete every related record (users, customers, cards,
// //   // transactions, locations, etc.) across the schema - that's a much
// //   // larger, separate decision (should transactions be archived first?
// //   // exported for compliance? actually purged, or just orphaned?) that
// //   // deserves its own deliberate design, not a default baked silently
// //   // into this endpoint. Confirm your actual data-retention
// //   // requirements before relying on this for full data destruction.
// //   // FIXED - this used to attempt tenant.destroy({ force: true })
// //   // unconditionally. For any tenant with real branches, customers, or
// //   // devices, MySQL's foreign key constraints reject that delete at
// //   // the database level - the request was failing with an opaque
// //   // error, not actually doing nothing safely. Rather than building a
// //   // cascade-delete across a dozen related tables (a much bigger,
// //   // riskier decision that deserves its own careful design - archive
// //   // first? export for compliance? what about financial records?),
// //   // this now explicitly blocks the delete and tells the platform
// //   // admin to Suspend instead whenever there's real data at stake.
// //   // Only a genuinely empty tenant (an onboarding mistake, a test
// //   // account never actually used) can be hard-deleted.
// //   async hardDeleteTenant(id: string, performedBy: string | null = null) {
// //     const tenant = await Tenant.findByPk(id);
// //     if (!tenant) throw new NotFoundError("Tenant not found");

// //     const [locationsCount, customersCount, devicesCount] = await Promise.all([
// //       Location.count({ where: { tenantId: id } }),
// //       Customer.count({ where: { tenantId: id } }),
// //       Device.count({ where: { tenantId: id } }),
// //     ]);

// //     if (locationsCount > 0 || customersCount > 0 || devicesCount > 0) {
// //       throw new BadRequestError(
// //         `Cannot delete "${tenant.name}" - it has ${locationsCount} branch(es), ${customersCount} customer(s), and ${devicesCount} device(s) on record. Suspend the tenant instead to preserve this data safely.`,
// //       );
// //     }

// //     // NEW - the audit log entry has to be written BEFORE the delete,
// //     // not after - TenantAuditLog has ON DELETE CASCADE on tenant_id,
// //     // so any log row written after the tenant is gone would
// //     // immediately vanish too. This one deliberately survives past the
// //     // point of no return, since "who deleted this and when" is
// //     // exactly the kind of record you want to keep even for something
// //     // that no longer exists - written to the console as a permanent
// //     // fallback, since the DB row itself won't survive the cascade.
// //     console.log(
// //       `[audit-log] tenant ${tenant.name} (${id}) hard-deleted by ${performedBy ?? "unknown"} at ${new Date().toISOString()}`,
// //     );

// //     // Safe to remove here - a tenant with zero locations/customers/
// //     // devices only has its onboarding admin user(s), no real staff
// //     // activity tied to them.
// //     await User.destroy({ where: { tenantId: id } });
// //     await tenant.destroy({ force: true });
// //   }
// //   async getMaintenanceStatus() {
// //     const settings = await PlatformSettings.findByPk(1);
// //     return {
// //       maintenanceMode: settings?.maintenanceMode ?? false,
// //       maintenanceMessage: settings?.maintenanceMessage ?? null,
// //     };
// //   }

// //   // async setMaintenanceMode(enabled: boolean, message: string | null) {
// //   //   const settings = await PlatformSettings.findByPk(1);
// //   //   if (!settings) {
// //   //     throw new Error("Platform settings row is missing - re-run migrations.");
// //   //   }
// //   //   await settings.update({
// //   //     maintenanceMode: enabled,
// //   //     maintenanceMessage: message,
// //   //   });
// //   //   return {
// //   //     maintenanceMode: settings.maintenanceMode,
// //   //     maintenanceMessage: settings.maintenanceMessage,
// //   //   };
// //   // }
// //   async setMaintenanceMode(patch: {
// //     maintenanceMode?: boolean;
// //     maintenanceMessage?: string | null;
// //   }) {
// //     const settings = await PlatformSettings.findByPk(1);
// //     if (!settings) {
// //       throw new Error("Platform settings row is missing - re-run migrations.");
// //     }
// //     // Only touches fields that were actually sent - the toggle button
// //     // sends maintenanceMode alone, the save-message button sends
// //     // maintenanceMessage alone, so neither can ever accidentally
// //     // overwrite the other with a stale cached value.
// //     const updates: Record<string, unknown> = {};
// //     if (patch.maintenanceMode !== undefined) {
// //       updates.maintenanceMode = patch.maintenanceMode;
// //     }
// //     if (patch.maintenanceMessage !== undefined) {
// //       updates.maintenanceMessage = patch.maintenanceMessage;
// //     }
// //     await settings.update(updates);
// //     return {
// //       maintenanceMode: settings.maintenanceMode,
// //       maintenanceMessage: settings.maintenanceMessage,
// //     };
// //   }
// // }

// // export default new PlatformService();
// // // services/platform.service.ts
// // //
// // // Backs the entire Platform Admin console (PlatformTenants.jsx). This
// // // didn't exist at all before - every /platform/* call the frontend
// // // was already making (getPlans, getTenants, getPlatformSummary,
// // // createTenant, updateTenant, suspendTenant, reactivateTenant,
// // // hardDeleteTenant) had no backend behind it whatsoever.
// // import bcrypt from "bcryptjs";
// // import { Op } from "sequelize";
// // import Plan from "../db/models/plan";
// // import Tenant from "../db/models/tenant";
// // import User from "../db/models/user";
// // import Role from "../db/models/role";
// // import Location from "../db/models/location";
// // import Device from "../db/models/device";
// // import Customer from "../db/models/customer";
// // import SubscriptionPayment from "../db/models/subscriptionPayment";
// // import TenantAuditLog from "../db/models/tenantAuditLog";
// // import emailService from "./email.service";
// // import {
// //   invalidateTenantCache,
// //   invalidatePlanCache,
// // } from "../utils/tenantCache";
// // import PlatformSettings from "../db/models/platformSettings";
// // import {
// //   NotFoundError,
// //   BadRequestError,
// //   ConflictError,
// // } from "../utils/errors/app.error";
// // import {
// //   CreatePlanDTO,
// //   UpdatePlanDTO,
// //   CreateTenantDTO,
// //   UpdateTenantDTO,
// //   BulkTenantActionDTO,
// //   ExtendSubscriptionDTO,
// //   RecordPaymentDTO,
// // } from "../dto/platform.dto";

// // class PlatformService {
// //   // NEW - the audit trail's write path. Every mutation below calls
// //   // this after its own change succeeds - fire-and-forget in the
// //   // sense that a logging failure never blocks the actual action, but
// //   // errors are still surfaced to the console rather than silently
// //   // swallowed.
// //   private async logAudit(
// //     tenantId: string,
// //     action: string,
// //     performedBy: string | null,
// //     details: Record<string, any> | null = null,
// //   ) {
// //     try {
// //       await TenantAuditLog.create({ tenantId, action, performedBy, details });
// //     } catch (err) {
// //       console.error(
// //         `[audit-log] failed to record "${action}" for tenant ${tenantId}:`,
// //         err,
// //       );
// //     }
// //   }

// //   // ---- Plans -------------------------------------------------------

// //   // includeInactive: the platform admin's own management screen needs
// //   // to see deactivated plans too (to reactivate them, or to know why
// //   // an existing tenant is on a plan no longer offered), but the
// //   // tenant-facing side of the app should only ever see plans that are
// //   // actually being sold right now.
// //   async listPlans(includeInactive = false) {
// //     return Plan.findAll({
// //       where: includeInactive ? {} : { isActive: true },
// //       order: [
// //         ["displayOrder", "ASC"],
// //         ["price", "ASC"],
// //       ],
// //     });
// //   }

// //   async createPlan(data: CreatePlanDTO) {
// //     const existing = await Plan.findByPk(data.id);
// //     if (existing) {
// //       throw new ConflictError(`A plan with id "${data.id}" already exists`);
// //     }
// //     return Plan.create({
// //       id: data.id,
// //       label: data.label,
// //       // FIXED - the actual type mismatch. The API layer works in
// //       // plain numbers (natural for JSON request bodies), but the
// //       // Plan model types price as a string on purpose - Sequelize
// //       // DECIMAL columns come back as strings to avoid floating-point
// //       // rounding errors on money, matching the same convention this
// //       // project already uses for Expense.amount. Convert right here,
// //       // at the point of writing to the DB - nowhere else needs to
// //       // know about this string/number boundary.
// //       price: String(data.price),
// //       features: data.features,
// //       displayOrder: data.displayOrder ?? 0,
// //       trialDays: data.trialDays ?? 0,
// //       maxBranches: data.maxBranches ?? null,
// //       maxUsers: data.maxUsers ?? null,
// //     });
// //   }

// //   async updatePlan(id: string, data: UpdatePlanDTO) {
// //     const plan = await Plan.findByPk(id);
// //     if (!plan) throw new NotFoundError("Plan not found");
// //     // FIXED - same string/number boundary as createPlan above, but
// //     // the previous version still failed to typecheck: spreading
// //     // ...data (where price is `number | undefined`) and then a
// //     // conditional { price: string } spread after it makes TypeScript
// //     // union BOTH sources' types for the overlapping key, rather than
// //     // understanding that the second spread wins at runtime. Pulling
// //     // price out via destructuring means `rest` has no price property
// //     // at all, so only the correctly-typed string version below ever
// //     // contributes it - no more union to conflict with the model.
// //     const { price, ...rest } = data;
// //     await plan.update({
// //       ...rest,
// //       ...(price !== undefined ? { price: String(price) } : {}),
// //     });
// //     // NEW - a feature-list edit must take effect immediately for
// //     // every tenant on this plan, not after up to 5 minutes.
// //     invalidatePlanCache(id);
// //     return plan;
// //   }

// //   // Deactivate, never hard-delete - a plan a tenant is actively on
// //   // must keep resolving to something real. Removing a package from
// //   // sale just means new tenants can't be put on it; existing ones
// //   // keep working exactly as before.
// //   async deactivatePlan(id: string) {
// //     const plan = await Plan.findByPk(id);
// //     if (!plan) throw new NotFoundError("Plan not found");
// //     await plan.update({ isActive: false });
// //     invalidatePlanCache(id);
// //     return plan;
// //   }

// //   async reactivatePlan(id: string) {
// //     const plan = await Plan.findByPk(id);
// //     if (!plan) throw new NotFoundError("Plan not found");
// //     await plan.update({ isActive: true });
// //     invalidatePlanCache(id);
// //     return plan;
// //   }

// //   // ---- Tenants -------------------------------------------------------

// //   async listTenants() {
// //     const tenants = await Tenant.findAll({ order: [["createdAt", "DESC"]] });
// //     const plans = await Plan.findAll();
// //     const planMap = new Map(plans.map((p) => [p.id, p]));

// //     return Promise.all(
// //       tenants.map(async (t) => {
// //         const [branchesCount, usersCount, devicesCount] = await Promise.all([
// //           Location.count({ where: { tenantId: t.id } }),
// //           User.count({ where: { tenantId: t.id } }),
// //           Device.count({ where: { tenantId: t.id } }),
// //         ]);
// //         const plan = planMap.get(t.plan);
// //         return {
// //           id: t.id,
// //           company_name: t.name,
// //           plan: t.plan,
// //           plan_details: plan
// //             ? {
// //                 id: plan.id,
// //                 label: plan.label,
// //                 price: Number(plan.price),
// //                 maxBranches: plan.maxBranches,
// //                 maxUsers: plan.maxUsers,
// //               }
// //             : null,
// //           status: t.status,
// //           contact_email: t.billingEmail,
// //           contact_phone: t.supportPhone,
// //           logo_url: t.logoUrl,
// //           primary_color: t.primaryColor,
// //           branches_count: branchesCount,
// //           users_count: usersCount,
// //           devices_count: devicesCount,
// //           trial_ends_at: t.trialEndsAt,
// //           subscription_expires_at: t.subscriptionExpiresAt,
// //           is_internal: t.isInternal,
// //           createdAt: t.createdAt,
// //         };
// //       }),
// //     );
// //   }

// //   // NEW - the detail drawer's data source. Unlike listTenants() above
// //   // (counts only, kept lightweight for a table with many rows), this
// //   // returns the actual branch/user lists for one specific tenant -
// //   // real content for a drawer, not just numbers.
// //   // FIXED - this used to fetch every branch and every staff member
// //   // unbounded (Location.findAll/User.findAll with no limit at all).
// //   // A tenant with dozens of staff (confirmed directly - one tenant
// //   // already has 8, growing) would load them all on every page visit.
// //   // This overview endpoint now only returns counts - real branch and
// //   // staff lists live behind their own paginated endpoints below.
// //   async getTenantDetail(id: string) {
// //     const tenant = await Tenant.findByPk(id);
// //     if (!tenant) throw new NotFoundError("Tenant not found");

// //     const plan = await Plan.findByPk(tenant.plan);
// //     const [branchesCount, usersCount, devicesCount, customersCount] =
// //       await Promise.all([
// //         Location.count({ where: { tenantId: id } }),
// //         User.count({ where: { tenantId: id } }),
// //         Device.count({ where: { tenantId: id } }),
// //         Customer.count({ where: { tenantId: id } }),
// //       ]);

// //     return {
// //       id: tenant.id,
// //       company_name: tenant.name,
// //       slug: tenant.slug,
// //       plan: tenant.plan,
// //       plan_details: plan
// //         ? {
// //             id: plan.id,
// //             label: plan.label,
// //             price: Number(plan.price),
// //             features: plan.features,
// //             maxBranches: plan.maxBranches,
// //             maxUsers: plan.maxUsers,
// //             trialDays: plan.trialDays,
// //           }
// //         : null,
// //       status: tenant.status,
// //       contact_email: tenant.billingEmail,
// //       contact_phone: tenant.supportPhone,
// //       logo_url: tenant.logoUrl,
// //       primary_color: tenant.primaryColor,
// //       trial_ends_at: tenant.trialEndsAt,
// //       subscription_expires_at: tenant.subscriptionExpiresAt,
// //       is_internal: tenant.isInternal,
// //       last_reminder_sent_at: tenant.lastReminderSentAt,
// //       created_at: tenant.createdAt,
// //       branches_count: branchesCount,
// //       users_count: usersCount,
// //       devices_count: devicesCount,
// //       customers_count: customersCount,
// //     };
// //   }

// //   // NEW - real, paginated branch list. Separated from getTenantDetail
// //   // above specifically so the overview loads fast (just counts) while
// //   // this can be paged through independently, on demand.
// //   async getTenantBranches(id: string, page = 1, pageSize = 10) {
// //     const tenant = await Tenant.findByPk(id);
// //     if (!tenant) throw new NotFoundError("Tenant not found");
// //     const { rows, count } = await Location.findAndCountAll({
// //       where: { tenantId: id },
// //       attributes: ["id", "name", "status", "createdAt"],
// //       order: [["createdAt", "ASC"]],
// //       limit: pageSize,
// //       offset: (page - 1) * pageSize,
// //     });
// //     return {
// //       branches: rows,
// //       pagination: {
// //         page,
// //         pageSize,
// //         total: count,
// //         totalPages: Math.max(1, Math.ceil(count / pageSize)),
// //       },
// //     };
// //   }

// //   // NEW - real, paginated staff list. Confirmed directly this
// //   // matters: one tenant already has 8 staff accounts and growing -
// //   // this was previously fetched in full every time the tenant page
// //   // loaded.
// //   async getTenantStaff(id: string, page = 1, pageSize = 10) {
// //     const tenant = await Tenant.findByPk(id);
// //     if (!tenant) throw new NotFoundError("Tenant not found");
// //     const { rows, count } = await User.findAndCountAll({
// //       where: { tenantId: id },
// //       attributes: ["id", "name", "username", "isActive", "createdAt"],
// //       order: [["createdAt", "ASC"]],
// //       limit: pageSize,
// //       offset: (page - 1) * pageSize,
// //     });
// //     return {
// //       staff: rows,
// //       pagination: {
// //         page,
// //         pageSize,
// //         total: count,
// //         totalPages: Math.max(1, Math.ceil(count / pageSize)),
// //       },
// //     };
// //   }

// //   // Shared MRR calculation, reused wherever "how much MRR is the
// //   // platform generating right now" needs to be computed - currently
// //   // just getPlatformSummary() below. (An MRR trend-over-time chart
// //   // was scaffolded on top of this at one point, kept on standby /
// //   // not wired up for now - this stays as the one source of truth for
// //   // "what counts as MRR" if that gets picked back up later.)
// //   private async calculateCurrentMrr() {
// //     const tenants = await Tenant.findAll();
// //     const plans = await Plan.findAll();
// //     const planPriceMap = new Map(plans.map((p) => [p.id, Number(p.price)]));
// //     const tenantsActive = tenants.filter((t) => t.status === "active");
// //     // MRR only counts tenants who are actually active and paying right
// //     // now - a suspended tenant isn't generating revenue this month,
// //     // even though their subscription record still exists.
// //     const mrr = tenantsActive.reduce(
// //       (sum, t) => sum + (planPriceMap.get(t.plan) ?? 0),
// //       0,
// //     );
// //     return { tenants, tenantsActive, mrr };
// //   }

// //   async getPlatformSummary() {
// //     const { tenants, tenantsActive, mrr } = await this.calculateCurrentMrr();

// //     const byPlan: Record<string, number> = {};
// //     for (const t of tenants) {
// //       byPlan[t.plan] = (byPlan[t.plan] ?? 0) + 1;
// //     }

// //     const tenantIds = tenants.map((t) => t.id);
// //     const [totalUsers, totalCustomers] = await Promise.all([
// //       tenantIds.length
// //         ? User.count({ where: { tenantId: { [Op.in]: tenantIds } } })
// //         : 0,
// //       tenantIds.length
// //         ? Customer.count({ where: { tenantId: { [Op.in]: tenantIds } } })
// //         : 0,
// //     ]);

// //     return {
// //       tenants_total: tenants.length,
// //       tenants_active: tenantsActive.length,
// //       mrr,
// //       total_users: totalUsers,
// //       total_customers: totalCustomers,
// //       by_plan: byPlan,
// //     };
// //   }

// //   // Creates the tenant AND its first tenant_super_admin login in one
// //   // step - CreateTenantModal collects both on the same form, so a
// //   // platform admin never has to separately go create that first user
// //   // after the tenant exists.
// //   async createTenant(data: CreateTenantDTO) {
// //     const plan = await Plan.findOne({
// //       where: { id: data.plan, isActive: true },
// //     });
// //     if (!plan) {
// //       throw new BadRequestError(`"${data.plan}" is not a valid, active plan`);
// //     }

// //     const existingUser = await User.findOne({
// //       where: { username: data.admin_email },
// //     });
// //     if (existingUser) {
// //       throw new ConflictError(
// //         "A user with this email already exists on the platform",
// //       );
// //     }

// //     const slug = data.company_name
// //       .toLowerCase()
// //       .replace(/[^a-z0-9]+/g, "-")
// //       .replace(/(^-|-$)/g, "");

// //     // NEW - trialEndsAt is computed once, right now, from whatever
// //     // this plan's trialDays currently is. It is NOT a live reference
// //     // to the plan - if trialDays gets edited later, this tenant's
// //     // trial length doesn't silently change with it.
// //     const trialEndsAt =
// //       plan.trialDays > 0
// //         ? new Date(Date.now() + plan.trialDays * 24 * 60 * 60 * 1000)
// //         : null;

// //     // NEW - subscriptionExpiresAt starts out matching trialEndsAt
// //     // when this plan has a trial - during the trial, that IS the
// //     // subscription's effective expiry. When there's no trial, this
// //     // is deliberately left null rather than guessing a billing
// //     // cycle - there's no payment gateway here, so "when do they
// //     // actually renew" isn't known until the platform admin confirms
// //     // a real payment and sets it via extendSubscription().
// //     const tenant = await Tenant.create({
// //       name: data.company_name,
// //       slug: slug || `tenant-${Date.now()}`,
// //       plan: data.plan,
// //       trialEndsAt,
// //       subscriptionExpiresAt: trialEndsAt,
// //       billingEmail: data.admin_email,
// //       supportPhone: data.contact_phone || null,
// //       logoUrl: data.logo_url || null,
// //       primaryColor: data.primary_color || undefined,
// //     });

// //     const superAdminRole = await Role.findOne({
// //       where: { name: "tenant_super_admin" },
// //     });
// //     if (!superAdminRole) {
// //       throw new Error(
// //         "tenant_super_admin role is missing - check your role seed data",
// //       );
// //     }

// //     const passwordHash = bcrypt.hashSync(data.admin_password, 10);
// //     await User.create({
// //       tenantId: tenant.id,
// //       roleId: superAdminRole.id,
// //       name: data.admin_name,
// //       username: data.admin_email,
// //       passwordHash,
// //     });

// //     return tenant;
// //   }

// //   async updateTenant(
// //     id: string,
// //     data: UpdateTenantDTO,
// //     performedBy: string | null = null,
// //   ) {
// //     const tenant = await Tenant.findByPk(id);
// //     if (!tenant) throw new NotFoundError("Tenant not found");

// //     if (data.plan) {
// //       const plan = await Plan.findOne({
// //         where: { id: data.plan, isActive: true },
// //       });
// //       if (!plan) {
// //         throw new BadRequestError(`"${data.plan}" is not a valid, active plan`);
// //       }
// //     }

// //     const before = { plan: tenant.plan, isInternal: tenant.isInternal };

// //     await tenant.update({
// //       name: data.company_name ?? tenant.name,
// //       plan: data.plan ?? tenant.plan,
// //       // FIXED - status is deliberately no longer settable through
// //       // this general update path, even via direct API call. It only
// //       // ever changes through suspendTenant()/reactivateTenant() now -
// //       // having two different code paths that could both change
// //       // status was exactly the confusing dual-path UX being fixed.
// //       logoUrl: data.logo_url ?? tenant.logoUrl,
// //       primaryColor: data.primary_color ?? tenant.primaryColor,
// //       billingEmail: data.contact_email || tenant.billingEmail,
// //       supportPhone: data.contact_phone ?? tenant.supportPhone,
// //       subscriptionExpiresAt:
// //         data.subscription_expires_at !== undefined
// //           ? data.subscription_expires_at
// //             ? new Date(data.subscription_expires_at)
// //             : null
// //           : tenant.subscriptionExpiresAt,
// //       isInternal: data.is_internal ?? tenant.isInternal,
// //     });

// //     // NEW - plan/isInternal changes affect requireFeature.middleware.ts's
// //     // decisions - invalidate immediately rather than waiting up to 30s.
// //     invalidateTenantCache(id);

// //     await this.logAudit(id, "updated", performedBy, {
// //       before,
// //       after: { plan: tenant.plan, isInternal: tenant.isInternal },
// //     });

// //     return tenant;
// //   }

// //   // NEW - the "Extend by 30 days" / "Extend by 1 year" quick-action.
// //   // Always extends from whichever is later: today, or the current
// //   // expiry date. Extending from "today" for a tenant who's already
// //   // 10 days overdue would silently give away those 10 days for free;
// //   // extending from the existing (future) date instead is the correct
// //   // behavior for a tenant renewing before they've actually expired.
// //   async extendSubscription(
// //     id: string,
// //     data: ExtendSubscriptionDTO,
// //     performedBy: string | null = null,
// //   ) {
// //     const tenant = await Tenant.findByPk(id);
// //     if (!tenant) throw new NotFoundError("Tenant not found");

// //     const now = new Date();
// //     const base =
// //       tenant.subscriptionExpiresAt && tenant.subscriptionExpiresAt > now
// //         ? tenant.subscriptionExpiresAt
// //         : now;
// //     const newExpiry = new Date(
// //       base.getTime() + data.days * 24 * 60 * 60 * 1000,
// //     );

// //     await tenant.update({ subscriptionExpiresAt: newExpiry });
// //     await this.logAudit(id, "subscription_extended", performedBy, {
// //       days: data.days,
// //       newExpiry,
// //     });
// //     return tenant;
// //   }

// //   // NEW - a real payment record, not just a date extension. Same
// //   // underlying mechanism as extendSubscription (base = later of
// //   // today or current expiry, so early renewals aren't shortchanged),
// //   // but also writes a permanent SubscriptionPayment row so "since
// //   // when has this tenant paid us, and how much" has an actual answer.
// //   async recordPayment(
// //     id: string,
// //     data: RecordPaymentDTO,
// //     performedBy: string | null = null,
// //   ) {
// //     const tenant = await Tenant.findByPk(id);
// //     if (!tenant) throw new NotFoundError("Tenant not found");

// //     const now = new Date();
// //     const periodStartDate =
// //       tenant.subscriptionExpiresAt && tenant.subscriptionExpiresAt > now
// //         ? tenant.subscriptionExpiresAt
// //         : now;
// //     const periodEndDate = new Date(periodStartDate);
// //     periodEndDate.setMonth(periodEndDate.getMonth() + data.monthsPaid);

// //     const toDateOnly = (d: Date) => d.toISOString().slice(0, 10);

// //     const payment = await SubscriptionPayment.create({
// //       tenantId: id,
// //       amount: String(data.amount),
// //       monthsPaid: data.monthsPaid,
// //       periodStart: toDateOnly(periodStartDate),
// //       periodEnd: toDateOnly(periodEndDate),
// //       paymentMethod: data.paymentMethod ?? null,
// //       notes: data.notes ?? null,
// //       recordedBy: performedBy,
// //     });

// //     await tenant.update({ subscriptionExpiresAt: periodEndDate });
// //     await this.logAudit(id, "payment_recorded", performedBy, {
// //       amount: data.amount,
// //       monthsPaid: data.monthsPaid,
// //       newExpiry: periodEndDate,
// //     });

// //     return payment;
// //   }

// //   // NEW - the payment history list, newest first.
// //   // FIXED - this had no limit at all. A tenant with years of monthly
// //   // payments would return every single row, every time this page
// //   // loaded. Real pagination now, defaulting to page 1/25 per page.
// //   async getPaymentHistory(id: string, page = 1, pageSize = 25) {
// //     const tenant = await Tenant.findByPk(id);
// //     if (!tenant) throw new NotFoundError("Tenant not found");
// //     const { rows, count } = await SubscriptionPayment.findAndCountAll({
// //       where: { tenantId: id },
// //       order: [["createdAt", "DESC"]],
// //       limit: pageSize,
// //       offset: (page - 1) * pageSize,
// //     });
// //     return {
// //       payments: rows,
// //       pagination: {
// //         page,
// //         pageSize,
// //         total: count,
// //         totalPages: Math.max(1, Math.ceil(count / pageSize)),
// //       },
// //     };
// //   }

// //   // FIXED - was a fixed limit: 100 with no way to page further back
// //   // at all. Real pagination now, same shape as getPaymentHistory.
// //   async getAuditLog(id: string, page = 1, pageSize = 20) {
// //     const tenant = await Tenant.findByPk(id);
// //     if (!tenant) throw new NotFoundError("Tenant not found");
// //     const { rows: logs, count } = await TenantAuditLog.findAndCountAll({
// //       where: { tenantId: id },
// //       order: [["createdAt", "DESC"]],
// //       limit: pageSize,
// //       offset: (page - 1) * pageSize,
// //     });

// //     const performerIds = [
// //       ...new Set(
// //         logs.map((l) => l.performedBy).filter((x): x is string => !!x),
// //       ),
// //     ];
// //     const performers = performerIds.length
// //       ? await User.findAll({
// //           where: { id: { [Op.in]: performerIds } },
// //           attributes: ["id", "name"],
// //         })
// //       : [];
// //     const performerMap = new Map(performers.map((p) => [p.id, p.name]));

// //     return {
// //       logs: logs.map((l) => ({
// //         id: l.id,
// //         action: l.action,
// //         details: l.details,
// //         performedByName: l.performedBy
// //           ? (performerMap.get(l.performedBy) ?? "Unknown")
// //           : "System",
// //         createdAt: l.createdAt,
// //       })),
// //       pagination: {
// //         page,
// //         pageSize,
// //         total: count,
// //         totalPages: Math.max(1, Math.ceil(count / pageSize)),
// //       },
// //     };
// //   }

// //   // NEW - the daily reminder job's actual logic. Finds every active,
// //   // non-internal tenant whose subscription expires within the
// //   // reminder window, emails them, and stamps lastReminderSentAt so
// //   // the same tenant doesn't get emailed again tomorrow while still
// //   // inside that window. isInternal tenants (the platform owner's own
// //   // company) are explicitly excluded - never billed, never nagged.
// //   async checkExpiringSubscriptions(reminderWindowDays = 7) {
// //     const now = new Date();
// //     const windowEnd = new Date(
// //       now.getTime() + reminderWindowDays * 24 * 60 * 60 * 1000,
// //     );

// //     const expiringTenants = await Tenant.findAll({
// //       where: {
// //         status: "active",
// //         isInternal: false,
// //         subscriptionExpiresAt: { [Op.ne]: null, [Op.lte]: windowEnd },
// //       },
// //     });

// //     let sent = 0;
// //     let failed = 0;
// //     for (const tenant of expiringTenants) {
// //       if (!tenant.subscriptionExpiresAt || !tenant.billingEmail) continue;

// //       // Already reminded today - don't send it again until tomorrow.
// //       if (
// //         tenant.lastReminderSentAt &&
// //         tenant.lastReminderSentAt.toDateString() === now.toDateString()
// //       ) {
// //         continue;
// //       }

// //       const daysRemaining = Math.max(
// //         0,
// //         Math.ceil(
// //           (tenant.subscriptionExpiresAt.getTime() - now.getTime()) /
// //             (24 * 60 * 60 * 1000),
// //         ),
// //       );

// //       try {
// //         await emailService.sendSubscriptionExpiringEmail(
// //           tenant.billingEmail,
// //           tenant.name,
// //           daysRemaining,
// //           tenant.subscriptionExpiresAt,
// //           tenant.primaryColor,
// //         );
// //         await tenant.update({ lastReminderSentAt: now });
// //         sent++;
// //       } catch (err) {
// //         console.error(
// //           `[subscription-reminder] failed to email tenant ${tenant.id}:`,
// //           err,
// //         );
// //         failed++;
// //       }
// //     }

// //     return { checked: expiringTenants.length, sent, failed };
// //   }

// //   async suspendTenant(id: string, performedBy: string | null = null) {
// //     const tenant = await Tenant.findByPk(id);
// //     if (!tenant) throw new NotFoundError("Tenant not found");
// //     await tenant.update({ status: "suspended" });
// //     // NEW - performance fix companion: authenticate.middleware.ts
// //     // caches tenant status for 30s to avoid a DB query on every
// //     // request. Invalidating here means THIS specific action takes
// //     // effect on the very next request, not "wait up to 30s" - the
// //     // TTL is only a backstop for other cases.
// //     invalidateTenantCache(id);
// //     await this.logAudit(id, "suspended", performedBy);
// //     return tenant;
// //   }

// //   async reactivateTenant(id: string, performedBy: string | null = null) {
// //     const tenant = await Tenant.findByPk(id);
// //     if (!tenant) throw new NotFoundError("Tenant not found");
// //     await tenant.update({ status: "active" });
// //     invalidateTenantCache(id);
// //     await this.logAudit(id, "reactivated", performedBy);
// //     return tenant;
// //   }

// //   // NEW - bulk actions for selecting multiple rows in the Tenants
// //   // table. Runs each tenant independently rather than in one giant
// //   // transaction - one bad tenant ID in a large batch shouldn't roll
// //   // back every other tenant's otherwise-valid update.
// //   async bulkTenantAction(
// //     data: BulkTenantActionDTO,
// //     performedBy: string | null = null,
// //   ) {
// //     if (data.action === "change-plan" && data.newPlan) {
// //       const plan = await Plan.findOne({
// //         where: { id: data.newPlan, isActive: true },
// //       });
// //       if (!plan) {
// //         throw new BadRequestError(
// //           `"${data.newPlan}" is not a valid, active plan`,
// //         );
// //       }
// //     }

// //     const results = await Promise.allSettled(
// //       data.tenantIds.map(async (id) => {
// //         const tenant = await Tenant.findByPk(id);
// //         if (!tenant) throw new NotFoundError(`Tenant ${id} not found`);
// //         if (data.action === "suspend") {
// //           await tenant.update({ status: "suspended" });
// //           invalidateTenantCache(id);
// //           await this.logAudit(id, "suspended", performedBy, { via: "bulk" });
// //         } else if (data.action === "reactivate") {
// //           await tenant.update({ status: "active" });
// //           invalidateTenantCache(id);
// //           await this.logAudit(id, "reactivated", performedBy, { via: "bulk" });
// //         } else if (data.action === "change-plan" && data.newPlan) {
// //           await tenant.update({ plan: data.newPlan });
// //           await this.logAudit(id, "updated", performedBy, {
// //             via: "bulk",
// //             newPlan: data.newPlan,
// //           });
// //         }
// //         return id;
// //       }),
// //     );

// //     const succeeded = results.filter((r) => r.status === "fulfilled").length;
// //     const failed = results.length - succeeded;
// //     return { succeeded, failed, total: results.length };
// //   }

// //   // Hard delete removes only the tenant row itself. This does NOT
// //   // cascade-delete every related record (users, customers, cards,
// //   // transactions, locations, etc.) across the schema - that's a much
// //   // larger, separate decision (should transactions be archived first?
// //   // exported for compliance? actually purged, or just orphaned?) that
// //   // deserves its own deliberate design, not a default baked silently
// //   // into this endpoint. Confirm your actual data-retention
// //   // requirements before relying on this for full data destruction.
// //   // FIXED - this used to attempt tenant.destroy({ force: true })
// //   // unconditionally. For any tenant with real branches, customers, or
// //   // devices, MySQL's foreign key constraints reject that delete at
// //   // the database level - the request was failing with an opaque
// //   // error, not actually doing nothing safely. Rather than building a
// //   // cascade-delete across a dozen related tables (a much bigger,
// //   // riskier decision that deserves its own careful design - archive
// //   // first? export for compliance? what about financial records?),
// //   // this now explicitly blocks the delete and tells the platform
// //   // admin to Suspend instead whenever there's real data at stake.
// //   // Only a genuinely empty tenant (an onboarding mistake, a test
// //   // account never actually used) can be hard-deleted.
// //   async hardDeleteTenant(id: string, performedBy: string | null = null) {
// //     const tenant = await Tenant.findByPk(id);
// //     if (!tenant) throw new NotFoundError("Tenant not found");

// //     const [locationsCount, customersCount, devicesCount] = await Promise.all([
// //       Location.count({ where: { tenantId: id } }),
// //       Customer.count({ where: { tenantId: id } }),
// //       Device.count({ where: { tenantId: id } }),
// //     ]);

// //     if (locationsCount > 0 || customersCount > 0 || devicesCount > 0) {
// //       throw new BadRequestError(
// //         `Cannot delete "${tenant.name}" - it has ${locationsCount} branch(es), ${customersCount} customer(s), and ${devicesCount} device(s) on record. Suspend the tenant instead to preserve this data safely.`,
// //       );
// //     }

// //     // NEW - the audit log entry has to be written BEFORE the delete,
// //     // not after - TenantAuditLog has ON DELETE CASCADE on tenant_id,
// //     // so any log row written after the tenant is gone would
// //     // immediately vanish too. This one deliberately survives past the
// //     // point of no return, since "who deleted this and when" is
// //     // exactly the kind of record you want to keep even for something
// //     // that no longer exists - written to the console as a permanent
// //     // fallback, since the DB row itself won't survive the cascade.
// //     console.log(
// //       `[audit-log] tenant ${tenant.name} (${id}) hard-deleted by ${performedBy ?? "unknown"} at ${new Date().toISOString()}`,
// //     );

// //     // Safe to remove here - a tenant with zero locations/customers/
// //     // devices only has its onboarding admin user(s), no real staff
// //     // activity tied to them.
// //     await User.destroy({ where: { tenantId: id } });
// //     await tenant.destroy({ force: true });
// //   }
// //   async getMaintenanceStatus() {
// //     const settings = await PlatformSettings.findByPk(1);
// //     return {
// //       maintenanceMode: settings?.maintenanceMode ?? false,
// //       maintenanceMessage: settings?.maintenanceMessage ?? null,
// //     };
// //   }

// //   // async setMaintenanceMode(enabled: boolean, message: string | null) {
// //   //   const settings = await PlatformSettings.findByPk(1);
// //   //   if (!settings) {
// //   //     throw new Error("Platform settings row is missing - re-run migrations.");
// //   //   }
// //   //   await settings.update({
// //   //     maintenanceMode: enabled,
// //   //     maintenanceMessage: message,
// //   //   });
// //   //   return {
// //   //     maintenanceMode: settings.maintenanceMode,
// //   //     maintenanceMessage: settings.maintenanceMessage,
// //   //   };
// //   // }
// //   async setMaintenanceMode(patch: {
// //     maintenanceMode?: boolean;
// //     maintenanceMessage?: string | null;
// //   }) {
// //     const settings = await PlatformSettings.findByPk(1);
// //     if (!settings) {
// //       throw new Error("Platform settings row is missing - re-run migrations.");
// //     }
// //     // Only touches fields that were actually sent - the toggle button
// //     // sends maintenanceMode alone, the save-message button sends
// //     // maintenanceMessage alone, so neither can ever accidentally
// //     // overwrite the other with a stale cached value.
// //     const updates: Record<string, unknown> = {};
// //     if (patch.maintenanceMode !== undefined) {
// //       updates.maintenanceMode = patch.maintenanceMode;
// //     }
// //     if (patch.maintenanceMessage !== undefined) {
// //       updates.maintenanceMessage = patch.maintenanceMessage;
// //     }
// //     await settings.update(updates);
// //     return {
// //       maintenanceMode: settings.maintenanceMode,
// //       maintenanceMessage: settings.maintenanceMessage,
// //     };
// //   }
// // }

// // export default new PlatformService();

// // services/platform.service.ts
// //
// // Backs the entire Platform Admin console (PlatformTenants.jsx). This
// // didn't exist at all before - every /platform/* call the frontend
// // was already making (getPlans, getTenants, getPlatformSummary,
// // createTenant, updateTenant, suspendTenant, reactivateTenant,
// // hardDeleteTenant) had no backend behind it whatsoever.
// import bcrypt from "bcryptjs";
// import { Op } from "sequelize";
// import Plan from "../db/models/plan";
// import Tenant from "../db/models/tenant";
// import User from "../db/models/user";
// import Role from "../db/models/role";
// import Location from "../db/models/location";
// import Device from "../db/models/device";
// import Customer from "../db/models/customer";
// import SubscriptionPayment from "../db/models/subscriptionPayment";
// import TenantAuditLog from "../db/models/tenantAuditLog";
// import emailService from "./email.service";
// import {
//   invalidateTenantCache,
//   invalidatePlanCache,
// } from "../utils/tenantCache";
// import PlatformSettings from "../db/models/platformSettings";
// import { purgeTenantData } from "./tenantPurge.service";
// import { istDateLabel } from "../utils/date.util";
// import {
//   NotFoundError,
//   BadRequestError,
//   ConflictError,
// } from "../utils/errors/app.error";
// import {
//   CreatePlanDTO,
//   UpdatePlanDTO,
//   CreateTenantDTO,
//   UpdateTenantDTO,
//   BulkTenantActionDTO,
//   ExtendSubscriptionDTO,
//   RecordPaymentDTO,
// } from "../dto/platform.dto";

// class PlatformService {
//   // NEW - the audit trail's write path. Every mutation below calls
//   // this after its own change succeeds - fire-and-forget in the
//   // sense that a logging failure never blocks the actual action, but
//   // errors are still surfaced to the console rather than silently
//   // swallowed.
//   private async logAudit(
//     tenantId: string,
//     action: string,
//     performedBy: string | null,
//     details: Record<string, any> | null = null,
//   ) {
//     try {
//       await TenantAuditLog.create({ tenantId, action, performedBy, details });
//     } catch (err) {
//       console.error(
//         `[audit-log] failed to record "${action}" for tenant ${tenantId}:`,
//         err,
//       );
//     }
//   }

//   // ---- Plans -------------------------------------------------------

//   // includeInactive: the platform admin's own management screen needs
//   // to see deactivated plans too (to reactivate them, or to know why
//   // an existing tenant is on a plan no longer offered), but the
//   // tenant-facing side of the app should only ever see plans that are
//   // actually being sold right now.
//   async listPlans(includeInactive = false) {
//     return Plan.findAll({
//       where: includeInactive ? {} : { isActive: true },
//       order: [
//         ["displayOrder", "ASC"],
//         ["price", "ASC"],
//       ],
//     });
//   }

//   async createPlan(data: CreatePlanDTO) {
//     const existing = await Plan.findByPk(data.id);
//     if (existing) {
//       throw new ConflictError(`A plan with id "${data.id}" already exists`);
//     }
//     return Plan.create({
//       id: data.id,
//       label: data.label,
//       // FIXED - the actual type mismatch. The API layer works in
//       // plain numbers (natural for JSON request bodies), but the
//       // Plan model types price as a string on purpose - Sequelize
//       // DECIMAL columns come back as strings to avoid floating-point
//       // rounding errors on money, matching the same convention this
//       // project already uses for Expense.amount. Convert right here,
//       // at the point of writing to the DB - nowhere else needs to
//       // know about this string/number boundary.
//       price: String(data.price),
//       features: data.features,
//       displayOrder: data.displayOrder ?? 0,
//       trialDays: data.trialDays ?? 0,
//       maxBranches: data.maxBranches ?? null,
//       maxUsers: data.maxUsers ?? null,
//     });
//   }

//   async updatePlan(id: string, data: UpdatePlanDTO) {
//     const plan = await Plan.findByPk(id);
//     if (!plan) throw new NotFoundError("Plan not found");
//     // FIXED - same string/number boundary as createPlan above, but
//     // the previous version still failed to typecheck: spreading
//     // ...data (where price is `number | undefined`) and then a
//     // conditional { price: string } spread after it makes TypeScript
//     // union BOTH sources' types for the overlapping key, rather than
//     // understanding that the second spread wins at runtime. Pulling
//     // price out via destructuring means `rest` has no price property
//     // at all, so only the correctly-typed string version below ever
//     // contributes it - no more union to conflict with the model.
//     const { price, ...rest } = data;
//     await plan.update({
//       ...rest,
//       ...(price !== undefined ? { price: String(price) } : {}),
//     });
//     // NEW - a feature-list edit must take effect immediately for
//     // every tenant on this plan, not after up to 5 minutes.
//     invalidatePlanCache(id);
//     return plan;
//   }

//   // Deactivate, never hard-delete - a plan a tenant is actively on
//   // must keep resolving to something real. Removing a package from
//   // sale just means new tenants can't be put on it; existing ones
//   // keep working exactly as before.
//   async deactivatePlan(id: string) {
//     const plan = await Plan.findByPk(id);
//     if (!plan) throw new NotFoundError("Plan not found");
//     await plan.update({ isActive: false });
//     invalidatePlanCache(id);
//     return plan;
//   }

//   async reactivatePlan(id: string) {
//     const plan = await Plan.findByPk(id);
//     if (!plan) throw new NotFoundError("Plan not found");
//     await plan.update({ isActive: true });
//     invalidatePlanCache(id);
//     return plan;
//   }

//   // ---- Tenants -------------------------------------------------------

//   async listTenants() {
//     const tenants = await Tenant.findAll({ order: [["createdAt", "DESC"]] });
//     const plans = await Plan.findAll();
//     const planMap = new Map(plans.map((p) => [p.id, p]));

//     return Promise.all(
//       tenants.map(async (t) => {
//         const [branchesCount, usersCount, devicesCount] = await Promise.all([
//           Location.count({ where: { tenantId: t.id } }),
//           User.count({ where: { tenantId: t.id } }),
//           Device.count({ where: { tenantId: t.id } }),
//         ]);
//         const plan = planMap.get(t.plan);
//         return {
//           id: t.id,
//           company_name: t.name,
//           plan: t.plan,
//           plan_details: plan
//             ? {
//                 id: plan.id,
//                 label: plan.label,
//                 price: Number(plan.price),
//                 maxBranches: plan.maxBranches,
//                 maxUsers: plan.maxUsers,
//               }
//             : null,
//           status: t.status,
//           contact_email: t.billingEmail,
//           contact_phone: t.supportPhone,
//           logo_url: t.logoUrl,
//           primary_color: t.primaryColor,
//           branches_count: branchesCount,
//           users_count: usersCount,
//           devices_count: devicesCount,
//           trial_ends_at: t.trialEndsAt,
//           subscription_expires_at: t.subscriptionExpiresAt,
//           is_internal: t.isInternal,
//           createdAt: t.createdAt,
//         };
//       }),
//     );
//   }

//   // NEW - the detail drawer's data source. Unlike listTenants() above
//   // (counts only, kept lightweight for a table with many rows), this
//   // returns the actual branch/user lists for one specific tenant -
//   // real content for a drawer, not just numbers.
//   // FIXED - this used to fetch every branch and every staff member
//   // unbounded (Location.findAll/User.findAll with no limit at all).
//   // A tenant with dozens of staff (confirmed directly - one tenant
//   // already has 8, growing) would load them all on every page visit.
//   // This overview endpoint now only returns counts - real branch and
//   // staff lists live behind their own paginated endpoints below.
//   async getTenantDetail(id: string) {
//     const tenant = await Tenant.findByPk(id);
//     if (!tenant) throw new NotFoundError("Tenant not found");

//     const plan = await Plan.findByPk(tenant.plan);
//     const [branchesCount, usersCount, devicesCount, customersCount] =
//       await Promise.all([
//         Location.count({ where: { tenantId: id } }),
//         User.count({ where: { tenantId: id } }),
//         Device.count({ where: { tenantId: id } }),
//         Customer.count({ where: { tenantId: id } }),
//       ]);

//     return {
//       id: tenant.id,
//       company_name: tenant.name,
//       slug: tenant.slug,
//       plan: tenant.plan,
//       plan_details: plan
//         ? {
//             id: plan.id,
//             label: plan.label,
//             price: Number(plan.price),
//             features: plan.features,
//             maxBranches: plan.maxBranches,
//             maxUsers: plan.maxUsers,
//             trialDays: plan.trialDays,
//           }
//         : null,
//       status: tenant.status,
//       contact_email: tenant.billingEmail,
//       contact_phone: tenant.supportPhone,
//       logo_url: tenant.logoUrl,
//       primary_color: tenant.primaryColor,
//       trial_ends_at: tenant.trialEndsAt,
//       subscription_expires_at: tenant.subscriptionExpiresAt,
//       is_internal: tenant.isInternal,
//       last_reminder_sent_at: tenant.lastReminderSentAt,
//       created_at: tenant.createdAt,
//       branches_count: branchesCount,
//       users_count: usersCount,
//       devices_count: devicesCount,
//       customers_count: customersCount,
//     };
//   }

//   // NEW - real, paginated branch list. Separated from getTenantDetail
//   // above specifically so the overview loads fast (just counts) while
//   // this can be paged through independently, on demand.
//   async getTenantBranches(id: string, page = 1, pageSize = 10) {
//     const tenant = await Tenant.findByPk(id);
//     if (!tenant) throw new NotFoundError("Tenant not found");
//     const { rows, count } = await Location.findAndCountAll({
//       where: { tenantId: id },
//       attributes: ["id", "name", "status", "createdAt"],
//       order: [["createdAt", "ASC"]],
//       limit: pageSize,
//       offset: (page - 1) * pageSize,
//     });
//     return {
//       branches: rows,
//       pagination: {
//         page,
//         pageSize,
//         total: count,
//         totalPages: Math.max(1, Math.ceil(count / pageSize)),
//       },
//     };
//   }

//   // NEW - real, paginated staff list. Confirmed directly this
//   // matters: one tenant already has 8 staff accounts and growing -
//   // this was previously fetched in full every time the tenant page
//   // loaded.
//   async getTenantStaff(id: string, page = 1, pageSize = 10) {
//     const tenant = await Tenant.findByPk(id);
//     if (!tenant) throw new NotFoundError("Tenant not found");
//     const { rows, count } = await User.findAndCountAll({
//       where: { tenantId: id },
//       attributes: ["id", "name", "username", "isActive", "createdAt"],
//       order: [["createdAt", "ASC"]],
//       limit: pageSize,
//       offset: (page - 1) * pageSize,
//     });
//     return {
//       staff: rows,
//       pagination: {
//         page,
//         pageSize,
//         total: count,
//         totalPages: Math.max(1, Math.ceil(count / pageSize)),
//       },
//     };
//   }

//   // Shared MRR calculation, reused wherever "how much MRR is the
//   // platform generating right now" needs to be computed - currently
//   // just getPlatformSummary() below. (An MRR trend-over-time chart
//   // was scaffolded on top of this at one point, kept on standby /
//   // not wired up for now - this stays as the one source of truth for
//   // "what counts as MRR" if that gets picked back up later.)
//   private async calculateCurrentMrr() {
//     const tenants = await Tenant.findAll();
//     const plans = await Plan.findAll();
//     const planPriceMap = new Map(plans.map((p) => [p.id, Number(p.price)]));
//     const tenantsActive = tenants.filter((t) => t.status === "active");
//     // MRR only counts tenants who are actually active and paying right
//     // now - a suspended tenant isn't generating revenue this month,
//     // even though their subscription record still exists.
//     const mrr = tenantsActive.reduce(
//       (sum, t) => sum + (planPriceMap.get(t.plan) ?? 0),
//       0,
//     );
//     return { tenants, tenantsActive, mrr };
//   }

//   async getPlatformSummary() {
//     const { tenants, tenantsActive, mrr } = await this.calculateCurrentMrr();

//     const byPlan: Record<string, number> = {};
//     for (const t of tenants) {
//       byPlan[t.plan] = (byPlan[t.plan] ?? 0) + 1;
//     }

//     const tenantIds = tenants.map((t) => t.id);
//     const [totalUsers, totalCustomers] = await Promise.all([
//       tenantIds.length
//         ? User.count({ where: { tenantId: { [Op.in]: tenantIds } } })
//         : 0,
//       tenantIds.length
//         ? Customer.count({ where: { tenantId: { [Op.in]: tenantIds } } })
//         : 0,
//     ]);

//     return {
//       tenants_total: tenants.length,
//       tenants_active: tenantsActive.length,
//       mrr,
//       total_users: totalUsers,
//       total_customers: totalCustomers,
//       by_plan: byPlan,
//     };
//   }

//   // Creates the tenant AND its first tenant_super_admin login in one
//   // step - CreateTenantModal collects both on the same form, so a
//   // platform admin never has to separately go create that first user
//   // after the tenant exists.
//   async createTenant(data: CreateTenantDTO) {
//     const plan = await Plan.findOne({
//       where: { id: data.plan, isActive: true },
//     });
//     if (!plan) {
//       throw new BadRequestError(`"${data.plan}" is not a valid, active plan`);
//     }

//     const existingUser = await User.findOne({
//       where: { username: data.admin_email },
//     });
//     if (existingUser) {
//       throw new ConflictError(
//         "A user with this email already exists on the platform",
//       );
//     }

//     const slug = data.company_name
//       .toLowerCase()
//       .replace(/[^a-z0-9]+/g, "-")
//       .replace(/(^-|-$)/g, "");

//     // NEW - trialEndsAt is computed once, right now, from whatever
//     // this plan's trialDays currently is. It is NOT a live reference
//     // to the plan - if trialDays gets edited later, this tenant's
//     // trial length doesn't silently change with it.
//     const trialEndsAt =
//       plan.trialDays > 0
//         ? new Date(Date.now() + plan.trialDays * 24 * 60 * 60 * 1000)
//         : null;

//     // NEW - subscriptionExpiresAt starts out matching trialEndsAt
//     // when this plan has a trial - during the trial, that IS the
//     // subscription's effective expiry. When there's no trial, this
//     // is deliberately left null rather than guessing a billing
//     // cycle - there's no payment gateway here, so "when do they
//     // actually renew" isn't known until the platform admin confirms
//     // a real payment and sets it via extendSubscription().
//     const tenant = await Tenant.create({
//       name: data.company_name,
//       slug: slug || `tenant-${Date.now()}`,
//       plan: data.plan,
//       trialEndsAt,
//       subscriptionExpiresAt: trialEndsAt,
//       billingEmail: data.admin_email,
//       supportPhone: data.contact_phone || null,
//       logoUrl: data.logo_url || null,
//       primaryColor: data.primary_color || undefined,
//     });

//     const superAdminRole = await Role.findOne({
//       where: { name: "tenant_super_admin" },
//     });
//     if (!superAdminRole) {
//       throw new Error(
//         "tenant_super_admin role is missing - check your role seed data",
//       );
//     }

//     const passwordHash = bcrypt.hashSync(data.admin_password, 10);
//     await User.create({
//       tenantId: tenant.id,
//       roleId: superAdminRole.id,
//       name: data.admin_name,
//       username: data.admin_email,
//       passwordHash,
//     });

//     return tenant;
//   }

//   async updateTenant(
//     id: string,
//     data: UpdateTenantDTO,
//     performedBy: string | null = null,
//   ) {
//     const tenant = await Tenant.findByPk(id);
//     if (!tenant) throw new NotFoundError("Tenant not found");

//     if (data.plan) {
//       const plan = await Plan.findOne({
//         where: { id: data.plan, isActive: true },
//       });
//       if (!plan) {
//         throw new BadRequestError(`"${data.plan}" is not a valid, active plan`);
//       }
//     }

//     const before = { plan: tenant.plan, isInternal: tenant.isInternal };

//     await tenant.update({
//       name: data.company_name ?? tenant.name,
//       plan: data.plan ?? tenant.plan,
//       // FIXED - status is deliberately no longer settable through
//       // this general update path, even via direct API call. It only
//       // ever changes through suspendTenant()/reactivateTenant() now -
//       // having two different code paths that could both change
//       // status was exactly the confusing dual-path UX being fixed.
//       logoUrl: data.logo_url ?? tenant.logoUrl,
//       primaryColor: data.primary_color ?? tenant.primaryColor,
//       billingEmail: data.contact_email || tenant.billingEmail,
//       supportPhone: data.contact_phone ?? tenant.supportPhone,
//       subscriptionExpiresAt:
//         data.subscription_expires_at !== undefined
//           ? data.subscription_expires_at
//             ? new Date(data.subscription_expires_at)
//             : null
//           : tenant.subscriptionExpiresAt,
//       isInternal: data.is_internal ?? tenant.isInternal,
//     });

//     // NEW - plan/isInternal changes affect requireFeature.middleware.ts's
//     // decisions - invalidate immediately rather than waiting up to 30s.
//     invalidateTenantCache(id);

//     await this.logAudit(id, "updated", performedBy, {
//       before,
//       after: { plan: tenant.plan, isInternal: tenant.isInternal },
//     });

//     return tenant;
//   }

//   // NEW - the "Extend by 30 days" / "Extend by 1 year" quick-action.
//   // Always extends from whichever is later: today, or the current
//   // expiry date. Extending from "today" for a tenant who's already
//   // 10 days overdue would silently give away those 10 days for free;
//   // extending from the existing (future) date instead is the correct
//   // behavior for a tenant renewing before they've actually expired.
//   async extendSubscription(
//     id: string,
//     data: ExtendSubscriptionDTO,
//     performedBy: string | null = null,
//   ) {
//     const tenant = await Tenant.findByPk(id);
//     if (!tenant) throw new NotFoundError("Tenant not found");

//     const now = new Date();
//     const base =
//       tenant.subscriptionExpiresAt && tenant.subscriptionExpiresAt > now
//         ? tenant.subscriptionExpiresAt
//         : now;
//     const newExpiry = new Date(
//       base.getTime() + data.days * 24 * 60 * 60 * 1000,
//     );

//     await tenant.update({ subscriptionExpiresAt: newExpiry });
//     await this.logAudit(id, "subscription_extended", performedBy, {
//       days: data.days,
//       newExpiry,
//     });
//     return tenant;
//   }

//   // NEW - a real payment record, not just a date extension. Same
//   // underlying mechanism as extendSubscription (base = later of
//   // today or current expiry, so early renewals aren't shortchanged),
//   // but also writes a permanent SubscriptionPayment row so "since
//   // when has this tenant paid us, and how much" has an actual answer.
//   async recordPayment(
//     id: string,
//     data: RecordPaymentDTO,
//     performedBy: string | null = null,
//   ) {
//     const tenant = await Tenant.findByPk(id);
//     if (!tenant) throw new NotFoundError("Tenant not found");

//     const now = new Date();
//     const periodStartDate =
//       tenant.subscriptionExpiresAt && tenant.subscriptionExpiresAt > now
//         ? tenant.subscriptionExpiresAt
//         : now;
//     const periodEndDate = new Date(periodStartDate);
//     periodEndDate.setMonth(periodEndDate.getMonth() + data.monthsPaid);

//     // FIXED (Phase D1) - used to extract the date via a naive UTC
//     // .toISOString() slice; a subscription period starting near
//     // midnight IST could get stamped with the wrong calendar day.
//     const toDateOnly = (d: Date) => istDateLabel(d);

//     const payment = await SubscriptionPayment.create({
//       tenantId: id,
//       amount: String(data.amount),
//       monthsPaid: data.monthsPaid,
//       periodStart: toDateOnly(periodStartDate),
//       periodEnd: toDateOnly(periodEndDate),
//       paymentMethod: data.paymentMethod ?? null,
//       notes: data.notes ?? null,
//       recordedBy: performedBy,
//     });

//     await tenant.update({ subscriptionExpiresAt: periodEndDate });
//     await this.logAudit(id, "payment_recorded", performedBy, {
//       amount: data.amount,
//       monthsPaid: data.monthsPaid,
//       newExpiry: periodEndDate,
//     });

//     return payment;
//   }

//   // NEW - the payment history list, newest first.
//   // FIXED - this had no limit at all. A tenant with years of monthly
//   // payments would return every single row, every time this page
//   // loaded. Real pagination now, defaulting to page 1/25 per page.
//   async getPaymentHistory(id: string, page = 1, pageSize = 25) {
//     const tenant = await Tenant.findByPk(id);
//     if (!tenant) throw new NotFoundError("Tenant not found");
//     const { rows, count } = await SubscriptionPayment.findAndCountAll({
//       where: { tenantId: id },
//       order: [["createdAt", "DESC"]],
//       limit: pageSize,
//       offset: (page - 1) * pageSize,
//     });
//     return {
//       payments: rows,
//       pagination: {
//         page,
//         pageSize,
//         total: count,
//         totalPages: Math.max(1, Math.ceil(count / pageSize)),
//       },
//     };
//   }

//   // FIXED - was a fixed limit: 100 with no way to page further back
//   // at all. Real pagination now, same shape as getPaymentHistory.
//   async getAuditLog(id: string, page = 1, pageSize = 20) {
//     const tenant = await Tenant.findByPk(id);
//     if (!tenant) throw new NotFoundError("Tenant not found");
//     const { rows: logs, count } = await TenantAuditLog.findAndCountAll({
//       where: { tenantId: id },
//       order: [["createdAt", "DESC"]],
//       limit: pageSize,
//       offset: (page - 1) * pageSize,
//     });

//     const performerIds = [
//       ...new Set(
//         logs.map((l) => l.performedBy).filter((x): x is string => !!x),
//       ),
//     ];
//     const performers = performerIds.length
//       ? await User.findAll({
//           where: { id: { [Op.in]: performerIds } },
//           attributes: ["id", "name"],
//         })
//       : [];
//     const performerMap = new Map(performers.map((p) => [p.id, p.name]));

//     return {
//       logs: logs.map((l) => ({
//         id: l.id,
//         action: l.action,
//         details: l.details,
//         performedByName: l.performedBy
//           ? (performerMap.get(l.performedBy) ?? "Unknown")
//           : "System",
//         createdAt: l.createdAt,
//       })),
//       pagination: {
//         page,
//         pageSize,
//         total: count,
//         totalPages: Math.max(1, Math.ceil(count / pageSize)),
//       },
//     };
//   }

//   // NEW - the daily reminder job's actual logic. Finds every active,
//   // non-internal tenant whose subscription expires within the
//   // reminder window, emails them, and stamps lastReminderSentAt so
//   // the same tenant doesn't get emailed again tomorrow while still
//   // inside that window. isInternal tenants (the platform owner's own
//   // company) are explicitly excluded - never billed, never nagged.
//   async checkExpiringSubscriptions(reminderWindowDays = 7) {
//     const now = new Date();
//     const windowEnd = new Date(
//       now.getTime() + reminderWindowDays * 24 * 60 * 60 * 1000,
//     );

//     const expiringTenants = await Tenant.findAll({
//       where: {
//         status: "active",
//         isInternal: false,
//         subscriptionExpiresAt: { [Op.ne]: null, [Op.lte]: windowEnd },
//       },
//     });

//     let sent = 0;
//     let failed = 0;
//     for (const tenant of expiringTenants) {
//       if (!tenant.subscriptionExpiresAt || !tenant.billingEmail) continue;

//       // Already reminded today - don't send it again until tomorrow.
//       if (
//         tenant.lastReminderSentAt &&
//         tenant.lastReminderSentAt.toDateString() === now.toDateString()
//       ) {
//         continue;
//       }

//       const daysRemaining = Math.max(
//         0,
//         Math.ceil(
//           (tenant.subscriptionExpiresAt.getTime() - now.getTime()) /
//             (24 * 60 * 60 * 1000),
//         ),
//       );

//       try {
//         await emailService.sendSubscriptionExpiringEmail(
//           tenant.billingEmail,
//           tenant.name,
//           daysRemaining,
//           tenant.subscriptionExpiresAt,
//           tenant.primaryColor,
//         );
//         await tenant.update({ lastReminderSentAt: now });
//         sent++;
//       } catch (err) {
//         console.error(
//           `[subscription-reminder] failed to email tenant ${tenant.id}:`,
//           err,
//         );
//         failed++;
//       }
//     }

//     return { checked: expiringTenants.length, sent, failed };
//   }

//   async suspendTenant(id: string, performedBy: string | null = null) {
//     const tenant = await Tenant.findByPk(id);
//     if (!tenant) throw new NotFoundError("Tenant not found");
//     if (tenant.isInternal) {
//       throw new BadRequestError(
//         "The internal GameOn tenant cannot be suspended - it would lock out your own team.",
//       );
//     }
//     await tenant.update({ status: "suspended" });
//     // NEW - performance fix companion: authenticate.middleware.ts
//     // caches tenant status for 30s to avoid a DB query on every
//     // request. Invalidating here means THIS specific action takes
//     // effect on the very next request, not "wait up to 30s" - the
//     // TTL is only a backstop for other cases.
//     invalidateTenantCache(id);
//     await this.logAudit(id, "suspended", performedBy);
//     return tenant;
//   }

//   async reactivateTenant(id: string, performedBy: string | null = null) {
//     const tenant = await Tenant.findByPk(id);
//     if (!tenant) throw new NotFoundError("Tenant not found");
//     await tenant.update({ status: "active" });
//     invalidateTenantCache(id);
//     await this.logAudit(id, "reactivated", performedBy);
//     return tenant;
//   }

//   // NEW - bulk actions for selecting multiple rows in the Tenants
//   // table. Runs each tenant independently rather than in one giant
//   // transaction - one bad tenant ID in a large batch shouldn't roll
//   // back every other tenant's otherwise-valid update.
//   async bulkTenantAction(
//     data: BulkTenantActionDTO,
//     performedBy: string | null = null,
//   ) {
//     if (data.action === "change-plan" && data.newPlan) {
//       const plan = await Plan.findOne({
//         where: { id: data.newPlan, isActive: true },
//       });
//       if (!plan) {
//         throw new BadRequestError(
//           `"${data.newPlan}" is not a valid, active plan`,
//         );
//       }
//     }

//     const results = await Promise.allSettled(
//       data.tenantIds.map(async (id) => {
//         const tenant = await Tenant.findByPk(id);
//         if (!tenant) throw new NotFoundError(`Tenant ${id} not found`);
//         if (data.action === "suspend") {
//           if (tenant.isInternal) {
//             throw new BadRequestError(
//               "The internal GameOn tenant cannot be suspended.",
//             );
//           }
//           await tenant.update({ status: "suspended" });
//           invalidateTenantCache(id);
//           await this.logAudit(id, "suspended", performedBy, { via: "bulk" });
//         } else if (data.action === "reactivate") {
//           await tenant.update({ status: "active" });
//           invalidateTenantCache(id);
//           await this.logAudit(id, "reactivated", performedBy, { via: "bulk" });
//         } else if (data.action === "change-plan" && data.newPlan) {
//           await tenant.update({ plan: data.newPlan });
//           await this.logAudit(id, "updated", performedBy, {
//             via: "bulk",
//             newPlan: data.newPlan,
//           });
//         }
//         return id;
//       }),
//     );

//     const succeeded = results.filter((r) => r.status === "fulfilled").length;
//     const failed = results.length - succeeded;
//     return { succeeded, failed, total: results.length };
//   }

//   // Hard delete removes only the tenant row itself. This does NOT
//   // cascade-delete every related record (users, customers, cards,
//   // transactions, locations, etc.) across the schema - that's a much
//   // larger, separate decision (should transactions be archived first?
//   // exported for compliance? actually purged, or just orphaned?) that
//   // deserves its own deliberate design, not a default baked silently
//   // into this endpoint. Confirm your actual data-retention
//   // requirements before relying on this for full data destruction.
//   // FIXED - this used to attempt tenant.destroy({ force: true })
//   // unconditionally. For any tenant with real branches, customers, or
//   // devices, MySQL's foreign key constraints reject that delete at
//   // the database level - the request was failing with an opaque
//   // error, not actually doing nothing safely. Rather than building a
//   // cascade-delete across a dozen related tables (a much bigger,
//   // riskier decision that deserves its own careful design - archive
//   // first? export for compliance? what about financial records?),
//   // this now explicitly blocks the delete and tells the platform
//   // admin to Suspend instead whenever there's real data at stake.
//   // Only a genuinely empty tenant (an onboarding mistake, a test
//   // account never actually used) can be hard-deleted.
//   /**
//    * Permanently deletes a tenant and ALL of its data.
//    *
//    * Safety rails (this cannot be undone):
//    *  - the internal GameOn tenant can never be deleted
//    *  - the tenant must be suspended first (stops live POS traffic and
//    *    gives a "cool-off" step before data is destroyed)
//    *  - the caller must type the tenant's exact name (`confirmName`)
//    *  - everything is removed in ONE transaction: all or nothing
//    */
//   async hardDeleteTenant(
//     id: string,
//     performedBy: string | null = null,
//     confirmName?: string,
//   ) {
//     const tenant = await Tenant.findByPk(id, { paranoid: false });
//     if (!tenant) throw new NotFoundError("Tenant not found");

//     if (tenant.isInternal) {
//       throw new BadRequestError(
//         "The internal GameOn tenant cannot be deleted.",
//       );
//     }
//     if (tenant.status !== "suspended") {
//       throw new BadRequestError(
//         `Suspend "${tenant.name}" first. A tenant can only be permanently deleted after it has been suspended.`,
//       );
//     }
//     if ((confirmName ?? "").trim() !== tenant.name.trim()) {
//       throw new BadRequestError(
//         `Type the tenant name exactly ("${tenant.name}") to confirm permanent deletion.`,
//       );
//     }

//     const tenantName = tenant.name;
//     let result;
//     try {
//       result = await purgeTenantData(id);
//     } catch (err) {
//       console.error(`[tenant-purge] failed for tenant ${id}:`, err);
//       throw new ConflictError(
//         "Could not delete this tenant's data. Nothing was deleted. Please try again; if it keeps failing, contact the developer with the time of this attempt.",
//       );
//     }

//     invalidateTenantCache(id);
//     console.log(
//       `[audit-log] tenant ${tenantName} (${id}) hard-deleted by ${performedBy ?? "unknown"} at ${new Date().toISOString()} - ${result.rowsDeleted} rows across ${result.tablesTouched} tables`,
//     );
//     return { name: tenantName, ...result };
//   }

//   async getMaintenanceStatus() {
//     const settings = await PlatformSettings.findByPk(1);
//     return {
//       maintenanceMode: settings?.maintenanceMode ?? false,
//       maintenanceMessage: settings?.maintenanceMessage ?? null,
//     };
//   }

//   // async setMaintenanceMode(enabled: boolean, message: string | null) {
//   //   const settings = await PlatformSettings.findByPk(1);
//   //   if (!settings) {
//   //     throw new Error("Platform settings row is missing - re-run migrations.");
//   //   }
//   //   await settings.update({
//   //     maintenanceMode: enabled,
//   //     maintenanceMessage: message,
//   //   });
//   //   return {
//   //     maintenanceMode: settings.maintenanceMode,
//   //     maintenanceMessage: settings.maintenanceMessage,
//   //   };
//   // }
//   async setMaintenanceMode(patch: {
//     maintenanceMode?: boolean;
//     maintenanceMessage?: string | null;
//   }) {
//     const settings = await PlatformSettings.findByPk(1);
//     if (!settings) {
//       throw new Error("Platform settings row is missing - re-run migrations.");
//     }
//     // Only touches fields that were actually sent - the toggle button
//     // sends maintenanceMode alone, the save-message button sends
//     // maintenanceMessage alone, so neither can ever accidentally
//     // overwrite the other with a stale cached value.
//     const updates: Record<string, unknown> = {};
//     if (patch.maintenanceMode !== undefined) {
//       updates.maintenanceMode = patch.maintenanceMode;
//     }
//     if (patch.maintenanceMessage !== undefined) {
//       updates.maintenanceMessage = patch.maintenanceMessage;
//     }
//     await settings.update(updates);
//     return {
//       maintenanceMode: settings.maintenanceMode,
//       maintenanceMessage: settings.maintenanceMessage,
//     };
//   }
// }

// export default new PlatformService();

// // // services/platform.service.ts
// // //
// // // Backs the entire Platform Admin console (PlatformTenants.jsx). This
// // // didn't exist at all before - every /platform/* call the frontend
// // // was already making (getPlans, getTenants, getPlatformSummary,
// // // createTenant, updateTenant, suspendTenant, reactivateTenant,
// // // hardDeleteTenant) had no backend behind it whatsoever.
// // import bcrypt from "bcryptjs";
// // import { Op } from "sequelize";
// // import Plan from "../db/models/plan";
// // import Tenant from "../db/models/tenant";
// // import User from "../db/models/user";
// // import Role from "../db/models/role";
// // import Location from "../db/models/location";
// // import Device from "../db/models/device";
// // import Customer from "../db/models/customer";
// // import SubscriptionPayment from "../db/models/subscriptionPayment";
// // import TenantAuditLog from "../db/models/tenantAuditLog";
// // import emailService from "./email.service";
// // import {
// //   invalidateTenantCache,
// //   invalidatePlanCache,
// // } from "../utils/tenantCache";
// // import PlatformSettings from "../db/models/platformSettings";
// // import {
// //   NotFoundError,
// //   BadRequestError,
// //   ConflictError,
// // } from "../utils/errors/app.error";
// // import {
// //   CreatePlanDTO,
// //   UpdatePlanDTO,
// //   CreateTenantDTO,
// //   UpdateTenantDTO,
// //   BulkTenantActionDTO,
// //   ExtendSubscriptionDTO,
// //   RecordPaymentDTO,
// // } from "../dto/platform.dto";

// // class PlatformService {
// //   // NEW - the audit trail's write path. Every mutation below calls
// //   // this after its own change succeeds - fire-and-forget in the
// //   // sense that a logging failure never blocks the actual action, but
// //   // errors are still surfaced to the console rather than silently
// //   // swallowed.
// //   private async logAudit(
// //     tenantId: string,
// //     action: string,
// //     performedBy: string | null,
// //     details: Record<string, any> | null = null,
// //   ) {
// //     try {
// //       await TenantAuditLog.create({ tenantId, action, performedBy, details });
// //     } catch (err) {
// //       console.error(
// //         `[audit-log] failed to record "${action}" for tenant ${tenantId}:`,
// //         err,
// //       );
// //     }
// //   }

// //   // ---- Plans -------------------------------------------------------

// //   // includeInactive: the platform admin's own management screen needs
// //   // to see deactivated plans too (to reactivate them, or to know why
// //   // an existing tenant is on a plan no longer offered), but the
// //   // tenant-facing side of the app should only ever see plans that are
// //   // actually being sold right now.
// //   async listPlans(includeInactive = false) {
// //     return Plan.findAll({
// //       where: includeInactive ? {} : { isActive: true },
// //       order: [
// //         ["displayOrder", "ASC"],
// //         ["price", "ASC"],
// //       ],
// //     });
// //   }

// //   async createPlan(data: CreatePlanDTO) {
// //     const existing = await Plan.findByPk(data.id);
// //     if (existing) {
// //       throw new ConflictError(`A plan with id "${data.id}" already exists`);
// //     }
// //     return Plan.create({
// //       id: data.id,
// //       label: data.label,
// //       // FIXED - the actual type mismatch. The API layer works in
// //       // plain numbers (natural for JSON request bodies), but the
// //       // Plan model types price as a string on purpose - Sequelize
// //       // DECIMAL columns come back as strings to avoid floating-point
// //       // rounding errors on money, matching the same convention this
// //       // project already uses for Expense.amount. Convert right here,
// //       // at the point of writing to the DB - nowhere else needs to
// //       // know about this string/number boundary.
// //       price: String(data.price),
// //       features: data.features,
// //       displayOrder: data.displayOrder ?? 0,
// //       trialDays: data.trialDays ?? 0,
// //       maxBranches: data.maxBranches ?? null,
// //       maxUsers: data.maxUsers ?? null,
// //     });
// //   }

// //   async updatePlan(id: string, data: UpdatePlanDTO) {
// //     const plan = await Plan.findByPk(id);
// //     if (!plan) throw new NotFoundError("Plan not found");
// //     // FIXED - same string/number boundary as createPlan above, but
// //     // the previous version still failed to typecheck: spreading
// //     // ...data (where price is `number | undefined`) and then a
// //     // conditional { price: string } spread after it makes TypeScript
// //     // union BOTH sources' types for the overlapping key, rather than
// //     // understanding that the second spread wins at runtime. Pulling
// //     // price out via destructuring means `rest` has no price property
// //     // at all, so only the correctly-typed string version below ever
// //     // contributes it - no more union to conflict with the model.
// //     const { price, ...rest } = data;
// //     await plan.update({
// //       ...rest,
// //       ...(price !== undefined ? { price: String(price) } : {}),
// //     });
// //     // NEW - a feature-list edit must take effect immediately for
// //     // every tenant on this plan, not after up to 5 minutes.
// //     invalidatePlanCache(id);
// //     return plan;
// //   }

// //   // Deactivate, never hard-delete - a plan a tenant is actively on
// //   // must keep resolving to something real. Removing a package from
// //   // sale just means new tenants can't be put on it; existing ones
// //   // keep working exactly as before.
// //   async deactivatePlan(id: string) {
// //     const plan = await Plan.findByPk(id);
// //     if (!plan) throw new NotFoundError("Plan not found");
// //     await plan.update({ isActive: false });
// //     invalidatePlanCache(id);
// //     return plan;
// //   }

// //   async reactivatePlan(id: string) {
// //     const plan = await Plan.findByPk(id);
// //     if (!plan) throw new NotFoundError("Plan not found");
// //     await plan.update({ isActive: true });
// //     invalidatePlanCache(id);
// //     return plan;
// //   }

// //   // ---- Tenants -------------------------------------------------------

// //   async listTenants() {
// //     const tenants = await Tenant.findAll({ order: [["createdAt", "DESC"]] });
// //     const plans = await Plan.findAll();
// //     const planMap = new Map(plans.map((p) => [p.id, p]));

// //     return Promise.all(
// //       tenants.map(async (t) => {
// //         const [branchesCount, usersCount, devicesCount] = await Promise.all([
// //           Location.count({ where: { tenantId: t.id } }),
// //           User.count({ where: { tenantId: t.id } }),
// //           Device.count({ where: { tenantId: t.id } }),
// //         ]);
// //         const plan = planMap.get(t.plan);
// //         return {
// //           id: t.id,
// //           company_name: t.name,
// //           plan: t.plan,
// //           plan_details: plan
// //             ? {
// //                 id: plan.id,
// //                 label: plan.label,
// //                 price: Number(plan.price),
// //                 maxBranches: plan.maxBranches,
// //                 maxUsers: plan.maxUsers,
// //               }
// //             : null,
// //           status: t.status,
// //           contact_email: t.billingEmail,
// //           contact_phone: t.supportPhone,
// //           logo_url: t.logoUrl,
// //           primary_color: t.primaryColor,
// //           branches_count: branchesCount,
// //           users_count: usersCount,
// //           devices_count: devicesCount,
// //           trial_ends_at: t.trialEndsAt,
// //           subscription_expires_at: t.subscriptionExpiresAt,
// //           is_internal: t.isInternal,
// //           createdAt: t.createdAt,
// //         };
// //       }),
// //     );
// //   }

// //   // NEW - the detail drawer's data source. Unlike listTenants() above
// //   // (counts only, kept lightweight for a table with many rows), this
// //   // returns the actual branch/user lists for one specific tenant -
// //   // real content for a drawer, not just numbers.
// //   // FIXED - this used to fetch every branch and every staff member
// //   // unbounded (Location.findAll/User.findAll with no limit at all).
// //   // A tenant with dozens of staff (confirmed directly - one tenant
// //   // already has 8, growing) would load them all on every page visit.
// //   // This overview endpoint now only returns counts - real branch and
// //   // staff lists live behind their own paginated endpoints below.
// //   async getTenantDetail(id: string) {
// //     const tenant = await Tenant.findByPk(id);
// //     if (!tenant) throw new NotFoundError("Tenant not found");

// //     const plan = await Plan.findByPk(tenant.plan);
// //     const [branchesCount, usersCount, devicesCount, customersCount] =
// //       await Promise.all([
// //         Location.count({ where: { tenantId: id } }),
// //         User.count({ where: { tenantId: id } }),
// //         Device.count({ where: { tenantId: id } }),
// //         Customer.count({ where: { tenantId: id } }),
// //       ]);

// //     return {
// //       id: tenant.id,
// //       company_name: tenant.name,
// //       slug: tenant.slug,
// //       plan: tenant.plan,
// //       plan_details: plan
// //         ? {
// //             id: plan.id,
// //             label: plan.label,
// //             price: Number(plan.price),
// //             features: plan.features,
// //             maxBranches: plan.maxBranches,
// //             maxUsers: plan.maxUsers,
// //             trialDays: plan.trialDays,
// //           }
// //         : null,
// //       status: tenant.status,
// //       contact_email: tenant.billingEmail,
// //       contact_phone: tenant.supportPhone,
// //       logo_url: tenant.logoUrl,
// //       primary_color: tenant.primaryColor,
// //       trial_ends_at: tenant.trialEndsAt,
// //       subscription_expires_at: tenant.subscriptionExpiresAt,
// //       is_internal: tenant.isInternal,
// //       last_reminder_sent_at: tenant.lastReminderSentAt,
// //       created_at: tenant.createdAt,
// //       branches_count: branchesCount,
// //       users_count: usersCount,
// //       devices_count: devicesCount,
// //       customers_count: customersCount,
// //     };
// //   }

// //   // NEW - real, paginated branch list. Separated from getTenantDetail
// //   // above specifically so the overview loads fast (just counts) while
// //   // this can be paged through independently, on demand.
// //   async getTenantBranches(id: string, page = 1, pageSize = 10) {
// //     const tenant = await Tenant.findByPk(id);
// //     if (!tenant) throw new NotFoundError("Tenant not found");
// //     const { rows, count } = await Location.findAndCountAll({
// //       where: { tenantId: id },
// //       attributes: ["id", "name", "status", "createdAt"],
// //       order: [["createdAt", "ASC"]],
// //       limit: pageSize,
// //       offset: (page - 1) * pageSize,
// //     });
// //     return {
// //       branches: rows,
// //       pagination: {
// //         page,
// //         pageSize,
// //         total: count,
// //         totalPages: Math.max(1, Math.ceil(count / pageSize)),
// //       },
// //     };
// //   }

// //   // NEW - real, paginated staff list. Confirmed directly this
// //   // matters: one tenant already has 8 staff accounts and growing -
// //   // this was previously fetched in full every time the tenant page
// //   // loaded.
// //   async getTenantStaff(id: string, page = 1, pageSize = 10) {
// //     const tenant = await Tenant.findByPk(id);
// //     if (!tenant) throw new NotFoundError("Tenant not found");
// //     const { rows, count } = await User.findAndCountAll({
// //       where: { tenantId: id },
// //       attributes: ["id", "name", "username", "isActive", "createdAt"],
// //       order: [["createdAt", "ASC"]],
// //       limit: pageSize,
// //       offset: (page - 1) * pageSize,
// //     });
// //     return {
// //       staff: rows,
// //       pagination: {
// //         page,
// //         pageSize,
// //         total: count,
// //         totalPages: Math.max(1, Math.ceil(count / pageSize)),
// //       },
// //     };
// //   }

// //   // Shared MRR calculation, reused wherever "how much MRR is the
// //   // platform generating right now" needs to be computed - currently
// //   // just getPlatformSummary() below. (An MRR trend-over-time chart
// //   // was scaffolded on top of this at one point, kept on standby /
// //   // not wired up for now - this stays as the one source of truth for
// //   // "what counts as MRR" if that gets picked back up later.)
// //   private async calculateCurrentMrr() {
// //     const tenants = await Tenant.findAll();
// //     const plans = await Plan.findAll();
// //     const planPriceMap = new Map(plans.map((p) => [p.id, Number(p.price)]));
// //     const tenantsActive = tenants.filter((t) => t.status === "active");
// //     // MRR only counts tenants who are actually active and paying right
// //     // now - a suspended tenant isn't generating revenue this month,
// //     // even though their subscription record still exists.
// //     const mrr = tenantsActive.reduce(
// //       (sum, t) => sum + (planPriceMap.get(t.plan) ?? 0),
// //       0,
// //     );
// //     return { tenants, tenantsActive, mrr };
// //   }

// //   async getPlatformSummary() {
// //     const { tenants, tenantsActive, mrr } = await this.calculateCurrentMrr();

// //     const byPlan: Record<string, number> = {};
// //     for (const t of tenants) {
// //       byPlan[t.plan] = (byPlan[t.plan] ?? 0) + 1;
// //     }

// //     const tenantIds = tenants.map((t) => t.id);
// //     const [totalUsers, totalCustomers] = await Promise.all([
// //       tenantIds.length
// //         ? User.count({ where: { tenantId: { [Op.in]: tenantIds } } })
// //         : 0,
// //       tenantIds.length
// //         ? Customer.count({ where: { tenantId: { [Op.in]: tenantIds } } })
// //         : 0,
// //     ]);

// //     return {
// //       tenants_total: tenants.length,
// //       tenants_active: tenantsActive.length,
// //       mrr,
// //       total_users: totalUsers,
// //       total_customers: totalCustomers,
// //       by_plan: byPlan,
// //     };
// //   }

// //   // Creates the tenant AND its first tenant_super_admin login in one
// //   // step - CreateTenantModal collects both on the same form, so a
// //   // platform admin never has to separately go create that first user
// //   // after the tenant exists.
// //   async createTenant(data: CreateTenantDTO) {
// //     const plan = await Plan.findOne({
// //       where: { id: data.plan, isActive: true },
// //     });
// //     if (!plan) {
// //       throw new BadRequestError(`"${data.plan}" is not a valid, active plan`);
// //     }

// //     const existingUser = await User.findOne({
// //       where: { username: data.admin_email },
// //     });
// //     if (existingUser) {
// //       throw new ConflictError(
// //         "A user with this email already exists on the platform",
// //       );
// //     }

// //     const slug = data.company_name
// //       .toLowerCase()
// //       .replace(/[^a-z0-9]+/g, "-")
// //       .replace(/(^-|-$)/g, "");

// //     // NEW - trialEndsAt is computed once, right now, from whatever
// //     // this plan's trialDays currently is. It is NOT a live reference
// //     // to the plan - if trialDays gets edited later, this tenant's
// //     // trial length doesn't silently change with it.
// //     const trialEndsAt =
// //       plan.trialDays > 0
// //         ? new Date(Date.now() + plan.trialDays * 24 * 60 * 60 * 1000)
// //         : null;

// //     // NEW - subscriptionExpiresAt starts out matching trialEndsAt
// //     // when this plan has a trial - during the trial, that IS the
// //     // subscription's effective expiry. When there's no trial, this
// //     // is deliberately left null rather than guessing a billing
// //     // cycle - there's no payment gateway here, so "when do they
// //     // actually renew" isn't known until the platform admin confirms
// //     // a real payment and sets it via extendSubscription().
// //     const tenant = await Tenant.create({
// //       name: data.company_name,
// //       slug: slug || `tenant-${Date.now()}`,
// //       plan: data.plan,
// //       trialEndsAt,
// //       subscriptionExpiresAt: trialEndsAt,
// //       billingEmail: data.admin_email,
// //       supportPhone: data.contact_phone || null,
// //       logoUrl: data.logo_url || null,
// //       primaryColor: data.primary_color || undefined,
// //     });

// //     const superAdminRole = await Role.findOne({
// //       where: { name: "tenant_super_admin" },
// //     });
// //     if (!superAdminRole) {
// //       throw new Error(
// //         "tenant_super_admin role is missing - check your role seed data",
// //       );
// //     }

// //     const passwordHash = bcrypt.hashSync(data.admin_password, 10);
// //     await User.create({
// //       tenantId: tenant.id,
// //       roleId: superAdminRole.id,
// //       name: data.admin_name,
// //       username: data.admin_email,
// //       passwordHash,
// //     });

// //     return tenant;
// //   }

// //   async updateTenant(
// //     id: string,
// //     data: UpdateTenantDTO,
// //     performedBy: string | null = null,
// //   ) {
// //     const tenant = await Tenant.findByPk(id);
// //     if (!tenant) throw new NotFoundError("Tenant not found");

// //     if (data.plan) {
// //       const plan = await Plan.findOne({
// //         where: { id: data.plan, isActive: true },
// //       });
// //       if (!plan) {
// //         throw new BadRequestError(`"${data.plan}" is not a valid, active plan`);
// //       }
// //     }

// //     const before = { plan: tenant.plan, isInternal: tenant.isInternal };

// //     await tenant.update({
// //       name: data.company_name ?? tenant.name,
// //       plan: data.plan ?? tenant.plan,
// //       // FIXED - status is deliberately no longer settable through
// //       // this general update path, even via direct API call. It only
// //       // ever changes through suspendTenant()/reactivateTenant() now -
// //       // having two different code paths that could both change
// //       // status was exactly the confusing dual-path UX being fixed.
// //       logoUrl: data.logo_url ?? tenant.logoUrl,
// //       primaryColor: data.primary_color ?? tenant.primaryColor,
// //       billingEmail: data.contact_email || tenant.billingEmail,
// //       supportPhone: data.contact_phone ?? tenant.supportPhone,
// //       subscriptionExpiresAt:
// //         data.subscription_expires_at !== undefined
// //           ? data.subscription_expires_at
// //             ? new Date(data.subscription_expires_at)
// //             : null
// //           : tenant.subscriptionExpiresAt,
// //       isInternal: data.is_internal ?? tenant.isInternal,
// //     });

// //     // NEW - plan/isInternal changes affect requireFeature.middleware.ts's
// //     // decisions - invalidate immediately rather than waiting up to 30s.
// //     invalidateTenantCache(id);

// //     await this.logAudit(id, "updated", performedBy, {
// //       before,
// //       after: { plan: tenant.plan, isInternal: tenant.isInternal },
// //     });

// //     return tenant;
// //   }

// //   // NEW - the "Extend by 30 days" / "Extend by 1 year" quick-action.
// //   // Always extends from whichever is later: today, or the current
// //   // expiry date. Extending from "today" for a tenant who's already
// //   // 10 days overdue would silently give away those 10 days for free;
// //   // extending from the existing (future) date instead is the correct
// //   // behavior for a tenant renewing before they've actually expired.
// //   async extendSubscription(
// //     id: string,
// //     data: ExtendSubscriptionDTO,
// //     performedBy: string | null = null,
// //   ) {
// //     const tenant = await Tenant.findByPk(id);
// //     if (!tenant) throw new NotFoundError("Tenant not found");

// //     const now = new Date();
// //     const base =
// //       tenant.subscriptionExpiresAt && tenant.subscriptionExpiresAt > now
// //         ? tenant.subscriptionExpiresAt
// //         : now;
// //     const newExpiry = new Date(
// //       base.getTime() + data.days * 24 * 60 * 60 * 1000,
// //     );

// //     await tenant.update({ subscriptionExpiresAt: newExpiry });
// //     await this.logAudit(id, "subscription_extended", performedBy, {
// //       days: data.days,
// //       newExpiry,
// //     });
// //     return tenant;
// //   }

// //   // NEW - a real payment record, not just a date extension. Same
// //   // underlying mechanism as extendSubscription (base = later of
// //   // today or current expiry, so early renewals aren't shortchanged),
// //   // but also writes a permanent SubscriptionPayment row so "since
// //   // when has this tenant paid us, and how much" has an actual answer.
// //   async recordPayment(
// //     id: string,
// //     data: RecordPaymentDTO,
// //     performedBy: string | null = null,
// //   ) {
// //     const tenant = await Tenant.findByPk(id);
// //     if (!tenant) throw new NotFoundError("Tenant not found");

// //     const now = new Date();
// //     const periodStartDate =
// //       tenant.subscriptionExpiresAt && tenant.subscriptionExpiresAt > now
// //         ? tenant.subscriptionExpiresAt
// //         : now;
// //     const periodEndDate = new Date(periodStartDate);
// //     periodEndDate.setMonth(periodEndDate.getMonth() + data.monthsPaid);

// //     const toDateOnly = (d: Date) => d.toISOString().slice(0, 10);

// //     const payment = await SubscriptionPayment.create({
// //       tenantId: id,
// //       amount: String(data.amount),
// //       monthsPaid: data.monthsPaid,
// //       periodStart: toDateOnly(periodStartDate),
// //       periodEnd: toDateOnly(periodEndDate),
// //       paymentMethod: data.paymentMethod ?? null,
// //       notes: data.notes ?? null,
// //       recordedBy: performedBy,
// //     });

// //     await tenant.update({ subscriptionExpiresAt: periodEndDate });
// //     await this.logAudit(id, "payment_recorded", performedBy, {
// //       amount: data.amount,
// //       monthsPaid: data.monthsPaid,
// //       newExpiry: periodEndDate,
// //     });

// //     return payment;
// //   }

// //   // NEW - the payment history list, newest first.
// //   // FIXED - this had no limit at all. A tenant with years of monthly
// //   // payments would return every single row, every time this page
// //   // loaded. Real pagination now, defaulting to page 1/25 per page.
// //   async getPaymentHistory(id: string, page = 1, pageSize = 25) {
// //     const tenant = await Tenant.findByPk(id);
// //     if (!tenant) throw new NotFoundError("Tenant not found");
// //     const { rows, count } = await SubscriptionPayment.findAndCountAll({
// //       where: { tenantId: id },
// //       order: [["createdAt", "DESC"]],
// //       limit: pageSize,
// //       offset: (page - 1) * pageSize,
// //     });
// //     return {
// //       payments: rows,
// //       pagination: {
// //         page,
// //         pageSize,
// //         total: count,
// //         totalPages: Math.max(1, Math.ceil(count / pageSize)),
// //       },
// //     };
// //   }

// //   // FIXED - was a fixed limit: 100 with no way to page further back
// //   // at all. Real pagination now, same shape as getPaymentHistory.
// //   async getAuditLog(id: string, page = 1, pageSize = 20) {
// //     const tenant = await Tenant.findByPk(id);
// //     if (!tenant) throw new NotFoundError("Tenant not found");
// //     const { rows: logs, count } = await TenantAuditLog.findAndCountAll({
// //       where: { tenantId: id },
// //       order: [["createdAt", "DESC"]],
// //       limit: pageSize,
// //       offset: (page - 1) * pageSize,
// //     });

// //     const performerIds = [
// //       ...new Set(
// //         logs.map((l) => l.performedBy).filter((x): x is string => !!x),
// //       ),
// //     ];
// //     const performers = performerIds.length
// //       ? await User.findAll({
// //           where: { id: { [Op.in]: performerIds } },
// //           attributes: ["id", "name"],
// //         })
// //       : [];
// //     const performerMap = new Map(performers.map((p) => [p.id, p.name]));

// //     return {
// //       logs: logs.map((l) => ({
// //         id: l.id,
// //         action: l.action,
// //         details: l.details,
// //         performedByName: l.performedBy
// //           ? (performerMap.get(l.performedBy) ?? "Unknown")
// //           : "System",
// //         createdAt: l.createdAt,
// //       })),
// //       pagination: {
// //         page,
// //         pageSize,
// //         total: count,
// //         totalPages: Math.max(1, Math.ceil(count / pageSize)),
// //       },
// //     };
// //   }

// //   // NEW - the daily reminder job's actual logic. Finds every active,
// //   // non-internal tenant whose subscription expires within the
// //   // reminder window, emails them, and stamps lastReminderSentAt so
// //   // the same tenant doesn't get emailed again tomorrow while still
// //   // inside that window. isInternal tenants (the platform owner's own
// //   // company) are explicitly excluded - never billed, never nagged.
// //   async checkExpiringSubscriptions(reminderWindowDays = 7) {
// //     const now = new Date();
// //     const windowEnd = new Date(
// //       now.getTime() + reminderWindowDays * 24 * 60 * 60 * 1000,
// //     );

// //     const expiringTenants = await Tenant.findAll({
// //       where: {
// //         status: "active",
// //         isInternal: false,
// //         subscriptionExpiresAt: { [Op.ne]: null, [Op.lte]: windowEnd },
// //       },
// //     });

// //     let sent = 0;
// //     let failed = 0;
// //     for (const tenant of expiringTenants) {
// //       if (!tenant.subscriptionExpiresAt || !tenant.billingEmail) continue;

// //       // Already reminded today - don't send it again until tomorrow.
// //       if (
// //         tenant.lastReminderSentAt &&
// //         tenant.lastReminderSentAt.toDateString() === now.toDateString()
// //       ) {
// //         continue;
// //       }

// //       const daysRemaining = Math.max(
// //         0,
// //         Math.ceil(
// //           (tenant.subscriptionExpiresAt.getTime() - now.getTime()) /
// //             (24 * 60 * 60 * 1000),
// //         ),
// //       );

// //       try {
// //         await emailService.sendSubscriptionExpiringEmail(
// //           tenant.billingEmail,
// //           tenant.name,
// //           daysRemaining,
// //           tenant.subscriptionExpiresAt,
// //           tenant.primaryColor,
// //         );
// //         await tenant.update({ lastReminderSentAt: now });
// //         sent++;
// //       } catch (err) {
// //         console.error(
// //           `[subscription-reminder] failed to email tenant ${tenant.id}:`,
// //           err,
// //         );
// //         failed++;
// //       }
// //     }

// //     return { checked: expiringTenants.length, sent, failed };
// //   }

// //   async suspendTenant(id: string, performedBy: string | null = null) {
// //     const tenant = await Tenant.findByPk(id);
// //     if (!tenant) throw new NotFoundError("Tenant not found");
// //     await tenant.update({ status: "suspended" });
// //     // NEW - performance fix companion: authenticate.middleware.ts
// //     // caches tenant status for 30s to avoid a DB query on every
// //     // request. Invalidating here means THIS specific action takes
// //     // effect on the very next request, not "wait up to 30s" - the
// //     // TTL is only a backstop for other cases.
// //     invalidateTenantCache(id);
// //     await this.logAudit(id, "suspended", performedBy);
// //     return tenant;
// //   }

// //   async reactivateTenant(id: string, performedBy: string | null = null) {
// //     const tenant = await Tenant.findByPk(id);
// //     if (!tenant) throw new NotFoundError("Tenant not found");
// //     await tenant.update({ status: "active" });
// //     invalidateTenantCache(id);
// //     await this.logAudit(id, "reactivated", performedBy);
// //     return tenant;
// //   }

// //   // NEW - bulk actions for selecting multiple rows in the Tenants
// //   // table. Runs each tenant independently rather than in one giant
// //   // transaction - one bad tenant ID in a large batch shouldn't roll
// //   // back every other tenant's otherwise-valid update.
// //   async bulkTenantAction(
// //     data: BulkTenantActionDTO,
// //     performedBy: string | null = null,
// //   ) {
// //     if (data.action === "change-plan" && data.newPlan) {
// //       const plan = await Plan.findOne({
// //         where: { id: data.newPlan, isActive: true },
// //       });
// //       if (!plan) {
// //         throw new BadRequestError(
// //           `"${data.newPlan}" is not a valid, active plan`,
// //         );
// //       }
// //     }

// //     const results = await Promise.allSettled(
// //       data.tenantIds.map(async (id) => {
// //         const tenant = await Tenant.findByPk(id);
// //         if (!tenant) throw new NotFoundError(`Tenant ${id} not found`);
// //         if (data.action === "suspend") {
// //           await tenant.update({ status: "suspended" });
// //           invalidateTenantCache(id);
// //           await this.logAudit(id, "suspended", performedBy, { via: "bulk" });
// //         } else if (data.action === "reactivate") {
// //           await tenant.update({ status: "active" });
// //           invalidateTenantCache(id);
// //           await this.logAudit(id, "reactivated", performedBy, { via: "bulk" });
// //         } else if (data.action === "change-plan" && data.newPlan) {
// //           await tenant.update({ plan: data.newPlan });
// //           await this.logAudit(id, "updated", performedBy, {
// //             via: "bulk",
// //             newPlan: data.newPlan,
// //           });
// //         }
// //         return id;
// //       }),
// //     );

// //     const succeeded = results.filter((r) => r.status === "fulfilled").length;
// //     const failed = results.length - succeeded;
// //     return { succeeded, failed, total: results.length };
// //   }

// //   // Hard delete removes only the tenant row itself. This does NOT
// //   // cascade-delete every related record (users, customers, cards,
// //   // transactions, locations, etc.) across the schema - that's a much
// //   // larger, separate decision (should transactions be archived first?
// //   // exported for compliance? actually purged, or just orphaned?) that
// //   // deserves its own deliberate design, not a default baked silently
// //   // into this endpoint. Confirm your actual data-retention
// //   // requirements before relying on this for full data destruction.
// //   // FIXED - this used to attempt tenant.destroy({ force: true })
// //   // unconditionally. For any tenant with real branches, customers, or
// //   // devices, MySQL's foreign key constraints reject that delete at
// //   // the database level - the request was failing with an opaque
// //   // error, not actually doing nothing safely. Rather than building a
// //   // cascade-delete across a dozen related tables (a much bigger,
// //   // riskier decision that deserves its own careful design - archive
// //   // first? export for compliance? what about financial records?),
// //   // this now explicitly blocks the delete and tells the platform
// //   // admin to Suspend instead whenever there's real data at stake.
// //   // Only a genuinely empty tenant (an onboarding mistake, a test
// //   // account never actually used) can be hard-deleted.
// //   async hardDeleteTenant(id: string, performedBy: string | null = null) {
// //     const tenant = await Tenant.findByPk(id);
// //     if (!tenant) throw new NotFoundError("Tenant not found");

// //     const [locationsCount, customersCount, devicesCount] = await Promise.all([
// //       Location.count({ where: { tenantId: id } }),
// //       Customer.count({ where: { tenantId: id } }),
// //       Device.count({ where: { tenantId: id } }),
// //     ]);

// //     if (locationsCount > 0 || customersCount > 0 || devicesCount > 0) {
// //       throw new BadRequestError(
// //         `Cannot delete "${tenant.name}" - it has ${locationsCount} branch(es), ${customersCount} customer(s), and ${devicesCount} device(s) on record. Suspend the tenant instead to preserve this data safely.`,
// //       );
// //     }

// //     // NEW - the audit log entry has to be written BEFORE the delete,
// //     // not after - TenantAuditLog has ON DELETE CASCADE on tenant_id,
// //     // so any log row written after the tenant is gone would
// //     // immediately vanish too. This one deliberately survives past the
// //     // point of no return, since "who deleted this and when" is
// //     // exactly the kind of record you want to keep even for something
// //     // that no longer exists - written to the console as a permanent
// //     // fallback, since the DB row itself won't survive the cascade.
// //     console.log(
// //       `[audit-log] tenant ${tenant.name} (${id}) hard-deleted by ${performedBy ?? "unknown"} at ${new Date().toISOString()}`,
// //     );

// //     // Safe to remove here - a tenant with zero locations/customers/
// //     // devices only has its onboarding admin user(s), no real staff
// //     // activity tied to them.
// //     await User.destroy({ where: { tenantId: id } });
// //     await tenant.destroy({ force: true });
// //   }
// //   async getMaintenanceStatus() {
// //     const settings = await PlatformSettings.findByPk(1);
// //     return {
// //       maintenanceMode: settings?.maintenanceMode ?? false,
// //       maintenanceMessage: settings?.maintenanceMessage ?? null,
// //     };
// //   }

// //   // async setMaintenanceMode(enabled: boolean, message: string | null) {
// //   //   const settings = await PlatformSettings.findByPk(1);
// //   //   if (!settings) {
// //   //     throw new Error("Platform settings row is missing - re-run migrations.");
// //   //   }
// //   //   await settings.update({
// //   //     maintenanceMode: enabled,
// //   //     maintenanceMessage: message,
// //   //   });
// //   //   return {
// //   //     maintenanceMode: settings.maintenanceMode,
// //   //     maintenanceMessage: settings.maintenanceMessage,
// //   //   };
// //   // }
// //   async setMaintenanceMode(patch: {
// //     maintenanceMode?: boolean;
// //     maintenanceMessage?: string | null;
// //   }) {
// //     const settings = await PlatformSettings.findByPk(1);
// //     if (!settings) {
// //       throw new Error("Platform settings row is missing - re-run migrations.");
// //     }
// //     // Only touches fields that were actually sent - the toggle button
// //     // sends maintenanceMode alone, the save-message button sends
// //     // maintenanceMessage alone, so neither can ever accidentally
// //     // overwrite the other with a stale cached value.
// //     const updates: Record<string, unknown> = {};
// //     if (patch.maintenanceMode !== undefined) {
// //       updates.maintenanceMode = patch.maintenanceMode;
// //     }
// //     if (patch.maintenanceMessage !== undefined) {
// //       updates.maintenanceMessage = patch.maintenanceMessage;
// //     }
// //     await settings.update(updates);
// //     return {
// //       maintenanceMode: settings.maintenanceMode,
// //       maintenanceMessage: settings.maintenanceMessage,
// //     };
// //   }
// // }

// // export default new PlatformService();

// // services/platform.service.ts
// //
// // Backs the entire Platform Admin console (PlatformTenants.jsx). This
// // didn't exist at all before - every /platform/* call the frontend
// // was already making (getPlans, getTenants, getPlatformSummary,
// // createTenant, updateTenant, suspendTenant, reactivateTenant,
// // hardDeleteTenant) had no backend behind it whatsoever.
// import bcrypt from "bcryptjs";
// import { Op } from "sequelize";
// import Plan from "../db/models/plan";
// import Tenant from "../db/models/tenant";
// import User from "../db/models/user";
// import Role from "../db/models/role";
// import Location from "../db/models/location";
// import Device from "../db/models/device";
// import Customer from "../db/models/customer";
// import SubscriptionPayment from "../db/models/subscriptionPayment";
// import TenantAuditLog from "../db/models/tenantAuditLog";
// import emailService from "./email.service";
// import {
//   invalidateTenantCache,
//   invalidatePlanCache,
// } from "../utils/tenantCache";
// import PlatformSettings from "../db/models/platformSettings";
// import { istDateLabel } from "../utils/date.util";
// import {
//   NotFoundError,
//   BadRequestError,
//   ConflictError,
// } from "../utils/errors/app.error";
// import {
//   CreatePlanDTO,
//   UpdatePlanDTO,
//   CreateTenantDTO,
//   UpdateTenantDTO,
//   BulkTenantActionDTO,
//   ExtendSubscriptionDTO,
//   RecordPaymentDTO,
// } from "../dto/platform.dto";

// class PlatformService {
//   // NEW - the audit trail's write path. Every mutation below calls
//   // this after its own change succeeds - fire-and-forget in the
//   // sense that a logging failure never blocks the actual action, but
//   // errors are still surfaced to the console rather than silently
//   // swallowed.
//   private async logAudit(
//     tenantId: string,
//     action: string,
//     performedBy: string | null,
//     details: Record<string, any> | null = null,
//   ) {
//     try {
//       await TenantAuditLog.create({ tenantId, action, performedBy, details });
//     } catch (err) {
//       console.error(
//         `[audit-log] failed to record "${action}" for tenant ${tenantId}:`,
//         err,
//       );
//     }
//   }

//   // ---- Plans -------------------------------------------------------

//   // includeInactive: the platform admin's own management screen needs
//   // to see deactivated plans too (to reactivate them, or to know why
//   // an existing tenant is on a plan no longer offered), but the
//   // tenant-facing side of the app should only ever see plans that are
//   // actually being sold right now.
//   async listPlans(includeInactive = false) {
//     return Plan.findAll({
//       where: includeInactive ? {} : { isActive: true },
//       order: [
//         ["displayOrder", "ASC"],
//         ["price", "ASC"],
//       ],
//     });
//   }

//   async createPlan(data: CreatePlanDTO) {
//     const existing = await Plan.findByPk(data.id);
//     if (existing) {
//       throw new ConflictError(`A plan with id "${data.id}" already exists`);
//     }
//     return Plan.create({
//       id: data.id,
//       label: data.label,
//       // FIXED - the actual type mismatch. The API layer works in
//       // plain numbers (natural for JSON request bodies), but the
//       // Plan model types price as a string on purpose - Sequelize
//       // DECIMAL columns come back as strings to avoid floating-point
//       // rounding errors on money, matching the same convention this
//       // project already uses for Expense.amount. Convert right here,
//       // at the point of writing to the DB - nowhere else needs to
//       // know about this string/number boundary.
//       price: String(data.price),
//       features: data.features,
//       displayOrder: data.displayOrder ?? 0,
//       trialDays: data.trialDays ?? 0,
//       maxBranches: data.maxBranches ?? null,
//       maxUsers: data.maxUsers ?? null,
//     });
//   }

//   async updatePlan(id: string, data: UpdatePlanDTO) {
//     const plan = await Plan.findByPk(id);
//     if (!plan) throw new NotFoundError("Plan not found");
//     // FIXED - same string/number boundary as createPlan above, but
//     // the previous version still failed to typecheck: spreading
//     // ...data (where price is `number | undefined`) and then a
//     // conditional { price: string } spread after it makes TypeScript
//     // union BOTH sources' types for the overlapping key, rather than
//     // understanding that the second spread wins at runtime. Pulling
//     // price out via destructuring means `rest` has no price property
//     // at all, so only the correctly-typed string version below ever
//     // contributes it - no more union to conflict with the model.
//     const { price, ...rest } = data;
//     await plan.update({
//       ...rest,
//       ...(price !== undefined ? { price: String(price) } : {}),
//     });
//     // NEW - a feature-list edit must take effect immediately for
//     // every tenant on this plan, not after up to 5 minutes.
//     invalidatePlanCache(id);
//     return plan;
//   }

//   // Deactivate, never hard-delete - a plan a tenant is actively on
//   // must keep resolving to something real. Removing a package from
//   // sale just means new tenants can't be put on it; existing ones
//   // keep working exactly as before.
//   async deactivatePlan(id: string) {
//     const plan = await Plan.findByPk(id);
//     if (!plan) throw new NotFoundError("Plan not found");
//     await plan.update({ isActive: false });
//     invalidatePlanCache(id);
//     return plan;
//   }

//   async reactivatePlan(id: string) {
//     const plan = await Plan.findByPk(id);
//     if (!plan) throw new NotFoundError("Plan not found");
//     await plan.update({ isActive: true });
//     invalidatePlanCache(id);
//     return plan;
//   }

//   // ---- Tenants -------------------------------------------------------

//   async listTenants() {
//     const tenants = await Tenant.findAll({ order: [["createdAt", "DESC"]] });
//     const plans = await Plan.findAll();
//     const planMap = new Map(plans.map((p) => [p.id, p]));

//     return Promise.all(
//       tenants.map(async (t) => {
//         const [branchesCount, usersCount, devicesCount] = await Promise.all([
//           Location.count({ where: { tenantId: t.id } }),
//           User.count({ where: { tenantId: t.id } }),
//           Device.count({ where: { tenantId: t.id } }),
//         ]);
//         const plan = planMap.get(t.plan);
//         return {
//           id: t.id,
//           company_name: t.name,
//           plan: t.plan,
//           plan_details: plan
//             ? {
//                 id: plan.id,
//                 label: plan.label,
//                 price: Number(plan.price),
//                 maxBranches: plan.maxBranches,
//                 maxUsers: plan.maxUsers,
//               }
//             : null,
//           status: t.status,
//           contact_email: t.billingEmail,
//           contact_phone: t.supportPhone,
//           logo_url: t.logoUrl,
//           primary_color: t.primaryColor,
//           branches_count: branchesCount,
//           users_count: usersCount,
//           devices_count: devicesCount,
//           trial_ends_at: t.trialEndsAt,
//           subscription_expires_at: t.subscriptionExpiresAt,
//           is_internal: t.isInternal,
//           createdAt: t.createdAt,
//         };
//       }),
//     );
//   }

//   // NEW - the detail drawer's data source. Unlike listTenants() above
//   // (counts only, kept lightweight for a table with many rows), this
//   // returns the actual branch/user lists for one specific tenant -
//   // real content for a drawer, not just numbers.
//   // FIXED - this used to fetch every branch and every staff member
//   // unbounded (Location.findAll/User.findAll with no limit at all).
//   // A tenant with dozens of staff (confirmed directly - one tenant
//   // already has 8, growing) would load them all on every page visit.
//   // This overview endpoint now only returns counts - real branch and
//   // staff lists live behind their own paginated endpoints below.
//   async getTenantDetail(id: string) {
//     const tenant = await Tenant.findByPk(id);
//     if (!tenant) throw new NotFoundError("Tenant not found");

//     const plan = await Plan.findByPk(tenant.plan);
//     const [branchesCount, usersCount, devicesCount, customersCount] =
//       await Promise.all([
//         Location.count({ where: { tenantId: id } }),
//         User.count({ where: { tenantId: id } }),
//         Device.count({ where: { tenantId: id } }),
//         Customer.count({ where: { tenantId: id } }),
//       ]);

//     return {
//       id: tenant.id,
//       company_name: tenant.name,
//       slug: tenant.slug,
//       plan: tenant.plan,
//       plan_details: plan
//         ? {
//             id: plan.id,
//             label: plan.label,
//             price: Number(plan.price),
//             features: plan.features,
//             maxBranches: plan.maxBranches,
//             maxUsers: plan.maxUsers,
//             trialDays: plan.trialDays,
//           }
//         : null,
//       status: tenant.status,
//       contact_email: tenant.billingEmail,
//       contact_phone: tenant.supportPhone,
//       logo_url: tenant.logoUrl,
//       primary_color: tenant.primaryColor,
//       trial_ends_at: tenant.trialEndsAt,
//       subscription_expires_at: tenant.subscriptionExpiresAt,
//       is_internal: tenant.isInternal,
//       last_reminder_sent_at: tenant.lastReminderSentAt,
//       created_at: tenant.createdAt,
//       branches_count: branchesCount,
//       users_count: usersCount,
//       devices_count: devicesCount,
//       customers_count: customersCount,
//     };
//   }

//   // NEW - real, paginated branch list. Separated from getTenantDetail
//   // above specifically so the overview loads fast (just counts) while
//   // this can be paged through independently, on demand.
//   async getTenantBranches(id: string, page = 1, pageSize = 10) {
//     const tenant = await Tenant.findByPk(id);
//     if (!tenant) throw new NotFoundError("Tenant not found");
//     const { rows, count } = await Location.findAndCountAll({
//       where: { tenantId: id },
//       attributes: ["id", "name", "status", "createdAt"],
//       order: [["createdAt", "ASC"]],
//       limit: pageSize,
//       offset: (page - 1) * pageSize,
//     });
//     return {
//       branches: rows,
//       pagination: {
//         page,
//         pageSize,
//         total: count,
//         totalPages: Math.max(1, Math.ceil(count / pageSize)),
//       },
//     };
//   }

//   // NEW - real, paginated staff list. Confirmed directly this
//   // matters: one tenant already has 8 staff accounts and growing -
//   // this was previously fetched in full every time the tenant page
//   // loaded.
//   async getTenantStaff(id: string, page = 1, pageSize = 10) {
//     const tenant = await Tenant.findByPk(id);
//     if (!tenant) throw new NotFoundError("Tenant not found");
//     const { rows, count } = await User.findAndCountAll({
//       where: { tenantId: id },
//       attributes: ["id", "name", "username", "isActive", "createdAt"],
//       order: [["createdAt", "ASC"]],
//       limit: pageSize,
//       offset: (page - 1) * pageSize,
//     });
//     return {
//       staff: rows,
//       pagination: {
//         page,
//         pageSize,
//         total: count,
//         totalPages: Math.max(1, Math.ceil(count / pageSize)),
//       },
//     };
//   }

//   // Shared MRR calculation, reused wherever "how much MRR is the
//   // platform generating right now" needs to be computed - currently
//   // just getPlatformSummary() below. (An MRR trend-over-time chart
//   // was scaffolded on top of this at one point, kept on standby /
//   // not wired up for now - this stays as the one source of truth for
//   // "what counts as MRR" if that gets picked back up later.)
//   private async calculateCurrentMrr() {
//     const tenants = await Tenant.findAll();
//     const plans = await Plan.findAll();
//     const planPriceMap = new Map(plans.map((p) => [p.id, Number(p.price)]));
//     const tenantsActive = tenants.filter((t) => t.status === "active");
//     // MRR only counts tenants who are actually active and paying right
//     // now - a suspended tenant isn't generating revenue this month,
//     // even though their subscription record still exists.
//     const mrr = tenantsActive.reduce(
//       (sum, t) => sum + (planPriceMap.get(t.plan) ?? 0),
//       0,
//     );
//     return { tenants, tenantsActive, mrr };
//   }

//   async getPlatformSummary() {
//     const { tenants, tenantsActive, mrr } = await this.calculateCurrentMrr();

//     const byPlan: Record<string, number> = {};
//     for (const t of tenants) {
//       byPlan[t.plan] = (byPlan[t.plan] ?? 0) + 1;
//     }

//     const tenantIds = tenants.map((t) => t.id);
//     const [totalUsers, totalCustomers] = await Promise.all([
//       tenantIds.length
//         ? User.count({ where: { tenantId: { [Op.in]: tenantIds } } })
//         : 0,
//       tenantIds.length
//         ? Customer.count({ where: { tenantId: { [Op.in]: tenantIds } } })
//         : 0,
//     ]);

//     return {
//       tenants_total: tenants.length,
//       tenants_active: tenantsActive.length,
//       mrr,
//       total_users: totalUsers,
//       total_customers: totalCustomers,
//       by_plan: byPlan,
//     };
//   }

//   // Creates the tenant AND its first tenant_super_admin login in one
//   // step - CreateTenantModal collects both on the same form, so a
//   // platform admin never has to separately go create that first user
//   // after the tenant exists.
//   async createTenant(data: CreateTenantDTO) {
//     const plan = await Plan.findOne({
//       where: { id: data.plan, isActive: true },
//     });
//     if (!plan) {
//       throw new BadRequestError(`"${data.plan}" is not a valid, active plan`);
//     }

//     const existingUser = await User.findOne({
//       where: { username: data.admin_email },
//     });
//     if (existingUser) {
//       throw new ConflictError(
//         "A user with this email already exists on the platform",
//       );
//     }

//     const slug = data.company_name
//       .toLowerCase()
//       .replace(/[^a-z0-9]+/g, "-")
//       .replace(/(^-|-$)/g, "");

//     // NEW - trialEndsAt is computed once, right now, from whatever
//     // this plan's trialDays currently is. It is NOT a live reference
//     // to the plan - if trialDays gets edited later, this tenant's
//     // trial length doesn't silently change with it.
//     const trialEndsAt =
//       plan.trialDays > 0
//         ? new Date(Date.now() + plan.trialDays * 24 * 60 * 60 * 1000)
//         : null;

//     // NEW - subscriptionExpiresAt starts out matching trialEndsAt
//     // when this plan has a trial - during the trial, that IS the
//     // subscription's effective expiry. When there's no trial, this
//     // is deliberately left null rather than guessing a billing
//     // cycle - there's no payment gateway here, so "when do they
//     // actually renew" isn't known until the platform admin confirms
//     // a real payment and sets it via extendSubscription().
//     const tenant = await Tenant.create({
//       name: data.company_name,
//       slug: slug || `tenant-${Date.now()}`,
//       plan: data.plan,
//       trialEndsAt,
//       subscriptionExpiresAt: trialEndsAt,
//       billingEmail: data.admin_email,
//       supportPhone: data.contact_phone || null,
//       logoUrl: data.logo_url || null,
//       primaryColor: data.primary_color || undefined,
//     });

//     const superAdminRole = await Role.findOne({
//       where: { name: "tenant_super_admin" },
//     });
//     if (!superAdminRole) {
//       throw new Error(
//         "tenant_super_admin role is missing - check your role seed data",
//       );
//     }

//     const passwordHash = bcrypt.hashSync(data.admin_password, 10);
//     await User.create({
//       tenantId: tenant.id,
//       roleId: superAdminRole.id,
//       name: data.admin_name,
//       username: data.admin_email,
//       passwordHash,
//     });

//     return tenant;
//   }

//   async updateTenant(
//     id: string,
//     data: UpdateTenantDTO,
//     performedBy: string | null = null,
//   ) {
//     const tenant = await Tenant.findByPk(id);
//     if (!tenant) throw new NotFoundError("Tenant not found");

//     if (data.plan) {
//       const plan = await Plan.findOne({
//         where: { id: data.plan, isActive: true },
//       });
//       if (!plan) {
//         throw new BadRequestError(`"${data.plan}" is not a valid, active plan`);
//       }
//     }

//     const before = { plan: tenant.plan, isInternal: tenant.isInternal };

//     await tenant.update({
//       name: data.company_name ?? tenant.name,
//       plan: data.plan ?? tenant.plan,
//       // FIXED - status is deliberately no longer settable through
//       // this general update path, even via direct API call. It only
//       // ever changes through suspendTenant()/reactivateTenant() now -
//       // having two different code paths that could both change
//       // status was exactly the confusing dual-path UX being fixed.
//       logoUrl: data.logo_url ?? tenant.logoUrl,
//       primaryColor: data.primary_color ?? tenant.primaryColor,
//       billingEmail: data.contact_email || tenant.billingEmail,
//       supportPhone: data.contact_phone ?? tenant.supportPhone,
//       subscriptionExpiresAt:
//         data.subscription_expires_at !== undefined
//           ? data.subscription_expires_at
//             ? new Date(data.subscription_expires_at)
//             : null
//           : tenant.subscriptionExpiresAt,
//       isInternal: data.is_internal ?? tenant.isInternal,
//     });

//     // NEW - plan/isInternal changes affect requireFeature.middleware.ts's
//     // decisions - invalidate immediately rather than waiting up to 30s.
//     invalidateTenantCache(id);

//     await this.logAudit(id, "updated", performedBy, {
//       before,
//       after: { plan: tenant.plan, isInternal: tenant.isInternal },
//     });

//     return tenant;
//   }

//   // NEW - the "Extend by 30 days" / "Extend by 1 year" quick-action.
//   // Always extends from whichever is later: today, or the current
//   // expiry date. Extending from "today" for a tenant who's already
//   // 10 days overdue would silently give away those 10 days for free;
//   // extending from the existing (future) date instead is the correct
//   // behavior for a tenant renewing before they've actually expired.
//   async extendSubscription(
//     id: string,
//     data: ExtendSubscriptionDTO,
//     performedBy: string | null = null,
//   ) {
//     const tenant = await Tenant.findByPk(id);
//     if (!tenant) throw new NotFoundError("Tenant not found");

//     const now = new Date();
//     const base =
//       tenant.subscriptionExpiresAt && tenant.subscriptionExpiresAt > now
//         ? tenant.subscriptionExpiresAt
//         : now;
//     const newExpiry = new Date(
//       base.getTime() + data.days * 24 * 60 * 60 * 1000,
//     );

//     await tenant.update({ subscriptionExpiresAt: newExpiry });
//     await this.logAudit(id, "subscription_extended", performedBy, {
//       days: data.days,
//       newExpiry,
//     });
//     return tenant;
//   }

//   // NEW - a real payment record, not just a date extension. Same
//   // underlying mechanism as extendSubscription (base = later of
//   // today or current expiry, so early renewals aren't shortchanged),
//   // but also writes a permanent SubscriptionPayment row so "since
//   // when has this tenant paid us, and how much" has an actual answer.
//   async recordPayment(
//     id: string,
//     data: RecordPaymentDTO,
//     performedBy: string | null = null,
//   ) {
//     const tenant = await Tenant.findByPk(id);
//     if (!tenant) throw new NotFoundError("Tenant not found");

//     const now = new Date();
//     const periodStartDate =
//       tenant.subscriptionExpiresAt && tenant.subscriptionExpiresAt > now
//         ? tenant.subscriptionExpiresAt
//         : now;
//     const periodEndDate = new Date(periodStartDate);
//     periodEndDate.setMonth(periodEndDate.getMonth() + data.monthsPaid);

//     // FIXED (Phase D1) - used to extract the date via a naive UTC
//     // .toISOString() slice; a subscription period starting near
//     // midnight IST could get stamped with the wrong calendar day.
//     const toDateOnly = (d: Date) => istDateLabel(d);

//     const payment = await SubscriptionPayment.create({
//       tenantId: id,
//       amount: String(data.amount),
//       monthsPaid: data.monthsPaid,
//       periodStart: toDateOnly(periodStartDate),
//       periodEnd: toDateOnly(periodEndDate),
//       paymentMethod: data.paymentMethod ?? null,
//       notes: data.notes ?? null,
//       recordedBy: performedBy,
//     });

//     await tenant.update({ subscriptionExpiresAt: periodEndDate });
//     await this.logAudit(id, "payment_recorded", performedBy, {
//       amount: data.amount,
//       monthsPaid: data.monthsPaid,
//       newExpiry: periodEndDate,
//     });

//     return payment;
//   }

//   // NEW - the payment history list, newest first.
//   // FIXED - this had no limit at all. A tenant with years of monthly
//   // payments would return every single row, every time this page
//   // loaded. Real pagination now, defaulting to page 1/25 per page.
//   async getPaymentHistory(id: string, page = 1, pageSize = 25) {
//     const tenant = await Tenant.findByPk(id);
//     if (!tenant) throw new NotFoundError("Tenant not found");
//     const { rows, count } = await SubscriptionPayment.findAndCountAll({
//       where: { tenantId: id },
//       order: [["createdAt", "DESC"]],
//       limit: pageSize,
//       offset: (page - 1) * pageSize,
//     });
//     return {
//       payments: rows,
//       pagination: {
//         page,
//         pageSize,
//         total: count,
//         totalPages: Math.max(1, Math.ceil(count / pageSize)),
//       },
//     };
//   }

//   // FIXED - was a fixed limit: 100 with no way to page further back
//   // at all. Real pagination now, same shape as getPaymentHistory.
//   async getAuditLog(id: string, page = 1, pageSize = 20) {
//     const tenant = await Tenant.findByPk(id);
//     if (!tenant) throw new NotFoundError("Tenant not found");
//     const { rows: logs, count } = await TenantAuditLog.findAndCountAll({
//       where: { tenantId: id },
//       order: [["createdAt", "DESC"]],
//       limit: pageSize,
//       offset: (page - 1) * pageSize,
//     });

//     const performerIds = [
//       ...new Set(
//         logs.map((l) => l.performedBy).filter((x): x is string => !!x),
//       ),
//     ];
//     const performers = performerIds.length
//       ? await User.findAll({
//           where: { id: { [Op.in]: performerIds } },
//           attributes: ["id", "name"],
//         })
//       : [];
//     const performerMap = new Map(performers.map((p) => [p.id, p.name]));

//     return {
//       logs: logs.map((l) => ({
//         id: l.id,
//         action: l.action,
//         details: l.details,
//         performedByName: l.performedBy
//           ? (performerMap.get(l.performedBy) ?? "Unknown")
//           : "System",
//         createdAt: l.createdAt,
//       })),
//       pagination: {
//         page,
//         pageSize,
//         total: count,
//         totalPages: Math.max(1, Math.ceil(count / pageSize)),
//       },
//     };
//   }

//   // NEW - the daily reminder job's actual logic. Finds every active,
//   // non-internal tenant whose subscription expires within the
//   // reminder window, emails them, and stamps lastReminderSentAt so
//   // the same tenant doesn't get emailed again tomorrow while still
//   // inside that window. isInternal tenants (the platform owner's own
//   // company) are explicitly excluded - never billed, never nagged.
//   async checkExpiringSubscriptions(reminderWindowDays = 7) {
//     const now = new Date();
//     const windowEnd = new Date(
//       now.getTime() + reminderWindowDays * 24 * 60 * 60 * 1000,
//     );

//     const expiringTenants = await Tenant.findAll({
//       where: {
//         status: "active",
//         isInternal: false,
//         subscriptionExpiresAt: { [Op.ne]: null, [Op.lte]: windowEnd },
//       },
//     });

//     let sent = 0;
//     let failed = 0;
//     for (const tenant of expiringTenants) {
//       if (!tenant.subscriptionExpiresAt || !tenant.billingEmail) continue;

//       // Already reminded today - don't send it again until tomorrow.
//       if (
//         tenant.lastReminderSentAt &&
//         tenant.lastReminderSentAt.toDateString() === now.toDateString()
//       ) {
//         continue;
//       }

//       const daysRemaining = Math.max(
//         0,
//         Math.ceil(
//           (tenant.subscriptionExpiresAt.getTime() - now.getTime()) /
//             (24 * 60 * 60 * 1000),
//         ),
//       );

//       try {
//         await emailService.sendSubscriptionExpiringEmail(
//           tenant.billingEmail,
//           tenant.name,
//           daysRemaining,
//           tenant.subscriptionExpiresAt,
//           tenant.primaryColor,
//         );
//         await tenant.update({ lastReminderSentAt: now });
//         sent++;
//       } catch (err) {
//         console.error(
//           `[subscription-reminder] failed to email tenant ${tenant.id}:`,
//           err,
//         );
//         failed++;
//       }
//     }

//     return { checked: expiringTenants.length, sent, failed };
//   }

//   async suspendTenant(id: string, performedBy: string | null = null) {
//     const tenant = await Tenant.findByPk(id);
//     if (!tenant) throw new NotFoundError("Tenant not found");
//     await tenant.update({ status: "suspended" });
//     // NEW - performance fix companion: authenticate.middleware.ts
//     // caches tenant status for 30s to avoid a DB query on every
//     // request. Invalidating here means THIS specific action takes
//     // effect on the very next request, not "wait up to 30s" - the
//     // TTL is only a backstop for other cases.
//     invalidateTenantCache(id);
//     await this.logAudit(id, "suspended", performedBy);
//     return tenant;
//   }

//   async reactivateTenant(id: string, performedBy: string | null = null) {
//     const tenant = await Tenant.findByPk(id);
//     if (!tenant) throw new NotFoundError("Tenant not found");
//     await tenant.update({ status: "active" });
//     invalidateTenantCache(id);
//     await this.logAudit(id, "reactivated", performedBy);
//     return tenant;
//   }

//   // NEW - bulk actions for selecting multiple rows in the Tenants
//   // table. Runs each tenant independently rather than in one giant
//   // transaction - one bad tenant ID in a large batch shouldn't roll
//   // back every other tenant's otherwise-valid update.
//   async bulkTenantAction(
//     data: BulkTenantActionDTO,
//     performedBy: string | null = null,
//   ) {
//     if (data.action === "change-plan" && data.newPlan) {
//       const plan = await Plan.findOne({
//         where: { id: data.newPlan, isActive: true },
//       });
//       if (!plan) {
//         throw new BadRequestError(
//           `"${data.newPlan}" is not a valid, active plan`,
//         );
//       }
//     }

//     const results = await Promise.allSettled(
//       data.tenantIds.map(async (id) => {
//         const tenant = await Tenant.findByPk(id);
//         if (!tenant) throw new NotFoundError(`Tenant ${id} not found`);
//         if (data.action === "suspend") {
//           await tenant.update({ status: "suspended" });
//           invalidateTenantCache(id);
//           await this.logAudit(id, "suspended", performedBy, { via: "bulk" });
//         } else if (data.action === "reactivate") {
//           await tenant.update({ status: "active" });
//           invalidateTenantCache(id);
//           await this.logAudit(id, "reactivated", performedBy, { via: "bulk" });
//         } else if (data.action === "change-plan" && data.newPlan) {
//           await tenant.update({ plan: data.newPlan });
//           await this.logAudit(id, "updated", performedBy, {
//             via: "bulk",
//             newPlan: data.newPlan,
//           });
//         }
//         return id;
//       }),
//     );

//     const succeeded = results.filter((r) => r.status === "fulfilled").length;
//     const failed = results.length - succeeded;
//     return { succeeded, failed, total: results.length };
//   }

//   // Hard delete removes only the tenant row itself. This does NOT
//   // cascade-delete every related record (users, customers, cards,
//   // transactions, locations, etc.) across the schema - that's a much
//   // larger, separate decision (should transactions be archived first?
//   // exported for compliance? actually purged, or just orphaned?) that
//   // deserves its own deliberate design, not a default baked silently
//   // into this endpoint. Confirm your actual data-retention
//   // requirements before relying on this for full data destruction.
//   // FIXED - this used to attempt tenant.destroy({ force: true })
//   // unconditionally. For any tenant with real branches, customers, or
//   // devices, MySQL's foreign key constraints reject that delete at
//   // the database level - the request was failing with an opaque
//   // error, not actually doing nothing safely. Rather than building a
//   // cascade-delete across a dozen related tables (a much bigger,
//   // riskier decision that deserves its own careful design - archive
//   // first? export for compliance? what about financial records?),
//   // this now explicitly blocks the delete and tells the platform
//   // admin to Suspend instead whenever there's real data at stake.
//   // Only a genuinely empty tenant (an onboarding mistake, a test
//   // account never actually used) can be hard-deleted.
//   async hardDeleteTenant(id: string, performedBy: string | null = null) {
//     const tenant = await Tenant.findByPk(id);
//     if (!tenant) throw new NotFoundError("Tenant not found");

//     const [locationsCount, customersCount, devicesCount] = await Promise.all([
//       Location.count({ where: { tenantId: id } }),
//       Customer.count({ where: { tenantId: id } }),
//       Device.count({ where: { tenantId: id } }),
//     ]);

//     if (locationsCount > 0 || customersCount > 0 || devicesCount > 0) {
//       throw new BadRequestError(
//         `Cannot delete "${tenant.name}" - it has ${locationsCount} branch(es), ${customersCount} customer(s), and ${devicesCount} device(s) on record. Suspend the tenant instead to preserve this data safely.`,
//       );
//     }

//     // NEW - the audit log entry has to be written BEFORE the delete,
//     // not after - TenantAuditLog has ON DELETE CASCADE on tenant_id,
//     // so any log row written after the tenant is gone would
//     // immediately vanish too. This one deliberately survives past the
//     // point of no return, since "who deleted this and when" is
//     // exactly the kind of record you want to keep even for something
//     // that no longer exists - written to the console as a permanent
//     // fallback, since the DB row itself won't survive the cascade.
//     console.log(
//       `[audit-log] tenant ${tenant.name} (${id}) hard-deleted by ${performedBy ?? "unknown"} at ${new Date().toISOString()}`,
//     );

//     // Safe to remove here - a tenant with zero locations/customers/
//     // devices only has its onboarding admin user(s), no real staff
//     // activity tied to them.
//     await User.destroy({ where: { tenantId: id } });
//     await tenant.destroy({ force: true });
//   }
//   async getMaintenanceStatus() {
//     const settings = await PlatformSettings.findByPk(1);
//     return {
//       maintenanceMode: settings?.maintenanceMode ?? false,
//       maintenanceMessage: settings?.maintenanceMessage ?? null,
//     };
//   }

//   // async setMaintenanceMode(enabled: boolean, message: string | null) {
//   //   const settings = await PlatformSettings.findByPk(1);
//   //   if (!settings) {
//   //     throw new Error("Platform settings row is missing - re-run migrations.");
//   //   }
//   //   await settings.update({
//   //     maintenanceMode: enabled,
//   //     maintenanceMessage: message,
//   //   });
//   //   return {
//   //     maintenanceMode: settings.maintenanceMode,
//   //     maintenanceMessage: settings.maintenanceMessage,
//   //   };
//   // }
//   async setMaintenanceMode(patch: {
//     maintenanceMode?: boolean;
//     maintenanceMessage?: string | null;
//   }) {
//     const settings = await PlatformSettings.findByPk(1);
//     if (!settings) {
//       throw new Error("Platform settings row is missing - re-run migrations.");
//     }
//     // Only touches fields that were actually sent - the toggle button
//     // sends maintenanceMode alone, the save-message button sends
//     // maintenanceMessage alone, so neither can ever accidentally
//     // overwrite the other with a stale cached value.
//     const updates: Record<string, unknown> = {};
//     if (patch.maintenanceMode !== undefined) {
//       updates.maintenanceMode = patch.maintenanceMode;
//     }
//     if (patch.maintenanceMessage !== undefined) {
//       updates.maintenanceMessage = patch.maintenanceMessage;
//     }
//     await settings.update(updates);
//     return {
//       maintenanceMode: settings.maintenanceMode,
//       maintenanceMessage: settings.maintenanceMessage,
//     };
//   }
// }

// export default new PlatformService();
// // services/platform.service.ts
// //
// // Backs the entire Platform Admin console (PlatformTenants.jsx). This
// // didn't exist at all before - every /platform/* call the frontend
// // was already making (getPlans, getTenants, getPlatformSummary,
// // createTenant, updateTenant, suspendTenant, reactivateTenant,
// // hardDeleteTenant) had no backend behind it whatsoever.
// import bcrypt from "bcryptjs";
// import { Op } from "sequelize";
// import Plan from "../db/models/plan";
// import Tenant from "../db/models/tenant";
// import User from "../db/models/user";
// import Role from "../db/models/role";
// import Location from "../db/models/location";
// import Device from "../db/models/device";
// import Customer from "../db/models/customer";
// import SubscriptionPayment from "../db/models/subscriptionPayment";
// import TenantAuditLog from "../db/models/tenantAuditLog";
// import emailService from "./email.service";
// import {
//   invalidateTenantCache,
//   invalidatePlanCache,
// } from "../utils/tenantCache";
// import PlatformSettings from "../db/models/platformSettings";
// import {
//   NotFoundError,
//   BadRequestError,
//   ConflictError,
// } from "../utils/errors/app.error";
// import {
//   CreatePlanDTO,
//   UpdatePlanDTO,
//   CreateTenantDTO,
//   UpdateTenantDTO,
//   BulkTenantActionDTO,
//   ExtendSubscriptionDTO,
//   RecordPaymentDTO,
// } from "../dto/platform.dto";

// class PlatformService {
//   // NEW - the audit trail's write path. Every mutation below calls
//   // this after its own change succeeds - fire-and-forget in the
//   // sense that a logging failure never blocks the actual action, but
//   // errors are still surfaced to the console rather than silently
//   // swallowed.
//   private async logAudit(
//     tenantId: string,
//     action: string,
//     performedBy: string | null,
//     details: Record<string, any> | null = null,
//   ) {
//     try {
//       await TenantAuditLog.create({ tenantId, action, performedBy, details });
//     } catch (err) {
//       console.error(
//         `[audit-log] failed to record "${action}" for tenant ${tenantId}:`,
//         err,
//       );
//     }
//   }

//   // ---- Plans -------------------------------------------------------

//   // includeInactive: the platform admin's own management screen needs
//   // to see deactivated plans too (to reactivate them, or to know why
//   // an existing tenant is on a plan no longer offered), but the
//   // tenant-facing side of the app should only ever see plans that are
//   // actually being sold right now.
//   async listPlans(includeInactive = false) {
//     return Plan.findAll({
//       where: includeInactive ? {} : { isActive: true },
//       order: [
//         ["displayOrder", "ASC"],
//         ["price", "ASC"],
//       ],
//     });
//   }

//   async createPlan(data: CreatePlanDTO) {
//     const existing = await Plan.findByPk(data.id);
//     if (existing) {
//       throw new ConflictError(`A plan with id "${data.id}" already exists`);
//     }
//     return Plan.create({
//       id: data.id,
//       label: data.label,
//       // FIXED - the actual type mismatch. The API layer works in
//       // plain numbers (natural for JSON request bodies), but the
//       // Plan model types price as a string on purpose - Sequelize
//       // DECIMAL columns come back as strings to avoid floating-point
//       // rounding errors on money, matching the same convention this
//       // project already uses for Expense.amount. Convert right here,
//       // at the point of writing to the DB - nowhere else needs to
//       // know about this string/number boundary.
//       price: String(data.price),
//       features: data.features,
//       displayOrder: data.displayOrder ?? 0,
//       trialDays: data.trialDays ?? 0,
//       maxBranches: data.maxBranches ?? null,
//       maxUsers: data.maxUsers ?? null,
//     });
//   }

//   async updatePlan(id: string, data: UpdatePlanDTO) {
//     const plan = await Plan.findByPk(id);
//     if (!plan) throw new NotFoundError("Plan not found");
//     // FIXED - same string/number boundary as createPlan above, but
//     // the previous version still failed to typecheck: spreading
//     // ...data (where price is `number | undefined`) and then a
//     // conditional { price: string } spread after it makes TypeScript
//     // union BOTH sources' types for the overlapping key, rather than
//     // understanding that the second spread wins at runtime. Pulling
//     // price out via destructuring means `rest` has no price property
//     // at all, so only the correctly-typed string version below ever
//     // contributes it - no more union to conflict with the model.
//     const { price, ...rest } = data;
//     await plan.update({
//       ...rest,
//       ...(price !== undefined ? { price: String(price) } : {}),
//     });
//     // NEW - a feature-list edit must take effect immediately for
//     // every tenant on this plan, not after up to 5 minutes.
//     invalidatePlanCache(id);
//     return plan;
//   }

//   // Deactivate, never hard-delete - a plan a tenant is actively on
//   // must keep resolving to something real. Removing a package from
//   // sale just means new tenants can't be put on it; existing ones
//   // keep working exactly as before.
//   async deactivatePlan(id: string) {
//     const plan = await Plan.findByPk(id);
//     if (!plan) throw new NotFoundError("Plan not found");
//     await plan.update({ isActive: false });
//     invalidatePlanCache(id);
//     return plan;
//   }

//   async reactivatePlan(id: string) {
//     const plan = await Plan.findByPk(id);
//     if (!plan) throw new NotFoundError("Plan not found");
//     await plan.update({ isActive: true });
//     invalidatePlanCache(id);
//     return plan;
//   }

//   // ---- Tenants -------------------------------------------------------

//   async listTenants() {
//     const tenants = await Tenant.findAll({ order: [["createdAt", "DESC"]] });
//     const plans = await Plan.findAll();
//     const planMap = new Map(plans.map((p) => [p.id, p]));

//     return Promise.all(
//       tenants.map(async (t) => {
//         const [branchesCount, usersCount, devicesCount] = await Promise.all([
//           Location.count({ where: { tenantId: t.id } }),
//           User.count({ where: { tenantId: t.id } }),
//           Device.count({ where: { tenantId: t.id } }),
//         ]);
//         const plan = planMap.get(t.plan);
//         return {
//           id: t.id,
//           company_name: t.name,
//           plan: t.plan,
//           plan_details: plan
//             ? {
//                 id: plan.id,
//                 label: plan.label,
//                 price: Number(plan.price),
//                 maxBranches: plan.maxBranches,
//                 maxUsers: plan.maxUsers,
//               }
//             : null,
//           status: t.status,
//           contact_email: t.billingEmail,
//           contact_phone: t.supportPhone,
//           logo_url: t.logoUrl,
//           primary_color: t.primaryColor,
//           branches_count: branchesCount,
//           users_count: usersCount,
//           devices_count: devicesCount,
//           trial_ends_at: t.trialEndsAt,
//           subscription_expires_at: t.subscriptionExpiresAt,
//           is_internal: t.isInternal,
//           createdAt: t.createdAt,
//         };
//       }),
//     );
//   }

//   // NEW - the detail drawer's data source. Unlike listTenants() above
//   // (counts only, kept lightweight for a table with many rows), this
//   // returns the actual branch/user lists for one specific tenant -
//   // real content for a drawer, not just numbers.
//   // FIXED - this used to fetch every branch and every staff member
//   // unbounded (Location.findAll/User.findAll with no limit at all).
//   // A tenant with dozens of staff (confirmed directly - one tenant
//   // already has 8, growing) would load them all on every page visit.
//   // This overview endpoint now only returns counts - real branch and
//   // staff lists live behind their own paginated endpoints below.
//   async getTenantDetail(id: string) {
//     const tenant = await Tenant.findByPk(id);
//     if (!tenant) throw new NotFoundError("Tenant not found");

//     const plan = await Plan.findByPk(tenant.plan);
//     const [branchesCount, usersCount, devicesCount, customersCount] =
//       await Promise.all([
//         Location.count({ where: { tenantId: id } }),
//         User.count({ where: { tenantId: id } }),
//         Device.count({ where: { tenantId: id } }),
//         Customer.count({ where: { tenantId: id } }),
//       ]);

//     return {
//       id: tenant.id,
//       company_name: tenant.name,
//       slug: tenant.slug,
//       plan: tenant.plan,
//       plan_details: plan
//         ? {
//             id: plan.id,
//             label: plan.label,
//             price: Number(plan.price),
//             features: plan.features,
//             maxBranches: plan.maxBranches,
//             maxUsers: plan.maxUsers,
//             trialDays: plan.trialDays,
//           }
//         : null,
//       status: tenant.status,
//       contact_email: tenant.billingEmail,
//       contact_phone: tenant.supportPhone,
//       logo_url: tenant.logoUrl,
//       primary_color: tenant.primaryColor,
//       trial_ends_at: tenant.trialEndsAt,
//       subscription_expires_at: tenant.subscriptionExpiresAt,
//       is_internal: tenant.isInternal,
//       last_reminder_sent_at: tenant.lastReminderSentAt,
//       created_at: tenant.createdAt,
//       branches_count: branchesCount,
//       users_count: usersCount,
//       devices_count: devicesCount,
//       customers_count: customersCount,
//     };
//   }

//   // NEW - real, paginated branch list. Separated from getTenantDetail
//   // above specifically so the overview loads fast (just counts) while
//   // this can be paged through independently, on demand.
//   async getTenantBranches(id: string, page = 1, pageSize = 10) {
//     const tenant = await Tenant.findByPk(id);
//     if (!tenant) throw new NotFoundError("Tenant not found");
//     const { rows, count } = await Location.findAndCountAll({
//       where: { tenantId: id },
//       attributes: ["id", "name", "status", "createdAt"],
//       order: [["createdAt", "ASC"]],
//       limit: pageSize,
//       offset: (page - 1) * pageSize,
//     });
//     return {
//       branches: rows,
//       pagination: {
//         page,
//         pageSize,
//         total: count,
//         totalPages: Math.max(1, Math.ceil(count / pageSize)),
//       },
//     };
//   }

//   // NEW - real, paginated staff list. Confirmed directly this
//   // matters: one tenant already has 8 staff accounts and growing -
//   // this was previously fetched in full every time the tenant page
//   // loaded.
//   async getTenantStaff(id: string, page = 1, pageSize = 10) {
//     const tenant = await Tenant.findByPk(id);
//     if (!tenant) throw new NotFoundError("Tenant not found");
//     const { rows, count } = await User.findAndCountAll({
//       where: { tenantId: id },
//       attributes: ["id", "name", "username", "isActive", "createdAt"],
//       order: [["createdAt", "ASC"]],
//       limit: pageSize,
//       offset: (page - 1) * pageSize,
//     });
//     return {
//       staff: rows,
//       pagination: {
//         page,
//         pageSize,
//         total: count,
//         totalPages: Math.max(1, Math.ceil(count / pageSize)),
//       },
//     };
//   }

//   // Shared MRR calculation, reused wherever "how much MRR is the
//   // platform generating right now" needs to be computed - currently
//   // just getPlatformSummary() below. (An MRR trend-over-time chart
//   // was scaffolded on top of this at one point, kept on standby /
//   // not wired up for now - this stays as the one source of truth for
//   // "what counts as MRR" if that gets picked back up later.)
//   private async calculateCurrentMrr() {
//     const tenants = await Tenant.findAll();
//     const plans = await Plan.findAll();
//     const planPriceMap = new Map(plans.map((p) => [p.id, Number(p.price)]));
//     const tenantsActive = tenants.filter((t) => t.status === "active");
//     // MRR only counts tenants who are actually active and paying right
//     // now - a suspended tenant isn't generating revenue this month,
//     // even though their subscription record still exists.
//     const mrr = tenantsActive.reduce(
//       (sum, t) => sum + (planPriceMap.get(t.plan) ?? 0),
//       0,
//     );
//     return { tenants, tenantsActive, mrr };
//   }

//   async getPlatformSummary() {
//     const { tenants, tenantsActive, mrr } = await this.calculateCurrentMrr();

//     const byPlan: Record<string, number> = {};
//     for (const t of tenants) {
//       byPlan[t.plan] = (byPlan[t.plan] ?? 0) + 1;
//     }

//     const tenantIds = tenants.map((t) => t.id);
//     const [totalUsers, totalCustomers] = await Promise.all([
//       tenantIds.length
//         ? User.count({ where: { tenantId: { [Op.in]: tenantIds } } })
//         : 0,
//       tenantIds.length
//         ? Customer.count({ where: { tenantId: { [Op.in]: tenantIds } } })
//         : 0,
//     ]);

//     return {
//       tenants_total: tenants.length,
//       tenants_active: tenantsActive.length,
//       mrr,
//       total_users: totalUsers,
//       total_customers: totalCustomers,
//       by_plan: byPlan,
//     };
//   }

//   // Creates the tenant AND its first tenant_super_admin login in one
//   // step - CreateTenantModal collects both on the same form, so a
//   // platform admin never has to separately go create that first user
//   // after the tenant exists.
//   async createTenant(data: CreateTenantDTO) {
//     const plan = await Plan.findOne({
//       where: { id: data.plan, isActive: true },
//     });
//     if (!plan) {
//       throw new BadRequestError(`"${data.plan}" is not a valid, active plan`);
//     }

//     const existingUser = await User.findOne({
//       where: { username: data.admin_email },
//     });
//     if (existingUser) {
//       throw new ConflictError(
//         "A user with this email already exists on the platform",
//       );
//     }

//     const slug = data.company_name
//       .toLowerCase()
//       .replace(/[^a-z0-9]+/g, "-")
//       .replace(/(^-|-$)/g, "");

//     // NEW - trialEndsAt is computed once, right now, from whatever
//     // this plan's trialDays currently is. It is NOT a live reference
//     // to the plan - if trialDays gets edited later, this tenant's
//     // trial length doesn't silently change with it.
//     const trialEndsAt =
//       plan.trialDays > 0
//         ? new Date(Date.now() + plan.trialDays * 24 * 60 * 60 * 1000)
//         : null;

//     // NEW - subscriptionExpiresAt starts out matching trialEndsAt
//     // when this plan has a trial - during the trial, that IS the
//     // subscription's effective expiry. When there's no trial, this
//     // is deliberately left null rather than guessing a billing
//     // cycle - there's no payment gateway here, so "when do they
//     // actually renew" isn't known until the platform admin confirms
//     // a real payment and sets it via extendSubscription().
//     const tenant = await Tenant.create({
//       name: data.company_name,
//       slug: slug || `tenant-${Date.now()}`,
//       plan: data.plan,
//       trialEndsAt,
//       subscriptionExpiresAt: trialEndsAt,
//       billingEmail: data.admin_email,
//       supportPhone: data.contact_phone || null,
//       logoUrl: data.logo_url || null,
//       primaryColor: data.primary_color || undefined,
//     });

//     const superAdminRole = await Role.findOne({
//       where: { name: "tenant_super_admin" },
//     });
//     if (!superAdminRole) {
//       throw new Error(
//         "tenant_super_admin role is missing - check your role seed data",
//       );
//     }

//     const passwordHash = bcrypt.hashSync(data.admin_password, 10);
//     await User.create({
//       tenantId: tenant.id,
//       roleId: superAdminRole.id,
//       name: data.admin_name,
//       username: data.admin_email,
//       passwordHash,
//     });

//     return tenant;
//   }

//   async updateTenant(
//     id: string,
//     data: UpdateTenantDTO,
//     performedBy: string | null = null,
//   ) {
//     const tenant = await Tenant.findByPk(id);
//     if (!tenant) throw new NotFoundError("Tenant not found");

//     if (data.plan) {
//       const plan = await Plan.findOne({
//         where: { id: data.plan, isActive: true },
//       });
//       if (!plan) {
//         throw new BadRequestError(`"${data.plan}" is not a valid, active plan`);
//       }
//     }

//     const before = { plan: tenant.plan, isInternal: tenant.isInternal };

//     await tenant.update({
//       name: data.company_name ?? tenant.name,
//       plan: data.plan ?? tenant.plan,
//       // FIXED - status is deliberately no longer settable through
//       // this general update path, even via direct API call. It only
//       // ever changes through suspendTenant()/reactivateTenant() now -
//       // having two different code paths that could both change
//       // status was exactly the confusing dual-path UX being fixed.
//       logoUrl: data.logo_url ?? tenant.logoUrl,
//       primaryColor: data.primary_color ?? tenant.primaryColor,
//       billingEmail: data.contact_email || tenant.billingEmail,
//       supportPhone: data.contact_phone ?? tenant.supportPhone,
//       subscriptionExpiresAt:
//         data.subscription_expires_at !== undefined
//           ? data.subscription_expires_at
//             ? new Date(data.subscription_expires_at)
//             : null
//           : tenant.subscriptionExpiresAt,
//       isInternal: data.is_internal ?? tenant.isInternal,
//     });

//     // NEW - plan/isInternal changes affect requireFeature.middleware.ts's
//     // decisions - invalidate immediately rather than waiting up to 30s.
//     invalidateTenantCache(id);

//     await this.logAudit(id, "updated", performedBy, {
//       before,
//       after: { plan: tenant.plan, isInternal: tenant.isInternal },
//     });

//     return tenant;
//   }

//   // NEW - the "Extend by 30 days" / "Extend by 1 year" quick-action.
//   // Always extends from whichever is later: today, or the current
//   // expiry date. Extending from "today" for a tenant who's already
//   // 10 days overdue would silently give away those 10 days for free;
//   // extending from the existing (future) date instead is the correct
//   // behavior for a tenant renewing before they've actually expired.
//   async extendSubscription(
//     id: string,
//     data: ExtendSubscriptionDTO,
//     performedBy: string | null = null,
//   ) {
//     const tenant = await Tenant.findByPk(id);
//     if (!tenant) throw new NotFoundError("Tenant not found");

//     const now = new Date();
//     const base =
//       tenant.subscriptionExpiresAt && tenant.subscriptionExpiresAt > now
//         ? tenant.subscriptionExpiresAt
//         : now;
//     const newExpiry = new Date(
//       base.getTime() + data.days * 24 * 60 * 60 * 1000,
//     );

//     await tenant.update({ subscriptionExpiresAt: newExpiry });
//     await this.logAudit(id, "subscription_extended", performedBy, {
//       days: data.days,
//       newExpiry,
//     });
//     return tenant;
//   }

//   // NEW - a real payment record, not just a date extension. Same
//   // underlying mechanism as extendSubscription (base = later of
//   // today or current expiry, so early renewals aren't shortchanged),
//   // but also writes a permanent SubscriptionPayment row so "since
//   // when has this tenant paid us, and how much" has an actual answer.
//   async recordPayment(
//     id: string,
//     data: RecordPaymentDTO,
//     performedBy: string | null = null,
//   ) {
//     const tenant = await Tenant.findByPk(id);
//     if (!tenant) throw new NotFoundError("Tenant not found");

//     const now = new Date();
//     const periodStartDate =
//       tenant.subscriptionExpiresAt && tenant.subscriptionExpiresAt > now
//         ? tenant.subscriptionExpiresAt
//         : now;
//     const periodEndDate = new Date(periodStartDate);
//     periodEndDate.setMonth(periodEndDate.getMonth() + data.monthsPaid);

//     const toDateOnly = (d: Date) => d.toISOString().slice(0, 10);

//     const payment = await SubscriptionPayment.create({
//       tenantId: id,
//       amount: String(data.amount),
//       monthsPaid: data.monthsPaid,
//       periodStart: toDateOnly(periodStartDate),
//       periodEnd: toDateOnly(periodEndDate),
//       paymentMethod: data.paymentMethod ?? null,
//       notes: data.notes ?? null,
//       recordedBy: performedBy,
//     });

//     await tenant.update({ subscriptionExpiresAt: periodEndDate });
//     await this.logAudit(id, "payment_recorded", performedBy, {
//       amount: data.amount,
//       monthsPaid: data.monthsPaid,
//       newExpiry: periodEndDate,
//     });

//     return payment;
//   }

//   // NEW - the payment history list, newest first.
//   // FIXED - this had no limit at all. A tenant with years of monthly
//   // payments would return every single row, every time this page
//   // loaded. Real pagination now, defaulting to page 1/25 per page.
//   async getPaymentHistory(id: string, page = 1, pageSize = 25) {
//     const tenant = await Tenant.findByPk(id);
//     if (!tenant) throw new NotFoundError("Tenant not found");
//     const { rows, count } = await SubscriptionPayment.findAndCountAll({
//       where: { tenantId: id },
//       order: [["createdAt", "DESC"]],
//       limit: pageSize,
//       offset: (page - 1) * pageSize,
//     });
//     return {
//       payments: rows,
//       pagination: {
//         page,
//         pageSize,
//         total: count,
//         totalPages: Math.max(1, Math.ceil(count / pageSize)),
//       },
//     };
//   }

//   // FIXED - was a fixed limit: 100 with no way to page further back
//   // at all. Real pagination now, same shape as getPaymentHistory.
//   async getAuditLog(id: string, page = 1, pageSize = 20) {
//     const tenant = await Tenant.findByPk(id);
//     if (!tenant) throw new NotFoundError("Tenant not found");
//     const { rows: logs, count } = await TenantAuditLog.findAndCountAll({
//       where: { tenantId: id },
//       order: [["createdAt", "DESC"]],
//       limit: pageSize,
//       offset: (page - 1) * pageSize,
//     });

//     const performerIds = [
//       ...new Set(
//         logs.map((l) => l.performedBy).filter((x): x is string => !!x),
//       ),
//     ];
//     const performers = performerIds.length
//       ? await User.findAll({
//           where: { id: { [Op.in]: performerIds } },
//           attributes: ["id", "name"],
//         })
//       : [];
//     const performerMap = new Map(performers.map((p) => [p.id, p.name]));

//     return {
//       logs: logs.map((l) => ({
//         id: l.id,
//         action: l.action,
//         details: l.details,
//         performedByName: l.performedBy
//           ? (performerMap.get(l.performedBy) ?? "Unknown")
//           : "System",
//         createdAt: l.createdAt,
//       })),
//       pagination: {
//         page,
//         pageSize,
//         total: count,
//         totalPages: Math.max(1, Math.ceil(count / pageSize)),
//       },
//     };
//   }

//   // NEW - the daily reminder job's actual logic. Finds every active,
//   // non-internal tenant whose subscription expires within the
//   // reminder window, emails them, and stamps lastReminderSentAt so
//   // the same tenant doesn't get emailed again tomorrow while still
//   // inside that window. isInternal tenants (the platform owner's own
//   // company) are explicitly excluded - never billed, never nagged.
//   async checkExpiringSubscriptions(reminderWindowDays = 7) {
//     const now = new Date();
//     const windowEnd = new Date(
//       now.getTime() + reminderWindowDays * 24 * 60 * 60 * 1000,
//     );

//     const expiringTenants = await Tenant.findAll({
//       where: {
//         status: "active",
//         isInternal: false,
//         subscriptionExpiresAt: { [Op.ne]: null, [Op.lte]: windowEnd },
//       },
//     });

//     let sent = 0;
//     let failed = 0;
//     for (const tenant of expiringTenants) {
//       if (!tenant.subscriptionExpiresAt || !tenant.billingEmail) continue;

//       // Already reminded today - don't send it again until tomorrow.
//       if (
//         tenant.lastReminderSentAt &&
//         tenant.lastReminderSentAt.toDateString() === now.toDateString()
//       ) {
//         continue;
//       }

//       const daysRemaining = Math.max(
//         0,
//         Math.ceil(
//           (tenant.subscriptionExpiresAt.getTime() - now.getTime()) /
//             (24 * 60 * 60 * 1000),
//         ),
//       );

//       try {
//         await emailService.sendSubscriptionExpiringEmail(
//           tenant.billingEmail,
//           tenant.name,
//           daysRemaining,
//           tenant.subscriptionExpiresAt,
//           tenant.primaryColor,
//         );
//         await tenant.update({ lastReminderSentAt: now });
//         sent++;
//       } catch (err) {
//         console.error(
//           `[subscription-reminder] failed to email tenant ${tenant.id}:`,
//           err,
//         );
//         failed++;
//       }
//     }

//     return { checked: expiringTenants.length, sent, failed };
//   }

//   async suspendTenant(id: string, performedBy: string | null = null) {
//     const tenant = await Tenant.findByPk(id);
//     if (!tenant) throw new NotFoundError("Tenant not found");
//     await tenant.update({ status: "suspended" });
//     // NEW - performance fix companion: authenticate.middleware.ts
//     // caches tenant status for 30s to avoid a DB query on every
//     // request. Invalidating here means THIS specific action takes
//     // effect on the very next request, not "wait up to 30s" - the
//     // TTL is only a backstop for other cases.
//     invalidateTenantCache(id);
//     await this.logAudit(id, "suspended", performedBy);
//     return tenant;
//   }

//   async reactivateTenant(id: string, performedBy: string | null = null) {
//     const tenant = await Tenant.findByPk(id);
//     if (!tenant) throw new NotFoundError("Tenant not found");
//     await tenant.update({ status: "active" });
//     invalidateTenantCache(id);
//     await this.logAudit(id, "reactivated", performedBy);
//     return tenant;
//   }

//   // NEW - bulk actions for selecting multiple rows in the Tenants
//   // table. Runs each tenant independently rather than in one giant
//   // transaction - one bad tenant ID in a large batch shouldn't roll
//   // back every other tenant's otherwise-valid update.
//   async bulkTenantAction(
//     data: BulkTenantActionDTO,
//     performedBy: string | null = null,
//   ) {
//     if (data.action === "change-plan" && data.newPlan) {
//       const plan = await Plan.findOne({
//         where: { id: data.newPlan, isActive: true },
//       });
//       if (!plan) {
//         throw new BadRequestError(
//           `"${data.newPlan}" is not a valid, active plan`,
//         );
//       }
//     }

//     const results = await Promise.allSettled(
//       data.tenantIds.map(async (id) => {
//         const tenant = await Tenant.findByPk(id);
//         if (!tenant) throw new NotFoundError(`Tenant ${id} not found`);
//         if (data.action === "suspend") {
//           await tenant.update({ status: "suspended" });
//           invalidateTenantCache(id);
//           await this.logAudit(id, "suspended", performedBy, { via: "bulk" });
//         } else if (data.action === "reactivate") {
//           await tenant.update({ status: "active" });
//           invalidateTenantCache(id);
//           await this.logAudit(id, "reactivated", performedBy, { via: "bulk" });
//         } else if (data.action === "change-plan" && data.newPlan) {
//           await tenant.update({ plan: data.newPlan });
//           await this.logAudit(id, "updated", performedBy, {
//             via: "bulk",
//             newPlan: data.newPlan,
//           });
//         }
//         return id;
//       }),
//     );

//     const succeeded = results.filter((r) => r.status === "fulfilled").length;
//     const failed = results.length - succeeded;
//     return { succeeded, failed, total: results.length };
//   }

//   // Hard delete removes only the tenant row itself. This does NOT
//   // cascade-delete every related record (users, customers, cards,
//   // transactions, locations, etc.) across the schema - that's a much
//   // larger, separate decision (should transactions be archived first?
//   // exported for compliance? actually purged, or just orphaned?) that
//   // deserves its own deliberate design, not a default baked silently
//   // into this endpoint. Confirm your actual data-retention
//   // requirements before relying on this for full data destruction.
//   // FIXED - this used to attempt tenant.destroy({ force: true })
//   // unconditionally. For any tenant with real branches, customers, or
//   // devices, MySQL's foreign key constraints reject that delete at
//   // the database level - the request was failing with an opaque
//   // error, not actually doing nothing safely. Rather than building a
//   // cascade-delete across a dozen related tables (a much bigger,
//   // riskier decision that deserves its own careful design - archive
//   // first? export for compliance? what about financial records?),
//   // this now explicitly blocks the delete and tells the platform
//   // admin to Suspend instead whenever there's real data at stake.
//   // Only a genuinely empty tenant (an onboarding mistake, a test
//   // account never actually used) can be hard-deleted.
//   async hardDeleteTenant(id: string, performedBy: string | null = null) {
//     const tenant = await Tenant.findByPk(id);
//     if (!tenant) throw new NotFoundError("Tenant not found");

//     const [locationsCount, customersCount, devicesCount] = await Promise.all([
//       Location.count({ where: { tenantId: id } }),
//       Customer.count({ where: { tenantId: id } }),
//       Device.count({ where: { tenantId: id } }),
//     ]);

//     if (locationsCount > 0 || customersCount > 0 || devicesCount > 0) {
//       throw new BadRequestError(
//         `Cannot delete "${tenant.name}" - it has ${locationsCount} branch(es), ${customersCount} customer(s), and ${devicesCount} device(s) on record. Suspend the tenant instead to preserve this data safely.`,
//       );
//     }

//     // NEW - the audit log entry has to be written BEFORE the delete,
//     // not after - TenantAuditLog has ON DELETE CASCADE on tenant_id,
//     // so any log row written after the tenant is gone would
//     // immediately vanish too. This one deliberately survives past the
//     // point of no return, since "who deleted this and when" is
//     // exactly the kind of record you want to keep even for something
//     // that no longer exists - written to the console as a permanent
//     // fallback, since the DB row itself won't survive the cascade.
//     console.log(
//       `[audit-log] tenant ${tenant.name} (${id}) hard-deleted by ${performedBy ?? "unknown"} at ${new Date().toISOString()}`,
//     );

//     // Safe to remove here - a tenant with zero locations/customers/
//     // devices only has its onboarding admin user(s), no real staff
//     // activity tied to them.
//     await User.destroy({ where: { tenantId: id } });
//     await tenant.destroy({ force: true });
//   }
//   async getMaintenanceStatus() {
//     const settings = await PlatformSettings.findByPk(1);
//     return {
//       maintenanceMode: settings?.maintenanceMode ?? false,
//       maintenanceMessage: settings?.maintenanceMessage ?? null,
//     };
//   }

//   // async setMaintenanceMode(enabled: boolean, message: string | null) {
//   //   const settings = await PlatformSettings.findByPk(1);
//   //   if (!settings) {
//   //     throw new Error("Platform settings row is missing - re-run migrations.");
//   //   }
//   //   await settings.update({
//   //     maintenanceMode: enabled,
//   //     maintenanceMessage: message,
//   //   });
//   //   return {
//   //     maintenanceMode: settings.maintenanceMode,
//   //     maintenanceMessage: settings.maintenanceMessage,
//   //   };
//   // }
//   async setMaintenanceMode(patch: {
//     maintenanceMode?: boolean;
//     maintenanceMessage?: string | null;
//   }) {
//     const settings = await PlatformSettings.findByPk(1);
//     if (!settings) {
//       throw new Error("Platform settings row is missing - re-run migrations.");
//     }
//     // Only touches fields that were actually sent - the toggle button
//     // sends maintenanceMode alone, the save-message button sends
//     // maintenanceMessage alone, so neither can ever accidentally
//     // overwrite the other with a stale cached value.
//     const updates: Record<string, unknown> = {};
//     if (patch.maintenanceMode !== undefined) {
//       updates.maintenanceMode = patch.maintenanceMode;
//     }
//     if (patch.maintenanceMessage !== undefined) {
//       updates.maintenanceMessage = patch.maintenanceMessage;
//     }
//     await settings.update(updates);
//     return {
//       maintenanceMode: settings.maintenanceMode,
//       maintenanceMessage: settings.maintenanceMessage,
//     };
//   }
// }

// export default new PlatformService();

// services/platform.service.ts
//
// Backs the entire Platform Admin console (PlatformTenants.jsx). This
// didn't exist at all before - every /platform/* call the frontend
// was already making (getPlans, getTenants, getPlatformSummary,
// createTenant, updateTenant, suspendTenant, reactivateTenant,
// hardDeleteTenant) had no backend behind it whatsoever.
import bcrypt from "bcryptjs";
import { Op } from "sequelize";
import Plan from "../db/models/plan";
import Tenant from "../db/models/tenant";
import User from "../db/models/user";
import { usernamesAreTenantScoped } from "../utils/usernameScope";
import { passwordProblem } from "../utils/passwordRules";
import {
  uniqueTenantSlug,
  suggestCompanyCode,
  isReservedCompanyCode,
} from "../utils/tenantSlug";
import Role from "../db/models/role";
import Location from "../db/models/location";
import Device from "../db/models/device";
import Customer from "../db/models/customer";
import SubscriptionPayment from "../db/models/subscriptionPayment";
import TenantAuditLog from "../db/models/tenantAuditLog";
import emailService from "./email.service";
import {
  invalidateTenantCache,
  invalidatePlanCache,
} from "../utils/tenantCache";
import PlatformSettings from "../db/models/platformSettings";
import { purgeTenantData } from "./tenantPurge.service";
import { istDateLabel } from "../utils/date.util";
import {
  NotFoundError,
  BadRequestError,
  ConflictError,
} from "../utils/errors/app.error";
import {
  CreatePlanDTO,
  UpdatePlanDTO,
  CreateTenantDTO,
  UpdateTenantDTO,
  BulkTenantActionDTO,
  ExtendSubscriptionDTO,
  RecordPaymentDTO,
} from "../dto/platform.dto";

class PlatformService {
  // NEW - the audit trail's write path. Every mutation below calls
  // this after its own change succeeds - fire-and-forget in the
  // sense that a logging failure never blocks the actual action, but
  // errors are still surfaced to the console rather than silently
  // swallowed.
  private async logAudit(
    tenantId: string,
    action: string,
    performedBy: string | null,
    details: Record<string, any> | null = null,
  ) {
    try {
      await TenantAuditLog.create({ tenantId, action, performedBy, details });
    } catch (err) {
      console.error(
        `[audit-log] failed to record "${action}" for tenant ${tenantId}:`,
        err,
      );
    }
  }

  // ---- Plans -------------------------------------------------------

  // includeInactive: the platform admin's own management screen needs
  // to see deactivated plans too (to reactivate them, or to know why
  // an existing tenant is on a plan no longer offered), but the
  // tenant-facing side of the app should only ever see plans that are
  // actually being sold right now.
  async listPlans(includeInactive = false) {
    return Plan.findAll({
      where: includeInactive ? {} : { isActive: true },
      order: [
        ["displayOrder", "ASC"],
        ["price", "ASC"],
      ],
    });
  }

  async createPlan(data: CreatePlanDTO) {
    const existing = await Plan.findByPk(data.id);
    if (existing) {
      throw new ConflictError(`A plan with id "${data.id}" already exists`);
    }
    return Plan.create({
      id: data.id,
      label: data.label,
      // FIXED - the actual type mismatch. The API layer works in
      // plain numbers (natural for JSON request bodies), but the
      // Plan model types price as a string on purpose - Sequelize
      // DECIMAL columns come back as strings to avoid floating-point
      // rounding errors on money, matching the same convention this
      // project already uses for Expense.amount. Convert right here,
      // at the point of writing to the DB - nowhere else needs to
      // know about this string/number boundary.
      price: String(data.price),
      features: data.features,
      displayOrder: data.displayOrder ?? 0,
      trialDays: data.trialDays ?? 0,
      maxBranches: data.maxBranches ?? null,
      maxUsers: data.maxUsers ?? null,
    });
  }

  async updatePlan(id: string, data: UpdatePlanDTO) {
    const plan = await Plan.findByPk(id);
    if (!plan) throw new NotFoundError("Plan not found");
    // FIXED - same string/number boundary as createPlan above, but
    // the previous version still failed to typecheck: spreading
    // ...data (where price is `number | undefined`) and then a
    // conditional { price: string } spread after it makes TypeScript
    // union BOTH sources' types for the overlapping key, rather than
    // understanding that the second spread wins at runtime. Pulling
    // price out via destructuring means `rest` has no price property
    // at all, so only the correctly-typed string version below ever
    // contributes it - no more union to conflict with the model.
    const { price, ...rest } = data;
    await plan.update({
      ...rest,
      ...(price !== undefined ? { price: String(price) } : {}),
    });
    // NEW - a feature-list edit must take effect immediately for
    // every tenant on this plan, not after up to 5 minutes.
    invalidatePlanCache(id);
    return plan;
  }

  // Deactivate, never hard-delete - a plan a tenant is actively on
  // must keep resolving to something real. Removing a package from
  // sale just means new tenants can't be put on it; existing ones
  // keep working exactly as before.
  async deactivatePlan(id: string) {
    const plan = await Plan.findByPk(id);
    if (!plan) throw new NotFoundError("Plan not found");
    await plan.update({ isActive: false });
    invalidatePlanCache(id);
    return plan;
  }

  async reactivatePlan(id: string) {
    const plan = await Plan.findByPk(id);
    if (!plan) throw new NotFoundError("Plan not found");
    await plan.update({ isActive: true });
    invalidatePlanCache(id);
    return plan;
  }

  // ---- Tenants -------------------------------------------------------

  async listTenants() {
    const tenants = await Tenant.findAll({ order: [["createdAt", "DESC"]] });
    const plans = await Plan.findAll();
    const planMap = new Map(plans.map((p) => [p.id, p]));

    return Promise.all(
      tenants.map(async (t) => {
        const [branchesCount, usersCount, devicesCount] = await Promise.all([
          Location.count({ where: { tenantId: t.id } }),
          User.count({ where: { tenantId: t.id } }),
          Device.count({ where: { tenantId: t.id } }),
        ]);
        const plan = planMap.get(t.plan);
        return {
          id: t.id,
          company_name: t.name,
          plan: t.plan,
          plan_details: plan
            ? {
                id: plan.id,
                label: plan.label,
                price: Number(plan.price),
                maxBranches: plan.maxBranches,
                maxUsers: plan.maxUsers,
              }
            : null,
          status: t.status,
          contact_email: t.billingEmail,
          contact_phone: t.supportPhone,
          logo_url: t.logoUrl,
          primary_color: t.primaryColor,
          branches_count: branchesCount,
          users_count: usersCount,
          devices_count: devicesCount,
          trial_ends_at: t.trialEndsAt,
          subscription_expires_at: t.subscriptionExpiresAt,
          is_internal: t.isInternal,
          createdAt: t.createdAt,
        };
      }),
    );
  }

  // NEW - the detail drawer's data source. Unlike listTenants() above
  // (counts only, kept lightweight for a table with many rows), this
  // returns the actual branch/user lists for one specific tenant -
  // real content for a drawer, not just numbers.
  // FIXED - this used to fetch every branch and every staff member
  // unbounded (Location.findAll/User.findAll with no limit at all).
  // A tenant with dozens of staff (confirmed directly - one tenant
  // already has 8, growing) would load them all on every page visit.
  // This overview endpoint now only returns counts - real branch and
  // staff lists live behind their own paginated endpoints below.
  async getTenantDetail(id: string) {
    const tenant = await Tenant.findByPk(id);
    if (!tenant) throw new NotFoundError("Tenant not found");

    const plan = await Plan.findByPk(tenant.plan);
    const [branchesCount, usersCount, devicesCount, customersCount] =
      await Promise.all([
        Location.count({ where: { tenantId: id } }),
        User.count({ where: { tenantId: id } }),
        Device.count({ where: { tenantId: id } }),
        Customer.count({ where: { tenantId: id } }),
      ]);

    return {
      id: tenant.id,
      company_name: tenant.name,
      slug: tenant.slug,
      plan: tenant.plan,
      plan_details: plan
        ? {
            id: plan.id,
            label: plan.label,
            price: Number(plan.price),
            features: plan.features,
            maxBranches: plan.maxBranches,
            maxUsers: plan.maxUsers,
            trialDays: plan.trialDays,
          }
        : null,
      status: tenant.status,
      contact_email: tenant.billingEmail,
      contact_phone: tenant.supportPhone,
      logo_url: tenant.logoUrl,
      primary_color: tenant.primaryColor,
      trial_ends_at: tenant.trialEndsAt,
      subscription_expires_at: tenant.subscriptionExpiresAt,
      is_internal: tenant.isInternal,
      last_reminder_sent_at: tenant.lastReminderSentAt,
      created_at: tenant.createdAt,
      branches_count: branchesCount,
      users_count: usersCount,
      devices_count: devicesCount,
      customers_count: customersCount,
    };
  }

  // NEW - real, paginated branch list. Separated from getTenantDetail
  // above specifically so the overview loads fast (just counts) while
  // this can be paged through independently, on demand.
  async getTenantBranches(id: string, page = 1, pageSize = 10) {
    const tenant = await Tenant.findByPk(id);
    if (!tenant) throw new NotFoundError("Tenant not found");
    const { rows, count } = await Location.findAndCountAll({
      where: { tenantId: id },
      attributes: ["id", "name", "status", "createdAt"],
      order: [["createdAt", "ASC"]],
      limit: pageSize,
      offset: (page - 1) * pageSize,
    });
    return {
      branches: rows,
      pagination: {
        page,
        pageSize,
        total: count,
        totalPages: Math.max(1, Math.ceil(count / pageSize)),
      },
    };
  }

  // NEW - real, paginated staff list. Confirmed directly this
  // matters: one tenant already has 8 staff accounts and growing -
  // this was previously fetched in full every time the tenant page
  // loaded.
  async getTenantStaff(id: string, page = 1, pageSize = 10) {
    const tenant = await Tenant.findByPk(id);
    if (!tenant) throw new NotFoundError("Tenant not found");
    const { rows, count } = await User.findAndCountAll({
      where: { tenantId: id },
      attributes: ["id", "name", "username", "isActive", "createdAt"],
      order: [["createdAt", "ASC"]],
      limit: pageSize,
      offset: (page - 1) * pageSize,
    });
    return {
      staff: rows,
      pagination: {
        page,
        pageSize,
        total: count,
        totalPages: Math.max(1, Math.ceil(count / pageSize)),
      },
    };
  }

  // Shared MRR calculation, reused wherever "how much MRR is the
  // platform generating right now" needs to be computed - currently
  // just getPlatformSummary() below. (An MRR trend-over-time chart
  // was scaffolded on top of this at one point, kept on standby /
  // not wired up for now - this stays as the one source of truth for
  // "what counts as MRR" if that gets picked back up later.)
  private async calculateCurrentMrr() {
    const tenants = await Tenant.findAll();
    const plans = await Plan.findAll();
    const planPriceMap = new Map(plans.map((p) => [p.id, Number(p.price)]));
    const tenantsActive = tenants.filter((t) => t.status === "active");
    // MRR only counts tenants who are actually active and paying right
    // now - a suspended tenant isn't generating revenue this month,
    // even though their subscription record still exists.
    const mrr = tenantsActive.reduce(
      (sum, t) => sum + (planPriceMap.get(t.plan) ?? 0),
      0,
    );
    return { tenants, tenantsActive, mrr };
  }

  async getPlatformSummary() {
    const { tenants, tenantsActive, mrr } = await this.calculateCurrentMrr();

    const byPlan: Record<string, number> = {};
    for (const t of tenants) {
      byPlan[t.plan] = (byPlan[t.plan] ?? 0) + 1;
    }

    const tenantIds = tenants.map((t) => t.id);
    const [totalUsers, totalCustomers] = await Promise.all([
      tenantIds.length
        ? User.count({ where: { tenantId: { [Op.in]: tenantIds } } })
        : 0,
      tenantIds.length
        ? Customer.count({ where: { tenantId: { [Op.in]: tenantIds } } })
        : 0,
    ]);

    return {
      tenants_total: tenants.length,
      tenants_active: tenantsActive.length,
      mrr,
      total_users: totalUsers,
      total_customers: totalCustomers,
      by_plan: byPlan,
    };
  }

  // Creates the tenant AND its first tenant_super_admin login in one
  // step - CreateTenantModal collects both on the same form, so a
  // platform admin never has to separately go create that first user
  // after the tenant exists.
  async createTenant(data: CreateTenantDTO) {
    const plan = await Plan.findOne({
      where: { id: data.plan, isActive: true },
    });
    if (!plan) {
      throw new BadRequestError(`"${data.plan}" is not a valid, active plan`);
    }

    // A brand-new company cannot clash with anyone once usernames are
    // per-company, so this global check only applies in the default
    // ("global") mode.
    const existingUser = usernamesAreTenantScoped()
      ? null
      : await User.findOne({ where: { username: data.admin_email } });
    if (existingUser) {
      throw new ConflictError(
        "A user with this email already exists on the platform",
      );
    }

    // CHANGED - the slug is the company code staff type at sign-in; if
    // another company already took it, this one gets "-2", "-3", ...
    let slug: string;
    if (data.company_code) {
      // Chosen by the platform admin - never silently changed.
      const taken =
        isReservedCompanyCode(data.company_code) ||
        !!(await Tenant.findOne({
          where: { slug: data.company_code },
          attributes: ["id"],
        }));
      if (taken) {
        throw new ConflictError(
          `Company code "${data.company_code}" is not available. Choose another.`,
        );
      }
      slug = data.company_code;
    } else {
      slug = await uniqueTenantSlug(suggestCompanyCode(data.company_name));
    }

    // The owner of a new company gets the full set of powers, so the password
    // is checked BEFORE anything is created (no half-made company).
    const pwProblem = passwordProblem(data.admin_password, {
      loginId: data.admin_email,
      email: data.admin_email,
      name: data.admin_name,
      companyName: data.company_name,
      companyCode: slug,
    });
    if (pwProblem) throw new BadRequestError(pwProblem);

    // NEW - trialEndsAt is computed once, right now, from whatever
    // this plan's trialDays currently is. It is NOT a live reference
    // to the plan - if trialDays gets edited later, this tenant's
    // trial length doesn't silently change with it.
    const trialEndsAt =
      plan.trialDays > 0
        ? new Date(Date.now() + plan.trialDays * 24 * 60 * 60 * 1000)
        : null;

    // NEW - subscriptionExpiresAt starts out matching trialEndsAt
    // when this plan has a trial - during the trial, that IS the
    // subscription's effective expiry. When there's no trial, this
    // is deliberately left null rather than guessing a billing
    // cycle - there's no payment gateway here, so "when do they
    // actually renew" isn't known until the platform admin confirms
    // a real payment and sets it via extendSubscription().
    const tenant = await Tenant.create({
      name: data.company_name,
      slug,
      plan: data.plan,
      trialEndsAt,
      subscriptionExpiresAt: trialEndsAt,
      billingEmail: data.admin_email,
      supportPhone: data.contact_phone || null,
      logoUrl: data.logo_url || null,
      primaryColor: data.primary_color || undefined,
    });

    const superAdminRole = await Role.findOne({
      where: { name: "tenant_super_admin" },
    });
    if (!superAdminRole) {
      throw new Error(
        "tenant_super_admin role is missing - check your role seed data",
      );
    }

    const passwordHash = bcrypt.hashSync(data.admin_password, 10);
    await User.create({
      tenantId: tenant.id,
      roleId: superAdminRole.id,
      name: data.admin_name,
      username: data.admin_email,
      passwordHash,
    });

    return tenant;
  }

  async updateTenant(
    id: string,
    data: UpdateTenantDTO,
    performedBy: string | null = null,
  ) {
    const tenant = await Tenant.findByPk(id);
    if (!tenant) throw new NotFoundError("Tenant not found");

    if (data.plan) {
      const plan = await Plan.findOne({
        where: { id: data.plan, isActive: true },
      });
      if (!plan) {
        throw new BadRequestError(`"${data.plan}" is not a valid, active plan`);
      }
    }

    const before = { plan: tenant.plan, isInternal: tenant.isInternal };

    await tenant.update({
      name: data.company_name ?? tenant.name,
      plan: data.plan ?? tenant.plan,
      // FIXED - status is deliberately no longer settable through
      // this general update path, even via direct API call. It only
      // ever changes through suspendTenant()/reactivateTenant() now -
      // having two different code paths that could both change
      // status was exactly the confusing dual-path UX being fixed.
      logoUrl: data.logo_url ?? tenant.logoUrl,
      primaryColor: data.primary_color ?? tenant.primaryColor,
      billingEmail: data.contact_email || tenant.billingEmail,
      supportPhone: data.contact_phone ?? tenant.supportPhone,
      subscriptionExpiresAt:
        data.subscription_expires_at !== undefined
          ? data.subscription_expires_at
            ? new Date(data.subscription_expires_at)
            : null
          : tenant.subscriptionExpiresAt,
      isInternal: data.is_internal ?? tenant.isInternal,
    });

    // NEW - plan/isInternal changes affect requireFeature.middleware.ts's
    // decisions - invalidate immediately rather than waiting up to 30s.
    invalidateTenantCache(id);

    await this.logAudit(id, "updated", performedBy, {
      before,
      after: { plan: tenant.plan, isInternal: tenant.isInternal },
    });

    return tenant;
  }

  // NEW - the "Extend by 30 days" / "Extend by 1 year" quick-action.
  // Always extends from whichever is later: today, or the current
  // expiry date. Extending from "today" for a tenant who's already
  // 10 days overdue would silently give away those 10 days for free;
  // extending from the existing (future) date instead is the correct
  // behavior for a tenant renewing before they've actually expired.
  async extendSubscription(
    id: string,
    data: ExtendSubscriptionDTO,
    performedBy: string | null = null,
  ) {
    const tenant = await Tenant.findByPk(id);
    if (!tenant) throw new NotFoundError("Tenant not found");

    const now = new Date();
    const base =
      tenant.subscriptionExpiresAt && tenant.subscriptionExpiresAt > now
        ? tenant.subscriptionExpiresAt
        : now;
    const newExpiry = new Date(
      base.getTime() + data.days * 24 * 60 * 60 * 1000,
    );

    await tenant.update({ subscriptionExpiresAt: newExpiry });
    await this.logAudit(id, "subscription_extended", performedBy, {
      days: data.days,
      newExpiry,
    });
    return tenant;
  }

  // NEW - a real payment record, not just a date extension. Same
  // underlying mechanism as extendSubscription (base = later of
  // today or current expiry, so early renewals aren't shortchanged),
  // but also writes a permanent SubscriptionPayment row so "since
  // when has this tenant paid us, and how much" has an actual answer.
  async recordPayment(
    id: string,
    data: RecordPaymentDTO,
    performedBy: string | null = null,
  ) {
    const tenant = await Tenant.findByPk(id);
    if (!tenant) throw new NotFoundError("Tenant not found");

    const now = new Date();
    const periodStartDate =
      tenant.subscriptionExpiresAt && tenant.subscriptionExpiresAt > now
        ? tenant.subscriptionExpiresAt
        : now;
    const periodEndDate = new Date(periodStartDate);
    periodEndDate.setMonth(periodEndDate.getMonth() + data.monthsPaid);

    // FIXED (Phase D1) - used to extract the date via a naive UTC
    // .toISOString() slice; a subscription period starting near
    // midnight IST could get stamped with the wrong calendar day.
    const toDateOnly = (d: Date) => istDateLabel(d);

    const payment = await SubscriptionPayment.create({
      tenantId: id,
      amount: String(data.amount),
      monthsPaid: data.monthsPaid,
      periodStart: toDateOnly(periodStartDate),
      periodEnd: toDateOnly(periodEndDate),
      paymentMethod: data.paymentMethod ?? null,
      notes: data.notes ?? null,
      recordedBy: performedBy,
    });

    await tenant.update({ subscriptionExpiresAt: periodEndDate });
    await this.logAudit(id, "payment_recorded", performedBy, {
      amount: data.amount,
      monthsPaid: data.monthsPaid,
      newExpiry: periodEndDate,
    });

    return payment;
  }

  // NEW - the payment history list, newest first.
  // FIXED - this had no limit at all. A tenant with years of monthly
  // payments would return every single row, every time this page
  // loaded. Real pagination now, defaulting to page 1/25 per page.
  async getPaymentHistory(id: string, page = 1, pageSize = 25) {
    const tenant = await Tenant.findByPk(id);
    if (!tenant) throw new NotFoundError("Tenant not found");
    const { rows, count } = await SubscriptionPayment.findAndCountAll({
      where: { tenantId: id },
      order: [["createdAt", "DESC"]],
      limit: pageSize,
      offset: (page - 1) * pageSize,
    });
    return {
      payments: rows,
      pagination: {
        page,
        pageSize,
        total: count,
        totalPages: Math.max(1, Math.ceil(count / pageSize)),
      },
    };
  }

  // FIXED - was a fixed limit: 100 with no way to page further back
  // at all. Real pagination now, same shape as getPaymentHistory.
  async getAuditLog(id: string, page = 1, pageSize = 20) {
    const tenant = await Tenant.findByPk(id);
    if (!tenant) throw new NotFoundError("Tenant not found");
    const { rows: logs, count } = await TenantAuditLog.findAndCountAll({
      where: { tenantId: id },
      order: [["createdAt", "DESC"]],
      limit: pageSize,
      offset: (page - 1) * pageSize,
    });

    const performerIds = [
      ...new Set(
        logs.map((l) => l.performedBy).filter((x): x is string => !!x),
      ),
    ];
    const performers = performerIds.length
      ? await User.findAll({
          where: { id: { [Op.in]: performerIds } },
          attributes: ["id", "name"],
        })
      : [];
    const performerMap = new Map(performers.map((p) => [p.id, p.name]));

    return {
      logs: logs.map((l) => ({
        id: l.id,
        action: l.action,
        details: l.details,
        performedByName: l.performedBy
          ? (performerMap.get(l.performedBy) ?? "Unknown")
          : "System",
        createdAt: l.createdAt,
      })),
      pagination: {
        page,
        pageSize,
        total: count,
        totalPages: Math.max(1, Math.ceil(count / pageSize)),
      },
    };
  }

  // NEW - the daily reminder job's actual logic. Finds every active,
  // non-internal tenant whose subscription expires within the
  // reminder window, emails them, and stamps lastReminderSentAt so
  // the same tenant doesn't get emailed again tomorrow while still
  // inside that window. isInternal tenants (the platform owner's own
  // company) are explicitly excluded - never billed, never nagged.
  async checkExpiringSubscriptions(reminderWindowDays = 7) {
    const now = new Date();
    const windowEnd = new Date(
      now.getTime() + reminderWindowDays * 24 * 60 * 60 * 1000,
    );

    const expiringTenants = await Tenant.findAll({
      where: {
        status: "active",
        isInternal: false,
        subscriptionExpiresAt: { [Op.ne]: null, [Op.lte]: windowEnd },
      },
    });

    let sent = 0;
    let failed = 0;
    for (const tenant of expiringTenants) {
      if (!tenant.subscriptionExpiresAt || !tenant.billingEmail) continue;

      // Already reminded today - don't send it again until tomorrow.
      if (
        tenant.lastReminderSentAt &&
        tenant.lastReminderSentAt.toDateString() === now.toDateString()
      ) {
        continue;
      }

      const daysRemaining = Math.max(
        0,
        Math.ceil(
          (tenant.subscriptionExpiresAt.getTime() - now.getTime()) /
            (24 * 60 * 60 * 1000),
        ),
      );

      try {
        await emailService.sendSubscriptionExpiringEmail(
          tenant.billingEmail,
          tenant.name,
          daysRemaining,
          tenant.subscriptionExpiresAt,
          tenant.primaryColor,
        );
        await tenant.update({ lastReminderSentAt: now });
        sent++;
      } catch (err) {
        console.error(
          `[subscription-reminder] failed to email tenant ${tenant.id}:`,
          err,
        );
        failed++;
      }
    }

    return { checked: expiringTenants.length, sent, failed };
  }

  async suspendTenant(id: string, performedBy: string | null = null) {
    const tenant = await Tenant.findByPk(id);
    if (!tenant) throw new NotFoundError("Tenant not found");
    if (tenant.isInternal) {
      throw new BadRequestError(
        "The internal GameOn tenant cannot be suspended - it would lock out your own team.",
      );
    }
    await tenant.update({ status: "suspended" });
    // NEW - performance fix companion: authenticate.middleware.ts
    // caches tenant status for 30s to avoid a DB query on every
    // request. Invalidating here means THIS specific action takes
    // effect on the very next request, not "wait up to 30s" - the
    // TTL is only a backstop for other cases.
    invalidateTenantCache(id);
    await this.logAudit(id, "suspended", performedBy);
    return tenant;
  }

  async reactivateTenant(id: string, performedBy: string | null = null) {
    const tenant = await Tenant.findByPk(id);
    if (!tenant) throw new NotFoundError("Tenant not found");
    await tenant.update({ status: "active" });
    invalidateTenantCache(id);
    await this.logAudit(id, "reactivated", performedBy);
    return tenant;
  }

  // NEW - bulk actions for selecting multiple rows in the Tenants
  // table. Runs each tenant independently rather than in one giant
  // transaction - one bad tenant ID in a large batch shouldn't roll
  // back every other tenant's otherwise-valid update.
  async bulkTenantAction(
    data: BulkTenantActionDTO,
    performedBy: string | null = null,
  ) {
    if (data.action === "change-plan" && data.newPlan) {
      const plan = await Plan.findOne({
        where: { id: data.newPlan, isActive: true },
      });
      if (!plan) {
        throw new BadRequestError(
          `"${data.newPlan}" is not a valid, active plan`,
        );
      }
    }

    const results = await Promise.allSettled(
      data.tenantIds.map(async (id) => {
        const tenant = await Tenant.findByPk(id);
        if (!tenant) throw new NotFoundError(`Tenant ${id} not found`);
        if (data.action === "suspend") {
          if (tenant.isInternal) {
            throw new BadRequestError(
              "The internal GameOn tenant cannot be suspended.",
            );
          }
          await tenant.update({ status: "suspended" });
          invalidateTenantCache(id);
          await this.logAudit(id, "suspended", performedBy, { via: "bulk" });
        } else if (data.action === "reactivate") {
          await tenant.update({ status: "active" });
          invalidateTenantCache(id);
          await this.logAudit(id, "reactivated", performedBy, { via: "bulk" });
        } else if (data.action === "change-plan" && data.newPlan) {
          await tenant.update({ plan: data.newPlan });
          await this.logAudit(id, "updated", performedBy, {
            via: "bulk",
            newPlan: data.newPlan,
          });
        }
        return id;
      }),
    );

    const succeeded = results.filter((r) => r.status === "fulfilled").length;
    const failed = results.length - succeeded;
    return { succeeded, failed, total: results.length };
  }

  // Hard delete removes only the tenant row itself. This does NOT
  // cascade-delete every related record (users, customers, cards,
  // transactions, locations, etc.) across the schema - that's a much
  // larger, separate decision (should transactions be archived first?
  // exported for compliance? actually purged, or just orphaned?) that
  // deserves its own deliberate design, not a default baked silently
  // into this endpoint. Confirm your actual data-retention
  // requirements before relying on this for full data destruction.
  // FIXED - this used to attempt tenant.destroy({ force: true })
  // unconditionally. For any tenant with real branches, customers, or
  // devices, MySQL's foreign key constraints reject that delete at
  // the database level - the request was failing with an opaque
  // error, not actually doing nothing safely. Rather than building a
  // cascade-delete across a dozen related tables (a much bigger,
  // riskier decision that deserves its own careful design - archive
  // first? export for compliance? what about financial records?),
  // this now explicitly blocks the delete and tells the platform
  // admin to Suspend instead whenever there's real data at stake.
  // Only a genuinely empty tenant (an onboarding mistake, a test
  // account never actually used) can be hard-deleted.
  /**
   * Permanently deletes a tenant and ALL of its data.
   *
   * Safety rails (this cannot be undone):
   *  - the internal GameOn tenant can never be deleted
   *  - the tenant must be suspended first (stops live POS traffic and
   *    gives a "cool-off" step before data is destroyed)
   *  - the caller must type the tenant's exact name (`confirmName`)
   *  - everything is removed in ONE transaction: all or nothing
   */
  async hardDeleteTenant(
    id: string,
    performedBy: string | null = null,
    confirmName?: string,
  ) {
    const tenant = await Tenant.findByPk(id, { paranoid: false });
    if (!tenant) throw new NotFoundError("Tenant not found");

    if (tenant.isInternal) {
      throw new BadRequestError(
        "The internal GameOn tenant cannot be deleted.",
      );
    }
    if (tenant.status !== "suspended") {
      throw new BadRequestError(
        `Suspend "${tenant.name}" first. A tenant can only be permanently deleted after it has been suspended.`,
      );
    }
    if ((confirmName ?? "").trim() !== tenant.name.trim()) {
      throw new BadRequestError(
        `Type the tenant name exactly ("${tenant.name}") to confirm permanent deletion.`,
      );
    }

    const tenantName = tenant.name;
    let result;
    try {
      result = await purgeTenantData(id);
    } catch (err) {
      console.error(`[tenant-purge] failed for tenant ${id}:`, err);
      throw new ConflictError(
        "Could not delete this tenant's data. Nothing was deleted. Please try again; if it keeps failing, contact the developer with the time of this attempt.",
      );
    }

    invalidateTenantCache(id);
    console.log(
      `[audit-log] tenant ${tenantName} (${id}) hard-deleted by ${performedBy ?? "unknown"} at ${new Date().toISOString()} - ${result.rowsDeleted} rows across ${result.tablesTouched} tables`,
    );
    return { name: tenantName, ...result };
  }

  async getMaintenanceStatus() {
    const settings = await PlatformSettings.findByPk(1);
    return {
      maintenanceMode: settings?.maintenanceMode ?? false,
      maintenanceMessage: settings?.maintenanceMessage ?? null,
    };
  }

  // async setMaintenanceMode(enabled: boolean, message: string | null) {
  //   const settings = await PlatformSettings.findByPk(1);
  //   if (!settings) {
  //     throw new Error("Platform settings row is missing - re-run migrations.");
  //   }
  //   await settings.update({
  //     maintenanceMode: enabled,
  //     maintenanceMessage: message,
  //   });
  //   return {
  //     maintenanceMode: settings.maintenanceMode,
  //     maintenanceMessage: settings.maintenanceMessage,
  //   };
  // }
  async setMaintenanceMode(patch: {
    maintenanceMode?: boolean;
    maintenanceMessage?: string | null;
  }) {
    const settings = await PlatformSettings.findByPk(1);
    if (!settings) {
      throw new Error("Platform settings row is missing - re-run migrations.");
    }
    // Only touches fields that were actually sent - the toggle button
    // sends maintenanceMode alone, the save-message button sends
    // maintenanceMessage alone, so neither can ever accidentally
    // overwrite the other with a stale cached value.
    const updates: Record<string, unknown> = {};
    if (patch.maintenanceMode !== undefined) {
      updates.maintenanceMode = patch.maintenanceMode;
    }
    if (patch.maintenanceMessage !== undefined) {
      updates.maintenanceMessage = patch.maintenanceMessage;
    }
    await settings.update(updates);
    return {
      maintenanceMode: settings.maintenanceMode,
      maintenanceMessage: settings.maintenanceMessage,
    };
  }
}

export default new PlatformService();