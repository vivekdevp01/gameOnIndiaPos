import sequelize from "../db/models/sequelize";
import rolePermissionRepository from "../repositories/rolePermission.repository";
import {
  PERMISSION_CATALOG,
  ROLES,
  BASE_PERMISSIONS,
  EDITABLE_ROLES,
  EditableRole,
  allPermissionKeys,
} from "../constants/permissions.catalog";
import { BadRequestError, ForbiddenError } from "../utils/errors/app.error";

class PermissionsService {
  // Static - identical for every tenant, doesn't touch the DB at all.
  getCatalog() {
    return {
      roles: ROLES,
      catalog: PERMISSION_CATALOG,
      base: BASE_PERMISSIONS,
    };
  }

  // For each editable role: the tenant's saved overrides if any exist,
  // otherwise the base defaults. tenant_super_admin is never stored -
  // it's always every permission that exists, computed fresh, so it
  // can never accidentally drift out of sync with the catalog as new
  // permissions get added over time.
  async getMatrix(tenantId: string) {
    const rows = await rolePermissionRepository.findAllForTenant(tenantId);
    const byRole = new Map<string, string[]>();
    for (const row of rows) {
      const list = byRole.get(row.role) ?? [];
      list.push(row.permissionKey);
      byRole.set(row.role, list);
    }

    const matrix: Record<string, string[]> = {
      tenant_super_admin: Array.from(allPermissionKeys()),
    };
    for (const role of EDITABLE_ROLES) {
      matrix[role] = byRole.has(role)
        ? byRole.get(role)!
        : BASE_PERMISSIONS[role];
    }
    return matrix;
  }

  async updateMatrix(tenantId: string, role: string, permissions: string[]) {
    if (role === "tenant_super_admin") {
      throw new ForbiddenError("Super Admin permissions cannot be edited");
    }
    if (!EDITABLE_ROLES.includes(role as EditableRole)) {
      throw new BadRequestError(`Unknown role "${role}"`);
    }

    const valid = allPermissionKeys();
    const unknown = permissions.filter((p) => !valid.has(p));
    if (unknown.length > 0) {
      throw new BadRequestError(
        `Unknown permission key(s): ${unknown.join(", ")}`,
      );
    }

    // Dedupe defensively - a double-toggle race on the frontend
    // shouldn't be able to insert the same key twice and trip the
    // unique constraint.
    const unique = Array.from(new Set(permissions));

    return sequelize.transaction((transaction) =>
      rolePermissionRepository.replaceForRole(
        tenantId,
        role,
        unique,
        transaction,
      ),
    );
  }
}

export default new PermissionsService();
