/*
 * Checks for the password rules (src/utils/passwordRules.ts) and that they are
 * applied everywhere a password is set: new staff, password reset by an
 * owner, "change my password", and a new company's owner.
 *
 * Local database only:  ALLOW_TEST_DB=yes npx ts-node --transpile-only scripts/check-password-rules.ts
 */
import bcrypt from "bcryptjs";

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
process.env.CUSTOMER_JWT_SECRET =
  process.env.CUSTOMER_JWT_SECRET || "chk-customer-secret";
const jwt = require("jsonwebtoken");
const Customer = require("../src/db/models/customer").default;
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
const platformService = require("../src/services/platform.service").default;
const customerAuth = require("../src/services/customerAuth.service").default;
const { passwordProblem } = require("../src/utils/passwordRules");
const { createTenantSchema } = require("../src/dto/platform.dto");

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

(async () => {
  const stamp = Date.now().toString(36);
  const ctx = {
    loginId: "ravi.kumar",
    name: "Ravi Kumar",
    companyName: "Big Fun Zone",
    companyCode: "bigfun",
  };

  console.log("\n== 1. The rule itself ==");
  const mustBlock: [string, string][] = [
    ["too short", "Ab1!xyz"],
    ["12345678", "12345678"],
    ["password", "password"],
    ["Password@123 (common + digits/symbol)", "Password@123"],
    ["Qwerty123", "Qwerty123"],
    ["P@ssw0rd (look-alike letters)", "P@ssw0rd"],
    ["Welcome#2026", "Welcome#2026"],
    ["admin12345", "admin12345"],
    ["aaaaaaaa (repeated)", "aaaaaaaa"],
    ["12341234 (repeated chunk)", "12341234"],
    ["11112222 (two characters only)", "11112222"],
    ["abcdefgh (in a row)", "abcdefgh"],
    ["87654321 (in a row, backwards)", "87654321"],
    ["qwertyui (keyboard row)", "qwertyui"],
    ["gameon2026 (product name)", "gameon2026"],
    ["Zoopup@1 (common root)", "Zoopup@1"],
    ["contains the Login ID", "ravi.kumar99"],
    ["contains the person's name", "Kumar#4821x"],
    ["contains the company name", "BigFun#2026"],
    ["73 characters", "a1".repeat(10) + "Zq9".repeat(18)],
  ];
  for (const [label, pw] of mustBlock) {
    check(`blocked: ${label}`, passwordProblem(pw, ctx) !== null, pw);
  }
  const mustAllow = [
    "chai-pakoda-monsoon",
    "Tr0ub4dor&3xyz",
    "blue-tiger-parking-42",
    "83749205",
    "mango.lassi.river",
    "Kd9#mPq2vLx",
    "ChangeMe-To-Something-Long-9",
  ];
  for (const pw of mustAllow) {
    check(
      `allowed: ${pw}`,
      passwordProblem(pw, ctx) === null,
      String(passwordProblem(pw, ctx)),
    );
  }
  check(
    "messages are plain sentences",
    /common/i.test(passwordProblem("password", ctx) ?? "") &&
      /8 characters/.test(passwordProblem("short", ctx) ?? ""),
  );
  check(
    "no composition rule: all-lower-case long passphrase is fine",
    passwordProblem("correct horse battery staple", ctx) === null,
  );
  check(
    "context optional: works with no context",
    passwordProblem("blue-tiger-parking-42") === null &&
      passwordProblem("12345678") !== null,
  );

  console.log("\n== 1b. Cashier: shorter, still safe ==");
  const cashierOk = ["482913", "mango-47", "chai99", "Sunil#4", "tiger7"];
  for (const pw of cashierOk) {
    check(
      `cashier may use: ${pw}`,
      passwordProblem(pw, ctx, "cashier") === null,
      String(passwordProblem(pw, ctx, "cashier")),
    );
  }
  const cashierBad = [
    "12345",
    "123456",
    "111111",
    "000000",
    "654321",
    "abcdef",
    "qwerty",
    "121212",
    "password",
    "112233",
    "159753",
    "pass12",
    "admin1",
    "gameon",
    "ravi.kumar",
  ];
  for (const pw of cashierBad) {
    check(
      `cashier still blocked: ${pw}`,
      passwordProblem(pw, ctx, "cashier") !== null,
      pw,
    );
  }
  check(
    "6 characters is NOT enough for a manager / owner",
    /at least 8/.test(passwordProblem("482913", ctx, "location_admin") ?? "") &&
      /at least 8/.test(
        passwordProblem("482913", ctx, "tenant_super_admin") ?? "",
      ) &&
      /at least 8/.test(passwordProblem("482913", ctx) ?? ""),
  );
  check(
    "cashier message says 6",
    /at least 6/.test(passwordProblem("ab1", ctx, "cashier") ?? ""),
  );

  console.log("\n== 2. Applied where passwords are set ==");
  const t = await Tenant.create({
    name: `Big Fun Zone ${stamp}`,
    slug: `chk-pw-${stamp}`,
    plan: "enterprise",
    billingEmail: `chk-pw-${stamp}@example.com`,
    isInternal: false,
  });
  const loc = await Location.create({
    tenantId: t.id,
    name: "Main",
    city: "x",
  });
  const ownerRole = await Role.findOne({
    where: { name: "tenant_super_admin" },
  });
  const OLD = "Old-Staff-Pw-731";
  const owner = await User.create({
    tenantId: t.id,
    roleId: ownerRole.id,
    name: "Owner One",
    username: `chk-pwo-${stamp}`,
    passwordHash: bcrypt.hashSync(OLD, 4),
  });
  const creator = {
    id: owner.id,
    tenantId: t.id,
    role: "tenant_super_admin",
    locationIds: [loc.id],
  };
  const newStaff = (username: string, password: string) =>
    userService.createUser(creator, {
      name: "Staff Person",
      username,
      password,
      role: "cashier",
      locationIds: [loc.id],
    } as any);

  const weak1 = await throwsWith(() =>
    newStaff(`chk-pw1-${stamp}`, "12345678"),
  );
  check(
    "new staff: a common password is refused with a clear message",
    weak1?.statusCode === 400 && /common|easy/i.test(msg(weak1)),
    msg(weak1),
  );
  const weak2 = await throwsWith(() =>
    newStaff(`chk-pw2-${stamp}`, `chk-pw2-${stamp}-Zq9`),
  );
  check(
    "new staff: a password containing their own Login ID is refused",
    weak2?.statusCode === 400 && /Login ID/i.test(msg(weak2)),
    msg(weak2),
  );
  const weak3 = await throwsWith(() =>
    newStaff(`chk-pw3-${stamp}`, "Zone#7391Qm"),
  );
  check(
    "new staff: a password containing the company name is refused",
    weak3?.statusCode === 400,
    msg(weak3),
  );
  const none = await User.count({
    where: {
      username: [`chk-pw1-${stamp}`, `chk-pw2-${stamp}`, `chk-pw3-${stamp}`],
    },
  });
  check(
    "...and no half-created user was left behind",
    none === 0,
    String(none),
  );

  const shortCashier = await newStaff(`chk-pwc-${stamp}`, "mango-47");
  check(
    "new CASHIER: an easy 8-character password is fine",
    !!shortCashier?.id,
  );
  const sixCashier = await newStaff(`chk-pwd-${stamp}`, "tiger7");
  check("new CASHIER: a 6-character password is fine", !!sixCashier?.id);
  const tooShortCashier = await throwsWith(() =>
    newStaff(`chk-pwe-${stamp}`, "ab12"),
  );
  check(
    "new CASHIER: under 6 is refused",
    tooShortCashier?.statusCode === 400,
    msg(tooShortCashier),
  );
  const managerShort = await throwsWith(() =>
    userService.createUser(creator, {
      name: "Store Manager",
      username: `chk-pwm-${stamp}`,
      password: "tiger7",
      role: "location_admin",
      locationIds: [loc.id],
    } as any),
  );
  check(
    "new MANAGER: 6 characters is refused (needs 8)",
    managerShort?.statusCode === 400 && /at least 8/.test(msg(managerShort)),
    msg(managerShort),
  );
  const managerOk = await userService.createUser(creator, {
    name: "Store Manager",
    username: `chk-pwm2-${stamp}`,
    password: "tiger-lorry-9",
    role: "location_admin",
    locationIds: [loc.id],
  } as any);
  check(
    "new MANAGER: an easy 8+ character passphrase is fine",
    !!managerOk?.id,
  );
  const promote = await throwsWith(() =>
    userService.updateUser(creator, sixCashier.id, {
      role: "location_admin",
      password: "tiger7",
    } as any),
  );
  check(
    "promoting a cashier to manager while setting a 6-character password is refused",
    promote?.statusCode === 400 && /at least 8/.test(msg(promote)),
    msg(promote),
  );

  const good = await newStaff(`chk-pw4-${stamp}`, "mango.lassi.river");
  check("new staff: a good passphrase is accepted", !!good?.id);
  const goodRow = await User.findOne({
    where: { username: `chk-pw4-${stamp}` },
  });
  check(
    "...and the person can sign in with it",
    (
      await authService.login(
        goodRow.username,
        "mango.lassi.river",
        "1.2.3.4",
        "chk",
      )
    ).user.id === goodRow.id,
  );

  const weakReset = await throwsWith(() =>
    userService.updateUser(creator, goodRow.id, {
      password: "password123",
    } as any),
  );
  check(
    "owner resetting a password: a common one is refused",
    weakReset?.statusCode === 400,
    msg(weakReset),
  );
  const stillOld = await User.findByPk(goodRow.id);
  check(
    "...and the old password still works afterwards",
    bcrypt.compareSync("mango.lassi.river", stillOld.passwordHash),
  );
  const okReset = await throwsWith(() =>
    userService.updateUser(creator, goodRow.id, {
      password: "blue-tiger-parking-42",
    } as any),
  );
  check(
    "owner resetting a password: a good one is accepted",
    okReset === null,
    msg(okReset),
  );
  const editNoPw = await throwsWith(() =>
    userService.updateUser(creator, goodRow.id, {
      name: "Renamed Person",
    } as any),
  );
  check(
    "editing a person WITHOUT a new password never checks the password",
    editNoPw === null,
    msg(editNoPw),
  );

  const chWeak = await throwsWith(() =>
    authService.changePassword(owner.id, OLD, "qwerty123"),
  );
  check(
    "change my password: a common one is refused",
    chWeak?.statusCode === 400 && /common|easy/i.test(msg(chWeak)),
    msg(chWeak),
  );
  const chSame = await throwsWith(() =>
    authService.changePassword(owner.id, OLD, OLD),
  );
  check(
    "change my password: same as the current one is refused",
    chSame?.statusCode === 400 && /different/i.test(msg(chSame)),
    msg(chSame),
  );
  const chShort = await throwsWith(() =>
    authService.changePassword(owner.id, OLD, "Ab1!xyz"),
  );
  check(
    "change my password: too short is refused",
    chShort?.statusCode === 400,
    msg(chShort),
  );
  const chOk = await authService.changePassword(
    owner.id,
    OLD,
    "chai-pakoda-monsoon",
  );
  check(
    "change my password: a good one works and returns a fresh token",
    !!chOk.token,
  );

  console.log("\n== 3. New company owner ==");
  check(
    "company onboarding form: owner password under 8 characters is rejected",
    !createTenantSchema.safeParse({
      company_name: "X Co",
      plan: "starter",
      admin_name: "Own",
      admin_email: "o@x.test",
      admin_password: "Ab1!x",
    }).success,
  );
  const before = await Tenant.count();
  const badOwner = await throwsWith(() =>
    platformService.createTenant({
      company_name: `Pwco ${stamp}`,
      plan: "starter",
      admin_name: "Own",
      admin_email: `pw-own-${stamp}@example.com`,
      admin_password: "Password123",
    }),
  );
  check(
    "company onboarding: a common owner password is refused",
    badOwner?.statusCode === 400 && /common|easy/i.test(msg(badOwner)),
    msg(badOwner),
  );
  check("...and no company was created", (await Tenant.count()) === before);
  const goodOwner = await platformService.createTenant({
    company_name: `Pwco ${stamp}`,
    plan: "starter",
    admin_name: "Own",
    admin_email: `pw-own-${stamp}@example.com`,
    admin_password: "Sunset-Rickshaw-Market-8",
  });
  check("company onboarding: a good owner password works", !!goodOwner?.id);
  const ownerOfNew = await User.findOne({ where: { tenantId: goodOwner.id } });

  console.log("\n== 3b. Customers (wallet) ==");
  const phone = `9${Math.floor(100000000 + Math.random() * 899999999)}`;
  const cust = await Customer.create({
    tenantId: t.id,
    locationId: loc.id,
    name: "Anita Sharma",
    phone,
  });
  const tok = jwt.sign(
    { purpose: "set_password", tenantId: t.id, phone },
    process.env.CUSTOMER_JWT_SECRET,
    { expiresIn: "10m" },
  );
  const cWeak = await throwsWith(() =>
    customerAuth.setInitialPassword(t.id, cust.id, tok, "12345678"),
  );
  check(
    "customer: a common password is refused",
    cWeak?.statusCode === 400 && /common|easy/i.test(msg(cWeak)),
    msg(cWeak),
  );
  const cPhone = await throwsWith(() =>
    customerAuth.setInitialPassword(t.id, cust.id, tok, phone),
  );
  check(
    "customer: their own phone number as password is refused",
    cPhone?.statusCode === 400,
    msg(cPhone),
  );
  const cName = await throwsWith(() =>
    customerAuth.setInitialPassword(t.id, cust.id, tok, "Anita#48213"),
  );
  check(
    "customer: their own name inside the password is refused",
    cName?.statusCode === 400,
    msg(cName),
  );
  check(
    "customer: nothing was saved by those refusals",
    (await Customer.findByPk(cust.id)).passwordHash === null,
  );
  const cOk = await customerAuth.setInitialPassword(
    t.id,
    cust.id,
    tok,
    "green-mango-lorry-52",
  );
  check("customer: a good password is accepted", cOk?.success === true);
  await Customer.destroy({ where: { id: cust.id }, force: true });

  console.log("\n== 4. Old passwords are untouched ==");
  const weakOld = await User.create({
    tenantId: t.id,
    roleId: ownerRole.id,
    name: "Legacy Person",
    username: `chk-pwl-${stamp}`,
    passwordHash: bcrypt.hashSync("12345678", 4),
  });
  const legacy = await authService.login(
    weakOld.username,
    "12345678",
    "1.2.3.4",
    "chk",
  );
  check(
    "an existing weak password still signs in (rules apply only when a password is set)",
    legacy.user.id === weakOld.id,
  );

  // ------------------------------------------------------------ clean up
  await new Promise((r) => setTimeout(r, 600));
  const tenantIds = [t.id, goodOwner.id];
  const users = await User.findAll({
    where: { tenantId: tenantIds },
    attributes: ["id"],
  });
  const ids = users.map((u: any) => u.id);
  await AuditLog.destroy({ where: { actorId: ids } }).catch(() => {});
  await LoginLog.destroy({ where: { userId: ids } });
  await UserLocation.destroy({ where: { userId: ids } });
  await sequelize
    .query("DELETE FROM audit_logs WHERE tenant_id IN (:t)", {
      replacements: { t: tenantIds },
    })
    .catch(() => {});
  await User.destroy({ where: { id: ids }, force: true });
  await Location.destroy({ where: { tenantId: tenantIds }, force: true }).catch(
    () => {},
  );
  await Tenant.destroy({ where: { id: tenantIds }, force: true }).catch(
    () => {},
  );

  console.log(
    failures === 0 ? "\nALL CHECKS PASSED" : `\n${failures} CHECK(S) FAILED`,
  );
  await sequelize.close();
  process.exit(failures === 0 ? 0 : 1);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
