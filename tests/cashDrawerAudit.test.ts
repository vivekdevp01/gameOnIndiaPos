// Cash-drawer AUDIT tests (Dec 2026). Run on a THROW-AWAY database only
// (tests/_sync.ts drops tables).
import test, { before } from "node:test";
import assert from "node:assert/strict";
import Tenant from "../src/db/models/tenant";
import { ensureTestUser } from "./_testUser";
import Location from "../src/db/models/location";
import CashDrawerLedger from "../src/db/models/cashDrawerLedger";
import CashDrawerDay from "../src/db/models/cashDrawerDay";
import cashDrawerService from "../src/services/cashDrawer.service";
import cashHandoverService from "../src/services/cashHandover.service";
import { registerCashDrawerHooks } from "../src/services/cashDrawerHooks.service";

let T: any, L: any, L2: any;
const USER = "00000000-0000-4000-8000-000000000001";
const ctx = (role: string, loc: any) => ({
  tenantId: T.id,
  userId: USER,
  role,
  locationIds: [loc.id],
});
const SUPER = (loc: any) => ctx("tenant_super_admin", loc);
const bal = async (loc: any) => {
  const b: any = await cashDrawerService.getBalances(SUPER(loc), loc.id);
  return { main: Number(b.main), petty: Number(b.petty) };
};
const rej = async (p: Promise<any>, re: RegExp) => {
  try {
    await p;
  } catch (e: any) {
    assert.match(String(e?.message), re);
    return;
  }
  assert.fail("expected rejection " + re);
};
const uid = (n: number) =>
  `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const today = new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 10);

before(async () => {
  registerCashDrawerHooks();
  T = await Tenant.create({ name: "T", slug: "aud" + Date.now() } as any);
  await ensureTestUser(T.id);
  L = await Location.create({
    tenantId: T.id,
    name: "A",
    city: "RSK",
    branchCode: "AUA",
  } as any);
  L2 = await Location.create({
    tenantId: T.id,
    name: "B",
    city: "RSK",
    branchCode: "AUB",
  } as any);
  await cashDrawerService.initializeDrawer(SUPER(L), L.id, 1000, 200);
  await cashDrawerService.initializeDrawer(SUPER(L2), L2.id, 300, 0);
});

test("engine: 25 parallel movements add up exactly (no lost update)", async () => {
  const before = await bal(L);
  await Promise.all(
    Array.from({ length: 25 }, (_, i) =>
      cashDrawerService.applyCashMovement({
        tenantId: T.id,
        locationId: L.id,
        account: "main",
        amount: 10 + i,
        movementType: "manual_adjustment",
        sourceType: "manual",
        performedBy: USER,
        note: "par " + i,
        allowNegative: true,
      }),
    ),
  );
  const expected = Array.from({ length: 25 }, (_, i) => 10 + i).reduce(
    (a, b) => a + b,
    0,
  );
  assert.equal((await bal(L)).main, before.main + expected);
  // every row's balanceAfter must be consistent with a running total
  const rows = await CashDrawerLedger.findAll({
    where: { locationId: L.id, account: "main" },
    order: [
      ["createdAt", "ASC"],
      ["id", "ASC"],
    ],
  });
  const sum = rows.reduce((s, r) => s + parseFloat(r.amount), 0);
  assert.equal(Number(sum.toFixed(2)), (await bal(L)).main);
});

test("engine: non-negative guard blocks an expense bigger than the balance, balance unchanged", async () => {
  const b = await bal(L);
  await rej(
    cashDrawerService.applyCashMovement({
      tenantId: T.id,
      locationId: L.id,
      account: "petty",
      amount: -(b.petty + 1),
      movementType: "expense",
      sourceType: "expense",
      sourceId: uid(900),
      performedBy: USER,
      note: "too big",
    }),
    /negative/i,
  );
  assert.deepEqual(await bal(L), b);
});

test("idempotent capture: direct sale / booking payment recorded twice = one row", async () => {
  const sale = {
    id: uid(910),
    tenantId: T.id,
    locationId: L.id,
    paymentMode: "CASH",
    totalAmount: "120.00",
    cashierId: USER,
  };
  await cashDrawerService.recordCashForDirectSale(sale);
  await cashDrawerService.recordCashForDirectSale(sale);
  const pay = {
    id: uid(911),
    tenantId: T.id,
    locationId: L.id,
    tender: "cash",
    amount: "500.00",
    recordedBy: USER,
    guestName: "Sharma",
  };
  await cashDrawerService.recordCashForBookingPayment(pay);
  await cashDrawerService.recordCashForBookingPayment(pay);
  assert.equal(
    (
      await CashDrawerLedger.findAll({
        where: { sourceType: "direct_sale", sourceId: uid(910) },
      })
    ).length,
    1,
  );
  assert.equal(
    (
      await CashDrawerLedger.findAll({
        where: { sourceType: "booking_payment", sourceId: uid(911) },
      })
    ).length,
    1,
  );
  // card / UPI never touch the drawer
  await cashDrawerService.recordCashForDirectSale({
    ...sale,
    id: uid(912),
    paymentMode: "UPI",
  });
  await cashDrawerService.recordCashForBookingPayment({
    ...pay,
    id: uid(913),
    tender: "upi",
  });
  assert.equal(
    (
      await CashDrawerLedger.findAll({
        where: { sourceId: [uid(912), uid(913)] },
      })
    ).length,
    0,
  );
});

test("booking payment tender: cash -> upi -> cash -> card leaves the drawer exactly right", async () => {
  const id = uid(920);
  const net = async () =>
    (
      await CashDrawerLedger.findAll({
        where: { sourceType: "booking_payment", sourceId: id },
      })
    ).reduce((s, r) => s + parseFloat(r.amount), 0);
  const base = {
    id,
    tenantId: T.id,
    locationId: L.id,
    amount: "700.00",
    performedBy: USER,
  };
  await cashDrawerService.recordCashForBookingPayment({
    id,
    tenantId: T.id,
    locationId: L.id,
    tender: "cash",
    amount: "700.00",
    recordedBy: USER,
  });
  assert.equal(await net(), 700);
  await cashDrawerService.reconcileBookingPaymentTenderChange({
    ...base,
    previousTender: "cash",
    newTender: "upi",
  });
  assert.equal(await net(), 0);
  await cashDrawerService.reconcileBookingPaymentTenderChange({
    ...base,
    previousTender: "upi",
    newTender: "cash",
  });
  assert.equal(await net(), 700);
  await cashDrawerService.reconcileBookingPaymentTenderChange({
    ...base,
    previousTender: "cash",
    newTender: "card",
  });
  assert.equal(await net(), 0);
});

test("direct sale mode: cash -> card -> cash -> upi nets to zero at the end", async () => {
  const id = uid(930);
  const net = async () =>
    (
      await CashDrawerLedger.findAll({
        where: { sourceType: "direct_sale", sourceId: id },
      })
    ).reduce((s, r) => s + parseFloat(r.amount), 0);
  const m = {
    id,
    tenantId: T.id,
    locationId: L.id,
    totalAmount: "90.00",
    performedBy: USER,
  };
  await cashDrawerService.recordCashForDirectSale({
    id,
    tenantId: T.id,
    locationId: L.id,
    paymentMode: "CASH",
    totalAmount: "90.00",
    cashierId: USER,
  });
  await cashDrawerService.reconcileDirectSaleModeChange({
    ...m,
    previousMode: "CASH",
    newMode: "CARD",
  });
  assert.equal(await net(), 0);
  await cashDrawerService.reconcileDirectSaleModeChange({
    ...m,
    previousMode: "CARD",
    newMode: "CASH",
  });
  assert.equal(await net(), 90);
  await cashDrawerService.reconcileDirectSaleModeChange({
    ...m,
    previousMode: "CASH",
    newMode: "UPI",
  });
  assert.equal(await net(), 0);
});

test("daily report adds up: opening + every line = closing (main AND petty), incl. manual cash and cash moved back", async () => {
  // fresh branch so the day is clean
  const LR = await Location.create({
    tenantId: T.id,
    name: "R",
    city: "RSK",
    branchCode: "AUR",
  } as any);
  await cashDrawerService.initializeDrawer(SUPER(LR), LR.id, 2000, 300);
  // the drawer was set up on an earlier day (on the setup day itself the opening
  // balance counts as a movement, so that one day's report cannot tie - minor)
  const yest = new Date(Date.now() + 5.5 * 3600e3 - 86400e3)
    .toISOString()
    .slice(0, 10);
  await CashDrawerLedger.update({ entryDate: yest } as any, {
    where: { locationId: LR.id },
  });
  await cashDrawerService.getOrOpenToday(SUPER(LR), LR.id);
  const mv = (
    account: "main" | "petty",
    amount: number,
    movementType: any,
    sourceType: any,
    id?: string,
  ) =>
    cashDrawerService.applyCashMovement({
      tenantId: T.id,
      locationId: LR.id,
      account,
      amount,
      movementType,
      sourceType,
      sourceId: id,
      performedBy: USER,
      note: "t",
      allowNegative: true,
    });
  await mv("main", 400, "cash_sale", "wallet_transaction", uid(940));
  await mv("main", -100, "cash_sale_reversal", "wallet_transaction", uid(940));
  await mv("main", -250, "expense", "expense", uid(941));
  await mv("petty", -40, "expense", "expense", uid(942));
  await cashDrawerService.transferToPetty(
    SUPER(LR),
    LR.id,
    150,
    "float for change",
  );
  await cashDrawerService.transferToMain(
    SUPER(LR),
    LR.id,
    400,
    "put in petty by mistake",
  ); // moved back MORE than sent today => net negative
  await cashDrawerService.manualAdjustment(
    SUPER(LR),
    LR.id,
    "main",
    75,
    "owner deposit",
  );
  await cashDrawerService.manualAdjustment(
    SUPER(LR),
    LR.id,
    "petty",
    -10,
    "petty correction",
  );
  const s: any = await cashDrawerService.getDailySummary(T.id, LR.id, today);
  const main =
    s.openingMain +
    s.cashSalesTotal -
    s.expensesFromMain -
    s.transferredToPetty +
    s.manualAdjustmentMain +
    s.handoverReceived -
    s.handoverSent +
    s.handoverReturned;
  const petty =
    s.openingPetty +
    s.transferredToPetty -
    s.expensesFromPetty +
    s.manualAdjustmentPetty;
  assert.equal(
    Number(main.toFixed(2)),
    s.closingMain,
    "main side does not tie",
  );
  assert.equal(
    Number(petty.toFixed(2)),
    s.closingPetty,
    "petty side does not tie",
  );
  assert.ok(
    s.transferredToPetty < 0,
    "net should be negative here (more moved back than sent)",
  );
  assert.equal(s.manualAdjustmentMain, 75);
  assert.equal(s.manualAdjustmentPetty, -10);
});

test("close day: variance needs a note, closed day blocks everything, only super can reopen, then it works again", async () => {
  const LC = await Location.create({
    tenantId: T.id,
    name: "C",
    city: "RSK",
    branchCode: "AUC",
  } as any);
  await cashDrawerService.initializeDrawer(SUPER(LC), LC.id, 500, 50);
  const b = await bal(LC);
  await rej(
    cashDrawerService.closeDay(SUPER(LC), LC.id, b.main - 20, b.petty),
    /variance/i,
  );
  await cashDrawerService.closeDay(
    SUPER(LC),
    LC.id,
    b.main - 20,
    b.petty,
    "20 short, counted twice",
  );
  await rej(
    cashDrawerService.manualAdjustment(
      SUPER(LC),
      LC.id,
      "main",
      10,
      "after close",
    ),
    /closed/i,
  );
  await rej(
    cashDrawerService.transferToPetty(SUPER(LC), LC.id, 10, "after close"),
    /closed/i,
  );
  await rej(
    cashDrawerService.reopenDay(
      ctx("location_admin", LC),
      LC.id,
      "manager try",
    ),
    /super admin/i,
  );
  await rej(
    cashDrawerService.reopenDay(SUPER(LC), LC.id, "no"),
    /reason|characters/i,
  );
  await cashDrawerService.reopenDay(
    SUPER(LC),
    LC.id,
    "counted again, found error",
  );
  await cashDrawerService.manualAdjustment(
    SUPER(LC),
    LC.id,
    "main",
    10,
    "after reopen",
  );
  assert.equal((await bal(LC)).main, b.main + 10);
});

test("KNOWN GAP (documents current behaviour): a cash sale AFTER the day is closed is NOT posted to the drawer, silently", async () => {
  const LK = await Location.create({
    tenantId: T.id,
    name: "K",
    city: "RSK",
    branchCode: "AUK",
  } as any);
  await cashDrawerService.initializeDrawer(SUPER(LK), LK.id, 100, 0);
  await cashDrawerService.closeDay(SUPER(LK), LK.id, 100, 0);
  await cashDrawerService.recordCashSaleFromTransaction({
    id: uid(960),
    tenantId: T.id,
    locationId: LK.id,
    type: "recharge",
    paymentMode: "CASH",
    finalAmount: "300.00",
    isReversed: false,
    cashierId: USER,
  });
  const rows = await CashDrawerLedger.findAll({
    where: { sourceId: uid(960) },
  });
  assert.equal(
    rows.length,
    0,
    "the sale never reached the drawer (error is only console.error'd)",
  );
  assert.equal((await bal(LK)).main, 100);
});

test("handover: send -> short receive keeps the books straight; over-receive, double receive, non-super start all refused", async () => {
  const from = await bal(L2);
  const { handover } = await cashHandoverService.create(SUPER(L2), {
    fromLocationId: L2.id,
    toLocationId: L.id,
    amount: 200,
    note: "Rohit carrying",
  });
  assert.equal((await bal(L2)).main, from.main - 200);
  await rej(
    cashHandoverService.create(ctx("location_admin", L2), {
      fromLocationId: L2.id,
      toLocationId: L.id,
      amount: 5,
      note: "manager try",
    }),
    /super admin/i,
  );
  await rej(
    cashHandoverService.create(SUPER(L2), {
      fromLocationId: L2.id,
      toLocationId: L.id,
      amount: 99999,
      note: "more than we have",
    }),
    /negative/i,
  );
  const toBefore = await bal(L);
  await rej(
    cashHandoverService.receive(SUPER(L), handover.id, { receivedAmount: 250 }),
    /more/i,
  );
  await rej(
    cashHandoverService.receive(SUPER(L), handover.id, { receivedAmount: 150 }),
    /shortfall|note/i,
  );
  await cashHandoverService.receive(SUPER(L), handover.id, {
    receivedAmount: 150,
    note: "50 short, recounted",
  });
  assert.equal((await bal(L)).main, toBefore.main + 150);
  await rej(
    cashHandoverService.receive(SUPER(L), handover.id, { receivedAmount: 150 }),
    /already/i,
  );
  await rej(
    cashHandoverService.cancel(SUPER(L2), handover.id, "too late now"),
    /already been received/i,
  );
});

test("handover: cancel returns the cash to the sender once, never twice", async () => {
  const from = await bal(L2);
  const { handover } = await cashHandoverService.create(SUPER(L2), {
    fromLocationId: L2.id,
    toLocationId: L.id,
    amount: 40,
    note: "will cancel",
  });
  await cashHandoverService.cancel(
    SUPER(L2),
    handover.id,
    "wrong branch chosen",
  );
  assert.equal((await bal(L2)).main, from.main);
  await rej(
    cashHandoverService.cancel(SUPER(L2), handover.id, "again again"),
    /already cancelled/i,
  );
  assert.equal((await bal(L2)).main, from.main);
});

test("manual adjustment: reason required, branch manager cannot remove cash", async () => {
  await rej(
    cashDrawerService.manualAdjustment(SUPER(L), L.id, "main", 5, "x"),
    /reason/i,
  );
  await rej(
    cashDrawerService.manualAdjustment(
      ctx("location_admin", L),
      L.id,
      "main",
      -5,
      "manager removing cash",
    ),
    /permission|ADD cash|Super Admin/i,
  );
});
