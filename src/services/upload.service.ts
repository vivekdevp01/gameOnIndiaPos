// // export default new UploadService();

// import { shortId } from "../utils/helpers/shortId.helper";
// import { v4 as uuidv4 } from "uuid";
// import sharp from "sharp";
// import { PutObjectCommand } from "@aws-sdk/client-s3";
// import s3Client, { S3_BUCKET } from "../config/s3.config";
// import { BadRequestError } from "../utils/errors/app.error";

// const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5MB
// const ALLOWED_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"];
// const MAX_FILES_PER_REQUEST = 10;
// const MAX_RAW_SIZE_BYTES = 50 * 1024 * 1024; // 50MB - firmware files

// // Points at Railway's own raw domain (APP_BASE_URL), NOT
// // BACKEND_BASE_URL (the custom domain, pos.gameonplay.in) - the
// // custom domain's own routing/proxy setup doesn't forward /files/*
// // paths through to this service, so file-serving URLs are built
// // straight against Railway's domain to sidestep that entirely.
// function buildPublicUrl(key: string): string {
//   const base = process.env.APP_BASE_URL?.replace(/\/$/, "");
//   if (!base) {
//     throw new Error(
//       "APP_BASE_URL environment variable is not set - cannot build a valid file URL",
//     );
//   }
//   return `${base}/files/${key}`;
// }

// class UploadService {
//   // Images (logos, backgrounds, ad slides, branding, app promos) -
//   // resized via sharp then pushed to S3. Returns a public proxy URL
//   // that any <img>/<Image> tag can use directly.
//   async uploadImage(
//     file: Express.Multer.File,
//     folder: string,
//     width?: number,
//     height?: number,
//     mode: "crop" | "fit" | "contain" = "crop",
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

//     let pipeline = sharp(file.buffer).rotate(); // fixes camera-photo orientation
//     if (width && height) {
//       if (mode === "contain") {
//         // NEW - for general-purpose logos (tenant branding, sidebar,
//         // PDF headers) where NO device firmware requires an exact
//         // pixel canvas. Unlike "fit" below, this never pads with
//         // transparent space - it scales the image down to stay
//         // within width x height and keeps its REAL aspect ratio, so
//         // a wide banner logo stays a wide banner logo, and a square
//         // mark stays square. The output's actual dimensions vary by
//         // source image; only "fit" (for the reader's exact-pixel
//         // requirement) forces a fixed canvas.
//         pipeline = pipeline.resize(width, height, {
//           fit: "inside",
//           withoutEnlargement: true,
//         });
//       } else {
//         pipeline = pipeline.resize(width, height, {
//           // "fit": the arcade reader device's own firmware requires
//           // EXACT pixel dimensions ("必须为" = "must be" in the
//           // vendor's protocol doc) - "contain" (sharp's fit option,
//           // not this method's own "contain" mode above) pads the
//           // leftover space with transparency so the output canvas is
//           // always precisely width x height. This branch exists
//           // specifically for that hardware constraint; general logos
//           // should use mode: "contain" above instead, not this.
//           // "crop": fill the box exactly, cropping as needed
//           // (backgrounds/ads/photos).
//           fit: mode === "fit" ? "contain" : "cover",
//           background:
//             mode === "fit" ? { r: 0, g: 0, b: 0, alpha: 0 } : undefined,
//         });
//       }
//     }

//     // WebP is NOT readable by the reader's own firmware (vendor
//     // confirmed only JPG/JPEG/PNG). PNG is used uniformly (not
//     // JPEG) because logos need transparency support.
//     const outputBuffer = await pipeline
//       .toFormat("png", { quality: 85 })
//       .toBuffer();

//     // Short filename (8 chars, not a 36-char UUID) - the reader's
//     // firmware rejects filenames past a certain length.
//     const key = `${folder}/${shortId()}.png`;
//     await s3Client.send(
//       new PutObjectCommand({
//         Bucket: S3_BUCKET,
//         Key: key,
//         Body: outputBuffer,
//         ContentType: "image/png",
//       }),
//     );

//     return buildPublicUrl(key);
//   }

