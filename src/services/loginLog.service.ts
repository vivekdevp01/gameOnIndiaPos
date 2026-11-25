// // // // src/services/loginLog.service.ts
// // // import { Op } from "sequelize";
// // // import LoginLog from "../db/models/loginLog";
// // // import User from "../db/models/user";
// // // import UserLocation from "../db/models/userLocation";
// // // import Tenant from "../db/models/tenant";
// // // import { ForbiddenError } from "../utils/errors/app.error";

// // // interface RecordParams {
// // //   userId: string;
// // //   tenantId: string | null;
// // //   roleName: string;
// // //   action: "login" | "logout";
// // //   ipAddress: string | null;
// // //   userAgent: string | null;
// // // }

// // // interface CreatorContext {
// // //   id: string;
// // //   tenantId: string | null;
// // //   role: string;
// // //   scopeLevel: "platform" | "tenant" | "location";
// // //   locationIds: string[];
// // // }

// // // interface ListFilters {
// // //   page?: number;
// // //   pageSize?: number;
// // //   tenantId?: string; // platform_admin only - narrow to one tenant
// // //   locationId?: string; // tenant_super_admin only - narrow to one branch
// // //   startDate?: string;
// // //   endDate?: string;
// // // }

// // // // Only used for platform_admin's OWN login/logout rows (tenantId is
// // // // null there - a platform_admin belongs to no tenant, so there's no
// // // // Tenant row to read a retention setting from), and as the cap for a
// // // // platform_admin's cross-tenant view when no single tenant is being
// // // // filtered to.
// // // const FALLBACK_RETENTION_DAYS = 90;

// // // class LoginLogService {
// // //   async record(params: RecordParams): Promise<void> {
// // //     try {
// // //       await LoginLog.create({
// // //         userId: params.userId,
// // //         tenantId: params.tenantId,
// // //         roleName: params.roleName,
// // //         action: params.action,
// // //         ipAddress: params.ipAddress,
// // //         userAgent: params.userAgent,
// // //       } as any);
// // //     } catch (err) {
// // //       console.error("[LoginLog] Failed to record entry:", err);
// // //     }
// // //   }

// // //   // NEW - each tenant controls their own retention window now (see
// // //   // tenantSettings.service.ts's getLoginLogRetention/
// // //   // updateLoginLogRetention). Returns the fallback for a null
// // //   // tenantId (platform_admin's own activity has no tenant to read a
// // //   // setting from).
// // //   async getRetentionDaysForTenant(tenantId: string | null): Promise<number> {
// // //     if (!tenantId) return FALLBACK_RETENTION_DAYS;
// // //     const tenant = await Tenant.findByPk(tenantId, {
// // //       attributes: ["loginLogRetentionDays"],
// // //     });
// // //     return tenant?.loginLogRetentionDays ?? FALLBACK_RETENTION_DAYS;
// // //   }

// // //   async list(creator: CreatorContext, filters: ListFilters = {}) {
// // //     if (
// // //       creator.scopeLevel === "location" &&
// // //       creator.role !== "location_admin"
// // //     ) {
// // //       throw new ForbiddenError(
// // //         "Only branch managers and above can view login activity",
// // //       );
// // //     }

// // //     const page = filters.page && filters.page > 0 ? filters.page : 1;
// // //     const pageSize =
// // //       filters.pageSize && filters.pageSize > 0 ? filters.pageSize : 25;

// // //     // NEW - the scale fix, now per-tenant. A platform_admin viewing
// // //     // across every tenant (no tenantId filter) has no single retention
// // //     // number to bound by, so that specific case uses the fallback as a
// // //     // generic cap; filtering to one tenant (or being scoped to one via
// // //     // tenant/location level) uses THAT tenant's own setting.
// // //     const boundTenantId =
// // //       creator.scopeLevel === "platform"
// // //         ? (filters.tenantId ?? null)
// // //         : creator.tenantId;
// // //     const retentionDays = await this.getRetentionDaysForTenant(boundTenantId);

