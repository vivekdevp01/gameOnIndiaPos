// // scripts/check-permissions.ts
// //
// // Phase 1B+ / 1C self-check: route permissions, per-person grants/denies, the
// // "manage only people below you" rule, the Controller role and unlock.
// // Runs the REAL services and middleware against a REAL database; it CREATES
// // AND DELETES rows named "chk-*", so it refuses to run anywhere but a local DB.
// //
// //   ALLOW_TEST_DB=yes npx ts-node --transpile-only scripts/check-permissions.ts
// import bcrypt from "bcryptjs";
// import { Op } from "sequelize";

// const host = process.env.DB_HOST || "localhost";
// if (
//   process.env.ALLOW_TEST_DB !== "yes" ||
//   !["localhost", "127.0.0.1"].includes(host)
// ) {
//   console.error(
//     "Refusing to run: set ALLOW_TEST_DB=yes and use a LOCAL database (DB_HOST=localhost or 127.0.0.1).",
//   );
//   process.exit(2);
// }

// /* eslint-disable @typescript-eslint/no-var-requires */
// const Tenant = require("../src/db/models/tenant").default;
// const Location = require("../src/db/models/location").default;
// const Role = require("../src/db/models/role").default;
// const User = require("../src/db/models/user").default;
// const UserLocation = require("../src/db/models/userLocation").default;
// const LoginLog = require("../src/db/models/loginLog").default;
// const RolePermission = require("../src/db/models/rolePermission").default;
// const UserPermission = require("../src/db/models/userPermission").default;
// const AuditLog = require("../src/db/models/auditLog").default;
// const loginLogService = require("../src/services/loginLog.service").default;
// const sequelize = require("../src/db/models/sequelize").default;
// const userService = require("../src/services/user.service").default;
// const permissionsService =
//   require("../src/services/permissions.service").default;
// const {
//   requirePermission,
// } = require("../src/middlewares/requirePermission.middleware");
// const { isBranchScopedAdmin } = require("../src/constants/roles.registry");
// const moneyKeysMigration = require("../src/db/migrations/20261124185337-add-money-permissions");

// let failures = 0;
// function check(name: string, ok: boolean, detail = "") {
//   console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok ? "" : `  ${detail}`}`);
//   if (!ok) failures++;
// }
// async function throwsWith(fn: () => Promise<unknown> | unknown) {
//   try {
//     await fn();
//     return null;
//   } catch (e: any) {
//     return e;
//   }
// }
// // Runs requirePermission the way Express would; true = request is let through.
// async function passes(
//   u: { id: string; role: string; tenantId: string | null },
//   key: string,
// ) {
//   const req: any = { user: { id: u.id, role: u.role, tenantId: u.tenantId } };
//   let nexted = false;
//   const err = await throwsWith(() =>
//     requirePermission(key)(req, {} as any, () => {
//       nexted = true;
//     }),
//   );
//   return { ok: nexted && !err, err };
// }

// const created = {
//   tenants: [] as string[],
//   users: [] as string[],
//   locations: [] as string[],
// };
// async function mkTenant(slug: string, isInternal: boolean) {
//   const t = await Tenant.create({
//     name: slug,
//     slug,
//     plan: "enterprise",
//     billingEmail: `${slug}@example.com`,
//     isInternal,
//   });
//   created.tenants.push(t.id);
//   return t;
// }
// async function mkLoc(tenantId: string, name: string) {
//   const l = await Location.create({ tenantId, name, city: "chk" });
//   created.locations.push(l.id);
//   return l;
// }
// async function mkUser(
//   tenantId: string | null,
//   roleName: string,
//   username: string,
//   locationIds: string[] = [],
// ) {
//   const role = await Role.findOne({ where: { name: roleName } });
//   const u = await User.create({
//     tenantId,
//     roleId: role.id,
//     name: username,
//     username,
//     passwordHash: bcrypt.hashSync("Correct-Horse-1", 4),
//   });
//   created.users.push(u.id);
//   for (const locationId of locationIds)
//     await UserLocation.create({ userId: u.id, locationId });
//   return u;
// }
// const ctx = (u: any, role: string, locationIds: string[]) => ({
//   tenantId: u.tenantId,
//   userId: u.id,
//   role,
//   locationIds,
// });

// async function main() {
//   const stamp = Date.now().toString(36);
//   const T = await mkTenant(`chk-p-client-${stamp}`, false);
//   const I = await mkTenant(`chk-p-internal-${stamp}`, true);
//   const S = await mkTenant(`chk-p-saved-${stamp}`, false);
//   const locA = await mkLoc(T.id, "A");
//   const locB = await mkLoc(T.id, "B");
//   const locI1 = await mkLoc(I.id, "I1");
//   const locI2 = await mkLoc(I.id, "I2");

//   const owner = await mkUser(
//     T.id,
//     "tenant_super_admin",
//     `chk-p-owner-${stamp}`,
//   );
//   const mgrA = await mkUser(T.id, "location_admin", `chk-p-mgrA-${stamp}`, [
//     locA.id,
//   ]);
//   const cashA = await mkUser(T.id, "cashier", `chk-p-cashA-${stamp}`, [
//     locA.id,
//   ]);
//   const cashB = await mkUser(T.id, "cashier", `chk-p-cashB-${stamp}`, [
//     locB.id,
//   ]);

//   console.log("\n--- 1B+: defaults = exactly today's access ---");
//   const mgrKeys = [
//     "staff.create",
//     "staff.view",
//     "staff.edit",
//     "staff.deactivate",
//     "packages.create",
//     "packages.edit",
//     "packages.deactivate",
//     "coupons.create",
//     "coupons.edit",
//     "inventory.view",
//     "inventory.manage_items",
//     "inventory.adjust_stock",
//     "redemption.manage_prizes",
//     "devices.manage",
//     "bookings.confirm",
//     "bookings.cancel",
//     "settings.edit",
//     "cards.manage",
//     "reports.view",
//     "expenses.view",
//     "expenses.create",
//     "expenses.edit",
//     "cash_drawer.view",
//     "cash_drawer.manage",
//     "eod.view",
//   ];
//   const missing: string[] = [];
//   for (const k of mgrKeys)
//     if (
//       !(
//         await passes({ id: mgrA.id, role: "location_admin", tenantId: T.id }, k)
//       ).ok
//     )
//       missing.push(k);
//   check(
//     "default Store Manager passes every route key he could use before",
//     missing.length === 0,
//     missing.join(","),
//   );
//   const ownerMissing: string[] = [];
//   for (const k of mgrKeys)
//     if (
//       !(
//         await passes(
//           { id: owner.id, role: "tenant_super_admin", tenantId: T.id },
//           k,
//         )
//       ).ok
//     )
//       ownerMissing.push(k);
//   check(
//     "Owner passes every key",
//     ownerMissing.length === 0,
//     ownerMissing.join(","),
//   );
//   check(
//     "default cashier still gets reports.view (peak-hours)",
//     (
//       await passes(
//         { id: cashA.id, role: "cashier", tenantId: T.id },
//         "reports.view",
//       )
//     ).ok,
//   );
//   for (const k of [
//     "staff.create",
//     "cards.manage",
//     "cash_drawer.manage",
//     "expenses.edit",
//   ]) {
//     const r = await passes(
//       { id: cashA.id, role: "cashier", tenantId: T.id },
//       k,
//     );
//     check(`default cashier denied ${k}`, !r.ok && r.err?.statusCode === 403);
//   }

//   console.log(
//     "\n--- 1B+: migration keeps a tenant's SAVED manager list working ---",
//   );
//   await RolePermission.bulkCreate([
//     { tenantId: S.id, role: "location_admin", permissionKey: "customers.view" },
//     { tenantId: S.id, role: "location_admin", permissionKey: "reports.view" },
//   ]);
//   const qi = sequelize.getQueryInterface();
//   await moneyKeysMigration.up(qi);
//   await moneyKeysMigration.up(qi); // second run must add nothing
//   const savedRows = await RolePermission.findAll({
//     where: { tenantId: S.id, role: "location_admin" },
//   });
//   const savedKeys = savedRows.map((r: any) => r.permissionKey).sort();
//   check(
//     "migration added the 5 new keys to the saved list (and ran twice safely)",
//     savedRows.length === 7 &&
//       [
//         "cards.manage",
//         "cash_drawer.manage",
//         "cash_drawer.view",
//         "expenses.edit",
//         "staff.deactivate",
//       ].every((k) => savedKeys.includes(k)),
//     savedKeys.join(","),
//   );
//   check(
//     "migration left a tenant with NO saved list alone",
//     (await RolePermission.count({ where: { tenantId: T.id } })) === 0,
//   );

