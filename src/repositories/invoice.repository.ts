import Invoice from "../db/models/invoice";
import InvoiceLineItem from "../db/models/invoiceLineItem";
import TenantScopedRepository from "./tenant.scoped.repository";
import { Transaction } from "sequelize";

class InvoiceRepository extends TenantScopedRepository<Invoice> {
  constructor() {
    super(Invoice);
  }

  async createWithinTransaction(
    tenantId: string,
    data: any,
    transaction: Transaction,
  ) {
    return this.createForTenant(tenantId, data, { transaction });
  }

  async findWithLineItems(tenantId: string, id: string) {
    return this.findByIdForTenant(tenantId, id, {
      include: [{ model: InvoiceLineItem, as: "lineItems" }],
    });
  }

  async findAndCountForTenantPaginated(
    tenantId: string,
    where: any,
    limit: number,
    offset: number,
  ) {
    return this.findAndCountForTenant(tenantId, {
      where,
      order: [["createdAt", "DESC"]],
      limit,
      offset,
    });
  }
}
export default new InvoiceRepository();