// // //     const now = new Date();
// // //     const defaultStart = new Date(now);
// // //     defaultStart.setDate(defaultStart.getDate() - 30);
// // //     const maxRangeStart = new Date(now);
// // //     maxRangeStart.setDate(maxRangeStart.getDate() - retentionDays);

// // //     const requestedStart = filters.startDate
// // //       ? new Date(filters.startDate)
// // //       : defaultStart;
// // //     const effectiveStart =
// // //       requestedStart < maxRangeStart ? maxRangeStart : requestedStart;
// // //     const endDate = filters.endDate ? new Date(filters.endDate) : now;

// // //     const where: any = {
// // //       createdAt: { [Op.between]: [effectiveStart, endDate] },
// // //     };

// // //     if (creator.scopeLevel === "platform") {
// // //       if (filters.tenantId) where.tenantId = filters.tenantId;
// // //     } else if (creator.scopeLevel === "tenant") {
// // //       where.tenantId = creator.tenantId;
// // //       if (filters.locationId) {
// // //         const userIds = await this.userIdsForLocations([filters.locationId]);
// // //         where.userId = { [Op.in]: userIds };
// // //       }
// // //     } else {
// // //       where.tenantId = creator.tenantId;
// // //       where.roleName = "cashier";
// // //       const userIds = await this.userIdsForLocations(creator.locationIds);
// // //       where.userId = { [Op.in]: userIds.length ? userIds : ["__none__"] };
// // //     }

// // //     const { rows, count } = await LoginLog.findAndCountAll({
// // //       where,
// // //       include: [{ model: User, attributes: ["id", "name", "username"] }],
// // //       order: [["createdAt", "DESC"]],
// // //       limit: pageSize,
// // //       offset: (page - 1) * pageSize,
// // //     });

// // //     return {
// // //       logs: rows,
// // //       pagination: {
// // //         page,
// // //         pageSize,
// // //         total: count,
// // //         totalPages: Math.max(1, Math.ceil(count / pageSize)),
// // //       },
// // //       retentionDays,
// // //     };
// // //   }

// // //   // NEW - called once daily by the scheduler. Since retention is now
// // //   // per-tenant, this loops over every tenant's own setting rather
// // //   // than applying one global number - a tenant that set 30 days
// // //   // genuinely loses data at 30 days, one that set 365 keeps it that
// // //   // long, independently of every other tenant. Rows with a null
// // //   // tenantId (platform_admin's own login/logout activity) are cleaned
// // //   // up separately using the fallback.
// // //   async cleanupExpiredLogs(): Promise<{
// // //     deletedCount: number;
// // //     tenantsProcessed: number;
// // //   }> {
// // //     const tenants = await Tenant.findAll({
// // //       attributes: ["id", "loginLogRetentionDays"],
// // //     });

// // //     let deletedCount = 0;
// // //     for (const tenant of tenants) {
// // //       const cutoff = new Date();
// // //       cutoff.setDate(cutoff.getDate() - tenant.loginLogRetentionDays);
// // //       deletedCount += await LoginLog.destroy({
// // //         where: { tenantId: tenant.id, createdAt: { [Op.lt]: cutoff } },
// // //       });
// // //     }

// // //     // platform_admin's own rows (tenantId null) - fallback retention.
// // //     const fallbackCutoff = new Date();
// // //     fallbackCutoff.setDate(fallbackCutoff.getDate() - FALLBACK_RETENTION_DAYS);
// // //     deletedCount += await LoginLog.destroy({
// // //       where: { tenantId: null, createdAt: { [Op.lt]: fallbackCutoff } },
// // //     });

// // //     return { deletedCount, tenantsProcessed: tenants.length };
// // //   }

