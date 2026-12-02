// // import sequelize from "../db/models/sequelize";
// // import Tenant from "../db/models/tenant";
// // import invoiceRepository from "../repositories/invoice.repository";
// // import invoiceLineItemRepository from "../repositories/invoiceLineItem.repository";
// // import tenantGstProfileRepository from "../repositories/tenantGstProfile.repository";
// // import {
// //   CreateInvoiceDTO,
// //   ListInvoicesQueryDTO,
// //   UpdateInvoiceDTO,
// //   UpdateInvoiceStatusDTO,
// // } from "../dto/invoice.dto";
// // import {
// //   NotFoundError,
// //   ForbiddenError,
// //   BadRequestError,
// // } from "../utils/errors/app.error";
// // import { rupeesToWords } from "../utils/numberToWords";
// // import { Op } from "sequelize";

// // interface CreatorContext {
// //   tenantId: string;
// //   userId: string;
// //   role: string;
// // }

// // function round2(n: number): number {
// //   return Math.round(n * 100) / 100;
// // }

// // function computeTotals(lineItems: CreateInvoiceDTO["lineItems"]) {
// //   let subtotal = 0,
// //     cgstTotal = 0,
// //     sgstTotal = 0;
// //   const computedItems = lineItems.map((item, index) => {
// //     const amount = round2(item.quantity * item.rate);
// //     const halfRate = item.gstRate / 2;
// //     const cgstAmount = round2(amount * (halfRate / 100));
// //     const sgstAmount = round2(amount * (halfRate / 100));
// //     const lineTotal = round2(amount + cgstAmount + sgstAmount);
// //     subtotal += amount;
// //     cgstTotal += cgstAmount;
// //     sgstTotal += sgstAmount;
// //     return {
// //       description: item.description,
// //       hsnSac: item.hsnSac ?? null,
// //       quantity: item.quantity,
// //       rate: item.rate,
// //       gstRate: item.gstRate,
// //       amount,
// //       cgstAmount,
// //       sgstAmount,
// //       lineTotal,
// //       sortOrder: index,
// //     };
// //   });
// //   subtotal = round2(subtotal);
// //   cgstTotal = round2(cgstTotal);
// //   sgstTotal = round2(sgstTotal);
// //   const rawGrandTotal = subtotal + cgstTotal + sgstTotal;
// //   const grandTotal = Math.round(rawGrandTotal);
// //   const roundOff = round2(grandTotal - rawGrandTotal);
// //   return {
// //     computedItems,
// //     subtotal,
// //     cgstTotal,
// //     sgstTotal,
// //     roundOff,
// //     grandTotal,
// //   };
// // }

// // const VALID_TRANSITIONS: Record<string, string[]> = {
// //   issued: ["paid", "cancelled"],
// //   paid: ["cancelled"],
// //   cancelled: [],
// // };

// // class InvoiceService {
// //   private assertCanManage(creator: CreatorContext) {
// //     if (creator.role !== "tenant_super_admin") {
// //       throw new ForbiddenError("Only a tenant admin can manage invoices");
// //     }
// //   }

// //   // NEW - the authoritative lookup. Never trusts a client-submitted
// //   // GSTIN/address directly (that's a tax document, not a display
// //   // field) - only ever resolves them from a real tenant-scoped row.
// //   // Falls back to the tenant's single legacy GSTIN/address when no
// //   // profile is selected, preserving old behavior exactly.
// //   private async resolveIssuer(
// //     tenantId: string,
// //     gstProfileId: string | undefined,
// //     transaction: any,
// //   ) {
// //     if (gstProfileId) {
// //       const profile = await tenantGstProfileRepository.findByIdForTenant(
// //         tenantId,
// //         gstProfileId,
// //         { transaction },
// //       );
// //       if (!profile) throw new BadRequestError("Selected GST profile not found");
// //       return {
// //         gstProfileId: profile.id,
// //         legalName: profile.legalName,
// //         gstin: profile.gstin,
// //         address: profile.address,
// //         state: profile.state,
// //       };
// //     }
// //     const tenant = await Tenant.findByPk(tenantId, { transaction });
// //     return {
// //       gstProfileId: null,
// //       legalName: tenant?.name ?? null,
// //       gstin: tenant?.gstin ?? null,
// //       address: tenant?.businessAddress ?? null,
// //       state: null,
// //     };
// //   }

// //   async create(creator: CreatorContext, data: CreateInvoiceDTO) {
// //     this.assertCanManage(creator);

// //     const newId = await sequelize.transaction(async (transaction) => {
// //       const {
// //         computedItems,
// //         subtotal,
// //         cgstTotal,
// //         sgstTotal,
// //         roundOff,
// //         grandTotal,
// //       } = computeTotals(data.lineItems);

// //       let invoiceNumber: string | null = null;
// //       if (!data.saveAsDraft) {
// //         const tenant = await Tenant.findByPk(creator.tenantId, {
// //           lock: transaction.LOCK.UPDATE,
// //           transaction,
// //         });
// //         if (!tenant) throw new NotFoundError("Tenant not found");
// //         const nextNumber = (tenant.lastInvoiceNumber ?? 0) + 1;
// //         await tenant.update({ lastInvoiceNumber: nextNumber }, { transaction });
// //         invoiceNumber = `${tenant.slug}-${nextNumber}`;
// //       }

// //       const issuer = await this.resolveIssuer(
// //         creator.tenantId,
// //         data.gstProfileId,
// //         transaction,
// //       );

// //       const invoice = await invoiceRepository.createWithinTransaction(
// //         creator.tenantId,
// //         {
// //           invoiceNumber,
// //           invoiceDate:
// //             data.invoiceDate ?? new Date().toISOString().slice(0, 10),
// //           billedToName: data.billedToName,
// //           billedToAddress: data.billedToAddress ?? null,
// //           billedToGstin: data.billedToGstin ?? null,
// //           billedToPan: data.billedToPan ?? null,
// //           billedToState: data.billedToState ?? null,
// //           notes: data.notes ?? null,
// //           status: data.saveAsDraft ? "draft" : "issued",
// //           subtotal: subtotal.toFixed(2),
// //           cgstTotal: cgstTotal.toFixed(2),
// //           sgstTotal: sgstTotal.toFixed(2),
// //           roundOff: roundOff.toFixed(2),
// //           grandTotal: grandTotal.toFixed(2),
// //           createdBy: creator.userId,
// //           issuerGstProfileId: issuer.gstProfileId,
// //           issuerLegalName: issuer.legalName,
// //           issuerGstin: issuer.gstin,
// //           issuerAddress: issuer.address,
// //           issuerState: issuer.state,
// //         },
// //         transaction,
// //       );

// //       await invoiceLineItemRepository.createManyWithinTransaction(
// //         creator.tenantId,
// //         invoice.id,
// //         computedItems,
// //         transaction,
// //       );
// //       return invoice.id;
// //     });

// //     return this.getById(creator, newId);
// //   }

// //   async update(creator: CreatorContext, id: string, data: UpdateInvoiceDTO) {
// //     this.assertCanManage(creator);

// //     await sequelize.transaction(async (transaction) => {
// //       const invoice = await invoiceRepository.findByIdForTenant(
// //         creator.tenantId,
// //         id,
// //         { transaction },
// //       );
// //       if (!invoice) throw new NotFoundError("Invoice not found");
// //       if (invoice.status !== "draft") {
// //         throw new BadRequestError(
// //           "Only a draft invoice can be edited - an issued invoice is a locked record. Cancel it and create a new one instead.",
// //         );
// //       }

// //       const {
// //         computedItems,
// //         subtotal,
// //         cgstTotal,
// //         sgstTotal,
// //         roundOff,
// //         grandTotal,
// //       } = computeTotals(data.lineItems);
// //       const issuer = await this.resolveIssuer(
// //         creator.tenantId,
// //         data.gstProfileId,
// //         transaction,
// //       );

