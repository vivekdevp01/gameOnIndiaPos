// scripts/check-2fa.ts
//
// Phase 3 (two-step verification) self-check. Runs the REAL services and
// controllers against a REAL LOCAL database and prints PASS / FAIL per rule.
// Creates and deletes rows named "chk-*"; refuses to run on a non-local DB.
//
//   ALLOW_TEST_DB=yes npx ts-node --transpile-only scripts/check-2fa.ts
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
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
const tf = require("../src/services/twoFactor.service").default;
const totp = require("../src/utils/totp");
const { authenticate } = require("../src/middlewares/authenticate.middleware");
const { verifyAuthToken } = require("../src/utils/jwt");
const C = require("../src/controllers/twoFactor.controller");
const SC = require("../src/controllers/session.controller");
const SC_TRUSTED_LIST = C.listUserTrustedHandler;
const SC_TRUSTED_DEL = C.revokeUserTrustedHandler;
const migration =
  require("../src/db/migrations/20261126201331-add-two-factor").default;
const migration2 =
  require("../src/db/migrations/20261126201412-add-two-factor-pending-secret").default;
const sessionMigration =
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
const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120.0 Safari/537.36";

function fakeRes() {
  const r: any = { statusCode: 200, body: null };
  r.status = (c: number) => ((r.statusCode = c), r);
  r.json = (b: any) => ((r.body = b), r);
  return r;
}
async function call(
  handler: any,
  opts: { user?: any; body?: any; params?: any; query?: any } = {},
) {
  const req: any = {
    user: opts.user,
    params: opts.params || {},
    query: opts.query || {},
    body: opts.body || {},
    get: () => UA,
    ip: "9.9.9.9",
    socket: {},
  };
  const res = fakeRes();
  const err = await throwsWith(() => handler(req, res, () => {}));
  return { err, data: res.body?.data, res };
}
const actor = (u: any, role: string, sessionId?: string) => ({
  id: u.id,
  tenantId: u.tenantId,
  role,
  kioskLocked: u.kioskLocked,
  sessionId,
});
// A code the server will accept now, one step ahead so it is never the one
// already used (the window allows +/- 1 step).
const codeNow = (secret: string, stepsAhead = 0) =>
  totp.totpAt(secret.replace(/\s/g, ""), Date.now() + stepsAhead * 30000);
const unspace = (s: string) => s.replace(/\s/g, "");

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
const fresh = (id: string) => User.findByPk(id);

