import sequelize from "../db/models/sequelize";
import Tenant from "../db/models/tenant";
import invoiceRepository from "../repositories/invoice.repository";
import invoiceLineItemRepository from "../repositories/invoiceLineItem.repository";
import {
  CreateInvoiceDTO,
  ListInvoicesQueryDTO,
  UpdateInvoiceStatusDTO,
} from "../dto/invoice.dto";
import { NotFoundError, ForbiddenError } from "../utils/errors/app.error";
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

class InvoiceService {
  private assertCanManage(creator: CreatorContext) {
    if (creator.role !== "tenant_super_admin") {
      throw new ForbiddenError("Only a tenant admin can manage invoices");
    }
  }

  async create(creator: CreatorContext, data: CreateInvoiceDTO) {
    this.assertCanManage(creator);

    const newId = await sequelize.transaction(async (transaction) => {
      const tenant = await Tenant.findByPk(creator.tenantId, {
        lock: transaction.LOCK.UPDATE,
        transaction,
      });
      if (!tenant) throw new NotFoundError("Tenant not found");

      const nextNumber = (tenant.lastInvoiceNumber ?? 0) + 1;
      await tenant.update({ lastInvoiceNumber: nextNumber }, { transaction });

      const invoiceNumber = `${tenant.slug}-${nextNumber}`;

      let subtotal = 0;
      let cgstTotal = 0;
      let sgstTotal = 0;

      const computedItems = data.lineItems.map((item, index) => {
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

      const invoice = await invoiceRepository.createWithinTransaction(
        creator.tenantId,
        {
          invoiceNumber,
          invoiceDate:
            data.invoiceDate ?? new Date().toISOString().slice(0, 10),
          billedToName: data.billedToName,
          billedToAddress: data.billedToAddress ?? null,
          billedToGstin: data.billedToGstin ?? null,
          billedToPan: data.billedToPan ?? null,
          billedToState: data.billedToState ?? null,
          notes: data.notes ?? null,
          status: "issued",
          subtotal: subtotal.toFixed(2),
          cgstTotal: cgstTotal.toFixed(2),
          sgstTotal: sgstTotal.toFixed(2),
          roundOff: roundOff.toFixed(2),
          grandTotal: grandTotal.toFixed(2),
          createdBy: creator.userId,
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

    const offset = (query.page - 1) * query.pageSize;
    const { rows, count } =
      await invoiceRepository.findAndCountForTenantPaginated(
        creator.tenantId,
        where,
        query.pageSize,
        offset,
      );

    return {
      data: rows.map((r) => this.toSummary(r)),
      page: query.page,
      pageSize: query.pageSize,
      total: count,
      totalPages: Math.ceil(count / query.pageSize),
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
