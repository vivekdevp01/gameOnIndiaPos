// import path from "path";
// import { v4 as uuidv4 } from "uuid";
// import SupportFile from "../db/models/supportFile";
// import supportStorage from "./supportStorage.service";
// import {
//   ALLOWED_FILE_MIME,
//   MAX_FILES_PER_UPLOAD,
//   MAX_FILE_BYTES,
//   SUPPORT_FILES_PREFIX,
// } from "../constants/support.constants";
// import { BadRequestError } from "../utils/errors/app.error";

// /** The first bytes of a real file - the browser-reported type is not trusted. */
// function sniffMime(buf: Buffer): string | null {
//   if (buf.length < 12) return null;
//   if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff)
//     return "image/jpeg";
//   if (
//     buf
//       .slice(0, 8)
//       .equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
//   )
//     return "image/png";
//   if (buf.slice(0, 4).toString("ascii") === "GIF8") return "image/gif";
//   if (
//     buf.slice(0, 4).toString("ascii") === "RIFF" &&
//     buf.slice(8, 12).toString("ascii") === "WEBP"
//   )
//     return "image/webp";
//   if (buf.slice(0, 5).toString("ascii") === "%PDF-") return "application/pdf";
//   return null;
// }

// const EXT: Record<string, string> = {
//   "image/jpeg": ".jpg",
//   "image/png": ".png",
//   "image/gif": ".gif",
//   "image/webp": ".webp",
//   "application/pdf": ".pdf",
// };

// function cleanName(name: string, mime: string): string {
//   const base = path
//     .basename(name || "file")
//     .replace(/[^\w.\- ()]/g, "_")
//     .slice(0, 120);
//   const hasExt = /\.[A-Za-z0-9]{2,5}$/.test(base);
//   return hasExt ? base : `${base || "file"}${EXT[mime] || ""}`;
// }

// export interface UploadActor {
//   id: string;
//   name: string;
// }

// class SupportFileService {
//   /** Validate every file first, then store them all (all-or-nothing). */
//   async saveAll(
//     files: Express.Multer.File[],
//     ctx: {
//       tenantId: string;
//       ticketId: string;
//       messageId: string;
//       direction: "client_to_support" | "support_to_client";
//       actor: UploadActor;
//     },
//   ) {
//     if (!files.length) return [];
//     if (files.length > MAX_FILES_PER_UPLOAD) {
//       throw new BadRequestError(
//         `You can attach up to ${MAX_FILES_PER_UPLOAD} files at a time.`,
//       );
//     }
//     const checked = files.map((f) => {
//       if (f.size > MAX_FILE_BYTES) {
//         throw new BadRequestError(`"${f.originalname}" is larger than 10 MB.`);
//       }
//       const real = sniffMime(f.buffer);
//       if (!real || !ALLOWED_FILE_MIME.includes(real)) {
//         throw new BadRequestError(
//           `"${f.originalname}" is not allowed. Attach images (JPG, PNG, WEBP, GIF) or PDF files only.`,
//         );
//       }
//       return { f, mime: real };
//     });

//     const stored: string[] = [];
//     try {
//       const rows = [];
//       for (const { f, mime } of checked) {
//         const key = `${SUPPORT_FILES_PREFIX}/${ctx.tenantId}/${ctx.ticketId}/${uuidv4()}${EXT[mime]}`;
//         await supportStorage.put(key, f.buffer, mime);
//         stored.push(key);
//         rows.push({
//           tenantId: ctx.tenantId,
//           ticketId: ctx.ticketId,
//           messageId: ctx.messageId,
//           direction: ctx.direction,
//           storageKey: key,
//           fileName: cleanName(f.originalname, mime),
//           mimeType: mime,
//           sizeBytes: f.size,
//           uploadedBy: ctx.actor.id,
//           uploadedByName: ctx.actor.name,
//         });
//       }
//       return await SupportFile.bulkCreate(rows);
//     } catch (err) {
//       await Promise.all(stored.map((k) => supportStorage.remove(k)));
//       throw err;
//     }
//   }

//   isAvailable(f: SupportFile): boolean {
//     if (f.revokedAt) return false;
//     if (f.expiresAt && f.expiresAt.getTime() < Date.now()) return false;
//     return true;
//   }

//   serialize(f: SupportFile, basePath: string) {
//     return {
//       id: f.id,
//       messageId: f.messageId,
//       name: f.fileName,
//       mimeType: f.mimeType,
//       sizeBytes: f.sizeBytes,
//       isImage: f.mimeType.startsWith("image/"),
//       available: this.isAvailable(f),
//       uploadedByName: f.uploadedByName,
//       createdAt: f.createdAt,
//       url: `${basePath}/files/${f.id}`,
//     };
//   }
// }

// export default new SupportFileService();

import path from "path";
import { v4 as uuidv4 } from "uuid";
import SupportFile from "../db/models/supportFile";
import supportStorage from "./supportStorage.service";
import {
  ALLOWED_FILE_MIME,
  MAX_FILES_PER_UPLOAD,
  MAX_FILE_BYTES,
  SUPPORT_FILES_PREFIX,
} from "../constants/support.constants";
import { BadRequestError } from "../utils/errors/app.error";

