import { Request, Response } from "express";
import { StatusCodes } from "http-status-codes";
import supportService, { ClientActor } from "../services/support.service";
import liveAccessService from "../services/liveAccess.service";
import { BadRequestError } from "../utils/errors/app.error";

const ok = (res: Response, data: unknown, message = "OK"): void => {
  res.status(StatusCodes.OK).json({ message, data, success: true });
};

function actor(req: Request): ClientActor {
  return {
    id: req.user!.id,
    tenantId: req.user!.tenantId!,
    role: req.user!.role,
    locationIds: req.user!.locationIds ?? [],
  };
}
const files = (req: Request) =>
  (req.files as Express.Multer.File[] | undefined) ?? [];

function parseContext(body: any) {
  if (typeof body?.context === "string") {
    try {
      return JSON.parse(body.context);
    } catch {
      return {};
    }
  }
  return body?.context;
}

export async function metaHandler(req: Request, res: Response) {
  ok(res, await supportService.clientMeta(actor(req)));
}
export async function listTicketsHandler(req: Request, res: Response) {
  ok(res, await supportService.listForClient(actor(req), req.query));
}
export async function createTicketHandler(req: Request, res: Response) {
  const data = await supportService.createTicket(
    actor(req),
    { ...req.body, context: parseContext(req.body) },
    files(req),
  );
  res
    .status(StatusCodes.CREATED)
    .json({ message: "Ticket created", data, success: true });
}
export async function getTicketHandler(req: Request, res: Response) {
  ok(
    res,
    await supportService.getTicketForClient(actor(req), String(req.params.id)),
  );
}
export async function replyHandler(req: Request, res: Response) {
  ok(
    res,
    await supportService.replyAsClient(
      actor(req),
      String(req.params.id),
      req.body,
      files(req),
    ),
    "Reply sent",
  );
}
export async function closeHandler(req: Request, res: Response) {
  ok(
    res,
    await supportService.closeAsClient(actor(req), String(req.params.id)),
    "Ticket closed",
  );
}
export async function reopenHandler(req: Request, res: Response) {
  ok(
    res,
    await supportService.reopenAsClient(actor(req), String(req.params.id)),
    "Ticket reopened",
  );
}

export async function downloadFileHandler(req: Request, res: Response) {
  const { file, stream } = await supportService.openFileForClient(
    actor(req),
    String(req.params.fileId),
  );
  sendFile(res, file, stream, req.query.download === "1");
}

export function sendFile(
  res: Response,
  file: any,
  stream: NodeJS.ReadableStream,
  forceDownload: boolean,
) {
  const inline =
    file.mimeType.startsWith("image/") || file.mimeType === "application/pdf";
  const safeName = encodeURIComponent(file.fileName);
  res.set({
    "Content-Type": file.mimeType,
    "Content-Disposition": `${inline && !forceDownload ? "inline" : "attachment"}; filename*=UTF-8''${safeName}`,
    "Cache-Control": "private, no-store",
    "X-Content-Type-Options": "nosniff",
    "Content-Security-Policy":
      "default-src 'none'; img-src 'self' data:; style-src 'unsafe-inline'; sandbox",
  });
  stream.on("error", () => {
    if (!res.headersSent) res.status(404).end();
    else res.end();
  });
  stream.pipe(res);
}

/* ---- live access (client's side) ---- */
export async function liveListHandler(req: Request, res: Response) {
  ok(res, await liveAccessService.listForClient(actor(req), req.query));
}
export async function liveDecideHandler(req: Request, res: Response) {
  const action = String(req.params.action);
  if (action !== "approve" && action !== "decline")
    throw new BadRequestError("Unknown action");
  ok(
    res,
    await liveAccessService.decide(
      actor(req),
      String(req.params.id),
      action === "approve",
      req.body?.note,
    ),
    action === "approve" ? "Live access approved" : "Live access declined",
  );
}
export async function liveStopHandler(req: Request, res: Response) {
  ok(
    res,
    await liveAccessService.revoke(actor(req), String(req.params.id)),
    "Live access stopped",
  );
}
