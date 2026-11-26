// scripts/twofa-reset.ts
//
// EMERGENCY reset of someone's two-step verification (lost phone AND lost
// recovery codes, and no other admin available). Removes their authenticator,
// recovery codes and remembered devices, and signs them out everywhere. If
// two-step is required for them, the next sign-in links a new authenticator.
//
//   Platform admin:   npx ts-node --transpile-only scripts/twofa-reset.ts you@funova.in --yes
//   A company user:   npx ts-node --transpile-only scripts/twofa-reset.ts ravi --company mycode --yes
//
// Without --yes it only shows who it would reset. Run it where the database
// environment variables point at the database you mean (e.g. `railway run`).
import "dotenv/config";

/* eslint-disable @typescript-eslint/no-var-requires */
const User = require("../src/db/models/user").default;
const Role = require("../src/db/models/role").default;
const Tenant = require("../src/db/models/tenant").default;
const sequelize = require("../src/db/models/sequelize").default;
const twoFactor = require("../src/services/twoFactor.service").default;
const sessions = require("../src/services/userSession.service").default;

async function main() {
  const args = process.argv.slice(2);
  const loginId = args.find((a) => !a.startsWith("--"));
  const ci = args.indexOf("--company");
  const company = ci >= 0 ? args[ci + 1] : null;
  const yes = args.includes("--yes");
  if (!loginId) {
    console.error("Usage: twofa-reset.ts <loginId> [--company <code>] [--yes]");
    process.exit(2);
  }
  let tenantId: string | null = null;
  if (company) {
    const t = await Tenant.findOne({ where: { slug: company } });
    if (!t) {
      console.error(`No company with code "${company}".`);
      process.exit(1);
    }
    tenantId = t.id;
  }
  const user = await User.findOne({
    where: { username: loginId, tenantId },
    include: [{ model: Role }],
  });
  if (!user) {
    console.error("No such login in that scope.");
    process.exit(1);
  }
  const role = (user as any).Role?.name;
  console.log(
    `Found: ${user.name} (${user.username}), role ${role}, linked: ${!!user.twofaConfirmedAt}, required flag: ${!!user.twofaRequired}`,
  );
  if (!yes) {
    console.log("Dry run. Add --yes to reset it.");
    return;
  }
  const keepRequired = !!user.twofaRequired;
  const keepBy = user.twofaRequiredBy;
  await twoFactor.wipe(user.id);
  if (keepRequired) {
    await User.update(
      { twofaRequired: true, twofaRequiredBy: keepBy },
      { where: { id: user.id } },
    );
  }
  await sessions.revokeAllSessions(user.id);
  console.log(
    "Done. They are signed out everywhere and will link a new authenticator at next sign-in" +
      (role === "platform_admin" || keepRequired
        ? "."
        : " (only if they turn it on again)."),
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => sequelize.close());
