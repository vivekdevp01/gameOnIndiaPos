import SupportAuditLog from "../db/models/supportAuditLog";

/**
 * Append-only trail for the things that must always be answerable later:
 * "who downloaded that file?", "who revealed that licence key and when?".
 * Never stores secret values or file contents - only who / what / when.
 */
class SupportAuditService {
  async record(input: {
    tenantId: string;
    ticketId?: string | null;
    actorType: "support" | "client" | "system";
    actorId?: string | null;
    actorName: string;
    action: string;
    subjectType?: string;
    subjectId?: string;
    detail?: Record<string, unknown>;
  }) {
    try {
      await SupportAuditLog.create({
        tenantId: input.tenantId,
        ticketId: input.ticketId ?? null,
        actorType: input.actorType,
        actorId: input.actorId ?? null,
        actorName: input.actorName,
        action: input.action,
        subjectType: input.subjectType ?? null,
        subjectId: input.subjectId ?? null,
        detail: input.detail ?? null,
      });
    } catch (err) {
      // The audit must never block the real action, but a failure is loud in the log.
      console.error("[support-audit] failed:", (err as Error)?.message);
    }
  }

  async listForTicket(ticketId: string, limit = 50) {
    const rows = await SupportAuditLog.findAll({
      where: { ticketId },
      order: [["createdAt", "DESC"]],
      limit,
    });
    return rows.map((r) => ({
      id: r.id,
      actorType: r.actorType,
      actorName: r.actorName,
      action: r.action,
      subjectType: r.subjectType,
      subjectId: r.subjectId,
      detail: r.detail,
      createdAt: r.createdAt,
    }));
  }
}

export default new SupportAuditService();
