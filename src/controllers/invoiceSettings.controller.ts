import { Request, Response } from "express";
import { StatusCodes } from "http-status-codes";
import invoiceSettingsService from "../services/invoiceSettings.service";
import { UpdateInvoiceSettingsDTO } from "../dto/invoiceSettings.dto";
import { UnauthorizedError } from "../utils/errors/app.error";

function requireCreatorContext(req: Request) {
  const tenantId = req.user?.tenantId;
  if (!tenantId)
    throw new UnauthorizedError("No tenant context on this request");
  return { tenantId, role: req.user!.role };
}

export async function getInvoiceSettingsHandler(req: Request, res: Response) {
  const creator = requireCreatorContext(req);
  const result = await invoiceSettingsService.get(creator);
  res
    .status(StatusCodes.OK)
    .json({ message: "Invoice settings found", data: result, success: true });
}

export async function updateInvoiceSettingsHandler(
  req: Request,
  res: Response,
) {
  const creator = requireCreatorContext(req);
  const result = await invoiceSettingsService.update(
    creator,
    req.body as UpdateInvoiceSettingsDTO,
  );
  res
    .status(StatusCodes.OK)
    .json({ message: "Invoice settings updated", data: result, success: true });
}
