// // // src/routes/v1/readerGateway.route.ts
// // import express, { RequestHandler } from "express";
// // import {
// //   getTimeHandler,
// //   devInfoHandler,
// //   getBusinessParamsHandler,
// //   cardSwipeHandler,
// //   confirmPlayHandler,
// //   winTicketsHandler,
// //   saveTicketHandler,
// //   getDeviceThemeHandler,
// //   downloadImgHandler,
// //   getUpdateFileHandler,
// // } from "../../controllers/readerGateway.controller";
// // import { verifyDeviceSign } from "../../middlewares/verifyDeviceSign.middleware";
// // import { noTransform } from "../../middlewares/noTransform.middleware";

// // const readerGatewayRouter = express.Router();

// // readerGatewayRouter.use(noTransform);
// // /**
// //  * @openapi
// //  * /reader-gateway:
// //  *   get:
// //  *     summary: Single entry point for the card reader hardware (vendor protocol V22)
// //  *     description: |
// //  *       Dispatches by the eventName query param, matching the vendor's URL
// //  *       scheme exactly (SERVER_HOST?eventName=...). This is NOT a staff-facing
// //  *       endpoint - authentication is per-device via the signed "package"
// //  *       payload (see verifyDeviceSign), not a JWT bearer token.
// //  *
// //  *       GET_TIME, DownloadImg, and getUpdateFile bypass signature
// //  *       verification entirely - GET_TIME per the doc's own §1.2 exemption,
// //  *       and DownloadImg/getUpdateFile because the vendor doc's own examples
// //  *       show a literal sign=1 placeholder (no real signature is computed for
// //  *       these two file-download events). Every other event requires a valid
// //  *       sign, computed per doc §1.2 (SHA1 of sorted key=value pairs + APIKEY).
// //  *     tags: [ReaderGateway]
// //  *     parameters:
// //  *       - in: query
// //  *         name: eventName
// //  *         required: true
// //  *         schema:
// //  *           type: string
// //  *           enum: [GET_TIME, DEV_INFO, GET_BPARAM, CARD_SWIPE, CONFIRM_PLAY, WIN_TICKETS, SAVE_TICKET, getDeviceTheme, DownloadImg, getUpdateFile]
// //  *         example: CARD_SWIPE
// //  *     requestBody:
// //  *       required: false
// //  *       description: Required for every event except GET_TIME, DownloadImg, getUpdateFile
// //  *       content:
// //  *         application/json:
// //  *           examples:
// //  *             CARD_SWIPE:
// //  *               summary: Card tap - authorization check only, no deduction yet
// //  *               value:
// //  *                 package:
// //  *                   deviceId: ABCDEF
// //  *                   cardNo: "1234567890"
// //  *                   requestId: 1
// //  *                   requestTime: "2026-08-11 15:06:05"
// //  *                 timestamp: 1755000000
// //  *                 sign: c66c95cd8dc0ce43cc92916b202d576d792324aa
// //  *             CONFIRM_PLAY:
// //  *               summary: Commits the deduction after CARD_SWIPE returned scTmpId=2
// //  *               value:
// //  *                 package:
// //  *                   deviceId: ABCDEF
// //  *                   cardNo: "1234567890"
// //  *                   requestId: 1
// //  *                   requestTime: "2026-08-11 15:06:05"
// //  *                   gameStatus: "0"
// //  *                 timestamp: 1755000000
// //  *                 sign: c66c95cd8dc0ce43cc92916b202d576d792324aa
// //  *             WIN_TICKETS:
// //  *               summary: Reader reports a ticket payout to credit
// //  *               value:
// //  *                 package:
// //  *                   deviceId: ABCDEF
// //  *                   cardNo: ""
// //  *                   requestId: 5
// //  *                   requestTime: "2026-08-11 15:06:05"
// //  *                   ticketsWon: 25
// //  *                   ticketType: 1
// //  *                 timestamp: 1755000000
// //  *                 sign: c66c95cd8dc0ce43cc92916b202d576d792324aa
// //  *             SAVE_TICKET:
// //  *               summary: Ticket-deposit machine crediting counted tickets
// //  *               value:
// //  *                 package:
// //  *                   deviceId: 8F12ABCD
// //  *                   value: 120
// //  *                   cardNo: "0690538684"
// //  *                   comment: ""
// //  *                 timestamp: 1755000000
// //  *                 sign: c66c95cd8dc0ce43cc92916b202d576d792324aa
// //  *             DEV_INFO:
// //  *               summary: Reader reporting itself on boot
// //  *               value:
// //  *                 package:
// //  *                   deviceId: ABCDEF
// //  *                   macAddress: "02-05-EF-51-18-74"
// //  *                   deviceType: T10P
// //  *                   softVersion: "1.002"
// //  *                   machineNo: "50"
// //  *                 timestamp: 1755000000
// //  *                 sign: c66c95cd8dc0ce43cc92916b202d576d792324aa
// //  *             GET_BPARAM:
// //  *               summary: Polled by the reader on its DBPInterval to refresh the idle screen
// //  *               value:
// //  *                 package:
// //  *                   deviceId: ABCDEF
// //  *                   machineNo: "50"
// //  *                 timestamp: 1755000000
// //  *                 sign: c66c95cd8dc0ce43cc92916b202d576d792324aa
// //  *             getDeviceTheme:
// //  *               summary: Reader checks whether its theme/firmware needs updating
// //  *               value:
// //  *                 package:
// //  *                   deviceId: ABCDEF
// //  *                   ModuleVer: "1024"
// //  *                   ReaderVer: "1005"
// //  *                 timestamp: 1755000000
// //  *                 sign: c66c95cd8dc0ce43cc92916b202d576d792324aa
// //  *     responses:
// //  *       200:
// //  *         description: Vendor envelope response - shape varies by eventName, see examples
// //  *         content:
// //  *           application/json:
// //  *             examples:
// //  *               GET_TIME:
// //  *                 summary: No sign on this one response, per the doc
// //  *                 value:
// //  *                   return_code: 0
// //  *                   return_msg: ""
// //  *                   result:
// //  *                     time: "2026-08-11 15:06:05"
// //  *                   timestamp: 1755000000
// //  *               CARD_SWIPE_authorised:
// //  *                 value:
// //  *                   return_code: 0
// //  *                   return_msg: ""
// //  *                   result:
// //  *                     deviceId: ABCDEF
// //  *                     requestId: 1
// //  *                     cardNo: "1234567890"
// //  *                     name: Priya Sharma
// //  *                     authorisedToPlay: 1
// //  *                     scTmpId: "2"
// //  *                     scTmpTxtId20: Have fun
// //  *                     scTmpTxtId21: Playing
// //  *                     scTmpTxtId22: "Card Balance: 753.00€"
// //  *                     ledLightColor: "0,255,0"
// //  *                     displayTime: 3
// //  *                   timestamp: 1755000000
// //  *                   sign: c66c95cd8dc0ce43cc92916b202d576d792324aa
// //  *               CARD_SWIPE_insufficient:
// //  *                 value:
// //  *                   return_code: 0
// //  *                   return_msg: ""
// //  *                   result:
// //  *                     deviceId: ABCDEF
// //  *                     requestId: 1
// //  *                     cardNo: "1234567890"
// //  *                     name: Priya Sharma
// //  *                     authorisedToPlay: 0
// //  *                     scTmpId: "3"
// //  *                     scTmpTxtId30: INSUFFICIENT
// //  *                     scTmpTxtId31: FUNDS
// //  *                     scTmpTxtId32: "0.65€"
// //  *                     ledLightColor: "0,255,0"
// //  *                     displayTime: 5
// //  *                   timestamp: 1755000000
// //  *                   sign: c66c95cd8dc0ce43cc92916b202d576d792324aa
// //  *               device_not_registered:
// //  *                 summary: Unknown deviceId - also parks it in the unlisted pool
// //  *                 value:
// //  *                   return_code: 1
// //  *                   return_msg: Device not registered
// //  *               getDeviceTheme_response:
// //  *                 value:
// //  *                   return_code: 0
// //  *                   return_msg: ""
// //  *                   result:
// //  *                     soundTicket: 1
// //  *                     soundCoin: 1
// //  *                     idleAdState: 0
// //  *                     idleAdInterval: 3
// //  *                     shopLogo: 3f6b2a10-1111-4444-8888-logo.png
// //  *                     back:
// //  *                       backImg: 3f6b2a10-1111-4444-8888-bg.png
// //  *                       frontColor: "#FFFFFF"
// //  *                     imageList:
// //  *                       - path: 3f6b2a10-1111-4444-8888-ad1.jpg
// //  *                   timestamp: 1755000000
// //  *                   sign: c66c95cd8dc0ce43cc92916b202d576d792324aa
// //  *       401:
// //  *         description: Missing/invalid sign, or device has no APIKEY configured
// //  *       400:
// //  *         description: Missing package/timestamp/sign, or unrecognized eventName
// //  *       404:
// //  *         description: (DownloadImg / getUpdateFile) File not found
// //  */
// // const dispatchReaderEvent: RequestHandler = async (req, res, next) => {
// //   // GET_TIME - no package/sign at all, bypasses verification entirely.
// //   if (req.query.eventName === "GET_TIME") {
// //     await getTimeHandler(req, res, next);
// //     return;
// //   }

