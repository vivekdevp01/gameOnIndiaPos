import test from "node:test";
import assert from "node:assert/strict";
import {
  planMerge,
  planReplace,
  normalizePhone,
  splitRebootable,
  CardLike,
} from "../src/services/cardOps.logic";

const L1 = "loc-1";
const card = (o: Partial<CardLike> & { id: string }): CardLike => ({
  rfidUid: o.id.toUpperCase(),
  cardType: "customer",
  status: "active",
  customerId: "cu-1",
  customerPhone: "9876543210",
  customerName: "Amit",
  mainBalance: "100.00",
  bonusBalance: "10.00",
  ticketBalance: 5,
  timePlayBalance: "0.00",
  expireDate: "2027-12-31",
  issuedLocationId: L1,
  ...o,
});
const base = {
  role: "location_admin",
  allowedLocationIds: [L1],
  todayISO: "2026-12-12",
};

/* ── merge ── */
test("merge: sums balances of 3 cards (same customer)", () => {
  const p = planMerge({
    ...base,
    target: card({ id: "a" }),
    sources: [
      card({ id: "b", mainBalance: "50.50" }),
      card({ id: "c", ticketBalance: 7 }),
    ],
  });
  assert.equal(p.ok, true);
  assert.equal(p.totals.mainBalance, "250.50");
  assert.equal(p.totals.bonusBalance, "30.00");
  assert.equal(p.totals.ticketBalance, 17);
  assert.equal(p.crossCustomer, false);
});
test("merge: different customer, SAME phone (formatted differently) is allowed with a warning", () => {
  const p = planMerge({
    ...base,
    target: card({ id: "a" }),
    sources: [
      card({ id: "b", customerId: "cu-2", customerPhone: "+91 98765-43210" }),
    ],
  });
  assert.equal(p.ok, true);
  assert.equal(p.crossCustomer, true);
  assert.equal(p.differentPhone, false);
  assert.ok(p.warnings.length);
});
test("merge: different PHONE needs confirmation + reason (manager)", () => {
  const src = [
    card({ id: "b", customerId: "cu-2", customerPhone: "9000000000" }),
  ];
  let p = planMerge({ ...base, target: card({ id: "a" }), sources: src });
  assert.equal(p.ok, false);
  p = planMerge({
    ...base,
    target: card({ id: "a" }),
    sources: src,
    confirmDifferentPhone: true,
  });
  assert.equal(p.ok, false); // no reason
  p = planMerge({
    ...base,
    target: card({ id: "a" }),
    sources: src,
    confirmDifferentPhone: true,
    reason: "family card",
  });
  assert.equal(p.ok, true);
});
test("merge: cashier can NEVER merge different phones, even with confirm+reason", () => {
  const p = planMerge({
    ...base,
    role: "cashier",
    target: card({ id: "a" }),
    sources: [
      card({ id: "b", customerId: "cu-2", customerPhone: "9000000000" }),
    ],
    confirmDifferentPhone: true,
    reason: "customer asked",
  });
  assert.equal(p.ok, false);
});
test("merge: loopholes - self, duplicate, party card, blank, lost, blocked", () => {
  const t = card({ id: "a" });
  assert.equal(planMerge({ ...base, target: t, sources: [t] }).ok, false);
  assert.equal(
    planMerge({
      ...base,
      target: t,
      sources: [card({ id: "b" }), card({ id: "b" })],
    }).ok,
    false,
  );
  for (const bad of [
    card({ id: "b", cardType: "party" }),
    card({ id: "b", status: "unassigned", customerId: null }),
    card({ id: "b", status: "lost" }),
    card({ id: "b", status: "blocked" }),
  ])
    assert.equal(
      planMerge({ ...base, target: t, sources: [bad] }).ok,
      false,
      bad.status + bad.cardType,
    );
});
test("merge: expired source blocked for manager, allowed for owner; expired target blocked for all", () => {
  const exp = card({ id: "b", expireDate: "2026-01-01" });
  assert.equal(
    planMerge({ ...base, target: card({ id: "a" }), sources: [exp] }).ok,
    false,
  );
  assert.equal(
    planMerge({
      ...base,
      role: "tenant_super_admin",
      target: card({ id: "a" }),
      sources: [exp],
    }).ok,
    true,
  );
  assert.equal(
    planMerge({
      ...base,
      role: "tenant_super_admin",
      target: card({ id: "a", expireDate: "2026-01-01" }),
      sources: [card({ id: "b" })],
    }).ok,
    false,
  );
});
test("merge: manager can't touch other branch; cross-branch only owner", () => {
  const other = card({ id: "b", issuedLocationId: "loc-2" });
  assert.equal(
    planMerge({ ...base, target: card({ id: "a" }), sources: [other] }).ok,
    false,
  );
  assert.equal(
    planMerge({
      ...base,
      role: "tenant_super_admin",
      allowedLocationIds: [],
      target: card({ id: "a" }),
      sources: [other],
    }).ok,
    true,
  );
});
test("merge: max 10 sources, and at least 1", () => {
  const many = Array.from({ length: 11 }, (_, i) => card({ id: "s" + i }));
  assert.equal(
    planMerge({ ...base, target: card({ id: "a" }), sources: many }).ok,
    false,
  );
  assert.equal(
    planMerge({ ...base, target: card({ id: "a" }), sources: [] }).ok,
    false,
  );
});
test("normalizePhone", () => {
  assert.equal(normalizePhone("+91 98765-43210"), "9876543210");
  assert.equal(normalizePhone(null), "");
});

