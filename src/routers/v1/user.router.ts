// // import express from "express";
// // import {
// //   createUserHandler,
// //   updateUserHandler,
// //   listUsersHandler,
// //   getUserByIdHandler,
// //   deactivateUserHandler,
// //   reactivateUserHandler,
// //   deleteUserHandler,
// // } from "../../controllers/user.controller";
// // import { validateRequestBody } from "../../validators";
// // import { createUserSchema, updateUserSchema } from "../../dto/user.dto";
// // import { authenticate } from "../../middlewares/authenticate.middleware";
// // import { authorize } from "../../middlewares/authorize.middleware";

// // const userRouter = express.Router();

// // userRouter.use(authenticate);

// // // Coarse gate: a cashier can never reach ANY of these routes. Finer
// // // rules (location_admin can only touch cashiers on their own branches,
// // // can't create/edit another admin, can't hard-delete anyone, can't act
// // // on their own account) are enforced inside userService, not here.
// // userRouter.use(authorize("tenant_super_admin", "location_admin"));

// // userRouter.post("/", validateRequestBody(createUserSchema), createUserHandler);
// // userRouter.get("/", listUsersHandler);
// // userRouter.get("/:id", getUserByIdHandler);
// // userRouter.patch(
// //   "/:id",
// //   validateRequestBody(updateUserSchema),
// //   updateUserHandler,
// // );
// // userRouter.post("/:id/deactivate", deactivateUserHandler);
// // userRouter.post("/:id/reactivate", reactivateUserHandler);

// // // Only tenant_super_admin should ever hard-delete a staff record -
// // // gated a second time, at the route level, on top of userService's own check.
// // userRouter.delete("/:id", authorize("tenant_super_admin"), deleteUserHandler);

// // export default userRouter;

// import express from "express";
// import { requirePermission } from "../../middlewares/requirePermission.middleware";
// import {
//   createUserHandler,
//   updateUserHandler,
//   listUsersHandler,
//   getUserByIdHandler,
//   deactivateUserHandler,
//   reactivateUserHandler,
//   deleteUserHandler,
//   unlockUserHandler,
// } from "../../controllers/user.controller";
// import { validateRequestBody } from "../../validators";
// import { createUserSchema, updateUserSchema } from "../../dto/user.dto";
// import { authenticate } from "../../middlewares/authenticate.middleware";
// import { authorize } from "../../middlewares/authorize.middleware";

// const userRouter = express.Router();

// userRouter.use(authenticate);

// // Coarse gate: a cashier can never reach ANY of these routes. Finer
// // rules (location_admin can only touch cashiers on their own branches,
// // can't create/edit another admin, can't hard-delete anyone, can't act
// // on their own account) are enforced inside userService, not here.
// userRouter.use(authorize("tenant_super_admin", "location_admin"));

// userRouter.post(
//   "/",
//   requirePermission("staff.create"),
//   validateRequestBody(createUserSchema),
//   createUserHandler,
// );
// userRouter.get("/", requirePermission("staff.view"), listUsersHandler);
// userRouter.get("/:id", requirePermission("staff.view"), getUserByIdHandler);
// userRouter.patch(
//   "/:id",
//   requirePermission("staff.edit"),
//   validateRequestBody(updateUserSchema),
//   updateUserHandler,
// );
// userRouter.post(
//   "/:id/deactivate",
//   requirePermission("staff.deactivate"),
//   deactivateUserHandler,
// );
// userRouter.post(
//   "/:id/reactivate",
//   requirePermission("staff.deactivate"),
//   reactivateUserHandler,
// );

// // Only tenant_super_admin should ever hard-delete a staff record -
// // gated a second time, at the route level, on top of userService's own check.
// // Phase 1C - end a lockout early.
// userRouter.post(
//   "/:id/unlock",
//   requirePermission("staff.edit"),
//   unlockUserHandler,
// );

// userRouter.delete("/:id", authorize("tenant_super_admin"), deleteUserHandler);

// export default userRouter;

