// src/services/appUpdate.service.ts
//
// The POS-facing half of auto-update:
//
//   check()    authenticated. "Which version may THIS store run right now?"
//              Decides from the policy (branch override > tenant), the
//              release status, the global pause switch and the device's
//              current version, records the device heartbeat, and - if an
//              update applies - returns a short-lived feed URL.
//   report()   authenticated. Download / install / failure telemetry.
//   feedYaml() NOT authenticated (the electron-updater download engine
//              cannot send our login token to R2); protected instead by a
//              20-minute signed ticket that names exactly one release.
//
// Nothing here ever writes to R2, and a failure here can never affect a
// sale: the POS treats every error as "no update right now".
import crypto from "crypto";
import jwt from "jsonwebtoken";
import { Op } from "sequelize";
import AppDevice from "../db/models/appDevice";
import AppRelease from "../db/models/appRelease";
import AppUpdateEvent from "../db/models/appUpdateEvent";
import AppUpdatePolicy, {
  locationScopeKey,
  tenantScopeKey,
} from "../db/models/appUpdatePolicy";
import AppUpdateSettings from "../db/models/appUpdateSettings";
import Location from "../db/models/location";
import Tenant from "../db/models/tenant";
import { UpdateCheckDTO, UpdateReportDTO } from "../dto/appUpdate.dto";
import { NotFoundError, UnauthorizedError } from "../utils/errors/app.error";
import { compareVersions } from "../utils/semver.util";
import r2Storage from "./r2Storage.service";

const TICKET_TTL_SEC = 20 * 60;
const DOWNLOAD_LINK_TTL_SEC = 30 * 60;
const DEFAULT_CHECK_SEC = 4 * 60 * 60;
const EVENT_RETENTION_DAYS = 90;

interface Requester {
  id: string;
  tenantId: string | null;
  role: string;
  scopeLevel: "platform" | "tenant" | "location";
  locationIds: string[];
}

// A ticket must NOT be usable as a login token (same JWT_SECRET would make
// that possible), so it is signed with a key derived from it for this one job.
function ticketKey(): Buffer {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error("JWT_SECRET is not set");
  return crypto
    .createHmac("sha256", secret)
    .update("gameon-app-update-ticket-v1")
    .digest();
}

interface TicketPayload {
  typ: "app-update";
  rid: string;
  ver: string;
  tid: string;
  did: string;
}

export interface EffectivePolicy {
  source: "location" | "tenant" | "none";
  hold: boolean;
  releaseId: string | null;
  allowDowngrade: boolean;
  minRequiredVersion: string | null;
}

/**
 * Branch override beats tenant. A branch row that only sets a minimum
 * version inherits everything else from the tenant. A branch HOLD freezes
 * just that branch; a tenant HOLD freezes every branch that has no
 * explicit version of its own.
 */
export function effectivePolicy(
  tenantRow: AppUpdatePolicy | null | undefined,
  locationRow: AppUpdatePolicy | null | undefined,
): EffectivePolicy {
  const min =
    locationRow?.minRequiredVersion ?? tenantRow?.minRequiredVersion ?? null;
  if (locationRow?.hold) {
    return {
      source: "location",
      hold: true,
      releaseId: null,
      allowDowngrade: false,
      minRequiredVersion: min,
    };
  }
  if (locationRow?.allowedReleaseId) {
    return {
      source: "location",
      hold: false,
      releaseId: locationRow.allowedReleaseId,
      allowDowngrade: !!locationRow.allowDowngrade,
      minRequiredVersion: min,
    };
  }
  if (tenantRow?.hold) {
    return {
      source: "tenant",
      hold: true,
      releaseId: null,
      allowDowngrade: false,
      minRequiredVersion: min,
    };
  }
  if (tenantRow?.allowedReleaseId) {
    return {
      source: "tenant",
      hold: false,
      releaseId: tenantRow.allowedReleaseId,
      allowDowngrade: !!tenantRow.allowDowngrade,
      minRequiredVersion: min,
    };
  }
  return {
    source: "none",
    hold: false,
    releaseId: null,
    allowDowngrade: false,
    minRequiredVersion: min,
  };
}

export type CheckReason =
  | "update_available"
  | "downgrade_available"
  | "up_to_date"
  | "no_policy"
  | "hold"
  | "paused"
  | "ahead_of_policy"
  | "release_unavailable"
  | "beta_not_allowed"
  | "unsupported_platform"
  | "no_tenant";

export interface CheckResult {
  updateAvailable: boolean;
  reason: CheckReason;
  direction: "upgrade" | "downgrade" | "none";
  current: string;
  forced: boolean;
  minRequiredVersion: string | null;
  target: null | {
    version: string;
    releaseNotes: string | null;
    sizeBytes: number;
    releasedAt: string | null;
    isDbChange: boolean;
  };
  feedUrl: string | null;
  ticketExpiresAt: string | null;
  paused: boolean;
  pausedReason: string | null;
  checkAfterSec: number;
}

