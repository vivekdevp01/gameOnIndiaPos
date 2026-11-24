// import sequelize from "../db/models/sequelize";
// import rolePermissionRepository from "../repositories/rolePermission.repository";
// import {
//   PERMISSION_CATALOG,
//   ROLES,
//   BASE_PERMISSIONS,
//   EDITABLE_ROLES,
//   EditableRole,
//   allPermissionKeys,
// } from "../constants/permissions.catalog";
// import { BadRequestError, ForbiddenError } from "../utils/errors/app.error";

// class PermissionsService {
//   getCatalog() {
//     return {
//       roles: ROLES,
//       catalog: PERMISSION_CATALOG,
//       base: BASE_PERMISSIONS,
//     };
//   }

//   async getMatrix(tenantId: string) {
//     const rows = await rolePermissionRepository.findAllForTenant(tenantId);
//     const byRole = new Map<string, string[]>();
//     for (const row of rows) {
//       const list = byRole.get(row.role) ?? [];
//       list.push(row.permissionKey);
//       byRole.set(row.role, list);
//     }

//     const matrix: Record<string, string[]> = {
//       tenant_super_admin: Array.from(allPermissionKeys()),
//     };
//     for (const role of EDITABLE_ROLES) {
//       matrix[role] = byRole.has(role)
//         ? byRole.get(role)!
//         : BASE_PERMISSIONS[role];
//     }
//     return matrix;
//   }

//   // NEW - the self-service counterpart to getMatrix() above. Any
//   // authenticated staff member can call this for THEIR OWN role only -
//   // no way to read another role's grants through this path. This is
//   // what actually lets the frontend hide nav items/buttons a cashier
//   // or store manager doesn't have, since getMatrix() itself is (and
//   // stays) super-admin-only.
//   async getMyPermissions(tenantId: string, role: string) {
//     if (role === "tenant_super_admin") {
//       return { role, permissions: Array.from(allPermissionKeys()) };
//     }
//     if (!EDITABLE_ROLES.includes(role as EditableRole)) {
//       // platform_admin, customer, etc. - the app-permission concept
//       // doesn't apply to them at all.
//       return { role, permissions: [] };
//     }
//     const rows = await rolePermissionRepository.findForRole(tenantId, role);
//     const permissions =
//       rows.length > 0
//         ? rows.map((r) => r.permissionKey)
//         : BASE_PERMISSIONS[role as EditableRole];
//     return { role, permissions };
//   }

//   // NEW - true when this role may do `permissionKey`. Super Admin always can.
//   async can(tenantId: string, role: string, permissionKey: string) {
//     if (role === "tenant_super_admin") return true;
//     const { permissions } = await this.getMyPermissions(tenantId, role);
//     return permissions.includes(permissionKey);
//   }

//   async updateMatrix(tenantId: string, role: string, permissions: string[]) {
//     if (role === "tenant_super_admin") {
//       throw new ForbiddenError("Super Admin permissions cannot be edited");
//     }
//     if (!EDITABLE_ROLES.includes(role as EditableRole)) {
//       throw new BadRequestError(`Unknown role "${role}"`);
//     }

//     const valid = allPermissionKeys();
//     const unknown = permissions.filter((p) => !valid.has(p));
//     if (unknown.length > 0) {
//       throw new BadRequestError(
//         `Unknown permission key(s): ${unknown.join(", ")}`,
//       );
//     }

//     const unique = Array.from(new Set(permissions));

//     return sequelize.transaction((transaction) =>
//       rolePermissionRepository.replaceForRole(
//         tenantId,
//         role,
//         unique,
//         transaction,
//       ),
//     );
//   }
// }

// export default new PermissionsService();

// import sequelize from "../db/models/sequelize";
// import rolePermissionRepository from "../repositories/rolePermission.repository";
// import {
//   PERMISSION_CATALOG,
//   ROLES,
//   BASE_PERMISSIONS,
//   EDITABLE_ROLES,
//   EditableRole,
//   allPermissionKeys,
// } from "../constants/permissions.catalog";
// import { BadRequestError, ForbiddenError } from "../utils/errors/app.error";

// class PermissionsService {
//   getCatalog() {
//     return {
//       roles: ROLES,
//       catalog: PERMISSION_CATALOG,
//       base: BASE_PERMISSIONS,
//     };
//   }

//   async getMatrix(tenantId: string) {
//     const rows = await rolePermissionRepository.findAllForTenant(tenantId);
//     const byRole = new Map<string, string[]>();
//     for (const row of rows) {
//       const list = byRole.get(row.role) ?? [];
//       list.push(row.permissionKey);
//       byRole.set(row.role, list);
//     }

