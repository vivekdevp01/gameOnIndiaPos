// scripts/check-username-scope.ts
//
// Self-check for "usernames unique PER COMPANY" (step 1 + 2 of the rollout):
//   - the new (tenant_id, username) index exists and the migration is idempotent
//   - with the OLD global index still in place nothing changes (default mode)
//   - after the old index is dropped, two companies can share a username
//   - login picks the right account: company code, platform scope, or the
//     password when several companies share a username; lockout is never
//     usable to probe passwords
//   - create/update-user checks, legacy approver lookup
//   - Login ID (ravi@gameon), username suggestions, company-code suggestion
// Runs the REAL services against a REAL database and prints PASS / FAIL.
// It CREATES AND DELETES rows (tenants named "chk-*") and TEMPORARILY drops
// the old global username index (it puts it back at the end), so it refuses
// to run anywhere except a local DB.
//
// Run (local MySQL with all migrations applied):
//   ALLOW_TEST_DB=yes npx ts-node --transpile-only scripts/check-username-scope.ts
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
delete process.env.USERNAME_SCOPE; // start from the default ("global")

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
const { userRepository } = require("../src/repositories/user.repository");
const migration =
  require("../src/db/migrations/20261126150000-users-unique-username-per-tenant").default;
const { loginSchema } = require("../src/dto/auth.dto");
const { createUserSchema, updateUserSchema } = require("../src/dto/user.dto");
const { uniqueTenantSlug } = require("../src/utils/tenantSlug");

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
const msg = (e: any) => String(e?.message ?? e ?? "");

const created = {
  tenants: [] as string[],
  users: [] as string[],
  locations: [] as string[],
};
let oldIndexDropped = false;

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
async function indexNames(): Promise<string[]> {
  const [rows] = await sequelize.query(
    `SELECT DISTINCT index_name AS n FROM information_schema.statistics
      WHERE table_schema = DATABASE() AND table_name = 'users'`,
  );
  return (rows as any[]).map((r) => r.n);
}

