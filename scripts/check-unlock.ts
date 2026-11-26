// scripts/check-unlock.ts
//
// Self-check for the staff-list "locked" state and the Unlock button:
//   - the staff list tells which accounts are locked RIGHT NOW (isLocked,
//     lockedUntil); an expired lock counts as not locked
//   - unlocking a locked account clears the lock and writes ONE audit line
//   - unlocking an account that is not locked does nothing and writes NO
//     audit line (so repeated clicks cannot fill the audit trail)
//   - 5 wrong passwords really lock the account, and Unlock lets the
//     right password in again
// Runs the REAL services against a REAL database. It creates and deletes
// rows (tenant "chk-unlock-*") and refuses to run except on a local DB.
//
// Run (local MySQL with all migrations applied):
//   ALLOW_TEST_DB=yes npx ts-node --transpile-only scripts/check-unlock.ts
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

const created = { tenant: "", users: [] as string[], location: "" };

async function mkUser(
  tenantId: string,
  locationId: string,
  roleName: string,
  username: string,
  password: string,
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
  await UserLocation.create({ userId: u.id, locationId });
  return u;
}

async function unlockAuditCount(tenantId: string, userId: string) {
  return AuditLog.count({
    where: { tenantId, summary: { [Op.like]: "Unlocked account%" } },
    // the audited person is stored on the row; the summary carries the name
  } as any).then(async () => {
    const u = await User.findByPk(userId);
    return AuditLog.count({
      where: {
        tenantId,
        summary: `Unlocked account "${u.name}"`,
      },
    } as any);
  });
}

