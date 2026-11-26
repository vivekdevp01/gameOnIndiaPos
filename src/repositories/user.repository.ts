// import User from "../db/models/user";
// import Role from "../db/models/role";
// import UserLocation from "../db/models/userLocation";
// import TenantScopedRepository from "./tenant.scoped.repository";

// class UserRepository extends TenantScopedRepository<User> {
//   constructor() {
//     super(User);
//   }

//   // Login has no tenant context yet (there's no token to read one from) -
//   // this and findByIdWithRole/findById below are the only legitimate
//   // exceptions to "everything goes through tenant-filtered methods."
//   async findByUsernameWithRole(username: string) {
//     return User.findOne({ where: { username }, include: [{ model: Role }] });
//   }

//   async findByIdWithRole(id: string) {
//     return User.findByPk(id, { include: [{ model: Role }] });
//   }

//   async findById(id: string) {
//     return User.findByPk(id);
//   }
//   async getLocationIdsForUsers(
//     userIds: string[],
//   ): Promise<Record<string, string[]>> {
//     if (userIds.length === 0) return {};
//     const links = await UserLocation.findAll({
//       where: { userId: userIds } as any,
//     });
//     const map: Record<string, string[]> = {};
//     for (const link of links) {
//       (map[link.userId] ??= []).push(link.locationId);
//     }
//     return map;
//   }
//   async findAllForTenantWithRole(tenantId: string) {
//     return this.findAllForTenant(tenantId, { include: [{ model: Role }] });
//   }

//   // Two-step lookup (rather than a single join with a `where` on the
//   // association) to avoid depending on Sequelize's default association
//   // alias naming - more verbose, but far less brittle.
//   async findAllForLocationsWithRole(tenantId: string, locationIds: string[]) {
//     if (locationIds.length === 0) return [];
//     const links = await UserLocation.findAll({
//       where: { locationId: locationIds } as any,
//     });
//     const userIds = [...new Set(links.map((l) => l.userId))];
//     if (userIds.length === 0) return [];
//     return User.findAll({
//       where: { tenantId, id: userIds } as any,
//       include: [{ model: Role }],
//     });
//   }

//   async getLocationIds(userId: string): Promise<string[]> {
//     const rows = await UserLocation.findAll({ where: { userId } });
//     return rows.map((row) => row.locationId);
//   }
// }

// export const userRepository = new UserRepository();

import User from "../db/models/user";
import Role from "../db/models/role";
import UserLocation from "../db/models/userLocation";
import TenantScopedRepository from "./tenant.scoped.repository";
import { usernamesAreTenantScoped } from "../utils/usernameScope";

class UserRepository extends TenantScopedRepository<User> {
  constructor() {
    super(User);
  }

  // Login has no tenant context yet (there's no token to read one from) -
  // this and findByIdWithRole/findById below are the only legitimate
  // exceptions to "everything goes through tenant-filtered methods."
  async findByUsernameWithRole(username: string) {
    return User.findOne({ where: { username }, include: [{ model: Role }] });
  }

  // NEW - the user with this username INSIDE one company (tenantId null =
  // platform staff). Use this wherever the company is already known (e.g. an
  // approver in the same branch) so it keeps working once two companies can
  // share a username.
  async findByUsernameInScope(username: string, tenantId: string | null) {
    return User.findOne({
      where: { username, tenantId },
      include: [{ model: Role }],
    });
  }

  // NEW - every account that uses this username (any company). Login uses it
  // to tell "one match" from "several companies share this username".
  async findAllByUsernameWithRole(username: string, limit = 10) {
    return User.findAll({
      where: { username },
      include: [{ model: Role }],
      limit,
    });
  }

  // NEW - is this username already taken for a user of `tenantId`? Follows
  // USERNAME_SCOPE: "global" (default) = exactly the old rule; "tenant" =
  // only this company (or only platform staff when tenantId is null) counts.
  async usernameTaken(
    username: string,
    tenantId: string | null,
    excludeUserId?: string,
  ): Promise<boolean> {
    if (!usernamesAreTenantScoped()) {
      const existing = await this.findByUsernameWithRole(username);
      return !!existing && existing.id !== excludeUserId;
    }
    const existing = await User.findOne({
      where: { username, tenantId },
      attributes: ["id"],
    });
    return !!existing && existing.id !== excludeUserId;
  }

  async findByIdWithRole(id: string) {
    return User.findByPk(id, { include: [{ model: Role }] });
  }

  async findById(id: string) {
    return User.findByPk(id);
  }
  async getLocationIdsForUsers(
    userIds: string[],
  ): Promise<Record<string, string[]>> {
    if (userIds.length === 0) return {};
    const links = await UserLocation.findAll({
      where: { userId: userIds } as any,
    });
    const map: Record<string, string[]> = {};
    for (const link of links) {
      (map[link.userId] ??= []).push(link.locationId);
    }
    return map;
  }
  async findAllForTenantWithRole(tenantId: string) {
    return this.findAllForTenant(tenantId, { include: [{ model: Role }] });
  }

  // Two-step lookup (rather than a single join with a `where` on the
  // association) to avoid depending on Sequelize's default association
  // alias naming - more verbose, but far less brittle.
  async findAllForLocationsWithRole(tenantId: string, locationIds: string[]) {
    if (locationIds.length === 0) return [];
    const links = await UserLocation.findAll({
      where: { locationId: locationIds } as any,
    });
    const userIds = [...new Set(links.map((l) => l.userId))];
    if (userIds.length === 0) return [];
    return User.findAll({
      where: { tenantId, id: userIds } as any,
      include: [{ model: Role }],
    });
  }

  async getLocationIds(userId: string): Promise<string[]> {
    const rows = await UserLocation.findAll({ where: { userId } });
    return rows.map((row) => row.locationId);
  }
}

export const userRepository = new UserRepository();
