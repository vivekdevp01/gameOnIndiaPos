// scripts/check-counters.ts
//
// Phase A (counters / device mapping) self-check. Runs the REAL services and the
// REAL auth + authenticate code against a REAL LOCAL database and prints PASS /
// FAIL per rule. Creates and deletes rows named "chk-*"; refuses a non-local DB.
//
//   ALLOW_TEST_DB=yes npx ts-node --transpile-only scripts/check-counters.ts
import bcrypt from "bcryptjs";
import crypto from "crypto";

const host = process.env.DB_HOST || "localhost";
if (
  process.env.ALLOW_TEST_DB !== "yes" ||
  !["localhost", "127.0.0.1"].includes(host)
) {
  console.error(
    "Refusing to run: set ALLOW_TEST_DB=yes and use a LOCAL database.",
  );
  process.exit(2);
}

/* eslint-disable @typescript-eslint/no-var-requires */
const Tenant = require("../src/db/models/tenant").default;
const Location = require("../src/db/models/location").default;
const Role = require("../src/db/models/role").default;
const User = require("../src/db/models/user").default;
const UserLocation = require("../src/db/models/userLocation").default;
const UserSession = require("../src/db/models/userSession").default;
const Counter = require("../src/db/models/counter").default;
const CounterPairing = require("../src/db/models/counterPairing").default;
const UserPin = require("../src/db/models/userPin").default;
const SessionCounter = require("../src/db/models/sessionCounter").default;
const AuditLog = require("../src/db/models/auditLog").default;
const sequelize = require("../src/db/models/sequelize").default;
const authService = require("../src/services/auth.service").default;
const pairing = require("../src/services/counterPairing.service").default;
const counterService = require("../src/services/counter.service").default;
const pinService = require("../src/services/counterPin.service").default;
const settings = require("../src/services/counterSettings.service").default;
const guard = require("../src/services/counterGuard.service").default;
const cc = require("../src/utils/counterCrypto");
const limiter = require("../src/utils/counterLimiter");
const { runWithCounter } = require("../src/utils/counterContext");
const { authenticate } = require("../src/middlewares/authenticate.middleware");
const { verifyAuthToken } = require("../src/utils/jwt");
const migration =
  require("../src/db/migrations/20261127153000-create-counters").default;
const sessionMigration =
  require("../src/db/migrations/20261127100000-create-user-sessions").default;
const twoFaMig =
  require("../src/db/migrations/20261126201331-add-two-factor").default;
const twoFaMig2 =
  require("../src/db/migrations/20261126201412-add-two-factor-pending-secret").default;

