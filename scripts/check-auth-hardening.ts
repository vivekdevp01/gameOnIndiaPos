// scripts/check-auth-hardening.ts
//
// Phase 1A + 1B self-check. Runs the REAL services/middleware against a REAL
// database and prints PASS / FAIL per rule. It CREATES AND DELETES rows
// (tenants named "chk-*"), so it refuses to run anywhere except a local DB.
//
// Run (local MySQL restored from a backup, or an empty migrated DB):
//   ALLOW_TEST_DB=yes npx ts-node --transpile-only scripts/check-auth-hardening.ts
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
const LoginLog = require("../src/db/models/loginLog").default;
const AuditLog = require("../src/db/models/auditLog").default;
const sequelize = require("../src/db/models/sequelize").default;
const authService = require("../src/services/auth.service").default;
const userService = require("../src/services/user.service").default;
const loginLogService = require("../src/services/loginLog.service").default;
const { authenticate } = require("../src/middlewares/authenticate.middleware");
const { authorize } = require("../src/middlewares/authorize.middleware");
const {
  roleCanUseRoute,
  canManageRole,
  isRoleAvailableForTenant,
} = require("../src/constants/roles.registry");
const { verifyAuthToken } = require("../src/utils/jwt");
const { invalidateUserAuthCache } = require("../src/utils/userAuthCache");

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

