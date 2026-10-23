// // src/controllers/readerGateway.controller.ts
// import { Request, Response, NextFunction } from "express";
// import readerGatewayService from "../services/readerGateway.service";
// import logger from "../config/logger.config";

// const getDevice = (req: Request) => (req as any).readerDevice;
// const getPackage = (req: Request) => (req as any).readerPackage;

// // Logs every reader-gateway call, request AND response, so a vendor
// // support request ("check your GET_BPARAM logs") is actually
// // answerable. Goes to console and to logs/*.log via the existing
// // Winston DailyRotateFile transport.
// function logReaderCall(
//   eventName: string,
//   device: unknown,
//   reqPackage: unknown,
//   response: unknown,
// ) {
//   logger.info(`[ReaderGateway] ${eventName}`, {
//     deviceId: (device as any)?.deviceId,
//     request: reqPackage,
//     response,
//   });
// }

// export async function getTimeHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   try {
//     const result = readerGatewayService.getTime();
//     logReaderCall("GET_TIME", null, null, result);
//     res.json(result);
//   } catch (err) {
//     next(err);
//   }
// }

// export async function devInfoHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   try {
//     const device = getDevice(req);
//     const pkg = getPackage(req);
//     // FIXED - getDeviceInfo is now async (it writes the device's
//     // reported firmware version when the request carries one) - this
//     // was a bare, un-awaited call before, which happened to still
//     // "work" only because the function was synchronous and had no DB
//     // write to wait for. Confirmed this call site is the ONLY place
//     // in the codebase that calls getDeviceInfo before changing it.
//     const result = await readerGatewayService.getDeviceInfo(device, pkg);
//     logReaderCall("DEV_INFO", device, pkg, result);
//     res.json(result);
//   } catch (err) {
//     next(err);
//   }
// }

// export async function getBusinessParamsHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   try {
//     const device = getDevice(req);
//     const result = readerGatewayService.getBusinessParams(device);
//     logReaderCall("GET_BPARAM", device, getPackage(req), result);
//     res.json(result);
//   } catch (err) {
//     next(err);
//   }
// }

// export async function cardSwipeHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   try {
//     const device = getDevice(req);
//     const pkg = getPackage(req);
//     const result = await readerGatewayService.cardSwipe(device, pkg);
//     logReaderCall("CARD_SWIPE", device, pkg, result);
//     res.json(result);
//   } catch (err) {
//     next(err);
//   }
// }

// export async function confirmPlayHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   try {
//     const device = getDevice(req);
//     const pkg = getPackage(req);
//     const result = await readerGatewayService.confirmPlay(device, pkg);
//     logReaderCall("CONFIRM_PLAY", device, pkg, result);
//     res.json(result);
//   } catch (err) {
//     next(err);
//   }
// }

// export async function winTicketsHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   try {
//     const device = getDevice(req);
//     const pkg = getPackage(req);
//     const result = await readerGatewayService.winTickets(device, pkg);
//     logReaderCall("WIN_TICKETS", device, pkg, result);
//     res.json(result);
//   } catch (err) {
//     next(err);
//   }
// }

// export async function saveTicketHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   try {
//     const device = getDevice(req);
//     const pkg = getPackage(req);
//     const result = await readerGatewayService.saveTicket(device, pkg);
//     logReaderCall("SAVE_TICKET", device, pkg, result);
//     res.json(result);
//   } catch (err) {
//     next(err);
//   }
// }

// // getDeviceTheme goes through the standard signed-POST path (device
// // lookup + sign verification), same as CARD_SWIPE etc. - unlike
// // DownloadImg/getUpdateFile below, the vendor doc's getDeviceTheme
// // request DOES carry a package/timestamp/sign, so it stays behind
// // verifyDeviceSign in the router.
// export async function getDeviceThemeHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   try {
//     const device = getDevice(req);
//     const pkg = getPackage(req);
//     const result = await readerGatewayService.getDeviceTheme(device, pkg);
//     logReaderCall("getDeviceTheme", device, pkg, result);
//     res.json(result);
//   } catch (err) {
//     next(err);
//   }
// }

// // DownloadImg responds with a raw byte-stream ("流文件" in the doc),
// // NOT the return_code/result/sign JSON envelope every other event
// // uses. No device lookup here at all - the doc's own example URL
// // carries no deviceId, and downloadImg() looks the file up by
// // filename alone (see the service's comment on why that's safe).
// // export async function downloadImgHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   try {
// //     const name = String(req.query.name ?? "");
// //     const type = Number(req.query.type ?? 0);

// //     const file = await readerGatewayService.downloadImg({ name, type });

// //     // Logs whether the lookup actually succeeded, and the resulting
// //     // byte-size/content-type - without this, a 404 (asset row
// //     // missing, or S3 fetch failing) looked identical in the logs to
// //     // a genuine success.
// //     logger.info(`[ReaderGateway] DownloadImg`, {
// //       name,
// //       type,
// //       found: !!file,
// //       contentType: file?.contentType,
// //       bytes: file?.buffer?.length,
// //     });

// //     if (!file) {
// //       res.status(404).end();
// //       return;
// //     }
// //     res.set("Content-Type", file.contentType);
// //     // FIXED - the actual root cause: without this, Express's
// //     // compression() middleware could gzip this binary response. Our
// //     // own byte-count logging above happens BEFORE compression runs,
// //     // so it always looked correct even though the physical reader -
// //     // a minimal embedded HTTP client that can't decode gzip - was
// //     // silently receiving corrupted bytes and discarding the file.
// //     // This header tells server.ts's compression filter to skip
// //     // compressing this specific response entirely.
// //     res.set("x-no-compression", "1");
// //     res.send(file.buffer);
// //   } catch (err) {
// //     next(err);
// //   }
// // }

// // export async function downloadImgHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const startedAt = Date.now();
// //   try {
// //     const name = String(req.query.name ?? "");
// //     const type = Number(req.query.type ?? 0);
// //     const rangeHeader = req.headers.range;

// //     const file = await readerGatewayService.downloadImg({ name, type });

// //     logger.info(`[ReaderGateway] DownloadImg`, {
// //       name,
// //       type,
// //       found: !!file,
// //       contentType: file?.contentType,
// //       bytes: file?.buffer?.length,
// //       rangeHeader: rangeHeader || "NONE",
// //       durationMs: Date.now() - startedAt,
// //     });

// //     if (!file) {
// //       res.status(404).end();
// //       return;
// //     }

// //     // FIXED - always respond with the SAME 206 + Content-Range shape
// //     // getUpdateFile uses for firmware, even when the reader didn't
// //     // send an explicit Range header. The reader's progress-bar
// //     // reported staying stuck at 0% despite the file downloading
// //     // correctly (confirmed via curl and server logs) - the working
// //     // theory is its progress-tracking is shared code with the
// //     // firmware-update path, and only ever reads the total size from
// //     // Content-Range's third number, never from a plain 200 response's
// //     // Content-Length.
// //     const total = file.buffer.length;
// //     res.status(206);
// //     res.set("Content-Type", file.contentType);
// //     res.set("Content-Range", `bytes 0-${total - 1}/${total}`);
// //     res.set("Accept-Ranges", "bytes");
// //     res.set("x-no-compression", "1");
// //     res.send(file.buffer);
// //   } catch (err) {
// //     next(err);
// //   }
// // }
// // export async function downloadImgHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const startedAt = Date.now();
// //   try {
// //     const name = String(req.query.name ?? "");
// //     const type = Number(req.query.type ?? 0);
// //     const offset = Number(req.query.offset ?? 0);
// //     const len = Number(req.query.len ?? 0);
// //     const rangeHeader = req.headers.range;