// //   // DownloadImg / getUpdateFile - the vendor doc's own examples show
// //   // "sign=1" as a literal placeholder, meaning no real signature is
// //   // computed for either of these two file-download events. They also
// //   // respond with raw bytes, not the signed JSON envelope, so there's
// //   // no device.secretKey to sign against in the first place even if we
// //   // wanted to verify one. Checked here, BEFORE verifyDeviceSign runs,
// //   // so a real (unsigned) request from the reader never gets rejected.
// //   if (req.query.eventName === "DownloadImg") {
// //     await downloadImgHandler(req, res, next);
// //     return;
// //   }
// //   if (req.query.eventName === "getUpdateFile") {
// //     await getUpdateFileHandler(req, res, next);
// //     return;
// //   }

// //   verifyDeviceSign(req, res, (err?: unknown) => {
// //     if (err) {
// //       next(err);
// //       return;
// //     }

// //     switch (req.query.eventName) {
// //       case "DEV_INFO":
// //         devInfoHandler(req, res, next);
// //         return;
// //       case "GET_BPARAM":
// //         getBusinessParamsHandler(req, res, next);
// //         return;
// //       case "CARD_SWIPE":
// //         cardSwipeHandler(req, res, next);
// //         return;
// //       case "CONFIRM_PLAY":
// //         confirmPlayHandler(req, res, next);
// //         return;
// //       case "WIN_TICKETS":
// //         winTicketsHandler(req, res, next);
// //         return;
// //       case "SAVE_TICKET":
// //         saveTicketHandler(req, res, next);
// //         return;
// //       case "getDeviceTheme":
// //         getDeviceThemeHandler(req, res, next);
// //         return;
// //       default:
// //         res
// //           .status(400)
// //           .json({ return_code: 1, return_msg: "Unknown eventName" });
// //         return;
// //     }
// //   }).catch(next);
// // };

// // readerGatewayRouter.all("/", dispatchReaderEvent);

// // // The vendor's own simulator tool ("T10-simulation") does NOT use
// // // ?eventName=X for these four events - it POSTs to a literal
// // // lowercase path instead. These run through the exact same
// // // verifyDeviceSign + handler logic as the "/" dispatcher above - just
// // // reached by a different URL shape.
// // function pathRoute(handler: RequestHandler): RequestHandler {
// //   return async (req, res, next) => {
// //     verifyDeviceSign(req, res, (err?: unknown) => {
// //       if (err) {
// //         next(err);
// //         return;
// //       }
// //       handler(req, res, next);
// //     }).catch(next);
// //   };
// // }

// // readerGatewayRouter.post("/get_bparam", pathRoute(getBusinessParamsHandler));
// // readerGatewayRouter.post("/card_swipe", pathRoute(cardSwipeHandler));
// // readerGatewayRouter.post("/confirm_play", pathRoute(confirmPlayHandler));
// // readerGatewayRouter.post("/win_tickets", pathRoute(winTicketsHandler));

// // export default readerGatewayRouter;

// // src/routes/v1/readerGateway.route.ts
// import express, { RequestHandler } from "express";
// import rateLimit, {ipKeyGenerator} from "express-rate-limit";
// import {
//   getTimeHandler,
//   devInfoHandler,
//   getBusinessParamsHandler,
//   cardSwipeHandler,
//   confirmPlayHandler,
//   winTicketsHandler,
//   saveTicketHandler,
//   getDeviceThemeHandler,
//   downloadImgHandler,
//   getUpdateFileHandler,
// } from "../../controllers/readerGateway.controller";
// import { verifyDeviceSign } from "../../middlewares/verifyDeviceSign.middleware";
// import { noTransform } from "../../middlewares/noTransform.middleware";