//   console.log("\n--- 1C: who may change permissions at all ---");
//   process.env.ENABLE_ROLES = "controller";
//   const locI3 = await mkLoc(I.id, "I3");
//   const ownerI = await mkUser(
//     I.id,
//     "tenant_super_admin",
//     `chk-p-ownerI-${stamp}`,
//   );
//   const ctrl1 = await mkUser(I.id, "controller", `chk-p-ctrl1-${stamp}`, [
//     locI1.id,
//     locI2.id,
//   ]);
//   const ctrl2 = await mkUser(I.id, "controller", `chk-p-ctrl2-${stamp}`, [
//     locI1.id,
//   ]);
//   const mgrI = await mkUser(I.id, "location_admin", `chk-p-mgrI-${stamp}`, [
//     locI1.id,
//   ]);
//   const cashI1 = await mkUser(I.id, "cashier", `chk-p-cashI1-${stamp}`, [
//     locI1.id,
//   ]);
//   const cashI3 = await mkUser(I.id, "cashier", `chk-p-cashI3-${stamp}`, [
//     locI3.id,
//   ]);
//   const actorOwnerI = ctx(ownerI, "tenant_super_admin", []);
//   const actorCtrl1 = ctx(ctrl1, "controller", [locI1.id, locI2.id]);
//   const actorMgrI = ctx(mgrI, "location_admin", [locI1.id]);
//   const actorOwner = ctx(owner, "tenant_super_admin", []);
//   const actorMgrA = ctx(mgrA, "location_admin", [locA.id]);
//   const I_ = (u: any, role: string) => ({ id: u.id, role, tenantId: I.id });

//   let e = await throwsWith(() =>
//     permissionsService.setUserPermissions(actorMgrI, cashI1.id, {
//       grants: [],
//       denies: ["reports.view"],
//     }),
//   );
//   check(
//     "a Store Manager CANNOT change anyone's permissions (asks a Controller)",
//     e?.statusCode === 403,
//     String(e?.message),
//   );
//   e = await throwsWith(() =>
//     permissionsService.getUserPermissions(actorMgrI, cashI1.id),
//   );
//   check(
//     "...and cannot even open the person-wise screen",
//     e?.statusCode === 403,
//   );
//   e = await throwsWith(() =>
//     permissionsService.updateMatrix(
//       I.id,
//       "cashier",
//       ["customers.view"],
//       "location_admin",
//     ),
//   );
//   check(
//     "a Store Manager cannot change a role's list either",
//     e?.statusCode === 403,
//   );

//   console.log(
//     "\n--- 1C: Store Manager - Controller and Super Admin can do anything ---",
//   );
//   let r = await permissionsService.setUserPermissions(actorCtrl1, mgrI.id, {
//     grants: ["branches.edit", "inventory.manage_items"],
//     denies: ["reversals.money"],
//   });
//   check(
//     "Controller can give a Store Manager any permission (even a 'main' one)",
//     r.effective.includes("branches.edit"),
//   );
//   check(
//     "...and take a main one away (reversals.money)",
//     !r.effective.includes("reversals.money") &&
//       r.effective.includes("reversals.game"),
//   );
//   check(
//     "...the manager is really blocked on reversals.money",
//     !(await passes(I_(mgrI, "location_admin"), "reversals.money")).ok,
//   );
//   check(
//     "...and really allowed on branches.edit",
//     (await passes(I_(mgrI, "location_admin"), "branches.edit")).ok,
//   );
//   r = await permissionsService.setUserPermissions(actorOwnerI, mgrI.id, {
//     grants: [],
//     denies: ["expenses.create"],
//   });
//   check(
//     "Super Admin can deny one permission for one manager",
//     !r.effective.includes("expenses.create") &&
//       r.effective.includes("expenses.view"),
//   );
//   await permissionsService.setUserPermissions(actorCtrl1, mgrI.id, {
//     grants: [],
//     denies: [],
//   });
//   check(
//     "clearing the override restores the role's access",
//     (await passes(I_(mgrI, "location_admin"), "expenses.create")).ok &&
//       (await passes(I_(mgrI, "location_admin"), "reversals.money")).ok,
//   );

//   console.log("\n--- 1C: Cashier is fixed - extra needs the Super Admin ---");
//   e = await throwsWith(() =>
//     permissionsService.setUserPermissions(actorCtrl1, cashI1.id, {
//       grants: ["reversals.money"],
//       denies: [],
//     }),
//   );
//   check(
//     "Controller cannot give a cashier a money permission",
//     e?.statusCode === 403,
//     String(e?.message),
//   );
//   e = await throwsWith(() =>
//     permissionsService.setUserPermissions(actorCtrl1, cashI1.id, {
//       grants: ["inventory.manage_items"],
//       denies: [],
//     }),
//   );
//   check(
//     "Controller cannot give a cashier ANY extra permission",
//     e?.statusCode === 403,
//     String(e?.message),
//   );
//   r = await permissionsService.setUserPermissions(actorCtrl1, cashI1.id, {
//     grants: [],
//     denies: ["customers.edit"],
//   });
//   check(
//     "Controller CAN take a permission away from a cashier",
//     !r.effective.includes("customers.edit"),
//   );
//   check(
//     "...that cashier is really blocked",
//     !(await passes(I_(cashI1, "cashier"), "customers.edit")).ok,
//   );
//   r = await permissionsService.setUserPermissions(actorCtrl1, cashI1.id, {
//     grants: ["customers.edit"],
//     denies: [],
//   });
//   check(
//     "...and can put back what the cashier role has by default",
//     r.effective.includes("customers.edit"),
//   );
//   r = await permissionsService.setUserPermissions(actorOwnerI, cashI1.id, {
//     grants: ["inventory.manage_items", "reversals.money"],
//     denies: [],
//   });
//   check(
//     "Super Admin CAN give a cashier extra (incl. money)",
//     r.effective.includes("inventory.manage_items") &&
//       r.effective.includes("reversals.money"),
//   );
//   check(
//     "...requirePermission lets that cashier through",
//     (await passes(I_(cashI1, "cashier"), "inventory.manage_items")).ok,
//   );
//   check(
//     "...another cashier is unchanged",
//     !(await passes(I_(cashI3, "cashier"), "inventory.manage_items")).ok,
//   );
//   await permissionsService.setUserPermissions(actorOwnerI, cashI1.id, {
//     grants: [],
//     denies: [],
//   });
//   check(
//     "clearing restores the cashier to the fixed default",
//     !(await passes(I_(cashI1, "cashier"), "reversals.money")).ok,
//   );

//   console.log("\n--- 1C: role-wise list ---");
//   const cashierNow = (await permissionsService.getMatrix(I.id))
//     .cashier as string[];
//   const mgrNow = (await permissionsService.getMatrix(I.id))
//     .location_admin as string[];
//   await permissionsService.updateMatrix(
//     I.id,
//     "location_admin",
//     mgrNow.filter((k) => k !== "coupons.edit"),
//     "controller",
//   );
//   check(
//     "Controller can change the Store Manager role list",
//     !(await permissionsService.getMatrix(I.id)).location_admin.includes(
//       "coupons.edit",
//     ),
//   );
//   await permissionsService.updateMatrix(
//     I.id,
//     "location_admin",
//     mgrNow,
//     "controller",
//   );
//   e = await throwsWith(() =>
//     permissionsService.updateMatrix(
//       I.id,
//       "cashier",
//       [...cashierNow, "inventory.manage_items"],
//       "controller",
//     ),
//   );
//   check(
//     "Controller cannot ADD anything to the Cashier role",
//     e?.statusCode === 403,
//     String(e?.message),
//   );
//   await permissionsService.updateMatrix(
//     I.id,
//     "cashier",
//     cashierNow.filter((k) => k !== "customers.edit"),
//     "controller",
//   );
//   check(
//     "Controller CAN remove something from the Cashier role",
//     !(await permissionsService.getMatrix(I.id)).cashier.includes(
//       "customers.edit",
//     ),
//   );
//   await permissionsService.updateMatrix(
//     I.id,
//     "cashier",
//     cashierNow,
//     "controller",
//   );
//   check(
//     "...and put it back",
//     (await permissionsService.getMatrix(I.id)).cashier.includes(
//       "customers.edit",
//     ),
//   );
//   await permissionsService.updateMatrix(
//     I.id,
//     "cashier",
//     [...cashierNow, "cards.reset"],
//     "tenant_super_admin",
//   );
//   check(
//     "Super Admin can add anything to the Cashier role",
//     (await permissionsService.getMatrix(I.id)).cashier.includes("cards.reset"),
//   );
//   await permissionsService.updateMatrix(
//     I.id,
//     "cashier",
//     cashierNow,
//     "tenant_super_admin",
//   );
//   check(
//     "role list restored for the next checks",
//     !(await permissionsService.getMatrix(I.id)).cashier.includes("cards.reset"),
//   );

