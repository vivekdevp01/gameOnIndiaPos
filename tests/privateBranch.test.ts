/**
 * Private branch + Quick Sale. Real-DB test (throw-away MariaDB/MySQL only).
 */
import test, { before } from "node:test";
import assert from "node:assert/strict";
import sequelize from "../src/db/models/sequelize";
import Tenant from "../src/db/models/tenant";
import Location from "../src/db/models/location";
import Customer from "../src/db/models/customer";
import Card from "../src/db/models/card";
import cardService from "../src/services/card.service";
import customerService from "../src/services/customer.service";
import cashDrawerService from "../src/services/cashDrawer.service";
import quick from "../src/services/quickSale.service";
import locationService from "../src/services/location.service";
import cardOps from "../src/services/cardOps.service";
import { registerCashDrawerHooks } from "../src/services/cashDrawerHooks.service";
import {
  canSeeLocation,
  rechargePairingOk,
} from "../src/services/customerVisibility";

const rej = async (p: Promise<any>, re: RegExp) => {
  try {
    await p;
  } catch (e: any) {
    assert.match(String(e?.message), re);
    return;
  }
  assert.fail("expected rejection " + re);
};
let T: any,
  MAIN: any,
  OUT: any,
  USER = "00000000-0000-4000-8000-000000000001";
let seq = Date.now() % 100000000;
const uid = () => String(++seq).padStart(8, "0");
const owner = () => ({
  tenantId: T.id,
  userId: USER,
  role: "tenant_super_admin",
  locationIds: [] as string[],
});
const mainMgr = () => ({
  tenantId: T.id,
  userId: USER,
  role: "location_admin",
  locationIds: [MAIN.id],
});
const outMgr = () => ({
  tenantId: T.id,
  userId: USER,
  role: "location_admin",
  locationIds: [OUT.id],
});
const mkCustomer = (name: string, phone: string, loc: any) =>
  Customer.create({ tenantId: T.id, locationId: loc.id, name, phone } as any);
const mkCard = (o: any = {}) =>
  Card.create({
    tenantId: T.id,
    issuedLocationId: MAIN.id,
    rfidUid: "C" + uid(),
    cardType: "customer",
    status: "active",
    mainBalance: "0.00",
    bonusBalance: "0.00",
    ticketBalance: 0,
    timePlayBalance: "0.00",
    ...o,
  } as any);

before(async () => {
  registerCashDrawerHooks(); // the real server does this at start-up
  T = await Tenant.create({ name: "T", slug: "pb" + uid() } as any);
  MAIN = await Location.create({
    tenantId: T.id,
    name: "Rishikesh",
    city: "RSK",
    branchCode: "RSK",
  } as any);
  OUT = await Location.create({
    tenantId: T.id,
    name: "Outdoor",
    city: "RSK",
    branchCode: "OUT",
  } as any);
});

test("RULES (pure): nothing private = everyone sees everything", () => {
  const none = new Set<string>();
  assert.equal(
    canSeeLocation({ role: "cashier", locationIds: ["a"] }, none, "b"),
    true,
  );
  assert.equal(rechargePairingOk(none, "a", "b"), true);
});

test("RULES (pure): private branch is two-way hidden; super admin sees all", () => {
  const priv = new Set(["out"]);
  assert.equal(
    canSeeLocation({ role: "cashier", locationIds: ["main"] }, priv, "out"),
    false,
  );
  assert.equal(
    canSeeLocation({ role: "cashier", locationIds: ["out"] }, priv, "main"),
    false,
  );
  assert.equal(
    canSeeLocation({ role: "cashier", locationIds: ["out"] }, priv, "out"),
    true,
  );
  assert.equal(
    canSeeLocation({ role: "cashier", locationIds: ["main"] }, priv, "main"),
    true,
  );
  assert.equal(
    canSeeLocation(
      { role: "tenant_super_admin", locationIds: [] },
      priv,
      "out",
    ),
    true,
  );
  assert.equal(rechargePairingOk(priv, "main", "out"), false);
  assert.equal(rechargePairingOk(priv, "out", "main"), false);
  assert.equal(rechargePairingOk(priv, "out", "out"), true);
  assert.equal(rechargePairingOk(priv, "main", "main"), true);
});

test("DEFAULT: before any branch is private, nothing changes for managers", async () => {
  const c = await mkCustomer("Shared Sam", "9800000001", MAIN);
  const list = await customerService.listCustomers(outMgr(), 1, 50);
  assert.ok(list.customers.some((x: any) => x.id === c.id));
  const found = await customerService.searchCustomers(outMgr(), "Shared Sam");
  assert.ok(found.some((x: any) => x.id === c.id));
});

