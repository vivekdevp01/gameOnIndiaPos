import { Op } from "sequelize";
import Device from "../db/models/device";
import redis from "../config/redis";
import auditLogService from "./auditLog.service";
import { BadRequestError } from "../utils/errors/app.error";
import { splitRebootable } from "./cardOps.logic";
import type { BulkRebootDTO } from "../dto/cardOps.dto";

interface Actor {
  tenantId: string;
  userId: string;
  role: string;
  locationIds: string[];
}

/**
 * Bulk reader restart. Uses the SAME flag the single-device restart already
 * uses (rebootRequestedAt / rebootSentAt) - the reader gateway delivers it on
 * the next GET_BPARAM exactly like today. No firmware / reader change.
 */
class DeviceBulkRebootService {
  private scopeWhere(actor: Actor, locationId?: string) {
    const where: any = { tenantId: actor.tenantId };
    if (actor.role === "tenant_super_admin") {
      if (locationId) where.locationId = locationId;
    } else {
      const mine = actor.locationIds ?? [];
      if (!mine.length) throw new BadRequestError("No branch assigned to you");
      if (locationId) {
        if (!mine.includes(locationId))
          throw new BadRequestError(
            "You can only restart readers of your own branch",
          );
        where.locationId = locationId;
      } else where.locationId = { [Op.in]: mine };
    }
    return where;
  }

  async requestBulkReboot(actor: Actor, dto: BulkRebootDTO) {
    const where = this.scopeWhere(actor, dto.locationId);
    const selected = !!dto.deviceIds?.length;
    if (selected) where.id = { [Op.in]: [...new Set(dto.deviceIds!)] };

    const rows = await Device.findAll({ where });
    const notFound = selected
      ? [...new Set(dto.deviceIds!)].filter(
          (id) => !rows.some((r) => r.id === id),
        )
      : [];

    // "Reboot all" only touches ACTIVE devices; a hand-picked list is honoured
    // as long as the device has a reader id.
    const { ok, skipped } = splitRebootable(
      rows.map((r) => ({
        id: r.id,
        name: r.name,
        deviceId: r.deviceId ?? null,
        locationId: r.locationId,
        status: (r as any).status,
      })),
      { onlyActive: !selected },
    );

    if (!ok.length) {
      return { requested: 0, requestedIds: [], skipped, notFound };
    }

    const now = new Date();
    await Device.update({ rebootRequestedAt: now, rebootSentAt: null } as any, {
      where: { tenantId: actor.tenantId, id: { [Op.in]: ok.map((d) => d.id) } },
    });
    await Promise.all(
      ok.map((d) => redis.del(`reader:device:${d.deviceId}`).catch(() => {})),
    );

    await auditLogService.log({
      tenantId: actor.tenantId,
      locationId: dto.locationId ?? ok[0].locationId,
      actorId: actor.userId,
      actorRole: actor.role,
      action: "update",
      entityType: "device",
      entityId: ok[0].id,
      summary:
        `Bulk reboot requested for ${ok.length} reader(s)${selected ? " (selected)" : " (all)"}`.slice(
          0,
          300,
        ),
      meta: {
        event: "device_bulk_reboot_requested",
        mode: selected ? "selected" : "all",
        deviceIds: ok.map((d) => d.id),
        skipped,
      },
    });

    return {
      requested: ok.length,
      requestedIds: ok.map((d) => d.id),
      skipped,
      notFound,
    };
  }

  async cancelBulkReboot(actor: Actor, deviceIds: string[]) {
    const where = this.scopeWhere(actor);
    where.id = { [Op.in]: [...new Set(deviceIds)] };
    const rows = await Device.findAll({ where });
    if (!rows.length) return { cancelled: 0 };
    await Device.update(
      { rebootRequestedAt: null, rebootSentAt: null } as any,
      {
        where: {
          tenantId: actor.tenantId,
          id: { [Op.in]: rows.map((r) => r.id) },
        },
      },
    );
    await Promise.all(
      rows.map((d) => redis.del(`reader:device:${d.deviceId}`).catch(() => {})),
    );
    await auditLogService.log({
      tenantId: actor.tenantId,
      locationId: rows[0].locationId,
      actorId: actor.userId,
      actorRole: actor.role,
      action: "update",
      entityType: "device",
      entityId: rows[0].id,
      summary: `Bulk reboot cancelled for ${rows.length} reader(s)`.slice(
        0,
        300,
      ),
      meta: {
        event: "device_bulk_reboot_cancelled",
        deviceIds: rows.map((r) => r.id),
      },
    });
    return { cancelled: rows.length };
  }
}

export default new DeviceBulkRebootService();
