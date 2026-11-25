// // // // import { Op } from "sequelize";
// // // // import AuditLog, { AuditAction } from "../db/models/auditLog";
// // // // import User from "../db/models/user";
// // // // import { ForbiddenError } from "../utils/errors/app.error";

// // // // interface CreatorContext {
// // // //   tenantId: string;
// // // //   userId: string;
// // // //   role: string;
// // // //   locationIds: string[];
// // // // }

// // // // interface LogParams {
// // // //   tenantId: string;
// // // //   locationId?: string | null;
// // // //   actorId?: string | null;
// // // //   actorName?: string | null;
// // // //   actorRole?: string | null;
// // // //   action: AuditAction;
// // // //   entityType: string;
// // // //   entityId?: string | null;
// // // //   summary: string;
// // // //   meta?: Record<string, unknown> | null;
// // // //   ipAddress?: string | null;
// // // // }

// // // // class AuditLogService {
// // // //   // The single write path for every audit entry across the app -
// // // //   // exports, customer edits, staff changes, permission changes,
// // // //   // settings changes. Genuinely never throws - a failed audit write
// // // //   // must NEVER block the actual action it's describing (an expense
// // // //   // getting logged is more important than the log entry about it
// // // //   // succeeding). Callers fire this and move on; errors are only
// // // //   // logged server-side.
// // // //   async log(params: LogParams): Promise<void> {
// // // //     try {
// // // //       await AuditLog.create({
// // // //         tenantId: params.tenantId,
// // // //         locationId: params.locationId ?? null,
// // // //         actorId: params.actorId ?? null,
// // // //         actorName: params.actorName ?? null,
// // // //         actorRole: params.actorRole ?? null,
// // // //         action: params.action,
// // // //         entityType: params.entityType,
// // // //         entityId: params.entityId ?? null,
// // // //         summary: params.summary,
// // // //         meta: params.meta ?? null,
// // // //         ipAddress: params.ipAddress ?? null,
// // // //       } as any);
// // // //     } catch (err) {
// // // //       console.error("[AuditLog] Failed to write entry:", err, params);
// // // //     }
// // // //   }

// // // //   async listLogs(
// // // //     creator: CreatorContext,
// // // //     filters: {
// // // //       locationId?: string;
// // // //       action?: AuditAction;
// // // //       entityType?: string;
// // // //       actorId?: string;
// // // //       startDate?: string;
// // // //       endDate?: string;
// // // //       page?: number;
// // // //       pageSize?: number;
// // // //     },
// // // //   ) {
// // // //     if (
// // // //       creator.role !== "tenant_super_admin" &&
// // // //       creator.role !== "location_admin"
// // // //     ) {
// // // //       throw new ForbiddenError("You don't have access to the audit log");
// // // //     }

// // // //     const where: any = { tenantId: creator.tenantId };
// // // //     if (creator.role !== "tenant_super_admin") {
// // // //       where.locationId = { [Op.in]: [...creator.locationIds, null] };
// // // //     } else if (filters.locationId) {
// // // //       where.locationId = filters.locationId;
// // // //     }

// // // //     if (filters.action) where.action = filters.action;
// // // //     if (filters.entityType) where.entityType = filters.entityType;
// // // //     if (filters.actorId) where.actorId = filters.actorId;

// // // //     const now = new Date();
// // // //     const defaultStart = new Date(now.getFullYear(), now.getMonth(), 1)
// // // //       .toISOString()
// // // //       .slice(0, 10);
// // // //     where.createdAt = {
// // // //       [Op.between]: [
// // // //         filters.startDate
// // // //           ? new Date(filters.startDate)
// // // //           : new Date(defaultStart),
// // // //         filters.endDate ? new Date(`${filters.endDate}T23:59:59`) : now,
// // // //       ],
// // // //     };

// // // //     const page = filters.page && filters.page > 0 ? filters.page : 1;
// // // //     const pageSize =
// // // //       filters.pageSize && filters.pageSize > 0 ? filters.pageSize : 25;

// // // //     const { rows, count } = await AuditLog.findAndCountAll({
// // // //       where,
// // // //       include: [{ model: User, as: "actor", attributes: ["id", "name"] }],
// // // //       order: [["createdAt", "DESC"]],
// // // //       limit: pageSize,
// // // //       offset: (page - 1) * pageSize,
// // // //     });

// // // //     return {
// // // //       entries: rows.map((r) => ({
// // // //         id: r.id,
// // // //         locationId: r.locationId,
// // // //         actorId: r.actorId,
// // // //         actorName: r.actorName || (r as any).actor?.name || "System",
// // // //         actorRole: r.actorRole,
// // // //         action: r.action,
// // // //         entityType: r.entityType,
// // // //         entityId: r.entityId,
// // // //         summary: r.summary,
// // // //         meta: r.meta,
// // // //         createdAt: r.createdAt,
// // // //       })),
// // // //       pagination: {
// // // //         page,
// // // //         pageSize,
// // // //         total: count,
// // // //         totalPages: Math.max(1, Math.ceil(count / pageSize)),
// // // //       },
// // // //     };
// // // //   }
// // // // }

// // // // export default new AuditLogService();