async function main() {
  const stamp = Date.now().toString(36);
  const tA = await mkTenant(`chk-us-a-${stamp}`);
  const tB = await mkTenant(`chk-us-b-${stamp}`);
  const locA = await Location.create({
    tenantId: tA.id,
    name: "A store",
    city: "x",
  });
  const locB = await Location.create({
    tenantId: tB.id,
    name: "B store",
    city: "x",
  });
  created.locations.push(locA.id, locB.id);

  const P1 = "Alpha-Pass-111";
  const P2 = "Bravo-Pass-222";

  // ---------------------------------------------------------------- migration
  console.log("\n== 1. Migration (additive) ==");
  let names = await indexNames();
  check(
    "new index uq_users_tenant_username exists",
    names.includes("uq_users_tenant_username"),
  );
  check(
    "old global index 'username' is still there (nothing dropped)",
    names.includes("username"),
  );
  const again = await throwsWith(() =>
    migration.up(sequelize.getQueryInterface()),
  );
  check(
    "running the migration a second time is a no-op",
    again === null,
    msg(again),
  );
  const dn = await throwsWith(async () => {
    await migration.down(sequelize.getQueryInterface());
    await migration.up(sequelize.getQueryInterface());
  });
  check("down then up works", dn === null, msg(dn));
  names = await indexNames();
  check(
    "index present after down/up",
    names.includes("uq_users_tenant_username"),
  );

  // ------------------------------------------- default mode, old index present
  console.log("\n== 2. Default mode: behaviour unchanged ==");
  const owner = await mkUser(
    tA.id,
    "tenant_super_admin",
    `chk-own-a-${stamp}`,
    P1,
  );
  const ownerB = await mkUser(
    tB.id,
    "tenant_super_admin",
    `chk-own-b-${stamp}`,
    P2,
  );
  check(
    "default (global): a username used in company A is 'taken' for company B",
    (await userRepository.usernameTaken(owner.username, tB.id)) === true,
  );
  check(
    "default (global): a free username is not taken",
    (await userRepository.usernameTaken(`chk-free-${stamp}`, tA.id)) === false,
  );
  check(
    "default (global): excluding the user itself -> not taken",
    (await userRepository.usernameTaken(owner.username, tA.id, owner.id)) ===
      false,
  );
  const dupDb = await throwsWith(() =>
    mkUser(tB.id, "cashier", owner.username, P2, [locB.id]),
  );
  check(
    "old global index still blocks a cross-company duplicate in the DB",
    dupDb !== null,
  );
  const cOld = {
    id: owner.id,
    tenantId: tB.id,
    role: "tenant_super_admin",
    locationIds: [locB.id],
  };
  const eOld = await throwsWith(() =>
    userService.createUser(cOld, {
      name: "x",
      username: owner.username,
      password: "Zzzz-Pass-9999",
      role: "cashier",
      locationIds: [locB.id],
    } as any),
  );
  check(
    "createUser (default mode) -> clean 'already taken' error across companies",
    /already taken/i.test(msg(eOld)),
    msg(eOld),
  );

  // ------------------------------------------------- DTO
  console.log("\n== 3. Login request shape ==");
  check(
    "old body {username,password} still valid",
    loginSchema.safeParse({ username: "a", password: "b" }).success,
  );
  check(
    "body with tenant + scope valid",
    loginSchema.safeParse({
      username: "a",
      password: "b",
      tenant: "x",
      scope: "platform",
    }).success,
  );
  check(
    "unknown scope rejected",
    !loginSchema.safeParse({ username: "a", password: "b", scope: "root" })
      .success,
  );

  // ------------------------------------------------- drop the old index (simulates step 3)
  await sequelize.query("ALTER TABLE users DROP INDEX username");
  oldIndexDropped = true;
  process.env.USERNAME_SCOPE = "tenant";

  console.log("\n== 4. After the old index is dropped (step 3) ==");
  const shared = `chk-ravi-${stamp}`;
  const raviA = await mkUser(tA.id, "cashier", shared, P1, [locA.id]);
  const raviB = await mkUser(tB.id, "cashier", shared, P2, [locB.id]);
  check("same username in two companies is now allowed", !!raviA && !!raviB);
  const dupSame = await throwsWith(() =>
    mkUser(tA.id, "cashier", shared, P1, [locA.id]),
  );
  check(
    "same username twice in ONE company is still blocked by the DB",
    dupSame !== null,
  );
  const plat = await mkUser(null, "platform_admin", `chk-plat-${stamp}`, P1);
  const platDup = await throwsWith(() =>
    mkUser(null, "platform_admin", `chk-plat-${stamp}`, P1),
  );
  check(
    "known DB limit: NULL tenant rows are not covered by the unique index (app guard must cover it)",
    platDup === null,
  );
  if (platDup === null) {
    // clean the accidental duplicate so later checks are not confused
    const dups = await User.findAll({
      where: { username: plat.username, tenantId: null },
    });
    for (const d of dups)
      if (d.id !== plat.id) await d.destroy({ force: true });
  }
  check(
    "app guard: platform username is 'taken' among platform staff",
    (await userRepository.usernameTaken(plat.username, null)) === true,
  );
  check(
    "app guard: ...but free for a company",
    (await userRepository.usernameTaken(plat.username, tA.id)) === false,
  );
  check(
    "tenant mode: same-company username taken",
    (await userRepository.usernameTaken(shared, tA.id)) === true,
  );
  check(
    "tenant mode: other company's username NOT taken",
    (await userRepository.usernameTaken(owner.username, tB.id)) === false,
  );
  const ghost = await mkUser(tA.id, "cashier", `chk-ghost-${stamp}`, P1, [
    locA.id,
  ]);
  check(
    "a live user holds the name",
    (await userRepository.usernameTaken(ghost.username, tA.id)) === true,
  );
  await UserLocation.destroy({ where: { userId: ghost.id } });
  await ghost.destroy(); // users are removed for real (not soft-deleted)
  check(
    "after the user is deleted the name is free again",
    (await userRepository.usernameTaken(ghost.username, tA.id)) === false,
  );

  const cA = {
    id: owner.id,
    tenantId: tA.id,
    role: "tenant_super_admin",
    locationIds: [locA.id],
  };
  const cB = {
    id: ownerB.id,
    tenantId: tB.id,
    role: "tenant_super_admin",
    locationIds: [locB.id],
  };
  const nm = `chk-new-${stamp}`;
  const okA = await throwsWith(() =>
    userService.createUser(cA, {
      name: "n",
      username: nm,
      password: "Zzzz-Pass-9999",
      role: "cashier",
      locationIds: [locA.id],
    } as any),
  );
  const okB = await throwsWith(() =>
    userService.createUser(cB, {
      name: "n",
      username: nm,
      password: "Zzzz-Pass-9999",
      role: "cashier",
      locationIds: [locB.id],
    } as any),
  );
  check(
    "createUser: same username in company A and company B both succeed",
    okA === null && okB === null,
    `${msg(okA)} | ${msg(okB)}`,
  );
  const dupSvc = await throwsWith(() =>
    userService.createUser(cA, {
      name: "n",
      username: nm,
      password: "Zzzz-Pass-9999",
      role: "cashier",
      locationIds: [locA.id],
    } as any),
  );
  check(
    "createUser: duplicate inside one company -> 'already taken'",
    /already taken/i.test(msg(dupSvc)),
    msg(dupSvc),
  );
  for (const u of await User.findAll({ where: { username: nm } }))
    created.users.push(u.id);
  const nmA = await User.findOne({ where: { username: nm, tenantId: tA.id } });
  const upd = await throwsWith(() =>
    userService.updateUser(cA, nmA.id, { username: shared } as any),
  );
  check(
    "updateUser: renaming into an existing name of the same company is refused",
    /already taken/i.test(msg(upd)),
    msg(upd),
  );
  const upd2 = await throwsWith(() =>
    userService.updateUser(cA, nmA.id, {
      username:
        owner.username === shared ? `${shared}-x` : `chk-renamed-${stamp}`,
    } as any),
  );
  check("updateUser: renaming to a free name works", upd2 === null, msg(upd2));

  // ------------------------------------------------- login
  console.log("\n== 5. Login picks the right account ==");
  const L = (u: string, p: string, opts: any = {}) =>
    authService.login(u, p, "1.2.3.4", "chk", opts);
  const r1 = await L(owner.username, P1);
  check(
    "unique username, no company code -> works exactly as before",
    r1.user.id === owner.id,
  );

  const a1 = await L(shared, P1);
  const b1 = await L(shared, P2);
  check(
    "shared username, password P1 -> company A's user",
    a1.user.id === raviA.id,
    a1.user.id,
  );
  check(
    "shared username, password P2 -> company B's user",
    b1.user.id === raviB.id,
    b1.user.id,
  );

  const wrong = await throwsWith(() => L(shared, "Nope-Nope-000"));
  check(
    "shared username + wrong password -> generic invalid",
    /invalid login id or password/i.test(msg(wrong)),
    msg(wrong),
  );
  const fa = await User.findByPk(raviA.id);
  const fb = await User.findByPk(raviB.id);
  check(
    "...and the wrong attempt is counted against NEITHER company (no cross-company lockout)",
    fa.failedLoginCount === 0 && fb.failedLoginCount === 0,
    `${fa.failedLoginCount}/${fb.failedLoginCount}`,
  );
  await L(shared, P1);
  await L(shared, P2); // a correct login resets that user's counter
  const fa2 = await User.findByPk(raviA.id);
  check("a correct login resets the counter", fa2.failedLoginCount === 0);

  const withA = await L(shared, P1, { tenant: tA.slug });
  const withB = await L(shared, P2, { tenant: tB.slug });
  check("company code A -> A's user", withA.user.id === raviA.id);
  check("company code B -> B's user", withB.user.id === raviB.id);
  const wrongTenantPw = await throwsWith(() =>
    L(shared, P2, { tenant: tA.slug }),
  );
  check(
    "company code A with B's password -> invalid",
    /invalid login id or password/i.test(msg(wrongTenantPw)),
    msg(wrongTenantPw),
  );
  const noTenant = await throwsWith(() =>
    L(shared, P1, { tenant: `no-such-${stamp}` }),
  );
  check(
    "unknown company code -> same generic invalid",
    /invalid login id or password/i.test(msg(noTenant)),
    msg(noTenant),
  );

  // same password in both companies -> ask for the company code
  const dupPw = `chk-dp-${stamp}`;
  const dA = await mkUser(tA.id, "cashier", dupPw, P1, [locA.id]);
  const dB = await mkUser(tB.id, "cashier", dupPw, P1, [locB.id]);
  const amb = await throwsWith(() => L(dupPw, P1));
  check(
    "same username AND same password in two companies -> asks for the company code",
    /company code/i.test(msg(amb)),
    msg(amb),
  );
  check(
    "...with the company code it signs in to the right one",
    (await L(dupPw, P1, { tenant: tB.slug })).user.id === dB.id,
  );
  check(
    "...and A as well",
    (await L(dupPw, P1, { tenant: tA.slug })).user.id === dA.id,
  );

  // a very common username shared by many companies -> company code needed
  const crowd = `chk-admin-${stamp}`;
  const crowdUsers: any[] = [];
  const crowdTenants: any[] = [];
  for (let i = 0; i < 6; i++) {
    const t = await mkTenant(`chk-us-c${i}-${stamp}`);
    const l = await Location.create({
      tenantId: t.id,
      name: `C${i}`,
      city: "x",
    });
    created.locations.push(l.id);
    crowdTenants.push(t);
    crowdUsers.push(
      await mkUser(t.id, "cashier", crowd, `Crowd-Pass-${i}00`, [l.id]),
    );
  }
  const crowdPick = await L(crowd, "Crowd-Pass-500");
  check(
    "6 companies share a username, password matches only the 6th -> signs in as the 6th",
    crowdPick.user.id === crowdUsers[5].id,
  );
  const crowdBad = await throwsWith(() => L(crowd, "Wrong-Pass-000"));
  check(
    "...a wrong password on that shared Login ID -> the normal message (no hint it is shared)",
    /invalid login id or password/i.test(msg(crowdBad)),
    msg(crowdBad),
  );
  const crowdOk = await L(crowd, "Crowd-Pass-500", {
    tenant: crowdTenants[5].slug,
  });
  check(
    "...and with the company code the 6th company signs in",
    crowdOk.user.id === crowdUsers[5].id,
  );
  const crowdCount = await User.findAll({
    where: { id: crowdUsers.map((u) => u.id) },
  });
  check(
    "...no failed attempt was counted against any of them",
    crowdCount.every((u: any) => u.failedLoginCount === 0),
  );
  await new Promise((r) => setTimeout(r, 600)); // login-log rows land asynchronously
  for (let i = 1; i < 6; i++) {
    await LoginLog.destroy({ where: { userId: crowdUsers[i].id } });
    await UserLocation.destroy({ where: { userId: crowdUsers[i].id } });
    await User.destroy({ where: { id: crowdUsers[i].id } });
  }
  const fiveLeft = await L(crowd, "Crowd-Pass-000");
  check(
    "down to 1 account again -> plain sign-in works",
    fiveLeft.user.id === crowdUsers[0].id,
  );

  // remembered company code (hint)
  const hintA = await L(dupPw, P1, { hint: tA.slug });
  check(
    "same Login ID + password in two companies + remembered code A -> signs in to A, no question",
    hintA.user.id === dA.id,
  );
  const hintB = await L(dupPw, P1, { hint: tB.slug.toUpperCase() });
  check("...remembered code B (any letter case) -> B", hintB.user.id === dB.id);
  const staleHint = await throwsWith(() =>
    L(dupPw, P1, { hint: `gone-${stamp}` }),
  );
  check(
    "...a stale/unknown remembered code is ignored -> asks for the company code",
    /company code/i.test(msg(staleHint)),
    msg(staleHint),
  );
  const hintUnique = await L(owner.username, P1, { hint: tB.slug });
  check(
    "a remembered code of ANOTHER company never blocks a unique Login ID",
    hintUnique.user.id === owner.id,
  );
  check(
    "the question names no reason and no company",
    msg(staleHint) ===
      "For your security, please enter your company code to continue.",
    msg(staleHint),
  );
  const noOracle = await throwsWith(() => L(dupPw, "Wrong-Wrong-000"));
  check(
    "WRONG password on a Login ID shared by two companies -> normal message, no company-code question (no enumeration)",
    /invalid login id or password/i.test(msg(noOracle)),
    msg(noOracle),
  );
  // guessing on a shared / unknown Login ID is slowed down the same way
  const ghostId = `chk-ghost-${stamp}`;
  let ghostWait = "";
  for (let i = 0; i < 6; i++) {
    const e = await throwsWith(() => L(ghostId, `Nope-${i}-xx`));
    ghostWait = msg(e);
  }
  const sharedWait = await (async () => {
    let m = "";
    for (let i = 0; i < 6; i++)
      m = msg(await throwsWith(() => L(dupPw, `Nope-${i}-yy`)));
    return m;
  })();
  check(
    "unknown Login ID: wait message after repeated wrong tries",
    /wait/i.test(ghostWait),
    ghostWait,
  );
  check(
    "shared Login ID: the SAME wait message (indistinguishable from unknown)",
    /wait/i.test(sharedWait),
    sharedWait,
  );
  const aAfter = await User.findByPk(dA.id);
  const bAfter = await User.findByPk(dB.id);
  check(
    "...and neither real company account was locked by that guessing",
    aAfter.failedLoginCount === 0 &&
      bAfter.failedLoginCount === 0 &&
      !aAfter.lockedUntil &&
      !bAfter.lockedUntil,
  );

  // platform scope
  const ps = await L(plat.username, P1, { scope: "platform" });
  check(
    "scope=platform + platform username -> platform user",
    ps.user.id === plat.id,
  );
  const psBad = await throwsWith(() => L(shared, P1, { scope: "platform" }));
  check(
    "scope=platform + a company user's name -> invalid",
    /invalid login id or password/i.test(msg(psBad)),
    msg(psBad),
  );
  const platNoScope = await L(plat.username, P1);
  check(
    "platform user can still sign in with no scope (old page)",
    platNoScope.user.id === plat.id,
  );

  // lockout
  await User.update(
    { lockedUntil: new Date(Date.now() + 10 * 60_000) },
    { where: { id: raviA.id } },
  );
  const lockedTry = await throwsWith(() => L(shared, P1));
  check(
    "locked account is never password-checked: A's correct password, no code -> not signed in",
    /invalid login id or password/i.test(msg(lockedTry)),
    msg(lockedTry),
  );
  const lockedHint = await throwsWith(() => L(shared, P1, { hint: tA.slug }));
  check(
    "...with the remembered company code the person gets the clear 'wait' message",
    /wait/i.test(msg(lockedHint)),
    msg(lockedHint),
  );
  const otherWhileLocked = await L(shared, P2);
  check(
    "the other company's user still signs in while A is locked",
    otherWhileLocked.user.id === raviB.id,
  );
  const lockProbe = await throwsWith(() => L(shared, "Nope-Nope-000"));
  check(
    "wrong password while one candidate is locked -> the same normal message",
    /invalid login id or password/i.test(msg(lockProbe)),
    msg(lockProbe),
  );
  await User.update({ lockedUntil: null }, { where: { id: raviA.id } });

  // inactive candidate is ignored in the ambiguous path
  await User.update({ isActive: false }, { where: { id: raviB.id } });
  const inactiveSkip = await L(shared, P1);
  check(
    "inactive account is ignored; the active one signs in",
    inactiveSkip.user.id === raviA.id,
  );
  const inactiveOnly = await throwsWith(() => L(shared, P2));
  check(
    "inactive account's password -> invalid",
    /invalid login id or password/i.test(msg(inactiveOnly)),
    msg(inactiveOnly),
  );
  await User.update({ isActive: true }, { where: { id: raviB.id } });

  // ------------------------------------------------- repository lookups
  console.log("\n== 6. Lookups ==");
  const inA = await userRepository.findByUsernameInScope(shared, tA.id);
  const inB = await userRepository.findByUsernameInScope(shared, tB.id);
  const inNone = await userRepository.findByUsernameInScope(shared, null);
  check("findByUsernameInScope: company A", inA?.id === raviA.id);
  check("findByUsernameInScope: company B", inB?.id === raviB.id);
  check(
    "findByUsernameInScope: platform scope finds nothing for a company username",
    inNone === null,
  );
  const all = await userRepository.findAllByUsernameWithRole(shared);
  check("findAllByUsernameWithRole returns both", all.length === 2);

  // ------------------------------------------------- new-client hardening
  console.log("\n== 7. New-client hardening ==");
  const base = {
    name: "Ravi K",
    password: "Zzzz-Pass-9999",
    role: "cashier",
    locationIds: [locA.id],
  };
  const t1 = createUserSchema.safeParse({ ...base, username: "  ravi.k  " });
  check(
    "create: username is trimmed",
    t1.success && t1.data.username === "ravi.k",
  );
  check(
    "create: 2-char username still rejected",
    !createUserSchema.safeParse({ ...base, username: "ab" }).success,
  );
  check(
    "create: 101-char username rejected (DB column is 100)",
    !createUserSchema.safeParse({ ...base, username: "x".repeat(101) }).success,
  );
  check(
    "create: 100-char username accepted",
    createUserSchema.safeParse({ ...base, username: "x".repeat(100) }).success,
  );
  check(
    "create: only-spaces username rejected",
    !createUserSchema.safeParse({ ...base, username: "     " }).success,
  );
  const t2 = updateUserSchema.safeParse({ username: " new.name " });
  check(
    "update: username trimmed",
    t2.success && t2.data.username === "new.name",
  );
  check(
    "update: username still optional",
    updateUserSchema.safeParse({ name: "Ravi" }).success,
  );

  const sg = `chk-sg-${stamp}`;
  check("free slug is returned unchanged", (await uniqueTenantSlug(sg)) === sg);
  await mkTenant(sg);
  check("taken slug -> '-2'", (await uniqueTenantSlug(sg)) === `${sg}-2`);
  await mkTenant(`${sg}-2`);
  check("'-2' also taken -> '-3'", (await uniqueTenantSlug(sg)) === `${sg}-3`);
  const long = await uniqueTenantSlug("z".repeat(200));
  check(
    "very long name still fits the 80-char column",
    long.length <= 80,
    String(long.length),
  );
  const empty = await uniqueTenantSlug("");
  check(
    "empty name falls back to 'tenant'",
    /^tenant(-\d+)?$/.test(empty),
    empty,
  );

  // ------------------------------------------------- Login ID (name@company-code)
  console.log("\n== 8. Login ID, suggestions, staff rules ==");
  const rules = require("../src/utils/usernameRules");
  const {
    suggestCompanyCode,
    isReservedCompanyCode,
  } = require("../src/utils/tenantSlug");
  const { createTenantSchema } = require("../src/dto/platform.dto");
  const L2 = (u: string, p: string, opts: any = {}) =>
    authService.login(u, p, "1.2.3.4", "chk", opts);

  // pure helpers
  check(
    "normalize: trim + lower-case",
    rules.normalizeStaffUsername("  Ravi.K ") === "ravi.k",
  );
  check(
    "rules: good username accepted",
    rules.staffUsernameProblem("ravi.k_1-x") === null,
  );
  check(
    "rules: '@' rejected",
    /@/.test(rules.staffUsernameProblem("ravi@x") ?? ""),
  );
  check("rules: space rejected", rules.staffUsernameProblem("ravi k") !== null);
  check("rules: 2 chars rejected", rules.staffUsernameProblem("ab") !== null);
  check(
    "rules: 51 chars rejected",
    rules.staffUsernameProblem("a".repeat(51)) !== null,
  );
  check(
    "loginIdFor",
    rules.loginIdFor("ravi", "gameon") === "ravi@gameon" &&
      rules.loginIdFor("ravi", null) === "ravi",
  );
  const sp = rules.splitLoginId("Ravi@GameOn");
  check(
    "splitLoginId: lower-cases company, keeps name",
    sp?.local === "Ravi" && sp?.company === "gameon",
  );
  check(
    "splitLoginId: no @ / leading @ / trailing @ -> null",
    !rules.splitLoginId("ravi") &&
      !rules.splitLoginId("@x") &&
      !rules.splitLoginId("ravi@"),
  );
  const ideas = rules.usernameIdeas("Ravi Kumar");
  check(
    "ideas for 'Ravi Kumar'",
    ideas[0] === "ravi" &&
      ideas.includes("ravi.kumar") &&
      ideas.includes("ravik") &&
      ideas.includes("rkumar"),
    ideas.join(","),
  );
  check(
    "ideas for one-word short name 'Al' fall back",
    rules.usernameIdeas("Al").length === 1 &&
      rules.usernameIdeas("Al")[0] === "al.staff",
  );
  check("ideas for blank -> none", rules.usernameIdeas("  ").length === 0);

  // company code suggestions (GameOn / ZoopUp examples)
  check("code: GameOn -> gameon", suggestCompanyCode("GameOn") === "gameon");
  check("code: ZoopUp -> zoopup", suggestCompanyCode("ZoopUp") === "zoopup");
  check(
    "code: 'Big Fun Zone' -> bigfun",
    suggestCompanyCode("Big Fun Zone") === "bigfun",
    suggestCompanyCode("Big Fun Zone"),
  );
  check(
    "code: legal words dropped",
    suggestCompanyCode("The Funtime Zone (India) LLP") === "funtime",
    suggestCompanyCode("The Funtime Zone (India) LLP"),
  );
  check("code: blank -> 'company'", suggestCompanyCode("   ") === "company");
  check(
    "code: always within 20 chars",
    suggestCompanyCode("Supercalifragilisticexpialidocious Games").length <= 20,
  );
  check(
    "reserved: admin / api / www",
    isReservedCompanyCode("admin") &&
      isReservedCompanyCode("api") &&
      isReservedCompanyCode("www"),
  );
  check(
    "reserved code gets a number",
    (await uniqueTenantSlug("admin")) === "admin-2",
  );
  const ct = (extra: any) =>
    createTenantSchema.safeParse({
      company_name: "Zoop",
      plan: "starter",
      admin_name: "O",
      admin_email: "o@x.com",
      admin_password: "Zzzz-Pass-9999",
      ...extra,
    });
  check("createTenant: company_code is optional", ct({}).success);
  check(
    "createTenant: valid company_code accepted + lower-cased",
    ct({ company_code: " ZoopUp " }).success &&
      ct({ company_code: " ZoopUp " }).data.company_code === "zoopup",
  );
  check(
    "createTenant: bad company_code rejected",
    !ct({ company_code: "a" }).success &&
      !ct({ company_code: "-bad-" }).success &&
      !ct({ company_code: "has space" }).success,
  );

  // onboarding a company through the real service (code from the name / chosen / clash)
  const platformService = require("../src/services/platform.service").default;
  const nmBase = `Chkzoop ${stamp}`;
  const t1c = await platformService.createTenant({
    company_name: nmBase,
    plan: "starter",
    admin_name: "Own",
    admin_email: `own1-${stamp}@example.com`,
    admin_password: "Zzzz-Pass-9999",
  });
  created.tenants.push(t1c.id);
  check(
    "onboarding: code made from the company name",
    t1c.slug === `chkzoop${stamp}`.slice(0, 20) ||
      t1c.slug === "chkzoop" ||
      t1c.slug.startsWith("chkzoop"),
    t1c.slug,
  );
  const t2c = await platformService.createTenant({
    company_name: nmBase,
    plan: "starter",
    admin_name: "Own",
    admin_email: `own2-${stamp}@example.com`,
    admin_password: "Zzzz-Pass-9999",
  });
  created.tenants.push(t2c.id);
  check(
    "onboarding: same company name again -> code gets '-2', not an error",
    t2c.slug === `${t1c.slug}-2`,
    `${t1c.slug} / ${t2c.slug}`,
  );
  const t3c = await platformService.createTenant({
    company_name: "Anything",
    plan: "starter",
    admin_name: "Own",
    admin_email: `own3-${stamp}@example.com`,
    admin_password: "Zzzz-Pass-9999",
    company_code: `chk-pick-${stamp}`,
  });
  created.tenants.push(t3c.id);
  check(
    "onboarding: a code chosen by the admin is used as-is",
    t3c.slug === `chk-pick-${stamp}`,
    t3c.slug,
  );
  const t4c = await throwsWith(() =>
    platformService.createTenant({
      company_name: "Other",
      plan: "starter",
      admin_name: "Own",
      admin_email: `own4-${stamp}@example.com`,
      admin_password: "Zzzz-Pass-9999",
      company_code: `chk-pick-${stamp}`,
    }),
  );
  check(
    "onboarding: chosen code already taken -> clear conflict (never silently changed)",
    /not available/i.test(msg(t4c)),
    msg(t4c),
  );
  const t5c = await throwsWith(() =>
    platformService.createTenant({
      company_name: "Other",
      plan: "starter",
      admin_name: "Own",
      admin_email: `own5-${stamp}@example.com`,
      admin_password: "Zzzz-Pass-9999",
      company_code: "admin",
    }),
  );
  check(
    "onboarding: reserved code ('admin') refused",
    /not available/i.test(msg(t5c)),
    msg(t5c),
  );
  const ownerLogin = await L2(`own1-${stamp}@example.com`, "Zzzz-Pass-9999");
  check(
    "onboarding: owner (username = email) signs in with the email, companyCode in result",
    ownerLogin.user.companyCode === t1c.slug,
    String(ownerLogin.user.companyCode),
  );
  const ownerLoginId = await L2(
    `own1-${stamp}@example.com@${t1c.slug}`,
    "Zzzz-Pass-9999",
  );
  check(
    "onboarding: owner can also use email@companycode",
    ownerLoginId.user.companyCode === t1c.slug,
  );

  // login with Login ID
  const idOk = await L2(`${shared}@${tA.slug}`, P1);
  check(
    "Login ID name@companyA -> company A's user",
    idOk.user.id === raviA.id,
  );
  const idOkB = await L2(`${shared}@${tB.slug}`, P2);
  check(
    "Login ID name@companyB -> company B's user",
    idOkB.user.id === raviB.id,
  );
  const idCase = await L2(`${shared}@${tA.slug.toUpperCase()}`, P1);
  check(
    "Login ID: company part is case-insensitive",
    idCase.user.id === raviA.id,
  );
  const idWrongCo = await throwsWith(() => L2(`${shared}@${tA.slug}`, P2));
  check(
    "Login ID A + B's password -> invalid",
    /invalid login id or password/i.test(msg(idWrongCo)),
    msg(idWrongCo),
  );
  const idNoCo = await throwsWith(() => L2(`${shared}@no-such-${stamp}`, P1));
  check(
    "Login ID with unknown company -> generic invalid",
    /invalid login id or password/i.test(msg(idNoCo)),
    msg(idNoCo),
  );
  const idNoUser = await throwsWith(() => L2(`nobody-${stamp}@${tA.slug}`, P1));
  check(
    "Login ID with unknown name -> generic invalid",
    /invalid login id or password/i.test(msg(idNoUser)),
    msg(idNoUser),
  );
  const idTenantField = await L2(`${shared}@${tA.slug}`, P1, {
    tenant: tA.slug,
  });
  check(
    "Login ID + same company in the code box -> works",
    idTenantField.user.id === raviA.id,
  );
  const mailName = `chk-mail-${stamp}@example.com`;
  const mailU = await mkUser(tA.id, "cashier", mailName, P1, [locA.id]);
  const mailIn = await L2(mailName, P1);
  check(
    "an old username that IS an email still signs in as-is (literal tried first)",
    mailIn.user.id === mailU.id,
  );
  check(
    "login result carries companyCode",
    idOk.user.companyCode === tA.slug,
    String(idOk.user.companyCode),
  );
  const platRes = await L2(plat.username, P1, { scope: "platform" });
  check(
    "platform login: companyCode is null",
    platRes.user.companyCode === null || platRes.user.companyCode === undefined,
  );

  // suggestions + availability (creator = company A's owner)
  const nm2 = `Sug${stamp}`;
  const sug1 = await userService.suggestUsernames(cA, `${nm2} Kumar`);
  check("suggestions: company code returned", sug1.companyCode === tA.slug);
  check(
    "suggestions: up to 4, first is the first name",
    sug1.suggestions.length === 4 &&
      sug1.suggestions[0].username === nm2.toLowerCase(),
    JSON.stringify(sug1.suggestions),
  );
  check(
    "suggestions: each carries its Login ID",
    sug1.suggestions.every(
      (s: any) => s.loginId === `${s.username}@${tA.slug}`,
    ),
  );
  await mkUser(tA.id, "cashier", nm2.toLowerCase(), P1, [locA.id]);
  const sug2 = await userService.suggestUsernames(cA, `${nm2} Kumar`);
  check(
    "suggestions: a taken one is skipped",
    !sug2.suggestions.some((s: any) => s.username === nm2.toLowerCase()) &&
      sug2.suggestions.length === 4,
  );
  const sug3 = await userService.suggestUsernames(cB, `${nm2} Kumar`);
  check(
    "suggestions: other company still gets the plain first name",
    sug3.suggestions[0].username === nm2.toLowerCase(),
  );
  const sug0 = await userService.suggestUsernames(cA, "  ");
  check("suggestions: blank name -> empty list", sug0.suggestions.length === 0);
  const av1 = await userService.checkUsernameAvailable(cA, nm2.toUpperCase());
  check(
    "availability: taken name (case-insensitive) -> not available",
    av1.available === false && /already/i.test(av1.reason),
    JSON.stringify(av1),
  );
  const av2 = await userService.checkUsernameAvailable(cB, `Free-${stamp}`);
  check(
    "availability: free name -> available + Login ID",
    av2.available === true && av2.loginId === `free-${stamp}@${tB.slug}`,
    JSON.stringify(av2),
  );
  const av3 = await userService.checkUsernameAvailable(cA, "ab");
  check(
    "availability: too short -> reason",
    av3.available === false && !!av3.reason,
  );
  const av4 = await userService.checkUsernameAvailable(cA, "ra vi");
  check(
    "availability: space -> reason",
    av4.available === false && !!av4.reason,
  );

  // create-user rules (tenant mode)
  const cu = await userService.createUser(cA, {
    name: "Ravi K",
    username: `  Ravi.${stamp} `,
    password: "Zzzz-Pass-9999",
    role: "cashier",
    locationIds: [locA.id],
  } as any);
  created.users.push(cu.id);
  check(
    "createUser: username stored lower-case + trimmed",
    cu.username === `ravi.${stamp}`,
    cu.username,
  );
  check(
    "createUser: response has the Login ID to hand over",
    cu.loginId === `ravi.${stamp}@${tA.slug}`,
    cu.loginId,
  );
  const cuAt = await throwsWith(() =>
    userService.createUser(cA, {
      name: "x",
      username: `a@b-${stamp}`,
      password: "Zzzz-Pass-9999",
      role: "cashier",
      locationIds: [locA.id],
    } as any),
  );
  check(
    "createUser: '@' in username refused with a clear message",
    /@/.test(msg(cuAt)) && !/already taken/i.test(msg(cuAt)),
    msg(cuAt),
  );
  const cuSp = await throwsWith(() =>
    userService.createUser(cA, {
      name: "x",
      username: `a b ${stamp}`,
      password: "Zzzz-Pass-9999",
      role: "cashier",
      locationIds: [locA.id],
    } as any),
  );
  check(
    "createUser: space in username refused",
    cuSp !== null && /letters|space/i.test(msg(cuSp)),
    msg(cuSp),
  );
  const cuCase = await throwsWith(() =>
    userService.createUser(cA, {
      name: "x",
      username: `RAVI.${stamp.toUpperCase()}`,
      password: "Zzzz-Pass-9999",
      role: "cashier",
      locationIds: [locA.id],
    } as any),
  );
  check(
    "createUser: same name in different case -> 'already taken'",
    /already taken/i.test(msg(cuCase)),
    msg(cuCase),
  );

  // old usernames (mixed case / space) keep working and can be edited
  const legacyName = `Legacy Name ${stamp}`;
  const legacy = await mkUser(tA.id, "cashier", legacyName, P1, [locA.id]);
  const legacyLogin = await L2(legacyName, P1);
  check(
    "legacy username with space/caps still signs in",
    legacyLogin.user.id === legacy.id,
  );
  const legacyEdit = await throwsWith(() =>
    userService.updateUser(cA, legacy.id, {
      name: "Renamed",
      username: legacyName,
    } as any),
  );
  check(
    "editing a person while sending their OLD username back is accepted",
    legacyEdit === null,
    msg(legacyEdit),
  );
  const legacyBad = await throwsWith(() =>
    userService.updateUser(cA, legacy.id, { username: "new name!" } as any),
  );
  check("changing to a NEW invalid username is refused", legacyBad !== null);

  // global mode must stay exactly as before
  process.env.USERNAME_SCOPE = "global";
  const gMixed = await userService.checkUsernameAvailable(
    cA,
    `  Mixed.Case-${stamp} `,
  );
  check(
    "global mode: availability does not lower-case or apply new rules",
    gMixed.username === `Mixed.Case-${stamp}`,
    JSON.stringify(gMixed),
  );
  const gCreate = await userService.createUser(cA, {
    name: "g",
    username: `Glob Mixed ${stamp}`,
    password: "Zzzz-Pass-9999",
    role: "cashier",
    locationIds: [locA.id],
  } as any);
  created.users.push(gCreate.id);
  check(
    "global mode: createUser keeps the old free-form username",
    gCreate.username === `Glob Mixed ${stamp}`,
    gCreate.username,
  );
  process.env.USERNAME_SCOPE = "tenant";

  delete process.env.USERNAME_SCOPE;
  check(
    "back to default mode: the global rule is back (company B user -> taken)",
    (await userRepository.usernameTaken(owner.username, tB.id)) === true,
  );
}

