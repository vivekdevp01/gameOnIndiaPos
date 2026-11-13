// src/services/appRelease.service.ts
//
// The platform-admin half of auto-update: registering releases that were
// uploaded to R2, deciding which tenant / branch runs which version,
// rollback, forced minimum version, the global pause switch, the device
// overview, safe deletion of old releases, and the audit trail.
//
// Every state-changing call writes an app_release_audit row. Every call that
// could race with another (assign vs delete vs publish) locks the release row
// inside one transaction, so the two can never both win.
import { Op, Transaction } from "sequelize";
import AppDevice from "../db/models/appDevice";
import AppRelease from "../db/models/appRelease";
import AppReleaseAudit from "../db/models/appReleaseAudit";
import AppUpdateEvent from "../db/models/appUpdateEvent";
import AppUpdatePolicy, {
  locationScopeKey,
  tenantScopeKey,
} from "../db/models/appUpdatePolicy";
import AppUpdateSettings from "../db/models/appUpdateSettings";
import Location from "../db/models/location";
import sequelize from "../db/models/sequelize";
import Tenant from "../db/models/tenant";
import { PolicyDTO } from "../dto/appUpdate.dto";
import {
  BadRequestError,
  ConflictError,
  NotFoundError,
} from "../utils/errors/app.error";
import { compareVersions, isValidVersion } from "../utils/semver.util";
import { effectivePolicy } from "./appUpdate.service";
import r2Storage, { installerKey } from "./r2Storage.service";
import { isR2Configured } from "../config/r2.config";

const STALE_DAYS = 7;
const DEVICE_RECENT_DAYS = 14;
const KEEP_STABLE = 3;
const KEEP_BETA = 1;
const DOWNLOAD_LINK_TTL_SEC = 15 * 60;

const daysAgo = (n: number) => new Date(Date.now() - n * 86_400_000);

function plainRelease(r: AppRelease) {
  const j: any = r.toJSON();
  j.sizeBytes = Number(j.sizeBytes);
  return j;
}

class AppReleaseService {
  private async audit(
    actorId: string | null,
    action: string,
    f: {
      releaseId?: string | null;
      tenantId?: string | null;
      locationId?: string | null;
      details?: object | null;
    },
    transaction?: Transaction,
  ) {
    try {
      await AppReleaseAudit.create(
        {
          actorId,
          action,
          releaseId: f.releaseId ?? null,
          tenantId: f.tenantId ?? null,
          locationId: f.locationId ?? null,
          details: f.details ?? null,
        },
        { transaction },
      );
    } catch (err: any) {
      // An audit hiccup must not undo a successful operation.
      console.error("[app-release] audit write failed:", err?.message);
    }
  }

  // ------------------------------------------------------------ storage
  async storage() {
    if (!isR2Configured()) {
      return { configured: false as const };
    }
    const u = await r2Storage.usage();
    return { configured: true as const, ...u };
  }

  // --------------------------------------------------------------- scan
  /** Folders in R2 that are not registered yet, each with its manifest or the reason it is unusable. */
  async scan() {
    const folders = await r2Storage.listVersionFolders();
    const known = new Set(
      (await AppRelease.findAll({ attributes: ["version"] })).map(
        (r) => r.version,
      ),
    );
    const out: any[] = [];
    for (const v of folders.filter((f) => !known.has(f)).slice(0, 50)) {
      if (!isValidVersion(v)) {
        out.push({
          version: v,
          ready: false,
          error: "Folder name is not a valid version (expected e.g. 1.5.1)",
        });
        continue;
      }
      try {
        const m = await r2Storage.readManifest(v);
        if (!m)
          out.push({
            version: v,
            ready: false,
            error: "manifest.json missing - the upload did not finish",
          });
        else out.push({ version: v, ready: true, manifest: m });
      } catch (e: any) {
        out.push({
          version: v,
          ready: false,
          error: e?.message ?? "Unreadable manifest",
        });
      }
    }
    return out.sort((a, b) =>
      isValidVersion(a.version) && isValidVersion(b.version)
        ? compareVersions(b.version, a.version)
        : 0,
    );
  }