//   console.log("\n--- 1C: rules about WHOSE permissions ---");
//   e = await throwsWith(() =>
//     permissionsService.setUserPermissions(actorCtrl1, ctrl1.id, {
//       grants: [],
//       denies: ["reports.view"],
//     }),
//   );
//   check("nobody can edit their OWN permissions", e?.statusCode === 403);
//   e = await throwsWith(() =>
//     permissionsService.setUserPermissions(actorCtrl1, ctrl2.id, {
//       grants: [],
//       denies: ["reports.view"],
//     }),
//   );
//   check(
//     "a Controller cannot edit another Controller (same level)",
//     e?.statusCode === 403,
//   );
//   e = await throwsWith(() =>
//     permissionsService.setUserPermissions(actorCtrl1, cashI3.id, {
//       grants: [],
//       denies: [],
//     }),
//   );
//   check(
//     "a Controller cannot edit someone in a store that is not theirs",
//     e?.statusCode === 403,
//   );
//   e = await throwsWith(() =>
//     permissionsService.setUserPermissions(actorCtrl1, ownerI.id, {
//       grants: [],
//       denies: [],
//     }),
//   );
//   check("a Controller cannot touch the Super Admin", e?.statusCode === 403);
//   e = await throwsWith(() =>
//     permissionsService.setUserPermissions(actorOwnerI, ownerI.id, {
//       grants: [],
//       denies: [],
//     }),
//   );
//   check("the Super Admin cannot edit their own either", e?.statusCode === 403);
//   e = await throwsWith(() =>
//     permissionsService.setUserPermissions(actorOwnerI, cashI1.id, {
//       grants: ["reports.view"],
//       denies: ["reports.view"],
//     }),
//   );
//   check("same permission granted AND denied -> 400", e?.statusCode === 400);
//   e = await throwsWith(() =>
//     permissionsService.setUserPermissions(actorOwnerI, cashI1.id, {
//       grants: ["not.a.real.key"],
//       denies: [],
//     }),
//   );
//   check("unknown permission key -> 400", e?.statusCode === 400);

//   console.log("\n--- client company (no Controller): only the Super Admin ---");
//   await permissionsService.setUserPermissions(actorOwner, cashA.id, {
//     grants: ["inventory.manage_items"],
//     denies: [],
//   });
//   check(
//     "client Super Admin can set a cashier's permission",
//     (
//       await passes(
//         { id: cashA.id, role: "cashier", tenantId: T.id },
//         "inventory.manage_items",
//       )
//     ).ok,
//   );
//   e = await throwsWith(() =>
//     permissionsService.setUserPermissions(actorMgrA, cashA.id, {
//       grants: [],
//       denies: [],
//     }),
//   );
//   check("client Store Manager cannot", e?.statusCode === 403);

//   console.log("\n--- 1C: user rules for the original roles are unchanged ---");
//   const newUser = (role: string, locationIds: string[], n: string) => ({
//     name: "Chk User",
//     username: `chk-p-${n}-${stamp}`,
//     password: "Correct-Horse-1",
//     role,
//     locationIds,
//   });
//   e = await throwsWith(() =>
//     userService.createUser(
//       actorMgrA,
//       newUser("location_admin", [locA.id], "m1"),
//     ),
//   );
//   check(
//     "manager creating a manager: refused, same message as before",
//     e?.statusCode === 403 &&
//       e.message === "Location admins can only create cashiers",
//     String(e?.message),
//   );
//   e = await throwsWith(() =>
//     userService.createUser(actorMgrA, newUser("cashier", [locB.id], "c1")),
//   );
//   check(
//     "manager creating a cashier in ANOTHER branch: refused",
//     e?.statusCode === 403,
//   );
//   const okCash = await throwsWith(() =>
//     userService.createUser(actorMgrA, newUser("cashier", [locA.id], "c2")),
//   );
//   check("manager creating a cashier in own branch: allowed", okCash === null);
//   e = await throwsWith(() =>
//     userService.createUser(actorMgrA, newUser("controller", [locA.id], "k1")),
//   );
//   check(
//     "manager creating a controller: refused",
//     e?.statusCode === 400 || e?.statusCode === 403,
//   );

//   console.log("\n--- 1C: Controller role ---");
//   e = await throwsWith(() =>
//     userService.createUser(actorOwner, newUser("controller", [locA.id], "k2")),
//   );
//   check(
//     "controller cannot be created while the role is OFF",
//     e?.statusCode === 400,
//     String(e?.message),
//   );
//   process.env.ENABLE_ROLES = "controller";
//   e = await throwsWith(() =>
//     userService.createUser(actorOwner, newUser("controller", [locA.id], "k3")),
//   );
//   check(
//     "...and not in a CLIENT company even when switched on",
//     e?.statusCode === 400,
//     String(e?.message),
//   );

//   const made = await userService.createUser(
//     actorOwnerI,
//     newUser("controller", [locI1.id, locI2.id], "k4"),
//   );
//   created.users.push(made.id);
//   check(
//     "owner of the INTERNAL company can create a controller (switched on)",
//     made.role === "controller",
//   );

//   const ctrl = { id: made.id, role: "controller", tenantId: I.id };
//   const actorCtrl = ctx({ id: made.id, tenantId: I.id }, "controller", [
//     locI1.id,
//     locI2.id,
//   ]);
//   const mgrKeysCtrl: string[] = [];
//   for (const k of mgrKeys) if (!(await passes(ctrl, k)).ok) mgrKeysCtrl.push(k);
//   check(
//     "controller has the Store Manager permissions",
//     mgrKeysCtrl.length === 0,
//     mgrKeysCtrl.join(","),
//   );
//   check(
//     "controller counts as branch-limited, not as an owner",
//     isBranchScopedAdmin("controller") &&
//       isBranchScopedAdmin("location_admin") &&
//       isBranchScopedAdmin("auditor") &&
//       !isBranchScopedAdmin("tenant_super_admin") &&
//       !isBranchScopedAdmin("cashier"),
//   );

//   e = await throwsWith(() =>
//     userService.createUser(actorCtrl, newUser("controller", [locI1.id], "k5")),
//   );
//   check(
//     "controller cannot create another controller",
//     e?.statusCode === 403,
//     String(e?.message),
//   );
//   const m2 = await throwsWith(() =>
//     userService.createUser(
//       actorCtrl,
//       newUser("location_admin", [locI1.id], "m2"),
//     ),
//   );
//   check(
//     "controller CAN create a Store Manager in its own stores",
//     m2 === null,
//     String(m2?.message),
//   );
//   const m3 = await throwsWith(() =>
//     userService.createUser(actorCtrl, newUser("cashier", [locI2.id], "c3")),
//   );
//   check(
//     "controller CAN create a cashier in its own stores",
//     m3 === null,
//     String(m3?.message),
//   );
//   e = await throwsWith(() =>
//     userService.createUser(actorCtrl, newUser("cashier", [locA.id], "c4")),
//   );
//   check(
//     "controller cannot assign a store that is not its own",
//     e?.statusCode === 403 || e?.statusCode === 400,
//     String(e?.message),
//   );
//   delete process.env.ENABLE_ROLES;

