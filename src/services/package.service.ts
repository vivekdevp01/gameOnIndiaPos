import packageRepository from "../repositories/package.repository";
import { CreatePackageDTO } from "../dto/package.dto";
import { NotFoundError } from "../utils/errors/app.error";

class PackageService {
  async listActivePackages(tenantId: string) {
    const packages = await packageRepository.findActiveForTenant(tenantId);
    return packages.map((p) => this.toSummary(p));
  }

  async getPackageById(tenantId: string, id: string) {
    const pkg = await packageRepository.findByIdForTenant(tenantId, id);
    if (!pkg) throw new NotFoundError("Package not found");
    return this.toSummary(pkg);
  }

  async createPackage(tenantId: string, data: CreatePackageDTO) {
    const pkg = await packageRepository.createForTenant(tenantId, {
      name: data.name,
      type: data.type,
      basePrice: String(data.basePrice),
      bonusValue: String(data.bonusValue ?? 0),
      guestCount: data.guestCount ?? null,
      validityDays: data.validityDays ?? null,
    } as any);
    return this.toSummary(pkg);
  }

  private toSummary(pkg: any) {
    return {
      id: pkg.id,
      name: pkg.name,
      type: pkg.type,
      basePrice: pkg.basePrice,
      bonusValue: pkg.bonusValue,
      guestCount: pkg.guestCount,
      validityDays: pkg.validityDays,
      status: pkg.status,
    };
  }
}

export default new PackageService();
