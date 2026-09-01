// // // import customerRepository from "../repositories/customer.repository";
// // // import { LocationRepository } from "../repositories/location.repository";
// // // import { CreateCustomerDTO, UpdateCustomerDTO } from "../dto/customer.dto";
// // // import {
// // //   BadRequestError,
// // //   ConflictError,
// // //   ForbiddenError,
// // //   NotFoundError,
// // // } from "../utils/errors/app.error";
// // // import Customer from "../db/models/customer";
// // // import Card from "../db/models/card";
// // // import Location from "../db/models/location";

// // // interface CreatorContext {
// // //   tenantId: string;
// // //   userId: string;
// // //   role: string;
// // //   locationIds: string[];
// // // }
// // // const locationRepository = new LocationRepository();

// // // class CustomerService {
// // //   async createCustomer(creator: CreatorContext, data: CreateCustomerDTO) {
// // //     if (
// // //       creator.role !== "tenant_super_admin" &&
// // //       !creator.locationIds.includes(data.locationId)
// // //     ) {
// // //       throw new ForbiddenError(
// // //         "You can only register customers at your own branch",
// // //       );
// // //     }

// // //     const location = await locationRepository.findByIdForTenant(
// // //       creator.tenantId,
// // //       data.locationId,
// // //     );
// // //     if (!location) {
// // //       throw new BadRequestError(
// // //         `Location ${data.locationId} not found for this tenant`,
// // //       );
// // //     }

// // //     const existingByPhone = await customerRepository.findByPhoneForTenant(
// // //       creator.tenantId,
// // //       data.phone,
// // //     );
// // //     if (existingByPhone) {
// // //       throw new ConflictError(
// // //         `A customer with phone "${data.phone}" is already registered (${existingByPhone.name})`,
// // //       );
// // //     }

// // //     const customer = await customerRepository.createForTenant(
// // //       creator.tenantId,
// // //       {
// // //         locationId: data.locationId,
// // //         name: data.name,
// // //         phone: data.phone,
// // //         email: data.email ?? null,
// // //         dob: data.dob ?? null,
// // //         createdBy: creator.userId,
// // //         legacyGuid: null,
// // //       } as any,
// // //     );

// // //     return this.toSummary(customer, location.name);
// // //   }

// // //   // Was deliberately tenant-wide before (so a card taps correctly at
// // //   // ANY branch) - but this endpoint is also what the Customers
// // //   // management LIST page calls when you type into its search box, and
// // //   // that page should stay branch-scoped just like the plain list is.
// // //   // Real RFID tap-lookups go through cardService.lookupByRfid instead,
// // //   // which remains tenant-wide and is unaffected by this change.
// // //   async searchCustomers(creator: CreatorContext, query: string) {
// // //     const customers = await customerRepository.searchForTenant(creator.tenantId, query);

// // //     const scoped =
// // //       creator.role === "tenant_super_admin"
// // //         ? customers
// // //         : customers.filter((c) => creator.locationIds.includes(c.locationId));

// // //     const locationMap = await this.hydrateLocationNames(creator.tenantId, scoped);
// // //     return scoped.map((c) => this.toSummaryWithCards(c, locationMap.get(c.locationId)));
// // //   }

// // //   async listCustomers(creator: CreatorContext, page = 1, pageSize = 20) {
// // //     const where =
// // //       creator.role === "tenant_super_admin"
// // //         ? {}
// // //         : { locationId: creator.locationIds };

// // //     const { rows, count } = await customerRepository.findAndCountForTenant(
// // //       creator.tenantId,
// // //       {
// // //         where: where as any,
// // //         include: [Card],
// // //         limit: pageSize,
// // //         offset: (page - 1) * pageSize,
// // //         order: [["createdAt", "DESC"]],
// // //       },
// // //     );

// // //     const locationMap = await this.hydrateLocationNames(creator.tenantId, rows);

// // //     return {
// // //       customers: rows.map((c) => this.toSummaryWithCards(c, locationMap.get(c.locationId))),
// // //       pagination: {
// // //         page,
// // //         pageSize,
// // //         total: count,
// // //         totalPages: Math.ceil(count / pageSize),
// // //       },
// // //     };
// // //   }

