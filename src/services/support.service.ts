// // // import { Op, QueryTypes, Transaction } from "sequelize";
// // // import sequelize from "../db/models/sequelize";
// // // import SupportTicket from "../db/models/supportTicket";
// // // import SupportTicketMessage from "../db/models/supportTicketMessage";
// // // import SupportFile from "../db/models/supportFile";
// // // import permissionsService from "./permissions.service";
// // // import notificationService from "./notification.service";
// // // import supportDirectory from "./supportDirectory.service";
// // // import supportFileService from "./supportFile.service";
// // // import supportStorage from "./supportStorage.service";
// // // import {
// // //   ACTIVE_TICKET_STATUSES,
// // //   OVERDUE_HOURS,
// // //   TICKET_CATEGORIES,
// // //   TICKET_PRIORITIES,
// // //   TICKET_STATUSES,
// // //   TicketCategory,
// // //   TicketPriority,
// // //   TicketStatus,
// // // } from "../constants/support.constants";
// // // import {
// // //   BadRequestError,
// // //   ForbiddenError,
// // //   NotFoundError,
// // // } from "../utils/errors/app.error";

// // // /* ------------------------------------------------------------------ */
// // // /* shapes                                                              */
// // // /* ------------------------------------------------------------------ */

// // // export interface ClientActor {
// // //   id: string;
// // //   tenantId: string;
// // //   role: string;
// // //   locationIds: string[];
// // // }
// // // export interface StaffActor {
// // //   id: string;
// // //   role: string;
// // // }

// // // const CLIENT_FILE_BASE = "/support";
// // // const STAFF_FILE_BASE = "/platform-support";

// // // export const CANNED_REPLIES = [
// // //   {
// // //     id: "ack",
// // //     title: "We're on it",
// // //     body: "Thanks for reaching out - we've received your request and are looking into it now. We'll update you here shortly.",
// // //   },
// // //   {
// // //     id: "more-info",
// // //     title: "Need more details",
// // //     body: "To help us fix this quickly, could you please share a screenshot of the screen and tell us roughly when it started happening?",
// // //   },
// // //   {
// // //     id: "restart",
// // //     title: "Please restart the app",
// // //     body: "Could you please close the GameOn app completely, open it again and let us know if the problem is still there?",
// // //   },
// // //   {
// // //     id: "update",
// // //     title: "Update the app",
// // //     body: "Please update to the latest version of the GameOn app (Settings → About) and check again. If it still happens, reply here and we'll take a closer look.",
// // //   },
// // //   {
// // //     id: "live",
// // //     title: "Ask for live help",
// // //     body: "If you're comfortable with it, we can take a look at your screen together. We'll send a live-access request - you stay in control and can end it at any moment.",
// // //   },
// // //   {
// // //     id: "resolved",
// // //     title: "Marking as resolved",
// // //     body: "We've fixed this on our side. Please check and reply here if anything still looks wrong - otherwise we'll close this ticket in a few days.",
// // //   },
// // // ];

// // // const OVERDUE_SQL = `(
// // //   t.status IN ('open','in_progress')
// // //   AND (t.last_support_message_at IS NULL OR t.last_support_message_at < t.last_client_message_at)
// // //   AND TIMESTAMPDIFF(HOUR, COALESCE(t.last_client_message_at, t.created_at), NOW()) >=
// // //       CASE t.priority WHEN 'urgent' THEN ${OVERDUE_HOURS.urgent} WHEN 'high' THEN ${OVERDUE_HOURS.high}
// // //                       WHEN 'normal' THEN ${OVERDUE_HOURS.normal} ELSE ${OVERDUE_HOURS.low} END
// // // )`;

// // // const ticketCode = (no: number) => `TKT-${String(no).padStart(4, "0")}`;
// // // const clip = (s: unknown, n: number) =>
// // //   typeof s === "string" ? s.trim().slice(0, n) : "";

// // // function pageOpts(q: { page?: any; limit?: any }) {
// // //   const limit = Math.min(Math.max(Number(q.limit) || 20, 1), 50);
// // //   const page = Math.max(Number(q.page) || 1, 1);
// // //   return { limit, page, offset: (page - 1) * limit };
// // // }

// // // /** Only these, only short - the browser/app tells us where the problem is. */
// // // function cleanContext(raw: any, role: string) {
// // //   const c = raw && typeof raw === "object" ? raw : {};
// // //   return {
// // //     appVersion: clip(c.appVersion, 40) || null,
// // //     platform: c.platform === "desktop" ? "desktop" : "web",
// // //     os: clip(c.os, 80) || null,
// // //     browser: clip(c.browser, 160) || null,
// // //     page: clip(c.page, 160) || null,
// // //     screen: clip(c.screen, 20) || null,
// // //     timezone: clip(c.timezone, 60) || null,
// // //     role,
// // //   };
// // // }

// // // class SupportService {
// // //   /* ================================================================ */
// // //   /* CLIENT SIDE                                                       */
// // //   /* ================================================================ */

// // //   private async canCreate(a: ClientActor) {
// // //     return permissionsService.can(a.tenantId, a.role, "support.create", a.id);
// // //   }
// // //   private async canViewAll(a: ClientActor) {
// // //     return permissionsService.can(a.tenantId, a.role, "support.view_all", a.id);
// // //   }

// // //   /** The tickets this person may see (own, or their branches', or all for an owner). */
// // //   private async visibilityWhere(a: ClientActor) {
// // //     if (a.role === "tenant_super_admin") return { tenantId: a.tenantId };
// // //     const create = await this.canCreate(a);
// // //     const viewAll = await this.canViewAll(a);
// // //     if (!create && !viewAll) {
// // //       throw new ForbiddenError("You don't have access to Help & Support.");
// // //     }
// // //     if (viewAll) {
// // //       const or: any[] = [{ createdBy: a.id }];
// // //       if (a.locationIds.length)
// // //         or.push({ locationId: { [Op.in]: a.locationIds } });
// // //       return { tenantId: a.tenantId, [Op.or]: or };
// // //     }
// // //     return { tenantId: a.tenantId, createdBy: a.id };
// // //   }

// // //   private async loadVisibleTicket(a: ClientActor, id: string) {
// // //     const where = await this.visibilityWhere(a);
// // //     const t = await SupportTicket.findOne({ where: { ...where, id } as any });
// // //     if (!t) throw new NotFoundError("Ticket not found");
// // //     return t;
// // //   }

// // //   private async serializeTickets(rows: SupportTicket[]) {
// // //     const locIds = Array.from(
// // //       new Set(rows.map((r) => r.locationId).filter(Boolean)),
// // //     ) as string[];
// // //     const names: Record<string, string> = {};
// // //     if (locIds.length) {
// // //       const locs = await sequelize.query<{ id: string; name: string }>(
// // //         `SELECT id, name FROM locations WHERE id IN (:ids)`,
// // //         { replacements: { ids: locIds }, type: QueryTypes.SELECT },
// // //       );
// // //       for (const l of locs) names[l.id] = l.name;
// // //     }
// // //     return rows.map((r) => ({
// // //       id: r.id,
// // //       ticketNo: r.ticketNo,
// // //       code: ticketCode(r.ticketNo),
// // //       subject: r.subject,
// // //       category: r.category,
// // //       priority: r.priority,
// // //       status: r.status,
// // //       locationId: r.locationId,
// // //       locationName: r.locationId ? names[r.locationId] || null : null,
// // //       createdBy: r.createdBy,
// // //       createdByName: r.createdByName,
// // //       assignedToName: r.assignedToName,
// // //       lastMessageAt: r.lastMessageAt,
// // //       lastSupportMessageAt: r.lastSupportMessageAt,
// // //       resolvedAt: r.resolvedAt,
// // //       createdAt: r.createdAt,
// // //     }));
// // //   }

// // //   async createTicket(a: ClientActor, input: any, files: Express.Multer.File[]) {
// // //     if (!(await this.canCreate(a))) {
// // //       throw new ForbiddenError(
// // //         "You don't have permission to raise support tickets.",
// // //       );
// // //     }
// // //     const subject = clip(input.subject, 160);
// // //     const body = clip(input.description ?? input.body, 5000);
// // //     if (subject.length < 4)
// // //       throw new BadRequestError(
// // //         "Please write a short subject (at least 4 characters).",
// // //       );
// // //     if (body.length < 10)
// // //       throw new BadRequestError(
// // //         "Please describe the problem (at least 10 characters).",
// // //       );
// // //     const category: TicketCategory = TICKET_CATEGORIES.includes(input.category)
// // //       ? input.category
// // //       : "other";
// // //     const priority: TicketPriority = TICKET_PRIORITIES.includes(input.priority)
// // //       ? input.priority
// // //       : "normal";

// // //     let locationId: string | null = clip(input.locationId, 36) || null;
// // //     if (a.role === "tenant_super_admin") {
// // //       if (locationId) {
// // //         const ok = await sequelize.query(
// // //           `SELECT id FROM locations WHERE id = :id AND tenant_id = :t LIMIT 1`,
// // //           {
// // //             replacements: { id: locationId, t: a.tenantId },
// // //             type: QueryTypes.SELECT,
// // //           },
// // //         );
// // //         if (!ok.length)
// // //           throw new BadRequestError(
// // //             "That branch does not belong to your account.",
// // //           );
// // //       }
// // //     } else {
// // //       if (locationId && !a.locationIds.includes(locationId)) {
// // //         throw new ForbiddenError(
// // //           "You can only raise tickets for your own branch.",
// // //         );
// // //       }
// // //       if (!locationId) locationId = a.locationIds[0] ?? null;
// // //     }

// // //     const name = await supportDirectory.getUserName(a.id);
// // //     const now = new Date();

// // //     const { ticket, message } = await sequelize.transaction(
// // //       async (tx: Transaction) => {
// // //         const ticket = await SupportTicket.create(
// // //           {
// // //             tenantId: a.tenantId,
// // //             locationId,
// // //             createdBy: a.id,
// // //             createdByName: name,
// // //             createdByRole: a.role,
// // //             subject,
// // //             category,
// // //             priority,
// // //             status: "open",
// // //             context: cleanContext(input.context, a.role),
// // //             lastMessageAt: now,
// // //             lastClientMessageAt: now,
// // //           },
// // //           { transaction: tx },
// // //         );
// // //         const message = await SupportTicketMessage.create(
// // //           {
// // //             ticketId: ticket.id,
// // //             tenantId: a.tenantId,
// // //             authorType: "client",
// // //             authorId: a.id,
// // //             authorName: name,
// // //             body,
// // //           },
// // //           { transaction: tx },
// // //         );
// // //         return { ticket, message };
// // //       },
// // //     );

// // //     try {
// // //       await supportFileService.saveAll(files, {
// // //         tenantId: a.tenantId,
// // //         ticketId: ticket.id,
// // //         messageId: message.id,
// // //         direction: "client_to_support",
// // //         actor: { id: a.id, name },
// // //       });
// // //     } catch (err) {
// // //       // Nothing half-made: remove the ticket if the attachments were rejected.
// // //       await SupportTicketMessage.destroy({ where: { ticketId: ticket.id } });
// // //       await ticket.destroy();
// // //       throw err;
// // //     }

// // //     const tenant = await supportDirectory.getTenantInfo(a.tenantId);
// // //     const staff = await notificationService.supportStaffIds();
// // //     await notificationService.notify({
// // //       userIds: staff,
// // //       tenantId: null,
// // //       eventKey: "ticket.created",
// // //       title: `New ticket ${ticketCode(ticket.ticketNo)}: ${subject}`,
// // //       body: `${tenant?.name ?? "A client"} - ${name} (${priority} priority)`,
// // //       link: `/platform/support/${ticket.id}`,
// // //       entityType: "ticket",
// // //       entityId: ticket.id,
// // //       email: process.env.SUPPORT_NOTIFY_EMAILS
// // //         ? {
// // //             to: process.env.SUPPORT_NOTIFY_EMAILS.split(",").map((s) =>
// // //               s.trim(),
// // //             ),
// // //           }
// // //         : null,
// // //     });

// // //     return this.getTicketForClient(a, ticket.id);
// // //   }

// // //   /** What the "New ticket" form needs: allowed actions, branches, limits. */
// // //   async clientMeta(a: ClientActor) {
// // //     const canCreate =
// // //       a.role === "tenant_super_admin" || (await this.canCreate(a));
// // //     const canViewAll =
// // //       a.role === "tenant_super_admin" || (await this.canViewAll(a));
// // //     const canApproveLive =
// // //       a.role === "tenant_super_admin" ||
// // //       (await permissionsService.can(
// // //         a.tenantId,
// // //         a.role,
// // //         "liveaccess.approve",
// // //         a.id,
// // //       ));
// // //     const rows =
// // //       a.role === "tenant_super_admin"
// // //         ? await sequelize.query<{ id: string; name: string }>(
// // //             `SELECT id, name FROM locations WHERE tenant_id = :t AND status = 'active' ORDER BY name`,
// // //             { replacements: { t: a.tenantId }, type: QueryTypes.SELECT },
// // //           )
// // //         : a.locationIds.length
// // //           ? await sequelize.query<{ id: string; name: string }>(
// // //               `SELECT id, name FROM locations WHERE tenant_id = :t AND id IN (:ids) ORDER BY name`,
// // //               {
// // //                 replacements: { t: a.tenantId, ids: a.locationIds },
// // //                 type: QueryTypes.SELECT,
// // //               },
// // //             )
// // //           : [];
// // //     return {
// // //       canCreate,
// // //       canViewAll,
// // //       canApproveLive,
// // //       locations: rows,
// // //       categories: TICKET_CATEGORIES,
// // //       priorities: TICKET_PRIORITIES,
// // //       limits: {
// // //         maxFiles: 5,
// // //         maxFileMb: 10,
// // //         types: ["JPG", "PNG", "WEBP", "GIF", "PDF"],
// // //       },
// // //     };
// // //   }

// // //   async listForClient(a: ClientActor, q: any) {
// // //     const base = await this.visibilityWhere(a);
// // //     const where: any = { ...base };
// // //     if (q.status && TICKET_STATUSES.includes(q.status)) where.status = q.status;
// // //     else if (q.status === "active")
// // //       where.status = { [Op.in]: ACTIVE_TICKET_STATUSES };
// // //     if (q.mine === "1" || q.mine === "true") {
// // //       delete where[Op.or];
// // //       where.createdBy = a.id;
// // //     }
// // //     const { limit, page, offset } = pageOpts(q);
// // //     const { rows, count } = await SupportTicket.findAndCountAll({
// // //       where,
// // //       order: [["lastMessageAt", "DESC"]],
// // //       limit,
// // //       offset,
// // //     });

// // //     const counts = (await SupportTicket.findAll({
// // //       where: base as any,
// // //       attributes: ["status", [sequelize.fn("COUNT", sequelize.col("id")), "n"]],
// // //       group: ["status"],
// // //       raw: true,
// // //     })) as unknown as { status: TicketStatus; n: string }[];
// // //     const summary: Record<string, number> = {
// // //       open: 0,
// // //       in_progress: 0,
// // //       waiting_on_client: 0,
// // //       resolved: 0,
// // //       closed: 0,
// // //     };
// // //     for (const c of counts) summary[c.status] = Number(c.n);

// // //     return {
// // //       items: await this.serializeTickets(rows),
// // //       total: count,
// // //       page,
// // //       limit,
// // //       summary,
// // //       canCreate: await this.canCreate(a),
// // //     };
// // //   }

// // //   private async loadMessages(
// // //     ticketId: string,
// // //     includeInternal: boolean,
// // //     fileBase: string,
// // //   ) {
// // //     const msgs = await SupportTicketMessage.findAll({
// // //       where: { ticketId, ...(includeInternal ? {} : { isInternal: false }) },
// // //       order: [["createdAt", "ASC"]],
// // //     });
// // //     const files = await SupportFile.findAll({ where: { ticketId } });
// // //     const byMsg = new Map<string, any[]>();
// // //     for (const f of files) {
// // //       const list = byMsg.get(f.messageId || "") ?? [];
// // //       list.push(supportFileService.serialize(f, fileBase));
// // //       byMsg.set(f.messageId || "", list);
// // //     }
// // //     return msgs.map((m) => ({
// // //       id: m.id,
// // //       authorType: m.authorType,
// // //       authorName: m.authorName,
// // //       body: m.body,
// // //       isInternal: m.isInternal,
// // //       createdAt: m.createdAt,
// // //       files: byMsg.get(m.id) ?? [],
// // //     }));
// // //   }

// // //   async getTicketForClient(a: ClientActor, id: string) {
// // //     const t = await this.loadVisibleTicket(a, id);
// // //     const [ticket] = await this.serializeTickets([t]);
// // //     const liveRows = await sequelize.query<any>(
// // //       `SELECT id, status, mode, reason, requested_by_name AS requestedByName,
// // //               request_expires_at AS requestExpiresAt, approved_until AS approvedUntil,
// // //               duration_minutes AS durationMinutes, ends_at AS endsAt
// // //          FROM live_access_sessions
// // //         WHERE ticket_id = :id AND tenant_id = :t
// // //           AND ((status = 'requested' AND request_expires_at > NOW())
// // //             OR (status = 'approved' AND approved_until > NOW())
// // //             OR (status = 'active' AND ends_at > NOW()))
// // //         ORDER BY requested_at DESC LIMIT 1`,
// // //       { replacements: { id: t.id, t: a.tenantId }, type: QueryTypes.SELECT },
// // //     );
// // //     const canApproveLive =
// // //       a.role === "tenant_super_admin" ||
// // //       (await permissionsService.can(
// // //         a.tenantId,
// // //         a.role,
// // //         "liveaccess.approve",
// // //         a.id,
// // //       ));
// // //     const canReply =
// // //       t.status !== "closed" &&
// // //       (t.createdBy === a.id ||
// // //         a.role === "tenant_super_admin" ||
// // //         (await this.canViewAll(a)));
// // //     return {
// // //       ...ticket,
// // //       context: t.context,
// // //       canReply,
// // //       liveSession: liveRows[0]
// // //         ? { ...liveRows[0], canApprove: canApproveLive }
// // //         : null,
// // //       canClose: t.status !== "closed" && canReply,
// // //       canReopen: t.status === "resolved" || t.status === "closed",
// // //       messages: await this.loadMessages(t.id, false, CLIENT_FILE_BASE),
// // //     };
// // //   }

// // //   async replyAsClient(
// // //     a: ClientActor,
// // //     id: string,
// // //     input: any,
// // //     files: Express.Multer.File[],
// // //   ) {
// // //     const t = await this.loadVisibleTicket(a, id);
// // //     const body = clip(input.body, 5000);
// // //     if (!body && !files.length)
// // //       throw new BadRequestError("Write a message or attach a file.");
// // //     if (t.status === "closed") {
// // //       throw new BadRequestError(
// // //         "This ticket is closed. Please reopen it or raise a new ticket.",
// // //       );
// // //     }
// // //     if (
// // //       !(
// // //         t.createdBy === a.id ||
// // //         a.role === "tenant_super_admin" ||
// // //         (await this.canViewAll(a))
// // //       )
// // //     ) {
// // //       throw new ForbiddenError("You can't reply to this ticket.");
// // //     }
// // //     const name = await supportDirectory.getUserName(a.id);
// // //     const now = new Date();
// // //     const message = await SupportTicketMessage.create({
// // //       ticketId: t.id,
// // //       tenantId: t.tenantId,
// // //       authorType: "client",
// // //       authorId: a.id,
// // //       authorName: name,
// // //       body: body || "(attachment)",
// // //     });
// // //     try {
// // //       await supportFileService.saveAll(files, {
// // //         tenantId: t.tenantId,
// // //         ticketId: t.id,
// // //         messageId: message.id,
// // //         direction: "client_to_support",
// // //         actor: { id: a.id, name },
// // //       });
// // //     } catch (err) {
// // //       await message.destroy();
// // //       throw err;
// // //     }
// // //     const reopened = t.status === "resolved";
// // //     await t.update({
// // //       status:
// // //         reopened || t.status === "waiting_on_client"
// // //           ? t.assignedTo
// // //             ? "in_progress"
// // //             : "open"
// // //           : t.status,
// // //       lastMessageAt: now,
// // //       lastClientMessageAt: now,
// // //       resolvedAt: reopened ? null : t.resolvedAt,
// // //     });
// // //     await this.notifyStaffOfClientReply(t, name, reopened, body);
// // //     return this.getTicketForClient(a, t.id);
// // //   }

// // //   private async notifyStaffOfClientReply(
// // //     t: SupportTicket,
// // //     name: string,
// // //     reopened: boolean,
// // //     body: string,
// // //   ) {
// // //     const recipients = t.assignedTo
// // //       ? [t.assignedTo]
// // //       : await notificationService.supportStaffIds();
// // //     await notificationService.notify({
// // //       userIds: recipients,
// // //       tenantId: null,
// // //       eventKey: reopened ? "ticket.reopened" : "ticket.client_replied",
// // //       title: `${reopened ? "Reopened" : "Reply"} on ${ticketCode(t.ticketNo)}: ${t.subject}`,
// // //       body: `${name}: ${body.slice(0, 160)}`,
// // //       link: `/platform/support/${t.id}`,
// // //       entityType: "ticket",
// // //       entityId: t.id,
// // //     });
// // //   }

// // //   async closeAsClient(a: ClientActor, id: string) {
// // //     const t = await this.loadVisibleTicket(a, id);
// // //     if (t.status === "closed") return this.getTicketForClient(a, id);
// // //     if (
// // //       !(
// // //         t.createdBy === a.id ||
// // //         a.role === "tenant_super_admin" ||
// // //         (await this.canViewAll(a))
// // //       )
// // //     ) {
// // //       throw new ForbiddenError("You can't close this ticket.");
// // //     }
// // //     const name = await supportDirectory.getUserName(a.id);
// // //     await t.update({
// // //       status: "closed",
// // //       closedAt: new Date(),
// // //       resolvedAt: t.resolvedAt ?? new Date(),
// // //     });
// // //     await this.systemMessage(
// // //       t,
// // //       `${name} marked this ticket as solved and closed it.`,
// // //     );
// // //     return this.getTicketForClient(a, id);
// // //   }

// // //   async reopenAsClient(a: ClientActor, id: string) {
// // //     const t = await this.loadVisibleTicket(a, id);
// // //     if (t.status !== "resolved" && t.status !== "closed") {
// // //       throw new BadRequestError("This ticket is already open.");
// // //     }
// // //     const name = await supportDirectory.getUserName(a.id);
// // //     await t.update({
// // //       status: t.assignedTo ? "in_progress" : "open",
// // //       resolvedAt: null,
// // //       closedAt: null,
// // //       lastMessageAt: new Date(),
// // //       lastClientMessageAt: new Date(),
// // //     });
// // //     await this.systemMessage(t, `${name} reopened this ticket.`);
// // //     await this.notifyStaffOfClientReply(
// // //       t,
// // //       name,
// // //       true,
// // //       "Ticket reopened by the client.",
// // //     );
// // //     return this.getTicketForClient(a, id);
// // //   }

// // //   private async systemMessage(
// // //     t: SupportTicket,
// // //     body: string,
// // //     internal = false,
// // //   ) {
// // //     await SupportTicketMessage.create({
// // //       ticketId: t.id,
// // //       tenantId: t.tenantId,
// // //       authorType: "system",
// // //       authorId: null,
// // //       authorName: "System",
// // //       body,
// // //       isInternal: internal,
// // //     });
// // //   }

// // //   /** People on the client side who should hear about this ticket. */
// // //   private async clientAudience(t: SupportTicket): Promise<string[]> {
// // //     const ids = new Set<string>([t.createdBy]);
// // //     for (const id of await supportDirectory.getBranchTicketViewerIds(
// // //       t.tenantId,
// // //       t.locationId,
// // //     ))
// // //       ids.add(id);
// // //     return [...ids];
// // //   }

// // //   private async clientEmail(t: SupportTicket) {
// // //     const info = await supportDirectory.getTenantInfo(t.tenantId);
// // //     const to = info?.billingEmail ? [info.billingEmail] : [];
// // //     return to.length ? { to, ctaLabel: "Open ticket" } : null;
// // //   }

// // //   async openFileForClient(a: ClientActor, fileId: string) {
// // //     const f = await SupportFile.findOne({
// // //       where: { id: fileId, tenantId: a.tenantId },
// // //     });
// // //     if (!f || !f.ticketId) throw new NotFoundError("File not found");
// // //     await this.loadVisibleTicket(a, f.ticketId); // same visibility rules as the ticket
// // //     return this.openFile(f);
// // //   }

// // //   async openFileForStaff(fileId: string) {
// // //     const f = await SupportFile.findByPk(fileId);
// // //     if (!f) throw new NotFoundError("File not found");
// // //     return this.openFile(f);
// // //   }

// // //   private async openFile(f: SupportFile) {
// // //     if (!supportFileService.isAvailable(f)) {
// // //       throw new NotFoundError("This file is no longer available.");
// // //     }
// // //     if (!f.downloadedAt) await f.update({ downloadedAt: new Date() });
// // //     return { file: f, stream: await supportStorage.get(f.storageKey) };
// // //   }

// // //   /* ================================================================ */
// // //   /* PLATFORM (SUPPORT TEAM) SIDE                                      */
// // //   /* ================================================================ */

// // //   async staffCounters(staff: StaffActor) {
// // //     const rows = await sequelize.query<any>(
// // //       `SELECT
// // //          SUM(t.status = 'open') AS open,
// // //          SUM(t.status = 'in_progress') AS inProgress,
// // //          SUM(t.status = 'waiting_on_client') AS waiting,
// // //          SUM(t.status IN ('open','in_progress','waiting_on_client') AND t.assigned_to IS NULL) AS unassigned,
// // //          SUM(t.status IN ('open','in_progress','waiting_on_client') AND t.assigned_to = :me) AS mine,
// // //          SUM(${OVERDUE_SQL}) AS overdue,
// // //          SUM(t.status = 'resolved') AS resolved
// // //        FROM support_tickets t`,
// // //       { replacements: { me: staff.id }, type: QueryTypes.SELECT },
// // //     );
// // //     const r = rows[0] || {};
// // //     const n = (v: any) => Number(v) || 0;
// // //     return {
// // //       open: n(r.open),
// // //       inProgress: n(r.inProgress),
// // //       waiting: n(r.waiting),
// // //       unassigned: n(r.unassigned),
// // //       mine: n(r.mine),
// // //       overdue: n(r.overdue),
// // //       resolved: n(r.resolved),
// // //     };
// // //   }

// // //   async listForStaff(staff: StaffActor, q: any) {
// // //     const where: string[] = ["1=1"];
// // //     const rep: any = { me: staff.id };
// // //     if (q.status === "active")
// // //       where.push("t.status IN ('open','in_progress','waiting_on_client')");
// // //     else if (TICKET_STATUSES.includes(q.status)) {
// // //       where.push("t.status = :status");
// // //       rep.status = q.status;
// // //     }
// // //     if (TICKET_PRIORITIES.includes(q.priority)) {
// // //       where.push("t.priority = :priority");
// // //       rep.priority = q.priority;
// // //     }
// // //     if (TICKET_CATEGORIES.includes(q.category)) {
// // //       where.push("t.category = :category");
// // //       rep.category = q.category;
// // //     }
// // //     if (q.tenantId) {
// // //       where.push("t.tenant_id = :tenantId");
// // //       rep.tenantId = String(q.tenantId);
// // //     }
// // //     if (q.assigned === "me") where.push("t.assigned_to = :me");
// // //     else if (q.assigned === "unassigned") where.push("t.assigned_to IS NULL");
// // //     else if (q.assigned && q.assigned !== "any") {
// // //       where.push("t.assigned_to = :assignee");
// // //       rep.assignee = String(q.assigned);
// // //     }
// // //     if (q.overdue === "1" || q.overdue === "true") where.push(OVERDUE_SQL);
// // //     const search = clip(q.q, 80);
// // //     if (search) {
// // //       where.push(
// // //         "(t.subject LIKE :like OR ten.name LIKE :like OR t.created_by_name LIKE :like OR t.ticket_no = :num)",
// // //       );
// // //       rep.like = `%${search.replace(/[%_]/g, "")}%`;
// // //       rep.num = Number(search.replace(/\D/g, "")) || -1;
// // //     }
// // //     const { limit, page, offset } = pageOpts(q);
// // //     rep.limit = limit;
// // //     rep.offset = offset;
// // //     const order =
// // //       q.sort === "recent"
// // //         ? "t.last_message_at DESC"
// // //         : "FIELD(t.status,'open','in_progress','waiting_on_client','resolved','closed'), FIELD(t.priority,'urgent','high','normal','low'), t.last_message_at DESC";

// // //     const from = `FROM support_tickets t
// // //        JOIN tenants ten ON ten.id = t.tenant_id
// // //        LEFT JOIN locations loc ON loc.id = t.location_id
// // //       WHERE ${where.join(" AND ")}`;
// // //     const items = await sequelize.query<any>(
// // //       `SELECT t.id, t.ticket_no AS ticketNo, t.subject, t.category, t.priority, t.status,
// // //               t.tenant_id AS tenantId, ten.name AS tenantName, t.location_id AS locationId,
// // //               loc.name AS locationName, t.created_by_name AS createdByName,
// // //               t.created_by_role AS createdByRole, t.assigned_to AS assignedTo,
// // //               t.assigned_to_name AS assignedToName, t.last_message_at AS lastMessageAt,
// // //               t.last_client_message_at AS lastClientMessageAt,
// // //               t.last_support_message_at AS lastSupportMessageAt, t.created_at AS createdAt,
// // //               ${OVERDUE_SQL} AS overdue
// // //          ${from} ORDER BY ${order} LIMIT :limit OFFSET :offset`,
// // //       { replacements: rep, type: QueryTypes.SELECT },
// // //     );
// // //     const total = await sequelize.query<{ n: number }>(
// // //       `SELECT COUNT(*) AS n ${from}`,
// // //       { replacements: rep, type: QueryTypes.SELECT },
// // //     );
// // //     return {
// // //       items: items.map((r) => ({
// // //         ...r,
// // //         code: ticketCode(r.ticketNo),
// // //         overdue: !!Number(r.overdue),
// // //       })),
// // //       total: Number(total[0]?.n) || 0,
// // //       page,
// // //       limit,
// // //     };
// // //   }

// // //   async getForStaff(staff: StaffActor, id: string) {
// // //     const t = await SupportTicket.findByPk(id);
// // //     if (!t) throw new NotFoundError("Ticket not found");
// // //     const [tenant, locationName, live] = await Promise.all([
// // //       supportDirectory.getTenantInfo(t.tenantId),
// // //       supportDirectory.getLocationName(t.locationId),
// // //       sequelize.query(
// // //         `SELECT id, status, mode FROM live_access_sessions
// // //           WHERE ticket_id = :id AND status IN ('requested','approved','active')
// // //           ORDER BY requested_at DESC LIMIT 1`,
// // //         { replacements: { id }, type: QueryTypes.SELECT },
// // //       ),
// // //     ]);
// // //     const [base] = await this.serializeTickets([t]);
// // //     return {
// // //       ...base,
// // //       context: t.context,
// // //       assignedTo: t.assignedTo,
// // //       firstResponseAt: t.firstResponseAt,
// // //       lastClientMessageAt: t.lastClientMessageAt,
// // //       closedAt: t.closedAt,
// // //       tenant: tenant && {
// // //         id: tenant.id,
// // //         name: tenant.name,
// // //         plan: tenant.plan,
// // //         status: tenant.status,
// // //         supportEmail: tenant.supportEmail,
// // //       },
// // //       locationName,
// // //       openLiveSession: (live as any[])[0] || null,
// // //       messages: await this.loadMessages(t.id, true, STAFF_FILE_BASE),
// // //     };
// // //   }

// // //   async replyAsStaff(
// // //     staff: StaffActor,
// // //     id: string,
// // //     input: any,
// // //     files: Express.Multer.File[],
// // //   ) {
// // //     const t = await SupportTicket.findByPk(id);
// // //     if (!t) throw new NotFoundError("Ticket not found");
// // //     const body = clip(input.body, 5000);
// // //     const internal =
// // //       input.internal === true ||
// // //       input.internal === "true" ||
// // //       input.internal === "1";
// // //     if (!body && !files.length)
// // //       throw new BadRequestError("Write a message or attach a file.");
// // //     if (internal && files.length)
// // //       throw new BadRequestError("Internal notes can't have attachments.");
// // //     const name = await supportDirectory.getUserName(staff.id);
// // //     const now = new Date();

// // //     const message = await SupportTicketMessage.create({
// // //       ticketId: t.id,
// // //       tenantId: t.tenantId,
// // //       authorType: "support",
// // //       authorId: staff.id,
// // //       authorName: name,
// // //       body: body || "(attachment)",
// // //       isInternal: internal,
// // //     });
// // //     try {
// // //       await supportFileService.saveAll(files, {
// // //         tenantId: t.tenantId,
// // //         ticketId: t.id,
// // //         messageId: message.id,
// // //         direction: "support_to_client",
// // //         actor: { id: staff.id, name },
// // //       });
// // //     } catch (err) {
// // //       await message.destroy();
// // //       throw err;
// // //     }

// // //     if (internal) {
// // //       const mentions: string[] = Array.isArray(input.mentionUserIds)
// // //         ? input.mentionUserIds.slice(0, 10)
// // //         : [];
// // //       if (mentions.length) {
// // //         const valid = new Set(
// // //           (await supportDirectory.getSupportStaff()).map((s) => s.id),
// // //         );
// // //         await notificationService.notify({
// // //           userIds: mentions.filter((m) => valid.has(m) && m !== staff.id),
// // //           tenantId: null,
// // //           eventKey: "ticket.mentioned",
// // //           title: `${name} mentioned you on ${ticketCode(t.ticketNo)}`,
// // //           body: body.slice(0, 200),
// // //           link: `/platform/support/${t.id}`,
// // //           entityType: "ticket",
// // //           entityId: t.id,
// // //         });
// // //       }
// // //       return this.getForStaff(staff, t.id);
// // //     }

// // //     const wanted: TicketStatus | undefined = TICKET_STATUSES.includes(
// // //       input.setStatus,
// // //     )
// // //       ? input.setStatus
// // //       : undefined;
// // //     const nextStatus: TicketStatus =
// // //       wanted ??
// // //       (t.status === "open" || t.status === "in_progress"
// // //         ? "waiting_on_client"
// // //         : t.status);
// // //     const patch: any = {
// // //       lastMessageAt: now,
// // //       lastSupportMessageAt: now,
// // //       firstResponseAt: t.firstResponseAt ?? now,
// // //       status: nextStatus,
// // //     };
// // //     if (!t.assignedTo) {
// // //       patch.assignedTo = staff.id;
// // //       patch.assignedToName = name;
// // //     }
// // //     if (nextStatus === "resolved") patch.resolvedAt = now;
// // //     if (nextStatus === "closed") patch.closedAt = now;
// // //     await t.update(patch);

// // //     await notificationService.notify({
// // //       userIds: await this.clientAudience(t),
// // //       tenantId: t.tenantId,
// // //       eventKey:
// // //         nextStatus === "resolved"
// // //           ? "ticket.resolved"
// // //           : "ticket.support_replied",
// // //       title:
// // //         nextStatus === "resolved"
// // //           ? `${ticketCode(t.ticketNo)} was resolved`
// // //           : `Support replied: ${t.subject}`,
// // //       body: body.slice(0, 200),
// // //       link: `/app/support/${t.id}`,
// // //       entityType: "ticket",
// // //       entityId: t.id,
// // //       email: await this.clientEmail(t),
// // //     });
// // //     return this.getForStaff(staff, t.id);
// // //   }

// // //   async assign(staff: StaffActor, id: string, assigneeId: string | null) {
// // //     const t = await SupportTicket.findByPk(id);
// // //     if (!t) throw new NotFoundError("Ticket not found");
// // //     const actor = await supportDirectory.getUserName(staff.id);
// // //     if (!assigneeId) {
// // //       await t.update({ assignedTo: null, assignedToName: null });
// // //       await this.systemMessage(t, `${actor} unassigned this ticket.`, true);
// // //       return this.getForStaff(staff, id);
// // //     }
// // //     const team = await supportDirectory.getSupportStaff();
// // //     const person = team.find((s) => s.id === assigneeId);
// // //     if (!person)
// // //       throw new BadRequestError("That person is not on the support team.");
// // //     await t.update({
// // //       assignedTo: person.id,
// // //       assignedToName: person.name,
// // //       status: t.status === "open" ? "in_progress" : t.status,
// // //     });
// // //     await this.systemMessage(
// // //       t,
// // //       `${actor} assigned this ticket to ${person.name}.`,
// // //       true,
// // //     );
// // //     if (person.id !== staff.id) {
// // //       await notificationService.notify({
// // //         userIds: [person.id],
// // //         tenantId: null,
// // //         eventKey: "ticket.assigned_to_me",
// // //         title: `${ticketCode(t.ticketNo)} was assigned to you`,
// // //         body: t.subject,
// // //         link: `/platform/support/${t.id}`,
// // //         entityType: "ticket",
// // //         entityId: t.id,
// // //       });
// // //     }
// // //     await notificationService.notify({
// // //       userIds: await this.clientAudience(t),
// // //       tenantId: t.tenantId,
// // //       eventKey: "ticket.assigned_to_support",
// // //       title: `${person.name} from support picked up ${ticketCode(t.ticketNo)}`,
// // //       body: t.subject,
// // //       link: `/app/support/${t.id}`,
// // //       entityType: "ticket",
// // //       entityId: t.id,
// // //     });
// // //     return this.getForStaff(staff, id);
// // //   }

// // //   async updateMeta(staff: StaffActor, id: string, input: any) {
// // //     const t = await SupportTicket.findByPk(id);
// // //     if (!t) throw new NotFoundError("Ticket not found");
// // //     const actor = await supportDirectory.getUserName(staff.id);
// // //     const patch: any = {};
// // //     const notes: string[] = [];
// // //     if (input.priority !== undefined) {
// // //       if (!TICKET_PRIORITIES.includes(input.priority))
// // //         throw new BadRequestError("Invalid priority.");
// // //       if (input.priority !== t.priority) {
// // //         patch.priority = input.priority;
// // //         notes.push(`priority to ${input.priority}`);
// // //       }
// // //     }
// // //     if (input.category !== undefined) {
// // //       if (!TICKET_CATEGORIES.includes(input.category))
// // //         throw new BadRequestError("Invalid category.");
// // //       if (input.category !== t.category) {
// // //         patch.category = input.category;
// // //         notes.push(`category to ${input.category}`);
// // //       }
// // //     }
// // //     let statusChanged: TicketStatus | null = null;
// // //     if (input.status !== undefined) {
// // //       if (!TICKET_STATUSES.includes(input.status))
// // //         throw new BadRequestError("Invalid status.");
// // //       if (input.status !== t.status) {
// // //         patch.status = input.status;
// // //         statusChanged = input.status;
// // //         notes.push(`status to ${String(input.status).replace(/_/g, " ")}`);
// // //         patch.resolvedAt =
// // //           input.status === "resolved"
// // //             ? new Date()
// // //             : input.status === "closed"
// // //               ? (t.resolvedAt ?? new Date())
// // //               : null;
// // //         patch.closedAt = input.status === "closed" ? new Date() : null;
// // //       }
// // //     }
// // //     if (!notes.length) return this.getForStaff(staff, id);
// // //     await t.update(patch);
// // //     await this.systemMessage(
// // //       t,
// // //       `${actor} changed ${notes.join(", ")}.`,
// // //       !statusChanged,
// // //     );
// // //     if (statusChanged) {
// // //       await notificationService.notify({
// // //         userIds: await this.clientAudience(t),
// // //         tenantId: t.tenantId,
// // //         eventKey:
// // //           statusChanged === "resolved"
// // //             ? "ticket.resolved"
// // //             : "ticket.status_changed",
// // //         title:
// // //           statusChanged === "resolved"
// // //             ? `${ticketCode(t.ticketNo)} was resolved`
// // //             : `${ticketCode(t.ticketNo)} is now ${statusChanged.replace(/_/g, " ")}`,
// // //         body: t.subject,
// // //         link: `/app/support/${t.id}`,
// // //         entityType: "ticket",
// // //         entityId: t.id,
// // //         email: statusChanged === "resolved" ? await this.clientEmail(t) : null,
// // //       });
// // //     }
// // //     return this.getForStaff(staff, id);
// // //   }

// // //   async revokeFile(staff: StaffActor, fileId: string) {
// // //     const f = await SupportFile.findByPk(fileId);
// // //     if (!f) throw new NotFoundError("File not found");
// // //     await f.update({ revokedAt: new Date() });
// // //     await supportStorage.remove(f.storageKey);
// // //     return { id: f.id, revoked: true };
// // //   }

// // //   async team() {
// // //     return supportDirectory.getSupportStaff();
// // //   }

// // //   /* ================================================================ */
// // //   /* SCHEDULED MAINTENANCE (called every 10 minutes by the scheduler)  */
// // //   /* ================================================================ */

// // //   async runMaintenance() {
// // //     let overdue = 0,
// // //       reminders = 0,
// // //       autoClosed = 0;

// // //     // 1. overdue tickets -> alert the assignee (or the team), once a day per ticket
// // //     const over = await sequelize.query<any>(
// // //       `SELECT t.id, t.ticket_no AS ticketNo, t.subject, t.assigned_to AS assignedTo
// // //          FROM support_tickets t WHERE ${OVERDUE_SQL}
// // //           AND NOT EXISTS (SELECT 1 FROM notifications n WHERE n.entity_id = t.id
// // //                            AND n.event_key = 'ticket.overdue'
// // //                            AND n.created_at > NOW() - INTERVAL 24 HOUR)
// // //         LIMIT 100`,
// // //       { type: QueryTypes.SELECT },
// // //     );
// // //     for (const t of over) {
// // //       const to = t.assignedTo
// // //         ? [t.assignedTo]
// // //         : await notificationService.supportStaffIds();
// // //       await notificationService.notify({
// // //         userIds: to,
// // //         tenantId: null,
// // //         eventKey: "ticket.overdue",
// // //         title: `${ticketCode(t.ticketNo)} needs a reply`,
// // //         body: t.subject,
// // //         link: `/platform/support/${t.id}`,
// // //         entityType: "ticket",
// // //         entityId: t.id,
// // //       });
// // //       overdue++;
// // //     }

// // //     // 2. waiting on the client for 48h -> gentle reminder to them, once
// // //     const waiting = await sequelize.query<any>(
// // //       `SELECT t.id FROM support_tickets t
// // //         WHERE t.status = 'waiting_on_client'
// // //           AND t.last_support_message_at < NOW() - INTERVAL 48 HOUR
// // //           AND NOT EXISTS (SELECT 1 FROM notifications n WHERE n.entity_id = t.id
// // //                            AND n.event_key = 'ticket.waiting_reminder')
// // //         LIMIT 100`,
// // //       { type: QueryTypes.SELECT },
// // //     );
// // //     for (const w of waiting) {
// // //       const t = await SupportTicket.findByPk(w.id);
// // //       if (!t) continue;
// // //       await notificationService.notify({
// // //         userIds: await this.clientAudience(t),
// // //         tenantId: t.tenantId,
// // //         eventKey: "ticket.waiting_reminder",
// // //         title: `Support is waiting for your reply on ${ticketCode(t.ticketNo)}`,
// // //         body: t.subject,
// // //         link: `/app/support/${t.id}`,
// // //         entityType: "ticket",
// // //         entityId: t.id,
// // //       });
// // //       reminders++;
// // //     }

// // //     // 3. resolved for 7 days with no reply -> close
// // //     const [, meta] = (await sequelize.query(
// // //       `UPDATE support_tickets SET status = 'closed', closed_at = NOW()
// // //         WHERE status = 'resolved' AND resolved_at < NOW() - INTERVAL 7 DAY`,
// // //     )) as any;
// // //     autoClosed = Number(meta?.affectedRows ?? meta ?? 0) || 0;

// // //     return { overdue, reminders, autoClosed };
// // //   }
// // // }

// // // export default new SupportService();

// // import { Op, QueryTypes, Transaction } from "sequelize";
// // import sequelize from "../db/models/sequelize";
// // import SupportTicket from "../db/models/supportTicket";
// // import SupportTicketMessage from "../db/models/supportTicketMessage";
// // import SupportFile from "../db/models/supportFile";
// // import permissionsService from "./permissions.service";
// // import notificationService from "./notification.service";
// // import supportDirectory from "./supportDirectory.service";
// // import supportFileService from "./supportFile.service";
// // import supportStorage from "./supportStorage.service";
// // import {
// //   ACTIVE_TICKET_STATUSES,
// //   OVERDUE_HOURS,
// //   TICKET_CATEGORIES,
// //   TICKET_PRIORITIES,
// //   TICKET_STATUSES,
// //   TicketCategory,
// //   TicketPriority,
// //   TicketStatus,
// // } from "../constants/support.constants";
// // import {
// //   BadRequestError,
// //   ForbiddenError,
// //   NotFoundError,
// // } from "../utils/errors/app.error";

// // /* ------------------------------------------------------------------ */
// // /* shapes                                                              */
// // /* ------------------------------------------------------------------ */

// // export interface ClientActor {
// //   id: string;
// //   tenantId: string;
// //   role: string;
// //   locationIds: string[];
// // }
// // export interface StaffActor {
// //   id: string;
// //   role: string;
// // }

// // const CLIENT_FILE_BASE = "/support";
// // const STAFF_FILE_BASE = "/platform-support";

// // export const CANNED_REPLIES = [
// //   {
// //     id: "ack",
// //     title: "We're on it",
// //     body: "Thanks for reaching out - we've received your request and are looking into it now. We'll update you here shortly.",
// //   },
// //   {
// //     id: "more-info",
// //     title: "Need more details",
// //     body: "To help us fix this quickly, could you please share a screenshot of the screen and tell us roughly when it started happening?",
// //   },
// //   {
// //     id: "restart",
// //     title: "Please restart the app",
// //     body: "Could you please close the GameOn app completely, open it again and let us know if the problem is still there?",
// //   },
// //   {
// //     id: "update",
// //     title: "Update the app",
// //     body: "Please update to the latest version of the GameOn app (Settings → About) and check again. If it still happens, reply here and we'll take a closer look.",
// //   },
// //   {
// //     id: "live",
// //     title: "Ask for live help",
// //     body: "If you're comfortable with it, we can take a look at your screen together. We'll send a live-access request - you stay in control and can end it at any moment.",
// //   },
// //   {
// //     id: "resolved",
// //     title: "Marking as resolved",
// //     body: "We've fixed this on our side. Please check and reply here if anything still looks wrong - otherwise we'll close this ticket in a few days.",
// //   },
// // ];

// // const OVERDUE_SQL = `(
// //   t.status IN ('open','in_progress')
// //   AND (t.last_support_message_at IS NULL OR t.last_support_message_at < t.last_client_message_at)
// //   AND TIMESTAMPDIFF(HOUR, COALESCE(t.last_client_message_at, t.created_at), NOW()) >=
// //       CASE t.priority WHEN 'urgent' THEN ${OVERDUE_HOURS.urgent} WHEN 'high' THEN ${OVERDUE_HOURS.high}
// //                       WHEN 'normal' THEN ${OVERDUE_HOURS.normal} ELSE ${OVERDUE_HOURS.low} END
// // )`;

// // const ticketCode = (no: number) => `TKT-${String(no).padStart(4, "0")}`;
// // const clip = (s: unknown, n: number) =>
// //   typeof s === "string" ? s.trim().slice(0, n) : "";

// // function pageOpts(q: { page?: any; limit?: any }) {
// //   const limit = Math.min(Math.max(Number(q.limit) || 20, 1), 50);
// //   const page = Math.max(Number(q.page) || 1, 1);
// //   return { limit, page, offset: (page - 1) * limit };
// // }

// // /** Only these, only short - the browser/app tells us where the problem is. */
// // function cleanContext(raw: any, role: string) {
// //   const c = raw && typeof raw === "object" ? raw : {};
// //   return {
// //     appVersion: clip(c.appVersion, 40) || null,
// //     platform: c.platform === "desktop" ? "desktop" : "web",
// //     os: clip(c.os, 80) || null,
// //     browser: clip(c.browser, 160) || null,
// //     page: clip(c.page, 160) || null,
// //     screen: clip(c.screen, 20) || null,
// //     timezone: clip(c.timezone, 60) || null,
// //     counterName: clip(c.counterName, 80) || null,
// //     role,
// //   };
// // }

// // class SupportService {
// //   /* ================================================================ */
// //   /* CLIENT SIDE                                                       */
// //   /* ================================================================ */

// //   private async canCreate(a: ClientActor) {
// //     return permissionsService.can(a.tenantId, a.role, "support.create", a.id);
// //   }
// //   private async canViewAll(a: ClientActor) {
// //     return permissionsService.can(a.tenantId, a.role, "support.view_all", a.id);
// //   }

// //   /** The tickets this person may see (own, or their branches', or all for an owner). */
// //   private async visibilityWhere(a: ClientActor) {
// //     if (a.role === "tenant_super_admin") return { tenantId: a.tenantId };
// //     const create = await this.canCreate(a);
// //     const viewAll = await this.canViewAll(a);
// //     if (!create && !viewAll) {
// //       throw new ForbiddenError("You don't have access to Help & Support.");
// //     }
// //     if (viewAll) {
// //       const or: any[] = [{ createdBy: a.id }];
// //       if (a.locationIds.length)
// //         or.push({ locationId: { [Op.in]: a.locationIds } });
// //       return { tenantId: a.tenantId, [Op.or]: or };
// //     }
// //     return { tenantId: a.tenantId, createdBy: a.id };
// //   }

// //   private async loadVisibleTicket(a: ClientActor, id: string) {
// //     const where = await this.visibilityWhere(a);
// //     const t = await SupportTicket.findOne({ where: { ...where, id } as any });
// //     if (!t) throw new NotFoundError("Ticket not found");
// //     return t;
// //   }

// //   private async serializeTickets(rows: SupportTicket[]) {
// //     const locIds = Array.from(
// //       new Set(rows.map((r) => r.locationId).filter(Boolean)),
// //     ) as string[];
// //     const names: Record<string, string> = {};
// //     if (locIds.length) {
// //       const locs = await sequelize.query<{ id: string; name: string }>(
// //         `SELECT id, name FROM locations WHERE id IN (:ids)`,
// //         { replacements: { ids: locIds }, type: QueryTypes.SELECT },
// //       );
// //       for (const l of locs) names[l.id] = l.name;
// //     }
// //     return rows.map((r) => ({
// //       id: r.id,
// //       ticketNo: r.ticketNo,
// //       code: ticketCode(r.ticketNo),
// //       subject: r.subject,
// //       category: r.category,
// //       priority: r.priority,
// //       status: r.status,
// //       locationId: r.locationId,
// //       locationName: r.locationId ? names[r.locationId] || null : null,
// //       createdBy: r.createdBy,
// //       createdByName: r.createdByName,
// //       assignedToName: r.assignedToName,
// //       lastMessageAt: r.lastMessageAt,
// //       lastSupportMessageAt: r.lastSupportMessageAt,
// //       resolvedAt: r.resolvedAt,
// //       createdAt: r.createdAt,
// //     }));
// //   }

// //   async createTicket(a: ClientActor, input: any, files: Express.Multer.File[]) {
// //     if (!(await this.canCreate(a))) {
// //       throw new ForbiddenError(
// //         "You don't have permission to raise support tickets.",
// //       );
// //     }
// //     const subject = clip(input.subject, 160);
// //     const body = clip(input.description ?? input.body, 5000);
// //     if (subject.length < 4)
// //       throw new BadRequestError(
// //         "Please write a short subject (at least 4 characters).",
// //       );
// //     if (body.length < 10)
// //       throw new BadRequestError(
// //         "Please describe the problem (at least 10 characters).",
// //       );
// //     const category: TicketCategory = TICKET_CATEGORIES.includes(input.category)
// //       ? input.category
// //       : "other";
// //     const priority: TicketPriority = TICKET_PRIORITIES.includes(input.priority)
// //       ? input.priority
// //       : "normal";

// //     let locationId: string | null = clip(input.locationId, 36) || null;
// //     if (a.role === "tenant_super_admin") {
// //       if (locationId) {
// //         const ok = await sequelize.query(
// //           `SELECT id FROM locations WHERE id = :id AND tenant_id = :t LIMIT 1`,
// //           {
// //             replacements: { id: locationId, t: a.tenantId },
// //             type: QueryTypes.SELECT,
// //           },
// //         );
// //         if (!ok.length)
// //           throw new BadRequestError(
// //             "That branch does not belong to your account.",
// //           );
// //       }
// //     } else {
// //       if (locationId && !a.locationIds.includes(locationId)) {
// //         throw new ForbiddenError(
// //           "You can only raise tickets for your own branch.",
// //         );
// //       }
// //       if (!locationId) locationId = a.locationIds[0] ?? null;
// //     }

// //     const name = await supportDirectory.getUserName(a.id);
// //     const now = new Date();

// //     const { ticket, message } = await sequelize.transaction(
// //       async (tx: Transaction) => {
// //         const ticket = await SupportTicket.create(
// //           {
// //             tenantId: a.tenantId,
// //             locationId,
// //             createdBy: a.id,
// //             createdByName: name,
// //             createdByRole: a.role,
// //             subject,
// //             category,
// //             priority,
// //             status: "open",
// //             context: cleanContext(input.context, a.role),
// //             lastMessageAt: now,
// //             lastClientMessageAt: now,
// //           },
// //           { transaction: tx },
// //         );
// //         const message = await SupportTicketMessage.create(
// //           {
// //             ticketId: ticket.id,
// //             tenantId: a.tenantId,
// //             authorType: "client",
// //             authorId: a.id,
// //             authorName: name,
// //             body,
// //           },
// //           { transaction: tx },
// //         );
// //         return { ticket, message };
// //       },
// //     );

// //     try {
// //       await supportFileService.saveAll(files, {
// //         tenantId: a.tenantId,
// //         ticketId: ticket.id,
// //         messageId: message.id,
// //         direction: "client_to_support",
// //         actor: { id: a.id, name },
// //       });
// //     } catch (err) {
// //       // Nothing half-made: remove the ticket if the attachments were rejected.
// //       await SupportTicketMessage.destroy({ where: { ticketId: ticket.id } });
// //       await ticket.destroy();
// //       throw err;
// //     }

// //     const tenant = await supportDirectory.getTenantInfo(a.tenantId);
// //     const staff = await notificationService.supportStaffIds();
// //     await notificationService.notify({
// //       userIds: staff,
// //       tenantId: null,
// //       eventKey: "ticket.created",
// //       title: `New ticket ${ticketCode(ticket.ticketNo)}: ${subject}`,
// //       body: `${tenant?.name ?? "A client"} - ${name} (${priority} priority)`,
// //       link: `/platform/support/${ticket.id}`,
// //       entityType: "ticket",
// //       entityId: ticket.id,
// //       email: process.env.SUPPORT_NOTIFY_EMAILS
// //         ? {
// //             to: process.env.SUPPORT_NOTIFY_EMAILS.split(",").map((s) =>
// //               s.trim(),
// //             ),
// //           }
// //         : null,
// //     });

// //     return this.getTicketForClient(a, ticket.id);
// //   }

// //   /** What the "New ticket" form needs: allowed actions, branches, limits. */
// //   async clientMeta(a: ClientActor) {
// //     const canCreate =
// //       a.role === "tenant_super_admin" || (await this.canCreate(a));
// //     const canViewAll =
// //       a.role === "tenant_super_admin" || (await this.canViewAll(a));
// //     const canApproveLive =
// //       a.role === "tenant_super_admin" ||
// //       (await permissionsService.can(
// //         a.tenantId,
// //         a.role,
// //         "liveaccess.approve",
// //         a.id,
// //       ));
// //     const rows =
// //       a.role === "tenant_super_admin"
// //         ? await sequelize.query<{ id: string; name: string }>(
// //             `SELECT id, name FROM locations WHERE tenant_id = :t AND status = 'active' ORDER BY name`,
// //             { replacements: { t: a.tenantId }, type: QueryTypes.SELECT },
// //           )
// //         : a.locationIds.length
// //           ? await sequelize.query<{ id: string; name: string }>(
// //               `SELECT id, name FROM locations WHERE tenant_id = :t AND id IN (:ids) ORDER BY name`,
// //               {
// //                 replacements: { t: a.tenantId, ids: a.locationIds },
// //                 type: QueryTypes.SELECT,
// //               },
// //             )
// //           : [];
// //     return {
// //       canCreate,
// //       canViewAll,
// //       canApproveLive,
// //       locations: rows,
// //       categories: TICKET_CATEGORIES,
// //       priorities: TICKET_PRIORITIES,
// //       limits: {
// //         maxFiles: 5,
// //         maxFileMb: 10,
// //         types: ["JPG", "PNG", "WEBP", "GIF", "PDF"],
// //       },
// //     };
// //   }

// //   async listForClient(a: ClientActor, q: any) {
// //     const base = await this.visibilityWhere(a);
// //     const where: any = { ...base };
// //     if (q.status && TICKET_STATUSES.includes(q.status)) where.status = q.status;
// //     else if (q.status === "active")
// //       where.status = { [Op.in]: ACTIVE_TICKET_STATUSES };
// //     if (q.mine === "1" || q.mine === "true") {
// //       delete where[Op.or];
// //       where.createdBy = a.id;
// //     }
// //     const { limit, page, offset } = pageOpts(q);
// //     const { rows, count } = await SupportTicket.findAndCountAll({
// //       where,
// //       order: [["lastMessageAt", "DESC"]],
// //       limit,
// //       offset,
// //     });

// //     const counts = (await SupportTicket.findAll({
// //       where: base as any,
// //       attributes: ["status", [sequelize.fn("COUNT", sequelize.col("id")), "n"]],
// //       group: ["status"],
// //       raw: true,
// //     })) as unknown as { status: TicketStatus; n: string }[];
// //     const summary: Record<string, number> = {
// //       open: 0,
// //       in_progress: 0,
// //       waiting_on_client: 0,
// //       resolved: 0,
// //       closed: 0,
// //     };
// //     for (const c of counts) summary[c.status] = Number(c.n);

// //     return {
// //       items: await this.serializeTickets(rows),
// //       total: count,
// //       page,
// //       limit,
// //       summary,
// //       canCreate: await this.canCreate(a),
// //     };
// //   }

// //   private async loadMessages(
// //     ticketId: string,
// //     includeInternal: boolean,
// //     fileBase: string,
// //   ) {
// //     const msgs = await SupportTicketMessage.findAll({
// //       where: { ticketId, ...(includeInternal ? {} : { isInternal: false }) },
// //       order: [["createdAt", "ASC"]],
// //     });
// //     const files = await SupportFile.findAll({ where: { ticketId } });
// //     const byMsg = new Map<string, any[]>();
// //     for (const f of files) {
// //       const list = byMsg.get(f.messageId || "") ?? [];
// //       list.push(supportFileService.serialize(f, fileBase));
// //       byMsg.set(f.messageId || "", list);
// //     }
// //     return msgs.map((m) => ({
// //       id: m.id,
// //       authorType: m.authorType,
// //       authorName: m.authorName,
// //       body: m.body,
// //       isInternal: m.isInternal,
// //       createdAt: m.createdAt,
// //       files: byMsg.get(m.id) ?? [],
// //     }));
// //   }

// //   async getTicketForClient(a: ClientActor, id: string) {
// //     const t = await this.loadVisibleTicket(a, id);
// //     const [ticket] = await this.serializeTickets([t]);
// //     const liveRows = await sequelize.query<any>(
// //       `SELECT id, status, mode, reason, requested_by_name AS requestedByName,
// //               request_expires_at AS requestExpiresAt, approved_until AS approvedUntil,
// //               duration_minutes AS durationMinutes, ends_at AS endsAt
// //          FROM live_access_sessions
// //         WHERE ticket_id = :id AND tenant_id = :t
// //           AND ((status = 'requested' AND request_expires_at > NOW())
// //             OR (status = 'approved' AND approved_until > NOW())
// //             OR (status = 'active' AND ends_at > NOW()))
// //         ORDER BY requested_at DESC LIMIT 1`,
// //       { replacements: { id: t.id, t: a.tenantId }, type: QueryTypes.SELECT },
// //     );
// //     const canApproveLive =
// //       a.role === "tenant_super_admin" ||
// //       (await permissionsService.can(
// //         a.tenantId,
// //         a.role,
// //         "liveaccess.approve",
// //         a.id,
// //       ));
// //     const canReply =
// //       t.status !== "closed" &&
// //       (t.createdBy === a.id ||
// //         a.role === "tenant_super_admin" ||
// //         (await this.canViewAll(a)));
// //     return {
// //       ...ticket,
// //       context: t.context,
// //       canReply,
// //       liveSession: liveRows[0]
// //         ? { ...liveRows[0], canApprove: canApproveLive }
// //         : null,
// //       canClose: t.status !== "closed" && canReply,
// //       canReopen: t.status === "resolved" || t.status === "closed",
// //       messages: await this.loadMessages(t.id, false, CLIENT_FILE_BASE),
// //     };
// //   }

// //   async replyAsClient(
// //     a: ClientActor,
// //     id: string,
// //     input: any,
// //     files: Express.Multer.File[],
// //   ) {
// //     const t = await this.loadVisibleTicket(a, id);
// //     const body = clip(input.body, 5000);
// //     if (!body && !files.length)
// //       throw new BadRequestError("Write a message or attach a file.");
// //     if (t.status === "closed") {
// //       throw new BadRequestError(
// //         "This ticket is closed. Please reopen it or raise a new ticket.",
// //       );
// //     }
// //     if (
// //       !(
// //         t.createdBy === a.id ||
// //         a.role === "tenant_super_admin" ||
// //         (await this.canViewAll(a))
// //       )
// //     ) {
// //       throw new ForbiddenError("You can't reply to this ticket.");
// //     }
// //     const name = await supportDirectory.getUserName(a.id);
// //     const now = new Date();
// //     const message = await SupportTicketMessage.create({
// //       ticketId: t.id,
// //       tenantId: t.tenantId,
// //       authorType: "client",
// //       authorId: a.id,
// //       authorName: name,
// //       body: body || "(attachment)",
// //     });
// //     try {
// //       await supportFileService.saveAll(files, {
// //         tenantId: t.tenantId,
// //         ticketId: t.id,
// //         messageId: message.id,
// //         direction: "client_to_support",
// //         actor: { id: a.id, name },
// //       });
// //     } catch (err) {
// //       await message.destroy();
// //       throw err;
// //     }
// //     const reopened = t.status === "resolved";
// //     await t.update({
// //       status:
// //         reopened || t.status === "waiting_on_client"
// //           ? t.assignedTo
// //             ? "in_progress"
// //             : "open"
// //           : t.status,
// //       lastMessageAt: now,
// //       lastClientMessageAt: now,
// //       resolvedAt: reopened ? null : t.resolvedAt,
// //     });
// //     await this.notifyStaffOfClientReply(t, name, reopened, body);
// //     return this.getTicketForClient(a, t.id);
// //   }

// //   private async notifyStaffOfClientReply(
// //     t: SupportTicket,
// //     name: string,
// //     reopened: boolean,
// //     body: string,
// //   ) {
// //     const recipients = t.assignedTo
// //       ? [t.assignedTo]
// //       : await notificationService.supportStaffIds();
// //     await notificationService.notify({
// //       userIds: recipients,
// //       tenantId: null,
// //       eventKey: reopened ? "ticket.reopened" : "ticket.client_replied",
// //       title: `${reopened ? "Reopened" : "Reply"} on ${ticketCode(t.ticketNo)}: ${t.subject}`,
// //       body: `${name}: ${body.slice(0, 160)}`,
// //       link: `/platform/support/${t.id}`,
// //       entityType: "ticket",
// //       entityId: t.id,
// //     });
// //   }

// //   async closeAsClient(a: ClientActor, id: string) {
// //     const t = await this.loadVisibleTicket(a, id);
// //     if (t.status === "closed") return this.getTicketForClient(a, id);
// //     if (
// //       !(
// //         t.createdBy === a.id ||
// //         a.role === "tenant_super_admin" ||
// //         (await this.canViewAll(a))
// //       )
// //     ) {
// //       throw new ForbiddenError("You can't close this ticket.");
// //     }
// //     const name = await supportDirectory.getUserName(a.id);
// //     await t.update({
// //       status: "closed",
// //       closedAt: new Date(),
// //       resolvedAt: t.resolvedAt ?? new Date(),
// //     });
// //     await this.systemMessage(
// //       t,
// //       `${name} marked this ticket as solved and closed it.`,
// //     );
// //     return this.getTicketForClient(a, id);
// //   }

// //   async reopenAsClient(a: ClientActor, id: string) {
// //     const t = await this.loadVisibleTicket(a, id);
// //     if (t.status !== "resolved" && t.status !== "closed") {
// //       throw new BadRequestError("This ticket is already open.");
// //     }
// //     const name = await supportDirectory.getUserName(a.id);
// //     await t.update({
// //       status: t.assignedTo ? "in_progress" : "open",
// //       resolvedAt: null,
// //       closedAt: null,
// //       lastMessageAt: new Date(),
// //       lastClientMessageAt: new Date(),
// //     });
// //     await this.systemMessage(t, `${name} reopened this ticket.`);
// //     await this.notifyStaffOfClientReply(
// //       t,
// //       name,
// //       true,
// //       "Ticket reopened by the client.",
// //     );
// //     return this.getTicketForClient(a, id);
// //   }

// //   private async systemMessage(
// //     t: SupportTicket,
// //     body: string,
// //     internal = false,
// //   ) {
// //     await SupportTicketMessage.create({
// //       ticketId: t.id,
// //       tenantId: t.tenantId,
// //       authorType: "system",
// //       authorId: null,
// //       authorName: "System",
// //       body,
// //       isInternal: internal,
// //     });
// //   }

// //   /** People on the client side who should hear about this ticket. */
// //   private async clientAudience(t: SupportTicket): Promise<string[]> {
// //     const ids = new Set<string>([t.createdBy]);
// //     for (const id of await supportDirectory.getBranchTicketViewerIds(
// //       t.tenantId,
// //       t.locationId,
// //     ))
// //       ids.add(id);
// //     return [...ids];
// //   }

// //   private async clientEmail(t: SupportTicket) {
// //     const info = await supportDirectory.getTenantInfo(t.tenantId);
// //     const to = info?.billingEmail ? [info.billingEmail] : [];
// //     return to.length ? { to, ctaLabel: "Open ticket" } : null;
// //   }

// //   async openFileForClient(a: ClientActor, fileId: string) {
// //     const f = await SupportFile.findOne({
// //       where: { id: fileId, tenantId: a.tenantId },
// //     });
// //     if (!f || !f.ticketId) throw new NotFoundError("File not found");
// //     await this.loadVisibleTicket(a, f.ticketId); // same visibility rules as the ticket
// //     return this.openFile(f);
// //   }

// //   async openFileForStaff(fileId: string) {
// //     const f = await SupportFile.findByPk(fileId);
// //     if (!f) throw new NotFoundError("File not found");
// //     return this.openFile(f);
// //   }

// //   private async openFile(f: SupportFile) {
// //     if (!supportFileService.isAvailable(f)) {
// //       throw new NotFoundError("This file is no longer available.");
// //     }
// //     if (!f.downloadedAt) await f.update({ downloadedAt: new Date() });
// //     return { file: f, stream: await supportStorage.get(f.storageKey) };
// //   }

// //   /* ================================================================ */
// //   /* PLATFORM (SUPPORT TEAM) SIDE                                      */
// //   /* ================================================================ */

// //   async staffCounters(staff: StaffActor) {
// //     const rows = await sequelize.query<any>(
// //       `SELECT
// //          SUM(t.status = 'open') AS open,
// //          SUM(t.status = 'in_progress') AS inProgress,
// //          SUM(t.status = 'waiting_on_client') AS waiting,
// //          SUM(t.status IN ('open','in_progress','waiting_on_client') AND t.assigned_to IS NULL) AS unassigned,
// //          SUM(t.status IN ('open','in_progress','waiting_on_client') AND t.assigned_to = :me) AS mine,
// //          SUM(${OVERDUE_SQL}) AS overdue,
// //          SUM(t.status = 'resolved') AS resolved
// //        FROM support_tickets t`,
// //       { replacements: { me: staff.id }, type: QueryTypes.SELECT },
// //     );
// //     const r = rows[0] || {};
// //     const n = (v: any) => Number(v) || 0;
// //     return {
// //       open: n(r.open),
// //       inProgress: n(r.inProgress),
// //       waiting: n(r.waiting),
// //       unassigned: n(r.unassigned),
// //       mine: n(r.mine),
// //       overdue: n(r.overdue),
// //       resolved: n(r.resolved),
// //     };
// //   }

// //   async listForStaff(staff: StaffActor, q: any) {
// //     const where: string[] = ["1=1"];
// //     const rep: any = { me: staff.id };
// //     if (q.status === "active")
// //       where.push("t.status IN ('open','in_progress','waiting_on_client')");
// //     else if (TICKET_STATUSES.includes(q.status)) {
// //       where.push("t.status = :status");
// //       rep.status = q.status;
// //     }
// //     if (TICKET_PRIORITIES.includes(q.priority)) {
// //       where.push("t.priority = :priority");
// //       rep.priority = q.priority;
// //     }
// //     if (TICKET_CATEGORIES.includes(q.category)) {
// //       where.push("t.category = :category");
// //       rep.category = q.category;
// //     }
// //     if (q.tenantId) {
// //       where.push("t.tenant_id = :tenantId");
// //       rep.tenantId = String(q.tenantId);
// //     }
// //     if (q.assigned === "me") where.push("t.assigned_to = :me");
// //     else if (q.assigned === "unassigned") where.push("t.assigned_to IS NULL");
// //     else if (q.assigned && q.assigned !== "any") {
// //       where.push("t.assigned_to = :assignee");
// //       rep.assignee = String(q.assigned);
// //     }
// //     if (q.overdue === "1" || q.overdue === "true") where.push(OVERDUE_SQL);
// //     const search = clip(q.q, 80);
// //     if (search) {
// //       where.push(
// //         "(t.subject LIKE :like OR ten.name LIKE :like OR t.created_by_name LIKE :like OR t.ticket_no = :num)",
// //       );
// //       rep.like = `%${search.replace(/[%_]/g, "")}%`;
// //       rep.num = Number(search.replace(/\D/g, "")) || -1;
// //     }
// //     const { limit, page, offset } = pageOpts(q);
// //     rep.limit = limit;
// //     rep.offset = offset;
// //     const order =
// //       q.sort === "recent"
// //         ? "t.last_message_at DESC"
// //         : "FIELD(t.status,'open','in_progress','waiting_on_client','resolved','closed'), FIELD(t.priority,'urgent','high','normal','low'), t.last_message_at DESC";

// //     const from = `FROM support_tickets t
// //        JOIN tenants ten ON ten.id = t.tenant_id
// //        LEFT JOIN locations loc ON loc.id = t.location_id
// //       WHERE ${where.join(" AND ")}`;
// //     const items = await sequelize.query<any>(
// //       `SELECT t.id, t.ticket_no AS ticketNo, t.subject, t.category, t.priority, t.status,
// //               t.tenant_id AS tenantId, ten.name AS tenantName, t.location_id AS locationId,
// //               loc.name AS locationName, t.created_by_name AS createdByName,
// //               t.created_by_role AS createdByRole, t.assigned_to AS assignedTo,
// //               t.assigned_to_name AS assignedToName, t.last_message_at AS lastMessageAt,
// //               t.last_client_message_at AS lastClientMessageAt,
// //               t.last_support_message_at AS lastSupportMessageAt, t.created_at AS createdAt,
// //               ${OVERDUE_SQL} AS overdue
// //          ${from} ORDER BY ${order} LIMIT :limit OFFSET :offset`,
// //       { replacements: rep, type: QueryTypes.SELECT },
// //     );
// //     const total = await sequelize.query<{ n: number }>(
// //       `SELECT COUNT(*) AS n ${from}`,
// //       { replacements: rep, type: QueryTypes.SELECT },
// //     );
// //     return {
// //       items: items.map((r) => ({
// //         ...r,
// //         code: ticketCode(r.ticketNo),
// //         overdue: !!Number(r.overdue),
// //       })),
// //       total: Number(total[0]?.n) || 0,
// //       page,
// //       limit,
// //     };
// //   }

// //   async getForStaff(staff: StaffActor, id: string) {
// //     const t = await SupportTicket.findByPk(id);
// //     if (!t) throw new NotFoundError("Ticket not found");
// //     const [tenant, locationName, live] = await Promise.all([
// //       supportDirectory.getTenantInfo(t.tenantId),
// //       supportDirectory.getLocationName(t.locationId),
// //       sequelize.query(
// //         `SELECT id, status, mode FROM live_access_sessions
// //           WHERE ticket_id = :id AND status IN ('requested','approved','active')
// //           ORDER BY requested_at DESC LIMIT 1`,
// //         { replacements: { id }, type: QueryTypes.SELECT },
// //       ),
// //     ]);
// //     const [base] = await this.serializeTickets([t]);
// //     return {
// //       ...base,
// //       context: t.context,
// //       assignedTo: t.assignedTo,
// //       firstResponseAt: t.firstResponseAt,
// //       lastClientMessageAt: t.lastClientMessageAt,
// //       closedAt: t.closedAt,
// //       tenant: tenant && {
// //         id: tenant.id,
// //         name: tenant.name,
// //         plan: tenant.plan,
// //         status: tenant.status,
// //         supportEmail: tenant.supportEmail,
// //       },
// //       locationName,
// //       openLiveSession: (live as any[])[0] || null,
// //       messages: await this.loadMessages(t.id, true, STAFF_FILE_BASE),
// //     };
// //   }

// //   async replyAsStaff(
// //     staff: StaffActor,
// //     id: string,
// //     input: any,
// //     files: Express.Multer.File[],
// //   ) {
// //     const t = await SupportTicket.findByPk(id);
// //     if (!t) throw new NotFoundError("Ticket not found");
// //     const body = clip(input.body, 5000);
// //     const internal =
// //       input.internal === true ||
// //       input.internal === "true" ||
// //       input.internal === "1";
// //     if (!body && !files.length)
// //       throw new BadRequestError("Write a message or attach a file.");
// //     if (internal && files.length)
// //       throw new BadRequestError("Internal notes can't have attachments.");
// //     // A closed ticket is finished: no more messages to the client until it is reopened.
// //     // (Internal notes are still fine - the team may want to write down a learning.)
// //     if (!internal && t.status === "closed") {
// //       throw new BadRequestError(
// //         "This ticket is closed. Reopen it first to reply to the client.",
// //       );
// //     }
// //     const name = await supportDirectory.getUserName(staff.id);
// //     const now = new Date();

// //     const message = await SupportTicketMessage.create({
// //       ticketId: t.id,
// //       tenantId: t.tenantId,
// //       authorType: "support",
// //       authorId: staff.id,
// //       authorName: name,
// //       body: body || "(attachment)",
// //       isInternal: internal,
// //     });
// //     try {
// //       await supportFileService.saveAll(files, {
// //         tenantId: t.tenantId,
// //         ticketId: t.id,
// //         messageId: message.id,
// //         direction: "support_to_client",
// //         actor: { id: staff.id, name },
// //       });
// //     } catch (err) {
// //       await message.destroy();
// //       throw err;
// //     }

// //     if (internal) {
// //       const mentions: string[] = Array.isArray(input.mentionUserIds)
// //         ? input.mentionUserIds.slice(0, 10)
// //         : [];
// //       if (mentions.length) {
// //         const valid = new Set(
// //           (await supportDirectory.getSupportStaff()).map((s) => s.id),
// //         );
// //         await notificationService.notify({
// //           userIds: mentions.filter((m) => valid.has(m) && m !== staff.id),
// //           tenantId: null,
// //           eventKey: "ticket.mentioned",
// //           title: `${name} mentioned you on ${ticketCode(t.ticketNo)}`,
// //           body: body.slice(0, 200),
// //           link: `/platform/support/${t.id}`,
// //           entityType: "ticket",
// //           entityId: t.id,
// //         });
// //       }
// //       return this.getForStaff(staff, t.id);
// //     }

// //     const wanted: TicketStatus | undefined = TICKET_STATUSES.includes(
// //       input.setStatus,
// //     )
// //       ? input.setStatus
// //       : undefined;
// //     const nextStatus: TicketStatus =
// //       wanted ??
// //       (t.status === "open" || t.status === "in_progress"
// //         ? "waiting_on_client"
// //         : t.status);
// //     const patch: any = {
// //       lastMessageAt: now,
// //       lastSupportMessageAt: now,
// //       firstResponseAt: t.firstResponseAt ?? now,
// //       status: nextStatus,
// //     };
// //     if (!t.assignedTo) {
// //       patch.assignedTo = staff.id;
// //       patch.assignedToName = name;
// //     }
// //     if (nextStatus === "resolved") patch.resolvedAt = now;
// //     if (nextStatus === "closed") patch.closedAt = now;
// //     await t.update(patch);

// //     await notificationService.notify({
// //       userIds: await this.clientAudience(t),
// //       tenantId: t.tenantId,
// //       eventKey:
// //         nextStatus === "resolved"
// //           ? "ticket.resolved"
// //           : "ticket.support_replied",
// //       title:
// //         nextStatus === "resolved"
// //           ? `${ticketCode(t.ticketNo)} was resolved`
// //           : `Support replied: ${t.subject}`,
// //       body: body.slice(0, 200),
// //       link: `/app/support/${t.id}`,
// //       entityType: "ticket",
// //       entityId: t.id,
// //       email: await this.clientEmail(t),
// //     });
// //     return this.getForStaff(staff, t.id);
// //   }

// //   async assign(staff: StaffActor, id: string, assigneeId: string | null) {
// //     const t = await SupportTicket.findByPk(id);
// //     if (!t) throw new NotFoundError("Ticket not found");
// //     const actor = await supportDirectory.getUserName(staff.id);
// //     if (!assigneeId) {
// //       await t.update({ assignedTo: null, assignedToName: null });
// //       await this.systemMessage(t, `${actor} unassigned this ticket.`, true);
// //       return this.getForStaff(staff, id);
// //     }
// //     const team = await supportDirectory.getSupportStaff();
// //     const person = team.find((s) => s.id === assigneeId);
// //     if (!person)
// //       throw new BadRequestError("That person is not on the support team.");
// //     await t.update({
// //       assignedTo: person.id,
// //       assignedToName: person.name,
// //       status: t.status === "open" ? "in_progress" : t.status,
// //     });
// //     await this.systemMessage(
// //       t,
// //       `${actor} assigned this ticket to ${person.name}.`,
// //       true,
// //     );
// //     if (person.id !== staff.id) {
// //       await notificationService.notify({
// //         userIds: [person.id],
// //         tenantId: null,
// //         eventKey: "ticket.assigned_to_me",
// //         title: `${ticketCode(t.ticketNo)} was assigned to you`,
// //         body: t.subject,
// //         link: `/platform/support/${t.id}`,
// //         entityType: "ticket",
// //         entityId: t.id,
// //       });
// //     }
// //     await notificationService.notify({
// //       userIds: await this.clientAudience(t),
// //       tenantId: t.tenantId,
// //       eventKey: "ticket.assigned_to_support",
// //       title: `${person.name} from support picked up ${ticketCode(t.ticketNo)}`,
// //       body: t.subject,
// //       link: `/app/support/${t.id}`,
// //       entityType: "ticket",
// //       entityId: t.id,
// //     });
// //     return this.getForStaff(staff, id);
// //   }

// //   async updateMeta(staff: StaffActor, id: string, input: any) {
// //     const t = await SupportTicket.findByPk(id);
// //     if (!t) throw new NotFoundError("Ticket not found");
// //     const actor = await supportDirectory.getUserName(staff.id);
// //     const patch: any = {};
// //     const notes: string[] = [];
// //     if (input.priority !== undefined) {
// //       if (!TICKET_PRIORITIES.includes(input.priority))
// //         throw new BadRequestError("Invalid priority.");
// //       if (input.priority !== t.priority) {
// //         patch.priority = input.priority;
// //         notes.push(`priority to ${input.priority}`);
// //       }
// //     }
// //     if (input.category !== undefined) {
// //       if (!TICKET_CATEGORIES.includes(input.category))
// //         throw new BadRequestError("Invalid category.");
// //       if (input.category !== t.category) {
// //         patch.category = input.category;
// //         notes.push(`category to ${input.category}`);
// //       }
// //     }
// //     let statusChanged: TicketStatus | null = null;
// //     if (input.status !== undefined) {
// //       if (!TICKET_STATUSES.includes(input.status))
// //         throw new BadRequestError("Invalid status.");
// //       if (input.status !== t.status) {
// //         patch.status = input.status;
// //         statusChanged = input.status;
// //         notes.push(`status to ${String(input.status).replace(/_/g, " ")}`);
// //         patch.resolvedAt =
// //           input.status === "resolved"
// //             ? new Date()
// //             : input.status === "closed"
// //               ? (t.resolvedAt ?? new Date())
// //               : null;
// //         patch.closedAt = input.status === "closed" ? new Date() : null;
// //       }
// //     }
// //     if (!notes.length) return this.getForStaff(staff, id);
// //     await t.update(patch);
// //     await this.systemMessage(
// //       t,
// //       `${actor} changed ${notes.join(", ")}.`,
// //       !statusChanged,
// //     );
// //     if (statusChanged) {
// //       await notificationService.notify({
// //         userIds: await this.clientAudience(t),
// //         tenantId: t.tenantId,
// //         eventKey:
// //           statusChanged === "resolved"
// //             ? "ticket.resolved"
// //             : "ticket.status_changed",
// //         title:
// //           statusChanged === "resolved"
// //             ? `${ticketCode(t.ticketNo)} was resolved`
// //             : `${ticketCode(t.ticketNo)} is now ${statusChanged.replace(/_/g, " ")}`,
// //         body: t.subject,
// //         link: `/app/support/${t.id}`,
// //         entityType: "ticket",
// //         entityId: t.id,
// //         email: statusChanged === "resolved" ? await this.clientEmail(t) : null,
// //       });
// //     }
// //     return this.getForStaff(staff, id);
// //   }

// //   async revokeFile(staff: StaffActor, fileId: string) {
// //     const f = await SupportFile.findByPk(fileId);
// //     if (!f) throw new NotFoundError("File not found");
// //     await f.update({ revokedAt: new Date() });
// //     await supportStorage.remove(f.storageKey);
// //     return { id: f.id, revoked: true };
// //   }

// //   async team() {
// //     return supportDirectory.getSupportStaff();
// //   }

// //   /* ================================================================ */
// //   /* SCHEDULED MAINTENANCE (called every 10 minutes by the scheduler)  */
// //   /* ================================================================ */

// //   async runMaintenance() {
// //     let overdue = 0,
// //       reminders = 0,
// //       autoClosed = 0;

// //     // 1. overdue tickets -> alert the assignee (or the team), once a day per ticket
// //     const over = await sequelize.query<any>(
// //       `SELECT t.id, t.ticket_no AS ticketNo, t.subject, t.assigned_to AS assignedTo
// //          FROM support_tickets t WHERE ${OVERDUE_SQL}
// //           AND NOT EXISTS (SELECT 1 FROM notifications n WHERE n.entity_id = t.id
// //                            AND n.event_key = 'ticket.overdue'
// //                            AND n.created_at > NOW() - INTERVAL 24 HOUR)
// //         LIMIT 100`,
// //       { type: QueryTypes.SELECT },
// //     );
// //     for (const t of over) {
// //       const to = t.assignedTo
// //         ? [t.assignedTo]
// //         : await notificationService.supportStaffIds();
// //       await notificationService.notify({
// //         userIds: to,
// //         tenantId: null,
// //         eventKey: "ticket.overdue",
// //         title: `${ticketCode(t.ticketNo)} needs a reply`,
// //         body: t.subject,
// //         link: `/platform/support/${t.id}`,
// //         entityType: "ticket",
// //         entityId: t.id,
// //       });
// //       overdue++;
// //     }

// //     // 2. waiting on the client for 48h -> gentle reminder to them, once
// //     const waiting = await sequelize.query<any>(
// //       `SELECT t.id FROM support_tickets t
// //         WHERE t.status = 'waiting_on_client'
// //           AND t.last_support_message_at < NOW() - INTERVAL 48 HOUR
// //           AND NOT EXISTS (SELECT 1 FROM notifications n WHERE n.entity_id = t.id
// //                            AND n.event_key = 'ticket.waiting_reminder')
// //         LIMIT 100`,
// //       { type: QueryTypes.SELECT },
// //     );
// //     for (const w of waiting) {
// //       const t = await SupportTicket.findByPk(w.id);
// //       if (!t) continue;
// //       await notificationService.notify({
// //         userIds: await this.clientAudience(t),
// //         tenantId: t.tenantId,
// //         eventKey: "ticket.waiting_reminder",
// //         title: `Support is waiting for your reply on ${ticketCode(t.ticketNo)}`,
// //         body: t.subject,
// //         link: `/app/support/${t.id}`,
// //         entityType: "ticket",
// //         entityId: t.id,
// //       });
// //       reminders++;
// //     }

// //     // 3. resolved for 7 days with no reply -> close
// //     const [, meta] = (await sequelize.query(
// //       `UPDATE support_tickets SET status = 'closed', closed_at = NOW()
// //         WHERE status = 'resolved' AND resolved_at < NOW() - INTERVAL 7 DAY`,
// //     )) as any;
// //     autoClosed = Number(meta?.affectedRows ?? meta ?? 0) || 0;

// //     return { overdue, reminders, autoClosed };
// //   }
// // }

// // export default new SupportService();

// // import { Op, QueryTypes, Transaction } from "sequelize";
// // import sequelize from "../db/models/sequelize";
// // import SupportTicket from "../db/models/supportTicket";
// // import SupportTicketMessage from "../db/models/supportTicketMessage";
// // import SupportFile from "../db/models/supportFile";
// // import permissionsService from "./permissions.service";
// // import notificationService from "./notification.service";
// // import supportDirectory from "./supportDirectory.service";
// // import supportFileService from "./supportFile.service";
// // import supportStorage from "./supportStorage.service";
// // import {
// //   ACTIVE_TICKET_STATUSES,
// //   OVERDUE_HOURS,
// //   TICKET_CATEGORIES,
// //   TICKET_PRIORITIES,
// //   TICKET_STATUSES,
// //   TicketCategory,
// //   TicketPriority,
// //   TicketStatus,
// // } from "../constants/support.constants";
// // import {
// //   BadRequestError,
// //   ForbiddenError,
// //   NotFoundError,
// // } from "../utils/errors/app.error";

// // /* ------------------------------------------------------------------ */
// // /* shapes                                                              */
// // /* ------------------------------------------------------------------ */

// // export interface ClientActor {
// //   id: string;
// //   tenantId: string;
// //   role: string;
// //   locationIds: string[];
// // }
// // export interface StaffActor {
// //   id: string;
// //   role: string;
// // }

// // const CLIENT_FILE_BASE = "/support";
// // const STAFF_FILE_BASE = "/platform-support";

// // export const CANNED_REPLIES = [
// //   {
// //     id: "ack",
// //     title: "We're on it",
// //     body: "Thanks for reaching out - we've received your request and are looking into it now. We'll update you here shortly.",
// //   },
// //   {
// //     id: "more-info",
// //     title: "Need more details",
// //     body: "To help us fix this quickly, could you please share a screenshot of the screen and tell us roughly when it started happening?",
// //   },
// //   {
// //     id: "restart",
// //     title: "Please restart the app",
// //     body: "Could you please close the GameOn app completely, open it again and let us know if the problem is still there?",
// //   },
// //   {
// //     id: "update",
// //     title: "Update the app",
// //     body: "Please update to the latest version of the GameOn app (Settings → About) and check again. If it still happens, reply here and we'll take a closer look.",
// //   },
// //   {
// //     id: "live",
// //     title: "Ask for live help",
// //     body: "If you're comfortable with it, we can take a look at your screen together. We'll send a live-access request - you stay in control and can end it at any moment.",
// //   },
// //   {
// //     id: "resolved",
// //     title: "Marking as resolved",
// //     body: "We've fixed this on our side. Please check and reply here if anything still looks wrong - otherwise we'll close this ticket in a few days.",
// //   },
// // ];

// // const OVERDUE_SQL = `(
// //   t.status IN ('open','in_progress')
// //   AND (t.last_support_message_at IS NULL OR t.last_support_message_at < t.last_client_message_at)
// //   AND TIMESTAMPDIFF(HOUR, COALESCE(t.last_client_message_at, t.created_at), NOW()) >=
// //       CASE t.priority WHEN 'urgent' THEN ${OVERDUE_HOURS.urgent} WHEN 'high' THEN ${OVERDUE_HOURS.high}
// //                       WHEN 'normal' THEN ${OVERDUE_HOURS.normal} ELSE ${OVERDUE_HOURS.low} END
// // )`;

// // const ticketCode = (no: number) => `TKT-${String(no).padStart(4, "0")}`;
// // const clip = (s: unknown, n: number) =>
// //   typeof s === "string" ? s.trim().slice(0, n) : "";

// // function pageOpts(q: { page?: any; limit?: any }) {
// //   const limit = Math.min(Math.max(Number(q.limit) || 20, 1), 50);
// //   const page = Math.max(Number(q.page) || 1, 1);
// //   return { limit, page, offset: (page - 1) * limit };
// // }

// // /** Only these, only short - the browser/app tells us where the problem is. */
// // function cleanContext(raw: any, role: string) {
// //   const c = raw && typeof raw === "object" ? raw : {};
// //   return {
// //     appVersion: clip(c.appVersion, 40) || null,
// //     platform: c.platform === "desktop" ? "desktop" : "web",
// //     os: clip(c.os, 80) || null,
// //     browser: clip(c.browser, 160) || null,
// //     page: clip(c.page, 160) || null,
// //     screen: clip(c.screen, 20) || null,
// //     timezone: clip(c.timezone, 60) || null,
// //     role,
// //   };
// // }

// // class SupportService {
// //   /* ================================================================ */
// //   /* CLIENT SIDE                                                       */
// //   /* ================================================================ */

// //   private async canCreate(a: ClientActor) {
// //     return permissionsService.can(a.tenantId, a.role, "support.create", a.id);
// //   }
// //   private async canViewAll(a: ClientActor) {
// //     return permissionsService.can(a.tenantId, a.role, "support.view_all", a.id);
// //   }

// //   /** The tickets this person may see (own, or their branches', or all for an owner). */
// //   private async visibilityWhere(a: ClientActor) {
// //     if (a.role === "tenant_super_admin") return { tenantId: a.tenantId };
// //     const create = await this.canCreate(a);
// //     const viewAll = await this.canViewAll(a);
// //     if (!create && !viewAll) {
// //       throw new ForbiddenError("You don't have access to Help & Support.");
// //     }
// //     if (viewAll) {
// //       const or: any[] = [{ createdBy: a.id }];
// //       if (a.locationIds.length)
// //         or.push({ locationId: { [Op.in]: a.locationIds } });
// //       return { tenantId: a.tenantId, [Op.or]: or };
// //     }
// //     return { tenantId: a.tenantId, createdBy: a.id };
// //   }

// //   private async loadVisibleTicket(a: ClientActor, id: string) {
// //     const where = await this.visibilityWhere(a);
// //     const t = await SupportTicket.findOne({ where: { ...where, id } as any });
// //     if (!t) throw new NotFoundError("Ticket not found");
// //     return t;
// //   }

// //   private async serializeTickets(rows: SupportTicket[]) {
// //     const locIds = Array.from(
// //       new Set(rows.map((r) => r.locationId).filter(Boolean)),
// //     ) as string[];
// //     const names: Record<string, string> = {};
// //     if (locIds.length) {
// //       const locs = await sequelize.query<{ id: string; name: string }>(
// //         `SELECT id, name FROM locations WHERE id IN (:ids)`,
// //         { replacements: { ids: locIds }, type: QueryTypes.SELECT },
// //       );
// //       for (const l of locs) names[l.id] = l.name;
// //     }
// //     return rows.map((r) => ({
// //       id: r.id,
// //       ticketNo: r.ticketNo,
// //       code: ticketCode(r.ticketNo),
// //       subject: r.subject,
// //       category: r.category,
// //       priority: r.priority,
// //       status: r.status,
// //       locationId: r.locationId,
// //       locationName: r.locationId ? names[r.locationId] || null : null,
// //       createdBy: r.createdBy,
// //       createdByName: r.createdByName,
// //       assignedToName: r.assignedToName,
// //       lastMessageAt: r.lastMessageAt,
// //       lastSupportMessageAt: r.lastSupportMessageAt,
// //       resolvedAt: r.resolvedAt,
// //       createdAt: r.createdAt,
// //     }));
// //   }

// //   async createTicket(a: ClientActor, input: any, files: Express.Multer.File[]) {
// //     if (!(await this.canCreate(a))) {
// //       throw new ForbiddenError(
// //         "You don't have permission to raise support tickets.",
// //       );
// //     }
// //     const subject = clip(input.subject, 160);
// //     const body = clip(input.description ?? input.body, 5000);
// //     if (subject.length < 4)
// //       throw new BadRequestError(
// //         "Please write a short subject (at least 4 characters).",
// //       );
// //     if (body.length < 10)
// //       throw new BadRequestError(
// //         "Please describe the problem (at least 10 characters).",
// //       );
// //     const category: TicketCategory = TICKET_CATEGORIES.includes(input.category)
// //       ? input.category
// //       : "other";
// //     const priority: TicketPriority = TICKET_PRIORITIES.includes(input.priority)
// //       ? input.priority
// //       : "normal";

// //     let locationId: string | null = clip(input.locationId, 36) || null;
// //     if (a.role === "tenant_super_admin") {
// //       if (locationId) {
// //         const ok = await sequelize.query(
// //           `SELECT id FROM locations WHERE id = :id AND tenant_id = :t LIMIT 1`,
// //           {
// //             replacements: { id: locationId, t: a.tenantId },
// //             type: QueryTypes.SELECT,
// //           },
// //         );
// //         if (!ok.length)
// //           throw new BadRequestError(
// //             "That branch does not belong to your account.",
// //           );
// //       }
// //     } else {
// //       if (locationId && !a.locationIds.includes(locationId)) {
// //         throw new ForbiddenError(
// //           "You can only raise tickets for your own branch.",
// //         );
// //       }
// //       if (!locationId) locationId = a.locationIds[0] ?? null;
// //     }

// //     const name = await supportDirectory.getUserName(a.id);
// //     const now = new Date();

// //     const { ticket, message } = await sequelize.transaction(
// //       async (tx: Transaction) => {
// //         const ticket = await SupportTicket.create(
// //           {
// //             tenantId: a.tenantId,
// //             locationId,
// //             createdBy: a.id,
// //             createdByName: name,
// //             createdByRole: a.role,
// //             subject,
// //             category,
// //             priority,
// //             status: "open",
// //             context: cleanContext(input.context, a.role),
// //             lastMessageAt: now,
// //             lastClientMessageAt: now,
// //           },
// //           { transaction: tx },
// //         );
// //         const message = await SupportTicketMessage.create(
// //           {
// //             ticketId: ticket.id,
// //             tenantId: a.tenantId,
// //             authorType: "client",
// //             authorId: a.id,
// //             authorName: name,
// //             body,
// //           },
// //           { transaction: tx },
// //         );
// //         return { ticket, message };
// //       },
// //     );

// //     try {
// //       await supportFileService.saveAll(files, {
// //         tenantId: a.tenantId,
// //         ticketId: ticket.id,
// //         messageId: message.id,
// //         direction: "client_to_support",
// //         actor: { id: a.id, name },
// //       });
// //     } catch (err) {
// //       // Nothing half-made: remove the ticket if the attachments were rejected.
// //       await SupportTicketMessage.destroy({ where: { ticketId: ticket.id } });
// //       await ticket.destroy();
// //       throw err;
// //     }

// //     const tenant = await supportDirectory.getTenantInfo(a.tenantId);
// //     const staff = await notificationService.supportStaffIds();
// //     await notificationService.notify({
// //       userIds: staff,
// //       tenantId: null,
// //       eventKey: "ticket.created",
// //       title: `New ticket ${ticketCode(ticket.ticketNo)}: ${subject}`,
// //       body: `${tenant?.name ?? "A client"} - ${name} (${priority} priority)`,
// //       link: `/platform/support/${ticket.id}`,
// //       entityType: "ticket",
// //       entityId: ticket.id,
// //       email: process.env.SUPPORT_NOTIFY_EMAILS
// //         ? {
// //             to: process.env.SUPPORT_NOTIFY_EMAILS.split(",").map((s) =>
// //               s.trim(),
// //             ),
// //           }
// //         : null,
// //     });

// //     return this.getTicketForClient(a, ticket.id);
// //   }

// //   /** What the "New ticket" form needs: allowed actions, branches, limits. */
// //   async clientMeta(a: ClientActor) {
// //     const canCreate =
// //       a.role === "tenant_super_admin" || (await this.canCreate(a));
// //     const canViewAll =
// //       a.role === "tenant_super_admin" || (await this.canViewAll(a));
// //     const canApproveLive =
// //       a.role === "tenant_super_admin" ||
// //       (await permissionsService.can(
// //         a.tenantId,
// //         a.role,
// //         "liveaccess.approve",
// //         a.id,
// //       ));
// //     const rows =
// //       a.role === "tenant_super_admin"
// //         ? await sequelize.query<{ id: string; name: string }>(
// //             `SELECT id, name FROM locations WHERE tenant_id = :t AND status = 'active' ORDER BY name`,
// //             { replacements: { t: a.tenantId }, type: QueryTypes.SELECT },
// //           )
// //         : a.locationIds.length
// //           ? await sequelize.query<{ id: string; name: string }>(
// //               `SELECT id, name FROM locations WHERE tenant_id = :t AND id IN (:ids) ORDER BY name`,
// //               {
// //                 replacements: { t: a.tenantId, ids: a.locationIds },
// //                 type: QueryTypes.SELECT,
// //               },
// //             )
// //           : [];
// //     return {
// //       canCreate,
// //       canViewAll,
// //       canApproveLive,
// //       locations: rows,
// //       categories: TICKET_CATEGORIES,
// //       priorities: TICKET_PRIORITIES,
// //       limits: {
// //         maxFiles: 5,
// //         maxFileMb: 10,
// //         types: ["JPG", "PNG", "WEBP", "GIF", "PDF"],
// //       },
// //     };
// //   }

// //   async listForClient(a: ClientActor, q: any) {
// //     const base = await this.visibilityWhere(a);
// //     const where: any = { ...base };
// //     if (q.status && TICKET_STATUSES.includes(q.status)) where.status = q.status;
// //     else if (q.status === "active")
// //       where.status = { [Op.in]: ACTIVE_TICKET_STATUSES };
// //     if (q.mine === "1" || q.mine === "true") {
// //       delete where[Op.or];
// //       where.createdBy = a.id;
// //     }
// //     const { limit, page, offset } = pageOpts(q);
// //     const { rows, count } = await SupportTicket.findAndCountAll({
// //       where,
// //       order: [["lastMessageAt", "DESC"]],
// //       limit,
// //       offset,
// //     });

// //     const counts = (await SupportTicket.findAll({
// //       where: base as any,
// //       attributes: ["status", [sequelize.fn("COUNT", sequelize.col("id")), "n"]],
// //       group: ["status"],
// //       raw: true,
// //     })) as unknown as { status: TicketStatus; n: string }[];
// //     const summary: Record<string, number> = {
// //       open: 0,
// //       in_progress: 0,
// //       waiting_on_client: 0,
// //       resolved: 0,
// //       closed: 0,
// //     };
// //     for (const c of counts) summary[c.status] = Number(c.n);

// //     return {
// //       items: await this.serializeTickets(rows),
// //       total: count,
// //       page,
// //       limit,
// //       summary,
// //       canCreate: await this.canCreate(a),
// //     };
// //   }

// //   private async loadMessages(
// //     ticketId: string,
// //     includeInternal: boolean,
// //     fileBase: string,
// //   ) {
// //     const msgs = await SupportTicketMessage.findAll({
// //       where: { ticketId, ...(includeInternal ? {} : { isInternal: false }) },
// //       order: [["createdAt", "ASC"]],
// //     });
// //     const files = await SupportFile.findAll({ where: { ticketId } });
// //     const byMsg = new Map<string, any[]>();
// //     for (const f of files) {
// //       const list = byMsg.get(f.messageId || "") ?? [];
// //       list.push(supportFileService.serialize(f, fileBase));
// //       byMsg.set(f.messageId || "", list);
// //     }
// //     return msgs.map((m) => ({
// //       id: m.id,
// //       authorType: m.authorType,
// //       authorName: m.authorName,
// //       body: m.body,
// //       isInternal: m.isInternal,
// //       createdAt: m.createdAt,
// //       files: byMsg.get(m.id) ?? [],
// //     }));
// //   }

// //   async getTicketForClient(a: ClientActor, id: string) {
// //     const t = await this.loadVisibleTicket(a, id);
// //     const [ticket] = await this.serializeTickets([t]);
// //     const liveRows = await sequelize.query<any>(
// //       `SELECT id, status, mode, reason, requested_by_name AS requestedByName,
// //               request_expires_at AS requestExpiresAt, approved_until AS approvedUntil,
// //               duration_minutes AS durationMinutes, ends_at AS endsAt
// //          FROM live_access_sessions
// //         WHERE ticket_id = :id AND tenant_id = :t
// //           AND ((status = 'requested' AND request_expires_at > NOW())
// //             OR (status = 'approved' AND approved_until > NOW())
// //             OR (status = 'active' AND ends_at > NOW()))
// //         ORDER BY requested_at DESC LIMIT 1`,
// //       { replacements: { id: t.id, t: a.tenantId }, type: QueryTypes.SELECT },
// //     );
// //     const canApproveLive =
// //       a.role === "tenant_super_admin" ||
// //       (await permissionsService.can(
// //         a.tenantId,
// //         a.role,
// //         "liveaccess.approve",
// //         a.id,
// //       ));
// //     const canReply =
// //       t.status !== "closed" &&
// //       (t.createdBy === a.id ||
// //         a.role === "tenant_super_admin" ||
// //         (await this.canViewAll(a)));
// //     return {
// //       ...ticket,
// //       context: t.context,
// //       canReply,
// //       liveSession: liveRows[0]
// //         ? { ...liveRows[0], canApprove: canApproveLive }
// //         : null,
// //       canClose: t.status !== "closed" && canReply,
// //       canReopen: t.status === "resolved" || t.status === "closed",
// //       messages: await this.loadMessages(t.id, false, CLIENT_FILE_BASE),
// //     };
// //   }

// //   async replyAsClient(
// //     a: ClientActor,
// //     id: string,
// //     input: any,
// //     files: Express.Multer.File[],
// //   ) {
// //     const t = await this.loadVisibleTicket(a, id);
// //     const body = clip(input.body, 5000);
// //     if (!body && !files.length)
// //       throw new BadRequestError("Write a message or attach a file.");
// //     if (t.status === "closed") {
// //       throw new BadRequestError(
// //         "This ticket is closed. Please reopen it or raise a new ticket.",
// //       );
// //     }
// //     if (
// //       !(
// //         t.createdBy === a.id ||
// //         a.role === "tenant_super_admin" ||
// //         (await this.canViewAll(a))
// //       )
// //     ) {
// //       throw new ForbiddenError("You can't reply to this ticket.");
// //     }
// //     const name = await supportDirectory.getUserName(a.id);
// //     const now = new Date();
// //     const message = await SupportTicketMessage.create({
// //       ticketId: t.id,
// //       tenantId: t.tenantId,
// //       authorType: "client",
// //       authorId: a.id,
// //       authorName: name,
// //       body: body || "(attachment)",
// //     });
// //     try {
// //       await supportFileService.saveAll(files, {
// //         tenantId: t.tenantId,
// //         ticketId: t.id,
// //         messageId: message.id,
// //         direction: "client_to_support",
// //         actor: { id: a.id, name },
// //       });
// //     } catch (err) {
// //       await message.destroy();
// //       throw err;
// //     }
// //     const reopened = t.status === "resolved";
// //     await t.update({
// //       status:
// //         reopened || t.status === "waiting_on_client"
// //           ? t.assignedTo
// //             ? "in_progress"
// //             : "open"
// //           : t.status,
// //       lastMessageAt: now,
// //       lastClientMessageAt: now,
// //       resolvedAt: reopened ? null : t.resolvedAt,
// //     });
// //     await this.notifyStaffOfClientReply(t, name, reopened, body);
// //     return this.getTicketForClient(a, t.id);
// //   }

// //   private async notifyStaffOfClientReply(
// //     t: SupportTicket,
// //     name: string,
// //     reopened: boolean,
// //     body: string,
// //   ) {
// //     const recipients = t.assignedTo
// //       ? [t.assignedTo]
// //       : await notificationService.supportStaffIds();
// //     await notificationService.notify({
// //       userIds: recipients,
// //       tenantId: null,
// //       eventKey: reopened ? "ticket.reopened" : "ticket.client_replied",
// //       title: `${reopened ? "Reopened" : "Reply"} on ${ticketCode(t.ticketNo)}: ${t.subject}`,
// //       body: `${name}: ${body.slice(0, 160)}`,
// //       link: `/platform/support/${t.id}`,
// //       entityType: "ticket",
// //       entityId: t.id,
// //     });
// //   }

// //   async closeAsClient(a: ClientActor, id: string) {
// //     const t = await this.loadVisibleTicket(a, id);
// //     if (t.status === "closed") return this.getTicketForClient(a, id);
// //     if (
// //       !(
// //         t.createdBy === a.id ||
// //         a.role === "tenant_super_admin" ||
// //         (await this.canViewAll(a))
// //       )
// //     ) {
// //       throw new ForbiddenError("You can't close this ticket.");
// //     }
// //     const name = await supportDirectory.getUserName(a.id);
// //     await t.update({
// //       status: "closed",
// //       closedAt: new Date(),
// //       resolvedAt: t.resolvedAt ?? new Date(),
// //     });
// //     await this.systemMessage(
// //       t,
// //       `${name} marked this ticket as solved and closed it.`,
// //     );
// //     return this.getTicketForClient(a, id);
// //   }

// //   async reopenAsClient(a: ClientActor, id: string) {
// //     const t = await this.loadVisibleTicket(a, id);
// //     if (t.status !== "resolved" && t.status !== "closed") {
// //       throw new BadRequestError("This ticket is already open.");
// //     }
// //     const name = await supportDirectory.getUserName(a.id);
// //     await t.update({
// //       status: t.assignedTo ? "in_progress" : "open",
// //       resolvedAt: null,
// //       closedAt: null,
// //       lastMessageAt: new Date(),
// //       lastClientMessageAt: new Date(),
// //     });
// //     await this.systemMessage(t, `${name} reopened this ticket.`);
// //     await this.notifyStaffOfClientReply(
// //       t,
// //       name,
// //       true,
// //       "Ticket reopened by the client.",
// //     );
// //     return this.getTicketForClient(a, id);
// //   }

// //   private async systemMessage(
// //     t: SupportTicket,
// //     body: string,
// //     internal = false,
// //   ) {
// //     await SupportTicketMessage.create({
// //       ticketId: t.id,
// //       tenantId: t.tenantId,
// //       authorType: "system",
// //       authorId: null,
// //       authorName: "System",
// //       body,
// //       isInternal: internal,
// //     });
// //   }

// //   /** People on the client side who should hear about this ticket. */
// //   private async clientAudience(t: SupportTicket): Promise<string[]> {
// //     const ids = new Set<string>([t.createdBy]);
// //     for (const id of await supportDirectory.getBranchTicketViewerIds(
// //       t.tenantId,
// //       t.locationId,
// //     ))
// //       ids.add(id);
// //     return [...ids];
// //   }

// //   private async clientEmail(t: SupportTicket) {
// //     const info = await supportDirectory.getTenantInfo(t.tenantId);
// //     const to = info?.billingEmail ? [info.billingEmail] : [];
// //     return to.length ? { to, ctaLabel: "Open ticket" } : null;
// //   }

// //   async openFileForClient(a: ClientActor, fileId: string) {
// //     const f = await SupportFile.findOne({
// //       where: { id: fileId, tenantId: a.tenantId },
// //     });
// //     if (!f || !f.ticketId) throw new NotFoundError("File not found");
// //     await this.loadVisibleTicket(a, f.ticketId); // same visibility rules as the ticket
// //     return this.openFile(f);
// //   }

// //   async openFileForStaff(fileId: string) {
// //     const f = await SupportFile.findByPk(fileId);
// //     if (!f) throw new NotFoundError("File not found");
// //     return this.openFile(f);
// //   }

// //   private async openFile(f: SupportFile) {
// //     if (!supportFileService.isAvailable(f)) {
// //       throw new NotFoundError("This file is no longer available.");
// //     }
// //     if (!f.downloadedAt) await f.update({ downloadedAt: new Date() });
// //     return { file: f, stream: await supportStorage.get(f.storageKey) };
// //   }

// //   /* ================================================================ */
// //   /* PLATFORM (SUPPORT TEAM) SIDE                                      */
// //   /* ================================================================ */

// //   async staffCounters(staff: StaffActor) {
// //     const rows = await sequelize.query<any>(
// //       `SELECT
// //          SUM(t.status = 'open') AS open,
// //          SUM(t.status = 'in_progress') AS inProgress,
// //          SUM(t.status = 'waiting_on_client') AS waiting,
// //          SUM(t.status IN ('open','in_progress','waiting_on_client') AND t.assigned_to IS NULL) AS unassigned,
// //          SUM(t.status IN ('open','in_progress','waiting_on_client') AND t.assigned_to = :me) AS mine,
// //          SUM(${OVERDUE_SQL}) AS overdue,
// //          SUM(t.status = 'resolved') AS resolved
// //        FROM support_tickets t`,
// //       { replacements: { me: staff.id }, type: QueryTypes.SELECT },
// //     );
// //     const r = rows[0] || {};
// //     const n = (v: any) => Number(v) || 0;
// //     return {
// //       open: n(r.open),
// //       inProgress: n(r.inProgress),
// //       waiting: n(r.waiting),
// //       unassigned: n(r.unassigned),
// //       mine: n(r.mine),
// //       overdue: n(r.overdue),
// //       resolved: n(r.resolved),
// //     };
// //   }

// //   async listForStaff(staff: StaffActor, q: any) {
// //     const where: string[] = ["1=1"];
// //     const rep: any = { me: staff.id };
// //     if (q.status === "active")
// //       where.push("t.status IN ('open','in_progress','waiting_on_client')");
// //     else if (TICKET_STATUSES.includes(q.status)) {
// //       where.push("t.status = :status");
// //       rep.status = q.status;
// //     }
// //     if (TICKET_PRIORITIES.includes(q.priority)) {
// //       where.push("t.priority = :priority");
// //       rep.priority = q.priority;
// //     }
// //     if (TICKET_CATEGORIES.includes(q.category)) {
// //       where.push("t.category = :category");
// //       rep.category = q.category;
// //     }
// //     if (q.tenantId) {
// //       where.push("t.tenant_id = :tenantId");
// //       rep.tenantId = String(q.tenantId);
// //     }
// //     if (q.assigned === "me") where.push("t.assigned_to = :me");
// //     else if (q.assigned === "unassigned") where.push("t.assigned_to IS NULL");
// //     else if (q.assigned && q.assigned !== "any") {
// //       where.push("t.assigned_to = :assignee");
// //       rep.assignee = String(q.assigned);
// //     }
// //     if (q.overdue === "1" || q.overdue === "true") where.push(OVERDUE_SQL);
// //     const search = clip(q.q, 80);
// //     if (search) {
// //       where.push(
// //         "(t.subject LIKE :like OR ten.name LIKE :like OR t.created_by_name LIKE :like OR t.ticket_no = :num)",
// //       );
// //       rep.like = `%${search.replace(/[%_]/g, "")}%`;
// //       rep.num = Number(search.replace(/\D/g, "")) || -1;
// //     }
// //     const { limit, page, offset } = pageOpts(q);
// //     rep.limit = limit;
// //     rep.offset = offset;
// //     const order =
// //       q.sort === "recent"
// //         ? "t.last_message_at DESC"
// //         : "FIELD(t.status,'open','in_progress','waiting_on_client','resolved','closed'), FIELD(t.priority,'urgent','high','normal','low'), t.last_message_at DESC";

// //     const from = `FROM support_tickets t
// //        JOIN tenants ten ON ten.id = t.tenant_id
// //        LEFT JOIN locations loc ON loc.id = t.location_id
// //       WHERE ${where.join(" AND ")}`;
// //     const items = await sequelize.query<any>(
// //       `SELECT t.id, t.ticket_no AS ticketNo, t.subject, t.category, t.priority, t.status,
// //               t.tenant_id AS tenantId, ten.name AS tenantName, t.location_id AS locationId,
// //               loc.name AS locationName, t.created_by_name AS createdByName,
// //               t.created_by_role AS createdByRole, t.assigned_to AS assignedTo,
// //               t.assigned_to_name AS assignedToName, t.last_message_at AS lastMessageAt,
// //               t.last_client_message_at AS lastClientMessageAt,
// //               t.last_support_message_at AS lastSupportMessageAt, t.created_at AS createdAt,
// //               ${OVERDUE_SQL} AS overdue
// //          ${from} ORDER BY ${order} LIMIT :limit OFFSET :offset`,
// //       { replacements: rep, type: QueryTypes.SELECT },
// //     );
// //     const total = await sequelize.query<{ n: number }>(
// //       `SELECT COUNT(*) AS n ${from}`,
// //       { replacements: rep, type: QueryTypes.SELECT },
// //     );
// //     return {
// //       items: items.map((r) => ({
// //         ...r,
// //         code: ticketCode(r.ticketNo),
// //         overdue: !!Number(r.overdue),
// //       })),
// //       total: Number(total[0]?.n) || 0,
// //       page,
// //       limit,
// //     };
// //   }

// //   async getForStaff(staff: StaffActor, id: string) {
// //     const t = await SupportTicket.findByPk(id);
// //     if (!t) throw new NotFoundError("Ticket not found");
// //     const [tenant, locationName, live] = await Promise.all([
// //       supportDirectory.getTenantInfo(t.tenantId),
// //       supportDirectory.getLocationName(t.locationId),
// //       sequelize.query(
// //         `SELECT id, status, mode FROM live_access_sessions
// //           WHERE ticket_id = :id AND status IN ('requested','approved','active')
// //           ORDER BY requested_at DESC LIMIT 1`,
// //         { replacements: { id }, type: QueryTypes.SELECT },
// //       ),
// //     ]);
// //     const [base] = await this.serializeTickets([t]);
// //     return {
// //       ...base,
// //       context: t.context,
// //       assignedTo: t.assignedTo,
// //       firstResponseAt: t.firstResponseAt,
// //       lastClientMessageAt: t.lastClientMessageAt,
// //       closedAt: t.closedAt,
// //       tenant: tenant && {
// //         id: tenant.id,
// //         name: tenant.name,
// //         plan: tenant.plan,
// //         status: tenant.status,
// //         supportEmail: tenant.supportEmail,
// //       },
// //       locationName,
// //       openLiveSession: (live as any[])[0] || null,
// //       messages: await this.loadMessages(t.id, true, STAFF_FILE_BASE),
// //     };
// //   }

// //   async replyAsStaff(
// //     staff: StaffActor,
// //     id: string,
// //     input: any,
// //     files: Express.Multer.File[],
// //   ) {
// //     const t = await SupportTicket.findByPk(id);
// //     if (!t) throw new NotFoundError("Ticket not found");
// //     const body = clip(input.body, 5000);
// //     const internal =
// //       input.internal === true ||
// //       input.internal === "true" ||
// //       input.internal === "1";
// //     if (!body && !files.length)
// //       throw new BadRequestError("Write a message or attach a file.");
// //     if (internal && files.length)
// //       throw new BadRequestError("Internal notes can't have attachments.");
// //     const name = await supportDirectory.getUserName(staff.id);
// //     const now = new Date();

// //     const message = await SupportTicketMessage.create({
// //       ticketId: t.id,
// //       tenantId: t.tenantId,
// //       authorType: "support",
// //       authorId: staff.id,
// //       authorName: name,
// //       body: body || "(attachment)",
// //       isInternal: internal,
// //     });
// //     try {
// //       await supportFileService.saveAll(files, {
// //         tenantId: t.tenantId,
// //         ticketId: t.id,
// //         messageId: message.id,
// //         direction: "support_to_client",
// //         actor: { id: staff.id, name },
// //       });
// //     } catch (err) {
// //       await message.destroy();
// //       throw err;
// //     }

// //     if (internal) {
// //       const mentions: string[] = Array.isArray(input.mentionUserIds)
// //         ? input.mentionUserIds.slice(0, 10)
// //         : [];
// //       if (mentions.length) {
// //         const valid = new Set(
// //           (await supportDirectory.getSupportStaff()).map((s) => s.id),
// //         );
// //         await notificationService.notify({
// //           userIds: mentions.filter((m) => valid.has(m) && m !== staff.id),
// //           tenantId: null,
// //           eventKey: "ticket.mentioned",
// //           title: `${name} mentioned you on ${ticketCode(t.ticketNo)}`,
// //           body: body.slice(0, 200),
// //           link: `/platform/support/${t.id}`,
// //           entityType: "ticket",
// //           entityId: t.id,
// //         });
// //       }
// //       return this.getForStaff(staff, t.id);
// //     }

// //     const wanted: TicketStatus | undefined = TICKET_STATUSES.includes(
// //       input.setStatus,
// //     )
// //       ? input.setStatus
// //       : undefined;
// //     const nextStatus: TicketStatus =
// //       wanted ??
// //       (t.status === "open" || t.status === "in_progress"
// //         ? "waiting_on_client"
// //         : t.status);
// //     const patch: any = {
// //       lastMessageAt: now,
// //       lastSupportMessageAt: now,
// //       firstResponseAt: t.firstResponseAt ?? now,
// //       status: nextStatus,
// //     };
// //     if (!t.assignedTo) {
// //       patch.assignedTo = staff.id;
// //       patch.assignedToName = name;
// //     }
// //     if (nextStatus === "resolved") patch.resolvedAt = now;
// //     if (nextStatus === "closed") patch.closedAt = now;
// //     await t.update(patch);

// //     await notificationService.notify({
// //       userIds: await this.clientAudience(t),
// //       tenantId: t.tenantId,
// //       eventKey:
// //         nextStatus === "resolved"
// //           ? "ticket.resolved"
// //           : "ticket.support_replied",
// //       title:
// //         nextStatus === "resolved"
// //           ? `${ticketCode(t.ticketNo)} was resolved`
// //           : `Support replied: ${t.subject}`,
// //       body: body.slice(0, 200),
// //       link: `/app/support/${t.id}`,
// //       entityType: "ticket",
// //       entityId: t.id,
// //       email: await this.clientEmail(t),
// //     });
// //     return this.getForStaff(staff, t.id);
// //   }

// //   async assign(staff: StaffActor, id: string, assigneeId: string | null) {
// //     const t = await SupportTicket.findByPk(id);
// //     if (!t) throw new NotFoundError("Ticket not found");
// //     const actor = await supportDirectory.getUserName(staff.id);
// //     if (!assigneeId) {
// //       await t.update({ assignedTo: null, assignedToName: null });
// //       await this.systemMessage(t, `${actor} unassigned this ticket.`, true);
// //       return this.getForStaff(staff, id);
// //     }
// //     const team = await supportDirectory.getSupportStaff();
// //     const person = team.find((s) => s.id === assigneeId);
// //     if (!person)
// //       throw new BadRequestError("That person is not on the support team.");
// //     await t.update({
// //       assignedTo: person.id,
// //       assignedToName: person.name,
// //       status: t.status === "open" ? "in_progress" : t.status,
// //     });
// //     await this.systemMessage(
// //       t,
// //       `${actor} assigned this ticket to ${person.name}.`,
// //       true,
// //     );
// //     if (person.id !== staff.id) {
// //       await notificationService.notify({
// //         userIds: [person.id],
// //         tenantId: null,
// //         eventKey: "ticket.assigned_to_me",
// //         title: `${ticketCode(t.ticketNo)} was assigned to you`,
// //         body: t.subject,
// //         link: `/platform/support/${t.id}`,
// //         entityType: "ticket",
// //         entityId: t.id,
// //       });
// //     }
// //     await notificationService.notify({
// //       userIds: await this.clientAudience(t),
// //       tenantId: t.tenantId,
// //       eventKey: "ticket.assigned_to_support",
// //       title: `${person.name} from support picked up ${ticketCode(t.ticketNo)}`,
// //       body: t.subject,
// //       link: `/app/support/${t.id}`,
// //       entityType: "ticket",
// //       entityId: t.id,
// //     });
// //     return this.getForStaff(staff, id);
// //   }

// //   async updateMeta(staff: StaffActor, id: string, input: any) {
// //     const t = await SupportTicket.findByPk(id);
// //     if (!t) throw new NotFoundError("Ticket not found");
// //     const actor = await supportDirectory.getUserName(staff.id);
// //     const patch: any = {};
// //     const notes: string[] = [];
// //     if (input.priority !== undefined) {
// //       if (!TICKET_PRIORITIES.includes(input.priority))
// //         throw new BadRequestError("Invalid priority.");
// //       if (input.priority !== t.priority) {
// //         patch.priority = input.priority;
// //         notes.push(`priority to ${input.priority}`);
// //       }
// //     }
// //     if (input.category !== undefined) {
// //       if (!TICKET_CATEGORIES.includes(input.category))
// //         throw new BadRequestError("Invalid category.");
// //       if (input.category !== t.category) {
// //         patch.category = input.category;
// //         notes.push(`category to ${input.category}`);
// //       }
// //     }
// //     let statusChanged: TicketStatus | null = null;
// //     if (input.status !== undefined) {
// //       if (!TICKET_STATUSES.includes(input.status))
// //         throw new BadRequestError("Invalid status.");
// //       if (input.status !== t.status) {
// //         patch.status = input.status;
// //         statusChanged = input.status;
// //         notes.push(`status to ${String(input.status).replace(/_/g, " ")}`);
// //         patch.resolvedAt =
// //           input.status === "resolved"
// //             ? new Date()
// //             : input.status === "closed"
// //               ? (t.resolvedAt ?? new Date())
// //               : null;
// //         patch.closedAt = input.status === "closed" ? new Date() : null;
// //       }
// //     }
// //     if (!notes.length) return this.getForStaff(staff, id);
// //     await t.update(patch);
// //     await this.systemMessage(
// //       t,
// //       `${actor} changed ${notes.join(", ")}.`,
// //       !statusChanged,
// //     );
// //     if (statusChanged) {
// //       await notificationService.notify({
// //         userIds: await this.clientAudience(t),
// //         tenantId: t.tenantId,
// //         eventKey:
// //           statusChanged === "resolved"
// //             ? "ticket.resolved"
// //             : "ticket.status_changed",
// //         title:
// //           statusChanged === "resolved"
// //             ? `${ticketCode(t.ticketNo)} was resolved`
// //             : `${ticketCode(t.ticketNo)} is now ${statusChanged.replace(/_/g, " ")}`,
// //         body: t.subject,
// //         link: `/app/support/${t.id}`,
// //         entityType: "ticket",
// //         entityId: t.id,
// //         email: statusChanged === "resolved" ? await this.clientEmail(t) : null,
// //       });
// //     }
// //     return this.getForStaff(staff, id);
// //   }

// //   async revokeFile(staff: StaffActor, fileId: string) {
// //     const f = await SupportFile.findByPk(fileId);
// //     if (!f) throw new NotFoundError("File not found");
// //     await f.update({ revokedAt: new Date() });
// //     await supportStorage.remove(f.storageKey);
// //     return { id: f.id, revoked: true };
// //   }

// //   async team() {
// //     return supportDirectory.getSupportStaff();
// //   }

// //   /* ================================================================ */
// //   /* SCHEDULED MAINTENANCE (called every 10 minutes by the scheduler)  */
// //   /* ================================================================ */

// //   async runMaintenance() {
// //     let overdue = 0,
// //       reminders = 0,
// //       autoClosed = 0;

// //     // 1. overdue tickets -> alert the assignee (or the team), once a day per ticket
// //     const over = await sequelize.query<any>(
// //       `SELECT t.id, t.ticket_no AS ticketNo, t.subject, t.assigned_to AS assignedTo
// //          FROM support_tickets t WHERE ${OVERDUE_SQL}
// //           AND NOT EXISTS (SELECT 1 FROM notifications n WHERE n.entity_id = t.id
// //                            AND n.event_key = 'ticket.overdue'
// //                            AND n.created_at > NOW() - INTERVAL 24 HOUR)
// //         LIMIT 100`,
// //       { type: QueryTypes.SELECT },
// //     );
// //     for (const t of over) {
// //       const to = t.assignedTo
// //         ? [t.assignedTo]
// //         : await notificationService.supportStaffIds();
// //       await notificationService.notify({
// //         userIds: to,
// //         tenantId: null,
// //         eventKey: "ticket.overdue",
// //         title: `${ticketCode(t.ticketNo)} needs a reply`,
// //         body: t.subject,
// //         link: `/platform/support/${t.id}`,
// //         entityType: "ticket",
// //         entityId: t.id,
// //       });
// //       overdue++;
// //     }

// //     // 2. waiting on the client for 48h -> gentle reminder to them, once
// //     const waiting = await sequelize.query<any>(
// //       `SELECT t.id FROM support_tickets t
// //         WHERE t.status = 'waiting_on_client'
// //           AND t.last_support_message_at < NOW() - INTERVAL 48 HOUR
// //           AND NOT EXISTS (SELECT 1 FROM notifications n WHERE n.entity_id = t.id
// //                            AND n.event_key = 'ticket.waiting_reminder')
// //         LIMIT 100`,
// //       { type: QueryTypes.SELECT },
// //     );
// //     for (const w of waiting) {
// //       const t = await SupportTicket.findByPk(w.id);
// //       if (!t) continue;
// //       await notificationService.notify({
// //         userIds: await this.clientAudience(t),
// //         tenantId: t.tenantId,
// //         eventKey: "ticket.waiting_reminder",
// //         title: `Support is waiting for your reply on ${ticketCode(t.ticketNo)}`,
// //         body: t.subject,
// //         link: `/app/support/${t.id}`,
// //         entityType: "ticket",
// //         entityId: t.id,
// //       });
// //       reminders++;
// //     }

// //     // 3. resolved for 7 days with no reply -> close
// //     const [, meta] = (await sequelize.query(
// //       `UPDATE support_tickets SET status = 'closed', closed_at = NOW()
// //         WHERE status = 'resolved' AND resolved_at < NOW() - INTERVAL 7 DAY`,
// //     )) as any;
// //     autoClosed = Number(meta?.affectedRows ?? meta ?? 0) || 0;

// //     return { overdue, reminders, autoClosed };
// //   }
// // }

// // export default new SupportService();

// import { Op, QueryTypes, Transaction } from "sequelize";
// import sequelize from "../db/models/sequelize";
// import SupportTicket from "../db/models/supportTicket";
// import SupportTicketMessage from "../db/models/supportTicketMessage";
// import SupportFile from "../db/models/supportFile";
// import permissionsService from "./permissions.service";
// import notificationService from "./notification.service";
// import supportDirectory from "./supportDirectory.service";
// import supportAudit from "./supportAudit.service";
// import supportSecretService from "./supportSecret.service";
// import { emitTicketChanged } from "./realTimeBus";
// import supportFileService from "./supportFile.service";
// import supportStorage from "./supportStorage.service";
// import {
//   ACTIVE_TICKET_STATUSES,
//   OVERDUE_HOURS,
//   TICKET_CATEGORIES,
//   TICKET_PRIORITIES,
//   TICKET_STATUSES,
//   TicketCategory,
//   TicketPriority,
//   TicketStatus,
// } from "../constants/support.constants";
// import {
//   BadRequestError,
//   ForbiddenError,
//   NotFoundError,
// } from "../utils/errors/app.error";

// /* ------------------------------------------------------------------ */
// /* shapes                                                              */
// /* ------------------------------------------------------------------ */

// export interface ClientActor {
//   id: string;
//   tenantId: string;
//   role: string;
//   locationIds: string[];
// }
// export interface StaffActor {
//   id: string;
//   role: string;
// }

// const CLIENT_FILE_BASE = "/support";
// const STAFF_FILE_BASE = "/platform-support";

// export const CANNED_REPLIES = [
//   {
//     id: "ack",
//     title: "We're on it",
//     body: "Thanks for reaching out - we've received your request and are looking into it now. We'll update you here shortly.",
//   },
//   {
//     id: "more-info",
//     title: "Need more details",
//     body: "To help us fix this quickly, could you please share a screenshot of the screen and tell us roughly when it started happening?",
//   },
//   {
//     id: "restart",
//     title: "Please restart the app",
//     body: "Could you please close the GameOn app completely, open it again and let us know if the problem is still there?",
//   },
//   {
//     id: "update",
//     title: "Update the app",
//     body: "Please update to the latest version of the GameOn app (Settings → About) and check again. If it still happens, reply here and we'll take a closer look.",
//   },
//   {
//     id: "live",
//     title: "Ask for live help",
//     body: "If you're comfortable with it, we can take a look at your screen together. We'll send a live-access request - you stay in control and can end it at any moment.",
//   },
//   {
//     id: "resolved",
//     title: "Marking as resolved",
//     body: "We've fixed this on our side. Please check and reply here if anything still looks wrong - otherwise we'll close this ticket in a few days.",
//   },
// ];

// const OVERDUE_SQL = `(
//   t.status IN ('open','in_progress')
//   AND (t.last_support_message_at IS NULL OR t.last_support_message_at < t.last_client_message_at)
//   AND TIMESTAMPDIFF(HOUR, COALESCE(t.last_client_message_at, t.created_at), NOW()) >=
//       CASE t.priority WHEN 'urgent' THEN ${OVERDUE_HOURS.urgent} WHEN 'high' THEN ${OVERDUE_HOURS.high}
//                       WHEN 'normal' THEN ${OVERDUE_HOURS.normal} ELSE ${OVERDUE_HOURS.low} END
// )`;

// const ticketCode = (no: number) => `TKT-${String(no).padStart(4, "0")}`;
// const clip = (s: unknown, n: number) =>
//   typeof s === "string" ? s.trim().slice(0, n) : "";

// function pageOpts(q: { page?: any; limit?: any }) {
//   const limit = Math.min(Math.max(Number(q.limit) || 20, 1), 50);
//   const page = Math.max(Number(q.page) || 1, 1);
//   return { limit, page, offset: (page - 1) * limit };
// }

// /** Only these, only short - the browser/app tells us where the problem is. */
// function cleanContext(raw: any, role: string) {
//   const c = raw && typeof raw === "object" ? raw : {};
//   return {
//     appVersion: clip(c.appVersion, 40) || null,
//     platform: c.platform === "desktop" ? "desktop" : "web",
//     os: clip(c.os, 80) || null,
//     browser: clip(c.browser, 160) || null,
//     page: clip(c.page, 160) || null,
//     screen: clip(c.screen, 20) || null,
//     timezone: clip(c.timezone, 60) || null,
//     counterName: clip(c.counterName, 80) || null,
//     role,
//   };
// }

// class SupportService {
//   /* ================================================================ */
//   /* CLIENT SIDE                                                       */
//   /* ================================================================ */

//   private async canCreate(a: ClientActor) {
//     return permissionsService.can(a.tenantId, a.role, "support.create", a.id);
//   }
//   private async canViewAll(a: ClientActor) {
//     return permissionsService.can(a.tenantId, a.role, "support.view_all", a.id);
//   }

//   /** The tickets this person may see (own, or their branches', or all for an owner). */
//   private async visibilityWhere(a: ClientActor) {
//     if (a.role === "tenant_super_admin") return { tenantId: a.tenantId };
//     const create = await this.canCreate(a);
//     const viewAll = await this.canViewAll(a);
//     if (!create && !viewAll) {
//       throw new ForbiddenError("You don't have access to Help & Support.");
//     }
//     if (viewAll) {
//       const or: any[] = [{ createdBy: a.id }];
//       if (a.locationIds.length)
//         or.push({ locationId: { [Op.in]: a.locationIds } });
//       return { tenantId: a.tenantId, [Op.or]: or };
//     }
//     return { tenantId: a.tenantId, createdBy: a.id };
//   }

//   /** The ticket, only if this client user may see it (used by sockets and secure items). */
//   async visibleTicketForClient(a: ClientActor, id: string) {
//     return this.loadVisibleTicket(a, id);
//   }

//   async ticketForStaff(id: string) {
//     const t = await SupportTicket.findByPk(id);
//     if (!t) throw new NotFoundError("Ticket not found");
//     return t;
//   }

//   /** "Seen" tick: remember when each side last looked at the conversation. */
//   async markSeen(
//     side: "client" | "support",
//     ticketId: string,
//   ): Promise<Date | null> {
//     const col = side === "client" ? "clientLastSeenAt" : "supportLastSeenAt";
//     const t = await SupportTicket.findByPk(ticketId, {
//       attributes: ["id", col],
//     });
//     if (!t) return null;
//     const prev = (t as any)[col] as Date | null;
//     const now = new Date();
//     if (prev && now.getTime() - prev.getTime() < 500) return prev; // throttle
//     await SupportTicket.update({ [col]: now } as any, {
//       where: { id: ticketId },
//       silent: true,
//     });
//     return now;
//   }

//   private async loadVisibleTicket(a: ClientActor, id: string) {
//     const where = await this.visibilityWhere(a);
//     const t = await SupportTicket.findOne({ where: { ...where, id } as any });
//     if (!t) throw new NotFoundError("Ticket not found");
//     return t;
//   }

//   private async serializeTickets(rows: SupportTicket[]) {
//     const locIds = Array.from(
//       new Set(rows.map((r) => r.locationId).filter(Boolean)),
//     ) as string[];
//     const names: Record<string, string> = {};
//     if (locIds.length) {
//       const locs = await sequelize.query<{ id: string; name: string }>(
//         `SELECT id, name FROM locations WHERE id IN (:ids)`,
//         { replacements: { ids: locIds }, type: QueryTypes.SELECT },
//       );
//       for (const l of locs) names[l.id] = l.name;
//     }
//     return rows.map((r) => ({
//       id: r.id,
//       ticketNo: r.ticketNo,
//       code: ticketCode(r.ticketNo),
//       subject: r.subject,
//       category: r.category,
//       priority: r.priority,
//       status: r.status,
//       locationId: r.locationId,
//       locationName: r.locationId ? names[r.locationId] || null : null,
//       createdBy: r.createdBy,
//       createdByName: r.createdByName,
//       assignedToName: r.assignedToName,
//       lastMessageAt: r.lastMessageAt,
//       clientLastSeenAt: r.clientLastSeenAt,
//       supportLastSeenAt: r.supportLastSeenAt,
//       lastSupportMessageAt: r.lastSupportMessageAt,
//       resolvedAt: r.resolvedAt,
//       createdAt: r.createdAt,
//     }));
//   }

//   async createTicket(a: ClientActor, input: any, files: Express.Multer.File[]) {
//     if (!(await this.canCreate(a))) {
//       throw new ForbiddenError(
//         "You don't have permission to raise support tickets.",
//       );
//     }
//     const subject = clip(input.subject, 160);
//     const body = clip(input.description ?? input.body, 5000);
//     if (subject.length < 4)
//       throw new BadRequestError(
//         "Please write a short subject (at least 4 characters).",
//       );
//     if (body.length < 10)
//       throw new BadRequestError(
//         "Please describe the problem (at least 10 characters).",
//       );
//     const category: TicketCategory = TICKET_CATEGORIES.includes(input.category)
//       ? input.category
//       : "other";
//     const priority: TicketPriority = TICKET_PRIORITIES.includes(input.priority)
//       ? input.priority
//       : "normal";

//     let locationId: string | null = clip(input.locationId, 36) || null;
//     if (a.role === "tenant_super_admin") {
//       if (locationId) {
//         const ok = await sequelize.query(
//           `SELECT id FROM locations WHERE id = :id AND tenant_id = :t LIMIT 1`,
//           {
//             replacements: { id: locationId, t: a.tenantId },
//             type: QueryTypes.SELECT,
//           },
//         );
//         if (!ok.length)
//           throw new BadRequestError(
//             "That branch does not belong to your account.",
//           );
//       }
//     } else {
//       if (locationId && !a.locationIds.includes(locationId)) {
//         throw new ForbiddenError(
//           "You can only raise tickets for your own branch.",
//         );
//       }
//       if (!locationId) locationId = a.locationIds[0] ?? null;
//     }

//     const name = await supportDirectory.getUserName(a.id);
//     const now = new Date();

//     const { ticket, message } = await sequelize.transaction(
//       async (tx: Transaction) => {
//         const ticket = await SupportTicket.create(
//           {
//             tenantId: a.tenantId,
//             locationId,
//             createdBy: a.id,
//             createdByName: name,
//             createdByRole: a.role,
//             subject,
//             category,
//             priority,
//             status: "open",
//             context: cleanContext(input.context, a.role),
//             lastMessageAt: now,
//             lastClientMessageAt: now,
//           },
//           { transaction: tx },
//         );
//         const message = await SupportTicketMessage.create(
//           {
//             ticketId: ticket.id,
//             tenantId: a.tenantId,
//             authorType: "client",
//             authorId: a.id,
//             authorName: name,
//             body,
//           },
//           { transaction: tx },
//         );
//         return { ticket, message };
//       },
//     );

//     try {
//       await supportFileService.saveAll(files, {
//         tenantId: a.tenantId,
//         ticketId: ticket.id,
//         messageId: message.id,
//         direction: "client_to_support",
//         actor: { id: a.id, name },
//       });
//     } catch (err) {
//       // Nothing half-made: remove the ticket if the attachments were rejected.
//       await SupportTicketMessage.destroy({ where: { ticketId: ticket.id } });
//       await ticket.destroy();
//       throw err;
//     }

//     const tenant = await supportDirectory.getTenantInfo(a.tenantId);
//     const staff = await notificationService.supportStaffIds();
//     await notificationService.notify({
//       userIds: staff,
//       tenantId: null,
//       eventKey: "ticket.created",
//       title: `New ticket ${ticketCode(ticket.ticketNo)}: ${subject}`,
//       body: `${tenant?.name ?? "A client"} - ${name} (${priority} priority)`,
//       link: `/platform/support/${ticket.id}`,
//       entityType: "ticket",
//       entityId: ticket.id,
//       email: process.env.SUPPORT_NOTIFY_EMAILS
//         ? {
//             to: process.env.SUPPORT_NOTIFY_EMAILS.split(",").map((s) =>
//               s.trim(),
//             ),
//           }
//         : null,
//     });

//     emitTicketChanged(ticket.id, "meta");
//     return this.getTicketForClient(a, ticket.id);
//   }

//   /** What the "New ticket" form needs: allowed actions, branches, limits. */
//   async clientMeta(a: ClientActor) {
//     const canCreate =
//       a.role === "tenant_super_admin" || (await this.canCreate(a));
//     const canViewAll =
//       a.role === "tenant_super_admin" || (await this.canViewAll(a));
//     const canApproveLive =
//       a.role === "tenant_super_admin" ||
//       (await permissionsService.can(
//         a.tenantId,
//         a.role,
//         "liveaccess.approve",
//         a.id,
//       ));
//     const rows =
//       a.role === "tenant_super_admin"
//         ? await sequelize.query<{ id: string; name: string }>(
//             `SELECT id, name FROM locations WHERE tenant_id = :t AND status = 'active' ORDER BY name`,
//             { replacements: { t: a.tenantId }, type: QueryTypes.SELECT },
//           )
//         : a.locationIds.length
//           ? await sequelize.query<{ id: string; name: string }>(
//               `SELECT id, name FROM locations WHERE tenant_id = :t AND id IN (:ids) ORDER BY name`,
//               {
//                 replacements: { t: a.tenantId, ids: a.locationIds },
//                 type: QueryTypes.SELECT,
//               },
//             )
//           : [];
//     return {
//       canCreate,
//       canViewAll,
//       canApproveLive,
//       locations: rows,
//       categories: TICKET_CATEGORIES,
//       priorities: TICKET_PRIORITIES,
//       limits: {
//         maxFiles: 5,
//         maxFileMb: 10,
//         types: ["JPG", "PNG", "WEBP", "GIF", "PDF"],
//       },
//     };
//   }

//   async listForClient(a: ClientActor, q: any) {
//     const base = await this.visibilityWhere(a);
//     const where: any = { ...base };
//     if (q.status && TICKET_STATUSES.includes(q.status)) where.status = q.status;
//     else if (q.status === "active")
//       where.status = { [Op.in]: ACTIVE_TICKET_STATUSES };
//     if (q.mine === "1" || q.mine === "true") {
//       delete where[Op.or];
//       where.createdBy = a.id;
//     }
//     const { limit, page, offset } = pageOpts(q);
//     const { rows, count } = await SupportTicket.findAndCountAll({
//       where,
//       order: [["lastMessageAt", "DESC"]],
//       limit,
//       offset,
//     });

//     const counts = (await SupportTicket.findAll({
//       where: base as any,
//       attributes: ["status", [sequelize.fn("COUNT", sequelize.col("id")), "n"]],
//       group: ["status"],
//       raw: true,
//     })) as unknown as { status: TicketStatus; n: string }[];
//     const summary: Record<string, number> = {
//       open: 0,
//       in_progress: 0,
//       waiting_on_client: 0,
//       resolved: 0,
//       closed: 0,
//     };
//     for (const c of counts) summary[c.status] = Number(c.n);

//     return {
//       items: await this.serializeTickets(rows),
//       total: count,
//       page,
//       limit,
//       summary,
//       canCreate: await this.canCreate(a),
//     };
//   }

//   private async loadMessages(
//     ticketId: string,
//     includeInternal: boolean,
//     fileBase: string,
//   ) {
//     const msgs = await SupportTicketMessage.findAll({
//       where: { ticketId, ...(includeInternal ? {} : { isInternal: false }) },
//       order: [["createdAt", "ASC"]],
//     });
//     const files = await SupportFile.findAll({ where: { ticketId } });
//     const byMsg = new Map<string, any[]>();
//     for (const f of files) {
//       const list = byMsg.get(f.messageId || "") ?? [];
//       list.push(supportFileService.serialize(f, fileBase));
//       byMsg.set(f.messageId || "", list);
//     }
//     return msgs.map((m) => ({
//       id: m.id,
//       authorType: m.authorType,
//       authorName: m.authorName,
//       body: m.body,
//       isInternal: m.isInternal,
//       createdAt: m.createdAt,
//       files: byMsg.get(m.id) ?? [],
//     }));
//   }

//   async getTicketForClient(a: ClientActor, id: string) {
//     const t = await this.loadVisibleTicket(a, id);
//     const [ticket] = await this.serializeTickets([t]);
//     const liveRows = await sequelize.query<any>(
//       `SELECT id, status, mode, reason, requested_by_name AS requestedByName,
//               request_expires_at AS requestExpiresAt, approved_until AS approvedUntil,
//               duration_minutes AS durationMinutes, ends_at AS endsAt
//          FROM live_access_sessions
//         WHERE ticket_id = :id AND tenant_id = :t
//           AND ((status = 'requested' AND request_expires_at > NOW())
//             OR (status = 'approved' AND approved_until > NOW())
//             OR (status = 'active' AND ends_at > NOW()))
//         ORDER BY requested_at DESC LIMIT 1`,
//       { replacements: { id: t.id, t: a.tenantId }, type: QueryTypes.SELECT },
//     );
//     const canApproveLive =
//       a.role === "tenant_super_admin" ||
//       (await permissionsService.can(
//         a.tenantId,
//         a.role,
//         "liveaccess.approve",
//         a.id,
//       ));
//     const canReply =
//       t.status !== "closed" &&
//       (t.createdBy === a.id ||
//         a.role === "tenant_super_admin" ||
//         (await this.canViewAll(a)));
//     return {
//       ...ticket,
//       context: t.context,
//       canReply,
//       liveSession: liveRows[0]
//         ? { ...liveRows[0], canApprove: canApproveLive }
//         : null,
//       canClose: t.status !== "closed" && canReply,
//       canReopen: t.status === "resolved" || t.status === "closed",
//       messages: await this.loadMessages(t.id, false, CLIENT_FILE_BASE),
//     };
//   }

//   async replyAsClient(
//     a: ClientActor,
//     id: string,
//     input: any,
//     files: Express.Multer.File[],
//   ) {
//     const t = await this.loadVisibleTicket(a, id);
//     const body = clip(input.body, 5000);
//     if (!body && !files.length)
//       throw new BadRequestError("Write a message or attach a file.");
//     if (t.status === "closed") {
//       throw new BadRequestError(
//         "This ticket is closed. Please reopen it or raise a new ticket.",
//       );
//     }
//     if (
//       !(
//         t.createdBy === a.id ||
//         a.role === "tenant_super_admin" ||
//         (await this.canViewAll(a))
//       )
//     ) {
//       throw new ForbiddenError("You can't reply to this ticket.");
//     }
//     const name = await supportDirectory.getUserName(a.id);
//     const now = new Date();
//     const message = await SupportTicketMessage.create({
//       ticketId: t.id,
//       tenantId: t.tenantId,
//       authorType: "client",
//       authorId: a.id,
//       authorName: name,
//       body: body || "(attachment)",
//     });
//     try {
//       await supportFileService.saveAll(files, {
//         tenantId: t.tenantId,
//         ticketId: t.id,
//         messageId: message.id,
//         direction: "client_to_support",
//         actor: { id: a.id, name },
//       });
//     } catch (err) {
//       await message.destroy();
//       throw err;
//     }
//     const reopened = t.status === "resolved";
//     await t.update({
//       status:
//         reopened || t.status === "waiting_on_client"
//           ? t.assignedTo
//             ? "in_progress"
//             : "open"
//           : t.status,
//       lastMessageAt: now,
//       lastClientMessageAt: now,
//       resolvedAt: reopened ? null : t.resolvedAt,
//     });
//     await this.notifyStaffOfClientReply(t, name, reopened, body);
//     emitTicketChanged(t.id, "message");
//     return this.getTicketForClient(a, t.id);
//   }

//   private async notifyStaffOfClientReply(
//     t: SupportTicket,
//     name: string,
//     reopened: boolean,
//     body: string,
//   ) {
//     const recipients = t.assignedTo
//       ? [t.assignedTo]
//       : await notificationService.supportStaffIds();
//     await notificationService.notify({
//       userIds: recipients,
//       tenantId: null,
//       eventKey: reopened ? "ticket.reopened" : "ticket.client_replied",
//       title: `${reopened ? "Reopened" : "Reply"} on ${ticketCode(t.ticketNo)}: ${t.subject}`,
//       body: `${name}: ${body.slice(0, 160)}`,
//       link: `/platform/support/${t.id}`,
//       entityType: "ticket",
//       entityId: t.id,
//     });
//   }

//   async closeAsClient(a: ClientActor, id: string) {
//     const t = await this.loadVisibleTicket(a, id);
//     if (t.status === "closed") return this.getTicketForClient(a, id);
//     if (
//       !(
//         t.createdBy === a.id ||
//         a.role === "tenant_super_admin" ||
//         (await this.canViewAll(a))
//       )
//     ) {
//       throw new ForbiddenError("You can't close this ticket.");
//     }
//     const name = await supportDirectory.getUserName(a.id);
//     await t.update({
//       status: "closed",
//       closedAt: new Date(),
//       resolvedAt: t.resolvedAt ?? new Date(),
//     });
//     await this.systemMessage(
//       t,
//       `${name} marked this ticket as solved and closed it.`,
//     );
//     emitTicketChanged(id, "status");
//     return this.getTicketForClient(a, id);
//   }

//   async reopenAsClient(a: ClientActor, id: string) {
//     const t = await this.loadVisibleTicket(a, id);
//     if (t.status !== "resolved" && t.status !== "closed") {
//       throw new BadRequestError("This ticket is already open.");
//     }
//     const name = await supportDirectory.getUserName(a.id);
//     await t.update({
//       status: t.assignedTo ? "in_progress" : "open",
//       resolvedAt: null,
//       closedAt: null,
//       lastMessageAt: new Date(),
//       lastClientMessageAt: new Date(),
//     });
//     await this.systemMessage(t, `${name} reopened this ticket.`);
//     await this.notifyStaffOfClientReply(
//       t,
//       name,
//       true,
//       "Ticket reopened by the client.",
//     );
//     emitTicketChanged(id, "status");
//     return this.getTicketForClient(a, id);
//   }

//   private async systemMessage(
//     t: SupportTicket,
//     body: string,
//     internal = false,
//   ) {
//     await SupportTicketMessage.create({
//       ticketId: t.id,
//       tenantId: t.tenantId,
//       authorType: "system",
//       authorId: null,
//       authorName: "System",
//       body,
//       isInternal: internal,
//     });
//   }

//   /** People on the client side who should hear about this ticket. */
//   async clientAudience(t: SupportTicket): Promise<string[]> {
//     const ids = new Set<string>([t.createdBy]);
//     for (const id of await supportDirectory.getBranchTicketViewerIds(
//       t.tenantId,
//       t.locationId,
//     ))
//       ids.add(id);
//     return [...ids];
//   }

//   private async clientEmail(t: SupportTicket) {
//     const info = await supportDirectory.getTenantInfo(t.tenantId);
//     const to = info?.billingEmail ? [info.billingEmail] : [];
//     return to.length ? { to, ctaLabel: "Open ticket" } : null;
//   }

//   async openFileForClient(a: ClientActor, fileId: string, download = false) {
//     const f = await SupportFile.findOne({
//       where: { id: fileId, tenantId: a.tenantId },
//     });
//     if (!f || !f.ticketId) throw new NotFoundError("File not found");
//     await this.loadVisibleTicket(a, f.ticketId); // same visibility rules as the ticket
//     const name = await supportDirectory.getUserName(a.id);
//     return this.openFile(f, { side: "client", id: a.id, name }, download);
//   }

//   async openFileForStaff(fileId: string, staff?: StaffActor, download = false) {
//     const f = await SupportFile.findByPk(fileId);
//     if (!f) throw new NotFoundError("File not found");
//     const name = staff
//       ? await supportDirectory.getUserName(staff.id)
//       : "Support";
//     return this.openFile(
//       f,
//       { side: "support", id: staff?.id ?? null, name },
//       download,
//     );
//   }

//   private async openFile(
//     f: SupportFile,
//     who: { side: "client" | "support"; id: string | null; name: string },
//     download: boolean,
//   ) {
//     if (!supportFileService.isAvailable(f)) {
//       throw new NotFoundError(
//         supportFileService.statusOf(f) === "downloaded"
//           ? "This file could only be downloaded once and that has been used. Ask support to send it again."
//           : "This file is no longer available.",
//       );
//     }
//     const guarded =
//       f.oneTime && f.direction === "support_to_client" && who.side === "client";
//     if (guarded) {
//       if (!download) {
//         throw new BadRequestError(
//           "Use the Download button - this file can be downloaded only once.",
//         );
//       }
//       // Atomic claim: if two taps race, only one wins.
//       const [won] = await SupportFile.update(
//         { downloadedAt: new Date() },
//         { where: { id: f.id, downloadedAt: null } },
//       );
//       if (!won)
//         throw new NotFoundError(
//           "This file could only be downloaded once and that has been used.",
//         );
//     } else if (!f.downloadedAt) {
//       await f.update({ downloadedAt: new Date() });
//     }
//     if (f.isSensitive || f.oneTime || download) {
//       await supportAudit.record({
//         tenantId: f.tenantId,
//         ticketId: f.ticketId,
//         actorType: who.side,
//         actorId: who.id,
//         actorName: who.name,
//         action: "file_downloaded",
//         subjectType: "file",
//         subjectId: f.id,
//         detail: {
//           name: f.fileName,
//           oneTime: f.oneTime,
//           sensitive: f.isSensitive,
//         },
//       });
//     }
//     if (f.ticketId) emitTicketChanged(f.ticketId, "files");
//     return { file: f, stream: await supportStorage.get(f.storageKey) };
//   }

//   /* ================================================================ */
//   /* PLATFORM (SUPPORT TEAM) SIDE                                      */
//   /* ================================================================ */

//   async staffCounters(staff: StaffActor) {
//     const rows = await sequelize.query<any>(
//       `SELECT
//          SUM(t.status = 'open') AS open,
//          SUM(t.status = 'in_progress') AS inProgress,
//          SUM(t.status = 'waiting_on_client') AS waiting,
//          SUM(t.status IN ('open','in_progress','waiting_on_client') AND t.assigned_to IS NULL) AS unassigned,
//          SUM(t.status IN ('open','in_progress','waiting_on_client') AND t.assigned_to = :me) AS mine,
//          SUM(${OVERDUE_SQL}) AS overdue,
//          SUM(t.status = 'resolved') AS resolved
//        FROM support_tickets t`,
//       { replacements: { me: staff.id }, type: QueryTypes.SELECT },
//     );
//     const r = rows[0] || {};
//     const n = (v: any) => Number(v) || 0;
//     return {
//       open: n(r.open),
//       inProgress: n(r.inProgress),
//       waiting: n(r.waiting),
//       unassigned: n(r.unassigned),
//       mine: n(r.mine),
//       overdue: n(r.overdue),
//       resolved: n(r.resolved),
//     };
//   }

//   async listForStaff(staff: StaffActor, q: any) {
//     const where: string[] = ["1=1"];
//     const rep: any = { me: staff.id };
//     if (q.status === "active")
//       where.push("t.status IN ('open','in_progress','waiting_on_client')");
//     else if (TICKET_STATUSES.includes(q.status)) {
//       where.push("t.status = :status");
//       rep.status = q.status;
//     }
//     if (TICKET_PRIORITIES.includes(q.priority)) {
//       where.push("t.priority = :priority");
//       rep.priority = q.priority;
//     }
//     if (TICKET_CATEGORIES.includes(q.category)) {
//       where.push("t.category = :category");
//       rep.category = q.category;
//     }
//     if (q.tenantId) {
//       where.push("t.tenant_id = :tenantId");
//       rep.tenantId = String(q.tenantId);
//     }
//     if (q.assigned === "me") where.push("t.assigned_to = :me");
//     else if (q.assigned === "unassigned") where.push("t.assigned_to IS NULL");
//     else if (q.assigned && q.assigned !== "any") {
//       where.push("t.assigned_to = :assignee");
//       rep.assignee = String(q.assigned);
//     }
//     if (q.overdue === "1" || q.overdue === "true") where.push(OVERDUE_SQL);
//     const search = clip(q.q, 80);
//     if (search) {
//       where.push(
//         "(t.subject LIKE :like OR ten.name LIKE :like OR t.created_by_name LIKE :like OR t.ticket_no = :num)",
//       );
//       rep.like = `%${search.replace(/[%_]/g, "")}%`;
//       rep.num = Number(search.replace(/\D/g, "")) || -1;
//     }
//     const { limit, page, offset } = pageOpts(q);
//     rep.limit = limit;
//     rep.offset = offset;
//     const order =
//       q.sort === "recent"
//         ? "t.last_message_at DESC"
//         : "FIELD(t.status,'open','in_progress','waiting_on_client','resolved','closed'), FIELD(t.priority,'urgent','high','normal','low'), t.last_message_at DESC";

//     const from = `FROM support_tickets t
//        JOIN tenants ten ON ten.id = t.tenant_id
//        LEFT JOIN locations loc ON loc.id = t.location_id
//       WHERE ${where.join(" AND ")}`;
//     const items = await sequelize.query<any>(
//       `SELECT t.id, t.ticket_no AS ticketNo, t.subject, t.category, t.priority, t.status,
//               t.tenant_id AS tenantId, ten.name AS tenantName, t.location_id AS locationId,
//               loc.name AS locationName, t.created_by_name AS createdByName,
//               t.created_by_role AS createdByRole, t.assigned_to AS assignedTo,
//               t.assigned_to_name AS assignedToName, t.last_message_at AS lastMessageAt,
//               t.last_client_message_at AS lastClientMessageAt,
//               t.last_support_message_at AS lastSupportMessageAt, t.created_at AS createdAt,
//               ${OVERDUE_SQL} AS overdue
//          ${from} ORDER BY ${order} LIMIT :limit OFFSET :offset`,
//       { replacements: rep, type: QueryTypes.SELECT },
//     );
//     const total = await sequelize.query<{ n: number }>(
//       `SELECT COUNT(*) AS n ${from}`,
//       { replacements: rep, type: QueryTypes.SELECT },
//     );
//     return {
//       items: items.map((r) => ({
//         ...r,
//         code: ticketCode(r.ticketNo),
//         overdue: !!Number(r.overdue),
//       })),
//       total: Number(total[0]?.n) || 0,
//       page,
//       limit,
//     };
//   }

//   async getForStaff(staff: StaffActor, id: string) {
//     const t = await SupportTicket.findByPk(id);
//     if (!t) throw new NotFoundError("Ticket not found");
//     const [tenant, locationName, live] = await Promise.all([
//       supportDirectory.getTenantInfo(t.tenantId),
//       supportDirectory.getLocationName(t.locationId),
//       sequelize.query(
//         `SELECT id, status, mode FROM live_access_sessions
//           WHERE ticket_id = :id AND status IN ('requested','approved','active')
//           ORDER BY requested_at DESC LIMIT 1`,
//         { replacements: { id }, type: QueryTypes.SELECT },
//       ),
//     ]);
//     const [base] = await this.serializeTickets([t]);
//     return {
//       ...base,
//       context: t.context,
//       assignedTo: t.assignedTo,
//       firstResponseAt: t.firstResponseAt,
//       lastClientMessageAt: t.lastClientMessageAt,
//       closedAt: t.closedAt,
//       tenant: tenant && {
//         id: tenant.id,
//         name: tenant.name,
//         plan: tenant.plan,
//         status: tenant.status,
//         supportEmail: tenant.supportEmail,
//       },
//       locationName,
//       openLiveSession: (live as any[])[0] || null,
//       messages: await this.loadMessages(t.id, true, STAFF_FILE_BASE),
//     };
//   }

//   async replyAsStaff(
//     staff: StaffActor,
//     id: string,
//     input: any,
//     files: Express.Multer.File[],
//   ) {
//     const t = await SupportTicket.findByPk(id);
//     if (!t) throw new NotFoundError("Ticket not found");
//     const body = clip(input.body, 5000);
//     const internal =
//       input.internal === true ||
//       input.internal === "true" ||
//       input.internal === "1";
//     if (!body && !files.length)
//       throw new BadRequestError("Write a message or attach a file.");
//     if (internal && files.length)
//       throw new BadRequestError("Internal notes can't have attachments.");
//     // A closed ticket is finished: no more messages to the client until it is reopened.
//     // (Internal notes are still fine - the team may want to write down a learning.)
//     if (!internal && t.status === "closed") {
//       throw new BadRequestError(
//         "This ticket is closed. Reopen it first to reply to the client.",
//       );
//     }
//     const name = await supportDirectory.getUserName(staff.id);
//     const now = new Date();

//     const message = await SupportTicketMessage.create({
//       ticketId: t.id,
//       tenantId: t.tenantId,
//       authorType: "support",
//       authorId: staff.id,
//       authorName: name,
//       body: body || "(attachment)",
//       isInternal: internal,
//     });
//     try {
//       await supportFileService.saveAll(files, {
//         tenantId: t.tenantId,
//         ticketId: t.id,
//         messageId: message.id,
//         direction: "support_to_client",
//         actor: { id: staff.id, name },
//         opts: {
//           expiresInHours: [1, 24, 168, 720].includes(
//             Number(input.fileExpiryHours),
//           )
//             ? Number(input.fileExpiryHours)
//             : undefined,
//           oneTime:
//             input.fileOneTime === true ||
//             input.fileOneTime === "true" ||
//             input.fileOneTime === "1",
//           sensitive:
//             input.fileSensitive === true ||
//             input.fileSensitive === "true" ||
//             input.fileSensitive === "1",
//         },
//       });
//     } catch (err) {
//       await message.destroy();
//       throw err;
//     }

//     if (internal) {
//       const mentions: string[] = Array.isArray(input.mentionUserIds)
//         ? input.mentionUserIds.slice(0, 10)
//         : [];
//       if (mentions.length) {
//         const valid = new Set(
//           (await supportDirectory.getSupportStaff()).map((s) => s.id),
//         );
//         await notificationService.notify({
//           userIds: mentions.filter((m) => valid.has(m) && m !== staff.id),
//           tenantId: null,
//           eventKey: "ticket.mentioned",
//           title: `${name} mentioned you on ${ticketCode(t.ticketNo)}`,
//           body: body.slice(0, 200),
//           link: `/platform/support/${t.id}`,
//           entityType: "ticket",
//           entityId: t.id,
//         });
//       }
//       emitTicketChanged(t.id, "message", { internal: true });
//       return this.getForStaff(staff, t.id);
//     }

//     const wanted: TicketStatus | undefined = TICKET_STATUSES.includes(
//       input.setStatus,
//     )
//       ? input.setStatus
//       : undefined;
//     const nextStatus: TicketStatus =
//       wanted ??
//       (t.status === "open" || t.status === "in_progress"
//         ? "waiting_on_client"
//         : t.status);
//     const patch: any = {
//       lastMessageAt: now,
//       lastSupportMessageAt: now,
//       firstResponseAt: t.firstResponseAt ?? now,
//       status: nextStatus,
//     };
//     if (!t.assignedTo) {
//       patch.assignedTo = staff.id;
//       patch.assignedToName = name;
//     }
//     if (nextStatus === "resolved") patch.resolvedAt = now;
//     if (nextStatus === "closed") patch.closedAt = now;
//     await t.update(patch);

//     await notificationService.notify({
//       userIds: await this.clientAudience(t),
//       tenantId: t.tenantId,
//       eventKey:
//         nextStatus === "resolved"
//           ? "ticket.resolved"
//           : "ticket.support_replied",
//       title:
//         nextStatus === "resolved"
//           ? `${ticketCode(t.ticketNo)} was resolved`
//           : `Support replied: ${t.subject}`,
//       body: body.slice(0, 200),
//       link: `/app/support/${t.id}`,
//       entityType: "ticket",
//       entityId: t.id,
//       email: await this.clientEmail(t),
//     });
//     emitTicketChanged(t.id, "message");
//     return this.getForStaff(staff, t.id);
//   }

//   async assign(staff: StaffActor, id: string, assigneeId: string | null) {
//     const t = await SupportTicket.findByPk(id);
//     if (!t) throw new NotFoundError("Ticket not found");
//     const actor = await supportDirectory.getUserName(staff.id);
//     if (!assigneeId) {
//       await t.update({ assignedTo: null, assignedToName: null });
//       await this.systemMessage(t, `${actor} unassigned this ticket.`, true);
//       emitTicketChanged(id, "meta", { internal: true });
//       return this.getForStaff(staff, id);
//     }
//     const team = await supportDirectory.getSupportStaff();
//     const person = team.find((s) => s.id === assigneeId);
//     if (!person)
//       throw new BadRequestError("That person is not on the support team.");
//     await t.update({
//       assignedTo: person.id,
//       assignedToName: person.name,
//       status: t.status === "open" ? "in_progress" : t.status,
//     });
//     await this.systemMessage(
//       t,
//       `${actor} assigned this ticket to ${person.name}.`,
//       true,
//     );
//     if (person.id !== staff.id) {
//       await notificationService.notify({
//         userIds: [person.id],
//         tenantId: null,
//         eventKey: "ticket.assigned_to_me",
//         title: `${ticketCode(t.ticketNo)} was assigned to you`,
//         body: t.subject,
//         link: `/platform/support/${t.id}`,
//         entityType: "ticket",
//         entityId: t.id,
//       });
//     }
//     await notificationService.notify({
//       userIds: await this.clientAudience(t),
//       tenantId: t.tenantId,
//       eventKey: "ticket.assigned_to_support",
//       title: `${person.name} from support picked up ${ticketCode(t.ticketNo)}`,
//       body: t.subject,
//       link: `/app/support/${t.id}`,
//       entityType: "ticket",
//       entityId: t.id,
//     });
//     emitTicketChanged(id, "meta");
//     return this.getForStaff(staff, id);
//   }

//   async updateMeta(staff: StaffActor, id: string, input: any) {
//     const t = await SupportTicket.findByPk(id);
//     if (!t) throw new NotFoundError("Ticket not found");
//     const actor = await supportDirectory.getUserName(staff.id);
//     const patch: any = {};
//     const notes: string[] = [];
//     if (input.priority !== undefined) {
//       if (!TICKET_PRIORITIES.includes(input.priority))
//         throw new BadRequestError("Invalid priority.");
//       if (input.priority !== t.priority) {
//         patch.priority = input.priority;
//         notes.push(`priority to ${input.priority}`);
//       }
//     }
//     if (input.category !== undefined) {
//       if (!TICKET_CATEGORIES.includes(input.category))
//         throw new BadRequestError("Invalid category.");
//       if (input.category !== t.category) {
//         patch.category = input.category;
//         notes.push(`category to ${input.category}`);
//       }
//     }
//     let statusChanged: TicketStatus | null = null;
//     if (input.status !== undefined) {
//       if (!TICKET_STATUSES.includes(input.status))
//         throw new BadRequestError("Invalid status.");
//       if (input.status !== t.status) {
//         patch.status = input.status;
//         statusChanged = input.status;
//         notes.push(`status to ${String(input.status).replace(/_/g, " ")}`);
//         patch.resolvedAt =
//           input.status === "resolved"
//             ? new Date()
//             : input.status === "closed"
//               ? (t.resolvedAt ?? new Date())
//               : null;
//         patch.closedAt = input.status === "closed" ? new Date() : null;
//       }
//     }
//     if (!notes.length) return this.getForStaff(staff, id);
//     await t.update(patch);
//     await this.systemMessage(
//       t,
//       `${actor} changed ${notes.join(", ")}.`,
//       !statusChanged,
//     );
//     if (statusChanged) {
//       await notificationService.notify({
//         userIds: await this.clientAudience(t),
//         tenantId: t.tenantId,
//         eventKey:
//           statusChanged === "resolved"
//             ? "ticket.resolved"
//             : "ticket.status_changed",
//         title:
//           statusChanged === "resolved"
//             ? `${ticketCode(t.ticketNo)} was resolved`
//             : `${ticketCode(t.ticketNo)} is now ${statusChanged.replace(/_/g, " ")}`,
//         body: t.subject,
//         link: `/app/support/${t.id}`,
//         entityType: "ticket",
//         entityId: t.id,
//         email: statusChanged === "resolved" ? await this.clientEmail(t) : null,
//       });
//     }
//     emitTicketChanged(id, "status");
//     return this.getForStaff(staff, id);
//   }

//   async revokeFile(staff: StaffActor, fileId: string) {
//     const f = await SupportFile.findByPk(fileId);
//     if (!f) throw new NotFoundError("File not found");
//     await f.update({ revokedAt: new Date() });
//     await supportStorage.remove(f.storageKey);
//     await supportAudit.record({
//       tenantId: f.tenantId,
//       ticketId: f.ticketId,
//       actorType: "support",
//       actorId: staff.id,
//       actorName: await supportDirectory.getUserName(staff.id),
//       action: "file_revoked",
//       subjectType: "file",
//       subjectId: f.id,
//       detail: { name: f.fileName },
//     });
//     if (f.ticketId) emitTicketChanged(f.ticketId, "files");
//     return { id: f.id, revoked: true };
//   }

//   async team() {
//     return supportDirectory.getSupportStaff();
//   }

//   /* ================================================================ */
//   /* SCHEDULED MAINTENANCE (called every 10 minutes by the scheduler)  */
//   /* ================================================================ */

//   /** Delete the stored bytes of files whose expiry time has passed (the row stays for the record). */
//   private async purgeExpiredFiles(): Promise<number> {
//     const rows = await SupportFile.findAll({
//       where: { expiresAt: { [Op.lt]: new Date() }, revokedAt: null },
//       limit: 100,
//     });
//     for (const f of rows) {
//       await supportStorage.remove(f.storageKey).catch(() => undefined);
//       await f.update({ revokedAt: new Date() });
//     }
//     return rows.length;
//   }

//   async runMaintenance() {
//     let overdue = 0,
//       reminders = 0,
//       autoClosed = 0;

//     // 1. overdue tickets -> alert the assignee (or the team), once a day per ticket
//     const over = await sequelize.query<any>(
//       `SELECT t.id, t.ticket_no AS ticketNo, t.subject, t.assigned_to AS assignedTo
//          FROM support_tickets t WHERE ${OVERDUE_SQL}
//           AND NOT EXISTS (SELECT 1 FROM notifications n WHERE n.entity_id = t.id
//                            AND n.event_key = 'ticket.overdue'
//                            AND n.created_at > NOW() - INTERVAL 24 HOUR)
//         LIMIT 100`,
//       { type: QueryTypes.SELECT },
//     );
//     for (const t of over) {
//       const to = t.assignedTo
//         ? [t.assignedTo]
//         : await notificationService.supportStaffIds();
//       await notificationService.notify({
//         userIds: to,
//         tenantId: null,
//         eventKey: "ticket.overdue",
//         title: `${ticketCode(t.ticketNo)} needs a reply`,
//         body: t.subject,
//         link: `/platform/support/${t.id}`,
//         entityType: "ticket",
//         entityId: t.id,
//       });
//       overdue++;
//     }

//     // 2. waiting on the client for 48h -> gentle reminder to them, once
//     const waiting = await sequelize.query<any>(
//       `SELECT t.id FROM support_tickets t
//         WHERE t.status = 'waiting_on_client'
//           AND t.last_support_message_at < NOW() - INTERVAL 48 HOUR
//           AND NOT EXISTS (SELECT 1 FROM notifications n WHERE n.entity_id = t.id
//                            AND n.event_key = 'ticket.waiting_reminder')
//         LIMIT 100`,
//       { type: QueryTypes.SELECT },
//     );
//     for (const w of waiting) {
//       const t = await SupportTicket.findByPk(w.id);
//       if (!t) continue;
//       await notificationService.notify({
//         userIds: await this.clientAudience(t),
//         tenantId: t.tenantId,
//         eventKey: "ticket.waiting_reminder",
//         title: `Support is waiting for your reply on ${ticketCode(t.ticketNo)}`,
//         body: t.subject,
//         link: `/app/support/${t.id}`,
//         entityType: "ticket",
//         entityId: t.id,
//       });
//       reminders++;
//     }

//     // 3. resolved for 7 days with no reply -> close
//     const [, meta] = (await sequelize.query(
//       `UPDATE support_tickets SET status = 'closed', closed_at = NOW()
//         WHERE status = 'resolved' AND resolved_at < NOW() - INTERVAL 7 DAY`,
//     )) as any;
//     autoClosed = Number(meta?.affectedRows ?? meta ?? 0) || 0;

//     // Secure items and files that ran out of time are wiped, so nothing lingers.
//     const secretsWiped = await supportSecretService.expireDue();
//     const filesPurged = await this.purgeExpiredFiles();
//     return { overdue, reminders, autoClosed, secretsWiped, filesPurged };
//   }
// }

// export default new SupportService();

// // import { Op, QueryTypes, Transaction } from "sequelize";
// // import sequelize from "../db/models/sequelize";
// // import SupportTicket from "../db/models/supportTicket";
// // import SupportTicketMessage from "../db/models/supportTicketMessage";
// // import SupportFile from "../db/models/supportFile";
// // import permissionsService from "./permissions.service";
// // import notificationService from "./notification.service";
// // import supportDirectory from "./supportDirectory.service";
// // import supportFileService from "./supportFile.service";
// // import supportStorage from "./supportStorage.service";
// // import {
// //   ACTIVE_TICKET_STATUSES,
// //   OVERDUE_HOURS,
// //   TICKET_CATEGORIES,
// //   TICKET_PRIORITIES,
// //   TICKET_STATUSES,
// //   TicketCategory,
// //   TicketPriority,
// //   TicketStatus,
// // } from "../constants/support.constants";
// // import {
// //   BadRequestError,
// //   ForbiddenError,
// //   NotFoundError,
// // } from "../utils/errors/app.error";

// // /* ------------------------------------------------------------------ */
// // /* shapes                                                              */
// // /* ------------------------------------------------------------------ */

// // export interface ClientActor {
// //   id: string;
// //   tenantId: string;
// //   role: string;
// //   locationIds: string[];
// // }
// // export interface StaffActor {
// //   id: string;
// //   role: string;
// // }

// // const CLIENT_FILE_BASE = "/support";
// // const STAFF_FILE_BASE = "/platform-support";

// // export const CANNED_REPLIES = [
// //   {
// //     id: "ack",
// //     title: "We're on it",
// //     body: "Thanks for reaching out - we've received your request and are looking into it now. We'll update you here shortly.",
// //   },
// //   {
// //     id: "more-info",
// //     title: "Need more details",
// //     body: "To help us fix this quickly, could you please share a screenshot of the screen and tell us roughly when it started happening?",
// //   },
// //   {
// //     id: "restart",
// //     title: "Please restart the app",
// //     body: "Could you please close the GameOn app completely, open it again and let us know if the problem is still there?",
// //   },
// //   {
// //     id: "update",
// //     title: "Update the app",
// //     body: "Please update to the latest version of the GameOn app (Settings → About) and check again. If it still happens, reply here and we'll take a closer look.",
// //   },
// //   {
// //     id: "live",
// //     title: "Ask for live help",
// //     body: "If you're comfortable with it, we can take a look at your screen together. We'll send a live-access request - you stay in control and can end it at any moment.",
// //   },
// //   {
// //     id: "resolved",
// //     title: "Marking as resolved",
// //     body: "We've fixed this on our side. Please check and reply here if anything still looks wrong - otherwise we'll close this ticket in a few days.",
// //   },
// // ];

// // const OVERDUE_SQL = `(
// //   t.status IN ('open','in_progress')
// //   AND (t.last_support_message_at IS NULL OR t.last_support_message_at < t.last_client_message_at)
// //   AND TIMESTAMPDIFF(HOUR, COALESCE(t.last_client_message_at, t.created_at), NOW()) >=
// //       CASE t.priority WHEN 'urgent' THEN ${OVERDUE_HOURS.urgent} WHEN 'high' THEN ${OVERDUE_HOURS.high}
// //                       WHEN 'normal' THEN ${OVERDUE_HOURS.normal} ELSE ${OVERDUE_HOURS.low} END
// // )`;

// // const ticketCode = (no: number) => `TKT-${String(no).padStart(4, "0")}`;
// // const clip = (s: unknown, n: number) =>
// //   typeof s === "string" ? s.trim().slice(0, n) : "";

// // function pageOpts(q: { page?: any; limit?: any }) {
// //   const limit = Math.min(Math.max(Number(q.limit) || 20, 1), 50);
// //   const page = Math.max(Number(q.page) || 1, 1);
// //   return { limit, page, offset: (page - 1) * limit };
// // }

// // /** Only these, only short - the browser/app tells us where the problem is. */
// // function cleanContext(raw: any, role: string) {
// //   const c = raw && typeof raw === "object" ? raw : {};
// //   return {
// //     appVersion: clip(c.appVersion, 40) || null,
// //     platform: c.platform === "desktop" ? "desktop" : "web",
// //     os: clip(c.os, 80) || null,
// //     browser: clip(c.browser, 160) || null,
// //     page: clip(c.page, 160) || null,
// //     screen: clip(c.screen, 20) || null,
// //     timezone: clip(c.timezone, 60) || null,
// //     role,
// //   };
// // }

// // class SupportService {
// //   /* ================================================================ */
// //   /* CLIENT SIDE                                                       */
// //   /* ================================================================ */

// //   private async canCreate(a: ClientActor) {
// //     return permissionsService.can(a.tenantId, a.role, "support.create", a.id);
// //   }
// //   private async canViewAll(a: ClientActor) {
// //     return permissionsService.can(a.tenantId, a.role, "support.view_all", a.id);
// //   }

// //   /** The tickets this person may see (own, or their branches', or all for an owner). */
// //   private async visibilityWhere(a: ClientActor) {
// //     if (a.role === "tenant_super_admin") return { tenantId: a.tenantId };
// //     const create = await this.canCreate(a);
// //     const viewAll = await this.canViewAll(a);
// //     if (!create && !viewAll) {
// //       throw new ForbiddenError("You don't have access to Help & Support.");
// //     }
// //     if (viewAll) {
// //       const or: any[] = [{ createdBy: a.id }];
// //       if (a.locationIds.length)
// //         or.push({ locationId: { [Op.in]: a.locationIds } });
// //       return { tenantId: a.tenantId, [Op.or]: or };
// //     }
// //     return { tenantId: a.tenantId, createdBy: a.id };
// //   }

// //   private async loadVisibleTicket(a: ClientActor, id: string) {
// //     const where = await this.visibilityWhere(a);
// //     const t = await SupportTicket.findOne({ where: { ...where, id } as any });
// //     if (!t) throw new NotFoundError("Ticket not found");
// //     return t;
// //   }

// //   private async serializeTickets(rows: SupportTicket[]) {
// //     const locIds = Array.from(
// //       new Set(rows.map((r) => r.locationId).filter(Boolean)),
// //     ) as string[];
// //     const names: Record<string, string> = {};
// //     if (locIds.length) {
// //       const locs = await sequelize.query<{ id: string; name: string }>(
// //         `SELECT id, name FROM locations WHERE id IN (:ids)`,
// //         { replacements: { ids: locIds }, type: QueryTypes.SELECT },
// //       );
// //       for (const l of locs) names[l.id] = l.name;
// //     }
// //     return rows.map((r) => ({
// //       id: r.id,
// //       ticketNo: r.ticketNo,
// //       code: ticketCode(r.ticketNo),
// //       subject: r.subject,
// //       category: r.category,
// //       priority: r.priority,
// //       status: r.status,
// //       locationId: r.locationId,
// //       locationName: r.locationId ? names[r.locationId] || null : null,
// //       createdBy: r.createdBy,
// //       createdByName: r.createdByName,
// //       assignedToName: r.assignedToName,
// //       lastMessageAt: r.lastMessageAt,
// //       lastSupportMessageAt: r.lastSupportMessageAt,
// //       resolvedAt: r.resolvedAt,
// //       createdAt: r.createdAt,
// //     }));
// //   }

// //   async createTicket(a: ClientActor, input: any, files: Express.Multer.File[]) {
// //     if (!(await this.canCreate(a))) {
// //       throw new ForbiddenError(
// //         "You don't have permission to raise support tickets.",
// //       );
// //     }
// //     const subject = clip(input.subject, 160);
// //     const body = clip(input.description ?? input.body, 5000);
// //     if (subject.length < 4)
// //       throw new BadRequestError(
// //         "Please write a short subject (at least 4 characters).",
// //       );
// //     if (body.length < 10)
// //       throw new BadRequestError(
// //         "Please describe the problem (at least 10 characters).",
// //       );
// //     const category: TicketCategory = TICKET_CATEGORIES.includes(input.category)
// //       ? input.category
// //       : "other";
// //     const priority: TicketPriority = TICKET_PRIORITIES.includes(input.priority)
// //       ? input.priority
// //       : "normal";

// //     let locationId: string | null = clip(input.locationId, 36) || null;
// //     if (a.role === "tenant_super_admin") {
// //       if (locationId) {
// //         const ok = await sequelize.query(
// //           `SELECT id FROM locations WHERE id = :id AND tenant_id = :t LIMIT 1`,
// //           {
// //             replacements: { id: locationId, t: a.tenantId },
// //             type: QueryTypes.SELECT,
// //           },
// //         );
// //         if (!ok.length)
// //           throw new BadRequestError(
// //             "That branch does not belong to your account.",
// //           );
// //       }
// //     } else {
// //       if (locationId && !a.locationIds.includes(locationId)) {
// //         throw new ForbiddenError(
// //           "You can only raise tickets for your own branch.",
// //         );
// //       }
// //       if (!locationId) locationId = a.locationIds[0] ?? null;
// //     }

// //     const name = await supportDirectory.getUserName(a.id);
// //     const now = new Date();

// //     const { ticket, message } = await sequelize.transaction(
// //       async (tx: Transaction) => {
// //         const ticket = await SupportTicket.create(
// //           {
// //             tenantId: a.tenantId,
// //             locationId,
// //             createdBy: a.id,
// //             createdByName: name,
// //             createdByRole: a.role,
// //             subject,
// //             category,
// //             priority,
// //             status: "open",
// //             context: cleanContext(input.context, a.role),
// //             lastMessageAt: now,
// //             lastClientMessageAt: now,
// //           },
// //           { transaction: tx },
// //         );
// //         const message = await SupportTicketMessage.create(
// //           {
// //             ticketId: ticket.id,
// //             tenantId: a.tenantId,
// //             authorType: "client",
// //             authorId: a.id,
// //             authorName: name,
// //             body,
// //           },
// //           { transaction: tx },
// //         );
// //         return { ticket, message };
// //       },
// //     );

// //     try {
// //       await supportFileService.saveAll(files, {
// //         tenantId: a.tenantId,
// //         ticketId: ticket.id,
// //         messageId: message.id,
// //         direction: "client_to_support",
// //         actor: { id: a.id, name },
// //       });
// //     } catch (err) {
// //       // Nothing half-made: remove the ticket if the attachments were rejected.
// //       await SupportTicketMessage.destroy({ where: { ticketId: ticket.id } });
// //       await ticket.destroy();
// //       throw err;
// //     }

// //     const tenant = await supportDirectory.getTenantInfo(a.tenantId);
// //     const staff = await notificationService.supportStaffIds();
// //     await notificationService.notify({
// //       userIds: staff,
// //       tenantId: null,
// //       eventKey: "ticket.created",
// //       title: `New ticket ${ticketCode(ticket.ticketNo)}: ${subject}`,
// //       body: `${tenant?.name ?? "A client"} - ${name} (${priority} priority)`,
// //       link: `/platform/support/${ticket.id}`,
// //       entityType: "ticket",
// //       entityId: ticket.id,
// //       email: process.env.SUPPORT_NOTIFY_EMAILS
// //         ? {
// //             to: process.env.SUPPORT_NOTIFY_EMAILS.split(",").map((s) =>
// //               s.trim(),
// //             ),
// //           }
// //         : null,
// //     });

// //     return this.getTicketForClient(a, ticket.id);
// //   }

// //   /** What the "New ticket" form needs: allowed actions, branches, limits. */
// //   async clientMeta(a: ClientActor) {
// //     const canCreate =
// //       a.role === "tenant_super_admin" || (await this.canCreate(a));
// //     const canViewAll =
// //       a.role === "tenant_super_admin" || (await this.canViewAll(a));
// //     const canApproveLive =
// //       a.role === "tenant_super_admin" ||
// //       (await permissionsService.can(
// //         a.tenantId,
// //         a.role,
// //         "liveaccess.approve",
// //         a.id,
// //       ));
// //     const rows =
// //       a.role === "tenant_super_admin"
// //         ? await sequelize.query<{ id: string; name: string }>(
// //             `SELECT id, name FROM locations WHERE tenant_id = :t AND status = 'active' ORDER BY name`,
// //             { replacements: { t: a.tenantId }, type: QueryTypes.SELECT },
// //           )
// //         : a.locationIds.length
// //           ? await sequelize.query<{ id: string; name: string }>(
// //               `SELECT id, name FROM locations WHERE tenant_id = :t AND id IN (:ids) ORDER BY name`,
// //               {
// //                 replacements: { t: a.tenantId, ids: a.locationIds },
// //                 type: QueryTypes.SELECT,
// //               },
// //             )
// //           : [];
// //     return {
// //       canCreate,
// //       canViewAll,
// //       canApproveLive,
// //       locations: rows,
// //       categories: TICKET_CATEGORIES,
// //       priorities: TICKET_PRIORITIES,
// //       limits: {
// //         maxFiles: 5,
// //         maxFileMb: 10,
// //         types: ["JPG", "PNG", "WEBP", "GIF", "PDF"],
// //       },
// //     };
// //   }

// //   async listForClient(a: ClientActor, q: any) {
// //     const base = await this.visibilityWhere(a);
// //     const where: any = { ...base };
// //     if (q.status && TICKET_STATUSES.includes(q.status)) where.status = q.status;
// //     else if (q.status === "active")
// //       where.status = { [Op.in]: ACTIVE_TICKET_STATUSES };
// //     if (q.mine === "1" || q.mine === "true") {
// //       delete where[Op.or];
// //       where.createdBy = a.id;
// //     }
// //     const { limit, page, offset } = pageOpts(q);
// //     const { rows, count } = await SupportTicket.findAndCountAll({
// //       where,
// //       order: [["lastMessageAt", "DESC"]],
// //       limit,
// //       offset,
// //     });

// //     const counts = (await SupportTicket.findAll({
// //       where: base as any,
// //       attributes: ["status", [sequelize.fn("COUNT", sequelize.col("id")), "n"]],
// //       group: ["status"],
// //       raw: true,
// //     })) as unknown as { status: TicketStatus; n: string }[];
// //     const summary: Record<string, number> = {
// //       open: 0,
// //       in_progress: 0,
// //       waiting_on_client: 0,
// //       resolved: 0,
// //       closed: 0,
// //     };
// //     for (const c of counts) summary[c.status] = Number(c.n);

// //     return {
// //       items: await this.serializeTickets(rows),
// //       total: count,
// //       page,
// //       limit,
// //       summary,
// //       canCreate: await this.canCreate(a),
// //     };
// //   }

// //   private async loadMessages(
// //     ticketId: string,
// //     includeInternal: boolean,
// //     fileBase: string,
// //   ) {
// //     const msgs = await SupportTicketMessage.findAll({
// //       where: { ticketId, ...(includeInternal ? {} : { isInternal: false }) },
// //       order: [["createdAt", "ASC"]],
// //     });
// //     const files = await SupportFile.findAll({ where: { ticketId } });
// //     const byMsg = new Map<string, any[]>();
// //     for (const f of files) {
// //       const list = byMsg.get(f.messageId || "") ?? [];
// //       list.push(supportFileService.serialize(f, fileBase));
// //       byMsg.set(f.messageId || "", list);
// //     }
// //     return msgs.map((m) => ({
// //       id: m.id,
// //       authorType: m.authorType,
// //       authorName: m.authorName,
// //       body: m.body,
// //       isInternal: m.isInternal,
// //       createdAt: m.createdAt,
// //       files: byMsg.get(m.id) ?? [],
// //     }));
// //   }

// //   async getTicketForClient(a: ClientActor, id: string) {
// //     const t = await this.loadVisibleTicket(a, id);
// //     const [ticket] = await this.serializeTickets([t]);
// //     const liveRows = await sequelize.query<any>(
// //       `SELECT id, status, mode, reason, requested_by_name AS requestedByName,
// //               request_expires_at AS requestExpiresAt, approved_until AS approvedUntil,
// //               duration_minutes AS durationMinutes, ends_at AS endsAt
// //          FROM live_access_sessions
// //         WHERE ticket_id = :id AND tenant_id = :t
// //           AND ((status = 'requested' AND request_expires_at > NOW())
// //             OR (status = 'approved' AND approved_until > NOW())
// //             OR (status = 'active' AND ends_at > NOW()))
// //         ORDER BY requested_at DESC LIMIT 1`,
// //       { replacements: { id: t.id, t: a.tenantId }, type: QueryTypes.SELECT },
// //     );
// //     const canApproveLive =
// //       a.role === "tenant_super_admin" ||
// //       (await permissionsService.can(
// //         a.tenantId,
// //         a.role,
// //         "liveaccess.approve",
// //         a.id,
// //       ));
// //     const canReply =
// //       t.status !== "closed" &&
// //       (t.createdBy === a.id ||
// //         a.role === "tenant_super_admin" ||
// //         (await this.canViewAll(a)));
// //     return {
// //       ...ticket,
// //       context: t.context,
// //       canReply,
// //       liveSession: liveRows[0]
// //         ? { ...liveRows[0], canApprove: canApproveLive }
// //         : null,
// //       canClose: t.status !== "closed" && canReply,
// //       canReopen: t.status === "resolved" || t.status === "closed",
// //       messages: await this.loadMessages(t.id, false, CLIENT_FILE_BASE),
// //     };
// //   }

// //   async replyAsClient(
// //     a: ClientActor,
// //     id: string,
// //     input: any,
// //     files: Express.Multer.File[],
// //   ) {
// //     const t = await this.loadVisibleTicket(a, id);
// //     const body = clip(input.body, 5000);
// //     if (!body && !files.length)
// //       throw new BadRequestError("Write a message or attach a file.");
// //     if (t.status === "closed") {
// //       throw new BadRequestError(
// //         "This ticket is closed. Please reopen it or raise a new ticket.",
// //       );
// //     }
// //     if (
// //       !(
// //         t.createdBy === a.id ||
// //         a.role === "tenant_super_admin" ||
// //         (await this.canViewAll(a))
// //       )
// //     ) {
// //       throw new ForbiddenError("You can't reply to this ticket.");
// //     }
// //     const name = await supportDirectory.getUserName(a.id);
// //     const now = new Date();
// //     const message = await SupportTicketMessage.create({
// //       ticketId: t.id,
// //       tenantId: t.tenantId,
// //       authorType: "client",
// //       authorId: a.id,
// //       authorName: name,
// //       body: body || "(attachment)",
// //     });
// //     try {
// //       await supportFileService.saveAll(files, {
// //         tenantId: t.tenantId,
// //         ticketId: t.id,
// //         messageId: message.id,
// //         direction: "client_to_support",
// //         actor: { id: a.id, name },
// //       });
// //     } catch (err) {
// //       await message.destroy();
// //       throw err;
// //     }
// //     const reopened = t.status === "resolved";
// //     await t.update({
// //       status:
// //         reopened || t.status === "waiting_on_client"
// //           ? t.assignedTo
// //             ? "in_progress"
// //             : "open"
// //           : t.status,
// //       lastMessageAt: now,
// //       lastClientMessageAt: now,
// //       resolvedAt: reopened ? null : t.resolvedAt,
// //     });
// //     await this.notifyStaffOfClientReply(t, name, reopened, body);
// //     return this.getTicketForClient(a, t.id);
// //   }

// //   private async notifyStaffOfClientReply(
// //     t: SupportTicket,
// //     name: string,
// //     reopened: boolean,
// //     body: string,
// //   ) {
// //     const recipients = t.assignedTo
// //       ? [t.assignedTo]
// //       : await notificationService.supportStaffIds();
// //     await notificationService.notify({
// //       userIds: recipients,
// //       tenantId: null,
// //       eventKey: reopened ? "ticket.reopened" : "ticket.client_replied",
// //       title: `${reopened ? "Reopened" : "Reply"} on ${ticketCode(t.ticketNo)}: ${t.subject}`,
// //       body: `${name}: ${body.slice(0, 160)}`,
// //       link: `/platform/support/${t.id}`,
// //       entityType: "ticket",
// //       entityId: t.id,
// //     });
// //   }

// //   async closeAsClient(a: ClientActor, id: string) {
// //     const t = await this.loadVisibleTicket(a, id);
// //     if (t.status === "closed") return this.getTicketForClient(a, id);
// //     if (
// //       !(
// //         t.createdBy === a.id ||
// //         a.role === "tenant_super_admin" ||
// //         (await this.canViewAll(a))
// //       )
// //     ) {
// //       throw new ForbiddenError("You can't close this ticket.");
// //     }
// //     const name = await supportDirectory.getUserName(a.id);
// //     await t.update({
// //       status: "closed",
// //       closedAt: new Date(),
// //       resolvedAt: t.resolvedAt ?? new Date(),
// //     });
// //     await this.systemMessage(
// //       t,
// //       `${name} marked this ticket as solved and closed it.`,
// //     );
// //     return this.getTicketForClient(a, id);
// //   }

// //   async reopenAsClient(a: ClientActor, id: string) {
// //     const t = await this.loadVisibleTicket(a, id);
// //     if (t.status !== "resolved" && t.status !== "closed") {
// //       throw new BadRequestError("This ticket is already open.");
// //     }
// //     const name = await supportDirectory.getUserName(a.id);
// //     await t.update({
// //       status: t.assignedTo ? "in_progress" : "open",
// //       resolvedAt: null,
// //       closedAt: null,
// //       lastMessageAt: new Date(),
// //       lastClientMessageAt: new Date(),
// //     });
// //     await this.systemMessage(t, `${name} reopened this ticket.`);
// //     await this.notifyStaffOfClientReply(
// //       t,
// //       name,
// //       true,
// //       "Ticket reopened by the client.",
// //     );
// //     return this.getTicketForClient(a, id);
// //   }

// //   private async systemMessage(
// //     t: SupportTicket,
// //     body: string,
// //     internal = false,
// //   ) {
// //     await SupportTicketMessage.create({
// //       ticketId: t.id,
// //       tenantId: t.tenantId,
// //       authorType: "system",
// //       authorId: null,
// //       authorName: "System",
// //       body,
// //       isInternal: internal,
// //     });
// //   }

// //   /** People on the client side who should hear about this ticket. */
// //   private async clientAudience(t: SupportTicket): Promise<string[]> {
// //     const ids = new Set<string>([t.createdBy]);
// //     for (const id of await supportDirectory.getBranchTicketViewerIds(
// //       t.tenantId,
// //       t.locationId,
// //     ))
// //       ids.add(id);
// //     return [...ids];
// //   }

// //   private async clientEmail(t: SupportTicket) {
// //     const info = await supportDirectory.getTenantInfo(t.tenantId);
// //     const to = info?.billingEmail ? [info.billingEmail] : [];
// //     return to.length ? { to, ctaLabel: "Open ticket" } : null;
// //   }

// //   async openFileForClient(a: ClientActor, fileId: string) {
// //     const f = await SupportFile.findOne({
// //       where: { id: fileId, tenantId: a.tenantId },
// //     });
// //     if (!f || !f.ticketId) throw new NotFoundError("File not found");
// //     await this.loadVisibleTicket(a, f.ticketId); // same visibility rules as the ticket
// //     return this.openFile(f);
// //   }

// //   async openFileForStaff(fileId: string) {
// //     const f = await SupportFile.findByPk(fileId);
// //     if (!f) throw new NotFoundError("File not found");
// //     return this.openFile(f);
// //   }

// //   private async openFile(f: SupportFile) {
// //     if (!supportFileService.isAvailable(f)) {
// //       throw new NotFoundError("This file is no longer available.");
// //     }
// //     if (!f.downloadedAt) await f.update({ downloadedAt: new Date() });
// //     return { file: f, stream: await supportStorage.get(f.storageKey) };
// //   }

// //   /* ================================================================ */
// //   /* PLATFORM (SUPPORT TEAM) SIDE                                      */
// //   /* ================================================================ */

// //   async staffCounters(staff: StaffActor) {
// //     const rows = await sequelize.query<any>(
// //       `SELECT
// //          SUM(t.status = 'open') AS open,
// //          SUM(t.status = 'in_progress') AS inProgress,
// //          SUM(t.status = 'waiting_on_client') AS waiting,
// //          SUM(t.status IN ('open','in_progress','waiting_on_client') AND t.assigned_to IS NULL) AS unassigned,
// //          SUM(t.status IN ('open','in_progress','waiting_on_client') AND t.assigned_to = :me) AS mine,
// //          SUM(${OVERDUE_SQL}) AS overdue,
// //          SUM(t.status = 'resolved') AS resolved
// //        FROM support_tickets t`,
// //       { replacements: { me: staff.id }, type: QueryTypes.SELECT },
// //     );
// //     const r = rows[0] || {};
// //     const n = (v: any) => Number(v) || 0;
// //     return {
// //       open: n(r.open),
// //       inProgress: n(r.inProgress),
// //       waiting: n(r.waiting),
// //       unassigned: n(r.unassigned),
// //       mine: n(r.mine),
// //       overdue: n(r.overdue),
// //       resolved: n(r.resolved),
// //     };
// //   }

// //   async listForStaff(staff: StaffActor, q: any) {
// //     const where: string[] = ["1=1"];
// //     const rep: any = { me: staff.id };
// //     if (q.status === "active")
// //       where.push("t.status IN ('open','in_progress','waiting_on_client')");
// //     else if (TICKET_STATUSES.includes(q.status)) {
// //       where.push("t.status = :status");
// //       rep.status = q.status;
// //     }
// //     if (TICKET_PRIORITIES.includes(q.priority)) {
// //       where.push("t.priority = :priority");
// //       rep.priority = q.priority;
// //     }
// //     if (TICKET_CATEGORIES.includes(q.category)) {
// //       where.push("t.category = :category");
// //       rep.category = q.category;
// //     }
// //     if (q.tenantId) {
// //       where.push("t.tenant_id = :tenantId");
// //       rep.tenantId = String(q.tenantId);
// //     }
// //     if (q.assigned === "me") where.push("t.assigned_to = :me");
// //     else if (q.assigned === "unassigned") where.push("t.assigned_to IS NULL");
// //     else if (q.assigned && q.assigned !== "any") {
// //       where.push("t.assigned_to = :assignee");
// //       rep.assignee = String(q.assigned);
// //     }
// //     if (q.overdue === "1" || q.overdue === "true") where.push(OVERDUE_SQL);
// //     const search = clip(q.q, 80);
// //     if (search) {
// //       where.push(
// //         "(t.subject LIKE :like OR ten.name LIKE :like OR t.created_by_name LIKE :like OR t.ticket_no = :num)",
// //       );
// //       rep.like = `%${search.replace(/[%_]/g, "")}%`;
// //       rep.num = Number(search.replace(/\D/g, "")) || -1;
// //     }
// //     const { limit, page, offset } = pageOpts(q);
// //     rep.limit = limit;
// //     rep.offset = offset;
// //     const order =
// //       q.sort === "recent"
// //         ? "t.last_message_at DESC"
// //         : "FIELD(t.status,'open','in_progress','waiting_on_client','resolved','closed'), FIELD(t.priority,'urgent','high','normal','low'), t.last_message_at DESC";

// //     const from = `FROM support_tickets t
// //        JOIN tenants ten ON ten.id = t.tenant_id
// //        LEFT JOIN locations loc ON loc.id = t.location_id
// //       WHERE ${where.join(" AND ")}`;
// //     const items = await sequelize.query<any>(
// //       `SELECT t.id, t.ticket_no AS ticketNo, t.subject, t.category, t.priority, t.status,
// //               t.tenant_id AS tenantId, ten.name AS tenantName, t.location_id AS locationId,
// //               loc.name AS locationName, t.created_by_name AS createdByName,
// //               t.created_by_role AS createdByRole, t.assigned_to AS assignedTo,
// //               t.assigned_to_name AS assignedToName, t.last_message_at AS lastMessageAt,
// //               t.last_client_message_at AS lastClientMessageAt,
// //               t.last_support_message_at AS lastSupportMessageAt, t.created_at AS createdAt,
// //               ${OVERDUE_SQL} AS overdue
// //          ${from} ORDER BY ${order} LIMIT :limit OFFSET :offset`,
// //       { replacements: rep, type: QueryTypes.SELECT },
// //     );
// //     const total = await sequelize.query<{ n: number }>(
// //       `SELECT COUNT(*) AS n ${from}`,
// //       { replacements: rep, type: QueryTypes.SELECT },
// //     );
// //     return {
// //       items: items.map((r) => ({
// //         ...r,
// //         code: ticketCode(r.ticketNo),
// //         overdue: !!Number(r.overdue),
// //       })),
// //       total: Number(total[0]?.n) || 0,
// //       page,
// //       limit,
// //     };
// //   }

// //   async getForStaff(staff: StaffActor, id: string) {
// //     const t = await SupportTicket.findByPk(id);
// //     if (!t) throw new NotFoundError("Ticket not found");
// //     const [tenant, locationName, live] = await Promise.all([
// //       supportDirectory.getTenantInfo(t.tenantId),
// //       supportDirectory.getLocationName(t.locationId),
// //       sequelize.query(
// //         `SELECT id, status, mode FROM live_access_sessions
// //           WHERE ticket_id = :id AND status IN ('requested','approved','active')
// //           ORDER BY requested_at DESC LIMIT 1`,
// //         { replacements: { id }, type: QueryTypes.SELECT },
// //       ),
// //     ]);
// //     const [base] = await this.serializeTickets([t]);
// //     return {
// //       ...base,
// //       context: t.context,
// //       assignedTo: t.assignedTo,
// //       firstResponseAt: t.firstResponseAt,
// //       lastClientMessageAt: t.lastClientMessageAt,
// //       closedAt: t.closedAt,
// //       tenant: tenant && {
// //         id: tenant.id,
// //         name: tenant.name,
// //         plan: tenant.plan,
// //         status: tenant.status,
// //         supportEmail: tenant.supportEmail,
// //       },
// //       locationName,
// //       openLiveSession: (live as any[])[0] || null,
// //       messages: await this.loadMessages(t.id, true, STAFF_FILE_BASE),
// //     };
// //   }

// //   async replyAsStaff(
// //     staff: StaffActor,
// //     id: string,
// //     input: any,
// //     files: Express.Multer.File[],
// //   ) {
// //     const t = await SupportTicket.findByPk(id);
// //     if (!t) throw new NotFoundError("Ticket not found");
// //     const body = clip(input.body, 5000);
// //     const internal =
// //       input.internal === true ||
// //       input.internal === "true" ||
// //       input.internal === "1";
// //     if (!body && !files.length)
// //       throw new BadRequestError("Write a message or attach a file.");
// //     if (internal && files.length)
// //       throw new BadRequestError("Internal notes can't have attachments.");
// //     const name = await supportDirectory.getUserName(staff.id);
// //     const now = new Date();

// //     const message = await SupportTicketMessage.create({
// //       ticketId: t.id,
// //       tenantId: t.tenantId,
// //       authorType: "support",
// //       authorId: staff.id,
// //       authorName: name,
// //       body: body || "(attachment)",
// //       isInternal: internal,
// //     });
// //     try {
// //       await supportFileService.saveAll(files, {
// //         tenantId: t.tenantId,
// //         ticketId: t.id,
// //         messageId: message.id,
// //         direction: "support_to_client",
// //         actor: { id: staff.id, name },
// //       });
// //     } catch (err) {
// //       await message.destroy();
// //       throw err;
// //     }

// //     if (internal) {
// //       const mentions: string[] = Array.isArray(input.mentionUserIds)
// //         ? input.mentionUserIds.slice(0, 10)
// //         : [];
// //       if (mentions.length) {
// //         const valid = new Set(
// //           (await supportDirectory.getSupportStaff()).map((s) => s.id),
// //         );
// //         await notificationService.notify({
// //           userIds: mentions.filter((m) => valid.has(m) && m !== staff.id),
// //           tenantId: null,
// //           eventKey: "ticket.mentioned",
// //           title: `${name} mentioned you on ${ticketCode(t.ticketNo)}`,
// //           body: body.slice(0, 200),
// //           link: `/platform/support/${t.id}`,
// //           entityType: "ticket",
// //           entityId: t.id,
// //         });
// //       }
// //       return this.getForStaff(staff, t.id);
// //     }

// //     const wanted: TicketStatus | undefined = TICKET_STATUSES.includes(
// //       input.setStatus,
// //     )
// //       ? input.setStatus
// //       : undefined;
// //     const nextStatus: TicketStatus =
// //       wanted ??
// //       (t.status === "open" || t.status === "in_progress"
// //         ? "waiting_on_client"
// //         : t.status);
// //     const patch: any = {
// //       lastMessageAt: now,
// //       lastSupportMessageAt: now,
// //       firstResponseAt: t.firstResponseAt ?? now,
// //       status: nextStatus,
// //     };
// //     if (!t.assignedTo) {
// //       patch.assignedTo = staff.id;
// //       patch.assignedToName = name;
// //     }
// //     if (nextStatus === "resolved") patch.resolvedAt = now;
// //     if (nextStatus === "closed") patch.closedAt = now;
// //     await t.update(patch);

// //     await notificationService.notify({
// //       userIds: await this.clientAudience(t),
// //       tenantId: t.tenantId,
// //       eventKey:
// //         nextStatus === "resolved"
// //           ? "ticket.resolved"
// //           : "ticket.support_replied",
// //       title:
// //         nextStatus === "resolved"
// //           ? `${ticketCode(t.ticketNo)} was resolved`
// //           : `Support replied: ${t.subject}`,
// //       body: body.slice(0, 200),
// //       link: `/app/support/${t.id}`,
// //       entityType: "ticket",
// //       entityId: t.id,
// //       email: await this.clientEmail(t),
// //     });
// //     return this.getForStaff(staff, t.id);
// //   }

// //   async assign(staff: StaffActor, id: string, assigneeId: string | null) {
// //     const t = await SupportTicket.findByPk(id);
// //     if (!t) throw new NotFoundError("Ticket not found");
// //     const actor = await supportDirectory.getUserName(staff.id);
// //     if (!assigneeId) {
// //       await t.update({ assignedTo: null, assignedToName: null });
// //       await this.systemMessage(t, `${actor} unassigned this ticket.`, true);
// //       return this.getForStaff(staff, id);
// //     }
// //     const team = await supportDirectory.getSupportStaff();
// //     const person = team.find((s) => s.id === assigneeId);
// //     if (!person)
// //       throw new BadRequestError("That person is not on the support team.");
// //     await t.update({
// //       assignedTo: person.id,
// //       assignedToName: person.name,
// //       status: t.status === "open" ? "in_progress" : t.status,
// //     });
// //     await this.systemMessage(
// //       t,
// //       `${actor} assigned this ticket to ${person.name}.`,
// //       true,
// //     );
// //     if (person.id !== staff.id) {
// //       await notificationService.notify({
// //         userIds: [person.id],
// //         tenantId: null,
// //         eventKey: "ticket.assigned_to_me",
// //         title: `${ticketCode(t.ticketNo)} was assigned to you`,
// //         body: t.subject,
// //         link: `/platform/support/${t.id}`,
// //         entityType: "ticket",
// //         entityId: t.id,
// //       });
// //     }
// //     await notificationService.notify({
// //       userIds: await this.clientAudience(t),
// //       tenantId: t.tenantId,
// //       eventKey: "ticket.assigned_to_support",
// //       title: `${person.name} from support picked up ${ticketCode(t.ticketNo)}`,
// //       body: t.subject,
// //       link: `/app/support/${t.id}`,
// //       entityType: "ticket",
// //       entityId: t.id,
// //     });
// //     return this.getForStaff(staff, id);
// //   }

// //   async updateMeta(staff: StaffActor, id: string, input: any) {
// //     const t = await SupportTicket.findByPk(id);
// //     if (!t) throw new NotFoundError("Ticket not found");
// //     const actor = await supportDirectory.getUserName(staff.id);
// //     const patch: any = {};
// //     const notes: string[] = [];
// //     if (input.priority !== undefined) {
// //       if (!TICKET_PRIORITIES.includes(input.priority))
// //         throw new BadRequestError("Invalid priority.");
// //       if (input.priority !== t.priority) {
// //         patch.priority = input.priority;
// //         notes.push(`priority to ${input.priority}`);
// //       }
// //     }
// //     if (input.category !== undefined) {
// //       if (!TICKET_CATEGORIES.includes(input.category))
// //         throw new BadRequestError("Invalid category.");
// //       if (input.category !== t.category) {
// //         patch.category = input.category;
// //         notes.push(`category to ${input.category}`);
// //       }
// //     }
// //     let statusChanged: TicketStatus | null = null;
// //     if (input.status !== undefined) {
// //       if (!TICKET_STATUSES.includes(input.status))
// //         throw new BadRequestError("Invalid status.");
// //       if (input.status !== t.status) {
// //         patch.status = input.status;
// //         statusChanged = input.status;
// //         notes.push(`status to ${String(input.status).replace(/_/g, " ")}`);
// //         patch.resolvedAt =
// //           input.status === "resolved"
// //             ? new Date()
// //             : input.status === "closed"
// //               ? (t.resolvedAt ?? new Date())
// //               : null;
// //         patch.closedAt = input.status === "closed" ? new Date() : null;
// //       }
// //     }
// //     if (!notes.length) return this.getForStaff(staff, id);
// //     await t.update(patch);
// //     await this.systemMessage(
// //       t,
// //       `${actor} changed ${notes.join(", ")}.`,
// //       !statusChanged,
// //     );
// //     if (statusChanged) {
// //       await notificationService.notify({
// //         userIds: await this.clientAudience(t),
// //         tenantId: t.tenantId,
// //         eventKey:
// //           statusChanged === "resolved"
// //             ? "ticket.resolved"
// //             : "ticket.status_changed",
// //         title:
// //           statusChanged === "resolved"
// //             ? `${ticketCode(t.ticketNo)} was resolved`
// //             : `${ticketCode(t.ticketNo)} is now ${statusChanged.replace(/_/g, " ")}`,
// //         body: t.subject,
// //         link: `/app/support/${t.id}`,
// //         entityType: "ticket",
// //         entityId: t.id,
// //         email: statusChanged === "resolved" ? await this.clientEmail(t) : null,
// //       });
// //     }
// //     return this.getForStaff(staff, id);
// //   }

// //   async revokeFile(staff: StaffActor, fileId: string) {
// //     const f = await SupportFile.findByPk(fileId);
// //     if (!f) throw new NotFoundError("File not found");
// //     await f.update({ revokedAt: new Date() });
// //     await supportStorage.remove(f.storageKey);
// //     return { id: f.id, revoked: true };
// //   }

// //   async team() {
// //     return supportDirectory.getSupportStaff();
// //   }

// //   /* ================================================================ */
// //   /* SCHEDULED MAINTENANCE (called every 10 minutes by the scheduler)  */
// //   /* ================================================================ */

// //   async runMaintenance() {
// //     let overdue = 0,
// //       reminders = 0,
// //       autoClosed = 0;

// //     // 1. overdue tickets -> alert the assignee (or the team), once a day per ticket
// //     const over = await sequelize.query<any>(
// //       `SELECT t.id, t.ticket_no AS ticketNo, t.subject, t.assigned_to AS assignedTo
// //          FROM support_tickets t WHERE ${OVERDUE_SQL}
// //           AND NOT EXISTS (SELECT 1 FROM notifications n WHERE n.entity_id = t.id
// //                            AND n.event_key = 'ticket.overdue'
// //                            AND n.created_at > NOW() - INTERVAL 24 HOUR)
// //         LIMIT 100`,
// //       { type: QueryTypes.SELECT },
// //     );
// //     for (const t of over) {
// //       const to = t.assignedTo
// //         ? [t.assignedTo]
// //         : await notificationService.supportStaffIds();
// //       await notificationService.notify({
// //         userIds: to,
// //         tenantId: null,
// //         eventKey: "ticket.overdue",
// //         title: `${ticketCode(t.ticketNo)} needs a reply`,
// //         body: t.subject,
// //         link: `/platform/support/${t.id}`,
// //         entityType: "ticket",
// //         entityId: t.id,
// //       });
// //       overdue++;
// //     }

// //     // 2. waiting on the client for 48h -> gentle reminder to them, once
// //     const waiting = await sequelize.query<any>(
// //       `SELECT t.id FROM support_tickets t
// //         WHERE t.status = 'waiting_on_client'
// //           AND t.last_support_message_at < NOW() - INTERVAL 48 HOUR
// //           AND NOT EXISTS (SELECT 1 FROM notifications n WHERE n.entity_id = t.id
// //                            AND n.event_key = 'ticket.waiting_reminder')
// //         LIMIT 100`,
// //       { type: QueryTypes.SELECT },
// //     );
// //     for (const w of waiting) {
// //       const t = await SupportTicket.findByPk(w.id);
// //       if (!t) continue;
// //       await notificationService.notify({
// //         userIds: await this.clientAudience(t),
// //         tenantId: t.tenantId,
// //         eventKey: "ticket.waiting_reminder",
// //         title: `Support is waiting for your reply on ${ticketCode(t.ticketNo)}`,
// //         body: t.subject,
// //         link: `/app/support/${t.id}`,
// //         entityType: "ticket",
// //         entityId: t.id,
// //       });
// //       reminders++;
// //     }

// //     // 3. resolved for 7 days with no reply -> close
// //     const [, meta] = (await sequelize.query(
// //       `UPDATE support_tickets SET status = 'closed', closed_at = NOW()
// //         WHERE status = 'resolved' AND resolved_at < NOW() - INTERVAL 7 DAY`,
// //     )) as any;
// //     autoClosed = Number(meta?.affectedRows ?? meta ?? 0) || 0;

// //     return { overdue, reminders, autoClosed };
// //   }
// // }

// // export default new SupportService();

// import { Op, QueryTypes, Transaction } from "sequelize";
// import sequelize from "../db/models/sequelize";
// import SupportTicket from "../db/models/supportTicket";
// import SupportTicketMessage from "../db/models/supportTicketMessage";
// import SupportFile from "../db/models/supportFile";
// import permissionsService from "./permissions.service";
// import notificationService from "./notification.service";
// import supportDirectory from "./supportDirectory.service";
// import supportFileService from "./supportFile.service";
// import supportStorage from "./supportStorage.service";
// import {
//   ACTIVE_TICKET_STATUSES,
//   OVERDUE_HOURS,
//   TICKET_CATEGORIES,
//   TICKET_PRIORITIES,
//   TICKET_STATUSES,
//   TicketCategory,
//   TicketPriority,
//   TicketStatus,
// } from "../constants/support.constants";
// import {
//   BadRequestError,
//   ForbiddenError,
//   NotFoundError,
// } from "../utils/errors/app.error";

// /* ------------------------------------------------------------------ */
// /* shapes                                                              */
// /* ------------------------------------------------------------------ */

// export interface ClientActor {
//   id: string;
//   tenantId: string;
//   role: string;
//   locationIds: string[];
// }
// export interface StaffActor {
//   id: string;
//   role: string;
// }

// const CLIENT_FILE_BASE = "/support";
// const STAFF_FILE_BASE = "/platform-support";

// export const CANNED_REPLIES = [
//   {
//     id: "ack",
//     title: "We're on it",
//     body: "Thanks for reaching out - we've received your request and are looking into it now. We'll update you here shortly.",
//   },
//   {
//     id: "more-info",
//     title: "Need more details",
//     body: "To help us fix this quickly, could you please share a screenshot of the screen and tell us roughly when it started happening?",
//   },
//   {
//     id: "restart",
//     title: "Please restart the app",
//     body: "Could you please close the GameOn app completely, open it again and let us know if the problem is still there?",
//   },
//   {
//     id: "update",
//     title: "Update the app",
//     body: "Please update to the latest version of the GameOn app (Settings → About) and check again. If it still happens, reply here and we'll take a closer look.",
//   },
//   {
//     id: "live",
//     title: "Ask for live help",
//     body: "If you're comfortable with it, we can take a look at your screen together. We'll send a live-access request - you stay in control and can end it at any moment.",
//   },
//   {
//     id: "resolved",
//     title: "Marking as resolved",
//     body: "We've fixed this on our side. Please check and reply here if anything still looks wrong - otherwise we'll close this ticket in a few days.",
//   },
// ];

// const OVERDUE_SQL = `(
//   t.status IN ('open','in_progress')
//   AND (t.last_support_message_at IS NULL OR t.last_support_message_at < t.last_client_message_at)
//   AND TIMESTAMPDIFF(HOUR, COALESCE(t.last_client_message_at, t.created_at), NOW()) >=
//       CASE t.priority WHEN 'urgent' THEN ${OVERDUE_HOURS.urgent} WHEN 'high' THEN ${OVERDUE_HOURS.high}
//                       WHEN 'normal' THEN ${OVERDUE_HOURS.normal} ELSE ${OVERDUE_HOURS.low} END
// )`;

// const ticketCode = (no: number) => `TKT-${String(no).padStart(4, "0")}`;
// const clip = (s: unknown, n: number) =>
//   typeof s === "string" ? s.trim().slice(0, n) : "";

// function pageOpts(q: { page?: any; limit?: any }) {
//   const limit = Math.min(Math.max(Number(q.limit) || 20, 1), 50);
//   const page = Math.max(Number(q.page) || 1, 1);
//   return { limit, page, offset: (page - 1) * limit };
// }

// /** Only these, only short - the browser/app tells us where the problem is. */
// function cleanContext(raw: any, role: string) {
//   const c = raw && typeof raw === "object" ? raw : {};
//   return {
//     appVersion: clip(c.appVersion, 40) || null,
//     platform: c.platform === "desktop" ? "desktop" : "web",
//     os: clip(c.os, 80) || null,
//     browser: clip(c.browser, 160) || null,
//     page: clip(c.page, 160) || null,
//     screen: clip(c.screen, 20) || null,
//     timezone: clip(c.timezone, 60) || null,
//     counterName: clip(c.counterName, 80) || null,
//     role,
//   };
// }

// class SupportService {
//   /* ================================================================ */
//   /* CLIENT SIDE                                                       */
//   /* ================================================================ */

//   private async canCreate(a: ClientActor) {
//     return permissionsService.can(a.tenantId, a.role, "support.create", a.id);
//   }
//   private async canViewAll(a: ClientActor) {
//     return permissionsService.can(a.tenantId, a.role, "support.view_all", a.id);
//   }

//   /** The tickets this person may see (own, or their branches', or all for an owner). */
//   private async visibilityWhere(a: ClientActor) {
//     if (a.role === "tenant_super_admin") return { tenantId: a.tenantId };
//     const create = await this.canCreate(a);
//     const viewAll = await this.canViewAll(a);
//     if (!create && !viewAll) {
//       throw new ForbiddenError("You don't have access to Help & Support.");
//     }
//     if (viewAll) {
//       const or: any[] = [{ createdBy: a.id }];
//       if (a.locationIds.length)
//         or.push({ locationId: { [Op.in]: a.locationIds } });
//       return { tenantId: a.tenantId, [Op.or]: or };
//     }
//     return { tenantId: a.tenantId, createdBy: a.id };
//   }

//   private async loadVisibleTicket(a: ClientActor, id: string) {
//     const where = await this.visibilityWhere(a);
//     const t = await SupportTicket.findOne({ where: { ...where, id } as any });
//     if (!t) throw new NotFoundError("Ticket not found");
//     return t;
//   }

//   private async serializeTickets(rows: SupportTicket[]) {
//     const locIds = Array.from(
//       new Set(rows.map((r) => r.locationId).filter(Boolean)),
//     ) as string[];
//     const names: Record<string, string> = {};
//     if (locIds.length) {
//       const locs = await sequelize.query<{ id: string; name: string }>(
//         `SELECT id, name FROM locations WHERE id IN (:ids)`,
//         { replacements: { ids: locIds }, type: QueryTypes.SELECT },
//       );
//       for (const l of locs) names[l.id] = l.name;
//     }
//     return rows.map((r) => ({
//       id: r.id,
//       ticketNo: r.ticketNo,
//       code: ticketCode(r.ticketNo),
//       subject: r.subject,
//       category: r.category,
//       priority: r.priority,
//       status: r.status,
//       locationId: r.locationId,
//       locationName: r.locationId ? names[r.locationId] || null : null,
//       createdBy: r.createdBy,
//       createdByName: r.createdByName,
//       assignedToName: r.assignedToName,
//       lastMessageAt: r.lastMessageAt,
//       lastSupportMessageAt: r.lastSupportMessageAt,
//       resolvedAt: r.resolvedAt,
//       createdAt: r.createdAt,
//     }));
//   }

//   async createTicket(a: ClientActor, input: any, files: Express.Multer.File[]) {
//     if (!(await this.canCreate(a))) {
//       throw new ForbiddenError(
//         "You don't have permission to raise support tickets.",
//       );
//     }
//     const subject = clip(input.subject, 160);
//     const body = clip(input.description ?? input.body, 5000);
//     if (subject.length < 4)
//       throw new BadRequestError(
//         "Please write a short subject (at least 4 characters).",
//       );
//     if (body.length < 10)
//       throw new BadRequestError(
//         "Please describe the problem (at least 10 characters).",
//       );
//     const category: TicketCategory = TICKET_CATEGORIES.includes(input.category)
//       ? input.category
//       : "other";
//     const priority: TicketPriority = TICKET_PRIORITIES.includes(input.priority)
//       ? input.priority
//       : "normal";

//     let locationId: string | null = clip(input.locationId, 36) || null;
//     if (a.role === "tenant_super_admin") {
//       if (locationId) {
//         const ok = await sequelize.query(
//           `SELECT id FROM locations WHERE id = :id AND tenant_id = :t LIMIT 1`,
//           {
//             replacements: { id: locationId, t: a.tenantId },
//             type: QueryTypes.SELECT,
//           },
//         );
//         if (!ok.length)
//           throw new BadRequestError(
//             "That branch does not belong to your account.",
//           );
//       }
//     } else {
//       if (locationId && !a.locationIds.includes(locationId)) {
//         throw new ForbiddenError(
//           "You can only raise tickets for your own branch.",
//         );
//       }
//       if (!locationId) locationId = a.locationIds[0] ?? null;
//     }

//     const name = await supportDirectory.getUserName(a.id);
//     const now = new Date();

//     const { ticket, message } = await sequelize.transaction(
//       async (tx: Transaction) => {
//         const ticket = await SupportTicket.create(
//           {
//             tenantId: a.tenantId,
//             locationId,
//             createdBy: a.id,
//             createdByName: name,
//             createdByRole: a.role,
//             subject,
//             category,
//             priority,
//             status: "open",
//             context: cleanContext(input.context, a.role),
//             lastMessageAt: now,
//             lastClientMessageAt: now,
//           },
//           { transaction: tx },
//         );
//         const message = await SupportTicketMessage.create(
//           {
//             ticketId: ticket.id,
//             tenantId: a.tenantId,
//             authorType: "client",
//             authorId: a.id,
//             authorName: name,
//             body,
//           },
//           { transaction: tx },
//         );
//         return { ticket, message };
//       },
//     );

//     try {
//       await supportFileService.saveAll(files, {
//         tenantId: a.tenantId,
//         ticketId: ticket.id,
//         messageId: message.id,
//         direction: "client_to_support",
//         actor: { id: a.id, name },
//       });
//     } catch (err) {
//       // Nothing half-made: remove the ticket if the attachments were rejected.
//       await SupportTicketMessage.destroy({ where: { ticketId: ticket.id } });
//       await ticket.destroy();
//       throw err;
//     }

//     const tenant = await supportDirectory.getTenantInfo(a.tenantId);
//     const staff = await notificationService.supportStaffIds();
//     await notificationService.notify({
//       userIds: staff,
//       tenantId: null,
//       eventKey: "ticket.created",
//       title: `New ticket ${ticketCode(ticket.ticketNo)}: ${subject}`,
//       body: `${tenant?.name ?? "A client"} - ${name} (${priority} priority)`,
//       link: `/platform/support/${ticket.id}`,
//       entityType: "ticket",
//       entityId: ticket.id,
//       email: process.env.SUPPORT_NOTIFY_EMAILS
//         ? {
//             to: process.env.SUPPORT_NOTIFY_EMAILS.split(",").map((s) =>
//               s.trim(),
//             ),
//           }
//         : null,
//     });

//     return this.getTicketForClient(a, ticket.id);
//   }

//   /** What the "New ticket" form needs: allowed actions, branches, limits. */
//   async clientMeta(a: ClientActor) {
//     const canCreate =
//       a.role === "tenant_super_admin" || (await this.canCreate(a));
//     const canViewAll =
//       a.role === "tenant_super_admin" || (await this.canViewAll(a));
//     const canApproveLive =
//       a.role === "tenant_super_admin" ||
//       (await permissionsService.can(
//         a.tenantId,
//         a.role,
//         "liveaccess.approve",
//         a.id,
//       ));
//     const rows =
//       a.role === "tenant_super_admin"
//         ? await sequelize.query<{ id: string; name: string }>(
//             `SELECT id, name FROM locations WHERE tenant_id = :t AND status = 'active' ORDER BY name`,
//             { replacements: { t: a.tenantId }, type: QueryTypes.SELECT },
//           )
//         : a.locationIds.length
//           ? await sequelize.query<{ id: string; name: string }>(
//               `SELECT id, name FROM locations WHERE tenant_id = :t AND id IN (:ids) ORDER BY name`,
//               {
//                 replacements: { t: a.tenantId, ids: a.locationIds },
//                 type: QueryTypes.SELECT,
//               },
//             )
//           : [];
//     return {
//       canCreate,
//       canViewAll,
//       canApproveLive,
//       locations: rows,
//       categories: TICKET_CATEGORIES,
//       priorities: TICKET_PRIORITIES,
//       limits: {
//         maxFiles: 5,
//         maxFileMb: 10,
//         types: ["JPG", "PNG", "WEBP", "GIF", "PDF"],
//       },
//     };
//   }

//   async listForClient(a: ClientActor, q: any) {
//     const base = await this.visibilityWhere(a);
//     const where: any = { ...base };
//     if (q.status && TICKET_STATUSES.includes(q.status)) where.status = q.status;
//     else if (q.status === "active")
//       where.status = { [Op.in]: ACTIVE_TICKET_STATUSES };
//     if (q.mine === "1" || q.mine === "true") {
//       delete where[Op.or];
//       where.createdBy = a.id;
//     }
//     const { limit, page, offset } = pageOpts(q);
//     const { rows, count } = await SupportTicket.findAndCountAll({
//       where,
//       order: [["lastMessageAt", "DESC"]],
//       limit,
//       offset,
//     });

//     const counts = (await SupportTicket.findAll({
//       where: base as any,
//       attributes: ["status", [sequelize.fn("COUNT", sequelize.col("id")), "n"]],
//       group: ["status"],
//       raw: true,
//     })) as unknown as { status: TicketStatus; n: string }[];
//     const summary: Record<string, number> = {
//       open: 0,
//       in_progress: 0,
//       waiting_on_client: 0,
//       resolved: 0,
//       closed: 0,
//     };
//     for (const c of counts) summary[c.status] = Number(c.n);

//     return {
//       items: await this.serializeTickets(rows),
//       total: count,
//       page,
//       limit,
//       summary,
//       canCreate: await this.canCreate(a),
//     };
//   }

//   private async loadMessages(
//     ticketId: string,
//     includeInternal: boolean,
//     fileBase: string,
//   ) {
//     const msgs = await SupportTicketMessage.findAll({
//       where: { ticketId, ...(includeInternal ? {} : { isInternal: false }) },
//       order: [["createdAt", "ASC"]],
//     });
//     const files = await SupportFile.findAll({ where: { ticketId } });
//     const byMsg = new Map<string, any[]>();
//     for (const f of files) {
//       const list = byMsg.get(f.messageId || "") ?? [];
//       list.push(supportFileService.serialize(f, fileBase));
//       byMsg.set(f.messageId || "", list);
//     }
//     return msgs.map((m) => ({
//       id: m.id,
//       authorType: m.authorType,
//       authorName: m.authorName,
//       body: m.body,
//       isInternal: m.isInternal,
//       createdAt: m.createdAt,
//       files: byMsg.get(m.id) ?? [],
//     }));
//   }

//   async getTicketForClient(a: ClientActor, id: string) {
//     const t = await this.loadVisibleTicket(a, id);
//     const [ticket] = await this.serializeTickets([t]);
//     const liveRows = await sequelize.query<any>(
//       `SELECT id, status, mode, reason, requested_by_name AS requestedByName,
//               request_expires_at AS requestExpiresAt, approved_until AS approvedUntil,
//               duration_minutes AS durationMinutes, ends_at AS endsAt
//          FROM live_access_sessions
//         WHERE ticket_id = :id AND tenant_id = :t
//           AND ((status = 'requested' AND request_expires_at > NOW())
//             OR (status = 'approved' AND approved_until > NOW())
//             OR (status = 'active' AND ends_at > NOW()))
//         ORDER BY requested_at DESC LIMIT 1`,
//       { replacements: { id: t.id, t: a.tenantId }, type: QueryTypes.SELECT },
//     );
//     const canApproveLive =
//       a.role === "tenant_super_admin" ||
//       (await permissionsService.can(
//         a.tenantId,
//         a.role,
//         "liveaccess.approve",
//         a.id,
//       ));
//     const canReply =
//       t.status !== "closed" &&
//       (t.createdBy === a.id ||
//         a.role === "tenant_super_admin" ||
//         (await this.canViewAll(a)));
//     return {
//       ...ticket,
//       context: t.context,
//       canReply,
//       liveSession: liveRows[0]
//         ? { ...liveRows[0], canApprove: canApproveLive }
//         : null,
//       canClose: t.status !== "closed" && canReply,
//       canReopen: t.status === "resolved" || t.status === "closed",
//       messages: await this.loadMessages(t.id, false, CLIENT_FILE_BASE),
//     };
//   }

//   async replyAsClient(
//     a: ClientActor,
//     id: string,
//     input: any,
//     files: Express.Multer.File[],
//   ) {
//     const t = await this.loadVisibleTicket(a, id);
//     const body = clip(input.body, 5000);
//     if (!body && !files.length)
//       throw new BadRequestError("Write a message or attach a file.");
//     if (t.status === "closed") {
//       throw new BadRequestError(
//         "This ticket is closed. Please reopen it or raise a new ticket.",
//       );
//     }
//     if (
//       !(
//         t.createdBy === a.id ||
//         a.role === "tenant_super_admin" ||
//         (await this.canViewAll(a))
//       )
//     ) {
//       throw new ForbiddenError("You can't reply to this ticket.");
//     }
//     const name = await supportDirectory.getUserName(a.id);
//     const now = new Date();
//     const message = await SupportTicketMessage.create({
//       ticketId: t.id,
//       tenantId: t.tenantId,
//       authorType: "client",
//       authorId: a.id,
//       authorName: name,
//       body: body || "(attachment)",
//     });
//     try {
//       await supportFileService.saveAll(files, {
//         tenantId: t.tenantId,
//         ticketId: t.id,
//         messageId: message.id,
//         direction: "client_to_support",
//         actor: { id: a.id, name },
//       });
//     } catch (err) {
//       await message.destroy();
//       throw err;
//     }
//     const reopened = t.status === "resolved";
//     await t.update({
//       status:
//         reopened || t.status === "waiting_on_client"
//           ? t.assignedTo
//             ? "in_progress"
//             : "open"
//           : t.status,
//       lastMessageAt: now,
//       lastClientMessageAt: now,
//       resolvedAt: reopened ? null : t.resolvedAt,
//     });
//     await this.notifyStaffOfClientReply(t, name, reopened, body);
//     return this.getTicketForClient(a, t.id);
//   }

//   private async notifyStaffOfClientReply(
//     t: SupportTicket,
//     name: string,
//     reopened: boolean,
//     body: string,
//   ) {
//     const recipients = t.assignedTo
//       ? [t.assignedTo]
//       : await notificationService.supportStaffIds();
//     await notificationService.notify({
//       userIds: recipients,
//       tenantId: null,
//       eventKey: reopened ? "ticket.reopened" : "ticket.client_replied",
//       title: `${reopened ? "Reopened" : "Reply"} on ${ticketCode(t.ticketNo)}: ${t.subject}`,
//       body: `${name}: ${body.slice(0, 160)}`,
//       link: `/platform/support/${t.id}`,
//       entityType: "ticket",
//       entityId: t.id,
//     });
//   }

//   async closeAsClient(a: ClientActor, id: string) {
//     const t = await this.loadVisibleTicket(a, id);
//     if (t.status === "closed") return this.getTicketForClient(a, id);
//     if (
//       !(
//         t.createdBy === a.id ||
//         a.role === "tenant_super_admin" ||
//         (await this.canViewAll(a))
//       )
//     ) {
//       throw new ForbiddenError("You can't close this ticket.");
//     }
//     const name = await supportDirectory.getUserName(a.id);
//     await t.update({
//       status: "closed",
//       closedAt: new Date(),
//       resolvedAt: t.resolvedAt ?? new Date(),
//     });
//     await this.systemMessage(
//       t,
//       `${name} marked this ticket as solved and closed it.`,
//     );
//     return this.getTicketForClient(a, id);
//   }

//   async reopenAsClient(a: ClientActor, id: string) {
//     const t = await this.loadVisibleTicket(a, id);
//     if (t.status !== "resolved" && t.status !== "closed") {
//       throw new BadRequestError("This ticket is already open.");
//     }
//     const name = await supportDirectory.getUserName(a.id);
//     await t.update({
//       status: t.assignedTo ? "in_progress" : "open",
//       resolvedAt: null,
//       closedAt: null,
//       lastMessageAt: new Date(),
//       lastClientMessageAt: new Date(),
//     });
//     await this.systemMessage(t, `${name} reopened this ticket.`);
//     await this.notifyStaffOfClientReply(
//       t,
//       name,
//       true,
//       "Ticket reopened by the client.",
//     );
//     return this.getTicketForClient(a, id);
//   }

//   private async systemMessage(
//     t: SupportTicket,
//     body: string,
//     internal = false,
//   ) {
//     await SupportTicketMessage.create({
//       ticketId: t.id,
//       tenantId: t.tenantId,
//       authorType: "system",
//       authorId: null,
//       authorName: "System",
//       body,
//       isInternal: internal,
//     });
//   }

//   /** People on the client side who should hear about this ticket. */
//   private async clientAudience(t: SupportTicket): Promise<string[]> {
//     const ids = new Set<string>([t.createdBy]);
//     for (const id of await supportDirectory.getBranchTicketViewerIds(
//       t.tenantId,
//       t.locationId,
//     ))
//       ids.add(id);
//     return [...ids];
//   }

//   private async clientEmail(t: SupportTicket) {
//     const info = await supportDirectory.getTenantInfo(t.tenantId);
//     const to = info?.billingEmail ? [info.billingEmail] : [];
//     return to.length ? { to, ctaLabel: "Open ticket" } : null;
//   }

//   async openFileForClient(a: ClientActor, fileId: string) {
//     const f = await SupportFile.findOne({
//       where: { id: fileId, tenantId: a.tenantId },
//     });
//     if (!f || !f.ticketId) throw new NotFoundError("File not found");
//     await this.loadVisibleTicket(a, f.ticketId); // same visibility rules as the ticket
//     return this.openFile(f);
//   }

//   async openFileForStaff(fileId: string) {
//     const f = await SupportFile.findByPk(fileId);
//     if (!f) throw new NotFoundError("File not found");
//     return this.openFile(f);
//   }

//   private async openFile(f: SupportFile) {
//     if (!supportFileService.isAvailable(f)) {
//       throw new NotFoundError("This file is no longer available.");
//     }
//     if (!f.downloadedAt) await f.update({ downloadedAt: new Date() });
//     return { file: f, stream: await supportStorage.get(f.storageKey) };
//   }

//   /* ================================================================ */
//   /* PLATFORM (SUPPORT TEAM) SIDE                                      */
//   /* ================================================================ */

//   async staffCounters(staff: StaffActor) {
//     const rows = await sequelize.query<any>(
//       `SELECT
//          SUM(t.status = 'open') AS open,
//          SUM(t.status = 'in_progress') AS inProgress,
//          SUM(t.status = 'waiting_on_client') AS waiting,
//          SUM(t.status IN ('open','in_progress','waiting_on_client') AND t.assigned_to IS NULL) AS unassigned,
//          SUM(t.status IN ('open','in_progress','waiting_on_client') AND t.assigned_to = :me) AS mine,
//          SUM(${OVERDUE_SQL}) AS overdue,
//          SUM(t.status = 'resolved') AS resolved
//        FROM support_tickets t`,
//       { replacements: { me: staff.id }, type: QueryTypes.SELECT },
//     );
//     const r = rows[0] || {};
//     const n = (v: any) => Number(v) || 0;
//     return {
//       open: n(r.open),
//       inProgress: n(r.inProgress),
//       waiting: n(r.waiting),
//       unassigned: n(r.unassigned),
//       mine: n(r.mine),
//       overdue: n(r.overdue),
//       resolved: n(r.resolved),
//     };
//   }

//   async listForStaff(staff: StaffActor, q: any) {
//     const where: string[] = ["1=1"];
//     const rep: any = { me: staff.id };
//     if (q.status === "active")
//       where.push("t.status IN ('open','in_progress','waiting_on_client')");
//     else if (TICKET_STATUSES.includes(q.status)) {
//       where.push("t.status = :status");
//       rep.status = q.status;
//     }
//     if (TICKET_PRIORITIES.includes(q.priority)) {
//       where.push("t.priority = :priority");
//       rep.priority = q.priority;
//     }
//     if (TICKET_CATEGORIES.includes(q.category)) {
//       where.push("t.category = :category");
//       rep.category = q.category;
//     }
//     if (q.tenantId) {
//       where.push("t.tenant_id = :tenantId");
//       rep.tenantId = String(q.tenantId);
//     }
//     if (q.assigned === "me") where.push("t.assigned_to = :me");
//     else if (q.assigned === "unassigned") where.push("t.assigned_to IS NULL");
//     else if (q.assigned && q.assigned !== "any") {
//       where.push("t.assigned_to = :assignee");
//       rep.assignee = String(q.assigned);
//     }
//     if (q.overdue === "1" || q.overdue === "true") where.push(OVERDUE_SQL);
//     const search = clip(q.q, 80);
//     if (search) {
//       where.push(
//         "(t.subject LIKE :like OR ten.name LIKE :like OR t.created_by_name LIKE :like OR t.ticket_no = :num)",
//       );
//       rep.like = `%${search.replace(/[%_]/g, "")}%`;
//       rep.num = Number(search.replace(/\D/g, "")) || -1;
//     }
//     const { limit, page, offset } = pageOpts(q);
//     rep.limit = limit;
//     rep.offset = offset;
//     const order =
//       q.sort === "recent"
//         ? "t.last_message_at DESC"
//         : "FIELD(t.status,'open','in_progress','waiting_on_client','resolved','closed'), FIELD(t.priority,'urgent','high','normal','low'), t.last_message_at DESC";

//     const from = `FROM support_tickets t
//        JOIN tenants ten ON ten.id = t.tenant_id
//        LEFT JOIN locations loc ON loc.id = t.location_id
//       WHERE ${where.join(" AND ")}`;
//     const items = await sequelize.query<any>(
//       `SELECT t.id, t.ticket_no AS ticketNo, t.subject, t.category, t.priority, t.status,
//               t.tenant_id AS tenantId, ten.name AS tenantName, t.location_id AS locationId,
//               loc.name AS locationName, t.created_by_name AS createdByName,
//               t.created_by_role AS createdByRole, t.assigned_to AS assignedTo,
//               t.assigned_to_name AS assignedToName, t.last_message_at AS lastMessageAt,
//               t.last_client_message_at AS lastClientMessageAt,
//               t.last_support_message_at AS lastSupportMessageAt, t.created_at AS createdAt,
//               ${OVERDUE_SQL} AS overdue
//          ${from} ORDER BY ${order} LIMIT :limit OFFSET :offset`,
//       { replacements: rep, type: QueryTypes.SELECT },
//     );
//     const total = await sequelize.query<{ n: number }>(
//       `SELECT COUNT(*) AS n ${from}`,
//       { replacements: rep, type: QueryTypes.SELECT },
//     );
//     return {
//       items: items.map((r) => ({
//         ...r,
//         code: ticketCode(r.ticketNo),
//         overdue: !!Number(r.overdue),
//       })),
//       total: Number(total[0]?.n) || 0,
//       page,
//       limit,
//     };
//   }

//   async getForStaff(staff: StaffActor, id: string) {
//     const t = await SupportTicket.findByPk(id);
//     if (!t) throw new NotFoundError("Ticket not found");
//     const [tenant, locationName, live] = await Promise.all([
//       supportDirectory.getTenantInfo(t.tenantId),
//       supportDirectory.getLocationName(t.locationId),
//       sequelize.query(
//         `SELECT id, status, mode FROM live_access_sessions
//           WHERE ticket_id = :id AND status IN ('requested','approved','active')
//           ORDER BY requested_at DESC LIMIT 1`,
//         { replacements: { id }, type: QueryTypes.SELECT },
//       ),
//     ]);
//     const [base] = await this.serializeTickets([t]);
//     return {
//       ...base,
//       context: t.context,
//       assignedTo: t.assignedTo,
//       firstResponseAt: t.firstResponseAt,
//       lastClientMessageAt: t.lastClientMessageAt,
//       closedAt: t.closedAt,
//       tenant: tenant && {
//         id: tenant.id,
//         name: tenant.name,
//         plan: tenant.plan,
//         status: tenant.status,
//         supportEmail: tenant.supportEmail,
//       },
//       locationName,
//       openLiveSession: (live as any[])[0] || null,
//       messages: await this.loadMessages(t.id, true, STAFF_FILE_BASE),
//     };
//   }

//   async replyAsStaff(
//     staff: StaffActor,
//     id: string,
//     input: any,
//     files: Express.Multer.File[],
//   ) {
//     const t = await SupportTicket.findByPk(id);
//     if (!t) throw new NotFoundError("Ticket not found");
//     const body = clip(input.body, 5000);
//     const internal =
//       input.internal === true ||
//       input.internal === "true" ||
//       input.internal === "1";
//     if (!body && !files.length)
//       throw new BadRequestError("Write a message or attach a file.");
//     if (internal && files.length)
//       throw new BadRequestError("Internal notes can't have attachments.");
//     // A closed ticket is finished: no more messages to the client until it is reopened.
//     // (Internal notes are still fine - the team may want to write down a learning.)
//     if (!internal && t.status === "closed") {
//       throw new BadRequestError(
//         "This ticket is closed. Reopen it first to reply to the client.",
//       );
//     }
//     const name = await supportDirectory.getUserName(staff.id);
//     const now = new Date();

//     const message = await SupportTicketMessage.create({
//       ticketId: t.id,
//       tenantId: t.tenantId,
//       authorType: "support",
//       authorId: staff.id,
//       authorName: name,
//       body: body || "(attachment)",
//       isInternal: internal,
//     });
//     try {
//       await supportFileService.saveAll(files, {
//         tenantId: t.tenantId,
//         ticketId: t.id,
//         messageId: message.id,
//         direction: "support_to_client",
//         actor: { id: staff.id, name },
//       });
//     } catch (err) {
//       await message.destroy();
//       throw err;
//     }

//     if (internal) {
//       const mentions: string[] = Array.isArray(input.mentionUserIds)
//         ? input.mentionUserIds.slice(0, 10)
//         : [];
//       if (mentions.length) {
//         const valid = new Set(
//           (await supportDirectory.getSupportStaff()).map((s) => s.id),
//         );
//         await notificationService.notify({
//           userIds: mentions.filter((m) => valid.has(m) && m !== staff.id),
//           tenantId: null,
//           eventKey: "ticket.mentioned",
//           title: `${name} mentioned you on ${ticketCode(t.ticketNo)}`,
//           body: body.slice(0, 200),
//           link: `/platform/support/${t.id}`,
//           entityType: "ticket",
//           entityId: t.id,
//         });
//       }
//       return this.getForStaff(staff, t.id);
//     }

//     const wanted: TicketStatus | undefined = TICKET_STATUSES.includes(
//       input.setStatus,
//     )
//       ? input.setStatus
//       : undefined;
//     const nextStatus: TicketStatus =
//       wanted ??
//       (t.status === "open" || t.status === "in_progress"
//         ? "waiting_on_client"
//         : t.status);
//     const patch: any = {
//       lastMessageAt: now,
//       lastSupportMessageAt: now,
//       firstResponseAt: t.firstResponseAt ?? now,
//       status: nextStatus,
//     };
//     if (!t.assignedTo) {
//       patch.assignedTo = staff.id;
//       patch.assignedToName = name;
//     }
//     if (nextStatus === "resolved") patch.resolvedAt = now;
//     if (nextStatus === "closed") patch.closedAt = now;
//     await t.update(patch);

//     await notificationService.notify({
//       userIds: await this.clientAudience(t),
//       tenantId: t.tenantId,
//       eventKey:
//         nextStatus === "resolved"
//           ? "ticket.resolved"
//           : "ticket.support_replied",
//       title:
//         nextStatus === "resolved"
//           ? `${ticketCode(t.ticketNo)} was resolved`
//           : `Support replied: ${t.subject}`,
//       body: body.slice(0, 200),
//       link: `/app/support/${t.id}`,
//       entityType: "ticket",
//       entityId: t.id,
//       email: await this.clientEmail(t),
//     });
//     return this.getForStaff(staff, t.id);
//   }

//   async assign(staff: StaffActor, id: string, assigneeId: string | null) {
//     const t = await SupportTicket.findByPk(id);
//     if (!t) throw new NotFoundError("Ticket not found");
//     const actor = await supportDirectory.getUserName(staff.id);
//     if (!assigneeId) {
//       await t.update({ assignedTo: null, assignedToName: null });
//       await this.systemMessage(t, `${actor} unassigned this ticket.`, true);
//       return this.getForStaff(staff, id);
//     }
//     const team = await supportDirectory.getSupportStaff();
//     const person = team.find((s) => s.id === assigneeId);
//     if (!person)
//       throw new BadRequestError("That person is not on the support team.");
//     await t.update({
//       assignedTo: person.id,
//       assignedToName: person.name,
//       status: t.status === "open" ? "in_progress" : t.status,
//     });
//     await this.systemMessage(
//       t,
//       `${actor} assigned this ticket to ${person.name}.`,
//       true,
//     );
//     if (person.id !== staff.id) {
//       await notificationService.notify({
//         userIds: [person.id],
//         tenantId: null,
//         eventKey: "ticket.assigned_to_me",
//         title: `${ticketCode(t.ticketNo)} was assigned to you`,
//         body: t.subject,
//         link: `/platform/support/${t.id}`,
//         entityType: "ticket",
//         entityId: t.id,
//       });
//     }
//     await notificationService.notify({
//       userIds: await this.clientAudience(t),
//       tenantId: t.tenantId,
//       eventKey: "ticket.assigned_to_support",
//       title: `${person.name} from support picked up ${ticketCode(t.ticketNo)}`,
//       body: t.subject,
//       link: `/app/support/${t.id}`,
//       entityType: "ticket",
//       entityId: t.id,
//     });
//     return this.getForStaff(staff, id);
//   }

//   async updateMeta(staff: StaffActor, id: string, input: any) {
//     const t = await SupportTicket.findByPk(id);
//     if (!t) throw new NotFoundError("Ticket not found");
//     const actor = await supportDirectory.getUserName(staff.id);
//     const patch: any = {};
//     const notes: string[] = [];
//     if (input.priority !== undefined) {
//       if (!TICKET_PRIORITIES.includes(input.priority))
//         throw new BadRequestError("Invalid priority.");
//       if (input.priority !== t.priority) {
//         patch.priority = input.priority;
//         notes.push(`priority to ${input.priority}`);
//       }
//     }
//     if (input.category !== undefined) {
//       if (!TICKET_CATEGORIES.includes(input.category))
//         throw new BadRequestError("Invalid category.");
//       if (input.category !== t.category) {
//         patch.category = input.category;
//         notes.push(`category to ${input.category}`);
//       }
//     }
//     let statusChanged: TicketStatus | null = null;
//     if (input.status !== undefined) {
//       if (!TICKET_STATUSES.includes(input.status))
//         throw new BadRequestError("Invalid status.");
//       if (input.status !== t.status) {
//         patch.status = input.status;
//         statusChanged = input.status;
//         notes.push(`status to ${String(input.status).replace(/_/g, " ")}`);
//         patch.resolvedAt =
//           input.status === "resolved"
//             ? new Date()
//             : input.status === "closed"
//               ? (t.resolvedAt ?? new Date())
//               : null;
//         patch.closedAt = input.status === "closed" ? new Date() : null;
//       }
//     }
//     if (!notes.length) return this.getForStaff(staff, id);
//     await t.update(patch);
//     await this.systemMessage(
//       t,
//       `${actor} changed ${notes.join(", ")}.`,
//       !statusChanged,
//     );
//     if (statusChanged) {
//       await notificationService.notify({
//         userIds: await this.clientAudience(t),
//         tenantId: t.tenantId,
//         eventKey:
//           statusChanged === "resolved"
//             ? "ticket.resolved"
//             : "ticket.status_changed",
//         title:
//           statusChanged === "resolved"
//             ? `${ticketCode(t.ticketNo)} was resolved`
//             : `${ticketCode(t.ticketNo)} is now ${statusChanged.replace(/_/g, " ")}`,
//         body: t.subject,
//         link: `/app/support/${t.id}`,
//         entityType: "ticket",
//         entityId: t.id,
//         email: statusChanged === "resolved" ? await this.clientEmail(t) : null,
//       });
//     }
//     return this.getForStaff(staff, id);
//   }

//   async revokeFile(staff: StaffActor, fileId: string) {
//     const f = await SupportFile.findByPk(fileId);
//     if (!f) throw new NotFoundError("File not found");
//     await f.update({ revokedAt: new Date() });
//     await supportStorage.remove(f.storageKey);
//     return { id: f.id, revoked: true };
//   }

//   async team() {
//     return supportDirectory.getSupportStaff();
//   }

//   /* ================================================================ */
//   /* SCHEDULED MAINTENANCE (called every 10 minutes by the scheduler)  */
//   /* ================================================================ */

//   async runMaintenance() {
//     let overdue = 0,
//       reminders = 0,
//       autoClosed = 0;

//     // 1. overdue tickets -> alert the assignee (or the team), once a day per ticket
//     const over = await sequelize.query<any>(
//       `SELECT t.id, t.ticket_no AS ticketNo, t.subject, t.assigned_to AS assignedTo
//          FROM support_tickets t WHERE ${OVERDUE_SQL}
//           AND NOT EXISTS (SELECT 1 FROM notifications n WHERE n.entity_id = t.id
//                            AND n.event_key = 'ticket.overdue'
//                            AND n.created_at > NOW() - INTERVAL 24 HOUR)
//         LIMIT 100`,
//       { type: QueryTypes.SELECT },
//     );
//     for (const t of over) {
//       const to = t.assignedTo
//         ? [t.assignedTo]
//         : await notificationService.supportStaffIds();
//       await notificationService.notify({
//         userIds: to,
//         tenantId: null,
//         eventKey: "ticket.overdue",
//         title: `${ticketCode(t.ticketNo)} needs a reply`,
//         body: t.subject,
//         link: `/platform/support/${t.id}`,
//         entityType: "ticket",
//         entityId: t.id,
//       });
//       overdue++;
//     }

//     // 2. waiting on the client for 48h -> gentle reminder to them, once
//     const waiting = await sequelize.query<any>(
//       `SELECT t.id FROM support_tickets t
//         WHERE t.status = 'waiting_on_client'
//           AND t.last_support_message_at < NOW() - INTERVAL 48 HOUR
//           AND NOT EXISTS (SELECT 1 FROM notifications n WHERE n.entity_id = t.id
//                            AND n.event_key = 'ticket.waiting_reminder')
//         LIMIT 100`,
//       { type: QueryTypes.SELECT },
//     );
//     for (const w of waiting) {
//       const t = await SupportTicket.findByPk(w.id);
//       if (!t) continue;
//       await notificationService.notify({
//         userIds: await this.clientAudience(t),
//         tenantId: t.tenantId,
//         eventKey: "ticket.waiting_reminder",
//         title: `Support is waiting for your reply on ${ticketCode(t.ticketNo)}`,
//         body: t.subject,
//         link: `/app/support/${t.id}`,
//         entityType: "ticket",
//         entityId: t.id,
//       });
//       reminders++;
//     }

//     // 3. resolved for 7 days with no reply -> close
//     const [, meta] = (await sequelize.query(
//       `UPDATE support_tickets SET status = 'closed', closed_at = NOW()
//         WHERE status = 'resolved' AND resolved_at < NOW() - INTERVAL 7 DAY`,
//     )) as any;
//     autoClosed = Number(meta?.affectedRows ?? meta ?? 0) || 0;

//     return { overdue, reminders, autoClosed };
//   }
// }

// export default new SupportService();

// import { Op, QueryTypes, Transaction } from "sequelize";
// import sequelize from "../db/models/sequelize";
// import SupportTicket from "../db/models/supportTicket";
// import SupportTicketMessage from "../db/models/supportTicketMessage";
// import SupportFile from "../db/models/supportFile";
// import permissionsService from "./permissions.service";
// import notificationService from "./notification.service";
// import supportDirectory from "./supportDirectory.service";
// import supportFileService from "./supportFile.service";
// import supportStorage from "./supportStorage.service";
// import {
//   ACTIVE_TICKET_STATUSES,
//   OVERDUE_HOURS,
//   TICKET_CATEGORIES,
//   TICKET_PRIORITIES,
//   TICKET_STATUSES,
//   TicketCategory,
//   TicketPriority,
//   TicketStatus,
// } from "../constants/support.constants";
// import {
//   BadRequestError,
//   ForbiddenError,
//   NotFoundError,
// } from "../utils/errors/app.error";

// /* ------------------------------------------------------------------ */
// /* shapes                                                              */
// /* ------------------------------------------------------------------ */

// export interface ClientActor {
//   id: string;
//   tenantId: string;
//   role: string;
//   locationIds: string[];
// }
// export interface StaffActor {
//   id: string;
//   role: string;
// }

// const CLIENT_FILE_BASE = "/support";
// const STAFF_FILE_BASE = "/platform-support";

// export const CANNED_REPLIES = [
//   {
//     id: "ack",
//     title: "We're on it",
//     body: "Thanks for reaching out - we've received your request and are looking into it now. We'll update you here shortly.",
//   },
//   {
//     id: "more-info",
//     title: "Need more details",
//     body: "To help us fix this quickly, could you please share a screenshot of the screen and tell us roughly when it started happening?",
//   },
//   {
//     id: "restart",
//     title: "Please restart the app",
//     body: "Could you please close the GameOn app completely, open it again and let us know if the problem is still there?",
//   },
//   {
//     id: "update",
//     title: "Update the app",
//     body: "Please update to the latest version of the GameOn app (Settings → About) and check again. If it still happens, reply here and we'll take a closer look.",
//   },
//   {
//     id: "live",
//     title: "Ask for live help",
//     body: "If you're comfortable with it, we can take a look at your screen together. We'll send a live-access request - you stay in control and can end it at any moment.",
//   },
//   {
//     id: "resolved",
//     title: "Marking as resolved",
//     body: "We've fixed this on our side. Please check and reply here if anything still looks wrong - otherwise we'll close this ticket in a few days.",
//   },
// ];

// const OVERDUE_SQL = `(
//   t.status IN ('open','in_progress')
//   AND (t.last_support_message_at IS NULL OR t.last_support_message_at < t.last_client_message_at)
//   AND TIMESTAMPDIFF(HOUR, COALESCE(t.last_client_message_at, t.created_at), NOW()) >=
//       CASE t.priority WHEN 'urgent' THEN ${OVERDUE_HOURS.urgent} WHEN 'high' THEN ${OVERDUE_HOURS.high}
//                       WHEN 'normal' THEN ${OVERDUE_HOURS.normal} ELSE ${OVERDUE_HOURS.low} END
// )`;

// const ticketCode = (no: number) => `TKT-${String(no).padStart(4, "0")}`;
// const clip = (s: unknown, n: number) =>
//   typeof s === "string" ? s.trim().slice(0, n) : "";

// function pageOpts(q: { page?: any; limit?: any }) {
//   const limit = Math.min(Math.max(Number(q.limit) || 20, 1), 50);
//   const page = Math.max(Number(q.page) || 1, 1);
//   return { limit, page, offset: (page - 1) * limit };
// }

// /** Only these, only short - the browser/app tells us where the problem is. */
// function cleanContext(raw: any, role: string) {
//   const c = raw && typeof raw === "object" ? raw : {};
//   return {
//     appVersion: clip(c.appVersion, 40) || null,
//     platform: c.platform === "desktop" ? "desktop" : "web",
//     os: clip(c.os, 80) || null,
//     browser: clip(c.browser, 160) || null,
//     page: clip(c.page, 160) || null,
//     screen: clip(c.screen, 20) || null,
//     timezone: clip(c.timezone, 60) || null,
//     role,
//   };
// }

// class SupportService {
//   /* ================================================================ */
//   /* CLIENT SIDE                                                       */
//   /* ================================================================ */

//   private async canCreate(a: ClientActor) {
//     return permissionsService.can(a.tenantId, a.role, "support.create", a.id);
//   }
//   private async canViewAll(a: ClientActor) {
//     return permissionsService.can(a.tenantId, a.role, "support.view_all", a.id);
//   }

//   /** The tickets this person may see (own, or their branches', or all for an owner). */
//   private async visibilityWhere(a: ClientActor) {
//     if (a.role === "tenant_super_admin") return { tenantId: a.tenantId };
//     const create = await this.canCreate(a);
//     const viewAll = await this.canViewAll(a);
//     if (!create && !viewAll) {
//       throw new ForbiddenError("You don't have access to Help & Support.");
//     }
//     if (viewAll) {
//       const or: any[] = [{ createdBy: a.id }];
//       if (a.locationIds.length)
//         or.push({ locationId: { [Op.in]: a.locationIds } });
//       return { tenantId: a.tenantId, [Op.or]: or };
//     }
//     return { tenantId: a.tenantId, createdBy: a.id };
//   }

//   private async loadVisibleTicket(a: ClientActor, id: string) {
//     const where = await this.visibilityWhere(a);
//     const t = await SupportTicket.findOne({ where: { ...where, id } as any });
//     if (!t) throw new NotFoundError("Ticket not found");
//     return t;
//   }

//   private async serializeTickets(rows: SupportTicket[]) {
//     const locIds = Array.from(
//       new Set(rows.map((r) => r.locationId).filter(Boolean)),
//     ) as string[];
//     const names: Record<string, string> = {};
//     if (locIds.length) {
//       const locs = await sequelize.query<{ id: string; name: string }>(
//         `SELECT id, name FROM locations WHERE id IN (:ids)`,
//         { replacements: { ids: locIds }, type: QueryTypes.SELECT },
//       );
//       for (const l of locs) names[l.id] = l.name;
//     }
//     return rows.map((r) => ({
//       id: r.id,
//       ticketNo: r.ticketNo,
//       code: ticketCode(r.ticketNo),
//       subject: r.subject,
//       category: r.category,
//       priority: r.priority,
//       status: r.status,
//       locationId: r.locationId,
//       locationName: r.locationId ? names[r.locationId] || null : null,
//       createdBy: r.createdBy,
//       createdByName: r.createdByName,
//       assignedToName: r.assignedToName,
//       lastMessageAt: r.lastMessageAt,
//       lastSupportMessageAt: r.lastSupportMessageAt,
//       resolvedAt: r.resolvedAt,
//       createdAt: r.createdAt,
//     }));
//   }

//   async createTicket(a: ClientActor, input: any, files: Express.Multer.File[]) {
//     if (!(await this.canCreate(a))) {
//       throw new ForbiddenError(
//         "You don't have permission to raise support tickets.",
//       );
//     }
//     const subject = clip(input.subject, 160);
//     const body = clip(input.description ?? input.body, 5000);
//     if (subject.length < 4)
//       throw new BadRequestError(
//         "Please write a short subject (at least 4 characters).",
//       );
//     if (body.length < 10)
//       throw new BadRequestError(
//         "Please describe the problem (at least 10 characters).",
//       );
//     const category: TicketCategory = TICKET_CATEGORIES.includes(input.category)
//       ? input.category
//       : "other";
//     const priority: TicketPriority = TICKET_PRIORITIES.includes(input.priority)
//       ? input.priority
//       : "normal";

//     let locationId: string | null = clip(input.locationId, 36) || null;
//     if (a.role === "tenant_super_admin") {
//       if (locationId) {
//         const ok = await sequelize.query(
//           `SELECT id FROM locations WHERE id = :id AND tenant_id = :t LIMIT 1`,
//           {
//             replacements: { id: locationId, t: a.tenantId },
//             type: QueryTypes.SELECT,
//           },
//         );
//         if (!ok.length)
//           throw new BadRequestError(
//             "That branch does not belong to your account.",
//           );
//       }
//     } else {
//       if (locationId && !a.locationIds.includes(locationId)) {
//         throw new ForbiddenError(
//           "You can only raise tickets for your own branch.",
//         );
//       }
//       if (!locationId) locationId = a.locationIds[0] ?? null;
//     }

//     const name = await supportDirectory.getUserName(a.id);
//     const now = new Date();

//     const { ticket, message } = await sequelize.transaction(
//       async (tx: Transaction) => {
//         const ticket = await SupportTicket.create(
//           {
//             tenantId: a.tenantId,
//             locationId,
//             createdBy: a.id,
//             createdByName: name,
//             createdByRole: a.role,
//             subject,
//             category,
//             priority,
//             status: "open",
//             context: cleanContext(input.context, a.role),
//             lastMessageAt: now,
//             lastClientMessageAt: now,
//           },
//           { transaction: tx },
//         );
//         const message = await SupportTicketMessage.create(
//           {
//             ticketId: ticket.id,
//             tenantId: a.tenantId,
//             authorType: "client",
//             authorId: a.id,
//             authorName: name,
//             body,
//           },
//           { transaction: tx },
//         );
//         return { ticket, message };
//       },
//     );

//     try {
//       await supportFileService.saveAll(files, {
//         tenantId: a.tenantId,
//         ticketId: ticket.id,
//         messageId: message.id,
//         direction: "client_to_support",
//         actor: { id: a.id, name },
//       });
//     } catch (err) {
//       // Nothing half-made: remove the ticket if the attachments were rejected.
//       await SupportTicketMessage.destroy({ where: { ticketId: ticket.id } });
//       await ticket.destroy();
//       throw err;
//     }

//     const tenant = await supportDirectory.getTenantInfo(a.tenantId);
//     const staff = await notificationService.supportStaffIds();
//     await notificationService.notify({
//       userIds: staff,
//       tenantId: null,
//       eventKey: "ticket.created",
//       title: `New ticket ${ticketCode(ticket.ticketNo)}: ${subject}`,
//       body: `${tenant?.name ?? "A client"} - ${name} (${priority} priority)`,
//       link: `/platform/support/${ticket.id}`,
//       entityType: "ticket",
//       entityId: ticket.id,
//       email: process.env.SUPPORT_NOTIFY_EMAILS
//         ? {
//             to: process.env.SUPPORT_NOTIFY_EMAILS.split(",").map((s) =>
//               s.trim(),
//             ),
//           }
//         : null,
//     });

//     return this.getTicketForClient(a, ticket.id);
//   }

//   /** What the "New ticket" form needs: allowed actions, branches, limits. */
//   async clientMeta(a: ClientActor) {
//     const canCreate =
//       a.role === "tenant_super_admin" || (await this.canCreate(a));
//     const canViewAll =
//       a.role === "tenant_super_admin" || (await this.canViewAll(a));
//     const canApproveLive =
//       a.role === "tenant_super_admin" ||
//       (await permissionsService.can(
//         a.tenantId,
//         a.role,
//         "liveaccess.approve",
//         a.id,
//       ));
//     const rows =
//       a.role === "tenant_super_admin"
//         ? await sequelize.query<{ id: string; name: string }>(
//             `SELECT id, name FROM locations WHERE tenant_id = :t AND status = 'active' ORDER BY name`,
//             { replacements: { t: a.tenantId }, type: QueryTypes.SELECT },
//           )
//         : a.locationIds.length
//           ? await sequelize.query<{ id: string; name: string }>(
//               `SELECT id, name FROM locations WHERE tenant_id = :t AND id IN (:ids) ORDER BY name`,
//               {
//                 replacements: { t: a.tenantId, ids: a.locationIds },
//                 type: QueryTypes.SELECT,
//               },
//             )
//           : [];
//     return {
//       canCreate,
//       canViewAll,
//       canApproveLive,
//       locations: rows,
//       categories: TICKET_CATEGORIES,
//       priorities: TICKET_PRIORITIES,
//       limits: {
//         maxFiles: 5,
//         maxFileMb: 10,
//         types: ["JPG", "PNG", "WEBP", "GIF", "PDF"],
//       },
//     };
//   }

//   async listForClient(a: ClientActor, q: any) {
//     const base = await this.visibilityWhere(a);
//     const where: any = { ...base };
//     if (q.status && TICKET_STATUSES.includes(q.status)) where.status = q.status;
//     else if (q.status === "active")
//       where.status = { [Op.in]: ACTIVE_TICKET_STATUSES };
//     if (q.mine === "1" || q.mine === "true") {
//       delete where[Op.or];
//       where.createdBy = a.id;
//     }
//     const { limit, page, offset } = pageOpts(q);
//     const { rows, count } = await SupportTicket.findAndCountAll({
//       where,
//       order: [["lastMessageAt", "DESC"]],
//       limit,
//       offset,
//     });

//     const counts = (await SupportTicket.findAll({
//       where: base as any,
//       attributes: ["status", [sequelize.fn("COUNT", sequelize.col("id")), "n"]],
//       group: ["status"],
//       raw: true,
//     })) as unknown as { status: TicketStatus; n: string }[];
//     const summary: Record<string, number> = {
//       open: 0,
//       in_progress: 0,
//       waiting_on_client: 0,
//       resolved: 0,
//       closed: 0,
//     };
//     for (const c of counts) summary[c.status] = Number(c.n);

//     return {
//       items: await this.serializeTickets(rows),
//       total: count,
//       page,
//       limit,
//       summary,
//       canCreate: await this.canCreate(a),
//     };
//   }

//   private async loadMessages(
//     ticketId: string,
//     includeInternal: boolean,
//     fileBase: string,
//   ) {
//     const msgs = await SupportTicketMessage.findAll({
//       where: { ticketId, ...(includeInternal ? {} : { isInternal: false }) },
//       order: [["createdAt", "ASC"]],
//     });
//     const files = await SupportFile.findAll({ where: { ticketId } });
//     const byMsg = new Map<string, any[]>();
//     for (const f of files) {
//       const list = byMsg.get(f.messageId || "") ?? [];
//       list.push(supportFileService.serialize(f, fileBase));
//       byMsg.set(f.messageId || "", list);
//     }
//     return msgs.map((m) => ({
//       id: m.id,
//       authorType: m.authorType,
//       authorName: m.authorName,
//       body: m.body,
//       isInternal: m.isInternal,
//       createdAt: m.createdAt,
//       files: byMsg.get(m.id) ?? [],
//     }));
//   }

//   async getTicketForClient(a: ClientActor, id: string) {
//     const t = await this.loadVisibleTicket(a, id);
//     const [ticket] = await this.serializeTickets([t]);
//     const liveRows = await sequelize.query<any>(
//       `SELECT id, status, mode, reason, requested_by_name AS requestedByName,
//               request_expires_at AS requestExpiresAt, approved_until AS approvedUntil,
//               duration_minutes AS durationMinutes, ends_at AS endsAt
//          FROM live_access_sessions
//         WHERE ticket_id = :id AND tenant_id = :t
//           AND ((status = 'requested' AND request_expires_at > NOW())
//             OR (status = 'approved' AND approved_until > NOW())
//             OR (status = 'active' AND ends_at > NOW()))
//         ORDER BY requested_at DESC LIMIT 1`,
//       { replacements: { id: t.id, t: a.tenantId }, type: QueryTypes.SELECT },
//     );
//     const canApproveLive =
//       a.role === "tenant_super_admin" ||
//       (await permissionsService.can(
//         a.tenantId,
//         a.role,
//         "liveaccess.approve",
//         a.id,
//       ));
//     const canReply =
//       t.status !== "closed" &&
//       (t.createdBy === a.id ||
//         a.role === "tenant_super_admin" ||
//         (await this.canViewAll(a)));
//     return {
//       ...ticket,
//       context: t.context,
//       canReply,
//       liveSession: liveRows[0]
//         ? { ...liveRows[0], canApprove: canApproveLive }
//         : null,
//       canClose: t.status !== "closed" && canReply,
//       canReopen: t.status === "resolved" || t.status === "closed",
//       messages: await this.loadMessages(t.id, false, CLIENT_FILE_BASE),
//     };
//   }

//   async replyAsClient(
//     a: ClientActor,
//     id: string,
//     input: any,
//     files: Express.Multer.File[],
//   ) {
//     const t = await this.loadVisibleTicket(a, id);
//     const body = clip(input.body, 5000);
//     if (!body && !files.length)
//       throw new BadRequestError("Write a message or attach a file.");
//     if (t.status === "closed") {
//       throw new BadRequestError(
//         "This ticket is closed. Please reopen it or raise a new ticket.",
//       );
//     }
//     if (
//       !(
//         t.createdBy === a.id ||
//         a.role === "tenant_super_admin" ||
//         (await this.canViewAll(a))
//       )
//     ) {
//       throw new ForbiddenError("You can't reply to this ticket.");
//     }
//     const name = await supportDirectory.getUserName(a.id);
//     const now = new Date();
//     const message = await SupportTicketMessage.create({
//       ticketId: t.id,
//       tenantId: t.tenantId,
//       authorType: "client",
//       authorId: a.id,
//       authorName: name,
//       body: body || "(attachment)",
//     });
//     try {
//       await supportFileService.saveAll(files, {
//         tenantId: t.tenantId,
//         ticketId: t.id,
//         messageId: message.id,
//         direction: "client_to_support",
//         actor: { id: a.id, name },
//       });
//     } catch (err) {
//       await message.destroy();
//       throw err;
//     }
//     const reopened = t.status === "resolved";
//     await t.update({
//       status:
//         reopened || t.status === "waiting_on_client"
//           ? t.assignedTo
//             ? "in_progress"
//             : "open"
//           : t.status,
//       lastMessageAt: now,
//       lastClientMessageAt: now,
//       resolvedAt: reopened ? null : t.resolvedAt,
//     });
//     await this.notifyStaffOfClientReply(t, name, reopened, body);
//     return this.getTicketForClient(a, t.id);
//   }

//   private async notifyStaffOfClientReply(
//     t: SupportTicket,
//     name: string,
//     reopened: boolean,
//     body: string,
//   ) {
//     const recipients = t.assignedTo
//       ? [t.assignedTo]
//       : await notificationService.supportStaffIds();
//     await notificationService.notify({
//       userIds: recipients,
//       tenantId: null,
//       eventKey: reopened ? "ticket.reopened" : "ticket.client_replied",
//       title: `${reopened ? "Reopened" : "Reply"} on ${ticketCode(t.ticketNo)}: ${t.subject}`,
//       body: `${name}: ${body.slice(0, 160)}`,
//       link: `/platform/support/${t.id}`,
//       entityType: "ticket",
//       entityId: t.id,
//     });
//   }

//   async closeAsClient(a: ClientActor, id: string) {
//     const t = await this.loadVisibleTicket(a, id);
//     if (t.status === "closed") return this.getTicketForClient(a, id);
//     if (
//       !(
//         t.createdBy === a.id ||
//         a.role === "tenant_super_admin" ||
//         (await this.canViewAll(a))
//       )
//     ) {
//       throw new ForbiddenError("You can't close this ticket.");
//     }
//     const name = await supportDirectory.getUserName(a.id);
//     await t.update({
//       status: "closed",
//       closedAt: new Date(),
//       resolvedAt: t.resolvedAt ?? new Date(),
//     });
//     await this.systemMessage(
//       t,
//       `${name} marked this ticket as solved and closed it.`,
//     );
//     return this.getTicketForClient(a, id);
//   }

//   async reopenAsClient(a: ClientActor, id: string) {
//     const t = await this.loadVisibleTicket(a, id);
//     if (t.status !== "resolved" && t.status !== "closed") {
//       throw new BadRequestError("This ticket is already open.");
//     }
//     const name = await supportDirectory.getUserName(a.id);
//     await t.update({
//       status: t.assignedTo ? "in_progress" : "open",
//       resolvedAt: null,
//       closedAt: null,
//       lastMessageAt: new Date(),
//       lastClientMessageAt: new Date(),
//     });
//     await this.systemMessage(t, `${name} reopened this ticket.`);
//     await this.notifyStaffOfClientReply(
//       t,
//       name,
//       true,
//       "Ticket reopened by the client.",
//     );
//     return this.getTicketForClient(a, id);
//   }

//   private async systemMessage(
//     t: SupportTicket,
//     body: string,
//     internal = false,
//   ) {
//     await SupportTicketMessage.create({
//       ticketId: t.id,
//       tenantId: t.tenantId,
//       authorType: "system",
//       authorId: null,
//       authorName: "System",
//       body,
//       isInternal: internal,
//     });
//   }

//   /** People on the client side who should hear about this ticket. */
//   private async clientAudience(t: SupportTicket): Promise<string[]> {
//     const ids = new Set<string>([t.createdBy]);
//     for (const id of await supportDirectory.getBranchTicketViewerIds(
//       t.tenantId,
//       t.locationId,
//     ))
//       ids.add(id);
//     return [...ids];
//   }

//   private async clientEmail(t: SupportTicket) {
//     const info = await supportDirectory.getTenantInfo(t.tenantId);
//     const to = info?.billingEmail ? [info.billingEmail] : [];
//     return to.length ? { to, ctaLabel: "Open ticket" } : null;
//   }

//   async openFileForClient(a: ClientActor, fileId: string) {
//     const f = await SupportFile.findOne({
//       where: { id: fileId, tenantId: a.tenantId },
//     });
//     if (!f || !f.ticketId) throw new NotFoundError("File not found");
//     await this.loadVisibleTicket(a, f.ticketId); // same visibility rules as the ticket
//     return this.openFile(f);
//   }

//   async openFileForStaff(fileId: string) {
//     const f = await SupportFile.findByPk(fileId);
//     if (!f) throw new NotFoundError("File not found");
//     return this.openFile(f);
//   }

//   private async openFile(f: SupportFile) {
//     if (!supportFileService.isAvailable(f)) {
//       throw new NotFoundError("This file is no longer available.");
//     }
//     if (!f.downloadedAt) await f.update({ downloadedAt: new Date() });
//     return { file: f, stream: await supportStorage.get(f.storageKey) };
//   }

//   /* ================================================================ */
//   /* PLATFORM (SUPPORT TEAM) SIDE                                      */
//   /* ================================================================ */

//   async staffCounters(staff: StaffActor) {
//     const rows = await sequelize.query<any>(
//       `SELECT
//          SUM(t.status = 'open') AS open,
//          SUM(t.status = 'in_progress') AS inProgress,
//          SUM(t.status = 'waiting_on_client') AS waiting,
//          SUM(t.status IN ('open','in_progress','waiting_on_client') AND t.assigned_to IS NULL) AS unassigned,
//          SUM(t.status IN ('open','in_progress','waiting_on_client') AND t.assigned_to = :me) AS mine,
//          SUM(${OVERDUE_SQL}) AS overdue,
//          SUM(t.status = 'resolved') AS resolved
//        FROM support_tickets t`,
//       { replacements: { me: staff.id }, type: QueryTypes.SELECT },
//     );
//     const r = rows[0] || {};
//     const n = (v: any) => Number(v) || 0;
//     return {
//       open: n(r.open),
//       inProgress: n(r.inProgress),
//       waiting: n(r.waiting),
//       unassigned: n(r.unassigned),
//       mine: n(r.mine),
//       overdue: n(r.overdue),
//       resolved: n(r.resolved),
//     };
//   }

//   async listForStaff(staff: StaffActor, q: any) {
//     const where: string[] = ["1=1"];
//     const rep: any = { me: staff.id };
//     if (q.status === "active")
//       where.push("t.status IN ('open','in_progress','waiting_on_client')");
//     else if (TICKET_STATUSES.includes(q.status)) {
//       where.push("t.status = :status");
//       rep.status = q.status;
//     }
//     if (TICKET_PRIORITIES.includes(q.priority)) {
//       where.push("t.priority = :priority");
//       rep.priority = q.priority;
//     }
//     if (TICKET_CATEGORIES.includes(q.category)) {
//       where.push("t.category = :category");
//       rep.category = q.category;
//     }
//     if (q.tenantId) {
//       where.push("t.tenant_id = :tenantId");
//       rep.tenantId = String(q.tenantId);
//     }
//     if (q.assigned === "me") where.push("t.assigned_to = :me");
//     else if (q.assigned === "unassigned") where.push("t.assigned_to IS NULL");
//     else if (q.assigned && q.assigned !== "any") {
//       where.push("t.assigned_to = :assignee");
//       rep.assignee = String(q.assigned);
//     }
//     if (q.overdue === "1" || q.overdue === "true") where.push(OVERDUE_SQL);
//     const search = clip(q.q, 80);
//     if (search) {
//       where.push(
//         "(t.subject LIKE :like OR ten.name LIKE :like OR t.created_by_name LIKE :like OR t.ticket_no = :num)",
//       );
//       rep.like = `%${search.replace(/[%_]/g, "")}%`;
//       rep.num = Number(search.replace(/\D/g, "")) || -1;
//     }
//     const { limit, page, offset } = pageOpts(q);
//     rep.limit = limit;
//     rep.offset = offset;
//     const order =
//       q.sort === "recent"
//         ? "t.last_message_at DESC"
//         : "FIELD(t.status,'open','in_progress','waiting_on_client','resolved','closed'), FIELD(t.priority,'urgent','high','normal','low'), t.last_message_at DESC";

//     const from = `FROM support_tickets t
//        JOIN tenants ten ON ten.id = t.tenant_id
//        LEFT JOIN locations loc ON loc.id = t.location_id
//       WHERE ${where.join(" AND ")}`;
//     const items = await sequelize.query<any>(
//       `SELECT t.id, t.ticket_no AS ticketNo, t.subject, t.category, t.priority, t.status,
//               t.tenant_id AS tenantId, ten.name AS tenantName, t.location_id AS locationId,
//               loc.name AS locationName, t.created_by_name AS createdByName,
//               t.created_by_role AS createdByRole, t.assigned_to AS assignedTo,
//               t.assigned_to_name AS assignedToName, t.last_message_at AS lastMessageAt,
//               t.last_client_message_at AS lastClientMessageAt,
//               t.last_support_message_at AS lastSupportMessageAt, t.created_at AS createdAt,
//               ${OVERDUE_SQL} AS overdue
//          ${from} ORDER BY ${order} LIMIT :limit OFFSET :offset`,
//       { replacements: rep, type: QueryTypes.SELECT },
//     );
//     const total = await sequelize.query<{ n: number }>(
//       `SELECT COUNT(*) AS n ${from}`,
//       { replacements: rep, type: QueryTypes.SELECT },
//     );
//     return {
//       items: items.map((r) => ({
//         ...r,
//         code: ticketCode(r.ticketNo),
//         overdue: !!Number(r.overdue),
//       })),
//       total: Number(total[0]?.n) || 0,
//       page,
//       limit,
//     };
//   }

//   async getForStaff(staff: StaffActor, id: string) {
//     const t = await SupportTicket.findByPk(id);
//     if (!t) throw new NotFoundError("Ticket not found");
//     const [tenant, locationName, live] = await Promise.all([
//       supportDirectory.getTenantInfo(t.tenantId),
//       supportDirectory.getLocationName(t.locationId),
//       sequelize.query(
//         `SELECT id, status, mode FROM live_access_sessions
//           WHERE ticket_id = :id AND status IN ('requested','approved','active')
//           ORDER BY requested_at DESC LIMIT 1`,
//         { replacements: { id }, type: QueryTypes.SELECT },
//       ),
//     ]);
//     const [base] = await this.serializeTickets([t]);
//     return {
//       ...base,
//       context: t.context,
//       assignedTo: t.assignedTo,
//       firstResponseAt: t.firstResponseAt,
//       lastClientMessageAt: t.lastClientMessageAt,
//       closedAt: t.closedAt,
//       tenant: tenant && {
//         id: tenant.id,
//         name: tenant.name,
//         plan: tenant.plan,
//         status: tenant.status,
//         supportEmail: tenant.supportEmail,
//       },
//       locationName,
//       openLiveSession: (live as any[])[0] || null,
//       messages: await this.loadMessages(t.id, true, STAFF_FILE_BASE),
//     };
//   }

//   async replyAsStaff(
//     staff: StaffActor,
//     id: string,
//     input: any,
//     files: Express.Multer.File[],
//   ) {
//     const t = await SupportTicket.findByPk(id);
//     if (!t) throw new NotFoundError("Ticket not found");
//     const body = clip(input.body, 5000);
//     const internal =
//       input.internal === true ||
//       input.internal === "true" ||
//       input.internal === "1";
//     if (!body && !files.length)
//       throw new BadRequestError("Write a message or attach a file.");
//     if (internal && files.length)
//       throw new BadRequestError("Internal notes can't have attachments.");
//     const name = await supportDirectory.getUserName(staff.id);
//     const now = new Date();

//     const message = await SupportTicketMessage.create({
//       ticketId: t.id,
//       tenantId: t.tenantId,
//       authorType: "support",
//       authorId: staff.id,
//       authorName: name,
//       body: body || "(attachment)",
//       isInternal: internal,
//     });
//     try {
//       await supportFileService.saveAll(files, {
//         tenantId: t.tenantId,
//         ticketId: t.id,
//         messageId: message.id,
//         direction: "support_to_client",
//         actor: { id: staff.id, name },
//       });
//     } catch (err) {
//       await message.destroy();
//       throw err;
//     }

//     if (internal) {
//       const mentions: string[] = Array.isArray(input.mentionUserIds)
//         ? input.mentionUserIds.slice(0, 10)
//         : [];
//       if (mentions.length) {
//         const valid = new Set(
//           (await supportDirectory.getSupportStaff()).map((s) => s.id),
//         );
//         await notificationService.notify({
//           userIds: mentions.filter((m) => valid.has(m) && m !== staff.id),
//           tenantId: null,
//           eventKey: "ticket.mentioned",
//           title: `${name} mentioned you on ${ticketCode(t.ticketNo)}`,
//           body: body.slice(0, 200),
//           link: `/platform/support/${t.id}`,
//           entityType: "ticket",
//           entityId: t.id,
//         });
//       }
//       return this.getForStaff(staff, t.id);
//     }

//     const wanted: TicketStatus | undefined = TICKET_STATUSES.includes(
//       input.setStatus,
//     )
//       ? input.setStatus
//       : undefined;
//     const nextStatus: TicketStatus =
//       wanted ??
//       (t.status === "open" || t.status === "in_progress"
//         ? "waiting_on_client"
//         : t.status);
//     const patch: any = {
//       lastMessageAt: now,
//       lastSupportMessageAt: now,
//       firstResponseAt: t.firstResponseAt ?? now,
//       status: nextStatus,
//     };
//     if (!t.assignedTo) {
//       patch.assignedTo = staff.id;
//       patch.assignedToName = name;
//     }
//     if (nextStatus === "resolved") patch.resolvedAt = now;
//     if (nextStatus === "closed") patch.closedAt = now;
//     await t.update(patch);

//     await notificationService.notify({
//       userIds: await this.clientAudience(t),
//       tenantId: t.tenantId,
//       eventKey:
//         nextStatus === "resolved"
//           ? "ticket.resolved"
//           : "ticket.support_replied",
//       title:
//         nextStatus === "resolved"
//           ? `${ticketCode(t.ticketNo)} was resolved`
//           : `Support replied: ${t.subject}`,
//       body: body.slice(0, 200),
//       link: `/app/support/${t.id}`,
//       entityType: "ticket",
//       entityId: t.id,
//       email: await this.clientEmail(t),
//     });
//     return this.getForStaff(staff, t.id);
//   }

//   async assign(staff: StaffActor, id: string, assigneeId: string | null) {
//     const t = await SupportTicket.findByPk(id);
//     if (!t) throw new NotFoundError("Ticket not found");
//     const actor = await supportDirectory.getUserName(staff.id);
//     if (!assigneeId) {
//       await t.update({ assignedTo: null, assignedToName: null });
//       await this.systemMessage(t, `${actor} unassigned this ticket.`, true);
//       return this.getForStaff(staff, id);
//     }
//     const team = await supportDirectory.getSupportStaff();
//     const person = team.find((s) => s.id === assigneeId);
//     if (!person)
//       throw new BadRequestError("That person is not on the support team.");
//     await t.update({
//       assignedTo: person.id,
//       assignedToName: person.name,
//       status: t.status === "open" ? "in_progress" : t.status,
//     });
//     await this.systemMessage(
//       t,
//       `${actor} assigned this ticket to ${person.name}.`,
//       true,
//     );
//     if (person.id !== staff.id) {
//       await notificationService.notify({
//         userIds: [person.id],
//         tenantId: null,
//         eventKey: "ticket.assigned_to_me",
//         title: `${ticketCode(t.ticketNo)} was assigned to you`,
//         body: t.subject,
//         link: `/platform/support/${t.id}`,
//         entityType: "ticket",
//         entityId: t.id,
//       });
//     }
//     await notificationService.notify({
//       userIds: await this.clientAudience(t),
//       tenantId: t.tenantId,
//       eventKey: "ticket.assigned_to_support",
//       title: `${person.name} from support picked up ${ticketCode(t.ticketNo)}`,
//       body: t.subject,
//       link: `/app/support/${t.id}`,
//       entityType: "ticket",
//       entityId: t.id,
//     });
//     return this.getForStaff(staff, id);
//   }

//   async updateMeta(staff: StaffActor, id: string, input: any) {
//     const t = await SupportTicket.findByPk(id);
//     if (!t) throw new NotFoundError("Ticket not found");
//     const actor = await supportDirectory.getUserName(staff.id);
//     const patch: any = {};
//     const notes: string[] = [];
//     if (input.priority !== undefined) {
//       if (!TICKET_PRIORITIES.includes(input.priority))
//         throw new BadRequestError("Invalid priority.");
//       if (input.priority !== t.priority) {
//         patch.priority = input.priority;
//         notes.push(`priority to ${input.priority}`);
//       }
//     }
//     if (input.category !== undefined) {
//       if (!TICKET_CATEGORIES.includes(input.category))
//         throw new BadRequestError("Invalid category.");
//       if (input.category !== t.category) {
//         patch.category = input.category;
//         notes.push(`category to ${input.category}`);
//       }
//     }
//     let statusChanged: TicketStatus | null = null;
//     if (input.status !== undefined) {
//       if (!TICKET_STATUSES.includes(input.status))
//         throw new BadRequestError("Invalid status.");
//       if (input.status !== t.status) {
//         patch.status = input.status;
//         statusChanged = input.status;
//         notes.push(`status to ${String(input.status).replace(/_/g, " ")}`);
//         patch.resolvedAt =
//           input.status === "resolved"
//             ? new Date()
//             : input.status === "closed"
//               ? (t.resolvedAt ?? new Date())
//               : null;
//         patch.closedAt = input.status === "closed" ? new Date() : null;
//       }
//     }
//     if (!notes.length) return this.getForStaff(staff, id);
//     await t.update(patch);
//     await this.systemMessage(
//       t,
//       `${actor} changed ${notes.join(", ")}.`,
//       !statusChanged,
//     );
//     if (statusChanged) {
//       await notificationService.notify({
//         userIds: await this.clientAudience(t),
//         tenantId: t.tenantId,
//         eventKey:
//           statusChanged === "resolved"
//             ? "ticket.resolved"
//             : "ticket.status_changed",
//         title:
//           statusChanged === "resolved"
//             ? `${ticketCode(t.ticketNo)} was resolved`
//             : `${ticketCode(t.ticketNo)} is now ${statusChanged.replace(/_/g, " ")}`,
//         body: t.subject,
//         link: `/app/support/${t.id}`,
//         entityType: "ticket",
//         entityId: t.id,
//         email: statusChanged === "resolved" ? await this.clientEmail(t) : null,
//       });
//     }
//     return this.getForStaff(staff, id);
//   }

//   async revokeFile(staff: StaffActor, fileId: string) {
//     const f = await SupportFile.findByPk(fileId);
//     if (!f) throw new NotFoundError("File not found");
//     await f.update({ revokedAt: new Date() });
//     await supportStorage.remove(f.storageKey);
//     return { id: f.id, revoked: true };
//   }

//   async team() {
//     return supportDirectory.getSupportStaff();
//   }

//   /* ================================================================ */
//   /* SCHEDULED MAINTENANCE (called every 10 minutes by the scheduler)  */
//   /* ================================================================ */

//   async runMaintenance() {
//     let overdue = 0,
//       reminders = 0,
//       autoClosed = 0;

//     // 1. overdue tickets -> alert the assignee (or the team), once a day per ticket
//     const over = await sequelize.query<any>(
//       `SELECT t.id, t.ticket_no AS ticketNo, t.subject, t.assigned_to AS assignedTo
//          FROM support_tickets t WHERE ${OVERDUE_SQL}
//           AND NOT EXISTS (SELECT 1 FROM notifications n WHERE n.entity_id = t.id
//                            AND n.event_key = 'ticket.overdue'
//                            AND n.created_at > NOW() - INTERVAL 24 HOUR)
//         LIMIT 100`,
//       { type: QueryTypes.SELECT },
//     );
//     for (const t of over) {
//       const to = t.assignedTo
//         ? [t.assignedTo]
//         : await notificationService.supportStaffIds();
//       await notificationService.notify({
//         userIds: to,
//         tenantId: null,
//         eventKey: "ticket.overdue",
//         title: `${ticketCode(t.ticketNo)} needs a reply`,
//         body: t.subject,
//         link: `/platform/support/${t.id}`,
//         entityType: "ticket",
//         entityId: t.id,
//       });
//       overdue++;
//     }

//     // 2. waiting on the client for 48h -> gentle reminder to them, once
//     const waiting = await sequelize.query<any>(
//       `SELECT t.id FROM support_tickets t
//         WHERE t.status = 'waiting_on_client'
//           AND t.last_support_message_at < NOW() - INTERVAL 48 HOUR
//           AND NOT EXISTS (SELECT 1 FROM notifications n WHERE n.entity_id = t.id
//                            AND n.event_key = 'ticket.waiting_reminder')
//         LIMIT 100`,
//       { type: QueryTypes.SELECT },
//     );
//     for (const w of waiting) {
//       const t = await SupportTicket.findByPk(w.id);
//       if (!t) continue;
//       await notificationService.notify({
//         userIds: await this.clientAudience(t),
//         tenantId: t.tenantId,
//         eventKey: "ticket.waiting_reminder",
//         title: `Support is waiting for your reply on ${ticketCode(t.ticketNo)}`,
//         body: t.subject,
//         link: `/app/support/${t.id}`,
//         entityType: "ticket",
//         entityId: t.id,
//       });
//       reminders++;
//     }

//     // 3. resolved for 7 days with no reply -> close
//     const [, meta] = (await sequelize.query(
//       `UPDATE support_tickets SET status = 'closed', closed_at = NOW()
//         WHERE status = 'resolved' AND resolved_at < NOW() - INTERVAL 7 DAY`,
//     )) as any;
//     autoClosed = Number(meta?.affectedRows ?? meta ?? 0) || 0;

//     return { overdue, reminders, autoClosed };
//   }
// }

// export default new SupportService();

import { Op, QueryTypes, Transaction } from "sequelize";
import sequelize from "../db/models/sequelize";
import SupportTicket from "../db/models/supportTicket";
import SupportTicketMessage from "../db/models/supportTicketMessage";
import SupportFile from "../db/models/supportFile";
import permissionsService from "./permissions.service";
import notificationService from "./notification.service";
import supportDirectory from "./supportDirectory.service";
import supportAudit from "./supportAudit.service";
import supportSecretService from "./supportSecret.service";
import { emitTicketChanged } from "./realTimeBus";
import supportFileService from "./supportFile.service";
import supportStorage from "./supportStorage.service";
import {
  ACTIVE_TICKET_STATUSES,
  OVERDUE_HOURS,
  TICKET_CATEGORIES,
  TICKET_PRIORITIES,
  TICKET_STATUSES,
  TicketCategory,
  TicketPriority,
  TicketStatus,
} from "../constants/support.constants";
import {
  BadRequestError,
  ForbiddenError,
  NotFoundError,
} from "../utils/errors/app.error";

/* ------------------------------------------------------------------ */
/* shapes                                                              */
/* ------------------------------------------------------------------ */

export interface ClientActor {
  id: string;
  tenantId: string;
  role: string;
  locationIds: string[];
}
export interface StaffActor {
  id: string;
  role: string;
}

const CLIENT_FILE_BASE = "/support";
const STAFF_FILE_BASE = "/platform-support";

export const CANNED_REPLIES = [
  {
    id: "ack",
    title: "We're on it",
    body: "Thanks for reaching out - we've received your request and are looking into it now. We'll update you here shortly.",
  },
  {
    id: "more-info",
    title: "Need more details",
    body: "To help us fix this quickly, could you please share a screenshot of the screen and tell us roughly when it started happening?",
  },
  {
    id: "restart",
    title: "Please restart the app",
    body: "Could you please close the GameOn app completely, open it again and let us know if the problem is still there?",
  },
  {
    id: "update",
    title: "Update the app",
    body: "Please update to the latest version of the GameOn app (Settings → About) and check again. If it still happens, reply here and we'll take a closer look.",
  },
  {
    id: "live",
    title: "Ask for live help",
    body: "If you're comfortable with it, we can take a look at your screen together. We'll send a live-access request - you stay in control and can end it at any moment.",
  },
  {
    id: "resolved",
    title: "Marking as resolved",
    body: "We've fixed this on our side. Please check and reply here if anything still looks wrong - otherwise we'll close this ticket in a few days.",
  },
];

const OVERDUE_SQL = `(
  t.status IN ('open','in_progress')
  AND (t.last_support_message_at IS NULL OR t.last_support_message_at < t.last_client_message_at)
  AND TIMESTAMPDIFF(HOUR, COALESCE(t.last_client_message_at, t.created_at), NOW()) >=
      CASE t.priority WHEN 'urgent' THEN ${OVERDUE_HOURS.urgent} WHEN 'high' THEN ${OVERDUE_HOURS.high}
                      WHEN 'normal' THEN ${OVERDUE_HOURS.normal} ELSE ${OVERDUE_HOURS.low} END
)`;

const ticketCode = (no: number) => `TKT-${String(no).padStart(4, "0")}`;
const clip = (s: unknown, n: number) =>
  typeof s === "string" ? s.trim().slice(0, n) : "";

function pageOpts(q: { page?: any; limit?: any }) {
  const limit = Math.min(Math.max(Number(q.limit) || 20, 1), 50);
  const page = Math.max(Number(q.page) || 1, 1);
  return { limit, page, offset: (page - 1) * limit };
}

/** Only these, only short - the browser/app tells us where the problem is. */
function cleanContext(raw: any, role: string) {
  const c = raw && typeof raw === "object" ? raw : {};
  return {
    appVersion: clip(c.appVersion, 40) || null,
    platform: c.platform === "desktop" ? "desktop" : "web",
    os: clip(c.os, 80) || null,
    browser: clip(c.browser, 160) || null,
    page: clip(c.page, 160) || null,
    screen: clip(c.screen, 20) || null,
    timezone: clip(c.timezone, 60) || null,
    counterName: clip(c.counterName, 80) || null,
    role,
  };
}

class SupportService {
  /* ================================================================ */
  /* CLIENT SIDE                                                       */
  /* ================================================================ */

  private async canCreate(a: ClientActor) {
    return permissionsService.can(a.tenantId, a.role, "support.create", a.id);
  }
  private async canViewAll(a: ClientActor) {
    return permissionsService.can(a.tenantId, a.role, "support.view_all", a.id);
  }

  /** The tickets this person may see (own, or their branches', or all for an owner). */
  private async visibilityWhere(a: ClientActor) {
    if (a.role === "tenant_super_admin") return { tenantId: a.tenantId };
    const create = await this.canCreate(a);
    const viewAll = await this.canViewAll(a);
    if (!create && !viewAll) {
      throw new ForbiddenError("You don't have access to Help & Support.");
    }
    if (viewAll) {
      const or: any[] = [{ createdBy: a.id }];
      if (a.locationIds.length)
        or.push({ locationId: { [Op.in]: a.locationIds } });
      return { tenantId: a.tenantId, [Op.or]: or };
    }
    return { tenantId: a.tenantId, createdBy: a.id };
  }

  /** The ticket, only if this client user may see it (used by sockets and secure items). */
  async visibleTicketForClient(a: ClientActor, id: string) {
    return this.loadVisibleTicket(a, id);
  }

  async ticketForStaff(id: string) {
    const t = await SupportTicket.findByPk(id);
    if (!t) throw new NotFoundError("Ticket not found");
    return t;
  }

  /** "Seen" tick: remember when each side last looked at the conversation. */
  async markSeen(
    side: "client" | "support",
    ticketId: string,
  ): Promise<Date | null> {
    const col = side === "client" ? "clientLastSeenAt" : "supportLastSeenAt";
    const t = await SupportTicket.findByPk(ticketId, {
      attributes: ["id", col],
    });
    if (!t) return null;
    const prev = (t as any)[col] as Date | null;
    const now = new Date();
    if (prev && now.getTime() - prev.getTime() < 500) {
      // Throttle repeated calls - but never swallow the one that follows a NEW message, or the other
      // side would not get their "Seen" tick until the next time the page is opened.
      const newest = await SupportTicketMessage.max("createdAt", {
        where: { ticketId } as any,
      });
      if (!newest || new Date(newest as any).getTime() <= prev.getTime())
        return prev;
    }
    await SupportTicket.update({ [col]: now } as any, {
      where: { id: ticketId },
      silent: true,
    });
    return now;
  }

  private async loadVisibleTicket(a: ClientActor, id: string) {
    const where = await this.visibilityWhere(a);
    const t = await SupportTicket.findOne({ where: { ...where, id } as any });
    if (!t) throw new NotFoundError("Ticket not found");
    return t;
  }

  private async serializeTickets(rows: SupportTicket[]) {
    const locIds = Array.from(
      new Set(rows.map((r) => r.locationId).filter(Boolean)),
    ) as string[];
    const names: Record<string, string> = {};
    if (locIds.length) {
      const locs = await sequelize.query<{ id: string; name: string }>(
        `SELECT id, name FROM locations WHERE id IN (:ids)`,
        { replacements: { ids: locIds }, type: QueryTypes.SELECT },
      );
      for (const l of locs) names[l.id] = l.name;
    }
    return rows.map((r) => ({
      id: r.id,
      ticketNo: r.ticketNo,
      code: ticketCode(r.ticketNo),
      subject: r.subject,
      category: r.category,
      priority: r.priority,
      status: r.status,
      locationId: r.locationId,
      locationName: r.locationId ? names[r.locationId] || null : null,
      createdBy: r.createdBy,
      createdByName: r.createdByName,
      assignedToName: r.assignedToName,
      lastMessageAt: r.lastMessageAt,
      clientLastSeenAt: r.clientLastSeenAt,
      supportLastSeenAt: r.supportLastSeenAt,
      lastSupportMessageAt: r.lastSupportMessageAt,
      resolvedAt: r.resolvedAt,
      createdAt: r.createdAt,
    }));
  }

  async createTicket(a: ClientActor, input: any, files: Express.Multer.File[]) {
    if (!(await this.canCreate(a))) {
      throw new ForbiddenError(
        "You don't have permission to raise support tickets.",
      );
    }
    const subject = clip(input.subject, 160);
    const body = clip(input.description ?? input.body, 5000);
    if (subject.length < 4)
      throw new BadRequestError(
        "Please write a short subject (at least 4 characters).",
      );
    if (body.length < 10)
      throw new BadRequestError(
        "Please describe the problem (at least 10 characters).",
      );
    const category: TicketCategory = TICKET_CATEGORIES.includes(input.category)
      ? input.category
      : "other";
    const priority: TicketPriority = TICKET_PRIORITIES.includes(input.priority)
      ? input.priority
      : "normal";

    let locationId: string | null = clip(input.locationId, 36) || null;
    if (a.role === "tenant_super_admin") {
      if (locationId) {
        const ok = await sequelize.query(
          `SELECT id FROM locations WHERE id = :id AND tenant_id = :t LIMIT 1`,
          {
            replacements: { id: locationId, t: a.tenantId },
            type: QueryTypes.SELECT,
          },
        );
        if (!ok.length)
          throw new BadRequestError(
            "That branch does not belong to your account.",
          );
      }
    } else {
      if (locationId && !a.locationIds.includes(locationId)) {
        throw new ForbiddenError(
          "You can only raise tickets for your own branch.",
        );
      }
      if (!locationId) locationId = a.locationIds[0] ?? null;
    }

    const name = await supportDirectory.getUserName(a.id);
    const now = new Date();

    const { ticket, message } = await sequelize.transaction(
      async (tx: Transaction) => {
        const ticket = await SupportTicket.create(
          {
            tenantId: a.tenantId,
            locationId,
            createdBy: a.id,
            createdByName: name,
            createdByRole: a.role,
            subject,
            category,
            priority,
            status: "open",
            context: cleanContext(input.context, a.role),
            lastMessageAt: now,
            lastClientMessageAt: now,
          },
          { transaction: tx },
        );
        const message = await SupportTicketMessage.create(
          {
            ticketId: ticket.id,
            tenantId: a.tenantId,
            authorType: "client",
            authorId: a.id,
            authorName: name,
            body,
          },
          { transaction: tx },
        );
        return { ticket, message };
      },
    );

    try {
      await supportFileService.saveAll(files, {
        tenantId: a.tenantId,
        ticketId: ticket.id,
        messageId: message.id,
        direction: "client_to_support",
        actor: { id: a.id, name },
      });
    } catch (err) {
      // Nothing half-made: remove the ticket if the attachments were rejected.
      await SupportTicketMessage.destroy({ where: { ticketId: ticket.id } });
      await ticket.destroy();
      throw err;
    }

    const tenant = await supportDirectory.getTenantInfo(a.tenantId);
    const staff = await notificationService.supportStaffIds();
    await notificationService.notify({
      userIds: staff,
      tenantId: null,
      eventKey: "ticket.created",
      title: `New ticket ${ticketCode(ticket.ticketNo)}: ${subject}`,
      body: `${tenant?.name ?? "A client"} - ${name} (${priority} priority)`,
      link: `/platform/support/${ticket.id}`,
      entityType: "ticket",
      entityId: ticket.id,
      email: process.env.SUPPORT_NOTIFY_EMAILS
        ? {
            to: process.env.SUPPORT_NOTIFY_EMAILS.split(",").map((s) =>
              s.trim(),
            ),
          }
        : null,
    });

    emitTicketChanged(ticket.id, "meta");
    return this.getTicketForClient(a, ticket.id);
  }

  /** What the "New ticket" form needs: allowed actions, branches, limits. */
  async clientMeta(a: ClientActor) {
    const canCreate =
      a.role === "tenant_super_admin" || (await this.canCreate(a));
    const canViewAll =
      a.role === "tenant_super_admin" || (await this.canViewAll(a));
    const canApproveLive =
      a.role === "tenant_super_admin" ||
      (await permissionsService.can(
        a.tenantId,
        a.role,
        "liveaccess.approve",
        a.id,
      ));
    const rows =
      a.role === "tenant_super_admin"
        ? await sequelize.query<{ id: string; name: string }>(
            `SELECT id, name FROM locations WHERE tenant_id = :t AND status = 'active' ORDER BY name`,
            { replacements: { t: a.tenantId }, type: QueryTypes.SELECT },
          )
        : a.locationIds.length
          ? await sequelize.query<{ id: string; name: string }>(
              `SELECT id, name FROM locations WHERE tenant_id = :t AND id IN (:ids) ORDER BY name`,
              {
                replacements: { t: a.tenantId, ids: a.locationIds },
                type: QueryTypes.SELECT,
              },
            )
          : [];
    return {
      canCreate,
      canViewAll,
      canApproveLive,
      locations: rows,
      categories: TICKET_CATEGORIES,
      priorities: TICKET_PRIORITIES,
      limits: {
        maxFiles: 5,
        maxFileMb: 10,
        types: ["JPG", "PNG", "WEBP", "GIF", "PDF"],
      },
    };
  }

  async listForClient(a: ClientActor, q: any) {
    const base = await this.visibilityWhere(a);
    const where: any = { ...base };
    if (q.status && TICKET_STATUSES.includes(q.status)) where.status = q.status;
    else if (q.status === "active")
      where.status = { [Op.in]: ACTIVE_TICKET_STATUSES };
    if (q.mine === "1" || q.mine === "true") {
      delete where[Op.or];
      where.createdBy = a.id;
    }
    const { limit, page, offset } = pageOpts(q);
    const { rows, count } = await SupportTicket.findAndCountAll({
      where,
      order: [["lastMessageAt", "DESC"]],
      limit,
      offset,
    });

    const counts = (await SupportTicket.findAll({
      where: base as any,
      attributes: ["status", [sequelize.fn("COUNT", sequelize.col("id")), "n"]],
      group: ["status"],
      raw: true,
    })) as unknown as { status: TicketStatus; n: string }[];
    const summary: Record<string, number> = {
      open: 0,
      in_progress: 0,
      waiting_on_client: 0,
      resolved: 0,
      closed: 0,
    };
    for (const c of counts) summary[c.status] = Number(c.n);

    return {
      items: await this.serializeTickets(rows),
      total: count,
      page,
      limit,
      summary,
      canCreate: await this.canCreate(a),
    };
  }

  private async loadMessages(
    ticketId: string,
    includeInternal: boolean,
    fileBase: string,
  ) {
    const msgs = await SupportTicketMessage.findAll({
      where: { ticketId, ...(includeInternal ? {} : { isInternal: false }) },
      order: [["createdAt", "ASC"]],
    });
    const files = await SupportFile.findAll({ where: { ticketId } });
    const byMsg = new Map<string, any[]>();
    for (const f of files) {
      const list = byMsg.get(f.messageId || "") ?? [];
      list.push(supportFileService.serialize(f, fileBase));
      byMsg.set(f.messageId || "", list);
    }
    return msgs.map((m) => ({
      id: m.id,
      authorType: m.authorType,
      authorName: m.authorName,
      body: m.body,
      isInternal: m.isInternal,
      createdAt: m.createdAt,
      files: byMsg.get(m.id) ?? [],
    }));
  }

  async getTicketForClient(a: ClientActor, id: string) {
    const t = await this.loadVisibleTicket(a, id);
    const [ticket] = await this.serializeTickets([t]);
    const liveRows = await sequelize.query<any>(
      `SELECT id, status, mode, reason, requested_by_name AS requestedByName,
              request_expires_at AS requestExpiresAt, approved_until AS approvedUntil,
              duration_minutes AS durationMinutes, ends_at AS endsAt
         FROM live_access_sessions
        WHERE ticket_id = :id AND tenant_id = :t
          AND ((status = 'requested' AND request_expires_at > NOW())
            OR (status = 'approved' AND approved_until > NOW())
            OR (status = 'active' AND ends_at > NOW()))
        ORDER BY requested_at DESC LIMIT 1`,
      { replacements: { id: t.id, t: a.tenantId }, type: QueryTypes.SELECT },
    );
    const canApproveLive =
      a.role === "tenant_super_admin" ||
      (await permissionsService.can(
        a.tenantId,
        a.role,
        "liveaccess.approve",
        a.id,
      ));
    const canReply =
      t.status !== "closed" &&
      (t.createdBy === a.id ||
        a.role === "tenant_super_admin" ||
        (await this.canViewAll(a)));
    return {
      ...ticket,
      context: t.context,
      canReply,
      liveSession: liveRows[0]
        ? { ...liveRows[0], canApprove: canApproveLive }
        : null,
      canClose: t.status !== "closed" && canReply,
      canReopen: t.status === "resolved" || t.status === "closed",
      messages: await this.loadMessages(t.id, false, CLIENT_FILE_BASE),
    };
  }

  async replyAsClient(
    a: ClientActor,
    id: string,
    input: any,
    files: Express.Multer.File[],
  ) {
    const t = await this.loadVisibleTicket(a, id);
    const body = clip(input.body, 5000);
    if (!body && !files.length)
      throw new BadRequestError("Write a message or attach a file.");
    if (t.status === "closed") {
      throw new BadRequestError(
        "This ticket is closed. Please reopen it or raise a new ticket.",
      );
    }
    if (
      !(
        t.createdBy === a.id ||
        a.role === "tenant_super_admin" ||
        (await this.canViewAll(a))
      )
    ) {
      throw new ForbiddenError("You can't reply to this ticket.");
    }
    const name = await supportDirectory.getUserName(a.id);
    const now = new Date();
    const message = await SupportTicketMessage.create({
      ticketId: t.id,
      tenantId: t.tenantId,
      authorType: "client",
      authorId: a.id,
      authorName: name,
      body: body || "(attachment)",
    });
    try {
      await supportFileService.saveAll(files, {
        tenantId: t.tenantId,
        ticketId: t.id,
        messageId: message.id,
        direction: "client_to_support",
        actor: { id: a.id, name },
      });
    } catch (err) {
      await message.destroy();
      throw err;
    }
    const reopened = t.status === "resolved";
    await t.update({
      status:
        reopened || t.status === "waiting_on_client"
          ? t.assignedTo
            ? "in_progress"
            : "open"
          : t.status,
      lastMessageAt: now,
      lastClientMessageAt: now,
      resolvedAt: reopened ? null : t.resolvedAt,
    });
    await this.notifyStaffOfClientReply(t, name, reopened, body);
    emitTicketChanged(t.id, "message");
    return this.getTicketForClient(a, t.id);
  }

  private async notifyStaffOfClientReply(
    t: SupportTicket,
    name: string,
    reopened: boolean,
    body: string,
  ) {
    const recipients = t.assignedTo
      ? [t.assignedTo]
      : await notificationService.supportStaffIds();
    await notificationService.notify({
      userIds: recipients,
      tenantId: null,
      eventKey: reopened ? "ticket.reopened" : "ticket.client_replied",
      title: `${reopened ? "Reopened" : "Reply"} on ${ticketCode(t.ticketNo)}: ${t.subject}`,
      body: `${name}: ${body.slice(0, 160)}`,
      link: `/platform/support/${t.id}`,
      entityType: "ticket",
      entityId: t.id,
    });
  }

  async closeAsClient(a: ClientActor, id: string) {
    const t = await this.loadVisibleTicket(a, id);
    if (t.status === "closed") return this.getTicketForClient(a, id);
    if (
      !(
        t.createdBy === a.id ||
        a.role === "tenant_super_admin" ||
        (await this.canViewAll(a))
      )
    ) {
      throw new ForbiddenError("You can't close this ticket.");
    }
    const name = await supportDirectory.getUserName(a.id);
    await t.update({
      status: "closed",
      closedAt: new Date(),
      resolvedAt: t.resolvedAt ?? new Date(),
    });
    await this.systemMessage(
      t,
      `${name} marked this ticket as solved and closed it.`,
    );
    emitTicketChanged(id, "status");
    return this.getTicketForClient(a, id);
  }

  async reopenAsClient(a: ClientActor, id: string) {
    const t = await this.loadVisibleTicket(a, id);
    if (t.status !== "resolved" && t.status !== "closed") {
      throw new BadRequestError("This ticket is already open.");
    }
    const name = await supportDirectory.getUserName(a.id);
    await t.update({
      status: t.assignedTo ? "in_progress" : "open",
      resolvedAt: null,
      closedAt: null,
      lastMessageAt: new Date(),
      lastClientMessageAt: new Date(),
    });
    await this.systemMessage(t, `${name} reopened this ticket.`);
    await this.notifyStaffOfClientReply(
      t,
      name,
      true,
      "Ticket reopened by the client.",
    );
    emitTicketChanged(id, "status");
    return this.getTicketForClient(a, id);
  }

  private async systemMessage(
    t: SupportTicket,
    body: string,
    internal = false,
  ) {
    await SupportTicketMessage.create({
      ticketId: t.id,
      tenantId: t.tenantId,
      authorType: "system",
      authorId: null,
      authorName: "System",
      body,
      isInternal: internal,
    });
  }

  /** People on the client side who should hear about this ticket. */
  async clientAudience(t: SupportTicket): Promise<string[]> {
    const ids = new Set<string>([t.createdBy]);
    for (const id of await supportDirectory.getBranchTicketViewerIds(
      t.tenantId,
      t.locationId,
    ))
      ids.add(id);
    return [...ids];
  }

  private async clientEmail(t: SupportTicket) {
    const info = await supportDirectory.getTenantInfo(t.tenantId);
    const to = info?.billingEmail ? [info.billingEmail] : [];
    return to.length ? { to, ctaLabel: "Open ticket" } : null;
  }

  async openFileForClient(a: ClientActor, fileId: string, download = false) {
    const f = await SupportFile.findOne({
      where: { id: fileId, tenantId: a.tenantId },
    });
    if (!f || !f.ticketId) throw new NotFoundError("File not found");
    await this.loadVisibleTicket(a, f.ticketId); // same visibility rules as the ticket
    const name = await supportDirectory.getUserName(a.id);
    return this.openFile(f, { side: "client", id: a.id, name }, download);
  }

  async openFileForStaff(fileId: string, staff?: StaffActor, download = false) {
    const f = await SupportFile.findByPk(fileId);
    if (!f) throw new NotFoundError("File not found");
    const name = staff
      ? await supportDirectory.getUserName(staff.id)
      : "Support";
    return this.openFile(
      f,
      { side: "support", id: staff?.id ?? null, name },
      download,
    );
  }

  private async openFile(
    f: SupportFile,
    who: { side: "client" | "support"; id: string | null; name: string },
    download: boolean,
  ) {
    if (!supportFileService.isAvailable(f)) {
      throw new NotFoundError(
        supportFileService.statusOf(f) === "downloaded"
          ? "This file could only be downloaded once and that has been used. Ask support to send it again."
          : "This file is no longer available.",
      );
    }
    const guarded =
      f.oneTime && f.direction === "support_to_client" && who.side === "client";
    if (guarded) {
      if (!download) {
        throw new BadRequestError(
          "Use the Download button - this file can be downloaded only once.",
        );
      }
      // Atomic claim: if two taps race, only one wins.
      const [won] = await SupportFile.update(
        { downloadedAt: new Date() },
        { where: { id: f.id, downloadedAt: null } },
      );
      if (!won)
        throw new NotFoundError(
          "This file could only be downloaded once and that has been used.",
        );
    } else if (!f.downloadedAt) {
      await f.update({ downloadedAt: new Date() });
    }
    if (f.isSensitive || f.oneTime || download) {
      await supportAudit.record({
        tenantId: f.tenantId,
        ticketId: f.ticketId,
        actorType: who.side,
        actorId: who.id,
        actorName: who.name,
        action: "file_downloaded",
        subjectType: "file",
        subjectId: f.id,
        detail: {
          name: f.fileName,
          oneTime: f.oneTime,
          sensitive: f.isSensitive,
        },
      });
    }
    if (f.ticketId) emitTicketChanged(f.ticketId, "files");
    return { file: f, stream: await supportStorage.get(f.storageKey) };
  }

  /* ================================================================ */
  /* PLATFORM (SUPPORT TEAM) SIDE                                      */
  /* ================================================================ */

  async staffCounters(staff: StaffActor) {
    const rows = await sequelize.query<any>(
      `SELECT
         SUM(t.status = 'open') AS open,
         SUM(t.status = 'in_progress') AS inProgress,
         SUM(t.status = 'waiting_on_client') AS waiting,
         SUM(t.status IN ('open','in_progress','waiting_on_client') AND t.assigned_to IS NULL) AS unassigned,
         SUM(t.status IN ('open','in_progress','waiting_on_client') AND t.assigned_to = :me) AS mine,
         SUM(${OVERDUE_SQL}) AS overdue,
         SUM(t.status = 'resolved') AS resolved
       FROM support_tickets t`,
      { replacements: { me: staff.id }, type: QueryTypes.SELECT },
    );
    const r = rows[0] || {};
    const n = (v: any) => Number(v) || 0;
    return {
      open: n(r.open),
      inProgress: n(r.inProgress),
      waiting: n(r.waiting),
      unassigned: n(r.unassigned),
      mine: n(r.mine),
      overdue: n(r.overdue),
      resolved: n(r.resolved),
    };
  }

  async listForStaff(staff: StaffActor, q: any) {
    const where: string[] = ["1=1"];
    const rep: any = { me: staff.id };
    if (q.status === "active")
      where.push("t.status IN ('open','in_progress','waiting_on_client')");
    else if (TICKET_STATUSES.includes(q.status)) {
      where.push("t.status = :status");
      rep.status = q.status;
    }
    if (TICKET_PRIORITIES.includes(q.priority)) {
      where.push("t.priority = :priority");
      rep.priority = q.priority;
    }
    if (TICKET_CATEGORIES.includes(q.category)) {
      where.push("t.category = :category");
      rep.category = q.category;
    }
    if (q.tenantId) {
      where.push("t.tenant_id = :tenantId");
      rep.tenantId = String(q.tenantId);
    }
    if (q.assigned === "me") where.push("t.assigned_to = :me");
    else if (q.assigned === "unassigned") where.push("t.assigned_to IS NULL");
    else if (q.assigned && q.assigned !== "any") {
      where.push("t.assigned_to = :assignee");
      rep.assignee = String(q.assigned);
    }
    if (q.overdue === "1" || q.overdue === "true") where.push(OVERDUE_SQL);
    const search = clip(q.q, 80);
    if (search) {
      where.push(
        "(t.subject LIKE :like OR ten.name LIKE :like OR t.created_by_name LIKE :like OR t.ticket_no = :num)",
      );
      rep.like = `%${search.replace(/[%_]/g, "")}%`;
      rep.num = Number(search.replace(/\D/g, "")) || -1;
    }
    const { limit, page, offset } = pageOpts(q);
    rep.limit = limit;
    rep.offset = offset;
    const order =
      q.sort === "recent"
        ? "t.last_message_at DESC"
        : "FIELD(t.status,'open','in_progress','waiting_on_client','resolved','closed'), FIELD(t.priority,'urgent','high','normal','low'), t.last_message_at DESC";

    const from = `FROM support_tickets t
       JOIN tenants ten ON ten.id = t.tenant_id
       LEFT JOIN locations loc ON loc.id = t.location_id
      WHERE ${where.join(" AND ")}`;
    const items = await sequelize.query<any>(
      `SELECT t.id, t.ticket_no AS ticketNo, t.subject, t.category, t.priority, t.status,
              t.tenant_id AS tenantId, ten.name AS tenantName, t.location_id AS locationId,
              loc.name AS locationName, t.created_by_name AS createdByName,
              t.created_by_role AS createdByRole, t.assigned_to AS assignedTo,
              t.assigned_to_name AS assignedToName, t.last_message_at AS lastMessageAt,
              t.last_client_message_at AS lastClientMessageAt,
              t.last_support_message_at AS lastSupportMessageAt, t.created_at AS createdAt,
              ${OVERDUE_SQL} AS overdue
         ${from} ORDER BY ${order} LIMIT :limit OFFSET :offset`,
      { replacements: rep, type: QueryTypes.SELECT },
    );
    const total = await sequelize.query<{ n: number }>(
      `SELECT COUNT(*) AS n ${from}`,
      { replacements: rep, type: QueryTypes.SELECT },
    );
    return {
      items: items.map((r) => ({
        ...r,
        code: ticketCode(r.ticketNo),
        overdue: !!Number(r.overdue),
      })),
      total: Number(total[0]?.n) || 0,
      page,
      limit,
    };
  }

  async getForStaff(staff: StaffActor, id: string) {
    const t = await SupportTicket.findByPk(id);
    if (!t) throw new NotFoundError("Ticket not found");
    const [tenant, locationName, live] = await Promise.all([
      supportDirectory.getTenantInfo(t.tenantId),
      supportDirectory.getLocationName(t.locationId),
      sequelize.query(
        `SELECT id, status, mode FROM live_access_sessions
          WHERE ticket_id = :id AND status IN ('requested','approved','active')
          ORDER BY requested_at DESC LIMIT 1`,
        { replacements: { id }, type: QueryTypes.SELECT },
      ),
    ]);
    const [base] = await this.serializeTickets([t]);
    return {
      ...base,
      context: t.context,
      assignedTo: t.assignedTo,
      firstResponseAt: t.firstResponseAt,
      lastClientMessageAt: t.lastClientMessageAt,
      closedAt: t.closedAt,
      tenant: tenant && {
        id: tenant.id,
        name: tenant.name,
        plan: tenant.plan,
        status: tenant.status,
        supportEmail: tenant.supportEmail,
      },
      locationName,
      openLiveSession: (live as any[])[0] || null,
      messages: await this.loadMessages(t.id, true, STAFF_FILE_BASE),
    };
  }

  async replyAsStaff(
    staff: StaffActor,
    id: string,
    input: any,
    files: Express.Multer.File[],
  ) {
    const t = await SupportTicket.findByPk(id);
    if (!t) throw new NotFoundError("Ticket not found");
    const body = clip(input.body, 5000);
    const internal =
      input.internal === true ||
      input.internal === "true" ||
      input.internal === "1";
    if (!body && !files.length)
      throw new BadRequestError("Write a message or attach a file.");
    if (internal && files.length)
      throw new BadRequestError("Internal notes can't have attachments.");
    // A closed ticket is finished: no more messages to the client until it is reopened.
    // (Internal notes are still fine - the team may want to write down a learning.)
    if (!internal && t.status === "closed") {
      throw new BadRequestError(
        "This ticket is closed. Reopen it first to reply to the client.",
      );
    }
    const name = await supportDirectory.getUserName(staff.id);
    const now = new Date();

    const message = await SupportTicketMessage.create({
      ticketId: t.id,
      tenantId: t.tenantId,
      authorType: "support",
      authorId: staff.id,
      authorName: name,
      body: body || "(attachment)",
      isInternal: internal,
    });
    try {
      await supportFileService.saveAll(files, {
        tenantId: t.tenantId,
        ticketId: t.id,
        messageId: message.id,
        direction: "support_to_client",
        actor: { id: staff.id, name },
        opts: {
          expiresInHours: [1, 24, 168, 720].includes(
            Number(input.fileExpiryHours),
          )
            ? Number(input.fileExpiryHours)
            : undefined,
          oneTime:
            input.fileOneTime === true ||
            input.fileOneTime === "true" ||
            input.fileOneTime === "1",
          sensitive:
            input.fileSensitive === true ||
            input.fileSensitive === "true" ||
            input.fileSensitive === "1",
        },
      });
    } catch (err) {
      await message.destroy();
      throw err;
    }

    if (internal) {
      const mentions: string[] = Array.isArray(input.mentionUserIds)
        ? input.mentionUserIds.slice(0, 10)
        : [];
      if (mentions.length) {
        const valid = new Set(
          (await supportDirectory.getSupportStaff()).map((s) => s.id),
        );
        await notificationService.notify({
          userIds: mentions.filter((m) => valid.has(m) && m !== staff.id),
          tenantId: null,
          eventKey: "ticket.mentioned",
          title: `${name} mentioned you on ${ticketCode(t.ticketNo)}`,
          body: body.slice(0, 200),
          link: `/platform/support/${t.id}`,
          entityType: "ticket",
          entityId: t.id,
        });
      }
      emitTicketChanged(t.id, "message", { internal: true });
      return this.getForStaff(staff, t.id);
    }

    const wanted: TicketStatus | undefined = TICKET_STATUSES.includes(
      input.setStatus,
    )
      ? input.setStatus
      : undefined;
    const nextStatus: TicketStatus =
      wanted ??
      (t.status === "open" || t.status === "in_progress"
        ? "waiting_on_client"
        : t.status);
    const patch: any = {
      lastMessageAt: now,
      lastSupportMessageAt: now,
      firstResponseAt: t.firstResponseAt ?? now,
      status: nextStatus,
    };
    if (!t.assignedTo) {
      patch.assignedTo = staff.id;
      patch.assignedToName = name;
    }
    if (nextStatus === "resolved") patch.resolvedAt = now;
    if (nextStatus === "closed") patch.closedAt = now;
    await t.update(patch);

    await notificationService.notify({
      userIds: await this.clientAudience(t),
      tenantId: t.tenantId,
      eventKey:
        nextStatus === "resolved"
          ? "ticket.resolved"
          : "ticket.support_replied",
      title:
        nextStatus === "resolved"
          ? `${ticketCode(t.ticketNo)} was resolved`
          : `Support replied: ${t.subject}`,
      body: body.slice(0, 200),
      link: `/app/support/${t.id}`,
      entityType: "ticket",
      entityId: t.id,
      email: await this.clientEmail(t),
    });
    emitTicketChanged(t.id, "message");
    return this.getForStaff(staff, t.id);
  }

  async assign(staff: StaffActor, id: string, assigneeId: string | null) {
    const t = await SupportTicket.findByPk(id);
    if (!t) throw new NotFoundError("Ticket not found");
    const actor = await supportDirectory.getUserName(staff.id);
    if (!assigneeId) {
      await t.update({ assignedTo: null, assignedToName: null });
      await this.systemMessage(t, `${actor} unassigned this ticket.`, true);
      emitTicketChanged(id, "meta", { internal: true });
      return this.getForStaff(staff, id);
    }
    const team = await supportDirectory.getSupportStaff();
    const person = team.find((s) => s.id === assigneeId);
    if (!person)
      throw new BadRequestError("That person is not on the support team.");
    await t.update({
      assignedTo: person.id,
      assignedToName: person.name,
      status: t.status === "open" ? "in_progress" : t.status,
    });
    await this.systemMessage(
      t,
      `${actor} assigned this ticket to ${person.name}.`,
      true,
    );
    if (person.id !== staff.id) {
      await notificationService.notify({
        userIds: [person.id],
        tenantId: null,
        eventKey: "ticket.assigned_to_me",
        title: `${ticketCode(t.ticketNo)} was assigned to you`,
        body: t.subject,
        link: `/platform/support/${t.id}`,
        entityType: "ticket",
        entityId: t.id,
      });
    }
    await notificationService.notify({
      userIds: await this.clientAudience(t),
      tenantId: t.tenantId,
      eventKey: "ticket.assigned_to_support",
      title: `${person.name} from support picked up ${ticketCode(t.ticketNo)}`,
      body: t.subject,
      link: `/app/support/${t.id}`,
      entityType: "ticket",
      entityId: t.id,
    });
    emitTicketChanged(id, "meta");
    return this.getForStaff(staff, id);
  }

  async updateMeta(staff: StaffActor, id: string, input: any) {
    const t = await SupportTicket.findByPk(id);
    if (!t) throw new NotFoundError("Ticket not found");
    const actor = await supportDirectory.getUserName(staff.id);
    const patch: any = {};
    const notes: string[] = [];
    if (input.priority !== undefined) {
      if (!TICKET_PRIORITIES.includes(input.priority))
        throw new BadRequestError("Invalid priority.");
      if (input.priority !== t.priority) {
        patch.priority = input.priority;
        notes.push(`priority to ${input.priority}`);
      }
    }
    if (input.category !== undefined) {
      if (!TICKET_CATEGORIES.includes(input.category))
        throw new BadRequestError("Invalid category.");
      if (input.category !== t.category) {
        patch.category = input.category;
        notes.push(`category to ${input.category}`);
      }
    }
    let statusChanged: TicketStatus | null = null;
    if (input.status !== undefined) {
      if (!TICKET_STATUSES.includes(input.status))
        throw new BadRequestError("Invalid status.");
      if (input.status !== t.status) {
        patch.status = input.status;
        statusChanged = input.status;
        notes.push(`status to ${String(input.status).replace(/_/g, " ")}`);
        patch.resolvedAt =
          input.status === "resolved"
            ? new Date()
            : input.status === "closed"
              ? (t.resolvedAt ?? new Date())
              : null;
        patch.closedAt = input.status === "closed" ? new Date() : null;
      }
    }
    if (!notes.length) return this.getForStaff(staff, id);
    await t.update(patch);
    await this.systemMessage(
      t,
      `${actor} changed ${notes.join(", ")}.`,
      !statusChanged,
    );
    if (statusChanged) {
      await notificationService.notify({
        userIds: await this.clientAudience(t),
        tenantId: t.tenantId,
        eventKey:
          statusChanged === "resolved"
            ? "ticket.resolved"
            : "ticket.status_changed",
        title:
          statusChanged === "resolved"
            ? `${ticketCode(t.ticketNo)} was resolved`
            : `${ticketCode(t.ticketNo)} is now ${statusChanged.replace(/_/g, " ")}`,
        body: t.subject,
        link: `/app/support/${t.id}`,
        entityType: "ticket",
        entityId: t.id,
        email: statusChanged === "resolved" ? await this.clientEmail(t) : null,
      });
    }
    emitTicketChanged(id, "status");
    return this.getForStaff(staff, id);
  }

  async revokeFile(staff: StaffActor, fileId: string) {
    const f = await SupportFile.findByPk(fileId);
    if (!f) throw new NotFoundError("File not found");
    await f.update({ revokedAt: new Date() });
    await supportStorage.remove(f.storageKey);
    await supportAudit.record({
      tenantId: f.tenantId,
      ticketId: f.ticketId,
      actorType: "support",
      actorId: staff.id,
      actorName: await supportDirectory.getUserName(staff.id),
      action: "file_revoked",
      subjectType: "file",
      subjectId: f.id,
      detail: { name: f.fileName },
    });
    if (f.ticketId) emitTicketChanged(f.ticketId, "files");
    return { id: f.id, revoked: true };
  }

  async team() {
    return supportDirectory.getSupportStaff();
  }

  /* ================================================================ */
  /* SCHEDULED MAINTENANCE (called every 10 minutes by the scheduler)  */
  /* ================================================================ */

  /** Delete the stored bytes of files whose expiry time has passed (the row stays for the record). */
  private async purgeExpiredFiles(): Promise<number> {
    const rows = await SupportFile.findAll({
      where: { expiresAt: { [Op.lt]: new Date() }, revokedAt: null },
      limit: 100,
    });
    for (const f of rows) {
      await supportStorage.remove(f.storageKey).catch(() => undefined);
      await f.update({ revokedAt: new Date() });
    }
    return rows.length;
  }

  async runMaintenance() {
    let overdue = 0,
      reminders = 0,
      autoClosed = 0;

    // 1. overdue tickets -> alert the assignee (or the team), once a day per ticket
    const over = await sequelize.query<any>(
      `SELECT t.id, t.ticket_no AS ticketNo, t.subject, t.assigned_to AS assignedTo
         FROM support_tickets t WHERE ${OVERDUE_SQL}
          AND NOT EXISTS (SELECT 1 FROM notifications n WHERE n.entity_id = t.id
                           AND n.event_key = 'ticket.overdue'
                           AND n.created_at > NOW() - INTERVAL 24 HOUR)
        LIMIT 100`,
      { type: QueryTypes.SELECT },
    );
    for (const t of over) {
      const to = t.assignedTo
        ? [t.assignedTo]
        : await notificationService.supportStaffIds();
      await notificationService.notify({
        userIds: to,
        tenantId: null,
        eventKey: "ticket.overdue",
        title: `${ticketCode(t.ticketNo)} needs a reply`,
        body: t.subject,
        link: `/platform/support/${t.id}`,
        entityType: "ticket",
        entityId: t.id,
      });
      overdue++;
    }

    // 2. waiting on the client for 48h -> gentle reminder to them, once
    const waiting = await sequelize.query<any>(
      `SELECT t.id FROM support_tickets t
        WHERE t.status = 'waiting_on_client'
          AND t.last_support_message_at < NOW() - INTERVAL 48 HOUR
          AND NOT EXISTS (SELECT 1 FROM notifications n WHERE n.entity_id = t.id
                           AND n.event_key = 'ticket.waiting_reminder')
        LIMIT 100`,
      { type: QueryTypes.SELECT },
    );
    for (const w of waiting) {
      const t = await SupportTicket.findByPk(w.id);
      if (!t) continue;
      await notificationService.notify({
        userIds: await this.clientAudience(t),
        tenantId: t.tenantId,
        eventKey: "ticket.waiting_reminder",
        title: `Support is waiting for your reply on ${ticketCode(t.ticketNo)}`,
        body: t.subject,
        link: `/app/support/${t.id}`,
        entityType: "ticket",
        entityId: t.id,
      });
      reminders++;
    }

    // 3. resolved for 7 days with no reply -> close
    const [, meta] = (await sequelize.query(
      `UPDATE support_tickets SET status = 'closed', closed_at = NOW()
        WHERE status = 'resolved' AND resolved_at < NOW() - INTERVAL 7 DAY`,
    )) as any;
    autoClosed = Number(meta?.affectedRows ?? meta ?? 0) || 0;

    // Secure items and files that ran out of time are wiped, so nothing lingers.
    const secretsWiped = await supportSecretService.expireDue();
    const filesPurged = await this.purgeExpiredFiles();
    return { overdue, reminders, autoClosed, secretsWiped, filesPurged };
  }
}

export default new SupportService();
