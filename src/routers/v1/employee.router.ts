// // src/routes/v1/employee.route.ts
// import express from "express";
// import {
//   createEmployeeHandler,
//   updateEmployeeHandler,
//   deactivateEmployeeHandler,
//   reactivateEmployeeHandler,
//   hardDeleteEmployeeHandler,
//   listEmployeesHandler,
//   getEmployeeHandler,
//   markAttendanceHandler,
//   getAttendanceForDateHandler,
//   getMonthlySummaryHandler,
//   getAllBranchesAttendanceSummaryHandler,
// } from "../../controllers/employee.controller";
// import { validateRequestBody } from "../../validators";
// import {
//   createEmployeeSchema,
//   updateEmployeeSchema,
//   deactivateEmployeeSchema,
//   hardDeleteEmployeeSchema,
//   markAttendanceSchema,
// } from "../../dto/employee.dto";
// import { authenticate } from "../../middlewares/authenticate.middleware";
// import { authorize } from "../../middlewares/authorize.middleware";

// const employeeRouter = express.Router();

// employeeRouter.use(authenticate);

// // Both roles can manage employees and mark attendance - the service
// // layer itself restricts a location_admin to their own branch(es), so
// // the route-level authorize() here is deliberately permissive on
// // role, matching how card.router.ts handles the same split.
// employeeRouter.post(
//   "/",
//   authorize("tenant_super_admin", "location_admin"),
//   validateRequestBody(createEmployeeSchema),
//   createEmployeeHandler,
// );

// employeeRouter.get(
//   "/",
//   authorize("tenant_super_admin", "location_admin"),
//   listEmployeesHandler,
// );

// // NEW - the cross-branch dashboard. Placed before "/:id" so Express
// // doesn't try to match "attendance-summary" as an employee id.
// employeeRouter.get(
//   "/attendance-summary",
//   authorize("tenant_super_admin"),
//   getAllBranchesAttendanceSummaryHandler,
// );

// employeeRouter.get(
//   "/attendance",
//   authorize("tenant_super_admin", "location_admin"),
//   getAttendanceForDateHandler,
// );

// employeeRouter.post(
//   "/attendance",
//   authorize("tenant_super_admin", "location_admin"),
//   validateRequestBody(markAttendanceSchema),
//   markAttendanceHandler,
// );

// employeeRouter.get(
//   "/:id",
//   authorize("tenant_super_admin", "location_admin"),
//   getEmployeeHandler,
// );

// employeeRouter.patch(
//   "/:id",
//   authorize("tenant_super_admin", "location_admin"),
//   validateRequestBody(updateEmployeeSchema),
//   updateEmployeeHandler,
// );

// employeeRouter.delete(
//   "/:id",
//   authorize("tenant_super_admin", "location_admin"),
//   validateRequestBody(deactivateEmployeeSchema),
//   deactivateEmployeeHandler,
// );

// // Genuine hard delete - both roles can do this (location_admin
// // scoped to their own branch via the service's assertLocationAllowed,
// // same as every other employee route). Attendance history here is a
// // manual reconciliation copy of the fingerprint device's own record,
// // not the primary source of truth, so deleting it doesn't need the
// // extra gate a true source-of-truth table would.
// employeeRouter.delete(
//   "/:id/purge",
//   authorize("tenant_super_admin", "location_admin"),
//   validateRequestBody(hardDeleteEmployeeSchema),
//   hardDeleteEmployeeHandler,
// );

// // NEW - undo a soft deactivation. No body needed; the original
// // deactivation's reason stays on the record either way.
// employeeRouter.patch(
//   "/:id/reactivate",
//   authorize("tenant_super_admin", "location_admin"),
//   reactivateEmployeeHandler,
// );

// employeeRouter.get(
//   "/:id/monthly-summary",
//   authorize("tenant_super_admin", "location_admin"),
//   getMonthlySummaryHandler,
// );