//   async uploadImages(
//     files: Express.Multer.File[],
//     folder: string,
//     width?: number,
//     height?: number,
//     mode: "crop" | "fit" | "contain" = "crop",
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

//   // For firmware .upd files - NOT an image, so no sharp/resize here
//   // (that would corrupt a binary firmware blob). Returns the raw S3
//   // KEY (not a URL) since firmware is only ever fetched internally
//   // via the S3 SDK, never rendered in a browser. Keeps uuidv4() here
//   // (unlike images above) - firmware filenames are never echoed back
//   // by the reader the way theme-asset filenames are.
//   async uploadRawFile(
//     file: Express.Multer.File,
//     folder: string,
//   ): Promise<{ key: string; sizeBytes: number }> {
//     if (file.size > MAX_RAW_SIZE_BYTES) {
//       throw new BadRequestError(
//         `${file.originalname}: file must be under 50MB`,
//       );
//     }

//     const key = `${folder}/${uuidv4()}-${file.originalname}`;
//     await s3Client.send(
//       new PutObjectCommand({
//         Bucket: S3_BUCKET,
//         Key: key,
//         Body: file.buffer,
//         ContentType: "application/octet-stream",
//       }),
//     );

//     return { key, sizeBytes: file.size };
//   }
// }

// export default new UploadService();

// // // // import cloudinary from "../config/cloudinary.config";
// // // // import { BadRequestError } from "../utils/errors/app.error";

// // // // const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5MB
// // // // const ALLOWED_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"];
// // // // const MAX_FILES_PER_REQUEST = 10;
// // // // const MAX_RAW_SIZE_BYTES = 50 * 1024 * 1024; // 50MB - firmware files

// // // // class UploadService {
// // // //   async uploadImage(
// // // //     file: Express.Multer.File,
// // // //     folder: string,
// // // //     width?: number,
// // // //     height?: number,
// // // //     mode: "crop" | "fit" = "crop",
// // // //   ): Promise<string> {
// // // //     if (!ALLOWED_MIME_TYPES.includes(file.mimetype)) {
// // // //       throw new BadRequestError(
// // // //         `${file.originalname}: only JPEG, PNG, or WebP images are allowed`,
// // // //       );
// // // //     }
// // // //     if (file.size > MAX_FILE_SIZE_BYTES) {
// // // //       throw new BadRequestError(
// // // //         `${file.originalname}: image must be under 5MB`,
// // // //       );
// // // //     }

// // // //     const transformation: Record<string, any> = {
// // // //       fetch_format: "auto",
// // // //       quality: "auto",
// // // //     };
// // // //     if (width && height) {
// // // //       if (mode === "fit") {
// // // //         // Never crops - scales down to fit WITHIN width x height,
// // // //         // keeping the entire image and its real proportions intact.
// // // //         // Right for logos, where cutting off any part is never
// // // //         // acceptable, unlike a photo where filling the slot matters
// // // //         // more than preserving every pixel of the original frame.
// // // //         transformation.width = width;
// // // //         transformation.height = height;
// // // //         transformation.crop = "limit";
// // // //       } else {
// // // //         transformation.width = width;
// // // //         transformation.height = height;
// // // //         transformation.crop = "fill";
// // // //         transformation.gravity = "auto";
// // // //       }
// // // //     }

// // // //     return new Promise((resolve, reject) => {
// // // //       const uploadStream = cloudinary.uploader.upload_stream(
// // // //         {
// // // //           folder: `gameon/${folder}`,
// // // //           transformation: [transformation],
// // // //         },
// // // //         (error, result) => {
// // // //           if (error || !result) {
// // // //             reject(
// // // //               error ?? new Error(`Upload failed for ${file.originalname}`),
// // // //             );
// // // //           } else {
// // // //             resolve(result.secure_url);
// // // //           }
// // // //         },
// // // //       );
// // // //       uploadStream.end(file.buffer);
// // // //     });
// // // //   }

