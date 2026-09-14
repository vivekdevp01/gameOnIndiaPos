// import express from "express";
// import { authenticate } from "../../middlewares/authenticate.middleware";
// import { authorize } from "../../middlewares/authorize.middleware";
// import { validateRequestBody } from "../../validators";
// import {
//   createPromoSlideSchema,
//   updatePromoSlideSchema,
// } from "../../dto/promoSlide.dto";
// import {
//   createPromoSlideHandler,
//   listPromoSlidesHandler,
//   updatePromoSlideHandler,
//   deletePromoSlideHandler,
// } from "../../controllers/promoSlide.controller";

// const promoSlideRouter = express.Router();

// promoSlideRouter.use(
//   authenticate,
//   authorize("tenant_super_admin", "location_admin"),
// );

// promoSlideRouter.post(
//   "/",
//   validateRequestBody(createPromoSlideSchema),
//   createPromoSlideHandler,
// );
// promoSlideRouter.get("/", listPromoSlidesHandler);
// promoSlideRouter.patch(
//   "/:id",
//   validateRequestBody(updatePromoSlideSchema),
//   updatePromoSlideHandler,
// );
// promoSlideRouter.delete("/:id", deletePromoSlideHandler);

// export default promoSlideRouter;

import express from "express";
import { authenticate } from "../../middlewares/authenticate.middleware";
import { authorize } from "../../middlewares/authorize.middleware";
import { requireInternal } from "../../middlewares/requireInternal.middleware";
import { validateRequestBody } from "../../validators";
import {
  createPromoSlideSchema,
  updatePromoSlideSchema,
} from "../../dto/promoSlide.dto";
import {
  createPromoSlideHandler,
  listPromoSlidesHandler,
  updatePromoSlideHandler,
  deletePromoSlideHandler,
} from "../../controllers/promoSlide.controller";

const promoSlideRouter = express.Router();

promoSlideRouter.use(
  authenticate,
  authorize("tenant_super_admin", "location_admin"),
  // NEW - built specifically for your own company's home carousel,
  // never offered to any external tenant regardless of plan.
  requireInternal,
);

promoSlideRouter.post(
  "/",
  validateRequestBody(createPromoSlideSchema),
  createPromoSlideHandler,
);
promoSlideRouter.get("/", listPromoSlidesHandler);
promoSlideRouter.patch(
  "/:id",
  validateRequestBody(updatePromoSlideSchema),
  updatePromoSlideHandler,
);
promoSlideRouter.delete("/:id", deletePromoSlideHandler);

export default promoSlideRouter;
