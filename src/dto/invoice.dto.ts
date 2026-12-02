// import { z } from "zod";

// export const invoiceLineItemSchema = z.object({
//   description: z.string().min(1).max(255),
//   hsnSac: z.string().max(20).optional(),
//   quantity: z.number().positive(),
//   rate: z.number().nonnegative(),
//   gstRate: z.number().min(0).max(100).default(0),
// });

// export const createInvoiceSchema = z.object({
//   invoiceDate: z.string().optional(),
//   // NEW - which of the tenant's GST registrations to issue under.
//   // Optional: omitting it falls back to the tenant's single legacy
//   // GSTIN/address, so nothing breaks for tenants who haven't set up
//   // multiple profiles.
//   gstProfileId: z.string().uuid().optional(),
//   billedToName: z.string().min(1).max(200),
//   billedToAddress: z.string().max(2000).optional(),
//   billedToGstin: z.string().max(20).optional(),
//   billedToPan: z.string().max(20).optional(),
//   billedToState: z.string().max(100).optional(),
//   notes: z.string().max(2000).optional(),
//   lineItems: z
//     .array(invoiceLineItemSchema)
//     .min(1, "At least one line item is required"),
//   saveAsDraft: z.boolean().default(false),
// });
// export type CreateInvoiceDTO = z.infer<typeof createInvoiceSchema>;

// export const updateInvoiceSchema = createInvoiceSchema.omit({
//   saveAsDraft: true,
// });
// export type UpdateInvoiceDTO = z.infer<typeof updateInvoiceSchema>;

// export const updateInvoiceStatusSchema = z.object({
//   status: z.enum(["issued", "paid", "cancelled"]),
// });
// export type UpdateInvoiceStatusDTO = z.infer<typeof updateInvoiceStatusSchema>;

// export const listInvoicesQuerySchema = z.object({
//   page: z.coerce.number().int().positive().default(1),
//   pageSize: z.coerce.number().int().positive().max(100).default(20),
//   status: z.enum(["draft", "issued", "paid", "cancelled"]).optional(),
//   search: z.string().max(200).optional(),
//   dateFrom: z.string().optional(),
//   dateTo: z.string().optional(),
// });
// export type ListInvoicesQueryDTO = z.infer<typeof listInvoicesQuerySchema>;

import { z } from "zod";

export const invoiceLineItemSchema = z.object({
  description: z.string().min(1).max(255),
  hsnSac: z.string().max(20).optional(),
  quantity: z.number().positive(),
  rate: z.number().nonnegative(),
  gstRate: z.number().min(0).max(100).default(0),
});

export const createInvoiceSchema = z.object({
  invoiceDate: z.string().optional(),
  // NEW - which of the tenant's GST registrations to issue under.
  // Optional: omitting it falls back to the tenant's single legacy
  // GSTIN/address, so nothing breaks for tenants who haven't set up
  // multiple profiles.
  gstProfileId: z.string().uuid().optional(),
  // Branch the invoice belongs to. Optional: a Store Manager with a single
  // branch is auto-assigned; the Super Admin may leave it empty (tenant level).
  locationId: z.string().uuid().optional(),
  billedToName: z.string().min(1).max(200),
  billedToAddress: z.string().max(2000).optional(),
  billedToGstin: z.string().max(20).optional(),
  billedToPan: z.string().max(20).optional(),
  billedToState: z.string().max(100).optional(),
  notes: z.string().max(2000).optional(),
  lineItems: z
    .array(invoiceLineItemSchema)
    .min(1, "At least one line item is required"),
  saveAsDraft: z.boolean().default(false),
});
export type CreateInvoiceDTO = z.infer<typeof createInvoiceSchema>;

export const updateInvoiceSchema = createInvoiceSchema.omit({
  saveAsDraft: true,
});
export type UpdateInvoiceDTO = z.infer<typeof updateInvoiceSchema>;

export const updateInvoiceStatusSchema = z.object({
  status: z.enum(["issued", "paid", "cancelled"]),
});
export type UpdateInvoiceStatusDTO = z.infer<typeof updateInvoiceStatusSchema>;

export const listInvoicesQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().positive().max(100).default(20),
  status: z.enum(["draft", "issued", "paid", "cancelled"]).optional(),
  locationId: z.string().uuid().optional(),
  search: z.string().max(200).optional(),
  dateFrom: z.string().optional(),
  dateTo: z.string().optional(),
});
export type ListInvoicesQueryDTO = z.infer<typeof listInvoicesQuerySchema>;
