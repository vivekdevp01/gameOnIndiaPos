// import { Request, Response } from "express";
// import { StatusCodes } from "http-status-codes";
// import attendanceService from "../services/attendance.service";
// import { BadRequestError, UnauthorizedError } from "../utils/errors/app.error";

// function creatorOf(req: Request) {
//   const tenantId = req.user?.tenantId;
//   if (!tenantId)
//     throw new UnauthorizedError("No tenant context on this request");
//   return {
//     tenantId,
//     userId: req.user!.id,
//     role: req.user!.role,
//     locationIds: req.user!.locationIds,
//   };
// }

// const q = (req: Request, k: string) => {
//   const v = req.query[k];
//   return typeof v === "string" && v !== "" ? v : undefined;
// };
// const need = (req: Request, k: string) => {
//   const v = q(req, k);
//   if (!v) throw new BadRequestError(`${k} is required`);
//   return v;
// };
// const ok = (
//   res: Response,
//   data: unknown,
//   message = "OK",
//   status = StatusCodes.OK,
// ) => res.status(status).json({ message, data, success: true });

// /* settings */
// export async function getSettingsHandler(req: Request, res: Response) {
//   ok(
//     res,
//     await attendanceService.getSettings(
//       creatorOf(req),
//       need(req, "locationId"),
//     ),
//   );
// }
// export async function saveSettingsHandler(req: Request, res: Response) {
//   const { locationId, ...partial } = req.body;
//   ok(
//     res,
//     await attendanceService.saveSettings(
//       creatorOf(req),
//       locationId ?? null,
//       partial,
//     ),
//     "Attendance settings saved",
//   );
// }

// /* shifts */
// export async function listShiftsHandler(req: Request, res: Response) {
//   ok(
//     res,
//     await attendanceService.listShifts(creatorOf(req), need(req, "locationId")),
//   );
// }
// export async function createShiftHandler(req: Request, res: Response) {
//   ok(
//     res,
//     await attendanceService.createShift(creatorOf(req), req.body),
//     "Shift added",
//     StatusCodes.CREATED,
//   );
// }
// export async function updateShiftHandler(req: Request, res: Response) {
//   ok(
//     res,
//     await attendanceService.updateShift(
//       creatorOf(req),
//       req.params.id,
//       req.body,
//     ),
//     "Shift updated",
//   );
// }
// export async function deleteShiftHandler(req: Request, res: Response) {
//   ok(
//     res,
//     await attendanceService.deleteShift(creatorOf(req), req.params.id),
//     "Shift removed",
//   );
// }

// /* holidays */
// export async function listHolidaysHandler(req: Request, res: Response) {
//   const year = q(req, "year");
//   ok(
//     res,
//     await attendanceService.listHolidays(
//       creatorOf(req),
//       need(req, "locationId"),
//       year ? Number(year) : undefined,
//     ),
//   );
// }
// export async function createHolidayHandler(req: Request, res: Response) {
//   ok(
//     res,
//     await attendanceService.createHoliday(creatorOf(req), req.body),
//     "Holiday saved",
//     StatusCodes.CREATED,
//   );
// }
// export async function deleteHolidayHandler(req: Request, res: Response) {
//   ok(
//     res,
//     await attendanceService.deleteHoliday(creatorOf(req), req.params.id),
//     "Holiday removed",
//   );
// }

// /* daily / bulk */
// export async function getDayHandler(req: Request, res: Response) {
//   ok(
//     res,
//     await attendanceService.getDay(
//       creatorOf(req),
//       need(req, "locationId"),
//       need(req, "date"),
//     ),
//   );
// }
// export async function bulkMarkHandler(req: Request, res: Response) {
//   ok(
//     res,
//     await attendanceService.bulkMark(creatorOf(req), req.body),
//     "Attendance marked",
//   );
// }

// /* register / report / employee */
// export async function getRegisterHandler(req: Request, res: Response) {
//   ok(
//     res,
//     await attendanceService.getRegister(
//       creatorOf(req),
//       need(req, "locationId"),
//       need(req, "month"),
//     ),
//   );
// }
// export async function getReportHandler(req: Request, res: Response) {
//   ok(
//     res,
//     await attendanceService.getReport(creatorOf(req), {
//       locationId: q(req, "locationId"),
//       startDate: need(req, "startDate"),
//       endDate: need(req, "endDate"),
//       employeeId: q(req, "employeeId"),
//       category: q(req, "category"),
//       status: q(req, "status"),
//       includeDetail: q(req, "includeDetail") === "true",
//     }),
//   );
// }
// export async function getEmployeeRangeHandler(req: Request, res: Response) {
//   ok(
//     res,
//     await attendanceService.getEmployeeRange(
//       creatorOf(req),
//       req.params.id,
//       need(req, "startDate"),
//       need(req, "endDate"),
//     ),
//   );
// }

// /* devices */
// export async function listDevicesHandler(req: Request, res: Response) {
//   ok(
//     res,
//     await attendanceService.listDevices(
//       creatorOf(req),
//       need(req, "locationId"),
//     ),
//   );
// }
// export async function createDeviceHandler(req: Request, res: Response) {
//   ok(
//     res,
//     await attendanceService.createDevice(creatorOf(req), req.body),
//     "Device added",
//     StatusCodes.CREATED,
//   );
// }
// export async function setDeviceStatusHandler(req: Request, res: Response) {
//   ok(
//     res,
//     await attendanceService.setDeviceStatus(
//       creatorOf(req),
//       req.params.id,
//       req.body.status,
//     ),
//     "Device updated",
//   );
// }