// // //   private async userIdsForLocations(locationIds: string[]): Promise<string[]> {
// // //     if (locationIds.length === 0) return [];
// // //     const links = await UserLocation.findAll({
// // //       where: { locationId: { [Op.in]: locationIds } },
// // //       attributes: ["userId"],
// // //     });
// // //     return [...new Set(links.map((l) => l.userId))];
// // //   }
// // // }

// // // export default new LoginLogService();

// // // src/services/loginLog.service.ts
// // import { Op } from "sequelize";
// // import LoginLog from "../db/models/loginLog";
// // import User from "../db/models/user";
// // import UserLocation from "../db/models/userLocation";
// // import Tenant from "../db/models/tenant";
// // import { ForbiddenError } from "../utils/errors/app.error";

// // interface RecordParams {
// //   userId: string;
// //   tenantId: string | null;
// //   roleName: string;
// //   action: "login" | "logout" | "login_failed";
// //   reason?: string | null; // only for login_failed
// //   ipAddress: string | null;
// //   userAgent: string | null;
// // }

// // interface CreatorContext {
// //   id: string;
// //   tenantId: string | null;
// //   role: string;
// //   scopeLevel: "platform" | "tenant" | "location";
// //   locationIds: string[];
// // }

// // interface ListFilters {
// //   page?: number;
// //   pageSize?: number;
// //   tenantId?: string; // platform_admin only - narrow to one tenant
// //   locationId?: string; // tenant_super_admin only - narrow to one branch
// //   startDate?: string;
// //   endDate?: string;
// // }

// // // Only used for platform_admin's OWN login/logout rows (tenantId is
// // // null there - a platform_admin belongs to no tenant, so there's no
// // // Tenant row to read a retention setting from), and as the cap for a
// // // platform_admin's cross-tenant view when no single tenant is being
// // // filtered to.
// // const FALLBACK_RETENTION_DAYS = 90;

// // class LoginLogService {
// //   async record(params: RecordParams): Promise<void> {
// //     try {
// //       await LoginLog.create({
// //         userId: params.userId,
// //         tenantId: params.tenantId,
// //         roleName: params.roleName,
// //         action: params.action,
// //         reason: params.reason ?? null,
// //         ipAddress: params.ipAddress,
// //         userAgent: params.userAgent,
// //       } as any);
// //     } catch (err) {
// //       console.error("[LoginLog] Failed to record entry:", err);
// //     }
// //   }

// //   // NEW - each tenant controls their own retention window now (see
// //   // tenantSettings.service.ts's getLoginLogRetention/
// //   // updateLoginLogRetention). Returns the fallback for a null
// //   // tenantId (platform_admin's own activity has no tenant to read a
// //   // setting from).
// //   async getRetentionDaysForTenant(tenantId: string | null): Promise<number> {
// //     if (!tenantId) return FALLBACK_RETENTION_DAYS;
// //     const tenant = await Tenant.findByPk(tenantId, {
// //       attributes: ["loginLogRetentionDays"],
// //     });
// //     return tenant?.loginLogRetentionDays ?? FALLBACK_RETENTION_DAYS;
// //   }

// //   async list(creator: CreatorContext, filters: ListFilters = {}) {
// //     if (
// //       creator.scopeLevel === "location" &&
// //       creator.role !== "location_admin"
// //     ) {
// //       throw new ForbiddenError(
// //         "Only branch managers and above can view login activity",
// //       );
// //     }

// //     const page = filters.page && filters.page > 0 ? filters.page : 1;
// //     const pageSize =
// //       filters.pageSize && filters.pageSize > 0 ? filters.pageSize : 25;

// //     // NEW - the scale fix, now per-tenant. A platform_admin viewing
// //     // across every tenant (no tenantId filter) has no single retention
// //     // number to bound by, so that specific case uses the fallback as a
// //     // generic cap; filtering to one tenant (or being scoped to one via
// //     // tenant/location level) uses THAT tenant's own setting.
// //     const boundTenantId =
// //       creator.scopeLevel === "platform"
// //         ? (filters.tenantId ?? null)
// //         : creator.tenantId;
// //     const retentionDays = await this.getRetentionDaysForTenant(boundTenantId);

