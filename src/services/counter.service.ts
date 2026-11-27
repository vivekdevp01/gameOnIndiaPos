// src/services/counter.service.ts
//
// Managing registered counters after they exist: list, rename, remove
// (deactivate), move to another branch, the company summary, the platform-wide
// fleet view and the "monitor" report. Who may do what:
//
//   platform admin    any company (always names the company)
//   owner / controller  every branch of their company   (scopeLevel "tenant")
//   store manager     only their own branch(es)         (scopeLevel "location")
//   auditor           can look (the router lets read-only roles do GET only)
//
// Removing a counter is always a "soft" action: the record and its history
// stay, the computer stops working at once and its sessions end.
import { Op } from "sequelize";
import Counter from "../db/models/counter";
import Location from "../db/models/location";
import Tenant from "../db/models/tenant";
import User from "../db/models/user";
import counterGuard from "./counterGuard.service";
import counterSettings from "./counterSettings.service";
import counterPairing, { Actor } from "./counterPairing.service";
import auditLogService from "./auditLog.service";
import { CounterError } from "../utils/counterError";
import {
  BadRequestError,
  ForbiddenError,
  NotFoundError,
} from "../utils/errors/app.error";

const REASONS = [
  "lost_stolen",
  "replaced",
  "not_in_use",
  "suspicious",
  "other",
];
const STALE_DAYS = 60;
const ONLINE_MS = 5 * 60_000;

function cleanName(v: unknown): string {
  const s = String(v ?? "")
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!s)
    throw new BadRequestError("Give the computer a name, like 'Counter 1'");
  return s.slice(0, 80);
}

class CounterService {
  // May this actor manage THIS counter?
  private assertScope(actor: Actor, c: Counter) {
    if (actor.role === "platform_admin") return;
    if (!actor.tenantId || c.tenantId !== actor.tenantId) {
      throw new NotFoundError("Computer not found"); // never confirm another company's id
    }
    if (actor.scopeLevel === "tenant") return;
    if (!actor.locationIds.includes(c.locationId)) {
      throw new ForbiddenError("This computer belongs to another branch.");
    }
  }

  private async load(actor: Actor, id: string): Promise<Counter> {
    if (!/^[0-9a-f-]{36}$/i.test(String(id)))
      throw new NotFoundError("Computer not found");
    const c = await Counter.findByPk(id);
    if (!c) throw new NotFoundError("Computer not found");
    this.assertScope(actor, c);
    return c;
  }

  private shape(
    c: Counter,
    locName: Record<string, string>,
    creator: Record<string, string>,
  ) {
    const seen = c.lastSeenAt ? c.lastSeenAt.getTime() : 0;
    const ref = seen || c.createdAt.getTime();
    return {
      id: c.id,
      name: c.name,
      status: c.status,
      locationId: c.locationId,
      locationName: locName[c.locationId] || null,
      hostname: c.hostname,
      os: c.osInfo,
      appVersion: c.appVersion,
      lastIp: c.lastIp,
      lastSeenAt: c.lastSeenAt,
      online: c.status === "active" && Date.now() - seen < ONLINE_MS,
      stale:
        c.status === "active" && Date.now() - ref > STALE_DAYS * 24 * 3600_000,
      activatedAt: c.createdAt,
      activatedBy: c.createdBy ? creator[c.createdBy] || null : null,
      activatedVia: c.approvedVia,
      revokedAt: c.revokedAt,
      revokedReason: c.revokedReason,
    };
  }

  async list(
    actor: Actor,
    q: { tenantId?: unknown; locationId?: unknown; status?: unknown },
  ) {
    const tenantId = counterPairing.resolveTenant(actor, q.tenantId);
    const where: any = { tenantId };
    const status = String(q.status ?? "active");
    if (status === "active" || status === "revoked") where.status = status;
    if (q.locationId) where.locationId = String(q.locationId);
    if (actor.role !== "platform_admin" && actor.scopeLevel !== "tenant") {
      where.locationId = where.locationId
        ? actor.locationIds.includes(where.locationId)
          ? where.locationId
          : "-"
        : { [Op.in]: actor.locationIds.length ? actor.locationIds : ["-"] };
    }
    const rows = await Counter.findAll({
      where,
      order: [["createdAt", "DESC"]],
      limit: 500,
    });
    const locs = await Location.findAll({
      where: { tenantId } as any,
      attributes: ["id", "name"],
    });
    const locName: Record<string, string> = {};
    for (const l of locs) locName[l.id] = (l as any).name;
    const ids = Array.from(
      new Set(rows.map((r) => r.createdBy).filter(Boolean) as string[]),
    );
    const creator: Record<string, string> = {};
    if (ids.length) {
      const us = await User.findAll({
        where: { id: ids },
        attributes: ["id", "name"],
        paranoid: false,
      } as any);
      for (const u of us) creator[u.id] = u.name;
    }
    const allowed = await counterPairing.allowedLocations(actor, tenantId);
    return {
      counters: rows.map((r) => this.shape(r, locName, creator)),
      limits: await counterPairing.limitSummary(
        tenantId,
        allowed.map((l) => l.id),
      ),
      locations: allowed,
    };
  }

