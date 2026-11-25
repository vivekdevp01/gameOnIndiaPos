// scripts/check-branch-theme.ts
//
// Branch theme colour self-check. Runs the REAL service against a REAL
// database and prints PASS / FAIL per rule. It CREATES AND DELETES rows
// (tenants named "chk-*"), so it refuses to run anywhere except a local DB.
//
// Run (local MySQL with the theme_color migration applied):
//   ALLOW_TEST_DB=yes npx ts-node --transpile-only scripts/check-branch-theme.ts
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
const locationService = require("../src/services/location.service").default;
const { updateThemeColorSchema } = require("../src/dto/location.dto");
const { authorize } = require("../src/middlewares/authorize.middleware");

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
function routeAllows(role: string) {
  const req: any = { user: { role }, method: "PATCH" };
  try {
    authorize("tenant_super_admin", "location_admin")(req, {} as any, () => {});
    return true;
  } catch {
    return false;
  }
}

const created = {
  tenants: [] as string[],
  users: [] as string[],
  locations: [] as string[],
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
  for (const locationId of locationIds) {
    await UserLocation.create({ userId: u.id, locationId });
  }
  return u;
}

async function main() {
  const stamp = Date.now().toString(36);
  const tA = await mkTenant(`chk-theme-a-${stamp}`);
  const tB = await mkTenant(`chk-theme-b-${stamp}`);
  const locA1 = await mkLoc(tA.id, "chk A1");
  const locA2 = await mkLoc(tA.id, "chk A2");
  const locB1 = await mkLoc(tB.id, "chk B1");
  const mgrA1 = await mkUser(tA.id, "location_admin", `chk-m-${stamp}`, [
    locA1.id,
  ]);
  const ownerA = await mkUser(tA.id, "tenant_super_admin", `chk-o-${stamp}`);

  const actorOf = (u: any, role: string, locs: string[]) => ({
    tenantId: tA.id,
    userId: u.id,
    role,
    locationIds: locs,
  });
  const mgr = actorOf(mgrA1, "location_admin", [locA1.id]);
  const owner = actorOf(ownerA, "tenant_super_admin", []);
  const auditCount = async (locationId: string) =>
    AuditLog.count({ where: { tenantId: tA.id, locationId } });

  console.log("\n--- route access ---");
  check("super admin may use the route", routeAllows("tenant_super_admin"));
  check("store manager may use the route", routeAllows("location_admin"));
  check("cashier may NOT use the route", !routeAllows("cashier"));

  console.log("\n--- input validation ---");
  const bad = ["red", "#12345", "#GGGGGG", "3E63FF", "#3E63FF00", "", 123];
  for (const v of bad) {
    check(
      `rejects ${JSON.stringify(v)}`,
      !updateThemeColorSchema.safeParse({ themeColor: v }).success,
    );
  }
  check(
    "accepts #0f766e",
    updateThemeColorSchema.safeParse({ themeColor: "#0f766e" }).success,
  );
  check(
    "accepts null (reset)",
    updateThemeColorSchema.safeParse({ themeColor: null }).success,
  );
  check("rejects missing field", !updateThemeColorSchema.safeParse({}).success);

  console.log("\n--- store manager: own branch ---");
  check("new branch starts with no colour", locA1.themeColor == null);
  const set1 = await locationService.updateThemeColor(mgr, locA1.id, "#0f766e");
  check("manager sets own branch colour", set1.themeColor === "#0F766E");
  const reread = await locationService.getLocationById(tA.id, locA1.id);
  check("colour is stored upper-case", reread.themeColor === "#0F766E");
  await new Promise((r) => setTimeout(r, 300));
  check("an audit row was written", (await auditCount(locA1.id)) === 1);
  const row = await AuditLog.findOne({
    where: { tenantId: tA.id, locationId: locA1.id },
  });
  const meta = row?.meta || {};
  check(
    "audit meta has event, before, after",
    meta.event === "branch_theme_color" &&
      meta.before === null &&
      meta.after === "#0F766E",
    JSON.stringify(meta),
  );
  check("audit actor is the manager", row?.actorId === mgrA1.id);

  const same = await locationService.updateThemeColor(mgr, locA1.id, "#0F766E");
  await new Promise((r) => setTimeout(r, 300));
  check("same colour again changes nothing", same.themeColor === "#0F766E");
  check(
    "same colour again writes no extra audit row",
    (await auditCount(locA1.id)) === 1,
  );

  console.log("\n--- store manager: other branch ---");
  const other = await throwsWith(() =>
    locationService.updateThemeColor(mgr, locA2.id, "#B91C1C"),
  );
  check(
    "manager cannot colour another branch (403)",
    other?.statusCode === 403,
  );
  const untouched = await locationService.getLocationById(tA.id, locA2.id);
  check("other branch stays unchanged", untouched.themeColor == null);

  console.log("\n--- super admin ---");
  const ownerSet = await locationService.updateThemeColor(
    owner,
    locA2.id,
    "#4338CA",
  );
  check("super admin colours any branch", ownerSet.themeColor === "#4338CA");
  const ownerOverrides = await locationService.updateThemeColor(
    owner,
    locA1.id,
    "#B45309",
  );
  check(
    "super admin overrides a manager's choice",
    ownerOverrides.themeColor === "#B45309",
  );
  await new Promise((r) => setTimeout(r, 300));
  check("each change is audited", (await auditCount(locA1.id)) === 2);

  console.log("\n--- cross-tenant ---");
  const foreign = await throwsWith(() =>
    locationService.updateThemeColor(owner, locB1.id, "#B91C1C"),
  );
  check(
    "owner of tenant A cannot colour a tenant B branch",
    foreign?.statusCode === 404 || foreign?.statusCode === 403,
    JSON.stringify(foreign?.statusCode),
  );
  const bUntouched = await Location.findByPk(locB1.id);
  check("tenant B branch stays unchanged", bUntouched.themeColor == null);

  console.log("\n--- reset ---");
  const reset = await locationService.updateThemeColor(mgr, locA1.id, null);
  check("manager can reset to the business colour", reset.themeColor == null);
  await new Promise((r) => setTimeout(r, 300));
  const last = await AuditLog.findOne({
    where: { tenantId: tA.id, locationId: locA1.id },
    order: [["createdAt", "DESC"]],
  });
  check(
    "reset is audited with after = null",
    last?.meta?.event === "branch_theme_color" && last?.meta?.after === null,
    JSON.stringify(last?.meta),
  );
}

async function cleanup() {
  try {
    await new Promise((r) => setTimeout(r, 600));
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
    console.error("cleanup problem (delete chk-theme-* rows by hand):", e);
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