// // //   async getCustomerByPhone(tenantId: string, phone: string) {
// // //     const customer = await customerRepository.findByPhoneForTenant(tenantId, phone);
// // //     if (!customer) {
// // //       throw new NotFoundError("Customer not found");
// // //     }
// // //     const location = await locationRepository.findByIdForTenant(tenantId, customer.locationId);
// // //     return this.toSummary(customer, location?.name);
// // //   }

// // //   // Now returns the customer's card(s) directly - CustomerDetail.jsx's
// // //   // separate useCustomerCardSearch workaround (a second, fragile
// // //   // dependent query) is no longer needed once this includes what it
// // //   // was always trying to fetch a second time.
// // //   async getCustomerById(tenantId: string, customerId: string) {
// // //     const customer = await Customer.findOne({
// // //       where: { id: customerId, tenantId },
// // //       include: [Card],
// // //     });
// // //     if (!customer) {
// // //       throw new NotFoundError("Customer not found");
// // //     }
// // //     const location = await locationRepository.findByIdForTenant(tenantId, customer.locationId);
// // //     return this.toSummaryWithCards(customer, location?.name);
// // //   }

// // //   async updateCustomer(tenantId: string, customerId: string, data: UpdateCustomerDTO) {
// // //     const existing = await customerRepository.findByIdForTenant(tenantId, customerId);
// // //     if (!existing) {
// // //       throw new NotFoundError("Customer not found");
// // //     }

// // //     if (data.phone && data.phone !== existing.phone) {
// // //       const conflict = await customerRepository.findByPhoneForTenant(tenantId, data.phone);
// // //       if (conflict && conflict.id !== customerId) {
// // //         throw new ConflictError(
// // //           `A customer with phone "${data.phone}" is already registered (${conflict.name})`,
// // //         );
// // //       }
// // //     }

// // //     const updated = await customerRepository.updateForTenant(
// // //       tenantId,
// // //       customerId,
// // //       data as Partial<Customer>,
// // //     );
// // //     const location = await locationRepository.findByIdForTenant(tenantId, updated!.locationId);
// // //     return this.toSummary(updated!, location?.name);
// // //   }

// // //   async deleteCustomer(tenantId: string, customerId: string) {
// // //     const existing = await customerRepository.findByIdForTenant(tenantId, customerId);
// // //     if (!existing) {
// // //       throw new NotFoundError("Customer not found");
// // //     }
// // //     await customerRepository.deleteForTenant(tenantId, customerId);
// // //   }

// // //   // Batches the location-name lookup for a whole list in one query,
// // //   // instead of one extra round trip per row.
// // //   private async hydrateLocationNames(tenantId: string, customers: Customer[]) {
// // //     const locationIds = [...new Set(customers.map((c) => c.locationId))];
// // //     if (locationIds.length === 0) return new Map<string, string>();
// // //     const locations = await Location.findAll({ where: { id: locationIds, tenantId } });
// // //     return new Map(locations.map((l) => [l.id, l.name]));
// // //   }

// // //   private toSummary(customer: Customer, locationName?: string) {
// // //     return {
// // //       id: customer.id,
// // //       name: customer.name,
// // //       phone: customer.phone,
// // //       email: customer.email,
// // //       dob: customer.dob,
// // //       locationId: customer.locationId,
// // //       locationName: locationName ?? null,
// // //     };
// // //   }

// // //   private toSummaryWithCards(customer: Customer, locationName?: string) {
// // //     const cards = ((customer as any).Cards ?? []) as Card[];
// // //     return {
// // //       ...this.toSummary(customer, locationName),
// // //       cards: cards.map((card) => ({
// // //         id: card.id,
// // //         rfidUid: card.rfidUid,
// // //         mainBalance: card.mainBalance,
// // //         bonusBalance: card.bonusBalance,
// // //         status: card.status,
// // //       })),
// // //     };
// // //   }
// // // }

// // // export default new CustomerService();