// //     const file = await readerGatewayService.downloadImg({
// //       name,
// //       type,
// //       offset,
// //       len,
// //     });

// //     logger.info(`[ReaderGateway] DownloadImg`, {
// //       name,
// //       type,
// //       offset,
// //       len,
// //       found: !!file,
// //       contentType: file?.contentType,
// //       chunkBytes: file?.buffer?.length,
// //       totalBytes: file?.totalSize,
// //       rangeHeader: rangeHeader || "NONE",
// //       durationMs: Date.now() - startedAt,
// //     });

// //     if (!file) {
// //       res.status(404).end();
// //       return;
// //     }

// //     // FIXED - now slices to exactly what the reader asked for
// //     // (offset/len), instead of always sending the whole file. Both
// //     // Content-Range and X-File-Size describe THIS chunk, not the
// //     // full asset - X-File-Size is what the vendor's device firmware
// //     // actually reads to validate the download, per their support
// //     // reply (it doesn't trust Content-Length for this).
// //     const chunkLen = file.buffer.length;
// //     const rangeEnd = offset + chunkLen - 1;

// //     res.status(206);
// //     res.set("Content-Type", file.contentType);
// //     res.set("Content-Range", `bytes ${offset}-${rangeEnd}/${file.totalSize}`);
// //     res.set("Accept-Ranges", "bytes");
// //     res.set("X-File-Size", String(chunkLen));
// //     res.set("x-no-compression", "1");
// //     res.send(file.buffer);
// //   } catch (err) {
// //     next(err);
// //   }
// // }
// export async function downloadImgHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const startedAt = Date.now();

//   try {
//     const name = String(req.query.name ?? "");
//     const type = Number(req.query.type ?? 0);
//     const offset = Number(req.query.offset ?? 0);
//     const len = Number(req.query.len ?? 0);

//     // Validate required parameters.
//     if (!name) {
//       res.status(400).json({
//         return_code: 1,
//         return_msg: "Missing image name",
//       });
//       return;
//     }

//     if (
//       !Number.isFinite(offset) ||
//       !Number.isFinite(len) ||
//       offset < 0 ||
//       len <= 0
//     ) {
//       res.status(400).json({
//         return_code: 1,
//         return_msg: "Invalid offset or len",
//       });
//       return;
//     }

//     /*
//      * The reader uses its own offset/len based download protocol.
//      * We therefore pass both values to the service.
//      */
//     const file = await readerGatewayService.downloadImg({
//       name,
//       type,
//       offset,
//       len,
//     });

//     logger.info(`[ReaderGateway] DownloadImg`, {
//       name,
//       type,
//       offset,
//       requestedLen: len,
//       found: !!file,
//       contentType: file?.contentType,
//       chunkBytes: file?.buffer?.length,
//       totalFileSize: file?.totalSize,
//       durationMs: Date.now() - startedAt,
//     });

//     if (!file) {
//       res.status(404).end();
//       return;
//     }

//     res.status(200);

//     res.set("Content-Type", file.contentType);

//     res.set("X-File-Size", String(file.totalSize));

//     res.set("x-no-compression", "1");
//     res.removeHeader("Content-Length");

//     res.send(file.buffer);
//   } catch (err) {
//     next(err);
//   }
// }
// // getUpdateFile is also a raw byte-stream response, chunked -
// // Content-Range tells the reader how much of the whole file this
// // response chunk represents relative to the requested offset/len.
// export async function getUpdateFileHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   try {
//     const deviceId = String(req.query.deviceId ?? "");
//     const currver = String(req.query.currver ?? "");
//     const offset = Number(req.query.offset ?? 0);
//     const len = Number(req.query.len ?? 0);
//     logger.info(`[ReaderGateway] getUpdateFile`, {
//       deviceId,
//       currver,
//       offset,
//       len,
//     });

//     const file = await readerGatewayService.getUpdateFile({
//       deviceId,
//       currver,
//       offset,
//       len,
//     });
//     if (!file) {
//       res.status(404).end();
//       return;
//     }
//     res.set("Content-Type", "application/octet-stream");
//     res.set(
//       "Content-Range",
//       `bytes ${offset}-${offset + file.buffer.length - 1}/${file.totalSize}`,
//     );
//     // NEW - same fix as downloadImgHandler above. Firmware chunks
//     // are binary too, and compressing an already-binary chunked
//     // response risks the same silent-corruption issue for the
//     // reader's embedded HTTP client.
//     res.set("x-no-compression", "1");
//     res.status(206).send(file.buffer);
//   } catch (err) {
//     next(err);
//   }
// }

// // // // // src/controllers/readerGateway.controller.ts
// // // // import { Request, Response, NextFunction } from "express";
// // // // import readerGatewayService from "../services/readerGateway.service";

// // // // const getDevice = (req: Request) => (req as any).readerDevice;
// // // // const getPackage = (req: Request) => (req as any).readerPackage;

// // // // export async function getTimeHandler(req: Request, res: Response, next: NextFunction) {
// // // //   try { res.json(readerGatewayService.getTime()); } catch (err) { next(err); }
// // // // }
// // // // export async function devInfoHandler(req: Request, res: Response, next: NextFunction) {
// // // //   try { res.json(readerGatewayService.getDeviceInfo(getDevice(req))); } catch (err) { next(err); }
// // // // }
// // // // export async function getBusinessParamsHandler(req: Request, res: Response, next: NextFunction) {
// // // //   try { res.json(readerGatewayService.getBusinessParams(getDevice(req))); } catch (err) { next(err); }
// // // // }
// // // // export async function cardSwipeHandler(req: Request, res: Response, next: NextFunction) {
// // // //   try { res.json(await readerGatewayService.cardSwipe(getDevice(req), getPackage(req))); } catch (err) { next(err); }
// // // // }
// // // // export async function confirmPlayHandler(req: Request, res: Response, next: NextFunction) {
// // // //   try { res.json(await readerGatewayService.confirmPlay(getDevice(req), getPackage(req))); } catch (err) { next(err); }
// // // // }
// // // // export async function winTicketsHandler(req: Request, res: Response, next: NextFunction) {
// // // //   try { res.json(await readerGatewayService.winTickets(getDevice(req), getPackage(req))); } catch (err) { next(err); }
// // // // }
// // // // export async function saveTicketHandler(req: Request, res: Response, next: NextFunction) {
// // // //   try { res.json(await readerGatewayService.saveTicket(getDevice(req), getPackage(req))); } catch (err) { next(err); }
// // // // }
// // // // src/controllers/readerGateway.controller.ts
// // // import { Request, Response, NextFunction } from "express";
// // // import readerGatewayService from "../services/readerGateway.service";
// // // import logger from "../config/logger.config";

// // // const getDevice = (req: Request) => (req as any).readerDevice;
// // // const getPackage = (req: Request) => (req as any).readerPackage;

// // // // NEW - logs every reader-gateway call, request AND response, so a
// // // // vendor support request ("check your GET_BPARAM logs") is actually
// // // // answerable. Goes to console (visible in Railway's "Logs" tab / the
// // // // `railway logs` CLI) and to logs/*.log via the existing Winston
// // // // DailyRotateFile transport, no new logging infrastructure needed.
// // // function logReaderCall(
// // //   eventName: string,
// // //   device: unknown,
// // //   reqPackage: unknown,
// // //   response: unknown,
// // // ) {
// // //   logger.info(`[ReaderGateway] ${eventName}`, {
// // //     deviceId: (device as any)?.deviceId,
// // //     request: reqPackage,
// // //     response,
// // //   });
// // // }

