import InvoiceLineItem from "../db/models/invoiceLineItem";
import TenantScopedRepository from "./tenant.scoped.repository";
import { Transaction } from "sequelize";

class InvoiceLineItemRepository extends TenantScopedRepository<InvoiceLineItem> {
  constructor() {
    super(InvoiceLineItem);
  }

  async createManyWithinTransaction(
    tenantId: string,
    invoiceId: string,
    items: Array<{
      description: string;
      hsnSac: string | null;
      quantity: number;
      rate: number;
      gstRate: number;
      amount: number;
      cgstAmount: number;
      sgstAmount: number;
      lineTotal: number;
      sortOrder: number;
    }>,
    transaction: Transaction,
  ) {
    const rows = items.map((item) => ({ ...item, invoiceId, tenantId }));
    return InvoiceLineItem.bulkCreate(rows as any, { transaction });
  }
}
export default new InvoiceLineItemRepository();
