/**
 * Real DB + real Redis. Reproduces the "-135 balance" bug: two readers swipe the
 * same card at the same moment, both get authorised, both deduct.
 */
import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import sequelize from "../src/db/models/sequelize";
import redis from "../src/config/redis";
import Tenant from "../src/db/models/tenant";
import Location from "../src/db/models/location";
import Customer from "../src/db/models/customer";
import Card from "../src/db/models/card";
import readerGateway from "../src/services/readerGateway.service";
import {
  splitDeduction,
  reserveHold,
  _resetRedisPause,
} from "../src/services/readerBalanceGuard";

let T: any, L: any, CU: any;
let seq = Date.now() % 100000000;
const uid = () => String(++seq).padStart(8, "0");
const mkDevice = (price = "199.00") =>
  ({
    tenantId: T.id,
    locationId: L.id,
    id: randomUUID(),
    deviceId: "RD" + uid(),
    price,
    vipPrice: null,
    balanceCheckDevice: 0,
    secretKey: "k",
    deviceType: "arcade",
    config: null,
  }) as any;
const mkCard = (main: string, bonus: string) =>
  Card.create({
    tenantId: T.id,
    issuedLocationId: L.id,
    rfidUid: "R" + uid(),
    cardType: "customer",
    customerId: CU.id,
    status: "active",
    mainBalance: main,
    bonusBalance: bonus,
    ticketBalance: 0,
    timePlayBalance: "0.00",
  } as any);
const swipe = async (d: any, c: any, requestId: number) =>
  ((await readerGateway.cardSwipe(d, { cardNo: c.rfidUid, requestId })) as any)
    .result.authorisedToPlay as number;
const confirm = (d: any, c: any, requestId: number, gameStatus = "0") =>
  readerGateway.confirmPlay(d, { cardNo: c.rfidUid, requestId, gameStatus });
const bal = async (c: any) => {
  const x: any = await Card.findByPk(c.id);
  return { main: Number(x.mainBalance), bonus: Number(x.bonusBalance) };
};

before(async () => {
  T = await Tenant.create({ name: "RG", slug: "rg" + uid() } as any);
  L = await Location.create({
    tenantId: T.id,
    name: "Jalandhar",
    city: "JAL",
  } as any);
  CU = await Customer.create({
    tenantId: T.id,
    locationId: L.id,
    name: "Vansh",
    phone: "9317422306",
  } as any);
});
after(async () => {
  await redis.quit().catch(() => {});
});

test("splitDeduction: never negative, main first, no float drift", () => {
  let s = splitDeduction("50.00", "200.00", "199.00");
  assert.deepEqual(
    [s.newMain, s.newBonus, s.paid, s.shortfall],
    ["0.00", "51.00", 199, 0],
  );
  s = splitDeduction("0.00", "100.00", "199.00"); // would have been bonus -99
  assert.deepEqual(
    [s.newMain, s.newBonus, s.paid, s.shortfall],
    ["0.00", "0.00", 100, 99],
  );
  s = splitDeduction("0.10", "0.20", "0.30");
  assert.deepEqual([s.newMain, s.newBonus, s.shortfall], ["0.00", "0.00", 0]);
  s = splitDeduction("-5.00", "10.00", "3.00"); // already-negative card never gets worse
  assert.ok(Number(s.newMain) >= 0 && Number(s.newBonus) >= 0);
});

test("THE BUG: two readers swipe the same card together -> only ONE is authorised", async () => {
  const card = await mkCard("150.00", "180.00"); // 330 total, play = 199
  const r1 = mkDevice(),
    r2 = mkDevice();
  const [a, b] = await Promise.all([swipe(r1, card, 1), swipe(r2, card, 1)]);
  assert.equal(a + b, 1, `exactly one reader may play, got ${a} and ${b}`);
  const winner = a === 1 ? r1 : r2;
  await confirm(winner, card, 1);
  const x = await bal(card);
  assert.equal(x.main + x.bonus, 131);
  assert.ok(x.main >= 0 && x.bonus >= 0);
  // 131 < 199: refused now, with or without a hold
  assert.equal(await swipe(r1, card, 2), 0);
  assert.equal(await swipe(r2, card, 2), 0);
});

test("a swipe retried by the SAME reader (same requestId) is not blocked by its own hold", async () => {
  const card = await mkCard("250.00", "0.00");
  const r = mkDevice();
  assert.equal(await swipe(r, card, 7), 1);
  assert.equal(await swipe(r, card, 7), 1);
});

