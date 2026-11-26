// scripts/check-sessions.ts
//
// Phase 1 (sessions) self-check. Runs the REAL services, middleware and
// controllers against a REAL LOCAL database and prints PASS / FAIL per rule.
// It creates and deletes rows named "chk-*", so it refuses to run anywhere but
// a local DB. It also applies the (idempotent) user_sessions migration first.
//
//   ALLOW_TEST_DB=yes npx ts-node --transpile-only scripts/check-sessions.ts
// Phase 3: platform admins now need a code at sign-in. This script is about
// sessions only, so it switches 2-step off (scripts/check-2fa.ts covers it).
process.env.TWOFA = "off";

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
const UserSession = require("../src/db/models/userSession").default;
const sequelize = require("../src/db/models/sequelize").default;
const authService = require("../src/services/auth.service").default;
const userService = require("../src/services/user.service").default;
const sessions = require("../src/services/userSession.service").default;
const { authenticate } = require("../src/middlewares/authenticate.middleware");
const { verifyAuthToken, signAuthToken } = require("../src/utils/jwt");
const { invalidateUserAuthCache } = require("../src/utils/userAuthCache");
const C = require("../src/controllers/session.controller");
const migration =
  require("../src/db/migrations/20261127100000-create-user-sessions").default;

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
const UA_CHROME =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0 Safari/537.36";
const UA_PHONE =
  "Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 Chrome/120.0 Mobile Safari/537.36";
const UA_ELECTRON =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 GameOn/1.0 Chrome/120.0 Electron/30.0 Safari/537.36";

