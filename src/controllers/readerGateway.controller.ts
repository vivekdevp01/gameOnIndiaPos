// src/controllers/readerGateway.controller.ts
import { Request, Response, NextFunction } from "express";
import readerGatewayService from "../services/readerGateway.service";

const getDevice = (req: Request) => (req as any).readerDevice;
const getPackage = (req: Request) => (req as any).readerPackage;

export async function getTimeHandler(req: Request, res: Response, next: NextFunction) {
  try { res.json(readerGatewayService.getTime()); } catch (err) { next(err); }
}
export async function devInfoHandler(req: Request, res: Response, next: NextFunction) {
  try { res.json(readerGatewayService.getDeviceInfo(getDevice(req))); } catch (err) { next(err); }
}
export async function getBusinessParamsHandler(req: Request, res: Response, next: NextFunction) {
  try { res.json(readerGatewayService.getBusinessParams(getDevice(req))); } catch (err) { next(err); }
}
export async function cardSwipeHandler(req: Request, res: Response, next: NextFunction) {
  try { res.json(await readerGatewayService.cardSwipe(getDevice(req), getPackage(req))); } catch (err) { next(err); }
}
export async function confirmPlayHandler(req: Request, res: Response, next: NextFunction) {
  try { res.json(await readerGatewayService.confirmPlay(getDevice(req), getPackage(req))); } catch (err) { next(err); }
}
export async function winTicketsHandler(req: Request, res: Response, next: NextFunction) {
  try { res.json(await readerGatewayService.winTickets(getDevice(req), getPackage(req))); } catch (err) { next(err); }
}
export async function saveTicketHandler(req: Request, res: Response, next: NextFunction) {
  try { res.json(await readerGatewayService.saveTicket(getDevice(req), getPackage(req))); } catch (err) { next(err); }
}