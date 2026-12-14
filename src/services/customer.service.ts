// // import customerRepository from "../repositories/customer.repository";
// // import { LocationRepository } from "../repositories/location.repository";
// // import { CreateCustomerDTO, UpdateCustomerDTO } from "../dto/customer.dto";
// // import {
// //   BadRequestError,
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
// //   // FIXED - duplicate-phone blocking removed here to match
// //   // card.service.ts's registerCustomerWithCard, which never had this
// //   // check. Shared phone numbers are now a supported case everywhere,
// //   // not just through the cashier till - a parent registering a second
// //   // child on their own number works from this admin-side path too.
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

// //   // CHANGED (multi-branch) - this is the cashier/manager "find a
// //   // customer to serve" search, not an admin report, so it is now
// //   // tenant-wide for every role: a customer registered at any branch
// //   // can be found and served from any other branch. Branch is never
// //   // dropped from the result (toSummary/toSummaryWithCards always
// //   // include locationId/locationName), so the frontend can still show
// //   // "Home: <branch>" next to a result that isn't the cashier's own
// //   // branch - this is a visibility/display concern now, not an access
// //   // restriction. listCustomers() below (the admin customer-list page)
// //   // intentionally keeps the old branch-scoped behavior - that is a
// //   // management view, not a service-counter lookup.
// //   async searchCustomers(
// //     creator: CreatorContext,
// //     query: string,
// //     filters: CustomerFilters = {},
// //   ) {
// //     const customers = await customerRepository.searchForTenant(
// //       creator.tenantId,
// //       query,
// //     );

// //     let scoped = customers;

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

// //     // Same defensive dedupe as listCustomers - I don't have
// //     // searchForTenant's implementation to confirm it's immune to the
// //     // same hasMany row-multiplication issue, so this guards against
// //     // it here too regardless of what that repository method does
// //     // internally.
// //     const seen = new Set<string>();
// //     scoped = scoped.filter((c) => {
// //       if (seen.has(c.id)) return false;
// //       seen.add(c.id);
// //       return true;
// //     });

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
// //     // CHANGED (multi-branch) - the admin customer LIST is now
// //     // tenant-wide for every role, same as searchCustomers() above -
// //     // a cashier/location_admin browsing this page sees every branch's
// //     // customers, not just their own, matching what search already
// //     // gave them. Any role can narrow to one specific branch (or back
// //     // to "all") via filters.locationId - it's no longer restricted to
// //     // tenant_super_admin or to the caller's own locationIds.
// //     const where: any = {};
// //     if (filters.locationId) {
// //       where.locationId = filters.locationId;
// //     }

// //     const include: any[] = filters.cardStatus
// //       ? [{ model: Card, where: { status: filters.cardStatus }, required: true }]
// //       : [Card];

// //     // FIXED - the actual bug. Card is a hasMany association, so
// //     // joining it without distinct:true made Sequelize return one row
// //     // per CARD, not one row per customer - a customer with two cards
// //     // (e.g. an active one plus a lost one from a reissue) came back
// //     // twice, same customer.id both times. That's exactly what
// //     // produced "two children with the same key" on the frontend and
// //     // the same customer appearing twice with different cards.
// //     // distinct:true tells Sequelize's COUNT and pagination to key off
// //     // the customer's own primary key, not the joined rows.
// //     const { rows, count } = await customerRepository.findAndCountForTenant(
// //       creator.tenantId,
// //       {
// //         where,
// //         include,
// //         limit: pageSize,
// //         offset: (page - 1) * pageSize,
// //         order: [["createdAt", "DESC"]],
// //         distinct: true,
// //       } as any,
// //     );

// //     // Defensive backstop regardless of whether findAndCountForTenant
// //     // actually forwards distinct through to Sequelize (I don't have
// //     // that repository method's implementation to confirm it does) -
// //     // even if the underlying query still multiplies rows somehow,
// //     // the frontend must never receive the same customer twice.
// //     const seen = new Set<string>();
// //     const dedupedRows = rows.filter((c) => {
// //       if (seen.has(c.id)) return false;
// //       seen.add(c.id);
// //       return true;
// //     });

