// // // import { LocationRepository } from "../repositories/location.repository";
// // // import { CreateLocationDTO, UpdateLocationDTO } from "../dto/location.dto";
// // // import {
// // //   BadRequestError,
// // //   ForbiddenError,
// // //   NotFoundError,
// // // } from "../utils/errors/app.error";
// // // import Location from "../db/models/location";

// // // const locationRepository = new LocationRepository();

// // // // NEW - the actual fix. Sequelize represents DECIMAL columns as
// // // // strings (same reason vipThreshold below already does
// // // // `.toFixed(2)` - avoids floating-point precision loss on money/
// // // // coordinate values). The DTO correctly keeps latitude/longitude as
// // // // numbers for API consumers (that's the right shape to send/receive
// // // // over HTTP) - this converts ONLY at the boundary into the string
// // // // format the model column actually expects, so neither side has to
// // // // compromise its natural type. toFixed(7) matches the column's
// // // // declared DECIMAL(10,7) scale exactly.
// // // function normalizeLocationPayload<
// // //   T extends { latitude?: number; longitude?: number },
// // // >(
// // //   data: T,
// // // ): Omit<T, "latitude" | "longitude"> & {
// // //   latitude?: string;
// // //   longitude?: string;
// // // } {
// // //   const { latitude, longitude, ...rest } = data;
// // //   return {
// // //     ...rest,
// // //     ...(latitude !== undefined ? { latitude: latitude.toFixed(7) } : {}),
// // //     ...(longitude !== undefined ? { longitude: longitude.toFixed(7) } : {}),
// // //   };
// // // }

// // // class LocationService {
// // //   async createLocation(
// // //     tenantId: string,
// // //     data: CreateLocationDTO,
// // //   ): Promise<Location> {
// // //     return locationRepository.createForTenant(
// // //       tenantId,
// // //       normalizeLocationPayload(data) as any,
// // //     );
// // //   }

// // //   async getLocationById(tenantId: string, id: string): Promise<Location> {
// // //     const location = await locationRepository.findByIdForTenant(tenantId, id);
// // //     if (!location) {
// // //       throw new NotFoundError(`Location with id ${id} not found`);
// // //     }
// // //     return location;
// // //   }

// // //   async listLocations(tenantId: string): Promise<Location[]> {
// // //     return locationRepository.findAllForTenant(tenantId);
// // //   }

// // //   async listActiveLocations(tenantId: string): Promise<Location[]> {
// // //     return locationRepository.findActiveForTenant(tenantId);
// // //   }

// // //   async updateLocation(
// // //     tenantId: string,
// // //     id: string,
// // //     data: UpdateLocationDTO,
// // //   ): Promise<Location> {
// // //     // Confirms the location exists (and belongs to this tenant) before updating
// // //     await this.getLocationById(tenantId, id);
// // //     return locationRepository.updateForTenant(
// // //       tenantId,
// // //       id,
// // //       normalizeLocationPayload(data) as Partial<Location>,
// // //     );
// // //   }

// // //   // NEW - deliberately NOT part of updateLocation/PATCH /locations/:id,
// // //   // which is tenant_super_admin-only by design (branch identity - name,
// // //   // GSTIN, address - is a tenant-level decision). VIP threshold is the
// // //   // one branch setting a store manager genuinely needs day-to-day
// // //   // control over, so it gets its own narrow route instead of widening
// // //   // that admin-only one. Same location_admin-own-branch-only pattern
// // //   // used for inventory items and packages.
// // //   async updateVipThreshold(
// // //     tenantId: string,
// // //     id: string,
// // //     requesterRole: string,
// // //     requesterLocationIds: string[],
// // //     vipThreshold: number,
// // //   ): Promise<Location> {
// // //     if (
// // //       requesterRole !== "tenant_super_admin" &&
// // //       !requesterLocationIds.includes(id)
// // //     ) {
// // //       throw new ForbiddenError(
// // //         "You can only change the VIP threshold for your own branch",
// // //       );
// // //     }
// // //     await this.getLocationById(tenantId, id);
// // //     return locationRepository.updateForTenant(tenantId, id, {
// // //       vipThreshold: vipThreshold.toFixed(2),
// // //     } as Partial<Location>);
// // //   }

// // //   async deactivateLocation(tenantId: string, id: string): Promise<Location> {
// // //     const location = await this.getLocationById(tenantId, id);
// // //     if (location.status === "inactive") {
// // //       throw new BadRequestError("Location is already inactive");
// // //     }
// // //     return locationRepository.updateForTenant(tenantId, id, {
// // //       status: "inactive",
// // //     } as Partial<Location>);
// // //   }

// // //   async activateLocation(tenantId: string, id: string): Promise<Location> {
// // //     const location = await this.getLocationById(tenantId, id);
// // //     if (location.status === "active") {
// // //       throw new BadRequestError("Location is already active");
// // //     }
// // //     return locationRepository.updateForTenant(tenantId, id, {
// // //       status: "active",
// // //     } as Partial<Location>);
// // //   }

// // //   // The DB already enforces this via ON DELETE RESTRICT on customers,
// // //   // cards, devices, and expenses referencing this location - a raw SQL
// // //   // constraint error isn't a useful message on the Branches page, so
// // //   // this catches it and surfaces a clear, actionable reason instead.
// // //   async deleteLocation(tenantId: string, id: string): Promise<void> {
// // //     await this.getLocationById(tenantId, id);
// // //     try {
// // //       await locationRepository.deleteForTenant(tenantId, id);
// // //     } catch (err: any) {
// // //       if (err?.name === "SequelizeForeignKeyConstraintError") {
// // //         throw new BadRequestError(
// // //           "This branch still has customers, devices, or expenses tied to it - deactivate it instead, or move/remove that data first.",
// // //         );
// // //       }
// // //       throw err;
// // //     }
// // //   }
// // // }

// // // export default new LocationService();
// // import { LocationRepository } from "../repositories/location.repository";
// // import { CreateLocationDTO, UpdateLocationDTO } from "../dto/location.dto";
// // import {
// //   BadRequestError,
// //   ForbiddenError,
// //   NotFoundError,
// // } from "../utils/errors/app.error";
// // import Location from "../db/models/location";
// // import auditLogService from "./auditLog.service";

// // const locationRepository = new LocationRepository();