/* ── replace ── */
const oldParty = (o: any = {}) => ({
  ...card({
    id: "p1",
    cardType: "party",
    customerId: null,
    customerPhone: null,
    expireDate: null,
  }),
  partyId: "party-1",
  expiresAt: new Date(Date.now() + 3600_000),
  ...o,
});
const ents = [
  { deviceId: "d1", maxPlays: 3, playsUsed: 2 },
  { deviceId: "d2", maxPlays: 3, playsUsed: 0 },
];
const rbase = {
  role: "location_admin",
  allowedLocationIds: [L1],
  newRfid: "NEW1",
  reason: "faulty",
  now: new Date(),
};

test("replace: carries used plays + same expiry (no free plays, no extension)", () => {
  const o = oldParty();
  const p = planReplace({
    ...rbase,
    oldCard: o,
    newCard: null,
    entitlements: ents,
    party: { id: "party-1", status: "active" },
  });
  assert.equal(p.ok, true);
  assert.deepEqual(
    p.entitlements.map((e) => e.playsUsed),
    [2, 0],
  );
  assert.equal(p.expiresAt!.getTime(), new Date(o.expiresAt).getTime());
});
test("replace: used card still copied when fully used (exhausted stays exhausted)", () => {
  const p = planReplace({
    ...rbase,
    oldCard: oldParty(),
    newCard: null,
    entitlements: [{ deviceId: "d1", maxPlays: 2, playsUsed: 2 }],
    party: null,
  });
  assert.equal(p.ok, true);
  assert.equal(p.entitlements[0].playsUsed, 2);
});
test("replace: loopholes", () => {
  const E = ents;
  const f = (over: any) =>
    planReplace({
      ...rbase,
      oldCard: oldParty(),
      newCard: null,
      entitlements: E,
      party: { id: "party-1", status: "active" },
      ...over,
    });
  assert.equal(f({ oldCard: card({ id: "c" }) }).ok, false); // customer card -> use reissue
  assert.equal(f({ oldCard: oldParty({ status: "lost" }) }).ok, false); // already replaced
  assert.equal(f({ newRfid: "P1" }).ok, false); // same card
  assert.equal(f({ newRfid: "" }).ok, false);
  assert.equal(
    f({ newCard: card({ id: "n", rfidUid: "NEW1", status: "active" }) }).ok,
    false,
  ); // in use
  assert.equal(
    f({
      newCard: card({
        id: "n",
        rfidUid: "NEW1",
        status: "unassigned",
        issuedLocationId: "loc-2",
      }),
    }).ok,
    false,
  );
  assert.equal(
    f({ newCard: card({ id: "n", rfidUid: "NEW1", status: "unassigned" }) }).ok,
    true,
  );
  assert.equal(f({ party: { id: "party-1", status: "voided" } }).ok, false);
  assert.equal(
    f({ party: { id: "party-1", status: "active", settledAt: new Date() } }).ok,
    false,
  );
  assert.equal(f({ reason: "because" }).ok, false);
  assert.equal(f({ reason: "other" }).ok, false); // needs remarks
  assert.equal(f({ reason: "other", remarks: "chip cracked" }).ok, true);
  assert.equal(f({ entitlements: [] }).ok, false);
  assert.equal(f({ allowedLocationIds: ["loc-9"] }).ok, false); // other branch
  assert.equal(
    f({ oldCard: oldParty({ expiresAt: new Date(Date.now() - 1000) }) }).ok,
    false,
  ); // expired: manager no
  assert.equal(
    f({
      role: "tenant_super_admin",
      oldCard: oldParty({ expiresAt: new Date(Date.now() - 1000) }),
    }).ok,
    true,
  );
});
test("replace: master card needs no device list", () => {
  const p = planReplace({
    ...rbase,
    oldCard: oldParty({ cardType: "master", partyId: null }),
    newCard: null,
    entitlements: [],
    party: null,
  });
  assert.equal(p.ok, true);
});