// // // //   async uploadImages(
// // // //     files: Express.Multer.File[],
// // // //     folder: string,
// // // //     width?: number,
// // // //     height?: number,
// // // //     mode: "crop" | "fit" = "crop",
// // // //   ): Promise<string[]> {
// // // //     if (files.length > MAX_FILES_PER_REQUEST) {
// // // //       throw new BadRequestError(
// // // //         `Upload at most ${MAX_FILES_PER_REQUEST} images at once`,
// // // //       );
// // // //     }
// // // //     return Promise.all(
// // // //       files.map((file) => this.uploadImage(file, folder, width, height, mode)),
// // // //     );
// // // //   }

// // // //   // NEW - for non-image binary files (firmware .upd blobs). Uses
// // // //   // resource_type: "raw" so Cloudinary stores it byte-for-byte
// // // //   // without any image-processing pipeline, and crucially serves it
// // // //   // with HTTP Range-request support - deviceFirmware.service.ts and
// // // //   // the reader-gateway's getUpdateFile both rely on that for
// // // //   // chunked (offset+len) downloads, matching the vendor protocol
// // // //   // exactly without us needing our own disk-based chunking logic.
// // // //   // No MIME-type check here (unlike uploadImage) - firmware blobs
// // // //   // don't have a meaningful "allowed" content-type to validate
// // // //   // against, only a size ceiling.
// // // //   async uploadRawFile(
// // // //     file: Express.Multer.File,
// // // //     folder: string,
// // // //   ): Promise<{ url: string; sizeBytes: number }> {
// // // //     if (file.size > MAX_RAW_SIZE_BYTES) {
// // // //       throw new BadRequestError(
// // // //         `${file.originalname}: file must be under 50MB`,
// // // //       );
// // // //     }

// // // //     return new Promise((resolve, reject) => {
// // // //       const uploadStream = cloudinary.uploader.upload_stream(
// // // //         {
// // // //           folder: `gameon/${folder}`,
// // // //           resource_type: "raw",
// // // //         },
// // // //         (error, result) => {
// // // //           if (error || !result) {
// // // //             reject(
// // // //               error ?? new Error(`Upload failed for ${file.originalname}`),
// // // //             );
// // // //           } else {
// // // //             resolve({ url: result.secure_url, sizeBytes: result.bytes });
// // // //           }
// // // //         },
// // // //       );
// // // //       uploadStream.end(file.buffer);
// // // //     });
// // // //   }
// // // // }

// // // // export default new UploadService();

// // // import { v4 as uuidv4 } from "uuid";
// // // import sharp from "sharp";
// // // import { PutObjectCommand } from "@aws-sdk/client-s3";
// // // import s3Client, { S3_BUCKET } from "../config/s3.config";
// // // import { BadRequestError } from "../utils/errors/app.error";

// // // const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5MB
// // // const ALLOWED_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"];
// // // const MAX_FILES_PER_REQUEST = 10;
// // // const MAX_RAW_SIZE_BYTES = 50 * 1024 * 1024; // 50MB - firmware files

// // // // function buildPublicUrl(key: string): string {
// // // //   // Railway Buckets are PRIVATE - no direct public URL. Everything
// // // //   // the browser/app loads goes through our own /files/:key proxy
// // // //   // (see files.controller.ts) instead of a raw bucket-URL.
// // // //   const base = process.env.APP_BASE_URL?.replace(/\/$/, "") || "";
// // // //   return `${base}/files/${key}`;
// // // // }