// //     const locationMap = await this.hydrateLocationNames(
// //       creator.tenantId,
// //       dedupedRows,
// //     );

// //     return {
// //       customers: dedupedRows.map((c) =>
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

// //   // Kept for callers that genuinely want a single match (e.g. a
// //   // one-off internal lookup). NOT the right method for login or any
// //   // shared-number picker UI - see getCustomersByPhone below.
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

// //   // NEW - the real "show every profile under this phone number"
// //   // lookup. Powers customer login (OTP verifies the phone, then this
// //   // lists every profile registered on it so the person picks which
// //   // child/account they want) and can equally back a cashier-side
// //   // "search by phone" mode alongside the existing RFID tap lookup.
// //   // Returns an empty array rather than throwing when nothing matches -
// //   // "no profiles yet, register one" is a valid, expected UI state here,
// //   // not an error.
// //   async getCustomersByPhone(tenantId: string, phone: string) {
// //     const customers = await customerRepository.findAllByPhoneForTenant(
// //       tenantId,
// //       phone,
// //     );
// //     const locationMap = await this.hydrateLocationNames(tenantId, customers);
// //     return customers.map((c) =>
// //       this.toSummaryWithCards(c, locationMap.get(c.locationId)),
// //     );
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

// //   // FIXED - duplicate-phone blocking removed on phone changes too, for
// //   // the same reason as createCustomer above: a customer's phone can now
// //   // legitimately match another profile's (shared household number)
// //   // without that being an error.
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
// //       isVip: customer.isVip,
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
// //         ticketBalance: card.ticketBalance,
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

//   // CHANGED (multi-branch) - this is the cashier/manager "find a
//   // customer to serve" search, not an admin report, so it is now
//   // tenant-wide for every role: a customer registered at any branch
//   // can be found and served from any other branch. Branch is never
//   // dropped from the result (toSummary/toSummaryWithCards always
//   // include locationId/locationName), so the frontend can still show
//   // "Home: <branch>" next to a result that isn't the cashier's own
//   // branch - this is a visibility/display concern now, not an access
//   // restriction. listCustomers() below (the admin customer-list page)
//   // intentionally keeps the old branch-scoped behavior - that is a
//   // management view, not a service-counter lookup.
//   async searchCustomers(
//     creator: CreatorContext,
//     query: string,
//     filters: CustomerFilters = {},
//   ) {
//     const customers = await customerRepository.searchForTenant(
//       creator.tenantId,
//       query,
//     );

//     let scoped = customers;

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

//     // Same defensive dedupe as listCustomers - I don't have
//     // searchForTenant's implementation to confirm it's immune to the
//     // same hasMany row-multiplication issue, so this guards against
//     // it here too regardless of what that repository method does
//     // internally.
//     const seen = new Set<string>();
//     scoped = scoped.filter((c) => {
//       if (seen.has(c.id)) return false;
//       seen.add(c.id);
//       return true;
//     });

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
//     // CHANGED (multi-branch) - the admin customer LIST is now
//     // tenant-wide for every role, same as searchCustomers() above -
//     // a cashier/location_admin browsing this page sees every branch's
//     // customers, not just their own, matching what search already
//     // gave them. Any role can narrow to one specific branch (or back
//     // to "all") via filters.locationId - it's no longer restricted to
//     // tenant_super_admin or to the caller's own locationIds.
//     const where: any = {};
//     if (filters.locationId) {
//       where.locationId = filters.locationId;
//     }

//     const include: any[] = filters.cardStatus
//       ? [{ model: Card, where: { status: filters.cardStatus }, required: true }]
//       : [Card];

//     // FIXED - the actual bug. Card is a hasMany association, so
//     // joining it without distinct:true made Sequelize return one row
//     // per CARD, not one row per customer - a customer with two cards
//     // (e.g. an active one plus a lost one from a reissue) came back
//     // twice, same customer.id both times. That's exactly what
//     // produced "two children with the same key" on the frontend and
//     // the same customer appearing twice with different cards.
//     // distinct:true tells Sequelize's COUNT and pagination to key off
//     // the customer's own primary key, not the joined rows.
//     const { rows, count } = await customerRepository.findAndCountForTenant(
//       creator.tenantId,
//       {
//         where,
//         include,
//         limit: pageSize,
//         offset: (page - 1) * pageSize,
//         order: [["createdAt", "DESC"]],
//         distinct: true,
//       } as any,
//     );

