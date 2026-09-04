// // import cloudinary from "../config/cloudinary.config";
// // import { BadRequestError } from "../utils/errors/app.error";

// // const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5MB
// // const ALLOWED_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"];
// // const MAX_FILES_PER_REQUEST = 10;

// // class UploadService {
// //   async uploadImage(
// //     file: Express.Multer.File,
// //     folder: string,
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

// //     return new Promise((resolve, reject) => {
// //       const uploadStream = cloudinary.uploader.upload_stream(
// //         {
// //           folder: `gameon/${folder}`,
// //           transformation: [{ fetch_format: "auto", quality: "auto" }],
// //         },
// //         (error, result) => {
// //           if (error || !result) {
// //             reject(
// //               error ?? new Error(`Upload failed for ${file.originalname}`),
// //             );
// //           } else {
// //             resolve(result.secure_url);
// //           }
// //         },
// //       );
// //       uploadStream.end(file.buffer);
// //     });
// //   }

// //   // NEW - same validation and upload path as uploadImage, run across
// //   // every file in the request. Uploaded in parallel rather than one
// //   // at a time, since Cloudinary handles concurrent uploads fine and
// //   // a batch of, say, 5 carousel images shouldn't take 5x as long as
// //   // uploading just one.
// //   async uploadImages(
// //     files: Express.Multer.File[],
// //     folder: string,
// //   ): Promise<string[]> {
// //     if (files.length > MAX_FILES_PER_REQUEST) {
// //       throw new BadRequestError(
// //         `Upload at most ${MAX_FILES_PER_REQUEST} images at once`,
// //       );
// //     }
// //     return Promise.all(files.map((file) => this.uploadImage(file, folder)));
// //   }
// // }

// // export default new UploadService();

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
//       transformation.width = width;
//       transformation.height = height;
//       transformation.crop = "fill";
//       transformation.gravity = "auto";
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
//   ): Promise<string[]> {
//     if (files.length > MAX_FILES_PER_REQUEST) {
//       throw new BadRequestError(
//         `Upload at most ${MAX_FILES_PER_REQUEST} images at once`,
//       );
//     }
//     return Promise.all(
//       files.map((file) => this.uploadImage(file, folder, width, height)),
//     );
//   }
// }

// export default new UploadService();

import cloudinary from "../config/cloudinary.config";
import { BadRequestError } from "../utils/errors/app.error";

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5MB
const ALLOWED_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_FILES_PER_REQUEST = 10;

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
}

export default new UploadService();
