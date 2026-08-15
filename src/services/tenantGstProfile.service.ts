import sequelize from "../db/models/sequelize";
import TenantGstProfile from "../db/models/tenantGstProfile";
import tenantGstProfileRepository from "../repositories/tenantGstProfile.repository";
import {
  CreateGstProfileDTO,
  UpdateGstProfileDTO,
} from "../dto/tenantGstProfile.dto";
import { ForbiddenError, NotFoundError } from "../utils/errors/app.error";

interface CreatorContext {
  tenantId: string;
  role: string;
}

class TenantGstProfileService {
  private assertCanManage(creator: CreatorContext) {
    if (creator.role !== "tenant_super_admin") {
      throw new ForbiddenError("Only a tenant admin can manage GST profiles");
    }
  }

  async list(creator: CreatorContext) {
    return tenantGstProfileRepository.findAllForTenant(creator.tenantId, {
      order: [["createdAt", "ASC"]],
    });
  }

  async listActive(creator: CreatorContext) {
    return tenantGstProfileRepository.findActiveForTenant(creator.tenantId);
  }

  async create(creator: CreatorContext, data: CreateGstProfileDTO) {
    this.assertCanManage(creator);
    return sequelize.transaction(async (transaction) => {
      if (data.isDefault)
        await this.clearExistingDefault(creator.tenantId, transaction);
      return tenantGstProfileRepository.createForTenant(
        creator.tenantId,
        data as any,
        { transaction },
      );
    });
  }

  async update(creator: CreatorContext, id: string, data: UpdateGstProfileDTO) {
    this.assertCanManage(creator);
    return sequelize.transaction(async (transaction) => {
      const profile = await tenantGstProfileRepository.findByIdForTenant(
        creator.tenantId,
        id,
        { transaction },
      );
      if (!profile) throw new NotFoundError("GST profile not found");
      if (data.isDefault)
        await this.clearExistingDefault(creator.tenantId, transaction);
      return tenantGstProfileRepository.updateForTenant(
        creator.tenantId,
        id,
        data as any,
        { transaction },
      );
    });
  }

  async remove(creator: CreatorContext, id: string) {
    this.assertCanManage(creator);
    const profile = await tenantGstProfileRepository.findByIdForTenant(
      creator.tenantId,
      id,
    );
    if (!profile) throw new NotFoundError("GST profile not found");
    // Safe to hard-delete: every invoice already carries its own
    // permanent snapshot, so history never depends on this row surviving.
    await tenantGstProfileRepository.deleteForTenant(creator.tenantId, id);
  }

  async setActive(creator: CreatorContext, id: string, active: boolean) {
    this.assertCanManage(creator);
    const profile = await tenantGstProfileRepository.findByIdForTenant(
      creator.tenantId,
      id,
    );
    if (!profile) throw new NotFoundError("GST profile not found");
    return tenantGstProfileRepository.updateForTenant(creator.tenantId, id, {
      status: active ? "active" : "inactive",
    } as any);
  }

  private async clearExistingDefault(tenantId: string, transaction: any) {
    await TenantGstProfile.update(
      { isDefault: false },
      { where: { tenantId, isDefault: true }, transaction },
    );
  }
}
export default new TenantGstProfileService();
