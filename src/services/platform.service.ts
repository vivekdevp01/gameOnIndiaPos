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
import Role from "../db/models/role";
import Location from "../db/models/location";
import Device from "../db/models/device";
import Customer from "../db/models/customer";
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
} from "../dto/platform.dto";

class PlatformService {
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
    return plan;
  }

  async reactivatePlan(id: string) {
    const plan = await Plan.findByPk(id);
    if (!plan) throw new NotFoundError("Plan not found");
    await plan.update({ isActive: true });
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
            ? { id: plan.id, label: plan.label, price: Number(plan.price) }
            : null,
          status: t.status,
          contact_email: t.billingEmail,
          contact_phone: t.supportPhone,
          logo_url: t.logoUrl,
          primary_color: t.primaryColor,
          branches_count: branchesCount,
          users_count: usersCount,
          devices_count: devicesCount,
          createdAt: t.createdAt,
        };
      }),
    );
  }

  async getPlatformSummary() {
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

    const existingUser = await User.findOne({
      where: { username: data.admin_email },
    });
    if (existingUser) {
      throw new ConflictError(
        "A user with this email already exists on the platform",
      );
    }

    const slug = data.company_name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");

    const tenant = await Tenant.create({
      name: data.company_name,
      slug: slug || `tenant-${Date.now()}`,
      plan: data.plan,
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

  async updateTenant(id: string, data: UpdateTenantDTO) {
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

    await tenant.update({
      name: data.company_name ?? tenant.name,
      plan: data.plan ?? tenant.plan,
      status: data.status ?? tenant.status,
      logoUrl: data.logo_url ?? tenant.logoUrl,
      primaryColor: data.primary_color ?? tenant.primaryColor,
      billingEmail: data.contact_email || tenant.billingEmail,
      supportPhone: data.contact_phone ?? tenant.supportPhone,
    });

    return tenant;
  }

  async suspendTenant(id: string) {
    const tenant = await Tenant.findByPk(id);
    if (!tenant) throw new NotFoundError("Tenant not found");
    await tenant.update({ status: "suspended" });
    return tenant;
  }

  async reactivateTenant(id: string) {
    const tenant = await Tenant.findByPk(id);
    if (!tenant) throw new NotFoundError("Tenant not found");
    await tenant.update({ status: "active" });
    return tenant;
  }

  // Hard delete removes only the tenant row itself. This does NOT
  // cascade-delete every related record (users, customers, cards,
  // transactions, locations, etc.) across the schema - that's a much
  // larger, separate decision (should transactions be archived first?
  // exported for compliance? actually purged, or just orphaned?) that
  // deserves its own deliberate design, not a default baked silently
  // into this endpoint. Confirm your actual data-retention
  // requirements before relying on this for full data destruction.
  async hardDeleteTenant(id: string) {
    const tenant = await Tenant.findByPk(id);
    if (!tenant) throw new NotFoundError("Tenant not found");
    await tenant.destroy({ force: true });
  }
}

export default new PlatformService();
