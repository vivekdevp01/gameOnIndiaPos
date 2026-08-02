// import customerRepository from "../repositories/customer.repository";
// import { LocationRepository } from "../repositories/location.repository";
// import { CreateCustomerDTO, UpdateCustomerDTO } from "../dto/customer.dto";
// import {
//   BadRequestError,
//   ForbiddenError,
//   NotFoundError,
// } from "../utils/errors/app.error";
// import Customer from "../db/models/customer";
// import Card from "../db/models/card";

// interface CreatorContext {
//   tenantId: string;
//   userId: string;
//   role: string;
//   locationIds: string[];
// }
// const locationRepository = new LocationRepository();

// class CustomerService {
//   async createCustomer(creator: CreatorContext, data: CreateCustomerDTO) {
//     // A cashier or location_admin can only register a customer under a
//     // branch they actually work at - tenant_super_admin isn't restricted,
//     // since they aren't tied to any single branch to begin with.
//     if (
//       creator.role !== "tenant_super_admin" &&
//       !creator.locationIds.includes(data.locationId)
//     ) {
//       throw new ForbiddenError(
//         "You can only register customers at your own branch",
//       );
//     }

//     const location = await locationRepository.findByIdForTenant(
//       creator.tenantId,
//       data.locationId,
//     );
//     if (!location) {
//       throw new BadRequestError(
//         `Location ${data.locationId} not found for this tenant`,
//       );
//     }

//     const customer = await customerRepository.createForTenant(
//       creator.tenantId,
//       {
//         locationId: data.locationId,
//         name: data.name,
//         phone: data.phone,
//         email: data.email ?? null,
//         dob: data.dob ?? null,
//         createdBy: creator.userId,
//         legacyGuid: null,
//       } as any,
//     );

//     return this.toSummary(customer);
//   }

//   // Deliberately tenant-wide, not branch-scoped - a customer's card should
//   // be usable (and their profile findable) at any branch of the same
//   // tenant, not just the one that originally registered them.
//   async searchCustomers(tenantId: string, query: string) {
//     const customers = await customerRepository.searchForTenant(tenantId, query);
//     return customers.map((c) => this.toSummaryWithCards(c));
//   }

//   // Listing, unlike search-by-name/phone above, IS branch-scoped for
//   // location_admin/cashier - "show me my customer base" means "customers
//   // registered at MY branch," while tenant_super_admin sees every
//   // customer across every branch, paginated.
//   async listCustomers(creator: CreatorContext, page = 1, pageSize = 20) {
//     const where =
//       creator.role === "tenant_super_admin"
//         ? {}
//         : { locationId: creator.locationIds };

//     const { rows, count } = await customerRepository.findAndCountForTenant(
//       creator.tenantId,
//       {
//         where: where as any,
//         limit: pageSize,
//         offset: (page - 1) * pageSize,
//         order: [["createdAt", "DESC"]],
//       },
//     );

//     return {
//       customers: rows.map((c) => this.toSummary(c)),
//       pagination: {
//         page,
//         pageSize,
//         total: count,
//         totalPages: Math.ceil(count / pageSize),
//       },
//     };
//   }

//   async getCustomerByPhone(tenantId: string, phone: string) {
//     const customer = await customerRepository.findByPhoneForTenant(
//       tenantId,
//       phone,
//     );
//     if (!customer) {
//       throw new NotFoundError("Customer not found");
//     }
//     return this.toSummary(customer);
//   }

//   async getCustomerById(tenantId: string, customerId: string) {
//     const customer = await customerRepository.findByIdForTenant(
//       tenantId,
//       customerId,
//     );
//     if (!customer) {
//       throw new NotFoundError("Customer not found");
//     }
//     return this.toSummary(customer);
//   }

//   async updateCustomer(
//     tenantId: string,
//     customerId: string,
//     data: UpdateCustomerDTO,
//   ) {
//     const existing = await customerRepository.findByIdForTenant(
//       tenantId,
//       customerId,
//     );
//     if (!existing) {
//       throw new NotFoundError("Customer not found");
//     }
//     const updated = await customerRepository.updateForTenant(
//       tenantId,
//       customerId,
//       data as Partial<Customer>,
//     );
//     return this.toSummary(updated);
//   }

//   async deleteCustomer(tenantId: string, customerId: string) {
//     const existing = await customerRepository.findByIdForTenant(
//       tenantId,
//       customerId,
//     );
//     if (!existing) {
//       throw new NotFoundError("Customer not found");
//     }
//     await customerRepository.deleteForTenant(tenantId, customerId);
//   }

//   private toSummary(customer: Customer) {
//     return {
//       id: customer.id,
//       name: customer.name,
//       phone: customer.phone,
//       email: customer.email,
//       dob: customer.dob,
//       locationId: customer.locationId,
//     };
//   }

//   // Only used where the query eager-loaded Cards (searchCustomers) -
//   // (customer as any).Cards would be undefined everywhere else, since
//   // getCustomerById/updateCustomer/etc. don't include that association.
//   private toSummaryWithCards(customer: Customer) {
//     const cards = ((customer as any).Cards ?? []) as Card[];
//     return {
//       ...this.toSummary(customer),
//       cards: cards.map((card) => ({
//         id: card.id,
//         rfidUid: card.rfidUid,
//         mainBalance: card.mainBalance,
//         bonusBalance: card.bonusBalance,
//         status: card.status,
//       })),
//     };
//   }
// }

// export default new CustomerService();

import customerRepository from "../repositories/customer.repository";
import { LocationRepository } from "../repositories/location.repository";
import { CreateCustomerDTO, UpdateCustomerDTO } from "../dto/customer.dto";
import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from "../utils/errors/app.error";
import Customer from "../db/models/customer";
import Card from "../db/models/card";