// // // // FIXED - reads BACKEND_BASE_URL (already set in Railway's
// // // // environment as "https://pos.gameonplay.in", the custom domain) -
// // // // not a new APP_BASE_URL var, matching the naming this codebase
// // // // already uses elsewhere for the same purpose.
// // // // FIXED - uses APP_BASE_URL (points at Railway's own raw domain),
// // // // NOT BACKEND_BASE_URL (the custom domain, pos.gameonplay.in). The
// // // // custom domain's own routing/proxy setup may not forward /files/*
// // // // paths through to this service - pointing file-serving URLs
// // // // straight at Railway's domain sidesteps that entirely, independent
// // // // of however the custom domain is configured.
// // // function buildPublicUrl(key: string): string {
// // //   const base = process.env.APP_BASE_URL?.replace(/\/$/, "");
// // //   if (!base) {
// // //     throw new Error(
// // //       "APP_BASE_URL environment variable is not set - cannot build a valid file URL",
// // //     );
// // //   }
// // //   return `${base}/files/${key}`;
// // // }
// // // class UploadService {
// // //   // Images (logos, backgrounds, ad slides, branding, app promos) -
// // //   // resized via sharp, converted to WebP, then pushed to S3. Returns
// // //   // a public proxy URL that any <img>/<Image> tag can use directly.
// // //   async uploadImage(
// // //     file: Express.Multer.File,
// // //     folder: string,
// // //     width?: number,
// // //     height?: number,
// // //     mode: "crop" | "fit" = "crop",
// // //   ): Promise<string> {
// // //     if (!ALLOWED_MIME_TYPES.includes(file.mimetype)) {
// // //       throw new BadRequestError(
// // //         `${file.originalname}: only JPEG, PNG, or WebP images are allowed`,
// // //       );
// // //     }
// // //     if (file.size > MAX_FILE_SIZE_BYTES) {
// // //       throw new BadRequestError(
// // //         `${file.originalname}: image must be under 5MB`,
// // //       );
// // //     }

// // //     let pipeline = sharp(file.buffer).rotate(); // fixes camera-photo orientation
// // //     if (width && height) {
// // //       pipeline = pipeline.resize(width, height, {
// // //         // "fit": never crop, scale down to stay WITHIN the box (logos)
// // //         // "crop": fill the box exactly, cropping as needed (backgrounds/ads)
// // //         fit: mode === "fit" ? "inside" : "cover",
// // //         withoutEnlargement: mode === "fit",
// // //       });
// // //     }
// // //     const outputBuffer = await pipeline
// // //       .toFormat("webp", { quality: 85 })
// // //       .toBuffer();

// // //     const key = `${folder}/${uuidv4()}.webp`;
// // //     await s3Client.send(
// // //       new PutObjectCommand({
// // //         Bucket: S3_BUCKET,
// // //         Key: key,
// // //         Body: outputBuffer,
// // //         ContentType: "image/webp",
// // //       }),
// // //     );

// // //     return buildPublicUrl(key);
// // //   }

// // //   async uploadImages(
// // //     files: Express.Multer.File[],
// // //     folder: string,
// // //     width?: number,
// // //     height?: number,
// // //     mode: "crop" | "fit" = "crop",
// // //   ): Promise<string[]> {
// // //     if (files.length > MAX_FILES_PER_REQUEST) {
// // //       throw new BadRequestError(
// // //         `Upload at most ${MAX_FILES_PER_REQUEST} images at once`,
// // //       );
// // //     }
// // //     return Promise.all(
// // //       files.map((file) => this.uploadImage(file, folder, width, height, mode)),
// // //     );
// // //   }

// // //   // For firmware .upd files - NOT an image, so no sharp/resize here
// // //   // (that would corrupt a binary firmware blob). Returns the raw S3
// // //   // KEY (not a URL) since firmware is only ever fetched internally
// // //   // via the S3 SDK, never rendered in a browser.
// // //   async uploadRawFile(
// // //     file: Express.Multer.File,
// // //     folder: string,
// // //   ): Promise<{ key: string; sizeBytes: number }> {
// // //     if (file.size > MAX_RAW_SIZE_BYTES) {
// // //       throw new BadRequestError(
// // //         `${file.originalname}: file must be under 50MB`,
// // //       );
// // //     }

// // //     const key = `${folder}/${uuidv4()}-${file.originalname}`;
// // //     await s3Client.send(
// // //       new PutObjectCommand({
// // //         Bucket: S3_BUCKET,
// // //         Key: key,
// // //         Body: file.buffer,
// // //         ContentType: "application/octet-stream",
// // //       }),
// // //     );

// // //     return { key, sizeBytes: file.size };
// // //   }
// // // }

// // // export default new UploadService();