// // // NEW - the actual fix. Sequelize represents DECIMAL columns as
// // // strings (same reason vipThreshold below already does
// // // `.toFixed(2)` - avoids floating-point precision loss on money/
// // // coordinate values). The DTO correctly keeps latitude/longitude as
// // // numbers for API consumers (that's the right shape to send/receive
// // // over HTTP) - this converts ONLY at the boundary into the string
// // // format the model column actually expects, so neither side has to
// // // compromise its natural type. toFixed(7) matches the column's
// // // declared DECIMAL(10,7) scale exactly.
// // function normalizeLocationPayload<
// //   T extends { latitude?: number; longitude?: number },
// // >(
// //   data: T,
// // ): Omit<T, "latitude" | "longitude"> & {
// //   latitude?: string;
// //   longitude?: string;
// // } {
// //   const { latitude, longitude, ...rest } = data;
// //   return {
// //     ...rest,
// //     ...(latitude !== undefined ? { latitude: latitude.toFixed(7) } : {}),
// //     ...(longitude !== undefined ? { longitude: longitude.toFixed(7) } : {}),
// //   };
// // }

// // class LocationService {
// //   async createLocation(
// //     tenantId: string,
// //     data: CreateLocationDTO,
// //   ): Promise<Location> {
// //     return locationRepository.createForTenant(
// //       tenantId,
// //       normalizeLocationPayload(data) as any,
// //     );
// //   }

// //   async getLocationById(tenantId: string, id: string): Promise<Location> {
// //     const location = await locationRepository.findByIdForTenant(tenantId, id);
// //     if (!location) {
// //       throw new NotFoundError(`Location with id ${id} not found`);
// //     }
// //     return location;
// //   }

// //   async listLocations(tenantId: string): Promise<Location[]> {
// //     return locationRepository.findAllForTenant(tenantId);
// //   }

// //   async listActiveLocations(tenantId: string): Promise<Location[]> {
// //     return locationRepository.findActiveForTenant(tenantId);
// //   }

// //   async updateLocation(
// //     tenantId: string,
// //     id: string,
// //     data: UpdateLocationDTO,
// //   ): Promise<Location> {
// //     // Confirms the location exists (and belongs to this tenant) before updating
// //     await this.getLocationById(tenantId, id);
// //     return locationRepository.updateForTenant(
// //       tenantId,
// //       id,
// //       normalizeLocationPayload(data) as Partial<Location>,
// //     );
// //   }

// //   // NEW - deliberately NOT part of updateLocation/PATCH /locations/:id,
// //   // which is tenant_super_admin-only by design (branch identity - name,
// //   // GSTIN, address - is a tenant-level decision). VIP threshold is the
// //   // one branch setting a store manager genuinely needs day-to-day
// //   // control over, so it gets its own narrow route instead of widening
// //   // that admin-only one. Same location_admin-own-branch-only pattern
// //   // used for inventory items and packages.
// //   async updateVipThreshold(
// //     tenantId: string,
// //     id: string,
// //     requesterRole: string,
// //     requesterLocationIds: string[],
// //     vipThreshold: number,
// //   ): Promise<Location> {
// //     if (
// //       requesterRole !== "tenant_super_admin" &&
// //       !requesterLocationIds.includes(id)
// //     ) {
// //       throw new ForbiddenError(
// //         "You can only change the VIP threshold for your own branch",
// //       );
// //     }
// //     await this.getLocationById(tenantId, id);
// //     return locationRepository.updateForTenant(tenantId, id, {
// //       vipThreshold: vipThreshold.toFixed(2),
// //     } as Partial<Location>);
// //   }

// //   // NEW - superadmin only (route enforces; this re-checks). Hides / shows a
// //   // branch in the customer app. The POS never filters on this flag.
// //   async setCustomerVisibility(
// //     actor: { tenantId: string; userId: string; role: string },
// //     id: string,
// //     show: boolean,
// //   ): Promise<Location> {
// //     if (actor.role !== "tenant_super_admin") {
// //       throw new ForbiddenError(
// //         "Only a super admin can change what the customer app shows",
// //       );
// //     }
// //     const existing = await this.getLocationById(actor.tenantId, id);
// //     const before = existing.showInCustomerApp !== false;
// //     const updated = await locationRepository.updateForTenant(
// //       actor.tenantId,
// //       id,
// //       { showInCustomerApp: show } as Partial<Location>,
// //     );
// //     await auditLogService.log({
// //       tenantId: actor.tenantId,
// //       locationId: id,
// //       actorId: actor.userId,
// //       actorRole: actor.role,
// //       action: "update",
// //       entityType: "location",
// //       entityId: id,
// //       summary: `Branch "${existing.name}" ${show ? "shown in" : "hidden from"} the customer app`,
// //       meta: { event: "customer_app_visibility", before, after: show },
// //     } as any);
// //     return updated;
// //   }

// //   async deactivateLocation(tenantId: string, id: string): Promise<Location> {
// //     const location = await this.getLocationById(tenantId, id);
// //     if (location.status === "inactive") {
// //       throw new BadRequestError("Location is already inactive");
// //     }
// //     return locationRepository.updateForTenant(tenantId, id, {
// //       status: "inactive",
// //     } as Partial<Location>);
// //   }

// //   async activateLocation(tenantId: string, id: string): Promise<Location> {
// //     const location = await this.getLocationById(tenantId, id);
// //     if (location.status === "active") {
// //       throw new BadRequestError("Location is already active");
// //     }
// //     return locationRepository.updateForTenant(tenantId, id, {
// //       status: "active",
// //     } as Partial<Location>);
// //   }

// //   // The DB already enforces this via ON DELETE RESTRICT on customers,
// //   // cards, devices, and expenses referencing this location - a raw SQL
// //   // constraint error isn't a useful message on the Branches page, so
// //   // this catches it and surfaces a clear, actionable reason instead.
// //   async deleteLocation(tenantId: string, id: string): Promise<void> {
// //     await this.getLocationById(tenantId, id);
// //     try {
// //       await locationRepository.deleteForTenant(tenantId, id);
// //     } catch (err: any) {
// //       if (err?.name === "SequelizeForeignKeyConstraintError") {
// //         throw new BadRequestError(
// //           "This branch still has customers, devices, or expenses tied to it - deactivate it instead, or move/remove that data first.",
// //         );
// //       }
// //       throw err;
// //     }
// //   }
// // }

// // export default new LocationService();

// // import { LocationRepository } from "../repositories/location.repository";
// // import { CreateLocationDTO, UpdateLocationDTO } from "../dto/location.dto";
// // import {
// //   BadRequestError,
// //   ForbiddenError,
// //   NotFoundError,
// // } from "../utils/errors/app.error";
// // import Location from "../db/models/location";

// // const locationRepository = new LocationRepository();