// const readerGatewayRouter = express.Router();

// // NEW - protects against a malfunctioning or misconfigured device
// // hammering the server (e.g. a firmware bug causing a tight
// // poll-loop instead of respecting DBPInterval, default 60s per the
// // vendor doc's §3.2). Keyed by deviceId (from the request body's
// // package.deviceId, present on every signed event) rather than IP
// // alone, since multiple readers can share one router/NAT at a single
// // store and shouldn't throttle each other. Falls back to req.ip for
// // DownloadImg/getUpdateFile, whose requests carry no package/deviceId
// // at all. 100 requests/minute per device is generous - even a fast
// // 10s poll interval only needs 6/minute, this only catches genuine
// // runaway behavior, never normal usage.
// const readerGatewayLimiter = rateLimit({
//   windowMs: 60 * 1000,
//   max: 100,
//   standardHeaders: true,
//   legacyHeaders: false,
//   // keyGenerator: (req) => {
//   //   const deviceId = (req.body as any)?.package?.deviceId;
//   //   return deviceId || req.ip || "unknown";
//   // },
//     // FIXED - the library validates that any IP-based fallback in a
//   // custom keyGenerator uses its own ipKeyGenerator() helper, not raw
//   // req.ip directly - it normalizes IPv6 addresses to a fixed prefix
//   // so a user with many IPv6 addresses (cheap to acquire, a /64 block
//   // is free) can't trivially get a fresh rate-limit bucket per
//   // request. deviceId (the normal, expected case) still takes
//   // priority - this only affects the DownloadImg/getUpdateFile
//   // fallback path, which has no package/deviceId at all.
//   keyGenerator: (req) => {
//     const deviceId = (req.body as any)?.package?.deviceId;
//     return deviceId || ipKeyGenerator(req.ip ?? "unknown");
//   },
//   handler: (req, res) => {
//     res.status(429).json({
//       return_code: 1,
//       return_msg: "Too many requests - please slow down",
//     });
//   },
// });

// readerGatewayRouter.use(readerGatewayLimiter);
// readerGatewayRouter.use(noTransform);
// /**
//  * @openapi
//  * /reader-gateway:
//  *   get:
//  *     summary: Single entry point for the card reader hardware (vendor protocol V22)
//  *     description: |
//  *       Dispatches by the eventName query param, matching the vendor's URL
//  *       scheme exactly (SERVER_HOST?eventName=...). This is NOT a staff-facing
//  *       endpoint - authentication is per-device via the signed "package"
//  *       payload (see verifyDeviceSign), not a JWT bearer token.
//  *
//  *       GET_TIME, DownloadImg, and getUpdateFile bypass signature
//  *       verification entirely - GET_TIME per the doc's own §1.2 exemption,
//  *       and DownloadImg/getUpdateFile because the vendor doc's own examples
//  *       show a literal sign=1 placeholder (no real signature is computed for
//  *       these two file-download events). Every other event requires a valid
//  *       sign, computed per doc §1.2 (SHA1 of sorted key=value pairs + APIKEY).
//  *     tags: [ReaderGateway]
//  *     parameters:
//  *       - in: query
//  *         name: eventName
//  *         required: true
//  *         schema:
//  *           type: string
//  *           enum: [GET_TIME, DEV_INFO, GET_BPARAM, CARD_SWIPE, CONFIRM_PLAY, WIN_TICKETS, SAVE_TICKET, getDeviceTheme, DownloadImg, getUpdateFile]
//  *         example: CARD_SWIPE
//  *     requestBody:
//  *       required: false
//  *       description: Required for every event except GET_TIME, DownloadImg, getUpdateFile
//  *       content:
//  *         application/json:
//  *           examples:
//  *             CARD_SWIPE:
//  *               summary: Card tap - authorization check only, no deduction yet
//  *               value:
//  *                 package:
//  *                   deviceId: ABCDEF
//  *                   cardNo: "1234567890"
//  *                   requestId: 1
//  *                   requestTime: "2026-08-11 15:06:05"
//  *                 timestamp: 1755000000
//  *                 sign: c66c95cd8dc0ce43cc92916b202d576d792324aa
//  *             CONFIRM_PLAY:
//  *               summary: Commits the deduction after CARD_SWIPE returned scTmpId=2
//  *               value:
//  *                 package:
//  *                   deviceId: ABCDEF
//  *                   cardNo: "1234567890"
//  *                   requestId: 1
//  *                   requestTime: "2026-08-11 15:06:05"
//  *                   gameStatus: "0"
//  *                 timestamp: 1755000000
//  *                 sign: c66c95cd8dc0ce43cc92916b202d576d792324aa
//  *             WIN_TICKETS:
//  *               summary: Reader reports a ticket payout to credit
//  *               value:
//  *                 package:
//  *                   deviceId: ABCDEF
//  *                   cardNo: ""
//  *                   requestId: 5
//  *                   requestTime: "2026-08-11 15:06:05"
//  *                   ticketsWon: 25
//  *                   ticketType: 1
//  *                 timestamp: 1755000000
//  *                 sign: c66c95cd8dc0ce43cc92916b202d576d792324aa
//  *             SAVE_TICKET:
//  *               summary: Ticket-deposit machine crediting counted tickets
//  *               value:
//  *                 package:
//  *                   deviceId: 8F12ABCD
//  *                   value: 120
//  *                   cardNo: "0690538684"
//  *                   comment: ""
//  *                 timestamp: 1755000000
//  *                 sign: c66c95cd8dc0ce43cc92916b202d576d792324aa
//  *             DEV_INFO:
//  *               summary: Reader reporting itself on boot
//  *               value:
//  *                 package:
//  *                   deviceId: ABCDEF
//  *                   macAddress: "02-05-EF-51-18-74"
//  *                   deviceType: T10P
//  *                   softVersion: "1.002"
//  *                   machineNo: "50"
//  *                 timestamp: 1755000000
//  *                 sign: c66c95cd8dc0ce43cc92916b202d576d792324aa
//  *             GET_BPARAM:
//  *               summary: Polled by the reader on its DBPInterval to refresh the idle screen
//  *               value:
//  *                 package:
//  *                   deviceId: ABCDEF
//  *                   machineNo: "50"
//  *                 timestamp: 1755000000
//  *                 sign: c66c95cd8dc0ce43cc92916b202d576d792324aa
//  *             getDeviceTheme:
//  *               summary: Reader checks whether its theme/firmware needs updating
//  *               value:
//  *                 package:
//  *                   deviceId: ABCDEF
//  *                   ModuleVer: "1024"
//  *                   ReaderVer: "1005"
//  *                 timestamp: 1755000000
//  *                 sign: c66c95cd8dc0ce43cc92916b202d576d792324aa
//  *     responses:
//  *       200:
//  *         description: Vendor envelope response - shape varies by eventName, see examples
//  *         content:
//  *           application/json:
//  *             examples:
//  *               GET_TIME:
//  *                 summary: No sign on this one response, per the doc
//  *                 value:
//  *                   return_code: 0
//  *                   return_msg: ""
//  *                   result:
//  *                     time: "2026-08-11 15:06:05"
//  *                   timestamp: 1755000000
//  *               CARD_SWIPE_authorised:
//  *                 value:
//  *                   return_code: 0
//  *                   return_msg: ""
//  *                   result:
//  *                     deviceId: ABCDEF
//  *                     requestId: 1
//  *                     cardNo: "1234567890"
//  *                     name: Priya Sharma
//  *                     authorisedToPlay: 1
//  *                     scTmpId: "2"
//  *                     scTmpTxtId20: Have fun
//  *                     scTmpTxtId21: Playing
//  *                     scTmpTxtId22: "Card Balance: 753.00€"
//  *                     ledLightColor: "0,255,0"
//  *                     displayTime: 3
//  *                   timestamp: 1755000000
//  *                   sign: c66c95cd8dc0ce43cc92916b202d576d792324aa
//  *               CARD_SWIPE_insufficient:
//  *                 value:
//  *                   return_code: 0
//  *                   return_msg: ""
//  *                   result:
//  *                     deviceId: ABCDEF
//  *                     requestId: 1
//  *                     cardNo: "1234567890"
//  *                     name: Priya Sharma
//  *                     authorisedToPlay: 0
//  *                     scTmpId: "3"
//  *                     scTmpTxtId30: INSUFFICIENT
//  *                     scTmpTxtId31: FUNDS
//  *                     scTmpTxtId32: "0.65€"
//  *                     ledLightColor: "0,255,0"
//  *                     displayTime: 5
//  *                   timestamp: 1755000000
//  *                   sign: c66c95cd8dc0ce43cc92916b202d576d792324aa
//  *               device_not_registered:
//  *                 summary: Unknown deviceId - also parks it in the unlisted pool
//  *                 value:
//  *                   return_code: 1
//  *                   return_msg: Device not registered
//  *               getDeviceTheme_response:
//  *                 value:
//  *                   return_code: 0
//  *                   return_msg: ""
//  *                   result:
//  *                     soundTicket: 1
//  *                     soundCoin: 1
//  *                     idleAdState: 0
//  *                     idleAdInterval: 3
//  *                     shopLogo: 3f6b2a10-1111-4444-8888-logo.png
//  *                     back:
//  *                       backImg: 3f6b2a10-1111-4444-8888-bg.png
//  *                       frontColor: "#FFFFFF"
//  *                     imageList:
//  *                       - path: 3f6b2a10-1111-4444-8888-ad1.jpg
//  *                   timestamp: 1755000000
//  *                   sign: c66c95cd8dc0ce43cc92916b202d576d792324aa
//  *       401:
//  *         description: Missing/invalid sign, or device has no APIKEY configured
//  *       400:
//  *         description: Missing package/timestamp/sign, or unrecognized eventName
//  *       404:
//  *         description: (DownloadImg / getUpdateFile) File not found
//  */
// const dispatchReaderEvent: RequestHandler = async (req, res, next) => {
//   // GET_TIME - no package/sign at all, bypasses verification entirely.
//   if (req.query.eventName === "GET_TIME") {
//     await getTimeHandler(req, res, next);
//     return;
//   }

