/**
 * Cash drawer fixes: (1) petty -> main transfer (Super Admin only, atomic),
 * (2) clear ledger notes for payment-mode changes / reversals.
 * Throw-away DB only (never production).
 */
import test, { before } from "node:test";
import assert from "node:assert/strict";
import Tenant from "../src/db/models/tenant";
import { ensureTestUser } from "./_testUser";
import Location from "../src/db/models/location";
import CashDrawerLedger from "../src/db/models/cashDrawerLedger";
import CashDrawerDay from "../src/db/models/cashDrawerDay";
import cashDrawerService from "../src/services/cashDrawer.service";
import { registerCashDrawerHooks } from "../src/services/cashDrawerHooks.service";

let T: any, L: any, L2: any;
const USER = "00000000-0000-4000-8000-000000000001";
const ctx = (role: string, loc = L) => ({
  tenantId: T.id,
  userId: USER,
  role,
  locationIds: [loc.id],
});
const SUPER = () => ctx("tenant_super_admin");
const today = new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 10);
const rej = async (p: Promise<any>, re: RegExp) => {
  try {
    await p;
  } catch (e: any) {
    assert.match(String(e?.message), re);
    return;
  }
  assert.fail("expected rejection " + re);
};
const bals = async (loc = L) => {
  const b: any = await cashDrawerService.getBalances(
    ctx("tenant_super_admin", loc),
    loc.id,
  );
  return { main: Number(b.main), petty: Number(b.petty) };
};
const rows = (where: any) =>
  CashDrawerLedger.findAll({ where, order: [["createdAt", "ASC"]] });

before(async () => {
  registerCashDrawerHooks();
  T = await Tenant.create({ name: "T", slug: "cdf" + Date.now() } as any);
  await ensureTestUser(T.id);
  L = await Location.create({
    tenantId: T.id,
    name: "A",
    city: "RSK",
    branchCode: "CDA",
  } as any);
  L2 = await Location.create({
    tenantId: T.id,
    name: "B",
    city: "RSK",
    branchCode: "CDB",
  } as any);
  await cashDrawerService.initializeDrawer(SUPER(), L.id, 500, 1000);
  await cashDrawerService.initializeDrawer(
    ctx("tenant_super_admin", L2),
    L2.id,
    100,
    100,
  );
});

test("petty -> main: super admin moves cash, both legs + notes", async () => {
  await cashDrawerService.transferToMain(
    SUPER(),
    L.id,
    300,
    "Put in petty by mistake",
  );
  assert.deepEqual(await bals(), { main: 800, petty: 700 });
  const r = await rows({ locationId: L.id, sourceType: "transfer" });
  assert.equal(r.length, 2);
  const out = r.find((x) => x.account === "petty")!;
  const inn = r.find((x) => x.account === "main")!;
  assert.equal(out.movementType, "transfer_out");
  assert.equal(Number(out.amount), -300);
  assert.equal(inn.movementType, "transfer_in");
  assert.equal(Number(inn.amount), 300);
  assert.match(
    String(out.note),
    /Petty cash moved to main cash - Put in petty by mistake/,
  );
  assert.match(String(inn.note), /Received from petty cash/);
});

test("petty -> main: only the Super Admin (even a branch manager is refused)", async () => {
  await rej(
    cashDrawerService.transferToMain(
      ctx("location_admin"),
      L.id,
      10,
      "manager tries it",
    ),
    /Only the Super Admin/,
  );
  await rej(
    cashDrawerService.transferToMain(
      ctx("cashier"),
      L.id,
      10,
      "cashier tries it",
    ),
    /Only the Super Admin/,
  );
  assert.deepEqual(await bals(), { main: 800, petty: 700 });
});

test("petty -> main: bad input changes nothing", async () => {
  await rej(
    cashDrawerService.transferToMain(SUPER(), L.id, 0, "zero amount"),
    /positive/,
  );
  await rej(
    cashDrawerService.transferToMain(SUPER(), L.id, -5, "negative amt"),
    /positive/,
  );
  await rej(
    cashDrawerService.transferToMain(SUPER(), L.id, NaN as any, "not number"),
    /positive/,
  );
  await rej(
    cashDrawerService.transferToMain(SUPER(), L.id, 10, "abc"),
    /reason/,
  );
  await rej(
    cashDrawerService.transferToMain(SUPER(), L.id, 10, "   "),
    /reason/,
  );
  // more than petty holds -> refused, and main is NOT credited (atomic)
  await rej(
    cashDrawerService.transferToMain(SUPER(), L.id, 701, "too much cash"),
    /negative|Not allowed/,
  );
  assert.deepEqual(await bals(), { main: 800, petty: 700 });
  const r = await rows({ locationId: L.id, sourceType: "transfer" });
  assert.equal(r.length, 2); // still only the first successful transfer
});

test("petty -> main: exact full petty balance is allowed", async () => {
  await cashDrawerService.transferToMain(
    SUPER(),
    L.id,
    700,
    "close petty fully",
  );
  assert.deepEqual(await bals(), { main: 1500, petty: 0 });
});

test("petty -> main: a closed day blocks it, nothing moves", async () => {
  await CashDrawerDay.create({
    tenantId: T.id,
    locationId: L2.id,
    drawerDate: today,
    status: "closed",
    openingMain: "100.00",
    openingPetty: "100.00",
  } as any);
  await rej(
    cashDrawerService.transferToMain(
      ctx("tenant_super_admin", L2),
      L2.id,
      10,
      "after close",
    ),
    /already been closed/,
  );
  assert.deepEqual(await bals(L2), { main: 100, petty: 100 });
});