interface CreatorContext {
  tenantId: string;
  userId: string;
  role: string;
  locationIds: string[];
}
const locationRepository = new LocationRepository();

class CustomerService {
  async createCustomer(creator: CreatorContext, data: CreateCustomerDTO) {
    // A cashier or location_admin can only register a customer under a
    // branch they actually work at - tenant_super_admin isn't restricted,
    // since they aren't tied to any single branch to begin with.
    if (
      creator.role !== "tenant_super_admin" &&
      !creator.locationIds.includes(data.locationId)
    ) {
      throw new ForbiddenError(
        "You can only register customers at your own branch",
      );
    }

    const location = await locationRepository.findByIdForTenant(
      creator.tenantId,
      data.locationId,
    );
    if (!location) {
      throw new BadRequestError(
        `Location ${data.locationId} not found for this tenant`,
      );
    }

    // A phone number identifies one real person - two customer records
    // sharing a number means duplicate accounts, split card history,
    // and a cashier unable to tell which one they're actually helping.
    // This is the clean, readable version of the failure - the database's
    // own UNIQUE(tenant_id, phone) constraint is the real guarantee
    // underneath, this just turns that into a message worth showing.
    const existingByPhone = await customerRepository.findByPhoneForTenant(
      creator.tenantId,
      data.phone,
    );
    if (existingByPhone) {
      throw new ConflictError(
        `A customer with phone "${data.phone}" is already registered (${existingByPhone.name})`,
      );
    }

    const customer = await customerRepository.createForTenant(
      creator.tenantId,
      {
        locationId: data.locationId,
        name: data.name,
        phone: data.phone,
        email: data.email ?? null,
        dob: data.dob ?? null,
        createdBy: creator.userId,
        legacyGuid: null,
      } as any,
    );

    return this.toSummary(customer);
  }

  // Deliberately tenant-wide, not branch-scoped - a customer's card should
  // be usable (and their profile findable) at any branch of the same
  // tenant, not just the one that originally registered them.
  async searchCustomers(tenantId: string, query: string) {
    const customers = await customerRepository.searchForTenant(tenantId, query);
    return customers.map((c) => this.toSummaryWithCards(c));
  }

  // Listing, unlike search-by-name/phone above, IS branch-scoped for
  // location_admin/cashier - "show me my customer base" means "customers
  // registered at MY branch," while tenant_super_admin sees every
  // customer across every branch, paginated.
  async listCustomers(creator: CreatorContext, page = 1, pageSize = 20) {
    const where =
      creator.role === "tenant_super_admin"
        ? {}
        : { locationId: creator.locationIds };

    const { rows, count } = await customerRepository.findAndCountForTenant(
      creator.tenantId,
      {
        where: where as any,
        limit: pageSize,
        offset: (page - 1) * pageSize,
        order: [["createdAt", "DESC"]],
      },
    );

    return {
      customers: rows.map((c) => this.toSummary(c)),
      pagination: {
        page,
        pageSize,
        total: count,
        totalPages: Math.ceil(count / pageSize),
      },
    };
  }

  async getCustomerByPhone(tenantId: string, phone: string) {
    const customer = await customerRepository.findByPhoneForTenant(
      tenantId,
      phone,
    );
    if (!customer) {
      throw new NotFoundError("Customer not found");
    }
    return this.toSummary(customer);
  }

  async getCustomerById(tenantId: string, customerId: string) {
    const customer = await customerRepository.findByIdForTenant(
      tenantId,
      customerId,
    );
    if (!customer) {
      throw new NotFoundError("Customer not found");
    }
    return this.toSummary(customer);
  }

  async updateCustomer(
    tenantId: string,
    customerId: string,
    data: UpdateCustomerDTO,
  ) {
    const existing = await customerRepository.findByIdForTenant(
      tenantId,
      customerId,
    );
    if (!existing) {
      throw new NotFoundError("Customer not found");
    }

    // Only re-check when the phone is actually changing, and exclude
    // this customer's own record from the match - otherwise saving
    // without changing the phone would incorrectly conflict with itself.
    if (data.phone && data.phone !== existing.phone) {
      const conflict = await customerRepository.findByPhoneForTenant(
        tenantId,
        data.phone,
      );
      if (conflict && conflict.id !== customerId) {
        throw new ConflictError(
          `A customer with phone "${data.phone}" is already registered (${conflict.name})`,
        );
      }
    }

    const updated = await customerRepository.updateForTenant(
      tenantId,
      customerId,
      data as Partial<Customer>,
    );
    return this.toSummary(updated);
  }

  async deleteCustomer(tenantId: string, customerId: string) {
    const existing = await customerRepository.findByIdForTenant(
      tenantId,
      customerId,
    );
    if (!existing) {
      throw new NotFoundError("Customer not found");
    }
    await customerRepository.deleteForTenant(tenantId, customerId);
  }

  private toSummary(customer: Customer) {
    return {
      id: customer.id,
      name: customer.name,
      phone: customer.phone,
      email: customer.email,
      dob: customer.dob,
      locationId: customer.locationId,
    };
  }

  // Only used where the query eager-loaded Cards (searchCustomers) -
  // (customer as any).Cards would be undefined everywhere else, since
  // getCustomerById/updateCustomer/etc. don't include that association.
  private toSummaryWithCards(customer: Customer) {
    const cards = ((customer as any).Cards ?? []) as Card[];
    return {
      ...this.toSummary(customer),
      cards: cards.map((card) => ({
        id: card.id,
        rfidUid: card.rfidUid,
        mainBalance: card.mainBalance,
        bonusBalance: card.bonusBalance,
        status: card.status,
      })),
    };
  }
}

export default new CustomerService();