//   // DownloadImg / getUpdateFile - the vendor doc's own examples show
//   // "sign=1" as a literal placeholder, meaning no real signature is
//   // computed for either of these two file-download events. They also
//   // respond with raw bytes, not the signed JSON envelope, so there's
//   // no device.secretKey to sign against in the first place even if we
//   // wanted to verify one. Checked here, BEFORE verifyDeviceSign runs,
//   // so a real (unsigned) request from the reader never gets rejected.
//   if (req.query.eventName === "DownloadImg") {
//     await downloadImgHandler(req, res, next);
//     return;
//   }
//   if (req.query.eventName === "getUpdateFile") {
//     await getUpdateFileHandler(req, res, next);
//     return;
//   }

//   verifyDeviceSign(req, res, (err?: unknown) => {
//     if (err) {
//       next(err);
//       return;
//     }

//     switch (req.query.eventName) {
//       case "DEV_INFO":
//         devInfoHandler(req, res, next);
//         return;
//       case "GET_BPARAM":
//         getBusinessParamsHandler(req, res, next);
//         return;
//       case "CARD_SWIPE":
//         cardSwipeHandler(req, res, next);
//         return;
//       case "CONFIRM_PLAY":
//         confirmPlayHandler(req, res, next);
//         return;
//       case "WIN_TICKETS":
//         winTicketsHandler(req, res, next);
//         return;
//       case "SAVE_TICKET":
//         saveTicketHandler(req, res, next);
//         return;
//       case "getDeviceTheme":
//         getDeviceThemeHandler(req, res, next);
//         return;
//       default:
//         res
//           .status(400)
//           .json({ return_code: 1, return_msg: "Unknown eventName" });
//         return;
//     }
//   }).catch(next);
// };

// readerGatewayRouter.all("/", dispatchReaderEvent);

// // The vendor's own simulator tool ("T10-simulation") does NOT use
// // ?eventName=X for these four events - it POSTs to a literal
// // lowercase path instead. These run through the exact same
// // verifyDeviceSign + handler logic as the "/" dispatcher above - just
// // reached by a different URL shape.
// function pathRoute(handler: RequestHandler): RequestHandler {
//   return async (req, res, next) => {
//     verifyDeviceSign(req, res, (err?: unknown) => {
//       if (err) {
//         next(err);
//         return;
//       }
//       handler(req, res, next);
//     }).catch(next);
//   };
// }

// readerGatewayRouter.post("/get_bparam", pathRoute(getBusinessParamsHandler));
// readerGatewayRouter.post("/card_swipe", pathRoute(cardSwipeHandler));
// readerGatewayRouter.post("/confirm_play", pathRoute(confirmPlayHandler));
// readerGatewayRouter.post("/win_tickets", pathRoute(winTicketsHandler));

// export default readerGatewayRouter;

