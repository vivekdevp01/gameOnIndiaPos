// import bcrypt from "bcryptjs";
// import { userRepository } from "../repositories/user.repository";
// import roleRepository from "../repositories/role.repository";
// import { LocationRepository } from "../repositories/location.repository";
// import { CreateUserDTO, UpdateUserDTO } from "../dto/user.dto";
// import {
//   BadRequestError,
//   NotFoundError,
//   ConflictError,
//   ForbiddenError,
// } from "../utils/errors/app.error";
// import UserLocation from "../db/models/userLocation";
// import Role from "../db/models/role";

// const locationRepository = new LocationRepository();

// interface CreatorContext {
//   tenantId: string;
//   userId: string; // NEW - needed to detect "acting on your own account"
//   role: string;
//   locationIds: string[];
// }

// interface ListUsersOptions {
//   page?: number;
//   pageSize?: number;
// }

// class UserService {
//   private async attachLocations<T extends { id: string }>(
//     tenantId: string,
//     users: T[],
//   ): Promise<(T & { locations: { id: string; name: string }[] })[]> {
//     const userIds = users.map((u) => u.id);
//     const locationIdsByUser =
//       await userRepository.getLocationIdsForUsers(userIds);
//     const allLocationIds = [
//       ...new Set(Object.values(locationIdsByUser).flat()),
//     ];

//     const locations = allLocationIds.length
//       ? await locationRepository.findAllForTenant(tenantId, {
//           where: { id: allLocationIds },
//         } as any)
//       : [];

//     const locationById = new Map(
//       locations.map((l: any) => [l.id, { id: l.id, name: l.name }]),
//     );

//     return users.map((u) => ({
//       ...u,
//       locations: (locationIdsByUser[u.id] ?? [])
//         .map((id) => locationById.get(id))
//         .filter(Boolean) as { id: string; name: string }[],
//     }));
//   }

//   // Shared guard - a manager can never deactivate/reactivate/delete/edit
//   // their own account through the staff-management screen. This runs on
//   // the backend regardless of what the frontend hides, since the frontend
//   // check alone is never sufficient.
//   private assertNotSelf(
//     creator: CreatorContext,
//     targetUserId: string,
//     action: string,
//   ) {
//     if (creator.userId === targetUserId) {
//       throw new ForbiddenError(
//         `You cannot ${action} your own account from here`,
//       );
//     }
//   }

//   async createUser(creator: CreatorContext, data: CreateUserDTO) {
//     if (creator.role === "location_admin") {
//       if (data.role !== "cashier") {
//         throw new ForbiddenError("Location admins can only create cashiers");
//       }
//       const notOwned = data.locationIds.filter(
//         (id) => !creator.locationIds.includes(id),
//       );
//       if (notOwned.length > 0) {
//         throw new ForbiddenError(
//           "You can only assign users to branches you manage yourself",
//         );
//       }
//     }

//     const existing = await userRepository.findByUsernameWithRole(data.username);
//     if (existing) {
//       throw new ConflictError(`Username "${data.username}" is already taken`);
//     }

//     const role = await roleRepository.findByName(data.role);
//     if (!role) {
//       throw new NotFoundError(`Role "${data.role}" not found`);
//     }

//     for (const locationId of data.locationIds) {
//       const location = await locationRepository.findByIdForTenant(
//         creator.tenantId,
//         locationId,
//       );
//       if (!location) {
//         throw new BadRequestError(
//           `Location ${locationId} not found for this tenant`,
//         );
//       }
//     }

//     const passwordHash = bcrypt.hashSync(data.password, 10);

//     const user = await userRepository.createForTenant(creator.tenantId, {
//       roleId: role.id,
//       name: data.name,
//       username: data.username,
//       passwordHash,
//       kioskLocked: data.kioskLocked ?? false, // NEW - default to false if not provided
//     } as any);

//     await UserLocation.bulkCreate(
//       data.locationIds.map((locationId) => ({ userId: user.id, locationId })),
//     );

//     return {
//       id: user.id,
//       name: user.name,
//       username: user.username,
//       role: role.name,
//       isActive: user.isActive,
//       locationIds: data.locationIds,
//     };
//   }

//   // NEW - the missing piece. Reuses getManageableUser for the same
//   // permission model createUser/deactivateUser already enforce: a
//   // location_admin can only touch cashiers on branches they themselves
//   // manage, and can't elevate anyone's role beyond cashier.
//   async updateUser(
//     creator: CreatorContext,
//     targetUserId: string,
//     data: UpdateUserDTO,
//   ) {
//     this.assertNotSelf(creator, targetUserId, "edit");

