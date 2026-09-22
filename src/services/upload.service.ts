// import cloudinary from "../config/cloudinary.config";
// import { BadRequestError } from "../utils/errors/app.error";

// const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5MB
// const ALLOWED_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"];
// const MAX_FILES_PER_REQUEST = 10;
// const MAX_RAW_SIZE_BYTES = 50 * 1024 * 1024; // 50MB - firmware files

// class UploadService {
//   async uploadImage(
//     file: Express.Multer.File,
//     folder: string,
//     width?: number,
//     height?: number,
//     mode: "crop" | "fit" = "crop",
//   ): Promise<string> {
//     if (!ALLOWED_MIME_TYPES.includes(file.mimetype)) {
//       throw new BadRequestError(
//         `${file.originalname}: only JPEG, PNG, or WebP images are allowed`,
//       );
//     }
//     if (file.size > MAX_FILE_SIZE_BYTES) {
//       throw new BadRequestError(
//         `${file.originalname}: image must be under 5MB`,
//       );
//     }

//     const transformation: Record<string, any> = {
//       fetch_format: "auto",
//       quality: "auto",
//     };
//     if (width && height) {
//       if (mode === "fit") {
//         // Never crops - scales down to fit WITHIN width x height,
//         // keeping the entire image and its real proportions intact.
//         // Right for logos, where cutting off any part is never
//         // acceptable, unlike a photo where filling the slot matters
//         // more than preserving every pixel of the original frame.
//         transformation.width = width;
//         transformation.height = height;
//         transformation.crop = "limit";
//       } else {
//         transformation.width = width;
//         transformation.height = height;
//         transformation.crop = "fill";
//         transformation.gravity = "auto";
//       }
//     }

//     return new Promise((resolve, reject) => {
//       const uploadStream = cloudinary.uploader.upload_stream(
//         {
//           folder: `gameon/${folder}`,
//           transformation: [transformation],
//         },
//         (error, result) => {
//           if (error || !result) {
//             reject(
//               error ?? new Error(`Upload failed for ${file.originalname}`),
//             );
//           } else {
//             resolve(result.secure_url);
//           }
//         },
//       );
//       uploadStream.end(file.buffer);
//     });
//   }

//   async uploadImages(
//     files: Express.Multer.File[],
//     folder: string,
//     width?: number,
//     height?: number,
//     mode: "crop" | "fit" = "crop",
//   ): Promise<string[]> {
//     if (files.length > MAX_FILES_PER_REQUEST) {
//       throw new BadRequestError(
//         `Upload at most ${MAX_FILES_PER_REQUEST} images at once`,
//       );
//     }
//     return Promise.all(
//       files.map((file) => this.uploadImage(file, folder, width, height, mode)),
//     );
//   }

//   // NEW - for non-image binary files (firmware .upd blobs). Uses
//   // resource_type: "raw" so Cloudinary stores it byte-for-byte
//   // without any image-processing pipeline, and crucially serves it
//   // with HTTP Range-request support - deviceFirmware.service.ts and
//   // the reader-gateway's getUpdateFile both rely on that for
//   // chunked (offset+len) downloads, matching the vendor protocol
//   // exactly without us needing our own disk-based chunking logic.
//   // No MIME-type check here (unlike uploadImage) - firmware blobs
//   // don't have a meaningful "allowed" content-type to validate
//   // against, only a size ceiling.
//   async uploadRawFile(
//     file: Express.Multer.File,
//     folder: string,
//   ): Promise<{ url: string; sizeBytes: number }> {
//     if (file.size > MAX_RAW_SIZE_BYTES) {
//       throw new BadRequestError(
//         `${file.originalname}: file must be under 50MB`,
//       );
//     }

//     return new Promise((resolve, reject) => {
//       const uploadStream = cloudinary.uploader.upload_stream(
//         {
//           folder: `gameon/${folder}`,
//           resource_type: "raw",
//         },
//         (error, result) => {
//           if (error || !result) {
//             reject(
//               error ?? new Error(`Upload failed for ${file.originalname}`),
//             );
//           } else {
//             resolve({ url: result.secure_url, sizeBytes: result.bytes });
//           }
//         },
//       );
//       uploadStream.end(file.buffer);
//     });
//   }
// }

// export default new UploadService();

import { v4 as uuidv4 } from "uuid";
import sharp from "sharp";
import { PutObjectCommand } from "@aws-sdk/client-s3";
import s3Client, { S3_BUCKET } from "../config/s3.config";
import { BadRequestError } from "../utils/errors/app.error";

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5MB
const ALLOWED_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_FILES_PER_REQUEST = 10;
const MAX_RAW_SIZE_BYTES = 50 * 1024 * 1024; // 50MB - firmware files

