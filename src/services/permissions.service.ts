// // // // import sequelize from "../db/models/sequelize";
// // // // import rolePermissionRepository from "../repositories/rolePermission.repository";
// // // // import {
// // // //   PERMISSION_CATALOG,
// // // //   ROLES,
// // // //   BASE_PERMISSIONS,
// // // //   EDITABLE_ROLES,
// // // //   EditableRole,
// // // //   allPermissionKeys,
// // // // } from "../constants/permissions.catalog";
// // // // import { BadRequestError, ForbiddenError } from "../utils/errors/app.error";

// // // // class PermissionsService {
// // // //   getCatalog() {
// // // //     return {
// // // //       roles: ROLES,
// // // //       catalog: PERMISSION_CATALOG,
// // // //       base: BASE_PERMISSIONS,
// // // //     };
// // // //   }

// // // //   async getMatrix(tenantId: string) {
// // // //     const rows = await rolePermissionRepository.findAllForTenant(tenantId);
// // // //     const byRole = new Map<string, string[]>();
// // // //     for (const row of rows) {
// // // //       const list = byRole.get(row.role) ?? [];
// // // //       list.push(row.permissionKey);
// // // //       byRole.set(row.role, list);
// // // //     }

// // // //     const matrix: Record<string, string[]> = {
// // // //       tenant_super_admin: Array.from(allPermissionKeys()),
// // // //     };
// // // //     for (const role of EDITABLE_ROLES) {
// // // //       matrix[role] = byRole.has(role)
// // // //         ? byRole.get(role)!
// // // //         : BASE_PERMISSIONS[role];
// // // //     }
// // // //     return matrix;
// // // //   }

// // // //   // NEW - the self-service counterpart to getMatrix() above. Any
// // // //   // authenticated staff member can call this for THEIR OWN role only -
// // // //   // no way to read another role's grants through this path. This is
// // // //   // what actually lets the frontend hide nav items/buttons a cashier
// // // //   // or store manager doesn't have, since getMatrix() itself is (and
// // // //   // stays) super-admin-only.
// // // //   async getMyPermissions(tenantId: string, role: string) {
// // // //     if (role === "tenant_super_admin") {
// // // //       return { role, permissions: Array.from(allPermissionKeys()) };
// // // //     }
// // // //     if (!EDITABLE_ROLES.includes(role as EditableRole)) {
// // // //       // platform_admin, customer, etc. - the app-permission concept
// // // //       // doesn't apply to them at all.
// // // //       return { role, permissions: [] };
// // // //     }
// // // //     const rows = await rolePermissionRepository.findForRole(tenantId, role);
// // // //     const permissions =
// // // //       rows.length > 0
// // // //         ? rows.map((r) => r.permissionKey)
// // // //         : BASE_PERMISSIONS[role as EditableRole];
// // // //     return { role, permissions };
// // // //   }

// // // //   // NEW - true when this role may do `permissionKey`. Super Admin always can.
// // // //   async can(tenantId: string, role: string, permissionKey: string) {
// // // //     if (role === "tenant_super_admin") return true;
// // // //     const { permissions } = await this.getMyPermissions(tenantId, role);
// // // //     return permissions.includes(permissionKey);
// // // //   }

// // // //   async updateMatrix(tenantId: string, role: string, permissions: string[]) {
// // // //     if (role === "tenant_super_admin") {
// // // //       throw new ForbiddenError("Super Admin permissions cannot be edited");
// // // //     }
// // // //     if (!EDITABLE_ROLES.includes(role as EditableRole)) {
// // // //       throw new BadRequestError(`Unknown role "${role}"`);
// // // //     }

// // // //     const valid = allPermissionKeys();
// // // //     const unknown = permissions.filter((p) => !valid.has(p));
// // // //     if (unknown.length > 0) {
// // // //       throw new BadRequestError(
// // // //         `Unknown permission key(s): ${unknown.join(", ")}`,
// // // //       );
// // // //     }

// // // //     const unique = Array.from(new Set(permissions));

// // // //     return sequelize.transaction((transaction) =>
// // // //       rolePermissionRepository.replaceForRole(
// // // //         tenantId,
// // // //         role,
// // // //         unique,
// // // //         transaction,
// // // //       ),
// // // //     );
// // // //   }
// // // // }

// // // // export default new PermissionsService();

// // // // import sequelize from "../db/models/sequelize";
// // // // import rolePermissionRepository from "../repositories/rolePermission.repository";
// // // // import {
// // // //   PERMISSION_CATALOG,
// // // //   ROLES,
// // // //   BASE_PERMISSIONS,
// // // //   EDITABLE_ROLES,
// // // //   EditableRole,
// // // //   allPermissionKeys,
// // // // } from "../constants/permissions.catalog";
// // // // import { BadRequestError, ForbiddenError } from "../utils/errors/app.error";

// // // // class PermissionsService {
// // // //   getCatalog() {
// // // //     return {
// // // //       roles: ROLES,
// // // //       catalog: PERMISSION_CATALOG,
// // // //       base: BASE_PERMISSIONS,
// // // //     };
// // // //   }

// // // //   async getMatrix(tenantId: string) {
// // // //     const rows = await rolePermissionRepository.findAllForTenant(tenantId);
// // // //     const byRole = new Map<string, string[]>();
// // // //     for (const row of rows) {
// // // //       const list = byRole.get(row.role) ?? [];
// // // //       list.push(row.permissionKey);
// // // //       byRole.set(row.role, list);
// // // //     }

// // // //     const matrix: Record<string, string[]> = {
// // // //       tenant_super_admin: Array.from(allPermissionKeys()),
// // // //     };
// // // //     for (const role of EDITABLE_ROLES) {
// // // //       matrix[role] = byRole.has(role)
// // // //         ? byRole.get(role)!
// // // //         : BASE_PERMISSIONS[role];
// // // //     }
// // // //     return matrix;
// // // //   }

// // // //   // NEW - the self-service counterpart to getMatrix() above. Any
// // // //   // authenticated staff member can call this for THEIR OWN role only -
// // // //   // no way to read another role's grants through this path. This is
// // // //   // what actually lets the frontend hide nav items/buttons a cashier
// // // //   // or store manager doesn't have, since getMatrix() itself is (and
// // // //   // stays) super-admin-only.
// // // //   async getMyPermissions(tenantId: string, role: string) {
// // // //     if (role === "tenant_super_admin") {
// // // //       return { role, permissions: Array.from(allPermissionKeys()) };
// // // //     }
// // // //     if (!EDITABLE_ROLES.includes(role as EditableRole)) {
// // // //       // platform_admin, customer, etc. - the app-permission concept
// // // //       // doesn't apply to them at all.
// // // //       return { role, permissions: [] };
// // // //     }
// // // //     const rows = await rolePermissionRepository.findForRole(tenantId, role);
// // // //     const permissions =
// // // //       rows.length > 0
// // // //         ? rows.map((r) => r.permissionKey)
// // // //         : BASE_PERMISSIONS[role as EditableRole];
// // // //     return { role, permissions };
// // // //   }

// // // //   async updateMatrix(tenantId: string, role: string, permissions: string[]) {
// // // //     if (role === "tenant_super_admin") {
// // // //       throw new ForbiddenError("Super Admin permissions cannot be edited");
// // // //     }
// // // //     if (!EDITABLE_ROLES.includes(role as EditableRole)) {
// // // //       throw new BadRequestError(`Unknown role "${role}"`);
// // // //     }

// // // //     const valid = allPermissionKeys();
// // // //     const unknown = permissions.filter((p) => !valid.has(p));
// // // //     if (unknown.length > 0) {
// // // //       throw new BadRequestError(
// // // //         `Unknown permission key(s): ${unknown.join(", ")}`,
// // // //       );
// // // //     }

// // // //     const unique = Array.from(new Set(permissions));

// // // //     return sequelize.transaction((transaction) =>
// // // //       rolePermissionRepository.replaceForRole(
// // // //         tenantId,
// // // //         role,
// // // //         unique,
// // // //         transaction,
// // // //       ),
// // // //     );
// // // //   }
// // // // }

// // // // export default new PermissionsService();

// // // import sequelize from "../db/models/sequelize";
// // // import rolePermissionRepository from "../repositories/rolePermission.repository";
// // // import {
// // //   PERMISSION_CATALOG,
// // //   ROLES,
// // //   BASE_PERMISSIONS,
// // //   EDITABLE_ROLES,
// // //   EditableRole,
// // //   allPermissionKeys,
// // // } from "../constants/permissions.catalog";
// // // import { BadRequestError, ForbiddenError } from "../utils/errors/app.error";
// // // import { getAccessRoles, getRoleDefinition } from "../constants/roles.registry";

// // // class PermissionsService {
// // //   getCatalog() {
// // //     return {
// // //       roles: ROLES,
// // //       catalog: PERMISSION_CATALOG,
// // //       base: BASE_PERMISSIONS,
// // //     };
// // //   }

// // //   async getMatrix(tenantId: string) {
// // //     const rows = await rolePermissionRepository.findAllForTenant(tenantId);
// // //     const byRole = new Map<string, string[]>();
// // //     for (const row of rows) {
// // //       const list = byRole.get(row.role) ?? [];
// // //       list.push(row.permissionKey);
// // //       byRole.set(row.role, list);
// // //     }

// // //     const matrix: Record<string, string[]> = {
// // //       tenant_super_admin: Array.from(allPermissionKeys()),
// // //     };
// // //     for (const role of EDITABLE_ROLES) {
// // //       matrix[role] = byRole.has(role)
// // //         ? byRole.get(role)!
// // //         : BASE_PERMISSIONS[role];
// // //     }
// // //     return matrix;
// // //   }