//     const user = await this.getManageableUser(creator, targetUserId);
//     const currentRole = (user as any).Role;

//     if (creator.role === "location_admin") {
//       if (data.locationIds) {
//         const notOwned = data.locationIds.filter(
//           (id) => !creator.locationIds.includes(id),
//         );
//         if (notOwned.length > 0) {
//           throw new ForbiddenError(
//             "You can only assign users to branches you manage yourself",
//           );
//         }
//       }
//       if (data.role && data.role !== "cashier") {
//         throw new ForbiddenError("Location admins can only manage cashiers");
//       }
//     }

//     if (data.username && data.username !== user.username) {
//       const existing = await userRepository.findByUsernameWithRole(
//         data.username,
//       );
//       if (existing && existing.id !== targetUserId) {
//         throw new ConflictError(`Username "${data.username}" is already taken`);
//       }
//     }

//     const updates: Record<string, unknown> = {};
//     if (data.name) updates.name = data.name;
//     if (data.username) updates.username = data.username;
//     if (data.password)
//       updates.passwordHash = bcrypt.hashSync(data.password, 10);

//     let newRoleName = currentRole.name;
//     if (data.role) {
//       const newRole = await roleRepository.findByName(data.role);
//       if (!newRole) {
//         throw new NotFoundError(`Role "${data.role}" not found`);
//       }
//       updates.roleId = newRole.id;
//       newRoleName = newRole.name;
//     }

//     const updated = await userRepository.updateForTenant(
//       creator.tenantId,
//       targetUserId,
//       updates as any,
//     );

//     if (data.locationIds) {
//       for (const locationId of data.locationIds) {
//         const location = await locationRepository.findByIdForTenant(
//           creator.tenantId,
//           locationId,
//         );
//         if (!location) {
//           throw new BadRequestError(
//             `Location ${locationId} not found for this tenant`,
//           );
//         }
//       }
//       await UserLocation.destroy({ where: { userId: targetUserId } });
//       await UserLocation.bulkCreate(
//         data.locationIds.map((locationId) => ({
//           userId: targetUserId,
//           locationId,
//         })),
//       );
//     }

//     const [withLocations] = await this.attachLocations(creator.tenantId, [
//       {
//         id: updated!.id,
//         name: updated!.name,
//         username: updated!.username,
//         role: newRoleName,
//         isActive: updated!.isActive,
//       },
//     ]);

//     return withLocations;
//   }

//   async listUsers(creator: CreatorContext, options: ListUsersOptions = {}) {
//     if (creator.role === "tenant_super_admin") {
//       const page = options.page ?? 1;
//       const pageSize = options.pageSize ?? 20;

//       const { rows, count } = await userRepository.findAndCountForTenant(
//         creator.tenantId,
//         {
//           include: [{ model: Role }],
//           limit: pageSize,
//           offset: (page - 1) * pageSize,
//           order: [["createdAt", "DESC"]],
//         },
//       );

//       const baseUsers = rows.map((user) => ({
//         id: user.id,
//         name: user.name,
//         username: user.username,
//         role: (user as any).Role.name,
//         isActive: user.isActive,
//       }));

//       return {
//         users: await this.attachLocations(creator.tenantId, baseUsers),
//         pagination: {
//           page,
//           pageSize,
//           total: count,
//           totalPages: Math.ceil(count / pageSize),
//         },
//       };
//     }

//     const users = await userRepository.findAllForLocationsWithRole(
//       creator.tenantId,
//       creator.locationIds,
//     );

//     const baseUsers = users.map((user) => ({
//       id: user.id,
//       name: user.name,
//       username: user.username,
//       role: (user as any).Role.name,
//       isActive: user.isActive,
//     }));

//     return {
//       users: await this.attachLocations(creator.tenantId, baseUsers),
//       pagination: null,
//     };
//   }

//   async getUserById(creator: CreatorContext, targetUserId: string) {
//     const user = await this.getManageableUser(creator, targetUserId);
//     const role = (user as any).Role;

//     const [withLocations] = await this.attachLocations(creator.tenantId, [
//       {
//         id: user.id,
//         name: user.name,
//         username: user.username,
//         role: role.name,
//         isActive: user.isActive,
//       },
//     ]);

//     return {
//       ...withLocations,
//       createdAt: (user as any).createdAt,
//     };
//   }