//     // Defensive backstop regardless of whether findAndCountForTenant
//     // actually forwards distinct through to Sequelize (I don't have
//     // that repository method's implementation to confirm it does) -
//     // even if the underlying query still multiplies rows somehow,
//     // the frontend must never receive the same customer twice.
//     const seen = new Set<string>();
//     const dedupedRows = rows.filter((c) => {
//       if (seen.has(c.id)) return false;
//       seen.add(c.id);
//       return true;
//     });

//     const locationMap = await this.hydrateLocationNames(
//       creator.tenantId,
//       dedupedRows,
//     );

//     return {
//       customers: dedupedRows.map((c) =>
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
//       vipMode: customer.vipMode ?? "auto",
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

//   // CHANGED (multi-branch) - this is the cashier/manager "find a
//   // customer to serve" search, not an admin report, so it is now
//   // tenant-wide for every role: a customer registered at any branch
//   // can be found and served from any other branch. Branch is never
//   // dropped from the result (toSummary/toSummaryWithCards always
//   // include locationId/locationName), so the frontend can still show
//   // "Home: <branch>" next to a result that isn't the cashier's own
//   // branch - this is a visibility/display concern now, not an access
//   // restriction. listCustomers() below (the admin customer-list page)
//   // intentionally keeps the old branch-scoped behavior - that is a
//   // management view, not a service-counter lookup.
//   async searchCustomers(
//     creator: CreatorContext,
//     query: string,
//     filters: CustomerFilters = {},
//   ) {
//     const customers = await customerRepository.searchForTenant(
//       creator.tenantId,
//       query,
//     );

//     let scoped = customers;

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

//     // Same defensive dedupe as listCustomers - I don't have
//     // searchForTenant's implementation to confirm it's immune to the
//     // same hasMany row-multiplication issue, so this guards against
//     // it here too regardless of what that repository method does
//     // internally.
//     const seen = new Set<string>();
//     scoped = scoped.filter((c) => {
//       if (seen.has(c.id)) return false;
//       seen.add(c.id);
//       return true;
//     });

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
//     // CHANGED (multi-branch) - the admin customer LIST is now
//     // tenant-wide for every role, same as searchCustomers() above -
//     // a cashier/location_admin browsing this page sees every branch's
//     // customers, not just their own, matching what search already
//     // gave them. Any role can narrow to one specific branch (or back
//     // to "all") via filters.locationId - it's no longer restricted to
//     // tenant_super_admin or to the caller's own locationIds.
//     const where: any = {};
//     if (filters.locationId) {
//       where.locationId = filters.locationId;
//     }

//     const include: any[] = filters.cardStatus
//       ? [{ model: Card, where: { status: filters.cardStatus }, required: true }]
//       : [Card];

//     // FIXED - the actual bug. Card is a hasMany association, so
//     // joining it without distinct:true made Sequelize return one row
//     // per CARD, not one row per customer - a customer with two cards
//     // (e.g. an active one plus a lost one from a reissue) came back
//     // twice, same customer.id both times. That's exactly what
//     // produced "two children with the same key" on the frontend and
//     // the same customer appearing twice with different cards.
//     // distinct:true tells Sequelize's COUNT and pagination to key off
//     // the customer's own primary key, not the joined rows.
//     const { rows, count } = await customerRepository.findAndCountForTenant(
//       creator.tenantId,
//       {
//         where,
//         include,
//         limit: pageSize,
//         offset: (page - 1) * pageSize,
//         order: [["createdAt", "DESC"]],
//         distinct: true,
//       } as any,
//     );

//     // Defensive backstop regardless of whether findAndCountForTenant
//     // actually forwards distinct through to Sequelize (I don't have
//     // that repository method's implementation to confirm it does) -
//     // even if the underlying query still multiplies rows somehow,
//     // the frontend must never receive the same customer twice.
//     const seen = new Set<string>();
//     const dedupedRows = rows.filter((c) => {
//       if (seen.has(c.id)) return false;
//       seen.add(c.id);
//       return true;
//     });