// //     const now = new Date();
// //     const defaultStart = new Date(now);
// //     defaultStart.setDate(defaultStart.getDate() - 30);
// //     const maxRangeStart = new Date(now);
// //     maxRangeStart.setDate(maxRangeStart.getDate() - retentionDays);

// //     const requestedStart = filters.startDate
// //       ? new Date(filters.startDate)
// //       : defaultStart;
// //     const effectiveStart =
// //       requestedStart < maxRangeStart ? maxRangeStart : requestedStart;
// //     const endDate = filters.endDate ? new Date(filters.endDate) : now;

// //     // Failed sign-in attempts (login_failed) are stored for security review
// //     // but kept out of this Login / Logout Activity list, which only knows
// //     // how to draw "login" and "logout" rows.
// //     const where: any = {
// //       createdAt: { [Op.between]: [effectiveStart, endDate] },
// //       action: { [Op.in]: ["login", "logout"] },
// //     };

// //     if (creator.scopeLevel === "platform") {
// //       if (filters.tenantId) where.tenantId = filters.tenantId;
// //     } else if (creator.scopeLevel === "tenant") {
// //       where.tenantId = creator.tenantId;
// //       if (filters.locationId) {
// //         const userIds = await this.userIdsForLocations([filters.locationId]);
// //         where.userId = { [Op.in]: userIds };
// //       }
// //     } else {
// //       where.tenantId = creator.tenantId;
// //       where.roleName = "cashier";
// //       const userIds = await this.userIdsForLocations(creator.locationIds);
// //       where.userId = { [Op.in]: userIds.length ? userIds : ["__none__"] };
// //     }

// //     const { rows, count } = await LoginLog.findAndCountAll({
// //       where,
// //       include: [{ model: User, attributes: ["id", "name", "username"] }],
// //       order: [["createdAt", "DESC"]],
// //       limit: pageSize,
// //       offset: (page - 1) * pageSize,
// //     });

// //     return {
// //       logs: rows,
// //       pagination: {
// //         page,
// //         pageSize,
// //         total: count,
// //         totalPages: Math.max(1, Math.ceil(count / pageSize)),
// //       },
// //       retentionDays,
// //     };
// //   }

// //   // NEW - called once daily by the scheduler. Since retention is now
// //   // per-tenant, this loops over every tenant's own setting rather
// //   // than applying one global number - a tenant that set 30 days
// //   // genuinely loses data at 30 days, one that set 365 keeps it that
// //   // long, independently of every other tenant. Rows with a null
// //   // tenantId (platform_admin's own login/logout activity) are cleaned
// //   // up separately using the fallback.
// //   async cleanupExpiredLogs(): Promise<{
// //     deletedCount: number;
// //     tenantsProcessed: number;
// //   }> {
// //     const tenants = await Tenant.findAll({
// //       attributes: ["id", "loginLogRetentionDays"],
// //     });

// //     let deletedCount = 0;
// //     for (const tenant of tenants) {
// //       const cutoff = new Date();
// //       cutoff.setDate(cutoff.getDate() - tenant.loginLogRetentionDays);
// //       deletedCount += await LoginLog.destroy({
// //         where: { tenantId: tenant.id, createdAt: { [Op.lt]: cutoff } },
// //       });
// //     }

// //     // platform_admin's own rows (tenantId null) - fallback retention.
// //     const fallbackCutoff = new Date();
// //     fallbackCutoff.setDate(fallbackCutoff.getDate() - FALLBACK_RETENTION_DAYS);
// //     deletedCount += await LoginLog.destroy({
// //       where: { tenantId: null, createdAt: { [Op.lt]: fallbackCutoff } },
// //     });

// //     return { deletedCount, tenantsProcessed: tenants.length };
// //   }