// // src/routes/v1/readerGateway.route.ts
// import express, { RequestHandler } from "express";
// import {
//   getTimeHandler,
//   devInfoHandler,
//   getBusinessParamsHandler,
//   cardSwipeHandler,
//   confirmPlayHandler,
//   winTicketsHandler,
//   saveTicketHandler,
//   getDeviceThemeHandler,
//   downloadImgHandler,
//   getUpdateFileHandler,
// } from "../../controllers/readerGateway.controller";
// import { verifyDeviceSign } from "../../middlewares/verifyDeviceSign.middleware";
// import { noTransform } from "../../middlewares/noTransform.middleware";

// const readerGatewayRouter = express.Router();

// readerGatewayRouter.use(noTransform);
// /**
//  * @openapi
//  * /reader-gateway:
//  *   get:
//  *     summary: Single entry point for the card reader hardware (vendor protocol V22)
//  *     description: |
//  *       Dispatches by the eventName query param, matching the vendor's URL
//  *       scheme exactly (SERVER_HOST?eventName=...). This is NOT a staff-facing
//  *       endpoint - authentication is per-device via the signed "package"
//  *       payload (see verifyDeviceSign), not a JWT bearer token.
//  *
//  *       GET_TIME, DownloadImg, and getUpdateFile bypass signature
//  *       verification entirely - GET_TIME per the doc's own §1.2 exemption,
//  *       and DownloadImg/getUpdateFile because the vendor doc's own examples
//  *       show a literal sign=1 placeholder (no real signature is computed for
//  *       these two file-download events). Every other event requires a valid
//  *       sign, computed per doc §1.2 (SHA1 of sorted key=value pairs + APIKEY).
//  *     tags: [ReaderGateway]
//  *     parameters:
//  *       - in: query
//  *         name: eventName
//  *         required: true
//  *         schema:
//  *           type: string
//  *           enum: [GET_TIME, DEV_INFO, GET_BPARAM, CARD_SWIPE, CONFIRM_PLAY, WIN_TICKETS, SAVE_TICKET, getDeviceTheme, DownloadImg, getUpdateFile]
//  *         example: CARD_SWIPE
//  *     requestBody:
//  *       required: false
//  *       description: Required for every event except GET_TIME, DownloadImg, getUpdateFile
//  *       content:
//  *         application/json:
//  *           examples:
//  *             CARD_SWIPE:
//  *               summary: Card tap - authorization check only, no deduction yet
//  *               value:
//  *                 package:
//  *                   deviceId: ABCDEF
//  *                   cardNo: "1234567890"
//  *                   requestId: 1
//  *                   requestTime: "2026-08-11 15:06:05"
//  *                 timestamp: 1755000000
//  *                 sign: c66c95cd8dc0ce43cc92916b202d576d792324aa
//  *             CONFIRM_PLAY:
//  *               summary: Commits the deduction after CARD_SWIPE returned scTmpId=2
//  *               value:
//  *                 package:
//  *                   deviceId: ABCDEF
//  *                   cardNo: "1234567890"
//  *                   requestId: 1
//  *                   requestTime: "2026-08-11 15:06:05"
//  *                   gameStatus: "0"
//  *                 timestamp: 1755000000
//  *                 sign: c66c95cd8dc0ce43cc92916b202d576d792324aa
//  *             WIN_TICKETS:
//  *               summary: Reader reports a ticket payout to credit
//  *               value:
//  *                 package:
//  *                   deviceId: ABCDEF
//  *                   cardNo: ""
//  *                   requestId: 5
//  *                   requestTime: "2026-08-11 15:06:05"
//  *                   ticketsWon: 25
//  *                   ticketType: 1
//  *                 timestamp: 1755000000
//  *                 sign: c66c95cd8dc0ce43cc92916b202d576d792324aa
//  *             SAVE_TICKET:
//  *               summary: Ticket-deposit machine crediting counted tickets
//  *               value:
//  *                 package:
//  *                   deviceId: 8F12ABCD
//  *                   value: 120
//  *                   cardNo: "0690538684"
//  *                   comment: ""
//  *                 timestamp: 1755000000
//  *                 sign: c66c95cd8dc0ce43cc92916b202d576d792324aa
//  *             DEV_INFO:
//  *               summary: Reader reporting itself on boot
//  *               value:
//  *                 package:
//  *                   deviceId: ABCDEF
//  *                   macAddress: "02-05-EF-51-18-74"
//  *                   deviceType: T10P
//  *                   softVersion: "1.002"
//  *                   machineNo: "50"
//  *                 timestamp: 1755000000
//  *                 sign: c66c95cd8dc0ce43cc92916b202d576d792324aa
//  *             GET_BPARAM:
//  *               summary: Polled by the reader on its DBPInterval to refresh the idle screen
//  *               value:
//  *                 package:
//  *                   deviceId: ABCDEF
//  *                   machineNo: "50"
//  *                 timestamp: 1755000000
//  *                 sign: c66c95cd8dc0ce43cc92916b202d576d792324aa
//  *             getDeviceTheme:
//  *               summary: Reader checks whether its theme/firmware needs updating
//  *               value:
//  *                 package:
//  *                   deviceId: ABCDEF
//  *                   ModuleVer: "1024"
//  *                   ReaderVer: "1005"
//  *                 timestamp: 1755000000
//  *                 sign: c66c95cd8dc0ce43cc92916b202d576d792324aa
//  *     responses:
//  *       200:
//  *         description: Vendor envelope response - shape varies by eventName, see examples
//  *         content:
//  *           application/json:
//  *             examples:
//  *               GET_TIME:
//  *                 summary: No sign on this one response, per the doc
//  *                 value:
//  *                   return_code: 0
//  *                   return_msg: ""
//  *                   result:
//  *                     time: "2026-08-11 15:06:05"
//  *                   timestamp: 1755000000
//  *               CARD_SWIPE_authorised:
//  *                 value:
//  *                   return_code: 0
//  *                   return_msg: ""
//  *                   result:
//  *                     deviceId: ABCDEF
//  *                     requestId: 1
//  *                     cardNo: "1234567890"
//  *                     name: Priya Sharma
//  *                     authorisedToPlay: 1
//  *                     scTmpId: "2"
//  *                     scTmpTxtId20: Have fun
//  *                     scTmpTxtId21: Playing
//  *                     scTmpTxtId22: "Card Balance: 753.00€"
//  *                     ledLightColor: "0,255,0"
//  *                     displayTime: 3
//  *                   timestamp: 1755000000
//  *                   sign: c66c95cd8dc0ce43cc92916b202d576d792324aa
//  *               CARD_SWIPE_insufficient:
//  *                 value:
//  *                   return_code: 0
//  *                   return_msg: ""
//  *                   result:
//  *                     deviceId: ABCDEF
//  *                     requestId: 1
//  *                     cardNo: "1234567890"
//  *                     name: Priya Sharma
//  *                     authorisedToPlay: 0
//  *                     scTmpId: "3"
//  *                     scTmpTxtId30: INSUFFICIENT
//  *                     scTmpTxtId31: FUNDS
//  *                     scTmpTxtId32: "0.65€"
//  *                     ledLightColor: "0,255,0"
//  *                     displayTime: 5
//  *                   timestamp: 1755000000
//  *                   sign: c66c95cd8dc0ce43cc92916b202d576d792324aa
//  *               device_not_registered:
//  *                 summary: Unknown deviceId - also parks it in the unlisted pool
//  *                 value:
//  *                   return_code: 1
//  *                   return_msg: Device not registered
//  *               getDeviceTheme_response:
//  *                 value:
//  *                   return_code: 0
//  *                   return_msg: ""
//  *                   result:
//  *                     soundTicket: 1
//  *                     soundCoin: 1
//  *                     idleAdState: 0
//  *                     idleAdInterval: 3
//  *                     shopLogo: 3f6b2a10-1111-4444-8888-logo.png
//  *                     back:
//  *                       backImg: 3f6b2a10-1111-4444-8888-bg.png
//  *                       frontColor: "#FFFFFF"
//  *                     imageList:
//  *                       - path: 3f6b2a10-1111-4444-8888-ad1.jpg
//  *                   timestamp: 1755000000
//  *                   sign: c66c95cd8dc0ce43cc92916b202d576d792324aa
//  *       401:
//  *         description: Missing/invalid sign, or device has no APIKEY configured
//  *       400:
//  *         description: Missing package/timestamp/sign, or unrecognized eventName
//  *       404:
//  *         description: (DownloadImg / getUpdateFile) File not found
//  */
// const dispatchReaderEvent: RequestHandler = async (req, res, next) => {
//   // GET_TIME - no package/sign at all, bypasses verification entirely.
//   if (req.query.eventName === "GET_TIME") {
//     await getTimeHandler(req, res, next);
//     return;
//   }