// // // import { Op } from "sequelize";
// // // import AuditLog, { AuditAction } from "../db/models/auditLog";
// // // import User from "../db/models/user";
// // // import { ForbiddenError } from "../utils/errors/app.error";
// // // import { istTodayISO, istStart, istEnd } from "../utils/date.util";

// // // interface CreatorContext {
// // //   tenantId: string;
// // //   userId: string;
// // //   role: string;
// // //   locationIds: string[];
// // // }

// // // interface LogParams {
// // //   tenantId: string;
// // //   locationId?: string | null;
// // //   actorId?: string | null;
// // //   actorName?: string | null;
// // //   actorRole?: string | null;
// // //   action: AuditAction;
// // //   entityType: string;
// // //   entityId?: string | null;
// // //   summary: string;
// // //   meta?: Record<string, unknown> | null;
// // //   ipAddress?: string | null;
// // // }

// // // class AuditLogService {
// // //   // The single write path for every audit entry across the app -
// // //   // exports, customer edits, staff changes, permission changes,
// // //   // settings changes. Genuinely never throws - a failed audit write
// // //   // must NEVER block the actual action it's describing (an expense
// // //   // getting logged is more important than the log entry about it
// // //   // succeeding). Callers fire this and move on; errors are only
// // //   // logged server-side.
// // //   async log(params: LogParams): Promise<void> {
// // //     try {
// // //       await AuditLog.create({
// // //         tenantId: params.tenantId,
// // //         locationId: params.locationId ?? null,
// // //         actorId: params.actorId ?? null,
// // //         actorName: params.actorName ?? null,
// // //         actorRole: params.actorRole ?? null,
// // //         action: params.action,
// // //         entityType: params.entityType,
// // //         entityId: params.entityId ?? null,
// // //         summary: params.summary,
// // //         meta: params.meta ?? null,
// // //         ipAddress: params.ipAddress ?? null,
// // //       } as any);
// // //     } catch (err) {
// // //       console.error("[AuditLog] Failed to write entry:", err, params);
// // //     }
// // //   }

// // //   async listLogs(
// // //     creator: CreatorContext,
// // //     filters: {
// // //       locationId?: string;
// // //       action?: AuditAction;
// // //       entityType?: string;
// // //       actorId?: string;
// // //       startDate?: string;
// // //       endDate?: string;
// // //       page?: number;
// // //       pageSize?: number;
// // //     },
// // //   ) {
// // //     if (
// // //       creator.role !== "tenant_super_admin" &&
// // //       creator.role !== "location_admin"
// // //     ) {
// // //       throw new ForbiddenError("You don't have access to the audit log");
// // //     }

// // //     const where: any = { tenantId: creator.tenantId };
// // //     if (creator.role !== "tenant_super_admin") {
// // //       where.locationId = { [Op.in]: [...creator.locationIds, null] };
// // //     } else if (filters.locationId) {
// // //       where.locationId = filters.locationId;
// // //     }

// // //     if (filters.action) where.action = filters.action;
// // //     if (filters.entityType) where.entityType = filters.entityType;
// // //     if (filters.actorId) where.actorId = filters.actorId;

// // //     // FIXED (Phase D1) - three separate issues here, confirmed by
// // //     // reading this block directly before fixing it:
// // //     //  1. defaultStart used to build "1st of the month" from the
// // //     //     SERVER's local date parts (UTC on Railway) - near a month
// // //     //     boundary, IST and UTC can disagree on which month it even
// // //     //     is (e.g. UTC 11pm on the 31st is already the 1st in IST),
// // //     //     silently defaulting to the wrong month's start.
// // //     //  2. filters.startDate, when given, was parsed with a bare
// // //     //     `new Date(dateStr)` - a date-only ISO string like
// // //     //     "2026-10-04" is defined by the JS spec to parse as UTC
// // //     //     midnight, not IST midnight.
// // //     //  3. filters.endDate used the same naive T23:59:59-with-no-
// // //     //     offset pattern fixed everywhere else in this pass.
// // //     const now = new Date();
// // //     const [istYear, istMonth] = istTodayISO().split("-");
// // //     const defaultStart = istStart(`${istYear}-${istMonth}-01`);
// // //     where.createdAt = {
// // //       [Op.between]: [
// // //         filters.startDate ? istStart(filters.startDate) : defaultStart,
// // //         filters.endDate ? istEnd(filters.endDate) : now,
// // //       ],
// // //     };

// // //     const page = filters.page && filters.page > 0 ? filters.page : 1;
// // //     const pageSize =
// // //       filters.pageSize && filters.pageSize > 0 ? filters.pageSize : 25;

// // //     const { rows, count } = await AuditLog.findAndCountAll({
// // //       where,
// // //       include: [{ model: User, as: "actor", attributes: ["id", "name"] }],
// // //       order: [["createdAt", "DESC"]],
// // //       limit: pageSize,
// // //       offset: (page - 1) * pageSize,
// // //     });

// // //     return {
// // //       entries: rows.map((r) => ({
// // //         id: r.id,
// // //         locationId: r.locationId,
// // //         actorId: r.actorId,
// // //         actorName: r.actorName || (r as any).actor?.name || "System",
// // //         actorRole: r.actorRole,
// // //         action: r.action,
// // //         entityType: r.entityType,
// // //         entityId: r.entityId,
// // //         summary: r.summary,
// // //         meta: r.meta,
// // //         createdAt: r.createdAt,
// // //       })),
// // //       pagination: {
// // //         page,
// // //         pageSize,
// // //         total: count,
// // //         totalPages: Math.max(1, Math.ceil(count / pageSize)),
// // //       },
// // //     };
// // //   }
// // // }

