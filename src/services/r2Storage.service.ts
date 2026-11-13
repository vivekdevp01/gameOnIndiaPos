// src/services/r2Storage.service.ts
//
// Everything the update system needs from Cloudflare R2 - and nothing more.
// Layout in the bucket (written by electron/scripts/release.js on the
// owner's computer, never by this server):
//
//   releases/<version>/<installer>.exe     the installer
//   releases/<version>/manifest.json       { version, fileName, size, sha512, ... }
//
// This service only LISTS, READS and DELETES. Releases are immutable: a
// version that exists is never overwritten.
import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  ListObjectsV2Command,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import crypto from "crypto";
import { z } from "zod";
import { getR2Client, r2Bucket, StorageUnavailableError } from "../config/r2.config";
import { BadRequestError, NotFoundError } from "../utils/errors/app.error";
import { isValidVersion } from "../utils/semver.util";

export const RELEASES_PREFIX = "releases/";
export const FREE_TIER_BYTES = 10 * 1024 * 1024 * 1024; // 10 GB (verify on the Cloudflare dashboard)

export const manifestSchema = z.object({
  version: z.string().refine(isValidVersion, "version must look like 1.5.1"),
  fileName: z
    .string()
    .regex(/^[A-Za-z0-9._-]{3,150}\.exe$/, "fileName must be a plain .exe file name"),
  size: z.number().int().min(1_000_000, "installer is suspiciously small"),
  // sha512 as BASE64 (what electron-updater expects): 64 bytes -> 88 chars
  sha512: z.string().regex(/^[A-Za-z0-9+/]{86}==$/, "sha512 must be base64 of a 64-byte digest"),
  builtAt: z.string().datetime().optional(),
  channel: z.enum(["stable", "beta"]).optional(),
  dbChange: z.boolean().optional(),
  releaseNotes: z.string().max(4000).optional(),
});
export type ReleaseManifest = z.infer<typeof manifestSchema>;

export function releaseFolder(version: string) {
  return `${RELEASES_PREFIX}${version}/`;
}
export function installerKey(version: string, fileName: string) {
  return `${releaseFolder(version)}${fileName}`;
}
export function manifestKey(version: string) {
  return `${releaseFolder(version)}manifest.json`;
}

function isNotFound(err: any) {
  return (
    err?.name === "NoSuchKey" ||
    err?.name === "NotFound" ||
    err?.$metadata?.httpStatusCode === 404
  );
}

/** Turn an SDK failure into a clear 503 instead of a bare 500. */
function wrap(err: any, what: string): never {
  if (err instanceof StorageUnavailableError) throw err;
  const detail = err?.name || err?.code || "error";
  console.error(`[r2] ${what} failed:`, detail, err?.message);
  throw new StorageUnavailableError(
    `Could not reach release storage (${what}: ${detail}). Check the R2 variables / token permissions and try again.`,
  );
}

class R2StorageService {
  private usageCache: { at: number; value: StorageUsage } | null = null;

  /** Version folders that exist in the bucket (names only, not validated). */
  async listVersionFolders(): Promise<string[]> {
    const s3 = getR2Client();
    const out: string[] = [];
    let token: string | undefined;
    try {
      do {
        const r = await s3.send(
          new ListObjectsV2Command({
            Bucket: r2Bucket(),
            Prefix: RELEASES_PREFIX,
            Delimiter: "/",
            ContinuationToken: token,
          }),
        );
        for (const p of r.CommonPrefixes ?? []) {
          const v = (p.Prefix ?? "").slice(RELEASES_PREFIX.length).replace(/\/$/, "");
          if (v) out.push(v);
        }
        token = r.IsTruncated ? r.NextContinuationToken : undefined;
      } while (token);
    } catch (err) {
      wrap(err, "list releases");
    }
    return out;
  }

  /** Every object under releases/ with its size - used for storage numbers. */
  async listAllReleaseObjects(): Promise<{ key: string; size: number }[]> {
    const s3 = getR2Client();
    const out: { key: string; size: number }[] = [];
    let token: string | undefined;
    try {
      do {
        const r = await s3.send(
          new ListObjectsV2Command({
            Bucket: r2Bucket(),
            Prefix: RELEASES_PREFIX,
            ContinuationToken: token,
          }),
        );
        for (const o of r.Contents ?? []) {
          if (o.Key) out.push({ key: o.Key, size: Number(o.Size ?? 0) });
        }
        token = r.IsTruncated ? r.NextContinuationToken : undefined;
      } while (token);
    } catch (err) {
      wrap(err, "measure storage");
    }
    return out;
  }

