import { Op, QueryTypes } from "sequelize";
import sequelize from "../db/models/sequelize";
import LiveAccessSession from "../db/models/liveAccessSession";
import LiveAccessEvent from "../db/models/liveAccessEvent";
import SupportTicket from "../db/models/supportTicket";
import permissionsService from "./permissions.service";
import notificationService from "./notification.service";
import supportDirectory from "./supportDirectory.service";
import {
  LIVE_DEFAULT_MINUTES,
  LIVE_DURATION_CHOICES,
  LIVE_ACCESS_REQUEST_ROLES,
  LIVE_REQUEST_VALID_MINUTES,
} from "../constants/support.constants";
import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from "../utils/errors/app.error";
import type { ClientActor, StaffActor } from "./support.service";

const OPEN = ["requested", "approved", "active"] as const;
const clip = (s: unknown, n: number) =>
  typeof s === "string" ? s.trim().slice(0, n) : "";
const addMin = (d: Date, m: number) => new Date(d.getTime() + m * 60_000);

/**
 * Live access - the REQUEST / APPROVAL / SESSION / AUDIT part (Phase 6).
 *
 * Flow: support asks (from a ticket) -> the client's owner (or a manager who
 * holds "liveaccess.approve") approves or declines -> a time-limited window
 * -> it ends (time up / either side ends it / client kill switch).
 * Every step is written to live_access_events and cannot be edited.
 *
 * The live screen stream itself is NOT here yet; "approved" is the state the
 * viewer will attach to in the next update.
 */
class LiveAccessService {
  private async log(
    s: LiveAccessSession,
    actorType: "support" | "client" | "system",
    actorId: string | null,
    actorName: string,
    event: string,
    detail?: Record<string, unknown>,
  ) {
    await LiveAccessEvent.create({
      sessionId: s.id,
      tenantId: s.tenantId,
      actorType,
      actorId,
      actorName,
      event,
      detail: detail ?? null,
    });
  }

  /** Time moves things on: stale requests expire, over-time sessions end. */
  async expireDue(tenantId?: string) {
    const now = new Date();
    const scope: any = tenantId ? { tenantId } : {};
    const stale = await LiveAccessSession.findAll({
      where: {
        ...scope,
        [Op.or]: [
          { status: "requested", requestExpiresAt: { [Op.lt]: now } },
          { status: "approved", approvedUntil: { [Op.lt]: now } },
          { status: "active", endsAt: { [Op.lt]: now } },
        ],
      },
      limit: 200,
    });
    for (const s of stale) {
      const toStatus = s.status === "active" ? "ended" : "expired";
      const reason = s.status === "active" ? "Time is up" : "Not used in time";
      await s.update({
        status: toStatus,
        endedAt: now,
        endReason: reason,
        endedByName: "System",
      });
      await this.log(
        s,
        "system",
        null,
        "System",
        toStatus === "ended" ? "time_up" : "expired",
      );
    }
    return stale.length;
  }

  private ser(s: LiveAccessSession) {
    return {
      id: s.id,
      ticketId: s.ticketId,
      locationId: s.locationId,
      mode: s.mode,
      status: s.status,
      reason: s.reason,
      targetClient: s.targetClient,
      targetUserId: s.targetUserId,
      durationMinutes: s.durationMinutes,
      requestedByName: s.requestedByName,
      requestedAt: s.requestedAt,
      requestExpiresAt: s.requestExpiresAt,
      decidedByName: s.decidedByName,
      decidedAt: s.decidedAt,
      decisionNote: s.decisionNote,
      approvedUntil: s.approvedUntil,
      startedAt: s.startedAt,
      endsAt: s.endsAt,
      endedAt: s.endedAt,
      endedByName: s.endedByName,
      endReason: s.endReason,
    };
  }

  /* ---------------- support side ---------------- */

