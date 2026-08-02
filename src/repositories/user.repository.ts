import User from "../db/models/user";
import Role from "../db/models/role";
import UserLocation from "../db/models/userLocation";
import TenantScopedRepository from "./tenant.scoped.repository";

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
