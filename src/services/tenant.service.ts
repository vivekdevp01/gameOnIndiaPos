// import tenantRepository from "../repositories/tenant.repository";
import { CreateTenantDTO, UpdateTenantDTO } from "../dto/tenant.dto";
import {TenantRepository} from "../repositories/tenant.repository";
import { BadRequestError, ConflictError, NotFoundError } from "../utils/errors/app.error";
import Tenant from "../db/models/tenant";

const tenantRepository = new TenantRepository();

class TenantService {
  async createTenant(data: CreateTenantDTO): Promise<Tenant> {
    const slugTaken = await tenantRepository.isSlugTaken(data.slug);
    if (slugTaken) {
      throw new ConflictError(`Slug "${data.slug}" is already in use by another tenant`);
    }
    return tenantRepository.create(data as Tenant["_creationAttributes"]);
  }

  async getTenantById(id: string): Promise<Tenant> {
    const tenant = await tenantRepository.findById(id);
    if (!tenant) {
      throw new NotFoundError(`Tenant with id ${id} not found`);
    }
    return tenant;
  }

  async getTenantBySlug(slug: string): Promise<Tenant> {
    const tenant = await tenantRepository.findBySlug(slug);
    if (!tenant) {
      throw new NotFoundError(`Tenant with slug "${slug}" not found`);
    }
    return tenant;
  }

  async listActiveTenants(): Promise<Tenant[]> {
    return tenantRepository.findActive();
  }

  async updateTenant(id: string, data: UpdateTenantDTO): Promise<Tenant> {
    // Ensures a 404 is thrown before we do any further work on a tenant that doesn't exist
    await this.getTenantById(id);

    if (data.slug) {
      const existing = await tenantRepository.findBySlug(data.slug);
      if (existing && existing.id !== id) {
        throw new ConflictError(`Slug "${data.slug}" is already in use by another tenant`);
      }
    }

    return tenantRepository.update(id, data as Partial<Tenant>);
  }

  async suspendTenant(id: string): Promise<Tenant> {
    const tenant = await this.getTenantById(id);
    if (tenant.status === "suspended") {
      throw new BadRequestError("Tenant is already suspended");
    }
    return tenantRepository.suspend(id);
  }

  async reactivateTenant(id: string): Promise<Tenant> {
    const tenant = await this.getTenantById(id);
    if (tenant.status === "active") {
      throw new BadRequestError("Tenant is already active");
    }
    return tenantRepository.reactivate(id);
  }

  async deleteTenant(id: string): Promise<void> {
    // Confirms existence first so we throw a clean 404 instead of a silent no-op delete
    await this.getTenantById(id);
    await tenantRepository.delete({ id } as Partial<Tenant>);
  }
}

export default new TenantService();