// // import { shortId } from "../utils/helpers/shortId.helper";
// // import { v4 as uuidv4 } from "uuid";
// // import sharp from "sharp";
// // import { PutObjectCommand } from "@aws-sdk/client-s3";
// // import s3Client, { S3_BUCKET } from "../config/s3.config";
// // import { BadRequestError } from "../utils/errors/app.error";

// // const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5MB
// // const ALLOWED_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"];
// // const MAX_FILES_PER_REQUEST = 10;
// // const MAX_RAW_SIZE_BYTES = 50 * 1024 * 1024; // 50MB - firmware files

// // // Points at Railway's own raw domain (APP_BASE_URL), NOT
// // // BACKEND_BASE_URL (the custom domain, pos.gameonplay.in) - the
// // // custom domain's own routing/proxy setup doesn't forward /files/*
// // // paths through to this service, so file-serving URLs are built
// // // straight against Railway's domain to sidestep that entirely.
// // function buildPublicUrl(key: string): string {
// //   const base = process.env.APP_BASE_URL?.replace(/\/$/, "");
// //   if (!base) {
// //     throw new Error(
// //       "APP_BASE_URL environment variable is not set - cannot build a valid file URL",
// //     );
// //   }
// //   return `${base}/files/${key}`;
// // }

// // class UploadService {
// //   // Images (logos, backgrounds, ad slides, branding, app promos) -
// //   // resized via sharp then pushed to S3. Returns a public proxy URL
// //   // that any <img>/<Image> tag can use directly.
// //   async uploadImage(
// //     file: Express.Multer.File,
// //     folder: string,
// //     width?: number,
// //     height?: number,
// //     mode: "crop" | "fit" = "crop",
// //   ): Promise<string> {
// //     if (!ALLOWED_MIME_TYPES.includes(file.mimetype)) {
// //       throw new BadRequestError(
// //         `${file.originalname}: only JPEG, PNG, or WebP images are allowed`,
// //       );
// //     }
// //     if (file.size > MAX_FILE_SIZE_BYTES) {
// //       throw new BadRequestError(
// //         `${file.originalname}: image must be under 5MB`,
// //       );
// //     }

// //     // let pipeline = sharp(file.buffer).rotate(); // fixes camera-photo orientation
// //     // if (width && height) {
// //     //   pipeline = pipeline.resize(width, height, {
// //     //     // "fit": never crop, scale down to stay WITHIN the box (logos)
// //     //     // "crop": fill the box exactly, cropping as needed (backgrounds/ads)
// //     //     fit: mode === "fit" ? "inside" : "cover",
// //     //     withoutEnlargement: mode === "fit",
// //     //   });
// //     // }
// //     let pipeline = sharp(file.buffer).rotate(); // fixes camera-photo orientation
// //     if (width && height) {
// //       pipeline = pipeline.resize(width, height, {
// //         // FIXED - the actual bug. "inside" scales an image to fit
// //         // WITHIN width x height but does NOT pad to fill it, so a
// //         // non-square source (e.g. 1000x600) resized to a 200x200
// //         // target produced an actual output like 200x120 - not
// //         // 200x200. The vendor's protocol doc requires EXACT pixel
// //         // dimensions ("必须为" = "must be", not "up to"), so the
// //         // reader's own firmware silently rejected any file that
// //         // wasn't precisely the required size, even though the PNG
// //         // itself downloaded fine (server-side was never the
// //         // problem). "contain" preserves the same never-crop
// //         // behavior for logos but pads the leftover space so the
// //         // output is ALWAYS exactly width x height.
// //         fit: mode === "fit" ? "contain" : "cover",
// //         // Transparent padding for logos - matches the vendor doc's
// //         // own PNG-with-transparency expectation, and looks correct
// //         // against any background color the reader itself renders
// //         // behind the logo.
// //         background: mode === "fit" ? { r: 0, g: 0, b: 0, alpha: 0 } : undefined,
// //       });
// //     }

// //     // FIXED - was WebP. The vendor confirmed the reader's own
// //     // firmware can only decode JPG/JPEG/PNG - WebP is not readable by
// //     // the hardware at all, regardless of filename length. PNG is
// //     // used uniformly (not JPEG) because logos need transparency
// //     // support, which JPEG doesn't have.
// //     const outputBuffer = await pipeline
// //       .toFormat("png", { quality: 85 })
// //       .toBuffer();

