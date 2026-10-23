// utils/readerPresence.util.ts
//
// "Is this reader alive right now?" - kept in Redis only (no DB writes, no
// migration). Every correctly signed reader request stamps a timestamp; the
// admin device list reads those stamps so a store manager can see, live,
// which readers are online and when each one last restarted.
//
// Everything here is best-effort: if Redis is down the readers keep working
// exactly as before and the UI simply shows "not seen yet".
import redis from "../config/redis";

const KEEP_SECONDS = 24 * 60 * 60; // forget a reader after a day of silence

const seenKey = (deviceId: string) => `reader:seen:${deviceId}`;
const rebootedKey = (deviceId: string) => `reader:rebooted:${deviceId}`;

// Fire-and-forget on purpose: never slow down or fail a reader request.
export function markReaderSeen(deviceId: string | null | undefined) {
  if (!deviceId) return;
  redis
    .set(seenKey(deviceId), String(Date.now()), "EX", KEEP_SECONDS)
    .catch(() => {});
}

export function markReaderRebooted(deviceId: string | null | undefined) {
  if (!deviceId) return;
  redis
    .set(rebootedKey(deviceId), String(Date.now()), "EX", KEEP_SECONDS)
    .catch(() => {});
}

export interface ReaderPresence {
  lastSeenAt: string | null;
  secondsSinceSeen: number | null;
  lastRebootedAt: string | null;
}

const EMPTY: ReaderPresence = {
  lastSeenAt: null,
  secondsSinceSeen: null,
  lastRebootedAt: null,
};

// One round-trip for the whole list. Returns a map deviceId -> presence.
export async function getReaderPresence(
  deviceIds: Array<string | null | undefined>,
): Promise<Map<string, ReaderPresence>> {
  const ids = deviceIds.filter((x): x is string => !!x);
  const out = new Map<string, ReaderPresence>();
  if (ids.length === 0) return out;
  try {
    const keys = [...ids.map(seenKey), ...ids.map(rebootedKey)];
    const values = await redis.mget(keys);
    const now = Date.now();
    ids.forEach((id, i) => {
      const seen = Number(values[i]);
      const rebooted = Number(values[ids.length + i]);
      out.set(id, {
        lastSeenAt: seen ? new Date(seen).toISOString() : null,
        secondsSinceSeen: seen
          ? Math.max(0, Math.round((now - seen) / 1000))
          : null,
        lastRebootedAt: rebooted ? new Date(rebooted).toISOString() : null,
      });
    });
  } catch {
    // Redis unavailable -> everyone shows as "not seen yet".
  }
  return out;
}

export function emptyPresence(): ReaderPresence {
  return { ...EMPTY };
}

// A reader polls GET_BPARAM every dbpInterval seconds (default 60). Allow
// two and a half missed polls (minimum 150s) before calling it offline.
export function onlineWithinSeconds(dbpInterval: number | null | undefined) {
  const base = Number(dbpInterval) > 0 ? Number(dbpInterval) : 60;
  return Math.max(150, Math.round(base * 2.5));
}
