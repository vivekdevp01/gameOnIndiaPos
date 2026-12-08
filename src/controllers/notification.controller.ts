import { Request, Response } from "express";
import { StatusCodes } from "http-status-codes";
import notificationService from "../services/notification.service";
import { BadRequestError } from "../utils/errors/app.error";

const ok = (res: Response, data: unknown, message = "OK"): void => {
  res.status(StatusCodes.OK).json({ message, data, success: true });
};
const audience = (req: Request) =>
  req.user!.scopeLevel === "platform" ? "support" : "client";

export async function listHandler(req: Request, res: Response) {
  const items = await notificationService.list(req.user!.id, {
    unreadOnly: req.query.unread === "1",
    limit: Number(req.query.limit),
    before: req.query.before ? String(req.query.before) : undefined,
  });
  ok(res, {
    items,
    unread: await notificationService.unreadCount(req.user!.id),
  });
}
export async function unreadCountHandler(req: Request, res: Response) {
  ok(res, { unread: await notificationService.unreadCount(req.user!.id) });
}
export async function markReadHandler(req: Request, res: Response) {
  const ids = Array.isArray(req.body?.ids)
    ? req.body.ids.map(String).slice(0, 100)
    : [];
  ok(res, await notificationService.markRead(req.user!.id, ids));
}
export async function markAllReadHandler(req: Request, res: Response) {
  ok(res, await notificationService.markAllRead(req.user!.id));
}
export async function getPrefsHandler(req: Request, res: Response) {
  ok(
    res,
    await notificationService.getPreferences(req.user!.id, audience(req)),
  );
}
export async function setPrefsHandler(req: Request, res: Response) {
  if (!Array.isArray(req.body?.items))
    throw new BadRequestError("items array required");
  ok(
    res,
    await notificationService.setPreferences(
      req.user!.id,
      audience(req),
      req.body.items,
    ),
    "Saved",
  );
}