// //   private async userIdsForLocations(locationIds: string[]): Promise<string[]> {
// //     if (locationIds.length === 0) return [];
// //     const links = await UserLocation.findAll({
// //       where: { locationId: { [Op.in]: locationIds } },
// //       attributes: ["userId"],
// //     });
// //     return [...new Set(links.map((l) => l.userId))];
// //   }
// // }

// // export default new LoginLogService();

// // src/services/loginLog.service.ts
// import { isBranchScopedAdmin } from "../constants/roles.registry";
// import { Op } from "sequelize";
// import LoginLog from "../db/models/loginLog";
// import User from "../db/models/user";
// import UserLocation from "../db/models/userLocation";
// import Tenant from "../db/models/tenant";
// import { ForbiddenError } from "../utils/errors/app.error";

// interface RecordParams {
//   userId: string;
//   tenantId: string | null;
//   roleName: string;
//   action: "login" | "logout" | "login_failed";
//   reason?: string | null; // only for login_failed
//   ipAddress: string | null;
//   userAgent: string | null;
// }

// interface CreatorContext {
//   id: string;
//   tenantId: string | null;
//   role: string;
//   scopeLevel: "platform" | "tenant" | "location";
//   locationIds: string[];
// }

// interface ListFilters {
//   page?: number;
//   pageSize?: number;
//   tenantId?: string; // platform_admin only - narrow to one tenant
//   locationId?: string; // tenant_super_admin only - narrow to one branch
//   startDate?: string;
//   endDate?: string;
// }

// // Only used for platform_admin's OWN login/logout rows (tenantId is
// // null there - a platform_admin belongs to no tenant, so there's no
// // Tenant row to read a retention setting from), and as the cap for a
// // platform_admin's cross-tenant view when no single tenant is being
// // filtered to.
// const FALLBACK_RETENTION_DAYS = 90;

// class LoginLogService {
//   async record(params: RecordParams): Promise<void> {
//     try {
//       await LoginLog.create({
//         userId: params.userId,
//         tenantId: params.tenantId,
//         roleName: params.roleName,
//         action: params.action,
//         reason: params.reason ?? null,
//         ipAddress: params.ipAddress,
//         userAgent: params.userAgent,
//       } as any);
//     } catch (err) {
//       console.error("[LoginLog] Failed to record entry:", err);
//     }
//   }

//   // NEW - each tenant controls their own retention window now (see
//   // tenantSettings.service.ts's getLoginLogRetention/
//   // updateLoginLogRetention). Returns the fallback for a null
//   // tenantId (platform_admin's own activity has no tenant to read a
//   // setting from).
//   async getRetentionDaysForTenant(tenantId: string | null): Promise<number> {
//     if (!tenantId) return FALLBACK_RETENTION_DAYS;
//     const tenant = await Tenant.findByPk(tenantId, {
//       attributes: ["loginLogRetentionDays"],
//     });
//     return tenant?.loginLogRetentionDays ?? FALLBACK_RETENTION_DAYS;
//   }

//   async list(creator: CreatorContext, filters: ListFilters = {}) {
//     if (
//       creator.scopeLevel === "location" &&
//       !isBranchScopedAdmin(creator.role)
//     ) {
//       throw new ForbiddenError(
//         "Only branch managers and above can view login activity",
//       );
//     }

//     const page = filters.page && filters.page > 0 ? filters.page : 1;
//     const pageSize =
//       filters.pageSize && filters.pageSize > 0 ? filters.pageSize : 25;

//     // NEW - the scale fix, now per-tenant. A platform_admin viewing
//     // across every tenant (no tenantId filter) has no single retention
//     // number to bound by, so that specific case uses the fallback as a
//     // generic cap; filtering to one tenant (or being scoped to one via
//     // tenant/location level) uses THAT tenant's own setting.
//     const boundTenantId =
//       creator.scopeLevel === "platform"
//         ? (filters.tenantId ?? null)
//         : creator.tenantId;
//     const retentionDays = await this.getRetentionDaysForTenant(boundTenantId);