async function runAuth(token: string, url = "/api/v1/customers") {
  const req: any = {
    header: (n: string) =>
      n.toLowerCase() === "authorization" ? `Bearer ${token}` : undefined,
    originalUrl: url,
    method: "GET",
    user: undefined,
  };
  const err = await throwsWith(() => authenticate(req, {} as any, () => {}));
  return { err, req };
}
function fakeRes() {
  const r: any = { statusCode: 200, body: null };
  r.status = (c: number) => ((r.statusCode = c), r);
  r.json = (b: any) => ((r.body = b), r);
  return r;
}
async function call(handler: any, user: any, params: any = {}) {
  const req: any = {
    user,
    params,
    body: {},
    get: () => "check",
    ip: "9.9.9.9",
    socket: {},
  };
  const res = fakeRes();
  const err = await throwsWith(() => handler(req, res, () => {}));
  return { err, res };
}
const asUser = (payload: any) => ({
  id: payload.sub,
  tenantId: payload.tenantId,
  role: payload.role,
  scopeLevel: payload.scopeLevel,
  locationIds: payload.locationIds,
  kioskLocked: payload.kioskLocked,
  sessionId: payload.sid,
});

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
async function mkUser(
  tenantId: string | null,
  roleName: string,
  username: string,
  pw: string,
  locationIds: string[] = [],
  extra: Record<string, unknown> = {},
) {
  const role = await Role.findOne({ where: { name: roleName } });
  const u = await User.create({
    tenantId,
    roleId: role.id,
    name: username,
    username,
    passwordHash: bcrypt.hashSync(pw, 4),
    ...extra,
  });
  created.users.push(u.id);
  for (const locationId of locationIds)
    await UserLocation.create({ userId: u.id, locationId });
  return u;
}
async function main() {
  await migration.up(sequelize.getQueryInterface());
  await migration.up(sequelize.getQueryInterface()); // idempotent
  check("migration runs twice without error", true);

  const stamp = Date.now().toString(36);
  const t1 = await mkTenant(`chk-s1-${stamp}`);
  const t2 = await mkTenant(`chk-s2-${stamp}`);
  const loc = await Location.create({
    tenantId: t1.id,
    name: "chk store",
    city: "chk",
  });
  created.locations.push(loc.id);
  const PW = "Correct-Horse-1";
  const owner = await mkUser(t1.id, "tenant_super_admin", `own${stamp}`, PW);
  const mgr = await mkUser(t1.id, "location_admin", `mgr${stamp}`, PW, [
    loc.id,
  ]);
  const cash = await mkUser(t1.id, "cashier", `csh${stamp}`, PW, [loc.id]);
  const kiosk = await mkUser(t1.id, "cashier", `kio${stamp}`, PW, [loc.id], {
    kioskLocked: true,
  });
  const owner2 = await mkUser(t2.id, "tenant_super_admin", `ow2${stamp}`, PW);
  const plat = await mkUser(null, "platform_admin", `pla${stamp}`, PW);

  // ---- sign-in creates a session ------------------------------------------
  const l1 = await authService.login(mgr.username, PW, "1.1.1.1", UA_CHROME);
  const p1 = verifyAuthToken(l1.token);
  check("login puts a session id (sid) in the token", !!p1.sid);
  const row1 = await UserSession.findByPk(p1.sid);
  check("...and a user_sessions row exists", !!row1 && !row1.revokedAt);
  check(
    "...with a readable device label",
    row1?.deviceLabel === "Windows - Chrome",
    row1?.deviceLabel,
  );
  check(
    "login result tells the app the idle minutes (manager = 30)",
    l1.user.idleMinutes === 30,
    String(l1.user.idleMinutes),
  );

  const ok1 = await runAuth(l1.token);
  check("a normal request with that token passes", !ok1.err, ok1.err?.message);
  check("req.user carries the session id", ok1.req.user?.sessionId === p1.sid);

  // ---- real logout ----------------------------------------------------------
  await authService.logout(
    mgr.id,
    t1.id,
    "location_admin",
    "1.1.1.1",
    UA_CHROME,
    p1.sid,
  );
  const after = await runAuth(l1.token);
  check(
    "after logout the SAME token is refused (real logout)",
    !!after.err && /session has ended/i.test(after.err.message),
    after.err?.message,
  );

  // ---- two devices: end only one -------------------------------------------
  const la = await authService.login(mgr.username, PW, "2.2.2.2", UA_CHROME);
  const lb = await authService.login(mgr.username, PW, "3.3.3.3", UA_PHONE);
  const pa = verifyAuthToken(la.token),
    pb = verifyAuthToken(lb.token);
  check("two devices = two different sessions", pa.sid !== pb.sid);
  const mine = await call(C.listMySessionsHandler, asUser(pa));
  check(
    "my devices lists both, marks the current one",
    mine.res.body?.data?.length === 2 &&
      mine.res.body.data.filter((d: any) => d.current).length === 1,
    JSON.stringify(mine.res.body),
  );
  check(
    "phone is labelled Android - Chrome",
    mine.res.body.data.some((d: any) => d.deviceLabel === "Android - Chrome"),
  );
  const kill = await call(C.revokeMySessionHandler, asUser(pa), {
    sid: pb.sid,
  });
  check(
    "I can sign out my other device",
    !kill.err && kill.res.statusCode === 200,
    kill.err?.message,
  );
  check("...that device is refused at once", !!(await runAuth(lb.token)).err);
  check("...this device still works", !(await runAuth(la.token)).err);
  const foreign = await call(C.revokeMySessionHandler, asUser(pa), {
    sid:
      (await UserSession.findOne({ where: { userId: owner.id } }))?.id ||
      "00000000-0000-0000-0000-000000000000",
  });
  check("I cannot end someone else's session through 'mine'", !!foreign.err);

  const lc = await authService.login(mgr.username, PW, "4.4.4.4", UA_PHONE);
  const others = await call(C.revokeMyOtherSessionsHandler, asUser(pa));
  check(
    "'sign out all other devices' reports how many",
    others.res.body?.data?.count === 1,
    JSON.stringify(others.res.body),
  );
  check(
    "...the other is out, the current stays in",
    !!(await runAuth(lc.token)).err && !(await runAuth(la.token)).err,
  );

  // ---- cashier / kiosk have no device screen --------------------------------
  const lcash = await authService.login(
    cash.username,
    PW,
    "5.5.5.5",
    UA_CHROME,
  );
  const pcash = verifyAuthToken(lcash.token);
  check("cashier login still gets a session", !!pcash.sid);
  check("cashier idle minutes = 0 (never)", lcash.user.idleMinutes === 0);
  const cl = await call(C.listMySessionsHandler, asUser(pcash));
  check(
    "cashier cannot open the My devices list",
    !!cl.err && /cannot manage devices/i.test(cl.err.message),
  );
  const lkio = await authService.login(
    kiosk.username,
    PW,
    "5.5.5.6",
    UA_CHROME,
  );
  check("kiosk idle minutes = 0", lkio.user.idleMinutes === 0);
  const kl = await call(
    C.listMySessionsHandler,
    asUser(verifyAuthToken(lkio.token)),
  );
  check("kiosk login cannot manage devices either", !!kl.err);

  // ---- owner / platform admin end other people's sessions ---------------------
  const ld1 = await authService.login(cash.username, PW, "6.6.6.1", UA_CHROME);
  const ld2 = await authService.login(cash.username, PW, "6.6.6.2", UA_PHONE);
  const po = verifyAuthToken(
    (await authService.login(owner.username, PW, "7.7.7.7", UA_CHROME)).token,
  );
  const lst = await call(C.listUserSessionsHandler, asUser(po), {
    userId: cash.id,
  });
  check(
    "owner sees a cashier's devices",
    !lst.err && lst.res.body.data.length >= 2,
    lst.err?.message,
  );
  const one = verifyAuthToken(ld1.token).sid;
  const k1 = await call(C.revokeUserSessionHandler, asUser(po), {
    userId: cash.id,
    sid: one,
  });
  check("owner ends one cashier device", !k1.err);
  check(
    "...that cashier device is refused immediately",
    !!(await runAuth(ld1.token)).err && !(await runAuth(ld2.token)).err,
  );
  const ka = await call(C.revokeAllUserSessionsHandler, asUser(po), {
    userId: cash.id,
  });
  check(
    "owner ends ALL of a cashier's devices",
    !ka.err &&
      !!(await runAuth(ld2.token)).err &&
      !!(await runAuth(lcash.token)).err,
    ka.err?.message,
  );
  const audit = await AuditLog.findOne({
    where: { tenantId: t1.id, entityType: "user_session" },
  });
  check("the kill is written to the audit log", !!audit);

  const cross = await call(
    C.revokeAllUserSessionsHandler,
    asUser(
      verifyAuthToken(
        (await authService.login(owner2.username, PW, "8.8.8.8", UA_CHROME))
          .token,
      ),
    ),
    { userId: cash.id },
  );
  check(
    "an owner of ANOTHER company cannot touch my staff (not found)",
    !!cross.err && /not found/i.test(cross.err.message),
  );
  const lp = await authService.login(plat.username, PW, "9.9.9.1", UA_CHROME, {
    scope: "platform",
  });
  const pp = verifyAuthToken(lp.token);
  const platKill = await call(C.revokeAllUserSessionsHandler, asUser(pp), {
    userId: mgr.id,
  });
  check(
    "platform admin can end anyone's sessions in any company",
    !platKill.err,
    platKill.err?.message,
  );
  check("...and the manager is out", !!(await runAuth(la.token)).err);
  const ownerOnPlat = await call(C.revokeAllUserSessionsHandler, asUser(po), {
    userId: plat.id,
  });
  check("an owner cannot touch a platform admin", !!ownerOnPlat.err);

  // ---- platform token is short and idles at 15 -----------------------------------
  const ttl = pp.exp - pp.iat;
  check("platform admin token lives 2 hours, not 8", ttl === 7200, String(ttl));
  check("platform admin idle = 15 minutes", lp.user.idleMinutes === 15);

  // ---- idle timeout -------------------------------------------------------------
  const lm2 = await authService.login(mgr.username, PW, "1.0.0.2", UA_CHROME);
  const pm2 = verifyAuthToken(lm2.token);
  await UserSession.update(
    { lastSeenAt: new Date(Date.now() - 45 * 60_000) },
    { where: { id: pm2.sid } },
  );
  const idle = await runAuth(lm2.token);
  check(
    "a manager idle for 45 min is signed out (30 min rule)",
    !!idle.err && /away for a while/i.test(idle.err.message),
    idle.err?.message,
  );
  const idleRow = await UserSession.findByPk(pm2.sid);
  check(
    "...and the session is marked ended (idle)",
    idleRow?.revokedReason === "idle",
  );

  const lel = await authService.login(mgr.username, PW, "1.0.0.3", UA_ELECTRON);
  check(
    "desktop app: idle minutes 0 for a manager",
    lel.user.idleMinutes === 0,
  );
  const pel = verifyAuthToken(lel.token);
  await UserSession.update(
    { lastSeenAt: new Date(Date.now() - 600 * 60_000) },
    { where: { id: pel.sid } },
  );
  check(
    "desktop app session is NOT idled out",
    !(await runAuth(lel.token)).err,
  );

  const lcs = await authService.login(cash.username, PW, "1.0.0.4", UA_CHROME);
  const pcs = verifyAuthToken(lcs.token);
  await UserSession.update(
    { lastSeenAt: new Date(Date.now() - 600 * 60_000) },
    { where: { id: pcs.sid } },
  );
  check("cashier is NOT idled out", !(await runAuth(lcs.token)).err);

  const lpi = await authService.login(
    plat.username,
    PW,
    "1.0.0.5",
    UA_ELECTRON,
    { scope: "platform" },
  );
  const ppi = verifyAuthToken(lpi.token);
  await UserSession.update(
    { lastSeenAt: new Date(Date.now() - 20 * 60_000) },
    { where: { id: ppi.sid } },
  );
  check(
    "platform admin is idled out even on the desktop app",
    !!(await runAuth(lpi.token)).err,
  );

  // ---- tokens from before sessions existed ----------------------------------------
  const legacy = signAuthToken({
    sub: mgr.id,
    tenantId: t1.id,
    role: "location_admin",
    scopeLevel: "location",
    locationIds: [loc.id],
    tv: 0,
  });
  invalidateUserAuthCache(mgr.id);
  const mgrFresh = await User.findByPk(mgr.id);
  const legacyTok = signAuthToken({
    sub: mgr.id,
    tenantId: t1.id,
    role: "location_admin",
    scopeLevel: "location",
    locationIds: [loc.id],
    tv: mgrFresh.tokenVersion ?? 0,
  });
  check(
    "an old token WITHOUT a session id still works",
    !(await runAuth(legacyTok)).err,
  );

  // ---- password change / deactivate end sessions + list ----------------------------
  const lx = await authService.login(mgr.username, PW, "1.0.0.6", UA_CHROME);
  await sessions.revokeAllSessions(mgr.id);
  check(
    "'log out everywhere' (token_version) still works",
    !!(await runAuth(lx.token)).err,
  );
  const stillListed = await sessions.listActive(mgr.id);
  check(
    "...and the devices list is empty afterwards",
    stillListed.length === 0,
    String(stillListed.length),
  );

  // ---- refresh keeps the same session; fails when ended ----------------------------
  const lr = await authService.login(owner.username, PW, "1.0.0.7", UA_CHROME);
  const pr = verifyAuthToken(lr.token);
  const rf = await authService.refreshToken(lr.token);
  check(
    "refresh keeps the same session id",
    verifyAuthToken(rf.token).sid === pr.sid,
  );
  await sessions.revoke(pr.sid, null, "admin");
  const rf2 = await throwsWith(() => authService.refreshToken(lr.token));
  check(
    "refresh of an ended session is refused",
    !!rf2 && /session has ended/i.test(rf2.message),
    rf2?.message,
  );
  const lrOld = signAuthToken({
    sub: owner.id,
    tenantId: t1.id,
    role: "tenant_super_admin",
    scopeLevel: "tenant",
    locationIds: [],
    tv: (await User.findByPk(owner.id)).tokenVersion ?? 0,
  });
  const rf3 = await authService.refreshToken(lrOld);
  check(
    "refresh of an old (no sid) token starts a session",
    !!verifyAuthToken(rf3.token).sid,
  );

  // ---- kill switch + failure to write a session --------------------------------------
  process.env.SESSIONS = "off";
  const loff = await authService.login(
    owner.username,
    PW,
    "1.0.0.8",
    UA_CHROME,
  );
  check(
    "SESSIONS=off: login issues a token without a sid",
    !verifyAuthToken(loff.token).sid,
  );
  const lon = verifyAuthToken(
    (
      await (async () => {
        process.env.SESSIONS = "on";
        return authService.login(owner.username, PW, "1.0.0.9", UA_CHROME);
      })()
    ).token,
  );
  await sessions.revoke(lon.sid, null, "admin");
  process.env.SESSIONS = "off";
  const tokOn = signAuthToken({
    sub: owner.id,
    tenantId: t1.id,
    role: "tenant_super_admin",
    scopeLevel: "tenant",
    locationIds: [],
    tv: (await User.findByPk(owner.id)).tokenVersion ?? 0,
    sid: lon.sid,
  });
  check(
    "SESSIONS=off: an ended session no longer blocks (kill switch)",
    !(await runAuth(tokOn)).err,
  );
  process.env.SESSIONS = "on";

  // ---- 30-device cap ------------------------------------------------------------------
  const capUser = await mkUser(t1.id, "cashier", `cap${stamp}`, PW, [loc.id]);
  for (let i = 0; i < 32; i++)
    await authService.login(capUser.username, PW, "2.0.0.1", UA_CHROME);
  await new Promise((r) => setTimeout(r, 800));
  const capActive = await sessions.listActive(capUser.id);
  check(
    "one login cannot pile up more than 30 open sessions",
    capActive.length <= 30,
    String(capActive.length),
  );
}

async function cleanup() {
  try {
    await new Promise((r) => setTimeout(r, 600));
    if (created.users.length) {
      await UserSession.destroy({
        where: { userId: { [Op.in]: created.users } },
      });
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
    console.error("SCRIPT ERROR:", e);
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