// //     // FIXED - was uuidv4() (36 chars, e.g.
// //     // "f47ac10b-58cc-4372-a567-0e02b2c3d479.png"). The reader's
// //     // firmware apparently rejects filenames past a certain length -
// //     // shortId() (8 chars) is well under whatever that limit is.
// //     const key = `${folder}/${shortId()}.png`;
// //     await s3Client.send(
// //       new PutObjectCommand({
// //         Bucket: S3_BUCKET,
// //         Key: key,
// //         Body: outputBuffer,
// //         ContentType: "image/png",
// //       }),
// //     );

// //     return buildPublicUrl(key);
// //   }

// //   async uploadImages(
// //     files: Express.Multer.File[],
// //     folder: string,
// //     width?: number,
// //     height?: number,
// //     mode: "crop" | "fit" = "crop",
// //   ): Promise<string[]> {
// //     if (files.length > MAX_FILES_PER_REQUEST) {
// //       throw new BadRequestError(
// //         `Upload at most ${MAX_FILES_PER_REQUEST} images at once`,
// //       );
// //     }
// //     return Promise.all(
// //       files.map((file) => this.uploadImage(file, folder, width, height, mode)),
// //     );
// //   }

// //   // For firmware .upd files - NOT an image, so no sharp/resize here
// //   // (that would corrupt a binary firmware blob). Returns the raw S3
// //   // KEY (not a URL) since firmware is only ever fetched internally
// //   // via the S3 SDK, never rendered in a browser. Keeps uuidv4() here
// //   // (unlike images above) - firmware filenames are never echoed back
// //   // by the reader the way theme-asset filenames are (the update
// //   // protocol references firmware by ModuleVer, not by filename), so
// //   // the length-limit that affects images doesn't apply here.
// //   async uploadRawFile(
// //     file: Express.Multer.File,
// //     folder: string,
// //   ): Promise<{ key: string; sizeBytes: number }> {
// //     if (file.size > MAX_RAW_SIZE_BYTES) {
// //       throw new BadRequestError(
// //         `${file.originalname}: file must be under 50MB`,
// //       );
// //     }

// //     const key = `${folder}/${uuidv4()}-${file.originalname}`;
// //     await s3Client.send(
// //       new PutObjectCommand({
// //         Bucket: S3_BUCKET,
// //         Key: key,
// //         Body: file.buffer,
// //         ContentType: "application/octet-stream",
// //       }),
// //     );

// //     return { key, sizeBytes: file.size };
// //   }
// // }

// // export default new UploadService();

// import { shortId } from "../utils/helpers/shortId.helper";
// import { v4 as uuidv4 } from "uuid";
// import sharp from "sharp";
// import { PutObjectCommand } from "@aws-sdk/client-s3";
// import s3Client, { S3_BUCKET } from "../config/s3.config";
// import { BadRequestError } from "../utils/errors/app.error";

// const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5MB
// const ALLOWED_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"];
// const MAX_FILES_PER_REQUEST = 10;
// const MAX_RAW_SIZE_BYTES = 50 * 1024 * 1024; // 50MB - firmware files

// // Points at Railway's own raw domain (APP_BASE_URL), NOT
// // BACKEND_BASE_URL (the custom domain, pos.gameonplay.in) - the
// // custom domain's own routing/proxy setup doesn't forward /files/*
// // paths through to this service, so file-serving URLs are built
// // straight against Railway's domain to sidestep that entirely.
// function buildPublicUrl(key: string): string {
//   const base = process.env.APP_BASE_URL?.replace(/\/$/, "");
//   if (!base) {
//     throw new Error(
//       "APP_BASE_URL environment variable is not set - cannot build a valid file URL",
//     );
//   }
//   return `${base}/files/${key}`;
// }

// class UploadService {
//   // Images (logos, backgrounds, ad slides, branding, app promos) -
//   // resized via sharp then pushed to S3. Returns a public proxy URL
//   // that any <img>/<Image> tag can use directly.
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

