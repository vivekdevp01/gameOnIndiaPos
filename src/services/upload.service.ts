// import cloudinary from "../config/cloudinary.config";
// import { BadRequestError } from "../utils/errors/app.error";

// const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5MB
// const ALLOWED_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"];
// const MAX_FILES_PER_REQUEST = 10;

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
// }

// export default new UploadService();

import cloudinary from "../config/cloudinary.config";
import { BadRequestError } from "../utils/errors/app.error";

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5MB
const ALLOWED_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_FILES_PER_REQUEST = 10;
const MAX_RAW_SIZE_BYTES = 50 * 1024 * 1024; // 50MB - firmware files

class UploadService {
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

    const transformation: Record<string, any> = {
      fetch_format: "auto",
      quality: "auto",
    };
    if (width && height) {
      if (mode === "fit") {
        // Never crops - scales down to fit WITHIN width x height,
        // keeping the entire image and its real proportions intact.
        // Right for logos, where cutting off any part is never
        // acceptable, unlike a photo where filling the slot matters
        // more than preserving every pixel of the original frame.
        transformation.width = width;
        transformation.height = height;
        transformation.crop = "limit";
      } else {
        transformation.width = width;
        transformation.height = height;
        transformation.crop = "fill";
        transformation.gravity = "auto";
      }
    }

    return new Promise((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          folder: `gameon/${folder}`,
          transformation: [transformation],
        },
        (error, result) => {
          if (error || !result) {
            reject(
              error ?? new Error(`Upload failed for ${file.originalname}`),
            );
          } else {
            resolve(result.secure_url);
          }
        },
      );
      uploadStream.end(file.buffer);
    });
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

  // NEW - for non-image binary files (firmware .upd blobs). Uses
  // resource_type: "raw" so Cloudinary stores it byte-for-byte
  // without any image-processing pipeline, and crucially serves it
  // with HTTP Range-request support - deviceFirmware.service.ts and
  // the reader-gateway's getUpdateFile both rely on that for
  // chunked (offset+len) downloads, matching the vendor protocol
  // exactly without us needing our own disk-based chunking logic.
  // No MIME-type check here (unlike uploadImage) - firmware blobs
  // don't have a meaningful "allowed" content-type to validate
  // against, only a size ceiling.
  async uploadRawFile(
    file: Express.Multer.File,
    folder: string,
  ): Promise<{ url: string; sizeBytes: number }> {
    if (file.size > MAX_RAW_SIZE_BYTES) {
      throw new BadRequestError(
        `${file.originalname}: file must be under 50MB`,
      );
    }

    return new Promise((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          folder: `gameon/${folder}`,
          resource_type: "raw",
        },
        (error, result) => {
          if (error || !result) {
            reject(
              error ?? new Error(`Upload failed for ${file.originalname}`),
            );
          } else {
            resolve({ url: result.secure_url, sizeBytes: result.bytes });
          }
        },
      );
      uploadStream.end(file.buffer);
    });
  }
}

export default new UploadService();