// // //   // NEW - the self-service counterpart to getMatrix() above. Any
// // //   // authenticated staff member can call this for THEIR OWN role only -
// // //   // no way to read another role's grants through this path. This is
// // //   // what actually lets the frontend hide nav items/buttons a cashier
// // //   // or store manager doesn't have, since getMatrix() itself is (and
// // //   // stays) super-admin-only.
// // //   async getMyPermissions(tenantId: string, role: string) {
// // //     if (role === "tenant_super_admin") {
// // //       return { role, permissions: Array.from(allPermissionKeys()) };
// // //     }
// // //     // Phase 1B - a role that inherits an editable role (Controller inherits
// // //     // location_admin) gets that role's permission set. Read-only roles get
// // //     // none from here until per-permission read-only handling lands in 1C.
// // //     let lookupRole: string | undefined = EDITABLE_ROLES.includes(
// // //       role as EditableRole,
// // //     )
// // //       ? role
// // //       : getAccessRoles(role).find((r) =>
// // //           EDITABLE_ROLES.includes(r as EditableRole),
// // //         );
// // //     if (getRoleDefinition(role)?.readOnly) lookupRole = undefined;
// // //     if (!lookupRole) {
// // //       // platform_admin, customer, etc. - the app-permission concept
// // //       // doesn't apply to them at all.
// // //       return { role, permissions: [] };
// // //     }
// // //     const rows = await rolePermissionRepository.findForRole(
// // //       tenantId,
// // //       lookupRole,
// // //     );
// // //     const permissions =
// // //       rows.length > 0
// // //         ? rows.map((r) => r.permissionKey)
// // //         : BASE_PERMISSIONS[lookupRole as EditableRole];
// // //     return { role, permissions };
// // //   }

// // //   // NEW - true when this role may do `permissionKey`. Super Admin always can.
// // //   async can(tenantId: string, role: string, permissionKey: string) {
// // //     if (role === "tenant_super_admin") return true;
// // //     const { permissions } = await this.getMyPermissions(tenantId, role);
// // //     return permissions.includes(permissionKey);
// // //   }

// // //   async updateMatrix(tenantId: string, role: string, permissions: string[]) {
// // //     if (role === "tenant_super_admin") {
// // //       throw new ForbiddenError("Super Admin permissions cannot be edited");
// // //     }
// // //     if (!EDITABLE_ROLES.includes(role as EditableRole)) {
// // //       throw new BadRequestError(`Unknown role "${role}"`);
// // //     }

// // //     const valid = allPermissionKeys();
// // //     const unknown = permissions.filter((p) => !valid.has(p));
// // //     if (unknown.length > 0) {
// // //       throw new BadRequestError(
// // //         `Unknown permission key(s): ${unknown.join(", ")}`,
// // //       );
// // //     }

// // //     const unique = Array.from(new Set(permissions));

// // //     return sequelize.transaction((transaction) =>
// // //       rolePermissionRepository.replaceForRole(
// // //         tenantId,
// // //         role,
// // //         unique,
// // //         transaction,
// // //       ),
// // //     );
// // //   }
// // // }

// // // export default new PermissionsService();

// // // import sequelize from "../db/models/sequelize";
// // // import rolePermissionRepository from "../repositories/rolePermission.repository";
// // // import {
// // //   PERMISSION_CATALOG,
// // //   ROLES,
// // //   BASE_PERMISSIONS,
// // //   EDITABLE_ROLES,
// // //   EditableRole,
// // //   allPermissionKeys,
// // // } from "../constants/permissions.catalog";
// // // import { BadRequestError, ForbiddenError } from "../utils/errors/app.error";

// // // class PermissionsService {
// // //   getCatalog() {
// // //     return {
// // //       roles: ROLES,
// // //       catalog: PERMISSION_CATALOG,
// // //       base: BASE_PERMISSIONS,
// // //     };
// // //   }

// // //   async getMatrix(tenantId: string) {
// // //     const rows = await rolePermissionRepository.findAllForTenant(tenantId);
// // //     const byRole = new Map<string, string[]>();
// // //     for (const row of rows) {
// // //       const list = byRole.get(row.role) ?? [];
// // //       list.push(row.permissionKey);
// // //       byRole.set(row.role, list);
// // //     }

// // //     const matrix: Record<string, string[]> = {
// // //       tenant_super_admin: Array.from(allPermissionKeys()),
// // //     };
// // //     for (const role of EDITABLE_ROLES) {
// // //       matrix[role] = byRole.has(role)
// // //         ? byRole.get(role)!
// // //         : BASE_PERMISSIONS[role];
// // //     }
// // //     return matrix;
// // //   }

// // //   // NEW - the self-service counterpart to getMatrix() above. Any
// // //   // authenticated staff member can call this for THEIR OWN role only -
// // //   // no way to read another role's grants through this path. This is
// // //   // what actually lets the frontend hide nav items/buttons a cashier
// // //   // or store manager doesn't have, since getMatrix() itself is (and
// // //   // stays) super-admin-only.
// // //   async getMyPermissions(tenantId: string, role: string) {
// // //     if (role === "tenant_super_admin") {
// // //       return { role, permissions: Array.from(allPermissionKeys()) };
// // //     }
// // //     if (!EDITABLE_ROLES.includes(role as EditableRole)) {
// // //       // platform_admin, customer, etc. - the app-permission concept
// // //       // doesn't apply to them at all.
// // //       return { role, permissions: [] };
// // //     }
// // //     const rows = await rolePermissionRepository.findForRole(tenantId, role);
// // //     const permissions =
// // //       rows.length > 0
// // //         ? rows.map((r) => r.permissionKey)
// // //         : BASE_PERMISSIONS[role as EditableRole];
// // //     return { role, permissions };
// // //   }

// // //   async updateMatrix(tenantId: string, role: string, permissions: string[]) {
// // //     if (role === "tenant_super_admin") {
// // //       throw new ForbiddenError("Super Admin permissions cannot be edited");
// // //     }
// // //     if (!EDITABLE_ROLES.includes(role as EditableRole)) {
// // //       throw new BadRequestError(`Unknown role "${role}"`);
// // //     }

// // //     const valid = allPermissionKeys();
// // //     const unknown = permissions.filter((p) => !valid.has(p));
// // //     if (unknown.length > 0) {
// // //       throw new BadRequestError(
// // //         `Unknown permission key(s): ${unknown.join(", ")}`,
// // //       );
// // //     }

// // //     const unique = Array.from(new Set(permissions));

// // //     return sequelize.transaction((transaction) =>
// // //       rolePermissionRepository.replaceForRole(
// // //         tenantId,
// // //         role,
// // //         unique,
// // //         transaction,
// // //       ),
// // //     );
// // //   }
// // // }

// // // export default new PermissionsService();

// // import sequelize from "../db/models/sequelize";
// // import rolePermissionRepository from "../repositories/rolePermission.repository";
// // import {
// //   PERMISSION_CATALOG,
// //   ROLES,
// //   BASE_PERMISSIONS,
// //   EDITABLE_ROLES,
// //   EditableRole,
// //   allPermissionKeys,
// // } from "../constants/permissions.catalog";
// // import {
// //   BadRequestError,
// //   ForbiddenError,
// //   NotFoundError,
// // } from "../utils/errors/app.error";
// // import {
// //   canManageRole,
// //   getAccessRoles,
// //   getRoleDefinition,
// // } from "../constants/roles.registry";
// // import userPermissionRepository from "../repositories/userPermission.repository";
// // import { userRepository } from "../repositories/user.repository";
// // import Role from "../db/models/role";

// // // Who is acting - the same four facts the user screens already use.
// // export interface PermissionActor {
// //   tenantId: string;
// //   userId: string;
// //   role: string;
// //   locationIds: string[];
// // }

// // class PermissionsService {
// //   getCatalog() {
// //     return {
// //       roles: ROLES,
// //       catalog: PERMISSION_CATALOG,
// //       base: BASE_PERMISSIONS,
// //     };
// //   }

// //   async getMatrix(tenantId: string) {
// //     const rows = await rolePermissionRepository.findAllForTenant(tenantId);
// //     const byRole = new Map<string, string[]>();
// //     for (const row of rows) {
// //       const list = byRole.get(row.role) ?? [];
// //       list.push(row.permissionKey);
// //       byRole.set(row.role, list);
// //     }

// //     const matrix: Record<string, string[]> = {
// //       tenant_super_admin: Array.from(allPermissionKeys()),
// //     };
// //     for (const role of EDITABLE_ROLES) {
// //       matrix[role] = byRole.has(role)
// //         ? byRole.get(role)!
// //         : BASE_PERMISSIONS[role];
// //     }
// //     return matrix;
// //   }

// //   // What the ROLE gives, before any per-person override. A manager-like role
// //   // (Controller, Auditor) uses the Store Manager list; a read-only role keeps
// //   // only the "view" permissions of it.
// //   private async roleBasePermissions(
// //     tenantId: string,
// //     role: string,
// //   ): Promise<string[]> {
// //     if (role === "tenant_super_admin") return Array.from(allPermissionKeys());
// //     const lookupRole: string | undefined = EDITABLE_ROLES.includes(
// //       role as EditableRole,
// //     )
// //       ? role
// //       : getAccessRoles(role).find((r) =>
// //           EDITABLE_ROLES.includes(r as EditableRole),
// //         );
// //     if (!lookupRole) return [];
// //     const rows = await rolePermissionRepository.findForRole(
// //       tenantId,
// //       lookupRole,
// //     );
// //     const known = allPermissionKeys();
// //     const list =
// //       rows.length > 0
// //         ? rows.map((r) => r.permissionKey).filter((k) => known.has(k))
// //         : [...BASE_PERMISSIONS[lookupRole as EditableRole]];
// //     if (getRoleDefinition(role)?.readOnly) {
// //       return list.filter((k) => k.endsWith(".view"));
// //     }
// //     return list;
// //   }