//   console.log("\n--- read-only role (Auditor) ---");
//   const aud = await permissionsService.getMyPermissions(T.id, "auditor");
//   check(
//     "auditor only gets view permissions",
//     aud.permissions.length > 0 &&
//       aud.permissions.every((k: string) => k.endsWith(".view")),
//     aud.permissions.join(","),
//   );

//   console.log("\n--- 1C: unlock ---");
//   await User.update(
//     { failedLoginCount: 0, lockedUntil: new Date(Date.now() + 10 * 60_000) },
//     { where: { id: cashA.id } },
//   );
//   e = await throwsWith(() => userService.unlockUser(actorMgrA, cashB.id));
//   check(
//     "manager cannot unlock a cashier of another branch",
//     e?.statusCode === 403,
//   );
//   await userService.unlockUser(actorMgrA, cashA.id);
//   const after = await User.findByPk(cashA.id);
//   check(
//     "manager unlocks a locked cashier in own branch",
//     after.lockedUntil === null && after.failedLoginCount === 0,
//   );
//   e = await throwsWith(() => userService.unlockUser(actorMgrA, mgrA.id));
//   check(
//     "nobody can 'unlock' themselves through this route",
//     e?.statusCode === 403,
//   );

//   console.log("\n--- audit trail + security view ---");
//   await permissionsService.updateMatrix(
//     T.id,
//     "cashier",
//     ["customers.view"],
//     "tenant_super_admin",
//     owner.id,
//   );
//   const matrixRows = await AuditLog.findAll({
//     where: {
//       tenantId: T.id,
//       action: "permission_change",
//       entityType: "role_permissions",
//     },
//   });
//   check(
//     "role permission change is written to the audit log",
//     matrixRows.length >= 1 &&
//       matrixRows.some(
//         (r: any) => r.actorId === owner.id && Array.isArray(r.meta?.removed),
//       ),
//   );
//   await permissionsService.setUserPermissions(actorOwner, cashA.id, {
//     grants: [],
//     denies: [],
//   });
//   const personWhere = {
//     tenantId: T.id,
//     action: "permission_change",
//     entityType: "user_permissions",
//     entityId: cashA.id,
//   };
//   const before = await AuditLog.count({ where: personWhere });
//   await permissionsService.setUserPermissions(actorOwner, cashA.id, {
//     grants: [],
//     denies: ["customers.view"],
//   });
//   const personRows = await AuditLog.findAll({
//     where: personWhere,
//     order: [["createdAt", "DESC"]],
//   });
//   check(
//     "personal permission change is audited with who/what",
//     personRows.length === before + 1 &&
//       personRows[0].actorId === owner.id &&
//       personRows[0].meta?.denies?.includes("customers.view"),
//   );
//   await permissionsService.setUserPermissions(actorOwner, cashA.id, {
//     grants: [],
//     denies: ["customers.view"],
//   });
//   check(
//     "saving identical permissions writes no duplicate audit row",
//     (await AuditLog.count({ where: personWhere })) === before + 1,
//   );
//   await permissionsService.setUserPermissions(actorOwner, cashA.id, {
//     grants: [],
//     denies: [],
//   });
//   await userService.deactivateUser(actorOwner, cashA.id);
//   await userService.reactivateUser(actorOwner, cashA.id);
//   await userService.unlockUser(actorOwner, cashA.id);
//   const userRows = await AuditLog.findAll({
//     where: { tenantId: T.id, entityType: "user", entityId: cashA.id },
//   });
//   check(
//     "deactivate / reactivate / unlock are audited",
//     ["deactivated", "reactivated", "unlocked"].every((c) =>
//       userRows.some((r: any) => r.meta?.change === c),
//     ),
//   );

//   await LoginLog.create({
//     userId: cashA.id,
//     tenantId: T.id,
//     roleName: "cashier",
//     action: "login_failed",
//     reason: "bad_password",
//     ipAddress: "10.0.0.1",
//     userAgent: "chk",
//   });
//   const ownerCtx = {
//     id: owner.id,
//     tenantId: T.id,
//     role: "tenant_super_admin",
//     scopeLevel: "tenant",
//     locationIds: [],
//   };
//   const mgrCtx = {
//     id: mgrA.id,
//     tenantId: T.id,
//     role: "location_admin",
//     scopeLevel: "location",
//     locationIds: [locA.id],
//   };
//   const sec = await loginLogService.list(ownerCtx, { view: "security" });
//   check(
//     "Super Admin sees failed sign-ins in the security view",
//     sec.logs.length >= 1 &&
//       sec.logs.every((l: any) => l.action === "login_failed"),
//   );
//   const act = await loginLogService.list(ownerCtx, {});
//   check(
//     "failed sign-ins stay out of the normal activity list",
//     act.logs.every((l: any) => l.action !== "login_failed"),
//   );
//   e = await throwsWith(() =>
//     loginLogService.list(mgrCtx, { view: "security" }),
//   );
//   check(
//     "a branch manager cannot open the security view",
//     e?.statusCode === 403,
//   );

//   console.log("\n--- cleanup rules ---");
//   e = await throwsWith(() => userService.deleteUser(actorOwner, cashA.id));
//   check(
//     "a person with sign-in history cannot be hard-deleted (clear message, not a 500)",
//     e?.statusCode === 400 && /deactivate/i.test(e?.message ?? ""),
//   );
//   const cashGone = await mkUser(T.id, "cashier", `chk-p-gone-${stamp}`, [
//     locA.id,
//   ]);
//   await UserPermission.create({
//     tenantId: T.id,
//     userId: cashGone.id,
//     permissionKey: "customers.view",
//     effect: "deny",
//   });
//   await userService.deleteUser(actorOwner, cashGone.id);
//   check(
//     "deleting a person also removes their overrides",
//     (await UserPermission.count({ where: { userId: cashGone.id } })) === 0,
//   );
//   check(
//     "removal is audited",
//     (await AuditLog.count({
//       where: {
//         tenantId: T.id,
//         action: "delete",
//         entityType: "user",
//         entityId: cashGone.id,
//       },
//     })) === 1,
//   );
// }

// async function cleanup() {
//   try {
//     await new Promise((r) => setTimeout(r, 600));
//     const users = await User.findAll({
//       where: { tenantId: { [Op.in]: created.tenants } },
//       attributes: ["id"],
//       paranoid: false,
//     });
//     const ids = Array.from(
//       new Set([...created.users, ...users.map((u: any) => u.id)]),
//     );
//     if (ids.length) {
//       await UserPermission.destroy({ where: { userId: { [Op.in]: ids } } });
//       await AuditLog.destroy({ where: { actorId: { [Op.in]: ids } } });
//       await LoginLog.destroy({ where: { userId: { [Op.in]: ids } } });
//       await UserLocation.destroy({ where: { userId: { [Op.in]: ids } } });
//       await User.destroy({ where: { id: { [Op.in]: ids } }, force: true });
//     }
//     if (created.tenants.length)
//       await AuditLog.destroy({
//         where: { tenantId: { [Op.in]: created.tenants } },
//       });
//     if (created.tenants.length)
//       await RolePermission.destroy({
//         where: { tenantId: { [Op.in]: created.tenants } },
//       });
//     const locs = await Location.findAll({
//       where: { tenantId: { [Op.in]: created.tenants } },
//       attributes: ["id"],
//       paranoid: false,
//     });
//     const lids = Array.from(
//       new Set([...created.locations, ...locs.map((l: any) => l.id)]),
//     );
//     if (lids.length)
//       await Location.destroy({ where: { id: { [Op.in]: lids } }, force: true });
//     if (created.tenants.length)
//       await Tenant.destroy({
//         where: { id: { [Op.in]: created.tenants } },
//         force: true,
//       });
//   } catch (e) {
//     console.error("cleanup problem (delete chk-p-* rows by hand):", e);
//   }
// }

// main()
//   .catch((e) => {
//     console.error("SCRIPT ERROR", e);
//     failures++;
//   })
//   .finally(async () => {
//     await cleanup();
//     await sequelize.close();
//     console.log(
//       failures === 0 ? "\nALL CHECKS PASSED" : `\n${failures} CHECK(S) FAILED`,
//     );
//     process.exit(failures === 0 ? 0 : 1);
//   });

