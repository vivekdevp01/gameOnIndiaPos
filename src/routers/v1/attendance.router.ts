// import express from "express";
// import {
//   getSettingsHandler,
//   saveSettingsHandler,
//   listShiftsHandler,
//   createShiftHandler,
//   updateShiftHandler,
//   deleteShiftHandler,
//   listHolidaysHandler,
//   createHolidayHandler,
//   deleteHolidayHandler,
//   getDayHandler,
//   bulkMarkHandler,
//   getRegisterHandler,
//   getReportHandler,
//   getEmployeeRangeHandler,
//   listDevicesHandler,
//   createDeviceHandler,
//   setDeviceStatusHandler,
//   devicePunchesHandler,
// } from "../../controllers/attendance.controller";
// import { validateRequestBody } from "../../validators";
// import {
//   saveAttendanceSettingsSchema,
//   createShiftSchema,
//   updateShiftSchema,
//   createHolidaySchema,
//   bulkMarkSchema,
//   createDeviceSchema,
//   deviceStatusSchema,
//   devicePunchesSchema,
// } from "../../dto/attendance.dto";
// import { authenticate } from "../../middlewares/authenticate.middleware";
// import { authorize } from "../../middlewares/authorize.middleware";

// /** Logged-in store manager / super admin screens. Mounted at /attendance. */
// export const attendanceRouter = express.Router();
// attendanceRouter.use(authenticate);
// const staff = authorize("tenant_super_admin", "location_admin");

// attendanceRouter.get("/settings", staff, getSettingsHandler);
// attendanceRouter.put(
//   "/settings",
//   staff,
//   validateRequestBody(saveAttendanceSettingsSchema),
//   saveSettingsHandler,
// );

// attendanceRouter.get("/shifts", staff, listShiftsHandler);
// attendanceRouter.post(
//   "/shifts",
//   staff,
//   validateRequestBody(createShiftSchema),
//   createShiftHandler,
// );
// attendanceRouter.patch(
//   "/shifts/:id",
//   staff,
//   validateRequestBody(updateShiftSchema),
//   updateShiftHandler,
// );
// attendanceRouter.delete("/shifts/:id", staff, deleteShiftHandler);

// attendanceRouter.get("/holidays", staff, listHolidaysHandler);
// attendanceRouter.post(
//   "/holidays",
//   staff,
//   validateRequestBody(createHolidaySchema),
//   createHolidayHandler,
// );
// attendanceRouter.delete("/holidays/:id", staff, deleteHolidayHandler);

// attendanceRouter.get("/day", staff, getDayHandler);
// attendanceRouter.post(
//   "/bulk",
//   staff,
//   validateRequestBody(bulkMarkSchema),
//   bulkMarkHandler,
// );

// attendanceRouter.get("/register", staff, getRegisterHandler);
// attendanceRouter.get("/report", staff, getReportHandler);
// attendanceRouter.get("/employee/:id", staff, getEmployeeRangeHandler);

// attendanceRouter.get("/devices", staff, listDevicesHandler);
// attendanceRouter.post(
//   "/devices",
//   staff,
//   validateRequestBody(createDeviceSchema),
//   createDeviceHandler,
// );
// attendanceRouter.patch(
//   "/devices/:id",
//   staff,
//   validateRequestBody(deviceStatusSchema),
//   setDeviceStatusHandler,
// );

// /**
//  * For the attendance device itself: NO login, a secret device token in the
//  * x-device-token header instead. Mounted at /attendance-device.
//  */
// export const attendanceDeviceRouter = express.Router();
// attendanceDeviceRouter.post(
//   "/punches",
//   validateRequestBody(devicePunchesSchema),
//   devicePunchesHandler,
// );

import express from "express";
import {
  getSettingsHandler,
  saveSettingsHandler,
  listShiftsHandler,
  createShiftHandler,
  updateShiftHandler,
  deleteShiftHandler,
  listHolidaysHandler,
  createHolidayHandler,
  deleteHolidayHandler,
  getDayHandler,
  bulkMarkHandler,
  clearDayHandler,
  getRegisterHandler,
  getReportHandler,
  getEmployeeRangeHandler,
  listDevicesHandler,
  createDeviceHandler,
  setDeviceStatusHandler,
  devicePunchesHandler,
} from "../../controllers/attendance.controller";
import { validateRequestBody } from "../../validators";
import {
  saveAttendanceSettingsSchema,
  createShiftSchema,
  updateShiftSchema,
  createHolidaySchema,
  bulkMarkSchema,
  clearDaySchema,
  createDeviceSchema,
  deviceStatusSchema,
  devicePunchesSchema,
} from "../../dto/attendance.dto";
import { authenticate } from "../../middlewares/authenticate.middleware";
import { authorize } from "../../middlewares/authorize.middleware";

/** Logged-in store manager / super admin screens. Mounted at /attendance. */
export const attendanceRouter = express.Router();
attendanceRouter.use(authenticate);
const staff = authorize("tenant_super_admin", "location_admin");

attendanceRouter.get("/settings", staff, getSettingsHandler);
attendanceRouter.put(
  "/settings",
  staff,
  validateRequestBody(saveAttendanceSettingsSchema),
  saveSettingsHandler,
);

attendanceRouter.get("/shifts", staff, listShiftsHandler);
attendanceRouter.post(
  "/shifts",
  staff,
  validateRequestBody(createShiftSchema),
  createShiftHandler,
);
attendanceRouter.patch(
  "/shifts/:id",
  staff,
  validateRequestBody(updateShiftSchema),
  updateShiftHandler,
);
attendanceRouter.delete("/shifts/:id", staff, deleteShiftHandler);

attendanceRouter.get("/holidays", staff, listHolidaysHandler);
attendanceRouter.post(
  "/holidays",
  staff,
  validateRequestBody(createHolidaySchema),
  createHolidayHandler,
);
attendanceRouter.delete("/holidays/:id", staff, deleteHolidayHandler);

attendanceRouter.get("/day", staff, getDayHandler);
attendanceRouter.post(
  "/clear",
  staff,
  validateRequestBody(clearDaySchema),
  clearDayHandler,
);
attendanceRouter.post(
  "/bulk",
  staff,
  validateRequestBody(bulkMarkSchema),
  bulkMarkHandler,
);

attendanceRouter.get("/register", staff, getRegisterHandler);
attendanceRouter.get("/report", staff, getReportHandler);
attendanceRouter.get("/employee/:id", staff, getEmployeeRangeHandler);

attendanceRouter.get("/devices", staff, listDevicesHandler);
attendanceRouter.post(
  "/devices",
  staff,
  validateRequestBody(createDeviceSchema),
  createDeviceHandler,
);
attendanceRouter.patch(
  "/devices/:id",
  staff,
  validateRequestBody(deviceStatusSchema),
  setDeviceStatusHandler,
);

/**
 * For the attendance device itself: NO login, a secret device token in the
 * x-device-token header instead. Mounted at /attendance-device.
 */
export const attendanceDeviceRouter = express.Router();
attendanceDeviceRouter.post(
  "/punches",
  validateRequestBody(devicePunchesSchema),
  devicePunchesHandler,
);