// //       await invoice.update(
// //         {
// //           invoiceDate: data.invoiceDate ?? invoice.invoiceDate,
// //           billedToName: data.billedToName,
// //           billedToAddress: data.billedToAddress ?? null,
// //           billedToGstin: data.billedToGstin ?? null,
// //           billedToPan: data.billedToPan ?? null,
// //           billedToState: data.billedToState ?? null,
// //           notes: data.notes ?? null,
// //           subtotal: subtotal.toFixed(2),
// //           cgstTotal: cgstTotal.toFixed(2),
// //           sgstTotal: sgstTotal.toFixed(2),
// //           roundOff: roundOff.toFixed(2),
// //           grandTotal: grandTotal.toFixed(2),
// //           issuerGstProfileId: issuer.gstProfileId,
// //           issuerLegalName: issuer.legalName,
// //           issuerGstin: issuer.gstin,
// //           issuerAddress: issuer.address,
// //           issuerState: issuer.state,
// //         },
// //         { transaction },
// //       );

// //       await invoiceLineItemRepository.deleteAllForInvoiceWithinTransaction(
// //         creator.tenantId,
// //         id,
// //         transaction,
// //       );
// //       await invoiceLineItemRepository.createManyWithinTransaction(
// //         creator.tenantId,
// //         id,
// //         computedItems,
// //         transaction,
// //       );
// //     });

// //     return this.getById(creator, id);
// //   }

// //   async issue(creator: CreatorContext, id: string) {
// //     this.assertCanManage(creator);
// //     await sequelize.transaction(async (transaction) => {
// //       const invoice = await invoiceRepository.findByIdForTenant(
// //         creator.tenantId,
// //         id,
// //         { transaction },
// //       );
// //       if (!invoice) throw new NotFoundError("Invoice not found");
// //       if (invoice.status !== "draft")
// //         throw new BadRequestError("Only a draft invoice can be issued");

// //       const tenant = await Tenant.findByPk(creator.tenantId, {
// //         lock: transaction.LOCK.UPDATE,
// //         transaction,
// //       });
// //       if (!tenant) throw new NotFoundError("Tenant not found");
// //       const nextNumber = (tenant.lastInvoiceNumber ?? 0) + 1;
// //       await tenant.update({ lastInvoiceNumber: nextNumber }, { transaction });

// //       await invoice.update(
// //         { invoiceNumber: `${tenant.slug}-${nextNumber}`, status: "issued" },
// //         { transaction },
// //       );
// //     });
// //     return this.getById(creator, id);
// //   }

// //   async remove(creator: CreatorContext, id: string) {
// //     this.assertCanManage(creator);
// //     const invoice = await invoiceRepository.findByIdForTenant(
// //       creator.tenantId,
// //       id,
// //     );
// //     if (!invoice) throw new NotFoundError("Invoice not found");
// //     if (invoice.status !== "draft") {
// //       throw new BadRequestError(
// //         "Only a draft invoice can be deleted - an issued invoice must be cancelled instead, to keep the numbering sequence intact.",
// //       );
// //     }
// //     await invoiceRepository.deleteForTenant(creator.tenantId, id);
// //   }

// //   async getById(creator: CreatorContext, id: string) {
// //     const invoice = await invoiceRepository.findWithLineItems(
// //       creator.tenantId,
// //       id,
// //     );
// //     if (!invoice) throw new NotFoundError("Invoice not found");
// //     return this.toDetail(invoice);
// //   }

// //   async list(creator: CreatorContext, query: ListInvoicesQueryDTO) {
// //     const where: any = {};
// //     if (query.status) where.status = query.status;
// //     if (query.search) {
// //       where[Op.or] = [
// //         { invoiceNumber: { [Op.like]: `%${query.search}%` } },
// //         { billedToName: { [Op.like]: `%${query.search}%` } },
// //       ];
// //     }
// //     if (query.dateFrom || query.dateTo) {
// //       where.invoiceDate = {};
// //       if (query.dateFrom) where.invoiceDate[Op.gte] = query.dateFrom;
// //       if (query.dateTo) where.invoiceDate[Op.lte] = query.dateTo;
// //     }

// //     const offset = (query.page - 1) * query.pageSize;
// //     const [{ rows, count }, sums] = await Promise.all([
// //       invoiceRepository.findAndCountForTenantPaginated(
// //         creator.tenantId,
// //         where,
// //         query.pageSize,
// //         offset,
// //       ),
// //       invoiceRepository.sumTotalsForTenant(creator.tenantId, where),
// //     ]);

// //     const totalAmount = sums
// //       .filter((s) => s.status !== "cancelled")
// //       .reduce((sum, s) => sum + Number(s.total), 0);
// //     const paidAmount = sums.find((s) => s.status === "paid")
// //       ? Number(sums.find((s) => s.status === "paid")!.total)
// //       : 0;
// //     const outstandingAmount = sums
// //       .filter((s) => s.status === "issued")
// //       .reduce((sum, s) => sum + Number(s.total), 0);

// //     return {
// //       data: rows.map((r) => this.toSummary(r)),
// //       page: query.page,
// //       pageSize: query.pageSize,
// //       total: count,
// //       totalPages: Math.ceil(count / query.pageSize),
// //       summary: {
// //         invoiceCount: count,
// //         totalAmount: round2(totalAmount),
// //         paidAmount: round2(paidAmount),
// //         outstandingAmount: round2(outstandingAmount),
// //       },
// //     };
// //   }

// //   async updateStatus(
// //     creator: CreatorContext,
// //     id: string,
// //     data: UpdateInvoiceStatusDTO,
// //   ) {
// //     this.assertCanManage(creator);
// //     const invoice = await invoiceRepository.findByIdForTenant(
// //       creator.tenantId,
// //       id,
// //     );
// //     if (!invoice) throw new NotFoundError("Invoice not found");
// //     const allowed = VALID_TRANSITIONS[invoice.status] ?? [];
// //     if (!allowed.includes(data.status))
// //       throw new BadRequestError(
// //         `Cannot move an invoice from "${invoice.status}" to "${data.status}"`,
// //       );
// //     await invoice.update({ status: data.status });
// //     return this.getById(creator, id);
// //   }

// //   private toSummary(invoice: any) {
// //     return {
// //       id: invoice.id,
// //       invoiceNumber: invoice.invoiceNumber,
// //       invoiceDate: invoice.invoiceDate,
// //       billedToName: invoice.billedToName,
// //       status: invoice.status,
// //       grandTotal: invoice.grandTotal,
// //     };
// //   }

// //   private toDetail(invoice: any) {
// //     const json = invoice.toJSON ? invoice.toJSON() : invoice;
// //     return {
// //       ...json,
// //       grandTotalInWords: rupeesToWords(Number(json.grandTotal)),
// //       totalTaxInWords: rupeesToWords(
// //         Number(json.cgstTotal) + Number(json.sgstTotal),
// //       ),
// //     };
// //   }
// // }
// // export default new InvoiceService();

// import sequelize from "../db/models/sequelize";
// import Tenant from "../db/models/tenant";
// import { istTodayISO } from "../utils/date.util";
// import invoiceRepository from "../repositories/invoice.repository";
// import invoiceLineItemRepository from "../repositories/invoiceLineItem.repository";
// import tenantGstProfileRepository from "../repositories/tenantGstProfile.repository";
// import {
//   CreateInvoiceDTO,
//   ListInvoicesQueryDTO,
//   UpdateInvoiceDTO,
//   UpdateInvoiceStatusDTO,
// } from "../dto/invoice.dto";
// import {
//   NotFoundError,
//   ForbiddenError,
//   BadRequestError,
// } from "../utils/errors/app.error";
// import { rupeesToWords } from "../utils/numberToWords";
// import { Op } from "sequelize";

// interface CreatorContext {
//   tenantId: string;
//   userId: string;
//   role: string;
// }