// // // export async function getTimeHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   try {
// // //     const result = readerGatewayService.getTime();
// // //     logReaderCall("GET_TIME", null, null, result);
// // //     res.json(result);
// // //   } catch (err) {
// // //     next(err);
// // //   }
// // // }

// // // export async function devInfoHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   try {
// // //     const device = getDevice(req);
// // //     const result = readerGatewayService.getDeviceInfo(device);
// // //     logReaderCall("DEV_INFO", device, getPackage(req), result);
// // //     res.json(result);
// // //   } catch (err) {
// // //     next(err);
// // //   }
// // // }

// // // export async function getBusinessParamsHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   try {
// // //     const device = getDevice(req);
// // //     const result = readerGatewayService.getBusinessParams(device);
// // //     // This is the one the vendor specifically asked about - logged
// // //     // exactly like every other event, nothing special needed to view
// // //     // it, just filter your log viewer for "GET_BPARAM".
// // //     logReaderCall("GET_BPARAM", device, getPackage(req), result);
// // //     res.json(result);
// // //   } catch (err) {
// // //     next(err);
// // //   }
// // // }

// // // export async function cardSwipeHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   try {
// // //     const device = getDevice(req);
// // //     const pkg = getPackage(req);
// // //     const result = await readerGatewayService.cardSwipe(device, pkg);
// // //     logReaderCall("CARD_SWIPE", device, pkg, result);
// // //     res.json(result);
// // //   } catch (err) {
// // //     next(err);
// // //   }
// // // }

// // // export async function confirmPlayHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   try {
// // //     const device = getDevice(req);
// // //     const pkg = getPackage(req);
// // //     const result = await readerGatewayService.confirmPlay(device, pkg);
// // //     logReaderCall("CONFIRM_PLAY", device, pkg, result);
// // //     res.json(result);
// // //   } catch (err) {
// // //     next(err);
// // //   }
// // // }

// // // export async function winTicketsHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   try {
// // //     const device = getDevice(req);
// // //     const pkg = getPackage(req);
// // //     const result = await readerGatewayService.winTickets(device, pkg);
// // //     logReaderCall("WIN_TICKETS", device, pkg, result);
// // //     res.json(result);
// // //   } catch (err) {
// // //     next(err);
// // //   }
// // // }

// // // export async function saveTicketHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   try {
// // //     const device = getDevice(req);
// // //     const pkg = getPackage(req);
// // //     const result = await readerGatewayService.saveTicket(device, pkg);
// // //     logReaderCall("SAVE_TICKET", device, pkg, result);
// // //     res.json(result);
// // //   } catch (err) {
// // //     next(err);
// // //   }
// // // }

// // // src/controllers/readerGateway.controller.ts
// // import { Request, Response, NextFunction } from "express";
// // import readerGatewayService from "../services/readerGateway.service";
// // import logger from "../config/logger.config";

// // const getDevice = (req: Request) => (req as any).readerDevice;
// // const getPackage = (req: Request) => (req as any).readerPackage;

// // // Logs every reader-gateway call, request AND response, so a vendor
// // // support request ("check your GET_BPARAM logs") is actually
// // // answerable. Goes to console and to logs/*.log via the existing
// // // Winston DailyRotateFile transport.
// // function logReaderCall(
// //   eventName: string,
// //   device: unknown,
// //   reqPackage: unknown,
// //   response: unknown,
// // ) {
// //   logger.info(`[ReaderGateway] ${eventName}`, {
// //     deviceId: (device as any)?.deviceId,
// //     request: reqPackage,
// //     response,
// //   });
// // }

// // export async function getTimeHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   try {
// //     const result = readerGatewayService.getTime();
// //     logReaderCall("GET_TIME", null, null, result);
// //     res.json(result);
// //   } catch (err) {
// //     next(err);
// //   }
// // }

// // export async function devInfoHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   try {
// //     const device = getDevice(req);
// //     const result = readerGatewayService.getDeviceInfo(device);
// //     logReaderCall("DEV_INFO", device, getPackage(req), result);
// //     res.json(result);
// //   } catch (err) {
// //     next(err);
// //   }
// // }

// // export async function getBusinessParamsHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   try {
// //     const device = getDevice(req);
// //     const result = readerGatewayService.getBusinessParams(device);
// //     logReaderCall("GET_BPARAM", device, getPackage(req), result);
// //     res.json(result);
// //   } catch (err) {
// //     next(err);
// //   }
// // }

// // export async function cardSwipeHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   try {
// //     const device = getDevice(req);
// //     const pkg = getPackage(req);
// //     const result = await readerGatewayService.cardSwipe(device, pkg);
// //     logReaderCall("CARD_SWIPE", device, pkg, result);
// //     res.json(result);
// //   } catch (err) {
// //     next(err);
// //   }
// // }

// // export async function confirmPlayHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   try {
// //     const device = getDevice(req);
// //     const pkg = getPackage(req);
// //     const result = await readerGatewayService.confirmPlay(device, pkg);
// //     logReaderCall("CONFIRM_PLAY", device, pkg, result);
// //     res.json(result);
// //   } catch (err) {
// //     next(err);
// //   }
// // }

// // export async function winTicketsHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   try {
// //     const device = getDevice(req);
// //     const pkg = getPackage(req);
// //     const result = await readerGatewayService.winTickets(device, pkg);
// //     logReaderCall("WIN_TICKETS", device, pkg, result);
// //     res.json(result);
// //   } catch (err) {
// //     next(err);
// //   }
// // }

// // export async function saveTicketHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   try {
// //     const device = getDevice(req);
// //     const pkg = getPackage(req);
// //     const result = await readerGatewayService.saveTicket(device, pkg);
// //     logReaderCall("SAVE_TICKET", device, pkg, result);
// //     res.json(result);
// //   } catch (err) {
// //     next(err);
// //   }
// // }

// // // NEW - getDeviceTheme goes through the standard signed-POST path
// // // (device lookup + sign verification), same as CARD_SWIPE etc. -
// // // unlike DownloadImg/getUpdateFile below, the vendor doc's
// // // getDeviceTheme request DOES carry a package/timestamp/sign, so it
// // // stays behind verifyDeviceSign in the router.
// // export async function getDeviceThemeHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   try {
// //     const device = getDevice(req);
// //     const pkg = getPackage(req);
// //     const result = await readerGatewayService.getDeviceTheme(device, pkg);
// //     logReaderCall("getDeviceTheme", device, pkg, result);
// //     res.json(result);
// //   } catch (err) {
// //     next(err);
// //   }
// // }

// // // NEW - DownloadImg responds with a raw byte-stream ("流文件" in the
// // // doc), NOT the return_code/result/sign JSON envelope every other
// // // event uses. No device lookup here at all - the doc's own example
// // // URL carries no deviceId, and downloadImg() looks the file up by
// // // filename alone (see the service's comment on why that's safe).
// // // export async function downloadImgHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   try {
// // //     const name = String(req.query.name ?? "");
// // //     const type = Number(req.query.type ?? 0);
// // //     logger.info(`[ReaderGateway] DownloadImg`, { name, type });

