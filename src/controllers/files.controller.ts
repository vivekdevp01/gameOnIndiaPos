// import { Request, Response, NextFunction } from "express";
// import { GetObjectCommand } from "@aws-sdk/client-s3";
// import s3Client, { S3_BUCKET } from "../config/s3.config";

// export async function serveFileHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   try {
//     // Express 5's named wildcard ("/*splat") puts the captured path in
//     // req.params.splat (an array of segments) rather than the old
//     // numeric req.params[0] - joined back into the full "folder/key.webp"
//     // path.
//     const key = Array.isArray(req.params.splat)
//       ? req.params.splat.join("/")
//       : (req.params as any)[0];
//     if (!key) {
//       res.status(400).end();
//       return;
//     }

//     const result = await s3Client.send(
//       new GetObjectCommand({ Bucket: S3_BUCKET, Key: key }),
//     );

//     res.set("Content-Type", result.ContentType || "application/octet-stream");
//     // 1-year cache, safe because every key is a fresh UUID - a given
//     // key's content NEVER changes once written.
//     res.set("Cache-Control", "public, max-age=31536000, immutable");

//     const stream = result.Body as NodeJS.ReadableStream;
//     stream.pipe(res);
//   } catch (err: any) {
//     if (err.name === "NoSuchKey") {
//       res.status(404).end();
//       return;
//     }
//     next(err);
//   }
// }

import { Request, Response, NextFunction } from "express";
import { GetObjectCommand } from "@aws-sdk/client-s3";
import s3Client, { S3_BUCKET } from "../config/s3.config";

export async function serveFileHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    // Express 5's named wildcard ("/*splat") puts the captured path in
    // req.params.splat (an array of segments) rather than the old
    // numeric req.params[0] - joined back into the full "folder/key.webp"
    // path.
    const key = Array.isArray(req.params.splat)
      ? req.params.splat.join("/")
      : (req.params as any)[0];
    if (!key) {
      res.status(400).end();
      return;
    }

    const result = await s3Client.send(
      new GetObjectCommand({ Bucket: S3_BUCKET, Key: key }),
    );

    res.set("Content-Type", result.ContentType || "application/octet-stream");
    // 1-year cache, safe because every key is a fresh UUID - a given
    // key's content NEVER changes once written.
    res.set("Cache-Control", "public, max-age=31536000, immutable");
    // FIXED - the actual bug. Helmet's default middleware (mounted
    // globally in server.ts) sets Cross-Origin-Resource-Policy:
    // same-origin on every response, which silently blocks an <img>
    // tag on a DIFFERENT origin (the frontend's own domain) from
    // rendering this image - even though the request itself still
    // succeeds with 200 OK, which is why it looked fine in the
    // Network tab but never actually showed up on the page.
    // Overriding it here lets images be embedded cross-origin, which
    // is exactly what this public file-serving route needs.
    res.set("Cross-Origin-Resource-Policy", "cross-origin");

    const stream = result.Body as NodeJS.ReadableStream;
    stream.pipe(res);
  } catch (err: any) {
    if (err.name === "NoSuchKey") {
      res.status(404).end();
      return;
    }
    next(err);
  }
}