// // import customerRepository from "../repositories/customer.repository";
// // import { LocationRepository } from "../repositories/location.repository";
// // import { CreateCustomerDTO, UpdateCustomerDTO } from "../dto/customer.dto";
// // import {
// //   BadRequestError,
// //   ConflictError,
// //   ForbiddenError,
// //   NotFoundError,
// // } from "../utils/errors/app.error";
// // import Customer from "../db/models/customer";
// // import Card from "../db/models/card";
// // import Location from "../db/models/location";

// // interface CreatorContext {
// //   tenantId: string;
// //   userId: string;
// //   role: string;
// //   locationIds: string[];
// // }

// // interface CustomerFilters {
// //   locationId?: string;
// //   cardStatus?: string;
// // }

// // const locationRepository = new LocationRepository();

// // class CustomerService {
// //   async createCustomer(creator: CreatorContext, data: CreateCustomerDTO) {
// //     if (
// //       creator.role !== "tenant_super_admin" &&
// //       !creator.locationIds.includes(data.locationId)
// //     ) {
// //       throw new ForbiddenError(
// //         "You can only register customers at your own branch",
// //       );
// //     }

// //     const location = await locationRepository.findByIdForTenant(
// //       creator.tenantId,
// //       data.locationId,
// //     );
// //     if (!location) {
// //       throw new BadRequestError(
// //         `Location ${data.locationId} not found for this tenant`,
// //       );
// //     }

// //     const existingByPhone = await customerRepository.findByPhoneForTenant(
// //       creator.tenantId,
// //       data.phone,
// //     );
// //     if (existingByPhone) {
// //       throw new ConflictError(
// //         `A customer with phone "${data.phone}" is already registered (${existingByPhone.name})`,
// //       );
// //     }

// //     const customer = await customerRepository.createForTenant(
// //       creator.tenantId,
// //       {
// //         locationId: data.locationId,
// //         name: data.name,
// //         phone: data.phone,
// //         email: data.email ?? null,
// //         dob: data.dob ?? null,
// //         createdBy: creator.userId,
// //         legacyGuid: null,
// //       } as any,
// //     );

// //     return this.toSummary(customer, location.name);
// //   }

// //   // Same tenant-wide/branch-scoped split as before, now with an optional
// //   // extra narrowing: a tenant_super_admin can filter to ONE specific
// //   // branch (via BranchSwitcher), and anyone can filter by card status.
// //   // Filtering is in-memory since searchForTenant already returns the
// //   // full match set - same pattern the role-scoping already used here.
// //   async searchCustomers(
// //     creator: CreatorContext,
// //     query: string,
// //     filters: CustomerFilters = {},
// //   ) {
// //     const customers = await customerRepository.searchForTenant(
// //       creator.tenantId,
// //       query,
// //     );

// //     let scoped =
// //       creator.role === "tenant_super_admin"
// //         ? customers
// //         : customers.filter((c) => creator.locationIds.includes(c.locationId));

// //     if (filters.locationId) {
// //       scoped = scoped.filter((c) => c.locationId === filters.locationId);
// //     }

// //     if (filters.cardStatus) {
// //       scoped = scoped.filter((c) =>
// //         ((c as any).Cards ?? []).some(
// //           (card: any) => card.status === filters.cardStatus,
// //         ),
// //       );
// //     }

// //     const locationMap = await this.hydrateLocationNames(
// //       creator.tenantId,
// //       scoped,
// //     );
// //     return scoped.map((c) =>
// //       this.toSummaryWithCards(c, locationMap.get(c.locationId)),
// //     );
// //   }

// //   async listCustomers(
// //     creator: CreatorContext,
// //     page = 1,
// //     pageSize = 20,
// //     filters: CustomerFilters = {},
// //   ) {
// //     const where: any =
// //       creator.role === "tenant_super_admin"
// //         ? {}
// //         : { locationId: creator.locationIds };

// //     // A super admin can narrow to one branch. Anyone else is already
// //     // locked to their own branch(es) above - if they somehow pass a
// //     // locationId outside that set, it's simply ignored, never widened.
// //     if (
// //       filters.locationId &&
// //       (creator.role === "tenant_super_admin" ||
// //         creator.locationIds.includes(filters.locationId))
// //     ) {
// //       where.locationId = filters.locationId;
// //     }

