import fs from "fs";
import path from "path";
import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
} from "@aws-sdk/client-s3";
import s3Client, { S3_BUCKET } from "../config/s3.config";

/**
 * PRIVATE file storage for support attachments.
 *
 * Unlike /uploads (public images), nothing here is reachable by a plain URL:
 * every download goes through an authenticated API route that checks the
 * ticket first. Production uses the same S3/R2 bucket under a private prefix.
 * When S3 is not configured (local development / tests) it falls back to a
 * folder on disk so the feature can still be tried end-to-end.
 */
const useS3 = !!(process.env.S3_BUCKET && process.env.S3_ENDPOINT);
const LOCAL_ROOT = path.resolve(
  process.env.SUPPORT_FILES_LOCAL_DIR ||
    path.join(process.cwd(), "private-uploads"),
);

function localPath(key: string) {
  const full = path.resolve(LOCAL_ROOT, key);
  if (!full.startsWith(LOCAL_ROOT + path.sep))
    throw new Error("Bad storage key");
  return full;
}

class SupportStorageService {
  async put(key: string, body: Buffer, contentType: string): Promise<void> {
    if (useS3) {
      await s3Client.send(
        new PutObjectCommand({
          Bucket: S3_BUCKET,
          Key: key,
          Body: body,
          ContentType: contentType,
          CacheControl: "private, no-store",
        }),
      );
      return;
    }
    const full = localPath(key);
    await fs.promises.mkdir(path.dirname(full), { recursive: true });
    await fs.promises.writeFile(full, body);
  }

  async get(key: string): Promise<NodeJS.ReadableStream> {
    if (useS3) {
      const out = await s3Client.send(
        new GetObjectCommand({ Bucket: S3_BUCKET, Key: key }),
      );
      return out.Body as NodeJS.ReadableStream;
    }
    return fs.createReadStream(localPath(key));
  }

  async remove(key: string): Promise<void> {
    try {
      if (useS3) {
        await s3Client.send(
          new DeleteObjectCommand({ Bucket: S3_BUCKET, Key: key }),
        );
      } else {
        await fs.promises.unlink(localPath(key));
      }
    } catch {
      /* already gone - fine */
    }
  }
}

export default new SupportStorageService();