// export default employeeRouter;
// src/routes/v1/employee.route.ts
import express from "express";
import {
  createEmployeeHandler,
  updateEmployeeHandler,
  deactivateEmployeeHandler,
  reactivateEmployeeHandler,
  hardDeleteEmployeeHandler,
  listEmployeesHandler,
  getEmployeeHandler,
  markAttendanceHandler,
  getAttendanceForDateHandler,
  getMonthlySummaryHandler,
  getAllBranchesAttendanceSummaryHandler,
  getAttendanceReportHandler, // NEW
} from "../../controllers/employee.controller";
import { validateRequestBody } from "../../validators";
import {
  createEmployeeSchema,
  updateEmployeeSchema,
  deactivateEmployeeSchema,
  hardDeleteEmployeeSchema,
  markAttendanceSchema,
} from "../../dto/employee.dto";
import { authenticate } from "../../middlewares/authenticate.middleware";
import { authorize } from "../../middlewares/authorize.middleware";

const employeeRouter = express.Router();

employeeRouter.use(authenticate);

// Both roles can manage employees and mark attendance - the service
// layer itself restricts a location_admin to their own branch(es), so
// the route-level authorize() here is deliberately permissive on
// role, matching how card.router.ts handles the same split.
employeeRouter.post(
  "/",
  authorize("tenant_super_admin", "location_admin"),
  validateRequestBody(createEmployeeSchema),
  createEmployeeHandler,
);

employeeRouter.get(
  "/",
  authorize("tenant_super_admin", "location_admin"),
  listEmployeesHandler,
);

// The cross-branch dashboard. Placed before "/:id" so Express doesn't
// try to match "attendance-summary" as an employee id.
employeeRouter.get(
  "/attendance-summary",
  authorize("tenant_super_admin"),
  getAllBranchesAttendanceSummaryHandler,
);

// NEW - all-employees attendance report for the Reports section. Also
// before "/:id" for the same reason.
employeeRouter.get(
  "/attendance-report",
  authorize("tenant_super_admin", "location_admin"),
  getAttendanceReportHandler,
);

employeeRouter.get(
  "/attendance",
  authorize("tenant_super_admin", "location_admin"),
  getAttendanceForDateHandler,
);

employeeRouter.post(
  "/attendance",
  authorize("tenant_super_admin", "location_admin"),
  validateRequestBody(markAttendanceSchema),
  markAttendanceHandler,
);

employeeRouter.get(
  "/:id",
  authorize("tenant_super_admin", "location_admin"),
  getEmployeeHandler,
);

employeeRouter.patch(
  "/:id",
  authorize("tenant_super_admin", "location_admin"),
  validateRequestBody(updateEmployeeSchema),
  updateEmployeeHandler,
);

employeeRouter.delete(
  "/:id",
  authorize("tenant_super_admin", "location_admin"),
  validateRequestBody(deactivateEmployeeSchema),
  deactivateEmployeeHandler,
);

// Genuine hard delete - both roles can do this (location_admin
// scoped to their own branch via the service's assertLocationAllowed,
// same as every other employee route). Attendance history here is a
// manual reconciliation copy of the fingerprint device's own record,
// not the primary source of truth, so deleting it doesn't need the
// extra gate a true source-of-truth table would.
employeeRouter.delete(
  "/:id/purge",
  authorize("tenant_super_admin", "location_admin"),
  validateRequestBody(hardDeleteEmployeeSchema),
  hardDeleteEmployeeHandler,
);

// Undo a soft deactivation. No body needed; the original
// deactivation's reason stays on the record either way.
employeeRouter.patch(
  "/:id/reactivate",
  authorize("tenant_super_admin", "location_admin"),
  reactivateEmployeeHandler,
);

employeeRouter.get(
  "/:id/monthly-summary",
  authorize("tenant_super_admin", "location_admin"),
  getMonthlySummaryHandler,
);

export default employeeRouter;