// //     const include: any[] = filters.cardStatus
// //       ? [{ model: Card, where: { status: filters.cardStatus }, required: true }]
// //       : [Card];

// //     // NOTE: filtering by a hasMany include (Card) can inflate the count
// //     // if findAndCountForTenant doesn't already set distinct:true internally
// //     // - I don't have that repository method's implementation to confirm
// //     // either way. Worth a quick check if pagination totals look off once
// //     // cardStatus filtering is actually used with a customer that has
// //     // multiple cards.
// //     const { rows, count } = await customerRepository.findAndCountForTenant(
// //       creator.tenantId,
// //       {
// //         where,
// //         include,
// //         limit: pageSize,
// //         offset: (page - 1) * pageSize,
// //         order: [["createdAt", "DESC"]],
// //       },
// //     );

// //     const locationMap = await this.hydrateLocationNames(creator.tenantId, rows);

// //     return {
// //       customers: rows.map((c) =>
// //         this.toSummaryWithCards(c, locationMap.get(c.locationId)),
// //       ),
// //       pagination: {
// //         page,
// //         pageSize,
// //         total: count,
// //         totalPages: Math.ceil(count / pageSize),
// //       },
// //     };
// //   }

// //   async getCustomerByPhone(tenantId: string, phone: string) {
// //     const customer = await customerRepository.findByPhoneForTenant(
// //       tenantId,
// //       phone,
// //     );
// //     if (!customer) {
// //       throw new NotFoundError("Customer not found");
// //     }
// //     const location = await locationRepository.findByIdForTenant(
// //       tenantId,
// //       customer.locationId,
// //     );
// //     return this.toSummary(customer, location?.name);
// //   }

// //   async getCustomerById(tenantId: string, customerId: string) {
// //     const customer = await Customer.findOne({
// //       where: { id: customerId, tenantId },
// //       include: [Card],
// //     });
// //     if (!customer) {
// //       throw new NotFoundError("Customer not found");
// //     }
// //     const location = await locationRepository.findByIdForTenant(
// //       tenantId,
// //       customer.locationId,
// //     );
// //     return this.toSummaryWithCards(customer, location?.name);
// //   }

// //   async updateCustomer(
// //     tenantId: string,
// //     customerId: string,
// //     data: UpdateCustomerDTO,
// //   ) {
// //     const existing = await customerRepository.findByIdForTenant(
// //       tenantId,
// //       customerId,
// //     );
// //     if (!existing) {
// //       throw new NotFoundError("Customer not found");
// //     }

// //     if (data.phone && data.phone !== existing.phone) {
// //       const conflict = await customerRepository.findByPhoneForTenant(
// //         tenantId,
// //         data.phone,
// //       );
// //       if (conflict && conflict.id !== customerId) {
// //         throw new ConflictError(
// //           `A customer with phone "${data.phone}" is already registered (${conflict.name})`,
// //         );
// //       }
// //     }

// //     const updated = await customerRepository.updateForTenant(
// //       tenantId,
// //       customerId,
// //       data as Partial<Customer>,
// //     );
// //     const location = await locationRepository.findByIdForTenant(
// //       tenantId,
// //       updated!.locationId,
// //     );
// //     return this.toSummary(updated!, location?.name);
// //   }

// //   async deleteCustomer(tenantId: string, customerId: string) {
// //     const existing = await customerRepository.findByIdForTenant(
// //       tenantId,
// //       customerId,
// //     );
// //     if (!existing) {
// //       throw new NotFoundError("Customer not found");
// //     }
// //     await customerRepository.deleteForTenant(tenantId, customerId);
// //   }

// //   private async hydrateLocationNames(tenantId: string, customers: Customer[]) {
// //     const locationIds = [...new Set(customers.map((c) => c.locationId))];
// //     if (locationIds.length === 0) return new Map<string, string>();
// //     const locations = await Location.findAll({
// //       where: { id: locationIds, tenantId },
// //     });
// //     return new Map(locations.map((l) => [l.id, l.name]));
// //   }