// import express from "express";
// import {
//   createUserHandler,
//   updateUserHandler,
//   listUsersHandler,
//   getUserByIdHandler,
//   deactivateUserHandler,
//   reactivateUserHandler,
//   deleteUserHandler,
// } from "../../controllers/user.controller";
// import { validateRequestBody } from "../../validators";
// import { createUserSchema, updateUserSchema } from "../../dto/user.dto";
// import { authenticate } from "../../middlewares/authenticate.middleware";
// import { authorize } from "../../middlewares/authorize.middleware";

// const userRouter = express.Router();

// userRouter.use(authenticate);

// // Coarse gate: a cashier can never reach ANY of these routes. Finer
// // rules (location_admin can only touch cashiers on their own branches,
// // can't create/edit another admin, can't hard-delete anyone, can't act
// // on their own account) are enforced inside userService, not here.
// userRouter.use(authorize("tenant_super_admin", "location_admin"));

// userRouter.post("/", validateRequestBody(createUserSchema), createUserHandler);
// userRouter.get("/", listUsersHandler);
// userRouter.get("/:id", getUserByIdHandler);
// userRouter.patch(
//   "/:id",
//   validateRequestBody(updateUserSchema),
//   updateUserHandler,
// );
// userRouter.post("/:id/deactivate", deactivateUserHandler);
// userRouter.post("/:id/reactivate", reactivateUserHandler);

// // Only tenant_super_admin should ever hard-delete a staff record -
// // gated a second time, at the route level, on top of userService's own check.
// userRouter.delete("/:id", authorize("tenant_super_admin"), deleteUserHandler);

// export default userRouter;

import express from "express";
import { requirePermission } from "../../middlewares/requirePermission.middleware";
import {
  createUserHandler,
  updateUserHandler,
  listUsersHandler,
  getUserByIdHandler,
  deactivateUserHandler,
  reactivateUserHandler,
  deleteUserHandler,
  unlockUserHandler,
  checkUsernameHandler,
  suggestUsernamesHandler,
} from "../../controllers/user.controller";
import { validateRequestBody } from "../../validators";
import { createUserSchema, updateUserSchema } from "../../dto/user.dto";
import { authenticate } from "../../middlewares/authenticate.middleware";
import { authorize } from "../../middlewares/authorize.middleware";

const userRouter = express.Router();

userRouter.use(authenticate);

// Coarse gate: a cashier can never reach ANY of these routes. Finer
// rules (location_admin can only touch cashiers on their own branches,
// can't create/edit another admin, can't hard-delete anyone, can't act
// on their own account) are enforced inside userService, not here.
userRouter.use(authorize("tenant_super_admin", "location_admin"));

userRouter.post(
  "/",
  requirePermission("staff.create"),
  validateRequestBody(createUserSchema),
  createUserHandler,
);
// NEW - these two MUST stay above "/:id", or "username-available" would be
// read as a user id.
userRouter.get(
  "/username-available",
  requirePermission("staff.create"),
  checkUsernameHandler,
);
userRouter.get(
  "/username-suggestions",
  requirePermission("staff.create"),
  suggestUsernamesHandler,
);
userRouter.get("/", requirePermission("staff.view"), listUsersHandler);
userRouter.get("/:id", requirePermission("staff.view"), getUserByIdHandler);
userRouter.patch(
  "/:id",
  requirePermission("staff.edit"),
  validateRequestBody(updateUserSchema),
  updateUserHandler,
);
userRouter.post(
  "/:id/deactivate",
  requirePermission("staff.deactivate"),
  deactivateUserHandler,
);
userRouter.post(
  "/:id/reactivate",
  requirePermission("staff.deactivate"),
  reactivateUserHandler,
);

// Only tenant_super_admin should ever hard-delete a staff record -
// gated a second time, at the route level, on top of userService's own check.
// Phase 1C - end a lockout early.
userRouter.post(
  "/:id/unlock",
  requirePermission("staff.edit"),
  unlockUserHandler,
);

userRouter.delete("/:id", authorize("tenant_super_admin"), deleteUserHandler);

export default userRouter;
