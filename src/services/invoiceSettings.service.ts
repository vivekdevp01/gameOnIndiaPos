import Tenant from "../db/models/tenant";
import { NotFoundError, ForbiddenError } from "../utils/errors/app.error";
import { UpdateInvoiceSettingsDTO } from "../dto/invoiceSettings.dto";

interface CreatorContext {
  tenantId: string;
  role: string;
}

class InvoiceSettingsService {
  async get(creator: CreatorContext) {
    const tenant = await Tenant.findByPk(creator.tenantId);
    if (!tenant) throw new NotFoundError("Tenant not found");
    return this.toSummary(tenant);
  }

  async update(creator: CreatorContext, data: UpdateInvoiceSettingsDTO) {
    if (creator.role !== "tenant_super_admin") {
      throw new ForbiddenError(
        "Only a tenant admin can update invoice settings",
      );
    }
    const tenant = await Tenant.findByPk(creator.tenantId);
    if (!tenant) throw new NotFoundError("Tenant not found");

    const updates: any = {};
    if (data.pan !== undefined) updates.pan = data.pan;
    if (data.businessAddress !== undefined)
      updates.businessAddress = data.businessAddress;
    if (data.bankAccountName !== undefined)
      updates.bankAccountName = data.bankAccountName;
    if (data.bankAccountNumber !== undefined)
      updates.bankAccountNumber = data.bankAccountNumber;
    if (data.bankIfsc !== undefined) updates.bankIfsc = data.bankIfsc;
    if (data.bankAccountType !== undefined)
      updates.bankAccountType = data.bankAccountType;
    if (data.bankName !== undefined) updates.bankName = data.bankName;

    await tenant.update(updates);
    return this.toSummary(tenant);
  }

  private toSummary(tenant: Tenant) {
    return {
      pan: tenant.pan,
      businessAddress: tenant.businessAddress,
      bankAccountName: tenant.bankAccountName,
      bankAccountNumber: tenant.bankAccountNumber,
      bankIfsc: tenant.bankIfsc,
      bankAccountType: tenant.bankAccountType,
      bankName: tenant.bankName,
    };
  }
}
export default new InvoiceSettingsService();
