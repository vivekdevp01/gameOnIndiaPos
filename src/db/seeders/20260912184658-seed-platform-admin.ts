// db/seeders/20260912000001-seed-platform-admin.ts
//
// The "platform_admin" Role row already existed (seeded in
// 20260730150837-seed-initial-data.ts), but no User had ever been
// created with it - PlatformLogin.jsx's demo credentials
// (platform@gameon.io / platform123) never actually worked because
// this account didn't exist. tenantId is deliberately null - the
// User model already supports this specifically for platform_admin
// (confirmed directly in user.ts: "NULL only for platform_admin").
import bcrypt from "bcryptjs";
import Role from "../models/role";
import User from "../models/user";

export default {
  async up() {
    const platformAdminRole = await Role.findOne({
      where: { name: "platform_admin" },
    });
    if (!platformAdminRole) {
      throw new Error(
        "platform_admin role not found - run the initial seed first",
      );
    }

    const existing = await User.findOne({
      where: { username: "platform@gameon.io" },
    });
    if (existing) return; // already seeded, don't duplicate on re-run

    const passwordHash = bcrypt.hashSync("Vi@1ve@2k", 10);

    await User.create({
      tenantId: null,
      roleId: platformAdminRole.id,
      name: "Platform Admin",
      username: "vivek.pundir33@gmail.com",
      passwordHash,
    });
  },

  async down() {
    await User.destroy({ where: { username: "platform@gameon.io" } });
  },
};