// // // NEW - the actual fix. Sequelize represents DECIMAL columns as
// // // strings (same reason vipThreshold below already does
// // // `.toFixed(2)` - avoids floating-point precision loss on money/
// // // coordinate values). The DTO correctly keeps latitude/longitude as
// // // numbers for API consumers (that's the right shape to send/receive
// // // over HTTP) - this converts ONLY at the boundary into the string
// // // format the model column actually expects, so neither side has to
// // // compromise its natural type. toFixed(7) matches the column's
// // // declared DECIMAL(10,7) scale exactly.
// // function normalizeLocationPayload<
// //   T extends { latitude?: number; longitude?: number },
// // >(
// //   data: T,
// // ): Omit<T, "latitude" | "longitude"> & {
// //   latitude?: string;
// //   longitude?: string;
// // } {
// //   const { latitude, longitude, ...rest } = data;
// //   return {
// //     ...rest,
// //     ...(latitude !== undefined ? { latitude: latitude.toFixed(7) } : {}),
// //     ...(longitude !== undefined ? { longitude: longitude.toFixed(7) } : {}),
// //   };
// // }

// // class LocationService {
// //   async createLocation(
// //     tenantId: string,
// //     data: CreateLocationDTO,
// //   ): Promise<Location> {
// //     return locationRepository.createForTenant(
// //       tenantId,
// //       normalizeLocationPayload(data) as any,
// //     );
// //   }

// //   async getLocationById(tenantId: string, id: string): Promise<Location> {
// //     const location = await locationRepository.findByIdForTenant(tenantId, id);
// //     if (!location) {
// //       throw new NotFoundError(`Location with id ${id} not found`);
// //     }
// //     return location;
// //   }

// //   async listLocations(tenantId: string): Promise<Location[]> {
// //     return locationRepository.findAllForTenant(tenantId);
// //   }

// //   async listActiveLocations(tenantId: string): Promise<Location[]> {
// //     return locationRepository.findActiveForTenant(tenantId);
// //   }

// //   async updateLocation(
// //     tenantId: string,
// //     id: string,
// //     data: UpdateLocationDTO,
// //   ): Promise<Location> {
// //     // Confirms the location exists (and belongs to this tenant) before updating
// //     await this.getLocationById(tenantId, id);
// //     return locationRepository.updateForTenant(
// //       tenantId,
// //       id,
// //       normalizeLocationPayload(data) as Partial<Location>,
// //     );
// //   }

// //   // NEW - deliberately NOT part of updateLocation/PATCH /locations/:id,
// //   // which is tenant_super_admin-only by design (branch identity - name,
// //   // GSTIN, address - is a tenant-level decision). VIP threshold is the
// //   // one branch setting a store manager genuinely needs day-to-day
// //   // control over, so it gets its own narrow route instead of widening
// //   // that admin-only one. Same location_admin-own-branch-only pattern
// //   // used for inventory items and packages.
// //   async updateVipThreshold(
// //     tenantId: string,
// //     id: string,
// //     requesterRole: string,
// //     requesterLocationIds: string[],
// //     vipThreshold: number,
// //   ): Promise<Location> {
// //     if (
// //       requesterRole !== "tenant_super_admin" &&
// //       !requesterLocationIds.includes(id)
// //     ) {
// //       throw new ForbiddenError(
// //         "You can only change the VIP threshold for your own branch",
// //       );
// //     }
// //     await this.getLocationById(tenantId, id);
// //     return locationRepository.updateForTenant(tenantId, id, {
// //       vipThreshold: vipThreshold.toFixed(2),
// //     } as Partial<Location>);
// //   }

// //   async deactivateLocation(tenantId: string, id: string): Promise<Location> {
// //     const location = await this.getLocationById(tenantId, id);
// //     if (location.status === "inactive") {
// //       throw new BadRequestError("Location is already inactive");
// //     }
// //     return locationRepository.updateForTenant(tenantId, id, {
// //       status: "inactive",
// //     } as Partial<Location>);
// //   }

// //   async activateLocation(tenantId: string, id: string): Promise<Location> {
// //     const location = await this.getLocationById(tenantId, id);
// //     if (location.status === "active") {
// //       throw new BadRequestError("Location is already active");
// //     }
// //     return locationRepository.updateForTenant(tenantId, id, {
// //       status: "active",
// //     } as Partial<Location>);
// //   }

// //   // The DB already enforces this via ON DELETE RESTRICT on customers,
// //   // cards, devices, and expenses referencing this location - a raw SQL
// //   // constraint error isn't a useful message on the Branches page, so
// //   // this catches it and surfaces a clear, actionable reason instead.
// //   async deleteLocation(tenantId: string, id: string): Promise<void> {
// //     await this.getLocationById(tenantId, id);
// //     try {
// //       await locationRepository.deleteForTenant(tenantId, id);
// //     } catch (err: any) {
// //       if (err?.name === "SequelizeForeignKeyConstraintError") {
// //         throw new BadRequestError(
// //           "This branch still has customers, devices, or expenses tied to it - deactivate it instead, or move/remove that data first.",
// //         );
// //       }
// //       throw err;
// //     }
// //   }
// // }

// // export default new LocationService();
// import { LocationRepository } from "../repositories/location.repository";
// import { CreateLocationDTO, UpdateLocationDTO } from "../dto/location.dto";
// import {
//   BadRequestError,
//   ForbiddenError,
//   NotFoundError,
// } from "../utils/errors/app.error";
// import Location from "../db/models/location";
// import auditLogService from "./auditLog.service";

// const locationRepository = new LocationRepository();

// // NEW - the actual fix. Sequelize represents DECIMAL columns as
// // strings (same reason vipThreshold below already does
// // `.toFixed(2)` - avoids floating-point precision loss on money/
// // coordinate values). The DTO correctly keeps latitude/longitude as
// // numbers for API consumers (that's the right shape to send/receive
// // over HTTP) - this converts ONLY at the boundary into the string
// // format the model column actually expects, so neither side has to
// // compromise its natural type. toFixed(7) matches the column's
// // declared DECIMAL(10,7) scale exactly.
// function normalizeLocationPayload<
//   T extends { latitude?: number; longitude?: number },
// >(
//   data: T,
// ): Omit<T, "latitude" | "longitude"> & {
//   latitude?: string;
//   longitude?: string;
// } {
//   const { latitude, longitude, ...rest } = data;
//   return {
//     ...rest,
//     ...(latitude !== undefined ? { latitude: latitude.toFixed(7) } : {}),
//     ...(longitude !== undefined ? { longitude: longitude.toFixed(7) } : {}),
//   };
// }

