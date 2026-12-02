// import { Request, Response } from "express";
// import { StatusCodes } from "http-status-codes";
// import invoiceService from "../services/invoice.service";
// import {
//   CreateInvoiceDTO,
//   UpdateInvoiceDTO,
//   UpdateInvoiceStatusDTO,
//   listInvoicesQuerySchema,
// } from "../dto/invoice.dto";
// import { UnauthorizedError } from "../utils/errors/app.error";

// function requireCreatorContext(req: Request) {
//   const tenantId = req.user?.tenantId;
//   if (!tenantId)
//     throw new UnauthorizedError("No tenant context on this request");
//   return { tenantId, userId: req.user!.id, role: req.user!.role };
// }

// export async function createInvoiceHandler(req: Request, res: Response) {
//   const creator = requireCreatorContext(req);
//   const result = await invoiceService.create(
//     creator,
//     req.body as CreateInvoiceDTO,
//   );
//   res
//     .status(StatusCodes.CREATED)
//     .json({ message: "Invoice created", data: result, success: true });
// }

// export async function updateInvoiceHandler(req: Request, res: Response) {
//   const creator = requireCreatorContext(req);
//   const result = await invoiceService.update(
//     creator,
//     req.params.id,
//     req.body as UpdateInvoiceDTO,
//   );
//   res
//     .status(StatusCodes.OK)
//     .json({ message: "Invoice updated", data: result, success: true });
// }

// export async function issueInvoiceHandler(req: Request, res: Response) {
//   const creator = requireCreatorContext(req);
//   const result = await invoiceService.issue(creator, req.params.id);
//   res
//     .status(StatusCodes.OK)
//     .json({ message: "Invoice issued", data: result, success: true });
// }

// export async function deleteInvoiceHandler(req: Request, res: Response) {
//   const creator = requireCreatorContext(req);
//   await invoiceService.remove(creator, req.params.id);
//   res
//     .status(StatusCodes.OK)
//     .json({ message: "Invoice deleted", success: true });
// }

// export async function getInvoiceHandler(req: Request, res: Response) {
//   const creator = requireCreatorContext(req);
//   const result = await invoiceService.getById(creator, req.params.id);
//   res
//     .status(StatusCodes.OK)
//     .json({ message: "Invoice found", data: result, success: true });
// }

// // FIXED - this is the actual root cause of the 500. req.query was
// // being type-cast (a no-op at runtime, TypeScript only) instead of
// // genuinely parsed by the Zod schema, so page/pageSize stayed raw
// // strings all the way into Sequelize's limit/offset - producing
// // LIMIT '20' in the real SQL, which MySQL rejects. This calls the
// // schema's own .parse(), which actually runs the z.coerce.number()
// // logic at runtime and hands the service real numbers.
// export async function listInvoicesHandler(req: Request, res: Response) {
//   const creator = requireCreatorContext(req);
//   const query = listInvoicesQuerySchema.parse(req.query);
//   const result = await invoiceService.list(creator, query);
//   res
//     .status(StatusCodes.OK)
//     .json({ message: "Invoices found", data: result, success: true });
// }

// export async function updateInvoiceStatusHandler(req: Request, res: Response) {
//   const creator = requireCreatorContext(req);
//   const result = await invoiceService.updateStatus(
//     creator,
//     req.params.id,
//     req.body as UpdateInvoiceStatusDTO,
//   );
//   res
//     .status(StatusCodes.OK)
//     .json({ message: "Invoice status updated", data: result, success: true });
// }

import { Request, Response } from "express";
import { StatusCodes } from "http-status-codes";
import invoiceService from "../services/invoice.service";
import {
  CreateInvoiceDTO,
  UpdateInvoiceDTO,
  UpdateInvoiceStatusDTO,
  listInvoicesQuerySchema,
} from "../dto/invoice.dto";
import { UnauthorizedError } from "../utils/errors/app.error";

function requireCreatorContext(req: Request) {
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

// FIXED - this is the actual root cause of the 500. req.query was
// being type-cast (a no-op at runtime, TypeScript only) instead of
// genuinely parsed by the Zod schema, so page/pageSize stayed raw
// strings all the way into Sequelize's limit/offset - producing
// LIMIT '20' in the real SQL, which MySQL rejects. This calls the
// schema's own .parse(), which actually runs the z.coerce.number()
// logic at runtime and hands the service real numbers.
export async function listInvoicesHandler(req: Request, res: Response) {
  const creator = requireCreatorContext(req);
  const query = listInvoicesQuerySchema.parse(req.query);
  const result = await invoiceService.list(creator, query);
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