// // // export default new AuditLogService();

// // // import { Op } from "sequelize";
// // // import AuditLog, { AuditAction } from "../db/models/auditLog";
// // // import User from "../db/models/user";
// // // import { ForbiddenError } from "../utils/errors/app.error";

// // // interface CreatorContext {
// // //   tenantId: string;
// // //   userId: string;
// // //   role: string;
// // //   locationIds: string[];
// // // }

// // // interface LogParams {
// // //   tenantId: string;
// // //   locationId?: string | null;
// // //   actorId?: string | null;
// // //   actorName?: string | null;
// // //   actorRole?: string | null;
// // //   action: AuditAction;
// // //   entityType: string;
// // //   entityId?: string | null;
// // //   summary: string;
// // //   meta?: Record<string, unknown> | null;
// // //   ipAddress?: string | null;
// // // }

// // // class AuditLogService {
// // //   // The single write path for every audit entry across the app -
// // //   // exports, customer edits, staff changes, permission changes,
// // //   // settings changes. Genuinely never throws - a failed audit write
// // //   // must NEVER block the actual action it's describing (an expense
// // //   // getting logged is more important than the log entry about it
// // //   // succeeding). Callers fire this and move on; errors are only
// // //   // logged server-side.
// // //   async log(params: LogParams): Promise<void> {
// // //     try {
// // //       await AuditLog.create({
// // //         tenantId: params.tenantId,
// // //         locationId: params.locationId ?? null,
// // //         actorId: params.actorId ?? null,
// // //         actorName: params.actorName ?? null,
// // //         actorRole: params.actorRole ?? null,
// // //         action: params.action,
// // //         entityType: params.entityType,
// // //         entityId: params.entityId ?? null,
// // //         summary: params.summary,
// // //         meta: params.meta ?? null,
// // //         ipAddress: params.ipAddress ?? null,
// // //       } as any);
// // //     } catch (err) {
// // //       console.error("[AuditLog] Failed to write entry:", err, params);
// // //     }
// // //   }

// // //   async listLogs(
// // //     creator: CreatorContext,
// // //     filters: {
// // //       locationId?: string;
// // //       action?: AuditAction;
// // //       entityType?: string;
// // //       actorId?: string;
// // //       startDate?: string;
// // //       endDate?: string;
// // //       page?: number;
// // //       pageSize?: number;
// // //     },
// // //   ) {
// // //     if (
// // //       creator.role !== "tenant_super_admin" &&
// // //       creator.role !== "location_admin"
// // //     ) {
// // //       throw new ForbiddenError("You don't have access to the audit log");
// // //     }

// // //     const where: any = { tenantId: creator.tenantId };
// // //     if (creator.role !== "tenant_super_admin") {
// // //       where.locationId = { [Op.in]: [...creator.locationIds, null] };
// // //     } else if (filters.locationId) {
// // //       where.locationId = filters.locationId;
// // //     }

// // //     if (filters.action) where.action = filters.action;
// // //     if (filters.entityType) where.entityType = filters.entityType;
// // //     if (filters.actorId) where.actorId = filters.actorId;

// // //     const now = new Date();
// // //     const defaultStart = new Date(now.getFullYear(), now.getMonth(), 1)
// // //       .toISOString()
// // //       .slice(0, 10);
// // //     where.createdAt = {
// // //       [Op.between]: [
// // //         filters.startDate
// // //           ? new Date(filters.startDate)
// // //           : new Date(defaultStart),
// // //         filters.endDate ? new Date(`${filters.endDate}T23:59:59`) : now,
// // //       ],
// // //     };

// // //     const page = filters.page && filters.page > 0 ? filters.page : 1;
// // //     const pageSize =
// // //       filters.pageSize && filters.pageSize > 0 ? filters.pageSize : 25;

// // //     const { rows, count } = await AuditLog.findAndCountAll({
// // //       where,
// // //       include: [{ model: User, as: "actor", attributes: ["id", "name"] }],
// // //       order: [["createdAt", "DESC"]],
// // //       limit: pageSize,
// // //       offset: (page - 1) * pageSize,
// // //     });

// // //     return {
// // //       entries: rows.map((r) => ({
// // //         id: r.id,
// // //         locationId: r.locationId,
// // //         actorId: r.actorId,
// // //         actorName: r.actorName || (r as any).actor?.name || "System",
// // //         actorRole: r.actorRole,
// // //         action: r.action,
// // //         entityType: r.entityType,
// // //         entityId: r.entityId,
// // //         summary: r.summary,
// // //         meta: r.meta,
// // //         createdAt: r.createdAt,
// // //       })),
// // //       pagination: {
// // //         page,
// // //         pageSize,
// // //         total: count,
// // //         totalPages: Math.max(1, Math.ceil(count / pageSize)),
// // //       },
// // //     };
// // //   }
// // // }

// // // export default new AuditLogService();