// //   // Role permissions, then this person's own grants and denies on top.
// //   // userId is optional so older callers keep working unchanged.
// //   async getMyPermissions(tenantId: string, role: string, userId?: string) {
// //     if (role === "tenant_super_admin") {
// //       return { role, permissions: Array.from(allPermissionKeys()) };
// //     }
// //     const base = await this.roleBasePermissions(tenantId, role);
// //     if (!userId || getRoleDefinition(role)?.readOnly) {
// //       return { role, permissions: base };
// //     }
// //     const overrides = await userPermissionRepository.findForUser(
// //       tenantId,
// //       userId,
// //     );
// //     if (overrides.length === 0) return { role, permissions: base };
// //     const set = new Set(base);
// //     for (const o of overrides) {
// //       if (o.effect === "grant") set.add(o.permissionKey);
// //     }
// //     for (const o of overrides) {
// //       if (o.effect === "deny") set.delete(o.permissionKey);
// //     }
// //     return { role, permissions: Array.from(set) };
// //   }

// //   async can(
// //     tenantId: string,
// //     role: string,
// //     permissionKey: string,
// //     userId?: string,
// //   ) {
// //     if (role === "tenant_super_admin") return true;
// //     const { permissions } = await this.getMyPermissions(tenantId, role, userId);
// //     return permissions.includes(permissionKey);
// //   }

// //   // Only the Super Admin and a Controller may change permissions. A Store
// //   // Manager who needs something changed asks one of them.
// //   private assertCanAdminister(actorRole: string) {
// //     if (actorRole !== "tenant_super_admin" && actorRole !== "controller") {
// //       throw new ForbiddenError(
// //         "Only the Super Admin or a Controller can change permissions",
// //       );
// //     }
// //   }

// //   // "Main" permissions can only be given or taken away by the Super Admin.
// //   // A Cashier's access is fixed. A Controller may only TAKE AWAY from a Cashier
// //   // (or put back what the Cashier role has by default). Anything extra - money,
// //   // admin, anything the Cashier role does not already have - must come from the
// //   // Super Admin. A Store Manager has no such limit: Controller and Super Admin
// //   // can give a manager anything.
// //   private assertWithinFixedRole(
// //     actorRole: string,
// //     targetRole: string,
// //     addedKeys: string[],
// //   ) {
// //     if (actorRole === "tenant_super_admin") return;
// //     if (targetRole === "location_admin") return;
// //     const lookup = EDITABLE_ROLES.includes(targetRole as EditableRole)
// //       ? targetRole
// //       : getAccessRoles(targetRole).find((r) =>
// //           EDITABLE_ROLES.includes(r as EditableRole),
// //         );
// //     const ceiling = new Set<string>(
// //       lookup ? BASE_PERMISSIONS[lookup as EditableRole] : [],
// //     );
// //     const extra = addedKeys.filter((k) => !ceiling.has(k));
// //     if (extra.length > 0) {
// //       throw new ForbiddenError(
// //         `Only the Super Admin can give a ${
// //           getRoleDefinition(targetRole)?.label ?? targetRole
// //         } more than their role normally has: ${extra.join(", ")}`,
// //       );
// //     }
// //   }

// //   async updateMatrix(
// //     tenantId: string,
// //     role: string,
// //     permissions: string[],
// //     actorRole: string = "tenant_super_admin",
// //   ) {
// //     this.assertCanAdminister(actorRole);
// //     if (role === "tenant_super_admin") {
// //       throw new ForbiddenError("Super Admin permissions cannot be edited");
// //     }
// //     if (!EDITABLE_ROLES.includes(role as EditableRole)) {
// //       throw new BadRequestError(`Unknown role "${role}"`);
// //     }

// //     const valid = allPermissionKeys();
// //     const unknown = permissions.filter((p) => !valid.has(p));
// //     if (unknown.length > 0) {
// //       throw new BadRequestError(
// //         `Unknown permission key(s): ${unknown.join(", ")}`,
// //       );
// //     }

// //     const unique = Array.from(new Set(permissions));

// //     if (actorRole !== "tenant_super_admin") {
// //       const current = new Set(await this.roleBasePermissions(tenantId, role));
// //       const added = unique.filter((k) => !current.has(k));
// //       this.assertWithinFixedRole(actorRole, role, added);
// //     }

// //     return sequelize.transaction((transaction) =>
// //       rolePermissionRepository.replaceForRole(
// //         tenantId,
// //         role,
// //         unique,
// //         transaction,
// //       ),
// //     );
// //   }

// //   /* ───────────── Phase 1C - per-person grants and denies ───────────── */

// //   // The rules for touching ANOTHER person's permissions:
// //   //   - never your own;
// //   //   - only someone strictly below you in the role ranking;
// //   //   - unless you are the Owner, only people who work in one of your branches.
// //   private async loadManageableTarget(actor: PermissionActor, targetId: string) {
// //     if (actor.userId === targetId) {
// //       throw new ForbiddenError("You cannot change your own permissions");
// //     }
// //     const target: any = await userRepository.findByIdForTenant(
// //       actor.tenantId,
// //       targetId,
// //       { include: [{ model: Role }] },
// //     );
// //     if (!target) throw new NotFoundError("User not found");
// //     const targetRole: string = target.Role?.name;
// //     if (
// //       actor.role !== "tenant_super_admin" &&
// //       !canManageRole(actor.role, targetRole)
// //     ) {
// //       throw new ForbiddenError(
// //         "You can only manage the permissions of people below your own level",
// //       );
// //     }
// //     if (actor.role !== "tenant_super_admin") {
// //       const targetLocations = await userRepository.getLocationIds(targetId);
// //       if (!targetLocations.some((id) => actor.locationIds.includes(id))) {
// //         throw new ForbiddenError(
// //           "You can only manage users assigned to your own branches",
// //         );
// //       }
// //     }
// //     return { target, targetRole };
// //   }

// //   async getUserPermissions(actor: PermissionActor, targetId: string) {
// //     this.assertCanAdminister(actor.role);
// //     const { targetRole } = await this.loadManageableTarget(actor, targetId);
// //     const base = await this.roleBasePermissions(actor.tenantId, targetRole);
// //     const rows = await userPermissionRepository.findForUser(
// //       actor.tenantId,
// //       targetId,
// //     );
// //     const grants = rows
// //       .filter((r) => r.effect === "grant")
// //       .map((r) => r.permissionKey);
// //     const denies = rows
// //       .filter((r) => r.effect === "deny")
// //       .map((r) => r.permissionKey);
// //     const effective = await this.getMyPermissions(
// //       actor.tenantId,
// //       targetRole,
// //       targetId,
// //     );
// //     return {
// //       userId: targetId,
// //       role: targetRole,
// //       base,
// //       grants,
// //       denies,
// //       effective: effective.permissions,
// //     };
// //   }

// //   async setUserPermissions(
// //     actor: PermissionActor,
// //     targetId: string,
// //     input: { grants: string[]; denies: string[] },
// //   ) {
// //     this.assertCanAdminister(actor.role);
// //     const { targetRole } = await this.loadManageableTarget(actor, targetId);
// //     if (getRoleDefinition(targetRole)?.readOnly) {
// //       throw new BadRequestError(
// //         "A read-only account cannot be given extra permissions",
// //       );
// //     }

// //     const valid = allPermissionKeys();
// //     const grants = Array.from(new Set(input.grants));
// //     const denies = Array.from(new Set(input.denies));
// //     const unknown = [...grants, ...denies].filter((k) => !valid.has(k));
// //     if (unknown.length > 0) {
// //       throw new BadRequestError(
// //         `Unknown permission key(s): ${unknown.join(", ")}`,
// //       );
// //     }
// //     this.assertWithinFixedRole(actor.role, targetRole, grants);
// //     const both = grants.filter((k) => denies.includes(k));
// //     if (both.length > 0) {
// //       throw new BadRequestError(
// //         `A permission cannot be both granted and denied: ${both.join(", ")}`,
// //       );
// //     }

// //     // You can never hand out something you do not have yourself.
// //     await sequelize.transaction((transaction) =>
// //       userPermissionRepository.replaceForUser(
// //         actor.tenantId,
// //         targetId,
// //         grants,
// //         denies,
// //         actor.userId,
// //         transaction,
// //       ),
// //     );
// //     return this.getUserPermissions(actor, targetId);
// //   }
// // }

// // export default new PermissionsService();

// // import sequelize from "../db/models/sequelize";
// // import rolePermissionRepository from "../repositories/rolePermission.repository";
// // import {
// //   PERMISSION_CATALOG,
// //   ROLES,
// //   BASE_PERMISSIONS,
// //   EDITABLE_ROLES,
// //   EditableRole,
// //   allPermissionKeys,
// // } from "../constants/permissions.catalog";
// // import { BadRequestError, ForbiddenError } from "../utils/errors/app.error";

// // class PermissionsService {
// //   getCatalog() {
// //     return {
// //       roles: ROLES,
// //       catalog: PERMISSION_CATALOG,
// //       base: BASE_PERMISSIONS,
// //     };
// //   }

// //   async getMatrix(tenantId: string) {
// //     const rows = await rolePermissionRepository.findAllForTenant(tenantId);
// //     const byRole = new Map<string, string[]>();
// //     for (const row of rows) {
// //       const list = byRole.get(row.role) ?? [];
// //       list.push(row.permissionKey);
// //       byRole.set(row.role, list);
// //     }

// //     const matrix: Record<string, string[]> = {
// //       tenant_super_admin: Array.from(allPermissionKeys()),
// //     };
// //     for (const role of EDITABLE_ROLES) {
// //       matrix[role] = byRole.has(role)
// //         ? byRole.get(role)!
// //         : BASE_PERMISSIONS[role];
// //     }
// //     return matrix;
// //   }

