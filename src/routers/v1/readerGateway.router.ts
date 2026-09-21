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
// } from "../../controllers/readerGateway.controller";
// import { verifyDeviceSign } from "../../middlewares/verifyDeviceSign.middleware";
// import { noTransform } from "../../middlewares/noTransform.middleware";

// const readerGatewayRouter = express.Router();

// readerGatewayRouter.use(noTransform);
// /**
//  * @openapi
//  * /reader-gateway:
//  *   get:
//  *     summary: Single entry point for the card reader hardware (vendor protocol V19)
//  *     description: |
//  *       Dispatches by the eventName query param, matching the vendor's URL
//  *       scheme exactly (SERVER_HOST?eventName=...). This is NOT a staff-facing
//  *       endpoint - authentication is per-device via the signed "package"
//  *       payload (see verifyDeviceSign), not a JWT bearer token.
//  *
//  *       GET_TIME is the only event with no package/sign at all, and bypasses
//  *       signature verification entirely. Every other event requires a valid
//  *       sign, computed per doc §1.2 (SHA1 of sorted key=value pairs + APIKEY).
//  *     tags: [ReaderGateway]
//  *     parameters:
//  *       - in: query
//  *         name: eventName
//  *         required: true
//  *         schema:
//  *           type: string
//  *           enum: [GET_TIME, DEV_INFO, GET_BPARAM, CARD_SWIPE, CONFIRM_PLAY, WIN_TICKETS, SAVE_TICKET]
//  *         example: CARD_SWIPE
//  *     requestBody:
//  *       required: false
//  *       description: Required for every event except GET_TIME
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
//  *                   cardNo: "1234567890"
//  *                   requestId: 5
//  *                   requestTime: "2026-08-11 15:06:05"
//  *                   ticketsWon: 25
//  *                   ticketType: 0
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
//  *       401:
//  *         description: Missing/invalid sign, or device has no APIKEY configured
//  *       400:
//  *         description: Missing package/timestamp/sign, or unrecognized eventName
//  */
// const dispatchReaderEvent: RequestHandler = async (req, res, next) => {
//   if (req.query.eventName === "GET_TIME") {
//     await getTimeHandler(req, res, next);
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
//       default:
//         res
//           .status(400)
//           .json({ return_code: 1, return_msg: "Unknown eventName" });
//         return;
//     }
//   }).catch(next);
// };

// readerGatewayRouter.all("/", dispatchReaderEvent);

// // NEW - the vendor's own simulator tool ("T10-simulation") does NOT use
// // ?eventName=X for these four events - it POSTs to a literal lowercase
// // path instead (confirmed by testing against the real simulator: /
// // ?eventName=DEV_INFO succeeded, but /card_swipe as a bare path 404'd
// // until this was added). These run through the exact same
// // verifyDeviceSign + handler logic as the "/" dispatcher above - just
// // reached by a different URL shape, since the handlers themselves never
// // read eventName from the query string at all.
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