// function round2(n: number): number {
//   return Math.round(n * 100) / 100;
// }

// function computeTotals(lineItems: CreateInvoiceDTO["lineItems"]) {
//   let subtotal = 0,
//     cgstTotal = 0,
//     sgstTotal = 0;
//   const computedItems = lineItems.map((item, index) => {
//     const amount = round2(item.quantity * item.rate);
//     const halfRate = item.gstRate / 2;
//     const cgstAmount = round2(amount * (halfRate / 100));
//     const sgstAmount = round2(amount * (halfRate / 100));
//     const lineTotal = round2(amount + cgstAmount + sgstAmount);
//     subtotal += amount;
//     cgstTotal += cgstAmount;
//     sgstTotal += sgstAmount;
//     return {
//       description: item.description,
//       hsnSac: item.hsnSac ?? null,
//       quantity: item.quantity,
//       rate: item.rate,
//       gstRate: item.gstRate,
//       amount,
//       cgstAmount,
//       sgstAmount,
//       lineTotal,
//       sortOrder: index,
//     };
//   });
//   subtotal = round2(subtotal);
//   cgstTotal = round2(cgstTotal);
//   sgstTotal = round2(sgstTotal);
//   const rawGrandTotal = subtotal + cgstTotal + sgstTotal;
//   const grandTotal = Math.round(rawGrandTotal);
//   const roundOff = round2(grandTotal - rawGrandTotal);
//   return {
//     computedItems,
//     subtotal,
//     cgstTotal,
//     sgstTotal,
//     roundOff,
//     grandTotal,
//   };
// }

// const VALID_TRANSITIONS: Record<string, string[]> = {
//   issued: ["paid", "cancelled"],
//   paid: ["cancelled"],
//   cancelled: [],
// };

// class InvoiceService {
//   private assertCanManage(creator: CreatorContext) {
//     if (creator.role !== "tenant_super_admin") {
//       throw new ForbiddenError("Only a tenant admin can manage invoices");
//     }
//   }

//   // NEW - the authoritative lookup. Never trusts a client-submitted
//   // GSTIN/address directly (that's a tax document, not a display
//   // field) - only ever resolves them from a real tenant-scoped row.
//   // Falls back to the tenant's single legacy GSTIN/address when no
//   // profile is selected, preserving old behavior exactly.
//   private async resolveIssuer(
//     tenantId: string,
//     gstProfileId: string | undefined,
//     transaction: any,
//   ) {
//     if (gstProfileId) {
//       const profile = await tenantGstProfileRepository.findByIdForTenant(
//         tenantId,
//         gstProfileId,
//         { transaction },
//       );
//       if (!profile) throw new BadRequestError("Selected GST profile not found");
//       return {
//         gstProfileId: profile.id,
//         legalName: profile.legalName,
//         gstin: profile.gstin,
//         address: profile.address,
//         state: profile.state,
//       };
//     }
//     const tenant = await Tenant.findByPk(tenantId, { transaction });
//     return {
//       gstProfileId: null,
//       legalName: tenant?.name ?? null,
//       gstin: tenant?.gstin ?? null,
//       address: tenant?.businessAddress ?? null,
//       state: null,
//     };
//   }

//   async create(creator: CreatorContext, data: CreateInvoiceDTO) {
//     this.assertCanManage(creator);

//     const newId = await sequelize.transaction(async (transaction) => {
//       const {
//         computedItems,
//         subtotal,
//         cgstTotal,
//         sgstTotal,
//         roundOff,
//         grandTotal,
//       } = computeTotals(data.lineItems);

//       let invoiceNumber: string | null = null;
//       if (!data.saveAsDraft) {
//         const tenant = await Tenant.findByPk(creator.tenantId, {
//           lock: transaction.LOCK.UPDATE,
//           transaction,
//         });
//         if (!tenant) throw new NotFoundError("Tenant not found");
//         const nextNumber = (tenant.lastInvoiceNumber ?? 0) + 1;
//         await tenant.update({ lastInvoiceNumber: nextNumber }, { transaction });
//         invoiceNumber = `${tenant.slug}-${nextNumber}`;
//       }

//       const issuer = await this.resolveIssuer(
//         creator.tenantId,
//         data.gstProfileId,
//         transaction,
//       );

//       const invoice = await invoiceRepository.createWithinTransaction(
//         creator.tenantId,
//         {
//           invoiceNumber,
//           invoiceDate: data.invoiceDate ?? istTodayISO(),
//           billedToName: data.billedToName,
//           billedToAddress: data.billedToAddress ?? null,
//           billedToGstin: data.billedToGstin ?? null,
//           billedToPan: data.billedToPan ?? null,
//           billedToState: data.billedToState ?? null,
//           notes: data.notes ?? null,
//           status: data.saveAsDraft ? "draft" : "issued",
//           subtotal: subtotal.toFixed(2),
//           cgstTotal: cgstTotal.toFixed(2),
//           sgstTotal: sgstTotal.toFixed(2),
//           roundOff: roundOff.toFixed(2),
//           grandTotal: grandTotal.toFixed(2),
//           createdBy: creator.userId,
//           issuerGstProfileId: issuer.gstProfileId,
//           issuerLegalName: issuer.legalName,
//           issuerGstin: issuer.gstin,
//           issuerAddress: issuer.address,
//           issuerState: issuer.state,
//         },
//         transaction,
//       );

//       await invoiceLineItemRepository.createManyWithinTransaction(
//         creator.tenantId,
//         invoice.id,
//         computedItems,
//         transaction,
//       );
//       return invoice.id;
//     });

//     return this.getById(creator, newId);
//   }

//   async update(creator: CreatorContext, id: string, data: UpdateInvoiceDTO) {
//     this.assertCanManage(creator);

//     await sequelize.transaction(async (transaction) => {
//       const invoice = await invoiceRepository.findByIdForTenant(
//         creator.tenantId,
//         id,
//         { transaction },
//       );
//       if (!invoice) throw new NotFoundError("Invoice not found");
//       if (invoice.status !== "draft") {
//         throw new BadRequestError(
//           "Only a draft invoice can be edited - an issued invoice is a locked record. Cancel it and create a new one instead.",
//         );
//       }

//       const {
//         computedItems,
//         subtotal,
//         cgstTotal,
//         sgstTotal,
//         roundOff,
//         grandTotal,
//       } = computeTotals(data.lineItems);
//       const issuer = await this.resolveIssuer(
//         creator.tenantId,
//         data.gstProfileId,
//         transaction,
//       );

//       await invoice.update(
//         {
//           invoiceDate: data.invoiceDate ?? invoice.invoiceDate,
//           billedToName: data.billedToName,
//           billedToAddress: data.billedToAddress ?? null,
//           billedToGstin: data.billedToGstin ?? null,
//           billedToPan: data.billedToPan ?? null,
//           billedToState: data.billedToState ?? null,
//           notes: data.notes ?? null,
//           subtotal: subtotal.toFixed(2),
//           cgstTotal: cgstTotal.toFixed(2),
//           sgstTotal: sgstTotal.toFixed(2),
//           roundOff: roundOff.toFixed(2),
//           grandTotal: grandTotal.toFixed(2),
//           issuerGstProfileId: issuer.gstProfileId,
//           issuerLegalName: issuer.legalName,
//           issuerGstin: issuer.gstin,
//           issuerAddress: issuer.address,
//           issuerState: issuer.state,
//         },
//         { transaction },
//       );

//       await invoiceLineItemRepository.deleteAllForInvoiceWithinTransaction(
//         creator.tenantId,
//         id,
//         transaction,
//       );
//       await invoiceLineItemRepository.createManyWithinTransaction(
//         creator.tenantId,
//         id,
//         computedItems,
//         transaction,
//       );
//     });

//     return this.getById(creator, id);
//   }

