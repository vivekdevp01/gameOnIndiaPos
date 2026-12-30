/**
 * Custom recharge amount / bonus permission rules.
 * No database needed - the lookups are replaced with fakes.
 *
 *   node -r ts-node/register/transpile-only --test tests/customAmountPermission.test.ts
 */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import rechargeGuard, {
  CUSTOM_AMOUNT_PERMISSION,
  CUSTOM_BONUS_PERMISSION,
  GuardCreator,
  GuardDeps,
} from "../src/services/rechargeGuard.service";
import {
  BASE_PERMISSIONS,
  allPermissionKeys,
} from "../src/constants/permissions.catalog";

const cashier: GuardCreator = {
  tenantId: "t1",
  userId: "u-cashier",
  role: "cashier",
  locationIds: ["L1"],
};
const owner: GuardCreator = {
  ...cashier,
  userId: "u-owner",
  role: "tenant_super_admin",
};

// tenant packages: 1000 (+100 bonus) and 2000 (+300 bonus); a party package 4500 (+0)
const pkgs = [
  { basePrice: "1000.00", bonusValue: "100.00" },
  { basePrice: "2000.00", bonusValue: "300.00" },
];
const party = { basePrice: "4500.00", bonusValue: "0.00" };

function deps(opts: { visible?: any[]; granted?: string[] } = {}): GuardDeps {
  const granted = new Set(opts.granted ?? []);
  return {
    visibleRechargePackages: async () => opts.visible ?? pkgs,
    packageById: async (_t, id) => (id === "party-1" ? party : null),
    can: async (_c, key) => granted.has(key),
  };
}
// assert.rejects(promise, /regex/) tests String(error), which is "[object Object]"
// for our app errors - so check the message ourselves.
const rejectsMsg = (p: Promise<unknown>, re: RegExp) =>
  assert.rejects(p, (e: any) => {
    assert.equal(e?.statusCode ?? e?.status ?? 403, 403);
    assert.match(String(e?.message), re);
    return true;
  });
const run = (c: GuardCreator, input: any, d: GuardDeps) =>
  rechargeGuard.assertAllowed(c, input, d);

test("a package price+bonus never needs a permission", async () => {
  const r = await run(cashier, { amountMain: 1000, amountBonus: 100 }, deps());
  assert.equal(r.kind, "package");
  const r2 = await run(
    cashier,
    { amountMain: 2000, amountBonus: 300, packageId: "x" },
    deps(),
  );
  assert.equal(r2.kind, "package");
});

test("package amounts match even when sent as text / with decimals", async () => {
  const r = await run(
    cashier,
    { amountMain: 1000.0, amountBonus: 100.0 },
    deps(),
  );
  assert.equal(r.kind, "package");
});

test("a typed amount is refused without the custom-amount permission", async () => {
  await rejectsMsg(
    run(cashier, { amountMain: 750, amountBonus: 0 }, deps()),
    /custom amount/i,
  );
});

test("custom amount with permission is fine at bonus 0, refused with a bonus", async () => {
  const d = deps({ granted: [CUSTOM_AMOUNT_PERMISSION] });
  const ok = await run(cashier, { amountMain: 750, amountBonus: 0 }, d);
  assert.equal(ok.kind, "custom");
  await rejectsMsg(
    run(cashier, { amountMain: 750, amountBonus: 50 }, d),
    /custom bonus/i,
  );
});

test("custom amount + bonus needs both permissions", async () => {
  const both = deps({
    granted: [CUSTOM_AMOUNT_PERMISSION, CUSTOM_BONUS_PERMISSION],
  });
  const ok = await run(cashier, { amountMain: 750, amountBonus: 50 }, both);
  assert.equal(ok.kind, "custom");
  assert.equal(ok.hasBonus, true);
  // bonus permission alone is not enough
  const onlyBonus = deps({ granted: [CUSTOM_BONUS_PERMISSION] });
  await assert.rejects(
    run(cashier, { amountMain: 750, amountBonus: 50 }, onlyBonus),
  );
});

test("a package price with a bumped-up bonus counts as custom", async () => {
  await rejectsMsg(
    run(
      cashier,
      { amountMain: 1000, amountBonus: 500 },
      deps({ granted: [CUSTOM_AMOUNT_PERMISSION] }),
    ),
    /custom bonus/i,
  );
});

test("the owner (Super Admin) may always, and custom ones are still reported", async () => {
  const r = await run(owner, { amountMain: 777, amountBonus: 77 }, deps());
  assert.equal(r.kind, "custom");
});

test("zero main and zero bonus is never blocked (card opened empty)", async () => {
  const r = await run(cashier, { amountMain: 0, amountBonus: 0 }, deps());
  assert.equal(r.kind, "none");
});

test("package named by packageId (party / new-customer package) is allowed at its own price", async () => {
  const r = await run(
    cashier,
    { amountMain: 4500, amountBonus: 0, packageId: "party-1" },
    deps(),
  );
  assert.equal(r.kind, "package");
  // same package id but a different amount is custom
  await assert.rejects(
    run(
      cashier,
      { amountMain: 100, amountBonus: 0, packageId: "party-1" },
      deps(),
    ),
  );
  // unknown package id gives no free pass
  await assert.rejects(
    run(
      cashier,
      { amountMain: 4500, amountBonus: 0, packageId: "nope" },
      deps(),
    ),
  );
});

test("built-in preset tiles are allowed only while there are no recharge packages", async () => {
  const none = deps({ visible: [] });
  const ok = await run(cashier, { amountMain: 2000, amountBonus: 500 }, none);
  assert.equal(ok.kind, "preset");
  // a non-tile amount is still custom
  await assert.rejects(
    run(cashier, { amountMain: 2000, amountBonus: 600 }, none),
  );
  // with real packages present, the tile values give no free pass
  await assert.rejects(
    run(cashier, { amountMain: 3000, amountBonus: 1000 }, deps()),
  );
});

test("Walk-in Quick Sale path is not guarded (it calls cardService.recharge directly)", () => {
  const svc = fs.readFileSync(
    path.join(__dirname, "../src/services/card.service.ts"),
    "utf8",
  );
  assert.ok(!/rechargeGuard/.test(svc), "card.service must not use the guard");
  const quick = fs.readFileSync(
    path.join(__dirname, "../src/services/quickSale.service.ts"),
    "utf8",
  );
  assert.ok(!/rechargeGuard/.test(quick), "quickSale must not use the guard");
});

test("both permissions are in the catalog and on by default for nobody", () => {
  const keys = allPermissionKeys();
  assert.ok(keys.has(CUSTOM_AMOUNT_PERMISSION));
  assert.ok(keys.has(CUSTOM_BONUS_PERMISSION));
  for (const role of Object.keys(
    BASE_PERMISSIONS,
  ) as (keyof typeof BASE_PERMISSIONS)[]) {
    assert.ok(!BASE_PERMISSIONS[role].includes(CUSTOM_AMOUNT_PERMISSION));
    assert.ok(!BASE_PERMISSIONS[role].includes(CUSTOM_BONUS_PERMISSION));
  }
});
