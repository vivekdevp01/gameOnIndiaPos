import express from "express";
import {
  listCategoriesHandler,
  createCategoryHandler,
  importCategoriesHandler,
  renameCategoryHandler,
  setCategoryActiveHandler,
  deleteCategoryHandler,
} from "../../controllers/expenseCategory.controller";
import { authenticate } from "../../middlewares/authenticate.middleware";
import { requireFeature } from "../../middlewares/requireFeature.middleware";
import { authorize } from "../../middlewares/authorize.middleware";

// Expense categories. Same gate as the expense screen itself (feature flag +
// super admin / store manager). Adding a category is open to both - a manager
// can add "Staff Food" on the spot - but renaming, merging, hiding and
// deleting change the owner's books, so those are super admin only.
const expenseCategoryRouter = express.Router();

expenseCategoryRouter.use(authenticate);
expenseCategoryRouter.use(requireFeature("expense_management"));

expenseCategoryRouter.get(
  "/",
  authorize("tenant_super_admin", "location_admin"),
  listCategoriesHandler,
);
expenseCategoryRouter.post(
  "/",
  authorize("tenant_super_admin", "location_admin"),
  createCategoryHandler,
);

expenseCategoryRouter.post(
  "/import",
  authorize("tenant_super_admin"),
  importCategoriesHandler,
);
expenseCategoryRouter.put(
  "/:id",
  authorize("tenant_super_admin"),
  renameCategoryHandler,
);
expenseCategoryRouter.patch(
  "/:id/active",
  authorize("tenant_super_admin"),
  setCategoryActiveHandler,
);
expenseCategoryRouter.delete(
  "/:id",
  authorize("tenant_super_admin"),
  deleteCategoryHandler,
);

export default expenseCategoryRouter;