  // ------------------------------------------------------------- import
  async importRelease(actorId: string, version: string, verifyHash = true) {
    const existing = await AppRelease.findOne({ where: { version } });
    if (existing) {
      throw new ConflictError(
        existing.status === "deleted"
          ? `Version ${version} was deleted earlier. A version number is never reused - build the next number.`
          : `Version ${version} is already registered.`,
      );
    }
    const manifest = await r2Storage.readManifest(version);
    if (!manifest) {
      throw new NotFoundError(
        `releases/${version}/manifest.json not found in storage. Run the release script first and wait for it to finish.`,
      );
    }
    const key = installerKey(version, manifest.fileName);
    const size = await r2Storage.headSize(key);
    if (size === null)
      throw new BadRequestError("The installer file is missing from storage");
    if (size !== manifest.size) {
      throw new BadRequestError(
        `Installer size in storage (${size}) does not match the manifest (${manifest.size}) - the upload is incomplete or was replaced.`,
      );
    }
    let verified = false;
    if (verifyHash) {
      const h = await r2Storage.sha512Of(key);
      if (h.sha512 !== manifest.sha512 || h.size !== manifest.size) {
        throw new BadRequestError(
          "Checksum mismatch: the installer in storage is not the file the manifest describes. Re-run the release script.",
        );
      }
      verified = true;
    }
    try {
      const row = await AppRelease.create({
        version,
        channel: manifest.channel ?? "stable",
        platform: "win",
        fileName: manifest.fileName,
        r2Key: key,
        sizeBytes: manifest.size,
        sha512: manifest.sha512,
        releaseNotes: manifest.releaseNotes ?? null,
        isDbChange: !!manifest.dbChange,
        hashVerified: verified,
        status: "draft",
        builtAt: manifest.builtAt ? new Date(manifest.builtAt) : null,
        createdBy: actorId,
        publishedAt: null,
        publishedBy: null,
        deletedAt: null,
        deletedBy: null,
        r2DeletedAt: null,
      });
      await this.audit(actorId, "release_import", {
        releaseId: row.id,
        details: { version, verified, size: manifest.size },
      });
      return plainRelease(row);
    } catch (err: any) {
      if (err?.name === "SequelizeUniqueConstraintError") {
        throw new ConflictError(
          `Version ${version} was just registered by someone else.`,
        );
      }
      throw err;
    }
  }

  // ---------------------------------------------------- delete blockers
  private async blockersFor(releases: AppRelease[], transaction?: Transaction) {
    const [policies, published, recent] = await Promise.all([
      AppUpdatePolicy.findAll({ transaction }),
      AppRelease.findAll({ where: { status: "published" }, transaction }),
      AppDevice.findAll({
        attributes: [
          "appVersion",
          [sequelize.fn("COUNT", sequelize.col("device_id")), "n"],
        ],
        where: { lastSeenAt: { [Op.gte]: daysAgo(DEVICE_RECENT_DAYS) } },
        group: ["app_version"],
        raw: true,
        transaction,
      }) as unknown as Promise<{ appVersion: string; n: string | number }[]>,
    ]);
    const devicesByVersion = new Map(
      recent.map((r: any) => [r.appVersion, Number(r.n)]),
    );
    const keepIds = new Set<string>();
    for (const [channel, keep] of [
      ["stable", KEEP_STABLE],
      ["beta", KEEP_BETA],
    ] as const) {
      published
        .filter((r) => r.channel === channel)
        .sort((a, b) => compareVersions(b.version, a.version))
        .slice(0, keep)
        .forEach((r) => keepIds.add(r.id));
    }
    const result = new Map<string, { hard: string[]; devices: number }>();
    for (const rel of releases) {
      const hard: string[] = [];
      const assigned = policies.filter(
        (p) => p.allowedReleaseId === rel.id,
      ).length;
      if (assigned)
        hard.push(
          `Assigned to ${assigned} tenant/branch setting(s) - change those first.`,
        );
      const asMin = policies.filter(
        (p) => p.minRequiredVersion === rel.version,
      ).length;
      if (asMin)
        hard.push(
          `It is the minimum required version for ${asMin} tenant/branch setting(s).`,
        );
      if (rel.status === "published" && keepIds.has(rel.id)) {
        hard.push(
          rel.channel === "stable"
            ? `Kept for rollback: the latest ${KEEP_STABLE} stable releases cannot be deleted.`
            : `Kept for rollback: the latest beta release cannot be deleted.`,
        );
      }
      result.set(rel.id, {
        hard,
        devices: devicesByVersion.get(rel.version) ?? 0,
      });
    }
    return result;
  }

