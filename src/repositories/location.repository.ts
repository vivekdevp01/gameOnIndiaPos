import Location from "../db/models/location";
import TenantScopedRepository from "./tenant.scoped.repository";

export class LocationRepository extends TenantScopedRepository<Location> {
  constructor() {
    super(Location);
  }

  async findActiveForTenant(tenantId: string): Promise<Location[]> {
    return this.findAllForTenant(tenantId, {
      where: { status: "active" } as any,
    });
  }

  async findByCityForTenant(
    tenantId: string,
    city: string,
  ): Promise<Location[]> {
    return this.findAllForTenant(tenantId, { where: { city } as any });
  }
}