// class LocationService {
//   async createLocation(
//     tenantId: string,
//     data: CreateLocationDTO,
//   ): Promise<Location> {
//     return locationRepository.createForTenant(
//       tenantId,
//       normalizeLocationPayload(data) as any,
//     );
//   }

//   async getLocationById(tenantId: string, id: string): Promise<Location> {
//     const location = await locationRepository.findByIdForTenant(tenantId, id);
//     if (!location) {
//       throw new NotFoundError(`Location with id ${id} not found`);
//     }
//     return location;
//   }

//   async listLocations(tenantId: string): Promise<Location[]> {
//     return locationRepository.findAllForTenant(tenantId);
//   }

//   async listActiveLocations(tenantId: string): Promise<Location[]> {
//     return locationRepository.findActiveForTenant(tenantId);
//   }

//   async updateLocation(
//     tenantId: string,
//     id: string,
//     data: UpdateLocationDTO,
//   ): Promise<Location> {
//     // Confirms the location exists (and belongs to this tenant) before updating
//     await this.getLocationById(tenantId, id);
//     return locationRepository.updateForTenant(
//       tenantId,
//       id,
//       normalizeLocationPayload(data) as Partial<Location>,
//     );
//   }

//   // NEW - deliberately NOT part of updateLocation/PATCH /locations/:id,
//   // which is tenant_super_admin-only by design (branch identity - name,
//   // GSTIN, address - is a tenant-level decision). VIP threshold is the
//   // one branch setting a store manager genuinely needs day-to-day
//   // control over, so it gets its own narrow route instead of widening
//   // that admin-only one. Same location_admin-own-branch-only pattern
//   // used for inventory items and packages.
//   async updateVipThreshold(
//     tenantId: string,
//     id: string,
//     requesterRole: string,
//     requesterLocationIds: string[],
//     vipThreshold: number,
//   ): Promise<Location> {
//     if (
//       requesterRole !== "tenant_super_admin" &&
//       !requesterLocationIds.includes(id)
//     ) {
//       throw new ForbiddenError(
//         "You can only change the VIP threshold for your own branch",
//       );
//     }
//     await this.getLocationById(tenantId, id);
//     return locationRepository.updateForTenant(tenantId, id, {
//       vipThreshold: vipThreshold.toFixed(2),
//     } as Partial<Location>);
//   }

//   // Branch theme colour. A Store Manager may change their own branch only;
//   // a Super Admin may change any branch (the route lets both through, this
//   // enforces which branch). The change is audited. Null resets the branch to
//   // the business-wide colour.
//   async updateThemeColor(
//     actor: {
//       tenantId: string;
//       userId: string;
//       role: string;
//       locationIds: string[];
//     },
//     id: string,
//     themeColor: string | null,
//   ): Promise<Location> {
//     if (
//       actor.role !== "tenant_super_admin" &&
//       !actor.locationIds.includes(id)
//     ) {
//       throw new ForbiddenError(
//         "You can only change the colour for your own branch",
//       );
//     }
//     const existing = await this.getLocationById(actor.tenantId, id);
//     const before = existing.themeColor ?? null;
//     const after = themeColor ? themeColor.toUpperCase() : null;
//     if (before === after) return existing;

//     const updated = await locationRepository.updateForTenant(
//       actor.tenantId,
//       id,
//       { themeColor: after } as Partial<Location>,
//     );
//     await auditLogService.log({
//       tenantId: actor.tenantId,
//       locationId: id,
//       actorId: actor.userId,
//       actorRole: actor.role,
//       action: "update",
//       entityType: "location",
//       entityId: id,
//       summary: after
//         ? `Branch "${existing.name}" colour changed to ${after}`
//         : `Branch "${existing.name}" colour reset to the business colour`,
//       meta: { event: "branch_theme_color", before, after },
//     } as any);
//     return updated;
//   }

//   // NEW - superadmin only (route enforces; this re-checks). Hides / shows a
//   // branch in the customer app. The POS never filters on this flag.
//   async setCustomerVisibility(
//     actor: { tenantId: string; userId: string; role: string },
//     id: string,
//     show: boolean,
//   ): Promise<Location> {
//     if (actor.role !== "tenant_super_admin") {
//       throw new ForbiddenError(
//         "Only a super admin can change what the customer app shows",
//       );
//     }
//     const existing = await this.getLocationById(actor.tenantId, id);
//     const before = existing.showInCustomerApp !== false;
//     const updated = await locationRepository.updateForTenant(
//       actor.tenantId,
//       id,
//       { showInCustomerApp: show } as Partial<Location>,
//     );
//     await auditLogService.log({
//       tenantId: actor.tenantId,
//       locationId: id,
//       actorId: actor.userId,
//       actorRole: actor.role,
//       action: "update",
//       entityType: "location",
//       entityId: id,
//       summary: `Branch "${existing.name}" ${show ? "shown in" : "hidden from"} the customer app`,
//       meta: { event: "customer_app_visibility", before, after: show },
//     } as any);
//     return updated;
//   }

//   async deactivateLocation(tenantId: string, id: string): Promise<Location> {
//     const location = await this.getLocationById(tenantId, id);
//     if (location.status === "inactive") {
//       throw new BadRequestError("Location is already inactive");
//     }
//     return locationRepository.updateForTenant(tenantId, id, {
//       status: "inactive",
//     } as Partial<Location>);
//   }

//   async activateLocation(tenantId: string, id: string): Promise<Location> {
//     const location = await this.getLocationById(tenantId, id);
//     if (location.status === "active") {
//       throw new BadRequestError("Location is already active");
//     }
//     return locationRepository.updateForTenant(tenantId, id, {
//       status: "active",
//     } as Partial<Location>);
//   }

//   // The DB already enforces this via ON DELETE RESTRICT on customers,
//   // cards, devices, and expenses referencing this location - a raw SQL
//   // constraint error isn't a useful message on the Branches page, so
//   // this catches it and surfaces a clear, actionable reason instead.
//   async deleteLocation(tenantId: string, id: string): Promise<void> {
//     await this.getLocationById(tenantId, id);
//     try {
//       await locationRepository.deleteForTenant(tenantId, id);
//     } catch (err: any) {
//       if (err?.name === "SequelizeForeignKeyConstraintError") {
//         throw new BadRequestError(
//           "This branch still has customers, devices, or expenses tied to it - deactivate it instead, or move/remove that data first.",
//         );
//       }
//       throw err;
//     }
//   }
// }

// export default new LocationService();