// // //     const file = await readerGatewayService.downloadImg({ name, type });
// // //     if (!file) {
// // //       res.status(404).end();
// // //       return;
// // //     }
// // //     res.set("Content-Type", file.contentType);
// // //     res.send(file.buffer);
// // //   } catch (err) {
// // //     next(err);
// // //   }
// // // }
// // export async function downloadImgHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   try {
// //     const name = String(req.query.name ?? "");
// //     const type = Number(req.query.type ?? 0);

// //     const file = await readerGatewayService.downloadImg({ name, type });

// //     // FIXED - now logs whether the lookup actually succeeded, and
// //     // the resulting byte-size/content-type - without this, a 404
// //     // (asset row missing, or Cloudinary fetch failing) looked
// //     // identical in the logs to a genuine success.
// //     logger.info(`[ReaderGateway] DownloadImg`, {
// //       name,
// //       type,
// //       found: !!file,
// //       contentType: file?.contentType,
// //       bytes: file?.buffer?.length,
// //     });

// //     if (!file) {
// //       res.status(404).end();
// //       return;
// //     }
// //     res.set("Content-Type", file.contentType);
// //     res.send(file.buffer);
// //   } catch (err) {
// //     next(err);
// //   }
// // }

// // // NEW - getUpdateFile is also a raw byte-stream response, chunked -
// // // Content-Range tells the reader how much of the whole file this
// // // response chunk represents relative to the requested offset/len.
// // export async function getUpdateFileHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   try {
// //     const deviceId = String(req.query.deviceId ?? "");
// //     const currver = String(req.query.currver ?? "");
// //     const offset = Number(req.query.offset ?? 0);
// //     const len = Number(req.query.len ?? 0);
// //     logger.info(`[ReaderGateway] getUpdateFile`, {
// //       deviceId,
// //       currver,
// //       offset,
// //       len,
// //     });

// //     const file = await readerGatewayService.getUpdateFile({
// //       deviceId,
// //       currver,
// //       offset,
// //       len,
// //     });
// //     if (!file) {
// //       res.status(404).end();
// //       return;
// //     }
// //     res.set("Content-Type", "application/octet-stream");
// //     res.set(
// //       "Content-Range",
// //       `bytes ${offset}-${offset + file.buffer.length - 1}/${file.totalSize}`,
// //     );
// //     res.status(206).send(file.buffer);
// //   } catch (err) {
// //     next(err);
// //   }
// // }

// // src/controllers/readerGateway.controller.ts
// import { Request, Response, NextFunction } from "express";
// import readerGatewayService from "../services/readerGateway.service";
// import logger from "../config/logger.config";

// const getDevice = (req: Request) => (req as any).readerDevice;
// const getPackage = (req: Request) => (req as any).readerPackage;

// // Logs every reader-gateway call, request AND response, so a vendor
// // support request ("check your GET_BPARAM logs") is actually
// // answerable. Goes to console and to logs/*.log via the existing
// // Winston DailyRotateFile transport.
// function logReaderCall(
//   eventName: string,
//   device: unknown,
//   reqPackage: unknown,
//   response: unknown,
// ) {
//   logger.info(`[ReaderGateway] ${eventName}`, {
//     deviceId: (device as any)?.deviceId,
//     request: reqPackage,
//     response,
//   });
// }

// export async function getTimeHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   try {
//     const result = readerGatewayService.getTime();
//     logReaderCall("GET_TIME", null, null, result);
//     res.json(result);
//   } catch (err) {
//     next(err);
//   }
// }

// export async function devInfoHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   try {
//     const device = getDevice(req);
//     const result = readerGatewayService.getDeviceInfo(device);
//     logReaderCall("DEV_INFO", device, getPackage(req), result);
//     res.json(result);
//   } catch (err) {
//     next(err);
//   }
// }

// export async function getBusinessParamsHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   try {
//     const device = getDevice(req);
//     const result = readerGatewayService.getBusinessParams(device);
//     logReaderCall("GET_BPARAM", device, getPackage(req), result);
//     res.json(result);
//   } catch (err) {
//     next(err);
//   }
// }

// export async function cardSwipeHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   try {
//     const device = getDevice(req);
//     const pkg = getPackage(req);
//     const result = await readerGatewayService.cardSwipe(device, pkg);
//     logReaderCall("CARD_SWIPE", device, pkg, result);
//     res.json(result);
//   } catch (err) {
//     next(err);
//   }
// }

// export async function confirmPlayHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   try {
//     const device = getDevice(req);
//     const pkg = getPackage(req);
//     const result = await readerGatewayService.confirmPlay(device, pkg);
//     logReaderCall("CONFIRM_PLAY", device, pkg, result);
//     res.json(result);
//   } catch (err) {
//     next(err);
//   }
// }

// export async function winTicketsHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   try {
//     const device = getDevice(req);
//     const pkg = getPackage(req);
//     const result = await readerGatewayService.winTickets(device, pkg);
//     logReaderCall("WIN_TICKETS", device, pkg, result);
//     res.json(result);
//   } catch (err) {
//     next(err);
//   }
// }

// export async function saveTicketHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   try {
//     const device = getDevice(req);
//     const pkg = getPackage(req);
//     const result = await readerGatewayService.saveTicket(device, pkg);
//     logReaderCall("SAVE_TICKET", device, pkg, result);
//     res.json(result);
//   } catch (err) {
//     next(err);
//   }
// }

// // getDeviceTheme goes through the standard signed-POST path (device
// // lookup + sign verification), same as CARD_SWIPE etc. - unlike
// // DownloadImg/getUpdateFile below, the vendor doc's getDeviceTheme
// // request DOES carry a package/timestamp/sign, so it stays behind
// // verifyDeviceSign in the router.
// export async function getDeviceThemeHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   try {
//     const device = getDevice(req);
//     const pkg = getPackage(req);
//     const result = await readerGatewayService.getDeviceTheme(device, pkg);
//     logReaderCall("getDeviceTheme", device, pkg, result);
//     res.json(result);
//   } catch (err) {
//     next(err);
//   }
// }

// // DownloadImg responds with a raw byte-stream ("流文件" in the doc),
// // NOT the return_code/result/sign JSON envelope every other event
// // uses. No device lookup here at all - the doc's own example URL
// // carries no deviceId, and downloadImg() looks the file up by
// // filename alone (see the service's comment on why that's safe).
// // export async function downloadImgHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   try {
// //     const name = String(req.query.name ?? "");
// //     const type = Number(req.query.type ?? 0);

// //     const file = await readerGatewayService.downloadImg({ name, type });

// //     // Logs whether the lookup actually succeeded, and the resulting
// //     // byte-size/content-type - without this, a 404 (asset row
// //     // missing, or S3 fetch failing) looked identical in the logs to
// //     // a genuine success.
// //     logger.info(`[ReaderGateway] DownloadImg`, {
// //       name,
// //       type,
// //       found: !!file,
// //       contentType: file?.contentType,
// //       bytes: file?.buffer?.length,
// //     });

// //     if (!file) {
// //       res.status(404).end();
// //       return;
// //     }
// //     res.set("Content-Type", file.contentType);
// //     // FIXED - the actual root cause: without this, Express's
// //     // compression() middleware could gzip this binary response. Our
// //     // own byte-count logging above happens BEFORE compression runs,
// //     // so it always looked correct even though the physical reader -
// //     // a minimal embedded HTTP client that can't decode gzip - was
// //     // silently receiving corrupted bytes and discarding the file.
// //     // This header tells server.ts's compression filter to skip
// //     // compressing this specific response entirely.
// //     res.set("x-no-compression", "1");
// //     res.send(file.buffer);
// //   } catch (err) {
// //     next(err);
// //   }
// // }