async function cleanup() {
  try {
    await new Promise((r) => setTimeout(r, 600));
    if (created.tenants.length) {
      // users made by the services themselves (company owners etc.)
      const extra = await User.findAll({
        where: { tenantId: { [Op.in]: created.tenants } },
        attributes: ["id"],
        paranoid: false,
      });
      for (const u of extra)
        if (!created.users.includes(u.id)) created.users.push(u.id);
    }
    if (created.users.length) {
      await AuditLog.destroy({
        where: { actorId: { [Op.in]: created.users } },
      });
      await LoginLog.destroy({ where: { userId: { [Op.in]: created.users } } });
      await UserLocation.destroy({
        where: { userId: { [Op.in]: created.users } },
      });
    }
    if (created.tenants.length) {
      await AuditLog.destroy({
        where: { tenantId: { [Op.in]: created.tenants } },
      });
      await sequelize.query(
        "DELETE FROM users WHERE tenant_id IN (:ids) OR id IN (:uids)",
        {
          replacements: {
            ids: created.tenants,
            uids: created.users.length ? created.users : ["-"],
          },
        },
      );
      await sequelize.query(
        "DELETE FROM user_locations WHERE location_id IN (:l)",
        {
          replacements: {
            l: created.locations.length ? created.locations : ["-"],
          },
        },
      );
    }
    if (created.locations.length)
      await Location.destroy({
        where: { id: { [Op.in]: created.locations } },
        force: true,
      });
    if (created.tenants.length)
      await Tenant.destroy({
        where: { id: { [Op.in]: created.tenants } },
        force: true,
      });
  } catch (e) {
    console.error("cleanup problem (delete chk-* rows by hand):", e);
  }
  if (oldIndexDropped) {
    try {
      await sequelize.query(
        "ALTER TABLE users ADD UNIQUE INDEX username (username)",
      );
      console.log("(old global username index restored)");
    } catch (e) {
      console.error(
        "COULD NOT RESTORE the old index - leftover duplicate usernames? Fix by hand:\n  ALTER TABLE users ADD UNIQUE INDEX username (username);",
        e,
      );
      failures++;
    }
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
