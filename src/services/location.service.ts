// // import { LocationRepository } from "../repositories/location.repository";
// // import { CreateLocationDTO, UpdateLocationDTO } from "../dto/location.dto";
// // import { BadRequestError, NotFoundError } from "../utils/errors/app.error";
// // import Location from "../db/models/location";

// // const locationRepository = new LocationRepository();

// // class LocationService {
// //   async createLocation(
// //     tenantId: string,
// //     data: CreateLocationDTO,
// //   ): Promise<Location> {
// //     return locationRepository.createForTenant(tenantId, data);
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
// //       data as Partial<Location>,
// //     );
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

// //   // async deleteLocation(tenantId: string, id: string): Promise<void> {
// //   //   await this.getLocationById(tenantId, id);
// //   //   await locationRepository.deleteForTenant(tenantId, id);
// //   // }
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

// const locationRepository = new LocationRepository();

// class LocationService {
//   async createLocation(
//     tenantId: string,
//     data: CreateLocationDTO,
//   ): Promise<Location> {
//     return locationRepository.createForTenant(tenantId, data);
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
//       data as Partial<Location>,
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