// // export async function downloadImgHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const startedAt = Date.now();
// //   try {
// //     const name = String(req.query.name ?? "");
// //     const type = Number(req.query.type ?? 0);
// //     const rangeHeader = req.headers.range;

// //     const file = await readerGatewayService.downloadImg({ name, type });

// //     logger.info(`[ReaderGateway] DownloadImg`, {
// //       name,
// //       type,
// //       found: !!file,
// //       contentType: file?.contentType,
// //       bytes: file?.buffer?.length,
// //       rangeHeader: rangeHeader || "NONE",
// //       durationMs: Date.now() - startedAt,
// //     });

// //     if (!file) {
// //       res.status(404).end();
// //       return;
// //     }

// //     // FIXED - always respond with the SAME 206 + Content-Range shape
// //     // getUpdateFile uses for firmware, even when the reader didn't
// //     // send an explicit Range header. The reader's progress-bar
// //     // reported staying stuck at 0% despite the file downloading
// //     // correctly (confirmed via curl and server logs) - the working
// //     // theory is its progress-tracking is shared code with the
// //     // firmware-update path, and only ever reads the total size from
// //     // Content-Range's third number, never from a plain 200 response's
// //     // Content-Length.
// //     const total = file.buffer.length;
// //     res.status(206);
// //     res.set("Content-Type", file.contentType);
// //     res.set("Content-Range", `bytes 0-${total - 1}/${total}`);
// //     res.set("Accept-Ranges", "bytes");
// //     res.set("x-no-compression", "1");
// //     res.send(file.buffer);
// //   } catch (err) {
// //     next(err);
// //   }
// // }
// // export async function downloadImgHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const startedAt = Date.now();
// //   try {
// //     const name = String(req.query.name ?? "");
// //     const type = Number(req.query.type ?? 0);
// //     const offset = Number(req.query.offset ?? 0);
// //     const len = Number(req.query.len ?? 0);
// //     const rangeHeader = req.headers.range;

// //     const file = await readerGatewayService.downloadImg({
// //       name,
// //       type,
// //       offset,
// //       len,
// //     });

// //     logger.info(`[ReaderGateway] DownloadImg`, {
// //       name,
// //       type,
// //       offset,
// //       len,
// //       found: !!file,
// //       contentType: file?.contentType,
// //       chunkBytes: file?.buffer?.length,
// //       totalBytes: file?.totalSize,
// //       rangeHeader: rangeHeader || "NONE",
// //       durationMs: Date.now() - startedAt,
// //     });

// //     if (!file) {
// //       res.status(404).end();
// //       return;
// //     }

// //     // FIXED - now slices to exactly what the reader asked for
// //     // (offset/len), instead of always sending the whole file. Both
// //     // Content-Range and X-File-Size describe THIS chunk, not the
// //     // full asset - X-File-Size is what the vendor's device firmware
// //     // actually reads to validate the download, per their support
// //     // reply (it doesn't trust Content-Length for this).
// //     const chunkLen = file.buffer.length;
// //     const rangeEnd = offset + chunkLen - 1;

// //     res.status(206);
// //     res.set("Content-Type", file.contentType);
// //     res.set("Content-Range", `bytes ${offset}-${rangeEnd}/${file.totalSize}`);
// //     res.set("Accept-Ranges", "bytes");
// //     res.set("X-File-Size", String(chunkLen));
// //     res.set("x-no-compression", "1");
// //     res.send(file.buffer);
// //   } catch (err) {
// //     next(err);
// //   }
// // }
// export async function downloadImgHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const startedAt = Date.now();

//   try {
//     const name = String(req.query.name ?? "");
//     const type = Number(req.query.type ?? 0);
//     const offset = Number(req.query.offset ?? 0);
//     const len = Number(req.query.len ?? 0);

//     // Validate required parameters.
//     if (!name) {
//       res.status(400).json({
//         return_code: 1,
//         return_msg: "Missing image name",
//       });
//       return;
//     }

//     if (
//       !Number.isFinite(offset) ||
//       !Number.isFinite(len) ||
//       offset < 0 ||
//       len <= 0
//     ) {
//       res.status(400).json({
//         return_code: 1,
//         return_msg: "Invalid offset or len",
//       });
//       return;
//     }

//     /*
//      * The reader uses its own offset/len based download protocol.
//      * We therefore pass both values to the service.
//      */
//     const file = await readerGatewayService.downloadImg({
//       name,
//       type,
//       offset,
//       len,
//     });

//     logger.info(`[ReaderGateway] DownloadImg`, {
//       name,
//       type,
//       offset,
//       requestedLen: len,
//       found: !!file,
//       contentType: file?.contentType,
//       chunkBytes: file?.buffer?.length,
//       totalFileSize: file?.totalSize,
//       durationMs: Date.now() - startedAt,
//     });

//     if (!file) {
//       res.status(404).end();
//       return;
//     };

//     res.status(200);

//     res.set("Content-Type", file.contentType);

//     res.set("X-File-Size", String(file.totalSize));

//     res.set("x-no-compression", "1");
//     res.removeHeader("Content-Length");

//     res.send(file.buffer);
//   } catch (err) {
//     next(err);
//   }
// }
// // getUpdateFile is also a raw byte-stream response, chunked -
// // Content-Range tells the reader how much of the whole file this
// // response chunk represents relative to the requested offset/len.
// export async function getUpdateFileHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   try {
//     const deviceId = String(req.query.deviceId ?? "");
//     const currver = String(req.query.currver ?? "");
//     const offset = Number(req.query.offset ?? 0);
//     const len = Number(req.query.len ?? 0);
//     logger.info(`[ReaderGateway] getUpdateFile`, {
//       deviceId,
//       currver,
//       offset,
//       len,
//     });

//     const file = await readerGatewayService.getUpdateFile({
//       deviceId,
//       currver,
//       offset,
//       len,
//     });
//     if (!file) {
//       res.status(404).end();
//       return;
//     }
//     res.set("Content-Type", "application/octet-stream");
//     res.set(
//       "Content-Range",
//       `bytes ${offset}-${offset + file.buffer.length - 1}/${file.totalSize}`,
//     );
//     // NEW - same fix as downloadImgHandler above. Firmware chunks
//     // are binary too, and compressing an already-binary chunked
//     // response risks the same silent-corruption issue for the
//     // reader's embedded HTTP client.
//     res.set("x-no-compression", "1");
//     res.status(206).send(file.buffer);
//   } catch (err) {
//     next(err);
//   }
// }

// // // // src/controllers/readerGateway.controller.ts
// // // import { Request, Response, NextFunction } from "express";
// // // import readerGatewayService from "../services/readerGateway.service";

// // // const getDevice = (req: Request) => (req as any).readerDevice;
// // // const getPackage = (req: Request) => (req as any).readerPackage;

