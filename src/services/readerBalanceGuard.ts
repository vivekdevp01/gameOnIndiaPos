/**
 * Reader balance guard - stops a customer card from going NEGATIVE.
 *
 * Why this exists
 * ---------------
 * A reader plays in two steps:
 *   1. cardSwipe    -> "is there enough balance?"  (nothing is deducted)
 *   2. confirmPlay  -> the money is deducted AFTER the game started
 * Two readers swiped within seconds both saw the same balance, both said
 * "yes", both deducted -> the card went below zero (e.g. -135). Also the
 * deduct step itself never checked that bonus could cover the rest.
 *
 * Fix, two layers:
 *   A) HOLD (prevention): when a swipe is authorised we keep a short-lived
 *      hold of that price in Redis. The next swipe on the same card only
 *      sees "balance - holds". Check + hold is ONE atomic Lua script, so two
 *      readers can't both slip through. Holds expire by themselves (20 s)
 *      and are released on confirm_play, so a failed play never blocks a card.
 *   B) FLOOR (safety net): the deduct step never takes more than the card
 *      has. Balance stops at 0; the unpaid part is logged (shortfall).
 * If Redis is down the guard FAILS OPEN (old behaviour + floor) - readers
 * are never blocked because of Redis.
 */
import redis from "../config/redis";
import logger from "../config/logger.config";

export const HOLD_TTL_MS = 20_000;

// Circuit breaker: if Redis fails once, skip it for a few seconds so every
// swipe does NOT wait for Redis' 700 ms timeout while it is down. The floor
// in splitDeduction still protects the balance meanwhile.
export const REDIS_PAUSE_MS = 15_000;
let redisPausedUntil = 0;
function redisPaused(): boolean {
  return Date.now() < redisPausedUntil;
}
function pauseRedis(): void {
  redisPausedUntil = Date.now() + REDIS_PAUSE_MS;
}
/** test helper */
export function _resetRedisPause(): void {
  redisPausedUntil = 0;
}

/** rupees (string|number) -> integer paise, no float drift. */
export function toPaise(v: string | number | null | undefined): number {
  const n = typeof v === "number" ? v : parseFloat(String(v ?? "0"));
  return Number.isFinite(n) ? Math.round(n * 100) : 0;
}
const rupees = (paise: number) => (paise / 100).toFixed(2);

export interface DeductionSplit {
  mainUsed: number; // rupees
  bonusUsed: number; // rupees
  paid: number; // rupees actually taken (<= price)
  shortfall: number; // rupees that could NOT be taken (0 normally)
  newMain: string;
  newBonus: string;
}

/**
 * Main balance is used first, then bonus - exactly like before - but never
 * more than the card holds, so neither balance can go below zero.
 */
export function splitDeduction(
  mainBalance: string | number,
  bonusBalance: string | number,
  price: string | number,
): DeductionSplit {
  const main = Math.max(0, toPaise(mainBalance));
  const bonus = Math.max(0, toPaise(bonusBalance));
  const want = Math.max(0, toPaise(price));
  const payable = Math.min(want, main + bonus);
  const mainUsed = Math.min(main, payable);
  const bonusUsed = payable - mainUsed;
  return {
    mainUsed: mainUsed / 100,
    bonusUsed: bonusUsed / 100,
    paid: payable / 100,
    shortfall: (want - payable) / 100,
    newMain: rupees(main - mainUsed),
    newBonus: rupees(bonus - bonusUsed),
  };
}

const holdKey = (tenantId: string, cardNo: string) =>
  `reader:hold:${tenantId}:${cardNo.trim()}`;

// KEYS[1]=zset  ARGV: now(ms) ttl(ms) ref price(paise) available(paise)
// member = "<ref>:<pricePaise>", score = expiry time.
const RESERVE_LUA = `
local key=KEYS[1]
local now=tonumber(ARGV[1]); local ttl=tonumber(ARGV[2])
local ref=ARGV[3]; local price=tonumber(ARGV[4]); local avail=tonumber(ARGV[5])
local member=ref..':'..ARGV[4]
redis.call('ZREMRANGEBYSCORE', key, '-inf', now)
local held=0
for _,m in ipairs(redis.call('ZRANGE', key, 0, -1)) do
  if string.sub(m, 1, string.len(ref)+1) ~= ref..':' then
    local p=tonumber(string.match(m, ':(%d+)$'))
    if p then held=held+p end
  end
end
if avail - held >= price then
  redis.call('ZADD', key, now+ttl, member)
  redis.call('PEXPIRE', key, ttl+5000)
  return {1, held}
end
return {0, held}
`;

const RELEASE_LUA = `
local key=KEYS[1]; local ref=ARGV[1]
for _,m in ipairs(redis.call('ZRANGE', key, 0, -1)) do
  if string.sub(m, 1, string.len(ref)+1) == ref..':' then redis.call('ZREM', key, m) end
end
return 1
`;

export interface HoldResult {
  ok: boolean;
  heldPaise: number; // held by OTHER in-flight plays on this card
}

/** Atomically: balance - other holds >= price ? reserve : refuse. */
export async function reserveHold(
  tenantId: string,
  cardNo: string,
  ref: string,
  pricePaise: number,
  availablePaise: number,
): Promise<HoldResult> {
  if (redisPaused()) return { ok: true, heldPaise: 0 };
  try {
    const r = (await redis.eval(
      RESERVE_LUA,
      1,
      holdKey(tenantId, cardNo),
      Date.now(),
      HOLD_TTL_MS,
      ref,
      pricePaise,
      availablePaise,
    )) as [number, number];
    return { ok: r[0] === 1, heldPaise: Number(r[1] ?? 0) };
  } catch (e) {
    pauseRedis();
    logger.warn(
      `[reader-hold] redis unavailable, fail-open for ${REDIS_PAUSE_MS / 1000}s: ${(e as Error).message}`,
    );
    return { ok: true, heldPaise: 0 };
  }
}

/** Called after confirm_play (success OR failure). Never throws. */
export async function releaseHold(
  tenantId: string,
  cardNo: string,
  ref: string,
): Promise<void> {
  if (redisPaused()) return;
  try {
    await redis.eval(RELEASE_LUA, 1, holdKey(tenantId, cardNo), ref);
  } catch {
    pauseRedis();
    /* hold expires on its own within 20 s */
  }
}