test("daily summary: transferredToPetty is NET of cash moved back", async () => {
  await cashDrawerService.transferToPetty(SUPER(), L.id, 500, "float");
  await cashDrawerService.transferToMain(SUPER(), L.id, 200, "returned extra");
  const s: any = await cashDrawerService.getDailySummary(T.id, L.id, today);
  // earlier tests in this file: +0 net (300 out of petty, 700 out of petty)
  // all petty movements today: -300 -700 +500 -200 = -700 net; start was +1000 in petty via opening
  const net = (
    await rows({ locationId: L.id, account: "petty", sourceType: "transfer" })
  ).reduce((a, r) => a + Number(r.amount), 0);
  assert.equal(Number(s.transferredToPetty), net);
});

test("mode change notes: direct sale Cash -> UPI -> Cash", async () => {
  const sale = {
    id: "00000000-0000-4000-8000-0000000000aa",
    tenantId: T.id,
    locationId: L.id,
    paymentMode: "CASH",
    totalAmount: "250.00",
    cashierId: USER,
  };
  await cashDrawerService.recordCashForDirectSale(sale as any);
  await cashDrawerService.reconcileDirectSaleModeChange({
    id: sale.id,
    tenantId: T.id,
    locationId: L.id,
    totalAmount: "250.00",
    previousMode: "CASH",
    newMode: "UPI",
    performedBy: USER,
  });
  await cashDrawerService.reconcileDirectSaleModeChange({
    id: sale.id,
    tenantId: T.id,
    locationId: L.id,
    totalAmount: "250.00",
    previousMode: "UPI",
    newMode: "CASH",
    performedBy: USER,
  });
  const r = await rows({ sourceType: "direct_sale", sourceId: sale.id });
  const notes = r.map((x) => `${x.movementType}|${x.note}`);
  assert.equal(r.length, 3);
  assert.ok(
    notes.includes("cash_sale_reversal|Payment mode changed: Cash -> UPI"),
    notes.join(" ; "),
  );
  assert.ok(
    notes.includes("cash_sale|Payment mode changed: UPI -> Cash"),
    notes.join(" ; "),
  );
});

test("wallet sale: reversal note carries the reason; plain call keeps old text", async () => {
  const id = "00000000-0000-4000-8000-0000000000bb";
  await cashDrawerService.recordCashSaleFromTransaction({
    id,
    tenantId: T.id,
    locationId: L.id,
    type: "recharge",
    paymentMode: "CASH",
    finalAmount: "100.00",
    isReversed: false,
    cashierId: USER,
  });
  await cashDrawerService.reverseCashSaleForTransaction(
    id,
    USER,
    "Sale reversed - Wrong package selected",
  );
  const id2 = "00000000-0000-4000-8000-0000000000cc";
  await cashDrawerService.recordCashSaleFromTransaction({
    id: id2,
    tenantId: T.id,
    locationId: L.id,
    type: "recharge",
    paymentMode: "CASH",
    finalAmount: "100.00",
    isReversed: false,
    cashierId: USER,
  });
  await cashDrawerService.reverseCashSaleForTransaction(id2, USER);
  const a = await rows({ sourceType: "wallet_transaction", sourceId: id });
  const b = await rows({ sourceType: "wallet_transaction", sourceId: id2 });
  const rev = (x: any[]) =>
    x.find((y) => y.movementType === "cash_sale_reversal")!;
  const sale = (x: any[]) => x.find((y) => y.movementType === "cash_sale")!;
  assert.equal(rev(a).note, "Sale reversed - Wrong package selected");
  assert.equal(rev(b).note, "Transaction reversed");
  assert.equal(sale(a).note, "Cash recharge"); // unchanged
});

test("wallet sale: mode corrected to cash uses the override note", async () => {
  const id = "00000000-0000-4000-8000-0000000000dd";
  await cashDrawerService.recordCashSaleFromTransaction({
    id,
    tenantId: T.id,
    locationId: L.id,
    type: "recharge",
    paymentMode: "CASH",
    finalAmount: "80.00",
    isReversed: false,
    cashierId: USER,
    noteOverride: "Payment mode changed: UPI -> Cash",
  });
  const r = await rows({ sourceType: "wallet_transaction", sourceId: id });
  assert.equal(r[0].note, "Payment mode changed: UPI -> Cash");
});

test("wallet sale: Cash -> UPI -> Cash again puts the money back in the drawer", async () => {
  const id = "00000000-0000-4000-8000-0000000000ee";
  const sale = (note?: string) =>
    cashDrawerService.recordCashSaleFromTransaction({
      id,
      tenantId: T.id,
      locationId: L.id,
      type: "recharge",
      paymentMode: "CASH",
      finalAmount: "250.00",
      isReversed: false,
      cashierId: USER,
      noteOverride: note,
    });
  const net = async () =>
    (await rows({ sourceType: "wallet_transaction", sourceId: id })).reduce(
      (s: number, r: any) => s + parseFloat(r.amount),
      0,
    );

  await sale(); // paid in cash
  assert.equal(await net(), 250);
  await sale(); // duplicate call must NOT double-count
  assert.equal(await net(), 250);
  await cashDrawerService.reverseCashSaleForTransaction(
    id,
    USER,
    "Payment mode changed: Cash -> UPI",
  );
  assert.equal(await net(), 0); // moved to UPI
  await sale("Payment mode changed: UPI -> Cash"); // moved back to cash
  assert.equal(await net(), 250); // <- this was the bug (stayed 0)
  await sale("Payment mode changed: UPI -> Cash"); // still no double count
  assert.equal(await net(), 250);
  await cashDrawerService.reverseCashSaleForTransaction(
    id,
    USER,
    "Payment mode changed: Cash -> CARD",
  );
  assert.equal(await net(), 0); // and a 2nd round works too
  await sale("Payment mode changed: CARD -> Cash");
  assert.equal(await net(), 250);
});