// // // export async function getTimeHandler(req: Request, res: Response, next: NextFunction) {
// // //   try { res.json(readerGatewayService.getTime()); } catch (err) { next(err); }
// // // }
// // // export async function devInfoHandler(req: Request, res: Response, next: NextFunction) {
// // //   try { res.json(readerGatewayService.getDeviceInfo(getDevice(req))); } catch (err) { next(err); }
// // // }
// // // export async function getBusinessParamsHandler(req: Request, res: Response, next: NextFunction) {
// // //   try { res.json(readerGatewayService.getBusinessParams(getDevice(req))); } catch (err) { next(err); }
// // // }
// // // export async function cardSwipeHandler(req: Request, res: Response, next: NextFunction) {
// // //   try { res.json(await readerGatewayService.cardSwipe(getDevice(req), getPackage(req))); } catch (err) { next(err); }
// // // }
// // // export async function confirmPlayHandler(req: Request, res: Response, next: NextFunction) {
// // //   try { res.json(await readerGatewayService.confirmPlay(getDevice(req), getPackage(req))); } catch (err) { next(err); }
// // // }
// // // export async function winTicketsHandler(req: Request, res: Response, next: NextFunction) {
// // //   try { res.json(await readerGatewayService.winTickets(getDevice(req), getPackage(req))); } catch (err) { next(err); }
// // // }
// // // export async function saveTicketHandler(req: Request, res: Response, next: NextFunction) {
// // //   try { res.json(await readerGatewayService.saveTicket(getDevice(req), getPackage(req))); } catch (err) { next(err); }
// // // }
// // // src/controllers/readerGateway.controller.ts
// // import { Request, Response, NextFunction } from "express";
// // import readerGatewayService from "../services/readerGateway.service";
// // import logger from "../config/logger.config";

// // const getDevice = (req: Request) => (req as any).readerDevice;
// // const getPackage = (req: Request) => (req as any).readerPackage;

// // // NEW - logs every reader-gateway call, request AND response, so a
// // // vendor support request ("check your GET_BPARAM logs") is actually
// // // answerable. Goes to console (visible in Railway's "Logs" tab / the
// // // `railway logs` CLI) and to logs/*.log via the existing Winston
// // // DailyRotateFile transport, no new logging infrastructure needed.
// // function logReaderCall(
// //   eventName: string,
// //   device: unknown,
// //   reqPackage: unknown,
// //   response: unknown,
// // ) {
// //   logger.info(`[ReaderGateway] ${eventName}`, {
// //     deviceId: (device as any)?.deviceId,
// //     request: reqPackage,
// //     response,
// //   });
// // }

// // export async function getTimeHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   try {
// //     const result = readerGatewayService.getTime();
// //     logReaderCall("GET_TIME", null, null, result);
// //     res.json(result);
// //   } catch (err) {
// //     next(err);
// //   }
// // }

// // export async function devInfoHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   try {
// //     const device = getDevice(req);
// //     const result = readerGatewayService.getDeviceInfo(device);
// //     logReaderCall("DEV_INFO", device, getPackage(req), result);
// //     res.json(result);
// //   } catch (err) {
// //     next(err);
// //   }
// // }

// // export async function getBusinessParamsHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   try {
// //     const device = getDevice(req);
// //     const result = readerGatewayService.getBusinessParams(device);
// //     // This is the one the vendor specifically asked about - logged
// //     // exactly like every other event, nothing special needed to view
// //     // it, just filter your log viewer for "GET_BPARAM".
// //     logReaderCall("GET_BPARAM", device, getPackage(req), result);
// //     res.json(result);
// //   } catch (err) {
// //     next(err);
// //   }
// // }

// // export async function cardSwipeHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   try {
// //     const device = getDevice(req);
// //     const pkg = getPackage(req);
// //     const result = await readerGatewayService.cardSwipe(device, pkg);
// //     logReaderCall("CARD_SWIPE", device, pkg, result);
// //     res.json(result);
// //   } catch (err) {
// //     next(err);
// //   }
// // }

// // export async function confirmPlayHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   try {
// //     const device = getDevice(req);
// //     const pkg = getPackage(req);
// //     const result = await readerGatewayService.confirmPlay(device, pkg);
// //     logReaderCall("CONFIRM_PLAY", device, pkg, result);
// //     res.json(result);
// //   } catch (err) {
// //     next(err);
// //   }
// // }

// // export async function winTicketsHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   try {
// //     const device = getDevice(req);
// //     const pkg = getPackage(req);
// //     const result = await readerGatewayService.winTickets(device, pkg);
// //     logReaderCall("WIN_TICKETS", device, pkg, result);
// //     res.json(result);
// //   } catch (err) {
// //     next(err);
// //   }
// // }

// // export async function saveTicketHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   try {
// //     const device = getDevice(req);
// //     const pkg = getPackage(req);
// //     const result = await readerGatewayService.saveTicket(device, pkg);
// //     logReaderCall("SAVE_TICKET", device, pkg, result);
// //     res.json(result);
// //   } catch (err) {
// //     next(err);
// //   }
// // }

// // src/controllers/readerGateway.controller.ts
// import { Request, Response, NextFunction } from "express";
// import readerGatewayService from "../services/readerGateway.service";
// import logger from "../config/logger.config";

// const getDevice = (req: Request) => (req as any).readerDevice;
// const getPackage = (req: Request) => (req as any).readerPackage;

// // Logs every reader-gateway call, request AND response, so a vendor
// // support request ("check your GET_BPARAM logs") is actually
// // answerable. Goes to console and to logs/*.log via the existing
// // Winston DailyRotateFile transport.
// function logReaderCall(
//   eventName: string,
//   device: unknown,
//   reqPackage: unknown,
//   response: unknown,
// ) {
//   logger.info(`[ReaderGateway] ${eventName}`, {
//     deviceId: (device as any)?.deviceId,
//     request: reqPackage,
//     response,
//   });
// }

// export async function getTimeHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   try {
//     const result = readerGatewayService.getTime();
//     logReaderCall("GET_TIME", null, null, result);
//     res.json(result);
//   } catch (err) {
//     next(err);
//   }
// }

// export async function devInfoHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   try {
//     const device = getDevice(req);
//     const result = readerGatewayService.getDeviceInfo(device);
//     logReaderCall("DEV_INFO", device, getPackage(req), result);
//     res.json(result);
//   } catch (err) {
//     next(err);
//   }
// }

// export async function getBusinessParamsHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   try {
//     const device = getDevice(req);
//     const result = readerGatewayService.getBusinessParams(device);
//     logReaderCall("GET_BPARAM", device, getPackage(req), result);
//     res.json(result);
//   } catch (err) {
//     next(err);
//   }
// }

// export async function cardSwipeHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   try {
//     const device = getDevice(req);
//     const pkg = getPackage(req);
//     const result = await readerGatewayService.cardSwipe(device, pkg);
//     logReaderCall("CARD_SWIPE", device, pkg, result);
//     res.json(result);
//   } catch (err) {
//     next(err);
//   }
// }

// export async function confirmPlayHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   try {
//     const device = getDevice(req);
//     const pkg = getPackage(req);
//     const result = await readerGatewayService.confirmPlay(device, pkg);
//     logReaderCall("CONFIRM_PLAY", device, pkg, result);
//     res.json(result);
//   } catch (err) {
//     next(err);
//   }
// }

// export async function winTicketsHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   try {
//     const device = getDevice(req);
//     const pkg = getPackage(req);
//     const result = await readerGatewayService.winTickets(device, pkg);
//     logReaderCall("WIN_TICKETS", device, pkg, result);
//     res.json(result);
//   } catch (err) {
//     next(err);
//   }
// }