//   // DownloadImg / getUpdateFile - the vendor doc's own examples show
//   // "sign=1" as a literal placeholder, meaning no real signature is
//   // computed for either of these two file-download events. They also
//   // respond with raw bytes, not the signed JSON envelope, so there's
//   // no device.secretKey to sign against in the first place even if we
//   // wanted to verify one. Checked here, BEFORE verifyDeviceSign runs,
//   // so a real (unsigned) request from the reader never gets rejected.
//   if (req.query.eventName === "DownloadImg") {
//     await downloadImgHandler(req, res, next);
//     return;
//   }
//   if (req.query.eventName === "getUpdateFile") {
//     await getUpdateFileHandler(req, res, next);
//     return;
//   }

//   verifyDeviceSign(req, res, (err?: unknown) => {
//     if (err) {
//       next(err);
//       return;
//     }

//     switch (req.query.eventName) {
//       case "DEV_INFO":
//         devInfoHandler(req, res, next);
//         return;
//       case "GET_BPARAM":
//         getBusinessParamsHandler(req, res, next);
//         return;
//       case "CARD_SWIPE":
//         cardSwipeHandler(req, res, next);
//         return;
//       case "CONFIRM_PLAY":
//         confirmPlayHandler(req, res, next);
//         return;
//       case "WIN_TICKETS":
//         winTicketsHandler(req, res, next);
//         return;
//       case "SAVE_TICKET":
//         saveTicketHandler(req, res, next);
//         return;
//       case "getDeviceTheme":
//         getDeviceThemeHandler(req, res, next);
//         return;
//       default:
//         res
//           .status(400)
//           .json({ return_code: 1, return_msg: "Unknown eventName" });
//         return;
//     }
//   }).catch(next);
// };

// readerGatewayRouter.all("/", dispatchReaderEvent);

// // The vendor's own simulator tool ("T10-simulation") does NOT use
// // ?eventName=X for these four events - it POSTs to a literal
// // lowercase path instead. These run through the exact same
// // verifyDeviceSign + handler logic as the "/" dispatcher above - just
// // reached by a different URL shape.
// function pathRoute(handler: RequestHandler): RequestHandler {
//   return async (req, res, next) => {
//     verifyDeviceSign(req, res, (err?: unknown) => {
//       if (err) {
//         next(err);
//         return;
//       }
//       handler(req, res, next);
//     }).catch(next);
//   };
// }

// readerGatewayRouter.post("/get_bparam", pathRoute(getBusinessParamsHandler));
// readerGatewayRouter.post("/card_swipe", pathRoute(cardSwipeHandler));
// readerGatewayRouter.post("/confirm_play", pathRoute(confirmPlayHandler));
// readerGatewayRouter.post("/win_tickets", pathRoute(winTicketsHandler));

// export default readerGatewayRouter;

// src/routes/v1/readerGateway.route.ts
import express, { RequestHandler } from "express";
import rateLimit, { ipKeyGenerator } from "express-rate-limit";
import {
  getTimeHandler,
  devInfoHandler,
  getBusinessParamsHandler,
  cardSwipeHandler,
  confirmPlayHandler,
  winTicketsHandler,
  saveTicketHandler,
  getDeviceThemeHandler,
  downloadImgHandler,
  getUpdateFileHandler,
} from "../../controllers/readerGateway.controller";
import { verifyDeviceSign } from "../../middlewares/verifyDeviceSign.middleware";
import { noTransform } from "../../middlewares/noTransform.middleware";

const readerGatewayRouter = express.Router();

