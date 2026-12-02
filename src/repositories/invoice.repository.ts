// import Invoice from "../db/models/invoice";
// import InvoiceLineItem from "../db/models/invoiceLineItem";
// import sequelize from "../db/models/sequelize";
// import TenantScopedRepository from "./tenant.scoped.repository";
// import { Transaction } from "sequelize";

// class InvoiceRepository extends TenantScopedRepository<Invoice> {
//   constructor() {
//     super(Invoice);
//   }

//   async createWithinTransaction(
//     tenantId: string,
//     data: any,
//     transaction: Transaction,
//   ) {
//     return this.createForTenant(tenantId, data, { transaction });
//   }

//   async findWithLineItems(tenantId: string, id: string) {
//     return this.findByIdForTenant(tenantId, id, {
//       include: [{ model: InvoiceLineItem, as: "lineItems" }],
//     });
//   }

//   async findAndCountForTenantPaginated(
//     tenantId: string,
//     where: any,
//     limit: number,
//     offset: number,
//   ) {
//     return this.findAndCountForTenant(tenantId, {
//       where,
//       order: [["createdAt", "DESC"]],
//       limit,
//       offset,
//     });
//   }

//   // NEW - real totals across the ENTIRE filtered set (not just the
//   // current page), grouped by status. This is what powers the summary
//   // cards on the invoice list (total billed, paid, outstanding) with
//   // accurate numbers instead of a partial figure computed only from
//   // whichever page happens to be on screen.
//   async sumTotalsForTenant(tenantId: string, where: any) {
//     const rows = (await Invoice.findAll({
//       attributes: [
//         "status",
//         [sequelize.fn("SUM", sequelize.col("grand_total")), "total"],
//       ],
//       where: { ...where, tenantId },
//       group: ["status"],
//       raw: true,
//     })) as unknown as Array<{ status: string; total: string }>;
//     return rows;
//   }
// }
// export default new InvoiceRepository();

import Invoice from "../db/models/invoice";
import InvoiceLineItem from "../db/models/invoiceLineItem";
import Location from "../db/models/location";
import sequelize from "../db/models/sequelize";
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
      include: [
        { model: InvoiceLineItem, as: "lineItems" },
        { model: Location, as: "location", attributes: ["id", "name"] },
      ],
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
      include: [
        { model: Location, as: "location", attributes: ["id", "name"] },
      ],
      order: [["createdAt", "DESC"]],
      limit,
      offset,
    });
  }

  // NEW - real totals across the ENTIRE filtered set (not just the
  // current page), grouped by status. This is what powers the summary
  // cards on the invoice list (total billed, paid, outstanding) with
  // accurate numbers instead of a partial figure computed only from
  // whichever page happens to be on screen.
  async sumTotalsForTenant(tenantId: string, where: any) {
    const rows = (await Invoice.findAll({
      attributes: [
        "status",
        [sequelize.fn("SUM", sequelize.col("grand_total")), "total"],
      ],
      where: { ...where, tenantId },
      group: ["status"],
      raw: true,
    })) as unknown as Array<{ status: string; total: string }>;
    return rows;
  }
}
export default new InvoiceRepository();