// export async function saveTicketHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   try {
//     const device = getDevice(req);
//     const pkg = getPackage(req);
//     const result = await readerGatewayService.saveTicket(device, pkg);
//     logReaderCall("SAVE_TICKET", device, pkg, result);
//     res.json(result);
//   } catch (err) {
//     next(err);
//   }
// }

// // NEW - getDeviceTheme goes through the standard signed-POST path
// // (device lookup + sign verification), same as CARD_SWIPE etc. -
// // unlike DownloadImg/getUpdateFile below, the vendor doc's
// // getDeviceTheme request DOES carry a package/timestamp/sign, so it
// // stays behind verifyDeviceSign in the router.
// export async function getDeviceThemeHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   try {
//     const device = getDevice(req);
//     const pkg = getPackage(req);
//     const result = await readerGatewayService.getDeviceTheme(device, pkg);
//     logReaderCall("getDeviceTheme", device, pkg, result);
//     res.json(result);
//   } catch (err) {
//     next(err);
//   }
// }

// // NEW - DownloadImg responds with a raw byte-stream ("流文件" in the
// // doc), NOT the return_code/result/sign JSON envelope every other
// // event uses. No device lookup here at all - the doc's own example
// // URL carries no deviceId, and downloadImg() looks the file up by
// // filename alone (see the service's comment on why that's safe).
// // export async function downloadImgHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   try {
// //     const name = String(req.query.name ?? "");
// //     const type = Number(req.query.type ?? 0);
// //     logger.info(`[ReaderGateway] DownloadImg`, { name, type });

// //     const file = await readerGatewayService.downloadImg({ name, type });
// //     if (!file) {
// //       res.status(404).end();
// //       return;
// //     }
// //     res.set("Content-Type", file.contentType);
// //     res.send(file.buffer);
// //   } catch (err) {
// //     next(err);
// //   }
// // }
// export async function downloadImgHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   try {
//     const name = String(req.query.name ?? "");
//     const type = Number(req.query.type ?? 0);

//     const file = await readerGatewayService.downloadImg({ name, type });

//     // FIXED - now logs whether the lookup actually succeeded, and
//     // the resulting byte-size/content-type - without this, a 404
//     // (asset row missing, or Cloudinary fetch failing) looked
//     // identical in the logs to a genuine success.
//     logger.info(`[ReaderGateway] DownloadImg`, {
//       name,
//       type,
//       found: !!file,
//       contentType: file?.contentType,
//       bytes: file?.buffer?.length,
//     });

//     if (!file) {
//       res.status(404).end();
//       return;
//     }
//     res.set("Content-Type", file.contentType);
//     res.send(file.buffer);
//   } catch (err) {
//     next(err);
//   }
// }

// // NEW - getUpdateFile is also a raw byte-stream response, chunked -
// // Content-Range tells the reader how much of the whole file this
// // response chunk represents relative to the requested offset/len.
// export async function getUpdateFileHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   try {
//     const deviceId = String(req.query.deviceId ?? "");
//     const currver = String(req.query.currver ?? "");
//     const offset = Number(req.query.offset ?? 0);
//     const len = Number(req.query.len ?? 0);
//     logger.info(`[ReaderGateway] getUpdateFile`, {
//       deviceId,
//       currver,
//       offset,
//       len,
//     });

//     const file = await readerGatewayService.getUpdateFile({
//       deviceId,
//       currver,
//       offset,
//       len,
//     });
//     if (!file) {
//       res.status(404).end();
//       return;
//     }
//     res.set("Content-Type", "application/octet-stream");
//     res.set(
//       "Content-Range",
//       `bytes ${offset}-${offset + file.buffer.length - 1}/${file.totalSize}`,
//     );
//     res.status(206).send(file.buffer);
//   } catch (err) {
//     next(err);
//   }
// }

// src/controllers/readerGateway.controller.ts
import { Request, Response, NextFunction } from "express";
import readerGatewayService from "../services/readerGateway.service";
import logger from "../config/logger.config";

const getDevice = (req: Request) => (req as any).readerDevice;
const getPackage = (req: Request) => (req as any).readerPackage;

// Logs every reader-gateway call, request AND response, so a vendor
// support request ("check your GET_BPARAM logs") is actually
// answerable. Goes to console and to logs/*.log via the existing
// Winston DailyRotateFile transport.
function logReaderCall(
  eventName: string,
  device: unknown,
  reqPackage: unknown,
  response: unknown,
) {
  logger.info(`[ReaderGateway] ${eventName}`, {
    deviceId: (device as any)?.deviceId,
    request: reqPackage,
    response,
  });
}

export async function getTimeHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const result = readerGatewayService.getTime();
    logReaderCall("GET_TIME", null, null, result);
    res.json(result);
  } catch (err) {
    next(err);
  }
}

export async function devInfoHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const device = getDevice(req);
    const pkg = getPackage(req);
    // FIXED - getDeviceInfo is now async (it writes the device's
    // reported firmware version when the request carries one) - this
    // was a bare, un-awaited call before, which happened to still
    // "work" only because the function was synchronous and had no DB
    // write to wait for. Confirmed this call site is the ONLY place
    // in the codebase that calls getDeviceInfo before changing it.
    const result = await readerGatewayService.getDeviceInfo(device, pkg);
    logReaderCall("DEV_INFO", device, pkg, result);
    res.json(result);
  } catch (err) {
    next(err);
  }
}

export async function getBusinessParamsHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const device = getDevice(req);
    const result = await readerGatewayService.getBusinessParams(device);
    logReaderCall("GET_BPARAM", device, getPackage(req), result);
    res.json(result);
  } catch (err) {
    next(err);
  }
}

export async function cardSwipeHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const device = getDevice(req);
    const pkg = getPackage(req);
    const result = await readerGatewayService.cardSwipe(device, pkg);
    logReaderCall("CARD_SWIPE", device, pkg, result);
    res.json(result);
  } catch (err) {
    next(err);
  }
}

export async function confirmPlayHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const device = getDevice(req);
    const pkg = getPackage(req);
    const result = await readerGatewayService.confirmPlay(device, pkg);
    logReaderCall("CONFIRM_PLAY", device, pkg, result);
    res.json(result);
  } catch (err) {
    next(err);
  }
}

export async function winTicketsHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const device = getDevice(req);
    const pkg = getPackage(req);
    const result = await readerGatewayService.winTickets(device, pkg);
    logReaderCall("WIN_TICKETS", device, pkg, result);
    res.json(result);
  } catch (err) {
    next(err);
  }
}

export async function saveTicketHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const device = getDevice(req);
    const pkg = getPackage(req);
    const result = await readerGatewayService.saveTicket(device, pkg);
    logReaderCall("SAVE_TICKET", device, pkg, result);
    res.json(result);
  } catch (err) {
    next(err);
  }
}

// getDeviceTheme goes through the standard signed-POST path (device
// lookup + sign verification), same as CARD_SWIPE etc. - unlike
// DownloadImg/getUpdateFile below, the vendor doc's getDeviceTheme
// request DOES carry a package/timestamp/sign, so it stays behind
// verifyDeviceSign in the router.
export async function getDeviceThemeHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const device = getDevice(req);
    const pkg = getPackage(req);
    const result = await readerGatewayService.getDeviceTheme(device, pkg);
    logReaderCall("getDeviceTheme", device, pkg, result);
    res.json(result);
  } catch (err) {
    next(err);
  }
}