// NEW - protects against a malfunctioning or misconfigured device
// hammering the server (e.g. a firmware bug causing a tight
// poll-loop instead of respecting DBPInterval, default 60s per the
// vendor doc's §3.2). Keyed by deviceId (from the request body's
// package.deviceId, present on every signed event) rather than IP
// alone, since multiple readers can share one router/NAT at a single
// store and shouldn't throttle each other. Falls back to req.ip for
// DownloadImg/getUpdateFile, whose requests carry no package/deviceId
// at all. 100 requests/minute per device is generous - even a fast
// 10s poll interval only needs 6/minute, this only catches genuine
// runaway behavior, never normal usage.
const readerGatewayLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  // keyGenerator: (req) => {
  //   const deviceId = (req.body as any)?.package?.deviceId;
  //   return deviceId || req.ip || "unknown";
  // },
  // FIXED - the library validates that any IP-based fallback in a
  // custom keyGenerator uses its own ipKeyGenerator() helper, not raw
  // req.ip directly - it normalizes IPv6 addresses to a fixed prefix
  // so a user with many IPv6 addresses (cheap to acquire, a /64 block
  // is free) can't trivially get a fresh rate-limit bucket per
  // request. deviceId (the normal, expected case) still takes
  // priority - this only affects the DownloadImg/getUpdateFile
  // fallback path, which has no package/deviceId at all.
  keyGenerator: (req) => {
    const deviceId = (req.body as any)?.package?.deviceId;
    return deviceId || ipKeyGenerator(req.ip ?? "unknown");
  },
  handler: (req, res) => {
    res.status(429).json({
      return_code: 1,
      return_msg: "Too many requests - please slow down",
    });
  },
});

readerGatewayRouter.use(readerGatewayLimiter);
readerGatewayRouter.use(noTransform);
/**
 * @openapi
 * /reader-gateway:
 *   get:
 *     summary: Single entry point for the card reader hardware (vendor protocol V22)
 *     description: |
 *       Dispatches by the eventName query param, matching the vendor's URL
 *       scheme exactly (SERVER_HOST?eventName=...). This is NOT a staff-facing
 *       endpoint - authentication is per-device via the signed "package"
 *       payload (see verifyDeviceSign), not a JWT bearer token.
 *
 *       GET_TIME, DownloadImg, and getUpdateFile bypass signature
 *       verification entirely - GET_TIME per the doc's own §1.2 exemption,
 *       and DownloadImg/getUpdateFile because the vendor doc's own examples
 *       show a literal sign=1 placeholder (no real signature is computed for
 *       these two file-download events). Every other event requires a valid
 *       sign, computed per doc §1.2 (SHA1 of sorted key=value pairs + APIKEY).
 *     tags: [ReaderGateway]
 *     parameters:
 *       - in: query
 *         name: eventName
 *         required: true
 *         schema:
 *           type: string
 *           enum: [GET_TIME, DEV_INFO, GET_BPARAM, CARD_SWIPE, CONFIRM_PLAY, WIN_TICKETS, SAVE_TICKET, getDeviceTheme, DownloadImg, getUpdateFile]
 *         example: CARD_SWIPE
 *     requestBody:
 *       required: false
 *       description: Required for every event except GET_TIME, DownloadImg, getUpdateFile
 *       content:
 *         application/json:
 *           examples:
 *             CARD_SWIPE:
 *               summary: Card tap - authorization check only, no deduction yet
 *               value:
 *                 package:
 *                   deviceId: ABCDEF
 *                   cardNo: "1234567890"
 *                   requestId: 1
 *                   requestTime: "2026-08-11 15:06:05"
 *                 timestamp: 1755000000
 *                 sign: c66c95cd8dc0ce43cc92916b202d576d792324aa
 *             CONFIRM_PLAY:
 *               summary: Commits the deduction after CARD_SWIPE returned scTmpId=2
 *               value:
 *                 package:
 *                   deviceId: ABCDEF
 *                   cardNo: "1234567890"
 *                   requestId: 1
 *                   requestTime: "2026-08-11 15:06:05"
 *                   gameStatus: "0"
 *                 timestamp: 1755000000
 *                 sign: c66c95cd8dc0ce43cc92916b202d576d792324aa
 *             WIN_TICKETS:
 *               summary: Reader reports a ticket payout to credit
 *               value:
 *                 package:
 *                   deviceId: ABCDEF
 *                   cardNo: ""
 *                   requestId: 5
 *                   requestTime: "2026-08-11 15:06:05"
 *                   ticketsWon: 25
 *                   ticketType: 1
 *                 timestamp: 1755000000
 *                 sign: c66c95cd8dc0ce43cc92916b202d576d792324aa
 *             SAVE_TICKET:
 *               summary: Ticket-deposit machine crediting counted tickets
 *               value:
 *                 package:
 *                   deviceId: 8F12ABCD
 *                   value: 120
 *                   cardNo: "0690538684"
 *                   comment: ""
 *                 timestamp: 1755000000
 *                 sign: c66c95cd8dc0ce43cc92916b202d576d792324aa
 *             DEV_INFO:
 *               summary: Reader reporting itself on boot
 *               value:
 *                 package:
 *                   deviceId: ABCDEF
 *                   macAddress: "02-05-EF-51-18-74"
 *                   deviceType: T10P
 *                   softVersion: "1.002"
 *                   machineNo: "50"
 *                 timestamp: 1755000000
 *                 sign: c66c95cd8dc0ce43cc92916b202d576d792324aa
 *             GET_BPARAM:
 *               summary: Polled by the reader on its DBPInterval to refresh the idle screen
 *               value:
 *                 package:
 *                   deviceId: ABCDEF
 *                   machineNo: "50"
 *                 timestamp: 1755000000
 *                 sign: c66c95cd8dc0ce43cc92916b202d576d792324aa
 *             getDeviceTheme:
 *               summary: Reader checks whether its theme/firmware needs updating
 *               value:
 *                 package:
 *                   deviceId: ABCDEF
 *                   ModuleVer: "1024"
 *                   ReaderVer: "1005"
 *                 timestamp: 1755000000
 *                 sign: c66c95cd8dc0ce43cc92916b202d576d792324aa
 *     responses:
 *       200:
 *         description: Vendor envelope response - shape varies by eventName, see examples
 *         content:
 *           application/json:
 *             examples:
 *               GET_TIME:
 *                 summary: No sign on this one response, per the doc
 *                 value:
 *                   return_code: 0
 *                   return_msg: ""
 *                   result:
 *                     time: "2026-08-11 15:06:05"
 *                   timestamp: 1755000000
 *               CARD_SWIPE_authorised:
 *                 value:
 *                   return_code: 0
 *                   return_msg: ""
 *                   result:
 *                     deviceId: ABCDEF
 *                     requestId: 1
 *                     cardNo: "1234567890"
 *                     name: Priya Sharma
 *                     authorisedToPlay: 1
 *                     scTmpId: "2"
 *                     scTmpTxtId20: Have fun
 *                     scTmpTxtId21: Playing
 *                     scTmpTxtId22: "Card Balance: 753.00€"
 *                     ledLightColor: "0,255,0"
 *                     displayTime: 3
 *                   timestamp: 1755000000
 *                   sign: c66c95cd8dc0ce43cc92916b202d576d792324aa
 *               CARD_SWIPE_insufficient:
 *                 value:
 *                   return_code: 0
 *                   return_msg: ""
 *                   result:
 *                     deviceId: ABCDEF
 *                     requestId: 1
 *                     cardNo: "1234567890"
 *                     name: Priya Sharma
 *                     authorisedToPlay: 0
 *                     scTmpId: "3"
 *                     scTmpTxtId30: INSUFFICIENT
 *                     scTmpTxtId31: FUNDS
 *                     scTmpTxtId32: "0.65€"
 *                     ledLightColor: "0,255,0"
 *                     displayTime: 5
 *                   timestamp: 1755000000
 *                   sign: c66c95cd8dc0ce43cc92916b202d576d792324aa
 *               device_not_registered:
 *                 summary: Unknown deviceId - also parks it in the unlisted pool
 *                 value:
 *                   return_code: 1
 *                   return_msg: Device not registered
 *               getDeviceTheme_response:
 *                 value:
 *                   return_code: 0
 *                   return_msg: ""
 *                   result:
 *                     soundTicket: 1
 *                     soundCoin: 1
 *                     idleAdState: 0
 *                     idleAdInterval: 3
 *                     shopLogo: 3f6b2a10-1111-4444-8888-logo.png
 *                     back:
 *                       backImg: 3f6b2a10-1111-4444-8888-bg.png
 *                       frontColor: "#FFFFFF"
 *                     imageList:
 *                       - path: 3f6b2a10-1111-4444-8888-ad1.jpg
 *                   timestamp: 1755000000
 *                   sign: c66c95cd8dc0ce43cc92916b202d576d792324aa
 *       401:
 *         description: Missing/invalid sign, or device has no APIKEY configured
 *       400:
 *         description: Missing package/timestamp/sign, or unrecognized eventName
 *       404:
 *         description: (DownloadImg / getUpdateFile) File not found
 */
