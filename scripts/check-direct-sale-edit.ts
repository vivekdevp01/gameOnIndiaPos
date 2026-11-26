// scripts/check-direct-sale-edit.ts
//
// Self-check for: (1) Direct Sale payment-mode correction (incl. the cash
// drawer staying in step) and (2) the optional default prize price.
// Runs the REAL services against a REAL database and prints PASS / FAIL.
// It CREATES AND DELETES rows (tenants named "chk-*"), so it refuses to run
// anywhere except a local DB.
//
// Run (local MySQL with all migrations applied):
//   ALLOW_TEST_DB=yes npx ts-node --transpile-only scripts/check-direct-sale-edit.ts
//
// Never point it at production. DB_HOST must be localhost / 127.0.0.1.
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
const Tenant = require("../src/db/models/tenant").default;
const Location = require("../src/db/models/location").default;
const Role = require("../src/db/models/role").default;
const User = require("../src/db/models/user").default;
const UserLocation = require("../src/db/models/userLocation").default;
const InventoryItem = require("../src/db/models/inventoryItem").default;
const DirectSale = require("../src/db/models/directSale").default;
const CashDrawerLedger = require("../src/db/models/cashDrawerLedger").default;
const CashDrawerDay = require("../src/db/models/cashDrawerDay").default;
const CashDrawerBalance = require("../src/db/models/cashDrawerBalance").default;
const sequelize = require("../src/db/models/sequelize").default;
const directSaleService = require("../src/services/directSale.service").default;
const prizeService = require("../src/services/prize.service").default;
const reportService = require("../src/services/report.service").default;
const {
  registerCashDrawerHooks,
} = require("../src/services/cashDrawerHooks.service");
const {
  editDirectSalePaymentModeSchema,
} = require("../src/dto/directSale.dto");
const {
  createPrizeSchema,
  updatePrizeSchema,
} = require("../src/dto/prize.dto");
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
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const tenants: string[] = [];

async function mkUser(
  tenantId: string,
  roleName: string,
  username: string,
  locationIds: string[],
) {
  const role = await Role.findOne({ where: { name: roleName } });
  const u = await User.create({
    tenantId,
    roleId: role.id,
    name: username,
    username,
    passwordHash: bcrypt.hashSync("Correct-Horse-1", 4),
  });
  for (const locationId of locationIds)
    await UserLocation.create({ userId: u.id, locationId });
  return { tenantId, userId: u.id, role: roleName, locationIds };
}

// Net cash the drawer holds for this sale (sum of every ledger row for it).
async function drawerNet(saleId: string) {
  const rows = await CashDrawerLedger.findAll({
    where: { sourceType: "direct_sale", sourceId: saleId },
  });
  return {
    net: rows.reduce((s: number, r: any) => s + parseFloat(r.amount), 0),
    rows: rows.length,
  };
}