// // import { LocationRepository } from "../repositories/location.repository";
// // import { CreateLocationDTO, UpdateLocationDTO } from "../dto/location.dto";
// // import {
// //   BadRequestError,
// //   ForbiddenError,
// //   NotFoundError,
// // } from "../utils/errors/app.error";
// // import Location from "../db/models/location";

// // const locationRepository = new LocationRepository();

// // // NEW - the actual fix. Sequelize represents DECIMAL columns as
// // // strings (same reason vipThreshold below already does
// // // `.toFixed(2)` - avoids floating-point precision loss on money/
// // // coordinate values). The DTO correctly keeps latitude/longitude as
// // // numbers for API consumers (that's the right shape to send/receive
// // // over HTTP) - this converts ONLY at the boundary into the string
// // // format the model column actually expects, so neither side has to
// // // compromise its natural type. toFixed(7) matches the column's
// // // declared DECIMAL(10,7) scale exactly.
// // function normalizeLocationPayload<
// //   T extends { latitude?: number; longitude?: number },
// // >(
// //   data: T,
// // ): Omit<T, "latitude" | "longitude"> & {
// //   latitude?: string;
// //   longitude?: string;
// // } {
// //   const { latitude, longitude, ...rest } = data;
// //   return {
// //     ...rest,
// //     ...(latitude !== undefined ? { latitude: latitude.toFixed(7) } : {}),
// //     ...(longitude !== undefined ? { longitude: longitude.toFixed(7) } : {}),
// //   };
// // }

// // class LocationService {
// //   async createLocation(
// //     tenantId: string,
// //     data: CreateLocationDTO,
// //   ): Promise<Location> {
// //     return locationRepository.createForTenant(
// //       tenantId,
// //       normalizeLocationPayload(data) as any,
// //     );
// //   }

// //   async getLocationById(tenantId: string, id: string): Promise<Location> {
// //     const location = await locationRepository.findByIdForTenant(tenantId, id);
// //     if (!location) {
// //       throw new NotFoundError(`Location with id ${id} not found`);
// //     }
// //     return location;
// //   }

// //   async listLocations(tenantId: string): Promise<Location[]> {
// //     return locationRepository.findAllForTenant(tenantId);
// //   }

// //   async listActiveLocations(tenantId: string): Promise<Location[]> {
// //     return locationRepository.findActiveForTenant(tenantId);
// //   }

// //   async updateLocation(
// //     tenantId: string,
// //     id: string,
// //     data: UpdateLocationDTO,
// //   ): Promise<Location> {
// //     // Confirms the location exists (and belongs to this tenant) before updating
// //     await this.getLocationById(tenantId, id);
// //     return locationRepository.updateForTenant(
// //       tenantId,
// //       id,
// //       normalizeLocationPayload(data) as Partial<Location>,
// //     );
// //   }

// //   // NEW - deliberately NOT part of updateLocation/PATCH /locations/:id,
// //   // which is tenant_super_admin-only by design (branch identity - name,
// //   // GSTIN, address - is a tenant-level decision). VIP threshold is the
// //   // one branch setting a store manager genuinely needs day-to-day
// //   // control over, so it gets its own narrow route instead of widening
// //   // that admin-only one. Same location_admin-own-branch-only pattern
// //   // used for inventory items and packages.
// //   async updateVipThreshold(
// //     tenantId: string,
// //     id: string,
// //     requesterRole: string,
// //     requesterLocationIds: string[],
// //     vipThreshold: number,
// //   ): Promise<Location> {
// //     if (
// //       requesterRole !== "tenant_super_admin" &&
// //       !requesterLocationIds.includes(id)
// //     ) {
// //       throw new ForbiddenError(
// //         "You can only change the VIP threshold for your own branch",
// //       );
// //     }
// //     await this.getLocationById(tenantId, id);
// //     return locationRepository.updateForTenant(tenantId, id, {
// //       vipThreshold: vipThreshold.toFixed(2),
// //     } as Partial<Location>);
// //   }

// //   async deactivateLocation(tenantId: string, id: string): Promise<Location> {
// //     const location = await this.getLocationById(tenantId, id);
// //     if (location.status === "inactive") {
// //       throw new BadRequestError("Location is already inactive");
// //     }
// //     return locationRepository.updateForTenant(tenantId, id, {
// //       status: "inactive",
// //     } as Partial<Location>);
// //   }

// //   async activateLocation(tenantId: string, id: string): Promise<Location> {
// //     const location = await this.getLocationById(tenantId, id);
// //     if (location.status === "active") {
// //       throw new BadRequestError("Location is already active");
// //     }
// //     return locationRepository.updateForTenant(tenantId, id, {
// //       status: "active",
// //     } as Partial<Location>);
// //   }

// //   // The DB already enforces this via ON DELETE RESTRICT on customers,
// //   // cards, devices, and expenses referencing this location - a raw SQL
// //   // constraint error isn't a useful message on the Branches page, so
// //   // this catches it and surfaces a clear, actionable reason instead.
// //   async deleteLocation(tenantId: string, id: string): Promise<void> {
// //     await this.getLocationById(tenantId, id);
// //     try {
// //       await locationRepository.deleteForTenant(tenantId, id);
// //     } catch (err: any) {
// //       if (err?.name === "SequelizeForeignKeyConstraintError") {
// //         throw new BadRequestError(
// //           "This branch still has customers, devices, or expenses tied to it - deactivate it instead, or move/remove that data first.",
// //         );
// //       }
// //       throw err;
// //     }
// //   }
// // }

// // export default new LocationService();
// import { LocationRepository } from "../repositories/location.repository";
// import { CreateLocationDTO, UpdateLocationDTO } from "../dto/location.dto";
// import {
//   BadRequestError,
//   ForbiddenError,
//   NotFoundError,
// } from "../utils/errors/app.error";
// import Location from "../db/models/location";
// import auditLogService from "./auditLog.service";

// const locationRepository = new LocationRepository();

// // NEW - the actual fix. Sequelize represents DECIMAL columns as
// // strings (same reason vipThreshold below already does
// // `.toFixed(2)` - avoids floating-point precision loss on money/
// // coordinate values). The DTO correctly keeps latitude/longitude as
// // numbers for API consumers (that's the right shape to send/receive
// // over HTTP) - this converts ONLY at the boundary into the string
// // format the model column actually expects, so neither side has to
// // compromise its natural type. toFixed(7) matches the column's
// // declared DECIMAL(10,7) scale exactly.
// function normalizeLocationPayload<
//   T extends { latitude?: number; longitude?: number },
// >(
//   data: T,
// ): Omit<T, "latitude" | "longitude"> & {
//   latitude?: string;
//   longitude?: string;
// } {
//   const { latitude, longitude, ...rest } = data;
//   return {
//     ...rest,
//     ...(latitude !== undefined ? { latitude: latitude.toFixed(7) } : {}),
//     ...(longitude !== undefined ? { longitude: longitude.toFixed(7) } : {}),
//   };
// }