/** The first bytes of a real file - the browser-reported type is not trusted. */
function sniffMime(buf: Buffer): string | null {
  if (buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff)
    return "image/jpeg";
  if (
    buf
      .slice(0, 8)
      .equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
  )
    return "image/png";
  if (buf.slice(0, 4).toString("ascii") === "GIF8") return "image/gif";
  if (
    buf.slice(0, 4).toString("ascii") === "RIFF" &&
    buf.slice(8, 12).toString("ascii") === "WEBP"
  )
    return "image/webp";
  if (buf.slice(0, 5).toString("ascii") === "%PDF-") return "application/pdf";
  return null;
}

const EXT: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/gif": ".gif",
  "image/webp": ".webp",
  "application/pdf": ".pdf",
};

function cleanName(name: string, mime: string): string {
  const base = path
    .basename(name || "file")
    .replace(/[^\w.\- ()]/g, "_")
    .slice(0, 120);
  const hasExt = /\.[A-Za-z0-9]{2,5}$/.test(base);
  return hasExt ? base : `${base || "file"}${EXT[mime] || ""}`;
}

export interface UploadActor {
  id: string;
  name: string;
}

class SupportFileService {
  /** Validate every file first, then store them all (all-or-nothing). */
  async saveAll(
    files: Express.Multer.File[],
    ctx: {
      tenantId: string;
      ticketId: string;
      messageId: string;
      direction: "client_to_support" | "support_to_client";
      actor: UploadActor;
      /** Support Files options (staff can limit how long / how often a file can be opened). */
      opts?: {
        expiresInHours?: number;
        oneTime?: boolean;
        sensitive?: boolean;
      };
    },
  ) {
    if (!files.length) return [];
    if (files.length > MAX_FILES_PER_UPLOAD) {
      throw new BadRequestError(
        `You can attach up to ${MAX_FILES_PER_UPLOAD} files at a time.`,
      );
    }
    const checked = files.map((f) => {
      if (f.size > MAX_FILE_BYTES) {
        throw new BadRequestError(`"${f.originalname}" is larger than 10 MB.`);
      }
      const real = sniffMime(f.buffer);
      if (!real || !ALLOWED_FILE_MIME.includes(real)) {
        throw new BadRequestError(
          `"${f.originalname}" is not allowed. Attach images (JPG, PNG, WEBP, GIF) or PDF files only.`,
        );
      }
      return { f, mime: real };
    });

    const stored: string[] = [];
    try {
      const rows = [];
      for (const { f, mime } of checked) {
        const key = `${SUPPORT_FILES_PREFIX}/${ctx.tenantId}/${ctx.ticketId}/${uuidv4()}${EXT[mime]}`;
        await supportStorage.put(key, f.buffer, mime);
        stored.push(key);
        rows.push({
          tenantId: ctx.tenantId,
          ticketId: ctx.ticketId,
          messageId: ctx.messageId,
          direction: ctx.direction,
          storageKey: key,
          fileName: cleanName(f.originalname, mime),
          mimeType: mime,
          sizeBytes: f.size,
          uploadedBy: ctx.actor.id,
          uploadedByName: ctx.actor.name,
          oneTime: !!ctx.opts?.oneTime,
          isSensitive: !!ctx.opts?.sensitive,
          expiresAt: ctx.opts?.expiresInHours
            ? new Date(Date.now() + ctx.opts.expiresInHours * 3_600_000)
            : null,
        });
      }
      return await SupportFile.bulkCreate(rows);
    } catch (err) {
      await Promise.all(stored.map((k) => supportStorage.remove(k)));
      throw err;
    }
  }

  /** A "one time" file stops working for the client after the first download. */
  isUsedUp(f: SupportFile): boolean {
    return !!(
      f.oneTime &&
      f.downloadedAt &&
      f.direction === "support_to_client"
    );
  }

  isAvailable(f: SupportFile): boolean {
    if (f.revokedAt) return false;
    if (f.expiresAt && f.expiresAt.getTime() < Date.now()) return false;
    if (this.isUsedUp(f)) return false;
    return true;
  }

  statusOf(f: SupportFile): "available" | "revoked" | "expired" | "downloaded" {
    if (f.revokedAt) return "revoked";
    if (f.expiresAt && f.expiresAt.getTime() < Date.now()) return "expired";
    if (this.isUsedUp(f)) return "downloaded";
    return "available";
  }

  serialize(f: SupportFile, basePath: string) {
    return {
      id: f.id,
      messageId: f.messageId,
      name: f.fileName,
      mimeType: f.mimeType,
      sizeBytes: f.sizeBytes,
      // One-time and sensitive files are never previewed in the page (a preview
      // would use up the single download) - the person taps Download instead.
      isImage: f.mimeType.startsWith("image/") && !f.oneTime && !f.isSensitive,
      available: this.isAvailable(f),
      status: this.statusOf(f),
      oneTime: f.oneTime,
      sensitive: f.isSensitive,
      expiresAt: f.expiresAt,
      downloadedAt: f.downloadedAt,
      revokedAt: f.revokedAt,
      direction: f.direction,
      uploadedByName: f.uploadedByName,
      createdAt: f.createdAt,
      url: `${basePath}/files/${f.id}`,
    };
  }
}

export default new SupportFileService();
