// import express from "express";
// import multer from "multer";
// import { authenticate } from "../../middlewares/authenticate.middleware";
// import { authorize } from "../../middlewares/authorize.middleware";
// import {
//   uploadImageHandler,
//   uploadImagesHandler,
// } from "../../controllers/upload.controller";

// // Memory storage, not disk - a file only ever needs to exist long
// // enough to stream straight through to Cloudinary, never saved
// // locally on this server at any point.
// const upload = multer({ storage: multer.memoryStorage() });
// const MAX_FILES_PER_REQUEST = 10;

// const uploadRouter = express.Router();

// uploadRouter.post(
//   "/image",
//   authenticate,
//   authorize("tenant_super_admin", "location_admin"),
//   upload.single("image"),
//   uploadImageHandler,
// );

// // NEW - multi-file variant. Field name is "images" (plural), distinct
// // from the single endpoint's "image" - the frontend picks which
// // route to call based on whether it's uploading one thing or a
// // batch, rather than one endpoint trying to handle both shapes.
// uploadRouter.post(
//   "/images",
//   authenticate,
//   authorize("tenant_super_admin", "location_admin"),
//   upload.array("images", MAX_FILES_PER_REQUEST),
//   uploadImagesHandler,
// );

// export default uploadRouter;

import express from "express";
import multer from "multer";
import { authenticate } from "../../middlewares/authenticate.middleware";
import { authorize } from "../../middlewares/authorize.middleware";
import {
  uploadImageHandler,
  uploadImagesHandler,
} from "../../controllers/upload.controller";

// Memory storage, not disk - a file only ever needs to exist long
// enough to stream straight through to Cloudinary, never saved
// locally on this server at any point.
const upload = multer({ storage: multer.memoryStorage() });
const MAX_FILES_PER_REQUEST = 10;

const uploadRouter = express.Router();

// NEW - "platform_admin" added to both routes below. This endpoint
// never touches tenantId (see uploadImageHandler/uploadService - it's
// just file -> Cloudinary -> url), so there was no technical reason
// it was tenant-only; it was just never opened up to the platform
// panel. Without this, PlatformTenants.jsx's new logo-upload picker
// would 403 the moment a platform admin tried to use it.
uploadRouter.post(
  "/image",
  authenticate,
  authorize("platform_admin", "tenant_super_admin", "location_admin"),
  upload.single("image"),
  uploadImageHandler,
);

// NEW - multi-file variant. Field name is "images" (plural), distinct
// from the single endpoint's "image" - the frontend picks which
// route to call based on whether it's uploading one thing or a
// batch, rather than one endpoint trying to handle both shapes.
uploadRouter.post(
  "/images",
  authenticate,
  authorize("platform_admin", "tenant_super_admin", "location_admin"),
  upload.array("images", MAX_FILES_PER_REQUEST),
  uploadImagesHandler,
);

export default uploadRouter;
