import { Transaction } from "sequelize";
import UserPermission from "../db/models/userPermission";

class UserPermissionRepository {
  async findForUser(tenantId: string, userId: string) {
    return UserPermission.findAll({ where: { tenantId, userId } });
  }

  // Replaces the person's whole override list in one go.
  async replaceForUser(
    tenantId: string,
    userId: string,
    grants: string[],
    denies: string[],
    grantedBy: string,
    transaction: Transaction,
  ) {
    await UserPermission.destroy({ where: { tenantId, userId }, transaction });
    const rows = [
      ...grants.map((permissionKey) => ({
        tenantId,
        userId,
        permissionKey,
        effect: "grant" as const,
        grantedBy,
      })),
      ...denies.map((permissionKey) => ({
        tenantId,
        userId,
        permissionKey,
        effect: "deny" as const,
        grantedBy,
      })),
    ];
    if (rows.length > 0) await UserPermission.bulkCreate(rows, { transaction });
  }

  async deleteForUser(userId: string) {
    await UserPermission.destroy({ where: { userId } });
  }
}

export default new UserPermissionRepository();
