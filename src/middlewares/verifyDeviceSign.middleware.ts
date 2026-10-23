// import { Request, Response, NextFunction } from "express";
// import Device from "../db/models/device";
// import UnlistedDevice from "../db/models/unlistedDevice";
// import { verifyRequestSign } from "../utils/helpers/sign.helper";
// import { normalizeKeys } from "../utils/helpers/normalizeKey.helper";
// import { BadRequestError, UnauthorizedError } from "../utils/errors/app.error";
// import redis from "../config/redis";

// // Vendor doc §3.2 (DEV_INFO response): "DBPInterval":60 - readers
// // poll every dbp_interval seconds (default 60, per-device
// // configurable). 120s comfortably covers that with margin, so a
// // device's own next poll almost always lands on a cache HIT instead
// // of the cache having already expired. Real-time correctness for
// // admin changes comes from the EXPLICIT redis.del() calls below and
// // in device.service.ts, not from this TTL - this is a safety-net
// // ceiling for the rare case an invalidation is missed, not the
// // primary freshness mechanism.
// const DEVICE_CACHE_TTL_SECONDS = 120;

// function deviceCacheKey(deviceId: string) {
//   return `reader:device:${deviceId}`;
// }

// // Redis-cached device lookup. This exact query ran on EVERY single
// // reader-gateway event from every device (GET_BPARAM, DEV_INFO,
// // CARD_SWIPE, CONFIRM_PLAY, WIN_TICKETS, SAVE_TICKET, getDeviceTheme)
// // - the single hottest MySQL read in the whole reader-gateway path.
// //
// // Cached as PLAIN JSON (device.toJSON()), then reconstructed via
// // Device.build(..., { isNewRecord: false }) on a cache hit - this is
// // NOT optional. readerGateway.service.ts's getDeviceTheme() calls
// // device.update(...) directly on whatever object this middleware
// // attaches to req.readerDevice - a plain parsed-JSON object has no
// // .update() method and would crash on that path. build() with
// // isNewRecord:false returns a genuine Sequelize instance (so
// // .update()/.save() work and correctly UPDATE the existing row
// // rather than attempting an INSERT) without a second DB round-trip.
// async function loadDevice(deviceId: string): Promise<Device | null> {
//   const cacheKey = deviceCacheKey(deviceId);

//   try {
//     const cached = await redis.get(cacheKey);
//     if (cached) {
//       return Device.build(JSON.parse(cached), { isNewRecord: false });
//     }
//   } catch {
//     // Redis unreachable - fall through to a normal DB read below.
//     // A cache failure must never become a reader-gateway failure.
//   }

//   const device = await Device.findOne({ where: { deviceId } });
//   if (!device) return null;

//   try {
//     await redis.set(
//       cacheKey,
//       JSON.stringify(device.toJSON()),
//       "EX",
//       DEVICE_CACHE_TTL_SECONDS,
//     );
//   } catch {
//     // Cache write failed - not fatal, this request still succeeds
//     // with the freshly-queried device, just isn't cached for the
//     // next one.
//   }

//   return device;
// }

// export async function verifyDeviceSign(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const { package: rawPkg, timestamp, sign } = req.body ?? {};

//   if (!rawPkg || !sign || !timestamp) {
//     return next(new BadRequestError("Missing package, timestamp, or sign"));
//   }

//   // normalizeKeys is for OUR reading convenience only (deviceId lookups,
//   // etc.) - it must NOT be what gets signature-verified. If the device's
//   // real firmware sends a key with stray whitespace (still unconfirmed -
//   // see the earlier note about " machineNo "), it almost certainly signed
//   // using its own raw, untrimmed payload. Verifying against the trimmed
//   // version would silently fail every legitimate request in that case.
//   const pkg = normalizeKeys(rawPkg);
//   const deviceId = pkg.deviceId;
//   if (!deviceId) return next(new BadRequestError("Missing deviceId"));

//   const device = await loadDevice(deviceId);

//   if (!device) {
//     // mac_address is unlisted_devices' NOT NULL primary key. Only
//     // DEV_INFO's package includes macAddress - every other event
//     // (CARD_SWIPE, CONFIRM_PLAY, GET_BPARAM, WIN_TICKETS, SAVE_TICKET)
//     // only sends deviceId. Upserting unconditionally here would try to
//     // insert a NULL primary key on any of those, which MySQL rejects.
//     if (pkg.macAddress) {
//       await UnlistedDevice.upsert({
//         macAddress: pkg.macAddress,
//         deviceId,
//         lastSeen: new Date(),
//       } as any);
//     }

