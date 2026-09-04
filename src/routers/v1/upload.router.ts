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

uploadRouter.post(
  "/image",
  authenticate,
  authorize("tenant_super_admin", "location_admin"),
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
  authorize("tenant_super_admin", "location_admin"),
  upload.array("images", MAX_FILES_PER_REQUEST),
  uploadImagesHandler,
);

export default uploadRouter;