// class LocationService {
//   async createLocation(
//     tenantId: string,
//     data: CreateLocationDTO,
//   ): Promise<Location> {
//     return locationRepository.createForTenant(
//       tenantId,
//       normalizeLocationPayload(data) as any,
//     );
//   }

//   async getLocationById(tenantId: string, id: string): Promise<Location> {
//     const location = await locationRepository.findByIdForTenant(tenantId, id);
//     if (!location) {
//       throw new NotFoundError(`Location with id ${id} not found`);
//     }
//     return location;
//   }

//   async listLocations(tenantId: string): Promise<Location[]> {
//     return locationRepository.findAllForTenant(tenantId);
//   }

//   async listActiveLocations(tenantId: string): Promise<Location[]> {
//     return locationRepository.findActiveForTenant(tenantId);
//   }

//   async updateLocation(
//     tenantId: string,
//     id: string,
//     data: UpdateLocationDTO,
//   ): Promise<Location> {
//     // Confirms the location exists (and belongs to this tenant) before updating
//     await this.getLocationById(tenantId, id);
//     return locationRepository.updateForTenant(
//       tenantId,
//       id,
//       normalizeLocationPayload(data) as Partial<Location>,
//     );
//   }

//   // NEW - deliberately NOT part of updateLocation/PATCH /locations/:id,
//   // which is tenant_super_admin-only by design (branch identity - name,
//   // GSTIN, address - is a tenant-level decision). VIP threshold is the
//   // one branch setting a store manager genuinely needs day-to-day
//   // control over, so it gets its own narrow route instead of widening
//   // that admin-only one. Same location_admin-own-branch-only pattern
//   // used for inventory items and packages.
//   async updateVipThreshold(
//     tenantId: string,
//     id: string,
//     requesterRole: string,
//     requesterLocationIds: string[],
//     vipThreshold: number,
//   ): Promise<Location> {
//     if (
//       requesterRole !== "tenant_super_admin" &&
//       !requesterLocationIds.includes(id)
//     ) {
//       throw new ForbiddenError(
//         "You can only change the VIP threshold for your own branch",
//       );
//     }
//     await this.getLocationById(tenantId, id);
//     return locationRepository.updateForTenant(tenantId, id, {
//       vipThreshold: vipThreshold.toFixed(2),
//     } as Partial<Location>);
//   }

//   // NEW - superadmin only (route enforces; this re-checks). Hides / shows a
//   // branch in the customer app. The POS never filters on this flag.
//   async setCustomerVisibility(
//     actor: { tenantId: string; userId: string; role: string },
//     id: string,
//     show: boolean,
//   ): Promise<Location> {
//     if (actor.role !== "tenant_super_admin") {
//       throw new ForbiddenError(
//         "Only a super admin can change what the customer app shows",
//       );
//     }
//     const existing = await this.getLocationById(actor.tenantId, id);
//     const before = existing.showInCustomerApp !== false;
//     const updated = await locationRepository.updateForTenant(
//       actor.tenantId,
//       id,
//       { showInCustomerApp: show } as Partial<Location>,
//     );
//     await auditLogService.log({
//       tenantId: actor.tenantId,
//       locationId: id,
//       actorId: actor.userId,
//       actorRole: actor.role,
//       action: "update",
//       entityType: "location",
//       entityId: id,
//       summary: `Branch "${existing.name}" ${show ? "shown in" : "hidden from"} the customer app`,
//       meta: { event: "customer_app_visibility", before, after: show },
//     } as any);
//     return updated;
//   }

//   async deactivateLocation(tenantId: string, id: string): Promise<Location> {
//     const location = await this.getLocationById(tenantId, id);
//     if (location.status === "inactive") {
//       throw new BadRequestError("Location is already inactive");
//     }
//     return locationRepository.updateForTenant(tenantId, id, {
//       status: "inactive",
//     } as Partial<Location>);
//   }

//   async activateLocation(tenantId: string, id: string): Promise<Location> {
//     const location = await this.getLocationById(tenantId, id);
//     if (location.status === "active") {
//       throw new BadRequestError("Location is already active");
//     }
//     return locationRepository.updateForTenant(tenantId, id, {
//       status: "active",
//     } as Partial<Location>);
//   }

//   // The DB already enforces this via ON DELETE RESTRICT on customers,
//   // cards, devices, and expenses referencing this location - a raw SQL
//   // constraint error isn't a useful message on the Branches page, so
//   // this catches it and surfaces a clear, actionable reason instead.
//   async deleteLocation(tenantId: string, id: string): Promise<void> {
//     await this.getLocationById(tenantId, id);
//     try {
//       await locationRepository.deleteForTenant(tenantId, id);
//     } catch (err: any) {
//       if (err?.name === "SequelizeForeignKeyConstraintError") {
//         throw new BadRequestError(
//           "This branch still has customers, devices, or expenses tied to it - deactivate it instead, or move/remove that data first.",
//         );
//       }
//       throw err;
//     }
//   }
// }

// export default new LocationService();

// import { LocationRepository } from "../repositories/location.repository";
// import { CreateLocationDTO, UpdateLocationDTO } from "../dto/location.dto";
// import {
//   BadRequestError,
//   ForbiddenError,
//   NotFoundError,
// } from "../utils/errors/app.error";
// import Location from "../db/models/location";

// const locationRepository = new LocationRepository();

// // NEW - the actual fix. Sequelize represents DECIMAL columns as
// // strings (same reason vipThreshold below already does
// // `.toFixed(2)` - avoids floating-point precision loss on money/
// // coordinate values). The DTO correctly keeps latitude/longitude as
// // numbers for API consumers (that's the right shape to send/receive
// // over HTTP) - this converts ONLY at the boundary into the string
// // format the model column actually expects, so neither side has to
// // compromise its natural type. toFixed(7) matches the column's
// // declared DECIMAL(10,7) scale exactly.
// function normalizeLocationPayload<
//   T extends { latitude?: number; longitude?: number },
// >(
//   data: T,
// ): Omit<T, "latitude" | "longitude"> & {
//   latitude?: string;
//   longitude?: string;
// } {
//   const { latitude, longitude, ...rest } = data;
//   return {
//     ...rest,
//     ...(latitude !== undefined ? { latitude: latitude.toFixed(7) } : {}),
//     ...(longitude !== undefined ? { longitude: longitude.toFixed(7) } : {}),
//   };
// }