// // import { isBranchScopedAdmin } from "../constants/roles.registry";
// // import { Op } from "sequelize";
// // import AuditLog, { AuditAction } from "../db/models/auditLog";
// // import User from "../db/models/user";
// // import { ForbiddenError } from "../utils/errors/app.error";
// // import { istTodayISO, istStart, istEnd } from "../utils/date.util";

// // interface CreatorContext {
// //   tenantId: string;
// //   userId: string;
// //   role: string;
// //   locationIds: string[];
// // }

// // interface LogParams {
// //   tenantId: string;
// //   locationId?: string | null;
// //   actorId?: string | null;
// //   actorName?: string | null;
// //   actorRole?: string | null;
// //   action: AuditAction;
// //   entityType: string;
// //   entityId?: string | null;
// //   summary: string;
// //   meta?: Record<string, unknown> | null;
// //   ipAddress?: string | null;
// // }

// // class AuditLogService {
// //   // The single write path for every audit entry across the app -
// //   // exports, customer edits, staff changes, permission changes,
// //   // settings changes. Genuinely never throws - a failed audit write
// //   // must NEVER block the actual action it's describing (an expense
// //   // getting logged is more important than the log entry about it
// //   // succeeding). Callers fire this and move on; errors are only
// //   // logged server-side.
// //   async log(params: LogParams): Promise<void> {
// //     try {
// //       await AuditLog.create({
// //         tenantId: params.tenantId,
// //         locationId: params.locationId ?? null,
// //         actorId: params.actorId ?? null,
// //         actorName: params.actorName ?? null,
// //         actorRole: params.actorRole ?? null,
// //         action: params.action,
// //         entityType: params.entityType,
// //         entityId: params.entityId ?? null,
// //         summary: params.summary,
// //         meta: params.meta ?? null,
// //         ipAddress: params.ipAddress ?? null,
// //       } as any);
// //     } catch (err) {
// //       console.error("[AuditLog] Failed to write entry:", err, params);
// //     }
// //   }

// //   async listLogs(
// //     creator: CreatorContext,
// //     filters: {
// //       locationId?: string;
// //       action?: AuditAction;
// //       entityType?: string;
// //       actorId?: string;
// //       startDate?: string;
// //       endDate?: string;
// //       page?: number;
// //       pageSize?: number;
// //     },
// //   ) {
// //     if (
// //       creator.role !== "tenant_super_admin" &&
// //       !isBranchScopedAdmin(creator.role)
// //     ) {
// //       throw new ForbiddenError("You don't have access to the audit log");
// //     }

// //     const where: any = { tenantId: creator.tenantId };
// //     if (creator.role !== "tenant_super_admin") {
// //       where.locationId = { [Op.in]: [...creator.locationIds, null] };
// //     } else if (filters.locationId) {
// //       where.locationId = filters.locationId;
// //     }

// //     if (filters.action) where.action = filters.action;
// //     if (filters.entityType) where.entityType = filters.entityType;
// //     if (filters.actorId) where.actorId = filters.actorId;

// //     // FIXED (Phase D1) - three separate issues here, confirmed by
// //     // reading this block directly before fixing it:
// //     //  1. defaultStart used to build "1st of the month" from the
// //     //     SERVER's local date parts (UTC on Railway) - near a month
// //     //     boundary, IST and UTC can disagree on which month it even
// //     //     is (e.g. UTC 11pm on the 31st is already the 1st in IST),
// //     //     silently defaulting to the wrong month's start.
// //     //  2. filters.startDate, when given, was parsed with a bare
// //     //     `new Date(dateStr)` - a date-only ISO string like
// //     //     "2026-10-04" is defined by the JS spec to parse as UTC
// //     //     midnight, not IST midnight.
// //     //  3. filters.endDate used the same naive T23:59:59-with-no-
// //     //     offset pattern fixed everywhere else in this pass.
// //     const now = new Date();
// //     const [istYear, istMonth] = istTodayISO().split("-");
// //     const defaultStart = istStart(`${istYear}-${istMonth}-01`);
// //     where.createdAt = {
// //       [Op.between]: [
// //         filters.startDate ? istStart(filters.startDate) : defaultStart,
// //         filters.endDate ? istEnd(filters.endDate) : now,
// //       ],
// //     };

// //     const page = filters.page && filters.page > 0 ? filters.page : 1;
// //     const pageSize =
// //       filters.pageSize && filters.pageSize > 0 ? filters.pageSize : 25;

// //     const { rows, count } = await AuditLog.findAndCountAll({
// //       where,
// //       include: [{ model: User, as: "actor", attributes: ["id", "name"] }],
// //       order: [["createdAt", "DESC"]],
// //       limit: pageSize,
// //       offset: (page - 1) * pageSize,
// //     });

// //     return {
// //       entries: rows.map((r) => ({
// //         id: r.id,
// //         locationId: r.locationId,
// //         actorId: r.actorId,
// //         actorName: r.actorName || (r as any).actor?.name || "System",
// //         actorRole: r.actorRole,
// //         action: r.action,
// //         entityType: r.entityType,
// //         entityId: r.entityId,
// //         summary: r.summary,
// //         meta: r.meta,
// //         createdAt: r.createdAt,
// //       })),
// //       pagination: {
// //         page,
// //         pageSize,
// //         total: count,
// //         totalPages: Math.max(1, Math.ceil(count / pageSize)),
// //       },
// //     };
// //   }
// // }

// // export default new AuditLogService();