  async request(staff: StaffActor, ticketId: string, input: any) {
    if (
      !(LIVE_ACCESS_REQUEST_ROLES as readonly string[]).includes(staff.role)
    ) {
      throw new ForbiddenError(
        "Only Support L2 or a Platform Admin can request live access.",
      );
    }
    const ticket = await SupportTicket.findByPk(ticketId);
    if (!ticket) throw new NotFoundError("Ticket not found");
    if (ticket.status === "closed")
      throw new BadRequestError("This ticket is closed.");
    await this.expireDue(ticket.tenantId);

    const reason = clip(input.reason, 300);
    if (reason.length < 5)
      throw new BadRequestError(
        "Please tell the client why you need live access.",
      );
    const mode = input.mode === "control" ? "control" : "view";
    const duration = (LIVE_DURATION_CHOICES as readonly number[]).includes(
      Number(input.durationMinutes),
    )
      ? Number(input.durationMinutes)
      : LIVE_DEFAULT_MINUTES;
    const targetClient = ["web", "desktop"].includes(input.targetClient)
      ? input.targetClient
      : "any";

    const open = await LiveAccessSession.findOne({
      where: { ticketId: ticket.id, status: { [Op.in]: [...OPEN] } },
    });
    if (open)
      throw new ConflictError(
        "There is already an open live-access request for this ticket.",
      );

    let targetUserId: string | null = null;
    if (input.targetUserId) {
      const ok = await sequelize.query(
        `SELECT id FROM users WHERE id = :id AND tenant_id = :t AND deleted_at IS NULL LIMIT 1`,
        {
          replacements: { id: String(input.targetUserId), t: ticket.tenantId },
          type: QueryTypes.SELECT,
        },
      );
      if (!ok.length)
        throw new BadRequestError("That user does not belong to this client.");
      targetUserId = String(input.targetUserId);
    }

    const name = await supportDirectory.getUserName(staff.id);
    const now = new Date();
    const s = await LiveAccessSession.create({
      tenantId: ticket.tenantId,
      locationId: ticket.locationId,
      ticketId: ticket.id,
      targetUserId,
      targetClient,
      mode,
      status: "requested",
      reason,
      durationMinutes: duration,
      requestedBy: staff.id,
      requestedByName: name,
      requestedAt: now,
      requestExpiresAt: addMin(now, LIVE_REQUEST_VALID_MINUTES),
    });
    await this.log(s, "support", staff.id, name, "requested", {
      mode,
      durationMinutes: duration,
      reason,
      targetClient,
    });

    await notificationService.notify({
      userIds: await supportDirectory.getApproverIds(
        ticket.tenantId,
        ticket.locationId,
        "liveaccess.approve",
      ),
      tenantId: ticket.tenantId,
      eventKey: "live.requested",
      title: `Support asks to ${mode === "control" ? "help on your screen" : "view your screen"}`,
      body: `${name}: ${reason}`,
      link: `/app/support/${ticket.id}`,
      entityType: "live_session",
      entityId: s.id,
    });
    return this.ser(s);
  }

  async listForTicket(ticketId: string) {
    const t = await SupportTicket.findByPk(ticketId);
    if (!t) throw new NotFoundError("Ticket not found");
    await this.expireDue(t.tenantId);
    const rows = await LiveAccessSession.findAll({
      where: { ticketId },
      order: [["requestedAt", "DESC"]],
      limit: 20,
    });
    return rows.map((r) => this.ser(r));
  }

  async cancelOrEndAsStaff(staff: StaffActor, sessionId: string) {
    const s = await LiveAccessSession.findByPk(sessionId);
    if (!s) throw new NotFoundError("Session not found");
    await this.expireDue(s.tenantId);
    await s.reload();
    if (!(OPEN as readonly string[]).includes(s.status))
      throw new BadRequestError("This session is already finished.");
    const name = await supportDirectory.getUserName(staff.id);
    const wasRequested = s.status === "requested";
    await s.update({
      status: wasRequested ? "cancelled" : "ended",
      endedAt: new Date(),
      endedByName: name,
      endReason: wasRequested ? "Cancelled by support" : "Ended by support",
    });
    await this.log(
      s,
      "support",
      staff.id,
      name,
      wasRequested ? "cancelled" : "ended",
    );
    if (!wasRequested) {
      await notificationService.notify({
        userIds: await supportDirectory.getApproverIds(
          s.tenantId,
          s.locationId,
          "liveaccess.approve",
        ),
        tenantId: s.tenantId,
        eventKey: "live.ended",
        title: "The live support session ended",
        body: `${name} ended the session.`,
        link: s.ticketId ? `/app/support/${s.ticketId}` : "/app/support",
        entityType: "live_session",
        entityId: s.id,
      });
    }
    return this.ser(s);
  }

  async events(sessionId: string) {
    const rows = await LiveAccessEvent.findAll({
      where: { sessionId },
      order: [["createdAt", "ASC"]],
    });
    return rows.map((e) => ({
      id: e.id,
      actorType: e.actorType,
      actorName: e.actorName,
      event: e.event,
      detail: e.detail,
      createdAt: e.createdAt,
    }));
  }

  async allSessions(q: any) {
    await this.expireDue();
    const limit = Math.min(Math.max(Number(q.limit) || 30, 1), 100);
    const rows = await sequelize.query<any>(
      `SELECT s.*, ten.name AS tenantName
         FROM live_access_sessions s JOIN tenants ten ON ten.id = s.tenant_id
        ORDER BY s.requested_at DESC LIMIT :limit`,
      { replacements: { limit }, type: QueryTypes.SELECT },
    );
    return rows.map((r) => ({
      id: r.id,
      tenantId: r.tenant_id,
      tenantName: r.tenantName,
      ticketId: r.ticket_id,
      mode: r.mode,
      status: r.status,
      reason: r.reason,
      requestedByName: r.requested_by_name,
      decidedByName: r.decided_by_name,
      requestedAt: r.requested_at,
      endedAt: r.ended_at,
      endReason: r.end_reason,
    }));
  }