//   async deactivateUser(creator: CreatorContext, targetUserId: string) {
//     this.assertNotSelf(creator, targetUserId, "deactivate");
//     const user = await this.getManageableUser(creator, targetUserId);
//     if (!user.isActive) {
//       throw new BadRequestError("User is already inactive");
//     }
//     const updated = await userRepository.updateForTenant(
//       creator.tenantId,
//       targetUserId,
//       {
//         isActive: false,
//       } as any,
//     );
//     return {
//       id: updated.id,
//       name: updated.name,
//       username: updated.username,
//       isActive: updated.isActive,
//     };
//   }

//   async reactivateUser(creator: CreatorContext, targetUserId: string) {
//     this.assertNotSelf(creator, targetUserId, "reactivate");
//     const user = await this.getManageableUser(creator, targetUserId);
//     if (user.isActive) {
//       throw new BadRequestError("User is already active");
//     }
//     const updated = await userRepository.updateForTenant(
//       creator.tenantId,
//       targetUserId,
//       {
//         isActive: true,
//       } as any,
//     );
//     return {
//       id: updated.id,
//       name: updated.name,
//       username: updated.username,
//       isActive: updated.isActive,
//     };
//   }

//   async deleteUser(creator: CreatorContext, targetUserId: string) {
//     this.assertNotSelf(creator, targetUserId, "delete");
//     if (creator.role !== "tenant_super_admin") {
//       throw new ForbiddenError(
//         "Only a tenant super admin can remove a staff member",
//       );
//     }
//     const user = await userRepository.findByIdForTenant(
//       creator.tenantId,
//       targetUserId,
//     );
//     if (!user) {
//       throw new NotFoundError("User not found");
//     }
//     await userRepository.deleteForTenant(creator.tenantId, targetUserId);
//   }

//   private async getManageableUser(
//     creator: CreatorContext,
//     targetUserId: string,
//   ) {
//     const user = await userRepository.findByIdForTenant(
//       creator.tenantId,
//       targetUserId,
//       {
//         include: [{ model: Role }],
//       },
//     );
//     if (!user) {
//       throw new NotFoundError("User not found");
//     }

//     if (creator.role === "location_admin") {
//       const role = (user as any).Role;
//       if (role.name !== "cashier") {
//         throw new ForbiddenError("Location admins can only manage cashiers");
//       }
//       const targetLocationIds =
//         await userRepository.getLocationIds(targetUserId);
//       const managesThisUser = targetLocationIds.some((id) =>
//         creator.locationIds.includes(id),
//       );
//       if (!managesThisUser) {
//         throw new ForbiddenError(
//           "You can only manage users assigned to your own branches",
//         );
//       }
//     }

//     return user;
//   }
// }

// export default new UserService();

import bcrypt from "bcryptjs";
import { userRepository } from "../repositories/user.repository";
import roleRepository from "../repositories/role.repository";
import { LocationRepository } from "../repositories/location.repository";
import { CreateUserDTO, UpdateUserDTO } from "../dto/user.dto";
import {
  BadRequestError,
  NotFoundError,
  ConflictError,
  ForbiddenError,
} from "../utils/errors/app.error";
import UserLocation from "../db/models/userLocation";
import Role from "../db/models/role";
import userSessionService from "./userSession.service";

const locationRepository = new LocationRepository();

interface CreatorContext {
  tenantId: string;
  userId: string; // NEW - needed to detect "acting on your own account"
  role: string;
  locationIds: string[];
}

interface ListUsersOptions {
  page?: number;
  pageSize?: number;
}

class UserService {
  private async attachLocations<T extends { id: string }>(
    tenantId: string,
    users: T[],
  ): Promise<(T & { locations: { id: string; name: string }[] })[]> {
    const userIds = users.map((u) => u.id);
    const locationIdsByUser =
      await userRepository.getLocationIdsForUsers(userIds);
    const allLocationIds = [
      ...new Set(Object.values(locationIdsByUser).flat()),
    ];

    const locations = allLocationIds.length
      ? await locationRepository.findAllForTenant(tenantId, {
          where: { id: allLocationIds },
        } as any)
      : [];

    const locationById = new Map(
      locations.map((l: any) => [l.id, { id: l.id, name: l.name }]),
    );

    return users.map((u) => ({
      ...u,
      locations: (locationIdsByUser[u.id] ?? [])
        .map((id) => locationById.get(id))
        .filter(Boolean) as { id: string; name: string }[],
    }));
  }

  // Shared guard - a manager can never deactivate/reactivate/delete/edit
  // their own account through the staff-management screen. This runs on
  // the backend regardless of what the frontend hides, since the frontend
  // check alone is never sufficient.
  private assertNotSelf(
    creator: CreatorContext,
    targetUserId: string,
    action: string,
  ) {
    if (creator.userId === targetUserId) {
      throw new ForbiddenError(
        `You cannot ${action} your own account from here`,
      );
    }
  }