//     const now = new Date();
//     const defaultStart = new Date(now);
//     defaultStart.setDate(defaultStart.getDate() - 30);
//     const maxRangeStart = new Date(now);
//     maxRangeStart.setDate(maxRangeStart.getDate() - retentionDays);

//     const requestedStart = filters.startDate
//       ? new Date(filters.startDate)
//       : defaultStart;
//     const effectiveStart =
//       requestedStart < maxRangeStart ? maxRangeStart : requestedStart;
//     const endDate = filters.endDate ? new Date(filters.endDate) : now;

//     // Failed sign-in attempts (login_failed) are stored for security review
//     // but kept out of this Login / Logout Activity list, which only knows
//     // how to draw "login" and "logout" rows.
//     const where: any = {
//       createdAt: { [Op.between]: [effectiveStart, endDate] },
//       action: { [Op.in]: ["login", "logout"] },
//     };

//     if (creator.scopeLevel === "platform") {
//       if (filters.tenantId) where.tenantId = filters.tenantId;
//     } else if (creator.scopeLevel === "tenant") {
//       where.tenantId = creator.tenantId;
//       if (filters.locationId) {
//         const userIds = await this.userIdsForLocations([filters.locationId]);
//         where.userId = { [Op.in]: userIds };
//       }
//     } else {
//       where.tenantId = creator.tenantId;
//       where.roleName = "cashier";
//       const userIds = await this.userIdsForLocations(creator.locationIds);
//       where.userId = { [Op.in]: userIds.length ? userIds : ["__none__"] };
//     }

//     const { rows, count } = await LoginLog.findAndCountAll({
//       where,
//       include: [{ model: User, attributes: ["id", "name", "username"] }],
//       order: [["createdAt", "DESC"]],
//       limit: pageSize,
//       offset: (page - 1) * pageSize,
//     });

//     return {
//       logs: rows,
//       pagination: {
//         page,
//         pageSize,
//         total: count,
//         totalPages: Math.max(1, Math.ceil(count / pageSize)),
//       },
//       retentionDays,
//     };
//   }

//   // NEW - called once daily by the scheduler. Since retention is now
//   // per-tenant, this loops over every tenant's own setting rather
//   // than applying one global number - a tenant that set 30 days
//   // genuinely loses data at 30 days, one that set 365 keeps it that
//   // long, independently of every other tenant. Rows with a null
//   // tenantId (platform_admin's own login/logout activity) are cleaned
//   // up separately using the fallback.
//   async cleanupExpiredLogs(): Promise<{
//     deletedCount: number;
//     tenantsProcessed: number;
//   }> {
//     const tenants = await Tenant.findAll({
//       attributes: ["id", "loginLogRetentionDays"],
//     });

//     let deletedCount = 0;
//     for (const tenant of tenants) {
//       const cutoff = new Date();
//       cutoff.setDate(cutoff.getDate() - tenant.loginLogRetentionDays);
//       deletedCount += await LoginLog.destroy({
//         where: { tenantId: tenant.id, createdAt: { [Op.lt]: cutoff } },
//       });
//     }

//     // platform_admin's own rows (tenantId null) - fallback retention.
//     const fallbackCutoff = new Date();
//     fallbackCutoff.setDate(fallbackCutoff.getDate() - FALLBACK_RETENTION_DAYS);
//     deletedCount += await LoginLog.destroy({
//       where: { tenantId: null, createdAt: { [Op.lt]: fallbackCutoff } },
//     });

//     return { deletedCount, tenantsProcessed: tenants.length };
//   }

//   private async userIdsForLocations(locationIds: string[]): Promise<string[]> {
//     if (locationIds.length === 0) return [];
//     const links = await UserLocation.findAll({
//       where: { locationId: { [Op.in]: locationIds } },
//       attributes: ["userId"],
//     });
//     return [...new Set(links.map((l) => l.userId))];
//   }
// }

