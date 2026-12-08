import { QueryTypes } from "sequelize";
import sequelize from "../db/models/sequelize";
import permissionsService from "./permissions.service";
import { SUPPORT_STAFF_ROLES } from "../constants/support.constants";

/**
 * Small "who is who" helpers for the Support Center: names, the support
 * team, a tenant's owners / store managers. Read-only; touches no other
 * feature.
 */
class SupportDirectoryService {
  async getUserName(userId: string): Promise<string> {
    const rows = await sequelize.query<{ name: string }>(
      `SELECT name FROM users WHERE id = :id LIMIT 1`,
      { replacements: { id: userId }, type: QueryTypes.SELECT },
    );
    return rows[0]?.name || "User";
  }

  async getUserNames(userIds: string[]): Promise<Record<string, string>> {
    if (!userIds.length) return {};
    const rows = await sequelize.query<{ id: string; name: string }>(
      `SELECT id, name FROM users WHERE id IN (:ids)`,
      { replacements: { ids: userIds }, type: QueryTypes.SELECT },
    );
    return Object.fromEntries(rows.map((r) => [r.id, r.name]));
  }

  /** Active platform staff who work the Support Inbox. */
  async getSupportStaff(): Promise<
    { id: string; name: string; role: string }[]
  > {
    return sequelize.query(
      `SELECT u.id, u.name, r.name AS role
         FROM users u JOIN roles r ON r.id = u.role_id
        WHERE u.tenant_id IS NULL AND u.is_active = 1 AND u.deleted_at IS NULL
          AND r.name IN (:roles)
        ORDER BY u.name`,
      {
        replacements: { roles: [...SUPPORT_STAFF_ROLES] },
        type: QueryTypes.SELECT,
      },
    ) as Promise<{ id: string; name: string; role: string }[]>;
  }

  async getTenantOwnerIds(tenantId: string): Promise<string[]> {
    const rows = await sequelize.query<{ id: string }>(
      `SELECT u.id FROM users u JOIN roles r ON r.id = u.role_id
        WHERE u.tenant_id = :tenantId AND u.is_active = 1
          AND u.deleted_at IS NULL AND r.name = 'tenant_super_admin'`,
      { replacements: { tenantId }, type: QueryTypes.SELECT },
    );
    return rows.map((r) => r.id);
  }

  /** Store managers of one branch (active). */
  async getLocationManagerIds(
    tenantId: string,
    locationId: string,
  ): Promise<string[]> {
    const rows = await sequelize.query<{ id: string }>(
      `SELECT u.id FROM users u
         JOIN roles r ON r.id = u.role_id
         JOIN user_locations ul ON ul.user_id = u.id
        WHERE u.tenant_id = :tenantId AND ul.location_id = :locationId
          AND u.is_active = 1 AND u.deleted_at IS NULL
          AND r.name = 'location_admin'`,
      { replacements: { tenantId, locationId }, type: QueryTypes.SELECT },
    );
    return rows.map((r) => r.id);
  }

  /** Owners + managers of that branch who hold `permissionKey`. */
  async getApproverIds(
    tenantId: string,
    locationId: string | null,
    permissionKey: string,
  ): Promise<string[]> {
    const ids = new Set(await this.getTenantOwnerIds(tenantId));
    if (locationId) {
      for (const id of await this.getLocationManagerIds(tenantId, locationId)) {
        if (
          await permissionsService.can(
            tenantId,
            "location_admin",
            permissionKey,
            id,
          )
        ) {
          ids.add(id);
        }
      }
    }
    return [...ids];
  }

  /** Staff of a tenant who may read every ticket of one branch. */
  async getBranchTicketViewerIds(
    tenantId: string,
    locationId: string | null,
  ): Promise<string[]> {
    const ids = new Set(await this.getTenantOwnerIds(tenantId));
    if (locationId) {
      for (const id of await this.getLocationManagerIds(tenantId, locationId)) {
        if (
          await permissionsService.can(
            tenantId,
            "location_admin",
            "support.view_all",
            id,
          )
        ) {
          ids.add(id);
        }
      }
    }
    return [...ids];
  }

  async getTenantInfo(tenantId: string) {
    const rows = await sequelize.query<any>(
      `SELECT id, name, plan, status, billing_email AS billingEmail,
              support_email AS supportEmail, is_internal AS isInternal
         FROM tenants WHERE id = :id LIMIT 1`,
      { replacements: { id: tenantId }, type: QueryTypes.SELECT },
    );
    return rows[0] || null;
  }

  async getLocationName(locationId: string | null): Promise<string | null> {
    if (!locationId) return null;
    const rows = await sequelize.query<{ name: string }>(
      `SELECT name FROM locations WHERE id = :id LIMIT 1`,
      { replacements: { id: locationId }, type: QueryTypes.SELECT },
    );
    return rows[0]?.name || null;
  }
}

export default new SupportDirectoryService();