//     let pipeline = sharp(file.buffer).rotate(); // fixes camera-photo orientation
//     if (width && height) {
//       pipeline = pipeline.resize(width, height, {
//         // "inside" scales WITHIN the box but doesn't pad to fill it,
//         // so a non-square source could produce a non-exact output
//         // size. The vendor's protocol requires EXACT pixel
//         // dimensions ("必须为" = "must be"), so "contain" is used
//         // instead for logos - preserves the never-crop behavior but
//         // pads the leftover space so the output is always exactly
//         // width x height.
//         fit: mode === "fit" ? "contain" : "cover",
//         // Transparent padding for logos - matches the vendor doc's
//         // own PNG-with-transparency expectation.
//         background: mode === "fit" ? { r: 0, g: 0, b: 0, alpha: 0 } : undefined,
//       });
//     }

//     // WebP is NOT readable by the reader's own firmware (vendor
//     // confirmed only JPG/JPEG/PNG). PNG is used uniformly (not
//     // JPEG) because logos need transparency support.
//     const outputBuffer = await pipeline
//       .toFormat("png", { quality: 85 })
//       .toBuffer();

//     // Short filename (8 chars, not a 36-char UUID) - the reader's
//     // firmware rejects filenames past a certain length.
//     const key = `${folder}/${shortId()}.png`;
//     await s3Client.send(
//       new PutObjectCommand({
//         Bucket: S3_BUCKET,
//         Key: key,
//         Body: outputBuffer,
//         ContentType: "image/png",
//       }),
//     );

//     return buildPublicUrl(key);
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

//   // For firmware .upd files - NOT an image, so no sharp/resize here
//   // (that would corrupt a binary firmware blob). Returns the raw S3
//   // KEY (not a URL) since firmware is only ever fetched internally
//   // via the S3 SDK, never rendered in a browser. Keeps uuidv4() here
//   // (unlike images above) - firmware filenames are never echoed back
//   // by the reader the way theme-asset filenames are.
//   async uploadRawFile(
//     file: Express.Multer.File,
//     folder: string,
//   ): Promise<{ key: string; sizeBytes: number }> {
//     if (file.size > MAX_RAW_SIZE_BYTES) {
//       throw new BadRequestError(
//         `${file.originalname}: file must be under 50MB`,
//       );
//     }

//     const key = `${folder}/${uuidv4()}-${file.originalname}`;
//     await s3Client.send(
//       new PutObjectCommand({
//         Bucket: S3_BUCKET,
//         Key: key,
//         Body: file.buffer,
//         ContentType: "application/octet-stream",
//       }),
//     );

//     return { key, sizeBytes: file.size };
//   }
// }

// export default new UploadService();

import { shortId } from "../utils/helpers/shortId.helper";
import { v4 as uuidv4 } from "uuid";
import sharp from "sharp";
import { PutObjectCommand } from "@aws-sdk/client-s3";
import s3Client, { S3_BUCKET } from "../config/s3.config";
import { BadRequestError } from "../utils/errors/app.error";

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5MB
const ALLOWED_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_FILES_PER_REQUEST = 10;
const MAX_RAW_SIZE_BYTES = 50 * 1024 * 1024; // 50MB - firmware files