  // The company's counter settings as the owner may see them (read only).
  async summary(actor: Actor, tenantIdParam: unknown) {
    const tenantId = counterPairing.resolveTenant(actor, tenantIdParam);
    const p = await counterSettings.policy(tenantId);
    const active = await counterSettings.activeCount(tenantId);
    return {
      mode: p.mode,
      configuredMode: p.configuredMode,
      enforceFrom: p.enforceFrom,
      inGrace: p.inGrace,
      cashierWebLogin: p.cashierWebLogin,
      maxPerBranch: p.maxPerBranch,
      maxTotal: p.maxTotal,
      isInternal: p.isInternal,
      activeCounters: active,
    };
  }

  private async audit(
    actor: Actor,
    c: Counter,
    summary: string,
    meta: Record<string, unknown>,
    ip: string | null,
  ) {
    await auditLogService.log({
      tenantId: c.tenantId,
      locationId: c.locationId,
      actorId: actor.id,
      actorName: actor.name ?? null,
      actorRole: actor.role,
      action: "update",
      entityType: "counter",
      entityId: c.id,
      summary,
      meta,
      ipAddress: ip,
    });
  }

  async rename(actor: Actor, id: string, name: unknown, ip: string | null) {
    const c = await this.load(actor, id);
    if (c.status !== "active")
      throw new BadRequestError("This computer was already removed");
    const next = cleanName(name);
    const before = c.name;
    await c.update({ name: next, updatedAt: new Date() });
    counterGuard.dropCache(c.id);
    await this.audit(
      actor,
      c,
      `Renamed computer "${before}" to "${next}"`,
      { before, after: next },
      ip,
    );
    return { id: c.id, name: c.name };
  }

  // Remove ("deactivate") a computer: it stops working immediately, its sessions
  // end, its slot is free again. The record stays for the history.
  async revoke(actor: Actor, id: string, reason: unknown, ip: string | null) {
    const c = await this.load(actor, id);
    if (c.status === "revoked")
      return { id: c.id, status: "revoked", endedSessions: 0 };
    const why = REASONS.includes(String(reason)) ? String(reason) : "other";
    await c.update({
      status: "revoked",
      revokedAt: new Date(),
      revokedBy: actor.id,
      revokedReason: why,
      updatedAt: new Date(),
    });
    counterGuard.dropCache(c.id);
    const ended = await counterGuard.endSessionsOf(c.id, actor.id);
    await this.audit(
      actor,
      c,
      `Removed computer "${c.name}" (${why.replace("_", " ")})`,
      { reason: why, endedSessions: ended },
      ip,
    );
    return { id: c.id, status: "revoked", endedSessions: ended };
  }

  // Move to another branch. Owners / controllers / platform only, with the
  // password re-asked by the caller (stepUp) - a manager cannot park a
  // computer in someone else's branch.
  async move(actor: Actor, id: string, locationId: unknown, ip: string | null) {
    if (actor.role !== "platform_admin" && actor.scopeLevel !== "tenant") {
      throw new ForbiddenError(
        "Only an owner can move a computer to another branch.",
      );
    }
    const c = await this.load(actor, id);
    if (c.status !== "active")
      throw new BadRequestError("This computer was already removed");
    const dest = String(locationId ?? "");
    const allowed = await counterPairing.allowedLocations(actor, c.tenantId);
    const loc = allowed.find((l) => l.id === dest);
    if (!loc) throw new ForbiddenError("You cannot move it to that branch");
    if (dest === c.locationId) return { id: c.id, locationId: dest };

    const policy = await counterSettings.policy(c.tenantId);
    if (policy.maxPerBranch !== null) {
      const inDest = await counterSettings.activeCount(c.tenantId, dest);
      if (inDest + 1 > policy.maxPerBranch) {
        throw new CounterError(
          409,
          "LIMIT_BRANCH",
          `${loc.name} already has ${inDest} of ${policy.maxPerBranch} allowed computers.`,
          { limit: policy.maxPerBranch, used: inDest },
        );
      }
    }
    const from = c.locationId;
    await c.update({ locationId: dest, updatedAt: new Date() });
    counterGuard.dropCache(c.id);
    // people signed in here belong to the old branch: they sign in again
    const ended = await counterGuard.endSessionsOf(c.id, actor.id);
    await this.audit(
      actor,
      c,
      `Moved computer "${c.name}" to ${loc.name}`,
      { from, to: dest, endedSessions: ended },
      ip,
    );
    return { id: c.id, locationId: dest, endedSessions: ended };
  }