test("failed play (gameStatus != 0) releases the hold - the card isn't stuck", async () => {
  const card = await mkCard("250.00", "0.00");
  const r1 = mkDevice(),
    r2 = mkDevice();
  assert.equal(await swipe(r1, card, 1), 1);
  assert.equal(await swipe(r2, card, 1), 0); // 250 - 199 held < 199
  await confirm(r1, card, 1, "1"); // game failed: no deduction, hold released
  assert.equal((await bal(card)).main, 250);
  assert.equal(await swipe(r2, card, 2), 1);
});

test("a hold that is never confirmed expires by itself (card never locked forever)", async () => {
  const card = await mkCard("250.00", "0.00");
  const r1 = mkDevice(),
    r2 = mkDevice();
  assert.equal(await swipe(r1, card, 1), 1);
  const key = `reader:hold:${T.id}:${card.rfidUid}`;
  assert.ok((await redis.zcard(key)) === 1);
  assert.ok((await redis.pttl(key)) > 0); // key has a TTL
  const m = (await redis.zrange(key, 0, -1))[0];
  await redis.zadd(key, Date.now() - 1, m); // pretend 20 s passed
  assert.equal(await swipe(r2, card, 1), 1);
});

test("SAFETY NET: even with no hold, the deduct never goes below zero and records what was paid", async () => {
  const card = await mkCard("0.00", "330.00");
  const r1 = mkDevice(),
    r2 = mkDevice();
  await confirm(r1, card, 1); // 330 -> 131
  await confirm(r2, card, 1); // only 131 left, price 199 -> takes 131, NOT -68
  const x = await bal(card);
  assert.deepEqual(x, { main: 0, bonus: 0 });
  const [rows]: any = await sequelize.query(
    "SELECT final_amount, amount_main, amount_bonus FROM wallet_transactions WHERE card_id=:id AND type='deduct' ORDER BY final_amount DESC",
    { replacements: { id: card.id } },
  );
  assert.deepEqual(
    rows.map((r: any) => Number(r.final_amount)),
    [199, 131],
  );
  // duplicate confirm (reader retry) is still idempotent
  await confirm(r2, card, 1);
  assert.equal((await bal(card)).bonus, 0);
});

test("normal play unchanged: main first, then bonus; recorded exactly like before", async () => {
  const card = await mkCard("100.00", "500.00");
  const r = mkDevice();
  assert.equal(await swipe(r, card, 1), 1);
  await confirm(r, card, 1);
  assert.deepEqual(await bal(card), { main: 0, bonus: 401 });
  const [rows]: any = await sequelize.query(
    "SELECT amount_main, amount_bonus, final_amount FROM wallet_transactions WHERE card_id=:id AND type='deduct'",
    { replacements: { id: card.id } },
  );
  assert.deepEqual(
    [
      Number(rows[0].amount_main),
      Number(rows[0].amount_bonus),
      Number(rows[0].final_amount),
    ],
    [100, 99, 199],
  );
});

test("Redis down -> fail-open (reader still works like before), deduct floor still protects", async () => {
  const card = await mkCard("250.00", "0.00");
  const r = mkDevice();
  const real = (redis as any).eval;
  (redis as any).eval = async () => {
    throw new Error("redis down");
  };
  try {
    assert.equal(await swipe(r, card, 1), 1);
    await confirm(r, card, 1);
  } finally {
    (redis as any).eval = real;
    _resetRedisPause();
  }
  assert.deepEqual(await bal(card), { main: 51, bonus: 0 });
});

// ---- extra: real-life scenarios (added after the 13 Dec incident analysis) ----

test("normal day: one reader, game after game back-to-back, balance runs down to 0 and never below", async () => {
  const card = await mkCard("300.00", "100.00"); // 400, price 99 -> 4 plays, 5th refused
  const r = mkDevice("99.00");
  const results: number[] = [];
  for (let id = 1; id <= 5; id++) {
    const a = await swipe(r, card, id);
    results.push(a);
    if (a === 1) await confirm(r, card, id);
  }
  assert.deepEqual(results, [1, 1, 1, 1, 0]);
  const x = await bal(card);
  assert.equal(x.main + x.bonus, 4); // 400 - 4*99
  assert.ok(x.main >= 0 && x.bonus >= 0);
});

test("exact-balance edge: balance == price plays once, no false 'insufficient' right after a normal play", async () => {
  const card = await mkCard("199.00", "199.00");
  const r = mkDevice("199.00");
  assert.equal(await swipe(r, card, 1), 1);
  await confirm(r, card, 1);
  assert.equal(await swipe(r, card, 2), 1); // 199 left == price, hold of play 1 is gone
  await confirm(r, card, 2);
  assert.equal(await swipe(r, card, 3), 0); // 0 left
  assert.deepEqual(await bal(card), { main: 0, bonus: 0 });
});