// //   // NEW - the self-service counterpart to getMatrix() above. Any
// //   // authenticated staff member can call this for THEIR OWN role only -
// //   // no way to read another role's grants through this path. This is
// //   // what actually lets the frontend hide nav items/buttons a cashier
// //   // or store manager doesn't have, since getMatrix() itself is (and
// //   // stays) super-admin-only.
// //   async getMyPermissions(tenantId: string, role: string) {
// //     if (role === "tenant_super_admin") {
// //       return { role, permissions: Array.from(allPermissionKeys()) };
// //     }
// //     if (!EDITABLE_ROLES.includes(role as EditableRole)) {
// //       // platform_admin, customer, etc. - the app-permission concept
// //       // doesn't apply to them at all.
// //       return { role, permissions: [] };
// //     }
// //     const rows = await rolePermissionRepository.findForRole(tenantId, role);
// //     const permissions =
// //       rows.length > 0
// //         ? rows.map((r) => r.permissionKey)
// //         : BASE_PERMISSIONS[role as EditableRole];
// //     return { role, permissions };
// //   }

// //   async updateMatrix(tenantId: string, role: string, permissions: string[]) {
// //     if (role === "tenant_super_admin") {
// //       throw new ForbiddenError("Super Admin permissions cannot be edited");
// //     }
// //     if (!EDITABLE_ROLES.includes(role as EditableRole)) {
// //       throw new BadRequestError(`Unknown role "${role}"`);
// //     }

// //     const valid = allPermissionKeys();
// //     const unknown = permissions.filter((p) => !valid.has(p));
// //     if (unknown.length > 0) {
// //       throw new BadRequestError(
// //         `Unknown permission key(s): ${unknown.join(", ")}`,
// //       );
// //     }

// //     const unique = Array.from(new Set(permissions));

// //     return sequelize.transaction((transaction) =>
// //       rolePermissionRepository.replaceForRole(
// //         tenantId,
// //         role,
// //         unique,
// //         transaction,
// //       ),
// //     );
// //   }
// // }

// // export default new PermissionsService();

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
// import {
//   BadRequestError,
//   ForbiddenError,
//   NotFoundError,
// } from "../utils/errors/app.error";
// import {
//   canManageRole,
//   getAccessRoles,
//   getRoleDefinition,
// } from "../constants/roles.registry";
// import userPermissionRepository from "../repositories/userPermission.repository";
// import { userRepository } from "../repositories/user.repository";
// import Role from "../db/models/role";
// import auditLogService from "./auditLog.service";

// // Who is acting - the same four facts the user screens already use.
// export interface PermissionActor {
//   tenantId: string;
//   userId: string;
//   role: string;
//   locationIds: string[];
// }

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

//   // What the ROLE gives, before any per-person override. A manager-like role
//   // (Controller, Auditor) uses the Store Manager list; a read-only role keeps
//   // only the "view" permissions of it.
//   private async roleBasePermissions(
//     tenantId: string,
//     role: string,
//   ): Promise<string[]> {
//     if (role === "tenant_super_admin") return Array.from(allPermissionKeys());
//     const lookupRole: string | undefined = EDITABLE_ROLES.includes(
//       role as EditableRole,
//     )
//       ? role
//       : getAccessRoles(role).find((r) =>
//           EDITABLE_ROLES.includes(r as EditableRole),
//         );
//     if (!lookupRole) return [];
//     const rows = await rolePermissionRepository.findForRole(
//       tenantId,
//       lookupRole,
//     );
//     const known = allPermissionKeys();
//     const list =
//       rows.length > 0
//         ? rows.map((r) => r.permissionKey).filter((k) => known.has(k))
//         : [...BASE_PERMISSIONS[lookupRole as EditableRole]];
//     if (getRoleDefinition(role)?.readOnly) {
//       return list.filter((k) => k.endsWith(".view"));
//     }
//     return list;
//   }

//   // Role permissions, then this person's own grants and denies on top.
//   // userId is optional so older callers keep working unchanged.
//   async getMyPermissions(tenantId: string, role: string, userId?: string) {
//     if (role === "tenant_super_admin") {
//       return { role, permissions: Array.from(allPermissionKeys()) };
//     }
//     const base = await this.roleBasePermissions(tenantId, role);
//     if (!userId || getRoleDefinition(role)?.readOnly) {
//       return { role, permissions: base };
//     }
//     const overrides = await userPermissionRepository.findForUser(
//       tenantId,
//       userId,
//     );
//     if (overrides.length === 0) return { role, permissions: base };
//     const set = new Set(base);
//     for (const o of overrides) {
//       if (o.effect === "grant") set.add(o.permissionKey);
//     }
//     for (const o of overrides) {
//       if (o.effect === "deny") set.delete(o.permissionKey);
//     }
//     return { role, permissions: Array.from(set) };
//   }

//   async can(
//     tenantId: string,
//     role: string,
//     permissionKey: string,
//     userId?: string,
//   ) {
//     if (role === "tenant_super_admin") return true;
//     const { permissions } = await this.getMyPermissions(tenantId, role, userId);
//     return permissions.includes(permissionKey);
//   }

//   // Only the Super Admin and a Controller may change permissions. A Store
//   // Manager who needs something changed asks one of them.
//   private assertCanAdminister(actorRole: string) {
//     if (actorRole !== "tenant_super_admin" && actorRole !== "controller") {
//       throw new ForbiddenError(
//         "Only the Super Admin or a Controller can change permissions",
//       );
//     }
//   }

//   // "Main" permissions can only be given or taken away by the Super Admin.
//   // A Cashier's access is fixed. A Controller may only TAKE AWAY from a Cashier
//   // (or put back what the Cashier role has by default). Anything extra - money,
//   // admin, anything the Cashier role does not already have - must come from the
//   // Super Admin. A Store Manager has no such limit: Controller and Super Admin
//   // can give a manager anything.
//   private assertWithinFixedRole(
//     actorRole: string,
//     targetRole: string,
//     addedKeys: string[],
//   ) {
//     if (actorRole === "tenant_super_admin") return;
//     if (targetRole === "location_admin") return;
//     const lookup = EDITABLE_ROLES.includes(targetRole as EditableRole)
//       ? targetRole
//       : getAccessRoles(targetRole).find((r) =>
//           EDITABLE_ROLES.includes(r as EditableRole),
//         );
//     const ceiling = new Set<string>(
//       lookup ? BASE_PERMISSIONS[lookup as EditableRole] : [],
//     );
//     const extra = addedKeys.filter((k) => !ceiling.has(k));
//     if (extra.length > 0) {
//       throw new ForbiddenError(
//         `Only the Super Admin can give a ${
//           getRoleDefinition(targetRole)?.label ?? targetRole
//         } more than their role normally has: ${extra.join(", ")}`,
//       );
//     }
//   }

//   async updateMatrix(
//     tenantId: string,
//     role: string,
//     permissions: string[],
//     actorRole: string = "tenant_super_admin",
//     actorId: string | null = null,
//   ) {
//     this.assertCanAdminister(actorRole);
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

//     if (actorRole !== "tenant_super_admin") {
//       const current = new Set(await this.roleBasePermissions(tenantId, role));
//       const added = unique.filter((k) => !current.has(k));
//       this.assertWithinFixedRole(actorRole, role, added);
//     }

//     const before = await this.roleBasePermissions(tenantId, role);
//     const result = await sequelize.transaction((transaction) =>
//       rolePermissionRepository.replaceForRole(
//         tenantId,
//         role,
//         unique,
//         transaction,
//       ),
//     );

//     const beforeSet = new Set(before);
//     const afterSet = new Set(unique);
//     const added = unique.filter((k) => !beforeSet.has(k));
//     const removed = before.filter((k) => !afterSet.has(k));
//     if (added.length > 0 || removed.length > 0) {
//       await auditLogService.log({
//         tenantId,
//         actorId,
//         actorRole,
//         action: "permission_change",
//         entityType: "role_permissions",
//         entityId: role,
//         summary: `Changed ${
//           getRoleDefinition(role)?.label ?? role
//         } permissions: ${added.length} added, ${removed.length} removed`,
//         meta: { role, added, removed },
//       });
//     }
//     return result;
//   }

//   /* ───────────── Phase 1C - per-person grants and denies ───────────── */

//   // The rules for touching ANOTHER person's permissions:
//   //   - never your own;
//   //   - only someone strictly below you in the role ranking;
//   //   - unless you are the Owner, only people who work in one of your branches.
//   private async loadManageableTarget(actor: PermissionActor, targetId: string) {
//     if (actor.userId === targetId) {
//       throw new ForbiddenError("You cannot change your own permissions");
//     }
//     const target: any = await userRepository.findByIdForTenant(
//       actor.tenantId,
//       targetId,
//       { include: [{ model: Role }] },
//     );
//     if (!target) throw new NotFoundError("User not found");
//     const targetRole: string = target.Role?.name;
//     if (
//       actor.role !== "tenant_super_admin" &&
//       !canManageRole(actor.role, targetRole)
//     ) {
//       throw new ForbiddenError(
//         "You can only manage the permissions of people below your own level",
//       );
//     }
//     if (actor.role !== "tenant_super_admin") {
//       const targetLocations = await userRepository.getLocationIds(targetId);
//       if (!targetLocations.some((id) => actor.locationIds.includes(id))) {
//         throw new ForbiddenError(
//           "You can only manage users assigned to your own branches",
//         );
//       }
//     }
//     return { target, targetRole };
//   }