// // import { Op } from "sequelize";
// // import AuditLog, { AuditAction } from "../db/models/auditLog";
// // import User from "../db/models/user";
// // import { ForbiddenError } from "../utils/errors/app.error";

// // interface CreatorContext {
// //   tenantId: string;
// //   userId: string;
// //   role: string;
// //   locationIds: string[];
// // }

// // interface LogParams {
// //   tenantId: string;
// //   locationId?: string | null;
// //   actorId?: string | null;
// //   actorName?: string | null;
// //   actorRole?: string | null;
// //   action: AuditAction;
// //   entityType: string;
// //   entityId?: string | null;
// //   summary: string;
// //   meta?: Record<string, unknown> | null;
// //   ipAddress?: string | null;
// // }

// // class AuditLogService {
// //   // The single write path for every audit entry across the app -
// //   // exports, customer edits, staff changes, permission changes,
// //   // settings changes. Genuinely never throws - a failed audit write
// //   // must NEVER block the actual action it's describing (an expense
// //   // getting logged is more important than the log entry about it
// //   // succeeding). Callers fire this and move on; errors are only
// //   // logged server-side.
// //   async log(params: LogParams): Promise<void> {
// //     try {
// //       await AuditLog.create({
// //         tenantId: params.tenantId,
// //         locationId: params.locationId ?? null,
// //         actorId: params.actorId ?? null,
// //         actorName: params.actorName ?? null,
// //         actorRole: params.actorRole ?? null,
// //         action: params.action,
// //         entityType: params.entityType,
// //         entityId: params.entityId ?? null,
// //         summary: params.summary,
// //         meta: params.meta ?? null,
// //         ipAddress: params.ipAddress ?? null,
// //       } as any);
// //     } catch (err) {
// //       console.error("[AuditLog] Failed to write entry:", err, params);
// //     }
// //   }

// //   async listLogs(
// //     creator: CreatorContext,
// //     filters: {
// //       locationId?: string;
// //       action?: AuditAction;
// //       entityType?: string;
// //       actorId?: string;
// //       startDate?: string;
// //       endDate?: string;
// //       page?: number;
// //       pageSize?: number;
// //     },
// //   ) {
// //     if (
// //       creator.role !== "tenant_super_admin" &&
// //       creator.role !== "location_admin"
// //     ) {
// //       throw new ForbiddenError("You don't have access to the audit log");
// //     }

// //     const where: any = { tenantId: creator.tenantId };
// //     if (creator.role !== "tenant_super_admin") {
// //       where.locationId = { [Op.in]: [...creator.locationIds, null] };
// //     } else if (filters.locationId) {
// //       where.locationId = filters.locationId;
// //     }

// //     if (filters.action) where.action = filters.action;
// //     if (filters.entityType) where.entityType = filters.entityType;
// //     if (filters.actorId) where.actorId = filters.actorId;

// //     const now = new Date();
// //     const defaultStart = new Date(now.getFullYear(), now.getMonth(), 1)
// //       .toISOString()
// //       .slice(0, 10);
// //     where.createdAt = {
// //       [Op.between]: [
// //         filters.startDate
// //           ? new Date(filters.startDate)
// //           : new Date(defaultStart),
// //         filters.endDate ? new Date(`${filters.endDate}T23:59:59`) : now,
// //       ],
// //     };

// //     const page = filters.page && filters.page > 0 ? filters.page : 1;
// //     const pageSize =
// //       filters.pageSize && filters.pageSize > 0 ? filters.pageSize : 25;

// //     const { rows, count } = await AuditLog.findAndCountAll({
// //       where,
// //       include: [{ model: User, as: "actor", attributes: ["id", "name"] }],
// //       order: [["createdAt", "DESC"]],
// //       limit: pageSize,
// //       offset: (page - 1) * pageSize,
// //     });

// //     return {
// //       entries: rows.map((r) => ({
// //         id: r.id,
// //         locationId: r.locationId,
// //         actorId: r.actorId,
// //         actorName: r.actorName || (r as any).actor?.name || "System",
// //         actorRole: r.actorRole,
// //         action: r.action,
// //         entityType: r.entityType,
// //         entityId: r.entityId,
// //         summary: r.summary,
// //         meta: r.meta,
// //         createdAt: r.createdAt,
// //       })),
// //       pagination: {
// //         page,
// //         pageSize,
// //         total: count,
// //         totalPages: Math.max(1, Math.ceil(count / pageSize)),
// //       },
// //     };
// //   }
// // }

// // export default new AuditLogService();

// import { isBranchScopedAdmin } from "../constants/roles.registry";
// import { Op } from "sequelize";
// import AuditLog, { AuditAction } from "../db/models/auditLog";
// import User from "../db/models/user";
// import { ForbiddenError } from "../utils/errors/app.error";
// import { istTodayISO, istStart, istEnd } from "../utils/date.util";

// interface CreatorContext {
//   tenantId: string;
//   userId: string;
//   role: string;
//   locationIds: string[];
// }

// interface LogParams {
//   tenantId: string;
//   locationId?: string | null;
//   actorId?: string | null;
//   actorName?: string | null;
//   actorRole?: string | null;
//   action: AuditAction;
//   entityType: string;
//   entityId?: string | null;
//   summary: string;
//   meta?: Record<string, unknown> | null;
//   ipAddress?: string | null;
// }