class AppUpdateService {
  // ------------------------------------------------------------ helpers
  private async resolveLocationId(user: Requester, requested?: string | null) {
    let loc = requested || null;
    if (user.scopeLevel === "location") {
      if (loc && !user.locationIds.includes(loc)) loc = null;
      if (!loc && user.locationIds.length === 1) loc = user.locationIds[0];
    }
    if (loc && user.tenantId) {
      const ok = await Location.findOne({
        attributes: ["id"],
        where: { id: loc, tenantId: user.tenantId },
      } as any);
      if (!ok) loc = null;
    }
    return loc;
  }

  private async recordHeartbeat(
    user: Requester,
    body: UpdateCheckDTO,
    locationId: string | null,
  ) {
    try {
      const tenantId = user.tenantId!;
      const now = new Date();
      const prev = await AppDevice.findOne({
        where: { tenantId, deviceId: body.deviceId },
      });
      if (!prev) {
        await AppDevice.create({
          tenantId,
          deviceId: body.deviceId,
          locationId,
          appVersion: body.currentVersion,
          platform: body.platform ?? null,
          arch: body.arch ?? null,
          osVersion: body.osVersion ?? null,
          updateStatus: body.updateStatus ?? "idle",
          lastError: body.lastError ?? null,
          lastUserId: user.id,
          firstSeenAt: now,
          lastSeenAt: now,
        });
        await AppUpdateEvent.create({
          tenantId,
          locationId,
          deviceId: body.deviceId,
          event: "first_seen",
          fromVersion: null,
          toVersion: body.currentVersion,
          message: null,
        });
      } else {
        const changed = prev.appVersion !== body.currentVersion;
        await prev.update({
          locationId: locationId ?? prev.locationId,
          appVersion: body.currentVersion,
          platform: body.platform ?? prev.platform,
          arch: body.arch ?? prev.arch,
          osVersion: body.osVersion ?? prev.osVersion,
          updateStatus: body.updateStatus ?? "idle",
          lastError: body.lastError ?? null,
          lastUserId: user.id,
          lastSeenAt: now,
        });
        if (changed) {
          await AppUpdateEvent.create({
            tenantId,
            locationId,
            deviceId: body.deviceId,
            event: "version_changed",
            fromVersion: prev.appVersion,
            toVersion: body.currentVersion,
            message: null,
          });
        }
      }
      // Cheap housekeeping: ~2% of check-ins trim old telemetry.
      if (Math.random() < 0.02) {
        const cutoff = new Date(Date.now() - EVENT_RETENTION_DAYS * 86_400_000);
        AppUpdateEvent.destroy({
          where: { createdAt: { [Op.lt]: cutoff } },
        }).catch(() => {});
      }
    } catch (err: any) {
      // A heartbeat problem must never block the update decision.
      console.error("[app-update] heartbeat failed:", err?.message);
    }
  }

  private result(
    partial: Partial<CheckResult> & Pick<CheckResult, "reason" | "current">,
  ): CheckResult {
    return {
      updateAvailable: false,
      direction: "none",
      forced: false,
      minRequiredVersion: null,
      target: null,
      feedUrl: null,
      ticketExpiresAt: null,
      paused: false,
      pausedReason: null,
      checkAfterSec: DEFAULT_CHECK_SEC,
      ...partial,
    };
  }

