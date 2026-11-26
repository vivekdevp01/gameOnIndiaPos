// scripts/check-direct-sale-stock.ts
//
// Self-check for Direct Sale stock + money handling. Runs the REAL service
// against a REAL LOCAL database and prints PASS / FAIL.
// Creates "chk-*" tenants in the local test database only.
//
// Run:
//   ALLOW_TEST_DB=yes npx ts-node --transpile-only scripts/check-direct-sale-stock.ts
import bcrypt from "bcryptjs";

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
const Customer = require("../src/db/models/customer").default;
const InventoryItem = require("../src/db/models/inventoryItem").default;
const InventoryMovement = require("../src/db/models/inventoryMovement").default;
const Prize = require("../src/db/models/prize").default;
const DirectSale = require("../src/db/models/directSale").default;
const DirectSaleItem = require("../src/db/models/directSaleItem").default;
const CashDrawerBalance = require("../src/db/models/cashDrawerBalance").default;
const CashDrawerLedger = require("../src/db/models/cashDrawerLedger").default;
const sequelize = require("../src/db/models/sequelize").default;
const directSaleService = require("../src/services/directSale.service").default;
const {
  registerCashDrawerHooks,
} = require("../src/services/cashDrawerHooks.service");

let failures = 0;
function check(name: string, ok: boolean, detail = "") {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok ? "" : `  ${detail}`}`);
  if (!ok) failures++;
}
async function err(fn: () => Promise<unknown>) {
  try {
    await fn();
    return null;
  } catch (e: any) {
    return e;
  }
}

async function main() {
  registerCashDrawerHooks();
  const stamp = Date.now().toString(36);
  const mkTenant = async (tag: string) =>
    Tenant.create({
      name: `chk-dss-${tag}-${stamp}`,
      slug: `chk-dss-${tag}-${stamp}`,
      plan: "enterprise",
      billingEmail: `chk-dss-${tag}-${stamp}@example.com`,
      isInternal: false,
    });
  const t = await mkTenant("a");
  const other = await mkTenant("b");
  const loc = await Location.create({
    tenantId: t.id,
    name: "chk A",
    city: "x",
  });
  const locB = await Location.create({
    tenantId: t.id,
    name: "chk B",
    city: "x",
  });
  const otherLoc = await Location.create({
    tenantId: other.id,
    name: "other",
    city: "x",
  });
  for (const [tid, lid] of [
    [t.id, loc.id],
    [t.id, locB.id],
  ] as const) {
    for (const kind of ["main", "petty"]) {
      await CashDrawerBalance.create({
        tenantId: tid,
        locationId: lid,
        account: kind,
        currentBalance: "0.00",
      } as any).catch(() => {});
    }
  }
  const role = await Role.findOne({ where: { name: "cashier" } });
  const u = await User.create({
    tenantId: t.id,
    roleId: role.id,
    name: `chk-c-${stamp}`,
    username: `chk-c-${stamp}`,
    passwordHash: bcrypt.hashSync("Correct-Horse-1", 4),
  });
  await UserLocation.create({ userId: u.id, locationId: loc.id });
  const cashier = {
    tenantId: t.id,
    userId: u.id,
    role: "cashier",
    locationIds: [loc.id],
  };

  const item = (name: string, qty: number, over: any = {}) =>
    InventoryItem.create({
      tenantId: t.id,
      locationId: loc.id,
      name,
      stockQty: qty,
      salePrice: "10.00",
      costPrice: "5.00",
      ...over,
    });
  const stockOf = async (id: string) =>
    (await InventoryItem.findByPk(id)).stockQty;
  const prizeStock = async (id: string) => (await Prize.findByPk(id)).stock;
  const sell = (items: any[], extra: any = {}) =>
    directSaleService.createDirectSale(cashier, {
      locationId: loc.id,
      items,
      paymentMode: "CASH",
      ...extra,
    });
  const inv = (id: string, qty: number, unitPrice = 10) => ({
    itemType: "inventory",
    inventoryItemId: id,
    qty,
    unitPrice,
  });
  const pz = (id: string, qty: number, unitPrice = 10) => ({
    itemType: "prize",
    prizeId: id,
    qty,
    unitPrice,
  });

  console.log("\n--- a normal single sale still works exactly as before ---");
  const water = await item("Water", 10);
  let sale = await sell([inv(water.id, 3, 20)]);
  check("stock 10 -> 7", (await stockOf(water.id)) === 7);
  check(
    "total 60.00 + receipt number + CASH",
    sale.totalAmount === "60.00" &&
      !!sale.receiptNumber &&
      sale.paymentMode === "CASH",
    JSON.stringify(sale),
  );
  check(
    "response lists the line",
    sale.items.length === 1 && sale.items[0].lineTotal === 60,
    JSON.stringify(sale.items),
  );
  let mv = await InventoryMovement.findAll({
    where: { itemId: water.id },
    order: [["createdAt", "ASC"]],
  });
  check(
    "one movement: -3, resulting 7",
    mv.length === 1 && mv[0].changeQty === -3 && mv[0].resultingQty === 7,
  );

  console.log("\n--- SAME item on two lines (the bug) ---");
  const snack = await item("Snack", 5);
  let e = await err(() => sell([inv(snack.id, 4), inv(snack.id, 4)]));
  check(
    "4 + 4 against stock 5 is refused",
    !!e && /only 1 left/.test(e.message),
    e?.message,
  );
  check("stock untouched after the refusal", (await stockOf(snack.id)) === 5);
  check(
    "no sale row was left behind",
    (await DirectSale.count({ where: { tenantId: t.id } })) === 1,
  );

  sale = await sell([inv(snack.id, 2), inv(snack.id, 3)]);
  check(
    "2 + 3 against stock 5 succeeds and empties the stock",
    (await stockOf(snack.id)) === 0,
  );
  mv = await InventoryMovement.findAll({ where: { itemId: snack.id } });
  const results = mv.map((m: any) => m.resultingQty).sort();
  check(
    "two movements, running balance 3 then 0",
    mv.length === 2 && results[0] === 0 && results[1] === 3,
    JSON.stringify(results),
  );
  check("sale total = 5 x 10", sale.totalAmount === "50.00");
  e = await err(() => sell([inv(snack.id, 1)]));
  check(
    "selling from an empty item is refused",
    !!e && /only 0 left/.test(e.message),
  );

  console.log("\n--- a prize and the inventory item it is linked to ---");
  const bear = await item("Bear (stock)", 5);
  const prize = await Prize.create({
    tenantId: t.id,
    locationId: loc.id,
    name: "Bear",
    category: "toys",
    ticketCost: 100,
    stock: 10,
    minStock: 1,
    inventoryItemId: bear.id,
    isActive: true,
  } as any);
  e = await err(() => sell([pz(prize.id, 3), inv(bear.id, 3)]));
  check(
    "prize 3 + its inventory item 3 against physical stock 5 is refused",
    !!e && /only 2 left/.test(e.message),
    e?.message,
  );
  check(
    "nothing moved",
    (await stockOf(bear.id)) === 5 && (await prizeStock(prize.id)) === 10,
  );
  await sell([pz(prize.id, 2), inv(bear.id, 3)]);
  check(
    "2 + 3 works: inventory 0, prize stock 8",
    (await stockOf(bear.id)) === 0 && (await prizeStock(prize.id)) === 8,
  );

  console.log("\n--- things that must be refused ---");
  const cardStock = await item("Blank cards", 50, { isCardStock: true });
  e = await err(() => sell([inv(cardStock.id, 1)]));
  check(
    "card stock cannot be sold directly",
    !!e && /card stock/.test(e.message),
    e?.message,
  );
  check("card stock untouched", (await stockOf(cardStock.id)) === 50);
  const off = await Prize.create({
    tenantId: t.id,
    locationId: loc.id,
    name: "Old prize",
    category: "toys",
    ticketCost: 10,
    stock: 5,
    minStock: 0,
    isActive: false,
  } as any);
  e = await err(() => sell([pz(off.id, 1)]));
  check(
    "a switched-off prize cannot be sold",
    !!e && /switched off/.test(e.message),
    e?.message,
  );
  const elsewhere = await InventoryItem.create({
    tenantId: t.id,
    locationId: locB.id,
    name: "Other branch",
    stockQty: 5,
    salePrice: "1.00",
    costPrice: "1.00",
  });
  e = await err(() => sell([inv(elsewhere.id, 1)]));
  check(
    "an item from another branch is refused",
    !!e && /different branch|access/.test(e.message),
    e?.message,
  );

  console.log("\n--- customer link ---");
  const mine = await Customer.create({
    tenantId: t.id,
    name: "Mine",
    phone: `9${stamp.slice(-4)}00001`.slice(0, 10),
    locationId: loc.id,
  });
  const theirs = await Customer.create({
    tenantId: other.id,
    name: "Theirs",
    phone: `8${stamp.slice(-4)}00001`.slice(0, 10),
    locationId: otherLoc.id,
  });
  const w2 = await item("Juice", 5);
  e = await err(() => sell([inv(w2.id, 1)], { customerId: theirs.id }));
  check(
    "another tenant's customer is refused",
    !!e && /Customer not found/.test(e.message),
    e?.message,
  );
  check("stock untouched after that refusal", (await stockOf(w2.id)) === 5);
  sale = await sell([inv(w2.id, 1)], { customerId: mine.id });
  check(
    "own customer is linked",
    (await DirectSale.findByPk(sale.id)).customerId === mine.id,
  );

  console.log("\n--- money in whole paise ---");
  const odd = await item("Odd price", 20);
  sale = await sell([inv(odd.id, 3, 33.33)]);
  check(
    "3 x 33.33 = 99.99 exactly",
    sale.totalAmount === "99.99",
    sale.totalAmount,
  );
  const rows = await DirectSaleItem.findAll({
    where: { directSaleId: sale.id },
  });
  check(
    "stored line total = 99.99",
    rows[0].lineTotal === "99.99" && rows[0].unitPrice === "33.33",
  );
  sale = await sell([inv(odd.id, 3, 33.33)], {
    paymentMode: undefined,
    splits: [
      { paymentMode: "CASH", amount: 50 },
      { paymentMode: "UPI", amount: 49.99 },
    ],
  });
  check("split 50 + 49.99 matches 99.99", sale.paymentMode === "MIXED");
  e = await err(() =>
    sell([inv(odd.id, 3, 33.33)], {
      paymentMode: undefined,
      splits: [
        { paymentMode: "CASH", amount: 50 },
        { paymentMode: "UPI", amount: 50 },
      ],
    }),
  );
  check(
    "split 50 + 50 against 99.99 is refused",
    !!e && /must match exactly/.test(e.message),
    e?.message,
  );
  sale = await sell([inv(odd.id, 1, 0.1), inv(odd.id, 1, 0.2)]);
  check(
    "0.1 + 0.2 totals 0.30, not 0.30000000000000004",
    sale.totalAmount === "0.30",
    sale.totalAmount,
  );

  console.log("\n--- two cashiers racing for the last unit ---");
  const last = await item("Last one", 1);
  const results2 = await Promise.allSettled([
    sell([inv(last.id, 1)]),
    sell([inv(last.id, 1)]),
  ]);
  const ok = results2.filter((r) => r.status === "fulfilled").length;
  check("exactly one of two simultaneous sales wins", ok === 1, `${ok} won`);
  check("stock is 0, never negative", (await stockOf(last.id)) === 0);

  console.log(
    "\n--- cash drawer: only the CASH part of a sale reaches the drawer ---",
  );
  const drawerNet = async (saleId: string) => {
    await new Promise((r) => setTimeout(r, 700)); // the drawer hook runs after commit
    const rows = await CashDrawerLedger.findAll({
      where: { sourceType: "direct_sale", sourceId: saleId },
    });
    return rows.reduce((sum: number, r: any) => sum + Number(r.amount), 0);
  };
  const dd = await item("Drawer item", 20);
  const cashSale = await sell([inv(dd.id, 2, 15)]);
  check("cash sale 30 -> drawer +30", (await drawerNet(cashSale.id)) === 30);
  const upiSale = await sell([inv(dd.id, 2, 15)], { paymentMode: "UPI" });
  check("UPI sale 30 -> drawer untouched", (await drawerNet(upiSale.id)) === 0);
  const splitSale = await sell([inv(dd.id, 4, 30)], {
    paymentMode: undefined,
    splits: [
      { paymentMode: "CASH", amount: 50 },
      { paymentMode: "UPI", amount: 70 },
    ],
  });
  check(
    "split 50 cash + 70 UPI -> drawer +50 only",
    (await drawerNet(splitSale.id)) === 50,
  );

  console.log(failures === 0 ? "\nALL PASS" : `\n${failures} FAILED`);
}

main()
  .catch((e) => {
    console.error(e);
    failures++;
  })
  .finally(async () => {
    await sequelize.close();
    process.exit(failures ? 1 : 0);
  });