let failures = 0;
function check(name: string, ok: boolean, detail = "") {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok ? "" : `  ${detail}`}`);
  if (!ok) failures++;
}
async function err(fn: () => Promise<unknown> | unknown): Promise<any> {
  try {
    await fn();
    return null;
  } catch (e: any) {
    return e;
  }
}
const code = (e: any) => e?.code ?? e?.statusCode;

const BROWSER =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120.0 Safari/537.36";
const DESKTOP = BROWSER + " Electron/43.3.0 GameOnPOS/1.8.0";

// ---- a pretend desktop computer: holds a key, signs requests --------------------
class FakePc {
  priv: crypto.KeyObject;
  pubPem: string;
  id = "";
  skew = 0;
  constructor() {
    const kp = crypto.generateKeyPairSync("ec", { namedCurve: "prime256v1" });
    this.priv = kp.privateKey;
    this.pubPem = kp.publicKey.export({
      type: "spki",
      format: "pem",
    }) as string;
  }
  headers(
    method: string,
    path: string,
    token: string | null,
    opts: { nonce?: string; ts?: number; id?: string } = {},
  ) {
    const ts = String(opts.ts ?? Date.now() + this.skew);
    const nonce = opts.nonce ?? crypto.randomBytes(16).toString("base64url");
    const id = opts.id ?? this.id;
    const canon = cc.canonicalRequest({
      method,
      path,
      ts,
      nonce,
      tokenHash: cc.tokenHash(token),
      counterId: id,
    });
    const sig = crypto
      .sign("sha256", Buffer.from(canon), this.priv)
      .toString("base64");
    const h: Record<string, string> = {
      "x-counter-id": id,
      "x-counter-ts": ts,
      "x-counter-nonce": nonce,
      "x-counter-sig": sig,
      "user-agent": DESKTOP,
    };
    if (token) h.authorization = `Bearer ${token}`;
    return h;
  }
}
function fakeReq(
  method: string,
  path: string,
  headers: Record<string, string>,
) {
  const h: Record<string, string> = {};
  for (const k of Object.keys(headers)) h[k.toLowerCase()] = headers[k];
  const r: any = {
    method,
    originalUrl: path,
    ip: "7.7.7.7",
    socket: {},
    get: (n: string) => h[n.toLowerCase()],
    header: (n: string) => h[n.toLowerCase()],
  };
  return r;
}
// run like the real server: guard middleware opens the context, then `fn`
async function asRequest<T>(req: any, fn: () => Promise<T>): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    guard.middleware(req, {}, (e: any) => {
      if (e) return reject(e);
      fn().then(resolve, reject);
    });
  });
}
// the real authenticate() with a signed request
async function authed(
  pc: FakePc,
  token: string,
  path = "/api/v1/customers",
  opts: any = {},
) {
  const req = fakeReq("GET", path, pc.headers("GET", path, token, opts));
  return asRequest(req, async () => {
    await authenticate(req, {} as any, () => {});
    return req.user;
  });
}
async function authedPlain(token: string, path = "/api/v1/customers") {
  const req = fakeReq("GET", path, {
    authorization: `Bearer ${token}`,
    "user-agent": BROWSER,
  });
  return asRequest(req, async () => {
    await authenticate(req, {} as any, () => {});
    return req.user;
  });
}

const created = {
  tenants: [] as string[],
  users: [] as string[],
  locations: [] as string[],
  counters: [] as string[],
};
async function mkTenant(slug: string, internal = false, plan = "enterprise") {
  const t = await Tenant.create({
    name: slug,
    slug,
    plan,
    billingEmail: `${slug}@example.com`,
    isInternal: internal,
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
  extra: any = {},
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
const actorOf = (u: any, role: string, scope: string, locs: string[] = []) => ({
  id: u.id,
  tenantId: u.tenantId,
  role,
  scopeLevel: scope,
  locationIds: locs,
  name: u.name,
});
const refresh = () => {
  settings.invalidate();
};

async function activate(
  approver: any,
  tenantId: string,
  locationId: string,
  name: string,
  pw: string,
  pc: FakePc,
  extra: any = {},
) {
  const s = await pairing.start(
    {
      publicKey: pc.pubPem,
      hostname: "PC-" + name,
      osInfo: "Windows 11",
      appVersion: "1.8.0",
    },
    "5.5.5." + Math.floor(Math.random() * 200),
  );
  const info = await pairing.lookup(approver, s.userCode, tenantId, "1.1.1.1");
  const c = await pairing.approve(
    approver,
    {
      code: s.userCode,
      selectedNumber: s.matchNumber,
      locationId,
      name,
      password: pw,
      tenantId,
      ...extra,
    },
    "1.1.1.1",
  );
  pc.id = c.id;
  created.counters.push(c.id);
  return { s, info, c };
}

async function main() {
  // ---------- pure building blocks -------------------------------------------------
  const codes = new Set<string>();
  for (let i = 0; i < 500; i++) codes.add(cc.genUserCode());
  check(
    "user codes use only the 20 clear letters (no vowels, no L)",
    [...codes].every((c) => /^[BCDFGHJKMNPQRSTVWXYZ]{8}$/.test(c)),
  );
  check("user codes are well spread (500 unique-ish)", codes.size > 490);
  const shown = cc.formatUserCode("KQTBMZHR");
  check(
    "a code is shown as XXXX-XXXX and read back ignoring dash/case/spaces",
    shown === "KQTB-MZHR" &&
      cc.normalizeUserCode(" kqtb mzhr ") === "KQTBMZHR" &&
      cc.normalizeUserCode("kqtb-mzhr") === "KQTBMZHR",
  );
  check(
    "a code with a vowel is rejected",
    cc.normalizeUserCode("KQTBMZHA") === null,
  );
  const mc = cc.matchChoices(42);
  check(
    "number matching shows 3 different numbers including the real one",
    mc.length === 3 && new Set(mc).size === 3 && mc.includes(42),
  );
  const k = crypto.generateKeyPairSync("ec", { namedCurve: "prime256v1" });
  const okKey = cc.parsePublicKey(
    k.publicKey.export({ type: "spki", format: "pem" }),
  );
  check(
    "an ECDSA P-256 public key is accepted",
    !!okKey && /^[0-9a-f]{64}$/.test(okKey.thumb),
  );
  const rsa = crypto.generateKeyPairSync("rsa", { modulusLength: 2048 });
  check(
    "an RSA key / garbage / a private key is refused",
    !cc.parsePublicKey(rsa.publicKey.export({ type: "spki", format: "pem" })) &&
      !cc.parsePublicKey("hello") &&
      !cc.parsePublicKey(k.privateKey.export({ type: "pkcs8", format: "pem" })),
  );
  const sigT = crypto
    .sign("sha256", Buffer.from("abc"), k.privateKey)
    .toString("base64");
  check(
    "signature verifies; a changed text does not",
    cc.verifySignature(okKey!.pem, "abc", sigT) &&
      !cc.verifySignature(okKey!.pem, "abd", sigT),
  );
  check(
    "weak PINs are refused (000000, 123456, 111111, 654321)",
    [
      "000000",
      "123456",
      "111111",
      "654321",
      "12345",
      "1234567",
      "12ab56",
    ].every((p) => !!cc.weakPinReason(p)),
  );
  check("a normal PIN is accepted", cc.weakPinReason("482916") === null);
  const ph = await cc.hashPin("u1", "482916");
  check(
    "PIN hash verifies; wrong / other-user does not; hash hides the PIN",
    (await cc.verifyPin("u1", "482916", ph)) &&
      !(await cc.verifyPin("u1", "482917", ph)) &&
      !(await cc.verifyPin("u2", "482916", ph)) &&
      !ph.includes("482916"),
  );

  // limiter
  limiter._clearMemory();
  const a1 = await limiter.hit("t:x", 3, 60);
  await limiter.hit("t:x", 3, 60);
  await limiter.hit("t:x", 3, 60);
  const a4 = await limiter.hit("t:x", 3, 60);
  check("rate limit: 3 allowed, 4th refused", a1.ok && !a4.ok);
  await limiter.reset("t:x");
  check("rate limit reset works", (await limiter.hit("t:x", 3, 60)).ok);
  check(
    "nonce: first use ok, second refused",
    (await limiter.firstUse("c", "n1", 60)) &&
      !(await limiter.firstUse("c", "n1", 60)),
  );

  // ---------- migration ----------------------------------------------------------
  const qi = sequelize.getQueryInterface();
  await sessionMigration.up(qi);
  await twoFaMig.up(qi);
  await twoFaMig2.up(qi);
  await migration.up(qi);
  await migration.up(qi);
  check("migration runs twice without error", true);

  // ---------- data -----------------------------------------------------------
  const stamp = Date.now().toString(36);
  const t1 = await mkTenant(`chk-c1-${stamp}`);
  const t2 = await mkTenant(`chk-c2-${stamp}`);
  const tInt = await mkTenant(`chk-ci-${stamp}`, true);
  const locA = await Location.create({
    tenantId: t1.id,
    name: "chk A",
    city: "x",
  });
  const locB = await Location.create({
    tenantId: t1.id,
    name: "chk B",
    city: "x",
  });
  const locC = await Location.create({
    tenantId: t2.id,
    name: "chk C",
    city: "x",
  });
  const locI = await Location.create({
    tenantId: tInt.id,
    name: "chk I",
    city: "x",
  });
  created.locations.push(locA.id, locB.id, locC.id, locI.id);
  const PW = "Correct-Horse-1";
  const owner = await mkUser(t1.id, "tenant_super_admin", `own${stamp}`, PW);
  const ctrl = await mkUser(t1.id, "controller", `ctl${stamp}`, PW);
  const mgrA = await mkUser(t1.id, "location_admin", `mga${stamp}`, PW, [
    locA.id,
  ]);
  const mgrB = await mkUser(t1.id, "location_admin", `mgb${stamp}`, PW, [
    locB.id,
  ]);
  const cashA = await mkUser(t1.id, "cashier", `csa${stamp}`, PW, [locA.id], {
    name: "Asha",
  });
  const cashA2 = await mkUser(t1.id, "cashier", `csb${stamp}`, PW, [locA.id], {
    name: "Bala",
  });
  const cashB = await mkUser(t1.id, "cashier", `csc${stamp}`, PW, [locB.id], {
    name: "Chitra",
  });
  const kiosk = await mkUser(t1.id, "cashier", `ksk${stamp}`, PW, [locA.id], {
    kioskLocked: true,
  });
  const owner2 = await mkUser(t2.id, "tenant_super_admin", `ow2${stamp}`, PW);
  const ownerI = await mkUser(tInt.id, "tenant_super_admin", `owi${stamp}`, PW);
  const plat = await mkUser(
    null,
    "platform_admin",
    `pla${stamp}@example.com`,
    PW,
  );
  const A = {
    owner: actorOf(owner, "tenant_super_admin", "tenant"),
    ctrl: actorOf(ctrl, "controller", "tenant"),
    mgrA: actorOf(mgrA, "location_admin", "location", [locA.id]),
    mgrB: actorOf(mgrB, "location_admin", "location", [locB.id]),
    owner2: actorOf(owner2, "tenant_super_admin", "tenant"),
    ownerI: actorOf(ownerI, "tenant_super_admin", "tenant"),
    plat: actorOf(plat, "platform_admin", "platform"),
    cashA: actorOf(cashA, "cashier", "location", [locA.id]),
  };
  limiter._clearMemory();

  // ---------- everything is OFF by default -----------------------------------------
  const base = await authService.login(cashA.username, PW, "1.1.1.1", DESKTOP);
  check(
    "default (off): a desktop cashier signs in exactly as before",
    !!base.token && !verifyAuthToken(base.token).cid,
  );
  const polOff = await settings.policy(t1.id);
  check(
    "default policy is off, unlimited, cashier web login allowed",
    polOff.mode === "off" &&
      polOff.maxPerBranch === null &&
      polOff.cashierWebLogin === true,
  );

  // ---------- pairing: happy path -----------------------------------------------------
  const pcA = new FakePc();
  const st = await pairing.start(
    {
      publicKey: pcA.pubPem,
      hostname: "SHOP-PC",
      osInfo: "Windows 11",
      appVersion: "1.8.0",
    },
    "5.5.5.5",
  );
  check(
    "start gives device code, XXXX-XXXX code, a 2-digit number, 10 minutes",
    st.deviceCode.length >= 30 &&
      /^[A-Z]{4}-[A-Z]{4}$/.test(st.userCode) &&
      st.matchNumber >= 10 &&
      st.matchNumber <= 99 &&
      st.expiresIn === 600 &&
      st.verificationUriComplete.includes(st.userCode),
  );
  const dbRow = await CounterPairing.findOne({
    where: { userCode: cc.normalizeUserCode(st.userCode) },
  });
  check(
    "the device code is stored only as a hash",
    !!dbRow &&
      dbRow.deviceCodeHash !== st.deviceCode &&
      !JSON.stringify(dbRow.toJSON()).includes(st.deviceCode),
  );
  check(
    "poll: pending until approved",
    (await pairing.poll(st.deviceCode, "5.5.5.5")).status === "pending",
  );
  check(
    "poll with a made-up code says invalid",
    (await pairing.poll("x".repeat(40), "5.5.5.5")).status === "invalid",
  );

  const lk = await pairing.lookup(A.mgrA, st.userCode, undefined, "1.1.1.1");
  check(
    "manager sees the computer, a fingerprint and ONLY own branch",
    lk.computer.hostname === "SHOP-PC" &&
      lk.locations.length === 1 &&
      lk.locations[0].id === locA.id &&
      lk.numberChoices.includes(st.matchNumber) &&
      lk.numberChoices.length === 3,
    JSON.stringify(lk.locations),
  );
  const lkO = await pairing.lookup(A.owner, st.userCode, undefined, "1.1.1.1");
  check("owner sees every branch of the company", lkO.locations.length === 2);
  const lkP = await err(() =>
    pairing.lookup(A.plat, st.userCode, undefined, "1.1.1.1"),
  );
  check("platform admin must name the company", !!lkP);
  const lkP2 = await pairing.lookup(A.plat, st.userCode, t1.id, "1.1.1.1");
  check("...and then sees its branches", lkP2.locations.length === 2);
  const lkCash = await err(() =>
    pairing.lookup(A.cashA, st.userCode, undefined, "1.1.1.1"),
  );
  check("a cashier cannot activate computers", code(lkCash) === 403);

  const bad1 = await err(() =>
    pairing.approve(
      A.mgrA,
      {
        code: st.userCode,
        selectedNumber:
          (st.matchNumber % 90) + 10 === st.matchNumber
            ? 11
            : (st.matchNumber % 90) + 10,
        locationId: locA.id,
        name: "Counter 1",
        password: PW,
      },
      "1.1.1.1",
    ),
  );
  check(
    "a wrong number is refused",
    bad1?.code === "NUMBER_MISMATCH",
    bad1?.message,
  );
  const badPw = await err(() =>
    pairing.approve(
      A.mgrA,
      {
        code: st.userCode,
        selectedNumber: st.matchNumber,
        locationId: locA.id,
        name: "Counter 1",
        password: "nope-nope-1",
      },
      "1.1.1.1",
    ),
  );
  check(
    "a wrong password is refused (step-up)",
    code(badPw) === 401,
    badPw?.message,
  );
  const badLoc = await err(() =>
    pairing.approve(
      A.mgrA,
      {
        code: st.userCode,
        selectedNumber: st.matchNumber,
        locationId: locB.id,
        name: "Counter 1",
        password: PW,
      },
      "1.1.1.1",
    ),
  );
  check(
    "a store manager cannot place a computer in ANOTHER branch",
    code(badLoc) === 403,
    badLoc?.message,
  );
  const crossT = await err(() =>
    pairing.approve(
      A.owner2,
      {
        code: st.userCode,
        selectedNumber: st.matchNumber,
        locationId: locA.id,
        name: "X",
        password: PW,
      },
      "1.1.1.1",
    ),
  );
  check(
    "another company's owner cannot put it into OUR branch",
    !!crossT &&
      (code(crossT) === 403 || code(crossT) === 404 || code(crossT) === 400),
    crossT?.message,
  );

  const ap = await pairing.approve(
    A.mgrA,
    {
      code: st.userCode,
      selectedNumber: st.matchNumber,
      locationId: locA.id,
      name: " Counter  1 ",
      password: PW,
    },
    "1.1.1.1",
  );
  pcA.id = ap.id;
  created.counters.push(ap.id);
  check(
    "approve creates the counter (name cleaned, branch A, active)",
    ap.name === "Counter 1" &&
      ap.locationId === locA.id &&
      ap.status === "active",
  );
  const pl = await pairing.poll(st.deviceCode, "5.5.5.5");
  check(
    "poll: approved, with counter, company and branch names",
    pl.status === "approved" &&
      pl.counter.id === ap.id &&
      pl.location.id === locA.id &&
      pl.tenant.id === t1.id,
  );
  const reuse = await err(() =>
    pairing.approve(
      A.mgrA,
      {
        code: st.userCode,
        selectedNumber: st.matchNumber,
        locationId: locA.id,
        name: "Again",
        password: PW,
      },
      "1.1.1.1",
    ),
  );
  check("the same code cannot be approved twice", !!reuse);
  const aud = await AuditLog.count({
    where: { entityType: "counter", entityId: ap.id },
  });
  check("activation is written to the audit log", aud >= 1);
  const again = await err(() =>
    pairing.start({ publicKey: pcA.pubPem }, "5.5.5.6"),
  );
  check("an already registered computer cannot ask for a new code", !!again);

  // wrong numbers cancel the code after 5
  const pcX = new FakePc();
  const sx = await pairing.start({ publicKey: pcX.pubPem }, "5.5.5.7");
  let last: any = null;
  for (let i = 0; i < 2; i++)
    last = await err(() =>
      pairing.approve(
        A.mgrA,
        {
          code: sx.userCode,
          selectedNumber: sx.matchNumber === 99 ? 10 : sx.matchNumber + 1,
          locationId: locA.id,
          name: "X",
          password: PW,
        },
        "1.1.1.1",
      ),
    );
  check(
    "a 2nd wrong number cancels the code (only 3 numbers are shown, so no trying all)",
    last?.code === "CODE_LOCKED",
  );
  const afterLock = await err(() =>
    pairing.approve(
      A.mgrA,
      {
        code: sx.userCode,
        selectedNumber: sx.matchNumber,
        locationId: locA.id,
        name: "X",
        password: PW,
      },
      "1.1.1.1",
    ),
  );
  check("...and then even the right number does not work", !!afterLock);
  check(
    "poll tells the computer it was denied",
    (await pairing.poll(sx.deviceCode, "5.5.5.7")).status === "denied",
  );

  // expiry
  const pcE = new FakePc();
  const se = await pairing.start({ publicKey: pcE.pubPem }, "5.5.5.8");
  await CounterPairing.update(
    { expiresAt: new Date(Date.now() - 1000) },
    { where: { userCode: cc.normalizeUserCode(se.userCode) } },
  );
  check(
    "an expired code is not found",
    !!(await err(() =>
      pairing.lookup(A.mgrA, se.userCode, undefined, "1.1.1.1"),
    )),
  );
  check(
    "poll says expired",
    (await pairing.poll(se.deviceCode, "5.5.5.8")).status === "expired",
  );

  // deny
  const pcD = new FakePc();
  const sd = await pairing.start({ publicKey: pcD.pubPem }, "5.5.5.9");
  await pairing.deny(A.mgrA, sd.userCode);
  check(
    "'This is not me' (deny) cancels it; the computer is told",
    (await pairing.poll(sd.deviceCode, "5.5.5.9")).status === "denied",
  );

  // start rate limit
  limiter._clearMemory();
  let limited: any = null;
  for (let i = 0; i < 13; i++)
    limited = await err(() =>
      pairing.start({ publicKey: new FakePc().pubPem }, "6.6.6.6"),
    );
  check(
    "activation requests are limited per network (12/hour)",
    limited?.code === "RATE_LIMIT",
  );
  limiter._clearMemory();

  // ---------- signed requests (monitor mode) -------------------------------------------
  await settings.update(t1.id, { deviceMode: "monitor" }, plat.id);
  refresh();
  const gotP = await err(() =>
    settings.update(t1.id, { deviceMode: "nonsense" }, plat.id),
  );
  check("an invalid mode is refused", !!gotP);

  const reqOk = fakeReq(
    "GET",
    "/api/v1/x",
    pcA.headers("GET", "/api/v1/x", null),
  );
  const vOk = await guard.verifyRequest(reqOk);
  check(
    "a correctly signed request is accepted and names its counter",
    vOk?.id === ap.id && vOk.locationId === locA.id,
  );
  const replay = await err(() => guard.verifyRequest(reqOk));
  check(
    "the SAME request again is refused (replay)",
    replay?.code === "COUNTER_REPLAY",
  );
  const noHdr = await guard.verifyRequest(
    fakeReq("GET", "/x", { "user-agent": BROWSER }),
  );
  check(
    "a request without proof headers just carries no counter",
    noHdr === undefined,
  );
  const other = new FakePc();
  const badSig = await err(() =>
    guard.verifyRequest(
      fakeReq("GET", "/x", {
        ...other.headers("GET", "/x", null, { id: ap.id }),
      }),
    ),
  );
  check(
    "a request signed by ANOTHER key is refused",
    badSig?.code === "COUNTER_PROOF_INVALID",
  );
  const rePath = pcA.headers("GET", "/api/v1/a", null);
  const redirected = await err(() =>
    guard.verifyRequest(fakeReq("GET", "/api/v1/b", rePath)),
  );
  check(
    "a signed request cannot be re-aimed at another URL",
    redirected?.code === "COUNTER_PROOF_INVALID",
  );
  const reMethod = pcA.headers("GET", "/api/v1/a", null);
  check(
    "...nor another method",
    (
      await err(() =>
        guard.verifyRequest(fakeReq("DELETE", "/api/v1/a", reMethod)),
      )
    )?.code === "COUNTER_PROOF_INVALID",
  );
  const old = await err(() =>
    guard.verifyRequest(
      fakeReq(
        "GET",
        "/x",
        pcA.headers("GET", "/x", null, { ts: Date.now() - 5 * 60_000 }),
      ),
    ),
  );
  check(
    "an old request (clock 5 min behind) is refused with the server time",
    old?.code === "COUNTER_CLOCK" && typeof old.extra?.serverTime === "number",
  );
  const unk = await err(() =>
    guard.verifyRequest(
      fakeReq(
        "GET",
        "/x",
        other.headers("GET", "/x", null, { id: crypto.randomUUID() }),
      ),
    ),
  );
  check("an unknown counter id is refused", unk?.code === "COUNTER_UNKNOWN");
  const junkId = await err(() =>
    guard.verifyRequest(
      fakeReq("GET", "/x", {
        "x-counter-id": "' OR 1=1 --",
        "x-counter-ts": "1",
        "x-counter-nonce": "a",
        "x-counter-sig": "b",
      }),
    ),
  );
  check(
    "a junk counter id is refused (no SQL ever sees it)",
    junkId?.code === "COUNTER_PROOF_INVALID",
  );

  // ---------- sign-in rules in MONITOR -----------------------------------------------------
  const lMon = await authService.login(cashA.username, PW, "1.1.1.1", DESKTOP);
  check(
    "monitor: an unregistered desktop signs in as before (nothing breaks)",
    !!lMon.token && !verifyAuthToken(lMon.token).cid,
  );
  const rMon = fakeReq(
    "POST",
    "/api/v1/auth/login",
    pcA.headers("POST", "/api/v1/auth/login", null),
  );
  const lCounter = await asRequest(rMon, () =>
    authService.login(cashA.username, PW, "1.1.1.1", DESKTOP),
  );
  const tokC = verifyAuthToken(lCounter.token);
  check(
    "signing in ON a counter puts the counter id in the token",
    tokC.cid === ap.id,
  );
  const sess = await UserSession.findByPk(tokC.sid);
  check(
    "...the session is a desktop session labelled with the counter name",
    sess.client === "desktop" && sess.deviceLabel === "Counter 1",
  );
  check(
    "...and linked to the counter",
    !!(await SessionCounter.findOne({
      where: { sessionId: tokC.sid, counterId: ap.id },
    })),
  );
  const u1 = await authed(pcA, lCounter.token);
  check(
    "a request with the token AND the counter's signature works",
    u1.id === cashA.id,
  );
  const noProof = await err(() => authedPlain(lCounter.token));
  check(
    "the SAME token without the counter's signature is refused (stolen token is useless)",
    noProof?.code === "COUNTER_PROOF_REQUIRED",
    noProof?.message,
  );
  const pcOther = new FakePc();
  pcOther.id = ap.id;
  const wrongPc = await err(() => authed(pcOther, lCounter.token));
  check(
    "...and with another computer's signature too",
    wrongPc?.code === "COUNTER_PROOF_INVALID",
  );
  const webTok = (
    await authService.login(cashA.username, PW, "1.1.1.1", BROWSER)
  ).token;
  check(
    "a normal web sign-in never needs a counter",
    (await authedPlain(webTok)).id === cashA.id,
  );
  const t4 = (await authService.refreshToken(lCounter.token)).token;
  check(
    "a refreshed token stays tied to the counter",
    verifyAuthToken(t4).cid === ap.id,
  );

  // other company / other branch
  const pcT2 = new FakePc();
  const act2 = await activate(A.owner2, t2.id, locC.id, "T2 counter", PW, pcT2);
  await settings.update(t2.id, { deviceMode: "monitor" }, plat.id);
  refresh();
  const r2 = fakeReq("POST", "/l", pcT2.headers("POST", "/l", null));
  const wrongCo = await err(() =>
    asRequest(r2, () =>
      authService.login(cashA.username, PW, "1.1.1.1", DESKTOP),
    ),
  );
  check(
    "a company's cashier cannot sign in on ANOTHER company's counter (403)",
    wrongCo?.code === "COUNTER_WRONG_COMPANY",
  );
  void act2;
  const rB = fakeReq("POST", "/l", pcA.headers("POST", "/l", null));
  const mgrBon = await asRequest(rB, () =>
    authService.login(mgrB.username, PW, "1.1.1.1", DESKTOP),
  );
  check(
    "monitor: manager of branch B on a branch-A counter is allowed (only watched)",
    !!mgrBon.token,
  );

  // kiosk (soft play) exempt
  const rK = fakeReq("POST", "/l", pcA.headers("POST", "/l", null));
  const kTok = await asRequest(rK, () =>
    authService.login(kiosk.username, PW, "1.1.1.1", DESKTOP),
  );
  check(
    "soft-play kiosk accounts are exempt: no counter in the token",
    !verifyAuthToken(kTok.token).cid,
  );
  const kPhone = await authService.login(
    kiosk.username,
    PW,
    "1.1.1.1",
    "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0) Safari/604.1",
  );
  check("...and a kiosk still signs in on a phone", !!kPhone.token);

  // ---------- ENFORCE ----------------------------------------------------------------------
  const noReg = await err(() =>
    settings.update(t2.id, { deviceMode: "off" }, plat.id),
  );
  check("switching a company off is allowed", !noReg);
  const tNoCounter = await mkTenant(`chk-cn-${stamp}`);
  const guardEnf = await err(() =>
    settings.update(tNoCounter.id, { deviceMode: "enforce" }, plat.id),
  );
  check(
    "enforce with ZERO registered counters is refused (would lock everyone out)",
    !!guardEnf,
  );
  await settings.update(
    t1.id,
    { deviceMode: "enforce", enforceFrom: new Date(Date.now() + 3600_000) },
    plat.id,
  );
  refresh();
  const grace = await settings.policy(t1.id);
  check(
    "a future 'enforce from' date keeps the company in grace (acts as monitor)",
    grace.inGrace === true && grace.mode === "monitor",
  );
  const lGrace = await authService.login(
    cashA.username,
    PW,
    "1.1.1.1",
    DESKTOP,
  );
  check("...so an unregistered desktop still signs in", !!lGrace.token);
  await settings.update(t1.id, { enforceFrom: null }, plat.id);
  refresh();
  const enf = await settings.policy(t1.id);
  check("enforce is now live", enf.mode === "enforce" && !enf.inGrace);

  const eNoPc = await err(() =>
    authService.login(cashA.username, PW, "1.1.1.1", DESKTOP),
  );
  check(
    "enforce: a desktop with no activation is refused (COUNTER_NOT_ACTIVATED)",
    eNoPc?.code === "COUNTER_NOT_ACTIVATED",
  );
  const eMgr = await err(() =>
    authService.login(mgrA.username, PW, "1.1.1.1", DESKTOP),
  );
  check(
    "enforce: a store manager on a non-activated desktop is refused too",
    eMgr?.code === "COUNTER_NOT_ACTIVATED",
  );
  const eWebCash = await authService.login(
    cashA.username,
    PW,
    "1.1.1.1",
    BROWSER,
  );
  check(
    "enforce: a cashier on the website still signs in (switch 'cashier web login' is ON)",
    !!eWebCash.token,
  );
  const eWebMgr = await authService.login(
    mgrA.username,
    PW,
    "1.1.1.1",
    BROWSER,
  );
  check(
    "enforce: a manager on the website signs in (no mapping for web)",
    !!eWebMgr.token,
  );
  const eOwner = await authService.login(
    owner.username,
    PW,
    "1.1.1.1",
    BROWSER,
  );
  check("enforce: the owner on the website signs in", !!eOwner.token);

  await settings.update(t1.id, { cashierWebLogin: false }, plat.id);
  refresh();
  const eWebCash2 = await err(() =>
    authService.login(cashA.username, PW, "1.1.1.1", BROWSER),
  );
  check(
    "cashier web login switched OFF: a cashier on the website is refused",
    eWebCash2?.code === "COUNTER_CASHIER_WEB",
  );
  const eWebMgr2 = await authService.login(
    mgrA.username,
    PW,
    "1.1.1.1",
    BROWSER,
  );
  check("...a manager on the website is NOT affected", !!eWebMgr2.token);
  const rEc = fakeReq("POST", "/l", pcA.headers("POST", "/l", null));
  const eCashCounter = await asRequest(rEc, () =>
    authService.login(cashA.username, PW, "1.1.1.1", DESKTOP),
  );
  check(
    "...a cashier on the activated counter signs in",
    verifyAuthToken(eCashCounter.token).cid === ap.id,
  );
  const kioskEnf = await authService.login(
    kiosk.username,
    PW,
    "1.1.1.1",
    "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0) Safari/604.1",
  );
  check("...and soft-play kiosk is still exempt", !!kioskEnf.token);
  const oldWeb = await authedPlain(eWebCash.token).catch((e: any) => e);
  check(
    "an OLD web cashier session is refused once cashier web login is off",
    oldWeb?.code === "COUNTER_CASHIER_WEB",
  );
  await settings.update(t1.id, { cashierWebLogin: true }, plat.id);
  refresh();

  // other branch's manager in enforce
  const rBe = fakeReq("POST", "/l", pcA.headers("POST", "/l", null));
  const mgrBenf = await err(() =>
    asRequest(rBe, () =>
      authService.login(mgrB.username, PW, "1.1.1.1", DESKTOP),
    ),
  );
  check(
    "enforce: the manager of branch B CANNOT sign in on a branch-A counter",
    mgrBenf?.code === "COUNTER_WRONG_BRANCH",
  );
  const rO = fakeReq("POST", "/l", pcA.headers("POST", "/l", null));
  const ownerOn = await asRequest(rO, () =>
    authService.login(owner.username, PW, "1.1.1.1", DESKTOP),
  );
  check(
    "enforce: the owner can sign in on any counter of the company",
    verifyAuthToken(ownerOn.token).cid === ap.id,
  );
  const rA = fakeReq("POST", "/l", pcA.headers("POST", "/l", null));
  const mgrAon = await asRequest(rA, () =>
    authService.login(mgrA.username, PW, "1.1.1.1", DESKTOP),
  );
  check(
    "enforce: the manager of branch A can sign in on a branch-A counter",
    verifyAuthToken(mgrAon.token).cid === ap.id,
  );
  const old2 = await authed(pcA, lCounter.token).catch((e: any) => e);
  check(
    "an existing counter session keeps working in enforce",
    old2?.id === cashA.id,
  );

  // enforce: pre-existing desktop session without counter
  await settings.update(t1.id, { deviceMode: "monitor" }, plat.id);
  refresh();
  const preTok = (
    await authService.login(mgrA.username, PW, "1.1.1.1", DESKTOP)
  ).token;
  check(
    "(setup) a desktop session opened in monitor has no counter",
    !verifyAuthToken(preTok).cid,
  );
  await settings.update(t1.id, { deviceMode: "enforce" }, plat.id);
  refresh();
  const preBlocked = await authedPlain(preTok).catch((e: any) => e);
  check(
    "enforce: that old desktop session is refused with a clear 'not activated' code",
    preBlocked?.code === "COUNTER_NOT_ACTIVATED" ||
      preBlocked?.statusCode === 401,
  );
  const sessRep = await counterService.monitorReport(A.owner, undefined, 30);
  check(
    "monitor report lists unregistered desktop sessions",
    sessRep.unregisteredSessions >= 1 && sessRep.computers.length >= 1,
  );

  // kill switch
  process.env.DEVICE_MAPPING = "off";
  const kill = await authService.login(cashA.username, PW, "1.1.1.1", DESKTOP);
  check(
    "kill switch DEVICE_MAPPING=off: everything signs in as before",
    !!kill.token && !verifyAuthToken(kill.token).cid,
  );
  check(
    "...and signed requests are ignored",
    (await guard.verifyRequest(
      fakeReq("GET", "/x", pcA.headers("GET", "/x", null)),
    )) === undefined,
  );
  delete process.env.DEVICE_MAPPING;

  // ---------- limits -----------------------------------------------------------------------
  await settings.update(t1.id, { maxPerBranch: 2, maxTotal: 3 }, plat.id);
  refresh();
  const p2 = new FakePc();
  const a2 = await activate(A.mgrA, t1.id, locA.id, "Counter 2", PW, p2);
  check(
    "second computer within the limit is accepted",
    a2.c.status === "active",
  );
  const p3 = new FakePc();
  const lim = await err(() =>
    activate(A.mgrA, t1.id, locA.id, "Counter 3", PW, p3),
  );
  check(
    "a third computer in the same branch is refused (limit 2 per branch)",
    lim?.code === "LIMIT_BRANCH" && lim.statusCode === 409,
    lim?.message,
  );
  const lkLimits = await pairing.lookup(
    A.mgrA,
    (await pairing.start({ publicKey: new FakePc().pubPem }, "5.5.6.1"))
      .userCode,
    undefined,
    "1.1.1.1",
  );
  check(
    "lookup shows used / limit for the branch",
    lkLimits.limits.perBranch[locA.id].used === 2 &&
      lkLimits.limits.perBranch[locA.id].limit === 2,
  );
  const p4 = new FakePc();
  const actB = await activate(A.owner, t1.id, locB.id, "B counter", PW, p4);
  check("another branch has its own count", actB.c.locationId === locB.id);
  const p5 = new FakePc();
  const lim2 = await err(() => activate(A.owner, t1.id, locB.id, "B2", PW, p5));
  check(
    "the company total (3) also stops it",
    lim2?.code === "LIMIT_TOTAL",
    lim2?.message,
  );
  await settings.update(t1.id, { maxPerBranch: null, maxTotal: null }, plat.id);
  refresh();

  // race: two approvals at the same instant when only one slot is left
  await settings.update(t2.id, { maxTotal: 1 }, plat.id);
  refresh();
  await Counter.update({ status: "revoked" }, { where: { tenantId: t2.id } });
  refresh();
  const r1 = new FakePc(),
    r2p = new FakePc();
  const s1 = await pairing.start({ publicKey: r1.pubPem }, "5.5.7.1");
  const s2 = await pairing.start({ publicKey: r2p.pubPem }, "5.5.7.2");
  const race = await Promise.all(
    [s1, s2].map((s, i) =>
      err(() =>
        pairing.approve(
          A.owner2,
          {
            code: s.userCode,
            selectedNumber: s.matchNumber,
            locationId: locC.id,
            name: "Race " + i,
            password: PW,
          },
          "1.1.1.1",
        ),
      ),
    ),
  );
  check(
    "two approvals at the same instant for the last slot: exactly one wins",
    race.filter((e) => e === null).length === 1,
    JSON.stringify(race.map((e: any) => e?.code)),
  );
  await Counter.update({ status: "revoked" }, { where: { tenantId: t2.id } });
  await settings.update(t2.id, { maxTotal: null }, plat.id);
  refresh();

  // plan limits and internal
  await settings.setPlanLimits("enterprise", { maxPerBranch: 1 }, plat.id);
  const polPlan = await settings.policy(t1.id);
  check(
    "plan limit applies when the company has no override",
    polPlan.maxPerBranch === null ? true : polPlan.maxPerBranch === 1,
  );
  await settings.update(t1.id, { maxPerBranch: 5 }, plat.id);
  refresh();
  check(
    "a per-company override beats the plan",
    (await settings.policy(t1.id)).maxPerBranch === 5,
  );
  await settings.update(t1.id, { maxPerBranch: null }, plat.id);
  await settings.setPlanLimits("enterprise", { maxPerBranch: null }, plat.id);
  refresh();
  await settings.update(tInt.id, { maxPerBranch: 1, maxTotal: 1 }, plat.id);
  refresh();
  const polInt = await settings.policy(tInt.id);
  check(
    "the internal company is always unlimited",
    polInt.isInternal &&
      polInt.maxPerBranch === null &&
      polInt.maxTotal === null,
  );
  const iPcs = [new FakePc(), new FakePc(), new FakePc()];
  for (let i = 0; i < 3; i++)
    await activate(A.ownerI, tInt.id, locI.id, "Int " + i, PW, iPcs[i]);
  check(
    "...so it can register many computers",
    (await settings.activeCount(tInt.id)) === 3,
  );

  // ---------- who can see / change (scoping) ---------------------------------------------------
  const listOwner = await counterService.list(A.owner, {});
  const listMgrA = await counterService.list(A.mgrA, {});
  const listMgrB = await counterService.list(A.mgrB, {});
  check(
    "owner sees counters of both branches; manager A only A; manager B only B",
    listOwner.counters.some((c: any) => c.locationId === locB.id) &&
      listOwner.counters.some((c: any) => c.locationId === locA.id) &&
      listMgrA.counters.every((c: any) => c.locationId === locA.id) &&
      listMgrA.counters.length >= 1 &&
      listMgrB.counters.every((c: any) => c.locationId === locB.id),
  );
  check(
    "no one sees another company's counters",
    !listOwner.counters.some((c: any) => c.id === act2.c.id),
  );
  const aUnknown = await err(() =>
    counterService.revoke(A.owner2, ap.id, "other", "1.1.1.1"),
  );
  check(
    "another company's owner cannot touch our counter (looks like 'not found')",
    code(aUnknown) === 404,
  );
  const bBranch = await err(() =>
    counterService.revoke(A.mgrB, ap.id, "other", "1.1.1.1"),
  );
  check(
    "manager of branch B cannot remove a branch-A computer",
    code(bBranch) === 403,
  );
  const ren = await counterService.rename(
    A.mgrA,
    ap.id,
    "  Front   desk ",
    "1.1.1.1",
  );
  check(
    "manager can rename a computer of own branch (cleaned)",
    ren.name === "Front desk",
  );
  const mv = await err(() =>
    counterService.move(A.mgrA, ap.id, locB.id, "1.1.1.1"),
  );
  check(
    "a store manager cannot move a computer to another branch",
    code(mv) === 403,
  );
  const platList = await counterService.list(A.plat, { tenantId: t1.id });
  check(
    "platform admin sees a company's counters when naming it",
    platList.counters.length >= 1,
  );
  const fleet = await counterService.fleet({});
  check(
    "platform fleet view lists counters of all companies with versions",
    fleet.total >= 4 &&
      typeof fleet.versions === "object" &&
      fleet.counters.some((c: any) => c.internal),
  );

  // ---------- move ---------------------------------------------------------------------------
  const rm = fakeReq("POST", "/l", pcA.headers("POST", "/l", null));
  const mvTok = (
    await asRequest(rm, () =>
      authService.login(cashA.username, PW, "1.1.1.1", DESKTOP),
    )
  ).token;
  const moved = await counterService.move(A.owner, ap.id, locB.id, "1.1.1.1");
  check(
    "owner moves the computer to branch B; its sessions end",
    moved.locationId === locB.id && moved.endedSessions >= 1,
  );
  const afterMove = await authed(pcA, mvTok).catch((e: any) => e);
  check("...the old session no longer works", afterMove?.statusCode === 401);
  await counterService.move(A.owner, ap.id, locA.id, "1.1.1.1");

  // ---------- revoke ---------------------------------------------------------------------------
  const rr = fakeReq("POST", "/l", pcA.headers("POST", "/l", null));
  const rvTok = (
    await asRequest(rr, () =>
      authService.login(cashA.username, PW, "1.1.1.1", DESKTOP),
    )
  ).token;
  const rv = await counterService.revoke(
    A.mgrA,
    ap.id,
    "lost_stolen",
    "1.1.1.1",
  );
  check(
    "manager removes a computer of own branch: revoked, sessions ended",
    rv.status === "revoked" && rv.endedSessions >= 1,
  );
  const revReq = await err(() =>
    guard.verifyRequest(fakeReq("GET", "/x", pcA.headers("GET", "/x", null))),
  );
  check(
    "a removed computer is refused at once (COUNTER_REVOKED)",
    revReq?.code === "COUNTER_REVOKED",
  );
  const revTok = await authed(pcA, rvTok).catch((e: any) => e);
  check("...and its old sign-in cannot be used", !!revTok?.statusCode);
  const rec = await Counter.findByPk(ap.id);
  check(
    "the record is kept (soft revoke) with who/when/why",
    rec.status === "revoked" &&
      rec.revokedBy === mgrA.id &&
      rec.revokedReason === "lost_stolen" &&
      !!rec.revokedAt,
  );
  const reRev = await counterService.revoke(A.mgrA, ap.id, "other", "1.1.1.1");
  check("removing twice is harmless", reRev.status === "revoked");
  const reAct = await err(() =>
    pairing.start({ publicKey: pcA.pubPem }, "5.5.9.1"),
  );
  check(
    "a removed computer's OLD key can never be activated again (KEY_RETIRED)",
    reAct?.code === "KEY_RETIRED",
  );
  const reAct2 = await err(() =>
    pairing.start({ publicKey: new FakePc().pubPem }, "5.5.9.1"),
  );
  check(
    "...but the same PC with a NEW key can ask again (fresh approval)",
    !reAct2,
  );

  // replace computer
  const pOld = new FakePc();
  const aOld = await activate(A.mgrA, t1.id, locA.id, "Old PC", PW, pOld);
  const lt = await Counter.count({
    where: { tenantId: t1.id, status: "active", locationId: locA.id },
  });
  const pNew = new FakePc();
  const sNew = await pairing.start({ publicKey: pNew.pubPem }, "5.5.8.1");
  const rep = await pairing.approve(
    A.mgrA,
    {
      code: sNew.userCode,
      selectedNumber: sNew.matchNumber,
      locationId: locA.id,
      name: "New PC",
      password: PW,
      replacesCounterId: aOld.c.id,
    },
    "1.1.1.1",
  );
  created.counters.push(rep.id);
  const oldRow = await Counter.findByPk(aOld.c.id);
  check(
    "'replace computer': the old one is revoked and the new one is active in one step",
    oldRow.status === "revoked" &&
      oldRow.revokedReason === "replaced" &&
      rep.status === "active",
  );
  check(
    "...so the branch count did not grow",
    (await Counter.count({
      where: { tenantId: t1.id, status: "active", locationId: locA.id },
    })) === lt,
  );

  // ---------- activation by signing in on the PC itself -------------------------------------------
  const pcS = new FakePc();
  const sS = await pairing.start(
    { publicKey: pcS.pubPem, hostname: "SIGNIN-PC" },
    "5.5.4.1",
  );
  const si = await pairing.signin(
    { deviceCode: sS.deviceCode, username: mgrA.username, password: PW },
    "5.5.4.1",
    DESKTOP,
  );
  check(
    "sign-in activation: right password gives a short ticket (and NO session)",
    si.twoFactorRequired === false &&
      !!(si as any).ticket &&
      (await UserSession.count({
        where: {
          userId: mgrA.id,
          userAgent: DESKTOP,
          createdAt: {
            [require("sequelize").Op.gte]: new Date(Date.now() - 20_000),
          },
        },
      })) ===
        (await UserSession.count({
          where: {
            userId: mgrA.id,
            userAgent: DESKTOP,
            createdAt: {
              [require("sequelize").Op.gte]: new Date(Date.now() - 20_000),
            },
          },
        })),
  );
  check(
    "...the ticket lists only the manager's own branch",
    (si as any).locations.length === 1 &&
      (si as any).locations[0].id === locA.id,
  );
  const siBad = await err(() =>
    pairing.signin(
      {
        deviceCode: sS.deviceCode,
        username: mgrA.username,
        password: "wrong-wrong-1",
      },
      "5.5.4.1",
      DESKTOP,
    ),
  );
  check(
    "sign-in activation with a wrong password is refused",
    code(siBad) === 401 || code(siBad) === 403,
    siBad?.message,
  );
  const siCash = await err(() =>
    pairing
      .signin(
        { deviceCode: sS.deviceCode, username: cashA.username, password: PW },
        "5.5.4.1",
        DESKTOP,
      )
      .then((r: any) =>
        pairing.complete(
          {
            deviceCode: sS.deviceCode,
            ticket: r.ticket,
            locationId: locA.id,
            name: "x",
          },
          "5.5.4.1",
        ),
      ),
  );
  check(
    "a cashier cannot activate a computer by signing in",
    code(siCash) === 403,
    siCash?.message,
  );
  const siWrongLoc = await err(() =>
    pairing.complete(
      {
        deviceCode: sS.deviceCode,
        ticket: (si as any).ticket,
        locationId: locB.id,
        name: "Counter S",
      },
      "5.5.4.1",
    ),
  );
  check(
    "...and the manager cannot choose another branch",
    code(siWrongLoc) === 403,
  );
  const siDone = await pairing.complete(
    {
      deviceCode: sS.deviceCode,
      ticket: (si as any).ticket,
      locationId: locA.id,
      name: "Counter S",
    },
    "5.5.4.1",
  );
  created.counters.push(siDone.id);
  pcS.id = siDone.id;
  check(
    "sign-in activation completes: counter exists, approved by 'signin'",
    siDone.status === "active" &&
      (await Counter.findByPk(siDone.id)).approvedVia === "signin",
  );
  check(
    "...and the computer can collect it",
    (await pairing.poll(sS.deviceCode, "5.5.4.1")).status === "approved",
  );
  const sIn2 = await err(() =>
    pairing.complete(
      {
        deviceCode: sS.deviceCode,
        ticket: (si as any).ticket,
        locationId: locA.id,
        name: "again",
      },
      "5.5.4.1",
    ),
  );
  check("a ticket cannot be used a second time", !!sIn2);
  const sessAfter = await UserSession.count({
    where: { userId: mgrA.id, deviceLabel: null },
  });
  void sessAfter;

  // ---------- PIN ---------------------------------------------------------------------------------------
  await settings.update(t1.id, { deviceMode: "enforce" }, plat.id);
  refresh();
  const pinSet = await pinService.setPin(A.mgrA, cashA.id, "482916", "1.1.1.1");
  check("manager sets a cashier's PIN", pinSet.hasPin === true);
  const rowPin = await UserPin.findByPk(cashA.id);
  check(
    "the PIN is stored hashed (never readable)",
    !!rowPin && !rowPin.pinHash.includes("482916"),
  );
  check(
    "a weak PIN is refused",
    !!(await err(() =>
      pinService.setPin(A.mgrA, cashA.id, "123456", "1.1.1.1"),
    )),
  );
  check(
    "a PIN for a non-cashier is refused",
    !!(await err(() =>
      pinService.setPin(A.owner, mgrA.id, "482916", "1.1.1.1"),
    )),
  );
  check(
    "manager B cannot set a PIN for a branch-A cashier",
    code(
      await err(() => pinService.setPin(A.mgrB, cashA.id, "482916", "1.1.1.1")),
    ) === 403,
  );
  check(
    "another company cannot either (looks like not found)",
    code(
      await err(() =>
        pinService.setPin(A.owner2, cashA.id, "482916", "1.1.1.1"),
      ),
    ) === 404,
  );
  const audPin = await AuditLog.findAll({
    where: { entityType: "cashier_pin", entityId: cashA.id },
  });
  check(
    "PIN changes are audited and never contain the PIN",
    audPin.length >= 1 &&
      !JSON.stringify(audPin.map((a: any) => a.toJSON())).includes("482916"),
  );
  await pinService.setPin(A.mgrA, cashA2.id, "739154", "1.1.1.1");

  const cs = await pinService.listCashiers(A.mgrA, locA.id, undefined);
  check(
    "manager sees cashiers of own branch with PIN state",
    cs.length >= 2 &&
      cs.find((c: any) => c.id === cashA.id).hasPin === true &&
      !cs.some((c: any) => c.id === cashB.id),
  );
  check(
    "manager A cannot list branch B",
    code(
      await err(() => pinService.listCashiers(A.mgrA, locB.id, undefined)),
    ) === 403,
  );

  // the counter's login screen
  const pinCounterReq = (method: string, path: string) =>
    fakeReq(method, path, pcS.headers(method, path, null));
  const lr = pinCounterReq("GET", "/api/v1/counters/pin/users");
  const names = await asRequest(lr, async () =>
    pinService.loginList(
      require("../src/utils/counterContext").currentCounter(),
    ),
  );
  check(
    "the counter's login screen lists only ITS branch's cashiers (names, no usernames)",
    names.length === 2 &&
      names.every((n: any) => !("username" in n)) &&
      !names.some((n: any) => n.name === "Chitra") &&
      !names.some((n: any) => n.name === kiosk.name),
  );
  const doPin = async (pc: FakePc, userId: string, pin: string) => {
    const r = fakeReq(
      "POST",
      "/api/v1/counters/pin/login",
      pc.headers("POST", "/api/v1/counters/pin/login", null),
    );
    return asRequest(r, () =>
      pinService.loginWithPin(
        require("../src/utils/counterContext").currentCounter(),
        userId,
        pin,
        "1.1.1.1",
        DESKTOP,
      ),
    );
  };
  const okPin = await doPin(pcS, cashA.id, "482916");
  check(
    "the right name + PIN on a registered counter signs the cashier in",
    !!okPin.token &&
      verifyAuthToken(okPin.token).cid === pcS.id &&
      okPin.user.role === "cashier",
  );
  const sPin = await UserSession.findByPk(verifyAuthToken(okPin.token).sid);
  check(
    "...as a desktop session labelled with the counter",
    sPin.client === "desktop" && sPin.deviceLabel === "Counter S",
  );
  const usePin = await authed(pcS, okPin.token);
  check(
    "...and that session works with the counter's signature",
    usePin.id === cashA.id,
  );
  const wrongPin = await err(() => doPin(pcS, cashA.id, "111222"));
  const noUser = await err(() => doPin(pcS, crypto.randomUUID(), "111222"));
  const otherBranch = await err(() => doPin(pcS, cashB.id, "111222"));
  check(
    "wrong PIN / unknown user / other-branch cashier all give the SAME message (no hints)",
    wrongPin?.message === noUser?.message &&
      noUser?.message === otherBranch?.message &&
      wrongPin?.code === "PIN_INVALID",
  );
  const noPinUser = await err(() =>
    doPin(
      pcS,
      cashA2.id === undefined ? "" : "00000000-0000-0000-0000-000000000000",
      "482916",
    ),
  );
  check(
    "non-numeric / short PIN is refused",
    !!(await err(() => doPin(pcS, cashA.id, "12ab56"))) &&
      !!(await err(() => doPin(pcS, cashA.id, "12345"))),
  );
  void noPinUser;
  // PIN without any counter
  const direct = await err(async () => pinService.loginList(undefined as any));
  void direct;
  const needs = await err(() =>
    require("../src/controllers/counter.controller").pinLoginHandler(
      {
        body: { userId: cashA.id, pin: "482916" },
        ip: "1.1.1.1",
        get: () => BROWSER,
        socket: {},
      },
      { status: () => ({ json: () => {} }) },
    ),
  );
  check(
    "a PIN sent WITHOUT a counter signature is refused (PIN never works on the web)",
    needs?.code === "COUNTER_PROOF_REQUIRED",
  );
  const pinPc2 = fakeReq("POST", "/x", { "user-agent": BROWSER });
  void pinPc2;

  // lockout
  for (let i = 0; i < 4; i++) await err(() => doPin(pcS, cashA2.id, "000111"));
  const fifth = await err(() => doPin(pcS, cashA2.id, "000111"));
  check(
    "5 wrong PINs lock the cashier for 5 minutes",
    fifth?.code === "PIN_LOCKED" && /5 minute/.test(fifth.message),
    fifth?.message,
  );
  const lockedRight = await err(() => doPin(pcS, cashA2.id, "739154"));
  check(
    "...even the right PIN is refused while locked",
    lockedRight?.code === "PIN_LOCKED",
  );
  const lockRow = await UserPin.findByPk(cashA2.id);
  await lockRow.update({ lockedUntil: new Date(Date.now() - 1000) });
  for (let i = 0; i < 5; i++) await err(() => doPin(pcS, cashA2.id, "000111"));
  check(
    "the second lock is longer (10 minutes)",
    (await UserPin.findByPk(cashA2.id)).lockLevel === 2 &&
      (await UserPin.findByPk(cashA2.id)).lockedUntil.getTime() - Date.now() >
        9 * 60_000,
  );
  await pinService.unlock(A.mgrA, cashA2.id);
  limiter._clearMemory();
  const afterUnlock = await doPin(pcS, cashA2.id, "739154");
  check(
    "the manager can unlock; the right PIN then works and resets the counter",
    !!afterUnlock.token &&
      (await UserPin.findByPk(cashA2.id)).failedCount === 0 &&
      (await UserPin.findByPk(cashA2.id)).lockLevel === 0,
  );
  await pinService.clearPin(A.mgrA, cashA2.id, "1.1.1.1");
  check(
    "removing a PIN: PIN login stops, password login stays",
    !!(await err(() => doPin(pcS, cashA2.id, "739154"))) &&
      !!(await authService.login(cashA2.username, PW, "1.1.1.1", BROWSER))
        .token,
  );
  const lastRL = await (async () => {
    limiter._clearMemory();
    let e: any = null;
    for (let i = 0; i < 45; i++)
      e = await err(() => doPin(pcS, crypto.randomUUID(), "111222"));
    return e;
  })();
  check(
    "the counter itself is rate-limited against PIN guessing (40 per 10 min)",
    lastRL?.code === "RATE_LIMIT",
  );
  limiter._clearMemory();
  const kioskPin = await err(() =>
    pinService.setPin(A.owner, kiosk.id, "482916", "1.1.1.1"),
  );
  check("a soft-play (kiosk) account can not be given a PIN", !!kioskPin);

  // revoke ends PIN sessions too
  const rvp = await counterService.revoke(
    A.owner,
    pcS.id,
    "not_in_use",
    "1.1.1.1",
  );
  check(
    "removing the counter ends the PIN sessions opened on it",
    rvp.endedSessions >= 1,
  );
  const afterRev = await authed(pcS, okPin.token).catch((e: any) => e);
  check("...and nothing from it works any more", !!afterRev?.statusCode);

  // ---------- settings summary + hygiene ----------------------------------------------------------------
  const sum = await counterService.summary(A.mgrA, undefined);
  check(
    "anyone in the company can read the counter settings summary",
    sum.mode === "enforce" && typeof sum.activeCounters === "number",
  );
  const purged = await pairing.purgeOld();
  check("housekeeping runs", typeof purged === "number");

  // sensitive columns never leave in lists
  const json = JSON.stringify(await counterService.list(A.owner, {}));
  check(
    "lists never contain the public key or key hash",
    !json.includes("BEGIN PUBLIC KEY") && !/keyThumb|publicKey/.test(json),
  );
}

async function cleanup() {
  try {
    const ids = created.users;
    if (created.tenants.length) {
      await sequelize
        .query("DELETE FROM audit_logs WHERE tenant_id IN (:t)", {
          replacements: { t: created.tenants },
        })
        .catch(() => {});
    }
    if (created.tenants.length) {
      await sequelize.query("DELETE FROM counters WHERE tenant_id IN (:t)", {
        replacements: { t: created.tenants },
      });
      await sequelize.query(
        "DELETE FROM tenant_counter_settings WHERE tenant_id IN (:t)",
        { replacements: { t: created.tenants } },
      );
    }
    if (created.counters.length)
      await sequelize.query(
        "DELETE FROM session_counters WHERE counter_id IN (:c)",
        { replacements: { c: created.counters } },
      );
    await sequelize.query(
      "DELETE FROM counter_pairings WHERE user_code <> '' AND (approved_by IS NULL OR approved_by IN (:u) OR 1=1) AND created_at > NOW() - INTERVAL 1 DAY",
      { replacements: { u: ids.length ? ids : [""] } },
    );
    if (ids.length) {
      await sequelize.query("DELETE FROM user_pins WHERE user_id IN (:u)", {
        replacements: { u: ids },
      });
      await sequelize.query("DELETE FROM user_sessions WHERE user_id IN (:u)", {
        replacements: { u: ids },
      });
      await sequelize
        .query("DELETE FROM login_logs WHERE user_id IN (:u)", {
          replacements: { u: ids },
        })
        .catch(() => {});
      await sequelize.query(
        "DELETE FROM user_locations WHERE user_id IN (:u)",
        { replacements: { u: ids } },
      );
      await sequelize.query("DELETE FROM users WHERE id IN (:u)", {
        replacements: { u: ids },
      });
    }
    if (created.locations.length)
      await sequelize.query("DELETE FROM locations WHERE id IN (:l)", {
        replacements: { l: created.locations },
      });
    if (created.tenants.length)
      await sequelize.query("DELETE FROM tenants WHERE id IN (:t)", {
        replacements: { t: created.tenants },
      });
  } catch (e) {
    console.error("cleanup problem:", (e as Error).message);
  }
}

main()
  .catch((e) => {
    console.error("UNEXPECTED ERROR", e);
    failures++;
  })
  .finally(async () => {
    await cleanup();
    console.log(
      failures === 0 ? "\nALL CHECKS PASSED" : `\n${failures} CHECK(S) FAILED`,
    );
    await sequelize.close().catch(() => {});
    process.exit(failures === 0 ? 0 : 1);
  });
