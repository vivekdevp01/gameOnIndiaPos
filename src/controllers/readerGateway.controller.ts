// // src/controllers/readerGateway.controller.ts
// import { Request, Response, NextFunction } from "express";
// import readerGatewayService from "../services/readerGateway.service";

// const getDevice = (req: Request) => (req as any).readerDevice;
// const getPackage = (req: Request) => (req as any).readerPackage;

// export async function getTimeHandler(req: Request, res: Response, next: NextFunction) {
//   try { res.json(readerGatewayService.getTime()); } catch (err) { next(err); }
// }
// export async function devInfoHandler(req: Request, res: Response, next: NextFunction) {
//   try { res.json(readerGatewayService.getDeviceInfo(getDevice(req))); } catch (err) { next(err); }
// }
// export async function getBusinessParamsHandler(req: Request, res: Response, next: NextFunction) {
//   try { res.json(readerGatewayService.getBusinessParams(getDevice(req))); } catch (err) { next(err); }
// }
// export async function cardSwipeHandler(req: Request, res: Response, next: NextFunction) {
//   try { res.json(await readerGatewayService.cardSwipe(getDevice(req), getPackage(req))); } catch (err) { next(err); }
// }
// export async function confirmPlayHandler(req: Request, res: Response, next: NextFunction) {
//   try { res.json(await readerGatewayService.confirmPlay(getDevice(req), getPackage(req))); } catch (err) { next(err); }
// }
// export async function winTicketsHandler(req: Request, res: Response, next: NextFunction) {
//   try { res.json(await readerGatewayService.winTickets(getDevice(req), getPackage(req))); } catch (err) { next(err); }
// }
// export async function saveTicketHandler(req: Request, res: Response, next: NextFunction) {
//   try { res.json(await readerGatewayService.saveTicket(getDevice(req), getPackage(req))); } catch (err) { next(err); }
// }
// src/controllers/readerGateway.controller.ts
import { Request, Response, NextFunction } from "express";
import readerGatewayService from "../services/readerGateway.service";
import logger from "../config/logger.config";

const getDevice = (req: Request) => (req as any).readerDevice;
const getPackage = (req: Request) => (req as any).readerPackage;

// NEW - logs every reader-gateway call, request AND response, so a
// vendor support request ("check your GET_BPARAM logs") is actually
// answerable. Goes to console (visible in Railway's "Logs" tab / the
// `railway logs` CLI) and to logs/*.log via the existing Winston
// DailyRotateFile transport, no new logging infrastructure needed.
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
    // This is the one the vendor specifically asked about - logged
    // exactly like every other event, nothing special needed to view
    // it, just filter your log viewer for "GET_BPARAM".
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
