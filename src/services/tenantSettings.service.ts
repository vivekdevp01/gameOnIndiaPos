import Tenant from "../db/models/tenant";
import { NotFoundError } from "../utils/errors/app.error";
import {
  UpdateReissueFeeDTO,
  UpdateTenantProfileDTO,
} from "../dto/tenantSettings.dto";

class TenantSettingsService {
  async getReissueFee(tenantId: string) {
    const tenant = await Tenant.findByPk(tenantId);
    if (!tenant) throw new NotFoundError("Tenant not found");
    return { cardReissueFee: tenant.cardReissueFee };
  }

  async updateReissueFee(tenantId: string, data: UpdateReissueFeeDTO) {
    const tenant = await Tenant.findByPk(tenantId);
    if (!tenant) throw new NotFoundError("Tenant not found");
    await tenant.update({ cardReissueFee: data.cardReissueFee.toFixed(2) });
    return { cardReissueFee: tenant.cardReissueFee };
  }

  async getProfile(tenantId: string) {
    const tenant = await Tenant.findByPk(tenantId);
    if (!tenant) throw new NotFoundError("Tenant not found");
    return this.toProfileSummary(tenant);
  }

  async updateProfile(tenantId: string, data: UpdateTenantProfileDTO) {
    const tenant = await Tenant.findByPk(tenantId);
    if (!tenant) throw new NotFoundError("Tenant not found");

    const updates: any = {};
    if (data.name !== undefined) updates.name = data.name;
    if (data.gstin !== undefined) updates.gstin = data.gstin;
    if (data.gstRate !== undefined) updates.gstRate = data.gstRate.toFixed(2);
    if (data.logoUrl !== undefined) updates.logoUrl = data.logoUrl;
    if (data.supportPhone !== undefined)
      updates.supportPhone = data.supportPhone;
    if (data.supportEmail !== undefined)
      updates.supportEmail = data.supportEmail;
    if (data.tagline !== undefined) updates.tagline = data.tagline;
    if (data.primaryColor !== undefined)
      updates.primaryColor = data.primaryColor;

    await tenant.update(updates);
    return this.toProfileSummary(tenant);
  }

  private toProfileSummary(tenant: Tenant) {
    return {
      id: tenant.id,
      name: tenant.name,
      plan: tenant.plan,
      status: tenant.status,
      gstin: tenant.gstin,
      gstRate: tenant.gstRate,
      logoUrl: tenant.logoUrl,
      supportPhone: tenant.supportPhone,
      supportEmail: tenant.supportEmail,
      tagline: tenant.tagline,
      primaryColor: tenant.primaryColor,
    };
  }
}
export default new TenantSettingsService();