  async createUser(creator: CreatorContext, data: CreateUserDTO) {
    if (creator.role === "location_admin") {
      if (data.role !== "cashier") {
        throw new ForbiddenError("Location admins can only create cashiers");
      }
      const notOwned = data.locationIds.filter(
        (id) => !creator.locationIds.includes(id),
      );
      if (notOwned.length > 0) {
        throw new ForbiddenError(
          "You can only assign users to branches you manage yourself",
        );
      }
    }

    const existing = await userRepository.findByUsernameWithRole(data.username);
    if (existing) {
      throw new ConflictError(`Username "${data.username}" is already taken`);
    }

    const role = await roleRepository.findByName(data.role);
    if (!role) {
      throw new NotFoundError(`Role "${data.role}" not found`);
    }

    for (const locationId of data.locationIds) {
      const location = await locationRepository.findByIdForTenant(
        creator.tenantId,
        locationId,
      );
      if (!location) {
        throw new BadRequestError(
          `Location ${locationId} not found for this tenant`,
        );
      }
    }

    const passwordHash = bcrypt.hashSync(data.password, 10);

    const user = await userRepository.createForTenant(creator.tenantId, {
      roleId: role.id,
      name: data.name,
      username: data.username,
      passwordHash,
      kioskLocked: data.kioskLocked ?? false, // NEW - default to false if not provided
    } as any);

    await UserLocation.bulkCreate(
      data.locationIds.map((locationId) => ({ userId: user.id, locationId })),
    );

    return {
      id: user.id,
      name: user.name,
      username: user.username,
      role: role.name,
      isActive: user.isActive,
      locationIds: data.locationIds,
    };
  }

  // NEW - the missing piece. Reuses getManageableUser for the same
  // permission model createUser/deactivateUser already enforce: a
  // location_admin can only touch cashiers on branches they themselves
  // manage, and can't elevate anyone's role beyond cashier.
  async updateUser(
    creator: CreatorContext,
    targetUserId: string,
    data: UpdateUserDTO,
  ) {
    this.assertNotSelf(creator, targetUserId, "edit");

    const user = await this.getManageableUser(creator, targetUserId);
    const currentRole = (user as any).Role;

    if (creator.role === "location_admin") {
      if (data.locationIds) {
        const notOwned = data.locationIds.filter(
          (id) => !creator.locationIds.includes(id),
        );
        if (notOwned.length > 0) {
          throw new ForbiddenError(
            "You can only assign users to branches you manage yourself",
          );
        }
      }
      if (data.role && data.role !== "cashier") {
        throw new ForbiddenError("Location admins can only manage cashiers");
      }
    }

    if (data.username && data.username !== user.username) {
      const existing = await userRepository.findByUsernameWithRole(
        data.username,
      );
      if (existing && existing.id !== targetUserId) {
        throw new ConflictError(`Username "${data.username}" is already taken`);
      }
    }

    const updates: Record<string, unknown> = {};
    if (data.name) updates.name = data.name;
    if (data.username) updates.username = data.username;
    if (data.password)
      updates.passwordHash = bcrypt.hashSync(data.password, 10);

    let newRoleName = currentRole.name;
    if (data.role) {
      const newRole = await roleRepository.findByName(data.role);
      if (!newRole) {
        throw new NotFoundError(`Role "${data.role}" not found`);
      }
      updates.roleId = newRole.id;
      newRoleName = newRole.name;
    }

    const updated = await userRepository.updateForTenant(
      creator.tenantId,
      targetUserId,
      updates as any,
    );

    if (data.locationIds) {
      for (const locationId of data.locationIds) {
        const location = await locationRepository.findByIdForTenant(
          creator.tenantId,
          locationId,
        );
        if (!location) {
          throw new BadRequestError(
            `Location ${locationId} not found for this tenant`,
          );
        }
      }
      await UserLocation.destroy({ where: { userId: targetUserId } });
      await UserLocation.bulkCreate(
        data.locationIds.map((locationId) => ({
          userId: targetUserId,
          locationId,
        })),
      );
    }

    // Phase 1A - a changed password, role or branch list means the person's
    // existing sessions (token baked with the OLD role/branches) must end.
    if (
      data.password ||
      (data.role && data.role !== currentRole.name) ||
      data.locationIds
    ) {
      await userSessionService.revokeAllSessions(targetUserId);
    }

    const [withLocations] = await this.attachLocations(creator.tenantId, [
      {
        id: updated!.id,
        name: updated!.name,
        username: updated!.username,
        role: newRoleName,
        isActive: updated!.isActive,
      },
    ]);

    return withLocations;
  }