//   async issue(creator: CreatorContext, id: string) {
//     this.assertCanManage(creator);
//     await sequelize.transaction(async (transaction) => {
//       const invoice = await invoiceRepository.findByIdForTenant(
//         creator.tenantId,
//         id,
//         { transaction },
//       );
//       if (!invoice) throw new NotFoundError("Invoice not found");
//       if (invoice.status !== "draft")
//         throw new BadRequestError("Only a draft invoice can be issued");

//       const tenant = await Tenant.findByPk(creator.tenantId, {
//         lock: transaction.LOCK.UPDATE,
//         transaction,
//       });
//       if (!tenant) throw new NotFoundError("Tenant not found");
//       const nextNumber = (tenant.lastInvoiceNumber ?? 0) + 1;
//       await tenant.update({ lastInvoiceNumber: nextNumber }, { transaction });

//       await invoice.update(
//         { invoiceNumber: `${tenant.slug}-${nextNumber}`, status: "issued" },
//         { transaction },
//       );
//     });
//     return this.getById(creator, id);
//   }

//   async remove(creator: CreatorContext, id: string) {
//     this.assertCanManage(creator);
//     const invoice = await invoiceRepository.findByIdForTenant(
//       creator.tenantId,
//       id,
//     );
//     if (!invoice) throw new NotFoundError("Invoice not found");
//     if (invoice.status !== "draft") {
//       throw new BadRequestError(
//         "Only a draft invoice can be deleted - an issued invoice must be cancelled instead, to keep the numbering sequence intact.",
//       );
//     }
//     await invoiceRepository.deleteForTenant(creator.tenantId, id);
//   }

//   async getById(creator: CreatorContext, id: string) {
//     const invoice = await invoiceRepository.findWithLineItems(
//       creator.tenantId,
//       id,
//     );
//     if (!invoice) throw new NotFoundError("Invoice not found");
//     return this.toDetail(invoice);
//   }

//   async list(creator: CreatorContext, query: ListInvoicesQueryDTO) {
//     const where: any = {};
//     if (query.status) where.status = query.status;
//     if (query.search) {
//       where[Op.or] = [
//         { invoiceNumber: { [Op.like]: `%${query.search}%` } },
//         { billedToName: { [Op.like]: `%${query.search}%` } },
//       ];
//     }
//     if (query.dateFrom || query.dateTo) {
//       where.invoiceDate = {};
//       if (query.dateFrom) where.invoiceDate[Op.gte] = query.dateFrom;
//       if (query.dateTo) where.invoiceDate[Op.lte] = query.dateTo;
//     }

//     const offset = (query.page - 1) * query.pageSize;
//     const [{ rows, count }, sums] = await Promise.all([
//       invoiceRepository.findAndCountForTenantPaginated(
//         creator.tenantId,
//         where,
//         query.pageSize,
//         offset,
//       ),
//       invoiceRepository.sumTotalsForTenant(creator.tenantId, where),
//     ]);

//     const totalAmount = sums
//       .filter((s) => s.status !== "cancelled")
//       .reduce((sum, s) => sum + Number(s.total), 0);
//     const paidAmount = sums.find((s) => s.status === "paid")
//       ? Number(sums.find((s) => s.status === "paid")!.total)
//       : 0;
//     const outstandingAmount = sums
//       .filter((s) => s.status === "issued")
//       .reduce((sum, s) => sum + Number(s.total), 0);

//     return {
//       data: rows.map((r) => this.toSummary(r)),
//       page: query.page,
//       pageSize: query.pageSize,
//       total: count,
//       totalPages: Math.ceil(count / query.pageSize),
//       summary: {
//         invoiceCount: count,
//         totalAmount: round2(totalAmount),
//         paidAmount: round2(paidAmount),
//         outstandingAmount: round2(outstandingAmount),
//       },
//     };
//   }

//   async updateStatus(
//     creator: CreatorContext,
//     id: string,
//     data: UpdateInvoiceStatusDTO,
//   ) {
//     this.assertCanManage(creator);
//     const invoice = await invoiceRepository.findByIdForTenant(
//       creator.tenantId,
//       id,
//     );
//     if (!invoice) throw new NotFoundError("Invoice not found");
//     const allowed = VALID_TRANSITIONS[invoice.status] ?? [];
//     if (!allowed.includes(data.status))
//       throw new BadRequestError(
//         `Cannot move an invoice from "${invoice.status}" to "${data.status}"`,
//       );
//     await invoice.update({ status: data.status });
//     return this.getById(creator, id);
//   }

//   private toSummary(invoice: any) {
//     return {
//       id: invoice.id,
//       invoiceNumber: invoice.invoiceNumber,
//       invoiceDate: invoice.invoiceDate,
//       billedToName: invoice.billedToName,
//       status: invoice.status,
//       grandTotal: invoice.grandTotal,
//     };
//   }

//   private toDetail(invoice: any) {
//     const json = invoice.toJSON ? invoice.toJSON() : invoice;
//     return {
//       ...json,
//       grandTotalInWords: rupeesToWords(Number(json.grandTotal)),
//       totalTaxInWords: rupeesToWords(
//         Number(json.cgstTotal) + Number(json.sgstTotal),
//       ),
//     };
//   }
// }
// export default new InvoiceService();

// import sequelize from "../db/models/sequelize";
// import Tenant from "../db/models/tenant";
// import invoiceRepository from "../repositories/invoice.repository";
// import invoiceLineItemRepository from "../repositories/invoiceLineItem.repository";
// import tenantGstProfileRepository from "../repositories/tenantGstProfile.repository";
// import {
//   CreateInvoiceDTO,
//   ListInvoicesQueryDTO,
//   UpdateInvoiceDTO,
//   UpdateInvoiceStatusDTO,
// } from "../dto/invoice.dto";
// import {
//   NotFoundError,
//   ForbiddenError,
//   BadRequestError,
// } from "../utils/errors/app.error";
// import { rupeesToWords } from "../utils/numberToWords";
// import { Op } from "sequelize";

// interface CreatorContext {
//   tenantId: string;
//   userId: string;
//   role: string;
// }

// function round2(n: number): number {
//   return Math.round(n * 100) / 100;
// }

// function computeTotals(lineItems: CreateInvoiceDTO["lineItems"]) {
//   let subtotal = 0,
//     cgstTotal = 0,
//     sgstTotal = 0;
//   const computedItems = lineItems.map((item, index) => {
//     const amount = round2(item.quantity * item.rate);
//     const halfRate = item.gstRate / 2;
//     const cgstAmount = round2(amount * (halfRate / 100));
//     const sgstAmount = round2(amount * (halfRate / 100));
//     const lineTotal = round2(amount + cgstAmount + sgstAmount);
//     subtotal += amount;
//     cgstTotal += cgstAmount;
//     sgstTotal += sgstAmount;
//     return {
//       description: item.description,
//       hsnSac: item.hsnSac ?? null,
//       quantity: item.quantity,
//       rate: item.rate,
//       gstRate: item.gstRate,
//       amount,
//       cgstAmount,
//       sgstAmount,
//       lineTotal,
//       sortOrder: index,
//     };
//   });
//   subtotal = round2(subtotal);
//   cgstTotal = round2(cgstTotal);
//   sgstTotal = round2(sgstTotal);
//   const rawGrandTotal = subtotal + cgstTotal + sgstTotal;
//   const grandTotal = Math.round(rawGrandTotal);
//   const roundOff = round2(grandTotal - rawGrandTotal);
//   return {
//     computedItems,
//     subtotal,
//     cgstTotal,
//     sgstTotal,
//     roundOff,
//     grandTotal,
//   };
// }

// const VALID_TRANSITIONS: Record<string, string[]> = {
//   issued: ["paid", "cancelled"],
//   paid: ["cancelled"],
//   cancelled: [],
// };

// class InvoiceService {
//   private assertCanManage(creator: CreatorContext) {
//     if (creator.role !== "tenant_super_admin") {
//       throw new ForbiddenError("Only a tenant admin can manage invoices");
//     }
//   }

