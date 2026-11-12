import { Request, Response, NextFunction } from "express";
import { StatusCodes } from "http-status-codes";
import cashHandoverService from "../services/cashHandover.service";
import { UnauthorizedError } from "../utils/errors/app.error";

function creatorOf(req: Request) {
  const tenantId = req.user?.tenantId;
  if (!tenantId)
    throw new UnauthorizedError("No tenant context on this request");
  return {
    tenantId,
    userId: req.user!.id,
    role: req.user!.role,
    locationIds: req.user!.locationIds ?? [],
  };
}

export async function listHandoversHandler(
  req: Request,
  res: Response,
  _next: NextFunction,
) {
  const r = await cashHandoverService.list(creatorOf(req), {
    status: req.query.status as string | undefined,
    locationId: req.query.locationId as string | undefined,
    page: req.query.page ? Number(req.query.page) : undefined,
    pageSize: req.query.pageSize ? Number(req.query.pageSize) : undefined,
  });
  // The client's axios layer keeps only `data` + `pagination`, so the
  // in-transit counters travel inside `data`.
  res.status(StatusCodes.OK).json({
    message: "Cash handovers retrieved",
    data: { entries: r.entries, stats: r.stats },
    pagination: {
      page: r.page,
      pageSize: r.pageSize,
      total: r.total,
      totalPages: Math.max(1, Math.ceil(r.total / r.pageSize)),
    },
    success: true,
  });
}

export async function createHandoverHandler(
  req: Request,
  res: Response,
  _next: NextFunction,
) {
  const b = req.body || {};
  const r = await cashHandoverService.create(creatorOf(req), {
    fromLocationId: b.fromLocationId,
    toLocationId: b.toLocationId,
    amount: typeof b.amount === "string" ? Number(b.amount) : b.amount,
    note: b.note,
    idempotencyKey: b.idempotencyKey,
  });
  res.status(r.duplicate ? StatusCodes.OK : StatusCodes.CREATED).json({
    message: r.duplicate
      ? "This handover was already created"
      : "Handover created - cash is now in transit",
    data: r.handover,
    success: true,
  });
}

export async function receiveHandoverHandler(
  req: Request,
  res: Response,
  _next: NextFunction,
) {
  const b = req.body || {};
  const row = await cashHandoverService.receive(
    creatorOf(req),
    String(req.params.id),
    {
      receivedAmount:
        typeof b.receivedAmount === "string"
          ? Number(b.receivedAmount)
          : b.receivedAmount,
      note: b.note,
    },
  );
  res
    .status(StatusCodes.OK)
    .json({ message: "Cash received", data: row, success: true });
}

export async function cancelHandoverHandler(
  req: Request,
  res: Response,
  _next: NextFunction,
) {
  const row = await cashHandoverService.cancel(
    creatorOf(req),
    String(req.params.id),
    (req.body || {}).reason,
  );
  res
    .status(StatusCodes.OK)
    .json({
      message: "Handover cancelled - cash returned",
      data: row,
      success: true,
    });
}