// class LocationService {
//   async createLocation(
//     tenantId: string,
//     data: CreateLocationDTO,
//   ): Promise<Location> {
//     return locationRepository.createForTenant(
//       tenantId,
//       normalizeLocationPayload(data) as any,
//     );
//   }

//   async getLocationById(tenantId: string, id: string): Promise<Location> {
//     const location = await locationRepository.findByIdForTenant(tenantId, id);
//     if (!location) {
//       throw new NotFoundError(`Location with id ${id} not found`);
//     }
//     return location;
//   }

//   async listLocations(tenantId: string): Promise<Location[]> {
//     return locationRepository.findAllForTenant(tenantId);
//   }

//   async listActiveLocations(tenantId: string): Promise<Location[]> {
//     return locationRepository.findActiveForTenant(tenantId);
//   }

//   async updateLocation(
//     tenantId: string,
//     id: string,
//     data: UpdateLocationDTO,
//   ): Promise<Location> {
//     // Confirms the location exists (and belongs to this tenant) before updating
//     await this.getLocationById(tenantId, id);
//     return locationRepository.updateForTenant(
//       tenantId,
//       id,
//       normalizeLocationPayload(data) as Partial<Location>,
//     );
//   }

//   // NEW - deliberately NOT part of updateLocation/PATCH /locations/:id,
//   // which is tenant_super_admin-only by design (branch identity - name,
//   // GSTIN, address - is a tenant-level decision). VIP threshold is the
//   // one branch setting a store manager genuinely needs day-to-day
//   // control over, so it gets its own narrow route instead of widening
//   // that admin-only one. Same location_admin-own-branch-only pattern
//   // used for inventory items and packages.
//   async updateVipThreshold(
//     tenantId: string,
//     id: string,
//     requesterRole: string,
//     requesterLocationIds: string[],
//     vipThreshold: number,
//   ): Promise<Location> {
//     if (
//       requesterRole !== "tenant_super_admin" &&
//       !requesterLocationIds.includes(id)
//     ) {
//       throw new ForbiddenError(
//         "You can only change the VIP threshold for your own branch",
//       );
//     }
//     await this.getLocationById(tenantId, id);
//     return locationRepository.updateForTenant(tenantId, id, {
//       vipThreshold: vipThreshold.toFixed(2),
//     } as Partial<Location>);
//   }

//   async deactivateLocation(tenantId: string, id: string): Promise<Location> {
//     const location = await this.getLocationById(tenantId, id);
//     if (location.status === "inactive") {
//       throw new BadRequestError("Location is already inactive");
//     }
//     return locationRepository.updateForTenant(tenantId, id, {
//       status: "inactive",
//     } as Partial<Location>);
//   }

//   async activateLocation(tenantId: string, id: string): Promise<Location> {
//     const location = await this.getLocationById(tenantId, id);
//     if (location.status === "active") {
//       throw new BadRequestError("Location is already active");
//     }
//     return locationRepository.updateForTenant(tenantId, id, {
//       status: "active",
//     } as Partial<Location>);
//   }

//   // The DB already enforces this via ON DELETE RESTRICT on customers,
//   // cards, devices, and expenses referencing this location - a raw SQL
//   // constraint error isn't a useful message on the Branches page, so
//   // this catches it and surfaces a clear, actionable reason instead.
//   async deleteLocation(tenantId: string, id: string): Promise<void> {
//     await this.getLocationById(tenantId, id);
//     try {
//       await locationRepository.deleteForTenant(tenantId, id);
//     } catch (err: any) {
//       if (err?.name === "SequelizeForeignKeyConstraintError") {
//         throw new BadRequestError(
//           "This branch still has customers, devices, or expenses tied to it - deactivate it instead, or move/remove that data first.",
//         );
//       }
//       throw err;
//     }
//   }
// }

// export default new LocationService();
import { LocationRepository } from "../repositories/location.repository";
import { CreateLocationDTO, UpdateLocationDTO } from "../dto/location.dto";
import {
  BadRequestError,
  ForbiddenError,
  NotFoundError,
} from "../utils/errors/app.error";
import Location from "../db/models/location";
import auditLogService from "./auditLog.service";
import quickSaleService from "./quickSale.service";
import { clearRetiredAccountCache } from "./customerVisibility";

const locationRepository = new LocationRepository();

// NEW - the actual fix. Sequelize represents DECIMAL columns as
// strings (same reason vipThreshold below already does
// `.toFixed(2)` - avoids floating-point precision loss on money/
// coordinate values). The DTO correctly keeps latitude/longitude as
// numbers for API consumers (that's the right shape to send/receive
// over HTTP) - this converts ONLY at the boundary into the string
// format the model column actually expects, so neither side has to
// compromise its natural type. toFixed(7) matches the column's
// declared DECIMAL(10,7) scale exactly.
function normalizeLocationPayload<
  T extends { latitude?: number; longitude?: number },
>(
  data: T,
): Omit<T, "latitude" | "longitude"> & {
  latitude?: string;
  longitude?: string;
} {
  const { latitude, longitude, ...rest } = data;
  return {
    ...rest,
    ...(latitude !== undefined ? { latitude: latitude.toFixed(7) } : {}),
    ...(longitude !== undefined ? { longitude: longitude.toFixed(7) } : {}),
  };
}

class LocationService {
  async createLocation(
    tenantId: string,
    data: CreateLocationDTO,
  ): Promise<Location> {
    return locationRepository.createForTenant(
      tenantId,
      normalizeLocationPayload(data) as any,
    );
  }

  async getLocationById(tenantId: string, id: string): Promise<Location> {
    const location = await locationRepository.findByIdForTenant(tenantId, id);
    if (!location) {
      throw new NotFoundError(`Location with id ${id} not found`);
    }
    return location;
  }

  async listLocations(tenantId: string): Promise<Location[]> {
    return locationRepository.findAllForTenant(tenantId);
  }

  async listActiveLocations(tenantId: string): Promise<Location[]> {
    return locationRepository.findActiveForTenant(tenantId);
  }

  async updateLocation(
    tenantId: string,
    id: string,
    data: UpdateLocationDTO,
  ): Promise<Location> {
    // Confirms the location exists (and belongs to this tenant) before updating
    await this.getLocationById(tenantId, id);
    return locationRepository.updateForTenant(
      tenantId,
      id,
      normalizeLocationPayload(data) as Partial<Location>,
    );
  }