//   async getUserPermissions(actor: PermissionActor, targetId: string) {
//     this.assertCanAdminister(actor.role);
//     const { targetRole } = await this.loadManageableTarget(actor, targetId);
//     const base = await this.roleBasePermissions(actor.tenantId, targetRole);
//     const rows = await userPermissionRepository.findForUser(
//       actor.tenantId,
//       targetId,
//     );
//     const grants = rows
//       .filter((r) => r.effect === "grant")
//       .map((r) => r.permissionKey);
//     const denies = rows
//       .filter((r) => r.effect === "deny")
//       .map((r) => r.permissionKey);
//     const effective = await this.getMyPermissions(
//       actor.tenantId,
//       targetRole,
//       targetId,
//     );
//     return {
//       userId: targetId,
//       role: targetRole,
//       base,
//       grants,
//       denies,
//       effective: effective.permissions,
//     };
//   }

//   async setUserPermissions(
//     actor: PermissionActor,
//     targetId: string,
//     input: { grants: string[]; denies: string[] },
//   ) {
//     this.assertCanAdminister(actor.role);
//     const { target, targetRole } = await this.loadManageableTarget(
//       actor,
//       targetId,
//     );
//     if (getRoleDefinition(targetRole)?.readOnly) {
//       throw new BadRequestError(
//         "A read-only account cannot be given extra permissions",
//       );
//     }

//     const valid = allPermissionKeys();
//     const grants = Array.from(new Set(input.grants));
//     const denies = Array.from(new Set(input.denies));
//     const unknown = [...grants, ...denies].filter((k) => !valid.has(k));
//     if (unknown.length > 0) {
//       throw new BadRequestError(
//         `Unknown permission key(s): ${unknown.join(", ")}`,
//       );
//     }
//     this.assertWithinFixedRole(actor.role, targetRole, grants);
//     const both = grants.filter((k) => denies.includes(k));
//     if (both.length > 0) {
//       throw new BadRequestError(
//         `A permission cannot be both granted and denied: ${both.join(", ")}`,
//       );
//     }

//     const previous = await userPermissionRepository.findForUser(
//       actor.tenantId,
//       targetId,
//     );
//     const prevGrants = previous
//       .filter((r) => r.effect === "grant")
//       .map((r) => r.permissionKey);
//     const prevDenies = previous
//       .filter((r) => r.effect === "deny")
//       .map((r) => r.permissionKey);

//     // You can never hand out something you do not have yourself.
//     await sequelize.transaction((transaction) =>
//       userPermissionRepository.replaceForUser(
//         actor.tenantId,
//         targetId,
//         grants,
//         denies,
//         actor.userId,
//         transaction,
//       ),
//     );

//     const changed =
//       prevGrants.length !== grants.length ||
//       prevDenies.length !== denies.length ||
//       grants.some((k) => !prevGrants.includes(k)) ||
//       denies.some((k) => !prevDenies.includes(k));
//     if (changed) {
//       await auditLogService.log({
//         tenantId: actor.tenantId,
//         actorId: actor.userId,
//         actorRole: actor.role,
//         action: "permission_change",
//         entityType: "user_permissions",
//         entityId: targetId,
//         summary: `Changed personal permissions of ${
//           (target as any)?.name ?? "a user"
//         } (${grants.length} extra, ${denies.length} removed)`,
//         meta: {
//           targetId,
//           targetName: (target as any)?.name ?? null,
//           targetRole,
//           grants,
//           denies,
//           previousGrants: prevGrants,
//           previousDenies: prevDenies,
//         },
//       });
//     }
//     return this.getUserPermissions(actor, targetId);
//   }
// }

// export default new PermissionsService();

// // // import sequelize from "../db/models/sequelize";
// // // import rolePermissionRepository from "../repositories/rolePermission.repository";
// // // import {
// // //   PERMISSION_CATALOG,
// // //   ROLES,
// // //   BASE_PERMISSIONS,
// // //   EDITABLE_ROLES,
// // //   EditableRole,
// // //   allPermissionKeys,
// // // } from "../constants/permissions.catalog";
// // // import { BadRequestError, ForbiddenError } from "../utils/errors/app.error";

// // // class PermissionsService {
// // //   getCatalog() {
// // //     return {
// // //       roles: ROLES,
// // //       catalog: PERMISSION_CATALOG,
// // //       base: BASE_PERMISSIONS,
// // //     };
// // //   }

// // //   async getMatrix(tenantId: string) {
// // //     const rows = await rolePermissionRepository.findAllForTenant(tenantId);
// // //     const byRole = new Map<string, string[]>();
// // //     for (const row of rows) {
// // //       const list = byRole.get(row.role) ?? [];
// // //       list.push(row.permissionKey);
// // //       byRole.set(row.role, list);
// // //     }

// // //     const matrix: Record<string, string[]> = {
// // //       tenant_super_admin: Array.from(allPermissionKeys()),
// // //     };
// // //     for (const role of EDITABLE_ROLES) {
// // //       matrix[role] = byRole.has(role)
// // //         ? byRole.get(role)!
// // //         : BASE_PERMISSIONS[role];
// // //     }
// // //     return matrix;
// // //   }

// // //   // NEW - the self-service counterpart to getMatrix() above. Any
// // //   // authenticated staff member can call this for THEIR OWN role only -
// // //   // no way to read another role's grants through this path. This is
// // //   // what actually lets the frontend hide nav items/buttons a cashier
// // //   // or store manager doesn't have, since getMatrix() itself is (and
// // //   // stays) super-admin-only.
// // //   async getMyPermissions(tenantId: string, role: string) {
// // //     if (role === "tenant_super_admin") {
// // //       return { role, permissions: Array.from(allPermissionKeys()) };
// // //     }
// // //     if (!EDITABLE_ROLES.includes(role as EditableRole)) {
// // //       // platform_admin, customer, etc. - the app-permission concept
// // //       // doesn't apply to them at all.
// // //       return { role, permissions: [] };
// // //     }
// // //     const rows = await rolePermissionRepository.findForRole(tenantId, role);
// // //     const permissions =
// // //       rows.length > 0
// // //         ? rows.map((r) => r.permissionKey)
// // //         : BASE_PERMISSIONS[role as EditableRole];
// // //     return { role, permissions };
// // //   }

// // //   // NEW - true when this role may do `permissionKey`. Super Admin always can.
// // //   async can(tenantId: string, role: string, permissionKey: string) {
// // //     if (role === "tenant_super_admin") return true;
// // //     const { permissions } = await this.getMyPermissions(tenantId, role);
// // //     return permissions.includes(permissionKey);
// // //   }

// // //   async updateMatrix(tenantId: string, role: string, permissions: string[]) {
// // //     if (role === "tenant_super_admin") {
// // //       throw new ForbiddenError("Super Admin permissions cannot be edited");
// // //     }
// // //     if (!EDITABLE_ROLES.includes(role as EditableRole)) {
// // //       throw new BadRequestError(`Unknown role "${role}"`);
// // //     }

// // //     const valid = allPermissionKeys();
// // //     const unknown = permissions.filter((p) => !valid.has(p));
// // //     if (unknown.length > 0) {
// // //       throw new BadRequestError(
// // //         `Unknown permission key(s): ${unknown.join(", ")}`,
// // //       );
// // //     }

// // //     const unique = Array.from(new Set(permissions));

// // //     return sequelize.transaction((transaction) =>
// // //       rolePermissionRepository.replaceForRole(
// // //         tenantId,
// // //         role,
// // //         unique,
// // //         transaction,
// // //       ),
// // //     );
// // //   }
// // // }

// // // export default new PermissionsService();

// // // import sequelize from "../db/models/sequelize";
// // // import rolePermissionRepository from "../repositories/rolePermission.repository";
// // // import {
// // //   PERMISSION_CATALOG,
// // //   ROLES,
// // //   BASE_PERMISSIONS,
// // //   EDITABLE_ROLES,
// // //   EditableRole,
// // //   allPermissionKeys,
// // // } from "../constants/permissions.catalog";
// // // import { BadRequestError, ForbiddenError } from "../utils/errors/app.error";

// // // class PermissionsService {
// // //   getCatalog() {
// // //     return {
// // //       roles: ROLES,
// // //       catalog: PERMISSION_CATALOG,
// // //       base: BASE_PERMISSIONS,
// // //     };
// // //   }

// // //   async getMatrix(tenantId: string) {
// // //     const rows = await rolePermissionRepository.findAllForTenant(tenantId);
// // //     const byRole = new Map<string, string[]>();
// // //     for (const row of rows) {
// // //       const list = byRole.get(row.role) ?? [];
// // //       list.push(row.permissionKey);
// // //       byRole.set(row.role, list);
// // //     }

// // //     const matrix: Record<string, string[]> = {
// // //       tenant_super_admin: Array.from(allPermissionKeys()),
// // //     };
// // //     for (const role of EDITABLE_ROLES) {
// // //       matrix[role] = byRole.has(role)
// // //         ? byRole.get(role)!
// // //         : BASE_PERMISSIONS[role];
// // //     }
// // //     return matrix;
// // //   }

// // //   // NEW - the self-service counterpart to getMatrix() above. Any
// // //   // authenticated staff member can call this for THEIR OWN role only -
// // //   // no way to read another role's grants through this path. This is
// // //   // what actually lets the frontend hide nav items/buttons a cashier
// // //   // or store manager doesn't have, since getMatrix() itself is (and
// // //   // stays) super-admin-only.
// // //   async getMyPermissions(tenantId: string, role: string) {
// // //     if (role === "tenant_super_admin") {
// // //       return { role, permissions: Array.from(allPermissionKeys()) };
// // //     }
// // //     if (!EDITABLE_ROLES.includes(role as EditableRole)) {
// // //       // platform_admin, customer, etc. - the app-permission concept
// // //       // doesn't apply to them at all.
// // //       return { role, permissions: [] };
// // //     }
// // //     const rows = await rolePermissionRepository.findForRole(tenantId, role);
// // //     const permissions =
// // //       rows.length > 0
// // //         ? rows.map((r) => r.permissionKey)
// // //         : BASE_PERMISSIONS[role as EditableRole];
// // //     return { role, permissions };
// // //   }