async function main() {
  registerCashDrawerHooks();
  const stamp = Date.now().toString(36);
  const t = await Tenant.create({
    name: `chk-ds-${stamp}`,
    slug: `chk-ds-${stamp}`,
    plan: "enterprise",
    billingEmail: `chk-ds-${stamp}@example.com`,
    isInternal: false,
  });
  tenants.push(t.id);
  const locA = await Location.create({
    tenantId: t.id,
    name: "chk A",
    city: "x",
  });
  const locB = await Location.create({
    tenantId: t.id,
    name: "chk B",
    city: "x",
  });
  const sa = await mkUser(t.id, "tenant_super_admin", `chk-sa-${stamp}`, []);
  const smA = await mkUser(t.id, "location_admin", `chk-sma-${stamp}`, [
    locA.id,
  ]);
  const smB = await mkUser(t.id, "location_admin", `chk-smb-${stamp}`, [
    locB.id,
  ]);
  const cashierA = await mkUser(t.id, "cashier", `chk-c-${stamp}`, [locA.id]);

  // The branch's cash drawer must be set up (opening balance) for any cash
  // movement to be recorded - same as in the real app.
  for (const account of ["main", "petty"]) {
    await CashDrawerBalance.create({
      tenantId: t.id,
      locationId: locA.id,
      account,
      currentBalance: "0.00",
    });
  }

  const item = await InventoryItem.create({
    tenantId: t.id,
    locationId: locA.id,
    name: "chk water",
    stockQty: 100,
    salePrice: "20.00",
  });

  const sell = async (paymentMode: string, qty = 5, splits?: any[]) => {
    const r = await directSaleService.createDirectSale(smA, {
      locationId: locA.id,
      items: [
        { itemType: "inventory", inventoryItemId: item.id, qty, unitPrice: 20 },
      ],
      ...(splits ? { splits } : { paymentMode }),
    });
    await sleep(400); // cash-drawer capture runs after commit
    return r.id as string;
  };

  console.log("\n--- input validation ---");
  check(
    "edit needs a reason",
    !editDirectSalePaymentModeSchema.safeParse({ newPaymentMode: "UPI" })
      .success,
  );
  check(
    "edit rejects a 1-char reason",
    !editDirectSalePaymentModeSchema.safeParse({
      newPaymentMode: "UPI",
      reason: "x",
    }).success,
  );
  check(
    "edit cannot target MIXED",
    !editDirectSalePaymentModeSchema.safeParse({
      newPaymentMode: "MIXED",
      reason: "typo fix",
    }).success,
  );
  check(
    "edit accepts UPI + reason",
    editDirectSalePaymentModeSchema.safeParse({
      newPaymentMode: "UPI",
      reason: "tapped cash by mistake",
    }).success,
  );

  console.log("\n--- who can reach the route ---");
  const gate = (role: string) => {
    let err: any = null;
    try {
      authorize("tenant_super_admin", "location_admin")(
        { user: { role }, method: "PATCH" } as any,
        {} as any,
        (() => {}) as any,
      );
    } catch (e) {
      err = e;
    }
    return err;
  };
  check(
    "super admin passes the role gate",
    gate("tenant_super_admin") === null,
  );
  check("store manager passes the role gate", gate("location_admin") === null);
  check("cashier is blocked by the role gate", gate("cashier") !== null);

  console.log("\n--- CASH -> UPI keeps the cash drawer right ---");
  const s1 = await sell("CASH");
  let d = await drawerNet(s1);
  check("cash sale put +100 in the drawer", d.net === 100, JSON.stringify(d));
  const r1 = await directSaleService.editPaymentMode(smA, s1, {
    newPaymentMode: "UPI",
    reason: "customer paid by UPI",
  });
  await sleep(400);
  d = await drawerNet(s1);
  check("mode is now UPI", r1.paymentMode === "UPI");
  check("old mode (CASH) is kept", r1.originalPaymentMode === "CASH");
  check(
    "drawer net back to 0 (cash taken out)",
    d.net === 0,
    JSON.stringify(d),
  );
  const row1 = await DirectSale.findByPk(s1);
  check(
    "who / when / why recorded",
    row1.paymentModeEditedBy === smA.userId &&
      !!row1.paymentModeEditedAt &&
      row1.paymentModeEditReason === "customer paid by UPI",
  );

  console.log(
    "\n--- UPI -> CASH puts it back, original stays the FIRST mode ---",
  );
  const r2 = await directSaleService.editPaymentMode(smA, s1, {
    newPaymentMode: "CASH",
    reason: "it was cash after all",
  });
  await sleep(400);
  d = await drawerNet(s1);
  check("mode is CASH again", r2.paymentMode === "CASH");
  check(
    "original is still CASH (first value)",
    r2.originalPaymentMode === "CASH",
  );
  check("drawer holds +100 again", d.net === 100, JSON.stringify(d));

  console.log("\n--- CARD -> CASH adds cash, CASH untouched otherwise ---");
  const s2 = await sell("CARD");
  check("card sale put nothing in the drawer", (await drawerNet(s2)).net === 0);
  await directSaleService.editPaymentMode(smA, s2, {
    newPaymentMode: "CASH",
    reason: "actually cash",
  });
  await sleep(400);
  check(
    "CARD -> CASH puts +100 in the drawer",
    (await drawerNet(s2)).net === 100,
  );
  const s2b = await sell("UPI");
  await directSaleService.editPaymentMode(smA, s2b, {
    newPaymentMode: "CARD",
    reason: "swiped card",
  });
  await sleep(300);
  check(
    "UPI -> CARD leaves the drawer alone",
    (await drawerNet(s2b)).net === 0,
  );

  console.log("\n--- refusals ---");
  let e: any = await throwsWith(() =>
    directSaleService.editPaymentMode(smA, s1, {
      newPaymentMode: "CASH",
      reason: "same again",
    }),
  );
  check(
    "same mode is refused",
    !!e && /already recorded/.test(e.message),
    e?.message,
  );
  const sMixed = await sell("", 5, [
    { paymentMode: "CASH", amount: 60 },
    { paymentMode: "UPI", amount: 40 },
  ]);
  e = await throwsWith(() =>
    directSaleService.editPaymentMode(sa, sMixed, {
      newPaymentMode: "CASH",
      reason: "fix split",
    }),
  );
  check(
    "split (MIXED) sale is refused, even for super admin",
    !!e && /Split payments/.test(e.message),
    e?.message,
  );
  e = await throwsWith(() =>
    directSaleService.editPaymentMode(smB, s1, {
      newPaymentMode: "UPI",
      reason: "wrong branch",
    }),
  );
  check(
    "store manager of ANOTHER branch is refused",
    !!e && /own branch/.test(e.message),
    e?.message,
  );
  e = await throwsWith(() =>
    directSaleService.editPaymentMode(
      smA,
      "00000000-0000-4000-8000-000000000000",
      { newPaymentMode: "UPI", reason: "nothing here" },
    ),
  );
  check(
    "unknown sale -> not found",
    !!e && /not found/i.test(e.message),
    e?.message,
  );

  console.log("\n--- older sales ---");
  const sOld = await sell("CASH");
  await sequelize.query(
    "UPDATE direct_sales SET created_at = DATE_SUB(created_at, INTERVAL 2 DAY) WHERE id = :id",
    { replacements: { id: sOld } },
  );
  e = await throwsWith(() =>
    directSaleService.editPaymentMode(smA, sOld, {
      newPaymentMode: "UPI",
      reason: "old sale fix",
    }),
  );
  check(
    "store manager cannot edit a previous day's sale",
    !!e && /same day/.test(e.message),
    e?.message,
  );
  const okOld = await directSaleService.editPaymentMode(sa, sOld, {
    newPaymentMode: "UPI",
    reason: "old sale fix",
  });
  check(
    "super admin can edit an older sale (drawer day still open)",
    okOld.paymentMode === "UPI",
  );
  const oldDate = new Date(Date.now() - 2 * 86400000).toLocaleDateString(
    "en-CA",
    { timeZone: "Asia/Kolkata" },
  );
  await CashDrawerDay.create({
    tenantId: t.id,
    locationId: locA.id,
    drawerDate: oldDate,
    openingMain: "0",
    openingPetty: "0",
    status: "closed",
  });
  e = await throwsWith(() =>
    directSaleService.editPaymentMode(sa, sOld, {
      newPaymentMode: "CASH",
      reason: "after close",
    }),
  );
  check(
    "nobody can edit once that day's drawer is closed",
    !!e && /already closed/.test(e.message),
    e?.message,
  );

  console.log("\n--- report shows the edit ---");
  const today = new Date().toLocaleDateString("en-CA", {
    timeZone: "Asia/Kolkata",
  });
  const rep = await reportService.getDirectSaleReport(smA, {
    startDate: today,
    endDate: today,
    page: 1,
    pageSize: 50,
  });
  const repRow = rep.sales.find((x: any) => x.id === s1);
  check(
    "report row carries original mode + id",
    !!repRow && repRow.originalPaymentMode === "CASH" && repRow.id === s1,
  );

  console.log("\n--- optional prize default price ---");
  check(
    "create accepts no price",
    createPrizeSchema.safeParse({
      locationId: locA.id,
      name: "p",
      ticket_cost: 10,
    }).success,
  );
  check(
    "create accepts a price",
    createPrizeSchema.safeParse({
      locationId: locA.id,
      name: "p",
      ticket_cost: 10,
      sale_price: 25.5,
    }).success,
  );
  check(
    "create accepts null price",
    createPrizeSchema.safeParse({
      locationId: locA.id,
      name: "p",
      ticket_cost: 10,
      sale_price: null,
    }).success,
  );
  check(
    "create rejects a negative price",
    !createPrizeSchema.safeParse({
      locationId: locA.id,
      name: "p",
      ticket_cost: 10,
      sale_price: -1,
    }).success,
  );
  check(
    "update accepts price only",
    updatePrizeSchema.safeParse({ sale_price: 30 }).success,
  );
  check(
    "update still rejects an empty body",
    !updatePrizeSchema.safeParse({}).success,
  );
  const p = await prizeService.createPrize(smA, {
    locationId: locA.id,
    name: "chk toy",
    ticket_cost: 50,
    stock: 5,
    sale_price: 99.5,
  });
  check(
    "prize saved with price",
    Number(p.sale_price) === 99.5,
    String(p.sale_price),
  );
  const p2 = await prizeService.createPrize(smA, {
    locationId: locA.id,
    name: "chk toy 2",
    ticket_cost: 50,
    stock: 5,
  });
  check("prize without price has null (no default)", p2.sale_price === null);
  const p3 = await prizeService.updatePrize(smA, p.id, { sale_price: null });
  check("price can be cleared", p3.sale_price === null);
  const p4 = await prizeService.updatePrize(smA, p.id, { sale_price: 120 });
  check("price can be changed", Number(p4.sale_price) === 120);
  const p5 = await prizeService.updatePrize(smA, p.id, { stock: 9 });
  check(
    "changing stock leaves the price alone",
    Number(p5.sale_price) === 120 && p5.stock === 9,
  );
  void cashierA;
}

