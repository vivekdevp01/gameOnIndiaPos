// src/utils/counterLimiter.ts
//
// Small rate limiter + one-time-nonce store for the counter features.
// Uses Redis (already part of the app) so every server instance shares the
// same counters; if Redis is unreachable it quietly falls back to this
// instance's memory, so a Redis hiccup can never lock stores out.
import redis from "../config/redis";

interface MemEntry {
  count: number;
  expiresAt: number;
}
const mem = new Map<string, MemEntry>();
const MEM_MAX = 20000;

function memSweep(now: number) {
  if (mem.size < MEM_MAX) return;
  for (const [k, v] of mem) if (v.expiresAt <= now) mem.delete(k);
  if (mem.size >= MEM_MAX) mem.clear();
}

export interface HitResult {
  ok: boolean;
  count: number;
  retryAfterSec: number;
}

// Counts one attempt on `key` inside a fixed window. ok=false once the count
// goes above `max`.
export async function hit(
  key: string,
  max: number,
  windowSec: number,
): Promise<HitResult> {
  const k = `ctr:rl:${key}`;
  try {
    const count = await redis.incr(k);
    if (count === 1) await redis.expire(k, windowSec);
    let ttl = windowSec;
    if (count > max) {
      const t = await redis.ttl(k);
      if (t > 0) ttl = t;
      else await redis.expire(k, windowSec);
    }
    return { ok: count <= max, count, retryAfterSec: count > max ? ttl : 0 };
  } catch {
    const now = Date.now();
    memSweep(now);
    let e = mem.get(k);
    if (!e || e.expiresAt <= now) {
      e = { count: 0, expiresAt: now + windowSec * 1000 };
    }
    e.count += 1;
    mem.set(k, e);
    return {
      ok: e.count <= max,
      count: e.count,
      retryAfterSec:
        e.count > max ? Math.max(1, Math.ceil((e.expiresAt - now) / 1000)) : 0,
    };
  }
}

export async function reset(key: string): Promise<void> {
  const k = `ctr:rl:${key}`;
  mem.delete(k);
  try {
    await redis.del(k);
  } catch {
    /* ignore */
  }
}

// True the FIRST time `nonce` is seen for `scope` inside `ttlSec`; false on a
// replay.
export async function firstUse(
  scope: string,
  nonce: string,
  ttlSec: number,
): Promise<boolean> {
  const k = `ctr:nonce:${scope}:${nonce}`;
  try {
    const r = await redis.set(k, "1", "EX", ttlSec, "NX");
    return r === "OK";
  } catch {
    const now = Date.now();
    memSweep(now);
    const e = mem.get(k);
    if (e && e.expiresAt > now) return false;
    mem.set(k, { count: 1, expiresAt: now + ttlSec * 1000 });
    return true;
  }
}

// test helper
export function _clearMemory() {
  mem.clear();
}