test("TOGGLE: only a super admin can make a branch private", async () => {
  await rej(
    locationService.setCustomersPrivate({ ...mainMgr() }, OUT.id, true),
    /super admin/i,
  );
  const l = await locationService.setCustomersPrivate(owner(), OUT.id, true);
  assert.equal(l.customersPrivate, true);
});

test("PRIVATE: outdoor customer is hidden from Main, visible to Outdoor + super admin", async () => {
  const oc = await mkCustomer("Outdoor Olly", "9800000002", OUT);
  const ocard = await mkCard({
    customerId: oc.id,
    issuedLocationId: OUT.id,
    mainBalance: "10.00",
  });
  const mc = await mkCustomer("Main Mia", "9800000003", MAIN);
  const mcard = await mkCard({ customerId: mc.id });

  // list / search / by-id / by-phone / tap lookup
  const mainList = await customerService.listCustomers(mainMgr(), 1, 200);
  assert.ok(!mainList.customers.some((x: any) => x.id === oc.id));
  assert.ok(mainList.customers.some((x: any) => x.id === mc.id));
  assert.equal(
    (await customerService.searchCustomers(mainMgr(), "Outdoor Olly")).length,
    0,
  );
  await rej(
    customerService.getCustomerById(T.id, oc.id, mainMgr()),
    /not found/i,
  );
  assert.equal(
    (await customerService.getCustomersByPhone(T.id, "9800000002", mainMgr()))
      .length,
    0,
  );
  await rej(
    cardService.lookupByRfid(T.id, ocard.rfidUid, mainMgr()),
    /No card registered/,
  );
  assert.equal(
    (await cardOps.searchAnyCard(mainMgr(), "Outdoor Olly")).items.length,
    0,
  );

  // outdoor manager sees only outdoor
  const outList = await customerService.listCustomers(outMgr(), 1, 200);
  assert.ok(outList.customers.some((x: any) => x.id === oc.id));
  assert.ok(!outList.customers.some((x: any) => x.id === mc.id));
  await rej(
    customerService.getCustomerById(T.id, mc.id, outMgr()),
    /not found/i,
  );
  await rej(
    cardService.lookupByRfid(T.id, mcard.rfidUid, outMgr()),
    /No card registered/,
  );

  // super admin sees both
  const all = await customerService.listCustomers(owner(), 1, 500);
  assert.ok(
    all.customers.some((x: any) => x.id === oc.id) &&
      all.customers.some((x: any) => x.id === mc.id),
  );
  assert.equal(
    (await customerService.getCustomerById(T.id, oc.id, owner())).id,
    oc.id,
  );
});

test("MONEY GUARD: recharge across the private line is refused both ways", async () => {
  const oc = await mkCustomer("Guard Out", "9800000004", OUT);
  const ocard = await mkCard({ customerId: oc.id, issuedLocationId: OUT.id });
  const mc = await mkCustomer("Guard Main", "9800000005", MAIN);
  const mcard = await mkCard({ customerId: mc.id });
  await rej(
    cardService.recharge(mainMgr(), ocard.id, {
      locationId: MAIN.id,
      amountMain: 100,
      paymentMode: "CASH",
    } as any),
    /private branch/i,
  );
  await rej(
    cardService.recharge(owner(), ocard.id, {
      locationId: MAIN.id,
      amountMain: 100,
      paymentMode: "CASH",
    } as any),
    /private branch/i,
  );
  await rej(
    cardService.recharge(outMgr(), mcard.id, {
      locationId: OUT.id,
      amountMain: 100,
      paymentMode: "CASH",
    } as any),
    /private branch/i,
  );
  const ok = await cardService.recharge(outMgr(), ocard.id, {
    locationId: OUT.id,
    amountMain: 100,
    paymentMode: "CASH",
  } as any);
  assert.ok(ok.transactionId);
  const ok2 = await cardService.recharge(mainMgr(), mcard.id, {
    locationId: MAIN.id,
    amountMain: 50,
    paymentMode: "UPI",
  } as any);
  assert.ok(ok2.transactionId);
});

test("MERGE: private and shared customers can't be merged", async () => {
  const oc = await mkCustomer("M Out", "9800000006", OUT);
  const oc2 = await mkCustomer("M Out2", "9800000006", OUT);
  const a = await mkCard({
    customerId: oc.id,
    issuedLocationId: OUT.id,
    mainBalance: "5.00",
  });
  const b = await mkCard({
    customerId: oc2.id,
    issuedLocationId: OUT.id,
    mainBalance: "6.00",
  });
  await rej(
    cardOps.mergeByRfid(mainMgr(), {
      targetRfid: a.rfidUid,
      sourceRfids: [b.rfidUid],
    }),
    /Card not found/,
  );
  const ok = await cardOps.mergeByRfid(outMgr(), {
    targetRfid: a.rfidUid,
    sourceRfids: [b.rfidUid],
  });
  assert.equal(ok.newBalances.mainBalance, "11.00");
});