// //   private toSummary(customer: Customer, locationName?: string) {
// //     return {
// //       id: customer.id,
// //       name: customer.name,
// //       phone: customer.phone,
// //       email: customer.email,
// //       dob: customer.dob,
// //       locationId: customer.locationId,
// //       locationName: locationName ?? null,
// //     };
// //   }

// //   private toSummaryWithCards(customer: Customer, locationName?: string) {
// //     const cards = ((customer as any).Cards ?? []) as Card[];
// //     return {
// //       ...this.toSummary(customer, locationName),
// //       cards: cards.map((card) => ({
// //         id: card.id,
// //         rfidUid: card.rfidUid,
// //         mainBalance: card.mainBalance,
// //         bonusBalance: card.bonusBalance,
// //         ticketBalance: card.ticketBalance, // NEW - was missing entirely, frontend's Tickets column needs this
// //         status: card.status,
// //       })),
// //     };
// //   }
// // }

// // export default new CustomerService();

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
// import Location from "../db/models/location";

// interface CreatorContext {
//   tenantId: string;
//   userId: string;
//   role: string;
//   locationIds: string[];
// }

// interface CustomerFilters {
//   locationId?: string;
//   cardStatus?: string;
// }

// const locationRepository = new LocationRepository();

// class CustomerService {
//   // FIXED - duplicate-phone blocking removed here to match
//   // card.service.ts's registerCustomerWithCard, which never had this
//   // check. Shared phone numbers are now a supported case everywhere,
//   // not just through the cashier till - a parent registering a second
//   // child on their own number works from this admin-side path too.
//   async createCustomer(creator: CreatorContext, data: CreateCustomerDTO) {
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

//     return this.toSummary(customer, location.name);
//   }

//   // Same tenant-wide/branch-scoped split as before, now with an optional
//   // extra narrowing: a tenant_super_admin can filter to ONE specific
//   // branch (via BranchSwitcher), and anyone can filter by card status.
//   // Filtering is in-memory since searchForTenant already returns the
//   // full match set - same pattern the role-scoping already used here.
//   async searchCustomers(
//     creator: CreatorContext,
//     query: string,
//     filters: CustomerFilters = {},
//   ) {
//     const customers = await customerRepository.searchForTenant(
//       creator.tenantId,
//       query,
//     );

//     let scoped =
//       creator.role === "tenant_super_admin"
//         ? customers
//         : customers.filter((c) => creator.locationIds.includes(c.locationId));

//     if (filters.locationId) {
//       scoped = scoped.filter((c) => c.locationId === filters.locationId);
//     }

//     if (filters.cardStatus) {
//       scoped = scoped.filter((c) =>
//         ((c as any).Cards ?? []).some(
//           (card: any) => card.status === filters.cardStatus,
//         ),
//       );
//     }

//     const locationMap = await this.hydrateLocationNames(
//       creator.tenantId,
//       scoped,
//     );
//     return scoped.map((c) =>
//       this.toSummaryWithCards(c, locationMap.get(c.locationId)),
//     );
//   }

//   async listCustomers(
//     creator: CreatorContext,
//     page = 1,
//     pageSize = 20,
//     filters: CustomerFilters = {},
//   ) {
//     const where: any =
//       creator.role === "tenant_super_admin"
//         ? {}
//         : { locationId: creator.locationIds };

//     // A super admin can narrow to one branch. Anyone else is already
//     // locked to their own branch(es) above - if they somehow pass a
//     // locationId outside that set, it's simply ignored, never widened.
//     if (
//       filters.locationId &&
//       (creator.role === "tenant_super_admin" ||
//         creator.locationIds.includes(filters.locationId))
//     ) {
//       where.locationId = filters.locationId;
//     }

//     const include: any[] = filters.cardStatus
//       ? [{ model: Card, where: { status: filters.cardStatus }, required: true }]
//       : [Card];

//     // NOTE: filtering by a hasMany include (Card) can inflate the count
//     // if findAndCountForTenant doesn't already set distinct:true internally
//     // - I don't have that repository method's implementation to confirm
//     // either way. Worth a quick check if pagination totals look off once
//     // cardStatus filtering is actually used with a customer that has
//     // multiple cards.
//     const { rows, count } = await customerRepository.findAndCountForTenant(
//       creator.tenantId,
//       {
//         where,
//         include,
//         limit: pageSize,
//         offset: (page - 1) * pageSize,
//         order: [["createdAt", "DESC"]],
//       },
//     );