  // NEW - deliberately NOT part of updateLocation/PATCH /locations/:id,
  // which is tenant_super_admin-only by design (branch identity - name,
  // GSTIN, address - is a tenant-level decision). VIP threshold is the
  // one branch setting a store manager genuinely needs day-to-day
  // control over, so it gets its own narrow route instead of widening
  // that admin-only one. Same location_admin-own-branch-only pattern
  // used for inventory items and packages.
  async updateVipThreshold(
    tenantId: string,
    id: string,
    requesterRole: string,
    requesterLocationIds: string[],
    vipThreshold: number,
  ): Promise<Location> {
    if (
      requesterRole !== "tenant_super_admin" &&
      !requesterLocationIds.includes(id)
    ) {
      throw new ForbiddenError(
        "You can only change the VIP threshold for your own branch",
      );
    }
    await this.getLocationById(tenantId, id);
    return locationRepository.updateForTenant(tenantId, id, {
      vipThreshold: vipThreshold.toFixed(2),
    } as Partial<Location>);
  }

  // Branch theme colour. A Store Manager may change their own branch only;
  // a Super Admin may change any branch (the route lets both through, this
  // enforces which branch). The change is audited. Null resets the branch to
  // the business-wide colour.
  async updateThemeColor(
    actor: {
      tenantId: string;
      userId: string;
      role: string;
      locationIds: string[];
    },
    id: string,
    themeColor: string | null,
  ): Promise<Location> {
    if (
      actor.role !== "tenant_super_admin" &&
      !actor.locationIds.includes(id)
    ) {
      throw new ForbiddenError(
        "You can only change the colour for your own branch",
      );
    }
    const existing = await this.getLocationById(actor.tenantId, id);
    const before = existing.themeColor ?? null;
    const after = themeColor ? themeColor.toUpperCase() : null;
    if (before === after) return existing;

    const updated = await locationRepository.updateForTenant(
      actor.tenantId,
      id,
      { themeColor: after } as Partial<Location>,
    );
    await auditLogService.log({
      tenantId: actor.tenantId,
      locationId: id,
      actorId: actor.userId,
      actorRole: actor.role,
      action: "update",
      entityType: "location",
      entityId: id,
      summary: after
        ? `Branch "${existing.name}" colour changed to ${after}`
        : `Branch "${existing.name}" colour reset to the business colour`,
      meta: { event: "branch_theme_color", before, after },
    } as any);
    return updated;
  }

  // NEW - superadmin only (route enforces; this re-checks). Hides / shows a
  // branch in the customer app. The POS never filters on this flag.
  async setCustomerVisibility(
    actor: { tenantId: string; userId: string; role: string },
    id: string,
    show: boolean,
  ): Promise<Location> {
    if (actor.role !== "tenant_super_admin") {
      throw new ForbiddenError(
        "Only a super admin can change what the customer app shows",
      );
    }
    const existing = await this.getLocationById(actor.tenantId, id);
    const before = existing.showInCustomerApp !== false;
    const updated = await locationRepository.updateForTenant(
      actor.tenantId,
      id,
      { showInCustomerApp: show } as Partial<Location>,
    );
    await auditLogService.log({
      tenantId: actor.tenantId,
      locationId: id,
      actorId: actor.userId,
      actorRole: actor.role,
      action: "update",
      entityType: "location",
      entityId: id,
      summary: `Branch "${existing.name}" ${show ? "shown in" : "hidden from"} the customer app`,
      meta: { event: "customer_app_visibility", before, after: show },
    } as any);
    return updated;
  }

  // NEW - superadmin only. Switches a branch's customers to private (only that
  // branch's staff and the super admin can see/recharge them) or back to shared.
  // See services/customerVisibility.ts. Existing branches default to shared.
  async setCustomersPrivate(
    actor: { tenantId: string; userId: string; role: string },
    id: string,
    isPrivate: boolean,
  ): Promise<Location> {
    if (actor.role !== "tenant_super_admin") {
      throw new ForbiddenError(
        "Only a super admin can make a branch's customers private",
      );
    }
    const existing = await this.getLocationById(actor.tenantId, id);
    const before = existing.customersPrivate === true;
    const updated = await locationRepository.updateForTenant(
      actor.tenantId,
      id,
      { customersPrivate: isPrivate } as Partial<Location>,
    );
    await auditLogService.log({
      tenantId: actor.tenantId,
      locationId: id,
      actorId: actor.userId,
      actorRole: actor.role,
      action: "update",
      entityType: "location",
      entityId: id,
      summary: `Branch "${existing.name}" customers made ${isPrivate ? "PRIVATE" : "shared again"}`,
      meta: { event: "customers_private", before, after: isPrivate },
    } as any);
    clearRetiredAccountCache(actor.tenantId);
    if (isPrivate) {
      // Auto-create the hidden Walk-in Sales customer so no manual step is needed.
      // Never fail the toggle if this fails - the first sale will retry it.
      try {
        await quickSaleService.ensureAccountInternal(actor, id);
      } catch (e) {
        console.error("[private-branch] walk-in account auto-setup failed", e);
      }
    }
    return updated;
  }

  async deactivateLocation(tenantId: string, id: string): Promise<Location> {
    const location = await this.getLocationById(tenantId, id);
    if (location.status === "inactive") {
      throw new BadRequestError("Location is already inactive");
    }
    return locationRepository.updateForTenant(tenantId, id, {
      status: "inactive",
    } as Partial<Location>);
  }

  async activateLocation(tenantId: string, id: string): Promise<Location> {
    const location = await this.getLocationById(tenantId, id);
    if (location.status === "active") {
      throw new BadRequestError("Location is already active");
    }
    return locationRepository.updateForTenant(tenantId, id, {
      status: "active",
    } as Partial<Location>);
  }

  // The DB already enforces this via ON DELETE RESTRICT on customers,
  // cards, devices, and expenses referencing this location - a raw SQL
  // constraint error isn't a useful message on the Branches page, so
  // this catches it and surfaces a clear, actionable reason instead.
  async deleteLocation(tenantId: string, id: string): Promise<void> {
    await this.getLocationById(tenantId, id);
    try {
      await locationRepository.deleteForTenant(tenantId, id);
    } catch (err: any) {
      if (err?.name === "SequelizeForeignKeyConstraintError") {
        throw new BadRequestError(
          "This branch still has customers, devices, or expenses tied to it - deactivate it instead, or move/remove that data first.",
        );
      }
      throw err;
    }
  }
}

export default new LocationService();
