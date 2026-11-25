// scripts/check-package-color.ts
//
// Package colour self-check. Runs the REAL service against a REAL
// database and prints PASS / FAIL per rule. It CREATES AND DELETES rows
// (tenants named "chk-*"), so it refuses to run anywhere except a local DB.
//
// Run (local MySQL with the packages.color migration applied):
//   ALLOW_TEST_DB=yes npx ts-node --transpile-only scripts/check-package-color.ts
//
// Never point it at production. DB_HOST must be localhost / 127.0.0.1.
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
const AuditLog = require("../src/db/models/auditLog").default;
const sequelize = require("../src/db/models/sequelize").default;
const packageService = require("../src/services/package.service").default;
const {
  createPackageSchema,
  updatePackageSchema,
} = require("../src/dto/package.dto");
const Package = require("../src/db/models/package").default;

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
const created = {
  tenants: [] as string[],
  users: [] as string[],
  locations: [] as string[],
  packages: [] as string[],
};

async function mkTenant(slug: string) {
  const t = await Tenant.create({
    name: slug,
    slug,
    plan: "enterprise",
    billingEmail: `${slug}@example.com`,
    isInternal: false,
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
  tenantId: string,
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

async function main() {
  const stamp = Date.now().toString(36);
  const t = await mkTenant(`chk-pkgcol-${stamp}`);
  const loc = await mkLoc(t.id, "chk P1");
  const other = await mkLoc(t.id, "chk P2");
  const mgrU = await mkUser(t.id, "location_admin", `chk-pm-${stamp}`, [
    loc.id,
  ]);
  const mgr = {
    tenantId: t.id,
    userId: mgrU.id,
    role: "location_admin",
    locationIds: [loc.id],
  };

  const base = {
    name: "chk pkg",
    type: "recharge_bonus",
    basePrice: 500,
    bonusValue: 50,
    locationId: loc.id,
  };

  console.log("\n--- input validation ---");
  for (const v of [
    "red",
    "#12345",
    "#GGGGGG",
    "3E63FF",
    "#3E63FF00",
    "",
    123,
  ]) {
    check(
      `create rejects ${JSON.stringify(v)}`,
      !createPackageSchema.safeParse({ ...base, color: v }).success,
    );
  }
  check(
    "create accepts #0f766e",
    createPackageSchema.safeParse({ ...base, color: "#0f766e" }).success,
  );
  check(
    "create accepts null",
    createPackageSchema.safeParse({ ...base, color: null }).success,
  );
  check(
    "create accepts no colour at all (old clients)",
    createPackageSchema.safeParse(base).success,
  );
  check(
    "update accepts only a colour",
    updatePackageSchema.safeParse({ color: "#BE185D" }).success,
  );
  check(
    "update rejects bad colour",
    !updatePackageSchema.safeParse({ color: "pink" }).success,
  );

  console.log("\n--- create / update / list ---");
  const p1 = await packageService.createPackage(mgr, {
    ...base,
    color: "#0f766e",
  });
  created.packages.push(p1.id);
  check(
    "create returns the colour upper-cased",
    p1.color === "#0F766E",
    JSON.stringify(p1.color),
  );
  const row1 = await Package.findByPk(p1.id);
  check("colour is stored upper-case", row1.color === "#0F766E");

  const p2 = await packageService.createPackage(mgr, {
    ...base,
    name: "chk pkg 2",
  });
  created.packages.push(p2.id);
  check(
    "package without a colour stays null",
    p2.color === null,
    JSON.stringify(p2.color),
  );

  const u1 = await packageService.updatePackage(mgr, p2.id, {
    color: "#be185d",
  });
  check(
    "update sets the colour",
    u1.color === "#BE185D",
    JSON.stringify(u1.color),
  );
  const u2 = await packageService.updatePackage(mgr, p2.id, {
    name: "chk renamed",
  });
  check(
    "update without colour leaves it alone",
    u2.color === "#BE185D",
    JSON.stringify(u2.color),
  );
  const u3 = await packageService.updatePackage(mgr, p2.id, { color: null });
  check(
    "update with null clears it",
    u3.color === null,
    JSON.stringify(u3.color),
  );

  const list = await packageService.listPackages(mgr, { activeOnly: false });
  const listed = list.find((p: any) => p.id === p1.id);
  check(
    "list returns the colour",
    listed?.color === "#0F766E",
    JSON.stringify(listed?.color),
  );

  console.log("\n--- permissions unchanged ---");
  const err = await throwsWith(() =>
    packageService.createPackage(mgr, {
      ...base,
      locationId: other.id,
      color: "#0F766E",
    }),
  );
  check("manager still cannot create for another branch", !!err);
}

async function cleanup() {
  try {
    await new Promise((r) => setTimeout(r, 600));
    if (created.packages.length)
      await Package.destroy({
        where: { id: { [Op.in]: created.packages } },
        force: true,
      });
    if (created.tenants.length)
      await AuditLog.destroy({
        where: { tenantId: { [Op.in]: created.tenants } },
      });
    if (created.users.length) {
      await UserLocation.destroy({
        where: { userId: { [Op.in]: created.users } },
      });
      await User.destroy({ where: { id: { [Op.in]: created.users } } });
    }
    if (created.locations.length)
      await Location.destroy({ where: { id: { [Op.in]: created.locations } } });
    if (created.tenants.length)
      await Tenant.destroy({ where: { id: { [Op.in]: created.tenants } } });
  } catch (e) {
    console.error("cleanup problem (delete chk-pkgcol-* rows by hand):", e);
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
