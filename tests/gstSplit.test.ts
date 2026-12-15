/**
 * GST split in the Payment Report. Pure maths + a real-DB report check
 * (throw-away MariaDB/MySQL only).
 */
import test, { before } from "node:test";
import assert from "node:assert/strict";
import { splitInclusiveGst } from "../src/utils/gstSplit";
import Tenant from "../src/db/models/tenant";
import Location from "../src/db/models/location";
import Card from "../src/db/models/card";
import WalletTransaction from "../src/db/models/walletTransaction";
import reportService from "../src/services/report.service";

test("inclusive split: 1180 @18% -> 1000 + 90 + 90, and always adds back to the amount", () => {
  const g = splitInclusiveGst(118000, 18);
  assert.deepEqual(g, {
    gross: 118000,
    taxable: 100000,
    cgst: 9000,
    sgst: 9000,
  });
  for (const paise of [1, 99, 100, 12345, 99999, 1234567, 892325 * 100]) {
    for (const rate of [5, 12, 18, 28, 0.25]) {
      const s = splitInclusiveGst(paise, rate);
      assert.equal(s.taxable + s.cgst + s.sgst, paise, `${paise} @${rate}`);
      assert.ok(
        s.cgst <= s.sgst && s.sgst - s.cgst <= 1,
        "halves differ by at most 1 paisa",
      );
      assert.ok(s.taxable >= 0);
    }
  }
});

test("zero rate or zero amount -> no tax", () => {
  assert.deepEqual(splitInclusiveGst(5000, 0), {
    gross: 5000,
    taxable: 5000,
    cgst: 0,
    sgst: 0,
  });
  assert.deepEqual(splitInclusiveGst(0, 18), {
    gross: 0,
    taxable: 0,
    cgst: 0,
    sgst: 0,
  });
});

let T: any, L: any, CARD: any;
const USER = "00000000-0000-4000-8000-000000000001";
const today = new Date().toLocaleDateString("en-CA", {
  timeZone: "Asia/Kolkata",
});
const ctx = (role: string) => ({
  tenantId: T.id,
  userId: USER,
  role,
  locationIds: [L.id],
});
const mk = (o: any) =>
  WalletTransaction.create({
    tenantId: T.id,
    cardId: CARD.id,
    locationId: L.id,
    type: "recharge",
    paymentMode: "CASH",
    amountMain: "0",
    amountBonus: "0",
    amountTickets: 0,
    ticketType: 1,
    discountPct: "0",
    finalAmount: "0",
    referenceId: "r" + Math.random(),
    balanceAfterMain: "0",
    balanceAfterBonus: "0",
    cashierId: USER,
    ...o,
  } as any);
const rpt = (role = "tenant_super_admin") =>
  (reportService as any).getPaymentReport(ctx(role), {
    startDate: today,
    endDate: today,
    page: 1,
    pageSize: 50,
  });

before(async () => {
  T = await Tenant.create({
    name: "T",
    slug: "gs" + Date.now(),
    gstRate: "18.00",
    gstin: "03AAAAA0000A1Z5",
  } as any);
  L = await Location.create({
    tenantId: T.id,
    name: "Test",
    city: "RSK",
    branchCode: "GST",
  } as any);
  CARD = await Card.create({
    tenantId: T.id,
    issuedLocationId: L.id,
    rfidUid: "G" + (Date.now() % 1e8),
    cardType: "customer",
    status: "active",
    mainBalance: "0",
    bonusBalance: "0",
    ticketBalance: 0,
    timePlayBalance: "0",
  } as any);
  await mk({ finalAmount: "1180.00", amountMain: "1180.00" }); // cashier recharge
  await mk({
    finalAmount: "590.00",
    amountMain: "590.00",
    paymentMode: "UPI",
    cashierId: null,
  }); // online
  await mk({ type: "reissue_fee", finalAmount: "118.00", amountMain: "0" }); // card fee
});

test("switch OFF (default): report has no gst block and rows carry no gst", async () => {
  const r: any = await rpt();
  assert.equal(r.gst, null);
  assert.equal(
    r.transactions.every((x: any) => x.gst === undefined),
    true,
  );
});

test("switch ON: lines + total add up, direct sales excluded, cashier never sees it", async () => {
  await Tenant.update({ gstInPaymentReport: true } as any, {
    where: { id: T.id },
  });
  const r: any = await rpt();
  assert.ok(r.gst, "gst block present");
  assert.equal(r.gst.rate, "18.00");
  assert.equal(r.gst.halfRate, "9.00");
  const byKey = Object.fromEntries(r.gst.lines.map((l: any) => [l.key, l]));
  assert.equal(byKey.recharges.collected, "1180.00");
  assert.equal(byKey.recharges.taxable, "1000.00");
  assert.equal(byKey.recharges.cgst, "90.00");
  assert.equal(byKey.online.collected, "590.00");
  assert.equal(byKey.online.cgst, "45.00");
  assert.equal(byKey.cardFees.collected, "118.00");
  assert.equal(byKey.cardFees.taxable, "100.00");
  assert.equal(byKey.party.collected, "0.00");
  const t = r.gst.total;
  assert.equal(t.collected, "1888.00");
  assert.equal(Number(t.taxable) + Number(t.cgst) + Number(t.sgst), 1888);
  assert.equal(Number(t.gst), Number(t.cgst) + Number(t.sgst));
  assert.deepEqual(
    r.gst.excluded,
    [],
    "default lines: nothing with money is left out",
  );
  // per-row figures on the transactions list
  const row = r.transactions.find((x: any) => x.finalAmount === "1180.00");
  assert.deepEqual(row.gst, {
    taxable: "1000.00",
    cgst: "90.00",
    sgst: "90.00",
  });
  // cashier: same report, no gst
  const c: any = await rpt("cashier").catch(() => null);
  if (c) assert.equal(c.gst, null);
  // every OLD figure is untouched
  assert.equal(r.summary.totalCollected, "1770.00");
});

test("pick lines: only ticked lines are split, the rest are listed as left out, row GST follows the ticks", async () => {
  await Tenant.update({ gstReportLines: ["recharges"] } as any, {
    where: { id: T.id },
  });
  const r: any = await rpt();
  assert.deepEqual(
    r.gst.lines.map((l: any) => l.key),
    ["recharges"],
  );
  assert.equal(r.gst.total.collected, "1180.00");
  assert.deepEqual(r.gst.excluded.map((e: any) => [e.label, e.amount]).sort(), [
    ["Card fees", "118.00"],
    ["Online (app)", "590.00"],
  ]);
  const cashier = r.transactions.find((x: any) => x.finalAmount === "1180.00");
  const online = r.transactions.find((x: any) => x.finalAmount === "590.00");
  assert.ok(cashier.gst);
  assert.equal(
    online.gst,
    undefined,
    "online row has no GST when 'online' is not ticked",
  );
  // nothing ticked -> nothing shown at all
  await Tenant.update({ gstReportLines: [] } as any, { where: { id: T.id } });
  assert.equal(((await rpt()) as any).gst, null);
  // direct sales can be ticked too (zero here, but the line exists)
  await Tenant.update({ gstReportLines: ["directSales", "party"] } as any, {
    where: { id: T.id },
  });
  const d: any = await rpt();
  assert.deepEqual(d.gst.lines.map((l: any) => l.key).sort(), [
    "directSales",
    "party",
  ]);
});