/* ── bulk reboot ── */
test("bulk reboot: skips devices without reader id; 'all' skips disabled", () => {
  const devs = [
    { id: "1", name: "A", deviceId: "R1", locationId: L1, status: "active" },
    { id: "2", name: "B", deviceId: null, locationId: L1, status: "active" },
    { id: "3", name: "C", deviceId: "R3", locationId: L1, status: "inactive" },
  ];
  const all = splitRebootable(devs, { onlyActive: true });
  assert.deepEqual(
    all.ok.map((d) => d.id),
    ["1"],
  );
  assert.equal(all.skipped.length, 2);
  const picked = splitRebootable(devs, { onlyActive: false });
  assert.deepEqual(
    picked.ok.map((d) => d.id),
    ["1", "3"],
  );
});

/* ---------------- merge into a NEW card (reissue fee) ---------------- */
import {
  planReissueFee,
  planMergeIntoNew,
} from "../src/services/cardOps.logic";

test("reissue fee: default = tenant fee, needs payment mode", () => {
  const p = planReissueFee({ tenantMinimum: 50, paymentMode: "CASH" });
  assert.equal(p.fee, 50);
  assert.deepEqual(p.errors, []);
  assert.match(
    planReissueFee({ tenantMinimum: 50 }).errors[0],
    /how the reissue fee is being paid/,
  );
});
test("reissue fee: below minimum rejected, above allowed, waive needs reason", () => {
  assert.match(
    planReissueFee({ tenantMinimum: 50, feeAmount: 20, paymentMode: "CASH" })
      .errors[0],
    /cannot be less/,
  );
  assert.equal(
    planReissueFee({ tenantMinimum: 50, feeAmount: 80, paymentMode: "UPI" })
      .fee,
    80,
  );
  assert.match(
    planReissueFee({ tenantMinimum: 50, waive: true }).errors[0],
    /reason/,
  );
  const w = planReissueFee({
    tenantMinimum: 50,
    waive: true,
    waiveReason: "regular customer",
  });
  assert.equal(w.fee, 0);
  assert.equal(w.waived, true);
  assert.deepEqual(w.errors, []);
});
test("reissue fee: tenant fee 0 = nothing to collect, no payment mode needed", () => {
  const p = planReissueFee({ tenantMinimum: 0 });
  assert.equal(p.fee, 0);
  assert.deepEqual(p.errors, []);
});
test("merge-into-new: sums all cards, fee included, needs 2+ cards and a different blank card", () => {
  const mk = (id: string, bal: string) => ({
    id,
    rfidUid: id,
    cardType: "customer",
    status: "active",
    customerId: "c1",
    customerPhone: "9",
    mainBalance: bal,
    bonusBalance: "0",
    ticketBalance: 0,
    timePlayBalance: "0",
    issuedLocationId: "L1",
  });
  const base = {
    role: "location_admin",
    allowedLocationIds: ["L1"],
    todayISO: "2026-12-12",
    newRfid: "N1",
    newCard: null,
    fee: { tenantMinimum: 50, paymentMode: "CASH" },
  };
  const ok = planMergeIntoNew({
    ...base,
    primary: mk("a", "10"),
    others: [mk("b", "5.5"), mk("c", "4")],
  });
  assert.equal(ok.ok, true);
  assert.equal(ok.totals.mainBalance, "19.50");
  assert.equal(ok.fee, 50);
  assert.match(
    planMergeIntoNew({
      ...base,
      primary: mk("a", "10"),
      others: [],
    }).errors.join(),
    /at least 2/,
  );
  assert.match(
    planMergeIntoNew({
      ...base,
      newRfid: "b",
      primary: mk("a", "10"),
      others: [mk("b", "1")],
    }).errors.join(),
    /different card/,
  );
  const taken = { ...mk("N1", "0"), status: "active" };
  assert.match(
    planMergeIntoNew({
      ...base,
      newCard: taken,
      primary: mk("a", "10"),
      others: [mk("b", "1")],
    }).errors.join(),
    /already in use/,
  );
});