//     const locationMap = await this.hydrateLocationNames(creator.tenantId, rows);

//     return {
//       customers: rows.map((c) =>
//         this.toSummaryWithCards(c, locationMap.get(c.locationId)),
//       ),
//       pagination: {
//         page,
//         pageSize,
//         total: count,
//         totalPages: Math.ceil(count / pageSize),
//       },
//     };
//   }

//   // Kept for callers that genuinely want a single match (e.g. a
//   // one-off internal lookup). NOT the right method for login or any
//   // shared-number picker UI - see getCustomersByPhone below.
//   async getCustomerByPhone(tenantId: string, phone: string) {
//     const customer = await customerRepository.findByPhoneForTenant(
//       tenantId,
//       phone,
//     );
//     if (!customer) {
//       throw new NotFoundError("Customer not found");
//     }
//     const location = await locationRepository.findByIdForTenant(
//       tenantId,
//       customer.locationId,
//     );
//     return this.toSummary(customer, location?.name);
//   }

//   // NEW - the real "show every profile under this phone number"
//   // lookup. Powers customer login (OTP verifies the phone, then this
//   // lists every profile registered on it so the person picks which
//   // child/account they want) and can equally back a cashier-side
//   // "search by phone" mode alongside the existing RFID tap lookup.
//   // Returns an empty array rather than throwing when nothing matches -
//   // "no profiles yet, register one" is a valid, expected UI state here,
//   // not an error.
//   async getCustomersByPhone(tenantId: string, phone: string) {
//     const customers = await customerRepository.findAllByPhoneForTenant(
//       tenantId,
//       phone,
//     );
//     const locationMap = await this.hydrateLocationNames(tenantId, customers);
//     return customers.map((c) =>
//       this.toSummaryWithCards(c, locationMap.get(c.locationId)),
//     );
//   }

//   async getCustomerById(tenantId: string, customerId: string) {
//     const customer = await Customer.findOne({
//       where: { id: customerId, tenantId },
//       include: [Card],
//     });
//     if (!customer) {
//       throw new NotFoundError("Customer not found");
//     }
//     const location = await locationRepository.findByIdForTenant(
//       tenantId,
//       customer.locationId,
//     );
//     return this.toSummaryWithCards(customer, location?.name);
//   }

//   // FIXED - duplicate-phone blocking removed on phone changes too, for
//   // the same reason as createCustomer above: a customer's phone can now
//   // legitimately match another profile's (shared household number)
//   // without that being an error.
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
//     const location = await locationRepository.findByIdForTenant(
//       tenantId,
//       updated!.locationId,
//     );
//     return this.toSummary(updated!, location?.name);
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

//   private async hydrateLocationNames(tenantId: string, customers: Customer[]) {
//     const locationIds = [...new Set(customers.map((c) => c.locationId))];
//     if (locationIds.length === 0) return new Map<string, string>();
//     const locations = await Location.findAll({
//       where: { id: locationIds, tenantId },
//     });
//     return new Map(locations.map((l) => [l.id, l.name]));
//   }

//   private toSummary(customer: Customer, locationName?: string) {
//     return {
//       id: customer.id,
//       name: customer.name,
//       phone: customer.phone,
//       email: customer.email,
//       dob: customer.dob,
//       locationId: customer.locationId,
//       locationName: locationName ?? null,
//       isVip: customer.isVip,
//     };
//   }

//   private toSummaryWithCards(customer: Customer, locationName?: string) {
//     const cards = ((customer as any).Cards ?? []) as Card[];
//     return {
//       ...this.toSummary(customer, locationName),
//       cards: cards.map((card) => ({
//         id: card.id,
//         rfidUid: card.rfidUid,
//         mainBalance: card.mainBalance,
//         bonusBalance: card.bonusBalance,
//         ticketBalance: card.ticketBalance,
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
  ForbiddenError,
  NotFoundError,
} from "../utils/errors/app.error";
import Customer from "../db/models/customer";
import Card from "../db/models/card";
import Location from "../db/models/location";