// Points at Railway's own raw domain (APP_BASE_URL), NOT
// BACKEND_BASE_URL (the custom domain, pos.gameonplay.in) - the
// custom domain's own routing/proxy setup doesn't forward /files/*
// paths through to this service, so file-serving URLs are built
// straight against Railway's domain to sidestep that entirely.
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
  // resized via sharp then pushed to S3. Returns a public proxy URL
  // that any <img>/<Image> tag can use directly.
  async uploadImage(
    file: Express.Multer.File,
    folder: string,
    width?: number,
    height?: number,
    mode: "crop" | "fit" | "contain" = "crop",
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
      if (mode === "contain") {
        // NEW - for general-purpose logos (tenant branding, sidebar,
        // PDF headers) where NO device firmware requires an exact
        // pixel canvas. Unlike "fit" below, this never pads with
        // transparent space - it scales the image down to stay
        // within width x height and keeps its REAL aspect ratio, so
        // a wide banner logo stays a wide banner logo, and a square
        // mark stays square. The output's actual dimensions vary by
        // source image; only "fit" (for the reader's exact-pixel
        // requirement) forces a fixed canvas.
        pipeline = pipeline.resize(width, height, {
          fit: "inside",
          withoutEnlargement: true,
        });
      } else {
        pipeline = pipeline.resize(width, height, {
          // "fit": the arcade reader device's own firmware requires
          // EXACT pixel dimensions ("必须为" = "must be" in the
          // vendor's protocol doc) - "contain" (sharp's fit option,
          // not this method's own "contain" mode above) pads the
          // leftover space with transparency so the output canvas is
          // always precisely width x height. This branch exists
          // specifically for that hardware constraint; general logos
          // should use mode: "contain" above instead, not this.
          // "crop": fill the box exactly, cropping as needed
          // (backgrounds/ads/photos).
          fit: mode === "fit" ? "contain" : "cover",
          background:
            mode === "fit" ? { r: 0, g: 0, b: 0, alpha: 0 } : undefined,
        });
      }
    }

    // WebP is NOT readable by the reader's own firmware (vendor
    // confirmed only JPG/JPEG/PNG). PNG is used uniformly (not
    // JPEG) because logos need transparency support.
    const outputBuffer = await pipeline
      .toFormat("png", { quality: 85 })
      .toBuffer();

    // Short filename (8 chars, not a 36-char UUID) - the reader's
    // firmware rejects filenames past a certain length.
    const key = `${folder}/${shortId()}.png`;
    await s3Client.send(
      new PutObjectCommand({
        Bucket: S3_BUCKET,
        Key: key,
        Body: outputBuffer,
        ContentType: "image/png",
      }),
    );

    return buildPublicUrl(key);
  }

  async uploadImages(
    files: Express.Multer.File[],
    folder: string,
    width?: number,
    height?: number,
    mode: "crop" | "fit" | "contain" = "crop",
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

  // NEW (soft-play chime per branch) - a store manager's own custom
  // "timer's up" alert sound for the soft-play display. Not an image
  // (no sharp/resize), but unlike uploadRawFile below, this DOES
  // return a playable public URL (not just an S3 key), since the
  // display's <audio>/Audio() needs a URL it can fetch directly.
  async uploadAudio(
    file: Express.Multer.File,
    folder: string,
  ): Promise<string> {
    const ALLOWED_AUDIO_TYPES = [
      "audio/mpeg", // .mp3
      "audio/mp3",
      "audio/wav",
      "audio/x-wav",
      "audio/ogg",
      "audio/mp4",
      "audio/x-m4a",
    ];
    const MAX_AUDIO_SIZE_BYTES = 3 * 1024 * 1024; // 3MB - plenty for a short chime

    if (!ALLOWED_AUDIO_TYPES.includes(file.mimetype)) {
      throw new BadRequestError(
        `${file.originalname}: only MP3, WAV, OGG, or M4A audio files are allowed`,
      );
    }
    if (file.size > MAX_AUDIO_SIZE_BYTES) {
      throw new BadRequestError(
        `${file.originalname}: audio must be under 3MB`,
      );
    }

    const ext = file.originalname.split(".").pop()?.toLowerCase() || "mp3";
    const key = `${folder}/${shortId()}.${ext}`;
    await s3Client.send(
      new PutObjectCommand({
        Bucket: S3_BUCKET,
        Key: key,
        Body: file.buffer,
        ContentType: file.mimetype,
      }),
    );

    return buildPublicUrl(key);
  }

  // For firmware .upd files - NOT an image, so no sharp/resize here
  // (that would corrupt a binary firmware blob). Returns the raw S3
  // KEY (not a URL) since firmware is only ever fetched internally
  // via the S3 SDK, never rendered in a browser. Keeps uuidv4() here
  // (unlike images above) - firmware filenames are never echoed back
  // by the reader the way theme-asset filenames are.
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
