// // // src/routers/v1/cardCategory.router.ts
// // import express from "express";
// // import {
// //   listCardCategoriesHandler,
// //   createCardCategoryHandler,
// //   updateCardCategoryHandler,
// //   deleteCardCategoryHandler,
// //   setCardCategoryStockHandler,
// //   adjustCardCategoryStockHandler,
// //   listAvailableCardCategoriesHandler,
// // } from "../../controllers/cardCategory.controller";
// // import { authenticate } from "../../middlewares/authenticate.middleware";
// // import { authorize } from "../../middlewares/authorize.middleware";

// // const cardCategoryRouter = express.Router();

// // cardCategoryRouter.use(authenticate);

// // // Cashier-facing - populates the card-creation manual dropdown and
// // // the stock-shortage picker. Kept ahead of the /:id routes below
// // // since it's a fixed path, not a param.
// // cardCategoryRouter.get(
// //   "/available",
// //   authorize("tenant_super_admin", "location_admin", "cashier"),
// //   listAvailableCardCategoriesHandler,
// // );

// // // Management view - full list including inactive categories, with
// // // per-location stock and live issued/lost counts.
// // cardCategoryRouter.get(
// //   "/",
// //   authorize("tenant_super_admin", "location_admin"),
// //   listCardCategoriesHandler,
// // );

// // // Category CRUD - superadmin only (see cardCategory.service.ts's
// // // assertTenantAdmin - a category is tenant-wide, not branch-scoped).
// // cardCategoryRouter.post(
// //   "/",
// //   authorize("tenant_super_admin"),
// //   createCardCategoryHandler,
// // );
// // cardCategoryRouter.patch(
// //   "/:id",
// //   authorize("tenant_super_admin"),
// //   updateCardCategoryHandler,
// // );
// // cardCategoryRouter.delete(
// //   "/:id",
// //   authorize("tenant_super_admin"),
// //   deleteCardCategoryHandler,
// // );

// // // Stock management - branch-scoped, so a location_admin can manage
// // // their own branch's stock too, not just a superadmin.
// // cardCategoryRouter.put(
// //   "/:id/stock",
// //   authorize("tenant_super_admin", "location_admin"),
// //   setCardCategoryStockHandler,
// // );
// // cardCategoryRouter.post(
// //   "/:id/stock/adjust",
// //   authorize("tenant_super_admin", "location_admin"),
// //   adjustCardCategoryStockHandler,
// // );

// // export default cardCategoryRouter;

// // src/routers/v1/cardCategory.router.ts
// import express from "express";
// import {
//   listCardCategoriesHandler,
//   createCardCategoryHandler,
//   updateCardCategoryHandler,
//   deleteCardCategoryHandler,
//   setCardCategoryStockHandler,
//   adjustCardCategoryStockHandler,
//   listAvailableCardCategoriesHandler,
// } from "../../controllers/cardCategory.controller";
// import { authenticate } from "../../middlewares/authenticate.middleware";
// import { authorize } from "../../middlewares/authorize.middleware";

// const cardCategoryRouter = express.Router();

// cardCategoryRouter.use(authenticate);

// // Cashier-facing - populates the card-creation manual dropdown and
// // the stock-shortage picker. Kept ahead of the /:id routes below
// // since it's a fixed path, not a param.
// cardCategoryRouter.get(
//   "/available",
//   authorize("tenant_super_admin", "location_admin", "cashier"),
//   listAvailableCardCategoriesHandler,
// );

// // Management view - full list including inactive categories, with
// // per-location stock and live issued/lost counts.
// cardCategoryRouter.get(
//   "/",
//   authorize("tenant_super_admin", "location_admin"),
//   listCardCategoriesHandler,
// );

// // Category CRUD - superadmin only (see cardCategory.service.ts's
// // assertTenantAdmin). A category now belongs to exactly ONE branch
// // (locationId, required in the create body) - the superadmin still
// // does the creating/editing/deleting, but picks which branch each
// // category is for, and it can never be moved to another branch
// // afterward.
// cardCategoryRouter.post(
//   "/",
//   authorize("tenant_super_admin"),
//   createCardCategoryHandler,
// );
// cardCategoryRouter.patch(
//   "/:id",
//   authorize("tenant_super_admin"),
//   updateCardCategoryHandler,
// );
// cardCategoryRouter.delete(
//   "/:id",
//   authorize("tenant_super_admin"),
//   deleteCardCategoryHandler,
// );

// // Stock management - branch-scoped, so a location_admin can manage
// // their own branch's stock too, not just a superadmin.
// cardCategoryRouter.put(
//   "/:id/stock",
//   authorize("tenant_super_admin", "location_admin"),
//   setCardCategoryStockHandler,
// );
// cardCategoryRouter.post(
//   "/:id/stock/adjust",
//   authorize("tenant_super_admin", "location_admin"),
//   adjustCardCategoryStockHandler,
// );

// export default cardCategoryRouter;

// src/routers/v1/cardCategory.router.ts
import express from "express";
import {
  listCardCategoriesHandler,
  createCardCategoryHandler,
  updateCardCategoryHandler,
  deleteCardCategoryHandler,
  setCardCategoryStockHandler,
  adjustCardCategoryStockHandler,
  listAvailableCardCategoriesHandler,
} from "../../controllers/cardCategory.controller";
import { authenticate } from "../../middlewares/authenticate.middleware";
import { authorize } from "../../middlewares/authorize.middleware";

const cardCategoryRouter = express.Router();

cardCategoryRouter.use(authenticate);

// Cashier-facing - populates the card-creation manual dropdown and
// the stock-shortage picker. Kept ahead of the /:id routes below
// since it's a fixed path, not a param.
cardCategoryRouter.get(
  "/available",
  authorize("tenant_super_admin", "location_admin", "cashier"),
  listAvailableCardCategoriesHandler,
);

// Management view - full list including inactive categories, with
// per-location stock and live issued/lost counts.
cardCategoryRouter.get(
  "/",
  authorize("tenant_super_admin", "location_admin"),
  listCardCategoriesHandler,
);

// Category create/update - superadmin, OR a location_admin managing
// their OWN branch (cardCategory.service.ts's assertCanManageCategory
// enforces this - a location_admin passing someone else's branch id
// gets a 403). A category now belongs to exactly ONE branch
// (locationId, required in the create body), picked once and never
// changeable afterward.
cardCategoryRouter.post(
  "/",
  authorize("tenant_super_admin", "location_admin"),
  createCardCategoryHandler,
);
cardCategoryRouter.patch(
  "/:id",
  authorize("tenant_super_admin", "location_admin"),
  updateCardCategoryHandler,
);
// Delete stays superadmin-only - permanent, unlike isActive:false
// above which a location_admin can already do.
cardCategoryRouter.delete(
  "/:id",
  authorize("tenant_super_admin"),
  deleteCardCategoryHandler,
);

// Stock management - branch-scoped, so a location_admin can manage
// their own branch's stock too, not just a superadmin.
cardCategoryRouter.put(
  "/:id/stock",
  authorize("tenant_super_admin", "location_admin"),
  setCardCategoryStockHandler,
);
cardCategoryRouter.post(
  "/:id/stock/adjust",
  authorize("tenant_super_admin", "location_admin"),
  adjustCardCategoryStockHandler,
);

export default cardCategoryRouter;
