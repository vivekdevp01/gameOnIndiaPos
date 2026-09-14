// import express from "express";
// import { authenticate } from "../../middlewares/authenticate.middleware";
// import { authorize } from "../../middlewares/authorize.middleware";
// import { validateRequestBody } from "../../validators";
// import {
//   createAnnouncementSchema,
//   updateAnnouncementSchema,
// } from "../../dto/announcement.dto";
// import {
//   createAnnouncementHandler,
//   listAnnouncementsHandler,
//   updateAnnouncementHandler,
//   deleteAnnouncementHandler,
// } from "../../controllers/announcement.controller";

// const announcementRouter = express.Router();

// announcementRouter.use(
//   authenticate,
//   authorize("tenant_super_admin", "location_admin"),
// );

// announcementRouter.post(
//   "/",
//   validateRequestBody(createAnnouncementSchema),
//   createAnnouncementHandler,
// );
// announcementRouter.get("/", listAnnouncementsHandler);
// announcementRouter.patch(
//   "/:id",
//   validateRequestBody(updateAnnouncementSchema),
//   updateAnnouncementHandler,
// );
// announcementRouter.delete("/:id", deleteAnnouncementHandler);

// export default announcementRouter;
import express from "express";
import { authenticate } from "../../middlewares/authenticate.middleware";
import { authorize } from "../../middlewares/authorize.middleware";
import { requireInternal } from "../../middlewares/requireInternal.middleware";
import { validateRequestBody } from "../../validators";
import {
  createAnnouncementSchema,
  updateAnnouncementSchema,
} from "../../dto/announcement.dto";
import {
  createAnnouncementHandler,
  listAnnouncementsHandler,
  updateAnnouncementHandler,
  deleteAnnouncementHandler,
} from "../../controllers/announcement.controller";

const announcementRouter = express.Router();

announcementRouter.use(
  authenticate,
  authorize("tenant_super_admin", "location_admin"),
  // NEW - built specifically for your own company's app, never
  // offered to any external tenant regardless of plan.
  requireInternal,
);

announcementRouter.post(
  "/",
  validateRequestBody(createAnnouncementSchema),
  createAnnouncementHandler,
);
announcementRouter.get("/", listAnnouncementsHandler);
announcementRouter.patch(
  "/:id",
  validateRequestBody(updateAnnouncementSchema),
  updateAnnouncementHandler,
);
announcementRouter.delete("/:id", deleteAnnouncementHandler);

export default announcementRouter;