//   // NEW - the authoritative lookup. Never trusts a client-submitted
//   // GSTIN/address directly (that's a tax document, not a display
//   // field) - only ever resolves them from a real tenant-scoped row.
//   // Falls back to the tenant's single legacy GSTIN/address when no
//   // profile is selected, preserving old behavior exactly.
//   private async resolveIssuer(
//     tenantId: string,
//     gstProfileId: string | undefined,
//     transaction: any,
//   ) {
//     if (gstProfileId) {
//       const profile = await tenantGstProfileRepository.findByIdForTenant(
//         tenantId,
//         gstProfileId,
//         { transaction },
//       );
//       if (!profile) throw new BadRequestError("Selected GST profile not found");
//       return {
//         gstProfileId: profile.id,
//         legalName: profile.legalName,
//         gstin: profile.gstin,
//         address: profile.address,
//         state: profile.state,
//       };
//     }
//     const tenant = await Tenant.findByPk(tenantId, { transaction });
//     return {
//       gstProfileId: null,
//       legalName: tenant?.name ?? null,
//       gstin: tenant?.gstin ?? null,
//       address: tenant?.businessAddress ?? null,
//       state: null,
//     };
//   }

//   async create(creator: CreatorContext, data: CreateInvoiceDTO) {
//     this.assertCanManage(creator);

//     const newId = await sequelize.transaction(async (transaction) => {
//       const {
//         computedItems,
//         subtotal,
//         cgstTotal,
//         sgstTotal,
//         roundOff,
//         grandTotal,
//       } = computeTotals(data.lineItems);

//       let invoiceNumber: string | null = null;
//       if (!data.saveAsDraft) {
//         const tenant = await Tenant.findByPk(creator.tenantId, {
//           lock: transaction.LOCK.UPDATE,
//           transaction,
//         });
//         if (!tenant) throw new NotFoundError("Tenant not found");
//         const nextNumber = (tenant.lastInvoiceNumber ?? 0) + 1;
//         await tenant.update({ lastInvoiceNumber: nextNumber }, { transaction });
//         invoiceNumber = `${tenant.slug}-${nextNumber}`;
//       }

//       const issuer = await this.resolveIssuer(
//         creator.tenantId,
//         data.gstProfileId,
//         transaction,
//       );

//       const invoice = await invoiceRepository.createWithinTransaction(
//         creator.tenantId,
//         {
//           invoiceNumber,
//           invoiceDate:
//             data.invoiceDate ?? new Date().toISOString().slice(0, 10),
//           billedToName: data.billedToName,
//           billedToAddress: data.billedToAddress ?? null,
//           billedToGstin: data.billedToGstin ?? null,
//           billedToPan: data.billedToPan ?? null,
//           billedToState: data.billedToState ?? null,
//           notes: data.notes ?? null,
//           status: data.saveAsDraft ? "draft" : "issued",
//           subtotal: subtotal.toFixed(2),
//           cgstTotal: cgstTotal.toFixed(2),
//           sgstTotal: sgstTotal.toFixed(2),
//           roundOff: roundOff.toFixed(2),
//           grandTotal: grandTotal.toFixed(2),
//           createdBy: creator.userId,
//           issuerGstProfileId: issuer.gstProfileId,
//           issuerLegalName: issuer.legalName,
//           issuerGstin: issuer.gstin,
//           issuerAddress: issuer.address,
//           issuerState: issuer.state,
//         },
//         transaction,
//       );

//       await invoiceLineItemRepository.createManyWithinTransaction(
//         creator.tenantId,
//         invoice.id,
//         computedItems,
//         transaction,
//       );
//       return invoice.id;
//     });

//     return this.getById(creator, newId);
//   }

//   async update(creator: CreatorContext, id: string, data: UpdateInvoiceDTO) {
//     this.assertCanManage(creator);

//     await sequelize.transaction(async (transaction) => {
//       const invoice = await invoiceRepository.findByIdForTenant(
//         creator.tenantId,
//         id,
//         { transaction },
//       );
//       if (!invoice) throw new NotFoundError("Invoice not found");
//       if (invoice.status !== "draft") {
//         throw new BadRequestError(
//           "Only a draft invoice can be edited - an issued invoice is a locked record. Cancel it and create a new one instead.",
//         );
//       }

//       const {
//         computedItems,
//         subtotal,
//         cgstTotal,
//         sgstTotal,
//         roundOff,
//         grandTotal,
//       } = computeTotals(data.lineItems);
//       const issuer = await this.resolveIssuer(
//         creator.tenantId,
//         data.gstProfileId,
//         transaction,
//       );

//       await invoice.update(
//         {
//           invoiceDate: data.invoiceDate ?? invoice.invoiceDate,
//           billedToName: data.billedToName,
//           billedToAddress: data.billedToAddress ?? null,
//           billedToGstin: data.billedToGstin ?? null,
//           billedToPan: data.billedToPan ?? null,
//           billedToState: data.billedToState ?? null,
//           notes: data.notes ?? null,
//           subtotal: subtotal.toFixed(2),
//           cgstTotal: cgstTotal.toFixed(2),
//           sgstTotal: sgstTotal.toFixed(2),
//           roundOff: roundOff.toFixed(2),
//           grandTotal: grandTotal.toFixed(2),
//           issuerGstProfileId: issuer.gstProfileId,
//           issuerLegalName: issuer.legalName,
//           issuerGstin: issuer.gstin,
//           issuerAddress: issuer.address,
//           issuerState: issuer.state,
//         },
//         { transaction },
//       );

//       await invoiceLineItemRepository.deleteAllForInvoiceWithinTransaction(
//         creator.tenantId,
//         id,
//         transaction,
//       );
//       await invoiceLineItemRepository.createManyWithinTransaction(
//         creator.tenantId,
//         id,
//         computedItems,
//         transaction,
//       );
//     });

//     return this.getById(creator, id);
//   }

//   async issue(creator: CreatorContext, id: string) {
//     this.assertCanManage(creator);
//     await sequelize.transaction(async (transaction) => {
//       const invoice = await invoiceRepository.findByIdForTenant(
//         creator.tenantId,
//         id,
//         { transaction },
//       );
//       if (!invoice) throw new NotFoundError("Invoice not found");
//       if (invoice.status !== "draft")
//         throw new BadRequestError("Only a draft invoice can be issued");

//       const tenant = await Tenant.findByPk(creator.tenantId, {
//         lock: transaction.LOCK.UPDATE,
//         transaction,
//       });
//       if (!tenant) throw new NotFoundError("Tenant not found");
//       const nextNumber = (tenant.lastInvoiceNumber ?? 0) + 1;
//       await tenant.update({ lastInvoiceNumber: nextNumber }, { transaction });

//       await invoice.update(
//         { invoiceNumber: `${tenant.slug}-${nextNumber}`, status: "issued" },
//         { transaction },
//       );
//     });
//     return this.getById(creator, id);
//   }

//   async remove(creator: CreatorContext, id: string) {
//     this.assertCanManage(creator);
//     const invoice = await invoiceRepository.findByIdForTenant(
//       creator.tenantId,
//       id,
//     );
//     if (!invoice) throw new NotFoundError("Invoice not found");
//     if (invoice.status !== "draft") {
//       throw new BadRequestError(
//         "Only a draft invoice can be deleted - an issued invoice must be cancelled instead, to keep the numbering sequence intact.",
//       );
//     }
//     await invoiceRepository.deleteForTenant(creator.tenantId, id);
//   }

//   async getById(creator: CreatorContext, id: string) {
//     const invoice = await invoiceRepository.findWithLineItems(
//       creator.tenantId,
//       id,
//     );
//     if (!invoice) throw new NotFoundError("Invoice not found");
//     return this.toDetail(invoice);
//   }