// // //   async updateMatrix(tenantId: string, role: string, permissions: string[]) {
// // //     if (role === "tenant_super_admin") {
// // //       throw new ForbiddenError("Super Admin permissions cannot be edited");
// // //     }
// // //     if (!EDITABLE_ROLES.includes(role as EditableRole)) {
// // //       throw new BadRequestError(`Unknown role "${role}"`);
// // //     }

// // //     const valid = allPermissionKeys();
// // //     const unknown = permissions.filter((p) => !valid.has(p));
// // //     if (unknown.length > 0) {
// // //       throw new BadRequestError(
// // //         `Unknown permission key(s): ${unknown.join(", ")}`,
// // //       );
// // //     }

// // //     const unique = Array.from(new Set(permissions));

// // //     return sequelize.transaction((transaction) =>
// // //       rolePermissionRepository.replaceForRole(
// // //         tenantId,
// // //         role,
// // //         unique,
// // //         transaction,
// // //       ),
// // //     );
// // //   }
// // // }

// // // export default new PermissionsService();

// // import sequelize from "../db/models/sequelize";
// // import rolePermissionRepository from "../repositories/rolePermission.repository";
// // import {
// //   PERMISSION_CATALOG,
// //   ROLES,
// //   BASE_PERMISSIONS,
// //   EDITABLE_ROLES,
// //   EditableRole,
// //   allPermissionKeys,
// // } from "../constants/permissions.catalog";
// // import { BadRequestError, ForbiddenError } from "../utils/errors/app.error";
// // import { getAccessRoles, getRoleDefinition } from "../constants/roles.registry";

// // class PermissionsService {
// //   getCatalog() {
// //     return {
// //       roles: ROLES,
// //       catalog: PERMISSION_CATALOG,
// //       base: BASE_PERMISSIONS,
// //     };
// //   }

// //   async getMatrix(tenantId: string) {
// //     const rows = await rolePermissionRepository.findAllForTenant(tenantId);
// //     const byRole = new Map<string, string[]>();
// //     for (const row of rows) {
// //       const list = byRole.get(row.role) ?? [];
// //       list.push(row.permissionKey);
// //       byRole.set(row.role, list);
// //     }

// //     const matrix: Record<string, string[]> = {
// //       tenant_super_admin: Array.from(allPermissionKeys()),
// //     };
// //     for (const role of EDITABLE_ROLES) {
// //       matrix[role] = byRole.has(role)
// //         ? byRole.get(role)!
// //         : BASE_PERMISSIONS[role];
// //     }
// //     return matrix;
// //   }

// //   // NEW - the self-service counterpart to getMatrix() above. Any
// //   // authenticated staff member can call this for THEIR OWN role only -
// //   // no way to read another role's grants through this path. This is
// //   // what actually lets the frontend hide nav items/buttons a cashier
// //   // or store manager doesn't have, since getMatrix() itself is (and
// //   // stays) super-admin-only.
// //   async getMyPermissions(tenantId: string, role: string) {
// //     if (role === "tenant_super_admin") {
// //       return { role, permissions: Array.from(allPermissionKeys()) };
// //     }
// //     // Phase 1B - a role that inherits an editable role (Controller inherits
// //     // location_admin) gets that role's permission set. Read-only roles get
// //     // none from here until per-permission read-only handling lands in 1C.
// //     let lookupRole: string | undefined = EDITABLE_ROLES.includes(
// //       role as EditableRole,
// //     )
// //       ? role
// //       : getAccessRoles(role).find((r) =>
// //           EDITABLE_ROLES.includes(r as EditableRole),
// //         );
// //     if (getRoleDefinition(role)?.readOnly) lookupRole = undefined;
// //     if (!lookupRole) {
// //       // platform_admin, customer, etc. - the app-permission concept
// //       // doesn't apply to them at all.
// //       return { role, permissions: [] };
// //     }
// //     const rows = await rolePermissionRepository.findForRole(
// //       tenantId,
// //       lookupRole,
// //     );
// //     const permissions =
// //       rows.length > 0
// //         ? rows.map((r) => r.permissionKey)
// //         : BASE_PERMISSIONS[lookupRole as EditableRole];
// //     return { role, permissions };
// //   }

// //   // NEW - true when this role may do `permissionKey`. Super Admin always can.
// //   async can(tenantId: string, role: string, permissionKey: string) {
// //     if (role === "tenant_super_admin") return true;
// //     const { permissions } = await this.getMyPermissions(tenantId, role);
// //     return permissions.includes(permissionKey);
// //   }

// //   async updateMatrix(tenantId: string, role: string, permissions: string[]) {
// //     if (role === "tenant_super_admin") {
// //       throw new ForbiddenError("Super Admin permissions cannot be edited");
// //     }
// //     if (!EDITABLE_ROLES.includes(role as EditableRole)) {
// //       throw new BadRequestError(`Unknown role "${role}"`);
// //     }

// //     const valid = allPermissionKeys();
// //     const unknown = permissions.filter((p) => !valid.has(p));
// //     if (unknown.length > 0) {
// //       throw new BadRequestError(
// //         `Unknown permission key(s): ${unknown.join(", ")}`,
// //       );
// //     }

// //     const unique = Array.from(new Set(permissions));

// //     return sequelize.transaction((transaction) =>
// //       rolePermissionRepository.replaceForRole(
// //         tenantId,
// //         role,
// //         unique,
// //         transaction,
// //       ),
// //     );
// //   }
// // }

// // export default new PermissionsService();

// // import sequelize from "../db/models/sequelize";
// // import rolePermissionRepository from "../repositories/rolePermission.repository";
// // import {
// //   PERMISSION_CATALOG,
// //   ROLES,
// //   BASE_PERMISSIONS,
// //   EDITABLE_ROLES,
// //   EditableRole,
// //   allPermissionKeys,
// // } from "../constants/permissions.catalog";
// // import { BadRequestError, ForbiddenError } from "../utils/errors/app.error";

// // class PermissionsService {
// //   getCatalog() {
// //     return {
// //       roles: ROLES,
// //       catalog: PERMISSION_CATALOG,
// //       base: BASE_PERMISSIONS,
// //     };
// //   }

// //   async getMatrix(tenantId: string) {
// //     const rows = await rolePermissionRepository.findAllForTenant(tenantId);
// //     const byRole = new Map<string, string[]>();
// //     for (const row of rows) {
// //       const list = byRole.get(row.role) ?? [];
// //       list.push(row.permissionKey);
// //       byRole.set(row.role, list);
// //     }

// //     const matrix: Record<string, string[]> = {
// //       tenant_super_admin: Array.from(allPermissionKeys()),
// //     };
// //     for (const role of EDITABLE_ROLES) {
// //       matrix[role] = byRole.has(role)
// //         ? byRole.get(role)!
// //         : BASE_PERMISSIONS[role];
// //     }
// //     return matrix;
// //   }

// //   // NEW - the self-service counterpart to getMatrix() above. Any
// //   // authenticated staff member can call this for THEIR OWN role only -
// //   // no way to read another role's grants through this path. This is
// //   // what actually lets the frontend hide nav items/buttons a cashier
// //   // or store manager doesn't have, since getMatrix() itself is (and
// //   // stays) super-admin-only.
// //   async getMyPermissions(tenantId: string, role: string) {
// //     if (role === "tenant_super_admin") {
// //       return { role, permissions: Array.from(allPermissionKeys()) };
// //     }
// //     if (!EDITABLE_ROLES.includes(role as EditableRole)) {
// //       // platform_admin, customer, etc. - the app-permission concept
// //       // doesn't apply to them at all.
// //       return { role, permissions: [] };
// //     }
// //     const rows = await rolePermissionRepository.findForRole(tenantId, role);
// //     const permissions =
// //       rows.length > 0
// //         ? rows.map((r) => r.permissionKey)
// //         : BASE_PERMISSIONS[role as EditableRole];
// //     return { role, permissions };
// //   }

// //   async updateMatrix(tenantId: string, role: string, permissions: string[]) {
// //     if (role === "tenant_super_admin") {
// //       throw new ForbiddenError("Super Admin permissions cannot be edited");
// //     }
// //     if (!EDITABLE_ROLES.includes(role as EditableRole)) {
// //       throw new BadRequestError(`Unknown role "${role}"`);
// //     }

// //     const valid = allPermissionKeys();
// //     const unknown = permissions.filter((p) => !valid.has(p));
// //     if (unknown.length > 0) {
// //       throw new BadRequestError(
// //         `Unknown permission key(s): ${unknown.join(", ")}`,
// //       );
// //     }

// //     const unique = Array.from(new Set(permissions));

// //     return sequelize.transaction((transaction) =>
// //       rolePermissionRepository.replaceForRole(
// //         tenantId,
// //         role,
// //         unique,
// //         transaction,
// //       ),
// //     );
// //   }
// // }

// // export default new PermissionsService();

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
// import {
//   BadRequestError,
//   ForbiddenError,
//   NotFoundError,
// } from "../utils/errors/app.error";
// import {
//   canManageRole,
//   getAccessRoles,
//   getRoleDefinition,
// } from "../constants/roles.registry";
// import userPermissionRepository from "../repositories/userPermission.repository";
// import { userRepository } from "../repositories/user.repository";
// import Role from "../db/models/role";

// // Who is acting - the same four facts the user screens already use.
// export interface PermissionActor {
//   tenantId: string;
//   userId: string;
//   role: string;
//   locationIds: string[];
// }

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