// scripts/check-permissions.ts
//
// Phase 1B+ / 1C self-check: route permissions, per-person grants/denies, the
// "manage only people below you" rule, the Controller role and unlock.
// Runs the REAL services and middleware against a REAL database; it CREATES
// AND DELETES rows named "chk-*", so it refuses to run anywhere but a local DB.
//
//   ALLOW_TEST_DB=yes npx ts-node --transpile-only scripts/check-permissions.ts
import bcrypt from "bcryptjs";
import { Op } from "sequelize";

const host = process.env.DB_HOST || "localhost";
if (
  process.env.ALLOW_TEST_DB !== "yes" ||
  !["localhost", "127.0.0.1"].includes(host)
) {
  console.error(
    "Refusing to run: set ALLOW_TEST_DB=yes and use a LOCAL database (DB_HOST=localhost or 127.0.0.1).",
  );
  process.exit(2);
}

/* eslint-disable @typescript-eslint/no-var-requires */
const Tenant = require("../src/db/models/tenant").default;
const Location = require("../src/db/models/location").default;
const Role = require("../src/db/models/role").default;
const User = require("../src/db/models/user").default;
const UserLocation = require("../src/db/models/userLocation").default;
const LoginLog = require("../src/db/models/loginLog").default;
const RolePermission = require("../src/db/models/rolePermission").default;
const UserPermission = require("../src/db/models/userPermission").default;
const AuditLog = require("../src/db/models/auditLog").default;
const loginLogService = require("../src/services/loginLog.service").default;
const sequelize = require("../src/db/models/sequelize").default;
const userService = require("../src/services/user.service").default;
const permissionsService =
  require("../src/services/permissions.service").default;
const {
  requirePermission,
} = require("../src/middlewares/requirePermission.middleware");
const { isBranchScopedAdmin } = require("../src/constants/roles.registry");
const moneyKeysMigration = require("../src/db/migrations/20261124185337-add-money-permissions");

