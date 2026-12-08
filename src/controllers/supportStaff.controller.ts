import { Request, Response } from "express";
import { StatusCodes } from "http-status-codes";
import supportService, {
  CANNED_REPLIES,
  StaffActor,
} from "../services/support.service";
import liveAccessService from "../services/liveAccess.service";
import { sendFile } from "./supportClient.controller";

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
export const liveStartHandler = handle(() => liveAccessService.start());