// function buildPublicUrl(key: string): string {
//   // Railway Buckets are PRIVATE - no direct public URL. Everything
//   // the browser/app loads goes through our own /files/:key proxy
//   // (see files.controller.ts) instead of a raw bucket-URL.
//   const base = process.env.APP_BASE_URL?.replace(/\/$/, "") || "";
//   return `${base}/files/${key}`;
// }

// FIXED - reads BACKEND_BASE_URL (already set in Railway's
// environment as "https://pos.gameonplay.in", the custom domain) -
// not a new APP_BASE_URL var, matching the naming this codebase
// already uses elsewhere for the same purpose.
// FIXED - uses APP_BASE_URL (points at Railway's own raw domain),
// NOT BACKEND_BASE_URL (the custom domain, pos.gameonplay.in). The
// custom domain's own routing/proxy setup may not forward /files/*
// paths through to this service - pointing file-serving URLs
// straight at Railway's domain sidesteps that entirely, independent
// of however the custom domain is configured.
function buildPublicUrl(key: string): string {
  const base = process.env.APP_BASE_URL?.replace(/\/$/, "");
  if (!base) {
    throw new Error(
      "APP_BASE_URL environment variable is not set - cannot build a valid file URL",
    );
  }
  return `${base}/files/${key}`;
}
class UploadService {
  // Images (logos, backgrounds, ad slides, branding, app promos) -
  // resized via sharp, converted to WebP, then pushed to S3. Returns
  // a public proxy URL that any <img>/<Image> tag can use directly.
  async uploadImage(
    file: Express.Multer.File,
    folder: string,
    width?: number,
    height?: number,
    mode: "crop" | "fit" = "crop",
  ): Promise<string> {
    if (!ALLOWED_MIME_TYPES.includes(file.mimetype)) {
      throw new BadRequestError(
        `${file.originalname}: only JPEG, PNG, or WebP images are allowed`,
      );
    }
    if (file.size > MAX_FILE_SIZE_BYTES) {
      throw new BadRequestError(
        `${file.originalname}: image must be under 5MB`,
      );
    }

    let pipeline = sharp(file.buffer).rotate(); // fixes camera-photo orientation
    if (width && height) {
      pipeline = pipeline.resize(width, height, {
        // "fit": never crop, scale down to stay WITHIN the box (logos)
        // "crop": fill the box exactly, cropping as needed (backgrounds/ads)
        fit: mode === "fit" ? "inside" : "cover",
        withoutEnlargement: mode === "fit",
      });
    }
    const outputBuffer = await pipeline
      .toFormat("webp", { quality: 85 })
      .toBuffer();

    const key = `${folder}/${uuidv4()}.webp`;
    await s3Client.send(
      new PutObjectCommand({
        Bucket: S3_BUCKET,
        Key: key,
        Body: outputBuffer,
        ContentType: "image/webp",
      }),
    );

    return buildPublicUrl(key);
  }

  async uploadImages(
    files: Express.Multer.File[],
    folder: string,
    width?: number,
    height?: number,
    mode: "crop" | "fit" = "crop",
  ): Promise<string[]> {
    if (files.length > MAX_FILES_PER_REQUEST) {
      throw new BadRequestError(
        `Upload at most ${MAX_FILES_PER_REQUEST} images at once`,
      );
    }
    return Promise.all(
      files.map((file) => this.uploadImage(file, folder, width, height, mode)),
    );
  }

  // For firmware .upd files - NOT an image, so no sharp/resize here
  // (that would corrupt a binary firmware blob). Returns the raw S3
  // KEY (not a URL) since firmware is only ever fetched internally
  // via the S3 SDK, never rendered in a browser.
  async uploadRawFile(
    file: Express.Multer.File,
    folder: string,
  ): Promise<{ key: string; sizeBytes: number }> {
    if (file.size > MAX_RAW_SIZE_BYTES) {
      throw new BadRequestError(
        `${file.originalname}: file must be under 50MB`,
      );
    }

    const key = `${folder}/${uuidv4()}-${file.originalname}`;
    await s3Client.send(
      new PutObjectCommand({
        Bucket: S3_BUCKET,
        Key: key,
        Body: file.buffer,
        ContentType: "application/octet-stream",
      }),
    );

    return { key, sizeBytes: file.size };
  }
}

export default new UploadService();