// DownloadImg responds with a raw byte-stream ("流文件" in the doc),
// NOT the return_code/result/sign JSON envelope every other event
// uses. No device lookup here at all - the doc's own example URL
// carries no deviceId, and downloadImg() looks the file up by
// filename alone (see the service's comment on why that's safe).
// export async function downloadImgHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   try {
//     const name = String(req.query.name ?? "");
//     const type = Number(req.query.type ?? 0);

//     const file = await readerGatewayService.downloadImg({ name, type });

//     // Logs whether the lookup actually succeeded, and the resulting
//     // byte-size/content-type - without this, a 404 (asset row
//     // missing, or S3 fetch failing) looked identical in the logs to
//     // a genuine success.
//     logger.info(`[ReaderGateway] DownloadImg`, {
//       name,
//       type,
//       found: !!file,
//       contentType: file?.contentType,
//       bytes: file?.buffer?.length,
//     });

//     if (!file) {
//       res.status(404).end();
//       return;
//     }
//     res.set("Content-Type", file.contentType);
//     // FIXED - the actual root cause: without this, Express's
//     // compression() middleware could gzip this binary response. Our
//     // own byte-count logging above happens BEFORE compression runs,
//     // so it always looked correct even though the physical reader -
//     // a minimal embedded HTTP client that can't decode gzip - was
//     // silently receiving corrupted bytes and discarding the file.
//     // This header tells server.ts's compression filter to skip
//     // compressing this specific response entirely.
//     res.set("x-no-compression", "1");
//     res.send(file.buffer);
//   } catch (err) {
//     next(err);
//   }
// }

// export async function downloadImgHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const startedAt = Date.now();
//   try {
//     const name = String(req.query.name ?? "");
//     const type = Number(req.query.type ?? 0);
//     const rangeHeader = req.headers.range;

//     const file = await readerGatewayService.downloadImg({ name, type });

//     logger.info(`[ReaderGateway] DownloadImg`, {
//       name,
//       type,
//       found: !!file,
//       contentType: file?.contentType,
//       bytes: file?.buffer?.length,
//       rangeHeader: rangeHeader || "NONE",
//       durationMs: Date.now() - startedAt,
//     });

//     if (!file) {
//       res.status(404).end();
//       return;
//     }

//     // FIXED - always respond with the SAME 206 + Content-Range shape
//     // getUpdateFile uses for firmware, even when the reader didn't
//     // send an explicit Range header. The reader's progress-bar
//     // reported staying stuck at 0% despite the file downloading
//     // correctly (confirmed via curl and server logs) - the working
//     // theory is its progress-tracking is shared code with the
//     // firmware-update path, and only ever reads the total size from
//     // Content-Range's third number, never from a plain 200 response's
//     // Content-Length.
//     const total = file.buffer.length;
//     res.status(206);
//     res.set("Content-Type", file.contentType);
//     res.set("Content-Range", `bytes 0-${total - 1}/${total}`);
//     res.set("Accept-Ranges", "bytes");
//     res.set("x-no-compression", "1");
//     res.send(file.buffer);
//   } catch (err) {
//     next(err);
//   }
// }
// export async function downloadImgHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const startedAt = Date.now();
//   try {
//     const name = String(req.query.name ?? "");
//     const type = Number(req.query.type ?? 0);
//     const offset = Number(req.query.offset ?? 0);
//     const len = Number(req.query.len ?? 0);
//     const rangeHeader = req.headers.range;

//     const file = await readerGatewayService.downloadImg({
//       name,
//       type,
//       offset,
//       len,
//     });

//     logger.info(`[ReaderGateway] DownloadImg`, {
//       name,
//       type,
//       offset,
//       len,
//       found: !!file,
//       contentType: file?.contentType,
//       chunkBytes: file?.buffer?.length,
//       totalBytes: file?.totalSize,
//       rangeHeader: rangeHeader || "NONE",
//       durationMs: Date.now() - startedAt,
//     });

//     if (!file) {
//       res.status(404).end();
//       return;
//     }

//     // FIXED - now slices to exactly what the reader asked for
//     // (offset/len), instead of always sending the whole file. Both
//     // Content-Range and X-File-Size describe THIS chunk, not the
//     // full asset - X-File-Size is what the vendor's device firmware
//     // actually reads to validate the download, per their support
//     // reply (it doesn't trust Content-Length for this).
//     const chunkLen = file.buffer.length;
//     const rangeEnd = offset + chunkLen - 1;

//     res.status(206);
//     res.set("Content-Type", file.contentType);
//     res.set("Content-Range", `bytes ${offset}-${rangeEnd}/${file.totalSize}`);
//     res.set("Accept-Ranges", "bytes");
//     res.set("X-File-Size", String(chunkLen));
//     res.set("x-no-compression", "1");
//     res.send(file.buffer);
//   } catch (err) {
//     next(err);
//   }
// }
export async function downloadImgHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const startedAt = Date.now();

  try {
    const name = String(req.query.name ?? "");
    const type = Number(req.query.type ?? 0);
    const offset = Number(req.query.offset ?? 0);
    const len = Number(req.query.len ?? 0);

    // Validate required parameters.
    if (!name) {
      res.status(400).json({
        return_code: 1,
        return_msg: "Missing image name",
      });
      return;
    }

    if (
      !Number.isFinite(offset) ||
      !Number.isFinite(len) ||
      offset < 0 ||
      len <= 0
    ) {
      res.status(400).json({
        return_code: 1,
        return_msg: "Invalid offset or len",
      });
      return;
    }

    /*
     * The reader uses its own offset/len based download protocol.
     * We therefore pass both values to the service.
     */
    const file = await readerGatewayService.downloadImg({
      name,
      type,
      offset,
      len,
    });

    logger.info(`[ReaderGateway] DownloadImg`, {
      name,
      type,
      offset,
      requestedLen: len,
      found: !!file,
      contentType: file?.contentType,
      chunkBytes: file?.buffer?.length,
      totalFileSize: file?.totalSize,
      durationMs: Date.now() - startedAt,
    });

    if (!file) {
      res.status(404).end();
      return;
    }

    res.status(200);

    res.set("Content-Type", file.contentType);

    res.set("X-File-Size", String(file.totalSize));

    res.set("x-no-compression", "1");
    res.removeHeader("Content-Length");

    res.send(file.buffer);
  } catch (err) {
    next(err);
  }
}
// getUpdateFile is also a raw byte-stream response, chunked -
// Content-Range tells the reader how much of the whole file this
// response chunk represents relative to the requested offset/len.
export async function getUpdateFileHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const deviceId = String(req.query.deviceId ?? "");
    const currver = String(req.query.currver ?? "");
    const offset = Number(req.query.offset ?? 0);
    const len = Number(req.query.len ?? 0);
    logger.info(`[ReaderGateway] getUpdateFile`, {
      deviceId,
      currver,
      offset,
      len,
    });

    const file = await readerGatewayService.getUpdateFile({
      deviceId,
      currver,
      offset,
      len,
    });
    if (!file) {
      res.status(404).end();
      return;
    }
    res.set("Content-Type", "application/octet-stream");
    res.set(
      "Content-Range",
      `bytes ${offset}-${offset + file.buffer.length - 1}/${file.totalSize}`,
    );
    // NEW - same fix as downloadImgHandler above. Firmware chunks
    // are binary too, and compressing an already-binary chunked
    // response risks the same silent-corruption issue for the
    // reader's embedded HTTP client.
    res.set("x-no-compression", "1");
    res.status(206).send(file.buffer);
  } catch (err) {
    next(err);
  }
}