  // --------------------------------------------------------------- list
  async list(includeDeleted = false) {
    const rows = await AppRelease.findAll({
      where: includeDeleted ? {} : { status: { [Op.ne]: "deleted" } },
    });
    rows.sort((a, b) =>
      isValidVersion(a.version) && isValidVersion(b.version)
        ? compareVersions(b.version, a.version)
        : 0,
    );
    const live = rows.filter((r) => r.status !== "deleted");
    const [blockers, policies, devs] = await Promise.all([
      this.blockersFor(live),
      AppUpdatePolicy.findAll(),
      AppDevice.findAll({
        attributes: [
          "appVersion",
          [sequelize.fn("COUNT", sequelize.col("device_id")), "n"],
        ],
        group: ["app_version"],
        raw: true,
      }) as unknown as Promise<{ appVersion: string; n: string | number }[]>,
    ]);
    const onVersion = new Map(
      devs.map((d: any) => [d.appVersion, Number(d.n)]),
    );
    return rows.map((r) => {
      const b = blockers.get(r.id);
      return {
        ...plainRelease(r),
        assignedCount: policies.filter((p) => p.allowedReleaseId === r.id)
          .length,
        devicesOnVersion: onVersion.get(r.version) ?? 0,
        deleteBlockers: b?.hard ?? [],
        recentDevices: b?.devices ?? 0,
        canDelete: r.status === "deleted" ? false : (b?.hard.length ?? 0) === 0,
      };
    });
  }

  // ------------------------------------------------------------- update
  async updateMeta(
    actorId: string,
    id: string,
    patch: {
      releaseNotes?: string | null;
      isDbChange?: boolean;
      channel?: "stable" | "beta";
    },
  ) {
    return sequelize.transaction(async (t) => {
      const rel = await AppRelease.findByPk(id, {
        transaction: t,
        lock: t.LOCK.UPDATE,
      });
      if (!rel || rel.status === "deleted")
        throw new NotFoundError("Release not found");
      if (patch.channel && patch.channel !== rel.channel) {
        const used = await AppUpdatePolicy.count({
          where: { allowedReleaseId: rel.id },
          transaction: t,
        });
        if (used)
          throw new ConflictError(
            "Cannot change the channel while the release is assigned to a tenant/branch.",
          );
      }
      const before = {
        notes: rel.releaseNotes,
        isDbChange: rel.isDbChange,
        channel: rel.channel,
      };
      await rel.update(
        {
          ...(patch.releaseNotes !== undefined
            ? { releaseNotes: patch.releaseNotes }
            : {}),
          ...(patch.isDbChange !== undefined
            ? { isDbChange: patch.isDbChange }
            : {}),
          ...(patch.channel ? { channel: patch.channel } : {}),
        },
        { transaction: t },
      );
      await this.audit(
        actorId,
        "release_edit",
        { releaseId: rel.id, details: { before, patch } },
        t,
      );
      return plainRelease(rel);
    });
  }

