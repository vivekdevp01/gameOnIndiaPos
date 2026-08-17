import { Transaction } from "sequelize";
import RolePermission from "../db/models/rolePermission";

class RolePermissionRepository {
  async findAllForTenant(tenantId: string) {
    return RolePermission.findAll({ where: { tenantId } });
  }

  async findForRole(tenantId: string, role: string) {
    return RolePermission.findAll({ where: { tenantId, role } });
  }

  // Full replace, done atomically - a save either fully lands or fully
  // doesn't, so a role's grant set can never end up half-old/half-new
  // if something fails partway through.
  async replaceForRole(
    tenantId: string,
    role: string,
    permissionKeys: string[],
    transaction: Transaction,
  ) {
    await RolePermission.destroy({ where: { tenantId, role }, transaction });
    if (permissionKeys.length === 0) return [];
    return RolePermission.bulkCreate(
      permissionKeys.map((permissionKey) => ({
        tenantId,
        role,
        permissionKey,
      })),
      { transaction },
    );
  }
}

export default new RolePermissionRepository();
