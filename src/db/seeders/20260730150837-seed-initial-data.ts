import bcrypt from "bcryptjs";
import Tenant from "../models/tenant";
import Role from "../models/role";
import User from "../models/user";

// Requires: npm install bcryptjs && npm install -D @types/bcryptjs

// Bootstraps only the bare minimum needed to log in and start using the
// product: the GameOn tenant, the 4 fixed roles, and one super admin
// login. Branches (locations), branch admins, and cashiers are created
// through the actual API afterward - by the tenant super admin for
// locations/admins, and by each location admin for their own cashiers.
// Never seeded here.

export default {
  async up() {
    const tenant = await Tenant.create({
      name: "GameOn",
      slug: "gameon",
      plan: "enterprise",
      billingEmail: "support@gameonplay.in",
    });

    const roles = await Role.bulkCreate([
      { name: "platform_admin", scopeLevel: "platform" },
      { name: "tenant_super_admin", scopeLevel: "tenant" },
      { name: "location_admin", scopeLevel: "location" },
      { name: "cashier", scopeLevel: "location" },
    ]);

    const tenantSuperAdmin = roles.find((r) => r.name === "tenant_super_admin")!;

    const passwordHash = bcrypt.hashSync("Alok@13031984", 10);

    await User.create({
      tenantId: tenant.id,
      roleId: tenantSuperAdmin.id,
      name: "GameOn Owner",
      username: "alok.pundir1303@gmail.com",
      passwordHash,
    });
  },

  async down() {
    await User.destroy({ where: { username: "alok.pundir1303@gmail.com" } });
    await Role.destroy({ where: {} });
    await Tenant.destroy({ where: { slug: "gameon" } });
  },
};