test("two DIFFERENT readers, one after the other (not together): both work while balance lasts", async () => {
  const card = await mkCard("0.00", "321.00"); // TANIA's real numbers
  const r1 = mkDevice("199.00"),
    r2 = mkDevice("149.00");
  assert.equal(await swipe(r1, card, 44), 1);
  await confirm(r1, card, 44); // 321 -> 122
  assert.equal(await swipe(r2, card, 9), 0); // 122 < 149 : refused, as it should
  assert.deepEqual(await bal(card), { main: 0, bonus: 122 });
});

test("STRESS: 12 readers swipe one card at the same moment -> exactly as many authorised as the balance can pay, never negative", async () => {
  const card = await mkCard("0.00", "430.00"); // price 99 -> 4 plays (396), 34 left
  const rs = Array.from({ length: 12 }, () => mkDevice("99.00"));
  const auth = await Promise.all(rs.map((r) => swipe(r, card, 1)));
  const n = auth.reduce((a, b) => a + b, 0);
  assert.equal(n, 4);
  await Promise.all(
    rs.filter((_, i) => auth[i] === 1).map((r) => confirm(r, card, 1)),
  );
  const x = await bal(card);
  assert.equal(x.bonus, 34);
  assert.ok(x.main >= 0 && x.bonus >= 0);
  const key = `reader:hold:${T.id}:${card.rfidUid}`;
  assert.equal(await redis.zcard(key), 0); // all holds released
});

test("different cards never block each other", async () => {
  const c1 = await mkCard("0.00", "199.00"),
    c2 = await mkCard("0.00", "199.00");
  const r1 = mkDevice(),
    r2 = mkDevice();
  const [a, b] = await Promise.all([swipe(r1, c1, 1), swipe(r2, c2, 1)]);
  assert.deepEqual([a, b], [1, 1]);
});

test("SPEED: the guard adds only a few milliseconds per play", async () => {
  const N = 60;
  const r = mkDevice("1.00");
  const card = await mkCard("0.00", "100000.00");
  const t0 = process.hrtime.bigint();
  for (let i = 1; i <= N; i++) {
    await swipe(r, card, i);
    await confirm(r, card, i);
  }
  const perPlayMs = Number(process.hrtime.bigint() - t0) / 1e6 / N;
  console.log(
    `# SPEED swipe+confirm with guard: ${perPlayMs.toFixed(1)} ms per play (real MariaDB + Redis, same machine)`,
  );
  const t1 = process.hrtime.bigint();
  for (let i = 0; i < 200; i++)
    await reserveHold(T.id, card.rfidUid, "speed-" + i, 100, 100000);
  const holdMs = Number(process.hrtime.bigint() - t1) / 1e6 / 200;
  console.log(`# SPEED one reserveHold call: ${holdMs.toFixed(2)} ms`);
  assert.ok(holdMs < 20, "hold call too slow: " + holdMs);
});

test("Redis SLOW/DOWN: only the first swipe pays the wait, then Redis is skipped (no 700 ms lag on every swipe)", async () => {
  _resetRedisPause();
  const card = await mkCard("0.00", "5000.00");
  const r = mkDevice("10.00");
  const real = (redis as any).eval;
  let calls = 0;
  (redis as any).eval = async () => {
    calls++;
    await new Promise((x) => setTimeout(x, 300));
    throw new Error("Command timed out");
  };
  try {
    const t0 = Date.now();
    assert.equal(await swipe(r, card, 1), 1); // pays ~300 ms once
    const first = Date.now() - t0;
    const t1 = Date.now();
    for (let i = 2; i <= 6; i++) assert.equal(await swipe(r, card, i), 1);
    const rest = (Date.now() - t1) / 5;
    console.log(
      `# SPEED redis-down: first swipe ${first} ms, next swipes ${rest.toFixed(1)} ms each, redis calls=${calls}`,
    );
    assert.equal(calls, 1);
    assert.ok(rest < 100);
    await confirm(r, card, 1); // release is skipped too, still fine
    assert.equal((await bal(card)).bonus, 4990);
  } finally {
    (redis as any).eval = real;
    _resetRedisPause();
  }
});

test("Redis comes back -> guard works again after the pause", async () => {
  _resetRedisPause();
  const card = await mkCard("250.00", "0.00");
  const r1 = mkDevice(),
    r2 = mkDevice();
  assert.equal(await swipe(r1, card, 1), 1);
  assert.equal(await swipe(r2, card, 1), 0);
});