// class AuditLogService {
//   // The single write path for every audit entry across the app -
//   // exports, customer edits, staff changes, permission changes,
//   // settings changes. Genuinely never throws - a failed audit write
//   // must NEVER block the actual action it's describing (an expense
//   // getting logged is more important than the log entry about it
//   // succeeding). Callers fire this and move on; errors are only
//   // logged server-side.
//   async log(params: LogParams): Promise<void> {
//     try {
//       await AuditLog.create({
//         tenantId: params.tenantId,
//         locationId: params.locationId ?? null,
//         actorId: params.actorId ?? null,
//         actorName: params.actorName ?? null,
//         actorRole: params.actorRole ?? null,
//         action: params.action,
//         entityType: params.entityType,
//         entityId: params.entityId ?? null,
//         summary: params.summary,
//         meta: params.meta ?? null,
//         ipAddress: params.ipAddress ?? null,
//       } as any);
//     } catch (err) {
//       console.error("[AuditLog] Failed to write entry:", err, params);
//     }
//   }

//   async listLogs(
//     creator: CreatorContext,
//     filters: {
//       locationId?: string;
//       action?: AuditAction;
//       entityType?: string;
//       actorId?: string;
//       startDate?: string;
//       endDate?: string;
//       page?: number;
//       pageSize?: number;
//     },
//   ) {
//     if (
//       creator.role !== "tenant_super_admin" &&
//       !isBranchScopedAdmin(creator.role)
//     ) {
//       throw new ForbiddenError("You don't have access to the audit log");
//     }

//     const where: any = { tenantId: creator.tenantId };
//     if (creator.role !== "tenant_super_admin") {
//       where.locationId = { [Op.in]: [...creator.locationIds, null] };
//     } else if (filters.locationId) {
//       where.locationId = filters.locationId;
//     }

//     if (filters.action) where.action = filters.action;
//     // Staff / permission changes are the Super Admin's business: a branch
//     // manager or Controller sees branch work (parties, packages, devices ...)
//     // but never who edited whose permissions.
//     const OWNER_ONLY_ENTITIES = [
//       "user",
//       "role_permissions",
//       "user_permissions",
//     ];
//     if (creator.role !== "tenant_super_admin") {
//       where.entityType = filters.entityType
//         ? OWNER_ONLY_ENTITIES.includes(filters.entityType)
//           ? "__none__"
//           : filters.entityType
//         : { [Op.notIn]: OWNER_ONLY_ENTITIES };
//     } else if (filters.entityType) {
//       where.entityType = filters.entityType;
//     }
//     if (filters.actorId) where.actorId = filters.actorId;

//     // FIXED (Phase D1) - three separate issues here, confirmed by
//     // reading this block directly before fixing it:
//     //  1. defaultStart used to build "1st of the month" from the
//     //     SERVER's local date parts (UTC on Railway) - near a month
//     //     boundary, IST and UTC can disagree on which month it even
//     //     is (e.g. UTC 11pm on the 31st is already the 1st in IST),
//     //     silently defaulting to the wrong month's start.
//     //  2. filters.startDate, when given, was parsed with a bare
//     //     `new Date(dateStr)` - a date-only ISO string like
//     //     "2026-10-04" is defined by the JS spec to parse as UTC
//     //     midnight, not IST midnight.
//     //  3. filters.endDate used the same naive T23:59:59-with-no-
//     //     offset pattern fixed everywhere else in this pass.
//     const now = new Date();
//     const [istYear, istMonth] = istTodayISO().split("-");
//     const defaultStart = istStart(`${istYear}-${istMonth}-01`);
//     where.createdAt = {
//       [Op.between]: [
//         filters.startDate ? istStart(filters.startDate) : defaultStart,
//         filters.endDate ? istEnd(filters.endDate) : now,
//       ],
//     };

//     const page = filters.page && filters.page > 0 ? filters.page : 1;
//     const pageSize =
//       filters.pageSize && filters.pageSize > 0 ? filters.pageSize : 25;

//     const { rows, count } = await AuditLog.findAndCountAll({
//       where,
//       include: [{ model: User, as: "actor", attributes: ["id", "name"] }],
//       order: [["createdAt", "DESC"]],
//       limit: pageSize,
//       offset: (page - 1) * pageSize,
//     });

//     return {
//       entries: rows.map((r) => ({
//         id: r.id,
//         locationId: r.locationId,
//         actorId: r.actorId,
//         actorName: r.actorName || (r as any).actor?.name || "System",
//         actorRole: r.actorRole,
//         action: r.action,
//         entityType: r.entityType,
//         entityId: r.entityId,
//         summary: r.summary,
//         meta: r.meta,
//         createdAt: r.createdAt,
//       })),
//       pagination: {
//         page,
//         pageSize,
//         total: count,
//         totalPages: Math.max(1, Math.ceil(count / pageSize)),
//       },
//     };
//   }
// }

// export default new AuditLogService();

// import { Op } from "sequelize";
// import AuditLog, { AuditAction } from "../db/models/auditLog";
// import User from "../db/models/user";
// import { ForbiddenError } from "../utils/errors/app.error";

// interface CreatorContext {
//   tenantId: string;
//   userId: string;
//   role: string;
//   locationIds: string[];
// }