test("QUICK SALE: set-up, cash / UPI / split sale, day list, double-tap safe", async () => {
  // not for shared branches
  await rej(quick.ensureAccount(owner(), MAIN.id), /private/i);
  // only the super admin sets it up
  await rej(quick.ensureAccount(outMgr(), OUT.id), /super admin/i);
  // no manual set-up: making the branch private already created the hidden account
  assert.equal((await quick.status(outMgr(), OUT.id)).accountReady, true);
  await rej(
    quick.createSale(outMgr(), {
      locationId: OUT.id,
      amount: 100,
      paymentMode: "CASH",
    }),
    /cash drawer is not set up/i,
  );
  assert.equal((await quick.status(outMgr(), OUT.id)).accountReady, true);

  const a = await quick.ensureAccount(owner(), OUT.id);
  assert.equal(a.created, false);
  const again = await quick.ensureAccount(owner(), OUT.id);
  assert.equal(again.created, false);
  assert.equal(again.customerId, a.customerId);

  // hidden from the main branch like any outdoor customer
  assert.equal(
    (await customerService.searchCustomers(mainMgr(), "Walk-in Sales")).length,
    0,
  );

  // cash is refused until the branch's cash drawer is set up (UPI is fine)
  await rej(
    quick.createSale(outMgr(), {
      locationId: OUT.id,
      amount: 500,
      paymentMode: "CASH",
    }),
    /cash drawer is not set up/i,
  );
  assert.equal((await quick.status(outMgr(), OUT.id)).drawerReady, false);
  await cashDrawerService.initializeDrawer(owner() as any, OUT.id, 0, 0);
  assert.equal((await quick.status(outMgr(), OUT.id)).drawerReady, true);

  const s1 = await quick.createSale(outMgr(), {
    locationId: OUT.id,
    amount: 500,
    paymentMode: "CASH",
  });
  assert.ok(s1.receiptNumber);
  await quick.createSale(outMgr(), {
    locationId: OUT.id,
    amount: 300,
    paymentMode: "UPI",
  });
  await quick.createSale(outMgr(), {
    locationId: OUT.id,
    amount: 1000,
    splits: [
      { paymentMode: "CASH", amount: 400 },
      { paymentMode: "UPI", amount: 350 },
      { paymentMode: "CARD", amount: 250 },
    ],
  });
  await rej(
    quick.createSale(outMgr(), {
      locationId: OUT.id,
      amount: 1000,
      splits: [
        { paymentMode: "CASH", amount: 400 },
        { paymentMode: "UPI", amount: 100 },
      ],
    }),
    /must match|total/i,
  );
  // main manager can't ring sales on Outdoor
  await rej(
    quick.createSale(mainMgr(), {
      locationId: OUT.id,
      amount: 10,
      paymentMode: "CASH",
    }),
    /own branch/i,
  );

  // double tap with the same request id = one sale only
  const dup = {
    locationId: OUT.id,
    amount: 70,
    paymentMode: "CASH" as const,
    clientRequestId: "req-12345678",
  };
  await quick.createSale(outMgr(), dup);
  await rej(quick.createSale(outMgr(), dup), /already processed/i);

  const day = await quick.listDay(outMgr(), OUT.id);
  assert.equal(day.totals.total, 1870);
  assert.equal(day.totals.count, 4);
  assert.equal(day.totals.CASH, 970); // 500 + 400 + 70
  assert.equal(day.totals.UPI, 650); // 300 + 350
  assert.equal(day.totals.CARD, 250);
  assert.equal(day.sales.length, 4);

  // cash drawer got ONLY the cash legs, on the Outdoor branch
  await new Promise((r) => setTimeout(r, 600)); // drawer hook runs after commit
  const [led]: any = await sequelize.query(
    "SELECT COALESCE(SUM(amount),0) AS s, COUNT(*) AS n FROM cash_drawer_ledger WHERE tenant_id=:t AND location_id=:l AND movement_type='cash_sale'",
    { replacements: { t: T.id, l: OUT.id } },
  );
  assert.equal(Number(led[0].s), 970);
  assert.equal(Number(led[0].n), 3); // cash sale, the cash leg of the split, the 70 sale
  // ...and nothing leaked into the Main branch's drawer from Outdoor's sales
  const [mainLed]: any = await sequelize.query(
    "SELECT COALESCE(SUM(amount),0) AS s FROM cash_drawer_ledger WHERE tenant_id=:t AND location_id=:l AND movement_type='cash_sale' AND source_type='wallet_transaction'",
    { replacements: { t: T.id, l: MAIN.id } },
  );
  assert.equal(Number(mainLed[0].s), 0); // the Main recharges in this file were UPI
});