  // ------------------------------------------------- publish / unpublish
  async publish(actorId: string, id: string) {
    const pre = await AppRelease.findByPk(id);
    if (!pre || pre.status === "deleted")
      throw new NotFoundError("Release not found");
    if (pre.status === "published") return plainRelease(pre);

    // An import done with verification switched off is verified HERE, before
    // any store can be pointed at it.
    let verifiedNow = pre.hashVerified;
    if (!pre.hashVerified) {
      const h = await r2Storage.sha512Of(pre.r2Key);
      if (h.sha512 !== pre.sha512 || h.size !== Number(pre.sizeBytes)) {
        throw new BadRequestError(
          "Checksum mismatch - this installer cannot be published.",
        );
      }
      verifiedNow = true;
    }
    return sequelize.transaction(async (t) => {
      const rel = await AppRelease.findByPk(id, {
        transaction: t,
        lock: t.LOCK.UPDATE,
      });
      if (!rel || rel.status === "deleted")
        throw new NotFoundError("Release not found");
      if (rel.status !== "published") {
        await rel.update(
          {
            status: "published",
            publishedAt: new Date(),
            publishedBy: actorId,
            hashVerified: verifiedNow,
          },
          { transaction: t },
        );
        await this.audit(
          actorId,
          "release_publish",
          { releaseId: rel.id, details: { version: rel.version } },
          t,
        );
      }
      return plainRelease(rel);
    });
  }

  async unpublish(actorId: string, id: string) {
    return sequelize.transaction(async (t) => {
      const rel = await AppRelease.findByPk(id, {
        transaction: t,
        lock: t.LOCK.UPDATE,
      });
      if (!rel || rel.status === "deleted")
        throw new NotFoundError("Release not found");
      if (rel.status === "draft") return plainRelease(rel);
      const b = (await this.blockersFor([rel], t)).get(rel.id)!;
      const refs = b.hard.filter((h) => !h.startsWith("Kept for rollback"));
      if (refs.length) throw new ConflictError(refs.join(" "));
      await rel.update(
        { status: "draft", publishedAt: null, publishedBy: null },
        { transaction: t },
      );
      await this.audit(
        actorId,
        "release_unpublish",
        { releaseId: rel.id, details: { version: rel.version } },
        t,
      );
      return plainRelease(rel);
    });
  }

  // ------------------------------------------------------ download link
  /** For installing a store by hand (the one-time first install). */
  async downloadLink(actorId: string, id: string) {
    const rel = await AppRelease.findByPk(id);
    if (!rel || rel.status === "deleted")
      throw new NotFoundError("Release not found");
    const url = await r2Storage.presignGet(
      rel.r2Key,
      DOWNLOAD_LINK_TTL_SEC,
      rel.fileName,
    );
    await this.audit(actorId, "release_download_link", {
      releaseId: rel.id,
      details: { version: rel.version },
    });
    return {
      url,
      fileName: rel.fileName,
      version: rel.version,
      expiresAt: new Date(
        Date.now() + DOWNLOAD_LINK_TTL_SEC * 1000,
      ).toISOString(),
    };
  }