  /** Reserved for the live-viewer update: not available yet. */
  async start(): Promise<never> {
    throw new BadRequestError("Live streaming arrives in the next update.");
  }

  /* ---------------- client side ---------------- */

  private async assertCanApprove(a: ClientActor, s: LiveAccessSession) {
    if (s.tenantId !== a.tenantId) throw new NotFoundError("Session not found");
    if (a.role === "tenant_super_admin") return;
    const ok = await permissionsService.can(
      a.tenantId,
      a.role,
      "liveaccess.approve",
      a.id,
    );
    if (!ok)
      throw new ForbiddenError(
        "You don't have permission to approve live access.",
      );
    if (s.locationId && !a.locationIds.includes(s.locationId)) {
      throw new ForbiddenError("This request is for another branch.");
    }
  }

  async listForClient(a: ClientActor, q: any) {
    await this.expireDue(a.tenantId);
    const where: any = { tenantId: a.tenantId };
    if (a.role !== "tenant_super_admin") {
      const can = await permissionsService.can(
        a.tenantId,
        a.role,
        "liveaccess.approve",
        a.id,
      );
      if (!can) return { items: [], canApprove: false };
      if (a.locationIds.length)
        where.locationId = { [Op.or]: [null, { [Op.in]: a.locationIds }] };
    }
    if (q.ticketId) where.ticketId = String(q.ticketId);
    if (q.open === "1" || q.open === "true")
      where.status = { [Op.in]: [...OPEN] };
    const rows = await LiveAccessSession.findAll({
      where,
      order: [["requestedAt", "DESC"]],
      limit: 30,
    });
    return { items: rows.map((r) => this.ser(r)), canApprove: true };
  }

  async decide(
    a: ClientActor,
    sessionId: string,
    approve: boolean,
    noteRaw: unknown,
  ) {
    const s = await LiveAccessSession.findByPk(sessionId);
    if (!s) throw new NotFoundError("Session not found");
    await this.assertCanApprove(a, s);
    await this.expireDue(a.tenantId);
    await s.reload();
    if (s.status !== "requested") {
      throw new BadRequestError(
        s.status === "expired"
          ? "This request has expired. Ask support to send a new one."
          : "This request was already answered.",
      );
    }
    const name = await supportDirectory.getUserName(a.id);
    const now = new Date();
    const note = clip(noteRaw, 300) || null;
    await s.update({
      status: approve ? "approved" : "declined",
      decidedBy: a.id,
      decidedByName: name,
      decidedAt: now,
      decisionNote: note,
      approvedUntil: approve ? addMin(now, LIVE_REQUEST_VALID_MINUTES) : null,
      endedAt: approve ? null : now,
      endReason: approve ? null : "Declined by client",
      endedByName: approve ? null : name,
    });
    await this.log(s, "client", a.id, name, approve ? "approved" : "declined", {
      note,
    });
    await notificationService.notify({
      userIds: [s.requestedBy],
      tenantId: null,
      eventKey: approve ? "live.approved" : "live.declined",
      title: approve ? "Live access approved" : "Live access declined",
      body: `${name}${note ? `: ${note}` : ""}`,
      link: s.ticketId
        ? `/platform/support/${s.ticketId}`
        : "/platform/support",
      entityType: "live_session",
      entityId: s.id,
    });
    return this.ser(s);
  }

  /** The client's KILL SWITCH - works on an approved or running session. */
  async revoke(a: ClientActor, sessionId: string) {
    const s = await LiveAccessSession.findByPk(sessionId);
    if (!s) throw new NotFoundError("Session not found");
    await this.assertCanApprove(a, s);
    await this.expireDue(a.tenantId);
    await s.reload();
    if (s.status !== "approved" && s.status !== "active") {
      throw new BadRequestError(
        "There is nothing to stop - this session is not running.",
      );
    }
    const name = await supportDirectory.getUserName(a.id);
    await s.update({
      status: "revoked",
      endedAt: new Date(),
      endedByName: name,
      endReason: "Stopped by client",
    });
    await this.log(s, "client", a.id, name, "revoked");
    await notificationService.notify({
      userIds: [s.requestedBy],
      tenantId: null,
      eventKey: "live.client_ended",
      title: "The client stopped the live session",
      body: `${name} ended the session.`,
      link: s.ticketId
        ? `/platform/support/${s.ticketId}`
        : "/platform/support",
      entityType: "live_session",
      entityId: s.id,
    });
    return this.ser(s);
  }
}

export default new LiveAccessService();