//     const locationMap = await this.hydrateLocationNames(
//       creator.tenantId,
//       dedupedRows,
//     );

//     return {
//       customers: dedupedRows.map((c) =>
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
import { Op } from "sequelize";
import {
  Viewer,
  customerLocationWhere,
  filterVisible,
  assertCustomerVisible,
  retiredCustomerWhere,
} from "./customerVisibility";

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

  // CHANGED (multi-branch) - this is the cashier/manager "find a
  // customer to serve" search, not an admin report, so it is now
  // tenant-wide for every role: a customer registered at any branch
  // can be found and served from any other branch. Branch is never
  // dropped from the result (toSummary/toSummaryWithCards always
  // include locationId/locationName), so the frontend can still show
  // "Home: <branch>" next to a result that isn't the cashier's own
  // branch - this is a visibility/display concern now, not an access
  // restriction. listCustomers() below (the admin customer-list page)
  // intentionally keeps the old branch-scoped behavior - that is a
  // management view, not a service-counter lookup.
  async searchCustomers(
    creator: CreatorContext,
    query: string,
    filters: CustomerFilters = {},
  ) {
    const customers = await customerRepository.searchForTenant(
      creator.tenantId,
      query,
    );

    // Private-branch rule (no-op unless a branch is switched to private).
    let scoped = await filterVisible(
      creator,
      customers,
      (c) => c.locationId,
      (c) => c.id,
    );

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
    // CHANGED (multi-branch) - the admin customer LIST is now
    // tenant-wide for every role, same as searchCustomers() above -
    // a cashier/location_admin browsing this page sees every branch's
    // customers, not just their own, matching what search already
    // gave them. Any role can narrow to one specific branch (or back
    // to "all") via filters.locationId - it's no longer restricted to
    // tenant_super_admin or to the caller's own locationIds.
    const where: any = {};
    if (filters.locationId) {
      where.locationId = filters.locationId;
    }
    // Private-branch rule (null = no limit, i.e. everything as before).
    const visibleWhere = await customerLocationWhere(creator);
    const retiredWhere = await retiredCustomerWhere(creator.tenantId);
    const andParts: any[] = [];
    if (visibleWhere) andParts.push({ locationId: visibleWhere });
    if (retiredWhere) andParts.push({ id: retiredWhere });
    if (andParts.length) where[Op.and as any] = andParts;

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
  async getCustomerByPhone(tenantId: string, phone: string, viewer?: Viewer) {
    const customer = await customerRepository.findByPhoneForTenant(
      tenantId,
      phone,
    );
    if (!customer) {
      throw new NotFoundError("Customer not found");
    }
    if (viewer)
      await assertCustomerVisible(viewer, customer.locationId, customer.id);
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
  async getCustomersByPhone(tenantId: string, phone: string, viewer?: Viewer) {
    let customers = await customerRepository.findAllByPhoneForTenant(
      tenantId,
      phone,
    );
    if (viewer)
      customers = await filterVisible(
        viewer,
        customers,
        (c) => c.locationId,
        (c) => c.id,
      );
    const locationMap = await this.hydrateLocationNames(tenantId, customers);
    return customers.map((c) =>
      this.toSummaryWithCards(c, locationMap.get(c.locationId)),
    );
  }

  async getCustomerById(tenantId: string, customerId: string, viewer?: Viewer) {
    const customer = await Customer.findOne({
      where: { id: customerId, tenantId },
      include: [Card],
    });
    if (!customer) {
      throw new NotFoundError("Customer not found");
    }
    if (viewer)
      await assertCustomerVisible(viewer, customer.locationId, customer.id);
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
    // The branch's hidden Walk-in Sales account holds every Quick Sale, so it
    // can never be deleted (it is hidden automatically when the branch is made
    // shared again, and comes back when it is made private).
    if ((existing as any).isSystemAccount) {
      throw new BadRequestError(
        "This is a branch's Walk-in Sales account and cannot be deleted. Switch the branch's Private customers off to hide it.",
      );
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
      vipMode: customer.vipMode ?? "auto",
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