function fakeReq(token: string, method = "GET", url = "/api/v1/customers") {
  return {
    header: (n: string) =>
      n.toLowerCase() === "authorization" ? `Bearer ${token}` : undefined,
    originalUrl: url,
    method,
    user: undefined as any,
  } as any;
}
async function runAuthenticate(token: string) {
  const req = fakeReq(token);
  const err = await throwsWith(() => authenticate(req, {} as any, () => {}));
  return { err, req };
}
function runAuthorize(role: string, allowed: string[], method = "GET") {
  const req: any = { user: { role }, method };
  try {
    authorize(...allowed)(req, {} as any, () => {});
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
async function mkUser(
  tenantId: string | null,
  roleName: string,
  username: string,
  password: string,
  locationIds: string[] = [],
  extra: Record<string, unknown> = {},
) {
  const role = await Role.findOne({ where: { name: roleName } });
  const u = await User.create({
    tenantId,
    roleId: role.id,
    name: username,
    username,
    passwordHash: bcrypt.hashSync(password, 4),
    ...extra,
  });
  created.users.push(u.id);
  for (const locationId of locationIds) {
    await UserLocation.create({ userId: u.id, locationId });
  }
  return u;
}

async function main() {
  const stamp = Date.now().toString(36);
  const clientT = await mkTenant(`chk-client-${stamp}`, false);
  const internalT = await mkTenant(`chk-internal-${stamp}`, true);
  const loc = await Location.create({
    tenantId: clientT.id,
    name: "chk store",
    city: "chk",
  });
  created.locations.push(loc.id);

  const PW = "Correct-Horse-1";
  const mgr = await mkUser(
    clientT.id,
    "location_admin",
    `chk-mgr-${stamp}`,
    PW,
    [loc.id],
  );
  const cashier = await mkUser(clientT.id, "cashier", `chk-cash-${stamp}`, PW, [
    loc.id,
  ]);
  const kiosk = await mkUser(
    clientT.id,
    "cashier",
    `chk-kiosk-${stamp}`,
    PW,
    [loc.id],
    { kioskLocked: true },
  );
  const owner = await mkUser(
    clientT.id,
    "tenant_super_admin",
    `chk-owner-${stamp}`,
    PW,
  );

  console.log("\n--- 1A: login lockout ---");
  const bad = async (u: string) =>
    throwsWith(() => authService.login(u, "nope", "1.2.3.4", "check"));
  const unknown = await bad(`no-such-user-${stamp}`);
  check(
    "unknown username -> 401 generic",
    unknown?.statusCode === 401 &&
      unknown.message === "Invalid Login ID or password",
  );
  for (let i = 1; i <= 4; i++) {
    const e = await bad(cashier.username);
    check(`wrong password #${i} -> 401`, e?.statusCode === 401);
  }
  const fifth = await bad(cashier.username);
  check(
    "wrong password #5 -> still 401 (lock starts after it)",
    fifth?.statusCode === 401,
  );
  const locked = await bad(cashier.username);
  check(
    "6th attempt -> 429 locked",
    locked?.statusCode === 429,
    JSON.stringify(locked),
  );
  const lockedRight = await throwsWith(() =>
    authService.login(cashier.username, PW, "1.2.3.4", "check"),
  );
  check(
    "CORRECT password while locked -> still 429",
    lockedRight?.statusCode === 429,
  );

  await User.update(
    { lockedUntil: new Date(Date.now() - 1000) },
    { where: { id: cashier.id } },
  );
  const okAfter = await authService.login(
    cashier.username,
    PW,
    "1.2.3.4",
    "check",
  );
  check("after lock expires, correct password logs in", !!okAfter.token);
  const row = await User.findByPk(cashier.id);
  check(
    "successful login resets counter and lock",
    row.failedLoginCount === 0 && row.lockedUntil === null,
  );

  const failedRows = await LoginLog.count({
    where: { userId: cashier.id, action: "login_failed" },
  });
  check(
    "failed attempts are logged as login_failed",
    failedRows >= 5,
    `rows=${failedRows}`,
  );
  const list = await loginLogService.list(
    {
      id: owner.id,
      tenantId: clientT.id,
      role: "tenant_super_admin",
      scopeLevel: "tenant",
      locationIds: [],
    },
    {},
  );
  check(
    "Login Activity list hides login_failed rows",
    list.logs.every((l: any) => l.action !== "login_failed"),
  );

  console.log("\n--- 1A: authenticate (isActive + token_version) ---");
  const loginMgr = await authService.login(mgr.username, PW, null, null);
  const mgrToken = loginMgr.token;
  check("token carries tv claim", verifyAuthToken(mgrToken).tv === 0);
  const a1 = await runAuthenticate(mgrToken);
  check(
    "valid token passes",
    !a1.err && a1.req.user?.id === mgr.id,
    String(a1.err?.message),
  );

  const legacyToken = require("jsonwebtoken").sign(
    {
      sub: mgr.id,
      tenantId: clientT.id,
      role: "location_admin",
      scopeLevel: "location",
      locationIds: [loc.id],
    },
    process.env.JWT_SECRET as string,
    { expiresIn: "1h" },
  );
  const aLegacy = await runAuthenticate(legacyToken);
  check(
    "token issued BEFORE this change (no tv) still works for tv=0 user",
    !aLegacy.err,
    String(aLegacy.err?.message),
  );

  await userService.deactivateUser(
    {
      tenantId: clientT.id,
      userId: owner.id,
      role: "tenant_super_admin",
      locationIds: [],
    },
    mgr.id,
  );
  const a2 = await runAuthenticate(mgrToken);
  check(
    "deactivated user's EXISTING token is rejected immediately",
    a2.err?.statusCode === 401,
    String(a2.err?.message),
  );
  const relogin = await throwsWith(() =>
    authService.login(mgr.username, PW, null, null),
  );
  check("deactivated user cannot log in", relogin?.statusCode === 401);

  await userService.reactivateUser(
    {
      tenantId: clientT.id,
      userId: owner.id,
      role: "tenant_super_admin",
      locationIds: [],
    },
    mgr.id,
  );
  const a3 = await runAuthenticate(mgrToken);
  check(
    "old token stays dead after reactivation (version moved on)",
    a3.err?.statusCode === 401,
  );
  const mgrToken2 = (await authService.login(mgr.username, PW, null, null))
    .token;
  check(
    "fresh login works and carries the new tv",
    verifyAuthToken(mgrToken2).tv === 1 &&
      !(await runAuthenticate(mgrToken2)).err,
  );

  const cashTokBefore = (
    await authService.login(cashier.username, PW, null, null)
  ).token;
  check(
    "cashier token works before the reset",
    !(await runAuthenticate(cashTokBefore)).err,
  );
  await userService.updateUser(
    {
      tenantId: clientT.id,
      userId: owner.id,
      role: "tenant_super_admin",
      locationIds: [],
    },
    cashier.id,
    { password: "Brand-New-Pw-9" },
  );
  check(
    "owner resetting a password logs the person out everywhere",
    (await runAuthenticate(cashTokBefore)).err?.statusCode === 401,
  );
  const cashTok = (
    await authService.login(cashier.username, "Brand-New-Pw-9", null, null)
  ).token;
  check(
    "new password works and its token is accepted",
    !(await runAuthenticate(cashTok)).err,
  );
  await userService.updateUser(
    {
      tenantId: clientT.id,
      userId: owner.id,
      role: "tenant_super_admin",
      locationIds: [],
    },
    cashier.id,
    { locationIds: [loc.id] },
  );
  check(
    "changing branches ends the old session",
    (await runAuthenticate(cashTok)).err?.statusCode === 401,
  );

  const chg = await authService.changePassword(mgr.id, PW, "Changed-Pw-77");
  check(
    "changePassword returns a working fresh token",
    !(await runAuthenticate(chg.token)).err,
  );
  check(
    "changePassword kills the previous token",
    (await runAuthenticate(mgrToken2)).err?.statusCode === 401,
  );

  console.log("\n--- 1A: refresh ---");
  const kioskTok = (await authService.login(kiosk.username, PW, null, null))
    .token;
  const refreshed = await authService.refreshToken(kioskTok);
  check(
    "refresh keeps kioskLocked=true (old code dropped it)",
    verifyAuthToken(refreshed.token).kioskLocked === true,
  );
  await User.update({ isActive: false }, { where: { id: kiosk.id } });
  invalidateUserAuthCache(kiosk.id);
  const rErr = await throwsWith(() => authService.refreshToken(kioskTok));
  check("refresh refuses a deactivated user", rErr?.statusCode === 401);
  await User.update({ isActive: true }, { where: { id: kiosk.id } });

  console.log("\n--- 1B: registry / authorize ---");
  const L = ["tenant_super_admin", "location_admin"];
  check(
    "original roles unchanged: owner allowed",
    runAuthorize("tenant_super_admin", L),
  );
  check(
    "original roles unchanged: manager allowed",
    runAuthorize("location_admin", L),
  );
  check(
    "original roles unchanged: cashier denied",
    !runAuthorize("cashier", L),
  );
  check(
    "original roles unchanged: platform_admin denied on tenant route",
    !runAuthorize("platform_admin", L),
  );
  check(
    "controller inherits manager routes",
    runAuthorize("controller", L, "POST"),
  );
  check(
    "controller denied where only owner allowed",
    !runAuthorize("controller", ["tenant_super_admin"]),
  );
  check(
    "auditor (read-only) allowed on GET",
    runAuthorize("auditor", L, "GET"),
  );
  check(
    "auditor (read-only) denied on POST",
    !runAuthorize("auditor", L, "POST"),
  );
  check(
    "support_l1 does not get tenant routes",
    !runAuthorize("support_l1", L),
  );
  check(
    "unknown legacy role keeps plain list check",
    roleCanUseRoute("legacy_x", ["legacy_x"], "POST") &&
      !roleCanUseRoute("legacy_x", L, "GET"),
  );
  check(
    "canManage: owner can manage controller, manager cannot manage owner",
    canManageRole("tenant_super_admin", "controller") &&
      !canManageRole("location_admin", "tenant_super_admin"),
  );
  check(
    "canManage: equal rank denied (manager vs auditor)",
    !canManageRole("location_admin", "auditor") &&
      !canManageRole("auditor", "location_admin"),
  );
  check(
    "controller only available in internal tenants",
    isRoleAvailableForTenant("controller", true) &&
      !isRoleAvailableForTenant("controller", false),
  );

  console.log("\n--- 1B: login gate for new roles ---");
  const ctrl = await mkUser(
    internalT.id,
    "controller",
    `chk-ctrl-${stamp}`,
    PW,
  );
  const disabled = await throwsWith(() =>
    authService.login(ctrl.username, PW, null, null),
  );
  check(
    "controller cannot sign in while disabled",
    disabled?.statusCode === 403,
    String(disabled?.message),
  );
  process.env.ENABLE_ROLES = "controller";
  const okCtrl = await authService.login(ctrl.username, PW, null, null);
  check(
    "ENABLE_ROLES=controller + internal tenant -> signs in",
    !!okCtrl.token,
  );
  const ctrlClient = await mkUser(
    clientT.id,
    "controller",
    `chk-ctrl2-${stamp}`,
    PW,
  );
  const notAvail = await throwsWith(() =>
    authService.login(ctrlClient.username, PW, null, null),
  );
  check(
    "controller in a CLIENT tenant is refused",
    notAvail?.statusCode === 403,
    String(notAvail?.message),
  );
  delete process.env.ENABLE_ROLES;
}

async function cleanup() {
  try {
    // login/logout log rows are written fire-and-forget by the services;
    // give the last ones a moment to land before deleting the users.
    await new Promise((r) => setTimeout(r, 600));
    if (created.users.length) {
      // user.service now writes audit rows (actor_id -> users): clear them first.
      await AuditLog.destroy({
        where: { actorId: { [Op.in]: created.users } },
      });
      await LoginLog.destroy({ where: { userId: { [Op.in]: created.users } } });
      await UserLocation.destroy({
        where: { userId: { [Op.in]: created.users } },
      });
      await User.destroy({ where: { id: { [Op.in]: created.users } } });
    }
    if (created.locations.length)
      await Location.destroy({ where: { id: { [Op.in]: created.locations } } });
    if (created.tenants.length)
      await AuditLog.destroy({
        where: { tenantId: { [Op.in]: created.tenants } },
      });
    if (created.tenants.length)
      await Tenant.destroy({ where: { id: { [Op.in]: created.tenants } } });
  } catch (e) {
    console.error("cleanup problem (delete chk-* rows by hand):", e);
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