interface CreatorContext {
  tenantId: string;
  userId: string;
  role: string;
  locationIds: string[];
}

interface CustomerFilters {
  locationId?: string;
  cardStatus?: string;
}

const locationRepository = new LocationRepository();

class CustomerService {
  // FIXED - duplicate-phone blocking removed here to match
  // card.service.ts's registerCustomerWithCard, which never had this
  // check. Shared phone numbers are now a supported case everywhere,
  // not just through the cashier till - a parent registering a second
  // child on their own number works from this admin-side path too.
  async createCustomer(creator: CreatorContext, data: CreateCustomerDTO) {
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

    return this.toSummary(customer, location.name);
  }

  // Same tenant-wide/branch-scoped split as before, now with an optional
  // extra narrowing: a tenant_super_admin can filter to ONE specific
  // branch (via BranchSwitcher), and anyone can filter by card status.
  // Filtering is in-memory since searchForTenant already returns the
  // full match set - same pattern the role-scoping already used here.
  async searchCustomers(
    creator: CreatorContext,
    query: string,
    filters: CustomerFilters = {},
  ) {
    const customers = await customerRepository.searchForTenant(
      creator.tenantId,
      query,
    );

    let scoped =
      creator.role === "tenant_super_admin"
        ? customers
        : customers.filter((c) => creator.locationIds.includes(c.locationId));

    if (filters.locationId) {
      scoped = scoped.filter((c) => c.locationId === filters.locationId);
    }

    if (filters.cardStatus) {
      scoped = scoped.filter((c) =>
        ((c as any).Cards ?? []).some(
          (card: any) => card.status === filters.cardStatus,
        ),
      );
    }

    // Same defensive dedupe as listCustomers - I don't have
    // searchForTenant's implementation to confirm it's immune to the
    // same hasMany row-multiplication issue, so this guards against
    // it here too regardless of what that repository method does
    // internally.
    const seen = new Set<string>();
    scoped = scoped.filter((c) => {
      if (seen.has(c.id)) return false;
      seen.add(c.id);
      return true;
    });

    const locationMap = await this.hydrateLocationNames(
      creator.tenantId,
      scoped,
    );
    return scoped.map((c) =>
      this.toSummaryWithCards(c, locationMap.get(c.locationId)),
    );
  }

  async listCustomers(
    creator: CreatorContext,
    page = 1,
    pageSize = 20,
    filters: CustomerFilters = {},
  ) {
    const where: any =
      creator.role === "tenant_super_admin"
        ? {}
        : { locationId: creator.locationIds };

    // A super admin can narrow to one branch. Anyone else is already
    // locked to their own branch(es) above - if they somehow pass a
    // locationId outside that set, it's simply ignored, never widened.
    if (
      filters.locationId &&
      (creator.role === "tenant_super_admin" ||
        creator.locationIds.includes(filters.locationId))
    ) {
      where.locationId = filters.locationId;
    }

    const include: any[] = filters.cardStatus
      ? [{ model: Card, where: { status: filters.cardStatus }, required: true }]
      : [Card];

    // FIXED - the actual bug. Card is a hasMany association, so
    // joining it without distinct:true made Sequelize return one row
    // per CARD, not one row per customer - a customer with two cards
    // (e.g. an active one plus a lost one from a reissue) came back
    // twice, same customer.id both times. That's exactly what
    // produced "two children with the same key" on the frontend and
    // the same customer appearing twice with different cards.
    // distinct:true tells Sequelize's COUNT and pagination to key off
    // the customer's own primary key, not the joined rows.
     const { rows, count } = await customerRepository.findAndCountForTenant(
      creator.tenantId,
      {
        where,
        include,
        limit: pageSize,
        offset: (page - 1) * pageSize,
        order: [["createdAt", "DESC"]],
        distinct: true,
      } as any,
    );

    // Defensive backstop regardless of whether findAndCountForTenant
    // actually forwards distinct through to Sequelize (I don't have
    // that repository method's implementation to confirm it does) -
    // even if the underlying query still multiplies rows somehow,
    // the frontend must never receive the same customer twice.
    const seen = new Set<string>();
    const dedupedRows = rows.filter((c) => {
      if (seen.has(c.id)) return false;
      seen.add(c.id);
      return true;
    });

    const locationMap = await this.hydrateLocationNames(
      creator.tenantId,
      dedupedRows,
    );

    return {
      customers: dedupedRows.map((c) =>
        this.toSummaryWithCards(c, locationMap.get(c.locationId)),
      ),
      pagination: {
        page,
        pageSize,
        total: count,
        totalPages: Math.ceil(count / pageSize),
      },
    };
  }