const dispatchReaderEvent: RequestHandler = async (req, res, next) => {
  // GET_TIME - no package/sign at all, bypasses verification entirely.
  if (req.query.eventName === "GET_TIME") {
    await getTimeHandler(req, res, next);
    return;
  }

  // DownloadImg / getUpdateFile - the vendor doc's own examples show
  // "sign=1" as a literal placeholder, meaning no real signature is
  // computed for either of these two file-download events. They also
  // respond with raw bytes, not the signed JSON envelope, so there's
  // no device.secretKey to sign against in the first place even if we
  // wanted to verify one. Checked here, BEFORE verifyDeviceSign runs,
  // so a real (unsigned) request from the reader never gets rejected.
  if (req.query.eventName === "DownloadImg") {
    await downloadImgHandler(req, res, next);
    return;
  }
  if (req.query.eventName === "getUpdateFile") {
    await getUpdateFileHandler(req, res, next);
    return;
  }

  verifyDeviceSign(req, res, (err?: unknown) => {
    if (err) {
      next(err);
      return;
    }

    // NEW - DIAGNOSTIC LOGGING. Every single call that reaches this
    // dispatcher gets logged, BEFORE the switch below even looks at
    // eventName - including ones that don't match any case. Without
    // this, a device sending an unexpected eventName (wrong case, a
    // typo, a vendor-specific string nobody's seen yet, e.g.
    // "win_tickets" instead of "WIN_TICKETS") falls straight into
    // the `default:` branch, which returns a 400 but was logging
    // NOTHING - from the server's own logs, that call never
    // happened at all, even though the device genuinely reached this
    // server. This is almost certainly why nothing showed up for the
    // ticket-counter machine: either its eventName doesn't match
    // "WIN_TICKETS" exactly, or it's calling a URL shape this router
    // doesn't have a case for yet - this log line will show the
    // EXACT value being sent, settling which one it is. Safe to
    // remove once the real cause is confirmed and fixed.
    console.log(
      `[ReaderGateway] incoming call - eventName="${req.query.eventName}" deviceId="${req.query.deviceId ?? req.body?.deviceId}" body=`,
      JSON.stringify(req.body),
    );

    switch (req.query.eventName) {
      case "DEV_INFO":
        devInfoHandler(req, res, next);
        return;
      case "GET_BPARAM":
        getBusinessParamsHandler(req, res, next);
        return;
      case "CARD_SWIPE":
        cardSwipeHandler(req, res, next);
        return;
      case "CONFIRM_PLAY":
        confirmPlayHandler(req, res, next);
        return;
      case "WIN_TICKETS":
        winTicketsHandler(req, res, next);
        return;
      case "SAVE_TICKET":
        saveTicketHandler(req, res, next);
        return;
      case "getDeviceTheme":
        getDeviceThemeHandler(req, res, next);
        return;
      default:
        console.warn(
          `[ReaderGateway] UNKNOWN eventName "${req.query.eventName}" - no handler matched, returning 400`,
        );
        res
          .status(400)
          .json({ return_code: 1, return_msg: "Unknown eventName" });
        return;
    }
  }).catch(next);
};

readerGatewayRouter.all("/", dispatchReaderEvent);

// The vendor's own simulator tool ("T10-simulation") does NOT use
// ?eventName=X for these four events - it POSTs to a literal
// lowercase path instead. These run through the exact same
// verifyDeviceSign + handler logic as the "/" dispatcher above - just
// reached by a different URL shape.
function pathRoute(handler: RequestHandler): RequestHandler {
  return async (req, res, next) => {
    // Same diagnostic logging as the "/" dispatcher above - this is
    // the OTHER shape a ticket-counter/reader might call
    // (/win_tickets directly, no ?eventName= at all), so it needs
    // the same visibility.
    console.log(
      `[ReaderGateway] incoming call (path route) - path="${req.path}" deviceId="${req.query.deviceId ?? req.body?.deviceId}" body=`,
      JSON.stringify(req.body),
    );
    verifyDeviceSign(req, res, (err?: unknown) => {
      if (err) {
        next(err);
        return;
      }
      handler(req, res, next);
    }).catch(next);
  };
}

readerGatewayRouter.post("/get_bparam", pathRoute(getBusinessParamsHandler));
readerGatewayRouter.post("/card_swipe", pathRoute(cardSwipeHandler));
readerGatewayRouter.post("/confirm_play", pathRoute(confirmPlayHandler));
readerGatewayRouter.post("/win_tickets", pathRoute(winTicketsHandler));

export default readerGatewayRouter;