// interface LogParams {
//   tenantId: string;
//   locationId?: string | null;
//   actorId?: string | null;
//   actorName?: string | null;
//   actorRole?: string | null;
//   action: AuditAction;
//   entityType: string;
//   entityId?: string | null;
//   summary: string;
//   meta?: Record<string, unknown> | null;
//   ipAddress?: string | null;
// }

// class AuditLogService {
//   // The single write path for every audit entry across the app -
//   // exports, customer edits, staff changes, permission changes,
//   // settings changes. Genuinely never throws - a failed audit write
//   // must NEVER block the actual action it's describing (an expense
//   // getting logged is more important than the log entry about it
//   // succeeding). Callers fire this and move on; errors are only
//   // logged server-side.
//   async log(params: LogParams): Promise<void> {
//     try {
//       await AuditLog.create({
//         tenantId: params.tenantId,
//         locationId: params.locationId ?? null,
//         actorId: params.actorId ?? null,
//         actorName: params.actorName ?? null,
//         actorRole: params.actorRole ?? null,
//         action: params.action,
//         entityType: params.entityType,
//         entityId: params.entityId ?? null,
//         summary: params.summary,
//         meta: params.meta ?? null,
//         ipAddress: params.ipAddress ?? null,
//       } as any);
//     } catch (err) {
//       console.error("[AuditLog] Failed to write entry:", err, params);
//     }
//   }

//   async listLogs(
//     creator: CreatorContext,
//     filters: {
//       locationId?: string;
//       action?: AuditAction;
//       entityType?: string;
//       actorId?: string;
//       startDate?: string;
//       endDate?: string;
//       page?: number;
//       pageSize?: number;
//     },
//   ) {
//     if (
//       creator.role !== "tenant_super_admin" &&
//       creator.role !== "location_admin"
//     ) {
//       throw new ForbiddenError("You don't have access to the audit log");
//     }

//     const where: any = { tenantId: creator.tenantId };
//     if (creator.role !== "tenant_super_admin") {
//       where.locationId = { [Op.in]: [...creator.locationIds, null] };
//     } else if (filters.locationId) {
//       where.locationId = filters.locationId;
//     }

//     if (filters.action) where.action = filters.action;
//     if (filters.entityType) where.entityType = filters.entityType;
//     if (filters.actorId) where.actorId = filters.actorId;

//     const now = new Date();
//     const defaultStart = new Date(now.getFullYear(), now.getMonth(), 1)
//       .toISOString()
//       .slice(0, 10);
//     where.createdAt = {
//       [Op.between]: [
//         filters.startDate
//           ? new Date(filters.startDate)
//           : new Date(defaultStart),
//         filters.endDate ? new Date(`${filters.endDate}T23:59:59`) : now,
//       ],
//     };

//     const page = filters.page && filters.page > 0 ? filters.page : 1;
//     const pageSize =
//       filters.pageSize && filters.pageSize > 0 ? filters.pageSize : 25;

//     const { rows, count } = await AuditLog.findAndCountAll({
//       where,
//       include: [{ model: User, as: "actor", attributes: ["id", "name"] }],
//       order: [["createdAt", "DESC"]],
//       limit: pageSize,
//       offset: (page - 1) * pageSize,
//     });

//     return {
//       entries: rows.map((r) => ({
//         id: r.id,
//         locationId: r.locationId,
//         actorId: r.actorId,
//         actorName: r.actorName || (r as any).actor?.name || "System",
//         actorRole: r.actorRole,
//         action: r.action,
//         entityType: r.entityType,
//         entityId: r.entityId,
//         summary: r.summary,
//         meta: r.meta,
//         createdAt: r.createdAt,
//       })),
//       pagination: {
//         page,
//         pageSize,
//         total: count,
//         totalPages: Math.max(1, Math.ceil(count / pageSize)),
//       },
//     };
//   }
// }

// export default new AuditLogService();

import { isBranchScopedAdmin } from "../constants/roles.registry";
import { Op, literal, where as sqlWhere } from "sequelize";
import AuditLog, { AuditAction } from "../db/models/auditLog";
import User from "../db/models/user";
import { ForbiddenError } from "../utils/errors/app.error";
import { istTodayISO, istStart, istEnd } from "../utils/date.util";

interface CreatorContext {
  tenantId: string;
  userId: string;
  role: string;
  locationIds: string[];
}

interface LogParams {
  tenantId: string;
  locationId?: string | null;
  actorId?: string | null;
  actorName?: string | null;
  actorRole?: string | null;
  action: AuditAction;
  entityType: string;
  entityId?: string | null;
  summary: string;
  meta?: Record<string, unknown> | null;
  ipAddress?: string | null;
}

// meta.event values written by the test-data purge tools.
const PURGE_EVENTS = ["test_data_purged", "test_party_purged"];

class AuditLogService {
  // The single write path for every audit entry across the app -
  // exports, customer edits, staff changes, permission changes,
  // settings changes. Genuinely never throws - a failed audit write
  // must NEVER block the actual action it's describing (an expense
  // getting logged is more important than the log entry about it
  // succeeding). Callers fire this and move on; errors are only
  // logged server-side.
  async log(params: LogParams): Promise<void> {
    try {
      await AuditLog.create({
        tenantId: params.tenantId,
        locationId: params.locationId ?? null,
        actorId: params.actorId ?? null,
        actorName: params.actorName ?? null,
        actorRole: params.actorRole ?? null,
        action: params.action,
        entityType: params.entityType,
        entityId: params.entityId ?? null,
        summary: params.summary,
        meta: params.meta ?? null,
        ipAddress: params.ipAddress ?? null,
      } as any);
    } catch (err) {
      console.error("[AuditLog] Failed to write entry:", err, params);
    }
  }