  // Kept for callers that genuinely want a single match (e.g. a
  // one-off internal lookup). NOT the right method for login or any
  // shared-number picker UI - see getCustomersByPhone below.
  async getCustomerByPhone(tenantId: string, phone: string) {
    const customer = await customerRepository.findByPhoneForTenant(
      tenantId,
      phone,
    );
    if (!customer) {
      throw new NotFoundError("Customer not found");
    }
    const location = await locationRepository.findByIdForTenant(
      tenantId,
      customer.locationId,
    );
    return this.toSummary(customer, location?.name);
  }

  // NEW - the real "show every profile under this phone number"
  // lookup. Powers customer login (OTP verifies the phone, then this
  // lists every profile registered on it so the person picks which
  // child/account they want) and can equally back a cashier-side
  // "search by phone" mode alongside the existing RFID tap lookup.
  // Returns an empty array rather than throwing when nothing matches -
  // "no profiles yet, register one" is a valid, expected UI state here,
  // not an error.
  async getCustomersByPhone(tenantId: string, phone: string) {
    const customers = await customerRepository.findAllByPhoneForTenant(
      tenantId,
      phone,
    );
    const locationMap = await this.hydrateLocationNames(tenantId, customers);
    return customers.map((c) =>
      this.toSummaryWithCards(c, locationMap.get(c.locationId)),
    );
  }

  async getCustomerById(tenantId: string, customerId: string) {
    const customer = await Customer.findOne({
      where: { id: customerId, tenantId },
      include: [Card],
    });
    if (!customer) {
      throw new NotFoundError("Customer not found");
    }
    const location = await locationRepository.findByIdForTenant(
      tenantId,
      customer.locationId,
    );
    return this.toSummaryWithCards(customer, location?.name);
  }

  // FIXED - duplicate-phone blocking removed on phone changes too, for
  // the same reason as createCustomer above: a customer's phone can now
  // legitimately match another profile's (shared household number)
  // without that being an error.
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

    const updated = await customerRepository.updateForTenant(
      tenantId,
      customerId,
      data as Partial<Customer>,
    );
    const location = await locationRepository.findByIdForTenant(
      tenantId,
      updated!.locationId,
    );
    return this.toSummary(updated!, location?.name);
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

  private async hydrateLocationNames(tenantId: string, customers: Customer[]) {
    const locationIds = [...new Set(customers.map((c) => c.locationId))];
    if (locationIds.length === 0) return new Map<string, string>();
    const locations = await Location.findAll({
      where: { id: locationIds, tenantId },
    });
    return new Map(locations.map((l) => [l.id, l.name]));
  }

  private toSummary(customer: Customer, locationName?: string) {
    return {
      id: customer.id,
      name: customer.name,
      phone: customer.phone,
      email: customer.email,
      dob: customer.dob,
      locationId: customer.locationId,
      locationName: locationName ?? null,
      isVip: customer.isVip,
    };
  }

  private toSummaryWithCards(customer: Customer, locationName?: string) {
    const cards = ((customer as any).Cards ?? []) as Card[];
    return {
      ...this.toSummary(customer, locationName),
      cards: cards.map((card) => ({
        id: card.id,
        rfidUid: card.rfidUid,
        mainBalance: card.mainBalance,
        bonusBalance: card.bonusBalance,
        ticketBalance: card.ticketBalance,
        status: card.status,
      })),
    };
  }
}

export default new CustomerService();