  // ------------------------------------------------------------- delete
  async remove(
    actorId: string,
    id: string,
    input: { confirmVersion: string; acknowledgeDevices?: boolean },
  ) {
    const { rel, already } = await sequelize.transaction(async (t) => {
      const rel = await AppRelease.findByPk(id, {
        transaction: t,
        lock: t.LOCK.UPDATE,
      });
      if (!rel) throw new NotFoundError("Release not found");
      if (rel.version !== input.confirmVersion) {
        throw new BadRequestError(
          "The version you typed does not match this release.",
        );
      }
      if (rel.status === "deleted") return { rel, already: true };

      const b = (await this.blockersFor([rel], t)).get(rel.id)!;
      if (b.hard.length) throw new ConflictError(b.hard.join(" "));
      if (b.devices > 0 && !input.acknowledgeDevices) {
        throw new ConflictError(
          `${b.devices} POS device(s) seen in the last ${DEVICE_RECENT_DAYS} days are running ${rel.version}. Deleting it removes their ability to reinstall it. Confirm to continue.`,
        );
      }
      await rel.update(
        { status: "deleted", deletedAt: new Date(), deletedBy: actorId },
        { transaction: t },
      );
      await this.audit(
        actorId,
        "release_delete",
        {
          releaseId: rel.id,
          details: { version: rel.version, devicesRunning: b.devices },
        },
        t,
      );
      return { rel, already: false };
    });

    // Storage is cleaned AFTER the database commit: once the row says
    // "deleted" nothing can be offered, even if R2 is briefly unreachable.
    let r2Deleted = !!rel.r2DeletedAt;
    let r2Error: string | null = null;
    if (!r2Deleted) {
      try {
        await r2Storage.deleteVersionFolder(rel.version);
        await rel.update({ r2DeletedAt: new Date() });
        r2Deleted = true;
      } catch (e: any) {
        r2Error = e?.message ?? "Storage cleanup failed";
      }
    }
    return {
      release: plainRelease(rel),
      alreadyDeleted: already,
      r2Deleted,
      r2Error,
    };
  }

  // ----------------------------------------------------------- policies
  private serializePolicy(
    p: AppUpdatePolicy | null,
    versions: Map<string, string>,
  ) {
    if (!p) return null;
    return {
      id: p.id,
      tenantId: p.tenantId,
      locationId: p.locationId,
      allowedReleaseId: p.allowedReleaseId,
      allowedVersion: p.allowedReleaseId
        ? (versions.get(p.allowedReleaseId) ?? null)
        : null,
      hold: !!p.hold,
      minRequiredVersion: p.minRequiredVersion,
      allowDowngrade: !!p.allowDowngrade,
      note: p.note,
      updatedAt: p.updatedAt,
    };
  }

  private async versionMap() {
    const all = await AppRelease.findAll({ attributes: ["id", "version"] });
    return new Map(all.map((r) => [r.id, r.version]));
  }