  async listLogs(
    creator: CreatorContext,
    filters: {
      locationId?: string;
      action?: AuditAction;
      entityType?: string;
      actorId?: string;
      startDate?: string;
      endDate?: string;
      // "only" = show just the clean-up (purge) records. Super Admin only;
      // for everyone else, and by default, purge records are never listed.
      purges?: "only";
      page?: number;
      pageSize?: number;
    },
  ) {
    if (
      creator.role !== "tenant_super_admin" &&
      !isBranchScopedAdmin(creator.role)
    ) {
      throw new ForbiddenError("You don't have access to the audit log");
    }

    const where: any = { tenantId: creator.tenantId };
    if (creator.role !== "tenant_super_admin") {
      where.locationId = { [Op.in]: [...creator.locationIds, null] };
    } else if (filters.locationId) {
      where.locationId = filters.locationId;
    }

    if (filters.action) where.action = filters.action;
    // Staff / permission changes are the Super Admin's business: a branch
    // manager or Controller sees branch work (parties, packages, devices ...)
    // but never who edited whose permissions.
    const OWNER_ONLY_ENTITIES = [
      "user",
      "role_permissions",
      "user_permissions",
    ];
    if (creator.role !== "tenant_super_admin") {
      where.entityType = filters.entityType
        ? OWNER_ONLY_ENTITIES.includes(filters.entityType)
          ? "__none__"
          : filters.entityType
        : { [Op.notIn]: OWNER_ONLY_ENTITIES };
    } else if (filters.entityType) {
      where.entityType = filters.entityType;
    }
    if (filters.actorId) where.actorId = filters.actorId;

    // FIXED (Phase D1) - three separate issues here, confirmed by
    // reading this block directly before fixing it:
    //  1. defaultStart used to build "1st of the month" from the
    //     SERVER's local date parts (UTC on Railway) - near a month
    //     boundary, IST and UTC can disagree on which month it even
    //     is (e.g. UTC 11pm on the 31st is already the 1st in IST),
    //     silently defaulting to the wrong month's start.
    //  2. filters.startDate, when given, was parsed with a bare
    //     `new Date(dateStr)` - a date-only ISO string like
    //     "2026-10-04" is defined by the JS spec to parse as UTC
    //     midnight, not IST midnight.
    //  3. filters.endDate used the same naive T23:59:59-with-no-
    //     offset pattern fixed everywhere else in this pass.
    const now = new Date();
    const [istYear, istMonth] = istTodayISO().split("-");
    const defaultStart = istStart(`${istYear}-${istMonth}-01`);
    where.createdAt = {
      [Op.between]: [
        filters.startDate ? istStart(filters.startDate) : defaultStart,
        filters.endDate ? istEnd(filters.endDate) : now,
      ],
    };

    // Test-data clean-ups ("purges") are housekeeping, not day-to-day activity:
    // hidden unless the Super Admin explicitly asks for them.
    // The JSON path is built with CHAR(36) ("$") on purpose: a literal "$" in
    // a Sequelize query string gets escaped to "$$" and the path breaks.
    // USING utf8mb4 makes it a normal text path (CHAR() alone is binary).
    const eventOf = literal(
      "JSON_UNQUOTE(JSON_EXTRACT(`meta`, CONCAT(CHAR(36 USING utf8mb4), '.event')))",
    );
    const wantPurges =
      filters.purges === "only" && creator.role === "tenant_super_admin";
    const purgeFilter = wantPurges
      ? sqlWhere(eventOf, { [Op.in]: PURGE_EVENTS })
      : {
          [Op.or]: [
            sqlWhere(eventOf, { [Op.is]: null }),
            sqlWhere(eventOf, { [Op.notIn]: PURGE_EVENTS }),
          ],
        };
    where[Op.and] = [purgeFilter];

    const page = filters.page && filters.page > 0 ? filters.page : 1;
    const pageSize =
      filters.pageSize && filters.pageSize > 0 ? filters.pageSize : 25;

    const { rows, count } = await AuditLog.findAndCountAll({
      where,
      include: [{ model: User, as: "actor", attributes: ["id", "name"] }],
      order: [["createdAt", "DESC"]],
      limit: pageSize,
      offset: (page - 1) * pageSize,
    });

    return {
      entries: rows.map((r) => ({
        id: r.id,
        locationId: r.locationId,
        actorId: r.actorId,
        actorName: r.actorName || (r as any).actor?.name || "System",
        actorRole: r.actorRole,
        action: r.action,
        entityType: r.entityType,
        entityId: r.entityId,
        summary: r.summary,
        meta: r.meta,
        createdAt: r.createdAt,
      })),
      pagination: {
        page,
        pageSize,
        total: count,
        totalPages: Math.max(1, Math.ceil(count / pageSize)),
      },
    };
  }
}

export default new AuditLogService();