async function main() {
  // ---------- pure building blocks (RFC 6238 test vectors) ------------------
  const rfcSecret = totp.base32Encode(Buffer.from("12345678901234567890"));
  const vec: Array<[number, string]> = [
    [59, "287082"],
    [1111111109, "081804"],
    [1111111111, "050471"],
    [1234567890, "005924"],
    [2000000000, "279037"],
  ];
  check(
    "TOTP matches the RFC 6238 test vectors",
    vec.every(([t, code]) => totp.totpAt(rfcSecret, t * 1000) === code),
  );
  check(
    "base32 round-trips",
    totp
      .base32Decode(totp.base32Encode(Buffer.from("hello world!")))
      .toString() === "hello world!",
  );
  const T = 1111111111 * 1000;
  check(
    "verifyTotp accepts the current code",
    totp.verifyTotp(rfcSecret, "050471", { nowMs: T }) !== null,
  );
  check(
    "...and one step either side (slow phone clock)",
    totp.verifyTotp(rfcSecret, "081804", { nowMs: T }) !== null,
  );
  check(
    "...but not 3 steps away",
    totp.verifyTotp(rfcSecret, "005924", { nowMs: T }) === null,
  );
  const stepHit = totp.verifyTotp(rfcSecret, "050471", { nowMs: T });
  check(
    "a used step cannot be used again (replay)",
    totp.verifyTotp(rfcSecret, "050471", { nowMs: T, lastStep: stepHit }) ===
      null,
  );
  check(
    "garbage is refused",
    totp.verifyTotp(rfcSecret, "abcdef", { nowMs: T }) === null &&
      totp.verifyTotp(rfcSecret, "12345", { nowMs: T }) === null,
  );
  const sealed = totp.sealSecret("JBSWY3DPEHPK3PXP");
  check(
    "secret is stored sealed, not plain",
    !sealed.includes("JBSWY3DP") &&
      totp.openSecret(sealed) === "JBSWY3DPEHPK3PXP",
  );
  check(
    "a tampered sealed secret is refused",
    totp.openSecret(sealed.slice(0, -3) + "AAA") === null,
  );
  const rc = totp.newRecoveryCode();
  check(
    "recovery code looks like XXXXX-XXXXX",
    /^[A-Z2-9]{5}-[A-Z2-9]{5}$/.test(rc),
  );
  check(
    "...and is matched ignoring case/dashes/spaces",
    totp.hashRecoveryCode(rc) ===
      totp.hashRecoveryCode(` ${rc.toLowerCase().replace("-", " ")} `),
  );

  // ---------- migration -----------------------------------------------------
  await sessionMigration.up(sequelize.getQueryInterface());
  await migration.up(sequelize.getQueryInterface());
  await migration.up(sequelize.getQueryInterface());
  await migration2.up(sequelize.getQueryInterface());
  await migration2.up(sequelize.getQueryInterface());
  check("migration runs twice without error", true);

  // ---------- data ----------------------------------------------------------
  const stamp = Date.now().toString(36);
  const t1 = await mkTenant(`chk-f1-${stamp}`);
  const t2 = await mkTenant(`chk-f2-${stamp}`);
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
  const mgr2 = await mkUser(t1.id, "location_admin", `mg2${stamp}`, PW, [
    loc.id,
  ]);
  const cash = await mkUser(t1.id, "cashier", `csh${stamp}`, PW, [loc.id]);
  const owner2 = await mkUser(t2.id, "tenant_super_admin", `ow2${stamp}`, PW);
  const mgrOther = await mkUser(t2.id, "location_admin", `mgo${stamp}`, PW);
  const plat = await mkUser(
    null,
    "platform_admin",
    `pla${stamp}@example.com`,
    PW,
  );
  const plat2 = await mkUser(
    null,
    "platform_admin",
    `pl2${stamp}@example.com`,
    PW,
  );

  // ---------- nobody is forced unless required --------------------------------
  const l0 = await authService.login(mgr.username, PW, "1.1.1.1", UA);
  check(
    "manager with 2-step OFF signs in as before (no code)",
    !!l0.token && !l0.twoFactorRequired,
  );
  const lc = await authService.login(cash.username, PW, "1.1.1.1", UA);
  check("cashier signs in as before", !!lc.token);
  await User.update(
    { twofaRequired: true, twofaRequiredBy: "owner" },
    { where: { id: cash.id } },
  );
  const lc2 = await authService.login(cash.username, PW, "1.1.1.1", UA);
  check("cashier is never asked, even if the flag were set", !!lc2.token);
  await User.update(
    { twofaRequired: false, twofaRequiredBy: null },
    { where: { id: cash.id } },
  );

  // an older app that cannot show the code screen is refused, never let through
  await User.update(
    { twofaRequired: true, twofaRequiredBy: "owner" },
    { where: { id: mgr2.id } },
  );
  const old = await throwsWith(() =>
    authService.login(mgr2.username, PW, "1.1.1.1", UA, {
      twoFactorCapable: false,
    }),
  );
  check(
    "an older app (no 2-step support) is refused with a clear message, not let in",
    old?.statusCode === 403 && /update the GameOn app/i.test(old.message),
    old?.message,
  );
  await User.update(
    { twofaRequired: false, twofaRequiredBy: null },
    { where: { id: mgr2.id } },
  );

  // ---------- platform admin: mandatory, first-time setup ----------------------
  const p1 = await authService.login(plat.username, PW, "1.1.1.1", UA, {
    scope: "platform",
  });
  check(
    "platform admin without an authenticator must set one up (no token)",
    !p1.token && p1.twoFactorSetupRequired && !!p1.setupToken,
  );
  const noSession = await UserSession.count({ where: { userId: plat.id } });
  check("...and no session exists yet", noSession === 0);

  const asBearer = await throwsWith(async () => {
    const req: any = {
      header: (n: string) =>
        n.toLowerCase() === "authorization"
          ? `Bearer ${p1.setupToken}`
          : undefined,
      originalUrl: "/api/v1/customers",
      method: "GET",
    };
    await authenticate(req, {} as any, () => {});
  });
  check("the setup token cannot be used as a login token", !!asBearer);
  check(
    "...it does not verify as a normal JWT either",
    !!(await throwsWith(() => verifyAuthToken(p1.setupToken))),
  );

  const b1 = await call(C.setupBeginHandler, {
    body: { setupToken: p1.setupToken },
  });
  check(
    "setup/begin gives a secret and an otpauth link",
    !b1.err &&
      /^[A-Z2-7 ]+$/.test(b1.data.secret) &&
      b1.data.otpauthUrl.startsWith("otpauth://totp/"),
    b1.err?.message,
  );
  check(
    "...and a QR image",
    String(b1.data?.qrDataUrl || "").startsWith("data:image/png"),
  );
  const secret1 = unspace(b1.data.secret);
  const stored = await fresh(plat.id);
  check(
    "the secret in the database is sealed",
    !!stored.twofaSecret && !stored.twofaSecret.includes(secret1),
  );
  check("...and not active until confirmed", !stored.twofaConfirmedAt);

  const cBad = await call(C.setupConfirmHandler, {
    body: { setupToken: p1.setupToken, code: "000000" },
  });
  check(
    "setup/confirm with a wrong code is refused",
    cBad.err?.statusCode === 401,
  );
  const cOk = await call(C.setupConfirmHandler, {
    body: {
      setupToken: p1.setupToken,
      code: codeNow(secret1),
      trustDevice: true,
    },
  });
  check(
    "setup/confirm with the right code signs in",
    !cOk.err && !!cOk.data?.token,
    cOk.err?.message,
  );
  check("...with 8 recovery codes", cOk.data?.recoveryCodes?.length === 8);
  check("...a session was opened", !!verifyAuthToken(cOk.data.token).sid);
  check(
    "...and a remembered-device token for platform (7 days)",
    cOk.data?.trustedDevice?.days === 7,
  );
  const recoveryCodes: string[] = cOk.data.recoveryCodes;
  let trustTokenPlat = cOk.data.trustedDevice.token;
  const dbCodes = await sequelize.query(
    "SELECT code_hash FROM user_recovery_codes WHERE user_id = :u",
    { replacements: { u: plat.id } },
  );
  check(
    "recovery codes are stored hashed",
    dbCodes[0].length === 8 &&
      !recoveryCodes.some((c) =>
        JSON.stringify(dbCodes[0]).includes(c.replace("-", "")),
      ),
  );

  // ---------- platform admin: every later sign-in asks for a code ----------------
  const p2 = await authService.login(plat.username, PW, "1.1.1.1", UA, {
    scope: "platform",
  });
  check(
    "next sign-in asks for a code (no token)",
    !p2.token && p2.twoFactorRequired && !!p2.challengeToken,
  );
  const p2t = await authService.login(plat.username, PW, "1.1.1.1", UA, {
    scope: "platform",
    trustedDevice: trustTokenPlat,
  });
  check("a remembered device skips the code", !!p2t.token);
  const p2x = await authService.login(plat.username, PW, "1.1.1.1", UA, {
    scope: "platform",
    trustedDevice: "x".repeat(43),
  });
  check(
    "a made-up device token does NOT skip the code",
    !p2x.token && p2x.twoFactorRequired,
  );

  const wrong = await call(C.verifyHandler, {
    body: { challengeToken: p2.challengeToken, code: "123456" },
  });
  check(
    "verify with a wrong code is refused (401)",
    wrong.err?.statusCode === 401,
  );
  const wrongPw = await call(C.verifyHandler, {
    body: { challengeToken: p1.setupToken, code: codeNow(secret1, 1) },
  });
  check("a setup token cannot be used on the code step", !!wrongPw.err);
  const good = await call(C.verifyHandler, {
    body: { challengeToken: p2.challengeToken, code: codeNow(secret1, 1) },
  });
  check(
    "verify with the right code signs in",
    !good.err && !!good.data?.token,
    good.err?.message,
  );
  check(
    "...no remembered-device token unless asked",
    good.data?.trustedDevice === null,
  );
  const replay = await call(C.verifyHandler, {
    body: { challengeToken: p2.challengeToken, code: codeNow(secret1, 1) },
  });
  check(
    "the same code cannot be used twice (replay)",
    replay.err?.statusCode === 401,
  );

  // recovery code
  const p3 = await authService.login(plat.username, PW, "1.1.1.1", UA, {
    scope: "platform",
  });
  const rcOk = await call(C.verifyHandler, {
    body: {
      challengeToken: p3.challengeToken,
      code: recoveryCodes[0].toLowerCase(),
    },
  });
  check(
    "a recovery code signs in",
    !rcOk.err &&
      rcOk.data?.usedRecoveryCode === true &&
      rcOk.data?.recoveryCodesLeft === 7,
    rcOk.err?.message,
  );
  const rcAgain = await call(C.verifyHandler, {
    body: { challengeToken: p3.challengeToken, code: recoveryCodes[0] },
  });
  check("...but only once", rcAgain.err?.statusCode === 401);

  // lock after 5 wrong codes
  await User.update(
    { twofaFailedCount: 0, twofaLockedUntil: null },
    { where: { id: plat.id } },
  );
  const p4 = await authService.login(plat.username, PW, "1.1.1.1", UA, {
    scope: "platform",
  });
  let last: any = null;
  for (let i = 0; i < 5; i++)
    last = await call(C.verifyHandler, {
      body: { challengeToken: p4.challengeToken, code: "000001" },
    });
  check("5 wrong codes lock the code step (429)", last.err?.statusCode === 429);
  const lockedGood = await call(C.verifyHandler, {
    body: { challengeToken: p4.challengeToken, code: codeNow(secret1, 1) },
  });
  check(
    "...even the right code is refused while locked",
    lockedGood.err?.statusCode === 429,
  );
  await User.update(
    { twofaFailedCount: 0, twofaLockedUntil: null, twofaLastStep: null },
    { where: { id: plat.id } },
  );

  // expired / stale challenge
  const expired = jwt.sign(
    { sub: plat.id, tv: 0, p: "challenge" },
    totp.challengeSigningKey(),
    { expiresIn: -10, audience: "2fa-challenge" },
  );
  const exp = await call(C.verifyHandler, {
    body: { challengeToken: expired, code: codeNow(secret1) },
  });
  check("an expired challenge is refused", exp.err?.statusCode === 401);
  const p5 = await authService.login(plat.username, PW, "1.1.1.1", UA, {
    scope: "platform",
  });
  await User.increment("tokenVersion", { by: 1, where: { id: plat.id } });
  const stale = await call(C.verifyHandler, {
    body: { challengeToken: p5.challengeToken, code: codeNow(secret1) },
  });
  check(
    "a challenge dies if the account was signed out everywhere meanwhile",
    stale.err?.statusCode === 401,
  );

  // ---------- me: status, can't disable a mandatory one -----------------------------
  const platUser = actor(plat, "platform_admin");
  const st = await call(C.statusHandler, { user: platUser });
  check(
    "platform status: mandatory, linked, cannot be disabled",
    st.data.mandatory &&
      st.data.linked &&
      !st.data.canDisable &&
      st.data.required,
  );
  const dis = await call(C.disableHandler, {
    user: platUser,
    body: { password: PW, code: codeNow(secret1, 1) },
  });
  check("a platform admin cannot remove 2-step", dis.err?.statusCode === 403);

  // new recovery codes need password + code
  await User.update({ twofaLastStep: null }, { where: { id: plat.id } });
  const rn1 = await call(C.newRecoveryCodesHandler, {
    user: platUser,
    body: { password: "wrong", code: codeNow(secret1) },
  });
  check("new recovery codes need the password", rn1.err?.statusCode === 401);
  const rn2 = await call(C.newRecoveryCodesHandler, {
    user: platUser,
    body: { password: PW, code: codeNow(secret1) },
  });
  check(
    "new recovery codes: a fresh set of 8",
    !rn2.err && rn2.data.recoveryCodes.length === 8,
    rn2.err?.message,
  );
  const rcOld = await call(C.verifyHandler, {
    body: {
      challengeToken: (
        await authService.login(plat.username, PW, "1.1.1.1", UA, {
          scope: "platform",
        })
      ).challengeToken,
      code: recoveryCodes[1],
    },
  });
  check("...and the old set stops working", rcOld.err?.statusCode === 401);

  // trusted devices list / revoke
  const tl = await call(C.listTrustedHandler, { user: platUser });
  check(
    "remembered devices are listed",
    tl.data.length >= 1 && !!tl.data[0].label,
  );
  const tr = await call(C.revokeAllTrustedHandler, { user: platUser });
  const p6 = await authService.login(plat.username, PW, "1.1.1.1", UA, {
    scope: "platform",
    trustedDevice: trustTokenPlat,
  });
  check(
    "after removing remembered devices the code is asked again",
    !tr.err && !p6.token && p6.twoFactorRequired,
  );

  // platform admin: another admin resets (lost phone)
  const rs1 = await call(C.resetHandler, {
    user: platUser,
    params: { userId: plat.id },
  });
  check(
    "a platform admin cannot reset their own 2-step",
    rs1.err?.statusCode === 403,
  );
  const rs2 = await call(C.resetHandler, {
    user: actor(plat2, "platform_admin"),
    params: { userId: plat.id },
  });
  const afterReset = await fresh(plat.id);
  check(
    "another platform admin can reset it (lost phone)",
    !rs2.err && !afterReset.twofaSecret && !afterReset.twofaConfirmedAt,
  );
  const p7 = await authService.login(plat.username, PW, "1.1.1.1", UA, {
    scope: "platform",
  });
  check(
    "...and the next sign-in links a new authenticator",
    !!p7.twoFactorSetupRequired,
  );
  const tglPlat = await call(C.setRequiredHandler, {
    user: actor(plat2, "platform_admin"),
    params: { userId: plat.id },
    body: { required: false },
  });
  check(
    "nobody can switch OFF a platform admin's 2-step",
    tglPlat.err?.statusCode === 400,
  );

  // ---------- owner: voluntary ---------------------------------------------------------
  const ownerUser = actor(owner, "tenant_super_admin");
  const so0 = await call(C.statusHandler, { user: ownerUser });
  check(
    "owner status before: supported, off, not linked",
    so0.data.supported && !so0.data.required && !so0.data.linked,
  );
  const eb = await call(C.enrollBeginHandler, { user: ownerUser });
  const ownSecret = unspace(eb.data.secret);
  const ec0 = await call(C.enrollConfirmHandler, {
    user: ownerUser,
    body: { code: "111111" },
  });
  check("owner link with a wrong code is refused", ec0.err?.statusCode === 401);
  const ec = await call(C.enrollConfirmHandler, {
    user: ownerUser,
    body: { code: codeNow(ownSecret) },
  });
  check(
    "owner links an authenticator (8 recovery codes)",
    !ec.err && ec.data.recoveryCodes.length === 8,
    ec.err?.message,
  );
  const so1 = await call(C.statusHandler, { user: ownerUser });
  check(
    "owner status after: required by self, can disable",
    so1.data.required &&
      so1.data.requiredBy === "self" &&
      so1.data.canDisable &&
      so1.data.linked,
  );
  const lo = await authService.login(owner.username, PW, "1.1.1.1", UA);
  check(
    "owner's next sign-in asks for a code",
    !lo.token && lo.twoFactorRequired,
  );
  const dis1 = await call(C.disableHandler, {
    user: ownerUser,
    body: { password: "bad", code: codeNow(ownSecret, 1) },
  });
  check(
    "owner turning it off needs the password",
    dis1.err?.statusCode === 401,
  );
  await User.update({ twofaLastStep: null }, { where: { id: owner.id } });
  const dis2 = await call(C.disableHandler, {
    user: ownerUser,
    body: { password: PW, code: codeNow(ownSecret) },
  });
  const ownerAfter = await fresh(owner.id);
  check(
    "owner turns it off with password + code (authenticator removed)",
    !dis2.err && !ownerAfter.twofaRequired && !ownerAfter.twofaSecret,
    dis2.err?.message,
  );
  const lo2 = await authService.login(owner.username, PW, "1.1.1.1", UA);
  check("...and is no longer asked", !!lo2.token);

  // ---------- owner switches managers ON / OFF ---------------------------------------------
  const tg = await call(C.setRequiredHandler, {
    user: ownerUser,
    params: { userId: mgr.id },
    body: { required: true },
  });
  check(
    "owner switches a manager's 2-step ON",
    !tg.err && (await fresh(mgr.id)).twofaRequired === true,
    tg.err?.message,
  );
  const staleMgr = await throwsWith(async () => {
    const req: any = {
      header: (n: string) =>
        n.toLowerCase() === "authorization" ? `Bearer ${l0.token}` : undefined,
      originalUrl: "/api/v1/customers",
      method: "GET",
    };
    await authenticate(req, {} as any, () => {});
  });
  check(
    "...and the manager's old sessions end (must sign in again)",
    !!staleMgr,
  );
  const m1 = await authService.login(mgr.username, PW, "1.1.1.1", UA);
  check(
    "the manager now has to link an authenticator",
    !!m1.twoFactorSetupRequired,
  );
  const mb = await call(C.setupBeginHandler, {
    body: { setupToken: m1.setupToken },
  });
  const mgrSecret = unspace(mb.data.secret);
  const mc = await call(C.setupConfirmHandler, {
    body: { setupToken: m1.setupToken, code: codeNow(mgrSecret) },
  });
  check(
    "manager links it and is signed in",
    !mc.err && !!mc.data.token && mc.data.trustedDevice === null,
    mc.err?.message,
  );

  const off = await call(C.setRequiredHandler, {
    user: ownerUser,
    params: { userId: mgr.id },
    body: { required: false },
  });
  const m2 = await authService.login(mgr.username, PW, "1.1.1.1", UA);
  const mAfterOff = await fresh(mgr.id);
  check(
    "owner switches it OFF: no code asked any more",
    !off.err && !!m2.token,
  );
  check(
    "...the linked authenticator is kept (paused)",
    !!mAfterOff.twofaSecret && !!mAfterOff.twofaConfirmedAt,
  );
  const on = await call(C.setRequiredHandler, {
    user: ownerUser,
    params: { userId: mgr.id },
    body: { required: true },
  });
  const m3 = await authService.login(mgr.username, PW, "1.1.1.1", UA);
  check(
    "switched ON again: asks a code (not a new setup)",
    !on.err && !!m3.twoFactorRequired && !m3.twoFactorSetupRequired,
  );
  await User.update({ twofaLastStep: null }, { where: { id: mgr.id } });
  const m3v = await call(C.verifyHandler, {
    body: { challengeToken: m3.challengeToken, code: codeNow(mgrSecret) },
  });
  check(
    "...and the SAME authenticator app still works",
    !m3v.err && !!m3v.data.token,
    m3v.err?.message,
  );

  // who may do what
  const tgOther = await call(C.setRequiredHandler, {
    user: ownerUser,
    params: { userId: mgrOther.id },
    body: { required: true },
  });
  check(
    "owner cannot touch another company's person (not found)",
    tgOther.err?.statusCode === 404,
  );
  const tgCash = await call(C.setRequiredHandler, {
    user: ownerUser,
    params: { userId: cash.id },
    body: { required: true },
  });
  check(
    "owner cannot switch it on for a cashier",
    tgCash.err?.statusCode === 400,
  );
  const tgOwner = await call(C.setRequiredHandler, {
    user: actor(owner2, "tenant_super_admin"),
    params: { userId: owner2.id },
    body: { required: true },
  });
  check("an owner cannot use the staff switch on themselves", !!tgOwner.err);
  const tgMgrSelf = await call(C.setRequiredHandler, {
    user: actor(mgr, "location_admin"),
    params: { userId: mgr.id },
    body: { required: false },
  });
  check(
    "a manager cannot switch their own off through the admin route",
    !!tgMgrSelf.err,
  );

  // platform support overrides
  const platUser2 = actor(plat2, "platform_admin");
  const ptog = await call(C.setRequiredHandler, {
    user: platUser2,
    params: { userId: owner.id },
    body: { required: true },
  });
  check(
    "platform admin switches an OWNER's 2-step ON",
    !ptog.err && (await fresh(owner.id)).twofaRequiredBy === "platform",
    ptog.err?.message,
  );
  const pforced = await call(C.setRequiredHandler, {
    user: platUser2,
    params: { userId: mgr2.id },
    body: { required: true },
  });
  const ownerTry = await call(C.setRequiredHandler, {
    user: ownerUser,
    params: { userId: mgr2.id },
    body: { required: false },
  });
  check(
    "owner cannot undo what platform support enforced",
    !pforced.err && ownerTry.err?.statusCode === 403,
  );
  const ptogOff = await call(C.setRequiredHandler, {
    user: platUser2,
    params: { userId: owner.id },
    body: { required: false },
  });
  const lo3 = await authService.login(owner.username, PW, "1.1.1.1", UA);
  check(
    "platform admin switches the owner OFF: no code asked",
    !ptogOff.err && !!lo3.token,
  );

  // reset
  const rsOwner = await call(C.resetHandler, {
    user: ownerUser,
    params: { userId: mgr.id },
  });
  const mgrReset = await fresh(mgr.id);
  check(
    "owner resets a manager's authenticator (lost phone)",
    !rsOwner.err && !mgrReset.twofaSecret && mgrReset.twofaRequired === true,
    rsOwner.err?.message,
  );
  const m4 = await authService.login(mgr.username, PW, "1.1.1.1", UA);
  check(
    "...the requirement stays: manager links a new one",
    !!m4.twoFactorSetupRequired,
  );

  // bulk
  await User.update(
    { twofaRequired: false, twofaRequiredBy: null },
    { where: { id: { [Op.in]: [mgr.id, mgr2.id] } } },
  );
  const bulk = await call(C.setManagersRequiredHandler, {
    user: ownerUser,
    body: { required: true },
  });
  check(
    "one switch turns it on for all managers of the company",
    !bulk.err &&
      bulk.data.changed === 2 &&
      (await fresh(mgr.id)).twofaRequired &&
      (await fresh(mgr2.id)).twofaRequired &&
      !(await fresh(cash.id)).twofaRequired,
    bulk.err?.message,
  );
  check(
    "...and never the other company's",
    !(await fresh(mgrOther.id)).twofaRequired,
  );
  const bulkOff = await call(C.setManagersRequiredHandler, {
    user: ownerUser,
    body: { required: false },
  });
  check(
    "...and one switch turns it off",
    !bulkOff.err && !(await fresh(mgr.id)).twofaRequired,
  );

  // status list
  const lst = await call(C.usersStatusHandler, {
    user: ownerUser,
    query: { ids: [mgr.id, mgrOther.id, cash.id].join(",") },
  });
  check(
    "staff status list: own company only, cashier marked unsupported",
    lst.data.length === 2 &&
      lst.data.find((r: any) => r.userId === cash.id)?.supported === false,
  );

  // ---------- change my phone (self-service) -----------------------------------------
  const swap = await mkUser(
    t1.id,
    "location_admin",
    `swp${stamp}`,
    PW,
    [loc.id],
    { twofaRequired: true, twofaRequiredBy: "owner" },
  );
  const sw1 = await authService.login(swap.username, PW, "1.1.1.1", UA);
  const swb = await call(C.setupBeginHandler, {
    body: { setupToken: sw1.setupToken },
  });
  const oldSecret = unspace(swb.data.secret);
  const swc = await call(C.setupConfirmHandler, {
    body: {
      setupToken: sw1.setupToken,
      code: codeNow(oldSecret),
      trustDevice: true,
    },
  });
  const oldCodes: string[] = swc.data.recoveryCodes;
  const swTrust = swc.data.trustedDevice.token;
  const swSid = verifyAuthToken(swc.data.token).sid;
  const otherLogin = await authService.login(swap.username, PW, "1.1.1.1", UA, {
    trustedDevice: swTrust,
  });
  const swUser = actor(swap, "location_admin", swSid);
  check(
    "setup (forced by owner): person is linked, with a remembered device",
    !!swc.data.token && !!otherLogin.token,
  );

  // a remembered device skips the code at sign-in, but NEVER for changing the phone
  const noProof = await call(C.replaceBeginHandler, {
    user: swUser,
    body: { password: PW, code: "" },
  });
  check(
    "changing the phone ALWAYS needs a code, even on a remembered device",
    !!noProof.err && noProof.err.statusCode === 400,
  );
  const badPw = await call(C.replaceBeginHandler, {
    user: swUser,
    body: { password: "nope", code: codeNow(oldSecret, 1) },
  });
  check("...and the password", badPw.err?.statusCode === 401);
  const badCode = await call(C.replaceBeginHandler, {
    user: swUser,
    body: { password: PW, code: "000002" },
  });
  check("...and a correct code", badCode.err?.statusCode === 401);
  const noBegin = await call(C.replaceConfirmHandler, {
    user: swUser,
    body: { code: "123456" },
  });
  check(
    "confirming without starting is refused",
    noBegin.err?.statusCode === 400,
  );

  await User.update(
    { twofaFailedCount: 0, twofaLockedUntil: null, twofaLastStep: null },
    { where: { id: swap.id } },
  );
  const rb = await call(C.replaceBeginHandler, {
    user: swUser,
    body: { password: PW, code: codeNow(oldSecret, 1) },
  });
  check(
    "password + current code -> a new QR and key",
    !rb.err &&
      /^[A-Z2-7 ]+$/.test(rb.data.secret) &&
      String(rb.data.qrDataUrl).startsWith("data:image/png"),
    rb.err?.message,
  );
  const newSecret = unspace(rb.data.secret);
  check("the new key is different from the old one", newSecret !== oldSecret);
  const mid = await fresh(swap.id);
  check(
    "the OLD phone is still the active one until the new one is proved",
    mid.twofaSecret !== mid.twofaPendingSecret && !!mid.twofaPendingSecret,
  );
  await User.update({ twofaLastStep: null }, { where: { id: swap.id } });
  const midLogin = await authService.login(swap.username, PW, "1.1.1.1", UA);
  const midOk = await call(C.verifyHandler, {
    body: { challengeToken: midLogin.challengeToken, code: codeNow(oldSecret) },
  });
  check(
    "abandoning half-way is safe: the old phone still signs in",
    !midOk.err && !!midOk.data.token,
    midOk.err?.message,
  );

  const cWrong = await call(C.replaceConfirmHandler, {
    user: swUser,
    body: { code: "000003" },
  });
  check(
    "a wrong code from the new phone is refused",
    cWrong.err?.statusCode === 401,
  );
  const swOk = await call(C.replaceConfirmHandler, {
    user: swUser,
    body: { code: codeNow(newSecret) },
  });
  check(
    "the first code from the new phone makes it active (8 new recovery codes)",
    !swOk.err && swOk.data.recoveryCodes.length === 8,
    swOk.err?.message,
  );
  const after = await fresh(swap.id);
  check(
    "...pending is cleared and the new key is stored sealed",
    after.twofaPendingSecret === null && !after.twofaSecret.includes(newSecret),
  );
  const oldTrustLogin = await authService.login(
    swap.username,
    PW,
    "1.1.1.1",
    UA,
    { trustedDevice: swTrust },
  );
  check(
    "remembered devices stop working after a phone change",
    !oldTrustLogin.token && oldTrustLogin.twoFactorRequired,
  );
  await User.update({ twofaLastStep: null }, { where: { id: swap.id } });
  const oldPhone = await call(C.verifyHandler, {
    body: {
      challengeToken: oldTrustLogin.challengeToken,
      code: codeNow(oldSecret),
    },
  });
  check("the OLD phone no longer works", oldPhone.err?.statusCode === 401);
  const oldRc = await call(C.verifyHandler, {
    body: { challengeToken: oldTrustLogin.challengeToken, code: oldCodes[0] },
  });
  check("old recovery codes no longer work", oldRc.err?.statusCode === 401);
  await User.update(
    { twofaFailedCount: 0, twofaLockedUntil: null, twofaLastStep: null },
    { where: { id: swap.id } },
  );
  const newPhone = await call(C.verifyHandler, {
    body: {
      challengeToken: oldTrustLogin.challengeToken,
      code: codeNow(newSecret, 1),
    },
  });
  check(
    "the NEW phone signs in",
    !newPhone.err && !!newPhone.data.token,
    newPhone.err?.message,
  );
  const stillRequired = await fresh(swap.id);
  check(
    "the owner's requirement is unchanged by the swap",
    stillRequired.twofaRequired === true &&
      stillRequired.twofaRequiredBy === "owner",
  );

  // lost phone: a recovery code is accepted as the proof, then a new phone is linked
  const newRc: string[] = swOk.data.recoveryCodes;
  await User.update(
    { twofaFailedCount: 0, twofaLockedUntil: null },
    { where: { id: swap.id } },
  );
  const rb2 = await call(C.replaceBeginHandler, {
    user: swUser,
    body: { password: PW, code: newRc[0] },
  });
  check(
    "lost phone: password + a recovery code starts the swap",
    !rb2.err && !!rb2.data.secret,
    rb2.err?.message,
  );
  const rb2b = await call(C.replaceBeginHandler, {
    user: swUser,
    body: { password: PW, code: newRc[0] },
  });
  check("...and that recovery code is used up", rb2b.err?.statusCode === 401);
  const secret3 = unspace(rb2.data.secret);
  await User.update({ twofaLastStep: null }, { where: { id: swap.id } });
  const c3 = await call(C.replaceConfirmHandler, {
    user: swUser,
    body: { code: codeNow(secret3) },
  });
  check(
    "...and the replacement phone is linked",
    !c3.err && c3.data.recoveryCodes.length === 8,
    c3.err?.message,
  );

  // platform admin (mandatory) can swap on their own, without another admin
  await User.update(
    { twofaFailedCount: 0, twofaLockedUntil: null, twofaLastStep: null },
    { where: { id: plat.id } },
  );
  const pw1 = await authService.login(plat.username, PW, "1.1.1.1", UA, {
    scope: "platform",
  });
  const pwb = await call(C.setupBeginHandler, {
    body: { setupToken: pw1.setupToken },
  });
  const pwSecret = unspace(pwb.data.secret);
  await call(C.setupConfirmHandler, {
    body: { setupToken: pw1.setupToken, code: codeNow(pwSecret) },
  });
  await User.update({ twofaLastStep: null }, { where: { id: plat.id } });
  const prb = await call(C.replaceBeginHandler, {
    user: platUser,
    body: { password: PW, code: codeNow(pwSecret) },
  });
  const pNew = unspace(prb.data.secret);
  const prc = await call(C.replaceConfirmHandler, {
    user: platUser,
    body: { code: codeNow(pNew) },
  });
  const pst = await call(C.statusHandler, { user: platUser });
  check(
    "a platform admin can change their own phone (no other admin needed)",
    !prb.err && !prc.err && pst.data.linked && pst.data.mandatory,
    prb.err?.message || prc.err?.message,
  );

  // reset also clears a half-finished swap
  await call(C.replaceBeginHandler, {
    user: swUser,
    body: { password: PW, code: "000000" },
  });
  await User.update(
    { twofaPendingSecret: totp.sealSecret("JBSWY3DPEHPK3PXP") },
    { where: { id: swap.id } },
  );
  await tf.wipe(swap.id);
  check(
    "a reset also clears a half-finished phone swap",
    (await fresh(swap.id)).twofaPendingSecret === null,
  );

  // password change ends remembered devices
  await User.update(
    { twofaRequired: true, twofaRequiredBy: "self" },
    { where: { id: owner.id } },
  );
  const ownerSetup = await authService.login(owner.username, PW, "1.1.1.1", UA);
  const ob = await call(C.setupBeginHandler, {
    body: { setupToken: ownerSetup.setupToken },
  });
  const oc = await call(C.setupConfirmHandler, {
    body: {
      setupToken: ownerSetup.setupToken,
      code: codeNow(unspace(ob.data.secret)),
      trustDevice: true,
    },
  });
  const trustOwner = oc.data.trustedDevice.token;
  check(
    "owner gets a 30-day remembered device",
    oc.data.trustedDevice.days === 30,
  );
  const skip = await authService.login(owner.username, PW, "1.1.1.1", UA, {
    trustedDevice: trustOwner,
  });
  check("remembered device skips the code for the owner", !!skip.token);
  await authService.changePassword(owner.id, PW, "Another-Horse-9");
  const afterPw = await authService.login(
    owner.username,
    "Another-Horse-9",
    "1.1.1.1",
    UA,
    { trustedDevice: trustOwner },
  );
  check(
    "changing the password ends remembered devices",
    !afterPw.token && afterPw.twoFactorRequired,
  );

  // ---------- platform can switch every owner / everyone of a company ---------------------
  const bOwn = await call(C.setManagersRequiredHandler, {
    user: platUser2,
    body: { required: true, audience: "owners", tenantId: t1.id },
  });
  const ownerRow = await fresh(owner.id);
  check(
    "platform admin switches all OWNERS of a company (managers untouched)",
    !bOwn.err &&
      bOwn.data.changed === 1 &&
      ownerRow.twofaRequiredBy === "platform" &&
      !(await fresh(mgr.id)).twofaRequired,
    bOwn.err?.message,
  );
  const bAll = await call(C.setManagersRequiredHandler, {
    user: platUser2,
    body: { required: true, audience: "all", tenantId: t1.id },
  });
  check(
    "...or EVERYONE of the company (not cashiers)",
    !bAll.err &&
      bAll.data.changed === 4 &&
      !(await fresh(cash.id)).twofaRequired,
    bAll.err?.message,
  );
  const bOwnerTry = await call(C.setManagersRequiredHandler, {
    user: actor(owner, "tenant_super_admin"),
    body: { required: false, audience: "owners" },
  });
  check(
    "a company owner cannot use the owners/all switch",
    bOwnerTry.err?.statusCode === 403,
  );
  const bBad = await call(C.setManagersRequiredHandler, {
    user: platUser2,
    body: { required: true, audience: "x", tenantId: t1.id },
  });
  check("a bad audience is refused", bBad.err?.statusCode === 400);
  await call(C.setManagersRequiredHandler, {
    user: platUser2,
    body: { required: false, audience: "all", tenantId: t1.id },
  });
  check(
    "...and switched off again for everyone",
    !(await fresh(owner.id)).twofaRequired &&
      !(await fresh(mgr.id)).twofaRequired,
  );

  // the owner chose 2-step again (the audience tests above switched everyone off)
  await User.update(
    { twofaRequired: true, twofaRequiredBy: "self" },
    { where: { id: owner.id } },
  );

  // kill switches
  process.env.TWOFA_PLATFORM = "off";
  const ks1 = await authService.login(plat.username, PW, "1.1.1.1", UA, {
    scope: "platform",
  });
  check("TWOFA_PLATFORM=off drops only the platform requirement", !!ks1.token);
  const stillOwner = await authService.login(
    owner.username,
    "Another-Horse-9",
    "1.1.1.1",
    UA,
  );
  check(
    "...an owner who chose 2-step is still asked",
    !!stillOwner.twoFactorRequired,
  );
  delete process.env.TWOFA_PLATFORM;
  process.env.TWOFA = "off";
  const ks2 = await authService.login(
    owner.username,
    "Another-Horse-9",
    "1.1.1.1",
    UA,
  );
  const ks3 = await authService.login(plat.username, PW, "1.1.1.1", UA, {
    scope: "platform",
  });
  check(
    "TWOFA=off: nobody is asked anything (emergency switch)",
    !!ks2.token && !!ks3.token,
  );
  delete process.env.TWOFA;

  // ---------- phase 4: desktop session length, staff remembered devices, lost laptop ----------
  const ELECTRON_UA =
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) GameOn-Cashier/1.7.0 Chrome/120 Electron/30.0 Safari/537.36";
  const life = (tok: string) => {
    const d: any = jwt.decode(tok);
    return d.exp - d.iat;
  };
  delete process.env.SESSION_TTL_DESKTOP;
  const dw0 = await authService.login(cash.username, PW, "1.1.1.1", UA);
  const dd0 = await authService.login(
    cash.username,
    PW,
    "1.1.1.1",
    ELECTRON_UA,
  );
  check(
    "desktop session length NOT set: desktop = website (unchanged)",
    life(dw0.token) === life(dd0.token),
  );
  process.env.SESSION_TTL_DESKTOP = "3d";
  const dw1 = await authService.login(cash.username, PW, "1.1.1.1", UA);
  const dd1 = await authService.login(
    cash.username,
    PW,
    "1.1.1.1",
    ELECTRON_UA,
  );
  check(
    "SESSION_TTL_DESKTOP=3d: the desktop app gets 3 days",
    life(dd1.token) === 3 * 86400,
  );
  check("...the website is untouched", life(dw1.token) === life(dw0.token));
  const sRow = await UserSession.findByPk((jwt.decode(dd1.token) as any).sid);
  check(
    "...and the stored session expires with it",
    !!sRow &&
      Math.abs(
        new Date(sRow.expiresAt).getTime() - (Date.now() + 3 * 86400_000),
      ) < 120_000,
  );
  const rf = await authService.refreshToken(dd1.token);
  check(
    "...and a refresh keeps the desktop length",
    life(rf.token) === 3 * 86400,
  );
  const rfw = await authService.refreshToken(dw1.token);
  check(
    "...while a website refresh stays normal",
    life(rfw.token) === life(dw0.token),
  );
  for (const bad of ["banana", "0d", "999d", "-1d", "3 days", ""]) {
    process.env.SESSION_TTL_DESKTOP = bad;
    const t = await authService.login(
      cash.username,
      PW,
      "1.1.1.1",
      ELECTRON_UA,
    );
    if (life(t.token) !== life(dw0.token))
      check(`a bad SESSION_TTL_DESKTOP (${bad}) is ignored`, false);
  }
  check(
    "bad SESSION_TTL_DESKTOP values are ignored (banana, 0d, 999d, -1d, '3 days', empty)",
    true,
  );
  process.env.SESSION_TTL_DESKTOP = "12h";
  const d12 = await authService.login(
    cash.username,
    PW,
    "1.1.1.1",
    ELECTRON_UA,
  );
  check("12h works too", life(d12.token) === 12 * 3600);
  delete process.env.SESSION_TTL_DESKTOP;

  // owner looks after a manager's remembered devices
  const p4m = await mkUser(
    t1.id,
    "location_admin",
    `p4m${stamp}`,
    PW,
    [loc.id],
    { twofaRequired: true, twofaRequiredBy: "owner" },
  );
  const p4mOther = await mkUser(t2.id, "location_admin", `p4o${stamp}`, PW);
  const p4Owner = actor(owner, "tenant_super_admin");
  const p4Other = actor(owner2, "tenant_super_admin");
  const sec = totp.newSecret ? totp.newSecret() : "JBSWY3DPEHPK3PXP";
  await User.update(
    { twofaSecret: totp.sealSecret(sec), twofaConfirmedAt: new Date() },
    { where: { id: p4m.id } },
  );
  const p4mFresh = await fresh(p4m.id);
  const td1 = await tf.createTrustedDevice(
    p4mFresh,
    "location_admin",
    "5.5.5.5",
    ELECTRON_UA,
  );
  const td2 = await tf.createTrustedDevice(
    p4mFresh,
    "location_admin",
    "6.6.6.6",
    UA,
  );
  const l1 = await call(SC_TRUSTED_LIST, {
    user: p4Owner,
    params: { userId: p4m.id },
  });
  check(
    "owner lists a manager's remembered devices",
    !l1.err && l1.data.length === 2,
    l1.err?.message,
  );
  const l2 = await call(SC_TRUSTED_LIST, {
    user: p4Other,
    params: { userId: p4m.id },
  });
  check(
    "...another company's owner cannot (not found)",
    l2.err?.statusCode === 404,
  );
  const l3 = await call(SC_TRUSTED_LIST, {
    user: p4Owner,
    params: { userId: cash.id },
  });
  check(
    "...cashiers have no remembered devices (clear refusal)",
    l3.err?.statusCode === 400,
  );
  const l4 = await call(SC_TRUSTED_LIST, {
    user: platUser2,
    params: { userId: p4m.id },
  });
  check("...platform admin can list too", !l4.err && l4.data.length === 2);
  const stillSkips = await authService.login(p4m.username, PW, "1.1.1.1", UA, {
    trustedDevice: td1.token,
  });
  check(
    "before removal: the remembered device skips the code",
    !!stillSkips.token,
  );
  const oneId =
    l1.data.find((d: any) => /desktop/i.test(d.label || ""))?.id ||
    l1.data[0].id;
  const rm = await call(SC_TRUSTED_DEL, {
    user: p4Owner,
    params: { userId: p4m.id, id: oneId },
  });
  check("owner removes ONE remembered device", !rm.err, rm.err?.message);
  const rm2 = await call(SC_TRUSTED_DEL, {
    user: p4Owner,
    params: { userId: p4m.id, id: oneId },
  });
  check("...removing it twice is a clean 404", rm2.err?.statusCode === 404);
  const rm3 = await call(SC_TRUSTED_DEL, {
    user: p4Other,
    params: { userId: p4m.id, id: l1.data[0].id },
  });
  check("...another company cannot remove it", rm3.err?.statusCode === 404);
  const after1 = await authService.login(p4m.username, PW, "1.1.1.1", UA, {
    trustedDevice: td1.token,
  });
  const after2 = await authService.login(p4m.username, PW, "1.1.1.1", UA, {
    trustedDevice: td2.token,
  });
  const removedOne =
    [after1, after2].filter((x: any) => x.twoFactorRequired).length === 1;
  check("exactly the removed device is asked for a code again", removedOne);

  // "laptop lost"
  const loginM = await authService.login(p4m.username, PW, "1.1.1.1", UA, {
    trustedDevice: [td1, td2].find(
      (t: any, i: number) => [after1, after2][i].token,
    )!.token,
  });
  check("manager is signed in on a remembered device", !!loginM.token);
  const tv0 = (await fresh(p4m.id)).tokenVersion;
  const lostOther = await call(SC.lostDeviceHandler, {
    user: p4Other,
    params: { userId: p4m.id },
  });
  check(
    "lost device: another company's owner cannot (not found)",
    lostOther.err?.statusCode === 404,
  );
  const lostSelf = await call(SC.lostDeviceHandler, {
    user: p4Owner,
    params: { userId: owner.id },
  });
  check("...nobody uses it on themselves", lostSelf.err?.statusCode === 400);
  const lost = await call(SC.lostDeviceHandler, {
    user: p4Owner,
    params: { userId: p4m.id },
  });
  check(
    "owner marks the manager's laptop as lost",
    !lost.err && lost.data.count >= 1,
    lost.err?.message,
  );
  check(
    "...every token they hold stops working (token version bumped)",
    (await fresh(p4m.id)).tokenVersion === tv0 + 1,
  );
  const liveSess = await UserSession.count({
    where: { userId: p4m.id, revokedAt: null },
  });
  check("...every session is ended", liveSess === 0);
  const liveTrust = await tf.listTrustedDevices(p4m.id);
  check("...and every remembered device is gone", liveTrust.length === 0);
  const afterLost = await authService.login(p4m.username, PW, "1.1.1.1", UA, {
    trustedDevice: td2.token,
  });
  check(
    "...so the stolen laptop is asked for the code again",
    !afterLost.token && afterLost.twoFactorRequired,
  );
  const lostAudit = await AuditLog.count({
    where: { actorId: owner.id, entityId: p4m.id },
  });
  check("...and it is written to the audit log", lostAudit >= 1);
  const lostCash = await call(SC.lostDeviceHandler, {
    user: p4Owner,
    params: { userId: cash.id },
  });
  check(
    "a cashier's lost laptop works too (sessions end)",
    !lostCash.err,
    lostCash.err?.message,
  );
  const lostPlat = await call(SC.lostDeviceHandler, {
    user: p4Owner,
    params: { userId: plat.id },
  });
  check(
    "an owner cannot touch a platform admin (not found)",
    lostPlat.err?.statusCode === 404,
  );
  check(
    "the other company's person was never touched",
    (await fresh(p4mOther.id)).tokenVersion === 0,
  );

  // deleted user rows
  await tf.purgeUser(owner.id);
  const left = await sequelize.query(
    "SELECT COUNT(*) AS c FROM user_recovery_codes WHERE user_id = :u",
    { replacements: { u: owner.id } },
  );
  check(
    "a deleted user's recovery codes are removed",
    Number(left[0][0].c) === 0,
  );
}

async function cleanup() {
  try {
    await new Promise((r) => setTimeout(r, 600));
    if (created.users.length) {
      const ids = created.users;
      for (const t of ["user_recovery_codes", "user_trusted_devices"]) {
        await sequelize.query(`DELETE FROM ${t} WHERE user_id IN (:ids)`, {
          replacements: { ids },
        });
      }
      await UserSession.destroy({ where: { userId: { [Op.in]: ids } } });
      await AuditLog.destroy({ where: { actorId: { [Op.in]: ids } } });
      await LoginLog.destroy({ where: { userId: { [Op.in]: ids } } });
      await UserLocation.destroy({ where: { userId: { [Op.in]: ids } } });
      await User.destroy({ where: { id: { [Op.in]: ids } } });
    }
    if (created.locations.length)
      await Location.destroy({ where: { id: { [Op.in]: created.locations } } });
    if (created.tenants.length) {
      await AuditLog.destroy({
        where: { tenantId: { [Op.in]: created.tenants } },
      });
      await Tenant.destroy({ where: { id: { [Op.in]: created.tenants } } });
    }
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