// export default new LoginLogService();

// src/services/loginLog.service.ts
import { isBranchScopedAdmin } from "../constants/roles.registry";
import { Op } from "sequelize";
import LoginLog from "../db/models/loginLog";
import User from "../db/models/user";
import UserLocation from "../db/models/userLocation";
import Tenant from "../db/models/tenant";
import { ForbiddenError } from "../utils/errors/app.error";

interface RecordParams {
  userId: string;
  tenantId: string | null;
  roleName: string;
  action: "login" | "logout" | "login_failed";
  reason?: string | null; // only for login_failed
  ipAddress: string | null;
  userAgent: string | null;
}

interface CreatorContext {
  id: string;
  tenantId: string | null;
  role: string;
  scopeLevel: "platform" | "tenant" | "location";
  locationIds: string[];
}

interface ListFilters {
  page?: number;
  pageSize?: number;
  tenantId?: string; // platform_admin only - narrow to one tenant
  locationId?: string; // tenant_super_admin only - narrow to one branch
  startDate?: string;
  endDate?: string;
  // "activity" (default) = logins/logouts; "security" = failed sign-ins.
  view?: "activity" | "security";
}

// Only used for platform_admin's OWN login/logout rows (tenantId is
// null there - a platform_admin belongs to no tenant, so there's no
// Tenant row to read a retention setting from), and as the cap for a
// platform_admin's cross-tenant view when no single tenant is being
// filtered to.
const FALLBACK_RETENTION_DAYS = 90;

class LoginLogService {
  async record(params: RecordParams): Promise<void> {
    try {
      await LoginLog.create({
        userId: params.userId,
        tenantId: params.tenantId,
        roleName: params.roleName,
        action: params.action,
        reason: params.reason ?? null,
        ipAddress: params.ipAddress,
        userAgent: params.userAgent,
      } as any);
    } catch (err) {
      console.error("[LoginLog] Failed to record entry:", err);
    }
  }

  // NEW - each tenant controls their own retention window now (see
  // tenantSettings.service.ts's getLoginLogRetention/
  // updateLoginLogRetention). Returns the fallback for a null
  // tenantId (platform_admin's own activity has no tenant to read a
  // setting from).
  async getRetentionDaysForTenant(tenantId: string | null): Promise<number> {
    if (!tenantId) return FALLBACK_RETENTION_DAYS;
    const tenant = await Tenant.findByPk(tenantId, {
      attributes: ["loginLogRetentionDays"],
    });
    return tenant?.loginLogRetentionDays ?? FALLBACK_RETENTION_DAYS;
  }