  async listUsers(creator: CreatorContext, options: ListUsersOptions = {}) {
    if (creator.role === "tenant_super_admin") {
      const page = options.page ?? 1;
      const pageSize = options.pageSize ?? 20;

      const { rows, count } = await userRepository.findAndCountForTenant(
        creator.tenantId,
        {
          include: [{ model: Role }],
          limit: pageSize,
          offset: (page - 1) * pageSize,
          order: [["createdAt", "DESC"]],
        },
      );

      const baseUsers = rows.map((user) => ({
        id: user.id,
        name: user.name,
        username: user.username,
        role: (user as any).Role.name,
        isActive: user.isActive,
      }));

      return {
        users: await this.attachLocations(creator.tenantId, baseUsers),
        pagination: {
          page,
          pageSize,
          total: count,
          totalPages: Math.ceil(count / pageSize),
        },
      };
    }

    const users = await userRepository.findAllForLocationsWithRole(
      creator.tenantId,
      creator.locationIds,
    );

    const baseUsers = users.map((user) => ({
      id: user.id,
      name: user.name,
      username: user.username,
      role: (user as any).Role.name,
      isActive: user.isActive,
    }));

    return {
      users: await this.attachLocations(creator.tenantId, baseUsers),
      pagination: null,
    };
  }

  async getUserById(creator: CreatorContext, targetUserId: string) {
    const user = await this.getManageableUser(creator, targetUserId);
    const role = (user as any).Role;

    const [withLocations] = await this.attachLocations(creator.tenantId, [
      {
        id: user.id,
        name: user.name,
        username: user.username,
        role: role.name,
        isActive: user.isActive,
      },
    ]);

    return {
      ...withLocations,
      createdAt: (user as any).createdAt,
    };
  }

  async deactivateUser(creator: CreatorContext, targetUserId: string) {
    this.assertNotSelf(creator, targetUserId, "deactivate");
    const user = await this.getManageableUser(creator, targetUserId);
    if (!user.isActive) {
      throw new BadRequestError("User is already inactive");
    }
    const updated = await userRepository.updateForTenant(
      creator.tenantId,
      targetUserId,
      {
        isActive: false,
      } as any,
    );
    // Phase 1A - end the person's sessions right now, not in 8 hours.
    await userSessionService.revokeAllSessions(targetUserId);
    return {
      id: updated.id,
      name: updated.name,
      username: updated.username,
      isActive: updated.isActive,
    };
  }

  async reactivateUser(creator: CreatorContext, targetUserId: string) {
    this.assertNotSelf(creator, targetUserId, "reactivate");
    const user = await this.getManageableUser(creator, targetUserId);
    if (user.isActive) {
      throw new BadRequestError("User is already active");
    }
    const updated = await userRepository.updateForTenant(
      creator.tenantId,
      targetUserId,
      {
        isActive: true,
      } as any,
    );
    userSessionService.forgetUser(targetUserId);
    return {
      id: updated.id,
      name: updated.name,
      username: updated.username,
      isActive: updated.isActive,
    };
  }

  async deleteUser(creator: CreatorContext, targetUserId: string) {
    this.assertNotSelf(creator, targetUserId, "delete");
    if (creator.role !== "tenant_super_admin") {
      throw new ForbiddenError(
        "Only a tenant super admin can remove a staff member",
      );
    }
    const user = await userRepository.findByIdForTenant(
      creator.tenantId,
      targetUserId,
    );
    if (!user) {
      throw new NotFoundError("User not found");
    }
    await userRepository.deleteForTenant(creator.tenantId, targetUserId);
    userSessionService.forgetUser(targetUserId);
  }

  private async getManageableUser(
    creator: CreatorContext,
    targetUserId: string,
  ) {
    const user = await userRepository.findByIdForTenant(
      creator.tenantId,
      targetUserId,
      {
        include: [{ model: Role }],
      },
    );
    if (!user) {
      throw new NotFoundError("User not found");
    }

    if (creator.role === "location_admin") {
      const role = (user as any).Role;
      if (role.name !== "cashier") {
        throw new ForbiddenError("Location admins can only manage cashiers");
      }
      const targetLocationIds =
        await userRepository.getLocationIds(targetUserId);
      const managesThisUser = targetLocationIds.some((id) =>
        creator.locationIds.includes(id),
      );
      if (!managesThisUser) {
        throw new ForbiddenError(
          "You can only manage users assigned to your own branches",
        );
      }
    }

    return user;
  }
}

export default new UserService();
