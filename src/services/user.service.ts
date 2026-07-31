import bcrypt from "bcryptjs";
import { userRepository } from "../repositories/user.repository";
import roleRepository from "../repositories/role.repository";
import {LocationRepository} from "../repositories/location.repository";
import { CreateUserDTO } from "../dto/user.dto";
import {
  BadRequestError,
  NotFoundError,
  ConflictError,
  ForbiddenError,
} from "../utils/errors/app.error";
import UserLocation from "../db/models/userLocation";
import Role from "../db/models/role";

const locationRepository = new LocationRepository();

interface CreatorContext {
  tenantId: string;
  role: string;
  locationIds: string[];
}

interface ListUsersOptions {
  page?: number;
  pageSize?: number;
}

class UserService {
  // ---- CREATE ----

  async createUser(creator: CreatorContext, data: CreateUserDTO) {
    // Business rules, not just the route-level gate: a location_admin
    // may ONLY create cashiers, and ONLY for branches they themselves
    // manage - even though the route already lets both roles reach here.
    if (creator.role === "location_admin") {
      if (data.role !== "cashier") {
        throw new ForbiddenError("Location admins can only create cashiers");
      }
      const notOwned = data.locationIds.filter((id) => !creator.locationIds.includes(id));
      if (notOwned.length > 0) {
        throw new ForbiddenError("You can only assign users to branches you manage yourself");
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

    // Confirm every locationId actually belongs to THIS tenant.
    for (const locationId of data.locationIds) {
      const location = await locationRepository.findByIdForTenant(creator.tenantId, locationId);
      if (!location) {
        throw new BadRequestError(`Location ${locationId} not found for this tenant`);
      }
    }

    const passwordHash = bcrypt.hashSync(data.password, 10);

    const user = await userRepository.createForTenant(creator.tenantId, {
      roleId: role.id,
      name: data.name,
      username: data.username,
      passwordHash,
    } as any);

    await UserLocation.bulkCreate(
      data.locationIds.map((locationId) => ({ userId: user.id, locationId }))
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

  // ---- READ ----

  async listUsers(creator: CreatorContext, options: ListUsersOptions = {}) {
    // tenant_super_admin sees every staff member in the tenant, paginated;
    // location_admin only sees staff on branches THEY manage - a small,
    // single-branch dataset by design, so it's not paginated here.
    if (creator.role === "tenant_super_admin") {
      const page = options.page ?? 1;
      const pageSize = options.pageSize ?? 20;

      const { rows, count } = await userRepository.findAndCountForTenant(creator.tenantId, {
        include: [{ model: Role }],
        limit: pageSize,
        offset: (page - 1) * pageSize,
        order: [["createdAt", "DESC"]],
      });

      return {
        users: rows.map((user) => ({
          id: user.id,
          name: user.name,
          username: user.username,
          role: (user as any).Role.name,
          isActive: user.isActive,
        })),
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
      creator.locationIds
    );

    return {
      users: users.map((user) => ({
        id: user.id,
        name: user.name,
        username: user.username,
        role: (user as any).Role.name,
        isActive: user.isActive,
      })),
      pagination: null, // not paginated for location-scoped views
    };
  }

  async getUserById(creator: CreatorContext, targetUserId: string) {
    const user = await this.getManageableUser(creator, targetUserId);
    const role = (user as any).Role;
    const locationIds = await userRepository.getLocationIds(user.id);

    return {
      id: user.id,
      name: user.name,
      username: user.username,
      role: role.name,
      isActive: user.isActive,
      locationIds,
    };
  }

  // ---- STATE CHANGES ----

  async deactivateUser(creator: CreatorContext, targetUserId: string) {
    const user = await this.getManageableUser(creator, targetUserId);
    if (!user.isActive) {
      throw new BadRequestError("User is already inactive");
    }
    const updated = await userRepository.updateForTenant(creator.tenantId, targetUserId, {
      isActive: false,
    } as any);
    return { id: updated.id, name: updated.name, username: updated.username, isActive: updated.isActive };
  }

  async reactivateUser(creator: CreatorContext, targetUserId: string) {
    const user = await this.getManageableUser(creator, targetUserId);
    if (user.isActive) {
      throw new BadRequestError("User is already active");
    }
    const updated = await userRepository.updateForTenant(creator.tenantId, targetUserId, {
      isActive: true,
    } as any);
    return { id: updated.id, name: updated.name, username: updated.username, isActive: updated.isActive };
  }

  // Deliberately re-checked here even though the route already restricts
  // this to tenant_super_admin - a second line of defense in case that
  // route restriction is ever loosened by mistake.
  async deleteUser(creator: CreatorContext, targetUserId: string) {
    if (creator.role !== "tenant_super_admin") {
      throw new ForbiddenError("Only a tenant super admin can remove a staff member");
    }
    const user = await userRepository.findByIdForTenant(creator.tenantId, targetUserId);
    if (!user) {
      throw new NotFoundError("User not found");
    }
    await userRepository.deleteForTenant(creator.tenantId, targetUserId);
  }

  // ---- shared internal helper ----

  private async getManageableUser(creator: CreatorContext, targetUserId: string) {
    const user = await userRepository.findByIdForTenant(creator.tenantId, targetUserId, {
      include: [{ model: Role }],
    });
    if (!user) {
      throw new NotFoundError("User not found");
    }

    if (creator.role === "location_admin") {
      const role = (user as any).Role;
      if (role.name !== "cashier") {
        throw new ForbiddenError("Location admins can only manage cashiers");
      }
      const targetLocationIds = await userRepository.getLocationIds(targetUserId);
      const managesThisUser = targetLocationIds.some((id) => creator.locationIds.includes(id));
      if (!managesThisUser) {
        throw new ForbiddenError("You can only manage users assigned to your own branches");
      }
    }

    return user;
  }
}

export default new UserService();