  async list(creator: CreatorContext, filters: ListFilters = {}) {
    if (
      creator.scopeLevel === "location" &&
      !isBranchScopedAdmin(creator.role)
    ) {
      throw new ForbiddenError(
        "Only branch managers and above can view login activity",
      );
    }

    // Failed sign-ins are a security signal: Super Admin / platform only.
    if (
      filters.view === "security" &&
      creator.scopeLevel !== "platform" &&
      creator.role !== "tenant_super_admin"
    ) {
      throw new ForbiddenError(
        "Only the Super Admin can view failed sign-in attempts",
      );
    }

    const page = filters.page && filters.page > 0 ? filters.page : 1;
    const pageSize =
      filters.pageSize && filters.pageSize > 0 ? filters.pageSize : 25;

    // NEW - the scale fix, now per-tenant. A platform_admin viewing
    // across every tenant (no tenantId filter) has no single retention
    // number to bound by, so that specific case uses the fallback as a
    // generic cap; filtering to one tenant (or being scoped to one via
    // tenant/location level) uses THAT tenant's own setting.
    const boundTenantId =
      creator.scopeLevel === "platform"
        ? (filters.tenantId ?? null)
        : creator.tenantId;
    const retentionDays = await this.getRetentionDaysForTenant(boundTenantId);

    const now = new Date();
    const defaultStart = new Date(now);
    defaultStart.setDate(defaultStart.getDate() - 30);
    const maxRangeStart = new Date(now);
    maxRangeStart.setDate(maxRangeStart.getDate() - retentionDays);

    const requestedStart = filters.startDate
      ? new Date(filters.startDate)
      : defaultStart;
    const effectiveStart =
      requestedStart < maxRangeStart ? maxRangeStart : requestedStart;
    const endDate = filters.endDate ? new Date(filters.endDate) : now;

    // Failed sign-in attempts (login_failed) are stored for security review
    // but kept out of this Login / Logout Activity list, which only knows
    // how to draw "login" and "logout" rows.
    const where: any = {
      createdAt: { [Op.between]: [effectiveStart, endDate] },
      action:
        filters.view === "security"
          ? "login_failed"
          : { [Op.in]: ["login", "logout"] },
    };

    if (creator.scopeLevel === "platform") {
      if (filters.tenantId) where.tenantId = filters.tenantId;
    } else if (creator.scopeLevel === "tenant") {
      where.tenantId = creator.tenantId;
      if (filters.locationId) {
        const userIds = await this.userIdsForLocations([filters.locationId]);
        where.userId = { [Op.in]: userIds };
      }
    } else {
      where.tenantId = creator.tenantId;
      where.roleName = "cashier";
      const userIds = await this.userIdsForLocations(creator.locationIds);
      where.userId = { [Op.in]: userIds.length ? userIds : ["__none__"] };
    }

    const { rows, count } = await LoginLog.findAndCountAll({
      where,
      include: [{ model: User, attributes: ["id", "name", "username"] }],
      order: [["createdAt", "DESC"]],
      limit: pageSize,
      offset: (page - 1) * pageSize,
    });

    return {
      logs: rows,
      pagination: {
        page,
        pageSize,
        total: count,
        totalPages: Math.max(1, Math.ceil(count / pageSize)),
      },
      retentionDays,
    };
  }

  // NEW - called once daily by the scheduler. Since retention is now
  // per-tenant, this loops over every tenant's own setting rather
  // than applying one global number - a tenant that set 30 days
  // genuinely loses data at 30 days, one that set 365 keeps it that
  // long, independently of every other tenant. Rows with a null
  // tenantId (platform_admin's own login/logout activity) are cleaned
  // up separately using the fallback.
  async cleanupExpiredLogs(): Promise<{
    deletedCount: number;
    tenantsProcessed: number;
  }> {
    const tenants = await Tenant.findAll({
      attributes: ["id", "loginLogRetentionDays"],
    });

    let deletedCount = 0;
    for (const tenant of tenants) {
      const cutoff = new Date();
      cutoff.setDate(cutoff.getDate() - tenant.loginLogRetentionDays);
      deletedCount += await LoginLog.destroy({
        where: { tenantId: tenant.id, createdAt: { [Op.lt]: cutoff } },
      });
    }

    // platform_admin's own rows (tenantId null) - fallback retention.
    const fallbackCutoff = new Date();
    fallbackCutoff.setDate(fallbackCutoff.getDate() - FALLBACK_RETENTION_DAYS);
    deletedCount += await LoginLog.destroy({
      where: { tenantId: null, createdAt: { [Op.lt]: fallbackCutoff } },
    });

    return { deletedCount, tenantsProcessed: tenants.length };
  }

  private async userIdsForLocations(locationIds: string[]): Promise<string[]> {
    if (locationIds.length === 0) return [];
    const links = await UserLocation.findAll({
      where: { locationId: { [Op.in]: locationIds } },
      attributes: ["userId"],
    });
    return [...new Set(links.map((l) => l.userId))];
  }
}

export default new LoginLogService();