//   async list(creator: CreatorContext, query: ListInvoicesQueryDTO) {
//     const where: any = {};
//     if (query.status) where.status = query.status;
//     if (query.search) {
//       where[Op.or] = [
//         { invoiceNumber: { [Op.like]: `%${query.search}%` } },
//         { billedToName: { [Op.like]: `%${query.search}%` } },
//       ];
//     }
//     if (query.dateFrom || query.dateTo) {
//       where.invoiceDate = {};
//       if (query.dateFrom) where.invoiceDate[Op.gte] = query.dateFrom;
//       if (query.dateTo) where.invoiceDate[Op.lte] = query.dateTo;
//     }

//     const offset = (query.page - 1) * query.pageSize;
//     const [{ rows, count }, sums] = await Promise.all([
//       invoiceRepository.findAndCountForTenantPaginated(
//         creator.tenantId,
//         where,
//         query.pageSize,
//         offset,
//       ),
//       invoiceRepository.sumTotalsForTenant(creator.tenantId, where),
//     ]);

//     const totalAmount = sums
//       .filter((s) => s.status !== "cancelled")
//       .reduce((sum, s) => sum + Number(s.total), 0);
//     const paidAmount = sums.find((s) => s.status === "paid")
//       ? Number(sums.find((s) => s.status === "paid")!.total)
//       : 0;
//     const outstandingAmount = sums
//       .filter((s) => s.status === "issued")
//       .reduce((sum, s) => sum + Number(s.total), 0);

//     return {
//       data: rows.map((r) => this.toSummary(r)),
//       page: query.page,
//       pageSize: query.pageSize,
//       total: count,
//       totalPages: Math.ceil(count / query.pageSize),
//       summary: {
//         invoiceCount: count,
//         totalAmount: round2(totalAmount),
//         paidAmount: round2(paidAmount),
//         outstandingAmount: round2(outstandingAmount),
//       },
//     };
//   }

//   async updateStatus(
//     creator: CreatorContext,
//     id: string,
//     data: UpdateInvoiceStatusDTO,
//   ) {
//     this.assertCanManage(creator);
//     const invoice = await invoiceRepository.findByIdForTenant(
//       creator.tenantId,
//       id,
//     );
//     if (!invoice) throw new NotFoundError("Invoice not found");
//     const allowed = VALID_TRANSITIONS[invoice.status] ?? [];
//     if (!allowed.includes(data.status))
//       throw new BadRequestError(
//         `Cannot move an invoice from "${invoice.status}" to "${data.status}"`,
//       );
//     await invoice.update({ status: data.status });
//     return this.getById(creator, id);
//   }

//   private toSummary(invoice: any) {
//     return {
//       id: invoice.id,
//       invoiceNumber: invoice.invoiceNumber,
//       invoiceDate: invoice.invoiceDate,
//       billedToName: invoice.billedToName,
//       status: invoice.status,
//       grandTotal: invoice.grandTotal,
//     };
//   }

//   private toDetail(invoice: any) {
//     const json = invoice.toJSON ? invoice.toJSON() : invoice;
//     return {
//       ...json,
//       grandTotalInWords: rupeesToWords(Number(json.grandTotal)),
//       totalTaxInWords: rupeesToWords(
//         Number(json.cgstTotal) + Number(json.sgstTotal),
//       ),
//     };
//   }
// }
// export default new InvoiceService();

import sequelize from "../db/models/sequelize";
import Tenant from "../db/models/tenant";
import { istTodayISO } from "../utils/date.util";
import invoiceRepository from "../repositories/invoice.repository";
import invoiceLineItemRepository from "../repositories/invoiceLineItem.repository";
import tenantGstProfileRepository from "../repositories/tenantGstProfile.repository";
import {
  CreateInvoiceDTO,
  ListInvoicesQueryDTO,
  UpdateInvoiceDTO,
  UpdateInvoiceStatusDTO,
} from "../dto/invoice.dto";
import {
  NotFoundError,
  ForbiddenError,
  BadRequestError,
} from "../utils/errors/app.error";
import { rupeesToWords } from "../utils/numberToWords";
import { Op } from "sequelize";
import permissionsService from "./permissions.service";
import auditLogService from "./auditLog.service";
import Location from "../db/models/location";

interface CreatorContext {
  tenantId: string;
  userId: string;
  role: string;
  // Branches the caller belongs to (JWT). Optional so older call sites that
  // only pass tenant/user/role keep compiling; missing = no branch access.
  locationIds?: string[];
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function computeTotals(lineItems: CreateInvoiceDTO["lineItems"]) {
  let subtotal = 0,
    cgstTotal = 0,
    sgstTotal = 0;
  const computedItems = lineItems.map((item, index) => {
    const amount = round2(item.quantity * item.rate);
    const halfRate = item.gstRate / 2;
    const cgstAmount = round2(amount * (halfRate / 100));
    const sgstAmount = round2(amount * (halfRate / 100));
    const lineTotal = round2(amount + cgstAmount + sgstAmount);
    subtotal += amount;
    cgstTotal += cgstAmount;
    sgstTotal += sgstAmount;
    return {
      description: item.description,
      hsnSac: item.hsnSac ?? null,
      quantity: item.quantity,
      rate: item.rate,
      gstRate: item.gstRate,
      amount,
      cgstAmount,
      sgstAmount,
      lineTotal,
      sortOrder: index,
    };
  });
  subtotal = round2(subtotal);
  cgstTotal = round2(cgstTotal);
  sgstTotal = round2(sgstTotal);
  const rawGrandTotal = subtotal + cgstTotal + sgstTotal;
  const grandTotal = Math.round(rawGrandTotal);
  const roundOff = round2(grandTotal - rawGrandTotal);
  return {
    computedItems,
    subtotal,
    cgstTotal,
    sgstTotal,
    roundOff,
    grandTotal,
  };
}

// "paid -> issued" = "mark as unpaid" (needs invoices.edit). It lets a wrongly
// marked-paid invoice be corrected and then edited, instead of cancelling it
// and burning an invoice number.
const VALID_TRANSITIONS: Record<string, string[]> = {
  issued: ["paid", "cancelled"],
  paid: ["issued", "cancelled"],
  cancelled: [],
};

class InvoiceService {
  // Invoice rights are now permission-based (Permissions page: role matrix
  // + person-specific grant), not hard-wired to the Super Admin.
  //   invoices.create -> create / edit a draft / issue / mark paid
  //   invoices.cancel -> cancel an invoice, delete a draft
  // The Super Admin always passes, so existing behaviour is unchanged.
  private async assertCanManage(
    creator: CreatorContext,
    key:
      | "invoices.create"
      | "invoices.cancel"
      | "invoices.edit" = "invoices.create",
  ) {
    if (creator.role === "tenant_super_admin") return;
    const allowed = await permissionsService.can(
      creator.tenantId,
      creator.role,
      key,
      creator.userId,
    );
    if (!allowed) {
      throw new ForbiddenError(
        key === "invoices.cancel"
          ? "You don't have permission to cancel or delete invoices. Ask the Super Admin."
          : key === "invoices.edit"
            ? "You don't have permission to edit an issued invoice. Ask the Super Admin."
            : "You don't have permission to create or issue invoices. Ask the Super Admin.",
      );
    }
  }

  // ---- branch scope -------------------------------------------------------
  // Super Admin and anyone holding "invoices.view_all" work across branches.
  // Everybody else only sees invoices of their own branch(es) plus the ones
  // they created themselves.
  private async canSeeAll(creator: CreatorContext): Promise<boolean> {
    if (creator.role === "tenant_super_admin") return true;
    return permissionsService.can(
      creator.tenantId,
      creator.role,
      "invoices.view_all",
      creator.userId,
    );
  }

  private scopeClause(creator: CreatorContext): any {
    const ids = creator.locationIds ?? [];
    const or: any[] = [{ createdBy: creator.userId }];
    if (ids.length > 0) or.push({ locationId: { [Op.in]: ids } });
    return { [Op.or]: or };
  }

