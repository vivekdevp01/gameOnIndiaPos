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

interface CreatorContext {
  tenantId: string;
  userId: string;
  role: string;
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

const VALID_TRANSITIONS: Record<string, string[]> = {
  issued: ["paid", "cancelled"],
  paid: ["cancelled"],
  cancelled: [],
};

class InvoiceService {
  private assertCanManage(creator: CreatorContext) {
    if (creator.role !== "tenant_super_admin") {
      throw new ForbiddenError("Only a tenant admin can manage invoices");
    }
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
    this.assertCanManage(creator);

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

    return this.getById(creator, newId);
  }

  async update(creator: CreatorContext, id: string, data: UpdateInvoiceDTO) {
    this.assertCanManage(creator);

    await sequelize.transaction(async (transaction) => {
      const invoice = await invoiceRepository.findByIdForTenant(
        creator.tenantId,
        id,
        { transaction },
      );
      if (!invoice) throw new NotFoundError("Invoice not found");
      if (invoice.status !== "draft") {
        throw new BadRequestError(
          "Only a draft invoice can be edited - an issued invoice is a locked record. Cancel it and create a new one instead.",
        );
      }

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

      await invoice.update(
        {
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

    return this.getById(creator, id);
  }

  async issue(creator: CreatorContext, id: string) {
    this.assertCanManage(creator);
    await sequelize.transaction(async (transaction) => {
      const invoice = await invoiceRepository.findByIdForTenant(
        creator.tenantId,
        id,
        { transaction },
      );
      if (!invoice) throw new NotFoundError("Invoice not found");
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
    this.assertCanManage(creator);
    const invoice = await invoiceRepository.findByIdForTenant(
      creator.tenantId,
      id,
    );
    if (!invoice) throw new NotFoundError("Invoice not found");
    if (invoice.status !== "draft") {
      throw new BadRequestError(
        "Only a draft invoice can be deleted - an issued invoice must be cancelled instead, to keep the numbering sequence intact.",
      );
    }
    await invoiceRepository.deleteForTenant(creator.tenantId, id);
  }

  async getById(creator: CreatorContext, id: string) {
    const invoice = await invoiceRepository.findWithLineItems(
      creator.tenantId,
      id,
    );
    if (!invoice) throw new NotFoundError("Invoice not found");
    return this.toDetail(invoice);
  }

  async list(creator: CreatorContext, query: ListInvoicesQueryDTO) {
    const where: any = {};
    if (query.status) where.status = query.status;
    if (query.search) {
      where[Op.or] = [
        { invoiceNumber: { [Op.like]: `%${query.search}%` } },
        { billedToName: { [Op.like]: `%${query.search}%` } },
      ];
    }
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
    this.assertCanManage(creator);
    const invoice = await invoiceRepository.findByIdForTenant(
      creator.tenantId,
      id,
    );
    if (!invoice) throw new NotFoundError("Invoice not found");
    const allowed = VALID_TRANSITIONS[invoice.status] ?? [];
    if (!allowed.includes(data.status))
      throw new BadRequestError(
        `Cannot move an invoice from "${invoice.status}" to "${data.status}"`,
      );
    await invoice.update({ status: data.status });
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