// /** Called by the attendance device itself (no login, secret token header). */
// export async function devicePunchesHandler(req: Request, res: Response) {
//   const token = String(req.header("x-device-token") || "");
//   ok(
//     res,
//     await attendanceService.ingestPunches(token, req.body.punches),
//     "Punches received",
//   );
// }

import { Request, Response } from "express";
import { StatusCodes } from "http-status-codes";
import attendanceService from "../services/attendance.service";
import { BadRequestError, UnauthorizedError } from "../utils/errors/app.error";

function creatorOf(req: Request) {
  const tenantId = req.user?.tenantId;
  if (!tenantId)
    throw new UnauthorizedError("No tenant context on this request");
  return {
    tenantId,
    userId: req.user!.id,
    role: req.user!.role,
    locationIds: req.user!.locationIds,
  };
}

const q = (req: Request, k: string) => {
  const v = req.query[k];
  return typeof v === "string" && v !== "" ? v : undefined;
};
const need = (req: Request, k: string) => {
  const v = q(req, k);
  if (!v) throw new BadRequestError(`${k} is required`);
  return v;
};
const ok = (
  res: Response,
  data: unknown,
  message = "OK",
  status = StatusCodes.OK,
) => res.status(status).json({ message, data, success: true });

/* settings */
export async function getSettingsHandler(req: Request, res: Response) {
  ok(
    res,
    await attendanceService.getSettings(
      creatorOf(req),
      need(req, "locationId"),
    ),
  );
}
export async function saveSettingsHandler(req: Request, res: Response) {
  const { locationId, ...partial } = req.body;
  ok(
    res,
    await attendanceService.saveSettings(
      creatorOf(req),
      locationId ?? null,
      partial,
    ),
    "Attendance settings saved",
  );
}

/* shifts */
export async function listShiftsHandler(req: Request, res: Response) {
  ok(
    res,
    await attendanceService.listShifts(creatorOf(req), need(req, "locationId")),
  );
}
export async function createShiftHandler(req: Request, res: Response) {
  ok(
    res,
    await attendanceService.createShift(creatorOf(req), req.body),
    "Shift added",
    StatusCodes.CREATED,
  );
}
export async function updateShiftHandler(req: Request, res: Response) {
  ok(
    res,
    await attendanceService.updateShift(
      creatorOf(req),
      req.params.id,
      req.body,
    ),
    "Shift updated",
  );
}
export async function deleteShiftHandler(req: Request, res: Response) {
  ok(
    res,
    await attendanceService.deleteShift(creatorOf(req), req.params.id),
    "Shift removed",
  );
}

/* holidays */
export async function listHolidaysHandler(req: Request, res: Response) {
  const year = q(req, "year");
  ok(
    res,
    await attendanceService.listHolidays(
      creatorOf(req),
      need(req, "locationId"),
      year ? Number(year) : undefined,
    ),
  );
}
export async function createHolidayHandler(req: Request, res: Response) {
  ok(
    res,
    await attendanceService.createHoliday(creatorOf(req), req.body),
    "Holiday saved",
    StatusCodes.CREATED,
  );
}
export async function deleteHolidayHandler(req: Request, res: Response) {
  ok(
    res,
    await attendanceService.deleteHoliday(creatorOf(req), req.params.id),
    "Holiday removed",
  );
}

/* daily / bulk */
export async function getDayHandler(req: Request, res: Response) {
  ok(
    res,
    await attendanceService.getDay(
      creatorOf(req),
      need(req, "locationId"),
      need(req, "date"),
    ),
  );
}
export async function clearDayHandler(req: Request, res: Response) {
  ok(
    res,
    await attendanceService.clearDay(creatorOf(req), req.body),
    "Entry removed",
  );
}
export async function bulkMarkHandler(req: Request, res: Response) {
  ok(
    res,
    await attendanceService.bulkMark(creatorOf(req), req.body),
    "Attendance marked",
  );
}

/* register / report / employee */
export async function getRegisterHandler(req: Request, res: Response) {
  ok(
    res,
    await attendanceService.getRegister(
      creatorOf(req),
      need(req, "locationId"),
      need(req, "month"),
    ),
  );
}
export async function getReportHandler(req: Request, res: Response) {
  ok(
    res,
    await attendanceService.getReport(creatorOf(req), {
      locationId: q(req, "locationId"),
      startDate: need(req, "startDate"),
      endDate: need(req, "endDate"),
      employeeId: q(req, "employeeId"),
      category: q(req, "category"),
      status: q(req, "status"),
      includeDetail: q(req, "includeDetail") === "true",
    }),
  );
}
export async function getEmployeeRangeHandler(req: Request, res: Response) {
  ok(
    res,
    await attendanceService.getEmployeeRange(
      creatorOf(req),
      req.params.id,
      need(req, "startDate"),
      need(req, "endDate"),
    ),
  );
}

/* devices */
export async function listDevicesHandler(req: Request, res: Response) {
  ok(
    res,
    await attendanceService.listDevices(
      creatorOf(req),
      need(req, "locationId"),
    ),
  );
}
export async function createDeviceHandler(req: Request, res: Response) {
  ok(
    res,
    await attendanceService.createDevice(creatorOf(req), req.body),
    "Device added",
    StatusCodes.CREATED,
  );
}
export async function setDeviceStatusHandler(req: Request, res: Response) {
  ok(
    res,
    await attendanceService.setDeviceStatus(
      creatorOf(req),
      req.params.id,
      req.body.status,
    ),
    "Device updated",
  );
}

/** Called by the attendance device itself (no login, secret token header). */
export async function devicePunchesHandler(req: Request, res: Response) {
  const token = String(req.header("x-device-token") || "");
  ok(
    res,
    await attendanceService.ingestPunches(token, req.body.punches),
    "Punches received",
  );
}
