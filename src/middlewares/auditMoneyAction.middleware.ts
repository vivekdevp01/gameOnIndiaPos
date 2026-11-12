import { Request, Response, NextFunction } from "express";
import auditLogService from "../services/auditLog.service";
import User from "../db/models/user";
import type { AuditAction } from "../db/models/auditLog";

// Money Audit: records WHO did a money-related action, after it succeeded.
//
// Put it on a route BEFORE the handler:
//   router.post("/adjustment", authorize(...), auditMoney({...}), handler)
// It never blocks or changes the request: the snapshot and the log are
// both wrapped in try/catch, and the log is written only after the
// response went out with a 2xx status.
//
// Reversals, resets, recycles, payment-mode edits and recharges are NOT
// logged here - those already store who/when/why on their own tables and
// the Money Audit feed reads them straight from there.
export interface AuditMoneyOptions {
  entityType: string; // e.g. "money.expense"
  action: AuditAction;
  // Optional: read the "before" state (e.g. the expense about to be deleted).
  snapshot?: (req: Request) => Promise<Record<string, unknown> | null>;
  // Build the one-line summary + extra detail shown in the Money Audit page.
  describe: (ctx: {
    req: Request;
    before: Record<string, unknown> | null;
    body: any;
  }) => {
    summary: string;
    amount?: number | null;
    reason?: string | null;
    locationId?: string | null;
    entityId?: string | null;
    extra?: Record<string, unknown>;
  };
}

export function auditMoney(opts: AuditMoneyOptions) {
  return async (req: Request, res: Response, next: NextFunction) => {
    let before: Record<string, unknown> | null = null;
    try {
      if (opts.snapshot) before = await opts.snapshot(req);
    } catch {
      before = null;
    }

    res.on("finish", () => {
      if (res.statusCode >= 300) return;
      void (async () => {
        try {
          const user = req.user;
          if (!user?.tenantId) return;
          const d = opts.describe({ req, before, body: req.body || {} });
          let actorName: string | null = null;
          try {
            const u = await User.findByPk(user.id, { attributes: ["name"] });
            actorName = (u as any)?.name ?? null;
          } catch {
            actorName = null;
          }
          await auditLogService.log({
            tenantId: user.tenantId,
            locationId:
              d.locationId ?? (req.body?.locationId as string) ?? null,
            actorId: user.id,
            actorName,
            actorRole: user.role,
            action: opts.action,
            entityType: opts.entityType,
            entityId: d.entityId ?? (req.params?.id as string) ?? null,
            summary: d.summary,
            meta: {
              amount: d.amount ?? null,
              reason: d.reason ?? null,
              before,
              ...(d.extra || {}),
            },
            ipAddress: req.ip,
          } as any);
        } catch {
          /* auditing must never affect the request */
        }
      })();
    });
    next();
  };
}