  async setPolicy(
    actorId: string,
    scope: { tenantId: string; locationId?: string },
    dto: PolicyDTO,
  ) {
    const { row, notices } = await sequelize.transaction(async (t) => {
      const tenant = await Tenant.findByPk(scope.tenantId, { transaction: t });
      if (!tenant) throw new NotFoundError("Tenant not found");
      if (scope.locationId) {
        const loc = await Location.findOne({
          attributes: ["id"],
          where: { id: scope.locationId, tenantId: scope.tenantId },
          transaction: t,
        } as any);
        if (!loc) throw new NotFoundError("Branch not found in this tenant");
      }
      const key = scope.locationId
        ? locationScopeKey(scope.locationId)
        : tenantScopeKey(scope.tenantId);
      let row = await AppUpdatePolicy.findOne({
        where: { scopeKey: key },
        transaction: t,
        lock: t.LOCK.UPDATE,
      });
      const before = row ? row.toJSON() : null;
      if (!row) {
        row = AppUpdatePolicy.build({
          scopeKey: key,
          tenantId: scope.tenantId,
          locationId: scope.locationId ?? null,
          allowedReleaseId: null,
          hold: false,
          minRequiredVersion: null,
          allowDowngrade: false,
          note: null,
          updatedBy: actorId,
        });
      }
      const notices: string[] = [];
      let allowedVersion: string | null = null;

      if (dto.allowedReleaseId !== undefined) {
        if (dto.allowedReleaseId === null) {
          row.allowedReleaseId = null;
          row.allowDowngrade = false;
          // A tenant with no target cannot force anything. (A branch with no
          // target inherits the tenant's, so its minimum can stay.)
          if (!scope.locationId && row.minRequiredVersion) {
            row.minRequiredVersion = null;
            notices.push(
              "Minimum required version was cleared because no version is assigned any more.",
            );
          }
        } else {
          const rel = await AppRelease.findByPk(dto.allowedReleaseId, {
            transaction: t,
            lock: t.LOCK.UPDATE,
          });
          if (!rel || rel.status === "deleted")
            throw new NotFoundError("Release not found");
          if (rel.status !== "published") {
            throw new BadRequestError(
              "Only a PUBLISHED release can be assigned. Publish it first.",
            );
          }
          if (rel.channel === "beta" && !tenant.isInternal) {
            throw new BadRequestError(
              "A beta release can only be given to an internal (test) tenant.",
            );
          }
          const prev = row.allowedReleaseId
            ? await AppRelease.findByPk(row.allowedReleaseId, {
                transaction: t,
              })
            : null;
          if (prev && prev.id !== rel.id) {
            const cmp = compareVersions(rel.version, prev.version);
            if (cmp < 0) {
              if (!dto.rollback) {
                throw new BadRequestError(
                  `${rel.version} is OLDER than the current ${prev.version}. This is a rollback - confirm it explicitly (rollback: true).`,
                );
              }
              row.allowDowngrade = true;
            } else {
              row.allowDowngrade = false;
            }
          } else if (dto.rollback !== undefined) {
            row.allowDowngrade = dto.rollback;
          } else if (!prev) {
            row.allowDowngrade = false;
          }
          row.allowedReleaseId = rel.id;
          allowedVersion = rel.version;
          if (
            row.minRequiredVersion &&
            compareVersions(row.minRequiredVersion, rel.version) > 0
          ) {
            notices.push(
              `Minimum required version ${row.minRequiredVersion} was cleared because it is higher than the assigned ${rel.version}.`,
            );
            row.minRequiredVersion = null;
          }
        }
      }

      if (dto.hold !== undefined) row.hold = dto.hold;
      if (dto.note !== undefined)
        row.note = dto.note ? dto.note.trim() || null : null;

      if (dto.minRequiredVersion !== undefined) {
        if (dto.minRequiredVersion === null) {
          row.minRequiredVersion = null;
        } else {
          if (!allowedVersion) {
            let relId = row.allowedReleaseId;
            if (!relId && scope.locationId) {
              const tRow = await AppUpdatePolicy.findOne({
                where: { scopeKey: tenantScopeKey(scope.tenantId) },
                transaction: t,
              });
              relId = tRow?.allowedReleaseId ?? null;
            }
            if (relId) {
              allowedVersion =
                (await AppRelease.findByPk(relId, { transaction: t }))
                  ?.version ?? null;
            }
          }
          if (!allowedVersion) {
            throw new BadRequestError(
              "Assign a version first - a minimum can only be required if there is a version to update to.",
            );
          }
          if (compareVersions(dto.minRequiredVersion, allowedVersion) > 0) {
            throw new BadRequestError(
              `Minimum ${dto.minRequiredVersion} cannot be higher than the assigned version ${allowedVersion}.`,
            );
          }
          row.minRequiredVersion = dto.minRequiredVersion;
        }
      }

      row.updatedBy = actorId;
      const empty =
        !row.allowedReleaseId &&
        !row.hold &&
        !row.minRequiredVersion &&
        !row.allowDowngrade;
      if (empty) {
        if (!row.isNewRecord) await row.destroy({ transaction: t });
      } else {
        await row.save({ transaction: t });
      }
      await this.audit(
        actorId,
        scope.locationId ? "policy_branch" : "policy_tenant",
        {
          tenantId: scope.tenantId,
          locationId: scope.locationId ?? null,
          releaseId: row.allowedReleaseId,
          details: { before, after: empty ? null : row.toJSON(), dto, notices },
        },
        t,
      );
      return { row: empty ? null : row, notices };
    });
    return {
      policy: this.serializePolicy(row, await this.versionMap()),
      notices,
    };
  }

  async clearBranchOverride(
    actorId: string,
    tenantId: string,
    locationId: string,
  ) {
    const row = await AppUpdatePolicy.findOne({
      where: { scopeKey: locationScopeKey(locationId), tenantId },
    });
    if (!row) return { removed: false };
    await row.destroy();
    await this.audit(actorId, "policy_branch_clear", { tenantId, locationId });
    return { removed: true };
  }