//     return res.json({ return_code: 1, return_msg: "Device not registered" });
//   }

//   if (!device.secretKey) {
//     return next(new UnauthorizedError("Device has no APIKEY configured"));
//   }

//   // Verify against rawPkg (as actually received), NOT the normalized pkg -
//   // see comment above.
//   if (!verifyRequestSign(rawPkg, timestamp, device.secretKey, sign)) {
//     console.warn(`[ReaderGateway] sign mismatch for device ${deviceId}`);
//     return next(new UnauthorizedError("Invalid sign"));
//   }

//   (req as any).readerDevice = device;
//   (req as any).readerPackage = pkg; // downstream code still gets the clean, trimmed version
//   next();
// }

// import { Request, Response, NextFunction } from "express";
// import Device from "../db/models/device";
// import UnlistedDevice from "../db/models/unlistedDevice";
// import { verifyRequestSign } from "../utils/helpers/sign.helper";
// import { normalizeKeys } from "../utils/helpers/normalizeKey.helper";
// import { BadRequestError, UnauthorizedError } from "../utils/errors/app.error";

// export async function verifyDeviceSign(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const { package: rawPkg, timestamp, sign } = req.body ?? {};

//   if (!rawPkg || !sign || !timestamp) {
//     return next(new BadRequestError("Missing package, timestamp, or sign"));
//   }

//   // normalizeKeys is for OUR reading convenience only (deviceId lookups,
//   // etc.) - it must NOT be what gets signature-verified. If the device's
//   // real firmware sends a key with stray whitespace (still unconfirmed -
//   // see the earlier note about " machineNo "), it almost certainly signed
//   // using its own raw, untrimmed payload. Verifying against the trimmed
//   // version would silently fail every legitimate request in that case.
//   const pkg = normalizeKeys(rawPkg);
//   const deviceId = pkg.deviceId;
//   if (!deviceId) return next(new BadRequestError("Missing deviceId"));

//   const device = await Device.findOne({ where: { deviceId } });

//   if (!device) {
//     // mac_address is unlisted_devices' NOT NULL primary key. Only
//     // DEV_INFO's package includes macAddress - every other event
//     // (CARD_SWIPE, CONFIRM_PLAY, GET_BPARAM, WIN_TICKETS, SAVE_TICKET)
//     // only sends deviceId. Upserting unconditionally here would try to
//     // insert a NULL primary key on any of those, which MySQL rejects.
//     if (pkg.macAddress) {
//       await UnlistedDevice.upsert({
//         macAddress: pkg.macAddress,
//         deviceId,
//         lastSeen: new Date(),
//       } as any);
//     }

//     return res.json({ return_code: 1, return_msg: "Device not registered" });
//   }

//   if (!device.secretKey) {
//     return next(new UnauthorizedError("Device has no APIKEY configured"));
//   }

//   // Verify against rawPkg (as actually received), NOT the normalized pkg -
//   // see comment above.
//   if (!verifyRequestSign(rawPkg, timestamp, device.secretKey, sign)) {
//     console.warn(`[ReaderGateway] sign mismatch for device ${deviceId}`);
//     return next(new UnauthorizedError("Invalid sign"));
//   }

//   (req as any).readerDevice = device;
//   (req as any).readerPackage = pkg; // downstream code still gets the clean, trimmed version
//   next();
// }

import { Request, Response, NextFunction } from "express";
import Device from "../db/models/device";
import UnlistedDevice from "../db/models/unlistedDevice";
import { verifyRequestSign } from "../utils/helpers/sign.helper";
import { normalizeKeys } from "../utils/helpers/normalizeKey.helper";
import { BadRequestError, UnauthorizedError } from "../utils/errors/app.error";
import redis from "../config/redis";
import { markReaderSeen } from "../utils/readerPresence.util";

// Vendor doc §3.2 (DEV_INFO response): "DBPInterval":60 - readers
// poll every dbp_interval seconds (default 60, per-device
// configurable). 120s comfortably covers that with margin, so a
// device's own next poll almost always lands on a cache HIT instead
// of the cache having already expired. Real-time correctness for
// admin changes comes from the EXPLICIT redis.del() calls below and
// in device.service.ts, not from this TTL - this is a safety-net
// ceiling for the rare case an invalidation is missed, not the
// primary freshness mechanism.
const DEVICE_CACHE_TTL_SECONDS = 120;