test("QUICK SALE: status for each role", async () => {
  const st = await quick.status(outMgr(), OUT.id);
  assert.equal(st.isPrivateBranch, true);
  assert.equal(st.accountReady, true);
  assert.equal(st.canSetup, false);
  const sm = await quick.status(mainMgr(), MAIN.id);
  assert.equal(sm.isPrivateBranch, false);
  assert.equal(sm.accountReady, false);
});

test("EOD: Outdoor's quick sales show in Outdoor's EOD by mode (and not in Main's)", async () => {
  const eod = (await import("../src/services/eod.service")).default;
  const { istTodayISO } = await import("../src/utils/date.util");
  const today = istTodayISO();
  const o: any = await eod.getEODSummary(owner() as any, {
    locationId: OUT.id,
    startDate: today,
  });
  const m: any = await eod.getEODSummary(owner() as any, {
    locationId: MAIN.id,
    startDate: today,
  });
  const flat = JSON.stringify(o);
  // find the per-mode totals EOD reports for card recharges
  // 1870 of quick sales + 100 from the money-guard test, all on Outdoor
  assert.equal(o.financial.cardCollection.total, 1970);
  assert.equal(o.financial.cardCollection.byMode.UPI.netAmount, 300);
  assert.ok(
    m.financial.cardCollection.total < 1970,
    "Main EOD must not contain Outdoor's sales",
  );
});

test("TURN OFF: the Walk-in account disappears everywhere (history kept); turning ON brings the SAME one back", async () => {
  const before = await quick.status(owner(), OUT.id);
  assert.match(String(before.accountName), /Outdoor - Walk-in Sales/);
  const acc: any = await Customer.findOne({
    where: { tenantId: T.id, locationId: OUT.id, isSystemAccount: true },
  });
  const accCard: any = await Card.findOne({
    where: { tenantId: T.id, customerId: acc.id },
  });
  const txBefore = await sequelize.query(
    "SELECT COUNT(*) n FROM wallet_transactions WHERE tenant_id=:t AND card_id=:c",
    { replacements: { t: T.id, c: accCard.id }, type: "SELECT" as any },
  );

  await locationService.setCustomersPrivate(owner(), OUT.id, false);

  // gone for everyone, super admin included: list, search, by id, tap
  for (const who of [owner(), outMgr(), mainMgr()]) {
    const list = await customerService.listCustomers(who, 1, 500);
    assert.ok(
      !list.customers.some((x: any) => x.id === acc.id),
      "must not be in the list",
    );
    assert.ok(
      !(await customerService.searchCustomers(who, "Walk-in")).some(
        (x: any) => x.id === acc.id,
      ),
    );
    await rej(customerService.getCustomerById(T.id, acc.id, who), /not found/i);
    await rej(
      cardService.lookupByRfid(T.id, accCard.rfidUid, who),
      /No card registered/,
    );
    assert.equal(
      (await cardOps.searchAnyCard(who, accCard.rfidUid)).items.length,
      0,
    );
  }
  // and it can't be deleted by hand either (history stays safe)
  await rej(customerService.deleteCustomer(T.id, acc.id), /cannot be deleted/i);
  // nothing was deleted: the row, the card and every sale are still there
  assert.ok(await Customer.findByPk(acc.id));
  const txAfter = await sequelize.query(
    "SELECT COUNT(*) n FROM wallet_transactions WHERE tenant_id=:t AND card_id=:c",
    { replacements: { t: T.id, c: accCard.id }, type: "SELECT" as any },
  );
  assert.equal(Number((txAfter as any)[0].n), Number((txBefore as any)[0].n));
  // ordinary customers are untouched
  const mc = await mkCustomer("Still Visible", "9800000044", MAIN);
  assert.ok(
    (await customerService.listCustomers(mainMgr(), 1, 500)).customers.some(
      (x: any) => x.id === mc.id,
    ),
  );

  // ON again: no new customer, the same one is back
  await locationService.setCustomersPrivate(owner(), OUT.id, true);
  const again = await quick.status(outMgr(), OUT.id);
  assert.equal(again.accountCustomerId, acc.id);
  assert.ok(
    (await customerService.listCustomers(outMgr(), 1, 500)).customers.some(
      (x: any) => x.id === acc.id,
    ),
  );
  assert.equal(
    await Customer.count({
      where: { tenantId: T.id, locationId: OUT.id, isSystemAccount: true },
    }),
    1,
  );
});