  // ----------------------------------------------------------- settings
  async getSettings() {
    const s = await AppUpdateSettings.findByPk(1);
    return {
      paused: !!s?.paused,
      pausedReason: s?.pausedReason ?? null,
      updatedAt: s?.updatedAt ?? null,
    };
  }

  async setPaused(actorId: string, paused: boolean, reason?: string | null) {
    const s = await AppUpdateSettings.findByPk(1);
    if (!s) {
      await AppUpdateSettings.create({
        id: 1,
        paused,
        pausedReason: reason ?? null,
        updatedBy: actorId,
      });
    } else {
      await s.update({
        paused,
        pausedReason: paused ? reason?.trim() || null : null,
        updatedBy: actorId,
        updatedAt: new Date(),
      });
    }
    await this.audit(actorId, paused ? "updates_pause" : "updates_resume", {
      details: { reason: reason ?? null },
    });
    return this.getSettings();
  }

  // ----------------------------------------------------------- overview
  async overview() {
    const [tenants, locations, policies, releases, devices, settings] =
      await Promise.all([
        Tenant.findAll({
          attributes: ["id", "name", "status", "isInternal"],
          order: [["name", "ASC"]],
        }),
        Location.findAll({ attributes: ["id", "tenantId", "name"] } as any),
        AppUpdatePolicy.findAll(),
        AppRelease.findAll({ where: { status: { [Op.ne]: "deleted" } } }),
        AppDevice.findAll(),
        this.getSettings(),
      ]);
    const versions = new Map(releases.map((r) => [r.id, r.version]));
    const staleBefore = daysAgo(STALE_DAYS);
    const byTenantPolicy = new Map(
      policies.filter((p) => !p.locationId).map((p) => [p.tenantId, p]),
    );
    const byLocationPolicy = new Map(
      policies
        .filter((p) => p.locationId)
        .map((p) => [p.locationId as string, p]),
    );
    const locName = new Map(locations.map((l: any) => [l.id, l.name]));
    const latest = releases
      .filter((r) => r.status === "published" && r.channel === "stable")
      .sort((a, b) => compareVersions(b.version, a.version))[0];

    let stale = 0;
    let failed = 0;
    const rows = tenants.map((tn) => {
      const tLocs = locations.filter((l: any) => l.tenantId === tn.id);
      const tDevs = devices.filter((d) => d.tenantId === tn.id);
      const tPol = byTenantPolicy.get(tn.id) ?? null;
      const byVersion: Record<string, number> = {};
      let onTarget = 0,
        behind = 0,
        ahead = 0,
        unmanaged = 0,
        tStale = 0,
        tFailed = 0;
      const reporting = new Set<string>();
      for (const d of tDevs) {
        byVersion[d.appVersion] = (byVersion[d.appVersion] ?? 0) + 1;
        if (d.locationId) reporting.add(d.locationId);
        const isStale = d.lastSeenAt < staleBefore;
        if (isStale) tStale++;
        if (d.updateStatus === "failed") tFailed++;
        const eff = effectivePolicy(
          tPol,
          d.locationId ? byLocationPolicy.get(d.locationId) : null,
        );
        const target = eff.releaseId ? versions.get(eff.releaseId) : null;
        if (!target || eff.hold) unmanaged++;
        else {
          const c = compareVersions(d.appVersion, target);
          if (c === 0) onTarget++;
          else if (c < 0) behind++;
          else ahead++;
        }
      }
      stale += tStale;
      failed += tFailed;
      return {
        id: tn.id,
        name: tn.name,
        status: tn.status,
        isInternal: !!tn.isInternal,
        locationCount: tLocs.length,
        locationsReporting: reporting.size,
        deviceCount: tDevs.length,
        byVersion,
        onTarget,
        behind,
        ahead,
        unmanaged,
        stale: tStale,
        failed: tFailed,
        policy: this.serializePolicy(tPol, versions),
        branchOverrides: tLocs
          .filter((l: any) => byLocationPolicy.has(l.id))
          .map((l: any) => ({
            locationId: l.id,
            locationName: locName.get(l.id),
            ...this.serializePolicy(byLocationPolicy.get(l.id)!, versions),
          })),
      };
    });

    return {
      settings,
      latestStable: latest ? { id: latest.id, version: latest.version } : null,
      totals: {
        tenants: tenants.length,
        devices: devices.length,
        stale,
        failed,
      },
      tenants: rows,
    };
  }

