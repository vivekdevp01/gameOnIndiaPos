import Tenant from "../db/models/tenant";
import BaseRepository from "./base.repository"

export class TenantRepository extends BaseRepository<Tenant> {
  constructor() {
    super(Tenant);
  }

  async findBySlug(slug: string): Promise<Tenant | null> {
    return this.model.findOne({ where: { slug } });
  }

  async isSlugTaken(slug: string): Promise<boolean> {
    return this.exists({ slug });
  }

  async findActive(): Promise<Tenant[]> {
    return this.model.findAll({ where: { status: "active" } });
  }

  async suspend(id: string): Promise<Tenant> {
    return this.update(id, { status: "suspended" } as Partial<Tenant>);
  }

  async reactivate(id: string): Promise<Tenant> {
    return this.update(id, { status: "active" } as Partial<Tenant>);
  }
}

