// // utils/readerPresence.util.ts
// //
// // "Is this reader alive right now?" - kept in Redis only (no DB writes, no
// // migration). Every correctly signed reader request stamps a timestamp; the
// // admin device list reads those stamps so a store manager can see, live,
// // which readers are online and when each one last restarted.
// //
// // Everything here is best-effort: if Redis is down the readers keep working
// // exactly as before and the UI simply shows "not seen yet".
// import redis from "../config/redis";

// const KEEP_SECONDS = 24 * 60 * 60; // forget a reader after a day of silence

// const seenKey = (deviceId: string) => `reader:seen:${deviceId}`;
// const rebootedKey = (deviceId: string) => `reader:rebooted:${deviceId}`;

// // Fire-and-forget on purpose: never slow down or fail a reader request.
// export function markReaderSeen(deviceId: string | null | undefined) {
//   if (!deviceId) return;
//   redis
//     .set(seenKey(deviceId), String(Date.now()), "EX", KEEP_SECONDS)
//     .catch(() => {});
// }

// export function markReaderRebooted(deviceId: string | null | undefined) {
//   if (!deviceId) return;
//   redis
//     .set(rebootedKey(deviceId), String(Date.now()), "EX", KEEP_SECONDS)
//     .catch(() => {});
// }

// export interface ReaderPresence {
//   lastSeenAt: string | null;
//   secondsSinceSeen: number | null;
//   lastRebootedAt: string | null;
// }

// const EMPTY: ReaderPresence = {
//   lastSeenAt: null,
//   secondsSinceSeen: null,
//   lastRebootedAt: null,
// };

// // One round-trip for the whole list. Returns a map deviceId -> presence.
// export async function getReaderPresence(
//   deviceIds: Array<string | null | undefined>,
// ): Promise<Map<string, ReaderPresence>> {
//   const ids = deviceIds.filter((x): x is string => !!x);
//   const out = new Map<string, ReaderPresence>();
//   if (ids.length === 0) return out;
//   try {
//     const keys = [...ids.map(seenKey), ...ids.map(rebootedKey)];
//     const values = await redis.mget(keys);
//     const now = Date.now();
//     ids.forEach((id, i) => {
//       const seen = Number(values[i]);
//       const rebooted = Number(values[ids.length + i]);
//       out.set(id, {
//         lastSeenAt: seen ? new Date(seen).toISOString() : null,
//         secondsSinceSeen: seen
//           ? Math.max(0, Math.round((now - seen) / 1000))
//           : null,
//         lastRebootedAt: rebooted ? new Date(rebooted).toISOString() : null,
//       });
//     });
//   } catch {
//     // Redis unavailable -> everyone shows as "not seen yet".
//   }
//   return out;
// }

// export function emptyPresence(): ReaderPresence {
//   return { ...EMPTY };
// }

// // A reader polls GET_BPARAM every dbpInterval seconds (default 60). Allow
// // two and a half missed polls (minimum 150s) before calling it offline.
// export function onlineWithinSeconds(dbpInterval: number | null | undefined) {
//   const base = Number(dbpInterval) > 0 ? Number(dbpInterval) : 60;
//   return Math.max(150, Math.round(base * 2.5));
// }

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
const wifiKey = (deviceId: string) => `reader:wifi:${deviceId}`;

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

// NEW (vendor doc V26) - GET_BPARAM now carries "wifiRssi" (dBm, a negative
// whole number; closer to 0 = stronger). It is kept in Redis next to the
// "last seen" stamp: it is live status, not business data, so no database
// column / migration and no database write every minute per reader.
export type WifiSignal = "strong" | "good" | "fair" | "weak";

// Vendor guide: -30..-50 strong, -60..-70 good, -80 and below weak.
// The gaps between those bands are filled in so every value maps to a level.
export function wifiSignalLevel(
  rssi: number | null | undefined,
): WifiSignal | null {
  if (typeof rssi !== "number" || !Number.isFinite(rssi)) return null;
  if (rssi >= -50) return "strong";
  if (rssi >= -70) return "good";
  if (rssi > -80) return "fair";
  return "weak";
}

// The reader sends a plain number; anything that is not a sane dBm is ignored
// (never an error - a bad value must not upset the reader's home screen).
export function parseWifiRssi(raw: unknown): number | null {
  if (raw === null || raw === undefined || raw === "") return null;
  const n = typeof raw === "number" ? raw : Number(raw);
  if (!Number.isFinite(n) || !Number.isInteger(n)) return null;
  if (n > -1 || n < -127) return null;
  return n;
}

export function markReaderWifi(
  deviceId: string | null | undefined,
  rssi: number | null,
) {
  if (!deviceId || rssi === null) return;
  redis
    .set(wifiKey(deviceId), `${rssi}|${Date.now()}`, "EX", KEEP_SECONDS)
    .catch(() => {});
}

export interface ReaderPresence {
  lastSeenAt: string | null;
  secondsSinceSeen: number | null;
  lastRebootedAt: string | null;
  wifiRssi: number | null;
  wifiSignal: WifiSignal | null;
  wifiReportedAt: string | null;
}

const EMPTY: ReaderPresence = {
  lastSeenAt: null,
  secondsSinceSeen: null,
  lastRebootedAt: null,
  wifiRssi: null,
  wifiSignal: null,
  wifiReportedAt: null,
};

// One round-trip for the whole list. Returns a map deviceId -> presence.
export async function getReaderPresence(
  deviceIds: Array<string | null | undefined>,
): Promise<Map<string, ReaderPresence>> {
  const ids = deviceIds.filter((x): x is string => !!x);
  const out = new Map<string, ReaderPresence>();
  if (ids.length === 0) return out;
  try {
    const keys = [
      ...ids.map(seenKey),
      ...ids.map(rebootedKey),
      ...ids.map(wifiKey),
    ];
    const values = await redis.mget(keys);
    const now = Date.now();
    ids.forEach((id, i) => {
      const seen = Number(values[i]);
      const rebooted = Number(values[ids.length + i]);
      // "<rssi>|<epoch ms>" - a malformed value just means "no reading"
      const [rssiRaw, wifiAtRaw] = String(
        values[ids.length * 2 + i] ?? "",
      ).split("|");
      const wifiRssi = parseWifiRssi(rssiRaw);
      const wifiAt = Number(wifiAtRaw);
      out.set(id, {
        lastSeenAt: seen ? new Date(seen).toISOString() : null,
        secondsSinceSeen: seen
          ? Math.max(0, Math.round((now - seen) / 1000))
          : null,
        lastRebootedAt: rebooted ? new Date(rebooted).toISOString() : null,
        wifiRssi,
        wifiSignal: wifiSignalLevel(wifiRssi),
        wifiReportedAt:
          wifiRssi !== null && wifiAt ? new Date(wifiAt).toISOString() : null,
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