  // A foreign-branch invoice is reported as "not found" (not "forbidden") so
  // its existence is not leaked.
  private async assertAccess(creator: CreatorContext, invoice: any) {
    if (await this.canSeeAll(creator)) return;
    const ids = creator.locationIds ?? [];
    const own =
      invoice.createdBy === creator.userId ||
      (invoice.locationId && ids.includes(invoice.locationId));
    if (!own) throw new NotFoundError("Invoice not found");
  }

  // Which branch a NEW invoice is booked to.
  private async resolveLocation(
    creator: CreatorContext,
    requested: string | undefined,
    transaction?: any,
  ): Promise<string | null> {
    const ids = creator.locationIds ?? [];
    if (requested) {
      if (!(await this.canSeeAll(creator)) && !ids.includes(requested)) {
        throw new ForbiddenError(
          "You can only create invoices for your own branch",
        );
      }
      const loc = await Location.findOne({
        where: { id: requested, tenantId: creator.tenantId },
        attributes: ["id"],
        transaction,
      });
      if (!loc) throw new BadRequestError("Selected branch not found");
      return loc.id;
    }
    if (creator.role !== "tenant_super_admin" && ids.length === 1)
      return ids[0];
    if (creator.role !== "tenant_super_admin" && ids.length > 1) {
      throw new BadRequestError("Please select the branch for this invoice");
    }
    return null;
  }

  private async audit(
    creator: CreatorContext,
    action: "create" | "update" | "delete",
    invoice: any,
    summary: string,
    meta?: Record<string, unknown>,
  ) {
    await auditLogService.log({
      tenantId: creator.tenantId,
      locationId: invoice.locationId ?? null,
      actorId: creator.userId,
      actorRole: creator.role,
      action,
      entityType: "invoice",
      entityId: invoice.id,
      summary,
      meta: meta ?? null,
    });
  }

  // NEW - the authoritative lookup. Never trusts a client-submitted
  // GSTIN/address directly (that's a tax document, not a display
  // field) - only ever resolves them from a real tenant-scoped row.
  // Falls back to the tenant's single legacy GSTIN/address when no
  // profile is selected, preserving old behavior exactly.
  private async resolveIssuer(
    tenantId: string,
    gstProfileId: string | undefined,
    transaction: any,
  ) {
    if (gstProfileId) {
      const profile = await tenantGstProfileRepository.findByIdForTenant(
        tenantId,
        gstProfileId,
        { transaction },
      );
      if (!profile) throw new BadRequestError("Selected GST profile not found");
      return {
        gstProfileId: profile.id,
        legalName: profile.legalName,
        gstin: profile.gstin,
        address: profile.address,
        state: profile.state,
      };
    }
    const tenant = await Tenant.findByPk(tenantId, { transaction });
    return {
      gstProfileId: null,
      legalName: tenant?.name ?? null,
      gstin: tenant?.gstin ?? null,
      address: tenant?.businessAddress ?? null,
      state: null,
    };
  }

  async create(creator: CreatorContext, data: CreateInvoiceDTO) {
    await this.assertCanManage(creator, "invoices.create");

    const newId = await sequelize.transaction(async (transaction) => {
      const {
        computedItems,
        subtotal,
        cgstTotal,
        sgstTotal,
        roundOff,
        grandTotal,
      } = computeTotals(data.lineItems);

      let invoiceNumber: string | null = null;
      if (!data.saveAsDraft) {
        const tenant = await Tenant.findByPk(creator.tenantId, {
          lock: transaction.LOCK.UPDATE,
          transaction,
        });
        if (!tenant) throw new NotFoundError("Tenant not found");
        const nextNumber = (tenant.lastInvoiceNumber ?? 0) + 1;
        await tenant.update({ lastInvoiceNumber: nextNumber }, { transaction });
        invoiceNumber = `${tenant.slug}-${nextNumber}`;
      }

      const issuer = await this.resolveIssuer(
        creator.tenantId,
        data.gstProfileId,
        transaction,
      );
      const locationId = await this.resolveLocation(
        creator,
        data.locationId,
        transaction,
      );

      const invoice = await invoiceRepository.createWithinTransaction(
        creator.tenantId,
        {
          invoiceNumber,
          invoiceDate: data.invoiceDate ?? istTodayISO(),
          billedToName: data.billedToName,
          billedToAddress: data.billedToAddress ?? null,
          billedToGstin: data.billedToGstin ?? null,
          billedToPan: data.billedToPan ?? null,
          billedToState: data.billedToState ?? null,
          notes: data.notes ?? null,
          status: data.saveAsDraft ? "draft" : "issued",
          subtotal: subtotal.toFixed(2),
          cgstTotal: cgstTotal.toFixed(2),
          sgstTotal: sgstTotal.toFixed(2),
          roundOff: roundOff.toFixed(2),
          grandTotal: grandTotal.toFixed(2),
          createdBy: creator.userId,
          locationId,
          issuerGstProfileId: issuer.gstProfileId,
          issuerLegalName: issuer.legalName,
          issuerGstin: issuer.gstin,
          issuerAddress: issuer.address,
          issuerState: issuer.state,
        },
        transaction,
      );

      await invoiceLineItemRepository.createManyWithinTransaction(
        creator.tenantId,
        invoice.id,
        computedItems,
        transaction,
      );
      return invoice.id;
    });

    const created = await this.getById(creator, newId);
    await this.audit(
      creator,
      "create",
      created,
      `Created invoice ${created.invoiceNumber ?? "(draft)"} for ${created.billedToName} - Rs ${created.grandTotal}`,
      { status: created.status, grandTotal: created.grandTotal },
    );
    return created;
  }

  async update(creator: CreatorContext, id: string, data: UpdateInvoiceDTO) {
    await this.assertCanManage(creator, "invoices.create");

    let before: any = null;
    await sequelize.transaction(async (transaction) => {
      const invoice = await invoiceRepository.findByIdForTenant(
        creator.tenantId,
        id,
        { transaction, lock: transaction.LOCK.UPDATE },
      );
      if (!invoice) throw new NotFoundError("Invoice not found");
      await this.assertAccess(creator, invoice);
      // Draft: editable with invoices.create.
      // Issued: editable too (same invoice number kept, every change is
      // written to the audit log) but needs invoices.edit - so nobody has
      // to cancel + re-create just to fix a typo or a rate.
      // Paid / cancelled: locked (mark a paid one as unpaid first).
      if (invoice.status === "issued") {
        await this.assertCanManage(creator, "invoices.edit");
      } else if (invoice.status !== "draft") {
        throw new BadRequestError(
          invoice.status === "paid"
            ? "A paid invoice is locked. Mark it as unpaid first, then edit it."
            : "A cancelled invoice cannot be edited.",
        );
      }
      before = {
        status: invoice.status,
        billedToName: invoice.billedToName,
        invoiceDate: invoice.invoiceDate,
        subtotal: invoice.subtotal,
        grandTotal: invoice.grandTotal,
        locationId: invoice.locationId,
      };

      const {
        computedItems,
        subtotal,
        cgstTotal,
        sgstTotal,
        roundOff,
        grandTotal,
      } = computeTotals(data.lineItems);
      const issuer = await this.resolveIssuer(
        creator.tenantId,
        data.gstProfileId,
        transaction,
      );

      // Branch can be moved only by someone who can work across branches.
      let nextLocationId: string | null = invoice.locationId;
      if (data.locationId && data.locationId !== invoice.locationId) {
        if (!(await this.canSeeAll(creator))) {
          throw new ForbiddenError(
            "Only someone with access to all branches can move an invoice to another branch",
          );
        }
        nextLocationId = await this.resolveLocation(
          creator,
          data.locationId,
          transaction,
        );
      }

      await invoice.update(
        {
          locationId: nextLocationId,
          invoiceDate: data.invoiceDate ?? invoice.invoiceDate,
          billedToName: data.billedToName,
          billedToAddress: data.billedToAddress ?? null,
          billedToGstin: data.billedToGstin ?? null,
          billedToPan: data.billedToPan ?? null,
          billedToState: data.billedToState ?? null,
          notes: data.notes ?? null,
          subtotal: subtotal.toFixed(2),
          cgstTotal: cgstTotal.toFixed(2),
          sgstTotal: sgstTotal.toFixed(2),
          roundOff: roundOff.toFixed(2),
          grandTotal: grandTotal.toFixed(2),
          issuerGstProfileId: issuer.gstProfileId,
          issuerLegalName: issuer.legalName,
          issuerGstin: issuer.gstin,
          issuerAddress: issuer.address,
          issuerState: issuer.state,
        },
        { transaction },
      );

      await invoiceLineItemRepository.deleteAllForInvoiceWithinTransaction(
        creator.tenantId,
        id,
        transaction,
      );
      await invoiceLineItemRepository.createManyWithinTransaction(
        creator.tenantId,
        id,
        computedItems,
        transaction,
      );
    });

    const updated = await this.getById(creator, id);
    if (before && before.status !== "draft") {
      await this.audit(
        creator,
        "update",
        updated,
        `Edited issued invoice ${updated.invoiceNumber} - total Rs ${before.grandTotal} -> Rs ${updated.grandTotal}`,
        {
          before,
          after: {
            billedToName: updated.billedToName,
            invoiceDate: updated.invoiceDate,
            subtotal: updated.subtotal,
            grandTotal: updated.grandTotal,
            locationId: updated.locationId,
          },
        },
      );
    }
    return updated;
  }