//     const matrix: Record<string, string[]> = {
//       tenant_super_admin: Array.from(allPermissionKeys()),
//     };
//     for (const role of EDITABLE_ROLES) {
//       matrix[role] = byRole.has(role)
//         ? byRole.get(role)!
//         : BASE_PERMISSIONS[role];
//     }
//     return matrix;
//   }

//   // NEW - the self-service counterpart to getMatrix() above. Any
//   // authenticated staff member can call this for THEIR OWN role only -
//   // no way to read another role's grants through this path. This is
//   // what actually lets the frontend hide nav items/buttons a cashier
//   // or store manager doesn't have, since getMatrix() itself is (and
//   // stays) super-admin-only.
//   async getMyPermissions(tenantId: string, role: string) {
//     if (role === "tenant_super_admin") {
//       return { role, permissions: Array.from(allPermissionKeys()) };
//     }
//     if (!EDITABLE_ROLES.includes(role as EditableRole)) {
//       // platform_admin, customer, etc. - the app-permission concept
//       // doesn't apply to them at all.
//       return { role, permissions: [] };
//     }
//     const rows = await rolePermissionRepository.findForRole(tenantId, role);
//     const permissions =
//       rows.length > 0
//         ? rows.map((r) => r.permissionKey)
//         : BASE_PERMISSIONS[role as EditableRole];
//     return { role, permissions };
//   }

//   async updateMatrix(tenantId: string, role: string, permissions: string[]) {
//     if (role === "tenant_super_admin") {
//       throw new ForbiddenError("Super Admin permissions cannot be edited");
//     }
//     if (!EDITABLE_ROLES.includes(role as EditableRole)) {
//       throw new BadRequestError(`Unknown role "${role}"`);
//     }

//     const valid = allPermissionKeys();
//     const unknown = permissions.filter((p) => !valid.has(p));
//     if (unknown.length > 0) {
//       throw new BadRequestError(
//         `Unknown permission key(s): ${unknown.join(", ")}`,
//       );
//     }

//     const unique = Array.from(new Set(permissions));

//     return sequelize.transaction((transaction) =>
//       rolePermissionRepository.replaceForRole(
//         tenantId,
//         role,
//         unique,
//         transaction,
//       ),
//     );
//   }
// }

// export default new PermissionsService();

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
import { getAccessRoles, getRoleDefinition } from "../constants/roles.registry";

class PermissionsService {
  getCatalog() {
    return {
      roles: ROLES,
      catalog: PERMISSION_CATALOG,
      base: BASE_PERMISSIONS,
    };
  }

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

  // NEW - the self-service counterpart to getMatrix() above. Any
  // authenticated staff member can call this for THEIR OWN role only -
  // no way to read another role's grants through this path. This is
  // what actually lets the frontend hide nav items/buttons a cashier
  // or store manager doesn't have, since getMatrix() itself is (and
  // stays) super-admin-only.
  async getMyPermissions(tenantId: string, role: string) {
    if (role === "tenant_super_admin") {
      return { role, permissions: Array.from(allPermissionKeys()) };
    }
    // Phase 1B - a role that inherits an editable role (Controller inherits
    // location_admin) gets that role's permission set. Read-only roles get
    // none from here until per-permission read-only handling lands in 1C.
    let lookupRole: string | undefined = EDITABLE_ROLES.includes(
      role as EditableRole,
    )
      ? role
      : getAccessRoles(role).find((r) =>
          EDITABLE_ROLES.includes(r as EditableRole),
        );
    if (getRoleDefinition(role)?.readOnly) lookupRole = undefined;
    if (!lookupRole) {
      // platform_admin, customer, etc. - the app-permission concept
      // doesn't apply to them at all.
      return { role, permissions: [] };
    }
    const rows = await rolePermissionRepository.findForRole(
      tenantId,
      lookupRole,
    );
    const permissions =
      rows.length > 0
        ? rows.map((r) => r.permissionKey)
        : BASE_PERMISSIONS[lookupRole as EditableRole];
    return { role, permissions };
  }

  // NEW - true when this role may do `permissionKey`. Super Admin always can.
  async can(tenantId: string, role: string, permissionKey: string) {
    if (role === "tenant_super_admin") return true;
    const { permissions } = await this.getMyPermissions(tenantId, role);
    return permissions.includes(permissionKey);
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