//   // What the ROLE gives, before any per-person override. A manager-like role
//   // (Controller, Auditor) uses the Store Manager list; a read-only role keeps
//   // only the "view" permissions of it.
//   private async roleBasePermissions(
//     tenantId: string,
//     role: string,
//   ): Promise<string[]> {
//     if (role === "tenant_super_admin") return Array.from(allPermissionKeys());
//     const lookupRole: string | undefined = EDITABLE_ROLES.includes(
//       role as EditableRole,
//     )
//       ? role
//       : getAccessRoles(role).find((r) =>
//           EDITABLE_ROLES.includes(r as EditableRole),
//         );
//     if (!lookupRole) return [];
//     const rows = await rolePermissionRepository.findForRole(
//       tenantId,
//       lookupRole,
//     );
//     const known = allPermissionKeys();
//     const list =
//       rows.length > 0
//         ? rows.map((r) => r.permissionKey).filter((k) => known.has(k))
//         : [...BASE_PERMISSIONS[lookupRole as EditableRole]];
//     if (getRoleDefinition(role)?.readOnly) {
//       return list.filter((k) => k.endsWith(".view"));
//     }
//     return list;
//   }

//   // Role permissions, then this person's own grants and denies on top.
//   // userId is optional so older callers keep working unchanged.
//   async getMyPermissions(tenantId: string, role: string, userId?: string) {
//     if (role === "tenant_super_admin") {
//       return { role, permissions: Array.from(allPermissionKeys()) };
//     }
//     const base = await this.roleBasePermissions(tenantId, role);
//     if (!userId || getRoleDefinition(role)?.readOnly) {
//       return { role, permissions: base };
//     }
//     const overrides = await userPermissionRepository.findForUser(
//       tenantId,
//       userId,
//     );
//     if (overrides.length === 0) return { role, permissions: base };
//     const set = new Set(base);
//     for (const o of overrides) {
//       if (o.effect === "grant") set.add(o.permissionKey);
//     }
//     for (const o of overrides) {
//       if (o.effect === "deny") set.delete(o.permissionKey);
//     }
//     return { role, permissions: Array.from(set) };
//   }

//   async can(
//     tenantId: string,
//     role: string,
//     permissionKey: string,
//     userId?: string,
//   ) {
//     if (role === "tenant_super_admin") return true;
//     const { permissions } = await this.getMyPermissions(tenantId, role, userId);
//     return permissions.includes(permissionKey);
//   }

//   // Only the Super Admin and a Controller may change permissions. A Store
//   // Manager who needs something changed asks one of them.
//   private assertCanAdminister(actorRole: string) {
//     if (actorRole !== "tenant_super_admin" && actorRole !== "controller") {
//       throw new ForbiddenError(
//         "Only the Super Admin or a Controller can change permissions",
//       );
//     }
//   }

//   // "Main" permissions can only be given or taken away by the Super Admin.
//   // A Cashier's access is fixed. A Controller may only TAKE AWAY from a Cashier
//   // (or put back what the Cashier role has by default). Anything extra - money,
//   // admin, anything the Cashier role does not already have - must come from the
//   // Super Admin. A Store Manager has no such limit: Controller and Super Admin
//   // can give a manager anything.
//   private assertWithinFixedRole(
//     actorRole: string,
//     targetRole: string,
//     addedKeys: string[],
//   ) {
//     if (actorRole === "tenant_super_admin") return;
//     if (targetRole === "location_admin") return;
//     const lookup = EDITABLE_ROLES.includes(targetRole as EditableRole)
//       ? targetRole
//       : getAccessRoles(targetRole).find((r) =>
//           EDITABLE_ROLES.includes(r as EditableRole),
//         );
//     const ceiling = new Set<string>(
//       lookup ? BASE_PERMISSIONS[lookup as EditableRole] : [],
//     );
//     const extra = addedKeys.filter((k) => !ceiling.has(k));
//     if (extra.length > 0) {
//       throw new ForbiddenError(
//         `Only the Super Admin can give a ${
//           getRoleDefinition(targetRole)?.label ?? targetRole
//         } more than their role normally has: ${extra.join(", ")}`,
//       );
//     }
//   }

//   async updateMatrix(
//     tenantId: string,
//     role: string,
//     permissions: string[],
//     actorRole: string = "tenant_super_admin",
//   ) {
//     this.assertCanAdminister(actorRole);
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

//     if (actorRole !== "tenant_super_admin") {
//       const current = new Set(await this.roleBasePermissions(tenantId, role));
//       const added = unique.filter((k) => !current.has(k));
//       this.assertWithinFixedRole(actorRole, role, added);
//     }

//     return sequelize.transaction((transaction) =>
//       rolePermissionRepository.replaceForRole(
//         tenantId,
//         role,
//         unique,
//         transaction,
//       ),
//     );
//   }

//   /* ───────────── Phase 1C - per-person grants and denies ───────────── */

//   // The rules for touching ANOTHER person's permissions:
//   //   - never your own;
//   //   - only someone strictly below you in the role ranking;
//   //   - unless you are the Owner, only people who work in one of your branches.
//   private async loadManageableTarget(actor: PermissionActor, targetId: string) {
//     if (actor.userId === targetId) {
//       throw new ForbiddenError("You cannot change your own permissions");
//     }
//     const target: any = await userRepository.findByIdForTenant(
//       actor.tenantId,
//       targetId,
//       { include: [{ model: Role }] },
//     );
//     if (!target) throw new NotFoundError("User not found");
//     const targetRole: string = target.Role?.name;
//     if (
//       actor.role !== "tenant_super_admin" &&
//       !canManageRole(actor.role, targetRole)
//     ) {
//       throw new ForbiddenError(
//         "You can only manage the permissions of people below your own level",
//       );
//     }
//     if (actor.role !== "tenant_super_admin") {
//       const targetLocations = await userRepository.getLocationIds(targetId);
//       if (!targetLocations.some((id) => actor.locationIds.includes(id))) {
//         throw new ForbiddenError(
//           "You can only manage users assigned to your own branches",
//         );
//       }
//     }
//     return { target, targetRole };
//   }

//   async getUserPermissions(actor: PermissionActor, targetId: string) {
//     this.assertCanAdminister(actor.role);
//     const { targetRole } = await this.loadManageableTarget(actor, targetId);
//     const base = await this.roleBasePermissions(actor.tenantId, targetRole);
//     const rows = await userPermissionRepository.findForUser(
//       actor.tenantId,
//       targetId,
//     );
//     const grants = rows
//       .filter((r) => r.effect === "grant")
//       .map((r) => r.permissionKey);
//     const denies = rows
//       .filter((r) => r.effect === "deny")
//       .map((r) => r.permissionKey);
//     const effective = await this.getMyPermissions(
//       actor.tenantId,
//       targetRole,
//       targetId,
//     );
//     return {
//       userId: targetId,
//       role: targetRole,
//       base,
//       grants,
//       denies,
//       effective: effective.permissions,
//     };
//   }

//   async setUserPermissions(
//     actor: PermissionActor,
//     targetId: string,
//     input: { grants: string[]; denies: string[] },
//   ) {
//     this.assertCanAdminister(actor.role);
//     const { targetRole } = await this.loadManageableTarget(actor, targetId);
//     if (getRoleDefinition(targetRole)?.readOnly) {
//       throw new BadRequestError(
//         "A read-only account cannot be given extra permissions",
//       );
//     }

//     const valid = allPermissionKeys();
//     const grants = Array.from(new Set(input.grants));
//     const denies = Array.from(new Set(input.denies));
//     const unknown = [...grants, ...denies].filter((k) => !valid.has(k));
//     if (unknown.length > 0) {
//       throw new BadRequestError(
//         `Unknown permission key(s): ${unknown.join(", ")}`,
//       );
//     }
//     this.assertWithinFixedRole(actor.role, targetRole, grants);
//     const both = grants.filter((k) => denies.includes(k));
//     if (both.length > 0) {
//       throw new BadRequestError(
//         `A permission cannot be both granted and denied: ${both.join(", ")}`,
//       );
//     }

//     // You can never hand out something you do not have yourself.
//     await sequelize.transaction((transaction) =>
//       userPermissionRepository.replaceForUser(
//         actor.tenantId,
//         targetId,
//         grants,
//         denies,
//         actor.userId,
//         transaction,
//       ),
//     );
//     return this.getUserPermissions(actor, targetId);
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
  RETIRED_PERMISSION_KEYS,
  EDITABLE_ROLES,
  EditableRole,
  allPermissionKeys,
} from "../constants/permissions.catalog";
import {
  BadRequestError,
  ForbiddenError,
  NotFoundError,
} from "../utils/errors/app.error";
import {
  canManageRole,
  getAccessRoles,
  getRoleDefinition,
} from "../constants/roles.registry";
import userPermissionRepository from "../repositories/userPermission.repository";
import { userRepository } from "../repositories/user.repository";
import Role from "../db/models/role";
import auditLogService from "./auditLog.service";

