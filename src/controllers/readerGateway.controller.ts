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
    const result = readerGatewayService.getDeviceInfo(device);
    logReaderCall("DEV_INFO", device, getPackage(req), result);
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
    const result = readerGatewayService.getBusinessParams(device);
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

export async function downloadImgHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const name = String(req.query.name ?? "");
    const type = Number(req.query.type ?? 0);
    // NEW - log whatever Range header the reader actually sends, so
    // we can confirm whether it's requesting chunked downloads even
    // for images (not just firmware).
    const rangeHeader = req.headers.range;

    const file = await readerGatewayService.downloadImg({ name, type });

    logger.info(`[ReaderGateway] DownloadImg`, {
      name,
      type,
      found: !!file,
      contentType: file?.contentType,
      bytes: file?.buffer?.length,
      rangeHeader, // NEW
    });

    if (!file) {
      res.status(404).end();
      return;
    }

    // FIXED - if the reader sends a Range header (matching its
    // getUpdateFile chunking behavior), honor it with a proper 206
    // Partial Content response instead of always returning the full
    // file as a 200 - a reader whose download logic is chunk-based
    // may otherwise never register the download as progressing.
    if (rangeHeader) {
      const match = /bytes=(\d+)-(\d+)?/.exec(rangeHeader);
      const start = match ? Number(match[1]) : 0;
      const end = match && match[2] ? Number(match[2]) : file.buffer.length - 1;
      const chunk = file.buffer.subarray(start, end + 1);

      res.status(206);
      res.set("Content-Type", file.contentType);
      res.set("Content-Range", `bytes ${start}-${end}/${file.buffer.length}`);
      res.set("Accept-Ranges", "bytes");
      res.set("x-no-compression", "1");
      res.send(chunk);
      return;
    }

    res.set("Content-Type", file.contentType);
    res.set("Accept-Ranges", "bytes");
    res.set("x-no-compression", "1");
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
