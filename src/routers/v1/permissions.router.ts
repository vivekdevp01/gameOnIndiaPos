import express from "express";
import {
  getPermissionsCatalogHandler,
  getPermissionsMatrixHandler,
  updatePermissionsMatrixHandler,
} from "../../controllers/permissions.controller";
import { validateRequestBody } from "../../validators";
import { updatePermissionsMatrixSchema } from "../../dto/permission.dto";
import { authenticate } from "../../middlewares/authenticate.middleware";
import { authorize } from "../../middlewares/authorize.middleware";

const permissionsRouter = express.Router();

permissionsRouter.use(authenticate);
// Super Admin only, on every route in this file - matches "Permissions
// page should be visible to super admin only" exactly. A store manager
// or cashier has no reason to ever read or write this matrix.
permissionsRouter.use(authorize("tenant_super_admin"));

permissionsRouter.get("/catalog", getPermissionsCatalogHandler);
permissionsRouter.get("/matrix", getPermissionsMatrixHandler);
permissionsRouter.put(
  "/matrix",
  validateRequestBody(updatePermissionsMatrixSchema),
  updatePermissionsMatrixHandler,
);

export default permissionsRouter;