// Who is acting - the same four facts the user screens already use.
export interface PermissionActor {
  tenantId: string;
  userId: string;
  role: string;
  locationIds: string[];
}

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
        ? byRole.get(role)!.filter((k) => !RETIRED_PERMISSION_KEYS.has(k))
        : BASE_PERMISSIONS[role];
    }
    return matrix;
  }

  // What the ROLE gives, before any per-person override. A manager-like role
  // (Controller, Auditor) uses the Store Manager list; a read-only role keeps
  // only the "view" permissions of it.
  private async roleBasePermissions(
    tenantId: string,
    role: string,
  ): Promise<string[]> {
    if (role === "tenant_super_admin") return Array.from(allPermissionKeys());
    const lookupRole: string | undefined = EDITABLE_ROLES.includes(
      role as EditableRole,
    )
      ? role
      : getAccessRoles(role).find((r) =>
          EDITABLE_ROLES.includes(r as EditableRole),
        );
    if (!lookupRole) return [];
    const rows = await rolePermissionRepository.findForRole(
      tenantId,
      lookupRole,
    );
    const known = allPermissionKeys();
    const list =
      rows.length > 0
        ? rows.map((r) => r.permissionKey).filter((k) => known.has(k))
        : [...BASE_PERMISSIONS[lookupRole as EditableRole]];
    if (getRoleDefinition(role)?.readOnly) {
      return list.filter((k) => k.endsWith(".view"));
    }
    return list;
  }

  // Role permissions, then this person's own grants and denies on top.
  // userId is optional so older callers keep working unchanged.
  async getMyPermissions(tenantId: string, role: string, userId?: string) {
    if (role === "tenant_super_admin") {
      return { role, permissions: Array.from(allPermissionKeys()) };
    }
    const base = await this.roleBasePermissions(tenantId, role);
    if (!userId || getRoleDefinition(role)?.readOnly) {
      return { role, permissions: base };
    }
    const overrides = await userPermissionRepository.findForUser(
      tenantId,
      userId,
    );
    if (overrides.length === 0) return { role, permissions: base };
    const set = new Set(base);
    for (const o of overrides) {
      if (o.effect === "grant") set.add(o.permissionKey);
    }
    for (const o of overrides) {
      if (o.effect === "deny") set.delete(o.permissionKey);
    }
    return { role, permissions: Array.from(set) };
  }

  async can(
    tenantId: string,
    role: string,
    permissionKey: string,
    userId?: string,
  ) {
    if (role === "tenant_super_admin") return true;
    const { permissions } = await this.getMyPermissions(tenantId, role, userId);
    return permissions.includes(permissionKey);
  }

  // Only the Super Admin and a Controller may change permissions. A Store
  // Manager who needs something changed asks one of them.
  private assertCanAdminister(actorRole: string) {
    if (actorRole !== "tenant_super_admin" && actorRole !== "controller") {
      throw new ForbiddenError(
        "Only the Super Admin or a Controller can change permissions",
      );
    }
  }

  // "Main" permissions can only be given or taken away by the Super Admin.
  // A Cashier's access is fixed. A Controller may only TAKE AWAY from a Cashier
  // (or put back what the Cashier role has by default). Anything extra - money,
  // admin, anything the Cashier role does not already have - must come from the
  // Super Admin. A Store Manager has no such limit: Controller and Super Admin
  // can give a manager anything.
  private assertWithinFixedRole(
    actorRole: string,
    targetRole: string,
    addedKeys: string[],
  ) {
    if (actorRole === "tenant_super_admin") return;
    if (targetRole === "location_admin") return;
    const lookup = EDITABLE_ROLES.includes(targetRole as EditableRole)
      ? targetRole
      : getAccessRoles(targetRole).find((r) =>
          EDITABLE_ROLES.includes(r as EditableRole),
        );
    const ceiling = new Set<string>(
      lookup ? BASE_PERMISSIONS[lookup as EditableRole] : [],
    );
    const extra = addedKeys.filter((k) => !ceiling.has(k));
    if (extra.length > 0) {
      throw new ForbiddenError(
        `Only the Super Admin can give a ${
          getRoleDefinition(targetRole)?.label ?? targetRole
        } more than their role normally has: ${extra.join(", ")}`,
      );
    }
  }

  async updateMatrix(
    tenantId: string,
    role: string,
    permissions: string[],
    actorRole: string = "tenant_super_admin",
    actorId: string | null = null,
  ) {
    this.assertCanAdminister(actorRole);
    if (role === "tenant_super_admin") {
      throw new ForbiddenError("Super Admin permissions cannot be edited");
    }
    if (!EDITABLE_ROLES.includes(role as EditableRole)) {
      throw new BadRequestError(`Unknown role "${role}"`);
    }

    const valid = allPermissionKeys();
    // retired switches may still be sent back by an old screen: drop quietly
    permissions = permissions.filter((p) => !RETIRED_PERMISSION_KEYS.has(p));
    const unknown = permissions.filter((p) => !valid.has(p));
    if (unknown.length > 0) {
      throw new BadRequestError(
        `Unknown permission key(s): ${unknown.join(", ")}`,
      );
    }

    const unique = Array.from(new Set(permissions));

    if (actorRole !== "tenant_super_admin") {
      const current = new Set(await this.roleBasePermissions(tenantId, role));
      const added = unique.filter((k) => !current.has(k));
      this.assertWithinFixedRole(actorRole, role, added);
    }

    const before = await this.roleBasePermissions(tenantId, role);
    const result = await sequelize.transaction((transaction) =>
      rolePermissionRepository.replaceForRole(
        tenantId,
        role,
        unique,
        transaction,
      ),
    );

    const beforeSet = new Set(before);
    const afterSet = new Set(unique);
    const added = unique.filter((k) => !beforeSet.has(k));
    const removed = before.filter((k) => !afterSet.has(k));
    if (added.length > 0 || removed.length > 0) {
      await auditLogService.log({
        tenantId,
        actorId,
        actorRole,
        action: "permission_change",
        entityType: "role_permissions",
        entityId: role,
        summary: `Changed ${
          getRoleDefinition(role)?.label ?? role
        } permissions: ${added.length} added, ${removed.length} removed`,
        meta: { role, added, removed },
      });
    }
    return result;
  }

  /* ───────────── Phase 1C - per-person grants and denies ───────────── */

  // The rules for touching ANOTHER person's permissions:
  //   - never your own;
  //   - only someone strictly below you in the role ranking;
  //   - unless you are the Owner, only people who work in one of your branches.
  private async loadManageableTarget(actor: PermissionActor, targetId: string) {
    if (actor.userId === targetId) {
      throw new ForbiddenError("You cannot change your own permissions");
    }
    const target: any = await userRepository.findByIdForTenant(
      actor.tenantId,
      targetId,
      { include: [{ model: Role }] },
    );
    if (!target) throw new NotFoundError("User not found");
    const targetRole: string = target.Role?.name;
    if (
      actor.role !== "tenant_super_admin" &&
      !canManageRole(actor.role, targetRole)
    ) {
      throw new ForbiddenError(
        "You can only manage the permissions of people below your own level",
      );
    }
    if (actor.role !== "tenant_super_admin") {
      const targetLocations = await userRepository.getLocationIds(targetId);
      if (!targetLocations.some((id) => actor.locationIds.includes(id))) {
        throw new ForbiddenError(
          "You can only manage users assigned to your own branches",
        );
      }
    }
    return { target, targetRole };
  }

  async getUserPermissions(actor: PermissionActor, targetId: string) {
    this.assertCanAdminister(actor.role);
    const { targetRole } = await this.loadManageableTarget(actor, targetId);
    const base = await this.roleBasePermissions(actor.tenantId, targetRole);
    const rows = await userPermissionRepository.findForUser(
      actor.tenantId,
      targetId,
    );
    const grants = rows
      .filter((r) => r.effect === "grant")
      .map((r) => r.permissionKey);
    const denies = rows
      .filter((r) => r.effect === "deny")
      .map((r) => r.permissionKey);
    const effective = await this.getMyPermissions(
      actor.tenantId,
      targetRole,
      targetId,
    );
    return {
      userId: targetId,
      role: targetRole,
      base,
      grants,
      denies,
      effective: effective.permissions,
    };
  }

  async setUserPermissions(
    actor: PermissionActor,
    targetId: string,
    input: { grants: string[]; denies: string[] },
  ) {
    this.assertCanAdminister(actor.role);
    const { target, targetRole } = await this.loadManageableTarget(
      actor,
      targetId,
    );
    if (getRoleDefinition(targetRole)?.readOnly) {
      throw new BadRequestError(
        "A read-only account cannot be given extra permissions",
      );
    }

    const valid = allPermissionKeys();
    const grants = Array.from(new Set(input.grants));
    const denies = Array.from(new Set(input.denies));
    const unknown = [...grants, ...denies].filter((k) => !valid.has(k));
    if (unknown.length > 0) {
      throw new BadRequestError(
        `Unknown permission key(s): ${unknown.join(", ")}`,
      );
    }
    this.assertWithinFixedRole(actor.role, targetRole, grants);
    const both = grants.filter((k) => denies.includes(k));
    if (both.length > 0) {
      throw new BadRequestError(
        `A permission cannot be both granted and denied: ${both.join(", ")}`,
      );
    }

    const previous = await userPermissionRepository.findForUser(
      actor.tenantId,
      targetId,
    );
    const prevGrants = previous
      .filter((r) => r.effect === "grant")
      .map((r) => r.permissionKey);
    const prevDenies = previous
      .filter((r) => r.effect === "deny")
      .map((r) => r.permissionKey);

    // You can never hand out something you do not have yourself.
    await sequelize.transaction((transaction) =>
      userPermissionRepository.replaceForUser(
        actor.tenantId,
        targetId,
        grants,
        denies,
        actor.userId,
        transaction,
      ),
    );

    const changed =
      prevGrants.length !== grants.length ||
      prevDenies.length !== denies.length ||
      grants.some((k) => !prevGrants.includes(k)) ||
      denies.some((k) => !prevDenies.includes(k));
    if (changed) {
      await auditLogService.log({
        tenantId: actor.tenantId,
        actorId: actor.userId,
        actorRole: actor.role,
        action: "permission_change",
        entityType: "user_permissions",
        entityId: targetId,
        summary: `Changed personal permissions of ${
          (target as any)?.name ?? "a user"
        } (${grants.length} extra, ${denies.length} removed)`,
        meta: {
          targetId,
          targetName: (target as any)?.name ?? null,
          targetRole,
          grants,
          denies,
          previousGrants: prevGrants,
          previousDenies: prevDenies,
        },
      });
    }
    return this.getUserPermissions(actor, targetId);
  }
}

export default new PermissionsService();