  // ------------------------------------------------------------ devices
  async listDevices(q: {
    tenantId?: string;
    locationId?: string;
    version?: string;
    status?: string;
    stale?: boolean;
    page?: number;
    pageSize?: number;
  }) {
    const page = Math.max(1, q.page ?? 1);
    const pageSize = Math.min(100, Math.max(1, q.pageSize ?? 25));
    const where: any = {};
    if (q.tenantId) where.tenantId = q.tenantId;
    if (q.locationId) where.locationId = q.locationId;
    if (q.version) where.appVersion = q.version;
    if (q.status) where.updateStatus = q.status;
    if (q.stale) where.lastSeenAt = { [Op.lt]: daysAgo(STALE_DAYS) };
    const { rows, count } = await AppDevice.findAndCountAll({
      where,
      order: [["lastSeenAt", "DESC"]],
      limit: pageSize,
      offset: (page - 1) * pageSize,
    });
    const tIds = [...new Set(rows.map((r) => r.tenantId))];
    const lIds = [
      ...new Set(rows.map((r) => r.locationId).filter(Boolean) as string[]),
    ];
    const [ts, ls] = await Promise.all([
      tIds.length
        ? Tenant.findAll({ attributes: ["id", "name"], where: { id: tIds } })
        : [],
      lIds.length
        ? Location.findAll({
            attributes: ["id", "name"],
            where: { id: lIds },
          } as any)
        : [],
    ]);
    const tn = new Map(ts.map((x: any) => [x.id, x.name]));
    const ln = new Map(ls.map((x: any) => [x.id, x.name]));
    return {
      entries: rows.map((r) => ({
        ...r.toJSON(),
        tenantName: tn.get(r.tenantId) ?? null,
        locationName: r.locationId ? (ln.get(r.locationId) ?? null) : null,
        isStale: r.lastSeenAt < daysAgo(STALE_DAYS),
      })),
      page,
      pageSize,
      total: count,
    };
  }

  async listEvents(q: {
    tenantId?: string;
    deviceId?: string;
    event?: string;
    page?: number;
    pageSize?: number;
  }) {
    const page = Math.max(1, q.page ?? 1);
    const pageSize = Math.min(100, Math.max(1, q.pageSize ?? 30));
    const where: any = {};
    if (q.tenantId) where.tenantId = q.tenantId;
    if (q.deviceId) where.deviceId = q.deviceId;
    if (q.event) where.event = q.event;
    const { rows, count } = await AppUpdateEvent.findAndCountAll({
      where,
      order: [["id", "DESC"]],
      limit: pageSize,
      offset: (page - 1) * pageSize,
    });
    return {
      entries: rows.map((r) => r.toJSON()),
      page,
      pageSize,
      total: count,
    };
  }

  async listAudit(q: { page?: number; pageSize?: number }) {
    const page = Math.max(1, q.page ?? 1);
    const pageSize = Math.min(100, Math.max(1, q.pageSize ?? 30));
    const { rows, count } = await AppReleaseAudit.findAndCountAll({
      order: [["createdAt", "DESC"]],
      limit: pageSize,
      offset: (page - 1) * pageSize,
    });
    return {
      entries: rows.map((r) => r.toJSON()),
      page,
      pageSize,
      total: count,
    };
  }
}

export default new AppReleaseService();
