// // // // // // import bcrypt from "bcryptjs";
// // // // // // import { userRepository } from "../repositories/user.repository";
// // // // // // import roleRepository from "../repositories/role.repository";
// // // // // // import { LocationRepository } from "../repositories/location.repository";
// // // // // // import { CreateUserDTO, UpdateUserDTO } from "../dto/user.dto";
// // // // // // import {
// // // // // //   BadRequestError,
// // // // // //   NotFoundError,
// // // // // //   ConflictError,
// // // // // //   ForbiddenError,
// // // // // // } from "../utils/errors/app.error";
// // // // // // import UserLocation from "../db/models/userLocation";
// // // // // // import Role from "../db/models/role";

// // // // // // const locationRepository = new LocationRepository();

// // // // // // interface CreatorContext {
// // // // // //   tenantId: string;
// // // // // //   userId: string; // NEW - needed to detect "acting on your own account"
// // // // // //   role: string;
// // // // // //   locationIds: string[];
// // // // // // }

// // // // // // interface ListUsersOptions {
// // // // // //   page?: number;
// // // // // //   pageSize?: number;
// // // // // // }

// // // // // // class UserService {
// // // // // //   private async attachLocations<T extends { id: string }>(
// // // // // //     tenantId: string,
// // // // // //     users: T[],
// // // // // //   ): Promise<(T & { locations: { id: string; name: string }[] })[]> {
// // // // // //     const userIds = users.map((u) => u.id);
// // // // // //     const locationIdsByUser =
// // // // // //       await userRepository.getLocationIdsForUsers(userIds);
// // // // // //     const allLocationIds = [
// // // // // //       ...new Set(Object.values(locationIdsByUser).flat()),
// // // // // //     ];

// // // // // //     const locations = allLocationIds.length
// // // // // //       ? await locationRepository.findAllForTenant(tenantId, {
// // // // // //           where: { id: allLocationIds },
// // // // // //         } as any)
// // // // // //       : [];

// // // // // //     const locationById = new Map(
// // // // // //       locations.map((l: any) => [l.id, { id: l.id, name: l.name }]),
// // // // // //     );

// // // // // //     return users.map((u) => ({
// // // // // //       ...u,
// // // // // //       locations: (locationIdsByUser[u.id] ?? [])
// // // // // //         .map((id) => locationById.get(id))
// // // // // //         .filter(Boolean) as { id: string; name: string }[],
// // // // // //     }));
// // // // // //   }

// // // // // //   // Shared guard - a manager can never deactivate/reactivate/delete/edit
// // // // // //   // their own account through the staff-management screen. This runs on
// // // // // //   // the backend regardless of what the frontend hides, since the frontend
// // // // // //   // check alone is never sufficient.
// // // // // //   private assertNotSelf(
// // // // // //     creator: CreatorContext,
// // // // // //     targetUserId: string,
// // // // // //     action: string,
// // // // // //   ) {
// // // // // //     if (creator.userId === targetUserId) {
// // // // // //       throw new ForbiddenError(
// // // // // //         `You cannot ${action} your own account from here`,
// // // // // //       );
// // // // // //     }
// // // // // //   }

// // // // // //   async createUser(creator: CreatorContext, data: CreateUserDTO) {
// // // // // //     if (creator.role === "location_admin") {
// // // // // //       if (data.role !== "cashier") {
// // // // // //         throw new ForbiddenError("Location admins can only create cashiers");
// // // // // //       }
// // // // // //       const notOwned = data.locationIds.filter(
// // // // // //         (id) => !creator.locationIds.includes(id),
// // // // // //       );
// // // // // //       if (notOwned.length > 0) {
// // // // // //         throw new ForbiddenError(
// // // // // //           "You can only assign users to branches you manage yourself",
// // // // // //         );
// // // // // //       }
// // // // // //     }

// // // // // //     const existing = await userRepository.findByUsernameWithRole(data.username);
// // // // // //     if (existing) {
// // // // // //       throw new ConflictError(`Username "${data.username}" is already taken`);
// // // // // //     }

// // // // // //     const role = await roleRepository.findByName(data.role);
// // // // // //     if (!role) {
// // // // // //       throw new NotFoundError(`Role "${data.role}" not found`);
// // // // // //     }

// // // // // //     for (const locationId of data.locationIds) {
// // // // // //       const location = await locationRepository.findByIdForTenant(
// // // // // //         creator.tenantId,
// // // // // //         locationId,
// // // // // //       );
// // // // // //       if (!location) {
// // // // // //         throw new BadRequestError(
// // // // // //           `Location ${locationId} not found for this tenant`,
// // // // // //         );
// // // // // //       }
// // // // // //     }

// // // // // //     const passwordHash = bcrypt.hashSync(data.password, 10);

// // // // // //     const user = await userRepository.createForTenant(creator.tenantId, {
// // // // // //       roleId: role.id,
// // // // // //       name: data.name,
// // // // // //       username: data.username,
// // // // // //       passwordHash,
// // // // // //       kioskLocked: data.kioskLocked ?? false, // NEW - default to false if not provided
// // // // // //     } as any);

// // // // // //     await UserLocation.bulkCreate(
// // // // // //       data.locationIds.map((locationId) => ({ userId: user.id, locationId })),
// // // // // //     );

// // // // // //     return {
// // // // // //       id: user.id,
// // // // // //       name: user.name,
// // // // // //       username: user.username,
// // // // // //       role: role.name,
// // // // // //       isActive: user.isActive,
// // // // // //       locationIds: data.locationIds,
// // // // // //     };
// // // // // //   }

// // // // // //   // NEW - the missing piece. Reuses getManageableUser for the same
// // // // // //   // permission model createUser/deactivateUser already enforce: a
// // // // // //   // location_admin can only touch cashiers on branches they themselves
// // // // // //   // manage, and can't elevate anyone's role beyond cashier.
// // // // // //   async updateUser(
// // // // // //     creator: CreatorContext,
// // // // // //     targetUserId: string,
// // // // // //     data: UpdateUserDTO,
// // // // // //   ) {
// // // // // //     this.assertNotSelf(creator, targetUserId, "edit");

// // // // // //     const user = await this.getManageableUser(creator, targetUserId);
// // // // // //     const currentRole = (user as any).Role;

// // // // // //     if (creator.role === "location_admin") {
// // // // // //       if (data.locationIds) {
// // // // // //         const notOwned = data.locationIds.filter(
// // // // // //           (id) => !creator.locationIds.includes(id),
// // // // // //         );
// // // // // //         if (notOwned.length > 0) {
// // // // // //           throw new ForbiddenError(
// // // // // //             "You can only assign users to branches you manage yourself",
// // // // // //           );
// // // // // //         }
// // // // // //       }
// // // // // //       if (data.role && data.role !== "cashier") {
// // // // // //         throw new ForbiddenError("Location admins can only manage cashiers");
// // // // // //       }
// // // // // //     }

// // // // // //     if (data.username && data.username !== user.username) {
// // // // // //       const existing = await userRepository.findByUsernameWithRole(
// // // // // //         data.username,
// // // // // //       );
// // // // // //       if (existing && existing.id !== targetUserId) {
// // // // // //         throw new ConflictError(`Username "${data.username}" is already taken`);
// // // // // //       }
// // // // // //     }

// // // // // //     const updates: Record<string, unknown> = {};
// // // // // //     if (data.name) updates.name = data.name;
// // // // // //     if (data.username) updates.username = data.username;
// // // // // //     if (data.password)
// // // // // //       updates.passwordHash = bcrypt.hashSync(data.password, 10);

// // // // // //     let newRoleName = currentRole.name;
// // // // // //     if (data.role) {
// // // // // //       const newRole = await roleRepository.findByName(data.role);
// // // // // //       if (!newRole) {
// // // // // //         throw new NotFoundError(`Role "${data.role}" not found`);
// // // // // //       }
// // // // // //       updates.roleId = newRole.id;
// // // // // //       newRoleName = newRole.name;
// // // // // //     }

// // // // // //     const updated = await userRepository.updateForTenant(
// // // // // //       creator.tenantId,
// // // // // //       targetUserId,
// // // // // //       updates as any,
// // // // // //     );

// // // // // //     if (data.locationIds) {
// // // // // //       for (const locationId of data.locationIds) {
// // // // // //         const location = await locationRepository.findByIdForTenant(
// // // // // //           creator.tenantId,
// // // // // //           locationId,
// // // // // //         );
// // // // // //         if (!location) {
// // // // // //           throw new BadRequestError(
// // // // // //             `Location ${locationId} not found for this tenant`,
// // // // // //           );
// // // // // //         }
// // // // // //       }
// // // // // //       await UserLocation.destroy({ where: { userId: targetUserId } });
// // // // // //       await UserLocation.bulkCreate(
// // // // // //         data.locationIds.map((locationId) => ({
// // // // // //           userId: targetUserId,
// // // // // //           locationId,
// // // // // //         })),
// // // // // //       );
// // // // // //     }

// // // // // //     const [withLocations] = await this.attachLocations(creator.tenantId, [
// // // // // //       {
// // // // // //         id: updated!.id,
// // // // // //         name: updated!.name,
// // // // // //         username: updated!.username,
// // // // // //         role: newRoleName,
// // // // // //         isActive: updated!.isActive,
// // // // // //       },
// // // // // //     ]);

// // // // // //     return withLocations;
// // // // // //   }

// // // // // //   async listUsers(creator: CreatorContext, options: ListUsersOptions = {}) {
// // // // // //     if (creator.role === "tenant_super_admin") {
// // // // // //       const page = options.page ?? 1;
// // // // // //       const pageSize = options.pageSize ?? 20;

// // // // // //       const { rows, count } = await userRepository.findAndCountForTenant(
// // // // // //         creator.tenantId,
// // // // // //         {
// // // // // //           include: [{ model: Role }],
// // // // // //           limit: pageSize,
// // // // // //           offset: (page - 1) * pageSize,
// // // // // //           order: [["createdAt", "DESC"]],
// // // // // //         },
// // // // // //       );

// // // // // //       const baseUsers = rows.map((user) => ({
// // // // // //         id: user.id,
// // // // // //         name: user.name,
// // // // // //         username: user.username,
// // // // // //         role: (user as any).Role.name,
// // // // // //         isActive: user.isActive,
// // // // // //       }));

// // // // // //       return {
// // // // // //         users: await this.attachLocations(creator.tenantId, baseUsers),
// // // // // //         pagination: {
// // // // // //           page,
// // // // // //           pageSize,
// // // // // //           total: count,
// // // // // //           totalPages: Math.ceil(count / pageSize),
// // // // // //         },
// // // // // //       };
// // // // // //     }

// // // // // //     const users = await userRepository.findAllForLocationsWithRole(
// // // // // //       creator.tenantId,
// // // // // //       creator.locationIds,
// // // // // //     );

// // // // // //     const baseUsers = users.map((user) => ({
// // // // // //       id: user.id,
// // // // // //       name: user.name,
// // // // // //       username: user.username,
// // // // // //       role: (user as any).Role.name,
// // // // // //       isActive: user.isActive,
// // // // // //     }));

// // // // // //     return {
// // // // // //       users: await this.attachLocations(creator.tenantId, baseUsers),
// // // // // //       pagination: null,
// // // // // //     };
// // // // // //   }

// // // // // //   async getUserById(creator: CreatorContext, targetUserId: string) {
// // // // // //     const user = await this.getManageableUser(creator, targetUserId);
// // // // // //     const role = (user as any).Role;

// // // // // //     const [withLocations] = await this.attachLocations(creator.tenantId, [
// // // // // //       {
// // // // // //         id: user.id,
// // // // // //         name: user.name,
// // // // // //         username: user.username,
// // // // // //         role: role.name,
// // // // // //         isActive: user.isActive,
// // // // // //       },
// // // // // //     ]);

// // // // // //     return {
// // // // // //       ...withLocations,
// // // // // //       createdAt: (user as any).createdAt,
// // // // // //     };
// // // // // //   }

// // // // // //   async deactivateUser(creator: CreatorContext, targetUserId: string) {
// // // // // //     this.assertNotSelf(creator, targetUserId, "deactivate");
// // // // // //     const user = await this.getManageableUser(creator, targetUserId);
// // // // // //     if (!user.isActive) {
// // // // // //       throw new BadRequestError("User is already inactive");
// // // // // //     }
// // // // // //     const updated = await userRepository.updateForTenant(
// // // // // //       creator.tenantId,
// // // // // //       targetUserId,
// // // // // //       {
// // // // // //         isActive: false,
// // // // // //       } as any,
// // // // // //     );
// // // // // //     return {
// // // // // //       id: updated.id,
// // // // // //       name: updated.name,
// // // // // //       username: updated.username,
// // // // // //       isActive: updated.isActive,
// // // // // //     };
// // // // // //   }

// // // // // //   async reactivateUser(creator: CreatorContext, targetUserId: string) {
// // // // // //     this.assertNotSelf(creator, targetUserId, "reactivate");
// // // // // //     const user = await this.getManageableUser(creator, targetUserId);
// // // // // //     if (user.isActive) {
// // // // // //       throw new BadRequestError("User is already active");
// // // // // //     }
// // // // // //     const updated = await userRepository.updateForTenant(
// // // // // //       creator.tenantId,
// // // // // //       targetUserId,
// // // // // //       {
// // // // // //         isActive: true,
// // // // // //       } as any,
// // // // // //     );
// // // // // //     return {
// // // // // //       id: updated.id,
// // // // // //       name: updated.name,
// // // // // //       username: updated.username,
// // // // // //       isActive: updated.isActive,
// // // // // //     };
// // // // // //   }

// // // // // //   async deleteUser(creator: CreatorContext, targetUserId: string) {
// // // // // //     this.assertNotSelf(creator, targetUserId, "delete");
// // // // // //     if (creator.role !== "tenant_super_admin") {
// // // // // //       throw new ForbiddenError(
// // // // // //         "Only a tenant super admin can remove a staff member",
// // // // // //       );
// // // // // //     }
// // // // // //     const user = await userRepository.findByIdForTenant(
// // // // // //       creator.tenantId,
// // // // // //       targetUserId,
// // // // // //     );
// // // // // //     if (!user) {
// // // // // //       throw new NotFoundError("User not found");
// // // // // //     }
// // // // // //     await userRepository.deleteForTenant(creator.tenantId, targetUserId);
// // // // // //   }

// // // // // //   private async getManageableUser(
// // // // // //     creator: CreatorContext,
// // // // // //     targetUserId: string,
// // // // // //   ) {
// // // // // //     const user = await userRepository.findByIdForTenant(
// // // // // //       creator.tenantId,
// // // // // //       targetUserId,
// // // // // //       {
// // // // // //         include: [{ model: Role }],
// // // // // //       },
// // // // // //     );
// // // // // //     if (!user) {
// // // // // //       throw new NotFoundError("User not found");
// // // // // //     }

// // // // // //     if (creator.role === "location_admin") {
// // // // // //       const role = (user as any).Role;
// // // // // //       if (role.name !== "cashier") {
// // // // // //         throw new ForbiddenError("Location admins can only manage cashiers");
// // // // // //       }
// // // // // //       const targetLocationIds =
// // // // // //         await userRepository.getLocationIds(targetUserId);
// // // // // //       const managesThisUser = targetLocationIds.some((id) =>
// // // // // //         creator.locationIds.includes(id),
// // // // // //       );
// // // // // //       if (!managesThisUser) {
// // // // // //         throw new ForbiddenError(
// // // // // //           "You can only manage users assigned to your own branches",
// // // // // //         );
// // // // // //       }
// // // // // //     }

// // // // // //     return user;
// // // // // //   }
// // // // // // }

// // // // // // export default new UserService();

// // // // // import bcrypt from "bcryptjs";
// // // // // import { userRepository } from "../repositories/user.repository";
// // // // // import roleRepository from "../repositories/role.repository";
// // // // // import { LocationRepository } from "../repositories/location.repository";
// // // // // import { CreateUserDTO, UpdateUserDTO } from "../dto/user.dto";
// // // // // import {
// // // // //   BadRequestError,
// // // // //   NotFoundError,
// // // // //   ConflictError,
// // // // //   ForbiddenError,
// // // // // } from "../utils/errors/app.error";
// // // // // import UserLocation from "../db/models/userLocation";
// // // // // import Role from "../db/models/role";
// // // // // import userSessionService from "./userSession.service";

// // // // // const locationRepository = new LocationRepository();

// // // // // interface CreatorContext {
// // // // //   tenantId: string;
// // // // //   userId: string; // NEW - needed to detect "acting on your own account"
// // // // //   role: string;
// // // // //   locationIds: string[];
// // // // // }

// // // // // interface ListUsersOptions {
// // // // //   page?: number;
// // // // //   pageSize?: number;
// // // // // }

// // // // // class UserService {
// // // // //   private async attachLocations<T extends { id: string }>(
// // // // //     tenantId: string,
// // // // //     users: T[],
// // // // //   ): Promise<(T & { locations: { id: string; name: string }[] })[]> {
// // // // //     const userIds = users.map((u) => u.id);
// // // // //     const locationIdsByUser =
// // // // //       await userRepository.getLocationIdsForUsers(userIds);
// // // // //     const allLocationIds = [
// // // // //       ...new Set(Object.values(locationIdsByUser).flat()),
// // // // //     ];

// // // // //     const locations = allLocationIds.length
// // // // //       ? await locationRepository.findAllForTenant(tenantId, {
// // // // //           where: { id: allLocationIds },
// // // // //         } as any)
// // // // //       : [];

// // // // //     const locationById = new Map(
// // // // //       locations.map((l: any) => [l.id, { id: l.id, name: l.name }]),
// // // // //     );

// // // // //     return users.map((u) => ({
// // // // //       ...u,
// // // // //       locations: (locationIdsByUser[u.id] ?? [])
// // // // //         .map((id) => locationById.get(id))
// // // // //         .filter(Boolean) as { id: string; name: string }[],
// // // // //     }));
// // // // //   }

// // // // //   // Shared guard - a manager can never deactivate/reactivate/delete/edit
// // // // //   // their own account through the staff-management screen. This runs on
// // // // //   // the backend regardless of what the frontend hides, since the frontend
// // // // //   // check alone is never sufficient.
// // // // //   private assertNotSelf(
// // // // //     creator: CreatorContext,
// // // // //     targetUserId: string,
// // // // //     action: string,
// // // // //   ) {
// // // // //     if (creator.userId === targetUserId) {
// // // // //       throw new ForbiddenError(
// // // // //         `You cannot ${action} your own account from here`,
// // // // //       );
// // // // //     }
// // // // //   }

// // // // //   async createUser(creator: CreatorContext, data: CreateUserDTO) {
// // // // //     if (creator.role === "location_admin") {
// // // // //       if (data.role !== "cashier") {
// // // // //         throw new ForbiddenError("Location admins can only create cashiers");
// // // // //       }
// // // // //       const notOwned = data.locationIds.filter(
// // // // //         (id) => !creator.locationIds.includes(id),
// // // // //       );
// // // // //       if (notOwned.length > 0) {
// // // // //         throw new ForbiddenError(
// // // // //           "You can only assign users to branches you manage yourself",
// // // // //         );
// // // // //       }
// // // // //     }

// // // // //     const existing = await userRepository.findByUsernameWithRole(data.username);
// // // // //     if (existing) {
// // // // //       throw new ConflictError(`Username "${data.username}" is already taken`);
// // // // //     }

// // // // //     const role = await roleRepository.findByName(data.role);
// // // // //     if (!role) {
// // // // //       throw new NotFoundError(`Role "${data.role}" not found`);
// // // // //     }

// // // // //     for (const locationId of data.locationIds) {
// // // // //       const location = await locationRepository.findByIdForTenant(
// // // // //         creator.tenantId,
// // // // //         locationId,
// // // // //       );
// // // // //       if (!location) {
// // // // //         throw new BadRequestError(
// // // // //           `Location ${locationId} not found for this tenant`,
// // // // //         );
// // // // //       }
// // // // //     }

// // // // //     const passwordHash = bcrypt.hashSync(data.password, 10);

// // // // //     const user = await userRepository.createForTenant(creator.tenantId, {
// // // // //       roleId: role.id,
// // // // //       name: data.name,
// // // // //       username: data.username,
// // // // //       passwordHash,
// // // // //       kioskLocked: data.kioskLocked ?? false, // NEW - default to false if not provided
// // // // //     } as any);

// // // // //     await UserLocation.bulkCreate(
// // // // //       data.locationIds.map((locationId) => ({ userId: user.id, locationId })),
// // // // //     );

// // // // //     return {
// // // // //       id: user.id,
// // // // //       name: user.name,
// // // // //       username: user.username,
// // // // //       role: role.name,
// // // // //       isActive: user.isActive,
// // // // //       locationIds: data.locationIds,
// // // // //     };
// // // // //   }

// // // // //   // NEW - the missing piece. Reuses getManageableUser for the same
// // // // //   // permission model createUser/deactivateUser already enforce: a
// // // // //   // location_admin can only touch cashiers on branches they themselves
// // // // //   // manage, and can't elevate anyone's role beyond cashier.
// // // // //   async updateUser(
// // // // //     creator: CreatorContext,
// // // // //     targetUserId: string,
// // // // //     data: UpdateUserDTO,
// // // // //   ) {
// // // // //     this.assertNotSelf(creator, targetUserId, "edit");

// // // // //     const user = await this.getManageableUser(creator, targetUserId);
// // // // //     const currentRole = (user as any).Role;

// // // // //     if (creator.role === "location_admin") {
// // // // //       if (data.locationIds) {
// // // // //         const notOwned = data.locationIds.filter(
// // // // //           (id) => !creator.locationIds.includes(id),
// // // // //         );
// // // // //         if (notOwned.length > 0) {
// // // // //           throw new ForbiddenError(
// // // // //             "You can only assign users to branches you manage yourself",
// // // // //           );
// // // // //         }
// // // // //       }
// // // // //       if (data.role && data.role !== "cashier") {
// // // // //         throw new ForbiddenError("Location admins can only manage cashiers");
// // // // //       }
// // // // //     }

// // // // //     if (data.username && data.username !== user.username) {
// // // // //       const existing = await userRepository.findByUsernameWithRole(
// // // // //         data.username,
// // // // //       );
// // // // //       if (existing && existing.id !== targetUserId) {
// // // // //         throw new ConflictError(`Username "${data.username}" is already taken`);
// // // // //       }
// // // // //     }

// // // // //     const updates: Record<string, unknown> = {};
// // // // //     if (data.name) updates.name = data.name;
// // // // //     if (data.username) updates.username = data.username;
// // // // //     if (data.password)
// // // // //       updates.passwordHash = bcrypt.hashSync(data.password, 10);

// // // // //     let newRoleName = currentRole.name;
// // // // //     if (data.role) {
// // // // //       const newRole = await roleRepository.findByName(data.role);
// // // // //       if (!newRole) {
// // // // //         throw new NotFoundError(`Role "${data.role}" not found`);
// // // // //       }
// // // // //       updates.roleId = newRole.id;
// // // // //       newRoleName = newRole.name;
// // // // //     }

// // // // //     const updated = await userRepository.updateForTenant(
// // // // //       creator.tenantId,
// // // // //       targetUserId,
// // // // //       updates as any,
// // // // //     );

// // // // //     if (data.locationIds) {
// // // // //       for (const locationId of data.locationIds) {
// // // // //         const location = await locationRepository.findByIdForTenant(
// // // // //           creator.tenantId,
// // // // //           locationId,
// // // // //         );
// // // // //         if (!location) {
// // // // //           throw new BadRequestError(
// // // // //             `Location ${locationId} not found for this tenant`,
// // // // //           );
// // // // //         }
// // // // //       }
// // // // //       await UserLocation.destroy({ where: { userId: targetUserId } });
// // // // //       await UserLocation.bulkCreate(
// // // // //         data.locationIds.map((locationId) => ({
// // // // //           userId: targetUserId,
// // // // //           locationId,
// // // // //         })),
// // // // //       );
// // // // //     }

// // // // //     // Phase 1A - a changed password, role or branch list means the person's
// // // // //     // existing sessions (token baked with the OLD role/branches) must end.
// // // // //     if (
// // // // //       data.password ||
// // // // //       (data.role && data.role !== currentRole.name) ||
// // // // //       data.locationIds
// // // // //     ) {
// // // // //       await userSessionService.revokeAllSessions(targetUserId);
// // // // //     }

// // // // //     const [withLocations] = await this.attachLocations(creator.tenantId, [
// // // // //       {
// // // // //         id: updated!.id,
// // // // //         name: updated!.name,
// // // // //         username: updated!.username,
// // // // //         role: newRoleName,
// // // // //         isActive: updated!.isActive,
// // // // //       },
// // // // //     ]);

// // // // //     return withLocations;
// // // // //   }

// // // // //   async listUsers(creator: CreatorContext, options: ListUsersOptions = {}) {
// // // // //     if (creator.role === "tenant_super_admin") {
// // // // //       const page = options.page ?? 1;
// // // // //       const pageSize = options.pageSize ?? 20;

// // // // //       const { rows, count } = await userRepository.findAndCountForTenant(
// // // // //         creator.tenantId,
// // // // //         {
// // // // //           include: [{ model: Role }],
// // // // //           limit: pageSize,
// // // // //           offset: (page - 1) * pageSize,
// // // // //           order: [["createdAt", "DESC"]],
// // // // //         },
// // // // //       );

// // // // //       const baseUsers = rows.map((user) => ({
// // // // //         id: user.id,
// // // // //         name: user.name,
// // // // //         username: user.username,
// // // // //         role: (user as any).Role.name,
// // // // //         isActive: user.isActive,
// // // // //       }));

// // // // //       return {
// // // // //         users: await this.attachLocations(creator.tenantId, baseUsers),
// // // // //         pagination: {
// // // // //           page,
// // // // //           pageSize,
// // // // //           total: count,
// // // // //           totalPages: Math.ceil(count / pageSize),
// // // // //         },
// // // // //       };
// // // // //     }

// // // // //     const users = await userRepository.findAllForLocationsWithRole(
// // // // //       creator.tenantId,
// // // // //       creator.locationIds,
// // // // //     );

// // // // //     const baseUsers = users.map((user) => ({
// // // // //       id: user.id,
// // // // //       name: user.name,
// // // // //       username: user.username,
// // // // //       role: (user as any).Role.name,
// // // // //       isActive: user.isActive,
// // // // //     }));

// // // // //     return {
// // // // //       users: await this.attachLocations(creator.tenantId, baseUsers),
// // // // //       pagination: null,
// // // // //     };
// // // // //   }

// // // // //   async getUserById(creator: CreatorContext, targetUserId: string) {
// // // // //     const user = await this.getManageableUser(creator, targetUserId);
// // // // //     const role = (user as any).Role;

// // // // //     const [withLocations] = await this.attachLocations(creator.tenantId, [
// // // // //       {
// // // // //         id: user.id,
// // // // //         name: user.name,
// // // // //         username: user.username,
// // // // //         role: role.name,
// // // // //         isActive: user.isActive,
// // // // //       },
// // // // //     ]);

// // // // //     return {
// // // // //       ...withLocations,
// // // // //       createdAt: (user as any).createdAt,
// // // // //     };
// // // // //   }

// // // // //   async deactivateUser(creator: CreatorContext, targetUserId: string) {
// // // // //     this.assertNotSelf(creator, targetUserId, "deactivate");
// // // // //     const user = await this.getManageableUser(creator, targetUserId);
// // // // //     if (!user.isActive) {
// // // // //       throw new BadRequestError("User is already inactive");
// // // // //     }
// // // // //     const updated = await userRepository.updateForTenant(
// // // // //       creator.tenantId,
// // // // //       targetUserId,
// // // // //       {
// // // // //         isActive: false,
// // // // //       } as any,
// // // // //     );
// // // // //     // Phase 1A - end the person's sessions right now, not in 8 hours.
// // // // //     await userSessionService.revokeAllSessions(targetUserId);
// // // // //     return {
// // // // //       id: updated.id,
// // // // //       name: updated.name,
// // // // //       username: updated.username,
// // // // //       isActive: updated.isActive,
// // // // //     };
// // // // //   }

// // // // //   async reactivateUser(creator: CreatorContext, targetUserId: string) {
// // // // //     this.assertNotSelf(creator, targetUserId, "reactivate");
// // // // //     const user = await this.getManageableUser(creator, targetUserId);
// // // // //     if (user.isActive) {
// // // // //       throw new BadRequestError("User is already active");
// // // // //     }
// // // // //     const updated = await userRepository.updateForTenant(
// // // // //       creator.tenantId,
// // // // //       targetUserId,
// // // // //       {
// // // // //         isActive: true,
// // // // //       } as any,
// // // // //     );
// // // // //     userSessionService.forgetUser(targetUserId);
// // // // //     return {
// // // // //       id: updated.id,
// // // // //       name: updated.name,
// // // // //       username: updated.username,
// // // // //       isActive: updated.isActive,
// // // // //     };
// // // // //   }

// // // // //   async deleteUser(creator: CreatorContext, targetUserId: string) {
// // // // //     this.assertNotSelf(creator, targetUserId, "delete");
// // // // //     if (creator.role !== "tenant_super_admin") {
// // // // //       throw new ForbiddenError(
// // // // //         "Only a tenant super admin can remove a staff member",
// // // // //       );
// // // // //     }
// // // // //     const user = await userRepository.findByIdForTenant(
// // // // //       creator.tenantId,
// // // // //       targetUserId,
// // // // //     );
// // // // //     if (!user) {
// // // // //       throw new NotFoundError("User not found");
// // // // //     }
// // // // //     await userRepository.deleteForTenant(creator.tenantId, targetUserId);
// // // // //     userSessionService.forgetUser(targetUserId);
// // // // //   }

// // // // //   private async getManageableUser(
// // // // //     creator: CreatorContext,
// // // // //     targetUserId: string,
// // // // //   ) {
// // // // //     const user = await userRepository.findByIdForTenant(
// // // // //       creator.tenantId,
// // // // //       targetUserId,
// // // // //       {
// // // // //         include: [{ model: Role }],
// // // // //       },
// // // // //     );
// // // // //     if (!user) {
// // // // //       throw new NotFoundError("User not found");
// // // // //     }

// // // // //     if (creator.role === "location_admin") {
// // // // //       const role = (user as any).Role;
// // // // //       if (role.name !== "cashier") {
// // // // //         throw new ForbiddenError("Location admins can only manage cashiers");
// // // // //       }
// // // // //       const targetLocationIds =
// // // // //         await userRepository.getLocationIds(targetUserId);
// // // // //       const managesThisUser = targetLocationIds.some((id) =>
// // // // //         creator.locationIds.includes(id),
// // // // //       );
// // // // //       if (!managesThisUser) {
// // // // //         throw new ForbiddenError(
// // // // //           "You can only manage users assigned to your own branches",
// // // // //         );
// // // // //       }
// // // // //     }

// // // // //     return user;
// // // // //   }
// // // // // }

// // // // // export default new UserService();

// // // // import {
// // // //   canManageRole,
// // // //   isRoleAvailableForTenant,
// // // //   isRoleEnabled,
// // // //   getRoleDefinition,
// // // // } from "../constants/roles.registry";
// // // // import userPermissionRepository from "../repositories/userPermission.repository";
// // // // import Tenant from "../db/models/tenant";
// // // // import User from "../db/models/user";
// // // // import bcrypt from "bcryptjs";
// // // // import { userRepository } from "../repositories/user.repository";
// // // // import roleRepository from "../repositories/role.repository";
// // // // import { LocationRepository } from "../repositories/location.repository";
// // // // import { CreateUserDTO, UpdateUserDTO } from "../dto/user.dto";
// // // // import {
// // // //   BadRequestError,
// // // //   NotFoundError,
// // // //   ConflictError,
// // // //   ForbiddenError,
// // // // } from "../utils/errors/app.error";
// // // // import UserLocation from "../db/models/userLocation";
// // // // import Role from "../db/models/role";
// // // // import userSessionService from "./userSession.service";

// // // // const locationRepository = new LocationRepository();

// // // // interface CreatorContext {
// // // //   tenantId: string;
// // // //   userId: string; // NEW - needed to detect "acting on your own account"
// // // //   role: string;
// // // //   locationIds: string[];
// // // // }

// // // // interface ListUsersOptions {
// // // //   page?: number;
// // // //   pageSize?: number;
// // // // }

// // // // class UserService {
// // // //   private async attachLocations<T extends { id: string }>(
// // // //     tenantId: string,
// // // //     users: T[],
// // // //   ): Promise<(T & { locations: { id: string; name: string }[] })[]> {
// // // //     const userIds = users.map((u) => u.id);
// // // //     const locationIdsByUser =
// // // //       await userRepository.getLocationIdsForUsers(userIds);
// // // //     const allLocationIds = [
// // // //       ...new Set(Object.values(locationIdsByUser).flat()),
// // // //     ];

// // // //     const locations = allLocationIds.length
// // // //       ? await locationRepository.findAllForTenant(tenantId, {
// // // //           where: { id: allLocationIds },
// // // //         } as any)
// // // //       : [];

// // // //     const locationById = new Map(
// // // //       locations.map((l: any) => [l.id, { id: l.id, name: l.name }]),
// // // //     );

// // // //     return users.map((u) => ({
// // // //       ...u,
// // // //       locations: (locationIdsByUser[u.id] ?? [])
// // // //         .map((id) => locationById.get(id))
// // // //         .filter(Boolean) as { id: string; name: string }[],
// // // //     }));
// // // //   }

// // // //   // Shared guard - a manager can never deactivate/reactivate/delete/edit
// // // //   // their own account through the staff-management screen. This runs on
// // // //   // the backend regardless of what the frontend hides, since the frontend
// // // //   // check alone is never sufficient.
// // // //   private assertNotSelf(
// // // //     creator: CreatorContext,
// // // //     targetUserId: string,
// // // //     action: string,
// // // //   ) {
// // // //     if (creator.userId === targetUserId) {
// // // //       throw new ForbiddenError(
// // // //         `You cannot ${action} your own account from here`,
// // // //       );
// // // //     }
// // // //   }

// // // //   async createUser(creator: CreatorContext, data: CreateUserDTO) {
// // // //     await this.assertRoleAssignable(creator.tenantId, data.role);
// // // //     if (creator.role !== "tenant_super_admin") {
// // // //       if (!canManageRole(creator.role, data.role)) {
// // // //         throw new ForbiddenError(
// // // //           creator.role === "location_admin"
// // // //             ? "Location admins can only create cashiers"
// // // //             : "You can only create users below your own level",
// // // //         );
// // // //       }
// // // //       const notOwned = data.locationIds.filter(
// // // //         (id) => !creator.locationIds.includes(id),
// // // //       );
// // // //       if (notOwned.length > 0) {
// // // //         throw new ForbiddenError(
// // // //           "You can only assign users to branches you manage yourself",
// // // //         );
// // // //       }
// // // //     }

// // // //     const existing = await userRepository.findByUsernameWithRole(data.username);
// // // //     if (existing) {
// // // //       throw new ConflictError(`Username "${data.username}" is already taken`);
// // // //     }

// // // //     const role = await roleRepository.findByName(data.role);
// // // //     if (!role) {
// // // //       throw new NotFoundError(`Role "${data.role}" not found`);
// // // //     }

// // // //     for (const locationId of data.locationIds) {
// // // //       const location = await locationRepository.findByIdForTenant(
// // // //         creator.tenantId,
// // // //         locationId,
// // // //       );
// // // //       if (!location) {
// // // //         throw new BadRequestError(
// // // //           `Location ${locationId} not found for this tenant`,
// // // //         );
// // // //       }
// // // //     }

// // // //     const passwordHash = bcrypt.hashSync(data.password, 10);

// // // //     const user = await userRepository.createForTenant(creator.tenantId, {
// // // //       roleId: role.id,
// // // //       name: data.name,
// // // //       username: data.username,
// // // //       passwordHash,
// // // //       kioskLocked: data.kioskLocked ?? false, // NEW - default to false if not provided
// // // //     } as any);

// // // //     await UserLocation.bulkCreate(
// // // //       data.locationIds.map((locationId) => ({ userId: user.id, locationId })),
// // // //     );

// // // //     return {
// // // //       id: user.id,
// // // //       name: user.name,
// // // //       username: user.username,
// // // //       role: role.name,
// // // //       isActive: user.isActive,
// // // //       locationIds: data.locationIds,
// // // //     };
// // // //   }

// // // //   // NEW - the missing piece. Reuses getManageableUser for the same
// // // //   // permission model createUser/deactivateUser already enforce: a
// // // //   // location_admin can only touch cashiers on branches they themselves
// // // //   // manage, and can't elevate anyone's role beyond cashier.
// // // //   async updateUser(
// // // //     creator: CreatorContext,
// // // //     targetUserId: string,
// // // //     data: UpdateUserDTO,
// // // //   ) {
// // // //     this.assertNotSelf(creator, targetUserId, "edit");

// // // //     const user = await this.getManageableUser(creator, targetUserId);
// // // //     const currentRole = (user as any).Role;

// // // //     if (data.role) {
// // // //       await this.assertRoleAssignable(creator.tenantId, data.role);
// // // //     }
// // // //     if (creator.role !== "tenant_super_admin") {
// // // //       if (data.locationIds) {
// // // //         const notOwned = data.locationIds.filter(
// // // //           (id) => !creator.locationIds.includes(id),
// // // //         );
// // // //         if (notOwned.length > 0) {
// // // //           throw new ForbiddenError(
// // // //             "You can only assign users to branches you manage yourself",
// // // //           );
// // // //         }
// // // //       }
// // // //       if (data.role && !canManageRole(creator.role, data.role)) {
// // // //         throw new ForbiddenError(
// // // //           creator.role === "location_admin"
// // // //             ? "Location admins can only manage cashiers"
// // // //             : "You can only assign roles below your own level",
// // // //         );
// // // //       }
// // // //     }

// // // //     if (data.username && data.username !== user.username) {
// // // //       const existing = await userRepository.findByUsernameWithRole(
// // // //         data.username,
// // // //       );
// // // //       if (existing && existing.id !== targetUserId) {
// // // //         throw new ConflictError(`Username "${data.username}" is already taken`);
// // // //       }
// // // //     }

// // // //     const updates: Record<string, unknown> = {};
// // // //     if (data.name) updates.name = data.name;
// // // //     if (data.username) updates.username = data.username;
// // // //     if (data.password)
// // // //       updates.passwordHash = bcrypt.hashSync(data.password, 10);

// // // //     let newRoleName = currentRole.name;
// // // //     if (data.role) {
// // // //       const newRole = await roleRepository.findByName(data.role);
// // // //       if (!newRole) {
// // // //         throw new NotFoundError(`Role "${data.role}" not found`);
// // // //       }
// // // //       updates.roleId = newRole.id;
// // // //       newRoleName = newRole.name;
// // // //     }

// // // //     const updated = await userRepository.updateForTenant(
// // // //       creator.tenantId,
// // // //       targetUserId,
// // // //       updates as any,
// // // //     );

// // // //     if (data.locationIds) {
// // // //       for (const locationId of data.locationIds) {
// // // //         const location = await locationRepository.findByIdForTenant(
// // // //           creator.tenantId,
// // // //           locationId,
// // // //         );
// // // //         if (!location) {
// // // //           throw new BadRequestError(
// // // //             `Location ${locationId} not found for this tenant`,
// // // //           );
// // // //         }
// // // //       }
// // // //       await UserLocation.destroy({ where: { userId: targetUserId } });
// // // //       await UserLocation.bulkCreate(
// // // //         data.locationIds.map((locationId) => ({
// // // //           userId: targetUserId,
// // // //           locationId,
// // // //         })),
// // // //       );
// // // //     }

// // // //     // Phase 1A - a changed password, role or branch list means the person's
// // // //     // existing sessions (token baked with the OLD role/branches) must end.
// // // //     if (
// // // //       data.password ||
// // // //       (data.role && data.role !== currentRole.name) ||
// // // //       data.locationIds
// // // //     ) {
// // // //       await userSessionService.revokeAllSessions(targetUserId);
// // // //     }

// // // //     const [withLocations] = await this.attachLocations(creator.tenantId, [
// // // //       {
// // // //         id: updated!.id,
// // // //         name: updated!.name,
// // // //         username: updated!.username,
// // // //         role: newRoleName,
// // // //         isActive: updated!.isActive,
// // // //       },
// // // //     ]);

// // // //     return withLocations;
// // // //   }

// // // //   async listUsers(creator: CreatorContext, options: ListUsersOptions = {}) {
// // // //     if (creator.role === "tenant_super_admin") {
// // // //       const page = options.page ?? 1;
// // // //       const pageSize = options.pageSize ?? 20;

// // // //       const { rows, count } = await userRepository.findAndCountForTenant(
// // // //         creator.tenantId,
// // // //         {
// // // //           include: [{ model: Role }],
// // // //           limit: pageSize,
// // // //           offset: (page - 1) * pageSize,
// // // //           order: [["createdAt", "DESC"]],
// // // //         },
// // // //       );

// // // //       const baseUsers = rows.map((user) => ({
// // // //         id: user.id,
// // // //         name: user.name,
// // // //         username: user.username,
// // // //         role: (user as any).Role.name,
// // // //         isActive: user.isActive,
// // // //       }));

// // // //       return {
// // // //         users: await this.attachLocations(creator.tenantId, baseUsers),
// // // //         pagination: {
// // // //           page,
// // // //           pageSize,
// // // //           total: count,
// // // //           totalPages: Math.ceil(count / pageSize),
// // // //         },
// // // //       };
// // // //     }

// // // //     const users = await userRepository.findAllForLocationsWithRole(
// // // //       creator.tenantId,
// // // //       creator.locationIds,
// // // //     );

// // // //     const baseUsers = users.map((user) => ({
// // // //       id: user.id,
// // // //       name: user.name,
// // // //       username: user.username,
// // // //       role: (user as any).Role.name,
// // // //       isActive: user.isActive,
// // // //     }));

// // // //     return {
// // // //       users: await this.attachLocations(creator.tenantId, baseUsers),
// // // //       pagination: null,
// // // //     };
// // // //   }

// // // //   async getUserById(creator: CreatorContext, targetUserId: string) {
// // // //     const user = await this.getManageableUser(creator, targetUserId);
// // // //     const role = (user as any).Role;

// // // //     const [withLocations] = await this.attachLocations(creator.tenantId, [
// // // //       {
// // // //         id: user.id,
// // // //         name: user.name,
// // // //         username: user.username,
// // // //         role: role.name,
// // // //         isActive: user.isActive,
// // // //       },
// // // //     ]);

// // // //     return {
// // // //       ...withLocations,
// // // //       createdAt: (user as any).createdAt,
// // // //     };
// // // //   }

// // // //   async deactivateUser(creator: CreatorContext, targetUserId: string) {
// // // //     this.assertNotSelf(creator, targetUserId, "deactivate");
// // // //     const user = await this.getManageableUser(creator, targetUserId);
// // // //     if (!user.isActive) {
// // // //       throw new BadRequestError("User is already inactive");
// // // //     }
// // // //     const updated = await userRepository.updateForTenant(
// // // //       creator.tenantId,
// // // //       targetUserId,
// // // //       {
// // // //         isActive: false,
// // // //       } as any,
// // // //     );
// // // //     // Phase 1A - end the person's sessions right now, not in 8 hours.
// // // //     await userSessionService.revokeAllSessions(targetUserId);
// // // //     return {
// // // //       id: updated.id,
// // // //       name: updated.name,
// // // //       username: updated.username,
// // // //       isActive: updated.isActive,
// // // //     };
// // // //   }

// // // //   async reactivateUser(creator: CreatorContext, targetUserId: string) {
// // // //     this.assertNotSelf(creator, targetUserId, "reactivate");
// // // //     const user = await this.getManageableUser(creator, targetUserId);
// // // //     if (user.isActive) {
// // // //       throw new BadRequestError("User is already active");
// // // //     }
// // // //     const updated = await userRepository.updateForTenant(
// // // //       creator.tenantId,
// // // //       targetUserId,
// // // //       {
// // // //         isActive: true,
// // // //       } as any,
// // // //     );
// // // //     userSessionService.forgetUser(targetUserId);
// // // //     return {
// // // //       id: updated.id,
// // // //       name: updated.name,
// // // //       username: updated.username,
// // // //       isActive: updated.isActive,
// // // //     };
// // // //   }

// // // //   async deleteUser(creator: CreatorContext, targetUserId: string) {
// // // //     this.assertNotSelf(creator, targetUserId, "delete");
// // // //     if (creator.role !== "tenant_super_admin") {
// // // //       throw new ForbiddenError(
// // // //         "Only a tenant super admin can remove a staff member",
// // // //       );
// // // //     }
// // // //     const user = await userRepository.findByIdForTenant(
// // // //       creator.tenantId,
// // // //       targetUserId,
// // // //     );
// // // //     if (!user) {
// // // //       throw new NotFoundError("User not found");
// // // //     }
// // // //     await userRepository.deleteForTenant(creator.tenantId, targetUserId);
// // // //     userSessionService.forgetUser(targetUserId);
// // // //     await userPermissionRepository.deleteForUser(targetUserId);
// // // //   }

// // // //   // Phase 1C - the four original roles are always assignable (as before). A
// // // //   // newer role (Controller...) must be switched on AND be allowed for this
// // // //   // kind of company, so nobody can create one before it is meant to exist.
// // // //   private async assertRoleAssignable(tenantId: string, roleKey: string) {
// // // //     if (roleKey === "location_admin" || roleKey === "cashier") return;
// // // //     if (!getRoleDefinition(roleKey) || !isRoleEnabled(roleKey)) {
// // // //       throw new BadRequestError("This role is not available yet");
// // // //     }
// // // //     const tenant = await Tenant.findByPk(tenantId);
// // // //     if (!tenant || !isRoleAvailableForTenant(roleKey, tenant.isInternal)) {
// // // //       throw new BadRequestError("This role is not available for your company");
// // // //     }
// // // //   }

// // // //   // Phase 1C - lets a manager end a lockout (too many wrong passwords)
// // // //   // instead of waiting for it to run out. Same rules as editing the person:
// // // //   // only people below you, only in your own branches, never yourself.
// // // //   async unlockUser(creator: CreatorContext, targetUserId: string) {
// // // //     this.assertNotSelf(creator, targetUserId, "unlock");
// // // //     await this.getManageableUser(creator, targetUserId);
// // // //     await User.update(
// // // //       { failedLoginCount: 0, lockedUntil: null },
// // // //       { where: { id: targetUserId, tenantId: creator.tenantId } },
// // // //     );
// // // //     return { id: targetUserId, unlocked: true };
// // // //   }

// // // //   private async getManageableUser(
// // // //     creator: CreatorContext,
// // // //     targetUserId: string,
// // // //   ) {
// // // //     const user = await userRepository.findByIdForTenant(
// // // //       creator.tenantId,
// // // //       targetUserId,
// // // //       {
// // // //         include: [{ model: Role }],
// // // //       },
// // // //     );
// // // //     if (!user) {
// // // //       throw new NotFoundError("User not found");
// // // //     }

// // // //     if (creator.role !== "tenant_super_admin") {
// // // //       const role = (user as any).Role;
// // // //       if (!canManageRole(creator.role, role.name)) {
// // // //         throw new ForbiddenError(
// // // //           creator.role === "location_admin"
// // // //             ? "Location admins can only manage cashiers"
// // // //             : "You can only manage users below your own level",
// // // //         );
// // // //       }
// // // //       const targetLocationIds =
// // // //         await userRepository.getLocationIds(targetUserId);
// // // //       const managesThisUser = targetLocationIds.some((id) =>
// // // //         creator.locationIds.includes(id),
// // // //       );
// // // //       if (!managesThisUser) {
// // // //         throw new ForbiddenError(
// // // //           "You can only manage users assigned to your own branches",
// // // //         );
// // // //       }
// // // //     }

// // // //     return user;
// // // //   }
// // // // }

// // // // export default new UserService();

// // // import {
// // //   canManageRole,
// // //   isRoleAvailableForTenant,
// // //   isRoleEnabled,
// // //   getRoleDefinition,
// // // } from "../constants/roles.registry";
// // // import userPermissionRepository from "../repositories/userPermission.repository";
// // // import Tenant from "../db/models/tenant";
// // // import User from "../db/models/user";
// // // import bcrypt from "bcryptjs";
// // // import { userRepository } from "../repositories/user.repository";
// // // import roleRepository from "../repositories/role.repository";
// // // import { LocationRepository } from "../repositories/location.repository";
// // // import { CreateUserDTO, UpdateUserDTO } from "../dto/user.dto";
// // // import {
// // //   BadRequestError,
// // //   NotFoundError,
// // //   ConflictError,
// // //   ForbiddenError,
// // // } from "../utils/errors/app.error";
// // // import UserLocation from "../db/models/userLocation";
// // // import Role from "../db/models/role";
// // // import userSessionService from "./userSession.service";
// // // import auditLogService from "./auditLog.service";

// // // const locationRepository = new LocationRepository();

// // // interface CreatorContext {
// // //   tenantId: string;
// // //   userId: string; // NEW - needed to detect "acting on your own account"
// // //   role: string;
// // //   locationIds: string[];
// // // }

// // // interface ListUsersOptions {
// // //   page?: number;
// // //   pageSize?: number;
// // // }

// // // class UserService {
// // //   private async attachLocations<T extends { id: string }>(
// // //     tenantId: string,
// // //     users: T[],
// // //   ): Promise<(T & { locations: { id: string; name: string }[] })[]> {
// // //     const userIds = users.map((u) => u.id);
// // //     const locationIdsByUser =
// // //       await userRepository.getLocationIdsForUsers(userIds);
// // //     const allLocationIds = [
// // //       ...new Set(Object.values(locationIdsByUser).flat()),
// // //     ];

// // //     const locations = allLocationIds.length
// // //       ? await locationRepository.findAllForTenant(tenantId, {
// // //           where: { id: allLocationIds },
// // //         } as any)
// // //       : [];

// // //     const locationById = new Map(
// // //       locations.map((l: any) => [l.id, { id: l.id, name: l.name }]),
// // //     );

// // //     return users.map((u) => ({
// // //       ...u,
// // //       locations: (locationIdsByUser[u.id] ?? [])
// // //         .map((id) => locationById.get(id))
// // //         .filter(Boolean) as { id: string; name: string }[],
// // //     }));
// // //   }

// // //   // Shared guard - a manager can never deactivate/reactivate/delete/edit
// // //   // their own account through the staff-management screen. This runs on
// // //   // the backend regardless of what the frontend hides, since the frontend
// // //   // check alone is never sufficient.
// // //   private assertNotSelf(
// // //     creator: CreatorContext,
// // //     targetUserId: string,
// // //     action: string,
// // //   ) {
// // //     if (creator.userId === targetUserId) {
// // //       throw new ForbiddenError(
// // //         `You cannot ${action} your own account from here`,
// // //       );
// // //     }
// // //   }

// // //   async createUser(creator: CreatorContext, data: CreateUserDTO) {
// // //     await this.assertRoleAssignable(creator.tenantId, data.role);
// // //     if (creator.role !== "tenant_super_admin") {
// // //       if (!canManageRole(creator.role, data.role)) {
// // //         throw new ForbiddenError(
// // //           creator.role === "location_admin"
// // //             ? "Location admins can only create cashiers"
// // //             : "You can only create users below your own level",
// // //         );
// // //       }
// // //       const notOwned = data.locationIds.filter(
// // //         (id) => !creator.locationIds.includes(id),
// // //       );
// // //       if (notOwned.length > 0) {
// // //         throw new ForbiddenError(
// // //           "You can only assign users to branches you manage yourself",
// // //         );
// // //       }
// // //     }

// // //     const existing = await userRepository.findByUsernameWithRole(data.username);
// // //     if (existing) {
// // //       throw new ConflictError(`Username "${data.username}" is already taken`);
// // //     }

// // //     const role = await roleRepository.findByName(data.role);
// // //     if (!role) {
// // //       throw new NotFoundError(`Role "${data.role}" not found`);
// // //     }

// // //     for (const locationId of data.locationIds) {
// // //       const location = await locationRepository.findByIdForTenant(
// // //         creator.tenantId,
// // //         locationId,
// // //       );
// // //       if (!location) {
// // //         throw new BadRequestError(
// // //           `Location ${locationId} not found for this tenant`,
// // //         );
// // //       }
// // //     }

// // //     const passwordHash = bcrypt.hashSync(data.password, 10);

// // //     const user = await userRepository.createForTenant(creator.tenantId, {
// // //       roleId: role.id,
// // //       name: data.name,
// // //       username: data.username,
// // //       passwordHash,
// // //       kioskLocked: data.kioskLocked ?? false, // NEW - default to false if not provided
// // //     } as any);

// // //     await UserLocation.bulkCreate(
// // //       data.locationIds.map((locationId) => ({ userId: user.id, locationId })),
// // //     );

// // //     await this.audit(
// // //       creator,
// // //       "create",
// // //       { id: user.id, name: user.name },
// // //       `Created ${getRoleDefinition(role.name)?.label ?? role.name} account "${user.name}"`,
// // //       {
// // //         username: user.username,
// // //         role: role.name,
// // //         locationIds: data.locationIds,
// // //       },
// // //     );

// // //     return {
// // //       id: user.id,
// // //       name: user.name,
// // //       username: user.username,
// // //       role: role.name,
// // //       isActive: user.isActive,
// // //       locationIds: data.locationIds,
// // //     };
// // //   }

// // //   // NEW - the missing piece. Reuses getManageableUser for the same
// // //   // permission model createUser/deactivateUser already enforce: a
// // //   // location_admin can only touch cashiers on branches they themselves
// // //   // manage, and can't elevate anyone's role beyond cashier.
// // //   async updateUser(
// // //     creator: CreatorContext,
// // //     targetUserId: string,
// // //     data: UpdateUserDTO,
// // //   ) {
// // //     this.assertNotSelf(creator, targetUserId, "edit");

// // //     const user = await this.getManageableUser(creator, targetUserId);
// // //     const currentRole = (user as any).Role;

// // //     if (data.role) {
// // //       await this.assertRoleAssignable(creator.tenantId, data.role);
// // //     }
// // //     if (creator.role !== "tenant_super_admin") {
// // //       if (data.locationIds) {
// // //         const notOwned = data.locationIds.filter(
// // //           (id) => !creator.locationIds.includes(id),
// // //         );
// // //         if (notOwned.length > 0) {
// // //           throw new ForbiddenError(
// // //             "You can only assign users to branches you manage yourself",
// // //           );
// // //         }
// // //       }
// // //       if (data.role && !canManageRole(creator.role, data.role)) {
// // //         throw new ForbiddenError(
// // //           creator.role === "location_admin"
// // //             ? "Location admins can only manage cashiers"
// // //             : "You can only assign roles below your own level",
// // //         );
// // //       }
// // //     }

// // //     if (data.username && data.username !== user.username) {
// // //       const existing = await userRepository.findByUsernameWithRole(
// // //         data.username,
// // //       );
// // //       if (existing && existing.id !== targetUserId) {
// // //         throw new ConflictError(`Username "${data.username}" is already taken`);
// // //       }
// // //     }

// // //     const updates: Record<string, unknown> = {};
// // //     if (data.name) updates.name = data.name;
// // //     if (data.username) updates.username = data.username;
// // //     if (data.password)
// // //       updates.passwordHash = bcrypt.hashSync(data.password, 10);

// // //     let newRoleName = currentRole.name;
// // //     if (data.role) {
// // //       const newRole = await roleRepository.findByName(data.role);
// // //       if (!newRole) {
// // //         throw new NotFoundError(`Role "${data.role}" not found`);
// // //       }
// // //       updates.roleId = newRole.id;
// // //       newRoleName = newRole.name;
// // //     }

// // //     const updated = await userRepository.updateForTenant(
// // //       creator.tenantId,
// // //       targetUserId,
// // //       updates as any,
// // //     );

// // //     if (data.locationIds) {
// // //       for (const locationId of data.locationIds) {
// // //         const location = await locationRepository.findByIdForTenant(
// // //           creator.tenantId,
// // //           locationId,
// // //         );
// // //         if (!location) {
// // //           throw new BadRequestError(
// // //             `Location ${locationId} not found for this tenant`,
// // //           );
// // //         }
// // //       }
// // //       await UserLocation.destroy({ where: { userId: targetUserId } });
// // //       await UserLocation.bulkCreate(
// // //         data.locationIds.map((locationId) => ({
// // //           userId: targetUserId,
// // //           locationId,
// // //         })),
// // //       );
// // //     }

// // //     // Phase 1A - a changed password, role or branch list means the person's
// // //     // existing sessions (token baked with the OLD role/branches) must end.
// // //     if (
// // //       data.password ||
// // //       (data.role && data.role !== currentRole.name) ||
// // //       data.locationIds
// // //     ) {
// // //       await userSessionService.revokeAllSessions(targetUserId);
// // //     }

// // //     const roleChanged = !!data.role && data.role !== currentRole.name;
// // //     await this.audit(
// // //       creator,
// // //       "update",
// // //       { id: targetUserId, name: updated!.name },
// // //       roleChanged
// // //         ? `Changed role of "${updated!.name}" from ${currentRole.name} to ${newRoleName}`
// // //         : `Updated account "${updated!.name}"`,
// // //       {
// // //         fields: Object.keys(updates).map((k) =>
// // //           k === "passwordHash" ? "password" : k === "roleId" ? "role" : k,
// // //         ),
// // //         locationsChanged: !!data.locationIds,
// // //         fromRole: currentRole.name,
// // //         toRole: newRoleName,
// // //       },
// // //     );

// // //     const [withLocations] = await this.attachLocations(creator.tenantId, [
// // //       {
// // //         id: updated!.id,
// // //         name: updated!.name,
// // //         username: updated!.username,
// // //         role: newRoleName,
// // //         isActive: updated!.isActive,
// // //       },
// // //     ]);

// // //     return withLocations;
// // //   }

// // //   async listUsers(creator: CreatorContext, options: ListUsersOptions = {}) {
// // //     if (creator.role === "tenant_super_admin") {
// // //       const page = options.page ?? 1;
// // //       const pageSize = options.pageSize ?? 20;

// // //       const { rows, count } = await userRepository.findAndCountForTenant(
// // //         creator.tenantId,
// // //         {
// // //           include: [{ model: Role }],
// // //           limit: pageSize,
// // //           offset: (page - 1) * pageSize,
// // //           order: [["createdAt", "DESC"]],
// // //         },
// // //       );

// // //       const baseUsers = rows.map((user) => ({
// // //         id: user.id,
// // //         name: user.name,
// // //         username: user.username,
// // //         role: (user as any).Role.name,
// // //         isActive: user.isActive,
// // //       }));

// // //       return {
// // //         users: await this.attachLocations(creator.tenantId, baseUsers),
// // //         pagination: {
// // //           page,
// // //           pageSize,
// // //           total: count,
// // //           totalPages: Math.ceil(count / pageSize),
// // //         },
// // //       };
// // //     }

// // //     const users = await userRepository.findAllForLocationsWithRole(
// // //       creator.tenantId,
// // //       creator.locationIds,
// // //     );

// // //     const baseUsers = users.map((user) => ({
// // //       id: user.id,
// // //       name: user.name,
// // //       username: user.username,
// // //       role: (user as any).Role.name,
// // //       isActive: user.isActive,
// // //     }));

// // //     return {
// // //       users: await this.attachLocations(creator.tenantId, baseUsers),
// // //       pagination: null,
// // //     };
// // //   }

// // //   async getUserById(creator: CreatorContext, targetUserId: string) {
// // //     const user = await this.getManageableUser(creator, targetUserId);
// // //     const role = (user as any).Role;

// // //     const [withLocations] = await this.attachLocations(creator.tenantId, [
// // //       {
// // //         id: user.id,
// // //         name: user.name,
// // //         username: user.username,
// // //         role: role.name,
// // //         isActive: user.isActive,
// // //       },
// // //     ]);

// // //     return {
// // //       ...withLocations,
// // //       createdAt: (user as any).createdAt,
// // //     };
// // //   }

// // //   async deactivateUser(creator: CreatorContext, targetUserId: string) {
// // //     this.assertNotSelf(creator, targetUserId, "deactivate");
// // //     const user = await this.getManageableUser(creator, targetUserId);
// // //     if (!user.isActive) {
// // //       throw new BadRequestError("User is already inactive");
// // //     }
// // //     const updated = await userRepository.updateForTenant(
// // //       creator.tenantId,
// // //       targetUserId,
// // //       {
// // //         isActive: false,
// // //       } as any,
// // //     );
// // //     // Phase 1A - end the person's sessions right now, not in 8 hours.
// // //     await userSessionService.revokeAllSessions(targetUserId);
// // //     await this.audit(
// // //       creator,
// // //       "update",
// // //       { id: targetUserId, name: updated.name },
// // //       `Deactivated account "${updated.name}"`,
// // //       { change: "deactivated" },
// // //     );
// // //     return {
// // //       id: updated.id,
// // //       name: updated.name,
// // //       username: updated.username,
// // //       isActive: updated.isActive,
// // //     };
// // //   }

// // //   async reactivateUser(creator: CreatorContext, targetUserId: string) {
// // //     this.assertNotSelf(creator, targetUserId, "reactivate");
// // //     const user = await this.getManageableUser(creator, targetUserId);
// // //     if (user.isActive) {
// // //       throw new BadRequestError("User is already active");
// // //     }
// // //     const updated = await userRepository.updateForTenant(
// // //       creator.tenantId,
// // //       targetUserId,
// // //       {
// // //         isActive: true,
// // //       } as any,
// // //     );
// // //     userSessionService.forgetUser(targetUserId);
// // //     await this.audit(
// // //       creator,
// // //       "update",
// // //       { id: targetUserId, name: updated.name },
// // //       `Reactivated account "${updated.name}"`,
// // //       { change: "reactivated" },
// // //     );
// // //     return {
// // //       id: updated.id,
// // //       name: updated.name,
// // //       username: updated.username,
// // //       isActive: updated.isActive,
// // //     };
// // //   }

// // //   async deleteUser(creator: CreatorContext, targetUserId: string) {
// // //     this.assertNotSelf(creator, targetUserId, "delete");
// // //     if (creator.role !== "tenant_super_admin") {
// // //       throw new ForbiddenError(
// // //         "Only a tenant super admin can remove a staff member",
// // //       );
// // //     }
// // //     const user = await userRepository.findByIdForTenant(
// // //       creator.tenantId,
// // //       targetUserId,
// // //     );
// // //     if (!user) {
// // //       throw new NotFoundError("User not found");
// // //     }
// // //     try {
// // //       await userRepository.deleteForTenant(creator.tenantId, targetUserId);
// // //     } catch (err: any) {
// // //       if (err?.name === "SequelizeForeignKeyConstraintError") {
// // //         throw new BadRequestError(
// // //           "This person has sign-in or activity history and cannot be deleted. Deactivate the account instead.",
// // //         );
// // //       }
// // //       throw err;
// // //     }
// // //     userSessionService.forgetUser(targetUserId);
// // //     await userPermissionRepository.deleteForUser(targetUserId);
// // //     await this.audit(
// // //       creator,
// // //       "delete",
// // //       { id: targetUserId, name: (user as any).name },
// // //       `Removed account "${(user as any).name}"`,
// // //       { username: (user as any).username },
// // //     );
// // //   }

// // //   // Phase 1C - the four original roles are always assignable (as before). A
// // //   // newer role (Controller...) must be switched on AND be allowed for this
// // //   // kind of company, so nobody can create one before it is meant to exist.
// // //   // Best-effort trail of who changed which account. Never throws.
// // //   private async audit(
// // //     creator: CreatorContext,
// // //     action: "create" | "update" | "delete",
// // //     target: { id: string; name?: string | null },
// // //     summary: string,
// // //     meta?: Record<string, unknown>,
// // //   ) {
// // //     await auditLogService.log({
// // //       tenantId: creator.tenantId,
// // //       actorId: creator.userId,
// // //       actorRole: creator.role,
// // //       action,
// // //       entityType: "user",
// // //       entityId: target.id,
// // //       summary,
// // //       meta: { targetName: target.name ?? null, ...(meta ?? {}) },
// // //     });
// // //   }

// // //   private async assertRoleAssignable(tenantId: string, roleKey: string) {
// // //     if (roleKey === "location_admin" || roleKey === "cashier") return;
// // //     if (!getRoleDefinition(roleKey) || !isRoleEnabled(roleKey)) {
// // //       throw new BadRequestError("This role is not available yet");
// // //     }
// // //     const tenant = await Tenant.findByPk(tenantId);
// // //     if (!tenant || !isRoleAvailableForTenant(roleKey, tenant.isInternal)) {
// // //       throw new BadRequestError("This role is not available for your company");
// // //     }
// // //   }

// // //   // Phase 1C - lets a manager end a lockout (too many wrong passwords)
// // //   // instead of waiting for it to run out. Same rules as editing the person:
// // //   // only people below you, only in your own branches, never yourself.
// // //   async unlockUser(creator: CreatorContext, targetUserId: string) {
// // //     this.assertNotSelf(creator, targetUserId, "unlock");
// // //     const target = await this.getManageableUser(creator, targetUserId);
// // //     await User.update(
// // //       { failedLoginCount: 0, lockedUntil: null },
// // //       { where: { id: targetUserId, tenantId: creator.tenantId } },
// // //     );
// // //     await this.audit(
// // //       creator,
// // //       "update",
// // //       { id: targetUserId, name: (target as any).name },
// // //       `Unlocked account "${(target as any).name}"`,
// // //       { change: "unlocked" },
// // //     );
// // //     return { id: targetUserId, unlocked: true };
// // //   }

// // //   private async getManageableUser(
// // //     creator: CreatorContext,
// // //     targetUserId: string,
// // //   ) {
// // //     const user = await userRepository.findByIdForTenant(
// // //       creator.tenantId,
// // //       targetUserId,
// // //       {
// // //         include: [{ model: Role }],
// // //       },
// // //     );
// // //     if (!user) {
// // //       throw new NotFoundError("User not found");
// // //     }

// // //     if (creator.role !== "tenant_super_admin") {
// // //       const role = (user as any).Role;
// // //       if (!canManageRole(creator.role, role.name)) {
// // //         throw new ForbiddenError(
// // //           creator.role === "location_admin"
// // //             ? "Location admins can only manage cashiers"
// // //             : "You can only manage users below your own level",
// // //         );
// // //       }
// // //       const targetLocationIds =
// // //         await userRepository.getLocationIds(targetUserId);
// // //       const managesThisUser = targetLocationIds.some((id) =>
// // //         creator.locationIds.includes(id),
// // //       );
// // //       if (!managesThisUser) {
// // //         throw new ForbiddenError(
// // //           "You can only manage users assigned to your own branches",
// // //         );
// // //       }
// // //     }

// // //     return user;
// // //   }
// // // }

// // // export default new UserService();

// // // // // import bcrypt from "bcryptjs";
// // // // // import { userRepository } from "../repositories/user.repository";
// // // // // import roleRepository from "../repositories/role.repository";
// // // // // import { LocationRepository } from "../repositories/location.repository";
// // // // // import { CreateUserDTO, UpdateUserDTO } from "../dto/user.dto";
// // // // // import {
// // // // //   BadRequestError,
// // // // //   NotFoundError,
// // // // //   ConflictError,
// // // // //   ForbiddenError,
// // // // // } from "../utils/errors/app.error";
// // // // // import UserLocation from "../db/models/userLocation";
// // // // // import Role from "../db/models/role";

// // // // // const locationRepository = new LocationRepository();

// // // // // interface CreatorContext {
// // // // //   tenantId: string;
// // // // //   userId: string; // NEW - needed to detect "acting on your own account"
// // // // //   role: string;
// // // // //   locationIds: string[];
// // // // // }

// // // // // interface ListUsersOptions {
// // // // //   page?: number;
// // // // //   pageSize?: number;
// // // // // }

// // // // // class UserService {
// // // // //   private async attachLocations<T extends { id: string }>(
// // // // //     tenantId: string,
// // // // //     users: T[],
// // // // //   ): Promise<(T & { locations: { id: string; name: string }[] })[]> {
// // // // //     const userIds = users.map((u) => u.id);
// // // // //     const locationIdsByUser =
// // // // //       await userRepository.getLocationIdsForUsers(userIds);
// // // // //     const allLocationIds = [
// // // // //       ...new Set(Object.values(locationIdsByUser).flat()),
// // // // //     ];

// // // // //     const locations = allLocationIds.length
// // // // //       ? await locationRepository.findAllForTenant(tenantId, {
// // // // //           where: { id: allLocationIds },
// // // // //         } as any)
// // // // //       : [];

// // // // //     const locationById = new Map(
// // // // //       locations.map((l: any) => [l.id, { id: l.id, name: l.name }]),
// // // // //     );

// // // // //     return users.map((u) => ({
// // // // //       ...u,
// // // // //       locations: (locationIdsByUser[u.id] ?? [])
// // // // //         .map((id) => locationById.get(id))
// // // // //         .filter(Boolean) as { id: string; name: string }[],
// // // // //     }));
// // // // //   }

// // // // //   // Shared guard - a manager can never deactivate/reactivate/delete/edit
// // // // //   // their own account through the staff-management screen. This runs on
// // // // //   // the backend regardless of what the frontend hides, since the frontend
// // // // //   // check alone is never sufficient.
// // // // //   private assertNotSelf(
// // // // //     creator: CreatorContext,
// // // // //     targetUserId: string,
// // // // //     action: string,
// // // // //   ) {
// // // // //     if (creator.userId === targetUserId) {
// // // // //       throw new ForbiddenError(
// // // // //         `You cannot ${action} your own account from here`,
// // // // //       );
// // // // //     }
// // // // //   }

// // // // //   async createUser(creator: CreatorContext, data: CreateUserDTO) {
// // // // //     if (creator.role === "location_admin") {
// // // // //       if (data.role !== "cashier") {
// // // // //         throw new ForbiddenError("Location admins can only create cashiers");
// // // // //       }
// // // // //       const notOwned = data.locationIds.filter(
// // // // //         (id) => !creator.locationIds.includes(id),
// // // // //       );
// // // // //       if (notOwned.length > 0) {
// // // // //         throw new ForbiddenError(
// // // // //           "You can only assign users to branches you manage yourself",
// // // // //         );
// // // // //       }
// // // // //     }

// // // // //     const existing = await userRepository.findByUsernameWithRole(data.username);
// // // // //     if (existing) {
// // // // //       throw new ConflictError(`Username "${data.username}" is already taken`);
// // // // //     }

// // // // //     const role = await roleRepository.findByName(data.role);
// // // // //     if (!role) {
// // // // //       throw new NotFoundError(`Role "${data.role}" not found`);
// // // // //     }

// // // // //     for (const locationId of data.locationIds) {
// // // // //       const location = await locationRepository.findByIdForTenant(
// // // // //         creator.tenantId,
// // // // //         locationId,
// // // // //       );
// // // // //       if (!location) {
// // // // //         throw new BadRequestError(
// // // // //           `Location ${locationId} not found for this tenant`,
// // // // //         );
// // // // //       }
// // // // //     }

// // // // //     const passwordHash = bcrypt.hashSync(data.password, 10);

// // // // //     const user = await userRepository.createForTenant(creator.tenantId, {
// // // // //       roleId: role.id,
// // // // //       name: data.name,
// // // // //       username: data.username,
// // // // //       passwordHash,
// // // // //       kioskLocked: data.kioskLocked ?? false, // NEW - default to false if not provided
// // // // //     } as any);

// // // // //     await UserLocation.bulkCreate(
// // // // //       data.locationIds.map((locationId) => ({ userId: user.id, locationId })),
// // // // //     );

// // // // //     return {
// // // // //       id: user.id,
// // // // //       name: user.name,
// // // // //       username: user.username,
// // // // //       role: role.name,
// // // // //       isActive: user.isActive,
// // // // //       locationIds: data.locationIds,
// // // // //     };
// // // // //   }

// // // // //   // NEW - the missing piece. Reuses getManageableUser for the same
// // // // //   // permission model createUser/deactivateUser already enforce: a
// // // // //   // location_admin can only touch cashiers on branches they themselves
// // // // //   // manage, and can't elevate anyone's role beyond cashier.
// // // // //   async updateUser(
// // // // //     creator: CreatorContext,
// // // // //     targetUserId: string,
// // // // //     data: UpdateUserDTO,
// // // // //   ) {
// // // // //     this.assertNotSelf(creator, targetUserId, "edit");

// // // // //     const user = await this.getManageableUser(creator, targetUserId);
// // // // //     const currentRole = (user as any).Role;

// // // // //     if (creator.role === "location_admin") {
// // // // //       if (data.locationIds) {
// // // // //         const notOwned = data.locationIds.filter(
// // // // //           (id) => !creator.locationIds.includes(id),
// // // // //         );
// // // // //         if (notOwned.length > 0) {
// // // // //           throw new ForbiddenError(
// // // // //             "You can only assign users to branches you manage yourself",
// // // // //           );
// // // // //         }
// // // // //       }
// // // // //       if (data.role && data.role !== "cashier") {
// // // // //         throw new ForbiddenError("Location admins can only manage cashiers");
// // // // //       }
// // // // //     }

// // // // //     if (data.username && data.username !== user.username) {
// // // // //       const existing = await userRepository.findByUsernameWithRole(
// // // // //         data.username,
// // // // //       );
// // // // //       if (existing && existing.id !== targetUserId) {
// // // // //         throw new ConflictError(`Username "${data.username}" is already taken`);
// // // // //       }
// // // // //     }

// // // // //     const updates: Record<string, unknown> = {};
// // // // //     if (data.name) updates.name = data.name;
// // // // //     if (data.username) updates.username = data.username;
// // // // //     if (data.password)
// // // // //       updates.passwordHash = bcrypt.hashSync(data.password, 10);

// // // // //     let newRoleName = currentRole.name;
// // // // //     if (data.role) {
// // // // //       const newRole = await roleRepository.findByName(data.role);
// // // // //       if (!newRole) {
// // // // //         throw new NotFoundError(`Role "${data.role}" not found`);
// // // // //       }
// // // // //       updates.roleId = newRole.id;
// // // // //       newRoleName = newRole.name;
// // // // //     }

// // // // //     const updated = await userRepository.updateForTenant(
// // // // //       creator.tenantId,
// // // // //       targetUserId,
// // // // //       updates as any,
// // // // //     );

// // // // //     if (data.locationIds) {
// // // // //       for (const locationId of data.locationIds) {
// // // // //         const location = await locationRepository.findByIdForTenant(
// // // // //           creator.tenantId,
// // // // //           locationId,
// // // // //         );
// // // // //         if (!location) {
// // // // //           throw new BadRequestError(
// // // // //             `Location ${locationId} not found for this tenant`,
// // // // //           );
// // // // //         }
// // // // //       }
// // // // //       await UserLocation.destroy({ where: { userId: targetUserId } });
// // // // //       await UserLocation.bulkCreate(
// // // // //         data.locationIds.map((locationId) => ({
// // // // //           userId: targetUserId,
// // // // //           locationId,
// // // // //         })),
// // // // //       );
// // // // //     }

// // // // //     const [withLocations] = await this.attachLocations(creator.tenantId, [
// // // // //       {
// // // // //         id: updated!.id,
// // // // //         name: updated!.name,
// // // // //         username: updated!.username,
// // // // //         role: newRoleName,
// // // // //         isActive: updated!.isActive,
// // // // //       },
// // // // //     ]);

// // // // //     return withLocations;
// // // // //   }

// // // // //   async listUsers(creator: CreatorContext, options: ListUsersOptions = {}) {
// // // // //     if (creator.role === "tenant_super_admin") {
// // // // //       const page = options.page ?? 1;
// // // // //       const pageSize = options.pageSize ?? 20;

// // // // //       const { rows, count } = await userRepository.findAndCountForTenant(
// // // // //         creator.tenantId,
// // // // //         {
// // // // //           include: [{ model: Role }],
// // // // //           limit: pageSize,
// // // // //           offset: (page - 1) * pageSize,
// // // // //           order: [["createdAt", "DESC"]],
// // // // //         },
// // // // //       );

// // // // //       const baseUsers = rows.map((user) => ({
// // // // //         id: user.id,
// // // // //         name: user.name,
// // // // //         username: user.username,
// // // // //         role: (user as any).Role.name,
// // // // //         isActive: user.isActive,
// // // // //       }));

// // // // //       return {
// // // // //         users: await this.attachLocations(creator.tenantId, baseUsers),
// // // // //         pagination: {
// // // // //           page,
// // // // //           pageSize,
// // // // //           total: count,
// // // // //           totalPages: Math.ceil(count / pageSize),
// // // // //         },
// // // // //       };
// // // // //     }

// // // // //     const users = await userRepository.findAllForLocationsWithRole(
// // // // //       creator.tenantId,
// // // // //       creator.locationIds,
// // // // //     );

// // // // //     const baseUsers = users.map((user) => ({
// // // // //       id: user.id,
// // // // //       name: user.name,
// // // // //       username: user.username,
// // // // //       role: (user as any).Role.name,
// // // // //       isActive: user.isActive,
// // // // //     }));

// // // // //     return {
// // // // //       users: await this.attachLocations(creator.tenantId, baseUsers),
// // // // //       pagination: null,
// // // // //     };
// // // // //   }

// // // // //   async getUserById(creator: CreatorContext, targetUserId: string) {
// // // // //     const user = await this.getManageableUser(creator, targetUserId);
// // // // //     const role = (user as any).Role;

// // // // //     const [withLocations] = await this.attachLocations(creator.tenantId, [
// // // // //       {
// // // // //         id: user.id,
// // // // //         name: user.name,
// // // // //         username: user.username,
// // // // //         role: role.name,
// // // // //         isActive: user.isActive,
// // // // //       },
// // // // //     ]);

// // // // //     return {
// // // // //       ...withLocations,
// // // // //       createdAt: (user as any).createdAt,
// // // // //     };
// // // // //   }

// // // // //   async deactivateUser(creator: CreatorContext, targetUserId: string) {
// // // // //     this.assertNotSelf(creator, targetUserId, "deactivate");
// // // // //     const user = await this.getManageableUser(creator, targetUserId);
// // // // //     if (!user.isActive) {
// // // // //       throw new BadRequestError("User is already inactive");
// // // // //     }
// // // // //     const updated = await userRepository.updateForTenant(
// // // // //       creator.tenantId,
// // // // //       targetUserId,
// // // // //       {
// // // // //         isActive: false,
// // // // //       } as any,
// // // // //     );
// // // // //     return {
// // // // //       id: updated.id,
// // // // //       name: updated.name,
// // // // //       username: updated.username,
// // // // //       isActive: updated.isActive,
// // // // //     };
// // // // //   }

// // // // //   async reactivateUser(creator: CreatorContext, targetUserId: string) {
// // // // //     this.assertNotSelf(creator, targetUserId, "reactivate");
// // // // //     const user = await this.getManageableUser(creator, targetUserId);
// // // // //     if (user.isActive) {
// // // // //       throw new BadRequestError("User is already active");
// // // // //     }
// // // // //     const updated = await userRepository.updateForTenant(
// // // // //       creator.tenantId,
// // // // //       targetUserId,
// // // // //       {
// // // // //         isActive: true,
// // // // //       } as any,
// // // // //     );
// // // // //     return {
// // // // //       id: updated.id,
// // // // //       name: updated.name,
// // // // //       username: updated.username,
// // // // //       isActive: updated.isActive,
// // // // //     };
// // // // //   }

// // // // //   async deleteUser(creator: CreatorContext, targetUserId: string) {
// // // // //     this.assertNotSelf(creator, targetUserId, "delete");
// // // // //     if (creator.role !== "tenant_super_admin") {
// // // // //       throw new ForbiddenError(
// // // // //         "Only a tenant super admin can remove a staff member",
// // // // //       );
// // // // //     }
// // // // //     const user = await userRepository.findByIdForTenant(
// // // // //       creator.tenantId,
// // // // //       targetUserId,
// // // // //     );
// // // // //     if (!user) {
// // // // //       throw new NotFoundError("User not found");
// // // // //     }
// // // // //     await userRepository.deleteForTenant(creator.tenantId, targetUserId);
// // // // //   }

// // // // //   private async getManageableUser(
// // // // //     creator: CreatorContext,
// // // // //     targetUserId: string,
// // // // //   ) {
// // // // //     const user = await userRepository.findByIdForTenant(
// // // // //       creator.tenantId,
// // // // //       targetUserId,
// // // // //       {
// // // // //         include: [{ model: Role }],
// // // // //       },
// // // // //     );
// // // // //     if (!user) {
// // // // //       throw new NotFoundError("User not found");
// // // // //     }

// // // // //     if (creator.role === "location_admin") {
// // // // //       const role = (user as any).Role;
// // // // //       if (role.name !== "cashier") {
// // // // //         throw new ForbiddenError("Location admins can only manage cashiers");
// // // // //       }
// // // // //       const targetLocationIds =
// // // // //         await userRepository.getLocationIds(targetUserId);
// // // // //       const managesThisUser = targetLocationIds.some((id) =>
// // // // //         creator.locationIds.includes(id),
// // // // //       );
// // // // //       if (!managesThisUser) {
// // // // //         throw new ForbiddenError(
// // // // //           "You can only manage users assigned to your own branches",
// // // // //         );
// // // // //       }
// // // // //     }

// // // // //     return user;
// // // // //   }
// // // // // }

// // // // // export default new UserService();

// // // // import bcrypt from "bcryptjs";
// // // // import { userRepository } from "../repositories/user.repository";
// // // // import roleRepository from "../repositories/role.repository";
// // // // import { LocationRepository } from "../repositories/location.repository";
// // // // import { CreateUserDTO, UpdateUserDTO } from "../dto/user.dto";
// // // // import {
// // // //   BadRequestError,
// // // //   NotFoundError,
// // // //   ConflictError,
// // // //   ForbiddenError,
// // // // } from "../utils/errors/app.error";
// // // // import UserLocation from "../db/models/userLocation";
// // // // import Role from "../db/models/role";
// // // // import userSessionService from "./userSession.service";

// // // // const locationRepository = new LocationRepository();

// // // // interface CreatorContext {
// // // //   tenantId: string;
// // // //   userId: string; // NEW - needed to detect "acting on your own account"
// // // //   role: string;
// // // //   locationIds: string[];
// // // // }

// // // // interface ListUsersOptions {
// // // //   page?: number;
// // // //   pageSize?: number;
// // // // }

// // // // class UserService {
// // // //   private async attachLocations<T extends { id: string }>(
// // // //     tenantId: string,
// // // //     users: T[],
// // // //   ): Promise<(T & { locations: { id: string; name: string }[] })[]> {
// // // //     const userIds = users.map((u) => u.id);
// // // //     const locationIdsByUser =
// // // //       await userRepository.getLocationIdsForUsers(userIds);
// // // //     const allLocationIds = [
// // // //       ...new Set(Object.values(locationIdsByUser).flat()),
// // // //     ];

// // // //     const locations = allLocationIds.length
// // // //       ? await locationRepository.findAllForTenant(tenantId, {
// // // //           where: { id: allLocationIds },
// // // //         } as any)
// // // //       : [];

// // // //     const locationById = new Map(
// // // //       locations.map((l: any) => [l.id, { id: l.id, name: l.name }]),
// // // //     );

// // // //     return users.map((u) => ({
// // // //       ...u,
// // // //       locations: (locationIdsByUser[u.id] ?? [])
// // // //         .map((id) => locationById.get(id))
// // // //         .filter(Boolean) as { id: string; name: string }[],
// // // //     }));
// // // //   }

// // // //   // Shared guard - a manager can never deactivate/reactivate/delete/edit
// // // //   // their own account through the staff-management screen. This runs on
// // // //   // the backend regardless of what the frontend hides, since the frontend
// // // //   // check alone is never sufficient.
// // // //   private assertNotSelf(
// // // //     creator: CreatorContext,
// // // //     targetUserId: string,
// // // //     action: string,
// // // //   ) {
// // // //     if (creator.userId === targetUserId) {
// // // //       throw new ForbiddenError(
// // // //         `You cannot ${action} your own account from here`,
// // // //       );
// // // //     }
// // // //   }

// // // //   async createUser(creator: CreatorContext, data: CreateUserDTO) {
// // // //     if (creator.role === "location_admin") {
// // // //       if (data.role !== "cashier") {
// // // //         throw new ForbiddenError("Location admins can only create cashiers");
// // // //       }
// // // //       const notOwned = data.locationIds.filter(
// // // //         (id) => !creator.locationIds.includes(id),
// // // //       );
// // // //       if (notOwned.length > 0) {
// // // //         throw new ForbiddenError(
// // // //           "You can only assign users to branches you manage yourself",
// // // //         );
// // // //       }
// // // //     }

// // // //     const existing = await userRepository.findByUsernameWithRole(data.username);
// // // //     if (existing) {
// // // //       throw new ConflictError(`Username "${data.username}" is already taken`);
// // // //     }

// // // //     const role = await roleRepository.findByName(data.role);
// // // //     if (!role) {
// // // //       throw new NotFoundError(`Role "${data.role}" not found`);
// // // //     }

// // // //     for (const locationId of data.locationIds) {
// // // //       const location = await locationRepository.findByIdForTenant(
// // // //         creator.tenantId,
// // // //         locationId,
// // // //       );
// // // //       if (!location) {
// // // //         throw new BadRequestError(
// // // //           `Location ${locationId} not found for this tenant`,
// // // //         );
// // // //       }
// // // //     }

// // // //     const passwordHash = bcrypt.hashSync(data.password, 10);

// // // //     const user = await userRepository.createForTenant(creator.tenantId, {
// // // //       roleId: role.id,
// // // //       name: data.name,
// // // //       username: data.username,
// // // //       passwordHash,
// // // //       kioskLocked: data.kioskLocked ?? false, // NEW - default to false if not provided
// // // //     } as any);

// // // //     await UserLocation.bulkCreate(
// // // //       data.locationIds.map((locationId) => ({ userId: user.id, locationId })),
// // // //     );

// // // //     return {
// // // //       id: user.id,
// // // //       name: user.name,
// // // //       username: user.username,
// // // //       role: role.name,
// // // //       isActive: user.isActive,
// // // //       locationIds: data.locationIds,
// // // //     };
// // // //   }

// // // //   // NEW - the missing piece. Reuses getManageableUser for the same
// // // //   // permission model createUser/deactivateUser already enforce: a
// // // //   // location_admin can only touch cashiers on branches they themselves
// // // //   // manage, and can't elevate anyone's role beyond cashier.
// // // //   async updateUser(
// // // //     creator: CreatorContext,
// // // //     targetUserId: string,
// // // //     data: UpdateUserDTO,
// // // //   ) {
// // // //     this.assertNotSelf(creator, targetUserId, "edit");

// // // //     const user = await this.getManageableUser(creator, targetUserId);
// // // //     const currentRole = (user as any).Role;

// // // //     if (creator.role === "location_admin") {
// // // //       if (data.locationIds) {
// // // //         const notOwned = data.locationIds.filter(
// // // //           (id) => !creator.locationIds.includes(id),
// // // //         );
// // // //         if (notOwned.length > 0) {
// // // //           throw new ForbiddenError(
// // // //             "You can only assign users to branches you manage yourself",
// // // //           );
// // // //         }
// // // //       }
// // // //       if (data.role && data.role !== "cashier") {
// // // //         throw new ForbiddenError("Location admins can only manage cashiers");
// // // //       }
// // // //     }

// // // //     if (data.username && data.username !== user.username) {
// // // //       const existing = await userRepository.findByUsernameWithRole(
// // // //         data.username,
// // // //       );
// // // //       if (existing && existing.id !== targetUserId) {
// // // //         throw new ConflictError(`Username "${data.username}" is already taken`);
// // // //       }
// // // //     }

// // // //     const updates: Record<string, unknown> = {};
// // // //     if (data.name) updates.name = data.name;
// // // //     if (data.username) updates.username = data.username;
// // // //     if (data.password)
// // // //       updates.passwordHash = bcrypt.hashSync(data.password, 10);

// // // //     let newRoleName = currentRole.name;
// // // //     if (data.role) {
// // // //       const newRole = await roleRepository.findByName(data.role);
// // // //       if (!newRole) {
// // // //         throw new NotFoundError(`Role "${data.role}" not found`);
// // // //       }
// // // //       updates.roleId = newRole.id;
// // // //       newRoleName = newRole.name;
// // // //     }

// // // //     const updated = await userRepository.updateForTenant(
// // // //       creator.tenantId,
// // // //       targetUserId,
// // // //       updates as any,
// // // //     );

// // // //     if (data.locationIds) {
// // // //       for (const locationId of data.locationIds) {
// // // //         const location = await locationRepository.findByIdForTenant(
// // // //           creator.tenantId,
// // // //           locationId,
// // // //         );
// // // //         if (!location) {
// // // //           throw new BadRequestError(
// // // //             `Location ${locationId} not found for this tenant`,
// // // //           );
// // // //         }
// // // //       }
// // // //       await UserLocation.destroy({ where: { userId: targetUserId } });
// // // //       await UserLocation.bulkCreate(
// // // //         data.locationIds.map((locationId) => ({
// // // //           userId: targetUserId,
// // // //           locationId,
// // // //         })),
// // // //       );
// // // //     }

// // // //     // Phase 1A - a changed password, role or branch list means the person's
// // // //     // existing sessions (token baked with the OLD role/branches) must end.
// // // //     if (
// // // //       data.password ||
// // // //       (data.role && data.role !== currentRole.name) ||
// // // //       data.locationIds
// // // //     ) {
// // // //       await userSessionService.revokeAllSessions(targetUserId);
// // // //     }

// // // //     const [withLocations] = await this.attachLocations(creator.tenantId, [
// // // //       {
// // // //         id: updated!.id,
// // // //         name: updated!.name,
// // // //         username: updated!.username,
// // // //         role: newRoleName,
// // // //         isActive: updated!.isActive,
// // // //       },
// // // //     ]);

// // // //     return withLocations;
// // // //   }

// // // //   async listUsers(creator: CreatorContext, options: ListUsersOptions = {}) {
// // // //     if (creator.role === "tenant_super_admin") {
// // // //       const page = options.page ?? 1;
// // // //       const pageSize = options.pageSize ?? 20;

// // // //       const { rows, count } = await userRepository.findAndCountForTenant(
// // // //         creator.tenantId,
// // // //         {
// // // //           include: [{ model: Role }],
// // // //           limit: pageSize,
// // // //           offset: (page - 1) * pageSize,
// // // //           order: [["createdAt", "DESC"]],
// // // //         },
// // // //       );

// // // //       const baseUsers = rows.map((user) => ({
// // // //         id: user.id,
// // // //         name: user.name,
// // // //         username: user.username,
// // // //         role: (user as any).Role.name,
// // // //         isActive: user.isActive,
// // // //       }));

// // // //       return {
// // // //         users: await this.attachLocations(creator.tenantId, baseUsers),
// // // //         pagination: {
// // // //           page,
// // // //           pageSize,
// // // //           total: count,
// // // //           totalPages: Math.ceil(count / pageSize),
// // // //         },
// // // //       };
// // // //     }

// // // //     const users = await userRepository.findAllForLocationsWithRole(
// // // //       creator.tenantId,
// // // //       creator.locationIds,
// // // //     );

// // // //     const baseUsers = users.map((user) => ({
// // // //       id: user.id,
// // // //       name: user.name,
// // // //       username: user.username,
// // // //       role: (user as any).Role.name,
// // // //       isActive: user.isActive,
// // // //     }));

// // // //     return {
// // // //       users: await this.attachLocations(creator.tenantId, baseUsers),
// // // //       pagination: null,
// // // //     };
// // // //   }

// // // //   async getUserById(creator: CreatorContext, targetUserId: string) {
// // // //     const user = await this.getManageableUser(creator, targetUserId);
// // // //     const role = (user as any).Role;

// // // //     const [withLocations] = await this.attachLocations(creator.tenantId, [
// // // //       {
// // // //         id: user.id,
// // // //         name: user.name,
// // // //         username: user.username,
// // // //         role: role.name,
// // // //         isActive: user.isActive,
// // // //       },
// // // //     ]);

// // // //     return {
// // // //       ...withLocations,
// // // //       createdAt: (user as any).createdAt,
// // // //     };
// // // //   }

// // // //   async deactivateUser(creator: CreatorContext, targetUserId: string) {
// // // //     this.assertNotSelf(creator, targetUserId, "deactivate");
// // // //     const user = await this.getManageableUser(creator, targetUserId);
// // // //     if (!user.isActive) {
// // // //       throw new BadRequestError("User is already inactive");
// // // //     }
// // // //     const updated = await userRepository.updateForTenant(
// // // //       creator.tenantId,
// // // //       targetUserId,
// // // //       {
// // // //         isActive: false,
// // // //       } as any,
// // // //     );
// // // //     // Phase 1A - end the person's sessions right now, not in 8 hours.
// // // //     await userSessionService.revokeAllSessions(targetUserId);
// // // //     return {
// // // //       id: updated.id,
// // // //       name: updated.name,
// // // //       username: updated.username,
// // // //       isActive: updated.isActive,
// // // //     };
// // // //   }

// // // //   async reactivateUser(creator: CreatorContext, targetUserId: string) {
// // // //     this.assertNotSelf(creator, targetUserId, "reactivate");
// // // //     const user = await this.getManageableUser(creator, targetUserId);
// // // //     if (user.isActive) {
// // // //       throw new BadRequestError("User is already active");
// // // //     }
// // // //     const updated = await userRepository.updateForTenant(
// // // //       creator.tenantId,
// // // //       targetUserId,
// // // //       {
// // // //         isActive: true,
// // // //       } as any,
// // // //     );
// // // //     userSessionService.forgetUser(targetUserId);
// // // //     return {
// // // //       id: updated.id,
// // // //       name: updated.name,
// // // //       username: updated.username,
// // // //       isActive: updated.isActive,
// // // //     };
// // // //   }

// // // //   async deleteUser(creator: CreatorContext, targetUserId: string) {
// // // //     this.assertNotSelf(creator, targetUserId, "delete");
// // // //     if (creator.role !== "tenant_super_admin") {
// // // //       throw new ForbiddenError(
// // // //         "Only a tenant super admin can remove a staff member",
// // // //       );
// // // //     }
// // // //     const user = await userRepository.findByIdForTenant(
// // // //       creator.tenantId,
// // // //       targetUserId,
// // // //     );
// // // //     if (!user) {
// // // //       throw new NotFoundError("User not found");
// // // //     }
// // // //     await userRepository.deleteForTenant(creator.tenantId, targetUserId);
// // // //     userSessionService.forgetUser(targetUserId);
// // // //   }

// // // //   private async getManageableUser(
// // // //     creator: CreatorContext,
// // // //     targetUserId: string,
// // // //   ) {
// // // //     const user = await userRepository.findByIdForTenant(
// // // //       creator.tenantId,
// // // //       targetUserId,
// // // //       {
// // // //         include: [{ model: Role }],
// // // //       },
// // // //     );
// // // //     if (!user) {
// // // //       throw new NotFoundError("User not found");
// // // //     }

// // // //     if (creator.role === "location_admin") {
// // // //       const role = (user as any).Role;
// // // //       if (role.name !== "cashier") {
// // // //         throw new ForbiddenError("Location admins can only manage cashiers");
// // // //       }
// // // //       const targetLocationIds =
// // // //         await userRepository.getLocationIds(targetUserId);
// // // //       const managesThisUser = targetLocationIds.some((id) =>
// // // //         creator.locationIds.includes(id),
// // // //       );
// // // //       if (!managesThisUser) {
// // // //         throw new ForbiddenError(
// // // //           "You can only manage users assigned to your own branches",
// // // //         );
// // // //       }
// // // //     }

// // // //     return user;
// // // //   }
// // // // }

// // // // export default new UserService();

// // // import {
// // //   canManageRole,
// // //   isRoleAvailableForTenant,
// // //   isRoleEnabled,
// // //   getRoleDefinition,
// // // } from "../constants/roles.registry";
// // // import userPermissionRepository from "../repositories/userPermission.repository";
// // // import Tenant from "../db/models/tenant";
// // // import User from "../db/models/user";
// // // import bcrypt from "bcryptjs";
// // // import { userRepository } from "../repositories/user.repository";
// // // import roleRepository from "../repositories/role.repository";
// // // import { LocationRepository } from "../repositories/location.repository";
// // // import { CreateUserDTO, UpdateUserDTO } from "../dto/user.dto";
// // // import {
// // //   BadRequestError,
// // //   NotFoundError,
// // //   ConflictError,
// // //   ForbiddenError,
// // // } from "../utils/errors/app.error";
// // // import UserLocation from "../db/models/userLocation";
// // // import Role from "../db/models/role";
// // // import userSessionService from "./userSession.service";

// // // const locationRepository = new LocationRepository();

// // // interface CreatorContext {
// // //   tenantId: string;
// // //   userId: string; // NEW - needed to detect "acting on your own account"
// // //   role: string;
// // //   locationIds: string[];
// // // }

// // // interface ListUsersOptions {
// // //   page?: number;
// // //   pageSize?: number;
// // // }

// // // class UserService {
// // //   private async attachLocations<T extends { id: string }>(
// // //     tenantId: string,
// // //     users: T[],
// // //   ): Promise<(T & { locations: { id: string; name: string }[] })[]> {
// // //     const userIds = users.map((u) => u.id);
// // //     const locationIdsByUser =
// // //       await userRepository.getLocationIdsForUsers(userIds);
// // //     const allLocationIds = [
// // //       ...new Set(Object.values(locationIdsByUser).flat()),
// // //     ];

// // //     const locations = allLocationIds.length
// // //       ? await locationRepository.findAllForTenant(tenantId, {
// // //           where: { id: allLocationIds },
// // //         } as any)
// // //       : [];

// // //     const locationById = new Map(
// // //       locations.map((l: any) => [l.id, { id: l.id, name: l.name }]),
// // //     );

// // //     return users.map((u) => ({
// // //       ...u,
// // //       locations: (locationIdsByUser[u.id] ?? [])
// // //         .map((id) => locationById.get(id))
// // //         .filter(Boolean) as { id: string; name: string }[],
// // //     }));
// // //   }

// // //   // Shared guard - a manager can never deactivate/reactivate/delete/edit
// // //   // their own account through the staff-management screen. This runs on
// // //   // the backend regardless of what the frontend hides, since the frontend
// // //   // check alone is never sufficient.
// // //   private assertNotSelf(
// // //     creator: CreatorContext,
// // //     targetUserId: string,
// // //     action: string,
// // //   ) {
// // //     if (creator.userId === targetUserId) {
// // //       throw new ForbiddenError(
// // //         `You cannot ${action} your own account from here`,
// // //       );
// // //     }
// // //   }

// // //   async createUser(creator: CreatorContext, data: CreateUserDTO) {
// // //     await this.assertRoleAssignable(creator.tenantId, data.role);
// // //     if (creator.role !== "tenant_super_admin") {
// // //       if (!canManageRole(creator.role, data.role)) {
// // //         throw new ForbiddenError(
// // //           creator.role === "location_admin"
// // //             ? "Location admins can only create cashiers"
// // //             : "You can only create users below your own level",
// // //         );
// // //       }
// // //       const notOwned = data.locationIds.filter(
// // //         (id) => !creator.locationIds.includes(id),
// // //       );
// // //       if (notOwned.length > 0) {
// // //         throw new ForbiddenError(
// // //           "You can only assign users to branches you manage yourself",
// // //         );
// // //       }
// // //     }

// // //     const existing = await userRepository.findByUsernameWithRole(data.username);
// // //     if (existing) {
// // //       throw new ConflictError(`Username "${data.username}" is already taken`);
// // //     }

// // //     const role = await roleRepository.findByName(data.role);
// // //     if (!role) {
// // //       throw new NotFoundError(`Role "${data.role}" not found`);
// // //     }

// // //     for (const locationId of data.locationIds) {
// // //       const location = await locationRepository.findByIdForTenant(
// // //         creator.tenantId,
// // //         locationId,
// // //       );
// // //       if (!location) {
// // //         throw new BadRequestError(
// // //           `Location ${locationId} not found for this tenant`,
// // //         );
// // //       }
// // //     }

// // //     const passwordHash = bcrypt.hashSync(data.password, 10);

// // //     const user = await userRepository.createForTenant(creator.tenantId, {
// // //       roleId: role.id,
// // //       name: data.name,
// // //       username: data.username,
// // //       passwordHash,
// // //       kioskLocked: data.kioskLocked ?? false, // NEW - default to false if not provided
// // //     } as any);

// // //     await UserLocation.bulkCreate(
// // //       data.locationIds.map((locationId) => ({ userId: user.id, locationId })),
// // //     );

// // //     return {
// // //       id: user.id,
// // //       name: user.name,
// // //       username: user.username,
// // //       role: role.name,
// // //       isActive: user.isActive,
// // //       locationIds: data.locationIds,
// // //     };
// // //   }

// // //   // NEW - the missing piece. Reuses getManageableUser for the same
// // //   // permission model createUser/deactivateUser already enforce: a
// // //   // location_admin can only touch cashiers on branches they themselves
// // //   // manage, and can't elevate anyone's role beyond cashier.
// // //   async updateUser(
// // //     creator: CreatorContext,
// // //     targetUserId: string,
// // //     data: UpdateUserDTO,
// // //   ) {
// // //     this.assertNotSelf(creator, targetUserId, "edit");

// // //     const user = await this.getManageableUser(creator, targetUserId);
// // //     const currentRole = (user as any).Role;

// // //     if (data.role) {
// // //       await this.assertRoleAssignable(creator.tenantId, data.role);
// // //     }
// // //     if (creator.role !== "tenant_super_admin") {
// // //       if (data.locationIds) {
// // //         const notOwned = data.locationIds.filter(
// // //           (id) => !creator.locationIds.includes(id),
// // //         );
// // //         if (notOwned.length > 0) {
// // //           throw new ForbiddenError(
// // //             "You can only assign users to branches you manage yourself",
// // //           );
// // //         }
// // //       }
// // //       if (data.role && !canManageRole(creator.role, data.role)) {
// // //         throw new ForbiddenError(
// // //           creator.role === "location_admin"
// // //             ? "Location admins can only manage cashiers"
// // //             : "You can only assign roles below your own level",
// // //         );
// // //       }
// // //     }

// // //     if (data.username && data.username !== user.username) {
// // //       const existing = await userRepository.findByUsernameWithRole(
// // //         data.username,
// // //       );
// // //       if (existing && existing.id !== targetUserId) {
// // //         throw new ConflictError(`Username "${data.username}" is already taken`);
// // //       }
// // //     }

// // //     const updates: Record<string, unknown> = {};
// // //     if (data.name) updates.name = data.name;
// // //     if (data.username) updates.username = data.username;
// // //     if (data.password)
// // //       updates.passwordHash = bcrypt.hashSync(data.password, 10);

// // //     let newRoleName = currentRole.name;
// // //     if (data.role) {
// // //       const newRole = await roleRepository.findByName(data.role);
// // //       if (!newRole) {
// // //         throw new NotFoundError(`Role "${data.role}" not found`);
// // //       }
// // //       updates.roleId = newRole.id;
// // //       newRoleName = newRole.name;
// // //     }

// // //     const updated = await userRepository.updateForTenant(
// // //       creator.tenantId,
// // //       targetUserId,
// // //       updates as any,
// // //     );

// // //     if (data.locationIds) {
// // //       for (const locationId of data.locationIds) {
// // //         const location = await locationRepository.findByIdForTenant(
// // //           creator.tenantId,
// // //           locationId,
// // //         );
// // //         if (!location) {
// // //           throw new BadRequestError(
// // //             `Location ${locationId} not found for this tenant`,
// // //           );
// // //         }
// // //       }
// // //       await UserLocation.destroy({ where: { userId: targetUserId } });
// // //       await UserLocation.bulkCreate(
// // //         data.locationIds.map((locationId) => ({
// // //           userId: targetUserId,
// // //           locationId,
// // //         })),
// // //       );
// // //     }

// // //     // Phase 1A - a changed password, role or branch list means the person's
// // //     // existing sessions (token baked with the OLD role/branches) must end.
// // //     if (
// // //       data.password ||
// // //       (data.role && data.role !== currentRole.name) ||
// // //       data.locationIds
// // //     ) {
// // //       await userSessionService.revokeAllSessions(targetUserId);
// // //     }

// // //     const [withLocations] = await this.attachLocations(creator.tenantId, [
// // //       {
// // //         id: updated!.id,
// // //         name: updated!.name,
// // //         username: updated!.username,
// // //         role: newRoleName,
// // //         isActive: updated!.isActive,
// // //       },
// // //     ]);

// // //     return withLocations;
// // //   }

// // //   async listUsers(creator: CreatorContext, options: ListUsersOptions = {}) {
// // //     if (creator.role === "tenant_super_admin") {
// // //       const page = options.page ?? 1;
// // //       const pageSize = options.pageSize ?? 20;

// // //       const { rows, count } = await userRepository.findAndCountForTenant(
// // //         creator.tenantId,
// // //         {
// // //           include: [{ model: Role }],
// // //           limit: pageSize,
// // //           offset: (page - 1) * pageSize,
// // //           order: [["createdAt", "DESC"]],
// // //         },
// // //       );

// // //       const baseUsers = rows.map((user) => ({
// // //         id: user.id,
// // //         name: user.name,
// // //         username: user.username,
// // //         role: (user as any).Role.name,
// // //         isActive: user.isActive,
// // //       }));

// // //       return {
// // //         users: await this.attachLocations(creator.tenantId, baseUsers),
// // //         pagination: {
// // //           page,
// // //           pageSize,
// // //           total: count,
// // //           totalPages: Math.ceil(count / pageSize),
// // //         },
// // //       };
// // //     }

// // //     const users = await userRepository.findAllForLocationsWithRole(
// // //       creator.tenantId,
// // //       creator.locationIds,
// // //     );

// // //     const baseUsers = users.map((user) => ({
// // //       id: user.id,
// // //       name: user.name,
// // //       username: user.username,
// // //       role: (user as any).Role.name,
// // //       isActive: user.isActive,
// // //     }));

// // //     return {
// // //       users: await this.attachLocations(creator.tenantId, baseUsers),
// // //       pagination: null,
// // //     };
// // //   }

// // //   async getUserById(creator: CreatorContext, targetUserId: string) {
// // //     const user = await this.getManageableUser(creator, targetUserId);
// // //     const role = (user as any).Role;

// // //     const [withLocations] = await this.attachLocations(creator.tenantId, [
// // //       {
// // //         id: user.id,
// // //         name: user.name,
// // //         username: user.username,
// // //         role: role.name,
// // //         isActive: user.isActive,
// // //       },
// // //     ]);

// // //     return {
// // //       ...withLocations,
// // //       createdAt: (user as any).createdAt,
// // //     };
// // //   }

// // //   async deactivateUser(creator: CreatorContext, targetUserId: string) {
// // //     this.assertNotSelf(creator, targetUserId, "deactivate");
// // //     const user = await this.getManageableUser(creator, targetUserId);
// // //     if (!user.isActive) {
// // //       throw new BadRequestError("User is already inactive");
// // //     }
// // //     const updated = await userRepository.updateForTenant(
// // //       creator.tenantId,
// // //       targetUserId,
// // //       {
// // //         isActive: false,
// // //       } as any,
// // //     );
// // //     // Phase 1A - end the person's sessions right now, not in 8 hours.
// // //     await userSessionService.revokeAllSessions(targetUserId);
// // //     return {
// // //       id: updated.id,
// // //       name: updated.name,
// // //       username: updated.username,
// // //       isActive: updated.isActive,
// // //     };
// // //   }

// // //   async reactivateUser(creator: CreatorContext, targetUserId: string) {
// // //     this.assertNotSelf(creator, targetUserId, "reactivate");
// // //     const user = await this.getManageableUser(creator, targetUserId);
// // //     if (user.isActive) {
// // //       throw new BadRequestError("User is already active");
// // //     }
// // //     const updated = await userRepository.updateForTenant(
// // //       creator.tenantId,
// // //       targetUserId,
// // //       {
// // //         isActive: true,
// // //       } as any,
// // //     );
// // //     userSessionService.forgetUser(targetUserId);
// // //     return {
// // //       id: updated.id,
// // //       name: updated.name,
// // //       username: updated.username,
// // //       isActive: updated.isActive,
// // //     };
// // //   }

// // //   async deleteUser(creator: CreatorContext, targetUserId: string) {
// // //     this.assertNotSelf(creator, targetUserId, "delete");
// // //     if (creator.role !== "tenant_super_admin") {
// // //       throw new ForbiddenError(
// // //         "Only a tenant super admin can remove a staff member",
// // //       );
// // //     }
// // //     const user = await userRepository.findByIdForTenant(
// // //       creator.tenantId,
// // //       targetUserId,
// // //     );
// // //     if (!user) {
// // //       throw new NotFoundError("User not found");
// // //     }
// // //     await userRepository.deleteForTenant(creator.tenantId, targetUserId);
// // //     userSessionService.forgetUser(targetUserId);
// // //     await userPermissionRepository.deleteForUser(targetUserId);
// // //   }

// // //   // Phase 1C - the four original roles are always assignable (as before). A
// // //   // newer role (Controller...) must be switched on AND be allowed for this
// // //   // kind of company, so nobody can create one before it is meant to exist.
// // //   private async assertRoleAssignable(tenantId: string, roleKey: string) {
// // //     if (roleKey === "location_admin" || roleKey === "cashier") return;
// // //     if (!getRoleDefinition(roleKey) || !isRoleEnabled(roleKey)) {
// // //       throw new BadRequestError("This role is not available yet");
// // //     }
// // //     const tenant = await Tenant.findByPk(tenantId);
// // //     if (!tenant || !isRoleAvailableForTenant(roleKey, tenant.isInternal)) {
// // //       throw new BadRequestError("This role is not available for your company");
// // //     }
// // //   }

// // //   // Phase 1C - lets a manager end a lockout (too many wrong passwords)
// // //   // instead of waiting for it to run out. Same rules as editing the person:
// // //   // only people below you, only in your own branches, never yourself.
// // //   async unlockUser(creator: CreatorContext, targetUserId: string) {
// // //     this.assertNotSelf(creator, targetUserId, "unlock");
// // //     await this.getManageableUser(creator, targetUserId);
// // //     await User.update(
// // //       { failedLoginCount: 0, lockedUntil: null },
// // //       { where: { id: targetUserId, tenantId: creator.tenantId } },
// // //     );
// // //     return { id: targetUserId, unlocked: true };
// // //   }

// // //   private async getManageableUser(
// // //     creator: CreatorContext,
// // //     targetUserId: string,
// // //   ) {
// // //     const user = await userRepository.findByIdForTenant(
// // //       creator.tenantId,
// // //       targetUserId,
// // //       {
// // //         include: [{ model: Role }],
// // //       },
// // //     );
// // //     if (!user) {
// // //       throw new NotFoundError("User not found");
// // //     }

// // //     if (creator.role !== "tenant_super_admin") {
// // //       const role = (user as any).Role;
// // //       if (!canManageRole(creator.role, role.name)) {
// // //         throw new ForbiddenError(
// // //           creator.role === "location_admin"
// // //             ? "Location admins can only manage cashiers"
// // //             : "You can only manage users below your own level",
// // //         );
// // //       }
// // //       const targetLocationIds =
// // //         await userRepository.getLocationIds(targetUserId);
// // //       const managesThisUser = targetLocationIds.some((id) =>
// // //         creator.locationIds.includes(id),
// // //       );
// // //       if (!managesThisUser) {
// // //         throw new ForbiddenError(
// // //           "You can only manage users assigned to your own branches",
// // //         );
// // //       }
// // //     }

// // //     return user;
// // //   }
// // // }

// // // export default new UserService();

// // import {
// //   canManageRole,
// //   isRoleAvailableForTenant,
// //   isRoleEnabled,
// //   getRoleDefinition,
// // } from "../constants/roles.registry";
// // import userPermissionRepository from "../repositories/userPermission.repository";
// // import Tenant from "../db/models/tenant";
// // import User from "../db/models/user";
// // import bcrypt from "bcryptjs";
// // import { userRepository } from "../repositories/user.repository";
// // import roleRepository from "../repositories/role.repository";
// // import { LocationRepository } from "../repositories/location.repository";
// // import { CreateUserDTO, UpdateUserDTO } from "../dto/user.dto";
// // import {
// //   BadRequestError,
// //   NotFoundError,
// //   ConflictError,
// //   ForbiddenError,
// // } from "../utils/errors/app.error";
// // import UserLocation from "../db/models/userLocation";
// // import Role from "../db/models/role";
// // import userSessionService from "./userSession.service";
// // import { usernamesAreTenantScoped } from "../utils/usernameScope";
// // import {
// //   normalizeStaffUsername,
// //   staffUsernameProblem,
// //   loginIdFor,
// //   usernameIdeas,
// // } from "../utils/usernameRules";
// // import auditLogService from "./auditLog.service";

// // const locationRepository = new LocationRepository();

// // interface CreatorContext {
// //   tenantId: string;
// //   userId: string; // NEW - needed to detect "acting on your own account"
// //   role: string;
// //   locationIds: string[];
// // }

// // interface ListUsersOptions {
// //   page?: number;
// //   pageSize?: number;
// // }

// // class UserService {
// //   private async attachLocations<T extends { id: string }>(
// //     tenantId: string,
// //     users: T[],
// //   ): Promise<(T & { locations: { id: string; name: string }[] })[]> {
// //     const userIds = users.map((u) => u.id);
// //     const locationIdsByUser =
// //       await userRepository.getLocationIdsForUsers(userIds);
// //     const allLocationIds = [
// //       ...new Set(Object.values(locationIdsByUser).flat()),
// //     ];

// //     const locations = allLocationIds.length
// //       ? await locationRepository.findAllForTenant(tenantId, {
// //           where: { id: allLocationIds },
// //         } as any)
// //       : [];

// //     const locationById = new Map(
// //       locations.map((l: any) => [l.id, { id: l.id, name: l.name }]),
// //     );

// //     return users.map((u) => ({
// //       ...u,
// //       locations: (locationIdsByUser[u.id] ?? [])
// //         .map((id) => locationById.get(id))
// //         .filter(Boolean) as { id: string; name: string }[],
// //     }));
// //   }

// //   // NEW - the rules for a username someone is about to be given. Default
// //   // ("global") mode: untouched, exactly as before. Per-company mode: trimmed,
// //   // lower-case, simple characters, no "@" (that is the Login ID separator).
// //   private prepareStaffUsername(raw: string): string {
// //     if (!usernamesAreTenantScoped()) return raw;
// //     const username = normalizeStaffUsername(raw);
// //     const problem = staffUsernameProblem(username);
// //     if (problem) throw new BadRequestError(problem);
// //     return username;
// //   }

// //   // NEW - "is this username free in my company?" for the staff form.
// //   async checkUsernameAvailable(creator: CreatorContext, raw: string) {
// //     const username = usernamesAreTenantScoped()
// //       ? normalizeStaffUsername(raw)
// //       : String(raw ?? "").trim();
// //     const tenantRow = await Tenant.findByPk(creator.tenantId, {
// //       attributes: ["slug"],
// //     });
// //     const companyCode = tenantRow?.slug ?? null;
// //     if (username.length < 3) {
// //       return {
// //         available: false,
// //         username,
// //         reason: "Username must be at least 3 characters",
// //       };
// //     }
// //     if (usernamesAreTenantScoped()) {
// //       const problem = staffUsernameProblem(username);
// //       if (problem) return { available: false, username, reason: problem };
// //     }
// //     if (await userRepository.usernameTaken(username, creator.tenantId)) {
// //       return {
// //         available: false,
// //         username,
// //         reason: usernamesAreTenantScoped()
// //           ? "Already used in your company"
// //           : "Already taken",
// //       };
// //     }
// //     return {
// //       available: true,
// //       username,
// //       loginId: loginIdFor(username, companyCode),
// //     };
// //   }

// //   // NEW - a few free usernames made from the person's name, each with the
// //   // Login ID they would sign in with ("Ravi Kumar" -> ravi, ravi.kumar, ...).
// //   async suggestUsernames(creator: CreatorContext, fullName: string) {
// //     const tenantRow = await Tenant.findByPk(creator.tenantId, {
// //       attributes: ["slug"],
// //     });
// //     const companyCode = tenantRow?.slug ?? null;
// //     const ideas = usernameIdeas(fullName);
// //     const free: string[] = [];
// //     const wanted = 4;
// //     for (const idea of ideas) {
// //       if (free.length >= wanted) break;
// //       if (!(await userRepository.usernameTaken(idea, creator.tenantId))) {
// //         free.push(idea);
// //       }
// //     }
// //     // Everything obvious is taken ("ravi" already exists): number the best one.
// //     for (let n = 2; ideas[0] && free.length < wanted && n < 50; n++) {
// //       const numbered = `${ideas[0]}${n}`;
// //       if (
// //         numbered.length <= 50 &&
// //         !free.includes(numbered) &&
// //         !(await userRepository.usernameTaken(numbered, creator.tenantId))
// //       ) {
// //         free.push(numbered);
// //       }
// //     }
// //     return {
// //       companyCode,
// //       suggestions: free.map((username) => ({
// //         username,
// //         loginId: loginIdFor(username, companyCode),
// //       })),
// //     };
// //   }

// //   // Shared guard - a manager can never deactivate/reactivate/delete/edit
// //   // their own account through the staff-management screen. This runs on
// //   // the backend regardless of what the frontend hides, since the frontend
// //   // check alone is never sufficient.
// //   private assertNotSelf(
// //     creator: CreatorContext,
// //     targetUserId: string,
// //     action: string,
// //   ) {
// //     if (creator.userId === targetUserId) {
// //       throw new ForbiddenError(
// //         `You cannot ${action} your own account from here`,
// //       );
// //     }
// //   }

// //   async createUser(creator: CreatorContext, data: CreateUserDTO) {
// //     await this.assertRoleAssignable(creator.tenantId, data.role);
// //     if (creator.role !== "tenant_super_admin") {
// //       if (!canManageRole(creator.role, data.role)) {
// //         throw new ForbiddenError(
// //           creator.role === "location_admin"
// //             ? "Location admins can only create cashiers"
// //             : "You can only create users below your own level",
// //         );
// //       }
// //       const notOwned = data.locationIds.filter(
// //         (id) => !creator.locationIds.includes(id),
// //       );
// //       if (notOwned.length > 0) {
// //         throw new ForbiddenError(
// //           "You can only assign users to branches you manage yourself",
// //         );
// //       }
// //     }

// //     // CHANGED - same rule as before ("global" by default); only becomes
// //     // per-company when USERNAME_SCOPE=tenant. In that mode a NEW username is
// //     // also tidied (lower-case) and must be simple (letters, numbers, . - _).
// //     const username = this.prepareStaffUsername(data.username);
// //     if (await userRepository.usernameTaken(username, creator.tenantId)) {
// //       throw new ConflictError(`Username "${username}" is already taken`);
// //     }

// //     const role = await roleRepository.findByName(data.role);
// //     if (!role) {
// //       throw new NotFoundError(`Role "${data.role}" not found`);
// //     }

// //     for (const locationId of data.locationIds) {
// //       const location = await locationRepository.findByIdForTenant(
// //         creator.tenantId,
// //         locationId,
// //       );
// //       if (!location) {
// //         throw new BadRequestError(
// //           `Location ${locationId} not found for this tenant`,
// //         );
// //       }
// //     }

// //     const passwordHash = bcrypt.hashSync(data.password, 10);

// //     const user = await userRepository.createForTenant(creator.tenantId, {
// //       roleId: role.id,
// //       name: data.name,
// //       username,
// //       passwordHash,
// //       kioskLocked: data.kioskLocked ?? false, // NEW - default to false if not provided
// //     } as any);

// //     await UserLocation.bulkCreate(
// //       data.locationIds.map((locationId) => ({ userId: user.id, locationId })),
// //     );

// //     await this.audit(
// //       creator,
// //       "create",
// //       { id: user.id, name: user.name },
// //       `Created ${getRoleDefinition(role.name)?.label ?? role.name} account "${user.name}"`,
// //       {
// //         username: user.username,
// //         role: role.name,
// //         locationIds: data.locationIds,
// //       },
// //     );

// //     // NEW - what this person types at sign-in, e.g. "ravi@gameon".
// //     const tenantRow = await Tenant.findByPk(creator.tenantId, {
// //       attributes: ["slug"],
// //     });
// //     return {
// //       id: user.id,
// //       name: user.name,
// //       username: user.username,
// //       loginId: loginIdFor(user.username, tenantRow?.slug),
// //       role: role.name,
// //       isActive: user.isActive,
// //       locationIds: data.locationIds,
// //     };
// //   }

// //   // NEW - the missing piece. Reuses getManageableUser for the same
// //   // permission model createUser/deactivateUser already enforce: a
// //   // location_admin can only touch cashiers on branches they themselves
// //   // manage, and can't elevate anyone's role beyond cashier.
// //   async updateUser(
// //     creator: CreatorContext,
// //     targetUserId: string,
// //     data: UpdateUserDTO,
// //   ) {
// //     this.assertNotSelf(creator, targetUserId, "edit");

// //     const user = await this.getManageableUser(creator, targetUserId);
// //     const currentRole = (user as any).Role;

// //     if (data.role) {
// //       await this.assertRoleAssignable(creator.tenantId, data.role);
// //     }
// //     if (creator.role !== "tenant_super_admin") {
// //       if (data.locationIds) {
// //         const notOwned = data.locationIds.filter(
// //           (id) => !creator.locationIds.includes(id),
// //         );
// //         if (notOwned.length > 0) {
// //           throw new ForbiddenError(
// //             "You can only assign users to branches you manage yourself",
// //           );
// //         }
// //       }
// //       if (data.role && !canManageRole(creator.role, data.role)) {
// //         throw new ForbiddenError(
// //           creator.role === "location_admin"
// //             ? "Location admins can only manage cashiers"
// //             : "You can only assign roles below your own level",
// //         );
// //       }
// //     }

// //     // A changed username goes through the same rules as a new one; an
// //     // unchanged one (the edit form sends it back as-is) is never re-checked,
// //     // so old usernames keep working.
// //     let changedUsername: string | undefined;
// //     if (data.username && data.username !== user.username) {
// //       changedUsername = this.prepareStaffUsername(data.username);
// //       if (
// //         await userRepository.usernameTaken(
// //           changedUsername,
// //           user.tenantId,
// //           targetUserId,
// //         )
// //       ) {
// //         throw new ConflictError(
// //           `Username "${changedUsername}" is already taken`,
// //         );
// //       }
// //     }

// //     const updates: Record<string, unknown> = {};
// //     if (data.name) updates.name = data.name;
// //     if (data.username) updates.username = changedUsername ?? data.username;
// //     if (data.password)
// //       updates.passwordHash = bcrypt.hashSync(data.password, 10);

// //     let newRoleName = currentRole.name;
// //     if (data.role) {
// //       const newRole = await roleRepository.findByName(data.role);
// //       if (!newRole) {
// //         throw new NotFoundError(`Role "${data.role}" not found`);
// //       }
// //       updates.roleId = newRole.id;
// //       newRoleName = newRole.name;
// //     }

// //     const updated = await userRepository.updateForTenant(
// //       creator.tenantId,
// //       targetUserId,
// //       updates as any,
// //     );

// //     if (data.locationIds) {
// //       for (const locationId of data.locationIds) {
// //         const location = await locationRepository.findByIdForTenant(
// //           creator.tenantId,
// //           locationId,
// //         );
// //         if (!location) {
// //           throw new BadRequestError(
// //             `Location ${locationId} not found for this tenant`,
// //           );
// //         }
// //       }
// //       await UserLocation.destroy({ where: { userId: targetUserId } });
// //       await UserLocation.bulkCreate(
// //         data.locationIds.map((locationId) => ({
// //           userId: targetUserId,
// //           locationId,
// //         })),
// //       );
// //     }

// //     // Phase 1A - a changed password, role or branch list means the person's
// //     // existing sessions (token baked with the OLD role/branches) must end.
// //     if (
// //       data.password ||
// //       (data.role && data.role !== currentRole.name) ||
// //       data.locationIds
// //     ) {
// //       await userSessionService.revokeAllSessions(targetUserId);
// //     }

// //     const roleChanged = !!data.role && data.role !== currentRole.name;
// //     await this.audit(
// //       creator,
// //       "update",
// //       { id: targetUserId, name: updated!.name },
// //       roleChanged
// //         ? `Changed role of "${updated!.name}" from ${currentRole.name} to ${newRoleName}`
// //         : `Updated account "${updated!.name}"`,
// //       {
// //         fields: Object.keys(updates).map((k) =>
// //           k === "passwordHash" ? "password" : k === "roleId" ? "role" : k,
// //         ),
// //         locationsChanged: !!data.locationIds,
// //         fromRole: currentRole.name,
// //         toRole: newRoleName,
// //       },
// //     );

// //     const [withLocations] = await this.attachLocations(creator.tenantId, [
// //       {
// //         id: updated!.id,
// //         name: updated!.name,
// //         username: updated!.username,
// //         role: newRoleName,
// //         isActive: updated!.isActive,
// //       },
// //     ]);

// //     return withLocations;
// //   }

// //   async listUsers(creator: CreatorContext, options: ListUsersOptions = {}) {
// //     if (creator.role === "tenant_super_admin") {
// //       const page = options.page ?? 1;
// //       const pageSize = options.pageSize ?? 20;

// //       const { rows, count } = await userRepository.findAndCountForTenant(
// //         creator.tenantId,
// //         {
// //           include: [{ model: Role }],
// //           limit: pageSize,
// //           offset: (page - 1) * pageSize,
// //           order: [["createdAt", "DESC"]],
// //         },
// //       );

// //       const baseUsers = rows.map((user) => ({
// //         id: user.id,
// //         name: user.name,
// //         username: user.username,
// //         role: (user as any).Role.name,
// //         isActive: user.isActive,
// //       }));

// //       return {
// //         users: await this.attachLocations(creator.tenantId, baseUsers),
// //         pagination: {
// //           page,
// //           pageSize,
// //           total: count,
// //           totalPages: Math.ceil(count / pageSize),
// //         },
// //       };
// //     }

// //     const users = await userRepository.findAllForLocationsWithRole(
// //       creator.tenantId,
// //       creator.locationIds,
// //     );

// //     const baseUsers = users.map((user) => ({
// //       id: user.id,
// //       name: user.name,
// //       username: user.username,
// //       role: (user as any).Role.name,
// //       isActive: user.isActive,
// //     }));

// //     return {
// //       users: await this.attachLocations(creator.tenantId, baseUsers),
// //       pagination: null,
// //     };
// //   }

// //   async getUserById(creator: CreatorContext, targetUserId: string) {
// //     const user = await this.getManageableUser(creator, targetUserId);
// //     const role = (user as any).Role;

// //     const [withLocations] = await this.attachLocations(creator.tenantId, [
// //       {
// //         id: user.id,
// //         name: user.name,
// //         username: user.username,
// //         role: role.name,
// //         isActive: user.isActive,
// //       },
// //     ]);

// //     return {
// //       ...withLocations,
// //       createdAt: (user as any).createdAt,
// //     };
// //   }

// //   async deactivateUser(creator: CreatorContext, targetUserId: string) {
// //     this.assertNotSelf(creator, targetUserId, "deactivate");
// //     const user = await this.getManageableUser(creator, targetUserId);
// //     if (!user.isActive) {
// //       throw new BadRequestError("User is already inactive");
// //     }
// //     const updated = await userRepository.updateForTenant(
// //       creator.tenantId,
// //       targetUserId,
// //       {
// //         isActive: false,
// //       } as any,
// //     );
// //     // Phase 1A - end the person's sessions right now, not in 8 hours.
// //     await userSessionService.revokeAllSessions(targetUserId);
// //     await this.audit(
// //       creator,
// //       "update",
// //       { id: targetUserId, name: updated.name },
// //       `Deactivated account "${updated.name}"`,
// //       { change: "deactivated" },
// //     );
// //     return {
// //       id: updated.id,
// //       name: updated.name,
// //       username: updated.username,
// //       isActive: updated.isActive,
// //     };
// //   }

// //   async reactivateUser(creator: CreatorContext, targetUserId: string) {
// //     this.assertNotSelf(creator, targetUserId, "reactivate");
// //     const user = await this.getManageableUser(creator, targetUserId);
// //     if (user.isActive) {
// //       throw new BadRequestError("User is already active");
// //     }
// //     const updated = await userRepository.updateForTenant(
// //       creator.tenantId,
// //       targetUserId,
// //       {
// //         isActive: true,
// //       } as any,
// //     );
// //     userSessionService.forgetUser(targetUserId);
// //     await this.audit(
// //       creator,
// //       "update",
// //       { id: targetUserId, name: updated.name },
// //       `Reactivated account "${updated.name}"`,
// //       { change: "reactivated" },
// //     );
// //     return {
// //       id: updated.id,
// //       name: updated.name,
// //       username: updated.username,
// //       isActive: updated.isActive,
// //     };
// //   }

// //   async deleteUser(creator: CreatorContext, targetUserId: string) {
// //     this.assertNotSelf(creator, targetUserId, "delete");
// //     if (creator.role !== "tenant_super_admin") {
// //       throw new ForbiddenError(
// //         "Only a tenant super admin can remove a staff member",
// //       );
// //     }
// //     const user = await userRepository.findByIdForTenant(
// //       creator.tenantId,
// //       targetUserId,
// //     );
// //     if (!user) {
// //       throw new NotFoundError("User not found");
// //     }
// //     try {
// //       await userRepository.deleteForTenant(creator.tenantId, targetUserId);
// //     } catch (err: any) {
// //       if (err?.name === "SequelizeForeignKeyConstraintError") {
// //         throw new BadRequestError(
// //           "This person has sign-in or activity history and cannot be deleted. Deactivate the account instead.",
// //         );
// //       }
// //       throw err;
// //     }
// //     userSessionService.forgetUser(targetUserId);
// //     await userPermissionRepository.deleteForUser(targetUserId);
// //     await this.audit(
// //       creator,
// //       "delete",
// //       { id: targetUserId, name: (user as any).name },
// //       `Removed account "${(user as any).name}"`,
// //       { username: (user as any).username },
// //     );
// //   }

// //   // Phase 1C - the four original roles are always assignable (as before). A
// //   // newer role (Controller...) must be switched on AND be allowed for this
// //   // kind of company, so nobody can create one before it is meant to exist.
// //   // Best-effort trail of who changed which account. Never throws.
// //   private async audit(
// //     creator: CreatorContext,
// //     action: "create" | "update" | "delete",
// //     target: { id: string; name?: string | null },
// //     summary: string,
// //     meta?: Record<string, unknown>,
// //   ) {
// //     await auditLogService.log({
// //       tenantId: creator.tenantId,
// //       actorId: creator.userId,
// //       actorRole: creator.role,
// //       action,
// //       entityType: "user",
// //       entityId: target.id,
// //       summary,
// //       meta: { targetName: target.name ?? null, ...(meta ?? {}) },
// //     });
// //   }

// //   private async assertRoleAssignable(tenantId: string, roleKey: string) {
// //     if (roleKey === "location_admin" || roleKey === "cashier") return;
// //     if (!getRoleDefinition(roleKey) || !isRoleEnabled(roleKey)) {
// //       throw new BadRequestError("This role is not available yet");
// //     }
// //     const tenant = await Tenant.findByPk(tenantId);
// //     if (!tenant || !isRoleAvailableForTenant(roleKey, tenant.isInternal)) {
// //       throw new BadRequestError("This role is not available for your company");
// //     }
// //   }

// //   // Phase 1C - lets a manager end a lockout (too many wrong passwords)
// //   // instead of waiting for it to run out. Same rules as editing the person:
// //   // only people below you, only in your own branches, never yourself.
// //   async unlockUser(creator: CreatorContext, targetUserId: string) {
// //     this.assertNotSelf(creator, targetUserId, "unlock");
// //     const target = await this.getManageableUser(creator, targetUserId);
// //     await User.update(
// //       { failedLoginCount: 0, lockedUntil: null },
// //       { where: { id: targetUserId, tenantId: creator.tenantId } },
// //     );
// //     await this.audit(
// //       creator,
// //       "update",
// //       { id: targetUserId, name: (target as any).name },
// //       `Unlocked account "${(target as any).name}"`,
// //       { change: "unlocked" },
// //     );
// //     return { id: targetUserId, unlocked: true };
// //   }

// //   private async getManageableUser(
// //     creator: CreatorContext,
// //     targetUserId: string,
// //   ) {
// //     const user = await userRepository.findByIdForTenant(
// //       creator.tenantId,
// //       targetUserId,
// //       {
// //         include: [{ model: Role }],
// //       },
// //     );
// //     if (!user) {
// //       throw new NotFoundError("User not found");
// //     }

// //     if (creator.role !== "tenant_super_admin") {
// //       const role = (user as any).Role;
// //       if (!canManageRole(creator.role, role.name)) {
// //         throw new ForbiddenError(
// //           creator.role === "location_admin"
// //             ? "Location admins can only manage cashiers"
// //             : "You can only manage users below your own level",
// //         );
// //       }
// //       const targetLocationIds =
// //         await userRepository.getLocationIds(targetUserId);
// //       const managesThisUser = targetLocationIds.some((id) =>
// //         creator.locationIds.includes(id),
// //       );
// //       if (!managesThisUser) {
// //         throw new ForbiddenError(
// //           "You can only manage users assigned to your own branches",
// //         );
// //       }
// //     }

// //     return user;
// //   }
// // }

// // export default new UserService();

// // // // // import bcrypt from "bcryptjs";
// // // // // import { userRepository } from "../repositories/user.repository";
// // // // // import roleRepository from "../repositories/role.repository";
// // // // // import { LocationRepository } from "../repositories/location.repository";
// // // // // import { CreateUserDTO, UpdateUserDTO } from "../dto/user.dto";
// // // // // import {
// // // // //   BadRequestError,
// // // // //   NotFoundError,
// // // // //   ConflictError,
// // // // //   ForbiddenError,
// // // // // } from "../utils/errors/app.error";
// // // // // import UserLocation from "../db/models/userLocation";
// // // // // import Role from "../db/models/role";

// // // // // const locationRepository = new LocationRepository();

// // // // // interface CreatorContext {
// // // // //   tenantId: string;
// // // // //   userId: string; // NEW - needed to detect "acting on your own account"
// // // // //   role: string;
// // // // //   locationIds: string[];
// // // // // }

// // // // // interface ListUsersOptions {
// // // // //   page?: number;
// // // // //   pageSize?: number;
// // // // // }

// // // // // class UserService {
// // // // //   private async attachLocations<T extends { id: string }>(
// // // // //     tenantId: string,
// // // // //     users: T[],
// // // // //   ): Promise<(T & { locations: { id: string; name: string }[] })[]> {
// // // // //     const userIds = users.map((u) => u.id);
// // // // //     const locationIdsByUser =
// // // // //       await userRepository.getLocationIdsForUsers(userIds);
// // // // //     const allLocationIds = [
// // // // //       ...new Set(Object.values(locationIdsByUser).flat()),
// // // // //     ];

// // // // //     const locations = allLocationIds.length
// // // // //       ? await locationRepository.findAllForTenant(tenantId, {
// // // // //           where: { id: allLocationIds },
// // // // //         } as any)
// // // // //       : [];

// // // // //     const locationById = new Map(
// // // // //       locations.map((l: any) => [l.id, { id: l.id, name: l.name }]),
// // // // //     );

// // // // //     return users.map((u) => ({
// // // // //       ...u,
// // // // //       locations: (locationIdsByUser[u.id] ?? [])
// // // // //         .map((id) => locationById.get(id))
// // // // //         .filter(Boolean) as { id: string; name: string }[],
// // // // //     }));
// // // // //   }

// // // // //   // Shared guard - a manager can never deactivate/reactivate/delete/edit
// // // // //   // their own account through the staff-management screen. This runs on
// // // // //   // the backend regardless of what the frontend hides, since the frontend
// // // // //   // check alone is never sufficient.
// // // // //   private assertNotSelf(
// // // // //     creator: CreatorContext,
// // // // //     targetUserId: string,
// // // // //     action: string,
// // // // //   ) {
// // // // //     if (creator.userId === targetUserId) {
// // // // //       throw new ForbiddenError(
// // // // //         `You cannot ${action} your own account from here`,
// // // // //       );
// // // // //     }
// // // // //   }

// // // // //   async createUser(creator: CreatorContext, data: CreateUserDTO) {
// // // // //     if (creator.role === "location_admin") {
// // // // //       if (data.role !== "cashier") {
// // // // //         throw new ForbiddenError("Location admins can only create cashiers");
// // // // //       }
// // // // //       const notOwned = data.locationIds.filter(
// // // // //         (id) => !creator.locationIds.includes(id),
// // // // //       );
// // // // //       if (notOwned.length > 0) {
// // // // //         throw new ForbiddenError(
// // // // //           "You can only assign users to branches you manage yourself",
// // // // //         );
// // // // //       }
// // // // //     }

// // // // //     const existing = await userRepository.findByUsernameWithRole(data.username);
// // // // //     if (existing) {
// // // // //       throw new ConflictError(`Username "${data.username}" is already taken`);
// // // // //     }

// // // // //     const role = await roleRepository.findByName(data.role);
// // // // //     if (!role) {
// // // // //       throw new NotFoundError(`Role "${data.role}" not found`);
// // // // //     }

// // // // //     for (const locationId of data.locationIds) {
// // // // //       const location = await locationRepository.findByIdForTenant(
// // // // //         creator.tenantId,
// // // // //         locationId,
// // // // //       );
// // // // //       if (!location) {
// // // // //         throw new BadRequestError(
// // // // //           `Location ${locationId} not found for this tenant`,
// // // // //         );
// // // // //       }
// // // // //     }

// // // // //     const passwordHash = bcrypt.hashSync(data.password, 10);

// // // // //     const user = await userRepository.createForTenant(creator.tenantId, {
// // // // //       roleId: role.id,
// // // // //       name: data.name,
// // // // //       username: data.username,
// // // // //       passwordHash,
// // // // //       kioskLocked: data.kioskLocked ?? false, // NEW - default to false if not provided
// // // // //     } as any);

// // // // //     await UserLocation.bulkCreate(
// // // // //       data.locationIds.map((locationId) => ({ userId: user.id, locationId })),
// // // // //     );

// // // // //     return {
// // // // //       id: user.id,
// // // // //       name: user.name,
// // // // //       username: user.username,
// // // // //       role: role.name,
// // // // //       isActive: user.isActive,
// // // // //       locationIds: data.locationIds,
// // // // //     };
// // // // //   }

// // // // //   // NEW - the missing piece. Reuses getManageableUser for the same
// // // // //   // permission model createUser/deactivateUser already enforce: a
// // // // //   // location_admin can only touch cashiers on branches they themselves
// // // // //   // manage, and can't elevate anyone's role beyond cashier.
// // // // //   async updateUser(
// // // // //     creator: CreatorContext,
// // // // //     targetUserId: string,
// // // // //     data: UpdateUserDTO,
// // // // //   ) {
// // // // //     this.assertNotSelf(creator, targetUserId, "edit");

// // // // //     const user = await this.getManageableUser(creator, targetUserId);
// // // // //     const currentRole = (user as any).Role;

// // // // //     if (creator.role === "location_admin") {
// // // // //       if (data.locationIds) {
// // // // //         const notOwned = data.locationIds.filter(
// // // // //           (id) => !creator.locationIds.includes(id),
// // // // //         );
// // // // //         if (notOwned.length > 0) {
// // // // //           throw new ForbiddenError(
// // // // //             "You can only assign users to branches you manage yourself",
// // // // //           );
// // // // //         }
// // // // //       }
// // // // //       if (data.role && data.role !== "cashier") {
// // // // //         throw new ForbiddenError("Location admins can only manage cashiers");
// // // // //       }
// // // // //     }

// // // // //     if (data.username && data.username !== user.username) {
// // // // //       const existing = await userRepository.findByUsernameWithRole(
// // // // //         data.username,
// // // // //       );
// // // // //       if (existing && existing.id !== targetUserId) {
// // // // //         throw new ConflictError(`Username "${data.username}" is already taken`);
// // // // //       }
// // // // //     }

// // // // //     const updates: Record<string, unknown> = {};
// // // // //     if (data.name) updates.name = data.name;
// // // // //     if (data.username) updates.username = data.username;
// // // // //     if (data.password)
// // // // //       updates.passwordHash = bcrypt.hashSync(data.password, 10);

// // // // //     let newRoleName = currentRole.name;
// // // // //     if (data.role) {
// // // // //       const newRole = await roleRepository.findByName(data.role);
// // // // //       if (!newRole) {
// // // // //         throw new NotFoundError(`Role "${data.role}" not found`);
// // // // //       }
// // // // //       updates.roleId = newRole.id;
// // // // //       newRoleName = newRole.name;
// // // // //     }

// // // // //     const updated = await userRepository.updateForTenant(
// // // // //       creator.tenantId,
// // // // //       targetUserId,
// // // // //       updates as any,
// // // // //     );

// // // // //     if (data.locationIds) {
// // // // //       for (const locationId of data.locationIds) {
// // // // //         const location = await locationRepository.findByIdForTenant(
// // // // //           creator.tenantId,
// // // // //           locationId,
// // // // //         );
// // // // //         if (!location) {
// // // // //           throw new BadRequestError(
// // // // //             `Location ${locationId} not found for this tenant`,
// // // // //           );
// // // // //         }
// // // // //       }
// // // // //       await UserLocation.destroy({ where: { userId: targetUserId } });
// // // // //       await UserLocation.bulkCreate(
// // // // //         data.locationIds.map((locationId) => ({
// // // // //           userId: targetUserId,
// // // // //           locationId,
// // // // //         })),
// // // // //       );
// // // // //     }

// // // // //     const [withLocations] = await this.attachLocations(creator.tenantId, [
// // // // //       {
// // // // //         id: updated!.id,
// // // // //         name: updated!.name,
// // // // //         username: updated!.username,
// // // // //         role: newRoleName,
// // // // //         isActive: updated!.isActive,
// // // // //       },
// // // // //     ]);

// // // // //     return withLocations;
// // // // //   }

// // // // //   async listUsers(creator: CreatorContext, options: ListUsersOptions = {}) {
// // // // //     if (creator.role === "tenant_super_admin") {
// // // // //       const page = options.page ?? 1;
// // // // //       const pageSize = options.pageSize ?? 20;

// // // // //       const { rows, count } = await userRepository.findAndCountForTenant(
// // // // //         creator.tenantId,
// // // // //         {
// // // // //           include: [{ model: Role }],
// // // // //           limit: pageSize,
// // // // //           offset: (page - 1) * pageSize,
// // // // //           order: [["createdAt", "DESC"]],
// // // // //         },
// // // // //       );

// // // // //       const baseUsers = rows.map((user) => ({
// // // // //         id: user.id,
// // // // //         name: user.name,
// // // // //         username: user.username,
// // // // //         role: (user as any).Role.name,
// // // // //         isActive: user.isActive,
// // // // //       }));

// // // // //       return {
// // // // //         users: await this.attachLocations(creator.tenantId, baseUsers),
// // // // //         pagination: {
// // // // //           page,
// // // // //           pageSize,
// // // // //           total: count,
// // // // //           totalPages: Math.ceil(count / pageSize),
// // // // //         },
// // // // //       };
// // // // //     }

// // // // //     const users = await userRepository.findAllForLocationsWithRole(
// // // // //       creator.tenantId,
// // // // //       creator.locationIds,
// // // // //     );

// // // // //     const baseUsers = users.map((user) => ({
// // // // //       id: user.id,
// // // // //       name: user.name,
// // // // //       username: user.username,
// // // // //       role: (user as any).Role.name,
// // // // //       isActive: user.isActive,
// // // // //     }));

// // // // //     return {
// // // // //       users: await this.attachLocations(creator.tenantId, baseUsers),
// // // // //       pagination: null,
// // // // //     };
// // // // //   }

// // // // //   async getUserById(creator: CreatorContext, targetUserId: string) {
// // // // //     const user = await this.getManageableUser(creator, targetUserId);
// // // // //     const role = (user as any).Role;

// // // // //     const [withLocations] = await this.attachLocations(creator.tenantId, [
// // // // //       {
// // // // //         id: user.id,
// // // // //         name: user.name,
// // // // //         username: user.username,
// // // // //         role: role.name,
// // // // //         isActive: user.isActive,
// // // // //       },
// // // // //     ]);

// // // // //     return {
// // // // //       ...withLocations,
// // // // //       createdAt: (user as any).createdAt,
// // // // //     };
// // // // //   }

// // // // //   async deactivateUser(creator: CreatorContext, targetUserId: string) {
// // // // //     this.assertNotSelf(creator, targetUserId, "deactivate");
// // // // //     const user = await this.getManageableUser(creator, targetUserId);
// // // // //     if (!user.isActive) {
// // // // //       throw new BadRequestError("User is already inactive");
// // // // //     }
// // // // //     const updated = await userRepository.updateForTenant(
// // // // //       creator.tenantId,
// // // // //       targetUserId,
// // // // //       {
// // // // //         isActive: false,
// // // // //       } as any,
// // // // //     );
// // // // //     return {
// // // // //       id: updated.id,
// // // // //       name: updated.name,
// // // // //       username: updated.username,
// // // // //       isActive: updated.isActive,
// // // // //     };
// // // // //   }

// // // // //   async reactivateUser(creator: CreatorContext, targetUserId: string) {
// // // // //     this.assertNotSelf(creator, targetUserId, "reactivate");
// // // // //     const user = await this.getManageableUser(creator, targetUserId);
// // // // //     if (user.isActive) {
// // // // //       throw new BadRequestError("User is already active");
// // // // //     }
// // // // //     const updated = await userRepository.updateForTenant(
// // // // //       creator.tenantId,
// // // // //       targetUserId,
// // // // //       {
// // // // //         isActive: true,
// // // // //       } as any,
// // // // //     );
// // // // //     return {
// // // // //       id: updated.id,
// // // // //       name: updated.name,
// // // // //       username: updated.username,
// // // // //       isActive: updated.isActive,
// // // // //     };
// // // // //   }

// // // // //   async deleteUser(creator: CreatorContext, targetUserId: string) {
// // // // //     this.assertNotSelf(creator, targetUserId, "delete");
// // // // //     if (creator.role !== "tenant_super_admin") {
// // // // //       throw new ForbiddenError(
// // // // //         "Only a tenant super admin can remove a staff member",
// // // // //       );
// // // // //     }
// // // // //     const user = await userRepository.findByIdForTenant(
// // // // //       creator.tenantId,
// // // // //       targetUserId,
// // // // //     );
// // // // //     if (!user) {
// // // // //       throw new NotFoundError("User not found");
// // // // //     }
// // // // //     await userRepository.deleteForTenant(creator.tenantId, targetUserId);
// // // // //   }

// // // // //   private async getManageableUser(
// // // // //     creator: CreatorContext,
// // // // //     targetUserId: string,
// // // // //   ) {
// // // // //     const user = await userRepository.findByIdForTenant(
// // // // //       creator.tenantId,
// // // // //       targetUserId,
// // // // //       {
// // // // //         include: [{ model: Role }],
// // // // //       },
// // // // //     );
// // // // //     if (!user) {
// // // // //       throw new NotFoundError("User not found");
// // // // //     }

// // // // //     if (creator.role === "location_admin") {
// // // // //       const role = (user as any).Role;
// // // // //       if (role.name !== "cashier") {
// // // // //         throw new ForbiddenError("Location admins can only manage cashiers");
// // // // //       }
// // // // //       const targetLocationIds =
// // // // //         await userRepository.getLocationIds(targetUserId);
// // // // //       const managesThisUser = targetLocationIds.some((id) =>
// // // // //         creator.locationIds.includes(id),
// // // // //       );
// // // // //       if (!managesThisUser) {
// // // // //         throw new ForbiddenError(
// // // // //           "You can only manage users assigned to your own branches",
// // // // //         );
// // // // //       }
// // // // //     }

// // // // //     return user;
// // // // //   }
// // // // // }

// // // // // export default new UserService();

// // // // import bcrypt from "bcryptjs";
// // // // import { userRepository } from "../repositories/user.repository";
// // // // import roleRepository from "../repositories/role.repository";
// // // // import { LocationRepository } from "../repositories/location.repository";
// // // // import { CreateUserDTO, UpdateUserDTO } from "../dto/user.dto";
// // // // import {
// // // //   BadRequestError,
// // // //   NotFoundError,
// // // //   ConflictError,
// // // //   ForbiddenError,
// // // // } from "../utils/errors/app.error";
// // // // import UserLocation from "../db/models/userLocation";
// // // // import Role from "../db/models/role";
// // // // import userSessionService from "./userSession.service";

// // // // const locationRepository = new LocationRepository();

// // // // interface CreatorContext {
// // // //   tenantId: string;
// // // //   userId: string; // NEW - needed to detect "acting on your own account"
// // // //   role: string;
// // // //   locationIds: string[];
// // // // }

// // // // interface ListUsersOptions {
// // // //   page?: number;
// // // //   pageSize?: number;
// // // // }

// // // // class UserService {
// // // //   private async attachLocations<T extends { id: string }>(
// // // //     tenantId: string,
// // // //     users: T[],
// // // //   ): Promise<(T & { locations: { id: string; name: string }[] })[]> {
// // // //     const userIds = users.map((u) => u.id);
// // // //     const locationIdsByUser =
// // // //       await userRepository.getLocationIdsForUsers(userIds);
// // // //     const allLocationIds = [
// // // //       ...new Set(Object.values(locationIdsByUser).flat()),
// // // //     ];

// // // //     const locations = allLocationIds.length
// // // //       ? await locationRepository.findAllForTenant(tenantId, {
// // // //           where: { id: allLocationIds },
// // // //         } as any)
// // // //       : [];

// // // //     const locationById = new Map(
// // // //       locations.map((l: any) => [l.id, { id: l.id, name: l.name }]),
// // // //     );

// // // //     return users.map((u) => ({
// // // //       ...u,
// // // //       locations: (locationIdsByUser[u.id] ?? [])
// // // //         .map((id) => locationById.get(id))
// // // //         .filter(Boolean) as { id: string; name: string }[],
// // // //     }));
// // // //   }

// // // //   // Shared guard - a manager can never deactivate/reactivate/delete/edit
// // // //   // their own account through the staff-management screen. This runs on
// // // //   // the backend regardless of what the frontend hides, since the frontend
// // // //   // check alone is never sufficient.
// // // //   private assertNotSelf(
// // // //     creator: CreatorContext,
// // // //     targetUserId: string,
// // // //     action: string,
// // // //   ) {
// // // //     if (creator.userId === targetUserId) {
// // // //       throw new ForbiddenError(
// // // //         `You cannot ${action} your own account from here`,
// // // //       );
// // // //     }
// // // //   }

// // // //   async createUser(creator: CreatorContext, data: CreateUserDTO) {
// // // //     if (creator.role === "location_admin") {
// // // //       if (data.role !== "cashier") {
// // // //         throw new ForbiddenError("Location admins can only create cashiers");
// // // //       }
// // // //       const notOwned = data.locationIds.filter(
// // // //         (id) => !creator.locationIds.includes(id),
// // // //       );
// // // //       if (notOwned.length > 0) {
// // // //         throw new ForbiddenError(
// // // //           "You can only assign users to branches you manage yourself",
// // // //         );
// // // //       }
// // // //     }

// // // //     const existing = await userRepository.findByUsernameWithRole(data.username);
// // // //     if (existing) {
// // // //       throw new ConflictError(`Username "${data.username}" is already taken`);
// // // //     }

// // // //     const role = await roleRepository.findByName(data.role);
// // // //     if (!role) {
// // // //       throw new NotFoundError(`Role "${data.role}" not found`);
// // // //     }

// // // //     for (const locationId of data.locationIds) {
// // // //       const location = await locationRepository.findByIdForTenant(
// // // //         creator.tenantId,
// // // //         locationId,
// // // //       );
// // // //       if (!location) {
// // // //         throw new BadRequestError(
// // // //           `Location ${locationId} not found for this tenant`,
// // // //         );
// // // //       }
// // // //     }

// // // //     const passwordHash = bcrypt.hashSync(data.password, 10);

// // // //     const user = await userRepository.createForTenant(creator.tenantId, {
// // // //       roleId: role.id,
// // // //       name: data.name,
// // // //       username: data.username,
// // // //       passwordHash,
// // // //       kioskLocked: data.kioskLocked ?? false, // NEW - default to false if not provided
// // // //     } as any);

// // // //     await UserLocation.bulkCreate(
// // // //       data.locationIds.map((locationId) => ({ userId: user.id, locationId })),
// // // //     );

// // // //     return {
// // // //       id: user.id,
// // // //       name: user.name,
// // // //       username: user.username,
// // // //       role: role.name,
// // // //       isActive: user.isActive,
// // // //       locationIds: data.locationIds,
// // // //     };
// // // //   }

// // // //   // NEW - the missing piece. Reuses getManageableUser for the same
// // // //   // permission model createUser/deactivateUser already enforce: a
// // // //   // location_admin can only touch cashiers on branches they themselves
// // // //   // manage, and can't elevate anyone's role beyond cashier.
// // // //   async updateUser(
// // // //     creator: CreatorContext,
// // // //     targetUserId: string,
// // // //     data: UpdateUserDTO,
// // // //   ) {
// // // //     this.assertNotSelf(creator, targetUserId, "edit");

// // // //     const user = await this.getManageableUser(creator, targetUserId);
// // // //     const currentRole = (user as any).Role;

// // // //     if (creator.role === "location_admin") {
// // // //       if (data.locationIds) {
// // // //         const notOwned = data.locationIds.filter(
// // // //           (id) => !creator.locationIds.includes(id),
// // // //         );
// // // //         if (notOwned.length > 0) {
// // // //           throw new ForbiddenError(
// // // //             "You can only assign users to branches you manage yourself",
// // // //           );
// // // //         }
// // // //       }
// // // //       if (data.role && data.role !== "cashier") {
// // // //         throw new ForbiddenError("Location admins can only manage cashiers");
// // // //       }
// // // //     }

// // // //     if (data.username && data.username !== user.username) {
// // // //       const existing = await userRepository.findByUsernameWithRole(
// // // //         data.username,
// // // //       );
// // // //       if (existing && existing.id !== targetUserId) {
// // // //         throw new ConflictError(`Username "${data.username}" is already taken`);
// // // //       }
// // // //     }

// // // //     const updates: Record<string, unknown> = {};
// // // //     if (data.name) updates.name = data.name;
// // // //     if (data.username) updates.username = data.username;
// // // //     if (data.password)
// // // //       updates.passwordHash = bcrypt.hashSync(data.password, 10);

// // // //     let newRoleName = currentRole.name;
// // // //     if (data.role) {
// // // //       const newRole = await roleRepository.findByName(data.role);
// // // //       if (!newRole) {
// // // //         throw new NotFoundError(`Role "${data.role}" not found`);
// // // //       }
// // // //       updates.roleId = newRole.id;
// // // //       newRoleName = newRole.name;
// // // //     }

// // // //     const updated = await userRepository.updateForTenant(
// // // //       creator.tenantId,
// // // //       targetUserId,
// // // //       updates as any,
// // // //     );

// // // //     if (data.locationIds) {
// // // //       for (const locationId of data.locationIds) {
// // // //         const location = await locationRepository.findByIdForTenant(
// // // //           creator.tenantId,
// // // //           locationId,
// // // //         );
// // // //         if (!location) {
// // // //           throw new BadRequestError(
// // // //             `Location ${locationId} not found for this tenant`,
// // // //           );
// // // //         }
// // // //       }
// // // //       await UserLocation.destroy({ where: { userId: targetUserId } });
// // // //       await UserLocation.bulkCreate(
// // // //         data.locationIds.map((locationId) => ({
// // // //           userId: targetUserId,
// // // //           locationId,
// // // //         })),
// // // //       );
// // // //     }

// // // //     // Phase 1A - a changed password, role or branch list means the person's
// // // //     // existing sessions (token baked with the OLD role/branches) must end.
// // // //     if (
// // // //       data.password ||
// // // //       (data.role && data.role !== currentRole.name) ||
// // // //       data.locationIds
// // // //     ) {
// // // //       await userSessionService.revokeAllSessions(targetUserId);
// // // //     }

// // // //     const [withLocations] = await this.attachLocations(creator.tenantId, [
// // // //       {
// // // //         id: updated!.id,
// // // //         name: updated!.name,
// // // //         username: updated!.username,
// // // //         role: newRoleName,
// // // //         isActive: updated!.isActive,
// // // //       },
// // // //     ]);

// // // //     return withLocations;
// // // //   }

// // // //   async listUsers(creator: CreatorContext, options: ListUsersOptions = {}) {
// // // //     if (creator.role === "tenant_super_admin") {
// // // //       const page = options.page ?? 1;
// // // //       const pageSize = options.pageSize ?? 20;

// // // //       const { rows, count } = await userRepository.findAndCountForTenant(
// // // //         creator.tenantId,
// // // //         {
// // // //           include: [{ model: Role }],
// // // //           limit: pageSize,
// // // //           offset: (page - 1) * pageSize,
// // // //           order: [["createdAt", "DESC"]],
// // // //         },
// // // //       );

// // // //       const baseUsers = rows.map((user) => ({
// // // //         id: user.id,
// // // //         name: user.name,
// // // //         username: user.username,
// // // //         role: (user as any).Role.name,
// // // //         isActive: user.isActive,
// // // //       }));

// // // //       return {
// // // //         users: await this.attachLocations(creator.tenantId, baseUsers),
// // // //         pagination: {
// // // //           page,
// // // //           pageSize,
// // // //           total: count,
// // // //           totalPages: Math.ceil(count / pageSize),
// // // //         },
// // // //       };
// // // //     }

// // // //     const users = await userRepository.findAllForLocationsWithRole(
// // // //       creator.tenantId,
// // // //       creator.locationIds,
// // // //     );

// // // //     const baseUsers = users.map((user) => ({
// // // //       id: user.id,
// // // //       name: user.name,
// // // //       username: user.username,
// // // //       role: (user as any).Role.name,
// // // //       isActive: user.isActive,
// // // //     }));

// // // //     return {
// // // //       users: await this.attachLocations(creator.tenantId, baseUsers),
// // // //       pagination: null,
// // // //     };
// // // //   }

// // // //   async getUserById(creator: CreatorContext, targetUserId: string) {
// // // //     const user = await this.getManageableUser(creator, targetUserId);
// // // //     const role = (user as any).Role;

// // // //     const [withLocations] = await this.attachLocations(creator.tenantId, [
// // // //       {
// // // //         id: user.id,
// // // //         name: user.name,
// // // //         username: user.username,
// // // //         role: role.name,
// // // //         isActive: user.isActive,
// // // //       },
// // // //     ]);

// // // //     return {
// // // //       ...withLocations,
// // // //       createdAt: (user as any).createdAt,
// // // //     };
// // // //   }

// // // //   async deactivateUser(creator: CreatorContext, targetUserId: string) {
// // // //     this.assertNotSelf(creator, targetUserId, "deactivate");
// // // //     const user = await this.getManageableUser(creator, targetUserId);
// // // //     if (!user.isActive) {
// // // //       throw new BadRequestError("User is already inactive");
// // // //     }
// // // //     const updated = await userRepository.updateForTenant(
// // // //       creator.tenantId,
// // // //       targetUserId,
// // // //       {
// // // //         isActive: false,
// // // //       } as any,
// // // //     );
// // // //     // Phase 1A - end the person's sessions right now, not in 8 hours.
// // // //     await userSessionService.revokeAllSessions(targetUserId);
// // // //     return {
// // // //       id: updated.id,
// // // //       name: updated.name,
// // // //       username: updated.username,
// // // //       isActive: updated.isActive,
// // // //     };
// // // //   }

// // // //   async reactivateUser(creator: CreatorContext, targetUserId: string) {
// // // //     this.assertNotSelf(creator, targetUserId, "reactivate");
// // // //     const user = await this.getManageableUser(creator, targetUserId);
// // // //     if (user.isActive) {
// // // //       throw new BadRequestError("User is already active");
// // // //     }
// // // //     const updated = await userRepository.updateForTenant(
// // // //       creator.tenantId,
// // // //       targetUserId,
// // // //       {
// // // //         isActive: true,
// // // //       } as any,
// // // //     );
// // // //     userSessionService.forgetUser(targetUserId);
// // // //     return {
// // // //       id: updated.id,
// // // //       name: updated.name,
// // // //       username: updated.username,
// // // //       isActive: updated.isActive,
// // // //     };
// // // //   }

// // // //   async deleteUser(creator: CreatorContext, targetUserId: string) {
// // // //     this.assertNotSelf(creator, targetUserId, "delete");
// // // //     if (creator.role !== "tenant_super_admin") {
// // // //       throw new ForbiddenError(
// // // //         "Only a tenant super admin can remove a staff member",
// // // //       );
// // // //     }
// // // //     const user = await userRepository.findByIdForTenant(
// // // //       creator.tenantId,
// // // //       targetUserId,
// // // //     );
// // // //     if (!user) {
// // // //       throw new NotFoundError("User not found");
// // // //     }
// // // //     await userRepository.deleteForTenant(creator.tenantId, targetUserId);
// // // //     userSessionService.forgetUser(targetUserId);
// // // //   }

// // // //   private async getManageableUser(
// // // //     creator: CreatorContext,
// // // //     targetUserId: string,
// // // //   ) {
// // // //     const user = await userRepository.findByIdForTenant(
// // // //       creator.tenantId,
// // // //       targetUserId,
// // // //       {
// // // //         include: [{ model: Role }],
// // // //       },
// // // //     );
// // // //     if (!user) {
// // // //       throw new NotFoundError("User not found");
// // // //     }

// // // //     if (creator.role === "location_admin") {
// // // //       const role = (user as any).Role;
// // // //       if (role.name !== "cashier") {
// // // //         throw new ForbiddenError("Location admins can only manage cashiers");
// // // //       }
// // // //       const targetLocationIds =
// // // //         await userRepository.getLocationIds(targetUserId);
// // // //       const managesThisUser = targetLocationIds.some((id) =>
// // // //         creator.locationIds.includes(id),
// // // //       );
// // // //       if (!managesThisUser) {
// // // //         throw new ForbiddenError(
// // // //           "You can only manage users assigned to your own branches",
// // // //         );
// // // //       }
// // // //     }

// // // //     return user;
// // // //   }
// // // // }

// // // // export default new UserService();

// // // import {
// // //   canManageRole,
// // //   isRoleAvailableForTenant,
// // //   isRoleEnabled,
// // //   getRoleDefinition,
// // // } from "../constants/roles.registry";
// // // import userPermissionRepository from "../repositories/userPermission.repository";
// // // import Tenant from "../db/models/tenant";
// // // import User from "../db/models/user";
// // // import bcrypt from "bcryptjs";
// // // import { userRepository } from "../repositories/user.repository";
// // // import roleRepository from "../repositories/role.repository";
// // // import { LocationRepository } from "../repositories/location.repository";
// // // import { CreateUserDTO, UpdateUserDTO } from "../dto/user.dto";
// // // import {
// // //   BadRequestError,
// // //   NotFoundError,
// // //   ConflictError,
// // //   ForbiddenError,
// // // } from "../utils/errors/app.error";
// // // import UserLocation from "../db/models/userLocation";
// // // import Role from "../db/models/role";
// // // import userSessionService from "./userSession.service";

// // // const locationRepository = new LocationRepository();

// // // interface CreatorContext {
// // //   tenantId: string;
// // //   userId: string; // NEW - needed to detect "acting on your own account"
// // //   role: string;
// // //   locationIds: string[];
// // // }

// // // interface ListUsersOptions {
// // //   page?: number;
// // //   pageSize?: number;
// // // }

// // // class UserService {
// // //   private async attachLocations<T extends { id: string }>(
// // //     tenantId: string,
// // //     users: T[],
// // //   ): Promise<(T & { locations: { id: string; name: string }[] })[]> {
// // //     const userIds = users.map((u) => u.id);
// // //     const locationIdsByUser =
// // //       await userRepository.getLocationIdsForUsers(userIds);
// // //     const allLocationIds = [
// // //       ...new Set(Object.values(locationIdsByUser).flat()),
// // //     ];

// // //     const locations = allLocationIds.length
// // //       ? await locationRepository.findAllForTenant(tenantId, {
// // //           where: { id: allLocationIds },
// // //         } as any)
// // //       : [];

// // //     const locationById = new Map(
// // //       locations.map((l: any) => [l.id, { id: l.id, name: l.name }]),
// // //     );

// // //     return users.map((u) => ({
// // //       ...u,
// // //       locations: (locationIdsByUser[u.id] ?? [])
// // //         .map((id) => locationById.get(id))
// // //         .filter(Boolean) as { id: string; name: string }[],
// // //     }));
// // //   }

// // //   // Shared guard - a manager can never deactivate/reactivate/delete/edit
// // //   // their own account through the staff-management screen. This runs on
// // //   // the backend regardless of what the frontend hides, since the frontend
// // //   // check alone is never sufficient.
// // //   private assertNotSelf(
// // //     creator: CreatorContext,
// // //     targetUserId: string,
// // //     action: string,
// // //   ) {
// // //     if (creator.userId === targetUserId) {
// // //       throw new ForbiddenError(
// // //         `You cannot ${action} your own account from here`,
// // //       );
// // //     }
// // //   }

// // //   async createUser(creator: CreatorContext, data: CreateUserDTO) {
// // //     await this.assertRoleAssignable(creator.tenantId, data.role);
// // //     if (creator.role !== "tenant_super_admin") {
// // //       if (!canManageRole(creator.role, data.role)) {
// // //         throw new ForbiddenError(
// // //           creator.role === "location_admin"
// // //             ? "Location admins can only create cashiers"
// // //             : "You can only create users below your own level",
// // //         );
// // //       }
// // //       const notOwned = data.locationIds.filter(
// // //         (id) => !creator.locationIds.includes(id),
// // //       );
// // //       if (notOwned.length > 0) {
// // //         throw new ForbiddenError(
// // //           "You can only assign users to branches you manage yourself",
// // //         );
// // //       }
// // //     }

// // //     const existing = await userRepository.findByUsernameWithRole(data.username);
// // //     if (existing) {
// // //       throw new ConflictError(`Username "${data.username}" is already taken`);
// // //     }

// // //     const role = await roleRepository.findByName(data.role);
// // //     if (!role) {
// // //       throw new NotFoundError(`Role "${data.role}" not found`);
// // //     }

// // //     for (const locationId of data.locationIds) {
// // //       const location = await locationRepository.findByIdForTenant(
// // //         creator.tenantId,
// // //         locationId,
// // //       );
// // //       if (!location) {
// // //         throw new BadRequestError(
// // //           `Location ${locationId} not found for this tenant`,
// // //         );
// // //       }
// // //     }

// // //     const passwordHash = bcrypt.hashSync(data.password, 10);

// // //     const user = await userRepository.createForTenant(creator.tenantId, {
// // //       roleId: role.id,
// // //       name: data.name,
// // //       username: data.username,
// // //       passwordHash,
// // //       kioskLocked: data.kioskLocked ?? false, // NEW - default to false if not provided
// // //     } as any);

// // //     await UserLocation.bulkCreate(
// // //       data.locationIds.map((locationId) => ({ userId: user.id, locationId })),
// // //     );

// // //     return {
// // //       id: user.id,
// // //       name: user.name,
// // //       username: user.username,
// // //       role: role.name,
// // //       isActive: user.isActive,
// // //       locationIds: data.locationIds,
// // //     };
// // //   }

// // //   // NEW - the missing piece. Reuses getManageableUser for the same
// // //   // permission model createUser/deactivateUser already enforce: a
// // //   // location_admin can only touch cashiers on branches they themselves
// // //   // manage, and can't elevate anyone's role beyond cashier.
// // //   async updateUser(
// // //     creator: CreatorContext,
// // //     targetUserId: string,
// // //     data: UpdateUserDTO,
// // //   ) {
// // //     this.assertNotSelf(creator, targetUserId, "edit");

// // //     const user = await this.getManageableUser(creator, targetUserId);
// // //     const currentRole = (user as any).Role;

// // //     if (data.role) {
// // //       await this.assertRoleAssignable(creator.tenantId, data.role);
// // //     }
// // //     if (creator.role !== "tenant_super_admin") {
// // //       if (data.locationIds) {
// // //         const notOwned = data.locationIds.filter(
// // //           (id) => !creator.locationIds.includes(id),
// // //         );
// // //         if (notOwned.length > 0) {
// // //           throw new ForbiddenError(
// // //             "You can only assign users to branches you manage yourself",
// // //           );
// // //         }
// // //       }
// // //       if (data.role && !canManageRole(creator.role, data.role)) {
// // //         throw new ForbiddenError(
// // //           creator.role === "location_admin"
// // //             ? "Location admins can only manage cashiers"
// // //             : "You can only assign roles below your own level",
// // //         );
// // //       }
// // //     }

// // //     if (data.username && data.username !== user.username) {
// // //       const existing = await userRepository.findByUsernameWithRole(
// // //         data.username,
// // //       );
// // //       if (existing && existing.id !== targetUserId) {
// // //         throw new ConflictError(`Username "${data.username}" is already taken`);
// // //       }
// // //     }

// // //     const updates: Record<string, unknown> = {};
// // //     if (data.name) updates.name = data.name;
// // //     if (data.username) updates.username = data.username;
// // //     if (data.password)
// // //       updates.passwordHash = bcrypt.hashSync(data.password, 10);

// // //     let newRoleName = currentRole.name;
// // //     if (data.role) {
// // //       const newRole = await roleRepository.findByName(data.role);
// // //       if (!newRole) {
// // //         throw new NotFoundError(`Role "${data.role}" not found`);
// // //       }
// // //       updates.roleId = newRole.id;
// // //       newRoleName = newRole.name;
// // //     }

// // //     const updated = await userRepository.updateForTenant(
// // //       creator.tenantId,
// // //       targetUserId,
// // //       updates as any,
// // //     );

// // //     if (data.locationIds) {
// // //       for (const locationId of data.locationIds) {
// // //         const location = await locationRepository.findByIdForTenant(
// // //           creator.tenantId,
// // //           locationId,
// // //         );
// // //         if (!location) {
// // //           throw new BadRequestError(
// // //             `Location ${locationId} not found for this tenant`,
// // //           );
// // //         }
// // //       }
// // //       await UserLocation.destroy({ where: { userId: targetUserId } });
// // //       await UserLocation.bulkCreate(
// // //         data.locationIds.map((locationId) => ({
// // //           userId: targetUserId,
// // //           locationId,
// // //         })),
// // //       );
// // //     }

// // //     // Phase 1A - a changed password, role or branch list means the person's
// // //     // existing sessions (token baked with the OLD role/branches) must end.
// // //     if (
// // //       data.password ||
// // //       (data.role && data.role !== currentRole.name) ||
// // //       data.locationIds
// // //     ) {
// // //       await userSessionService.revokeAllSessions(targetUserId);
// // //     }

// // //     const [withLocations] = await this.attachLocations(creator.tenantId, [
// // //       {
// // //         id: updated!.id,
// // //         name: updated!.name,
// // //         username: updated!.username,
// // //         role: newRoleName,
// // //         isActive: updated!.isActive,
// // //       },
// // //     ]);

// // //     return withLocations;
// // //   }

// // //   async listUsers(creator: CreatorContext, options: ListUsersOptions = {}) {
// // //     if (creator.role === "tenant_super_admin") {
// // //       const page = options.page ?? 1;
// // //       const pageSize = options.pageSize ?? 20;

// // //       const { rows, count } = await userRepository.findAndCountForTenant(
// // //         creator.tenantId,
// // //         {
// // //           include: [{ model: Role }],
// // //           limit: pageSize,
// // //           offset: (page - 1) * pageSize,
// // //           order: [["createdAt", "DESC"]],
// // //         },
// // //       );

// // //       const baseUsers = rows.map((user) => ({
// // //         id: user.id,
// // //         name: user.name,
// // //         username: user.username,
// // //         role: (user as any).Role.name,
// // //         isActive: user.isActive,
// // //       }));

// // //       return {
// // //         users: await this.attachLocations(creator.tenantId, baseUsers),
// // //         pagination: {
// // //           page,
// // //           pageSize,
// // //           total: count,
// // //           totalPages: Math.ceil(count / pageSize),
// // //         },
// // //       };
// // //     }

// // //     const users = await userRepository.findAllForLocationsWithRole(
// // //       creator.tenantId,
// // //       creator.locationIds,
// // //     );

// // //     const baseUsers = users.map((user) => ({
// // //       id: user.id,
// // //       name: user.name,
// // //       username: user.username,
// // //       role: (user as any).Role.name,
// // //       isActive: user.isActive,
// // //     }));

// // //     return {
// // //       users: await this.attachLocations(creator.tenantId, baseUsers),
// // //       pagination: null,
// // //     };
// // //   }

// // //   async getUserById(creator: CreatorContext, targetUserId: string) {
// // //     const user = await this.getManageableUser(creator, targetUserId);
// // //     const role = (user as any).Role;

// // //     const [withLocations] = await this.attachLocations(creator.tenantId, [
// // //       {
// // //         id: user.id,
// // //         name: user.name,
// // //         username: user.username,
// // //         role: role.name,
// // //         isActive: user.isActive,
// // //       },
// // //     ]);

// // //     return {
// // //       ...withLocations,
// // //       createdAt: (user as any).createdAt,
// // //     };
// // //   }

// // //   async deactivateUser(creator: CreatorContext, targetUserId: string) {
// // //     this.assertNotSelf(creator, targetUserId, "deactivate");
// // //     const user = await this.getManageableUser(creator, targetUserId);
// // //     if (!user.isActive) {
// // //       throw new BadRequestError("User is already inactive");
// // //     }
// // //     const updated = await userRepository.updateForTenant(
// // //       creator.tenantId,
// // //       targetUserId,
// // //       {
// // //         isActive: false,
// // //       } as any,
// // //     );
// // //     // Phase 1A - end the person's sessions right now, not in 8 hours.
// // //     await userSessionService.revokeAllSessions(targetUserId);
// // //     return {
// // //       id: updated.id,
// // //       name: updated.name,
// // //       username: updated.username,
// // //       isActive: updated.isActive,
// // //     };
// // //   }

// // //   async reactivateUser(creator: CreatorContext, targetUserId: string) {
// // //     this.assertNotSelf(creator, targetUserId, "reactivate");
// // //     const user = await this.getManageableUser(creator, targetUserId);
// // //     if (user.isActive) {
// // //       throw new BadRequestError("User is already active");
// // //     }
// // //     const updated = await userRepository.updateForTenant(
// // //       creator.tenantId,
// // //       targetUserId,
// // //       {
// // //         isActive: true,
// // //       } as any,
// // //     );
// // //     userSessionService.forgetUser(targetUserId);
// // //     return {
// // //       id: updated.id,
// // //       name: updated.name,
// // //       username: updated.username,
// // //       isActive: updated.isActive,
// // //     };
// // //   }

// // //   async deleteUser(creator: CreatorContext, targetUserId: string) {
// // //     this.assertNotSelf(creator, targetUserId, "delete");
// // //     if (creator.role !== "tenant_super_admin") {
// // //       throw new ForbiddenError(
// // //         "Only a tenant super admin can remove a staff member",
// // //       );
// // //     }
// // //     const user = await userRepository.findByIdForTenant(
// // //       creator.tenantId,
// // //       targetUserId,
// // //     );
// // //     if (!user) {
// // //       throw new NotFoundError("User not found");
// // //     }
// // //     await userRepository.deleteForTenant(creator.tenantId, targetUserId);
// // //     userSessionService.forgetUser(targetUserId);
// // //     await userPermissionRepository.deleteForUser(targetUserId);
// // //   }

// // //   // Phase 1C - the four original roles are always assignable (as before). A
// // //   // newer role (Controller...) must be switched on AND be allowed for this
// // //   // kind of company, so nobody can create one before it is meant to exist.
// // //   private async assertRoleAssignable(tenantId: string, roleKey: string) {
// // //     if (roleKey === "location_admin" || roleKey === "cashier") return;
// // //     if (!getRoleDefinition(roleKey) || !isRoleEnabled(roleKey)) {
// // //       throw new BadRequestError("This role is not available yet");
// // //     }
// // //     const tenant = await Tenant.findByPk(tenantId);
// // //     if (!tenant || !isRoleAvailableForTenant(roleKey, tenant.isInternal)) {
// // //       throw new BadRequestError("This role is not available for your company");
// // //     }
// // //   }

// // //   // Phase 1C - lets a manager end a lockout (too many wrong passwords)
// // //   // instead of waiting for it to run out. Same rules as editing the person:
// // //   // only people below you, only in your own branches, never yourself.
// // //   async unlockUser(creator: CreatorContext, targetUserId: string) {
// // //     this.assertNotSelf(creator, targetUserId, "unlock");
// // //     await this.getManageableUser(creator, targetUserId);
// // //     await User.update(
// // //       { failedLoginCount: 0, lockedUntil: null },
// // //       { where: { id: targetUserId, tenantId: creator.tenantId } },
// // //     );
// // //     return { id: targetUserId, unlocked: true };
// // //   }

// // //   private async getManageableUser(
// // //     creator: CreatorContext,
// // //     targetUserId: string,
// // //   ) {
// // //     const user = await userRepository.findByIdForTenant(
// // //       creator.tenantId,
// // //       targetUserId,
// // //       {
// // //         include: [{ model: Role }],
// // //       },
// // //     );
// // //     if (!user) {
// // //       throw new NotFoundError("User not found");
// // //     }

// // //     if (creator.role !== "tenant_super_admin") {
// // //       const role = (user as any).Role;
// // //       if (!canManageRole(creator.role, role.name)) {
// // //         throw new ForbiddenError(
// // //           creator.role === "location_admin"
// // //             ? "Location admins can only manage cashiers"
// // //             : "You can only manage users below your own level",
// // //         );
// // //       }
// // //       const targetLocationIds =
// // //         await userRepository.getLocationIds(targetUserId);
// // //       const managesThisUser = targetLocationIds.some((id) =>
// // //         creator.locationIds.includes(id),
// // //       );
// // //       if (!managesThisUser) {
// // //         throw new ForbiddenError(
// // //           "You can only manage users assigned to your own branches",
// // //         );
// // //       }
// // //     }

// // //     return user;
// // //   }
// // // }

// // // export default new UserService();

// // import {
// //   canManageRole,
// //   isRoleAvailableForTenant,
// //   isRoleEnabled,
// //   getRoleDefinition,
// // } from "../constants/roles.registry";
// // import userPermissionRepository from "../repositories/userPermission.repository";
// // import Tenant from "../db/models/tenant";
// // import User from "../db/models/user";
// // import bcrypt from "bcryptjs";
// // import { userRepository } from "../repositories/user.repository";
// // import roleRepository from "../repositories/role.repository";
// // import { LocationRepository } from "../repositories/location.repository";
// // import { CreateUserDTO, UpdateUserDTO } from "../dto/user.dto";
// // import {
// //   BadRequestError,
// //   NotFoundError,
// //   ConflictError,
// //   ForbiddenError,
// // } from "../utils/errors/app.error";
// // import UserLocation from "../db/models/userLocation";
// // import Role from "../db/models/role";
// // import userSessionService from "./userSession.service";
// // import auditLogService from "./auditLog.service";

// // const locationRepository = new LocationRepository();

// // interface CreatorContext {
// //   tenantId: string;
// //   userId: string; // NEW - needed to detect "acting on your own account"
// //   role: string;
// //   locationIds: string[];
// // }

// // interface ListUsersOptions {
// //   page?: number;
// //   pageSize?: number;
// // }

// // class UserService {
// //   private async attachLocations<T extends { id: string }>(
// //     tenantId: string,
// //     users: T[],
// //   ): Promise<(T & { locations: { id: string; name: string }[] })[]> {
// //     const userIds = users.map((u) => u.id);
// //     const locationIdsByUser =
// //       await userRepository.getLocationIdsForUsers(userIds);
// //     const allLocationIds = [
// //       ...new Set(Object.values(locationIdsByUser).flat()),
// //     ];

// //     const locations = allLocationIds.length
// //       ? await locationRepository.findAllForTenant(tenantId, {
// //           where: { id: allLocationIds },
// //         } as any)
// //       : [];

// //     const locationById = new Map(
// //       locations.map((l: any) => [l.id, { id: l.id, name: l.name }]),
// //     );

// //     return users.map((u) => ({
// //       ...u,
// //       locations: (locationIdsByUser[u.id] ?? [])
// //         .map((id) => locationById.get(id))
// //         .filter(Boolean) as { id: string; name: string }[],
// //     }));
// //   }

// //   // Shared guard - a manager can never deactivate/reactivate/delete/edit
// //   // their own account through the staff-management screen. This runs on
// //   // the backend regardless of what the frontend hides, since the frontend
// //   // check alone is never sufficient.
// //   private assertNotSelf(
// //     creator: CreatorContext,
// //     targetUserId: string,
// //     action: string,
// //   ) {
// //     if (creator.userId === targetUserId) {
// //       throw new ForbiddenError(
// //         `You cannot ${action} your own account from here`,
// //       );
// //     }
// //   }

// //   async createUser(creator: CreatorContext, data: CreateUserDTO) {
// //     await this.assertRoleAssignable(creator.tenantId, data.role);
// //     if (creator.role !== "tenant_super_admin") {
// //       if (!canManageRole(creator.role, data.role)) {
// //         throw new ForbiddenError(
// //           creator.role === "location_admin"
// //             ? "Location admins can only create cashiers"
// //             : "You can only create users below your own level",
// //         );
// //       }
// //       const notOwned = data.locationIds.filter(
// //         (id) => !creator.locationIds.includes(id),
// //       );
// //       if (notOwned.length > 0) {
// //         throw new ForbiddenError(
// //           "You can only assign users to branches you manage yourself",
// //         );
// //       }
// //     }

// //     const existing = await userRepository.findByUsernameWithRole(data.username);
// //     if (existing) {
// //       throw new ConflictError(`Username "${data.username}" is already taken`);
// //     }

// //     const role = await roleRepository.findByName(data.role);
// //     if (!role) {
// //       throw new NotFoundError(`Role "${data.role}" not found`);
// //     }

// //     for (const locationId of data.locationIds) {
// //       const location = await locationRepository.findByIdForTenant(
// //         creator.tenantId,
// //         locationId,
// //       );
// //       if (!location) {
// //         throw new BadRequestError(
// //           `Location ${locationId} not found for this tenant`,
// //         );
// //       }
// //     }

// //     const passwordHash = bcrypt.hashSync(data.password, 10);

// //     const user = await userRepository.createForTenant(creator.tenantId, {
// //       roleId: role.id,
// //       name: data.name,
// //       username: data.username,
// //       passwordHash,
// //       kioskLocked: data.kioskLocked ?? false, // NEW - default to false if not provided
// //     } as any);

// //     await UserLocation.bulkCreate(
// //       data.locationIds.map((locationId) => ({ userId: user.id, locationId })),
// //     );

// //     await this.audit(
// //       creator,
// //       "create",
// //       { id: user.id, name: user.name },
// //       `Created ${getRoleDefinition(role.name)?.label ?? role.name} account "${user.name}"`,
// //       {
// //         username: user.username,
// //         role: role.name,
// //         locationIds: data.locationIds,
// //       },
// //     );

// //     return {
// //       id: user.id,
// //       name: user.name,
// //       username: user.username,
// //       role: role.name,
// //       isActive: user.isActive,
// //       locationIds: data.locationIds,
// //     };
// //   }

// //   // NEW - the missing piece. Reuses getManageableUser for the same
// //   // permission model createUser/deactivateUser already enforce: a
// //   // location_admin can only touch cashiers on branches they themselves
// //   // manage, and can't elevate anyone's role beyond cashier.
// //   async updateUser(
// //     creator: CreatorContext,
// //     targetUserId: string,
// //     data: UpdateUserDTO,
// //   ) {
// //     this.assertNotSelf(creator, targetUserId, "edit");

// //     const user = await this.getManageableUser(creator, targetUserId);
// //     const currentRole = (user as any).Role;

// //     if (data.role) {
// //       await this.assertRoleAssignable(creator.tenantId, data.role);
// //     }
// //     if (creator.role !== "tenant_super_admin") {
// //       if (data.locationIds) {
// //         const notOwned = data.locationIds.filter(
// //           (id) => !creator.locationIds.includes(id),
// //         );
// //         if (notOwned.length > 0) {
// //           throw new ForbiddenError(
// //             "You can only assign users to branches you manage yourself",
// //           );
// //         }
// //       }
// //       if (data.role && !canManageRole(creator.role, data.role)) {
// //         throw new ForbiddenError(
// //           creator.role === "location_admin"
// //             ? "Location admins can only manage cashiers"
// //             : "You can only assign roles below your own level",
// //         );
// //       }
// //     }

// //     if (data.username && data.username !== user.username) {
// //       const existing = await userRepository.findByUsernameWithRole(
// //         data.username,
// //       );
// //       if (existing && existing.id !== targetUserId) {
// //         throw new ConflictError(`Username "${data.username}" is already taken`);
// //       }
// //     }

// //     const updates: Record<string, unknown> = {};
// //     if (data.name) updates.name = data.name;
// //     if (data.username) updates.username = data.username;
// //     if (data.password)
// //       updates.passwordHash = bcrypt.hashSync(data.password, 10);

// //     let newRoleName = currentRole.name;
// //     if (data.role) {
// //       const newRole = await roleRepository.findByName(data.role);
// //       if (!newRole) {
// //         throw new NotFoundError(`Role "${data.role}" not found`);
// //       }
// //       updates.roleId = newRole.id;
// //       newRoleName = newRole.name;
// //     }

// //     const updated = await userRepository.updateForTenant(
// //       creator.tenantId,
// //       targetUserId,
// //       updates as any,
// //     );

// //     if (data.locationIds) {
// //       for (const locationId of data.locationIds) {
// //         const location = await locationRepository.findByIdForTenant(
// //           creator.tenantId,
// //           locationId,
// //         );
// //         if (!location) {
// //           throw new BadRequestError(
// //             `Location ${locationId} not found for this tenant`,
// //           );
// //         }
// //       }
// //       await UserLocation.destroy({ where: { userId: targetUserId } });
// //       await UserLocation.bulkCreate(
// //         data.locationIds.map((locationId) => ({
// //           userId: targetUserId,
// //           locationId,
// //         })),
// //       );
// //     }

// //     // Phase 1A - a changed password, role or branch list means the person's
// //     // existing sessions (token baked with the OLD role/branches) must end.
// //     if (
// //       data.password ||
// //       (data.role && data.role !== currentRole.name) ||
// //       data.locationIds
// //     ) {
// //       await userSessionService.revokeAllSessions(targetUserId);
// //     }

// //     const roleChanged = !!data.role && data.role !== currentRole.name;
// //     await this.audit(
// //       creator,
// //       "update",
// //       { id: targetUserId, name: updated!.name },
// //       roleChanged
// //         ? `Changed role of "${updated!.name}" from ${currentRole.name} to ${newRoleName}`
// //         : `Updated account "${updated!.name}"`,
// //       {
// //         fields: Object.keys(updates).map((k) =>
// //           k === "passwordHash" ? "password" : k === "roleId" ? "role" : k,
// //         ),
// //         locationsChanged: !!data.locationIds,
// //         fromRole: currentRole.name,
// //         toRole: newRoleName,
// //       },
// //     );

// //     const [withLocations] = await this.attachLocations(creator.tenantId, [
// //       {
// //         id: updated!.id,
// //         name: updated!.name,
// //         username: updated!.username,
// //         role: newRoleName,
// //         isActive: updated!.isActive,
// //       },
// //     ]);

// //     return withLocations;
// //   }

// //   async listUsers(creator: CreatorContext, options: ListUsersOptions = {}) {
// //     if (creator.role === "tenant_super_admin") {
// //       const page = options.page ?? 1;
// //       const pageSize = options.pageSize ?? 20;

// //       const { rows, count } = await userRepository.findAndCountForTenant(
// //         creator.tenantId,
// //         {
// //           include: [{ model: Role }],
// //           limit: pageSize,
// //           offset: (page - 1) * pageSize,
// //           order: [["createdAt", "DESC"]],
// //         },
// //       );

// //       const baseUsers = rows.map((user) => ({
// //         id: user.id,
// //         name: user.name,
// //         username: user.username,
// //         role: (user as any).Role.name,
// //         isActive: user.isActive,
// //       }));

// //       return {
// //         users: await this.attachLocations(creator.tenantId, baseUsers),
// //         pagination: {
// //           page,
// //           pageSize,
// //           total: count,
// //           totalPages: Math.ceil(count / pageSize),
// //         },
// //       };
// //     }

// //     const users = await userRepository.findAllForLocationsWithRole(
// //       creator.tenantId,
// //       creator.locationIds,
// //     );

// //     const baseUsers = users.map((user) => ({
// //       id: user.id,
// //       name: user.name,
// //       username: user.username,
// //       role: (user as any).Role.name,
// //       isActive: user.isActive,
// //     }));

// //     return {
// //       users: await this.attachLocations(creator.tenantId, baseUsers),
// //       pagination: null,
// //     };
// //   }

// //   async getUserById(creator: CreatorContext, targetUserId: string) {
// //     const user = await this.getManageableUser(creator, targetUserId);
// //     const role = (user as any).Role;

// //     const [withLocations] = await this.attachLocations(creator.tenantId, [
// //       {
// //         id: user.id,
// //         name: user.name,
// //         username: user.username,
// //         role: role.name,
// //         isActive: user.isActive,
// //       },
// //     ]);

// //     return {
// //       ...withLocations,
// //       createdAt: (user as any).createdAt,
// //     };
// //   }

// //   async deactivateUser(creator: CreatorContext, targetUserId: string) {
// //     this.assertNotSelf(creator, targetUserId, "deactivate");
// //     const user = await this.getManageableUser(creator, targetUserId);
// //     if (!user.isActive) {
// //       throw new BadRequestError("User is already inactive");
// //     }
// //     const updated = await userRepository.updateForTenant(
// //       creator.tenantId,
// //       targetUserId,
// //       {
// //         isActive: false,
// //       } as any,
// //     );
// //     // Phase 1A - end the person's sessions right now, not in 8 hours.
// //     await userSessionService.revokeAllSessions(targetUserId);
// //     await this.audit(
// //       creator,
// //       "update",
// //       { id: targetUserId, name: updated.name },
// //       `Deactivated account "${updated.name}"`,
// //       { change: "deactivated" },
// //     );
// //     return {
// //       id: updated.id,
// //       name: updated.name,
// //       username: updated.username,
// //       isActive: updated.isActive,
// //     };
// //   }

// //   async reactivateUser(creator: CreatorContext, targetUserId: string) {
// //     this.assertNotSelf(creator, targetUserId, "reactivate");
// //     const user = await this.getManageableUser(creator, targetUserId);
// //     if (user.isActive) {
// //       throw new BadRequestError("User is already active");
// //     }
// //     const updated = await userRepository.updateForTenant(
// //       creator.tenantId,
// //       targetUserId,
// //       {
// //         isActive: true,
// //       } as any,
// //     );
// //     userSessionService.forgetUser(targetUserId);
// //     await this.audit(
// //       creator,
// //       "update",
// //       { id: targetUserId, name: updated.name },
// //       `Reactivated account "${updated.name}"`,
// //       { change: "reactivated" },
// //     );
// //     return {
// //       id: updated.id,
// //       name: updated.name,
// //       username: updated.username,
// //       isActive: updated.isActive,
// //     };
// //   }

// //   async deleteUser(creator: CreatorContext, targetUserId: string) {
// //     this.assertNotSelf(creator, targetUserId, "delete");
// //     if (creator.role !== "tenant_super_admin") {
// //       throw new ForbiddenError(
// //         "Only a tenant super admin can remove a staff member",
// //       );
// //     }
// //     const user = await userRepository.findByIdForTenant(
// //       creator.tenantId,
// //       targetUserId,
// //     );
// //     if (!user) {
// //       throw new NotFoundError("User not found");
// //     }
// //     try {
// //       await userRepository.deleteForTenant(creator.tenantId, targetUserId);
// //     } catch (err: any) {
// //       if (err?.name === "SequelizeForeignKeyConstraintError") {
// //         throw new BadRequestError(
// //           "This person has sign-in or activity history and cannot be deleted. Deactivate the account instead.",
// //         );
// //       }
// //       throw err;
// //     }
// //     userSessionService.forgetUser(targetUserId);
// //     await userPermissionRepository.deleteForUser(targetUserId);
// //     await this.audit(
// //       creator,
// //       "delete",
// //       { id: targetUserId, name: (user as any).name },
// //       `Removed account "${(user as any).name}"`,
// //       { username: (user as any).username },
// //     );
// //   }

// //   // Phase 1C - the four original roles are always assignable (as before). A
// //   // newer role (Controller...) must be switched on AND be allowed for this
// //   // kind of company, so nobody can create one before it is meant to exist.
// //   // Best-effort trail of who changed which account. Never throws.
// //   private async audit(
// //     creator: CreatorContext,
// //     action: "create" | "update" | "delete",
// //     target: { id: string; name?: string | null },
// //     summary: string,
// //     meta?: Record<string, unknown>,
// //   ) {
// //     await auditLogService.log({
// //       tenantId: creator.tenantId,
// //       actorId: creator.userId,
// //       actorRole: creator.role,
// //       action,
// //       entityType: "user",
// //       entityId: target.id,
// //       summary,
// //       meta: { targetName: target.name ?? null, ...(meta ?? {}) },
// //     });
// //   }

// //   private async assertRoleAssignable(tenantId: string, roleKey: string) {
// //     if (roleKey === "location_admin" || roleKey === "cashier") return;
// //     if (!getRoleDefinition(roleKey) || !isRoleEnabled(roleKey)) {
// //       throw new BadRequestError("This role is not available yet");
// //     }
// //     const tenant = await Tenant.findByPk(tenantId);
// //     if (!tenant || !isRoleAvailableForTenant(roleKey, tenant.isInternal)) {
// //       throw new BadRequestError("This role is not available for your company");
// //     }
// //   }

// //   // Phase 1C - lets a manager end a lockout (too many wrong passwords)
// //   // instead of waiting for it to run out. Same rules as editing the person:
// //   // only people below you, only in your own branches, never yourself.
// //   async unlockUser(creator: CreatorContext, targetUserId: string) {
// //     this.assertNotSelf(creator, targetUserId, "unlock");
// //     const target = await this.getManageableUser(creator, targetUserId);
// //     await User.update(
// //       { failedLoginCount: 0, lockedUntil: null },
// //       { where: { id: targetUserId, tenantId: creator.tenantId } },
// //     );
// //     await this.audit(
// //       creator,
// //       "update",
// //       { id: targetUserId, name: (target as any).name },
// //       `Unlocked account "${(target as any).name}"`,
// //       { change: "unlocked" },
// //     );
// //     return { id: targetUserId, unlocked: true };
// //   }

// //   private async getManageableUser(
// //     creator: CreatorContext,
// //     targetUserId: string,
// //   ) {
// //     const user = await userRepository.findByIdForTenant(
// //       creator.tenantId,
// //       targetUserId,
// //       {
// //         include: [{ model: Role }],
// //       },
// //     );
// //     if (!user) {
// //       throw new NotFoundError("User not found");
// //     }

// //     if (creator.role !== "tenant_super_admin") {
// //       const role = (user as any).Role;
// //       if (!canManageRole(creator.role, role.name)) {
// //         throw new ForbiddenError(
// //           creator.role === "location_admin"
// //             ? "Location admins can only manage cashiers"
// //             : "You can only manage users below your own level",
// //         );
// //       }
// //       const targetLocationIds =
// //         await userRepository.getLocationIds(targetUserId);
// //       const managesThisUser = targetLocationIds.some((id) =>
// //         creator.locationIds.includes(id),
// //       );
// //       if (!managesThisUser) {
// //         throw new ForbiddenError(
// //           "You can only manage users assigned to your own branches",
// //         );
// //       }
// //     }

// //     return user;
// //   }
// // }

// // export default new UserService();

// // // // import bcrypt from "bcryptjs";
// // // // import { userRepository } from "../repositories/user.repository";
// // // // import roleRepository from "../repositories/role.repository";
// // // // import { LocationRepository } from "../repositories/location.repository";
// // // // import { CreateUserDTO, UpdateUserDTO } from "../dto/user.dto";
// // // // import {
// // // //   BadRequestError,
// // // //   NotFoundError,
// // // //   ConflictError,
// // // //   ForbiddenError,
// // // // } from "../utils/errors/app.error";
// // // // import UserLocation from "../db/models/userLocation";
// // // // import Role from "../db/models/role";

// // // // const locationRepository = new LocationRepository();

// // // // interface CreatorContext {
// // // //   tenantId: string;
// // // //   userId: string; // NEW - needed to detect "acting on your own account"
// // // //   role: string;
// // // //   locationIds: string[];
// // // // }

// // // // interface ListUsersOptions {
// // // //   page?: number;
// // // //   pageSize?: number;
// // // // }

// // // // class UserService {
// // // //   private async attachLocations<T extends { id: string }>(
// // // //     tenantId: string,
// // // //     users: T[],
// // // //   ): Promise<(T & { locations: { id: string; name: string }[] })[]> {
// // // //     const userIds = users.map((u) => u.id);
// // // //     const locationIdsByUser =
// // // //       await userRepository.getLocationIdsForUsers(userIds);
// // // //     const allLocationIds = [
// // // //       ...new Set(Object.values(locationIdsByUser).flat()),
// // // //     ];

// // // //     const locations = allLocationIds.length
// // // //       ? await locationRepository.findAllForTenant(tenantId, {
// // // //           where: { id: allLocationIds },
// // // //         } as any)
// // // //       : [];

// // // //     const locationById = new Map(
// // // //       locations.map((l: any) => [l.id, { id: l.id, name: l.name }]),
// // // //     );

// // // //     return users.map((u) => ({
// // // //       ...u,
// // // //       locations: (locationIdsByUser[u.id] ?? [])
// // // //         .map((id) => locationById.get(id))
// // // //         .filter(Boolean) as { id: string; name: string }[],
// // // //     }));
// // // //   }

// // // //   // Shared guard - a manager can never deactivate/reactivate/delete/edit
// // // //   // their own account through the staff-management screen. This runs on
// // // //   // the backend regardless of what the frontend hides, since the frontend
// // // //   // check alone is never sufficient.
// // // //   private assertNotSelf(
// // // //     creator: CreatorContext,
// // // //     targetUserId: string,
// // // //     action: string,
// // // //   ) {
// // // //     if (creator.userId === targetUserId) {
// // // //       throw new ForbiddenError(
// // // //         `You cannot ${action} your own account from here`,
// // // //       );
// // // //     }
// // // //   }

// // // //   async createUser(creator: CreatorContext, data: CreateUserDTO) {
// // // //     if (creator.role === "location_admin") {
// // // //       if (data.role !== "cashier") {
// // // //         throw new ForbiddenError("Location admins can only create cashiers");
// // // //       }
// // // //       const notOwned = data.locationIds.filter(
// // // //         (id) => !creator.locationIds.includes(id),
// // // //       );
// // // //       if (notOwned.length > 0) {
// // // //         throw new ForbiddenError(
// // // //           "You can only assign users to branches you manage yourself",
// // // //         );
// // // //       }
// // // //     }

// // // //     const existing = await userRepository.findByUsernameWithRole(data.username);
// // // //     if (existing) {
// // // //       throw new ConflictError(`Username "${data.username}" is already taken`);
// // // //     }

// // // //     const role = await roleRepository.findByName(data.role);
// // // //     if (!role) {
// // // //       throw new NotFoundError(`Role "${data.role}" not found`);
// // // //     }

// // // //     for (const locationId of data.locationIds) {
// // // //       const location = await locationRepository.findByIdForTenant(
// // // //         creator.tenantId,
// // // //         locationId,
// // // //       );
// // // //       if (!location) {
// // // //         throw new BadRequestError(
// // // //           `Location ${locationId} not found for this tenant`,
// // // //         );
// // // //       }
// // // //     }

// // // //     const passwordHash = bcrypt.hashSync(data.password, 10);

// // // //     const user = await userRepository.createForTenant(creator.tenantId, {
// // // //       roleId: role.id,
// // // //       name: data.name,
// // // //       username: data.username,
// // // //       passwordHash,
// // // //       kioskLocked: data.kioskLocked ?? false, // NEW - default to false if not provided
// // // //     } as any);

// // // //     await UserLocation.bulkCreate(
// // // //       data.locationIds.map((locationId) => ({ userId: user.id, locationId })),
// // // //     );

// // // //     return {
// // // //       id: user.id,
// // // //       name: user.name,
// // // //       username: user.username,
// // // //       role: role.name,
// // // //       isActive: user.isActive,
// // // //       locationIds: data.locationIds,
// // // //     };
// // // //   }

// // // //   // NEW - the missing piece. Reuses getManageableUser for the same
// // // //   // permission model createUser/deactivateUser already enforce: a
// // // //   // location_admin can only touch cashiers on branches they themselves
// // // //   // manage, and can't elevate anyone's role beyond cashier.
// // // //   async updateUser(
// // // //     creator: CreatorContext,
// // // //     targetUserId: string,
// // // //     data: UpdateUserDTO,
// // // //   ) {
// // // //     this.assertNotSelf(creator, targetUserId, "edit");

// // // //     const user = await this.getManageableUser(creator, targetUserId);
// // // //     const currentRole = (user as any).Role;

// // // //     if (creator.role === "location_admin") {
// // // //       if (data.locationIds) {
// // // //         const notOwned = data.locationIds.filter(
// // // //           (id) => !creator.locationIds.includes(id),
// // // //         );
// // // //         if (notOwned.length > 0) {
// // // //           throw new ForbiddenError(
// // // //             "You can only assign users to branches you manage yourself",
// // // //           );
// // // //         }
// // // //       }
// // // //       if (data.role && data.role !== "cashier") {
// // // //         throw new ForbiddenError("Location admins can only manage cashiers");
// // // //       }
// // // //     }

// // // //     if (data.username && data.username !== user.username) {
// // // //       const existing = await userRepository.findByUsernameWithRole(
// // // //         data.username,
// // // //       );
// // // //       if (existing && existing.id !== targetUserId) {
// // // //         throw new ConflictError(`Username "${data.username}" is already taken`);
// // // //       }
// // // //     }

// // // //     const updates: Record<string, unknown> = {};
// // // //     if (data.name) updates.name = data.name;
// // // //     if (data.username) updates.username = data.username;
// // // //     if (data.password)
// // // //       updates.passwordHash = bcrypt.hashSync(data.password, 10);

// // // //     let newRoleName = currentRole.name;
// // // //     if (data.role) {
// // // //       const newRole = await roleRepository.findByName(data.role);
// // // //       if (!newRole) {
// // // //         throw new NotFoundError(`Role "${data.role}" not found`);
// // // //       }
// // // //       updates.roleId = newRole.id;
// // // //       newRoleName = newRole.name;
// // // //     }

// // // //     const updated = await userRepository.updateForTenant(
// // // //       creator.tenantId,
// // // //       targetUserId,
// // // //       updates as any,
// // // //     );

// // // //     if (data.locationIds) {
// // // //       for (const locationId of data.locationIds) {
// // // //         const location = await locationRepository.findByIdForTenant(
// // // //           creator.tenantId,
// // // //           locationId,
// // // //         );
// // // //         if (!location) {
// // // //           throw new BadRequestError(
// // // //             `Location ${locationId} not found for this tenant`,
// // // //           );
// // // //         }
// // // //       }
// // // //       await UserLocation.destroy({ where: { userId: targetUserId } });
// // // //       await UserLocation.bulkCreate(
// // // //         data.locationIds.map((locationId) => ({
// // // //           userId: targetUserId,
// // // //           locationId,
// // // //         })),
// // // //       );
// // // //     }

// // // //     const [withLocations] = await this.attachLocations(creator.tenantId, [
// // // //       {
// // // //         id: updated!.id,
// // // //         name: updated!.name,
// // // //         username: updated!.username,
// // // //         role: newRoleName,
// // // //         isActive: updated!.isActive,
// // // //       },
// // // //     ]);

// // // //     return withLocations;
// // // //   }

// // // //   async listUsers(creator: CreatorContext, options: ListUsersOptions = {}) {
// // // //     if (creator.role === "tenant_super_admin") {
// // // //       const page = options.page ?? 1;
// // // //       const pageSize = options.pageSize ?? 20;

// // // //       const { rows, count } = await userRepository.findAndCountForTenant(
// // // //         creator.tenantId,
// // // //         {
// // // //           include: [{ model: Role }],
// // // //           limit: pageSize,
// // // //           offset: (page - 1) * pageSize,
// // // //           order: [["createdAt", "DESC"]],
// // // //         },
// // // //       );

// // // //       const baseUsers = rows.map((user) => ({
// // // //         id: user.id,
// // // //         name: user.name,
// // // //         username: user.username,
// // // //         role: (user as any).Role.name,
// // // //         isActive: user.isActive,
// // // //       }));

// // // //       return {
// // // //         users: await this.attachLocations(creator.tenantId, baseUsers),
// // // //         pagination: {
// // // //           page,
// // // //           pageSize,
// // // //           total: count,
// // // //           totalPages: Math.ceil(count / pageSize),
// // // //         },
// // // //       };
// // // //     }

// // // //     const users = await userRepository.findAllForLocationsWithRole(
// // // //       creator.tenantId,
// // // //       creator.locationIds,
// // // //     );

// // // //     const baseUsers = users.map((user) => ({
// // // //       id: user.id,
// // // //       name: user.name,
// // // //       username: user.username,
// // // //       role: (user as any).Role.name,
// // // //       isActive: user.isActive,
// // // //     }));

// // // //     return {
// // // //       users: await this.attachLocations(creator.tenantId, baseUsers),
// // // //       pagination: null,
// // // //     };
// // // //   }

// // // //   async getUserById(creator: CreatorContext, targetUserId: string) {
// // // //     const user = await this.getManageableUser(creator, targetUserId);
// // // //     const role = (user as any).Role;

// // // //     const [withLocations] = await this.attachLocations(creator.tenantId, [
// // // //       {
// // // //         id: user.id,
// // // //         name: user.name,
// // // //         username: user.username,
// // // //         role: role.name,
// // // //         isActive: user.isActive,
// // // //       },
// // // //     ]);

// // // //     return {
// // // //       ...withLocations,
// // // //       createdAt: (user as any).createdAt,
// // // //     };
// // // //   }

// // // //   async deactivateUser(creator: CreatorContext, targetUserId: string) {
// // // //     this.assertNotSelf(creator, targetUserId, "deactivate");
// // // //     const user = await this.getManageableUser(creator, targetUserId);
// // // //     if (!user.isActive) {
// // // //       throw new BadRequestError("User is already inactive");
// // // //     }
// // // //     const updated = await userRepository.updateForTenant(
// // // //       creator.tenantId,
// // // //       targetUserId,
// // // //       {
// // // //         isActive: false,
// // // //       } as any,
// // // //     );
// // // //     return {
// // // //       id: updated.id,
// // // //       name: updated.name,
// // // //       username: updated.username,
// // // //       isActive: updated.isActive,
// // // //     };
// // // //   }

// // // //   async reactivateUser(creator: CreatorContext, targetUserId: string) {
// // // //     this.assertNotSelf(creator, targetUserId, "reactivate");
// // // //     const user = await this.getManageableUser(creator, targetUserId);
// // // //     if (user.isActive) {
// // // //       throw new BadRequestError("User is already active");
// // // //     }
// // // //     const updated = await userRepository.updateForTenant(
// // // //       creator.tenantId,
// // // //       targetUserId,
// // // //       {
// // // //         isActive: true,
// // // //       } as any,
// // // //     );
// // // //     return {
// // // //       id: updated.id,
// // // //       name: updated.name,
// // // //       username: updated.username,
// // // //       isActive: updated.isActive,
// // // //     };
// // // //   }

// // // //   async deleteUser(creator: CreatorContext, targetUserId: string) {
// // // //     this.assertNotSelf(creator, targetUserId, "delete");
// // // //     if (creator.role !== "tenant_super_admin") {
// // // //       throw new ForbiddenError(
// // // //         "Only a tenant super admin can remove a staff member",
// // // //       );
// // // //     }
// // // //     const user = await userRepository.findByIdForTenant(
// // // //       creator.tenantId,
// // // //       targetUserId,
// // // //     );
// // // //     if (!user) {
// // // //       throw new NotFoundError("User not found");
// // // //     }
// // // //     await userRepository.deleteForTenant(creator.tenantId, targetUserId);
// // // //   }

// // // //   private async getManageableUser(
// // // //     creator: CreatorContext,
// // // //     targetUserId: string,
// // // //   ) {
// // // //     const user = await userRepository.findByIdForTenant(
// // // //       creator.tenantId,
// // // //       targetUserId,
// // // //       {
// // // //         include: [{ model: Role }],
// // // //       },
// // // //     );
// // // //     if (!user) {
// // // //       throw new NotFoundError("User not found");
// // // //     }

// // // //     if (creator.role === "location_admin") {
// // // //       const role = (user as any).Role;
// // // //       if (role.name !== "cashier") {
// // // //         throw new ForbiddenError("Location admins can only manage cashiers");
// // // //       }
// // // //       const targetLocationIds =
// // // //         await userRepository.getLocationIds(targetUserId);
// // // //       const managesThisUser = targetLocationIds.some((id) =>
// // // //         creator.locationIds.includes(id),
// // // //       );
// // // //       if (!managesThisUser) {
// // // //         throw new ForbiddenError(
// // // //           "You can only manage users assigned to your own branches",
// // // //         );
// // // //       }
// // // //     }

// // // //     return user;
// // // //   }
// // // // }

// // // // export default new UserService();

// // // import bcrypt from "bcryptjs";
// // // import { userRepository } from "../repositories/user.repository";
// // // import roleRepository from "../repositories/role.repository";
// // // import { LocationRepository } from "../repositories/location.repository";
// // // import { CreateUserDTO, UpdateUserDTO } from "../dto/user.dto";
// // // import {
// // //   BadRequestError,
// // //   NotFoundError,
// // //   ConflictError,
// // //   ForbiddenError,
// // // } from "../utils/errors/app.error";
// // // import UserLocation from "../db/models/userLocation";
// // // import Role from "../db/models/role";
// // // import userSessionService from "./userSession.service";

// // // const locationRepository = new LocationRepository();

// // // interface CreatorContext {
// // //   tenantId: string;
// // //   userId: string; // NEW - needed to detect "acting on your own account"
// // //   role: string;
// // //   locationIds: string[];
// // // }

// // // interface ListUsersOptions {
// // //   page?: number;
// // //   pageSize?: number;
// // // }

// // // class UserService {
// // //   private async attachLocations<T extends { id: string }>(
// // //     tenantId: string,
// // //     users: T[],
// // //   ): Promise<(T & { locations: { id: string; name: string }[] })[]> {
// // //     const userIds = users.map((u) => u.id);
// // //     const locationIdsByUser =
// // //       await userRepository.getLocationIdsForUsers(userIds);
// // //     const allLocationIds = [
// // //       ...new Set(Object.values(locationIdsByUser).flat()),
// // //     ];

// // //     const locations = allLocationIds.length
// // //       ? await locationRepository.findAllForTenant(tenantId, {
// // //           where: { id: allLocationIds },
// // //         } as any)
// // //       : [];

// // //     const locationById = new Map(
// // //       locations.map((l: any) => [l.id, { id: l.id, name: l.name }]),
// // //     );

// // //     return users.map((u) => ({
// // //       ...u,
// // //       locations: (locationIdsByUser[u.id] ?? [])
// // //         .map((id) => locationById.get(id))
// // //         .filter(Boolean) as { id: string; name: string }[],
// // //     }));
// // //   }

// // //   // Shared guard - a manager can never deactivate/reactivate/delete/edit
// // //   // their own account through the staff-management screen. This runs on
// // //   // the backend regardless of what the frontend hides, since the frontend
// // //   // check alone is never sufficient.
// // //   private assertNotSelf(
// // //     creator: CreatorContext,
// // //     targetUserId: string,
// // //     action: string,
// // //   ) {
// // //     if (creator.userId === targetUserId) {
// // //       throw new ForbiddenError(
// // //         `You cannot ${action} your own account from here`,
// // //       );
// // //     }
// // //   }

// // //   async createUser(creator: CreatorContext, data: CreateUserDTO) {
// // //     if (creator.role === "location_admin") {
// // //       if (data.role !== "cashier") {
// // //         throw new ForbiddenError("Location admins can only create cashiers");
// // //       }
// // //       const notOwned = data.locationIds.filter(
// // //         (id) => !creator.locationIds.includes(id),
// // //       );
// // //       if (notOwned.length > 0) {
// // //         throw new ForbiddenError(
// // //           "You can only assign users to branches you manage yourself",
// // //         );
// // //       }
// // //     }

// // //     const existing = await userRepository.findByUsernameWithRole(data.username);
// // //     if (existing) {
// // //       throw new ConflictError(`Username "${data.username}" is already taken`);
// // //     }

// // //     const role = await roleRepository.findByName(data.role);
// // //     if (!role) {
// // //       throw new NotFoundError(`Role "${data.role}" not found`);
// // //     }

// // //     for (const locationId of data.locationIds) {
// // //       const location = await locationRepository.findByIdForTenant(
// // //         creator.tenantId,
// // //         locationId,
// // //       );
// // //       if (!location) {
// // //         throw new BadRequestError(
// // //           `Location ${locationId} not found for this tenant`,
// // //         );
// // //       }
// // //     }

// // //     const passwordHash = bcrypt.hashSync(data.password, 10);

// // //     const user = await userRepository.createForTenant(creator.tenantId, {
// // //       roleId: role.id,
// // //       name: data.name,
// // //       username: data.username,
// // //       passwordHash,
// // //       kioskLocked: data.kioskLocked ?? false, // NEW - default to false if not provided
// // //     } as any);

// // //     await UserLocation.bulkCreate(
// // //       data.locationIds.map((locationId) => ({ userId: user.id, locationId })),
// // //     );

// // //     return {
// // //       id: user.id,
// // //       name: user.name,
// // //       username: user.username,
// // //       role: role.name,
// // //       isActive: user.isActive,
// // //       locationIds: data.locationIds,
// // //     };
// // //   }

// // //   // NEW - the missing piece. Reuses getManageableUser for the same
// // //   // permission model createUser/deactivateUser already enforce: a
// // //   // location_admin can only touch cashiers on branches they themselves
// // //   // manage, and can't elevate anyone's role beyond cashier.
// // //   async updateUser(
// // //     creator: CreatorContext,
// // //     targetUserId: string,
// // //     data: UpdateUserDTO,
// // //   ) {
// // //     this.assertNotSelf(creator, targetUserId, "edit");

// // //     const user = await this.getManageableUser(creator, targetUserId);
// // //     const currentRole = (user as any).Role;

// // //     if (creator.role === "location_admin") {
// // //       if (data.locationIds) {
// // //         const notOwned = data.locationIds.filter(
// // //           (id) => !creator.locationIds.includes(id),
// // //         );
// // //         if (notOwned.length > 0) {
// // //           throw new ForbiddenError(
// // //             "You can only assign users to branches you manage yourself",
// // //           );
// // //         }
// // //       }
// // //       if (data.role && data.role !== "cashier") {
// // //         throw new ForbiddenError("Location admins can only manage cashiers");
// // //       }
// // //     }

// // //     if (data.username && data.username !== user.username) {
// // //       const existing = await userRepository.findByUsernameWithRole(
// // //         data.username,
// // //       );
// // //       if (existing && existing.id !== targetUserId) {
// // //         throw new ConflictError(`Username "${data.username}" is already taken`);
// // //       }
// // //     }

// // //     const updates: Record<string, unknown> = {};
// // //     if (data.name) updates.name = data.name;
// // //     if (data.username) updates.username = data.username;
// // //     if (data.password)
// // //       updates.passwordHash = bcrypt.hashSync(data.password, 10);

// // //     let newRoleName = currentRole.name;
// // //     if (data.role) {
// // //       const newRole = await roleRepository.findByName(data.role);
// // //       if (!newRole) {
// // //         throw new NotFoundError(`Role "${data.role}" not found`);
// // //       }
// // //       updates.roleId = newRole.id;
// // //       newRoleName = newRole.name;
// // //     }

// // //     const updated = await userRepository.updateForTenant(
// // //       creator.tenantId,
// // //       targetUserId,
// // //       updates as any,
// // //     );

// // //     if (data.locationIds) {
// // //       for (const locationId of data.locationIds) {
// // //         const location = await locationRepository.findByIdForTenant(
// // //           creator.tenantId,
// // //           locationId,
// // //         );
// // //         if (!location) {
// // //           throw new BadRequestError(
// // //             `Location ${locationId} not found for this tenant`,
// // //           );
// // //         }
// // //       }
// // //       await UserLocation.destroy({ where: { userId: targetUserId } });
// // //       await UserLocation.bulkCreate(
// // //         data.locationIds.map((locationId) => ({
// // //           userId: targetUserId,
// // //           locationId,
// // //         })),
// // //       );
// // //     }

// // //     // Phase 1A - a changed password, role or branch list means the person's
// // //     // existing sessions (token baked with the OLD role/branches) must end.
// // //     if (
// // //       data.password ||
// // //       (data.role && data.role !== currentRole.name) ||
// // //       data.locationIds
// // //     ) {
// // //       await userSessionService.revokeAllSessions(targetUserId);
// // //     }

// // //     const [withLocations] = await this.attachLocations(creator.tenantId, [
// // //       {
// // //         id: updated!.id,
// // //         name: updated!.name,
// // //         username: updated!.username,
// // //         role: newRoleName,
// // //         isActive: updated!.isActive,
// // //       },
// // //     ]);

// // //     return withLocations;
// // //   }

// // //   async listUsers(creator: CreatorContext, options: ListUsersOptions = {}) {
// // //     if (creator.role === "tenant_super_admin") {
// // //       const page = options.page ?? 1;
// // //       const pageSize = options.pageSize ?? 20;

// // //       const { rows, count } = await userRepository.findAndCountForTenant(
// // //         creator.tenantId,
// // //         {
// // //           include: [{ model: Role }],
// // //           limit: pageSize,
// // //           offset: (page - 1) * pageSize,
// // //           order: [["createdAt", "DESC"]],
// // //         },
// // //       );

// // //       const baseUsers = rows.map((user) => ({
// // //         id: user.id,
// // //         name: user.name,
// // //         username: user.username,
// // //         role: (user as any).Role.name,
// // //         isActive: user.isActive,
// // //       }));

// // //       return {
// // //         users: await this.attachLocations(creator.tenantId, baseUsers),
// // //         pagination: {
// // //           page,
// // //           pageSize,
// // //           total: count,
// // //           totalPages: Math.ceil(count / pageSize),
// // //         },
// // //       };
// // //     }

// // //     const users = await userRepository.findAllForLocationsWithRole(
// // //       creator.tenantId,
// // //       creator.locationIds,
// // //     );

// // //     const baseUsers = users.map((user) => ({
// // //       id: user.id,
// // //       name: user.name,
// // //       username: user.username,
// // //       role: (user as any).Role.name,
// // //       isActive: user.isActive,
// // //     }));

// // //     return {
// // //       users: await this.attachLocations(creator.tenantId, baseUsers),
// // //       pagination: null,
// // //     };
// // //   }

// // //   async getUserById(creator: CreatorContext, targetUserId: string) {
// // //     const user = await this.getManageableUser(creator, targetUserId);
// // //     const role = (user as any).Role;

// // //     const [withLocations] = await this.attachLocations(creator.tenantId, [
// // //       {
// // //         id: user.id,
// // //         name: user.name,
// // //         username: user.username,
// // //         role: role.name,
// // //         isActive: user.isActive,
// // //       },
// // //     ]);

// // //     return {
// // //       ...withLocations,
// // //       createdAt: (user as any).createdAt,
// // //     };
// // //   }

// // //   async deactivateUser(creator: CreatorContext, targetUserId: string) {
// // //     this.assertNotSelf(creator, targetUserId, "deactivate");
// // //     const user = await this.getManageableUser(creator, targetUserId);
// // //     if (!user.isActive) {
// // //       throw new BadRequestError("User is already inactive");
// // //     }
// // //     const updated = await userRepository.updateForTenant(
// // //       creator.tenantId,
// // //       targetUserId,
// // //       {
// // //         isActive: false,
// // //       } as any,
// // //     );
// // //     // Phase 1A - end the person's sessions right now, not in 8 hours.
// // //     await userSessionService.revokeAllSessions(targetUserId);
// // //     return {
// // //       id: updated.id,
// // //       name: updated.name,
// // //       username: updated.username,
// // //       isActive: updated.isActive,
// // //     };
// // //   }

// // //   async reactivateUser(creator: CreatorContext, targetUserId: string) {
// // //     this.assertNotSelf(creator, targetUserId, "reactivate");
// // //     const user = await this.getManageableUser(creator, targetUserId);
// // //     if (user.isActive) {
// // //       throw new BadRequestError("User is already active");
// // //     }
// // //     const updated = await userRepository.updateForTenant(
// // //       creator.tenantId,
// // //       targetUserId,
// // //       {
// // //         isActive: true,
// // //       } as any,
// // //     );
// // //     userSessionService.forgetUser(targetUserId);
// // //     return {
// // //       id: updated.id,
// // //       name: updated.name,
// // //       username: updated.username,
// // //       isActive: updated.isActive,
// // //     };
// // //   }

// // //   async deleteUser(creator: CreatorContext, targetUserId: string) {
// // //     this.assertNotSelf(creator, targetUserId, "delete");
// // //     if (creator.role !== "tenant_super_admin") {
// // //       throw new ForbiddenError(
// // //         "Only a tenant super admin can remove a staff member",
// // //       );
// // //     }
// // //     const user = await userRepository.findByIdForTenant(
// // //       creator.tenantId,
// // //       targetUserId,
// // //     );
// // //     if (!user) {
// // //       throw new NotFoundError("User not found");
// // //     }
// // //     await userRepository.deleteForTenant(creator.tenantId, targetUserId);
// // //     userSessionService.forgetUser(targetUserId);
// // //   }

// // //   private async getManageableUser(
// // //     creator: CreatorContext,
// // //     targetUserId: string,
// // //   ) {
// // //     const user = await userRepository.findByIdForTenant(
// // //       creator.tenantId,
// // //       targetUserId,
// // //       {
// // //         include: [{ model: Role }],
// // //       },
// // //     );
// // //     if (!user) {
// // //       throw new NotFoundError("User not found");
// // //     }

// // //     if (creator.role === "location_admin") {
// // //       const role = (user as any).Role;
// // //       if (role.name !== "cashier") {
// // //         throw new ForbiddenError("Location admins can only manage cashiers");
// // //       }
// // //       const targetLocationIds =
// // //         await userRepository.getLocationIds(targetUserId);
// // //       const managesThisUser = targetLocationIds.some((id) =>
// // //         creator.locationIds.includes(id),
// // //       );
// // //       if (!managesThisUser) {
// // //         throw new ForbiddenError(
// // //           "You can only manage users assigned to your own branches",
// // //         );
// // //       }
// // //     }

// // //     return user;
// // //   }
// // // }

// // // export default new UserService();

// // import {
// //   canManageRole,
// //   isRoleAvailableForTenant,
// //   isRoleEnabled,
// //   getRoleDefinition,
// // } from "../constants/roles.registry";
// // import userPermissionRepository from "../repositories/userPermission.repository";
// // import Tenant from "../db/models/tenant";
// // import User from "../db/models/user";
// // import bcrypt from "bcryptjs";
// // import { userRepository } from "../repositories/user.repository";
// // import roleRepository from "../repositories/role.repository";
// // import { LocationRepository } from "../repositories/location.repository";
// // import { CreateUserDTO, UpdateUserDTO } from "../dto/user.dto";
// // import {
// //   BadRequestError,
// //   NotFoundError,
// //   ConflictError,
// //   ForbiddenError,
// // } from "../utils/errors/app.error";
// // import UserLocation from "../db/models/userLocation";
// // import Role from "../db/models/role";
// // import userSessionService from "./userSession.service";

// // const locationRepository = new LocationRepository();

// // interface CreatorContext {
// //   tenantId: string;
// //   userId: string; // NEW - needed to detect "acting on your own account"
// //   role: string;
// //   locationIds: string[];
// // }

// // interface ListUsersOptions {
// //   page?: number;
// //   pageSize?: number;
// // }

// // class UserService {
// //   private async attachLocations<T extends { id: string }>(
// //     tenantId: string,
// //     users: T[],
// //   ): Promise<(T & { locations: { id: string; name: string }[] })[]> {
// //     const userIds = users.map((u) => u.id);
// //     const locationIdsByUser =
// //       await userRepository.getLocationIdsForUsers(userIds);
// //     const allLocationIds = [
// //       ...new Set(Object.values(locationIdsByUser).flat()),
// //     ];

// //     const locations = allLocationIds.length
// //       ? await locationRepository.findAllForTenant(tenantId, {
// //           where: { id: allLocationIds },
// //         } as any)
// //       : [];

// //     const locationById = new Map(
// //       locations.map((l: any) => [l.id, { id: l.id, name: l.name }]),
// //     );

// //     return users.map((u) => ({
// //       ...u,
// //       locations: (locationIdsByUser[u.id] ?? [])
// //         .map((id) => locationById.get(id))
// //         .filter(Boolean) as { id: string; name: string }[],
// //     }));
// //   }

// //   // Shared guard - a manager can never deactivate/reactivate/delete/edit
// //   // their own account through the staff-management screen. This runs on
// //   // the backend regardless of what the frontend hides, since the frontend
// //   // check alone is never sufficient.
// //   private assertNotSelf(
// //     creator: CreatorContext,
// //     targetUserId: string,
// //     action: string,
// //   ) {
// //     if (creator.userId === targetUserId) {
// //       throw new ForbiddenError(
// //         `You cannot ${action} your own account from here`,
// //       );
// //     }
// //   }

// //   async createUser(creator: CreatorContext, data: CreateUserDTO) {
// //     await this.assertRoleAssignable(creator.tenantId, data.role);
// //     if (creator.role !== "tenant_super_admin") {
// //       if (!canManageRole(creator.role, data.role)) {
// //         throw new ForbiddenError(
// //           creator.role === "location_admin"
// //             ? "Location admins can only create cashiers"
// //             : "You can only create users below your own level",
// //         );
// //       }
// //       const notOwned = data.locationIds.filter(
// //         (id) => !creator.locationIds.includes(id),
// //       );
// //       if (notOwned.length > 0) {
// //         throw new ForbiddenError(
// //           "You can only assign users to branches you manage yourself",
// //         );
// //       }
// //     }

// //     const existing = await userRepository.findByUsernameWithRole(data.username);
// //     if (existing) {
// //       throw new ConflictError(`Username "${data.username}" is already taken`);
// //     }

// //     const role = await roleRepository.findByName(data.role);
// //     if (!role) {
// //       throw new NotFoundError(`Role "${data.role}" not found`);
// //     }

// //     for (const locationId of data.locationIds) {
// //       const location = await locationRepository.findByIdForTenant(
// //         creator.tenantId,
// //         locationId,
// //       );
// //       if (!location) {
// //         throw new BadRequestError(
// //           `Location ${locationId} not found for this tenant`,
// //         );
// //       }
// //     }

// //     const passwordHash = bcrypt.hashSync(data.password, 10);

// //     const user = await userRepository.createForTenant(creator.tenantId, {
// //       roleId: role.id,
// //       name: data.name,
// //       username: data.username,
// //       passwordHash,
// //       kioskLocked: data.kioskLocked ?? false, // NEW - default to false if not provided
// //     } as any);

// //     await UserLocation.bulkCreate(
// //       data.locationIds.map((locationId) => ({ userId: user.id, locationId })),
// //     );

// //     return {
// //       id: user.id,
// //       name: user.name,
// //       username: user.username,
// //       role: role.name,
// //       isActive: user.isActive,
// //       locationIds: data.locationIds,
// //     };
// //   }

// //   // NEW - the missing piece. Reuses getManageableUser for the same
// //   // permission model createUser/deactivateUser already enforce: a
// //   // location_admin can only touch cashiers on branches they themselves
// //   // manage, and can't elevate anyone's role beyond cashier.
// //   async updateUser(
// //     creator: CreatorContext,
// //     targetUserId: string,
// //     data: UpdateUserDTO,
// //   ) {
// //     this.assertNotSelf(creator, targetUserId, "edit");

// //     const user = await this.getManageableUser(creator, targetUserId);
// //     const currentRole = (user as any).Role;

// //     if (data.role) {
// //       await this.assertRoleAssignable(creator.tenantId, data.role);
// //     }
// //     if (creator.role !== "tenant_super_admin") {
// //       if (data.locationIds) {
// //         const notOwned = data.locationIds.filter(
// //           (id) => !creator.locationIds.includes(id),
// //         );
// //         if (notOwned.length > 0) {
// //           throw new ForbiddenError(
// //             "You can only assign users to branches you manage yourself",
// //           );
// //         }
// //       }
// //       if (data.role && !canManageRole(creator.role, data.role)) {
// //         throw new ForbiddenError(
// //           creator.role === "location_admin"
// //             ? "Location admins can only manage cashiers"
// //             : "You can only assign roles below your own level",
// //         );
// //       }
// //     }

// //     if (data.username && data.username !== user.username) {
// //       const existing = await userRepository.findByUsernameWithRole(
// //         data.username,
// //       );
// //       if (existing && existing.id !== targetUserId) {
// //         throw new ConflictError(`Username "${data.username}" is already taken`);
// //       }
// //     }

// //     const updates: Record<string, unknown> = {};
// //     if (data.name) updates.name = data.name;
// //     if (data.username) updates.username = data.username;
// //     if (data.password)
// //       updates.passwordHash = bcrypt.hashSync(data.password, 10);

// //     let newRoleName = currentRole.name;
// //     if (data.role) {
// //       const newRole = await roleRepository.findByName(data.role);
// //       if (!newRole) {
// //         throw new NotFoundError(`Role "${data.role}" not found`);
// //       }
// //       updates.roleId = newRole.id;
// //       newRoleName = newRole.name;
// //     }

// //     const updated = await userRepository.updateForTenant(
// //       creator.tenantId,
// //       targetUserId,
// //       updates as any,
// //     );

// //     if (data.locationIds) {
// //       for (const locationId of data.locationIds) {
// //         const location = await locationRepository.findByIdForTenant(
// //           creator.tenantId,
// //           locationId,
// //         );
// //         if (!location) {
// //           throw new BadRequestError(
// //             `Location ${locationId} not found for this tenant`,
// //           );
// //         }
// //       }
// //       await UserLocation.destroy({ where: { userId: targetUserId } });
// //       await UserLocation.bulkCreate(
// //         data.locationIds.map((locationId) => ({
// //           userId: targetUserId,
// //           locationId,
// //         })),
// //       );
// //     }

// //     // Phase 1A - a changed password, role or branch list means the person's
// //     // existing sessions (token baked with the OLD role/branches) must end.
// //     if (
// //       data.password ||
// //       (data.role && data.role !== currentRole.name) ||
// //       data.locationIds
// //     ) {
// //       await userSessionService.revokeAllSessions(targetUserId);
// //     }

// //     const [withLocations] = await this.attachLocations(creator.tenantId, [
// //       {
// //         id: updated!.id,
// //         name: updated!.name,
// //         username: updated!.username,
// //         role: newRoleName,
// //         isActive: updated!.isActive,
// //       },
// //     ]);

// //     return withLocations;
// //   }

// //   async listUsers(creator: CreatorContext, options: ListUsersOptions = {}) {
// //     if (creator.role === "tenant_super_admin") {
// //       const page = options.page ?? 1;
// //       const pageSize = options.pageSize ?? 20;

// //       const { rows, count } = await userRepository.findAndCountForTenant(
// //         creator.tenantId,
// //         {
// //           include: [{ model: Role }],
// //           limit: pageSize,
// //           offset: (page - 1) * pageSize,
// //           order: [["createdAt", "DESC"]],
// //         },
// //       );

// //       const baseUsers = rows.map((user) => ({
// //         id: user.id,
// //         name: user.name,
// //         username: user.username,
// //         role: (user as any).Role.name,
// //         isActive: user.isActive,
// //       }));

// //       return {
// //         users: await this.attachLocations(creator.tenantId, baseUsers),
// //         pagination: {
// //           page,
// //           pageSize,
// //           total: count,
// //           totalPages: Math.ceil(count / pageSize),
// //         },
// //       };
// //     }

// //     const users = await userRepository.findAllForLocationsWithRole(
// //       creator.tenantId,
// //       creator.locationIds,
// //     );

// //     const baseUsers = users.map((user) => ({
// //       id: user.id,
// //       name: user.name,
// //       username: user.username,
// //       role: (user as any).Role.name,
// //       isActive: user.isActive,
// //     }));

// //     return {
// //       users: await this.attachLocations(creator.tenantId, baseUsers),
// //       pagination: null,
// //     };
// //   }

// //   async getUserById(creator: CreatorContext, targetUserId: string) {
// //     const user = await this.getManageableUser(creator, targetUserId);
// //     const role = (user as any).Role;

// //     const [withLocations] = await this.attachLocations(creator.tenantId, [
// //       {
// //         id: user.id,
// //         name: user.name,
// //         username: user.username,
// //         role: role.name,
// //         isActive: user.isActive,
// //       },
// //     ]);

// //     return {
// //       ...withLocations,
// //       createdAt: (user as any).createdAt,
// //     };
// //   }

// //   async deactivateUser(creator: CreatorContext, targetUserId: string) {
// //     this.assertNotSelf(creator, targetUserId, "deactivate");
// //     const user = await this.getManageableUser(creator, targetUserId);
// //     if (!user.isActive) {
// //       throw new BadRequestError("User is already inactive");
// //     }
// //     const updated = await userRepository.updateForTenant(
// //       creator.tenantId,
// //       targetUserId,
// //       {
// //         isActive: false,
// //       } as any,
// //     );
// //     // Phase 1A - end the person's sessions right now, not in 8 hours.
// //     await userSessionService.revokeAllSessions(targetUserId);
// //     return {
// //       id: updated.id,
// //       name: updated.name,
// //       username: updated.username,
// //       isActive: updated.isActive,
// //     };
// //   }

// //   async reactivateUser(creator: CreatorContext, targetUserId: string) {
// //     this.assertNotSelf(creator, targetUserId, "reactivate");
// //     const user = await this.getManageableUser(creator, targetUserId);
// //     if (user.isActive) {
// //       throw new BadRequestError("User is already active");
// //     }
// //     const updated = await userRepository.updateForTenant(
// //       creator.tenantId,
// //       targetUserId,
// //       {
// //         isActive: true,
// //       } as any,
// //     );
// //     userSessionService.forgetUser(targetUserId);
// //     return {
// //       id: updated.id,
// //       name: updated.name,
// //       username: updated.username,
// //       isActive: updated.isActive,
// //     };
// //   }

// //   async deleteUser(creator: CreatorContext, targetUserId: string) {
// //     this.assertNotSelf(creator, targetUserId, "delete");
// //     if (creator.role !== "tenant_super_admin") {
// //       throw new ForbiddenError(
// //         "Only a tenant super admin can remove a staff member",
// //       );
// //     }
// //     const user = await userRepository.findByIdForTenant(
// //       creator.tenantId,
// //       targetUserId,
// //     );
// //     if (!user) {
// //       throw new NotFoundError("User not found");
// //     }
// //     await userRepository.deleteForTenant(creator.tenantId, targetUserId);
// //     userSessionService.forgetUser(targetUserId);
// //     await userPermissionRepository.deleteForUser(targetUserId);
// //   }

// //   // Phase 1C - the four original roles are always assignable (as before). A
// //   // newer role (Controller...) must be switched on AND be allowed for this
// //   // kind of company, so nobody can create one before it is meant to exist.
// //   private async assertRoleAssignable(tenantId: string, roleKey: string) {
// //     if (roleKey === "location_admin" || roleKey === "cashier") return;
// //     if (!getRoleDefinition(roleKey) || !isRoleEnabled(roleKey)) {
// //       throw new BadRequestError("This role is not available yet");
// //     }
// //     const tenant = await Tenant.findByPk(tenantId);
// //     if (!tenant || !isRoleAvailableForTenant(roleKey, tenant.isInternal)) {
// //       throw new BadRequestError("This role is not available for your company");
// //     }
// //   }

// //   // Phase 1C - lets a manager end a lockout (too many wrong passwords)
// //   // instead of waiting for it to run out. Same rules as editing the person:
// //   // only people below you, only in your own branches, never yourself.
// //   async unlockUser(creator: CreatorContext, targetUserId: string) {
// //     this.assertNotSelf(creator, targetUserId, "unlock");
// //     await this.getManageableUser(creator, targetUserId);
// //     await User.update(
// //       { failedLoginCount: 0, lockedUntil: null },
// //       { where: { id: targetUserId, tenantId: creator.tenantId } },
// //     );
// //     return { id: targetUserId, unlocked: true };
// //   }

// //   private async getManageableUser(
// //     creator: CreatorContext,
// //     targetUserId: string,
// //   ) {
// //     const user = await userRepository.findByIdForTenant(
// //       creator.tenantId,
// //       targetUserId,
// //       {
// //         include: [{ model: Role }],
// //       },
// //     );
// //     if (!user) {
// //       throw new NotFoundError("User not found");
// //     }

// //     if (creator.role !== "tenant_super_admin") {
// //       const role = (user as any).Role;
// //       if (!canManageRole(creator.role, role.name)) {
// //         throw new ForbiddenError(
// //           creator.role === "location_admin"
// //             ? "Location admins can only manage cashiers"
// //             : "You can only manage users below your own level",
// //         );
// //       }
// //       const targetLocationIds =
// //         await userRepository.getLocationIds(targetUserId);
// //       const managesThisUser = targetLocationIds.some((id) =>
// //         creator.locationIds.includes(id),
// //       );
// //       if (!managesThisUser) {
// //         throw new ForbiddenError(
// //           "You can only manage users assigned to your own branches",
// //         );
// //       }
// //     }

// //     return user;
// //   }
// // }

// // export default new UserService();

// import {
//   canManageRole,
//   isRoleAvailableForTenant,
//   isRoleEnabled,
//   getRoleDefinition,
// } from "../constants/roles.registry";
// import userPermissionRepository from "../repositories/userPermission.repository";
// import Tenant from "../db/models/tenant";
// import User from "../db/models/user";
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
// import userSessionService from "./userSession.service";
// import { usernamesAreTenantScoped } from "../utils/usernameScope";
// import {
//   normalizeStaffUsername,
//   staffUsernameProblem,
//   loginIdFor,
//   usernameIdeas,
// } from "../utils/usernameRules";
// import auditLogService from "./auditLog.service";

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

// // Is this account locked out right now (too many wrong passwords)? A lock
// // that has already run out counts as NOT locked. `lockedUntil` is sent only
// // while it is still in the future, so the screen never shows a stale lock.
// function lockInfo(user: { lockedUntil?: Date | null }): {
//   isLocked: boolean;
//   lockedUntil: string | null;
// } {
//   const until = user.lockedUntil ? new Date(user.lockedUntil) : null;
//   const isLocked = !!until && until.getTime() > Date.now();
//   return { isLocked, lockedUntil: isLocked ? until!.toISOString() : null };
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

//   // NEW - the rules for a username someone is about to be given. Default
//   // ("global") mode: untouched, exactly as before. Per-company mode: trimmed,
//   // lower-case, simple characters, no "@" (that is the Login ID separator).
//   private prepareStaffUsername(raw: string): string {
//     if (!usernamesAreTenantScoped()) return raw;
//     const username = normalizeStaffUsername(raw);
//     const problem = staffUsernameProblem(username);
//     if (problem) throw new BadRequestError(problem);
//     return username;
//   }

//   // NEW - "is this username free in my company?" for the staff form.
//   async checkUsernameAvailable(creator: CreatorContext, raw: string) {
//     const username = usernamesAreTenantScoped()
//       ? normalizeStaffUsername(raw)
//       : String(raw ?? "").trim();
//     const tenantRow = await Tenant.findByPk(creator.tenantId, {
//       attributes: ["slug"],
//     });
//     const companyCode = tenantRow?.slug ?? null;
//     if (username.length < 3) {
//       return {
//         available: false,
//         username,
//         reason: "Login ID must be at least 3 characters",
//       };
//     }
//     if (usernamesAreTenantScoped()) {
//       const problem = staffUsernameProblem(username);
//       if (problem) return { available: false, username, reason: problem };
//     }
//     if (await userRepository.usernameTaken(username, creator.tenantId)) {
//       return {
//         available: false,
//         username,
//         reason: usernamesAreTenantScoped()
//           ? "Already used in your company"
//           : "Already taken",
//       };
//     }
//     return {
//       available: true,
//       username,
//       loginId: loginIdFor(username, companyCode),
//     };
//   }

//   // NEW - a few free usernames made from the person's name, each with the
//   // Login ID they would sign in with ("Ravi Kumar" -> ravi, ravi.kumar, ...).
//   async suggestUsernames(creator: CreatorContext, fullName: string) {
//     const tenantRow = await Tenant.findByPk(creator.tenantId, {
//       attributes: ["slug"],
//     });
//     const companyCode = tenantRow?.slug ?? null;
//     const ideas = usernameIdeas(fullName);
//     const free: string[] = [];
//     const wanted = 4;
//     for (const idea of ideas) {
//       if (free.length >= wanted) break;
//       if (!(await userRepository.usernameTaken(idea, creator.tenantId))) {
//         free.push(idea);
//       }
//     }
//     // Everything obvious is taken ("ravi" already exists): number the best one.
//     for (let n = 2; ideas[0] && free.length < wanted && n < 50; n++) {
//       const numbered = `${ideas[0]}${n}`;
//       if (
//         numbered.length <= 50 &&
//         !free.includes(numbered) &&
//         !(await userRepository.usernameTaken(numbered, creator.tenantId))
//       ) {
//         free.push(numbered);
//       }
//     }
//     return {
//       companyCode,
//       suggestions: free.map((username) => ({
//         username,
//         loginId: loginIdFor(username, companyCode),
//       })),
//     };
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
//     await this.assertRoleAssignable(creator.tenantId, data.role);
//     if (creator.role !== "tenant_super_admin") {
//       if (!canManageRole(creator.role, data.role)) {
//         throw new ForbiddenError(
//           creator.role === "location_admin"
//             ? "Location admins can only create cashiers"
//             : "You can only create users below your own level",
//         );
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

//     // CHANGED - same rule as before ("global" by default); only becomes
//     // per-company when USERNAME_SCOPE=tenant. In that mode a NEW username is
//     // also tidied (lower-case) and must be simple (letters, numbers, . - _).
//     const username = this.prepareStaffUsername(data.username);
//     if (await userRepository.usernameTaken(username, creator.tenantId)) {
//       throw new ConflictError(`Login ID "${username}" is already taken`);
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
//       username,
//       passwordHash,
//       kioskLocked: data.kioskLocked ?? false, // NEW - default to false if not provided
//     } as any);

//     await UserLocation.bulkCreate(
//       data.locationIds.map((locationId) => ({ userId: user.id, locationId })),
//     );

//     await this.audit(
//       creator,
//       "create",
//       { id: user.id, name: user.name },
//       `Created ${getRoleDefinition(role.name)?.label ?? role.name} account "${user.name}"`,
//       {
//         username: user.username,
//         role: role.name,
//         locationIds: data.locationIds,
//       },
//     );

//     // NEW - what this person types at sign-in, e.g. "ravi@gameon".
//     const tenantRow = await Tenant.findByPk(creator.tenantId, {
//       attributes: ["slug"],
//     });
//     return {
//       id: user.id,
//       name: user.name,
//       username: user.username,
//       loginId: loginIdFor(user.username, tenantRow?.slug),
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

//     if (data.role) {
//       await this.assertRoleAssignable(creator.tenantId, data.role);
//     }
//     if (creator.role !== "tenant_super_admin") {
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
//       if (data.role && !canManageRole(creator.role, data.role)) {
//         throw new ForbiddenError(
//           creator.role === "location_admin"
//             ? "Location admins can only manage cashiers"
//             : "You can only assign roles below your own level",
//         );
//       }
//     }

//     // A changed username goes through the same rules as a new one; an
//     // unchanged one (the edit form sends it back as-is) is never re-checked,
//     // so old usernames keep working.
//     let changedUsername: string | undefined;
//     if (data.username && data.username !== user.username) {
//       changedUsername = this.prepareStaffUsername(data.username);
//       if (
//         await userRepository.usernameTaken(
//           changedUsername,
//           user.tenantId,
//           targetUserId,
//         )
//       ) {
//         throw new ConflictError(
//           `Username "${changedUsername}" is already taken`,
//         );
//       }
//     }

//     const updates: Record<string, unknown> = {};
//     if (data.name) updates.name = data.name;
//     if (data.username) updates.username = changedUsername ?? data.username;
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

//     // Phase 1A - a changed password, role or branch list means the person's
//     // existing sessions (token baked with the OLD role/branches) must end.
//     if (
//       data.password ||
//       (data.role && data.role !== currentRole.name) ||
//       data.locationIds
//     ) {
//       await userSessionService.revokeAllSessions(targetUserId);
//     }

//     const roleChanged = !!data.role && data.role !== currentRole.name;
//     await this.audit(
//       creator,
//       "update",
//       { id: targetUserId, name: updated!.name },
//       roleChanged
//         ? `Changed role of "${updated!.name}" from ${currentRole.name} to ${newRoleName}`
//         : `Updated account "${updated!.name}"`,
//       {
//         fields: Object.keys(updates).map((k) =>
//           k === "passwordHash" ? "password" : k === "roleId" ? "role" : k,
//         ),
//         locationsChanged: !!data.locationIds,
//         fromRole: currentRole.name,
//         toRole: newRoleName,
//       },
//     );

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
//     // NEW - what each person types to sign in ("ravi@gameon"), so the owner
//     // or manager can read it off the Staff screen. A legacy username that
//     // already contains "@" (e.g. "aarti@gameon") works as-is, so it is shown
//     // as-is.
//     const tenantRow = await Tenant.findByPk(creator.tenantId, {
//       attributes: ["slug"],
//     });
//     const companyCode = tenantRow?.slug ?? null;
//     const loginIdOf = (username: string) =>
//       username.includes("@") ? username : loginIdFor(username, companyCode);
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
//         loginId: loginIdOf(user.username),
//         ...lockInfo(user),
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
//       loginId: loginIdOf(user.username),
//       ...lockInfo(user),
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
//     // Phase 1A - end the person's sessions right now, not in 8 hours.
//     await userSessionService.revokeAllSessions(targetUserId);
//     await this.audit(
//       creator,
//       "update",
//       { id: targetUserId, name: updated.name },
//       `Deactivated account "${updated.name}"`,
//       { change: "deactivated" },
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
//     userSessionService.forgetUser(targetUserId);
//     await this.audit(
//       creator,
//       "update",
//       { id: targetUserId, name: updated.name },
//       `Reactivated account "${updated.name}"`,
//       { change: "reactivated" },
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
//     try {
//       await userRepository.deleteForTenant(creator.tenantId, targetUserId);
//     } catch (err: any) {
//       if (err?.name === "SequelizeForeignKeyConstraintError") {
//         throw new BadRequestError(
//           "This person has sign-in or activity history and cannot be deleted. Deactivate the account instead.",
//         );
//       }
//       throw err;
//     }
//     userSessionService.forgetUser(targetUserId);
//     await userPermissionRepository.deleteForUser(targetUserId);
//     await this.audit(
//       creator,
//       "delete",
//       { id: targetUserId, name: (user as any).name },
//       `Removed account "${(user as any).name}"`,
//       { username: (user as any).username },
//     );
//   }

//   // Phase 1C - the four original roles are always assignable (as before). A
//   // newer role (Controller...) must be switched on AND be allowed for this
//   // kind of company, so nobody can create one before it is meant to exist.
//   // Best-effort trail of who changed which account. Never throws.
//   private async audit(
//     creator: CreatorContext,
//     action: "create" | "update" | "delete",
//     target: { id: string; name?: string | null },
//     summary: string,
//     meta?: Record<string, unknown>,
//   ) {
//     await auditLogService.log({
//       tenantId: creator.tenantId,
//       actorId: creator.userId,
//       actorRole: creator.role,
//       action,
//       entityType: "user",
//       entityId: target.id,
//       summary,
//       meta: { targetName: target.name ?? null, ...(meta ?? {}) },
//     });
//   }

//   private async assertRoleAssignable(tenantId: string, roleKey: string) {
//     if (roleKey === "location_admin" || roleKey === "cashier") return;
//     if (!getRoleDefinition(roleKey) || !isRoleEnabled(roleKey)) {
//       throw new BadRequestError("This role is not available yet");
//     }
//     const tenant = await Tenant.findByPk(tenantId);
//     if (!tenant || !isRoleAvailableForTenant(roleKey, tenant.isInternal)) {
//       throw new BadRequestError("This role is not available for your company");
//     }
//   }

//   // Phase 1C - lets a manager end a lockout (too many wrong passwords)
//   // instead of waiting for it to run out. Same rules as editing the person:
//   // only people below you, only in your own branches, never yourself.
//   async unlockUser(creator: CreatorContext, targetUserId: string) {
//     this.assertNotSelf(creator, targetUserId, "unlock");
//     const target = await this.getManageableUser(creator, targetUserId);
//     // Nothing to undo (not locked, no wrong-password count): do nothing and
//     // write no audit line, so repeated clicks can't fill the trail.
//     const { isLocked } = lockInfo(target);
//     if (!isLocked && !((target as any).failedLoginCount > 0)) {
//       return { id: targetUserId, unlocked: false, wasLocked: false };
//     }
//     await User.update(
//       { failedLoginCount: 0, lockedUntil: null },
//       { where: { id: targetUserId, tenantId: creator.tenantId } },
//     );
//     await this.audit(
//       creator,
//       "update",
//       { id: targetUserId, name: (target as any).name },
//       `Unlocked account "${(target as any).name}"`,
//       { change: "unlocked" },
//     );
//     return { id: targetUserId, unlocked: true, wasLocked: isLocked };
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

//     if (creator.role !== "tenant_super_admin") {
//       const role = (user as any).Role;
//       if (!canManageRole(creator.role, role.name)) {
//         throw new ForbiddenError(
//           creator.role === "location_admin"
//             ? "Location admins can only manage cashiers"
//             : "You can only manage users below your own level",
//         );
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

// // // // // import bcrypt from "bcryptjs";
// // // // // import { userRepository } from "../repositories/user.repository";
// // // // // import roleRepository from "../repositories/role.repository";
// // // // // import { LocationRepository } from "../repositories/location.repository";
// // // // // import { CreateUserDTO, UpdateUserDTO } from "../dto/user.dto";
// // // // // import {
// // // // //   BadRequestError,
// // // // //   NotFoundError,
// // // // //   ConflictError,
// // // // //   ForbiddenError,
// // // // // } from "../utils/errors/app.error";
// // // // // import UserLocation from "../db/models/userLocation";
// // // // // import Role from "../db/models/role";

// // // // // const locationRepository = new LocationRepository();

// // // // // interface CreatorContext {
// // // // //   tenantId: string;
// // // // //   userId: string; // NEW - needed to detect "acting on your own account"
// // // // //   role: string;
// // // // //   locationIds: string[];
// // // // // }

// // // // // interface ListUsersOptions {
// // // // //   page?: number;
// // // // //   pageSize?: number;
// // // // // }

// // // // // class UserService {
// // // // //   private async attachLocations<T extends { id: string }>(
// // // // //     tenantId: string,
// // // // //     users: T[],
// // // // //   ): Promise<(T & { locations: { id: string; name: string }[] })[]> {
// // // // //     const userIds = users.map((u) => u.id);
// // // // //     const locationIdsByUser =
// // // // //       await userRepository.getLocationIdsForUsers(userIds);
// // // // //     const allLocationIds = [
// // // // //       ...new Set(Object.values(locationIdsByUser).flat()),
// // // // //     ];

// // // // //     const locations = allLocationIds.length
// // // // //       ? await locationRepository.findAllForTenant(tenantId, {
// // // // //           where: { id: allLocationIds },
// // // // //         } as any)
// // // // //       : [];

// // // // //     const locationById = new Map(
// // // // //       locations.map((l: any) => [l.id, { id: l.id, name: l.name }]),
// // // // //     );

// // // // //     return users.map((u) => ({
// // // // //       ...u,
// // // // //       locations: (locationIdsByUser[u.id] ?? [])
// // // // //         .map((id) => locationById.get(id))
// // // // //         .filter(Boolean) as { id: string; name: string }[],
// // // // //     }));
// // // // //   }

// // // // //   // Shared guard - a manager can never deactivate/reactivate/delete/edit
// // // // //   // their own account through the staff-management screen. This runs on
// // // // //   // the backend regardless of what the frontend hides, since the frontend
// // // // //   // check alone is never sufficient.
// // // // //   private assertNotSelf(
// // // // //     creator: CreatorContext,
// // // // //     targetUserId: string,
// // // // //     action: string,
// // // // //   ) {
// // // // //     if (creator.userId === targetUserId) {
// // // // //       throw new ForbiddenError(
// // // // //         `You cannot ${action} your own account from here`,
// // // // //       );
// // // // //     }
// // // // //   }

// // // // //   async createUser(creator: CreatorContext, data: CreateUserDTO) {
// // // // //     if (creator.role === "location_admin") {
// // // // //       if (data.role !== "cashier") {
// // // // //         throw new ForbiddenError("Location admins can only create cashiers");
// // // // //       }
// // // // //       const notOwned = data.locationIds.filter(
// // // // //         (id) => !creator.locationIds.includes(id),
// // // // //       );
// // // // //       if (notOwned.length > 0) {
// // // // //         throw new ForbiddenError(
// // // // //           "You can only assign users to branches you manage yourself",
// // // // //         );
// // // // //       }
// // // // //     }

// // // // //     const existing = await userRepository.findByUsernameWithRole(data.username);
// // // // //     if (existing) {
// // // // //       throw new ConflictError(`Username "${data.username}" is already taken`);
// // // // //     }

// // // // //     const role = await roleRepository.findByName(data.role);
// // // // //     if (!role) {
// // // // //       throw new NotFoundError(`Role "${data.role}" not found`);
// // // // //     }

// // // // //     for (const locationId of data.locationIds) {
// // // // //       const location = await locationRepository.findByIdForTenant(
// // // // //         creator.tenantId,
// // // // //         locationId,
// // // // //       );
// // // // //       if (!location) {
// // // // //         throw new BadRequestError(
// // // // //           `Location ${locationId} not found for this tenant`,
// // // // //         );
// // // // //       }
// // // // //     }

// // // // //     const passwordHash = bcrypt.hashSync(data.password, 10);

// // // // //     const user = await userRepository.createForTenant(creator.tenantId, {
// // // // //       roleId: role.id,
// // // // //       name: data.name,
// // // // //       username: data.username,
// // // // //       passwordHash,
// // // // //       kioskLocked: data.kioskLocked ?? false, // NEW - default to false if not provided
// // // // //     } as any);

// // // // //     await UserLocation.bulkCreate(
// // // // //       data.locationIds.map((locationId) => ({ userId: user.id, locationId })),
// // // // //     );

// // // // //     return {
// // // // //       id: user.id,
// // // // //       name: user.name,
// // // // //       username: user.username,
// // // // //       role: role.name,
// // // // //       isActive: user.isActive,
// // // // //       locationIds: data.locationIds,
// // // // //     };
// // // // //   }

// // // // //   // NEW - the missing piece. Reuses getManageableUser for the same
// // // // //   // permission model createUser/deactivateUser already enforce: a
// // // // //   // location_admin can only touch cashiers on branches they themselves
// // // // //   // manage, and can't elevate anyone's role beyond cashier.
// // // // //   async updateUser(
// // // // //     creator: CreatorContext,
// // // // //     targetUserId: string,
// // // // //     data: UpdateUserDTO,
// // // // //   ) {
// // // // //     this.assertNotSelf(creator, targetUserId, "edit");

// // // // //     const user = await this.getManageableUser(creator, targetUserId);
// // // // //     const currentRole = (user as any).Role;

// // // // //     if (creator.role === "location_admin") {
// // // // //       if (data.locationIds) {
// // // // //         const notOwned = data.locationIds.filter(
// // // // //           (id) => !creator.locationIds.includes(id),
// // // // //         );
// // // // //         if (notOwned.length > 0) {
// // // // //           throw new ForbiddenError(
// // // // //             "You can only assign users to branches you manage yourself",
// // // // //           );
// // // // //         }
// // // // //       }
// // // // //       if (data.role && data.role !== "cashier") {
// // // // //         throw new ForbiddenError("Location admins can only manage cashiers");
// // // // //       }
// // // // //     }

// // // // //     if (data.username && data.username !== user.username) {
// // // // //       const existing = await userRepository.findByUsernameWithRole(
// // // // //         data.username,
// // // // //       );
// // // // //       if (existing && existing.id !== targetUserId) {
// // // // //         throw new ConflictError(`Username "${data.username}" is already taken`);
// // // // //       }
// // // // //     }

// // // // //     const updates: Record<string, unknown> = {};
// // // // //     if (data.name) updates.name = data.name;
// // // // //     if (data.username) updates.username = data.username;
// // // // //     if (data.password)
// // // // //       updates.passwordHash = bcrypt.hashSync(data.password, 10);

// // // // //     let newRoleName = currentRole.name;
// // // // //     if (data.role) {
// // // // //       const newRole = await roleRepository.findByName(data.role);
// // // // //       if (!newRole) {
// // // // //         throw new NotFoundError(`Role "${data.role}" not found`);
// // // // //       }
// // // // //       updates.roleId = newRole.id;
// // // // //       newRoleName = newRole.name;
// // // // //     }

// // // // //     const updated = await userRepository.updateForTenant(
// // // // //       creator.tenantId,
// // // // //       targetUserId,
// // // // //       updates as any,
// // // // //     );

// // // // //     if (data.locationIds) {
// // // // //       for (const locationId of data.locationIds) {
// // // // //         const location = await locationRepository.findByIdForTenant(
// // // // //           creator.tenantId,
// // // // //           locationId,
// // // // //         );
// // // // //         if (!location) {
// // // // //           throw new BadRequestError(
// // // // //             `Location ${locationId} not found for this tenant`,
// // // // //           );
// // // // //         }
// // // // //       }
// // // // //       await UserLocation.destroy({ where: { userId: targetUserId } });
// // // // //       await UserLocation.bulkCreate(
// // // // //         data.locationIds.map((locationId) => ({
// // // // //           userId: targetUserId,
// // // // //           locationId,
// // // // //         })),
// // // // //       );
// // // // //     }

// // // // //     const [withLocations] = await this.attachLocations(creator.tenantId, [
// // // // //       {
// // // // //         id: updated!.id,
// // // // //         name: updated!.name,
// // // // //         username: updated!.username,
// // // // //         role: newRoleName,
// // // // //         isActive: updated!.isActive,
// // // // //       },
// // // // //     ]);

// // // // //     return withLocations;
// // // // //   }

// // // // //   async listUsers(creator: CreatorContext, options: ListUsersOptions = {}) {
// // // // //     if (creator.role === "tenant_super_admin") {
// // // // //       const page = options.page ?? 1;
// // // // //       const pageSize = options.pageSize ?? 20;

// // // // //       const { rows, count } = await userRepository.findAndCountForTenant(
// // // // //         creator.tenantId,
// // // // //         {
// // // // //           include: [{ model: Role }],
// // // // //           limit: pageSize,
// // // // //           offset: (page - 1) * pageSize,
// // // // //           order: [["createdAt", "DESC"]],
// // // // //         },
// // // // //       );

// // // // //       const baseUsers = rows.map((user) => ({
// // // // //         id: user.id,
// // // // //         name: user.name,
// // // // //         username: user.username,
// // // // //         role: (user as any).Role.name,
// // // // //         isActive: user.isActive,
// // // // //       }));

// // // // //       return {
// // // // //         users: await this.attachLocations(creator.tenantId, baseUsers),
// // // // //         pagination: {
// // // // //           page,
// // // // //           pageSize,
// // // // //           total: count,
// // // // //           totalPages: Math.ceil(count / pageSize),
// // // // //         },
// // // // //       };
// // // // //     }

// // // // //     const users = await userRepository.findAllForLocationsWithRole(
// // // // //       creator.tenantId,
// // // // //       creator.locationIds,
// // // // //     );

// // // // //     const baseUsers = users.map((user) => ({
// // // // //       id: user.id,
// // // // //       name: user.name,
// // // // //       username: user.username,
// // // // //       role: (user as any).Role.name,
// // // // //       isActive: user.isActive,
// // // // //     }));

// // // // //     return {
// // // // //       users: await this.attachLocations(creator.tenantId, baseUsers),
// // // // //       pagination: null,
// // // // //     };
// // // // //   }

// // // // //   async getUserById(creator: CreatorContext, targetUserId: string) {
// // // // //     const user = await this.getManageableUser(creator, targetUserId);
// // // // //     const role = (user as any).Role;

// // // // //     const [withLocations] = await this.attachLocations(creator.tenantId, [
// // // // //       {
// // // // //         id: user.id,
// // // // //         name: user.name,
// // // // //         username: user.username,
// // // // //         role: role.name,
// // // // //         isActive: user.isActive,
// // // // //       },
// // // // //     ]);

// // // // //     return {
// // // // //       ...withLocations,
// // // // //       createdAt: (user as any).createdAt,
// // // // //     };
// // // // //   }

// // // // //   async deactivateUser(creator: CreatorContext, targetUserId: string) {
// // // // //     this.assertNotSelf(creator, targetUserId, "deactivate");
// // // // //     const user = await this.getManageableUser(creator, targetUserId);
// // // // //     if (!user.isActive) {
// // // // //       throw new BadRequestError("User is already inactive");
// // // // //     }
// // // // //     const updated = await userRepository.updateForTenant(
// // // // //       creator.tenantId,
// // // // //       targetUserId,
// // // // //       {
// // // // //         isActive: false,
// // // // //       } as any,
// // // // //     );
// // // // //     return {
// // // // //       id: updated.id,
// // // // //       name: updated.name,
// // // // //       username: updated.username,
// // // // //       isActive: updated.isActive,
// // // // //     };
// // // // //   }

// // // // //   async reactivateUser(creator: CreatorContext, targetUserId: string) {
// // // // //     this.assertNotSelf(creator, targetUserId, "reactivate");
// // // // //     const user = await this.getManageableUser(creator, targetUserId);
// // // // //     if (user.isActive) {
// // // // //       throw new BadRequestError("User is already active");
// // // // //     }
// // // // //     const updated = await userRepository.updateForTenant(
// // // // //       creator.tenantId,
// // // // //       targetUserId,
// // // // //       {
// // // // //         isActive: true,
// // // // //       } as any,
// // // // //     );
// // // // //     return {
// // // // //       id: updated.id,
// // // // //       name: updated.name,
// // // // //       username: updated.username,
// // // // //       isActive: updated.isActive,
// // // // //     };
// // // // //   }

// // // // //   async deleteUser(creator: CreatorContext, targetUserId: string) {
// // // // //     this.assertNotSelf(creator, targetUserId, "delete");
// // // // //     if (creator.role !== "tenant_super_admin") {
// // // // //       throw new ForbiddenError(
// // // // //         "Only a tenant super admin can remove a staff member",
// // // // //       );
// // // // //     }
// // // // //     const user = await userRepository.findByIdForTenant(
// // // // //       creator.tenantId,
// // // // //       targetUserId,
// // // // //     );
// // // // //     if (!user) {
// // // // //       throw new NotFoundError("User not found");
// // // // //     }
// // // // //     await userRepository.deleteForTenant(creator.tenantId, targetUserId);
// // // // //   }

// // // // //   private async getManageableUser(
// // // // //     creator: CreatorContext,
// // // // //     targetUserId: string,
// // // // //   ) {
// // // // //     const user = await userRepository.findByIdForTenant(
// // // // //       creator.tenantId,
// // // // //       targetUserId,
// // // // //       {
// // // // //         include: [{ model: Role }],
// // // // //       },
// // // // //     );
// // // // //     if (!user) {
// // // // //       throw new NotFoundError("User not found");
// // // // //     }

// // // // //     if (creator.role === "location_admin") {
// // // // //       const role = (user as any).Role;
// // // // //       if (role.name !== "cashier") {
// // // // //         throw new ForbiddenError("Location admins can only manage cashiers");
// // // // //       }
// // // // //       const targetLocationIds =
// // // // //         await userRepository.getLocationIds(targetUserId);
// // // // //       const managesThisUser = targetLocationIds.some((id) =>
// // // // //         creator.locationIds.includes(id),
// // // // //       );
// // // // //       if (!managesThisUser) {
// // // // //         throw new ForbiddenError(
// // // // //           "You can only manage users assigned to your own branches",
// // // // //         );
// // // // //       }
// // // // //     }

// // // // //     return user;
// // // // //   }
// // // // // }

// // // // // export default new UserService();

// // // // import bcrypt from "bcryptjs";
// // // // import { userRepository } from "../repositories/user.repository";
// // // // import roleRepository from "../repositories/role.repository";
// // // // import { LocationRepository } from "../repositories/location.repository";
// // // // import { CreateUserDTO, UpdateUserDTO } from "../dto/user.dto";
// // // // import {
// // // //   BadRequestError,
// // // //   NotFoundError,
// // // //   ConflictError,
// // // //   ForbiddenError,
// // // // } from "../utils/errors/app.error";
// // // // import UserLocation from "../db/models/userLocation";
// // // // import Role from "../db/models/role";
// // // // import userSessionService from "./userSession.service";

// // // // const locationRepository = new LocationRepository();

// // // // interface CreatorContext {
// // // //   tenantId: string;
// // // //   userId: string; // NEW - needed to detect "acting on your own account"
// // // //   role: string;
// // // //   locationIds: string[];
// // // // }

// // // // interface ListUsersOptions {
// // // //   page?: number;
// // // //   pageSize?: number;
// // // // }

// // // // class UserService {
// // // //   private async attachLocations<T extends { id: string }>(
// // // //     tenantId: string,
// // // //     users: T[],
// // // //   ): Promise<(T & { locations: { id: string; name: string }[] })[]> {
// // // //     const userIds = users.map((u) => u.id);
// // // //     const locationIdsByUser =
// // // //       await userRepository.getLocationIdsForUsers(userIds);
// // // //     const allLocationIds = [
// // // //       ...new Set(Object.values(locationIdsByUser).flat()),
// // // //     ];

// // // //     const locations = allLocationIds.length
// // // //       ? await locationRepository.findAllForTenant(tenantId, {
// // // //           where: { id: allLocationIds },
// // // //         } as any)
// // // //       : [];

// // // //     const locationById = new Map(
// // // //       locations.map((l: any) => [l.id, { id: l.id, name: l.name }]),
// // // //     );

// // // //     return users.map((u) => ({
// // // //       ...u,
// // // //       locations: (locationIdsByUser[u.id] ?? [])
// // // //         .map((id) => locationById.get(id))
// // // //         .filter(Boolean) as { id: string; name: string }[],
// // // //     }));
// // // //   }

// // // //   // Shared guard - a manager can never deactivate/reactivate/delete/edit
// // // //   // their own account through the staff-management screen. This runs on
// // // //   // the backend regardless of what the frontend hides, since the frontend
// // // //   // check alone is never sufficient.
// // // //   private assertNotSelf(
// // // //     creator: CreatorContext,
// // // //     targetUserId: string,
// // // //     action: string,
// // // //   ) {
// // // //     if (creator.userId === targetUserId) {
// // // //       throw new ForbiddenError(
// // // //         `You cannot ${action} your own account from here`,
// // // //       );
// // // //     }
// // // //   }

// // // //   async createUser(creator: CreatorContext, data: CreateUserDTO) {
// // // //     if (creator.role === "location_admin") {
// // // //       if (data.role !== "cashier") {
// // // //         throw new ForbiddenError("Location admins can only create cashiers");
// // // //       }
// // // //       const notOwned = data.locationIds.filter(
// // // //         (id) => !creator.locationIds.includes(id),
// // // //       );
// // // //       if (notOwned.length > 0) {
// // // //         throw new ForbiddenError(
// // // //           "You can only assign users to branches you manage yourself",
// // // //         );
// // // //       }
// // // //     }

// // // //     const existing = await userRepository.findByUsernameWithRole(data.username);
// // // //     if (existing) {
// // // //       throw new ConflictError(`Username "${data.username}" is already taken`);
// // // //     }

// // // //     const role = await roleRepository.findByName(data.role);
// // // //     if (!role) {
// // // //       throw new NotFoundError(`Role "${data.role}" not found`);
// // // //     }

// // // //     for (const locationId of data.locationIds) {
// // // //       const location = await locationRepository.findByIdForTenant(
// // // //         creator.tenantId,
// // // //         locationId,
// // // //       );
// // // //       if (!location) {
// // // //         throw new BadRequestError(
// // // //           `Location ${locationId} not found for this tenant`,
// // // //         );
// // // //       }
// // // //     }

// // // //     const passwordHash = bcrypt.hashSync(data.password, 10);

// // // //     const user = await userRepository.createForTenant(creator.tenantId, {
// // // //       roleId: role.id,
// // // //       name: data.name,
// // // //       username: data.username,
// // // //       passwordHash,
// // // //       kioskLocked: data.kioskLocked ?? false, // NEW - default to false if not provided
// // // //     } as any);

// // // //     await UserLocation.bulkCreate(
// // // //       data.locationIds.map((locationId) => ({ userId: user.id, locationId })),
// // // //     );

// // // //     return {
// // // //       id: user.id,
// // // //       name: user.name,
// // // //       username: user.username,
// // // //       role: role.name,
// // // //       isActive: user.isActive,
// // // //       locationIds: data.locationIds,
// // // //     };
// // // //   }

// // // //   // NEW - the missing piece. Reuses getManageableUser for the same
// // // //   // permission model createUser/deactivateUser already enforce: a
// // // //   // location_admin can only touch cashiers on branches they themselves
// // // //   // manage, and can't elevate anyone's role beyond cashier.
// // // //   async updateUser(
// // // //     creator: CreatorContext,
// // // //     targetUserId: string,
// // // //     data: UpdateUserDTO,
// // // //   ) {
// // // //     this.assertNotSelf(creator, targetUserId, "edit");

// // // //     const user = await this.getManageableUser(creator, targetUserId);
// // // //     const currentRole = (user as any).Role;

// // // //     if (creator.role === "location_admin") {
// // // //       if (data.locationIds) {
// // // //         const notOwned = data.locationIds.filter(
// // // //           (id) => !creator.locationIds.includes(id),
// // // //         );
// // // //         if (notOwned.length > 0) {
// // // //           throw new ForbiddenError(
// // // //             "You can only assign users to branches you manage yourself",
// // // //           );
// // // //         }
// // // //       }
// // // //       if (data.role && data.role !== "cashier") {
// // // //         throw new ForbiddenError("Location admins can only manage cashiers");
// // // //       }
// // // //     }

// // // //     if (data.username && data.username !== user.username) {
// // // //       const existing = await userRepository.findByUsernameWithRole(
// // // //         data.username,
// // // //       );
// // // //       if (existing && existing.id !== targetUserId) {
// // // //         throw new ConflictError(`Username "${data.username}" is already taken`);
// // // //       }
// // // //     }

// // // //     const updates: Record<string, unknown> = {};
// // // //     if (data.name) updates.name = data.name;
// // // //     if (data.username) updates.username = data.username;
// // // //     if (data.password)
// // // //       updates.passwordHash = bcrypt.hashSync(data.password, 10);

// // // //     let newRoleName = currentRole.name;
// // // //     if (data.role) {
// // // //       const newRole = await roleRepository.findByName(data.role);
// // // //       if (!newRole) {
// // // //         throw new NotFoundError(`Role "${data.role}" not found`);
// // // //       }
// // // //       updates.roleId = newRole.id;
// // // //       newRoleName = newRole.name;
// // // //     }

// // // //     const updated = await userRepository.updateForTenant(
// // // //       creator.tenantId,
// // // //       targetUserId,
// // // //       updates as any,
// // // //     );

// // // //     if (data.locationIds) {
// // // //       for (const locationId of data.locationIds) {
// // // //         const location = await locationRepository.findByIdForTenant(
// // // //           creator.tenantId,
// // // //           locationId,
// // // //         );
// // // //         if (!location) {
// // // //           throw new BadRequestError(
// // // //             `Location ${locationId} not found for this tenant`,
// // // //           );
// // // //         }
// // // //       }
// // // //       await UserLocation.destroy({ where: { userId: targetUserId } });
// // // //       await UserLocation.bulkCreate(
// // // //         data.locationIds.map((locationId) => ({
// // // //           userId: targetUserId,
// // // //           locationId,
// // // //         })),
// // // //       );
// // // //     }

// // // //     // Phase 1A - a changed password, role or branch list means the person's
// // // //     // existing sessions (token baked with the OLD role/branches) must end.
// // // //     if (
// // // //       data.password ||
// // // //       (data.role && data.role !== currentRole.name) ||
// // // //       data.locationIds
// // // //     ) {
// // // //       await userSessionService.revokeAllSessions(targetUserId);
// // // //     }

// // // //     const [withLocations] = await this.attachLocations(creator.tenantId, [
// // // //       {
// // // //         id: updated!.id,
// // // //         name: updated!.name,
// // // //         username: updated!.username,
// // // //         role: newRoleName,
// // // //         isActive: updated!.isActive,
// // // //       },
// // // //     ]);

// // // //     return withLocations;
// // // //   }

// // // //   async listUsers(creator: CreatorContext, options: ListUsersOptions = {}) {
// // // //     if (creator.role === "tenant_super_admin") {
// // // //       const page = options.page ?? 1;
// // // //       const pageSize = options.pageSize ?? 20;

// // // //       const { rows, count } = await userRepository.findAndCountForTenant(
// // // //         creator.tenantId,
// // // //         {
// // // //           include: [{ model: Role }],
// // // //           limit: pageSize,
// // // //           offset: (page - 1) * pageSize,
// // // //           order: [["createdAt", "DESC"]],
// // // //         },
// // // //       );

// // // //       const baseUsers = rows.map((user) => ({
// // // //         id: user.id,
// // // //         name: user.name,
// // // //         username: user.username,
// // // //         role: (user as any).Role.name,
// // // //         isActive: user.isActive,
// // // //       }));

// // // //       return {
// // // //         users: await this.attachLocations(creator.tenantId, baseUsers),
// // // //         pagination: {
// // // //           page,
// // // //           pageSize,
// // // //           total: count,
// // // //           totalPages: Math.ceil(count / pageSize),
// // // //         },
// // // //       };
// // // //     }

// // // //     const users = await userRepository.findAllForLocationsWithRole(
// // // //       creator.tenantId,
// // // //       creator.locationIds,
// // // //     );

// // // //     const baseUsers = users.map((user) => ({
// // // //       id: user.id,
// // // //       name: user.name,
// // // //       username: user.username,
// // // //       role: (user as any).Role.name,
// // // //       isActive: user.isActive,
// // // //     }));

// // // //     return {
// // // //       users: await this.attachLocations(creator.tenantId, baseUsers),
// // // //       pagination: null,
// // // //     };
// // // //   }

// // // //   async getUserById(creator: CreatorContext, targetUserId: string) {
// // // //     const user = await this.getManageableUser(creator, targetUserId);
// // // //     const role = (user as any).Role;

// // // //     const [withLocations] = await this.attachLocations(creator.tenantId, [
// // // //       {
// // // //         id: user.id,
// // // //         name: user.name,
// // // //         username: user.username,
// // // //         role: role.name,
// // // //         isActive: user.isActive,
// // // //       },
// // // //     ]);

// // // //     return {
// // // //       ...withLocations,
// // // //       createdAt: (user as any).createdAt,
// // // //     };
// // // //   }

// // // //   async deactivateUser(creator: CreatorContext, targetUserId: string) {
// // // //     this.assertNotSelf(creator, targetUserId, "deactivate");
// // // //     const user = await this.getManageableUser(creator, targetUserId);
// // // //     if (!user.isActive) {
// // // //       throw new BadRequestError("User is already inactive");
// // // //     }
// // // //     const updated = await userRepository.updateForTenant(
// // // //       creator.tenantId,
// // // //       targetUserId,
// // // //       {
// // // //         isActive: false,
// // // //       } as any,
// // // //     );
// // // //     // Phase 1A - end the person's sessions right now, not in 8 hours.
// // // //     await userSessionService.revokeAllSessions(targetUserId);
// // // //     return {
// // // //       id: updated.id,
// // // //       name: updated.name,
// // // //       username: updated.username,
// // // //       isActive: updated.isActive,
// // // //     };
// // // //   }

// // // //   async reactivateUser(creator: CreatorContext, targetUserId: string) {
// // // //     this.assertNotSelf(creator, targetUserId, "reactivate");
// // // //     const user = await this.getManageableUser(creator, targetUserId);
// // // //     if (user.isActive) {
// // // //       throw new BadRequestError("User is already active");
// // // //     }
// // // //     const updated = await userRepository.updateForTenant(
// // // //       creator.tenantId,
// // // //       targetUserId,
// // // //       {
// // // //         isActive: true,
// // // //       } as any,
// // // //     );
// // // //     userSessionService.forgetUser(targetUserId);
// // // //     return {
// // // //       id: updated.id,
// // // //       name: updated.name,
// // // //       username: updated.username,
// // // //       isActive: updated.isActive,
// // // //     };
// // // //   }

// // // //   async deleteUser(creator: CreatorContext, targetUserId: string) {
// // // //     this.assertNotSelf(creator, targetUserId, "delete");
// // // //     if (creator.role !== "tenant_super_admin") {
// // // //       throw new ForbiddenError(
// // // //         "Only a tenant super admin can remove a staff member",
// // // //       );
// // // //     }
// // // //     const user = await userRepository.findByIdForTenant(
// // // //       creator.tenantId,
// // // //       targetUserId,
// // // //     );
// // // //     if (!user) {
// // // //       throw new NotFoundError("User not found");
// // // //     }
// // // //     await userRepository.deleteForTenant(creator.tenantId, targetUserId);
// // // //     userSessionService.forgetUser(targetUserId);
// // // //   }

// // // //   private async getManageableUser(
// // // //     creator: CreatorContext,
// // // //     targetUserId: string,
// // // //   ) {
// // // //     const user = await userRepository.findByIdForTenant(
// // // //       creator.tenantId,
// // // //       targetUserId,
// // // //       {
// // // //         include: [{ model: Role }],
// // // //       },
// // // //     );
// // // //     if (!user) {
// // // //       throw new NotFoundError("User not found");
// // // //     }

// // // //     if (creator.role === "location_admin") {
// // // //       const role = (user as any).Role;
// // // //       if (role.name !== "cashier") {
// // // //         throw new ForbiddenError("Location admins can only manage cashiers");
// // // //       }
// // // //       const targetLocationIds =
// // // //         await userRepository.getLocationIds(targetUserId);
// // // //       const managesThisUser = targetLocationIds.some((id) =>
// // // //         creator.locationIds.includes(id),
// // // //       );
// // // //       if (!managesThisUser) {
// // // //         throw new ForbiddenError(
// // // //           "You can only manage users assigned to your own branches",
// // // //         );
// // // //       }
// // // //     }

// // // //     return user;
// // // //   }
// // // // }

// // // // export default new UserService();

// // // import {
// // //   canManageRole,
// // //   isRoleAvailableForTenant,
// // //   isRoleEnabled,
// // //   getRoleDefinition,
// // // } from "../constants/roles.registry";
// // // import userPermissionRepository from "../repositories/userPermission.repository";
// // // import Tenant from "../db/models/tenant";
// // // import User from "../db/models/user";
// // // import bcrypt from "bcryptjs";
// // // import { userRepository } from "../repositories/user.repository";
// // // import roleRepository from "../repositories/role.repository";
// // // import { LocationRepository } from "../repositories/location.repository";
// // // import { CreateUserDTO, UpdateUserDTO } from "../dto/user.dto";
// // // import {
// // //   BadRequestError,
// // //   NotFoundError,
// // //   ConflictError,
// // //   ForbiddenError,
// // // } from "../utils/errors/app.error";
// // // import UserLocation from "../db/models/userLocation";
// // // import Role from "../db/models/role";
// // // import userSessionService from "./userSession.service";

// // // const locationRepository = new LocationRepository();

// // // interface CreatorContext {
// // //   tenantId: string;
// // //   userId: string; // NEW - needed to detect "acting on your own account"
// // //   role: string;
// // //   locationIds: string[];
// // // }

// // // interface ListUsersOptions {
// // //   page?: number;
// // //   pageSize?: number;
// // // }

// // // class UserService {
// // //   private async attachLocations<T extends { id: string }>(
// // //     tenantId: string,
// // //     users: T[],
// // //   ): Promise<(T & { locations: { id: string; name: string }[] })[]> {
// // //     const userIds = users.map((u) => u.id);
// // //     const locationIdsByUser =
// // //       await userRepository.getLocationIdsForUsers(userIds);
// // //     const allLocationIds = [
// // //       ...new Set(Object.values(locationIdsByUser).flat()),
// // //     ];

// // //     const locations = allLocationIds.length
// // //       ? await locationRepository.findAllForTenant(tenantId, {
// // //           where: { id: allLocationIds },
// // //         } as any)
// // //       : [];

// // //     const locationById = new Map(
// // //       locations.map((l: any) => [l.id, { id: l.id, name: l.name }]),
// // //     );

// // //     return users.map((u) => ({
// // //       ...u,
// // //       locations: (locationIdsByUser[u.id] ?? [])
// // //         .map((id) => locationById.get(id))
// // //         .filter(Boolean) as { id: string; name: string }[],
// // //     }));
// // //   }

// // //   // Shared guard - a manager can never deactivate/reactivate/delete/edit
// // //   // their own account through the staff-management screen. This runs on
// // //   // the backend regardless of what the frontend hides, since the frontend
// // //   // check alone is never sufficient.
// // //   private assertNotSelf(
// // //     creator: CreatorContext,
// // //     targetUserId: string,
// // //     action: string,
// // //   ) {
// // //     if (creator.userId === targetUserId) {
// // //       throw new ForbiddenError(
// // //         `You cannot ${action} your own account from here`,
// // //       );
// // //     }
// // //   }

// // //   async createUser(creator: CreatorContext, data: CreateUserDTO) {
// // //     await this.assertRoleAssignable(creator.tenantId, data.role);
// // //     if (creator.role !== "tenant_super_admin") {
// // //       if (!canManageRole(creator.role, data.role)) {
// // //         throw new ForbiddenError(
// // //           creator.role === "location_admin"
// // //             ? "Location admins can only create cashiers"
// // //             : "You can only create users below your own level",
// // //         );
// // //       }
// // //       const notOwned = data.locationIds.filter(
// // //         (id) => !creator.locationIds.includes(id),
// // //       );
// // //       if (notOwned.length > 0) {
// // //         throw new ForbiddenError(
// // //           "You can only assign users to branches you manage yourself",
// // //         );
// // //       }
// // //     }

// // //     const existing = await userRepository.findByUsernameWithRole(data.username);
// // //     if (existing) {
// // //       throw new ConflictError(`Username "${data.username}" is already taken`);
// // //     }

// // //     const role = await roleRepository.findByName(data.role);
// // //     if (!role) {
// // //       throw new NotFoundError(`Role "${data.role}" not found`);
// // //     }

// // //     for (const locationId of data.locationIds) {
// // //       const location = await locationRepository.findByIdForTenant(
// // //         creator.tenantId,
// // //         locationId,
// // //       );
// // //       if (!location) {
// // //         throw new BadRequestError(
// // //           `Location ${locationId} not found for this tenant`,
// // //         );
// // //       }
// // //     }

// // //     const passwordHash = bcrypt.hashSync(data.password, 10);

// // //     const user = await userRepository.createForTenant(creator.tenantId, {
// // //       roleId: role.id,
// // //       name: data.name,
// // //       username: data.username,
// // //       passwordHash,
// // //       kioskLocked: data.kioskLocked ?? false, // NEW - default to false if not provided
// // //     } as any);

// // //     await UserLocation.bulkCreate(
// // //       data.locationIds.map((locationId) => ({ userId: user.id, locationId })),
// // //     );

// // //     return {
// // //       id: user.id,
// // //       name: user.name,
// // //       username: user.username,
// // //       role: role.name,
// // //       isActive: user.isActive,
// // //       locationIds: data.locationIds,
// // //     };
// // //   }

// // //   // NEW - the missing piece. Reuses getManageableUser for the same
// // //   // permission model createUser/deactivateUser already enforce: a
// // //   // location_admin can only touch cashiers on branches they themselves
// // //   // manage, and can't elevate anyone's role beyond cashier.
// // //   async updateUser(
// // //     creator: CreatorContext,
// // //     targetUserId: string,
// // //     data: UpdateUserDTO,
// // //   ) {
// // //     this.assertNotSelf(creator, targetUserId, "edit");

// // //     const user = await this.getManageableUser(creator, targetUserId);
// // //     const currentRole = (user as any).Role;

// // //     if (data.role) {
// // //       await this.assertRoleAssignable(creator.tenantId, data.role);
// // //     }
// // //     if (creator.role !== "tenant_super_admin") {
// // //       if (data.locationIds) {
// // //         const notOwned = data.locationIds.filter(
// // //           (id) => !creator.locationIds.includes(id),
// // //         );
// // //         if (notOwned.length > 0) {
// // //           throw new ForbiddenError(
// // //             "You can only assign users to branches you manage yourself",
// // //           );
// // //         }
// // //       }
// // //       if (data.role && !canManageRole(creator.role, data.role)) {
// // //         throw new ForbiddenError(
// // //           creator.role === "location_admin"
// // //             ? "Location admins can only manage cashiers"
// // //             : "You can only assign roles below your own level",
// // //         );
// // //       }
// // //     }

// // //     if (data.username && data.username !== user.username) {
// // //       const existing = await userRepository.findByUsernameWithRole(
// // //         data.username,
// // //       );
// // //       if (existing && existing.id !== targetUserId) {
// // //         throw new ConflictError(`Username "${data.username}" is already taken`);
// // //       }
// // //     }

// // //     const updates: Record<string, unknown> = {};
// // //     if (data.name) updates.name = data.name;
// // //     if (data.username) updates.username = data.username;
// // //     if (data.password)
// // //       updates.passwordHash = bcrypt.hashSync(data.password, 10);

// // //     let newRoleName = currentRole.name;
// // //     if (data.role) {
// // //       const newRole = await roleRepository.findByName(data.role);
// // //       if (!newRole) {
// // //         throw new NotFoundError(`Role "${data.role}" not found`);
// // //       }
// // //       updates.roleId = newRole.id;
// // //       newRoleName = newRole.name;
// // //     }

// // //     const updated = await userRepository.updateForTenant(
// // //       creator.tenantId,
// // //       targetUserId,
// // //       updates as any,
// // //     );

// // //     if (data.locationIds) {
// // //       for (const locationId of data.locationIds) {
// // //         const location = await locationRepository.findByIdForTenant(
// // //           creator.tenantId,
// // //           locationId,
// // //         );
// // //         if (!location) {
// // //           throw new BadRequestError(
// // //             `Location ${locationId} not found for this tenant`,
// // //           );
// // //         }
// // //       }
// // //       await UserLocation.destroy({ where: { userId: targetUserId } });
// // //       await UserLocation.bulkCreate(
// // //         data.locationIds.map((locationId) => ({
// // //           userId: targetUserId,
// // //           locationId,
// // //         })),
// // //       );
// // //     }

// // //     // Phase 1A - a changed password, role or branch list means the person's
// // //     // existing sessions (token baked with the OLD role/branches) must end.
// // //     if (
// // //       data.password ||
// // //       (data.role && data.role !== currentRole.name) ||
// // //       data.locationIds
// // //     ) {
// // //       await userSessionService.revokeAllSessions(targetUserId);
// // //     }

// // //     const [withLocations] = await this.attachLocations(creator.tenantId, [
// // //       {
// // //         id: updated!.id,
// // //         name: updated!.name,
// // //         username: updated!.username,
// // //         role: newRoleName,
// // //         isActive: updated!.isActive,
// // //       },
// // //     ]);

// // //     return withLocations;
// // //   }

// // //   async listUsers(creator: CreatorContext, options: ListUsersOptions = {}) {
// // //     if (creator.role === "tenant_super_admin") {
// // //       const page = options.page ?? 1;
// // //       const pageSize = options.pageSize ?? 20;

// // //       const { rows, count } = await userRepository.findAndCountForTenant(
// // //         creator.tenantId,
// // //         {
// // //           include: [{ model: Role }],
// // //           limit: pageSize,
// // //           offset: (page - 1) * pageSize,
// // //           order: [["createdAt", "DESC"]],
// // //         },
// // //       );

// // //       const baseUsers = rows.map((user) => ({
// // //         id: user.id,
// // //         name: user.name,
// // //         username: user.username,
// // //         role: (user as any).Role.name,
// // //         isActive: user.isActive,
// // //       }));

// // //       return {
// // //         users: await this.attachLocations(creator.tenantId, baseUsers),
// // //         pagination: {
// // //           page,
// // //           pageSize,
// // //           total: count,
// // //           totalPages: Math.ceil(count / pageSize),
// // //         },
// // //       };
// // //     }

// // //     const users = await userRepository.findAllForLocationsWithRole(
// // //       creator.tenantId,
// // //       creator.locationIds,
// // //     );

// // //     const baseUsers = users.map((user) => ({
// // //       id: user.id,
// // //       name: user.name,
// // //       username: user.username,
// // //       role: (user as any).Role.name,
// // //       isActive: user.isActive,
// // //     }));

// // //     return {
// // //       users: await this.attachLocations(creator.tenantId, baseUsers),
// // //       pagination: null,
// // //     };
// // //   }

// // //   async getUserById(creator: CreatorContext, targetUserId: string) {
// // //     const user = await this.getManageableUser(creator, targetUserId);
// // //     const role = (user as any).Role;

// // //     const [withLocations] = await this.attachLocations(creator.tenantId, [
// // //       {
// // //         id: user.id,
// // //         name: user.name,
// // //         username: user.username,
// // //         role: role.name,
// // //         isActive: user.isActive,
// // //       },
// // //     ]);

// // //     return {
// // //       ...withLocations,
// // //       createdAt: (user as any).createdAt,
// // //     };
// // //   }

// // //   async deactivateUser(creator: CreatorContext, targetUserId: string) {
// // //     this.assertNotSelf(creator, targetUserId, "deactivate");
// // //     const user = await this.getManageableUser(creator, targetUserId);
// // //     if (!user.isActive) {
// // //       throw new BadRequestError("User is already inactive");
// // //     }
// // //     const updated = await userRepository.updateForTenant(
// // //       creator.tenantId,
// // //       targetUserId,
// // //       {
// // //         isActive: false,
// // //       } as any,
// // //     );
// // //     // Phase 1A - end the person's sessions right now, not in 8 hours.
// // //     await userSessionService.revokeAllSessions(targetUserId);
// // //     return {
// // //       id: updated.id,
// // //       name: updated.name,
// // //       username: updated.username,
// // //       isActive: updated.isActive,
// // //     };
// // //   }

// // //   async reactivateUser(creator: CreatorContext, targetUserId: string) {
// // //     this.assertNotSelf(creator, targetUserId, "reactivate");
// // //     const user = await this.getManageableUser(creator, targetUserId);
// // //     if (user.isActive) {
// // //       throw new BadRequestError("User is already active");
// // //     }
// // //     const updated = await userRepository.updateForTenant(
// // //       creator.tenantId,
// // //       targetUserId,
// // //       {
// // //         isActive: true,
// // //       } as any,
// // //     );
// // //     userSessionService.forgetUser(targetUserId);
// // //     return {
// // //       id: updated.id,
// // //       name: updated.name,
// // //       username: updated.username,
// // //       isActive: updated.isActive,
// // //     };
// // //   }

// // //   async deleteUser(creator: CreatorContext, targetUserId: string) {
// // //     this.assertNotSelf(creator, targetUserId, "delete");
// // //     if (creator.role !== "tenant_super_admin") {
// // //       throw new ForbiddenError(
// // //         "Only a tenant super admin can remove a staff member",
// // //       );
// // //     }
// // //     const user = await userRepository.findByIdForTenant(
// // //       creator.tenantId,
// // //       targetUserId,
// // //     );
// // //     if (!user) {
// // //       throw new NotFoundError("User not found");
// // //     }
// // //     await userRepository.deleteForTenant(creator.tenantId, targetUserId);
// // //     userSessionService.forgetUser(targetUserId);
// // //     await userPermissionRepository.deleteForUser(targetUserId);
// // //   }

// // //   // Phase 1C - the four original roles are always assignable (as before). A
// // //   // newer role (Controller...) must be switched on AND be allowed for this
// // //   // kind of company, so nobody can create one before it is meant to exist.
// // //   private async assertRoleAssignable(tenantId: string, roleKey: string) {
// // //     if (roleKey === "location_admin" || roleKey === "cashier") return;
// // //     if (!getRoleDefinition(roleKey) || !isRoleEnabled(roleKey)) {
// // //       throw new BadRequestError("This role is not available yet");
// // //     }
// // //     const tenant = await Tenant.findByPk(tenantId);
// // //     if (!tenant || !isRoleAvailableForTenant(roleKey, tenant.isInternal)) {
// // //       throw new BadRequestError("This role is not available for your company");
// // //     }
// // //   }

// // //   // Phase 1C - lets a manager end a lockout (too many wrong passwords)
// // //   // instead of waiting for it to run out. Same rules as editing the person:
// // //   // only people below you, only in your own branches, never yourself.
// // //   async unlockUser(creator: CreatorContext, targetUserId: string) {
// // //     this.assertNotSelf(creator, targetUserId, "unlock");
// // //     await this.getManageableUser(creator, targetUserId);
// // //     await User.update(
// // //       { failedLoginCount: 0, lockedUntil: null },
// // //       { where: { id: targetUserId, tenantId: creator.tenantId } },
// // //     );
// // //     return { id: targetUserId, unlocked: true };
// // //   }

// // //   private async getManageableUser(
// // //     creator: CreatorContext,
// // //     targetUserId: string,
// // //   ) {
// // //     const user = await userRepository.findByIdForTenant(
// // //       creator.tenantId,
// // //       targetUserId,
// // //       {
// // //         include: [{ model: Role }],
// // //       },
// // //     );
// // //     if (!user) {
// // //       throw new NotFoundError("User not found");
// // //     }

// // //     if (creator.role !== "tenant_super_admin") {
// // //       const role = (user as any).Role;
// // //       if (!canManageRole(creator.role, role.name)) {
// // //         throw new ForbiddenError(
// // //           creator.role === "location_admin"
// // //             ? "Location admins can only manage cashiers"
// // //             : "You can only manage users below your own level",
// // //         );
// // //       }
// // //       const targetLocationIds =
// // //         await userRepository.getLocationIds(targetUserId);
// // //       const managesThisUser = targetLocationIds.some((id) =>
// // //         creator.locationIds.includes(id),
// // //       );
// // //       if (!managesThisUser) {
// // //         throw new ForbiddenError(
// // //           "You can only manage users assigned to your own branches",
// // //         );
// // //       }
// // //     }

// // //     return user;
// // //   }
// // // }

// // // export default new UserService();

// // import {
// //   canManageRole,
// //   isRoleAvailableForTenant,
// //   isRoleEnabled,
// //   getRoleDefinition,
// // } from "../constants/roles.registry";
// // import userPermissionRepository from "../repositories/userPermission.repository";
// // import Tenant from "../db/models/tenant";
// // import User from "../db/models/user";
// // import bcrypt from "bcryptjs";
// // import { userRepository } from "../repositories/user.repository";
// // import roleRepository from "../repositories/role.repository";
// // import { LocationRepository } from "../repositories/location.repository";
// // import { CreateUserDTO, UpdateUserDTO } from "../dto/user.dto";
// // import {
// //   BadRequestError,
// //   NotFoundError,
// //   ConflictError,
// //   ForbiddenError,
// // } from "../utils/errors/app.error";
// // import UserLocation from "../db/models/userLocation";
// // import Role from "../db/models/role";
// // import userSessionService from "./userSession.service";
// // import auditLogService from "./auditLog.service";

// // const locationRepository = new LocationRepository();

// // interface CreatorContext {
// //   tenantId: string;
// //   userId: string; // NEW - needed to detect "acting on your own account"
// //   role: string;
// //   locationIds: string[];
// // }

// // interface ListUsersOptions {
// //   page?: number;
// //   pageSize?: number;
// // }

// // class UserService {
// //   private async attachLocations<T extends { id: string }>(
// //     tenantId: string,
// //     users: T[],
// //   ): Promise<(T & { locations: { id: string; name: string }[] })[]> {
// //     const userIds = users.map((u) => u.id);
// //     const locationIdsByUser =
// //       await userRepository.getLocationIdsForUsers(userIds);
// //     const allLocationIds = [
// //       ...new Set(Object.values(locationIdsByUser).flat()),
// //     ];

// //     const locations = allLocationIds.length
// //       ? await locationRepository.findAllForTenant(tenantId, {
// //           where: { id: allLocationIds },
// //         } as any)
// //       : [];

// //     const locationById = new Map(
// //       locations.map((l: any) => [l.id, { id: l.id, name: l.name }]),
// //     );

// //     return users.map((u) => ({
// //       ...u,
// //       locations: (locationIdsByUser[u.id] ?? [])
// //         .map((id) => locationById.get(id))
// //         .filter(Boolean) as { id: string; name: string }[],
// //     }));
// //   }

// //   // Shared guard - a manager can never deactivate/reactivate/delete/edit
// //   // their own account through the staff-management screen. This runs on
// //   // the backend regardless of what the frontend hides, since the frontend
// //   // check alone is never sufficient.
// //   private assertNotSelf(
// //     creator: CreatorContext,
// //     targetUserId: string,
// //     action: string,
// //   ) {
// //     if (creator.userId === targetUserId) {
// //       throw new ForbiddenError(
// //         `You cannot ${action} your own account from here`,
// //       );
// //     }
// //   }

// //   async createUser(creator: CreatorContext, data: CreateUserDTO) {
// //     await this.assertRoleAssignable(creator.tenantId, data.role);
// //     if (creator.role !== "tenant_super_admin") {
// //       if (!canManageRole(creator.role, data.role)) {
// //         throw new ForbiddenError(
// //           creator.role === "location_admin"
// //             ? "Location admins can only create cashiers"
// //             : "You can only create users below your own level",
// //         );
// //       }
// //       const notOwned = data.locationIds.filter(
// //         (id) => !creator.locationIds.includes(id),
// //       );
// //       if (notOwned.length > 0) {
// //         throw new ForbiddenError(
// //           "You can only assign users to branches you manage yourself",
// //         );
// //       }
// //     }

// //     const existing = await userRepository.findByUsernameWithRole(data.username);
// //     if (existing) {
// //       throw new ConflictError(`Username "${data.username}" is already taken`);
// //     }

// //     const role = await roleRepository.findByName(data.role);
// //     if (!role) {
// //       throw new NotFoundError(`Role "${data.role}" not found`);
// //     }

// //     for (const locationId of data.locationIds) {
// //       const location = await locationRepository.findByIdForTenant(
// //         creator.tenantId,
// //         locationId,
// //       );
// //       if (!location) {
// //         throw new BadRequestError(
// //           `Location ${locationId} not found for this tenant`,
// //         );
// //       }
// //     }

// //     const passwordHash = bcrypt.hashSync(data.password, 10);

// //     const user = await userRepository.createForTenant(creator.tenantId, {
// //       roleId: role.id,
// //       name: data.name,
// //       username: data.username,
// //       passwordHash,
// //       kioskLocked: data.kioskLocked ?? false, // NEW - default to false if not provided
// //     } as any);

// //     await UserLocation.bulkCreate(
// //       data.locationIds.map((locationId) => ({ userId: user.id, locationId })),
// //     );

// //     await this.audit(
// //       creator,
// //       "create",
// //       { id: user.id, name: user.name },
// //       `Created ${getRoleDefinition(role.name)?.label ?? role.name} account "${user.name}"`,
// //       {
// //         username: user.username,
// //         role: role.name,
// //         locationIds: data.locationIds,
// //       },
// //     );

// //     return {
// //       id: user.id,
// //       name: user.name,
// //       username: user.username,
// //       role: role.name,
// //       isActive: user.isActive,
// //       locationIds: data.locationIds,
// //     };
// //   }

// //   // NEW - the missing piece. Reuses getManageableUser for the same
// //   // permission model createUser/deactivateUser already enforce: a
// //   // location_admin can only touch cashiers on branches they themselves
// //   // manage, and can't elevate anyone's role beyond cashier.
// //   async updateUser(
// //     creator: CreatorContext,
// //     targetUserId: string,
// //     data: UpdateUserDTO,
// //   ) {
// //     this.assertNotSelf(creator, targetUserId, "edit");

// //     const user = await this.getManageableUser(creator, targetUserId);
// //     const currentRole = (user as any).Role;

// //     if (data.role) {
// //       await this.assertRoleAssignable(creator.tenantId, data.role);
// //     }
// //     if (creator.role !== "tenant_super_admin") {
// //       if (data.locationIds) {
// //         const notOwned = data.locationIds.filter(
// //           (id) => !creator.locationIds.includes(id),
// //         );
// //         if (notOwned.length > 0) {
// //           throw new ForbiddenError(
// //             "You can only assign users to branches you manage yourself",
// //           );
// //         }
// //       }
// //       if (data.role && !canManageRole(creator.role, data.role)) {
// //         throw new ForbiddenError(
// //           creator.role === "location_admin"
// //             ? "Location admins can only manage cashiers"
// //             : "You can only assign roles below your own level",
// //         );
// //       }
// //     }

// //     if (data.username && data.username !== user.username) {
// //       const existing = await userRepository.findByUsernameWithRole(
// //         data.username,
// //       );
// //       if (existing && existing.id !== targetUserId) {
// //         throw new ConflictError(`Username "${data.username}" is already taken`);
// //       }
// //     }

// //     const updates: Record<string, unknown> = {};
// //     if (data.name) updates.name = data.name;
// //     if (data.username) updates.username = data.username;
// //     if (data.password)
// //       updates.passwordHash = bcrypt.hashSync(data.password, 10);

// //     let newRoleName = currentRole.name;
// //     if (data.role) {
// //       const newRole = await roleRepository.findByName(data.role);
// //       if (!newRole) {
// //         throw new NotFoundError(`Role "${data.role}" not found`);
// //       }
// //       updates.roleId = newRole.id;
// //       newRoleName = newRole.name;
// //     }

// //     const updated = await userRepository.updateForTenant(
// //       creator.tenantId,
// //       targetUserId,
// //       updates as any,
// //     );

// //     if (data.locationIds) {
// //       for (const locationId of data.locationIds) {
// //         const location = await locationRepository.findByIdForTenant(
// //           creator.tenantId,
// //           locationId,
// //         );
// //         if (!location) {
// //           throw new BadRequestError(
// //             `Location ${locationId} not found for this tenant`,
// //           );
// //         }
// //       }
// //       await UserLocation.destroy({ where: { userId: targetUserId } });
// //       await UserLocation.bulkCreate(
// //         data.locationIds.map((locationId) => ({
// //           userId: targetUserId,
// //           locationId,
// //         })),
// //       );
// //     }

// //     // Phase 1A - a changed password, role or branch list means the person's
// //     // existing sessions (token baked with the OLD role/branches) must end.
// //     if (
// //       data.password ||
// //       (data.role && data.role !== currentRole.name) ||
// //       data.locationIds
// //     ) {
// //       await userSessionService.revokeAllSessions(targetUserId);
// //     }

// //     const roleChanged = !!data.role && data.role !== currentRole.name;
// //     await this.audit(
// //       creator,
// //       "update",
// //       { id: targetUserId, name: updated!.name },
// //       roleChanged
// //         ? `Changed role of "${updated!.name}" from ${currentRole.name} to ${newRoleName}`
// //         : `Updated account "${updated!.name}"`,
// //       {
// //         fields: Object.keys(updates).map((k) =>
// //           k === "passwordHash" ? "password" : k === "roleId" ? "role" : k,
// //         ),
// //         locationsChanged: !!data.locationIds,
// //         fromRole: currentRole.name,
// //         toRole: newRoleName,
// //       },
// //     );

// //     const [withLocations] = await this.attachLocations(creator.tenantId, [
// //       {
// //         id: updated!.id,
// //         name: updated!.name,
// //         username: updated!.username,
// //         role: newRoleName,
// //         isActive: updated!.isActive,
// //       },
// //     ]);

// //     return withLocations;
// //   }

// //   async listUsers(creator: CreatorContext, options: ListUsersOptions = {}) {
// //     if (creator.role === "tenant_super_admin") {
// //       const page = options.page ?? 1;
// //       const pageSize = options.pageSize ?? 20;

// //       const { rows, count } = await userRepository.findAndCountForTenant(
// //         creator.tenantId,
// //         {
// //           include: [{ model: Role }],
// //           limit: pageSize,
// //           offset: (page - 1) * pageSize,
// //           order: [["createdAt", "DESC"]],
// //         },
// //       );

// //       const baseUsers = rows.map((user) => ({
// //         id: user.id,
// //         name: user.name,
// //         username: user.username,
// //         role: (user as any).Role.name,
// //         isActive: user.isActive,
// //       }));

// //       return {
// //         users: await this.attachLocations(creator.tenantId, baseUsers),
// //         pagination: {
// //           page,
// //           pageSize,
// //           total: count,
// //           totalPages: Math.ceil(count / pageSize),
// //         },
// //       };
// //     }

// //     const users = await userRepository.findAllForLocationsWithRole(
// //       creator.tenantId,
// //       creator.locationIds,
// //     );

// //     const baseUsers = users.map((user) => ({
// //       id: user.id,
// //       name: user.name,
// //       username: user.username,
// //       role: (user as any).Role.name,
// //       isActive: user.isActive,
// //     }));

// //     return {
// //       users: await this.attachLocations(creator.tenantId, baseUsers),
// //       pagination: null,
// //     };
// //   }

// //   async getUserById(creator: CreatorContext, targetUserId: string) {
// //     const user = await this.getManageableUser(creator, targetUserId);
// //     const role = (user as any).Role;

// //     const [withLocations] = await this.attachLocations(creator.tenantId, [
// //       {
// //         id: user.id,
// //         name: user.name,
// //         username: user.username,
// //         role: role.name,
// //         isActive: user.isActive,
// //       },
// //     ]);

// //     return {
// //       ...withLocations,
// //       createdAt: (user as any).createdAt,
// //     };
// //   }

// //   async deactivateUser(creator: CreatorContext, targetUserId: string) {
// //     this.assertNotSelf(creator, targetUserId, "deactivate");
// //     const user = await this.getManageableUser(creator, targetUserId);
// //     if (!user.isActive) {
// //       throw new BadRequestError("User is already inactive");
// //     }
// //     const updated = await userRepository.updateForTenant(
// //       creator.tenantId,
// //       targetUserId,
// //       {
// //         isActive: false,
// //       } as any,
// //     );
// //     // Phase 1A - end the person's sessions right now, not in 8 hours.
// //     await userSessionService.revokeAllSessions(targetUserId);
// //     await this.audit(
// //       creator,
// //       "update",
// //       { id: targetUserId, name: updated.name },
// //       `Deactivated account "${updated.name}"`,
// //       { change: "deactivated" },
// //     );
// //     return {
// //       id: updated.id,
// //       name: updated.name,
// //       username: updated.username,
// //       isActive: updated.isActive,
// //     };
// //   }

// //   async reactivateUser(creator: CreatorContext, targetUserId: string) {
// //     this.assertNotSelf(creator, targetUserId, "reactivate");
// //     const user = await this.getManageableUser(creator, targetUserId);
// //     if (user.isActive) {
// //       throw new BadRequestError("User is already active");
// //     }
// //     const updated = await userRepository.updateForTenant(
// //       creator.tenantId,
// //       targetUserId,
// //       {
// //         isActive: true,
// //       } as any,
// //     );
// //     userSessionService.forgetUser(targetUserId);
// //     await this.audit(
// //       creator,
// //       "update",
// //       { id: targetUserId, name: updated.name },
// //       `Reactivated account "${updated.name}"`,
// //       { change: "reactivated" },
// //     );
// //     return {
// //       id: updated.id,
// //       name: updated.name,
// //       username: updated.username,
// //       isActive: updated.isActive,
// //     };
// //   }

// //   async deleteUser(creator: CreatorContext, targetUserId: string) {
// //     this.assertNotSelf(creator, targetUserId, "delete");
// //     if (creator.role !== "tenant_super_admin") {
// //       throw new ForbiddenError(
// //         "Only a tenant super admin can remove a staff member",
// //       );
// //     }
// //     const user = await userRepository.findByIdForTenant(
// //       creator.tenantId,
// //       targetUserId,
// //     );
// //     if (!user) {
// //       throw new NotFoundError("User not found");
// //     }
// //     try {
// //       await userRepository.deleteForTenant(creator.tenantId, targetUserId);
// //     } catch (err: any) {
// //       if (err?.name === "SequelizeForeignKeyConstraintError") {
// //         throw new BadRequestError(
// //           "This person has sign-in or activity history and cannot be deleted. Deactivate the account instead.",
// //         );
// //       }
// //       throw err;
// //     }
// //     userSessionService.forgetUser(targetUserId);
// //     await userPermissionRepository.deleteForUser(targetUserId);
// //     await this.audit(
// //       creator,
// //       "delete",
// //       { id: targetUserId, name: (user as any).name },
// //       `Removed account "${(user as any).name}"`,
// //       { username: (user as any).username },
// //     );
// //   }

// //   // Phase 1C - the four original roles are always assignable (as before). A
// //   // newer role (Controller...) must be switched on AND be allowed for this
// //   // kind of company, so nobody can create one before it is meant to exist.
// //   // Best-effort trail of who changed which account. Never throws.
// //   private async audit(
// //     creator: CreatorContext,
// //     action: "create" | "update" | "delete",
// //     target: { id: string; name?: string | null },
// //     summary: string,
// //     meta?: Record<string, unknown>,
// //   ) {
// //     await auditLogService.log({
// //       tenantId: creator.tenantId,
// //       actorId: creator.userId,
// //       actorRole: creator.role,
// //       action,
// //       entityType: "user",
// //       entityId: target.id,
// //       summary,
// //       meta: { targetName: target.name ?? null, ...(meta ?? {}) },
// //     });
// //   }

// //   private async assertRoleAssignable(tenantId: string, roleKey: string) {
// //     if (roleKey === "location_admin" || roleKey === "cashier") return;
// //     if (!getRoleDefinition(roleKey) || !isRoleEnabled(roleKey)) {
// //       throw new BadRequestError("This role is not available yet");
// //     }
// //     const tenant = await Tenant.findByPk(tenantId);
// //     if (!tenant || !isRoleAvailableForTenant(roleKey, tenant.isInternal)) {
// //       throw new BadRequestError("This role is not available for your company");
// //     }
// //   }

// //   // Phase 1C - lets a manager end a lockout (too many wrong passwords)
// //   // instead of waiting for it to run out. Same rules as editing the person:
// //   // only people below you, only in your own branches, never yourself.
// //   async unlockUser(creator: CreatorContext, targetUserId: string) {
// //     this.assertNotSelf(creator, targetUserId, "unlock");
// //     const target = await this.getManageableUser(creator, targetUserId);
// //     await User.update(
// //       { failedLoginCount: 0, lockedUntil: null },
// //       { where: { id: targetUserId, tenantId: creator.tenantId } },
// //     );
// //     await this.audit(
// //       creator,
// //       "update",
// //       { id: targetUserId, name: (target as any).name },
// //       `Unlocked account "${(target as any).name}"`,
// //       { change: "unlocked" },
// //     );
// //     return { id: targetUserId, unlocked: true };
// //   }

// //   private async getManageableUser(
// //     creator: CreatorContext,
// //     targetUserId: string,
// //   ) {
// //     const user = await userRepository.findByIdForTenant(
// //       creator.tenantId,
// //       targetUserId,
// //       {
// //         include: [{ model: Role }],
// //       },
// //     );
// //     if (!user) {
// //       throw new NotFoundError("User not found");
// //     }

// //     if (creator.role !== "tenant_super_admin") {
// //       const role = (user as any).Role;
// //       if (!canManageRole(creator.role, role.name)) {
// //         throw new ForbiddenError(
// //           creator.role === "location_admin"
// //             ? "Location admins can only manage cashiers"
// //             : "You can only manage users below your own level",
// //         );
// //       }
// //       const targetLocationIds =
// //         await userRepository.getLocationIds(targetUserId);
// //       const managesThisUser = targetLocationIds.some((id) =>
// //         creator.locationIds.includes(id),
// //       );
// //       if (!managesThisUser) {
// //         throw new ForbiddenError(
// //           "You can only manage users assigned to your own branches",
// //         );
// //       }
// //     }

// //     return user;
// //   }
// // }

// // export default new UserService();

// // // // import bcrypt from "bcryptjs";
// // // // import { userRepository } from "../repositories/user.repository";
// // // // import roleRepository from "../repositories/role.repository";
// // // // import { LocationRepository } from "../repositories/location.repository";
// // // // import { CreateUserDTO, UpdateUserDTO } from "../dto/user.dto";
// // // // import {
// // // //   BadRequestError,
// // // //   NotFoundError,
// // // //   ConflictError,
// // // //   ForbiddenError,
// // // // } from "../utils/errors/app.error";
// // // // import UserLocation from "../db/models/userLocation";
// // // // import Role from "../db/models/role";

// // // // const locationRepository = new LocationRepository();

// // // // interface CreatorContext {
// // // //   tenantId: string;
// // // //   userId: string; // NEW - needed to detect "acting on your own account"
// // // //   role: string;
// // // //   locationIds: string[];
// // // // }

// // // // interface ListUsersOptions {
// // // //   page?: number;
// // // //   pageSize?: number;
// // // // }

// // // // class UserService {
// // // //   private async attachLocations<T extends { id: string }>(
// // // //     tenantId: string,
// // // //     users: T[],
// // // //   ): Promise<(T & { locations: { id: string; name: string }[] })[]> {
// // // //     const userIds = users.map((u) => u.id);
// // // //     const locationIdsByUser =
// // // //       await userRepository.getLocationIdsForUsers(userIds);
// // // //     const allLocationIds = [
// // // //       ...new Set(Object.values(locationIdsByUser).flat()),
// // // //     ];

// // // //     const locations = allLocationIds.length
// // // //       ? await locationRepository.findAllForTenant(tenantId, {
// // // //           where: { id: allLocationIds },
// // // //         } as any)
// // // //       : [];

// // // //     const locationById = new Map(
// // // //       locations.map((l: any) => [l.id, { id: l.id, name: l.name }]),
// // // //     );

// // // //     return users.map((u) => ({
// // // //       ...u,
// // // //       locations: (locationIdsByUser[u.id] ?? [])
// // // //         .map((id) => locationById.get(id))
// // // //         .filter(Boolean) as { id: string; name: string }[],
// // // //     }));
// // // //   }

// // // //   // Shared guard - a manager can never deactivate/reactivate/delete/edit
// // // //   // their own account through the staff-management screen. This runs on
// // // //   // the backend regardless of what the frontend hides, since the frontend
// // // //   // check alone is never sufficient.
// // // //   private assertNotSelf(
// // // //     creator: CreatorContext,
// // // //     targetUserId: string,
// // // //     action: string,
// // // //   ) {
// // // //     if (creator.userId === targetUserId) {
// // // //       throw new ForbiddenError(
// // // //         `You cannot ${action} your own account from here`,
// // // //       );
// // // //     }
// // // //   }

// // // //   async createUser(creator: CreatorContext, data: CreateUserDTO) {
// // // //     if (creator.role === "location_admin") {
// // // //       if (data.role !== "cashier") {
// // // //         throw new ForbiddenError("Location admins can only create cashiers");
// // // //       }
// // // //       const notOwned = data.locationIds.filter(
// // // //         (id) => !creator.locationIds.includes(id),
// // // //       );
// // // //       if (notOwned.length > 0) {
// // // //         throw new ForbiddenError(
// // // //           "You can only assign users to branches you manage yourself",
// // // //         );
// // // //       }
// // // //     }

// // // //     const existing = await userRepository.findByUsernameWithRole(data.username);
// // // //     if (existing) {
// // // //       throw new ConflictError(`Username "${data.username}" is already taken`);
// // // //     }

// // // //     const role = await roleRepository.findByName(data.role);
// // // //     if (!role) {
// // // //       throw new NotFoundError(`Role "${data.role}" not found`);
// // // //     }

// // // //     for (const locationId of data.locationIds) {
// // // //       const location = await locationRepository.findByIdForTenant(
// // // //         creator.tenantId,
// // // //         locationId,
// // // //       );
// // // //       if (!location) {
// // // //         throw new BadRequestError(
// // // //           `Location ${locationId} not found for this tenant`,
// // // //         );
// // // //       }
// // // //     }

// // // //     const passwordHash = bcrypt.hashSync(data.password, 10);

// // // //     const user = await userRepository.createForTenant(creator.tenantId, {
// // // //       roleId: role.id,
// // // //       name: data.name,
// // // //       username: data.username,
// // // //       passwordHash,
// // // //       kioskLocked: data.kioskLocked ?? false, // NEW - default to false if not provided
// // // //     } as any);

// // // //     await UserLocation.bulkCreate(
// // // //       data.locationIds.map((locationId) => ({ userId: user.id, locationId })),
// // // //     );

// // // //     return {
// // // //       id: user.id,
// // // //       name: user.name,
// // // //       username: user.username,
// // // //       role: role.name,
// // // //       isActive: user.isActive,
// // // //       locationIds: data.locationIds,
// // // //     };
// // // //   }

// // // //   // NEW - the missing piece. Reuses getManageableUser for the same
// // // //   // permission model createUser/deactivateUser already enforce: a
// // // //   // location_admin can only touch cashiers on branches they themselves
// // // //   // manage, and can't elevate anyone's role beyond cashier.
// // // //   async updateUser(
// // // //     creator: CreatorContext,
// // // //     targetUserId: string,
// // // //     data: UpdateUserDTO,
// // // //   ) {
// // // //     this.assertNotSelf(creator, targetUserId, "edit");

// // // //     const user = await this.getManageableUser(creator, targetUserId);
// // // //     const currentRole = (user as any).Role;

// // // //     if (creator.role === "location_admin") {
// // // //       if (data.locationIds) {
// // // //         const notOwned = data.locationIds.filter(
// // // //           (id) => !creator.locationIds.includes(id),
// // // //         );
// // // //         if (notOwned.length > 0) {
// // // //           throw new ForbiddenError(
// // // //             "You can only assign users to branches you manage yourself",
// // // //           );
// // // //         }
// // // //       }
// // // //       if (data.role && data.role !== "cashier") {
// // // //         throw new ForbiddenError("Location admins can only manage cashiers");
// // // //       }
// // // //     }

// // // //     if (data.username && data.username !== user.username) {
// // // //       const existing = await userRepository.findByUsernameWithRole(
// // // //         data.username,
// // // //       );
// // // //       if (existing && existing.id !== targetUserId) {
// // // //         throw new ConflictError(`Username "${data.username}" is already taken`);
// // // //       }
// // // //     }

// // // //     const updates: Record<string, unknown> = {};
// // // //     if (data.name) updates.name = data.name;
// // // //     if (data.username) updates.username = data.username;
// // // //     if (data.password)
// // // //       updates.passwordHash = bcrypt.hashSync(data.password, 10);

// // // //     let newRoleName = currentRole.name;
// // // //     if (data.role) {
// // // //       const newRole = await roleRepository.findByName(data.role);
// // // //       if (!newRole) {
// // // //         throw new NotFoundError(`Role "${data.role}" not found`);
// // // //       }
// // // //       updates.roleId = newRole.id;
// // // //       newRoleName = newRole.name;
// // // //     }

// // // //     const updated = await userRepository.updateForTenant(
// // // //       creator.tenantId,
// // // //       targetUserId,
// // // //       updates as any,
// // // //     );

// // // //     if (data.locationIds) {
// // // //       for (const locationId of data.locationIds) {
// // // //         const location = await locationRepository.findByIdForTenant(
// // // //           creator.tenantId,
// // // //           locationId,
// // // //         );
// // // //         if (!location) {
// // // //           throw new BadRequestError(
// // // //             `Location ${locationId} not found for this tenant`,
// // // //           );
// // // //         }
// // // //       }
// // // //       await UserLocation.destroy({ where: { userId: targetUserId } });
// // // //       await UserLocation.bulkCreate(
// // // //         data.locationIds.map((locationId) => ({
// // // //           userId: targetUserId,
// // // //           locationId,
// // // //         })),
// // // //       );
// // // //     }

// // // //     const [withLocations] = await this.attachLocations(creator.tenantId, [
// // // //       {
// // // //         id: updated!.id,
// // // //         name: updated!.name,
// // // //         username: updated!.username,
// // // //         role: newRoleName,
// // // //         isActive: updated!.isActive,
// // // //       },
// // // //     ]);

// // // //     return withLocations;
// // // //   }

// // // //   async listUsers(creator: CreatorContext, options: ListUsersOptions = {}) {
// // // //     if (creator.role === "tenant_super_admin") {
// // // //       const page = options.page ?? 1;
// // // //       const pageSize = options.pageSize ?? 20;

// // // //       const { rows, count } = await userRepository.findAndCountForTenant(
// // // //         creator.tenantId,
// // // //         {
// // // //           include: [{ model: Role }],
// // // //           limit: pageSize,
// // // //           offset: (page - 1) * pageSize,
// // // //           order: [["createdAt", "DESC"]],
// // // //         },
// // // //       );

// // // //       const baseUsers = rows.map((user) => ({
// // // //         id: user.id,
// // // //         name: user.name,
// // // //         username: user.username,
// // // //         role: (user as any).Role.name,
// // // //         isActive: user.isActive,
// // // //       }));

// // // //       return {
// // // //         users: await this.attachLocations(creator.tenantId, baseUsers),
// // // //         pagination: {
// // // //           page,
// // // //           pageSize,
// // // //           total: count,
// // // //           totalPages: Math.ceil(count / pageSize),
// // // //         },
// // // //       };
// // // //     }

// // // //     const users = await userRepository.findAllForLocationsWithRole(
// // // //       creator.tenantId,
// // // //       creator.locationIds,
// // // //     );

// // // //     const baseUsers = users.map((user) => ({
// // // //       id: user.id,
// // // //       name: user.name,
// // // //       username: user.username,
// // // //       role: (user as any).Role.name,
// // // //       isActive: user.isActive,
// // // //     }));

// // // //     return {
// // // //       users: await this.attachLocations(creator.tenantId, baseUsers),
// // // //       pagination: null,
// // // //     };
// // // //   }

// // // //   async getUserById(creator: CreatorContext, targetUserId: string) {
// // // //     const user = await this.getManageableUser(creator, targetUserId);
// // // //     const role = (user as any).Role;

// // // //     const [withLocations] = await this.attachLocations(creator.tenantId, [
// // // //       {
// // // //         id: user.id,
// // // //         name: user.name,
// // // //         username: user.username,
// // // //         role: role.name,
// // // //         isActive: user.isActive,
// // // //       },
// // // //     ]);

// // // //     return {
// // // //       ...withLocations,
// // // //       createdAt: (user as any).createdAt,
// // // //     };
// // // //   }

// // // //   async deactivateUser(creator: CreatorContext, targetUserId: string) {
// // // //     this.assertNotSelf(creator, targetUserId, "deactivate");
// // // //     const user = await this.getManageableUser(creator, targetUserId);
// // // //     if (!user.isActive) {
// // // //       throw new BadRequestError("User is already inactive");
// // // //     }
// // // //     const updated = await userRepository.updateForTenant(
// // // //       creator.tenantId,
// // // //       targetUserId,
// // // //       {
// // // //         isActive: false,
// // // //       } as any,
// // // //     );
// // // //     return {
// // // //       id: updated.id,
// // // //       name: updated.name,
// // // //       username: updated.username,
// // // //       isActive: updated.isActive,
// // // //     };
// // // //   }

// // // //   async reactivateUser(creator: CreatorContext, targetUserId: string) {
// // // //     this.assertNotSelf(creator, targetUserId, "reactivate");
// // // //     const user = await this.getManageableUser(creator, targetUserId);
// // // //     if (user.isActive) {
// // // //       throw new BadRequestError("User is already active");
// // // //     }
// // // //     const updated = await userRepository.updateForTenant(
// // // //       creator.tenantId,
// // // //       targetUserId,
// // // //       {
// // // //         isActive: true,
// // // //       } as any,
// // // //     );
// // // //     return {
// // // //       id: updated.id,
// // // //       name: updated.name,
// // // //       username: updated.username,
// // // //       isActive: updated.isActive,
// // // //     };
// // // //   }

// // // //   async deleteUser(creator: CreatorContext, targetUserId: string) {
// // // //     this.assertNotSelf(creator, targetUserId, "delete");
// // // //     if (creator.role !== "tenant_super_admin") {
// // // //       throw new ForbiddenError(
// // // //         "Only a tenant super admin can remove a staff member",
// // // //       );
// // // //     }
// // // //     const user = await userRepository.findByIdForTenant(
// // // //       creator.tenantId,
// // // //       targetUserId,
// // // //     );
// // // //     if (!user) {
// // // //       throw new NotFoundError("User not found");
// // // //     }
// // // //     await userRepository.deleteForTenant(creator.tenantId, targetUserId);
// // // //   }

// // // //   private async getManageableUser(
// // // //     creator: CreatorContext,
// // // //     targetUserId: string,
// // // //   ) {
// // // //     const user = await userRepository.findByIdForTenant(
// // // //       creator.tenantId,
// // // //       targetUserId,
// // // //       {
// // // //         include: [{ model: Role }],
// // // //       },
// // // //     );
// // // //     if (!user) {
// // // //       throw new NotFoundError("User not found");
// // // //     }

// // // //     if (creator.role === "location_admin") {
// // // //       const role = (user as any).Role;
// // // //       if (role.name !== "cashier") {
// // // //         throw new ForbiddenError("Location admins can only manage cashiers");
// // // //       }
// // // //       const targetLocationIds =
// // // //         await userRepository.getLocationIds(targetUserId);
// // // //       const managesThisUser = targetLocationIds.some((id) =>
// // // //         creator.locationIds.includes(id),
// // // //       );
// // // //       if (!managesThisUser) {
// // // //         throw new ForbiddenError(
// // // //           "You can only manage users assigned to your own branches",
// // // //         );
// // // //       }
// // // //     }

// // // //     return user;
// // // //   }
// // // // }

// // // // export default new UserService();

// // // import bcrypt from "bcryptjs";
// // // import { userRepository } from "../repositories/user.repository";
// // // import roleRepository from "../repositories/role.repository";
// // // import { LocationRepository } from "../repositories/location.repository";
// // // import { CreateUserDTO, UpdateUserDTO } from "../dto/user.dto";
// // // import {
// // //   BadRequestError,
// // //   NotFoundError,
// // //   ConflictError,
// // //   ForbiddenError,
// // // } from "../utils/errors/app.error";
// // // import UserLocation from "../db/models/userLocation";
// // // import Role from "../db/models/role";
// // // import userSessionService from "./userSession.service";

// // // const locationRepository = new LocationRepository();

// // // interface CreatorContext {
// // //   tenantId: string;
// // //   userId: string; // NEW - needed to detect "acting on your own account"
// // //   role: string;
// // //   locationIds: string[];
// // // }

// // // interface ListUsersOptions {
// // //   page?: number;
// // //   pageSize?: number;
// // // }

// // // class UserService {
// // //   private async attachLocations<T extends { id: string }>(
// // //     tenantId: string,
// // //     users: T[],
// // //   ): Promise<(T & { locations: { id: string; name: string }[] })[]> {
// // //     const userIds = users.map((u) => u.id);
// // //     const locationIdsByUser =
// // //       await userRepository.getLocationIdsForUsers(userIds);
// // //     const allLocationIds = [
// // //       ...new Set(Object.values(locationIdsByUser).flat()),
// // //     ];

// // //     const locations = allLocationIds.length
// // //       ? await locationRepository.findAllForTenant(tenantId, {
// // //           where: { id: allLocationIds },
// // //         } as any)
// // //       : [];

// // //     const locationById = new Map(
// // //       locations.map((l: any) => [l.id, { id: l.id, name: l.name }]),
// // //     );

// // //     return users.map((u) => ({
// // //       ...u,
// // //       locations: (locationIdsByUser[u.id] ?? [])
// // //         .map((id) => locationById.get(id))
// // //         .filter(Boolean) as { id: string; name: string }[],
// // //     }));
// // //   }

// // //   // Shared guard - a manager can never deactivate/reactivate/delete/edit
// // //   // their own account through the staff-management screen. This runs on
// // //   // the backend regardless of what the frontend hides, since the frontend
// // //   // check alone is never sufficient.
// // //   private assertNotSelf(
// // //     creator: CreatorContext,
// // //     targetUserId: string,
// // //     action: string,
// // //   ) {
// // //     if (creator.userId === targetUserId) {
// // //       throw new ForbiddenError(
// // //         `You cannot ${action} your own account from here`,
// // //       );
// // //     }
// // //   }

// // //   async createUser(creator: CreatorContext, data: CreateUserDTO) {
// // //     if (creator.role === "location_admin") {
// // //       if (data.role !== "cashier") {
// // //         throw new ForbiddenError("Location admins can only create cashiers");
// // //       }
// // //       const notOwned = data.locationIds.filter(
// // //         (id) => !creator.locationIds.includes(id),
// // //       );
// // //       if (notOwned.length > 0) {
// // //         throw new ForbiddenError(
// // //           "You can only assign users to branches you manage yourself",
// // //         );
// // //       }
// // //     }

// // //     const existing = await userRepository.findByUsernameWithRole(data.username);
// // //     if (existing) {
// // //       throw new ConflictError(`Username "${data.username}" is already taken`);
// // //     }

// // //     const role = await roleRepository.findByName(data.role);
// // //     if (!role) {
// // //       throw new NotFoundError(`Role "${data.role}" not found`);
// // //     }

// // //     for (const locationId of data.locationIds) {
// // //       const location = await locationRepository.findByIdForTenant(
// // //         creator.tenantId,
// // //         locationId,
// // //       );
// // //       if (!location) {
// // //         throw new BadRequestError(
// // //           `Location ${locationId} not found for this tenant`,
// // //         );
// // //       }
// // //     }

// // //     const passwordHash = bcrypt.hashSync(data.password, 10);

// // //     const user = await userRepository.createForTenant(creator.tenantId, {
// // //       roleId: role.id,
// // //       name: data.name,
// // //       username: data.username,
// // //       passwordHash,
// // //       kioskLocked: data.kioskLocked ?? false, // NEW - default to false if not provided
// // //     } as any);

// // //     await UserLocation.bulkCreate(
// // //       data.locationIds.map((locationId) => ({ userId: user.id, locationId })),
// // //     );

// // //     return {
// // //       id: user.id,
// // //       name: user.name,
// // //       username: user.username,
// // //       role: role.name,
// // //       isActive: user.isActive,
// // //       locationIds: data.locationIds,
// // //     };
// // //   }

// // //   // NEW - the missing piece. Reuses getManageableUser for the same
// // //   // permission model createUser/deactivateUser already enforce: a
// // //   // location_admin can only touch cashiers on branches they themselves
// // //   // manage, and can't elevate anyone's role beyond cashier.
// // //   async updateUser(
// // //     creator: CreatorContext,
// // //     targetUserId: string,
// // //     data: UpdateUserDTO,
// // //   ) {
// // //     this.assertNotSelf(creator, targetUserId, "edit");

// // //     const user = await this.getManageableUser(creator, targetUserId);
// // //     const currentRole = (user as any).Role;

// // //     if (creator.role === "location_admin") {
// // //       if (data.locationIds) {
// // //         const notOwned = data.locationIds.filter(
// // //           (id) => !creator.locationIds.includes(id),
// // //         );
// // //         if (notOwned.length > 0) {
// // //           throw new ForbiddenError(
// // //             "You can only assign users to branches you manage yourself",
// // //           );
// // //         }
// // //       }
// // //       if (data.role && data.role !== "cashier") {
// // //         throw new ForbiddenError("Location admins can only manage cashiers");
// // //       }
// // //     }

// // //     if (data.username && data.username !== user.username) {
// // //       const existing = await userRepository.findByUsernameWithRole(
// // //         data.username,
// // //       );
// // //       if (existing && existing.id !== targetUserId) {
// // //         throw new ConflictError(`Username "${data.username}" is already taken`);
// // //       }
// // //     }

// // //     const updates: Record<string, unknown> = {};
// // //     if (data.name) updates.name = data.name;
// // //     if (data.username) updates.username = data.username;
// // //     if (data.password)
// // //       updates.passwordHash = bcrypt.hashSync(data.password, 10);

// // //     let newRoleName = currentRole.name;
// // //     if (data.role) {
// // //       const newRole = await roleRepository.findByName(data.role);
// // //       if (!newRole) {
// // //         throw new NotFoundError(`Role "${data.role}" not found`);
// // //       }
// // //       updates.roleId = newRole.id;
// // //       newRoleName = newRole.name;
// // //     }

// // //     const updated = await userRepository.updateForTenant(
// // //       creator.tenantId,
// // //       targetUserId,
// // //       updates as any,
// // //     );

// // //     if (data.locationIds) {
// // //       for (const locationId of data.locationIds) {
// // //         const location = await locationRepository.findByIdForTenant(
// // //           creator.tenantId,
// // //           locationId,
// // //         );
// // //         if (!location) {
// // //           throw new BadRequestError(
// // //             `Location ${locationId} not found for this tenant`,
// // //           );
// // //         }
// // //       }
// // //       await UserLocation.destroy({ where: { userId: targetUserId } });
// // //       await UserLocation.bulkCreate(
// // //         data.locationIds.map((locationId) => ({
// // //           userId: targetUserId,
// // //           locationId,
// // //         })),
// // //       );
// // //     }

// // //     // Phase 1A - a changed password, role or branch list means the person's
// // //     // existing sessions (token baked with the OLD role/branches) must end.
// // //     if (
// // //       data.password ||
// // //       (data.role && data.role !== currentRole.name) ||
// // //       data.locationIds
// // //     ) {
// // //       await userSessionService.revokeAllSessions(targetUserId);
// // //     }

// // //     const [withLocations] = await this.attachLocations(creator.tenantId, [
// // //       {
// // //         id: updated!.id,
// // //         name: updated!.name,
// // //         username: updated!.username,
// // //         role: newRoleName,
// // //         isActive: updated!.isActive,
// // //       },
// // //     ]);

// // //     return withLocations;
// // //   }

// // //   async listUsers(creator: CreatorContext, options: ListUsersOptions = {}) {
// // //     if (creator.role === "tenant_super_admin") {
// // //       const page = options.page ?? 1;
// // //       const pageSize = options.pageSize ?? 20;

// // //       const { rows, count } = await userRepository.findAndCountForTenant(
// // //         creator.tenantId,
// // //         {
// // //           include: [{ model: Role }],
// // //           limit: pageSize,
// // //           offset: (page - 1) * pageSize,
// // //           order: [["createdAt", "DESC"]],
// // //         },
// // //       );

// // //       const baseUsers = rows.map((user) => ({
// // //         id: user.id,
// // //         name: user.name,
// // //         username: user.username,
// // //         role: (user as any).Role.name,
// // //         isActive: user.isActive,
// // //       }));

// // //       return {
// // //         users: await this.attachLocations(creator.tenantId, baseUsers),
// // //         pagination: {
// // //           page,
// // //           pageSize,
// // //           total: count,
// // //           totalPages: Math.ceil(count / pageSize),
// // //         },
// // //       };
// // //     }

// // //     const users = await userRepository.findAllForLocationsWithRole(
// // //       creator.tenantId,
// // //       creator.locationIds,
// // //     );

// // //     const baseUsers = users.map((user) => ({
// // //       id: user.id,
// // //       name: user.name,
// // //       username: user.username,
// // //       role: (user as any).Role.name,
// // //       isActive: user.isActive,
// // //     }));

// // //     return {
// // //       users: await this.attachLocations(creator.tenantId, baseUsers),
// // //       pagination: null,
// // //     };
// // //   }

// // //   async getUserById(creator: CreatorContext, targetUserId: string) {
// // //     const user = await this.getManageableUser(creator, targetUserId);
// // //     const role = (user as any).Role;

// // //     const [withLocations] = await this.attachLocations(creator.tenantId, [
// // //       {
// // //         id: user.id,
// // //         name: user.name,
// // //         username: user.username,
// // //         role: role.name,
// // //         isActive: user.isActive,
// // //       },
// // //     ]);

// // //     return {
// // //       ...withLocations,
// // //       createdAt: (user as any).createdAt,
// // //     };
// // //   }

// // //   async deactivateUser(creator: CreatorContext, targetUserId: string) {
// // //     this.assertNotSelf(creator, targetUserId, "deactivate");
// // //     const user = await this.getManageableUser(creator, targetUserId);
// // //     if (!user.isActive) {
// // //       throw new BadRequestError("User is already inactive");
// // //     }
// // //     const updated = await userRepository.updateForTenant(
// // //       creator.tenantId,
// // //       targetUserId,
// // //       {
// // //         isActive: false,
// // //       } as any,
// // //     );
// // //     // Phase 1A - end the person's sessions right now, not in 8 hours.
// // //     await userSessionService.revokeAllSessions(targetUserId);
// // //     return {
// // //       id: updated.id,
// // //       name: updated.name,
// // //       username: updated.username,
// // //       isActive: updated.isActive,
// // //     };
// // //   }

// // //   async reactivateUser(creator: CreatorContext, targetUserId: string) {
// // //     this.assertNotSelf(creator, targetUserId, "reactivate");
// // //     const user = await this.getManageableUser(creator, targetUserId);
// // //     if (user.isActive) {
// // //       throw new BadRequestError("User is already active");
// // //     }
// // //     const updated = await userRepository.updateForTenant(
// // //       creator.tenantId,
// // //       targetUserId,
// // //       {
// // //         isActive: true,
// // //       } as any,
// // //     );
// // //     userSessionService.forgetUser(targetUserId);
// // //     return {
// // //       id: updated.id,
// // //       name: updated.name,
// // //       username: updated.username,
// // //       isActive: updated.isActive,
// // //     };
// // //   }

// // //   async deleteUser(creator: CreatorContext, targetUserId: string) {
// // //     this.assertNotSelf(creator, targetUserId, "delete");
// // //     if (creator.role !== "tenant_super_admin") {
// // //       throw new ForbiddenError(
// // //         "Only a tenant super admin can remove a staff member",
// // //       );
// // //     }
// // //     const user = await userRepository.findByIdForTenant(
// // //       creator.tenantId,
// // //       targetUserId,
// // //     );
// // //     if (!user) {
// // //       throw new NotFoundError("User not found");
// // //     }
// // //     await userRepository.deleteForTenant(creator.tenantId, targetUserId);
// // //     userSessionService.forgetUser(targetUserId);
// // //   }

// // //   private async getManageableUser(
// // //     creator: CreatorContext,
// // //     targetUserId: string,
// // //   ) {
// // //     const user = await userRepository.findByIdForTenant(
// // //       creator.tenantId,
// // //       targetUserId,
// // //       {
// // //         include: [{ model: Role }],
// // //       },
// // //     );
// // //     if (!user) {
// // //       throw new NotFoundError("User not found");
// // //     }

// // //     if (creator.role === "location_admin") {
// // //       const role = (user as any).Role;
// // //       if (role.name !== "cashier") {
// // //         throw new ForbiddenError("Location admins can only manage cashiers");
// // //       }
// // //       const targetLocationIds =
// // //         await userRepository.getLocationIds(targetUserId);
// // //       const managesThisUser = targetLocationIds.some((id) =>
// // //         creator.locationIds.includes(id),
// // //       );
// // //       if (!managesThisUser) {
// // //         throw new ForbiddenError(
// // //           "You can only manage users assigned to your own branches",
// // //         );
// // //       }
// // //     }

// // //     return user;
// // //   }
// // // }

// // // export default new UserService();

// // import {
// //   canManageRole,
// //   isRoleAvailableForTenant,
// //   isRoleEnabled,
// //   getRoleDefinition,
// // } from "../constants/roles.registry";
// // import userPermissionRepository from "../repositories/userPermission.repository";
// // import Tenant from "../db/models/tenant";
// // import User from "../db/models/user";
// // import bcrypt from "bcryptjs";
// // import { userRepository } from "../repositories/user.repository";
// // import roleRepository from "../repositories/role.repository";
// // import { LocationRepository } from "../repositories/location.repository";
// // import { CreateUserDTO, UpdateUserDTO } from "../dto/user.dto";
// // import {
// //   BadRequestError,
// //   NotFoundError,
// //   ConflictError,
// //   ForbiddenError,
// // } from "../utils/errors/app.error";
// // import UserLocation from "../db/models/userLocation";
// // import Role from "../db/models/role";
// // import userSessionService from "./userSession.service";

// // const locationRepository = new LocationRepository();

// // interface CreatorContext {
// //   tenantId: string;
// //   userId: string; // NEW - needed to detect "acting on your own account"
// //   role: string;
// //   locationIds: string[];
// // }

// // interface ListUsersOptions {
// //   page?: number;
// //   pageSize?: number;
// // }

// // class UserService {
// //   private async attachLocations<T extends { id: string }>(
// //     tenantId: string,
// //     users: T[],
// //   ): Promise<(T & { locations: { id: string; name: string }[] })[]> {
// //     const userIds = users.map((u) => u.id);
// //     const locationIdsByUser =
// //       await userRepository.getLocationIdsForUsers(userIds);
// //     const allLocationIds = [
// //       ...new Set(Object.values(locationIdsByUser).flat()),
// //     ];

// //     const locations = allLocationIds.length
// //       ? await locationRepository.findAllForTenant(tenantId, {
// //           where: { id: allLocationIds },
// //         } as any)
// //       : [];

// //     const locationById = new Map(
// //       locations.map((l: any) => [l.id, { id: l.id, name: l.name }]),
// //     );

// //     return users.map((u) => ({
// //       ...u,
// //       locations: (locationIdsByUser[u.id] ?? [])
// //         .map((id) => locationById.get(id))
// //         .filter(Boolean) as { id: string; name: string }[],
// //     }));
// //   }

// //   // Shared guard - a manager can never deactivate/reactivate/delete/edit
// //   // their own account through the staff-management screen. This runs on
// //   // the backend regardless of what the frontend hides, since the frontend
// //   // check alone is never sufficient.
// //   private assertNotSelf(
// //     creator: CreatorContext,
// //     targetUserId: string,
// //     action: string,
// //   ) {
// //     if (creator.userId === targetUserId) {
// //       throw new ForbiddenError(
// //         `You cannot ${action} your own account from here`,
// //       );
// //     }
// //   }

// //   async createUser(creator: CreatorContext, data: CreateUserDTO) {
// //     await this.assertRoleAssignable(creator.tenantId, data.role);
// //     if (creator.role !== "tenant_super_admin") {
// //       if (!canManageRole(creator.role, data.role)) {
// //         throw new ForbiddenError(
// //           creator.role === "location_admin"
// //             ? "Location admins can only create cashiers"
// //             : "You can only create users below your own level",
// //         );
// //       }
// //       const notOwned = data.locationIds.filter(
// //         (id) => !creator.locationIds.includes(id),
// //       );
// //       if (notOwned.length > 0) {
// //         throw new ForbiddenError(
// //           "You can only assign users to branches you manage yourself",
// //         );
// //       }
// //     }

// //     const existing = await userRepository.findByUsernameWithRole(data.username);
// //     if (existing) {
// //       throw new ConflictError(`Username "${data.username}" is already taken`);
// //     }

// //     const role = await roleRepository.findByName(data.role);
// //     if (!role) {
// //       throw new NotFoundError(`Role "${data.role}" not found`);
// //     }

// //     for (const locationId of data.locationIds) {
// //       const location = await locationRepository.findByIdForTenant(
// //         creator.tenantId,
// //         locationId,
// //       );
// //       if (!location) {
// //         throw new BadRequestError(
// //           `Location ${locationId} not found for this tenant`,
// //         );
// //       }
// //     }

// //     const passwordHash = bcrypt.hashSync(data.password, 10);

// //     const user = await userRepository.createForTenant(creator.tenantId, {
// //       roleId: role.id,
// //       name: data.name,
// //       username: data.username,
// //       passwordHash,
// //       kioskLocked: data.kioskLocked ?? false, // NEW - default to false if not provided
// //     } as any);

// //     await UserLocation.bulkCreate(
// //       data.locationIds.map((locationId) => ({ userId: user.id, locationId })),
// //     );

// //     return {
// //       id: user.id,
// //       name: user.name,
// //       username: user.username,
// //       role: role.name,
// //       isActive: user.isActive,
// //       locationIds: data.locationIds,
// //     };
// //   }

// //   // NEW - the missing piece. Reuses getManageableUser for the same
// //   // permission model createUser/deactivateUser already enforce: a
// //   // location_admin can only touch cashiers on branches they themselves
// //   // manage, and can't elevate anyone's role beyond cashier.
// //   async updateUser(
// //     creator: CreatorContext,
// //     targetUserId: string,
// //     data: UpdateUserDTO,
// //   ) {
// //     this.assertNotSelf(creator, targetUserId, "edit");

// //     const user = await this.getManageableUser(creator, targetUserId);
// //     const currentRole = (user as any).Role;

// //     if (data.role) {
// //       await this.assertRoleAssignable(creator.tenantId, data.role);
// //     }
// //     if (creator.role !== "tenant_super_admin") {
// //       if (data.locationIds) {
// //         const notOwned = data.locationIds.filter(
// //           (id) => !creator.locationIds.includes(id),
// //         );
// //         if (notOwned.length > 0) {
// //           throw new ForbiddenError(
// //             "You can only assign users to branches you manage yourself",
// //           );
// //         }
// //       }
// //       if (data.role && !canManageRole(creator.role, data.role)) {
// //         throw new ForbiddenError(
// //           creator.role === "location_admin"
// //             ? "Location admins can only manage cashiers"
// //             : "You can only assign roles below your own level",
// //         );
// //       }
// //     }

// //     if (data.username && data.username !== user.username) {
// //       const existing = await userRepository.findByUsernameWithRole(
// //         data.username,
// //       );
// //       if (existing && existing.id !== targetUserId) {
// //         throw new ConflictError(`Username "${data.username}" is already taken`);
// //       }
// //     }

// //     const updates: Record<string, unknown> = {};
// //     if (data.name) updates.name = data.name;
// //     if (data.username) updates.username = data.username;
// //     if (data.password)
// //       updates.passwordHash = bcrypt.hashSync(data.password, 10);

// //     let newRoleName = currentRole.name;
// //     if (data.role) {
// //       const newRole = await roleRepository.findByName(data.role);
// //       if (!newRole) {
// //         throw new NotFoundError(`Role "${data.role}" not found`);
// //       }
// //       updates.roleId = newRole.id;
// //       newRoleName = newRole.name;
// //     }

// //     const updated = await userRepository.updateForTenant(
// //       creator.tenantId,
// //       targetUserId,
// //       updates as any,
// //     );

// //     if (data.locationIds) {
// //       for (const locationId of data.locationIds) {
// //         const location = await locationRepository.findByIdForTenant(
// //           creator.tenantId,
// //           locationId,
// //         );
// //         if (!location) {
// //           throw new BadRequestError(
// //             `Location ${locationId} not found for this tenant`,
// //           );
// //         }
// //       }
// //       await UserLocation.destroy({ where: { userId: targetUserId } });
// //       await UserLocation.bulkCreate(
// //         data.locationIds.map((locationId) => ({
// //           userId: targetUserId,
// //           locationId,
// //         })),
// //       );
// //     }

// //     // Phase 1A - a changed password, role or branch list means the person's
// //     // existing sessions (token baked with the OLD role/branches) must end.
// //     if (
// //       data.password ||
// //       (data.role && data.role !== currentRole.name) ||
// //       data.locationIds
// //     ) {
// //       await userSessionService.revokeAllSessions(targetUserId);
// //     }

// //     const [withLocations] = await this.attachLocations(creator.tenantId, [
// //       {
// //         id: updated!.id,
// //         name: updated!.name,
// //         username: updated!.username,
// //         role: newRoleName,
// //         isActive: updated!.isActive,
// //       },
// //     ]);

// //     return withLocations;
// //   }

// //   async listUsers(creator: CreatorContext, options: ListUsersOptions = {}) {
// //     if (creator.role === "tenant_super_admin") {
// //       const page = options.page ?? 1;
// //       const pageSize = options.pageSize ?? 20;

// //       const { rows, count } = await userRepository.findAndCountForTenant(
// //         creator.tenantId,
// //         {
// //           include: [{ model: Role }],
// //           limit: pageSize,
// //           offset: (page - 1) * pageSize,
// //           order: [["createdAt", "DESC"]],
// //         },
// //       );

// //       const baseUsers = rows.map((user) => ({
// //         id: user.id,
// //         name: user.name,
// //         username: user.username,
// //         role: (user as any).Role.name,
// //         isActive: user.isActive,
// //       }));

// //       return {
// //         users: await this.attachLocations(creator.tenantId, baseUsers),
// //         pagination: {
// //           page,
// //           pageSize,
// //           total: count,
// //           totalPages: Math.ceil(count / pageSize),
// //         },
// //       };
// //     }

// //     const users = await userRepository.findAllForLocationsWithRole(
// //       creator.tenantId,
// //       creator.locationIds,
// //     );

// //     const baseUsers = users.map((user) => ({
// //       id: user.id,
// //       name: user.name,
// //       username: user.username,
// //       role: (user as any).Role.name,
// //       isActive: user.isActive,
// //     }));

// //     return {
// //       users: await this.attachLocations(creator.tenantId, baseUsers),
// //       pagination: null,
// //     };
// //   }

// //   async getUserById(creator: CreatorContext, targetUserId: string) {
// //     const user = await this.getManageableUser(creator, targetUserId);
// //     const role = (user as any).Role;

// //     const [withLocations] = await this.attachLocations(creator.tenantId, [
// //       {
// //         id: user.id,
// //         name: user.name,
// //         username: user.username,
// //         role: role.name,
// //         isActive: user.isActive,
// //       },
// //     ]);

// //     return {
// //       ...withLocations,
// //       createdAt: (user as any).createdAt,
// //     };
// //   }

// //   async deactivateUser(creator: CreatorContext, targetUserId: string) {
// //     this.assertNotSelf(creator, targetUserId, "deactivate");
// //     const user = await this.getManageableUser(creator, targetUserId);
// //     if (!user.isActive) {
// //       throw new BadRequestError("User is already inactive");
// //     }
// //     const updated = await userRepository.updateForTenant(
// //       creator.tenantId,
// //       targetUserId,
// //       {
// //         isActive: false,
// //       } as any,
// //     );
// //     // Phase 1A - end the person's sessions right now, not in 8 hours.
// //     await userSessionService.revokeAllSessions(targetUserId);
// //     return {
// //       id: updated.id,
// //       name: updated.name,
// //       username: updated.username,
// //       isActive: updated.isActive,
// //     };
// //   }

// //   async reactivateUser(creator: CreatorContext, targetUserId: string) {
// //     this.assertNotSelf(creator, targetUserId, "reactivate");
// //     const user = await this.getManageableUser(creator, targetUserId);
// //     if (user.isActive) {
// //       throw new BadRequestError("User is already active");
// //     }
// //     const updated = await userRepository.updateForTenant(
// //       creator.tenantId,
// //       targetUserId,
// //       {
// //         isActive: true,
// //       } as any,
// //     );
// //     userSessionService.forgetUser(targetUserId);
// //     return {
// //       id: updated.id,
// //       name: updated.name,
// //       username: updated.username,
// //       isActive: updated.isActive,
// //     };
// //   }

// //   async deleteUser(creator: CreatorContext, targetUserId: string) {
// //     this.assertNotSelf(creator, targetUserId, "delete");
// //     if (creator.role !== "tenant_super_admin") {
// //       throw new ForbiddenError(
// //         "Only a tenant super admin can remove a staff member",
// //       );
// //     }
// //     const user = await userRepository.findByIdForTenant(
// //       creator.tenantId,
// //       targetUserId,
// //     );
// //     if (!user) {
// //       throw new NotFoundError("User not found");
// //     }
// //     await userRepository.deleteForTenant(creator.tenantId, targetUserId);
// //     userSessionService.forgetUser(targetUserId);
// //     await userPermissionRepository.deleteForUser(targetUserId);
// //   }

// //   // Phase 1C - the four original roles are always assignable (as before). A
// //   // newer role (Controller...) must be switched on AND be allowed for this
// //   // kind of company, so nobody can create one before it is meant to exist.
// //   private async assertRoleAssignable(tenantId: string, roleKey: string) {
// //     if (roleKey === "location_admin" || roleKey === "cashier") return;
// //     if (!getRoleDefinition(roleKey) || !isRoleEnabled(roleKey)) {
// //       throw new BadRequestError("This role is not available yet");
// //     }
// //     const tenant = await Tenant.findByPk(tenantId);
// //     if (!tenant || !isRoleAvailableForTenant(roleKey, tenant.isInternal)) {
// //       throw new BadRequestError("This role is not available for your company");
// //     }
// //   }

// //   // Phase 1C - lets a manager end a lockout (too many wrong passwords)
// //   // instead of waiting for it to run out. Same rules as editing the person:
// //   // only people below you, only in your own branches, never yourself.
// //   async unlockUser(creator: CreatorContext, targetUserId: string) {
// //     this.assertNotSelf(creator, targetUserId, "unlock");
// //     await this.getManageableUser(creator, targetUserId);
// //     await User.update(
// //       { failedLoginCount: 0, lockedUntil: null },
// //       { where: { id: targetUserId, tenantId: creator.tenantId } },
// //     );
// //     return { id: targetUserId, unlocked: true };
// //   }

// //   private async getManageableUser(
// //     creator: CreatorContext,
// //     targetUserId: string,
// //   ) {
// //     const user = await userRepository.findByIdForTenant(
// //       creator.tenantId,
// //       targetUserId,
// //       {
// //         include: [{ model: Role }],
// //       },
// //     );
// //     if (!user) {
// //       throw new NotFoundError("User not found");
// //     }

// //     if (creator.role !== "tenant_super_admin") {
// //       const role = (user as any).Role;
// //       if (!canManageRole(creator.role, role.name)) {
// //         throw new ForbiddenError(
// //           creator.role === "location_admin"
// //             ? "Location admins can only manage cashiers"
// //             : "You can only manage users below your own level",
// //         );
// //       }
// //       const targetLocationIds =
// //         await userRepository.getLocationIds(targetUserId);
// //       const managesThisUser = targetLocationIds.some((id) =>
// //         creator.locationIds.includes(id),
// //       );
// //       if (!managesThisUser) {
// //         throw new ForbiddenError(
// //           "You can only manage users assigned to your own branches",
// //         );
// //       }
// //     }

// //     return user;
// //   }
// // }

// // export default new UserService();

// import {
//   canManageRole,
//   isRoleAvailableForTenant,
//   isRoleEnabled,
//   getRoleDefinition,
// } from "../constants/roles.registry";
// import userPermissionRepository from "../repositories/userPermission.repository";
// import Tenant from "../db/models/tenant";
// import User from "../db/models/user";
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
// import userSessionService from "./userSession.service";
// import { usernamesAreTenantScoped } from "../utils/usernameScope";
// import {
//   normalizeStaffUsername,
//   staffUsernameProblem,
//   loginIdFor,
//   usernameIdeas,
// } from "../utils/usernameRules";
// import auditLogService from "./auditLog.service";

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

//   // NEW - the rules for a username someone is about to be given. Default
//   // ("global") mode: untouched, exactly as before. Per-company mode: trimmed,
//   // lower-case, simple characters, no "@" (that is the Login ID separator).
//   private prepareStaffUsername(raw: string): string {
//     if (!usernamesAreTenantScoped()) return raw;
//     const username = normalizeStaffUsername(raw);
//     const problem = staffUsernameProblem(username);
//     if (problem) throw new BadRequestError(problem);
//     return username;
//   }

//   // NEW - "is this username free in my company?" for the staff form.
//   async checkUsernameAvailable(creator: CreatorContext, raw: string) {
//     const username = usernamesAreTenantScoped()
//       ? normalizeStaffUsername(raw)
//       : String(raw ?? "").trim();
//     const tenantRow = await Tenant.findByPk(creator.tenantId, {
//       attributes: ["slug"],
//     });
//     const companyCode = tenantRow?.slug ?? null;
//     if (username.length < 3) {
//       return {
//         available: false,
//         username,
//         reason: "Username must be at least 3 characters",
//       };
//     }
//     if (usernamesAreTenantScoped()) {
//       const problem = staffUsernameProblem(username);
//       if (problem) return { available: false, username, reason: problem };
//     }
//     if (await userRepository.usernameTaken(username, creator.tenantId)) {
//       return {
//         available: false,
//         username,
//         reason: usernamesAreTenantScoped()
//           ? "Already used in your company"
//           : "Already taken",
//       };
//     }
//     return {
//       available: true,
//       username,
//       loginId: loginIdFor(username, companyCode),
//     };
//   }

//   // NEW - a few free usernames made from the person's name, each with the
//   // Login ID they would sign in with ("Ravi Kumar" -> ravi, ravi.kumar, ...).
//   async suggestUsernames(creator: CreatorContext, fullName: string) {
//     const tenantRow = await Tenant.findByPk(creator.tenantId, {
//       attributes: ["slug"],
//     });
//     const companyCode = tenantRow?.slug ?? null;
//     const ideas = usernameIdeas(fullName);
//     const free: string[] = [];
//     const wanted = 4;
//     for (const idea of ideas) {
//       if (free.length >= wanted) break;
//       if (!(await userRepository.usernameTaken(idea, creator.tenantId))) {
//         free.push(idea);
//       }
//     }
//     // Everything obvious is taken ("ravi" already exists): number the best one.
//     for (let n = 2; ideas[0] && free.length < wanted && n < 50; n++) {
//       const numbered = `${ideas[0]}${n}`;
//       if (
//         numbered.length <= 50 &&
//         !free.includes(numbered) &&
//         !(await userRepository.usernameTaken(numbered, creator.tenantId))
//       ) {
//         free.push(numbered);
//       }
//     }
//     return {
//       companyCode,
//       suggestions: free.map((username) => ({
//         username,
//         loginId: loginIdFor(username, companyCode),
//       })),
//     };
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
//     await this.assertRoleAssignable(creator.tenantId, data.role);
//     if (creator.role !== "tenant_super_admin") {
//       if (!canManageRole(creator.role, data.role)) {
//         throw new ForbiddenError(
//           creator.role === "location_admin"
//             ? "Location admins can only create cashiers"
//             : "You can only create users below your own level",
//         );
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

//     // CHANGED - same rule as before ("global" by default); only becomes
//     // per-company when USERNAME_SCOPE=tenant. In that mode a NEW username is
//     // also tidied (lower-case) and must be simple (letters, numbers, . - _).
//     const username = this.prepareStaffUsername(data.username);
//     if (await userRepository.usernameTaken(username, creator.tenantId)) {
//       throw new ConflictError(`Username "${username}" is already taken`);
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
//       username,
//       passwordHash,
//       kioskLocked: data.kioskLocked ?? false, // NEW - default to false if not provided
//     } as any);

//     await UserLocation.bulkCreate(
//       data.locationIds.map((locationId) => ({ userId: user.id, locationId })),
//     );

//     await this.audit(
//       creator,
//       "create",
//       { id: user.id, name: user.name },
//       `Created ${getRoleDefinition(role.name)?.label ?? role.name} account "${user.name}"`,
//       {
//         username: user.username,
//         role: role.name,
//         locationIds: data.locationIds,
//       },
//     );

//     // NEW - what this person types at sign-in, e.g. "ravi@gameon".
//     const tenantRow = await Tenant.findByPk(creator.tenantId, {
//       attributes: ["slug"],
//     });
//     return {
//       id: user.id,
//       name: user.name,
//       username: user.username,
//       loginId: loginIdFor(user.username, tenantRow?.slug),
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

//     if (data.role) {
//       await this.assertRoleAssignable(creator.tenantId, data.role);
//     }
//     if (creator.role !== "tenant_super_admin") {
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
//       if (data.role && !canManageRole(creator.role, data.role)) {
//         throw new ForbiddenError(
//           creator.role === "location_admin"
//             ? "Location admins can only manage cashiers"
//             : "You can only assign roles below your own level",
//         );
//       }
//     }

//     // A changed username goes through the same rules as a new one; an
//     // unchanged one (the edit form sends it back as-is) is never re-checked,
//     // so old usernames keep working.
//     let changedUsername: string | undefined;
//     if (data.username && data.username !== user.username) {
//       changedUsername = this.prepareStaffUsername(data.username);
//       if (
//         await userRepository.usernameTaken(
//           changedUsername,
//           user.tenantId,
//           targetUserId,
//         )
//       ) {
//         throw new ConflictError(
//           `Username "${changedUsername}" is already taken`,
//         );
//       }
//     }

//     const updates: Record<string, unknown> = {};
//     if (data.name) updates.name = data.name;
//     if (data.username) updates.username = changedUsername ?? data.username;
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

//     // Phase 1A - a changed password, role or branch list means the person's
//     // existing sessions (token baked with the OLD role/branches) must end.
//     if (
//       data.password ||
//       (data.role && data.role !== currentRole.name) ||
//       data.locationIds
//     ) {
//       await userSessionService.revokeAllSessions(targetUserId);
//     }

//     const roleChanged = !!data.role && data.role !== currentRole.name;
//     await this.audit(
//       creator,
//       "update",
//       { id: targetUserId, name: updated!.name },
//       roleChanged
//         ? `Changed role of "${updated!.name}" from ${currentRole.name} to ${newRoleName}`
//         : `Updated account "${updated!.name}"`,
//       {
//         fields: Object.keys(updates).map((k) =>
//           k === "passwordHash" ? "password" : k === "roleId" ? "role" : k,
//         ),
//         locationsChanged: !!data.locationIds,
//         fromRole: currentRole.name,
//         toRole: newRoleName,
//       },
//     );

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
//     // Phase 1A - end the person's sessions right now, not in 8 hours.
//     await userSessionService.revokeAllSessions(targetUserId);
//     await this.audit(
//       creator,
//       "update",
//       { id: targetUserId, name: updated.name },
//       `Deactivated account "${updated.name}"`,
//       { change: "deactivated" },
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
//     userSessionService.forgetUser(targetUserId);
//     await this.audit(
//       creator,
//       "update",
//       { id: targetUserId, name: updated.name },
//       `Reactivated account "${updated.name}"`,
//       { change: "reactivated" },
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
//     try {
//       await userRepository.deleteForTenant(creator.tenantId, targetUserId);
//     } catch (err: any) {
//       if (err?.name === "SequelizeForeignKeyConstraintError") {
//         throw new BadRequestError(
//           "This person has sign-in or activity history and cannot be deleted. Deactivate the account instead.",
//         );
//       }
//       throw err;
//     }
//     userSessionService.forgetUser(targetUserId);
//     await userPermissionRepository.deleteForUser(targetUserId);
//     await this.audit(
//       creator,
//       "delete",
//       { id: targetUserId, name: (user as any).name },
//       `Removed account "${(user as any).name}"`,
//       { username: (user as any).username },
//     );
//   }

//   // Phase 1C - the four original roles are always assignable (as before). A
//   // newer role (Controller...) must be switched on AND be allowed for this
//   // kind of company, so nobody can create one before it is meant to exist.
//   // Best-effort trail of who changed which account. Never throws.
//   private async audit(
//     creator: CreatorContext,
//     action: "create" | "update" | "delete",
//     target: { id: string; name?: string | null },
//     summary: string,
//     meta?: Record<string, unknown>,
//   ) {
//     await auditLogService.log({
//       tenantId: creator.tenantId,
//       actorId: creator.userId,
//       actorRole: creator.role,
//       action,
//       entityType: "user",
//       entityId: target.id,
//       summary,
//       meta: { targetName: target.name ?? null, ...(meta ?? {}) },
//     });
//   }

//   private async assertRoleAssignable(tenantId: string, roleKey: string) {
//     if (roleKey === "location_admin" || roleKey === "cashier") return;
//     if (!getRoleDefinition(roleKey) || !isRoleEnabled(roleKey)) {
//       throw new BadRequestError("This role is not available yet");
//     }
//     const tenant = await Tenant.findByPk(tenantId);
//     if (!tenant || !isRoleAvailableForTenant(roleKey, tenant.isInternal)) {
//       throw new BadRequestError("This role is not available for your company");
//     }
//   }

//   // Phase 1C - lets a manager end a lockout (too many wrong passwords)
//   // instead of waiting for it to run out. Same rules as editing the person:
//   // only people below you, only in your own branches, never yourself.
//   async unlockUser(creator: CreatorContext, targetUserId: string) {
//     this.assertNotSelf(creator, targetUserId, "unlock");
//     const target = await this.getManageableUser(creator, targetUserId);
//     await User.update(
//       { failedLoginCount: 0, lockedUntil: null },
//       { where: { id: targetUserId, tenantId: creator.tenantId } },
//     );
//     await this.audit(
//       creator,
//       "update",
//       { id: targetUserId, name: (target as any).name },
//       `Unlocked account "${(target as any).name}"`,
//       { change: "unlocked" },
//     );
//     return { id: targetUserId, unlocked: true };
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

//     if (creator.role !== "tenant_super_admin") {
//       const role = (user as any).Role;
//       if (!canManageRole(creator.role, role.name)) {
//         throw new ForbiddenError(
//           creator.role === "location_admin"
//             ? "Location admins can only manage cashiers"
//             : "You can only manage users below your own level",
//         );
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

// // // // import bcrypt from "bcryptjs";
// // // // import { userRepository } from "../repositories/user.repository";
// // // // import roleRepository from "../repositories/role.repository";
// // // // import { LocationRepository } from "../repositories/location.repository";
// // // // import { CreateUserDTO, UpdateUserDTO } from "../dto/user.dto";
// // // // import {
// // // //   BadRequestError,
// // // //   NotFoundError,
// // // //   ConflictError,
// // // //   ForbiddenError,
// // // // } from "../utils/errors/app.error";
// // // // import UserLocation from "../db/models/userLocation";
// // // // import Role from "../db/models/role";

// // // // const locationRepository = new LocationRepository();

// // // // interface CreatorContext {
// // // //   tenantId: string;
// // // //   userId: string; // NEW - needed to detect "acting on your own account"
// // // //   role: string;
// // // //   locationIds: string[];
// // // // }

// // // // interface ListUsersOptions {
// // // //   page?: number;
// // // //   pageSize?: number;
// // // // }

// // // // class UserService {
// // // //   private async attachLocations<T extends { id: string }>(
// // // //     tenantId: string,
// // // //     users: T[],
// // // //   ): Promise<(T & { locations: { id: string; name: string }[] })[]> {
// // // //     const userIds = users.map((u) => u.id);
// // // //     const locationIdsByUser =
// // // //       await userRepository.getLocationIdsForUsers(userIds);
// // // //     const allLocationIds = [
// // // //       ...new Set(Object.values(locationIdsByUser).flat()),
// // // //     ];

// // // //     const locations = allLocationIds.length
// // // //       ? await locationRepository.findAllForTenant(tenantId, {
// // // //           where: { id: allLocationIds },
// // // //         } as any)
// // // //       : [];

// // // //     const locationById = new Map(
// // // //       locations.map((l: any) => [l.id, { id: l.id, name: l.name }]),
// // // //     );

// // // //     return users.map((u) => ({
// // // //       ...u,
// // // //       locations: (locationIdsByUser[u.id] ?? [])
// // // //         .map((id) => locationById.get(id))
// // // //         .filter(Boolean) as { id: string; name: string }[],
// // // //     }));
// // // //   }

// // // //   // Shared guard - a manager can never deactivate/reactivate/delete/edit
// // // //   // their own account through the staff-management screen. This runs on
// // // //   // the backend regardless of what the frontend hides, since the frontend
// // // //   // check alone is never sufficient.
// // // //   private assertNotSelf(
// // // //     creator: CreatorContext,
// // // //     targetUserId: string,
// // // //     action: string,
// // // //   ) {
// // // //     if (creator.userId === targetUserId) {
// // // //       throw new ForbiddenError(
// // // //         `You cannot ${action} your own account from here`,
// // // //       );
// // // //     }
// // // //   }

// // // //   async createUser(creator: CreatorContext, data: CreateUserDTO) {
// // // //     if (creator.role === "location_admin") {
// // // //       if (data.role !== "cashier") {
// // // //         throw new ForbiddenError("Location admins can only create cashiers");
// // // //       }
// // // //       const notOwned = data.locationIds.filter(
// // // //         (id) => !creator.locationIds.includes(id),
// // // //       );
// // // //       if (notOwned.length > 0) {
// // // //         throw new ForbiddenError(
// // // //           "You can only assign users to branches you manage yourself",
// // // //         );
// // // //       }
// // // //     }

// // // //     const existing = await userRepository.findByUsernameWithRole(data.username);
// // // //     if (existing) {
// // // //       throw new ConflictError(`Username "${data.username}" is already taken`);
// // // //     }

// // // //     const role = await roleRepository.findByName(data.role);
// // // //     if (!role) {
// // // //       throw new NotFoundError(`Role "${data.role}" not found`);
// // // //     }

// // // //     for (const locationId of data.locationIds) {
// // // //       const location = await locationRepository.findByIdForTenant(
// // // //         creator.tenantId,
// // // //         locationId,
// // // //       );
// // // //       if (!location) {
// // // //         throw new BadRequestError(
// // // //           `Location ${locationId} not found for this tenant`,
// // // //         );
// // // //       }
// // // //     }

// // // //     const passwordHash = bcrypt.hashSync(data.password, 10);

// // // //     const user = await userRepository.createForTenant(creator.tenantId, {
// // // //       roleId: role.id,
// // // //       name: data.name,
// // // //       username: data.username,
// // // //       passwordHash,
// // // //       kioskLocked: data.kioskLocked ?? false, // NEW - default to false if not provided
// // // //     } as any);

// // // //     await UserLocation.bulkCreate(
// // // //       data.locationIds.map((locationId) => ({ userId: user.id, locationId })),
// // // //     );

// // // //     return {
// // // //       id: user.id,
// // // //       name: user.name,
// // // //       username: user.username,
// // // //       role: role.name,
// // // //       isActive: user.isActive,
// // // //       locationIds: data.locationIds,
// // // //     };
// // // //   }

// // // //   // NEW - the missing piece. Reuses getManageableUser for the same
// // // //   // permission model createUser/deactivateUser already enforce: a
// // // //   // location_admin can only touch cashiers on branches they themselves
// // // //   // manage, and can't elevate anyone's role beyond cashier.
// // // //   async updateUser(
// // // //     creator: CreatorContext,
// // // //     targetUserId: string,
// // // //     data: UpdateUserDTO,
// // // //   ) {
// // // //     this.assertNotSelf(creator, targetUserId, "edit");

// // // //     const user = await this.getManageableUser(creator, targetUserId);
// // // //     const currentRole = (user as any).Role;

// // // //     if (creator.role === "location_admin") {
// // // //       if (data.locationIds) {
// // // //         const notOwned = data.locationIds.filter(
// // // //           (id) => !creator.locationIds.includes(id),
// // // //         );
// // // //         if (notOwned.length > 0) {
// // // //           throw new ForbiddenError(
// // // //             "You can only assign users to branches you manage yourself",
// // // //           );
// // // //         }
// // // //       }
// // // //       if (data.role && data.role !== "cashier") {
// // // //         throw new ForbiddenError("Location admins can only manage cashiers");
// // // //       }
// // // //     }

// // // //     if (data.username && data.username !== user.username) {
// // // //       const existing = await userRepository.findByUsernameWithRole(
// // // //         data.username,
// // // //       );
// // // //       if (existing && existing.id !== targetUserId) {
// // // //         throw new ConflictError(`Username "${data.username}" is already taken`);
// // // //       }
// // // //     }

// // // //     const updates: Record<string, unknown> = {};
// // // //     if (data.name) updates.name = data.name;
// // // //     if (data.username) updates.username = data.username;
// // // //     if (data.password)
// // // //       updates.passwordHash = bcrypt.hashSync(data.password, 10);

// // // //     let newRoleName = currentRole.name;
// // // //     if (data.role) {
// // // //       const newRole = await roleRepository.findByName(data.role);
// // // //       if (!newRole) {
// // // //         throw new NotFoundError(`Role "${data.role}" not found`);
// // // //       }
// // // //       updates.roleId = newRole.id;
// // // //       newRoleName = newRole.name;
// // // //     }

// // // //     const updated = await userRepository.updateForTenant(
// // // //       creator.tenantId,
// // // //       targetUserId,
// // // //       updates as any,
// // // //     );

// // // //     if (data.locationIds) {
// // // //       for (const locationId of data.locationIds) {
// // // //         const location = await locationRepository.findByIdForTenant(
// // // //           creator.tenantId,
// // // //           locationId,
// // // //         );
// // // //         if (!location) {
// // // //           throw new BadRequestError(
// // // //             `Location ${locationId} not found for this tenant`,
// // // //           );
// // // //         }
// // // //       }
// // // //       await UserLocation.destroy({ where: { userId: targetUserId } });
// // // //       await UserLocation.bulkCreate(
// // // //         data.locationIds.map((locationId) => ({
// // // //           userId: targetUserId,
// // // //           locationId,
// // // //         })),
// // // //       );
// // // //     }

// // // //     const [withLocations] = await this.attachLocations(creator.tenantId, [
// // // //       {
// // // //         id: updated!.id,
// // // //         name: updated!.name,
// // // //         username: updated!.username,
// // // //         role: newRoleName,
// // // //         isActive: updated!.isActive,
// // // //       },
// // // //     ]);

// // // //     return withLocations;
// // // //   }

// // // //   async listUsers(creator: CreatorContext, options: ListUsersOptions = {}) {
// // // //     if (creator.role === "tenant_super_admin") {
// // // //       const page = options.page ?? 1;
// // // //       const pageSize = options.pageSize ?? 20;

// // // //       const { rows, count } = await userRepository.findAndCountForTenant(
// // // //         creator.tenantId,
// // // //         {
// // // //           include: [{ model: Role }],
// // // //           limit: pageSize,
// // // //           offset: (page - 1) * pageSize,
// // // //           order: [["createdAt", "DESC"]],
// // // //         },
// // // //       );

// // // //       const baseUsers = rows.map((user) => ({
// // // //         id: user.id,
// // // //         name: user.name,
// // // //         username: user.username,
// // // //         role: (user as any).Role.name,
// // // //         isActive: user.isActive,
// // // //       }));

// // // //       return {
// // // //         users: await this.attachLocations(creator.tenantId, baseUsers),
// // // //         pagination: {
// // // //           page,
// // // //           pageSize,
// // // //           total: count,
// // // //           totalPages: Math.ceil(count / pageSize),
// // // //         },
// // // //       };
// // // //     }

// // // //     const users = await userRepository.findAllForLocationsWithRole(
// // // //       creator.tenantId,
// // // //       creator.locationIds,
// // // //     );

// // // //     const baseUsers = users.map((user) => ({
// // // //       id: user.id,
// // // //       name: user.name,
// // // //       username: user.username,
// // // //       role: (user as any).Role.name,
// // // //       isActive: user.isActive,
// // // //     }));

// // // //     return {
// // // //       users: await this.attachLocations(creator.tenantId, baseUsers),
// // // //       pagination: null,
// // // //     };
// // // //   }

// // // //   async getUserById(creator: CreatorContext, targetUserId: string) {
// // // //     const user = await this.getManageableUser(creator, targetUserId);
// // // //     const role = (user as any).Role;

// // // //     const [withLocations] = await this.attachLocations(creator.tenantId, [
// // // //       {
// // // //         id: user.id,
// // // //         name: user.name,
// // // //         username: user.username,
// // // //         role: role.name,
// // // //         isActive: user.isActive,
// // // //       },
// // // //     ]);

// // // //     return {
// // // //       ...withLocations,
// // // //       createdAt: (user as any).createdAt,
// // // //     };
// // // //   }

// // // //   async deactivateUser(creator: CreatorContext, targetUserId: string) {
// // // //     this.assertNotSelf(creator, targetUserId, "deactivate");
// // // //     const user = await this.getManageableUser(creator, targetUserId);
// // // //     if (!user.isActive) {
// // // //       throw new BadRequestError("User is already inactive");
// // // //     }
// // // //     const updated = await userRepository.updateForTenant(
// // // //       creator.tenantId,
// // // //       targetUserId,
// // // //       {
// // // //         isActive: false,
// // // //       } as any,
// // // //     );
// // // //     return {
// // // //       id: updated.id,
// // // //       name: updated.name,
// // // //       username: updated.username,
// // // //       isActive: updated.isActive,
// // // //     };
// // // //   }

// // // //   async reactivateUser(creator: CreatorContext, targetUserId: string) {
// // // //     this.assertNotSelf(creator, targetUserId, "reactivate");
// // // //     const user = await this.getManageableUser(creator, targetUserId);
// // // //     if (user.isActive) {
// // // //       throw new BadRequestError("User is already active");
// // // //     }
// // // //     const updated = await userRepository.updateForTenant(
// // // //       creator.tenantId,
// // // //       targetUserId,
// // // //       {
// // // //         isActive: true,
// // // //       } as any,
// // // //     );
// // // //     return {
// // // //       id: updated.id,
// // // //       name: updated.name,
// // // //       username: updated.username,
// // // //       isActive: updated.isActive,
// // // //     };
// // // //   }

// // // //   async deleteUser(creator: CreatorContext, targetUserId: string) {
// // // //     this.assertNotSelf(creator, targetUserId, "delete");
// // // //     if (creator.role !== "tenant_super_admin") {
// // // //       throw new ForbiddenError(
// // // //         "Only a tenant super admin can remove a staff member",
// // // //       );
// // // //     }
// // // //     const user = await userRepository.findByIdForTenant(
// // // //       creator.tenantId,
// // // //       targetUserId,
// // // //     );
// // // //     if (!user) {
// // // //       throw new NotFoundError("User not found");
// // // //     }
// // // //     await userRepository.deleteForTenant(creator.tenantId, targetUserId);
// // // //   }

// // // //   private async getManageableUser(
// // // //     creator: CreatorContext,
// // // //     targetUserId: string,
// // // //   ) {
// // // //     const user = await userRepository.findByIdForTenant(
// // // //       creator.tenantId,
// // // //       targetUserId,
// // // //       {
// // // //         include: [{ model: Role }],
// // // //       },
// // // //     );
// // // //     if (!user) {
// // // //       throw new NotFoundError("User not found");
// // // //     }

// // // //     if (creator.role === "location_admin") {
// // // //       const role = (user as any).Role;
// // // //       if (role.name !== "cashier") {
// // // //         throw new ForbiddenError("Location admins can only manage cashiers");
// // // //       }
// // // //       const targetLocationIds =
// // // //         await userRepository.getLocationIds(targetUserId);
// // // //       const managesThisUser = targetLocationIds.some((id) =>
// // // //         creator.locationIds.includes(id),
// // // //       );
// // // //       if (!managesThisUser) {
// // // //         throw new ForbiddenError(
// // // //           "You can only manage users assigned to your own branches",
// // // //         );
// // // //       }
// // // //     }

// // // //     return user;
// // // //   }
// // // // }

// // // // export default new UserService();

// // // import bcrypt from "bcryptjs";
// // // import { userRepository } from "../repositories/user.repository";
// // // import roleRepository from "../repositories/role.repository";
// // // import { LocationRepository } from "../repositories/location.repository";
// // // import { CreateUserDTO, UpdateUserDTO } from "../dto/user.dto";
// // // import {
// // //   BadRequestError,
// // //   NotFoundError,
// // //   ConflictError,
// // //   ForbiddenError,
// // // } from "../utils/errors/app.error";
// // // import UserLocation from "../db/models/userLocation";
// // // import Role from "../db/models/role";
// // // import userSessionService from "./userSession.service";

// // // const locationRepository = new LocationRepository();

// // // interface CreatorContext {
// // //   tenantId: string;
// // //   userId: string; // NEW - needed to detect "acting on your own account"
// // //   role: string;
// // //   locationIds: string[];
// // // }

// // // interface ListUsersOptions {
// // //   page?: number;
// // //   pageSize?: number;
// // // }

// // // class UserService {
// // //   private async attachLocations<T extends { id: string }>(
// // //     tenantId: string,
// // //     users: T[],
// // //   ): Promise<(T & { locations: { id: string; name: string }[] })[]> {
// // //     const userIds = users.map((u) => u.id);
// // //     const locationIdsByUser =
// // //       await userRepository.getLocationIdsForUsers(userIds);
// // //     const allLocationIds = [
// // //       ...new Set(Object.values(locationIdsByUser).flat()),
// // //     ];

// // //     const locations = allLocationIds.length
// // //       ? await locationRepository.findAllForTenant(tenantId, {
// // //           where: { id: allLocationIds },
// // //         } as any)
// // //       : [];

// // //     const locationById = new Map(
// // //       locations.map((l: any) => [l.id, { id: l.id, name: l.name }]),
// // //     );

// // //     return users.map((u) => ({
// // //       ...u,
// // //       locations: (locationIdsByUser[u.id] ?? [])
// // //         .map((id) => locationById.get(id))
// // //         .filter(Boolean) as { id: string; name: string }[],
// // //     }));
// // //   }

// // //   // Shared guard - a manager can never deactivate/reactivate/delete/edit
// // //   // their own account through the staff-management screen. This runs on
// // //   // the backend regardless of what the frontend hides, since the frontend
// // //   // check alone is never sufficient.
// // //   private assertNotSelf(
// // //     creator: CreatorContext,
// // //     targetUserId: string,
// // //     action: string,
// // //   ) {
// // //     if (creator.userId === targetUserId) {
// // //       throw new ForbiddenError(
// // //         `You cannot ${action} your own account from here`,
// // //       );
// // //     }
// // //   }

// // //   async createUser(creator: CreatorContext, data: CreateUserDTO) {
// // //     if (creator.role === "location_admin") {
// // //       if (data.role !== "cashier") {
// // //         throw new ForbiddenError("Location admins can only create cashiers");
// // //       }
// // //       const notOwned = data.locationIds.filter(
// // //         (id) => !creator.locationIds.includes(id),
// // //       );
// // //       if (notOwned.length > 0) {
// // //         throw new ForbiddenError(
// // //           "You can only assign users to branches you manage yourself",
// // //         );
// // //       }
// // //     }

// // //     const existing = await userRepository.findByUsernameWithRole(data.username);
// // //     if (existing) {
// // //       throw new ConflictError(`Username "${data.username}" is already taken`);
// // //     }

// // //     const role = await roleRepository.findByName(data.role);
// // //     if (!role) {
// // //       throw new NotFoundError(`Role "${data.role}" not found`);
// // //     }

// // //     for (const locationId of data.locationIds) {
// // //       const location = await locationRepository.findByIdForTenant(
// // //         creator.tenantId,
// // //         locationId,
// // //       );
// // //       if (!location) {
// // //         throw new BadRequestError(
// // //           `Location ${locationId} not found for this tenant`,
// // //         );
// // //       }
// // //     }

// // //     const passwordHash = bcrypt.hashSync(data.password, 10);

// // //     const user = await userRepository.createForTenant(creator.tenantId, {
// // //       roleId: role.id,
// // //       name: data.name,
// // //       username: data.username,
// // //       passwordHash,
// // //       kioskLocked: data.kioskLocked ?? false, // NEW - default to false if not provided
// // //     } as any);

// // //     await UserLocation.bulkCreate(
// // //       data.locationIds.map((locationId) => ({ userId: user.id, locationId })),
// // //     );

// // //     return {
// // //       id: user.id,
// // //       name: user.name,
// // //       username: user.username,
// // //       role: role.name,
// // //       isActive: user.isActive,
// // //       locationIds: data.locationIds,
// // //     };
// // //   }

// // //   // NEW - the missing piece. Reuses getManageableUser for the same
// // //   // permission model createUser/deactivateUser already enforce: a
// // //   // location_admin can only touch cashiers on branches they themselves
// // //   // manage, and can't elevate anyone's role beyond cashier.
// // //   async updateUser(
// // //     creator: CreatorContext,
// // //     targetUserId: string,
// // //     data: UpdateUserDTO,
// // //   ) {
// // //     this.assertNotSelf(creator, targetUserId, "edit");

// // //     const user = await this.getManageableUser(creator, targetUserId);
// // //     const currentRole = (user as any).Role;

// // //     if (creator.role === "location_admin") {
// // //       if (data.locationIds) {
// // //         const notOwned = data.locationIds.filter(
// // //           (id) => !creator.locationIds.includes(id),
// // //         );
// // //         if (notOwned.length > 0) {
// // //           throw new ForbiddenError(
// // //             "You can only assign users to branches you manage yourself",
// // //           );
// // //         }
// // //       }
// // //       if (data.role && data.role !== "cashier") {
// // //         throw new ForbiddenError("Location admins can only manage cashiers");
// // //       }
// // //     }

// // //     if (data.username && data.username !== user.username) {
// // //       const existing = await userRepository.findByUsernameWithRole(
// // //         data.username,
// // //       );
// // //       if (existing && existing.id !== targetUserId) {
// // //         throw new ConflictError(`Username "${data.username}" is already taken`);
// // //       }
// // //     }

// // //     const updates: Record<string, unknown> = {};
// // //     if (data.name) updates.name = data.name;
// // //     if (data.username) updates.username = data.username;
// // //     if (data.password)
// // //       updates.passwordHash = bcrypt.hashSync(data.password, 10);

// // //     let newRoleName = currentRole.name;
// // //     if (data.role) {
// // //       const newRole = await roleRepository.findByName(data.role);
// // //       if (!newRole) {
// // //         throw new NotFoundError(`Role "${data.role}" not found`);
// // //       }
// // //       updates.roleId = newRole.id;
// // //       newRoleName = newRole.name;
// // //     }

// // //     const updated = await userRepository.updateForTenant(
// // //       creator.tenantId,
// // //       targetUserId,
// // //       updates as any,
// // //     );

// // //     if (data.locationIds) {
// // //       for (const locationId of data.locationIds) {
// // //         const location = await locationRepository.findByIdForTenant(
// // //           creator.tenantId,
// // //           locationId,
// // //         );
// // //         if (!location) {
// // //           throw new BadRequestError(
// // //             `Location ${locationId} not found for this tenant`,
// // //           );
// // //         }
// // //       }
// // //       await UserLocation.destroy({ where: { userId: targetUserId } });
// // //       await UserLocation.bulkCreate(
// // //         data.locationIds.map((locationId) => ({
// // //           userId: targetUserId,
// // //           locationId,
// // //         })),
// // //       );
// // //     }

// // //     // Phase 1A - a changed password, role or branch list means the person's
// // //     // existing sessions (token baked with the OLD role/branches) must end.
// // //     if (
// // //       data.password ||
// // //       (data.role && data.role !== currentRole.name) ||
// // //       data.locationIds
// // //     ) {
// // //       await userSessionService.revokeAllSessions(targetUserId);
// // //     }

// // //     const [withLocations] = await this.attachLocations(creator.tenantId, [
// // //       {
// // //         id: updated!.id,
// // //         name: updated!.name,
// // //         username: updated!.username,
// // //         role: newRoleName,
// // //         isActive: updated!.isActive,
// // //       },
// // //     ]);

// // //     return withLocations;
// // //   }

// // //   async listUsers(creator: CreatorContext, options: ListUsersOptions = {}) {
// // //     if (creator.role === "tenant_super_admin") {
// // //       const page = options.page ?? 1;
// // //       const pageSize = options.pageSize ?? 20;

// // //       const { rows, count } = await userRepository.findAndCountForTenant(
// // //         creator.tenantId,
// // //         {
// // //           include: [{ model: Role }],
// // //           limit: pageSize,
// // //           offset: (page - 1) * pageSize,
// // //           order: [["createdAt", "DESC"]],
// // //         },
// // //       );

// // //       const baseUsers = rows.map((user) => ({
// // //         id: user.id,
// // //         name: user.name,
// // //         username: user.username,
// // //         role: (user as any).Role.name,
// // //         isActive: user.isActive,
// // //       }));

// // //       return {
// // //         users: await this.attachLocations(creator.tenantId, baseUsers),
// // //         pagination: {
// // //           page,
// // //           pageSize,
// // //           total: count,
// // //           totalPages: Math.ceil(count / pageSize),
// // //         },
// // //       };
// // //     }

// // //     const users = await userRepository.findAllForLocationsWithRole(
// // //       creator.tenantId,
// // //       creator.locationIds,
// // //     );

// // //     const baseUsers = users.map((user) => ({
// // //       id: user.id,
// // //       name: user.name,
// // //       username: user.username,
// // //       role: (user as any).Role.name,
// // //       isActive: user.isActive,
// // //     }));

// // //     return {
// // //       users: await this.attachLocations(creator.tenantId, baseUsers),
// // //       pagination: null,
// // //     };
// // //   }

// // //   async getUserById(creator: CreatorContext, targetUserId: string) {
// // //     const user = await this.getManageableUser(creator, targetUserId);
// // //     const role = (user as any).Role;

// // //     const [withLocations] = await this.attachLocations(creator.tenantId, [
// // //       {
// // //         id: user.id,
// // //         name: user.name,
// // //         username: user.username,
// // //         role: role.name,
// // //         isActive: user.isActive,
// // //       },
// // //     ]);

// // //     return {
// // //       ...withLocations,
// // //       createdAt: (user as any).createdAt,
// // //     };
// // //   }

// // //   async deactivateUser(creator: CreatorContext, targetUserId: string) {
// // //     this.assertNotSelf(creator, targetUserId, "deactivate");
// // //     const user = await this.getManageableUser(creator, targetUserId);
// // //     if (!user.isActive) {
// // //       throw new BadRequestError("User is already inactive");
// // //     }
// // //     const updated = await userRepository.updateForTenant(
// // //       creator.tenantId,
// // //       targetUserId,
// // //       {
// // //         isActive: false,
// // //       } as any,
// // //     );
// // //     // Phase 1A - end the person's sessions right now, not in 8 hours.
// // //     await userSessionService.revokeAllSessions(targetUserId);
// // //     return {
// // //       id: updated.id,
// // //       name: updated.name,
// // //       username: updated.username,
// // //       isActive: updated.isActive,
// // //     };
// // //   }

// // //   async reactivateUser(creator: CreatorContext, targetUserId: string) {
// // //     this.assertNotSelf(creator, targetUserId, "reactivate");
// // //     const user = await this.getManageableUser(creator, targetUserId);
// // //     if (user.isActive) {
// // //       throw new BadRequestError("User is already active");
// // //     }
// // //     const updated = await userRepository.updateForTenant(
// // //       creator.tenantId,
// // //       targetUserId,
// // //       {
// // //         isActive: true,
// // //       } as any,
// // //     );
// // //     userSessionService.forgetUser(targetUserId);
// // //     return {
// // //       id: updated.id,
// // //       name: updated.name,
// // //       username: updated.username,
// // //       isActive: updated.isActive,
// // //     };
// // //   }

// // //   async deleteUser(creator: CreatorContext, targetUserId: string) {
// // //     this.assertNotSelf(creator, targetUserId, "delete");
// // //     if (creator.role !== "tenant_super_admin") {
// // //       throw new ForbiddenError(
// // //         "Only a tenant super admin can remove a staff member",
// // //       );
// // //     }
// // //     const user = await userRepository.findByIdForTenant(
// // //       creator.tenantId,
// // //       targetUserId,
// // //     );
// // //     if (!user) {
// // //       throw new NotFoundError("User not found");
// // //     }
// // //     await userRepository.deleteForTenant(creator.tenantId, targetUserId);
// // //     userSessionService.forgetUser(targetUserId);
// // //   }

// // //   private async getManageableUser(
// // //     creator: CreatorContext,
// // //     targetUserId: string,
// // //   ) {
// // //     const user = await userRepository.findByIdForTenant(
// // //       creator.tenantId,
// // //       targetUserId,
// // //       {
// // //         include: [{ model: Role }],
// // //       },
// // //     );
// // //     if (!user) {
// // //       throw new NotFoundError("User not found");
// // //     }

// // //     if (creator.role === "location_admin") {
// // //       const role = (user as any).Role;
// // //       if (role.name !== "cashier") {
// // //         throw new ForbiddenError("Location admins can only manage cashiers");
// // //       }
// // //       const targetLocationIds =
// // //         await userRepository.getLocationIds(targetUserId);
// // //       const managesThisUser = targetLocationIds.some((id) =>
// // //         creator.locationIds.includes(id),
// // //       );
// // //       if (!managesThisUser) {
// // //         throw new ForbiddenError(
// // //           "You can only manage users assigned to your own branches",
// // //         );
// // //       }
// // //     }

// // //     return user;
// // //   }
// // // }

// // // export default new UserService();

// // import {
// //   canManageRole,
// //   isRoleAvailableForTenant,
// //   isRoleEnabled,
// //   getRoleDefinition,
// // } from "../constants/roles.registry";
// // import userPermissionRepository from "../repositories/userPermission.repository";
// // import Tenant from "../db/models/tenant";
// // import User from "../db/models/user";
// // import bcrypt from "bcryptjs";
// // import { userRepository } from "../repositories/user.repository";
// // import roleRepository from "../repositories/role.repository";
// // import { LocationRepository } from "../repositories/location.repository";
// // import { CreateUserDTO, UpdateUserDTO } from "../dto/user.dto";
// // import {
// //   BadRequestError,
// //   NotFoundError,
// //   ConflictError,
// //   ForbiddenError,
// // } from "../utils/errors/app.error";
// // import UserLocation from "../db/models/userLocation";
// // import Role from "../db/models/role";
// // import userSessionService from "./userSession.service";

// // const locationRepository = new LocationRepository();

// // interface CreatorContext {
// //   tenantId: string;
// //   userId: string; // NEW - needed to detect "acting on your own account"
// //   role: string;
// //   locationIds: string[];
// // }

// // interface ListUsersOptions {
// //   page?: number;
// //   pageSize?: number;
// // }

// // class UserService {
// //   private async attachLocations<T extends { id: string }>(
// //     tenantId: string,
// //     users: T[],
// //   ): Promise<(T & { locations: { id: string; name: string }[] })[]> {
// //     const userIds = users.map((u) => u.id);
// //     const locationIdsByUser =
// //       await userRepository.getLocationIdsForUsers(userIds);
// //     const allLocationIds = [
// //       ...new Set(Object.values(locationIdsByUser).flat()),
// //     ];

// //     const locations = allLocationIds.length
// //       ? await locationRepository.findAllForTenant(tenantId, {
// //           where: { id: allLocationIds },
// //         } as any)
// //       : [];

// //     const locationById = new Map(
// //       locations.map((l: any) => [l.id, { id: l.id, name: l.name }]),
// //     );

// //     return users.map((u) => ({
// //       ...u,
// //       locations: (locationIdsByUser[u.id] ?? [])
// //         .map((id) => locationById.get(id))
// //         .filter(Boolean) as { id: string; name: string }[],
// //     }));
// //   }

// //   // Shared guard - a manager can never deactivate/reactivate/delete/edit
// //   // their own account through the staff-management screen. This runs on
// //   // the backend regardless of what the frontend hides, since the frontend
// //   // check alone is never sufficient.
// //   private assertNotSelf(
// //     creator: CreatorContext,
// //     targetUserId: string,
// //     action: string,
// //   ) {
// //     if (creator.userId === targetUserId) {
// //       throw new ForbiddenError(
// //         `You cannot ${action} your own account from here`,
// //       );
// //     }
// //   }

// //   async createUser(creator: CreatorContext, data: CreateUserDTO) {
// //     await this.assertRoleAssignable(creator.tenantId, data.role);
// //     if (creator.role !== "tenant_super_admin") {
// //       if (!canManageRole(creator.role, data.role)) {
// //         throw new ForbiddenError(
// //           creator.role === "location_admin"
// //             ? "Location admins can only create cashiers"
// //             : "You can only create users below your own level",
// //         );
// //       }
// //       const notOwned = data.locationIds.filter(
// //         (id) => !creator.locationIds.includes(id),
// //       );
// //       if (notOwned.length > 0) {
// //         throw new ForbiddenError(
// //           "You can only assign users to branches you manage yourself",
// //         );
// //       }
// //     }

// //     const existing = await userRepository.findByUsernameWithRole(data.username);
// //     if (existing) {
// //       throw new ConflictError(`Username "${data.username}" is already taken`);
// //     }

// //     const role = await roleRepository.findByName(data.role);
// //     if (!role) {
// //       throw new NotFoundError(`Role "${data.role}" not found`);
// //     }

// //     for (const locationId of data.locationIds) {
// //       const location = await locationRepository.findByIdForTenant(
// //         creator.tenantId,
// //         locationId,
// //       );
// //       if (!location) {
// //         throw new BadRequestError(
// //           `Location ${locationId} not found for this tenant`,
// //         );
// //       }
// //     }

// //     const passwordHash = bcrypt.hashSync(data.password, 10);

// //     const user = await userRepository.createForTenant(creator.tenantId, {
// //       roleId: role.id,
// //       name: data.name,
// //       username: data.username,
// //       passwordHash,
// //       kioskLocked: data.kioskLocked ?? false, // NEW - default to false if not provided
// //     } as any);

// //     await UserLocation.bulkCreate(
// //       data.locationIds.map((locationId) => ({ userId: user.id, locationId })),
// //     );

// //     return {
// //       id: user.id,
// //       name: user.name,
// //       username: user.username,
// //       role: role.name,
// //       isActive: user.isActive,
// //       locationIds: data.locationIds,
// //     };
// //   }

// //   // NEW - the missing piece. Reuses getManageableUser for the same
// //   // permission model createUser/deactivateUser already enforce: a
// //   // location_admin can only touch cashiers on branches they themselves
// //   // manage, and can't elevate anyone's role beyond cashier.
// //   async updateUser(
// //     creator: CreatorContext,
// //     targetUserId: string,
// //     data: UpdateUserDTO,
// //   ) {
// //     this.assertNotSelf(creator, targetUserId, "edit");

// //     const user = await this.getManageableUser(creator, targetUserId);
// //     const currentRole = (user as any).Role;

// //     if (data.role) {
// //       await this.assertRoleAssignable(creator.tenantId, data.role);
// //     }
// //     if (creator.role !== "tenant_super_admin") {
// //       if (data.locationIds) {
// //         const notOwned = data.locationIds.filter(
// //           (id) => !creator.locationIds.includes(id),
// //         );
// //         if (notOwned.length > 0) {
// //           throw new ForbiddenError(
// //             "You can only assign users to branches you manage yourself",
// //           );
// //         }
// //       }
// //       if (data.role && !canManageRole(creator.role, data.role)) {
// //         throw new ForbiddenError(
// //           creator.role === "location_admin"
// //             ? "Location admins can only manage cashiers"
// //             : "You can only assign roles below your own level",
// //         );
// //       }
// //     }

// //     if (data.username && data.username !== user.username) {
// //       const existing = await userRepository.findByUsernameWithRole(
// //         data.username,
// //       );
// //       if (existing && existing.id !== targetUserId) {
// //         throw new ConflictError(`Username "${data.username}" is already taken`);
// //       }
// //     }

// //     const updates: Record<string, unknown> = {};
// //     if (data.name) updates.name = data.name;
// //     if (data.username) updates.username = data.username;
// //     if (data.password)
// //       updates.passwordHash = bcrypt.hashSync(data.password, 10);

// //     let newRoleName = currentRole.name;
// //     if (data.role) {
// //       const newRole = await roleRepository.findByName(data.role);
// //       if (!newRole) {
// //         throw new NotFoundError(`Role "${data.role}" not found`);
// //       }
// //       updates.roleId = newRole.id;
// //       newRoleName = newRole.name;
// //     }

// //     const updated = await userRepository.updateForTenant(
// //       creator.tenantId,
// //       targetUserId,
// //       updates as any,
// //     );

// //     if (data.locationIds) {
// //       for (const locationId of data.locationIds) {
// //         const location = await locationRepository.findByIdForTenant(
// //           creator.tenantId,
// //           locationId,
// //         );
// //         if (!location) {
// //           throw new BadRequestError(
// //             `Location ${locationId} not found for this tenant`,
// //           );
// //         }
// //       }
// //       await UserLocation.destroy({ where: { userId: targetUserId } });
// //       await UserLocation.bulkCreate(
// //         data.locationIds.map((locationId) => ({
// //           userId: targetUserId,
// //           locationId,
// //         })),
// //       );
// //     }

// //     // Phase 1A - a changed password, role or branch list means the person's
// //     // existing sessions (token baked with the OLD role/branches) must end.
// //     if (
// //       data.password ||
// //       (data.role && data.role !== currentRole.name) ||
// //       data.locationIds
// //     ) {
// //       await userSessionService.revokeAllSessions(targetUserId);
// //     }

// //     const [withLocations] = await this.attachLocations(creator.tenantId, [
// //       {
// //         id: updated!.id,
// //         name: updated!.name,
// //         username: updated!.username,
// //         role: newRoleName,
// //         isActive: updated!.isActive,
// //       },
// //     ]);

// //     return withLocations;
// //   }

// //   async listUsers(creator: CreatorContext, options: ListUsersOptions = {}) {
// //     if (creator.role === "tenant_super_admin") {
// //       const page = options.page ?? 1;
// //       const pageSize = options.pageSize ?? 20;

// //       const { rows, count } = await userRepository.findAndCountForTenant(
// //         creator.tenantId,
// //         {
// //           include: [{ model: Role }],
// //           limit: pageSize,
// //           offset: (page - 1) * pageSize,
// //           order: [["createdAt", "DESC"]],
// //         },
// //       );

// //       const baseUsers = rows.map((user) => ({
// //         id: user.id,
// //         name: user.name,
// //         username: user.username,
// //         role: (user as any).Role.name,
// //         isActive: user.isActive,
// //       }));

// //       return {
// //         users: await this.attachLocations(creator.tenantId, baseUsers),
// //         pagination: {
// //           page,
// //           pageSize,
// //           total: count,
// //           totalPages: Math.ceil(count / pageSize),
// //         },
// //       };
// //     }

// //     const users = await userRepository.findAllForLocationsWithRole(
// //       creator.tenantId,
// //       creator.locationIds,
// //     );

// //     const baseUsers = users.map((user) => ({
// //       id: user.id,
// //       name: user.name,
// //       username: user.username,
// //       role: (user as any).Role.name,
// //       isActive: user.isActive,
// //     }));

// //     return {
// //       users: await this.attachLocations(creator.tenantId, baseUsers),
// //       pagination: null,
// //     };
// //   }

// //   async getUserById(creator: CreatorContext, targetUserId: string) {
// //     const user = await this.getManageableUser(creator, targetUserId);
// //     const role = (user as any).Role;

// //     const [withLocations] = await this.attachLocations(creator.tenantId, [
// //       {
// //         id: user.id,
// //         name: user.name,
// //         username: user.username,
// //         role: role.name,
// //         isActive: user.isActive,
// //       },
// //     ]);

// //     return {
// //       ...withLocations,
// //       createdAt: (user as any).createdAt,
// //     };
// //   }

// //   async deactivateUser(creator: CreatorContext, targetUserId: string) {
// //     this.assertNotSelf(creator, targetUserId, "deactivate");
// //     const user = await this.getManageableUser(creator, targetUserId);
// //     if (!user.isActive) {
// //       throw new BadRequestError("User is already inactive");
// //     }
// //     const updated = await userRepository.updateForTenant(
// //       creator.tenantId,
// //       targetUserId,
// //       {
// //         isActive: false,
// //       } as any,
// //     );
// //     // Phase 1A - end the person's sessions right now, not in 8 hours.
// //     await userSessionService.revokeAllSessions(targetUserId);
// //     return {
// //       id: updated.id,
// //       name: updated.name,
// //       username: updated.username,
// //       isActive: updated.isActive,
// //     };
// //   }

// //   async reactivateUser(creator: CreatorContext, targetUserId: string) {
// //     this.assertNotSelf(creator, targetUserId, "reactivate");
// //     const user = await this.getManageableUser(creator, targetUserId);
// //     if (user.isActive) {
// //       throw new BadRequestError("User is already active");
// //     }
// //     const updated = await userRepository.updateForTenant(
// //       creator.tenantId,
// //       targetUserId,
// //       {
// //         isActive: true,
// //       } as any,
// //     );
// //     userSessionService.forgetUser(targetUserId);
// //     return {
// //       id: updated.id,
// //       name: updated.name,
// //       username: updated.username,
// //       isActive: updated.isActive,
// //     };
// //   }

// //   async deleteUser(creator: CreatorContext, targetUserId: string) {
// //     this.assertNotSelf(creator, targetUserId, "delete");
// //     if (creator.role !== "tenant_super_admin") {
// //       throw new ForbiddenError(
// //         "Only a tenant super admin can remove a staff member",
// //       );
// //     }
// //     const user = await userRepository.findByIdForTenant(
// //       creator.tenantId,
// //       targetUserId,
// //     );
// //     if (!user) {
// //       throw new NotFoundError("User not found");
// //     }
// //     await userRepository.deleteForTenant(creator.tenantId, targetUserId);
// //     userSessionService.forgetUser(targetUserId);
// //     await userPermissionRepository.deleteForUser(targetUserId);
// //   }

// //   // Phase 1C - the four original roles are always assignable (as before). A
// //   // newer role (Controller...) must be switched on AND be allowed for this
// //   // kind of company, so nobody can create one before it is meant to exist.
// //   private async assertRoleAssignable(tenantId: string, roleKey: string) {
// //     if (roleKey === "location_admin" || roleKey === "cashier") return;
// //     if (!getRoleDefinition(roleKey) || !isRoleEnabled(roleKey)) {
// //       throw new BadRequestError("This role is not available yet");
// //     }
// //     const tenant = await Tenant.findByPk(tenantId);
// //     if (!tenant || !isRoleAvailableForTenant(roleKey, tenant.isInternal)) {
// //       throw new BadRequestError("This role is not available for your company");
// //     }
// //   }

// //   // Phase 1C - lets a manager end a lockout (too many wrong passwords)
// //   // instead of waiting for it to run out. Same rules as editing the person:
// //   // only people below you, only in your own branches, never yourself.
// //   async unlockUser(creator: CreatorContext, targetUserId: string) {
// //     this.assertNotSelf(creator, targetUserId, "unlock");
// //     await this.getManageableUser(creator, targetUserId);
// //     await User.update(
// //       { failedLoginCount: 0, lockedUntil: null },
// //       { where: { id: targetUserId, tenantId: creator.tenantId } },
// //     );
// //     return { id: targetUserId, unlocked: true };
// //   }

// //   private async getManageableUser(
// //     creator: CreatorContext,
// //     targetUserId: string,
// //   ) {
// //     const user = await userRepository.findByIdForTenant(
// //       creator.tenantId,
// //       targetUserId,
// //       {
// //         include: [{ model: Role }],
// //       },
// //     );
// //     if (!user) {
// //       throw new NotFoundError("User not found");
// //     }

// //     if (creator.role !== "tenant_super_admin") {
// //       const role = (user as any).Role;
// //       if (!canManageRole(creator.role, role.name)) {
// //         throw new ForbiddenError(
// //           creator.role === "location_admin"
// //             ? "Location admins can only manage cashiers"
// //             : "You can only manage users below your own level",
// //         );
// //       }
// //       const targetLocationIds =
// //         await userRepository.getLocationIds(targetUserId);
// //       const managesThisUser = targetLocationIds.some((id) =>
// //         creator.locationIds.includes(id),
// //       );
// //       if (!managesThisUser) {
// //         throw new ForbiddenError(
// //           "You can only manage users assigned to your own branches",
// //         );
// //       }
// //     }

// //     return user;
// //   }
// // }

// // export default new UserService();

// import {
//   canManageRole,
//   isRoleAvailableForTenant,
//   isRoleEnabled,
//   getRoleDefinition,
// } from "../constants/roles.registry";
// import userPermissionRepository from "../repositories/userPermission.repository";
// import Tenant from "../db/models/tenant";
// import User from "../db/models/user";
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
// import userSessionService from "./userSession.service";
// import auditLogService from "./auditLog.service";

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
//     await this.assertRoleAssignable(creator.tenantId, data.role);
//     if (creator.role !== "tenant_super_admin") {
//       if (!canManageRole(creator.role, data.role)) {
//         throw new ForbiddenError(
//           creator.role === "location_admin"
//             ? "Location admins can only create cashiers"
//             : "You can only create users below your own level",
//         );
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

//     await this.audit(
//       creator,
//       "create",
//       { id: user.id, name: user.name },
//       `Created ${getRoleDefinition(role.name)?.label ?? role.name} account "${user.name}"`,
//       {
//         username: user.username,
//         role: role.name,
//         locationIds: data.locationIds,
//       },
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

//     if (data.role) {
//       await this.assertRoleAssignable(creator.tenantId, data.role);
//     }
//     if (creator.role !== "tenant_super_admin") {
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
//       if (data.role && !canManageRole(creator.role, data.role)) {
//         throw new ForbiddenError(
//           creator.role === "location_admin"
//             ? "Location admins can only manage cashiers"
//             : "You can only assign roles below your own level",
//         );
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

//     // Phase 1A - a changed password, role or branch list means the person's
//     // existing sessions (token baked with the OLD role/branches) must end.
//     if (
//       data.password ||
//       (data.role && data.role !== currentRole.name) ||
//       data.locationIds
//     ) {
//       await userSessionService.revokeAllSessions(targetUserId);
//     }

//     const roleChanged = !!data.role && data.role !== currentRole.name;
//     await this.audit(
//       creator,
//       "update",
//       { id: targetUserId, name: updated!.name },
//       roleChanged
//         ? `Changed role of "${updated!.name}" from ${currentRole.name} to ${newRoleName}`
//         : `Updated account "${updated!.name}"`,
//       {
//         fields: Object.keys(updates).map((k) =>
//           k === "passwordHash" ? "password" : k === "roleId" ? "role" : k,
//         ),
//         locationsChanged: !!data.locationIds,
//         fromRole: currentRole.name,
//         toRole: newRoleName,
//       },
//     );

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
//     // Phase 1A - end the person's sessions right now, not in 8 hours.
//     await userSessionService.revokeAllSessions(targetUserId);
//     await this.audit(
//       creator,
//       "update",
//       { id: targetUserId, name: updated.name },
//       `Deactivated account "${updated.name}"`,
//       { change: "deactivated" },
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
//     userSessionService.forgetUser(targetUserId);
//     await this.audit(
//       creator,
//       "update",
//       { id: targetUserId, name: updated.name },
//       `Reactivated account "${updated.name}"`,
//       { change: "reactivated" },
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
//     try {
//       await userRepository.deleteForTenant(creator.tenantId, targetUserId);
//     } catch (err: any) {
//       if (err?.name === "SequelizeForeignKeyConstraintError") {
//         throw new BadRequestError(
//           "This person has sign-in or activity history and cannot be deleted. Deactivate the account instead.",
//         );
//       }
//       throw err;
//     }
//     userSessionService.forgetUser(targetUserId);
//     await userPermissionRepository.deleteForUser(targetUserId);
//     await this.audit(
//       creator,
//       "delete",
//       { id: targetUserId, name: (user as any).name },
//       `Removed account "${(user as any).name}"`,
//       { username: (user as any).username },
//     );
//   }

//   // Phase 1C - the four original roles are always assignable (as before). A
//   // newer role (Controller...) must be switched on AND be allowed for this
//   // kind of company, so nobody can create one before it is meant to exist.
//   // Best-effort trail of who changed which account. Never throws.
//   private async audit(
//     creator: CreatorContext,
//     action: "create" | "update" | "delete",
//     target: { id: string; name?: string | null },
//     summary: string,
//     meta?: Record<string, unknown>,
//   ) {
//     await auditLogService.log({
//       tenantId: creator.tenantId,
//       actorId: creator.userId,
//       actorRole: creator.role,
//       action,
//       entityType: "user",
//       entityId: target.id,
//       summary,
//       meta: { targetName: target.name ?? null, ...(meta ?? {}) },
//     });
//   }

//   private async assertRoleAssignable(tenantId: string, roleKey: string) {
//     if (roleKey === "location_admin" || roleKey === "cashier") return;
//     if (!getRoleDefinition(roleKey) || !isRoleEnabled(roleKey)) {
//       throw new BadRequestError("This role is not available yet");
//     }
//     const tenant = await Tenant.findByPk(tenantId);
//     if (!tenant || !isRoleAvailableForTenant(roleKey, tenant.isInternal)) {
//       throw new BadRequestError("This role is not available for your company");
//     }
//   }

//   // Phase 1C - lets a manager end a lockout (too many wrong passwords)
//   // instead of waiting for it to run out. Same rules as editing the person:
//   // only people below you, only in your own branches, never yourself.
//   async unlockUser(creator: CreatorContext, targetUserId: string) {
//     this.assertNotSelf(creator, targetUserId, "unlock");
//     const target = await this.getManageableUser(creator, targetUserId);
//     await User.update(
//       { failedLoginCount: 0, lockedUntil: null },
//       { where: { id: targetUserId, tenantId: creator.tenantId } },
//     );
//     await this.audit(
//       creator,
//       "update",
//       { id: targetUserId, name: (target as any).name },
//       `Unlocked account "${(target as any).name}"`,
//       { change: "unlocked" },
//     );
//     return { id: targetUserId, unlocked: true };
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

//     if (creator.role !== "tenant_super_admin") {
//       const role = (user as any).Role;
//       if (!canManageRole(creator.role, role.name)) {
//         throw new ForbiddenError(
//           creator.role === "location_admin"
//             ? "Location admins can only manage cashiers"
//             : "You can only manage users below your own level",
//         );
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

// // // import bcrypt from "bcryptjs";
// // // import { userRepository } from "../repositories/user.repository";
// // // import roleRepository from "../repositories/role.repository";
// // // import { LocationRepository } from "../repositories/location.repository";
// // // import { CreateUserDTO, UpdateUserDTO } from "../dto/user.dto";
// // // import {
// // //   BadRequestError,
// // //   NotFoundError,
// // //   ConflictError,
// // //   ForbiddenError,
// // // } from "../utils/errors/app.error";
// // // import UserLocation from "../db/models/userLocation";
// // // import Role from "../db/models/role";

// // // const locationRepository = new LocationRepository();

// // // interface CreatorContext {
// // //   tenantId: string;
// // //   userId: string; // NEW - needed to detect "acting on your own account"
// // //   role: string;
// // //   locationIds: string[];
// // // }

// // // interface ListUsersOptions {
// // //   page?: number;
// // //   pageSize?: number;
// // // }

// // // class UserService {
// // //   private async attachLocations<T extends { id: string }>(
// // //     tenantId: string,
// // //     users: T[],
// // //   ): Promise<(T & { locations: { id: string; name: string }[] })[]> {
// // //     const userIds = users.map((u) => u.id);
// // //     const locationIdsByUser =
// // //       await userRepository.getLocationIdsForUsers(userIds);
// // //     const allLocationIds = [
// // //       ...new Set(Object.values(locationIdsByUser).flat()),
// // //     ];

// // //     const locations = allLocationIds.length
// // //       ? await locationRepository.findAllForTenant(tenantId, {
// // //           where: { id: allLocationIds },
// // //         } as any)
// // //       : [];

// // //     const locationById = new Map(
// // //       locations.map((l: any) => [l.id, { id: l.id, name: l.name }]),
// // //     );

// // //     return users.map((u) => ({
// // //       ...u,
// // //       locations: (locationIdsByUser[u.id] ?? [])
// // //         .map((id) => locationById.get(id))
// // //         .filter(Boolean) as { id: string; name: string }[],
// // //     }));
// // //   }

// // //   // Shared guard - a manager can never deactivate/reactivate/delete/edit
// // //   // their own account through the staff-management screen. This runs on
// // //   // the backend regardless of what the frontend hides, since the frontend
// // //   // check alone is never sufficient.
// // //   private assertNotSelf(
// // //     creator: CreatorContext,
// // //     targetUserId: string,
// // //     action: string,
// // //   ) {
// // //     if (creator.userId === targetUserId) {
// // //       throw new ForbiddenError(
// // //         `You cannot ${action} your own account from here`,
// // //       );
// // //     }
// // //   }

// // //   async createUser(creator: CreatorContext, data: CreateUserDTO) {
// // //     if (creator.role === "location_admin") {
// // //       if (data.role !== "cashier") {
// // //         throw new ForbiddenError("Location admins can only create cashiers");
// // //       }
// // //       const notOwned = data.locationIds.filter(
// // //         (id) => !creator.locationIds.includes(id),
// // //       );
// // //       if (notOwned.length > 0) {
// // //         throw new ForbiddenError(
// // //           "You can only assign users to branches you manage yourself",
// // //         );
// // //       }
// // //     }

// // //     const existing = await userRepository.findByUsernameWithRole(data.username);
// // //     if (existing) {
// // //       throw new ConflictError(`Username "${data.username}" is already taken`);
// // //     }

// // //     const role = await roleRepository.findByName(data.role);
// // //     if (!role) {
// // //       throw new NotFoundError(`Role "${data.role}" not found`);
// // //     }

// // //     for (const locationId of data.locationIds) {
// // //       const location = await locationRepository.findByIdForTenant(
// // //         creator.tenantId,
// // //         locationId,
// // //       );
// // //       if (!location) {
// // //         throw new BadRequestError(
// // //           `Location ${locationId} not found for this tenant`,
// // //         );
// // //       }
// // //     }

// // //     const passwordHash = bcrypt.hashSync(data.password, 10);

// // //     const user = await userRepository.createForTenant(creator.tenantId, {
// // //       roleId: role.id,
// // //       name: data.name,
// // //       username: data.username,
// // //       passwordHash,
// // //       kioskLocked: data.kioskLocked ?? false, // NEW - default to false if not provided
// // //     } as any);

// // //     await UserLocation.bulkCreate(
// // //       data.locationIds.map((locationId) => ({ userId: user.id, locationId })),
// // //     );

// // //     return {
// // //       id: user.id,
// // //       name: user.name,
// // //       username: user.username,
// // //       role: role.name,
// // //       isActive: user.isActive,
// // //       locationIds: data.locationIds,
// // //     };
// // //   }

// // //   // NEW - the missing piece. Reuses getManageableUser for the same
// // //   // permission model createUser/deactivateUser already enforce: a
// // //   // location_admin can only touch cashiers on branches they themselves
// // //   // manage, and can't elevate anyone's role beyond cashier.
// // //   async updateUser(
// // //     creator: CreatorContext,
// // //     targetUserId: string,
// // //     data: UpdateUserDTO,
// // //   ) {
// // //     this.assertNotSelf(creator, targetUserId, "edit");

// // //     const user = await this.getManageableUser(creator, targetUserId);
// // //     const currentRole = (user as any).Role;

// // //     if (creator.role === "location_admin") {
// // //       if (data.locationIds) {
// // //         const notOwned = data.locationIds.filter(
// // //           (id) => !creator.locationIds.includes(id),
// // //         );
// // //         if (notOwned.length > 0) {
// // //           throw new ForbiddenError(
// // //             "You can only assign users to branches you manage yourself",
// // //           );
// // //         }
// // //       }
// // //       if (data.role && data.role !== "cashier") {
// // //         throw new ForbiddenError("Location admins can only manage cashiers");
// // //       }
// // //     }

// // //     if (data.username && data.username !== user.username) {
// // //       const existing = await userRepository.findByUsernameWithRole(
// // //         data.username,
// // //       );
// // //       if (existing && existing.id !== targetUserId) {
// // //         throw new ConflictError(`Username "${data.username}" is already taken`);
// // //       }
// // //     }

// // //     const updates: Record<string, unknown> = {};
// // //     if (data.name) updates.name = data.name;
// // //     if (data.username) updates.username = data.username;
// // //     if (data.password)
// // //       updates.passwordHash = bcrypt.hashSync(data.password, 10);

// // //     let newRoleName = currentRole.name;
// // //     if (data.role) {
// // //       const newRole = await roleRepository.findByName(data.role);
// // //       if (!newRole) {
// // //         throw new NotFoundError(`Role "${data.role}" not found`);
// // //       }
// // //       updates.roleId = newRole.id;
// // //       newRoleName = newRole.name;
// // //     }

// // //     const updated = await userRepository.updateForTenant(
// // //       creator.tenantId,
// // //       targetUserId,
// // //       updates as any,
// // //     );

// // //     if (data.locationIds) {
// // //       for (const locationId of data.locationIds) {
// // //         const location = await locationRepository.findByIdForTenant(
// // //           creator.tenantId,
// // //           locationId,
// // //         );
// // //         if (!location) {
// // //           throw new BadRequestError(
// // //             `Location ${locationId} not found for this tenant`,
// // //           );
// // //         }
// // //       }
// // //       await UserLocation.destroy({ where: { userId: targetUserId } });
// // //       await UserLocation.bulkCreate(
// // //         data.locationIds.map((locationId) => ({
// // //           userId: targetUserId,
// // //           locationId,
// // //         })),
// // //       );
// // //     }

// // //     const [withLocations] = await this.attachLocations(creator.tenantId, [
// // //       {
// // //         id: updated!.id,
// // //         name: updated!.name,
// // //         username: updated!.username,
// // //         role: newRoleName,
// // //         isActive: updated!.isActive,
// // //       },
// // //     ]);

// // //     return withLocations;
// // //   }

// // //   async listUsers(creator: CreatorContext, options: ListUsersOptions = {}) {
// // //     if (creator.role === "tenant_super_admin") {
// // //       const page = options.page ?? 1;
// // //       const pageSize = options.pageSize ?? 20;

// // //       const { rows, count } = await userRepository.findAndCountForTenant(
// // //         creator.tenantId,
// // //         {
// // //           include: [{ model: Role }],
// // //           limit: pageSize,
// // //           offset: (page - 1) * pageSize,
// // //           order: [["createdAt", "DESC"]],
// // //         },
// // //       );

// // //       const baseUsers = rows.map((user) => ({
// // //         id: user.id,
// // //         name: user.name,
// // //         username: user.username,
// // //         role: (user as any).Role.name,
// // //         isActive: user.isActive,
// // //       }));

// // //       return {
// // //         users: await this.attachLocations(creator.tenantId, baseUsers),
// // //         pagination: {
// // //           page,
// // //           pageSize,
// // //           total: count,
// // //           totalPages: Math.ceil(count / pageSize),
// // //         },
// // //       };
// // //     }

// // //     const users = await userRepository.findAllForLocationsWithRole(
// // //       creator.tenantId,
// // //       creator.locationIds,
// // //     );

// // //     const baseUsers = users.map((user) => ({
// // //       id: user.id,
// // //       name: user.name,
// // //       username: user.username,
// // //       role: (user as any).Role.name,
// // //       isActive: user.isActive,
// // //     }));

// // //     return {
// // //       users: await this.attachLocations(creator.tenantId, baseUsers),
// // //       pagination: null,
// // //     };
// // //   }

// // //   async getUserById(creator: CreatorContext, targetUserId: string) {
// // //     const user = await this.getManageableUser(creator, targetUserId);
// // //     const role = (user as any).Role;

// // //     const [withLocations] = await this.attachLocations(creator.tenantId, [
// // //       {
// // //         id: user.id,
// // //         name: user.name,
// // //         username: user.username,
// // //         role: role.name,
// // //         isActive: user.isActive,
// // //       },
// // //     ]);

// // //     return {
// // //       ...withLocations,
// // //       createdAt: (user as any).createdAt,
// // //     };
// // //   }

// // //   async deactivateUser(creator: CreatorContext, targetUserId: string) {
// // //     this.assertNotSelf(creator, targetUserId, "deactivate");
// // //     const user = await this.getManageableUser(creator, targetUserId);
// // //     if (!user.isActive) {
// // //       throw new BadRequestError("User is already inactive");
// // //     }
// // //     const updated = await userRepository.updateForTenant(
// // //       creator.tenantId,
// // //       targetUserId,
// // //       {
// // //         isActive: false,
// // //       } as any,
// // //     );
// // //     return {
// // //       id: updated.id,
// // //       name: updated.name,
// // //       username: updated.username,
// // //       isActive: updated.isActive,
// // //     };
// // //   }

// // //   async reactivateUser(creator: CreatorContext, targetUserId: string) {
// // //     this.assertNotSelf(creator, targetUserId, "reactivate");
// // //     const user = await this.getManageableUser(creator, targetUserId);
// // //     if (user.isActive) {
// // //       throw new BadRequestError("User is already active");
// // //     }
// // //     const updated = await userRepository.updateForTenant(
// // //       creator.tenantId,
// // //       targetUserId,
// // //       {
// // //         isActive: true,
// // //       } as any,
// // //     );
// // //     return {
// // //       id: updated.id,
// // //       name: updated.name,
// // //       username: updated.username,
// // //       isActive: updated.isActive,
// // //     };
// // //   }

// // //   async deleteUser(creator: CreatorContext, targetUserId: string) {
// // //     this.assertNotSelf(creator, targetUserId, "delete");
// // //     if (creator.role !== "tenant_super_admin") {
// // //       throw new ForbiddenError(
// // //         "Only a tenant super admin can remove a staff member",
// // //       );
// // //     }
// // //     const user = await userRepository.findByIdForTenant(
// // //       creator.tenantId,
// // //       targetUserId,
// // //     );
// // //     if (!user) {
// // //       throw new NotFoundError("User not found");
// // //     }
// // //     await userRepository.deleteForTenant(creator.tenantId, targetUserId);
// // //   }

// // //   private async getManageableUser(
// // //     creator: CreatorContext,
// // //     targetUserId: string,
// // //   ) {
// // //     const user = await userRepository.findByIdForTenant(
// // //       creator.tenantId,
// // //       targetUserId,
// // //       {
// // //         include: [{ model: Role }],
// // //       },
// // //     );
// // //     if (!user) {
// // //       throw new NotFoundError("User not found");
// // //     }

// // //     if (creator.role === "location_admin") {
// // //       const role = (user as any).Role;
// // //       if (role.name !== "cashier") {
// // //         throw new ForbiddenError("Location admins can only manage cashiers");
// // //       }
// // //       const targetLocationIds =
// // //         await userRepository.getLocationIds(targetUserId);
// // //       const managesThisUser = targetLocationIds.some((id) =>
// // //         creator.locationIds.includes(id),
// // //       );
// // //       if (!managesThisUser) {
// // //         throw new ForbiddenError(
// // //           "You can only manage users assigned to your own branches",
// // //         );
// // //       }
// // //     }

// // //     return user;
// // //   }
// // // }

// // // export default new UserService();

// // import bcrypt from "bcryptjs";
// // import { userRepository } from "../repositories/user.repository";
// // import roleRepository from "../repositories/role.repository";
// // import { LocationRepository } from "../repositories/location.repository";
// // import { CreateUserDTO, UpdateUserDTO } from "../dto/user.dto";
// // import {
// //   BadRequestError,
// //   NotFoundError,
// //   ConflictError,
// //   ForbiddenError,
// // } from "../utils/errors/app.error";
// // import UserLocation from "../db/models/userLocation";
// // import Role from "../db/models/role";
// // import userSessionService from "./userSession.service";

// // const locationRepository = new LocationRepository();

// // interface CreatorContext {
// //   tenantId: string;
// //   userId: string; // NEW - needed to detect "acting on your own account"
// //   role: string;
// //   locationIds: string[];
// // }

// // interface ListUsersOptions {
// //   page?: number;
// //   pageSize?: number;
// // }

// // class UserService {
// //   private async attachLocations<T extends { id: string }>(
// //     tenantId: string,
// //     users: T[],
// //   ): Promise<(T & { locations: { id: string; name: string }[] })[]> {
// //     const userIds = users.map((u) => u.id);
// //     const locationIdsByUser =
// //       await userRepository.getLocationIdsForUsers(userIds);
// //     const allLocationIds = [
// //       ...new Set(Object.values(locationIdsByUser).flat()),
// //     ];

// //     const locations = allLocationIds.length
// //       ? await locationRepository.findAllForTenant(tenantId, {
// //           where: { id: allLocationIds },
// //         } as any)
// //       : [];

// //     const locationById = new Map(
// //       locations.map((l: any) => [l.id, { id: l.id, name: l.name }]),
// //     );

// //     return users.map((u) => ({
// //       ...u,
// //       locations: (locationIdsByUser[u.id] ?? [])
// //         .map((id) => locationById.get(id))
// //         .filter(Boolean) as { id: string; name: string }[],
// //     }));
// //   }

// //   // Shared guard - a manager can never deactivate/reactivate/delete/edit
// //   // their own account through the staff-management screen. This runs on
// //   // the backend regardless of what the frontend hides, since the frontend
// //   // check alone is never sufficient.
// //   private assertNotSelf(
// //     creator: CreatorContext,
// //     targetUserId: string,
// //     action: string,
// //   ) {
// //     if (creator.userId === targetUserId) {
// //       throw new ForbiddenError(
// //         `You cannot ${action} your own account from here`,
// //       );
// //     }
// //   }

// //   async createUser(creator: CreatorContext, data: CreateUserDTO) {
// //     if (creator.role === "location_admin") {
// //       if (data.role !== "cashier") {
// //         throw new ForbiddenError("Location admins can only create cashiers");
// //       }
// //       const notOwned = data.locationIds.filter(
// //         (id) => !creator.locationIds.includes(id),
// //       );
// //       if (notOwned.length > 0) {
// //         throw new ForbiddenError(
// //           "You can only assign users to branches you manage yourself",
// //         );
// //       }
// //     }

// //     const existing = await userRepository.findByUsernameWithRole(data.username);
// //     if (existing) {
// //       throw new ConflictError(`Username "${data.username}" is already taken`);
// //     }

// //     const role = await roleRepository.findByName(data.role);
// //     if (!role) {
// //       throw new NotFoundError(`Role "${data.role}" not found`);
// //     }

// //     for (const locationId of data.locationIds) {
// //       const location = await locationRepository.findByIdForTenant(
// //         creator.tenantId,
// //         locationId,
// //       );
// //       if (!location) {
// //         throw new BadRequestError(
// //           `Location ${locationId} not found for this tenant`,
// //         );
// //       }
// //     }

// //     const passwordHash = bcrypt.hashSync(data.password, 10);

// //     const user = await userRepository.createForTenant(creator.tenantId, {
// //       roleId: role.id,
// //       name: data.name,
// //       username: data.username,
// //       passwordHash,
// //       kioskLocked: data.kioskLocked ?? false, // NEW - default to false if not provided
// //     } as any);

// //     await UserLocation.bulkCreate(
// //       data.locationIds.map((locationId) => ({ userId: user.id, locationId })),
// //     );

// //     return {
// //       id: user.id,
// //       name: user.name,
// //       username: user.username,
// //       role: role.name,
// //       isActive: user.isActive,
// //       locationIds: data.locationIds,
// //     };
// //   }

// //   // NEW - the missing piece. Reuses getManageableUser for the same
// //   // permission model createUser/deactivateUser already enforce: a
// //   // location_admin can only touch cashiers on branches they themselves
// //   // manage, and can't elevate anyone's role beyond cashier.
// //   async updateUser(
// //     creator: CreatorContext,
// //     targetUserId: string,
// //     data: UpdateUserDTO,
// //   ) {
// //     this.assertNotSelf(creator, targetUserId, "edit");

// //     const user = await this.getManageableUser(creator, targetUserId);
// //     const currentRole = (user as any).Role;

// //     if (creator.role === "location_admin") {
// //       if (data.locationIds) {
// //         const notOwned = data.locationIds.filter(
// //           (id) => !creator.locationIds.includes(id),
// //         );
// //         if (notOwned.length > 0) {
// //           throw new ForbiddenError(
// //             "You can only assign users to branches you manage yourself",
// //           );
// //         }
// //       }
// //       if (data.role && data.role !== "cashier") {
// //         throw new ForbiddenError("Location admins can only manage cashiers");
// //       }
// //     }

// //     if (data.username && data.username !== user.username) {
// //       const existing = await userRepository.findByUsernameWithRole(
// //         data.username,
// //       );
// //       if (existing && existing.id !== targetUserId) {
// //         throw new ConflictError(`Username "${data.username}" is already taken`);
// //       }
// //     }

// //     const updates: Record<string, unknown> = {};
// //     if (data.name) updates.name = data.name;
// //     if (data.username) updates.username = data.username;
// //     if (data.password)
// //       updates.passwordHash = bcrypt.hashSync(data.password, 10);

// //     let newRoleName = currentRole.name;
// //     if (data.role) {
// //       const newRole = await roleRepository.findByName(data.role);
// //       if (!newRole) {
// //         throw new NotFoundError(`Role "${data.role}" not found`);
// //       }
// //       updates.roleId = newRole.id;
// //       newRoleName = newRole.name;
// //     }

// //     const updated = await userRepository.updateForTenant(
// //       creator.tenantId,
// //       targetUserId,
// //       updates as any,
// //     );

// //     if (data.locationIds) {
// //       for (const locationId of data.locationIds) {
// //         const location = await locationRepository.findByIdForTenant(
// //           creator.tenantId,
// //           locationId,
// //         );
// //         if (!location) {
// //           throw new BadRequestError(
// //             `Location ${locationId} not found for this tenant`,
// //           );
// //         }
// //       }
// //       await UserLocation.destroy({ where: { userId: targetUserId } });
// //       await UserLocation.bulkCreate(
// //         data.locationIds.map((locationId) => ({
// //           userId: targetUserId,
// //           locationId,
// //         })),
// //       );
// //     }

// //     // Phase 1A - a changed password, role or branch list means the person's
// //     // existing sessions (token baked with the OLD role/branches) must end.
// //     if (
// //       data.password ||
// //       (data.role && data.role !== currentRole.name) ||
// //       data.locationIds
// //     ) {
// //       await userSessionService.revokeAllSessions(targetUserId);
// //     }

// //     const [withLocations] = await this.attachLocations(creator.tenantId, [
// //       {
// //         id: updated!.id,
// //         name: updated!.name,
// //         username: updated!.username,
// //         role: newRoleName,
// //         isActive: updated!.isActive,
// //       },
// //     ]);

// //     return withLocations;
// //   }

// //   async listUsers(creator: CreatorContext, options: ListUsersOptions = {}) {
// //     if (creator.role === "tenant_super_admin") {
// //       const page = options.page ?? 1;
// //       const pageSize = options.pageSize ?? 20;

// //       const { rows, count } = await userRepository.findAndCountForTenant(
// //         creator.tenantId,
// //         {
// //           include: [{ model: Role }],
// //           limit: pageSize,
// //           offset: (page - 1) * pageSize,
// //           order: [["createdAt", "DESC"]],
// //         },
// //       );

// //       const baseUsers = rows.map((user) => ({
// //         id: user.id,
// //         name: user.name,
// //         username: user.username,
// //         role: (user as any).Role.name,
// //         isActive: user.isActive,
// //       }));

// //       return {
// //         users: await this.attachLocations(creator.tenantId, baseUsers),
// //         pagination: {
// //           page,
// //           pageSize,
// //           total: count,
// //           totalPages: Math.ceil(count / pageSize),
// //         },
// //       };
// //     }

// //     const users = await userRepository.findAllForLocationsWithRole(
// //       creator.tenantId,
// //       creator.locationIds,
// //     );

// //     const baseUsers = users.map((user) => ({
// //       id: user.id,
// //       name: user.name,
// //       username: user.username,
// //       role: (user as any).Role.name,
// //       isActive: user.isActive,
// //     }));

// //     return {
// //       users: await this.attachLocations(creator.tenantId, baseUsers),
// //       pagination: null,
// //     };
// //   }

// //   async getUserById(creator: CreatorContext, targetUserId: string) {
// //     const user = await this.getManageableUser(creator, targetUserId);
// //     const role = (user as any).Role;

// //     const [withLocations] = await this.attachLocations(creator.tenantId, [
// //       {
// //         id: user.id,
// //         name: user.name,
// //         username: user.username,
// //         role: role.name,
// //         isActive: user.isActive,
// //       },
// //     ]);

// //     return {
// //       ...withLocations,
// //       createdAt: (user as any).createdAt,
// //     };
// //   }

// //   async deactivateUser(creator: CreatorContext, targetUserId: string) {
// //     this.assertNotSelf(creator, targetUserId, "deactivate");
// //     const user = await this.getManageableUser(creator, targetUserId);
// //     if (!user.isActive) {
// //       throw new BadRequestError("User is already inactive");
// //     }
// //     const updated = await userRepository.updateForTenant(
// //       creator.tenantId,
// //       targetUserId,
// //       {
// //         isActive: false,
// //       } as any,
// //     );
// //     // Phase 1A - end the person's sessions right now, not in 8 hours.
// //     await userSessionService.revokeAllSessions(targetUserId);
// //     return {
// //       id: updated.id,
// //       name: updated.name,
// //       username: updated.username,
// //       isActive: updated.isActive,
// //     };
// //   }

// //   async reactivateUser(creator: CreatorContext, targetUserId: string) {
// //     this.assertNotSelf(creator, targetUserId, "reactivate");
// //     const user = await this.getManageableUser(creator, targetUserId);
// //     if (user.isActive) {
// //       throw new BadRequestError("User is already active");
// //     }
// //     const updated = await userRepository.updateForTenant(
// //       creator.tenantId,
// //       targetUserId,
// //       {
// //         isActive: true,
// //       } as any,
// //     );
// //     userSessionService.forgetUser(targetUserId);
// //     return {
// //       id: updated.id,
// //       name: updated.name,
// //       username: updated.username,
// //       isActive: updated.isActive,
// //     };
// //   }

// //   async deleteUser(creator: CreatorContext, targetUserId: string) {
// //     this.assertNotSelf(creator, targetUserId, "delete");
// //     if (creator.role !== "tenant_super_admin") {
// //       throw new ForbiddenError(
// //         "Only a tenant super admin can remove a staff member",
// //       );
// //     }
// //     const user = await userRepository.findByIdForTenant(
// //       creator.tenantId,
// //       targetUserId,
// //     );
// //     if (!user) {
// //       throw new NotFoundError("User not found");
// //     }
// //     await userRepository.deleteForTenant(creator.tenantId, targetUserId);
// //     userSessionService.forgetUser(targetUserId);
// //   }

// //   private async getManageableUser(
// //     creator: CreatorContext,
// //     targetUserId: string,
// //   ) {
// //     const user = await userRepository.findByIdForTenant(
// //       creator.tenantId,
// //       targetUserId,
// //       {
// //         include: [{ model: Role }],
// //       },
// //     );
// //     if (!user) {
// //       throw new NotFoundError("User not found");
// //     }

// //     if (creator.role === "location_admin") {
// //       const role = (user as any).Role;
// //       if (role.name !== "cashier") {
// //         throw new ForbiddenError("Location admins can only manage cashiers");
// //       }
// //       const targetLocationIds =
// //         await userRepository.getLocationIds(targetUserId);
// //       const managesThisUser = targetLocationIds.some((id) =>
// //         creator.locationIds.includes(id),
// //       );
// //       if (!managesThisUser) {
// //         throw new ForbiddenError(
// //           "You can only manage users assigned to your own branches",
// //         );
// //       }
// //     }

// //     return user;
// //   }
// // }

// // export default new UserService();

// import {
//   canManageRole,
//   isRoleAvailableForTenant,
//   isRoleEnabled,
//   getRoleDefinition,
// } from "../constants/roles.registry";
// import userPermissionRepository from "../repositories/userPermission.repository";
// import Tenant from "../db/models/tenant";
// import User from "../db/models/user";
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
// import userSessionService from "./userSession.service";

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
//     await this.assertRoleAssignable(creator.tenantId, data.role);
//     if (creator.role !== "tenant_super_admin") {
//       if (!canManageRole(creator.role, data.role)) {
//         throw new ForbiddenError(
//           creator.role === "location_admin"
//             ? "Location admins can only create cashiers"
//             : "You can only create users below your own level",
//         );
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

//     if (data.role) {
//       await this.assertRoleAssignable(creator.tenantId, data.role);
//     }
//     if (creator.role !== "tenant_super_admin") {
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
//       if (data.role && !canManageRole(creator.role, data.role)) {
//         throw new ForbiddenError(
//           creator.role === "location_admin"
//             ? "Location admins can only manage cashiers"
//             : "You can only assign roles below your own level",
//         );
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

//     // Phase 1A - a changed password, role or branch list means the person's
//     // existing sessions (token baked with the OLD role/branches) must end.
//     if (
//       data.password ||
//       (data.role && data.role !== currentRole.name) ||
//       data.locationIds
//     ) {
//       await userSessionService.revokeAllSessions(targetUserId);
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
//     // Phase 1A - end the person's sessions right now, not in 8 hours.
//     await userSessionService.revokeAllSessions(targetUserId);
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
//     userSessionService.forgetUser(targetUserId);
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
//     userSessionService.forgetUser(targetUserId);
//     await userPermissionRepository.deleteForUser(targetUserId);
//   }

//   // Phase 1C - the four original roles are always assignable (as before). A
//   // newer role (Controller...) must be switched on AND be allowed for this
//   // kind of company, so nobody can create one before it is meant to exist.
//   private async assertRoleAssignable(tenantId: string, roleKey: string) {
//     if (roleKey === "location_admin" || roleKey === "cashier") return;
//     if (!getRoleDefinition(roleKey) || !isRoleEnabled(roleKey)) {
//       throw new BadRequestError("This role is not available yet");
//     }
//     const tenant = await Tenant.findByPk(tenantId);
//     if (!tenant || !isRoleAvailableForTenant(roleKey, tenant.isInternal)) {
//       throw new BadRequestError("This role is not available for your company");
//     }
//   }

//   // Phase 1C - lets a manager end a lockout (too many wrong passwords)
//   // instead of waiting for it to run out. Same rules as editing the person:
//   // only people below you, only in your own branches, never yourself.
//   async unlockUser(creator: CreatorContext, targetUserId: string) {
//     this.assertNotSelf(creator, targetUserId, "unlock");
//     await this.getManageableUser(creator, targetUserId);
//     await User.update(
//       { failedLoginCount: 0, lockedUntil: null },
//       { where: { id: targetUserId, tenantId: creator.tenantId } },
//     );
//     return { id: targetUserId, unlocked: true };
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

//     if (creator.role !== "tenant_super_admin") {
//       const role = (user as any).Role;
//       if (!canManageRole(creator.role, role.name)) {
//         throw new ForbiddenError(
//           creator.role === "location_admin"
//             ? "Location admins can only manage cashiers"
//             : "You can only manage users below your own level",
//         );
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

import {
  canManageRole,
  isRoleAvailableForTenant,
  isRoleEnabled,
  getRoleDefinition,
} from "../constants/roles.registry";
import userPermissionRepository from "../repositories/userPermission.repository";
import Tenant from "../db/models/tenant";
import User from "../db/models/user";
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
import { usernamesAreTenantScoped } from "../utils/usernameScope";
import { passwordProblem } from "../utils/passwordRules";
import {
  normalizeStaffUsername,
  staffUsernameProblem,
  loginIdFor,
  usernameIdeas,
} from "../utils/usernameRules";
import auditLogService from "./auditLog.service";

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

// Is this account locked out right now (too many wrong passwords)? A lock
// that has already run out counts as NOT locked. `lockedUntil` is sent only
// while it is still in the future, so the screen never shows a stale lock.
function lockInfo(user: { lockedUntil?: Date | null }): {
  isLocked: boolean;
  lockedUntil: string | null;
} {
  const until = user.lockedUntil ? new Date(user.lockedUntil) : null;
  const isLocked = !!until && until.getTime() > Date.now();
  return { isLocked, lockedUntil: isLocked ? until!.toISOString() : null };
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

  // NEW - the rules for a username someone is about to be given. Default
  // ("global") mode: untouched, exactly as before. Per-company mode: trimmed,
  // lower-case, simple characters, no "@" (that is the Login ID separator).
  private prepareStaffUsername(raw: string): string {
    if (!usernamesAreTenantScoped()) return raw;
    const username = normalizeStaffUsername(raw);
    const problem = staffUsernameProblem(username);
    if (problem) throw new BadRequestError(problem);
    return username;
  }

  // NEW - "is this username free in my company?" for the staff form.
  async checkUsernameAvailable(creator: CreatorContext, raw: string) {
    const username = usernamesAreTenantScoped()
      ? normalizeStaffUsername(raw)
      : String(raw ?? "").trim();
    const tenantRow = await Tenant.findByPk(creator.tenantId, {
      attributes: ["slug"],
    });
    const companyCode = tenantRow?.slug ?? null;
    if (username.length < 3) {
      return {
        available: false,
        username,
        reason: "Login ID must be at least 3 characters",
      };
    }
    if (usernamesAreTenantScoped()) {
      const problem = staffUsernameProblem(username);
      if (problem) return { available: false, username, reason: problem };
    }
    if (await userRepository.usernameTaken(username, creator.tenantId)) {
      return {
        available: false,
        username,
        reason: usernamesAreTenantScoped()
          ? "Already used in your company"
          : "Already taken",
      };
    }
    return {
      available: true,
      username,
      loginId: loginIdFor(username, companyCode),
    };
  }

  // NEW - a few free usernames made from the person's name, each with the
  // Login ID they would sign in with ("Ravi Kumar" -> ravi, ravi.kumar, ...).
  async suggestUsernames(creator: CreatorContext, fullName: string) {
    const tenantRow = await Tenant.findByPk(creator.tenantId, {
      attributes: ["slug"],
    });
    const companyCode = tenantRow?.slug ?? null;
    const ideas = usernameIdeas(fullName);
    const free: string[] = [];
    const wanted = 4;
    for (const idea of ideas) {
      if (free.length >= wanted) break;
      if (!(await userRepository.usernameTaken(idea, creator.tenantId))) {
        free.push(idea);
      }
    }
    // Everything obvious is taken ("ravi" already exists): number the best one.
    for (let n = 2; ideas[0] && free.length < wanted && n < 50; n++) {
      const numbered = `${ideas[0]}${n}`;
      if (
        numbered.length <= 50 &&
        !free.includes(numbered) &&
        !(await userRepository.usernameTaken(numbered, creator.tenantId))
      ) {
        free.push(numbered);
      }
    }
    return {
      companyCode,
      suggestions: free.map((username) => ({
        username,
        loginId: loginIdFor(username, companyCode),
      })),
    };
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
    await this.assertRoleAssignable(creator.tenantId, data.role);
    if (creator.role !== "tenant_super_admin") {
      if (!canManageRole(creator.role, data.role)) {
        throw new ForbiddenError(
          creator.role === "location_admin"
            ? "Location admins can only create cashiers"
            : "You can only create users below your own level",
        );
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

    // CHANGED - same rule as before ("global" by default); only becomes
    // per-company when USERNAME_SCOPE=tenant. In that mode a NEW username is
    // also tidied (lower-case) and must be simple (letters, numbers, . - _).
    const username = this.prepareStaffUsername(data.username);
    if (await userRepository.usernameTaken(username, creator.tenantId)) {
      throw new ConflictError(`Login ID "${username}" is already taken`);
    }

    // Password rules (common / easy-to-guess / contains the Login ID, name or
    // company). Only for a NEW password, so nobody's old password breaks.
    await this.assertPasswordAllowed(
      data.password,
      creator.tenantId,
      username,
      data.name,
      data.role,
    );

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
      username,
      passwordHash,
      kioskLocked: data.kioskLocked ?? false, // NEW - default to false if not provided
    } as any);

    await UserLocation.bulkCreate(
      data.locationIds.map((locationId) => ({ userId: user.id, locationId })),
    );

    await this.audit(
      creator,
      "create",
      { id: user.id, name: user.name },
      `Created ${getRoleDefinition(role.name)?.label ?? role.name} account "${user.name}"`,
      {
        username: user.username,
        role: role.name,
        locationIds: data.locationIds,
      },
    );

    // NEW - what this person types at sign-in, e.g. "ravi@gameon".
    const tenantRow = await Tenant.findByPk(creator.tenantId, {
      attributes: ["slug"],
    });
    return {
      id: user.id,
      name: user.name,
      username: user.username,
      loginId: loginIdFor(user.username, tenantRow?.slug),
      role: role.name,
      isActive: user.isActive,
      locationIds: data.locationIds,
    };
  }

  // NEW - the missing piece. Reuses getManageableUser for the same
  // permission model createUser/deactivateUser already enforce: a
  // location_admin can only touch cashiers on branches they themselves
  // manage, and can't elevate anyone's role beyond cashier.
  // Refuses a weak password with a plain message (see utils/passwordRules).
  private async assertPasswordAllowed(
    password: string,
    tenantId: string | null,
    loginId: string,
    name: string | null,
    role: string,
  ): Promise<void> {
    const tenant = tenantId
      ? await Tenant.findByPk(tenantId, { attributes: ["name", "slug"] })
      : null;
    const problem = passwordProblem(
      password,
      {
        loginId,
        name,
        companyName: tenant?.name,
        companyCode: tenant?.slug,
      },
      role,
    );
    if (problem) throw new BadRequestError(problem);
  }

  async updateUser(
    creator: CreatorContext,
    targetUserId: string,
    data: UpdateUserDTO,
  ) {
    this.assertNotSelf(creator, targetUserId, "edit");

    const user = await this.getManageableUser(creator, targetUserId);
    const currentRole = (user as any).Role;

    if (data.role) {
      await this.assertRoleAssignable(creator.tenantId, data.role);
    }
    if (creator.role !== "tenant_super_admin") {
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
      if (data.role && !canManageRole(creator.role, data.role)) {
        throw new ForbiddenError(
          creator.role === "location_admin"
            ? "Location admins can only manage cashiers"
            : "You can only assign roles below your own level",
        );
      }
    }

    // A changed username goes through the same rules as a new one; an
    // unchanged one (the edit form sends it back as-is) is never re-checked,
    // so old usernames keep working.
    let changedUsername: string | undefined;
    if (data.username && data.username !== user.username) {
      changedUsername = this.prepareStaffUsername(data.username);
      if (
        await userRepository.usernameTaken(
          changedUsername,
          user.tenantId,
          targetUserId,
        )
      ) {
        throw new ConflictError(
          `Username "${changedUsername}" is already taken`,
        );
      }
    }

    if (data.password) {
      await this.assertPasswordAllowed(
        data.password,
        user.tenantId,
        changedUsername ?? data.username ?? user.username,
        data.name ?? user.name,
        data.role ?? currentRole.name,
      );
    }

    const updates: Record<string, unknown> = {};
    if (data.name) updates.name = data.name;
    if (data.username) updates.username = changedUsername ?? data.username;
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

    const roleChanged = !!data.role && data.role !== currentRole.name;
    await this.audit(
      creator,
      "update",
      { id: targetUserId, name: updated!.name },
      roleChanged
        ? `Changed role of "${updated!.name}" from ${currentRole.name} to ${newRoleName}`
        : `Updated account "${updated!.name}"`,
      {
        fields: Object.keys(updates).map((k) =>
          k === "passwordHash" ? "password" : k === "roleId" ? "role" : k,
        ),
        locationsChanged: !!data.locationIds,
        fromRole: currentRole.name,
        toRole: newRoleName,
      },
    );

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
    // NEW - what each person types to sign in ("ravi@gameon"), so the owner
    // or manager can read it off the Staff screen. A legacy username that
    // already contains "@" (e.g. "aarti@gameon") works as-is, so it is shown
    // as-is.
    const tenantRow = await Tenant.findByPk(creator.tenantId, {
      attributes: ["slug"],
    });
    const companyCode = tenantRow?.slug ?? null;
    const loginIdOf = (username: string) =>
      username.includes("@") ? username : loginIdFor(username, companyCode);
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
        loginId: loginIdOf(user.username),
        ...lockInfo(user),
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
      loginId: loginIdOf(user.username),
      ...lockInfo(user),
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
    await this.audit(
      creator,
      "update",
      { id: targetUserId, name: updated.name },
      `Deactivated account "${updated.name}"`,
      { change: "deactivated" },
    );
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
    await this.audit(
      creator,
      "update",
      { id: targetUserId, name: updated.name },
      `Reactivated account "${updated.name}"`,
      { change: "reactivated" },
    );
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
    try {
      await userRepository.deleteForTenant(creator.tenantId, targetUserId);
    } catch (err: any) {
      if (err?.name === "SequelizeForeignKeyConstraintError") {
        throw new BadRequestError(
          "This person has sign-in or activity history and cannot be deleted. Deactivate the account instead.",
        );
      }
      throw err;
    }
    userSessionService.forgetUser(targetUserId);
    await userPermissionRepository.deleteForUser(targetUserId);
    await this.audit(
      creator,
      "delete",
      { id: targetUserId, name: (user as any).name },
      `Removed account "${(user as any).name}"`,
      { username: (user as any).username },
    );
  }

  // Phase 1C - the four original roles are always assignable (as before). A
  // newer role (Controller...) must be switched on AND be allowed for this
  // kind of company, so nobody can create one before it is meant to exist.
  // Best-effort trail of who changed which account. Never throws.
  private async audit(
    creator: CreatorContext,
    action: "create" | "update" | "delete",
    target: { id: string; name?: string | null },
    summary: string,
    meta?: Record<string, unknown>,
  ) {
    await auditLogService.log({
      tenantId: creator.tenantId,
      actorId: creator.userId,
      actorRole: creator.role,
      action,
      entityType: "user",
      entityId: target.id,
      summary,
      meta: { targetName: target.name ?? null, ...(meta ?? {}) },
    });
  }

  private async assertRoleAssignable(tenantId: string, roleKey: string) {
    if (roleKey === "location_admin" || roleKey === "cashier") return;
    if (!getRoleDefinition(roleKey) || !isRoleEnabled(roleKey)) {
      throw new BadRequestError("This role is not available yet");
    }
    const tenant = await Tenant.findByPk(tenantId);
    if (!tenant || !isRoleAvailableForTenant(roleKey, tenant.isInternal)) {
      throw new BadRequestError("This role is not available for your company");
    }
  }

  // Phase 1C - lets a manager end a lockout (too many wrong passwords)
  // instead of waiting for it to run out. Same rules as editing the person:
  // only people below you, only in your own branches, never yourself.
  async unlockUser(creator: CreatorContext, targetUserId: string) {
    this.assertNotSelf(creator, targetUserId, "unlock");
    const target = await this.getManageableUser(creator, targetUserId);
    // Nothing to undo (not locked, no wrong-password count): do nothing and
    // write no audit line, so repeated clicks can't fill the trail.
    const { isLocked } = lockInfo(target);
    if (!isLocked && !((target as any).failedLoginCount > 0)) {
      return { id: targetUserId, unlocked: false, wasLocked: false };
    }
    await User.update(
      { failedLoginCount: 0, lockedUntil: null },
      { where: { id: targetUserId, tenantId: creator.tenantId } },
    );
    await this.audit(
      creator,
      "update",
      { id: targetUserId, name: (target as any).name },
      `Unlocked account "${(target as any).name}"`,
      { change: "unlocked" },
    );
    return { id: targetUserId, unlocked: true, wasLocked: isLocked };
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

    if (creator.role !== "tenant_super_admin") {
      const role = (user as any).Role;
      if (!canManageRole(creator.role, role.name)) {
        throw new ForbiddenError(
          creator.role === "location_admin"
            ? "Location admins can only manage cashiers"
            : "You can only manage users below your own level",
        );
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