async function main() {
  const stamp = Date.now().toString(36);
  const t = await Tenant.create({
    name: `chk-unlock-${stamp}`,
    slug: `chk-unlock-${stamp}`,
    plan: "enterprise",
    billingEmail: `chk-unlock-${stamp}@example.com`,
    isInternal: false,
  });
  created.tenant = t.id;
  const loc = await Location.create({
    tenantId: t.id,
    name: "Store",
    city: "x",
  });
  created.location = loc.id;

  const OWN = "Owner-Pass-111";
  const owner = await mkUser(
    t.id,
    loc.id,
    "tenant_super_admin",
    `chk-ul-own-${stamp}`,
    OWN,
  );
  const ctx = {
    tenantId: t.id,
    userId: owner.id,
    role: "tenant_super_admin",
    locationIds: [loc.id],
  };

  const inFuture = new Date(Date.now() + 10 * 60_000);
  const inPast = new Date(Date.now() - 60_000);
  const locked = await mkUser(
    t.id,
    loc.id,
    "cashier",
    `chk-ul-locked-${stamp}`,
    "Pass-1111",
    {
      failedLoginCount: 0,
      lockedUntil: inFuture,
    },
  );
  const expired = await mkUser(
    t.id,
    loc.id,
    "cashier",
    `chk-ul-expired-${stamp}`,
    "Pass-2222",
    {
      failedLoginCount: 0,
      lockedUntil: inPast,
    },
  );
  const clean = await mkUser(
    t.id,
    loc.id,
    "cashier",
    `chk-ul-clean-${stamp}`,
    "Pass-3333",
  );
  const partial = await mkUser(
    t.id,
    loc.id,
    "cashier",
    `chk-ul-partial-${stamp}`,
    "Pass-4444",
    {
      failedLoginCount: 3,
    },
  );

  console.log("\n== 1. Staff list shows who is locked ==");
  const list = await userService.listUsers(ctx, { page: 1, pageSize: 50 });
  const by = (id: string) => list.users.find((u: any) => u.id === id);
  check("locked account: isLocked true", by(locked.id)?.isLocked === true);
  check(
    "locked account: lockedUntil is an ISO time in the future",
    !!by(locked.id)?.lockedUntil &&
      new Date(by(locked.id).lockedUntil).getTime() > Date.now(),
  );
  check("expired lock: isLocked false", by(expired.id)?.isLocked === false);
  check(
    "expired lock: lockedUntil is null",
    by(expired.id)?.lockedUntil === null,
  );
  check("clean account: isLocked false", by(clean.id)?.isLocked === false);
  check(
    "old fields unchanged (id, name, username, role, isActive, locations)",
    ["id", "name", "username", "role", "isActive", "locations"].every(
      (k) => by(clean.id) && k in by(clean.id),
    ),
  );
  check(
    "list never leaks the password hash or the wrong-password count",
    !("passwordHash" in by(clean.id)) && !("failedLoginCount" in by(clean.id)),
  );

  const legacy = await mkUser(
    t.id,
    loc.id,
    "cashier",
    `old@${t.slug}`,
    "Pass-6666",
  );
  const list1b = await userService.listUsers(ctx, { page: 1, pageSize: 50 });
  const by1b = (id: string) => list1b.users.find((u: any) => u.id === id);
  check(
    "list gives each person a Login ID = username@company",
    by1b(clean.id)?.loginId === `${clean.username}@${t.slug}`,
    String(by1b(clean.id)?.loginId),
  );
  check(
    "legacy username that already has @ is shown as-is (no double @)",
    by1b(legacy.id)?.loginId === `old@${t.slug}`,
    String(by1b(legacy.id)?.loginId),
  );

  console.log(
    "\n== 2. Branch manager's list (non-super-admin path) also shows it ==",
  );
  const mgr = await mkUser(
    t.id,
    loc.id,
    "location_admin",
    `chk-ul-mgr-${stamp}`,
    "Pass-5555",
  );
  const mctx = {
    tenantId: t.id,
    userId: mgr.id,
    role: "location_admin",
    locationIds: [loc.id],
  };
  const mlist = await userService.listUsers(mctx, {});
  check(
    "manager list: locked account isLocked true",
    mlist.users.find((u: any) => u.id === locked.id)?.isLocked === true,
  );
  check(
    "manager list: clean account isLocked false",
    mlist.users.find((u: any) => u.id === clean.id)?.isLocked === false,
  );

  console.log("\n== 3. Unlock ==");
  const before = await unlockAuditCount(t.id, locked.id);
  const r1 = await userService.unlockUser(ctx, locked.id);
  check(
    "unlock locked: result unlocked=true, wasLocked=true",
    r1.unlocked === true && r1.wasLocked === true,
    JSON.stringify(r1),
  );
  const afterRow = await User.findByPk(locked.id);
  check(
    "unlock locked: lockedUntil cleared in DB",
    afterRow.lockedUntil === null,
  );
  check(
    "unlock locked: ONE audit line written",
    (await unlockAuditCount(t.id, locked.id)) === before + 1,
  );

  const r2 = await userService.unlockUser(ctx, locked.id);
  check(
    "click again: unlocked=false, wasLocked=false",
    r2.unlocked === false && r2.wasLocked === false,
    JSON.stringify(r2),
  );
  const r3 = await userService.unlockUser(ctx, locked.id);
  check("click a third time: still a no-op", r3.unlocked === false);
  check(
    "repeated clicks wrote NO extra audit lines",
    (await unlockAuditCount(t.id, locked.id)) === before + 1,
  );

  const rClean = await userService.unlockUser(ctx, clean.id);
  check(
    "unlock a never-locked account: no-op",
    rClean.unlocked === false && rClean.wasLocked === false,
  );
  check(
    "...and writes no audit line",
    (await unlockAuditCount(t.id, clean.id)) === 0,
  );

  const rPartial = await userService.unlockUser(ctx, partial.id);
  check(
    "account with 3 wrong tries (not locked): counter cleared, wasLocked=false",
    rPartial.unlocked === true && rPartial.wasLocked === false,
    JSON.stringify(rPartial),
  );
  check(
    "...failedLoginCount back to 0",
    (await User.findByPk(partial.id)).failedLoginCount === 0,
  );

  const rExpired = await userService.unlockUser(ctx, expired.id);
  check(
    "unlock an expired lock: no-op (nothing to unlock)",
    rExpired.unlocked === false,
  );

  const eSelf = await throwsWith(() => userService.unlockUser(ctx, owner.id));
  check("cannot unlock yourself (rule unchanged)", eSelf !== null, msg(eSelf));

  console.log("\n== 4. Real lock-out and unlock through login ==");
  const victim = await mkUser(
    t.id,
    loc.id,
    "cashier",
    `chk-ul-victim-${stamp}`,
    "Right-Pass-1",
  );
  for (let i = 0; i < 5; i++) {
    await throwsWith(() =>
      authService.login(victim.username, "wrong-pass", "1.2.3.4", "chk", {
        tenant: t.slug,
      }),
    );
  }
  const l2 = await userService.listUsers(ctx, { page: 1, pageSize: 50 });
  check(
    "after 5 wrong passwords the list shows the account locked",
    l2.users.find((u: any) => u.id === victim.id)?.isLocked === true,
  );
  const eLocked = await throwsWith(() =>
    authService.login(victim.username, "Right-Pass-1", "1.2.3.4", "chk", {
      tenant: t.slug,
    }),
  );
  check(
    "right password is refused while locked",
    eLocked !== null && /minute|locked|too many/i.test(msg(eLocked)),
    msg(eLocked),
  );
  await userService.unlockUser(ctx, victim.id);
  const l3 = await userService.listUsers(ctx, { page: 1, pageSize: 50 });
  check(
    "after Unlock the list shows not locked",
    l3.users.find((u: any) => u.id === victim.id)?.isLocked === false,
  );
  const eOk = await throwsWith(() =>
    authService.login(victim.username, "Right-Pass-1", "1.2.3.4", "chk", {
      tenant: t.slug,
    }),
  );
  check("right password works after Unlock", eOk === null, msg(eOk));
}

async function cleanup() {
  try {
    await new Promise((r) => setTimeout(r, 600));
    if (created.tenant) {
      const extra = await User.findAll({
        where: { tenantId: created.tenant },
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
    if (created.tenant) {
      await AuditLog.destroy({ where: { tenantId: created.tenant } });
      await sequelize.query("DELETE FROM users WHERE tenant_id = :t", {
        replacements: { t: created.tenant },
      });
    }
    if (created.location)
      await Location.destroy({ where: { id: created.location }, force: true });
    if (created.tenant)
      await Tenant.destroy({ where: { id: created.tenant }, force: true });
  } catch (e) {
    console.error("cleanup problem (delete chk-unlock-* rows by hand):", e);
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
