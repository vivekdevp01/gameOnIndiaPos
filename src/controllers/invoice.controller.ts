import { Request, Response } from "express";
import { StatusCodes } from "http-status-codes";
import invoiceService from "../services/invoice.service";
import {
  CreateInvoiceDTO,
  ListInvoicesQueryDTO,
  UpdateInvoiceDTO,
  UpdateInvoiceStatusDTO,
} from "../dto/invoice.dto";
import { UnauthorizedError } from "../utils/errors/app.error";

function requireCreatorContext(req: Request) {
  const tenantId = req.user?.tenantId;
  if (!tenantId)
    throw new UnauthorizedError("No tenant context on this request");
  return { tenantId, userId: req.user!.id, role: req.user!.role };
}

export async function createInvoiceHandler(req: Request, res: Response) {
  const creator = requireCreatorContext(req);
  const result = await invoiceService.create(
    creator,
    req.body as CreateInvoiceDTO,
  );
  res
    .status(StatusCodes.CREATED)
    .json({ message: "Invoice created", data: result, success: true });
}

export async function updateInvoiceHandler(req: Request, res: Response) {
  const creator = requireCreatorContext(req);
  const result = await invoiceService.update(
    creator,
    req.params.id,
    req.body as UpdateInvoiceDTO,
  );
  res
    .status(StatusCodes.OK)
    .json({ message: "Invoice updated", data: result, success: true });
}

export async function issueInvoiceHandler(req: Request, res: Response) {
  const creator = requireCreatorContext(req);
  const result = await invoiceService.issue(creator, req.params.id);
  res
    .status(StatusCodes.OK)
    .json({ message: "Invoice issued", data: result, success: true });
}

export async function deleteInvoiceHandler(req: Request, res: Response) {
  const creator = requireCreatorContext(req);
  await invoiceService.remove(creator, req.params.id);
  res
    .status(StatusCodes.OK)
    .json({ message: "Invoice deleted", success: true });
}

export async function getInvoiceHandler(req: Request, res: Response) {
  const creator = requireCreatorContext(req);
  const result = await invoiceService.getById(creator, req.params.id);
  res
    .status(StatusCodes.OK)
    .json({ message: "Invoice found", data: result, success: true });
}

export async function listInvoicesHandler(req: Request, res: Response) {
  const creator = requireCreatorContext(req);
  const result = await invoiceService.list(
    creator,
    req.query as unknown as ListInvoicesQueryDTO,
  );
  res
    .status(StatusCodes.OK)
    .json({ message: "Invoices found", data: result, success: true });
}

export async function updateInvoiceStatusHandler(req: Request, res: Response) {
  const creator = requireCreatorContext(req);
  const result = await invoiceService.updateStatus(
    creator,
    req.params.id,
    req.body as UpdateInvoiceStatusDTO,
  );
  res
    .status(StatusCodes.OK)
    .json({ message: "Invoice status updated", data: result, success: true });
}
