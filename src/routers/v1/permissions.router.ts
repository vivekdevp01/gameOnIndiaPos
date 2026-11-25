// import express from "express";
// import {
//   getPermissionsCatalogHandler,
//   getPermissionsMatrixHandler,
//   getMyPermissionsHandler,
//   updatePermissionsMatrixHandler,
// } from "../../controllers/permissions.controller";
// import { validateRequestBody } from "../../validators";
// import { updatePermissionsMatrixSchema } from "../../dto/permission.dto";
// import { authenticate } from "../../middlewares/authenticate.middleware";
// import { authorize } from "../../middlewares/authorize.middleware";

// const permissionsRouter = express.Router();

// permissionsRouter.use(authenticate);

// // FIXED - /my is deliberately placed BEFORE the blanket
// // authorize("tenant_super_admin") below, and does NOT go through it.
// // It only ever returns the CALLING user's own role's grants (enforced
// // server-side in the service, never another role's), so any
// // authenticated role can call it safely. This is what Layout.jsx's nav
// // filtering and requirePermission() middleware actually use - without
// // it, a cashier or store manager has no way to ask "what am I allowed
// // to do" at all, and permission-based hiding/blocking can't work.
// permissionsRouter.get("/my", getMyPermissionsHandler);

// // Everything below THIS point stays Super Admin only - the actual
// // matrix-editing screen and its data.
// permissionsRouter.use(authorize("tenant_super_admin"));

// permissionsRouter.get("/catalog", getPermissionsCatalogHandler);
// permissionsRouter.get("/matrix", getPermissionsMatrixHandler);
// permissionsRouter.put(
//   "/matrix",
//   validateRequestBody(updatePermissionsMatrixSchema),
//   updatePermissionsMatrixHandler,
// );

// export default permissionsRouter;

import express from "express";
import {
  getPermissionsCatalogHandler,
  getPermissionsMatrixHandler,
  getMyPermissionsHandler,
  updatePermissionsMatrixHandler,
  getUserPermissionsHandler,
  updateUserPermissionsHandler,
} from "../../controllers/permissions.controller";
import { validateRequestBody } from "../../validators";
import {
  updatePermissionsMatrixSchema,
  updateUserPermissionsSchema,
} from "../../dto/permission.dto";
import { requirePermission } from "../../middlewares/requirePermission.middleware";
import { authenticate } from "../../middlewares/authenticate.middleware";
import { authorize } from "../../middlewares/authorize.middleware";

const permissionsRouter = express.Router();

permissionsRouter.use(authenticate);

// FIXED - /my is deliberately placed BEFORE the blanket
// authorize("tenant_super_admin") below, and does NOT go through it.
// It only ever returns the CALLING user's own role's grants (enforced
// server-side in the service, never another role's), so any
// authenticated role can call it safely. This is what Layout.jsx's nav
// filtering and requirePermission() middleware actually use - without
// it, a cashier or store manager has no way to ask "what am I allowed
// to do" at all, and permission-based hiding/blocking can't work.
permissionsRouter.get("/my", getMyPermissionsHandler);

// Everything below THIS point stays Super Admin only - the actual
// matrix-editing screen and its data.
// Phase 1C - per-person permissions. ONLY the Super Admin and a Controller
// (a Store Manager asks one of them). The service decides WHOSE permissions
// they may change (only people below them, in their own stores, never their
// own) and WHAT (never more than they have; "main" permissions only the Super
// Admin).
permissionsRouter.get(
  "/users/:id",
  authorize("tenant_super_admin", "controller"),
  requirePermission("staff.edit"),
  getUserPermissionsHandler,
);
permissionsRouter.put(
  "/users/:id",
  authorize("tenant_super_admin", "controller"),
  requirePermission("staff.edit"),
  validateRequestBody(updateUserPermissionsSchema),
  updateUserPermissionsHandler,
);

// The role-wise screen: Super Admin and Controller (main permissions stay
// Super-Admin-only inside the service).
permissionsRouter.use(authorize("tenant_super_admin", "controller"));

permissionsRouter.get("/catalog", getPermissionsCatalogHandler);
permissionsRouter.get("/matrix", getPermissionsMatrixHandler);
permissionsRouter.put(
  "/matrix",
  validateRequestBody(updatePermissionsMatrixSchema),
  updatePermissionsMatrixHandler,
);

export default permissionsRouter;