  /** Read + validate manifest.json for a version. null = no manifest there. */
  async readManifest(version: string): Promise<ReleaseManifest | null> {
    const s3 = getR2Client();
    let text: string;
    try {
      const r = await s3.send(
        new GetObjectCommand({ Bucket: r2Bucket(), Key: manifestKey(version) }),
      );
      if (Number(r.ContentLength ?? 0) > 64 * 1024) {
        throw new BadRequestError("manifest.json is unexpectedly large");
      }
      text = (await r.Body?.transformToString("utf-8")) ?? "";
    } catch (err: any) {
      if (isNotFound(err)) return null;
      if (err?.statusCode === 400) throw err;
      return wrap(err, "read manifest");
    }
    let json: unknown;
    try {
      json = JSON.parse(text);
    } catch {
      throw new BadRequestError(`releases/${version}/manifest.json is not valid JSON`);
    }
    const parsed = manifestSchema.safeParse(json);
    if (!parsed.success) {
      const i = parsed.error.issues[0];
      throw new BadRequestError(
        `releases/${version}/manifest.json is invalid: ${i.path.join(".") || "manifest"} - ${i.message}`,
      );
    }
    if (parsed.data.version !== version) {
      throw new BadRequestError(
        `manifest says version ${parsed.data.version} but it sits in folder ${version}`,
      );
    }
    return parsed.data;
  }

  /** Size of an object, or null if it does not exist. */
  async headSize(key: string): Promise<number | null> {
    const s3 = getR2Client();
    try {
      const r = await s3.send(new HeadObjectCommand({ Bucket: r2Bucket(), Key: key }));
      return Number(r.ContentLength ?? 0);
    } catch (err) {
      if (isNotFound(err)) return null;
      return wrap(err, "check installer");
    }
  }

  /**
   * Stream the installer through SHA-512 (never held in memory) and return
   * the base64 digest + byte count. Used once, at import, to PROVE that the
   * file in R2 is exactly what the manifest claims.
   */
  async sha512Of(key: string, timeoutMs = 8 * 60 * 1000): Promise<{ sha512: string; size: number }> {
    const s3 = getR2Client();
    const ac = new AbortController();
    const timer = setTimeout(() => ac.abort(), timeoutMs);
    try {
      const r = await s3.send(
        new GetObjectCommand({ Bucket: r2Bucket(), Key: key }),
        { abortSignal: ac.signal },
      );
      const hash = crypto.createHash("sha512");
      let size = 0;
      for await (const chunk of r.Body as AsyncIterable<Buffer>) {
        hash.update(chunk);
        size += chunk.length;
      }
      return { sha512: hash.digest("base64"), size };
    } catch (err: any) {
      if (isNotFound(err)) throw new NotFoundError("Installer file not found in storage");
      return wrap(err, "verify installer");
    } finally {
      clearTimeout(timer);
    }
  }

  /** Short-lived signed download link for one object. */
  async presignGet(key: string, expiresInSec: number, downloadName?: string): Promise<string> {
    const s3 = getR2Client();
    try {
      return await getSignedUrl(
        s3,
        new GetObjectCommand({
          Bucket: r2Bucket(),
          Key: key,
          ...(downloadName
            ? { ResponseContentDisposition: `attachment; filename="${downloadName.replace(/"/g, "")}"` }
            : {}),
        }),
        { expiresIn: expiresInSec },
      );
    } catch (err) {
      return wrap(err, "create download link");
    }
  }

  /**
   * Delete EVERYTHING under releases/<version>/ (installer, manifest, any
   * stray file). Idempotent: nothing there = nothing to do. Returns how many
   * objects were removed.
   */
  async deleteVersionFolder(version: string): Promise<number> {
    if (!isValidVersion(version)) throw new BadRequestError("Invalid version");
    const s3 = getR2Client();
    const prefix = releaseFolder(version);
    let removed = 0;
    try {
      let token: string | undefined;
      do {
        const r = await s3.send(
          new ListObjectsV2Command({
            Bucket: r2Bucket(),
            Prefix: prefix,
            ContinuationToken: token,
          }),
        );
        for (const o of r.Contents ?? []) {
          if (!o.Key || !o.Key.startsWith(prefix)) continue; // never leave the folder
          await s3.send(new DeleteObjectCommand({ Bucket: r2Bucket(), Key: o.Key }));
          removed++;
        }
        token = r.IsTruncated ? r.NextContinuationToken : undefined;
      } while (token);
    } catch (err) {
      wrap(err, "delete release files");
    }
    this.usageCache = null;
    return removed;
  }

  async usage(force = false): Promise<StorageUsage> {
    if (!force && this.usageCache && Date.now() - this.usageCache.at < 60_000) {
      return this.usageCache.value;
    }
    const objects = await this.listAllReleaseObjects();
    const perVersion: Record<string, number> = {};
    let total = 0;
    for (const o of objects) {
      total += o.size;
      const v = o.key.slice(RELEASES_PREFIX.length).split("/")[0];
      if (v) perVersion[v] = (perVersion[v] ?? 0) + o.size;
    }
    const value: StorageUsage = {
      usedBytes: total,
      objectCount: objects.length,
      freeTierBytes: FREE_TIER_BYTES,
      usedPercent: Math.min(100, Math.round((total / FREE_TIER_BYTES) * 1000) / 10),
      perVersion,
      measuredAt: new Date().toISOString(),
    };
    this.usageCache = { at: Date.now(), value };
    return value;
  }
}

export interface StorageUsage {
  usedBytes: number;
  objectCount: number;
  freeTierBytes: number;
  usedPercent: number;
  perVersion: Record<string, number>;
  measuredAt: string;
}

export default new R2StorageService();