import { Request, Response } from "express";
import { StatusCodes } from "http-status-codes";
import supportService, {
  CANNED_REPLIES,
  StaffActor,
} from "../services/support.service";
import liveAccessService from "../services/liveAccess.service";
import { sendFile } from "./supportClient.controller";
import supportSecretService from "../services/supportSecret.service";
import supportAuditService from "../services/supportAudit.service";
import { getIceServers } from "../utils/webrtcIce";

const staff = (req: Request): StaffActor => ({
  id: req.user!.id,
  role: req.user!.role,
});
const files = (req: Request) =>
  (req.files as Express.Multer.File[] | undefined) ?? [];
const id = (req: Request, k = "id") => String(req.params[k]);

/** One tiny wrapper so every handler answers in the app's {message,data,success} shape. */
const handle =
  (
    fn: (req: Request) => Promise<unknown> | unknown,
    message = "OK",
    status = StatusCodes.OK,
  ) =>
  async (req: Request, res: Response): Promise<void> => {
    const data = await fn(req);
    res.status(status).json({ message, data, success: true });
  };

export const countersHandler = handle((r) =>
  supportService.staffCounters(staff(r)),
);
export const listHandler = handle((r) =>
  supportService.listForStaff(staff(r), r.query),
);
export const getHandler = handle((r) =>
  supportService.getForStaff(staff(r), id(r)),
);
export const replyHandler = handle(
  (r) => supportService.replyAsStaff(staff(r), id(r), r.body, files(r)),
  "Sent",
);
export const assignHandler = handle(
  (r) => supportService.assign(staff(r), id(r), r.body?.assigneeId ?? null),
  "Assigned",
);
export const updateHandler = handle(
  (r) => supportService.updateMeta(staff(r), id(r), r.body),
  "Updated",
);
export const teamHandler = handle(() => supportService.team());
export const cannedHandler = handle(() => CANNED_REPLIES);
export const revokeFileHandler = handle(
  (r) => supportService.revokeFile(staff(r), id(r, "fileId")),
  "File removed",
);

export async function downloadFileHandler(
  req: Request,
  res: Response,
): Promise<void> {
  const { file, stream } = await supportService.openFileForStaff(
    id(req, "fileId"),
    staff(req),
    req.query.download === "1",
  );
  sendFile(res, file, stream, req.query.download === "1");
}

/* ---- live access (support's side) ---- */
export const liveRequestHandler = handle(
  (r) => liveAccessService.request(staff(r), id(r), r.body),
  "Live access requested",
  StatusCodes.CREATED,
);
export const liveForTicketHandler = handle((r) =>
  liveAccessService.listForTicket(id(r)),
);
export const liveEndHandler = handle(
  (r) => liveAccessService.cancelOrEndAsStaff(staff(r), id(r, "sid")),
  "Done",
);
export const liveEventsHandler = handle((r) =>
  liveAccessService.events(id(r, "sid")),
);
export const liveAllHandler = handle((r) =>
  liveAccessService.allSessions(r.query),
);
export const liveStartHandler = handle(
  (r) => liveAccessService.start(staff(r), id(r, "sid")),
  "Client notified",
);

/* ---- Batch 2: seen tick, secure items, audit, ICE ---- */
export const seenHandler = handle(async (r) => {
  await supportService.ticketForStaff(id(r));
  return { at: await supportService.markSeen("support", id(r)) };
});
const secretActor = async (r: Request) => ({
  side: "support" as const,
  id: r.user!.id,
  ticket: await supportService.ticketForStaff(id(r)),
});
export const secretsListHandler = handle(async (r) =>
  supportSecretService.list(await secretActor(r)),
);
export const secretsCreateHandler = handle(
  async (r) => supportSecretService.create(await secretActor(r), r.body),
  "Shared securely",
  StatusCodes.CREATED,
);
export async function secretRevealHandler(
  req: Request,
  res: Response,
): Promise<void> {
  res.set("Cache-Control", "no-store");
  const data = await supportSecretService.reveal(
    await secretActor(req),
    id(req, "sid"),
  );
  res.status(StatusCodes.OK).json({ message: "OK", data, success: true });
}
export const secretRevokeHandler = handle(
  async (r) => supportSecretService.revoke(await secretActor(r), id(r, "sid")),
  "Taken back",
);
export const auditHandler = handle((r) =>
  supportAuditService.listForTicket(id(r)),
);
export const liveIceHandler = handle((r) => ({
  iceServers: getIceServers(r.user!.id),
}));