function deviceCacheKey(deviceId: string) {
  return `reader:device:${deviceId}`;
}

// Redis-cached device lookup. This exact query ran on EVERY single
// reader-gateway event from every device (GET_BPARAM, DEV_INFO,
// CARD_SWIPE, CONFIRM_PLAY, WIN_TICKETS, SAVE_TICKET, getDeviceTheme)
// - the single hottest MySQL read in the whole reader-gateway path.
//
// Cached as PLAIN JSON (device.toJSON()), then reconstructed via
// Device.build(..., { isNewRecord: false }) on a cache hit - this is
// NOT optional. readerGateway.service.ts's getDeviceTheme() calls
// device.update(...) directly on whatever object this middleware
// attaches to req.readerDevice - a plain parsed-JSON object has no
// .update() method and would crash on that path. build() with
// isNewRecord:false returns a genuine Sequelize instance (so
// .update()/.save() work and correctly UPDATE the existing row
// rather than attempting an INSERT) without a second DB round-trip.
async function loadDevice(deviceId: string): Promise<Device | null> {
  const cacheKey = deviceCacheKey(deviceId);

  try {
    const cached = await redis.get(cacheKey);
    if (cached) {
      return Device.build(JSON.parse(cached), { isNewRecord: false });
    }
  } catch {
    // Redis unreachable - fall through to a normal DB read below.
    // A cache failure must never become a reader-gateway failure.
  }

  const device = await Device.findOne({ where: { deviceId } });
  if (!device) return null;

  try {
    await redis.set(
      cacheKey,
      JSON.stringify(device.toJSON()),
      "EX",
      DEVICE_CACHE_TTL_SECONDS,
    );
  } catch {
    // Cache write failed - not fatal, this request still succeeds
    // with the freshly-queried device, just isn't cached for the
    // next one.
  }

  return device;
}

export async function verifyDeviceSign(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const { package: rawPkg, timestamp, sign } = req.body ?? {};

  if (!rawPkg || !sign || !timestamp) {
    return next(new BadRequestError("Missing package, timestamp, or sign"));
  }

  // normalizeKeys is for OUR reading convenience only (deviceId lookups,
  // etc.) - it must NOT be what gets signature-verified. If the device's
  // real firmware sends a key with stray whitespace (still unconfirmed -
  // see the earlier note about " machineNo "), it almost certainly signed
  // using its own raw, untrimmed payload. Verifying against the trimmed
  // version would silently fail every legitimate request in that case.
  const pkg = normalizeKeys(rawPkg);
  const deviceId = pkg.deviceId;
  if (!deviceId) return next(new BadRequestError("Missing deviceId"));

  const device = await loadDevice(deviceId);

  if (!device) {
    // mac_address is unlisted_devices' NOT NULL primary key. Only
    // DEV_INFO's package includes macAddress - every other event
    // (CARD_SWIPE, CONFIRM_PLAY, GET_BPARAM, WIN_TICKETS, SAVE_TICKET)
    // only sends deviceId. Upserting unconditionally here would try to
    // insert a NULL primary key on any of those, which MySQL rejects.
    if (pkg.macAddress) {
      await UnlistedDevice.upsert({
        macAddress: pkg.macAddress,
        deviceId,
        lastSeen: new Date(),
      } as any);
    }

    return res.json({ return_code: 1, return_msg: "Device not registered" });
  }

  if (!device.secretKey) {
    return next(new UnauthorizedError("Device has no APIKEY configured"));
  }

  // Verify against rawPkg (as actually received), NOT the normalized pkg -
  // see comment above.
  if (!verifyRequestSign(rawPkg, timestamp, device.secretKey, sign)) {
    console.warn(`[ReaderGateway] sign mismatch for device ${deviceId}`);
    return next(new UnauthorizedError("Invalid sign"));
  }

  // Live "online" indicator for the admin Devices screen (Redis only,
  // fire-and-forget - cannot slow down or fail a reader request).
  markReaderSeen(device.deviceId);
  (req as any).readerDevice = device;
  (req as any).readerPackage = pkg; // downstream code still gets the clean, trimmed version
  next();
}