let failures = 0;
function check(name: string, ok: boolean, detail = "") {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok ? "" : `  ${detail}`}`);
  if (!ok) failures++;
}
async function throwsWith(fn: () => Promise<unknown> | unknown) {
  try {
    await fn();
    return null;
  } catch (e: any) {
    return e;
  }
}
// Runs requirePermission the way Express would; true = request is let through.
async function passes(
  u: { id: string; role: string; tenantId: string | null },
  key: string,
) {
  const req: any = { user: { id: u.id, role: u.role, tenantId: u.tenantId } };
  let nexted = false;
  const err = await throwsWith(() =>
    requirePermission(key)(req, {} as any, () => {
      nexted = true;
    }),
  );
  return { ok: nexted && !err, err };
}

const created = {
  tenants: [] as string[],
  users: [] as string[],
  locations: [] as string[],
};
async function mkTenant(slug: string, isInternal: boolean) {
  const t = await Tenant.create({
    name: slug,
    slug,
    plan: "enterprise",
    billingEmail: `${slug}@example.com`,
    isInternal,
  });
  created.tenants.push(t.id);
  return t;
}
async function mkLoc(tenantId: string, name: string) {
  const l = await Location.create({ tenantId, name, city: "chk" });
  created.locations.push(l.id);
  return l;
}
async function mkUser(
  tenantId: string | null,
  roleName: string,
  username: string,
  locationIds: string[] = [],
) {
  const role = await Role.findOne({ where: { name: roleName } });
  const u = await User.create({
    tenantId,
    roleId: role.id,
    name: username,
    username,
    passwordHash: bcrypt.hashSync("Correct-Horse-1", 4),
  });
  created.users.push(u.id);
  for (const locationId of locationIds)
    await UserLocation.create({ userId: u.id, locationId });
  return u;
}
const ctx = (u: any, role: string, locationIds: string[]) => ({
  tenantId: u.tenantId,
  userId: u.id,
  role,
  locationIds,
});

async function main() {
  const stamp = Date.now().toString(36);
  const T = await mkTenant(`chk-p-client-${stamp}`, false);
  const I = await mkTenant(`chk-p-internal-${stamp}`, true);
  const S = await mkTenant(`chk-p-saved-${stamp}`, false);
  const locA = await mkLoc(T.id, "A");
  const locB = await mkLoc(T.id, "B");
  const locI1 = await mkLoc(I.id, "I1");
  const locI2 = await mkLoc(I.id, "I2");

  const owner = await mkUser(
    T.id,
    "tenant_super_admin",
    `chk-p-owner-${stamp}`,
  );
  const mgrA = await mkUser(T.id, "location_admin", `chk-p-mgrA-${stamp}`, [
    locA.id,
  ]);
  const cashA = await mkUser(T.id, "cashier", `chk-p-cashA-${stamp}`, [
    locA.id,
  ]);
  const cashB = await mkUser(T.id, "cashier", `chk-p-cashB-${stamp}`, [
    locB.id,
  ]);

  console.log("\n--- 1B+: defaults = exactly today's access ---");
  const mgrKeys = [
    "staff.create",
    "staff.view",
    "staff.edit",
    "staff.deactivate",
    "packages.create",
    "packages.edit",
    "packages.deactivate",
    "coupons.create",
    "coupons.edit",
    "inventory.view",
    "inventory.manage_items",
    "inventory.adjust_stock",
    "redemption.manage_prizes",
    "devices.manage",
    "bookings.confirm",
    "bookings.cancel",
    "settings.edit",
    "cards.manage",
    "reports.view",
    "expenses.view",
    "expenses.create",
    "expenses.edit",
    "cash_drawer.view",
    "cash_drawer.manage",
    "eod.view",
  ];
  const missing: string[] = [];
  for (const k of mgrKeys)
    if (
      !(
        await passes({ id: mgrA.id, role: "location_admin", tenantId: T.id }, k)
      ).ok
    )
      missing.push(k);
  check(
    "default Store Manager passes every route key he could use before",
    missing.length === 0,
    missing.join(","),
  );
  const ownerMissing: string[] = [];
  for (const k of mgrKeys)
    if (
      !(
        await passes(
          { id: owner.id, role: "tenant_super_admin", tenantId: T.id },
          k,
        )
      ).ok
    )
      ownerMissing.push(k);
  check(
    "Owner passes every key",
    ownerMissing.length === 0,
    ownerMissing.join(","),
  );
  check(
    "default cashier still gets reports.view (peak-hours)",
    (
      await passes(
        { id: cashA.id, role: "cashier", tenantId: T.id },
        "reports.view",
      )
    ).ok,
  );
  for (const k of [
    "staff.create",
    "cards.manage",
    "cash_drawer.manage",
    "expenses.edit",
  ]) {
    const r = await passes(
      { id: cashA.id, role: "cashier", tenantId: T.id },
      k,
    );
    check(`default cashier denied ${k}`, !r.ok && r.err?.statusCode === 403);
  }

  console.log(
    "\n--- 1B+: migration keeps a tenant's SAVED manager list working ---",
  );
  await RolePermission.bulkCreate([
    { tenantId: S.id, role: "location_admin", permissionKey: "customers.view" },
    { tenantId: S.id, role: "location_admin", permissionKey: "reports.view" },
  ]);
  const qi = sequelize.getQueryInterface();
  await moneyKeysMigration.up(qi);
  await moneyKeysMigration.up(qi); // second run must add nothing
  const savedRows = await RolePermission.findAll({
    where: { tenantId: S.id, role: "location_admin" },
  });
  const savedKeys = savedRows.map((r: any) => r.permissionKey).sort();
  check(
    "migration added the 5 new keys to the saved list (and ran twice safely)",
    savedRows.length === 7 &&
      [
        "cards.manage",
        "cash_drawer.manage",
        "cash_drawer.view",
        "expenses.edit",
        "staff.deactivate",
      ].every((k) => savedKeys.includes(k)),
    savedKeys.join(","),
  );
  check(
    "migration left a tenant with NO saved list alone",
    (await RolePermission.count({ where: { tenantId: T.id } })) === 0,
  );

  console.log("\n--- 1C: who may change permissions at all ---");
  process.env.ENABLE_ROLES = "controller";
  const locI3 = await mkLoc(I.id, "I3");
  const ownerI = await mkUser(
    I.id,
    "tenant_super_admin",
    `chk-p-ownerI-${stamp}`,
  );
  const ctrl1 = await mkUser(I.id, "controller", `chk-p-ctrl1-${stamp}`, [
    locI1.id,
    locI2.id,
  ]);
  const ctrl2 = await mkUser(I.id, "controller", `chk-p-ctrl2-${stamp}`, [
    locI1.id,
  ]);
  const mgrI = await mkUser(I.id, "location_admin", `chk-p-mgrI-${stamp}`, [
    locI1.id,
  ]);
  const cashI1 = await mkUser(I.id, "cashier", `chk-p-cashI1-${stamp}`, [
    locI1.id,
  ]);
  const cashI3 = await mkUser(I.id, "cashier", `chk-p-cashI3-${stamp}`, [
    locI3.id,
  ]);
  const actorOwnerI = ctx(ownerI, "tenant_super_admin", []);
  const actorCtrl1 = ctx(ctrl1, "controller", [locI1.id, locI2.id]);
  const actorMgrI = ctx(mgrI, "location_admin", [locI1.id]);
  const actorOwner = ctx(owner, "tenant_super_admin", []);
  const actorMgrA = ctx(mgrA, "location_admin", [locA.id]);
  const I_ = (u: any, role: string) => ({ id: u.id, role, tenantId: I.id });

  let e = await throwsWith(() =>
    permissionsService.setUserPermissions(actorMgrI, cashI1.id, {
      grants: [],
      denies: ["reports.view"],
    }),
  );
  check(
    "a Store Manager CANNOT change anyone's permissions (asks a Controller)",
    e?.statusCode === 403,
    String(e?.message),
  );
  e = await throwsWith(() =>
    permissionsService.getUserPermissions(actorMgrI, cashI1.id),
  );
  check(
    "...and cannot even open the person-wise screen",
    e?.statusCode === 403,
  );
  e = await throwsWith(() =>
    permissionsService.updateMatrix(
      I.id,
      "cashier",
      ["customers.view"],
      "location_admin",
    ),
  );
  check(
    "a Store Manager cannot change a role's list either",
    e?.statusCode === 403,
  );

  console.log(
    "\n--- 1C: Store Manager - Controller and Super Admin can do anything ---",
  );
  let r = await permissionsService.setUserPermissions(actorCtrl1, mgrI.id, {
    grants: ["branches.edit", "inventory.manage_items"],
    denies: ["reversals.money"],
  });
  check(
    "Controller can give a Store Manager any permission (even a 'main' one)",
    r.effective.includes("branches.edit"),
  );
  check(
    "...and take a main one away (reversals.money)",
    !r.effective.includes("reversals.money") &&
      r.effective.includes("reversals.game"),
  );
  check(
    "...the manager is really blocked on reversals.money",
    !(await passes(I_(mgrI, "location_admin"), "reversals.money")).ok,
  );
  check(
    "...and really allowed on branches.edit",
    (await passes(I_(mgrI, "location_admin"), "branches.edit")).ok,
  );
  r = await permissionsService.setUserPermissions(actorOwnerI, mgrI.id, {
    grants: [],
    denies: ["expenses.create"],
  });
  check(
    "Super Admin can deny one permission for one manager",
    !r.effective.includes("expenses.create") &&
      r.effective.includes("expenses.view"),
  );
  await permissionsService.setUserPermissions(actorCtrl1, mgrI.id, {
    grants: [],
    denies: [],
  });
  check(
    "clearing the override restores the role's access",
    (await passes(I_(mgrI, "location_admin"), "expenses.create")).ok &&
      (await passes(I_(mgrI, "location_admin"), "reversals.money")).ok,
  );

  console.log("\n--- 1C: Cashier is fixed - extra needs the Super Admin ---");
  e = await throwsWith(() =>
    permissionsService.setUserPermissions(actorCtrl1, cashI1.id, {
      grants: ["reversals.money"],
      denies: [],
    }),
  );
  check(
    "Controller cannot give a cashier a money permission",
    e?.statusCode === 403,
    String(e?.message),
  );
  e = await throwsWith(() =>
    permissionsService.setUserPermissions(actorCtrl1, cashI1.id, {
      grants: ["inventory.manage_items"],
      denies: [],
    }),
  );
  check(
    "Controller cannot give a cashier ANY extra permission",
    e?.statusCode === 403,
    String(e?.message),
  );
  r = await permissionsService.setUserPermissions(actorCtrl1, cashI1.id, {
    grants: [],
    denies: ["customers.edit"],
  });
  check(
    "Controller CAN take a permission away from a cashier",
    !r.effective.includes("customers.edit"),
  );
  check(
    "...that cashier is really blocked",
    !(await passes(I_(cashI1, "cashier"), "customers.edit")).ok,
  );
  r = await permissionsService.setUserPermissions(actorCtrl1, cashI1.id, {
    grants: ["customers.edit"],
    denies: [],
  });
  check(
    "...and can put back what the cashier role has by default",
    r.effective.includes("customers.edit"),
  );
  r = await permissionsService.setUserPermissions(actorOwnerI, cashI1.id, {
    grants: ["inventory.manage_items", "reversals.money"],
    denies: [],
  });
  check(
    "Super Admin CAN give a cashier extra (incl. money)",
    r.effective.includes("inventory.manage_items") &&
      r.effective.includes("reversals.money"),
  );
  check(
    "...requirePermission lets that cashier through",
    (await passes(I_(cashI1, "cashier"), "inventory.manage_items")).ok,
  );
  check(
    "...another cashier is unchanged",
    !(await passes(I_(cashI3, "cashier"), "inventory.manage_items")).ok,
  );
  await permissionsService.setUserPermissions(actorOwnerI, cashI1.id, {
    grants: [],
    denies: [],
  });
  check(
    "clearing restores the cashier to the fixed default",
    !(await passes(I_(cashI1, "cashier"), "reversals.money")).ok,
  );

  console.log("\n--- 1C: role-wise list ---");
  const cashierNow = (await permissionsService.getMatrix(I.id))
    .cashier as string[];
  const mgrNow = (await permissionsService.getMatrix(I.id))
    .location_admin as string[];
  await permissionsService.updateMatrix(
    I.id,
    "location_admin",
    mgrNow.filter((k) => k !== "coupons.edit"),
    "controller",
  );
  check(
    "Controller can change the Store Manager role list",
    !(await permissionsService.getMatrix(I.id)).location_admin.includes(
      "coupons.edit",
    ),
  );
  await permissionsService.updateMatrix(
    I.id,
    "location_admin",
    mgrNow,
    "controller",
  );
  e = await throwsWith(() =>
    permissionsService.updateMatrix(
      I.id,
      "cashier",
      [...cashierNow, "inventory.manage_items"],
      "controller",
    ),
  );
  check(
    "Controller cannot ADD anything to the Cashier role",
    e?.statusCode === 403,
    String(e?.message),
  );
  await permissionsService.updateMatrix(
    I.id,
    "cashier",
    cashierNow.filter((k) => k !== "customers.edit"),
    "controller",
  );
  check(
    "Controller CAN remove something from the Cashier role",
    !(await permissionsService.getMatrix(I.id)).cashier.includes(
      "customers.edit",
    ),
  );
  await permissionsService.updateMatrix(
    I.id,
    "cashier",
    cashierNow,
    "controller",
  );
  check(
    "...and put it back",
    (await permissionsService.getMatrix(I.id)).cashier.includes(
      "customers.edit",
    ),
  );
  await permissionsService.updateMatrix(
    I.id,
    "cashier",
    [...cashierNow, "cards.reset"],
    "tenant_super_admin",
  );
  check(
    "Super Admin can add anything to the Cashier role",
    (await permissionsService.getMatrix(I.id)).cashier.includes("cards.reset"),
  );
  await permissionsService.updateMatrix(
    I.id,
    "cashier",
    cashierNow,
    "tenant_super_admin",
  );
  check(
    "role list restored for the next checks",
    !(await permissionsService.getMatrix(I.id)).cashier.includes("cards.reset"),
  );

  console.log("\n--- 1C: rules about WHOSE permissions ---");
  e = await throwsWith(() =>
    permissionsService.setUserPermissions(actorCtrl1, ctrl1.id, {
      grants: [],
      denies: ["reports.view"],
    }),
  );
  check("nobody can edit their OWN permissions", e?.statusCode === 403);
  e = await throwsWith(() =>
    permissionsService.setUserPermissions(actorCtrl1, ctrl2.id, {
      grants: [],
      denies: ["reports.view"],
    }),
  );
  check(
    "a Controller cannot edit another Controller (same level)",
    e?.statusCode === 403,
  );
  e = await throwsWith(() =>
    permissionsService.setUserPermissions(actorCtrl1, cashI3.id, {
      grants: [],
      denies: [],
    }),
  );
  check(
    "a Controller cannot edit someone in a store that is not theirs",
    e?.statusCode === 403,
  );
  e = await throwsWith(() =>
    permissionsService.setUserPermissions(actorCtrl1, ownerI.id, {
      grants: [],
      denies: [],
    }),
  );
  check("a Controller cannot touch the Super Admin", e?.statusCode === 403);
  e = await throwsWith(() =>
    permissionsService.setUserPermissions(actorOwnerI, ownerI.id, {
      grants: [],
      denies: [],
    }),
  );
  check("the Super Admin cannot edit their own either", e?.statusCode === 403);
  e = await throwsWith(() =>
    permissionsService.setUserPermissions(actorOwnerI, cashI1.id, {
      grants: ["reports.view"],
      denies: ["reports.view"],
    }),
  );
  check("same permission granted AND denied -> 400", e?.statusCode === 400);
  e = await throwsWith(() =>
    permissionsService.setUserPermissions(actorOwnerI, cashI1.id, {
      grants: ["not.a.real.key"],
      denies: [],
    }),
  );
  check("unknown permission key -> 400", e?.statusCode === 400);

  console.log("\n--- client company (no Controller): only the Super Admin ---");
  await permissionsService.setUserPermissions(actorOwner, cashA.id, {
    grants: ["inventory.manage_items"],
    denies: [],
  });
  check(
    "client Super Admin can set a cashier's permission",
    (
      await passes(
        { id: cashA.id, role: "cashier", tenantId: T.id },
        "inventory.manage_items",
      )
    ).ok,
  );
  e = await throwsWith(() =>
    permissionsService.setUserPermissions(actorMgrA, cashA.id, {
      grants: [],
      denies: [],
    }),
  );
  check("client Store Manager cannot", e?.statusCode === 403);

  console.log("\n--- 1C: user rules for the original roles are unchanged ---");
  const newUser = (role: string, locationIds: string[], n: string) => ({
    name: "Chk User",
    username: `chk-p-${n}-${stamp}`,
    password: "Correct-Horse-1",
    role,
    locationIds,
  });
  e = await throwsWith(() =>
    userService.createUser(
      actorMgrA,
      newUser("location_admin", [locA.id], "m1"),
    ),
  );
  check(
    "manager creating a manager: refused, same message as before",
    e?.statusCode === 403 &&
      e.message === "Location admins can only create cashiers",
    String(e?.message),
  );
  e = await throwsWith(() =>
    userService.createUser(actorMgrA, newUser("cashier", [locB.id], "c1")),
  );
  check(
    "manager creating a cashier in ANOTHER branch: refused",
    e?.statusCode === 403,
  );
  const okCash = await throwsWith(() =>
    userService.createUser(actorMgrA, newUser("cashier", [locA.id], "c2")),
  );
  check("manager creating a cashier in own branch: allowed", okCash === null);
  e = await throwsWith(() =>
    userService.createUser(actorMgrA, newUser("controller", [locA.id], "k1")),
  );
  check(
    "manager creating a controller: refused",
    e?.statusCode === 400 || e?.statusCode === 403,
  );

  console.log("\n--- 1C: Controller role ---");
  e = await throwsWith(() =>
    userService.createUser(actorOwner, newUser("controller", [locA.id], "k2")),
  );
  check(
    "controller cannot be created while the role is OFF",
    e?.statusCode === 400,
    String(e?.message),
  );
  process.env.ENABLE_ROLES = "controller";
  e = await throwsWith(() =>
    userService.createUser(actorOwner, newUser("controller", [locA.id], "k3")),
  );
  check(
    "...and not in a CLIENT company even when switched on",
    e?.statusCode === 400,
    String(e?.message),
  );

  const made = await userService.createUser(
    actorOwnerI,
    newUser("controller", [locI1.id, locI2.id], "k4"),
  );
  created.users.push(made.id);
  check(
    "owner of the INTERNAL company can create a controller (switched on)",
    made.role === "controller",
  );

  const ctrl = { id: made.id, role: "controller", tenantId: I.id };
  const actorCtrl = ctx({ id: made.id, tenantId: I.id }, "controller", [
    locI1.id,
    locI2.id,
  ]);
  const mgrKeysCtrl: string[] = [];
  for (const k of mgrKeys) if (!(await passes(ctrl, k)).ok) mgrKeysCtrl.push(k);
  check(
    "controller has the Store Manager permissions",
    mgrKeysCtrl.length === 0,
    mgrKeysCtrl.join(","),
  );
  check(
    "controller counts as branch-limited, not as an owner",
    isBranchScopedAdmin("controller") &&
      isBranchScopedAdmin("location_admin") &&
      isBranchScopedAdmin("auditor") &&
      !isBranchScopedAdmin("tenant_super_admin") &&
      !isBranchScopedAdmin("cashier"),
  );

  e = await throwsWith(() =>
    userService.createUser(actorCtrl, newUser("controller", [locI1.id], "k5")),
  );
  check(
    "controller cannot create another controller",
    e?.statusCode === 403,
    String(e?.message),
  );
  const m2 = await throwsWith(() =>
    userService.createUser(
      actorCtrl,
      newUser("location_admin", [locI1.id], "m2"),
    ),
  );
  check(
    "controller CAN create a Store Manager in its own stores",
    m2 === null,
    String(m2?.message),
  );
  const m3 = await throwsWith(() =>
    userService.createUser(actorCtrl, newUser("cashier", [locI2.id], "c3")),
  );
  check(
    "controller CAN create a cashier in its own stores",
    m3 === null,
    String(m3?.message),
  );
  e = await throwsWith(() =>
    userService.createUser(actorCtrl, newUser("cashier", [locA.id], "c4")),
  );
  check(
    "controller cannot assign a store that is not its own",
    e?.statusCode === 403 || e?.statusCode === 400,
    String(e?.message),
  );
  delete process.env.ENABLE_ROLES;

  console.log("\n--- read-only role (Auditor) ---");
  const aud = await permissionsService.getMyPermissions(T.id, "auditor");
  check(
    "auditor only gets view permissions",
    aud.permissions.length > 0 &&
      aud.permissions.every((k: string) => k.endsWith(".view")),
    aud.permissions.join(","),
  );

  console.log("\n--- 1C: unlock ---");
  await User.update(
    { failedLoginCount: 0, lockedUntil: new Date(Date.now() + 10 * 60_000) },
    { where: { id: cashA.id } },
  );
  e = await throwsWith(() => userService.unlockUser(actorMgrA, cashB.id));
  check(
    "manager cannot unlock a cashier of another branch",
    e?.statusCode === 403,
  );
  await userService.unlockUser(actorMgrA, cashA.id);
  const after = await User.findByPk(cashA.id);
  check(
    "manager unlocks a locked cashier in own branch",
    after.lockedUntil === null && after.failedLoginCount === 0,
  );
  e = await throwsWith(() => userService.unlockUser(actorMgrA, mgrA.id));
  check(
    "nobody can 'unlock' themselves through this route",
    e?.statusCode === 403,
  );

  console.log("\n--- audit trail + security view ---");
  await permissionsService.updateMatrix(
    T.id,
    "cashier",
    ["customers.view"],
    "tenant_super_admin",
    owner.id,
  );
  const matrixRows = await AuditLog.findAll({
    where: {
      tenantId: T.id,
      action: "permission_change",
      entityType: "role_permissions",
    },
  });
  check(
    "role permission change is written to the audit log",
    matrixRows.length >= 1 &&
      matrixRows.some(
        (r: any) => r.actorId === owner.id && Array.isArray(r.meta?.removed),
      ),
  );
  await permissionsService.setUserPermissions(actorOwner, cashA.id, {
    grants: [],
    denies: [],
  });
  const personWhere = {
    tenantId: T.id,
    action: "permission_change",
    entityType: "user_permissions",
    entityId: cashA.id,
  };
  const before = await AuditLog.count({ where: personWhere });
  await permissionsService.setUserPermissions(actorOwner, cashA.id, {
    grants: [],
    denies: ["customers.view"],
  });
  const personRows = await AuditLog.findAll({
    where: personWhere,
    order: [["createdAt", "DESC"]],
  });
  check(
    "personal permission change is audited with who/what",
    personRows.length === before + 1 &&
      personRows.some(
        (r: any) =>
          r.actorId === owner.id && r.meta?.denies?.includes("customers.view"),
      ),
  );
  await permissionsService.setUserPermissions(actorOwner, cashA.id, {
    grants: [],
    denies: ["customers.view"],
  });
  check(
    "saving identical permissions writes no duplicate audit row",
    (await AuditLog.count({ where: personWhere })) === before + 1,
  );
  await permissionsService.setUserPermissions(actorOwner, cashA.id, {
    grants: [],
    denies: [],
  });
  await userService.deactivateUser(actorOwner, cashA.id);
  await userService.reactivateUser(actorOwner, cashA.id);
  await userService.unlockUser(actorOwner, cashA.id);
  const userRows = await AuditLog.findAll({
    where: { tenantId: T.id, entityType: "user", entityId: cashA.id },
  });
  check(
    "deactivate / reactivate / unlock are audited",
    ["deactivated", "reactivated", "unlocked"].every((c) =>
      userRows.some((r: any) => r.meta?.change === c),
    ),
  );

  await LoginLog.create({
    userId: cashA.id,
    tenantId: T.id,
    roleName: "cashier",
    action: "login_failed",
    reason: "bad_password",
    ipAddress: "10.0.0.1",
    userAgent: "chk",
  });
  const ownerCtx = {
    id: owner.id,
    tenantId: T.id,
    role: "tenant_super_admin",
    scopeLevel: "tenant",
    locationIds: [],
  };
  const mgrCtx = {
    id: mgrA.id,
    tenantId: T.id,
    role: "location_admin",
    scopeLevel: "location",
    locationIds: [locA.id],
  };
  const sec = await loginLogService.list(ownerCtx, { view: "security" });
  check(
    "Super Admin sees failed sign-ins in the security view",
    sec.logs.length >= 1 &&
      sec.logs.every((l: any) => l.action === "login_failed"),
  );
  const act = await loginLogService.list(ownerCtx, {});
  check(
    "failed sign-ins stay out of the normal activity list",
    act.logs.every((l: any) => l.action !== "login_failed"),
  );
  e = await throwsWith(() =>
    loginLogService.list(mgrCtx, { view: "security" }),
  );
  check(
    "a branch manager cannot open the security view",
    e?.statusCode === 403,
  );

  console.log("\n--- purge records stay out of the way ---");
  const auditSvc = require("../src/services/auditLog.service").default;
  await AuditLog.create({
    tenantId: T.id,
    actorId: owner.id,
    actorRole: "tenant_super_admin",
    action: "delete",
    entityType: "party",
    entityId: "chk-purge",
    summary: "chk purge",
    meta: { event: "test_party_purged" },
  });
  await AuditLog.create({
    tenantId: T.id,
    actorId: owner.id,
    actorRole: "tenant_super_admin",
    action: "update",
    entityType: "party",
    entityId: "chk-plain",
    summary: "chk plain",
    meta: { event: "party_settled" },
  });
  await AuditLog.create({
    tenantId: T.id,
    actorId: owner.id,
    actorRole: "tenant_super_admin",
    action: "update",
    entityType: "party",
    entityId: "chk-nometa",
    summary: "chk nometa",
    meta: null,
  });
  const ownerAudit = {
    tenantId: T.id,
    userId: owner.id,
    role: "tenant_super_admin",
    locationIds: [],
  };
  const mgrAudit = {
    tenantId: T.id,
    userId: mgrA.id,
    role: "location_admin",
    locationIds: [locA.id],
  };
  const listDefault = await auditSvc.listLogs(ownerAudit, { pageSize: 200 });
  const idsDefault = listDefault.entries.map((x: any) => x.entityId);
  check(
    "purge records are hidden by default",
    !idsDefault.includes("chk-purge"),
  );
  check(
    "normal and meta-less records still show",
    idsDefault.includes("chk-plain") && idsDefault.includes("chk-nometa"),
  );
  const listPurges = await auditSvc.listLogs(ownerAudit, {
    purges: "only",
    pageSize: 200,
  });
  check(
    "Super Admin can ask for purge records only",
    listPurges.entries.length >= 1 &&
      listPurges.entries.every(
        (x: any) => x.meta?.event === "test_party_purged",
      ),
  );
  const listMgr = await auditSvc.listLogs(mgrAudit, {
    purges: "only",
    pageSize: 200,
  });
  check(
    "a manager asking for purges still never sees them",
    !listMgr.entries.some((x: any) => x.meta?.event === "test_party_purged"),
  );

  console.log("\n--- cleanup rules ---");
  e = await throwsWith(() => userService.deleteUser(actorOwner, cashA.id));
  check(
    "a person with sign-in history cannot be hard-deleted (clear message, not a 500)",
    e?.statusCode === 400 && /deactivate/i.test(e?.message ?? ""),
  );
  const cashGone = await mkUser(T.id, "cashier", `chk-p-gone-${stamp}`, [
    locA.id,
  ]);
  await UserPermission.create({
    tenantId: T.id,
    userId: cashGone.id,
    permissionKey: "customers.view",
    effect: "deny",
  });
  await userService.deleteUser(actorOwner, cashGone.id);
  check(
    "deleting a person also removes their overrides",
    (await UserPermission.count({ where: { userId: cashGone.id } })) === 0,
  );
  check(
    "removal is audited",
    (await AuditLog.count({
      where: {
        tenantId: T.id,
        action: "delete",
        entityType: "user",
        entityId: cashGone.id,
      },
    })) === 1,
  );
}

async function cleanup() {
  try {
    await new Promise((r) => setTimeout(r, 600));
    const users = await User.findAll({
      where: { tenantId: { [Op.in]: created.tenants } },
      attributes: ["id"],
      paranoid: false,
    });
    const ids = Array.from(
      new Set([...created.users, ...users.map((u: any) => u.id)]),
    );
    if (ids.length) {
      await UserPermission.destroy({ where: { userId: { [Op.in]: ids } } });
      await AuditLog.destroy({ where: { actorId: { [Op.in]: ids } } });
      await LoginLog.destroy({ where: { userId: { [Op.in]: ids } } });
      await UserLocation.destroy({ where: { userId: { [Op.in]: ids } } });
      await User.destroy({ where: { id: { [Op.in]: ids } }, force: true });
    }
    if (created.tenants.length)
      await AuditLog.destroy({
        where: { tenantId: { [Op.in]: created.tenants } },
      });
    if (created.tenants.length)
      await RolePermission.destroy({
        where: { tenantId: { [Op.in]: created.tenants } },
      });
    const locs = await Location.findAll({
      where: { tenantId: { [Op.in]: created.tenants } },
      attributes: ["id"],
      paranoid: false,
    });
    const lids = Array.from(
      new Set([...created.locations, ...locs.map((l: any) => l.id)]),
    );
    if (lids.length)
      await Location.destroy({ where: { id: { [Op.in]: lids } }, force: true });
    if (created.tenants.length)
      await Tenant.destroy({
        where: { id: { [Op.in]: created.tenants } },
        force: true,
      });
  } catch (e) {
    console.error("cleanup problem (delete chk-p-* rows by hand):", e);
  }
}

main()
  .catch((e) => {
    console.error("SCRIPT ERROR", e);
    failures++;
  })
  .finally(async () => {
    await cleanup();
    await sequelize.close();
    console.log(
      failures === 0 ? "\nALL CHECKS PASSED" : `\n${failures} CHECK(S) FAILED`,
    );
    process.exit(failures === 0 ? 0 : 1);
  });