async function cleanup() {
  try {
    await sequelize.query("SET FOREIGN_KEY_CHECKS = 0");
    for (const id of tenants) {
      for (const tbl of [
        "cash_drawer_ledger",
        "cash_drawer_balances",
        "cash_drawer_days",
        "audit_logs",
        "inventory_movements",
        "payment_splits",
        "direct_sale_items",
        "direct_sales",
        "prizes",
        "inventory_items",
        "user_locations",
        "users",
        "locations",
      ]) {
        try {
          if (tbl === "direct_sale_items") {
            await sequelize.query(
              "DELETE FROM direct_sale_items WHERE direct_sale_id IN (SELECT id FROM direct_sales WHERE tenant_id = :id)",
              { replacements: { id } },
            );
          } else if (tbl === "user_locations") {
            await sequelize.query(
              "DELETE FROM user_locations WHERE user_id IN (SELECT id FROM users WHERE tenant_id = :id)",
              { replacements: { id } },
            );
          } else {
            await sequelize.query(`DELETE FROM ${tbl} WHERE tenant_id = :id`, {
              replacements: { id },
            });
          }
        } catch {
          /* table may not exist / use another column - ignore */
        }
      }
      await sequelize.query("DELETE FROM tenants WHERE id = :id", {
        replacements: { id },
      });
    }
    await sequelize.query("SET FOREIGN_KEY_CHECKS = 1");
  } catch (e) {
    console.error("cleanup problem (delete chk-ds-* rows by hand):", e);
  }
}

main()
  .catch((e) => {
    console.error("CHECK CRASHED:", e);
    failures++;
  })
  .finally(async () => {
    await cleanup();
    console.log(
      failures === 0 ? "\nALL CHECKS PASSED" : `\n${failures} CHECK(S) FAILED`,
    );
    await sequelize.close();
    process.exit(failures === 0 ? 0 : 1);
  });