  // Platform admin: every company at a glance (versions, last seen).
  async fleet(opts: { tenantId?: unknown; staleOnly?: unknown }) {
    const where: any = { status: "active" };
    if (opts.tenantId) where.tenantId = String(opts.tenantId);
    const rows = await Counter.findAll({
      where,
      order: [["lastSeenAt", "DESC"]],
      limit: 2000,
    });
    const tenantIds = Array.from(new Set(rows.map((r) => r.tenantId)));
    const tenants = tenantIds.length
      ? await Tenant.findAll({
          where: { id: tenantIds },
          attributes: ["id", "name", "slug", "isInternal"],
        })
      : [];
    const tName: Record<string, any> = {};
    for (const t of tenants) tName[t.id] = t;
    const locs = tenantIds.length
      ? await Location.findAll({
          where: { tenantId: tenantIds } as any,
          attributes: ["id", "name"],
        })
      : [];
    const locName: Record<string, string> = {};
    for (const l of locs) locName[l.id] = (l as any).name;
    let out = rows.map((r) => ({
      ...this.shape(r, locName, {}),
      tenantId: r.tenantId,
      tenantName: tName[r.tenantId]?.name ?? null,
      tenantSlug: tName[r.tenantId]?.slug ?? null,
      internal: !!tName[r.tenantId]?.isInternal,
    }));
    if (opts.staleOnly === "1" || opts.staleOnly === true)
      out = out.filter((x) => x.stale);
    const versions: Record<string, number> = {};
    for (const o of out)
      versions[o.appVersion || "unknown"] =
        (versions[o.appVersion || "unknown"] || 0) + 1;
    return { total: out.length, versions, counters: out };
  }

  // What "monitor" mode shows: desktop sign-ins that came from a computer that
  // is not registered - the to-do list before switching a company to enforce.
  async monitorReport(
    actor: Actor,
    tenantIdParam: unknown,
    daysParam: unknown,
  ) {
    const tenantId = counterPairing.resolveTenant(actor, tenantIdParam);
    const days = Math.min(60, Math.max(1, Number(daysParam) || 14));
    const sessions = await counterGuard.unregisteredDesktopSessions(
      tenantId,
      days,
    );
    const groups = new Map<
      string,
      {
        ip: string | null;
        label: string | null;
        sessions: number;
        people: Set<string>;
        lastSeenAt: Date;
      }
    >();
    for (const s of sessions) {
      const k = `${s.ipAddress || "?"}|${s.deviceLabel || ""}`;
      const g = groups.get(k) || {
        ip: s.ipAddress,
        label: s.deviceLabel,
        sessions: 0,
        people: new Set<string>(),
        lastSeenAt: s.lastSeenAt,
      };
      g.sessions += 1;
      g.people.add(s.userId);
      if (s.lastSeenAt > g.lastSeenAt) g.lastSeenAt = s.lastSeenAt;
      groups.set(k, g);
    }
    const p = await counterSettings.policy(tenantId);
    return {
      days,
      mode: p.mode,
      registeredCounters: await counterSettings.activeCount(tenantId),
      unregisteredSessions: sessions.length,
      computers: Array.from(groups.values())
        .map((g) => ({
          ip: g.ip,
          label: g.label,
          sessions: g.sessions,
          people: g.people.size,
          lastSeenAt: g.lastSeenAt,
        }))
        .sort((a, b) => b.lastSeenAt.getTime() - a.lastSeenAt.getTime()),
    };
  }
}

export default new CounterService();