  async issue(creator: CreatorContext, id: string) {
    await this.assertCanManage(creator, "invoices.create");
    await sequelize.transaction(async (transaction) => {
      const invoice = await invoiceRepository.findByIdForTenant(
        creator.tenantId,
        id,
        { transaction },
      );
      if (!invoice) throw new NotFoundError("Invoice not found");
      await this.assertAccess(creator, invoice);
      if (invoice.status !== "draft")
        throw new BadRequestError("Only a draft invoice can be issued");

      const tenant = await Tenant.findByPk(creator.tenantId, {
        lock: transaction.LOCK.UPDATE,
        transaction,
      });
      if (!tenant) throw new NotFoundError("Tenant not found");
      const nextNumber = (tenant.lastInvoiceNumber ?? 0) + 1;
      await tenant.update({ lastInvoiceNumber: nextNumber }, { transaction });

      await invoice.update(
        { invoiceNumber: `${tenant.slug}-${nextNumber}`, status: "issued" },
        { transaction },
      );
    });
    return this.getById(creator, id);
  }

  async remove(creator: CreatorContext, id: string) {
    await this.assertCanManage(creator, "invoices.cancel");
    const invoice = await invoiceRepository.findByIdForTenant(
      creator.tenantId,
      id,
    );
    if (!invoice) throw new NotFoundError("Invoice not found");
    await this.assertAccess(creator, invoice);
    if (invoice.status !== "draft") {
      throw new BadRequestError(
        "Only a draft invoice can be deleted - an issued invoice must be cancelled instead, to keep the numbering sequence intact.",
      );
    }
    await invoiceRepository.deleteForTenant(creator.tenantId, id);
    await this.audit(
      creator,
      "delete",
      invoice,
      `Deleted draft invoice for ${invoice.billedToName} - Rs ${invoice.grandTotal}`,
    );
  }

  async getById(creator: CreatorContext, id: string) {
    const invoice = await invoiceRepository.findWithLineItems(
      creator.tenantId,
      id,
    );
    if (!invoice) throw new NotFoundError("Invoice not found");
    await this.assertAccess(creator, invoice);
    return this.toDetail(invoice);
  }

  async list(creator: CreatorContext, query: ListInvoicesQueryDTO) {
    const where: any = {};
    const and: any[] = [];
    const seeAll = await this.canSeeAll(creator);
    if (!seeAll) and.push(this.scopeClause(creator));
    if (query.locationId) {
      if (!seeAll && !(creator.locationIds ?? []).includes(query.locationId)) {
        throw new ForbiddenError(
          "You can only view your own branch's invoices",
        );
      }
      where.locationId = query.locationId;
    }
    if (query.status) where.status = query.status;
    if (query.search) {
      and.push({
        [Op.or]: [
          { invoiceNumber: { [Op.like]: `%${query.search}%` } },
          { billedToName: { [Op.like]: `%${query.search}%` } },
        ],
      });
    }
    if (and.length > 0) where[Op.and] = and;
    if (query.dateFrom || query.dateTo) {
      where.invoiceDate = {};
      if (query.dateFrom) where.invoiceDate[Op.gte] = query.dateFrom;
      if (query.dateTo) where.invoiceDate[Op.lte] = query.dateTo;
    }

    const offset = (query.page - 1) * query.pageSize;
    const [{ rows, count }, sums] = await Promise.all([
      invoiceRepository.findAndCountForTenantPaginated(
        creator.tenantId,
        where,
        query.pageSize,
        offset,
      ),
      invoiceRepository.sumTotalsForTenant(creator.tenantId, where),
    ]);

    const totalAmount = sums
      .filter((s) => s.status !== "cancelled")
      .reduce((sum, s) => sum + Number(s.total), 0);
    const paidAmount = sums.find((s) => s.status === "paid")
      ? Number(sums.find((s) => s.status === "paid")!.total)
      : 0;
    const outstandingAmount = sums
      .filter((s) => s.status === "issued")
      .reduce((sum, s) => sum + Number(s.total), 0);

    return {
      data: rows.map((r) => this.toSummary(r)),
      page: query.page,
      pageSize: query.pageSize,
      total: count,
      totalPages: Math.ceil(count / query.pageSize),
      summary: {
        invoiceCount: count,
        totalAmount: round2(totalAmount),
        paidAmount: round2(paidAmount),
        outstandingAmount: round2(outstandingAmount),
      },
    };
  }

  async updateStatus(
    creator: CreatorContext,
    id: string,
    data: UpdateInvoiceStatusDTO,
  ) {
    await this.assertCanManage(
      creator,
      data.status === "cancelled"
        ? "invoices.cancel"
        : data.status === "issued"
          ? "invoices.edit"
          : "invoices.create",
    );
    const invoice = await invoiceRepository.findByIdForTenant(
      creator.tenantId,
      id,
    );
    if (!invoice) throw new NotFoundError("Invoice not found");
    await this.assertAccess(creator, invoice);
    const allowed = VALID_TRANSITIONS[invoice.status] ?? [];
    if (!allowed.includes(data.status))
      throw new BadRequestError(
        `Cannot move an invoice from "${invoice.status}" to "${data.status}"`,
      );
    const previous = invoice.status;
    await invoice.update({ status: data.status });
    await this.audit(
      creator,
      "update",
      invoice,
      `Invoice ${invoice.invoiceNumber ?? ""} marked ${data.status} (was ${previous})`,
      { from: previous, to: data.status },
    );
    return this.getById(creator, id);
  }

  private toSummary(invoice: any) {
    return {
      id: invoice.id,
      invoiceNumber: invoice.invoiceNumber,
      invoiceDate: invoice.invoiceDate,
      billedToName: invoice.billedToName,
      status: invoice.status,
      grandTotal: invoice.grandTotal,
      locationId: invoice.locationId ?? null,
      locationName: invoice.location?.name ?? null,
    };
  }

  private toDetail(invoice: any) {
    const json = invoice.toJSON ? invoice.toJSON() : invoice;
    return {
      ...json,
      grandTotalInWords: rupeesToWords(Number(json.grandTotal)),
      totalTaxInWords: rupeesToWords(
        Number(json.cgstTotal) + Number(json.sgstTotal),
      ),
    };
  }
}
export default new InvoiceService();
