// // // src/middlewares/verifyDeviceSign.middleware.ts
// // import { Request, Response, NextFunction } from "express";
// // import Device from "../db/models/device";
// // import UnlistedDevice from "../db/models/unlistedDevice";
// // import { verifyRequestSign } from "../utils/sign.util";
// // import { normalizeKeys } from "../utils/normalizeKeys.util";
// // import { BadRequestError, UnauthorizedError } from "../utils/errors/app.error";

// // export async function verifyDeviceSign(req: Request, res: Response, next: NextFunction) {
// //   const { package: rawPkg, timestamp, sign } = req.body ?? {};

// //   if (!rawPkg || !sign || !timestamp) {
// //     return next(new BadRequestError("Missing package, timestamp, or sign"));
// //   }

// //   const pkg = normalizeKeys(rawPkg);
// //   const deviceId = pkg.deviceId;
// //   if (!deviceId) return next(new BadRequestError("Missing deviceId"));

// //   const device = await Device.findOne({ where: { deviceId } });

// //   if (!device) {
// //     await UnlistedDevice.upsert({
// //       deviceId,
// //       macAddress: pkg.macAddress ?? null,
// //       lastSeen: new Date(),
// //     } as any);
// //     return res.json({ return_code: 1, return_msg: "Device not registered" });
// //   }

// //   if (!device.secretKey) {
// //     return next(new UnauthorizedError("Device has no APIKEY configured"));
// //   }

// //   if (!verifyRequestSign(pkg, timestamp, device.secretKey, sign)) {
// //     console.warn(`[ReaderGateway] sign mismatch for device ${deviceId}`);
// //     return next(new UnauthorizedError("Invalid sign"));
// //   }

// //   (req as any).readerDevice = device;
// //   (req as any).readerPackage = pkg;
// //   next();
// // }
// // src/middlewares/verifyDeviceSign.middleware.ts
// import { Request, Response, NextFunction } from "express";
// import Device from "../db/models/device";
// import UnlistedDevice from "../db/models/unlistedDevice";
// import { verifyRequestSign } from "../utils/helpers/sign.helper";
// import { normalizeKeys } from "../utils/helpers/normalizeKey.helper";
// import { BadRequestError, UnauthorizedError } from "../utils/errors/app.error";

// export async function verifyDeviceSign(req: Request, res: Response, next: NextFunction) {
//   const { package: rawPkg, timestamp, sign } = req.body ?? {};

//   if (!rawPkg || !sign || !timestamp) {
//     return next(new BadRequestError("Missing package, timestamp, or sign"));
//   }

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
//     // We can only park a row when we actually have a mac address to key it on.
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

//   if (!verifyRequestSign(pkg, timestamp, device.secretKey, sign)) {
//     console.warn(`[ReaderGateway] sign mismatch for device ${deviceId}`);
//     return next(new UnauthorizedError("Invalid sign"));
//   }

//   (req as any).readerDevice = device;
//   (req as any).readerPackage = pkg;
//   next();
// }

// src/middlewares/verifyDeviceSign.middleware.ts
import { Request, Response, NextFunction } from "express";
import Device from "../db/models/device";
import UnlistedDevice from "../db/models/unlistedDevice";
import { verifyRequestSign } from "../utils/helpers/sign.helper";
import { normalizeKeys } from "../utils/helpers/normalizeKey.helper";
import { BadRequestError, UnauthorizedError } from "../utils/errors/app.error";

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

  const device = await Device.findOne({ where: { deviceId } });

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

  (req as any).readerDevice = device;
  (req as any).readerPackage = pkg; // downstream code still gets the clean, trimmed version
  next();
}