  // -------------------------------------------------------------- check
  async check(
    user: Requester,
    body: UpdateCheckDTO,
    publicBase: string,
  ): Promise<CheckResult> {
    const current = body.currentVersion;

    if (!user.tenantId) return this.result({ reason: "no_tenant", current });

    const platform = (body.platform || "win32").toLowerCase();
    if (platform !== "win32" && platform !== "win") {
      return this.result({ reason: "unsupported_platform", current });
    }

    const locationId = await this.resolveLocationId(user, body.locationId);
    await this.recordHeartbeat(user, body, locationId);

    const settings = await AppUpdateSettings.findByPk(1);
    if (settings?.paused) {
      return this.result({
        reason: "paused",
        current,
        paused: true,
        pausedReason: settings.pausedReason ?? null,
        checkAfterSec: 60 * 60,
      });
    }

    const keys = [tenantScopeKey(user.tenantId)];
    if (locationId) keys.push(locationScopeKey(locationId));
    const rows = await AppUpdatePolicy.findAll({ where: { scopeKey: keys } });
    const eff = effectivePolicy(
      rows.find((r) => r.scopeKey === tenantScopeKey(user.tenantId!)),
      locationId
        ? rows.find((r) => r.scopeKey === locationScopeKey(locationId))
        : undefined,
    );

    if (eff.hold) {
      return this.result({ reason: "hold", current, minRequiredVersion: null });
    }
    if (!eff.releaseId) {
      return this.result({ reason: "no_policy", current });
    }

    const release = await AppRelease.findByPk(eff.releaseId);
    if (!release || release.status !== "published") {
      return this.result({ reason: "release_unavailable", current });
    }
    if (release.channel === "beta") {
      const tenant = await Tenant.findByPk(user.tenantId);
      if (!tenant?.isInternal)
        return this.result({ reason: "beta_not_allowed", current });
    }

    const cmp = compareVersions(release.version, current); // target vs current
    if (cmp === 0) {
      return this.result({
        reason: "up_to_date",
        current,
        minRequiredVersion: eff.minRequiredVersion,
      });
    }
    if (cmp < 0 && !eff.allowDowngrade) {
      // Installed version is newer than the allowed one but nobody asked for
      // a rollback (e.g. the owner's own dev PC). Never downgrade silently.
      return this.result({
        reason: "ahead_of_policy",
        current,
        minRequiredVersion: eff.minRequiredVersion,
      });
    }

    const direction: "upgrade" | "downgrade" =
      cmp > 0 ? "upgrade" : "downgrade";
    // Forced only when it is a real upgrade that satisfies the minimum -
    // never force a store onto a version that does not meet the requirement.
    const forced =
      direction === "upgrade" &&
      !!eff.minRequiredVersion &&
      compareVersions(current, eff.minRequiredVersion) < 0 &&
      compareVersions(release.version, eff.minRequiredVersion) >= 0;

    const ticket = jwt.sign(
      {
        typ: "app-update",
        rid: release.id,
        ver: release.version,
        tid: user.tenantId,
        did: body.deviceId,
      } as TicketPayload,
      ticketKey(),
      { algorithm: "HS256", expiresIn: TICKET_TTL_SEC },
    );

    return this.result({
      updateAvailable: true,
      reason:
        direction === "upgrade" ? "update_available" : "downgrade_available",
      direction,
      current,
      forced,
      minRequiredVersion: eff.minRequiredVersion,
      target: {
        version: release.version,
        releaseNotes: release.releaseNotes,
        sizeBytes: Number(release.sizeBytes),
        releasedAt:
          (release.publishedAt ?? release.createdAt)?.toISOString() ?? null,
        isDbChange: !!release.isDbChange,
      },
      feedUrl: `${publicBase}/api/v1/updates/feed/${ticket}`,
      ticketExpiresAt: new Date(
        Date.now() + TICKET_TTL_SEC * 1000,
      ).toISOString(),
      checkAfterSec: forced
        ? 5 * 60
        : body.updateStatus === "failed"
          ? 30 * 60
          : DEFAULT_CHECK_SEC,
    });
  }

  // ------------------------------------------------------------- report
  async report(user: Requester, body: UpdateReportDTO) {
    if (!user.tenantId) return { recorded: false };
    const locationId = await this.resolveLocationId(user, body.locationId);
    await AppUpdateEvent.create({
      tenantId: user.tenantId,
      locationId,
      deviceId: body.deviceId,
      event: body.event,
      fromVersion: body.fromVersion ?? null,
      toVersion: body.toVersion ?? null,
      message: body.message ? body.message.slice(0, 400) : null,
    });
    const status =
      body.event === "download_started"
        ? "downloading"
        : body.event === "downloaded"
          ? "ready"
          : body.event === "install_started"
            ? "installing"
            : body.event === "failed"
              ? "failed"
              : "idle";
    await AppDevice.update(
      {
        updateStatus: status,
        lastError:
          body.event === "failed"
            ? (body.message ?? "unknown error").slice(0, 300)
            : null,
        lastSeenAt: new Date(),
      },
      { where: { tenantId: user.tenantId, deviceId: body.deviceId } },
    );
    return { recorded: true };
  }

  // --------------------------------------------------------------- feed
  /**
   * latest.yml for electron-updater's "generic" provider. The installer URL
   * inside it is an absolute, short-lived R2 link, so the download engine
   * never needs credentials and the bucket stays private.
   *
   * NOTE: the ticket is in the URL PATH on purpose. electron-updater copies
   * the feed URL's query string onto every file URL it resolves, which would
   * corrupt the signed R2 link's own query.
   */
  async feedYaml(ticket: string): Promise<string> {
    let payload: TicketPayload;
    try {
      payload = jwt.verify(ticket, ticketKey(), {
        algorithms: ["HS256"],
      }) as TicketPayload;
    } catch {
      throw new UnauthorizedError(
        "This update link has expired. The app will ask again.",
      );
    }
    if (payload.typ !== "app-update" || !payload.rid) {
      throw new UnauthorizedError("Invalid update link");
    }

    const release = await AppRelease.findByPk(payload.rid);
    if (!release || release.status !== "published") {
      throw new NotFoundError("This update is no longer available");
    }

    const url = await r2Storage.presignGet(
      release.r2Key,
      DOWNLOAD_LINK_TTL_SEC,
      release.fileName,
    );
    const q = (s: string) => JSON.stringify(s); // JSON string == valid YAML scalar
    const releasedAt = (
      release.publishedAt ??
      release.createdAt ??
      new Date()
    ).toISOString();

    const lines = [
      `version: ${release.version}`,
      `files:`,
      `  - url: ${q(url)}`,
      `    sha512: ${q(release.sha512)}`,
      `    size: ${Number(release.sizeBytes)}`,
      `path: ${q(release.fileName)}`,
      `sha512: ${q(release.sha512)}`,
      `releaseDate: ${q(releasedAt)}`,
    ];
    if (release.releaseNotes)
      lines.push(`releaseNotes: ${q(release.releaseNotes)}`);
    return lines.join("\n") + "\n";
  }
}

export default new AppUpdateService();
