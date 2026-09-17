// import { Request, Response, NextFunction } from "express";
// import { StatusCodes } from "http-status-codes";
// import employeeService from "../services/employee.service";
// import {
//   CreateEmployeeDTO,
//   UpdateEmployeeDTO,
//   DeactivateEmployeeDTO,
//   HardDeleteEmployeeDTO,
//   MarkAttendanceDTO,
// } from "../dto/employee.dto";
// import { BadRequestError, UnauthorizedError } from "../utils/errors/app.error";

// function requireCreatorContext(req: Request) {
//   const tenantId = req.user?.tenantId;
//   if (!tenantId) {
//     throw new UnauthorizedError("No tenant context on this request");
//   }
//   return {
//     tenantId,
//     userId: req.user!.id,
//     role: req.user!.role,
//     locationIds: req.user!.locationIds,
//   };
// }

// export async function createEmployeeHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const employee = await employeeService.createEmployee(
//     creator,
//     req.body as CreateEmployeeDTO,
//   );

//   res.status(StatusCodes.CREATED).json({
//     message: "Employee added successfully",
//     data: employee,
//     success: true,
//   });
// }

// export async function updateEmployeeHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const employee = await employeeService.updateEmployee(
//     creator,
//     req.params.id,
//     req.body as UpdateEmployeeDTO,
//   );

//   res.status(StatusCodes.OK).json({
//     message: "Employee updated successfully",
//     data: employee,
//     success: true,
//   });
// }

// export async function deactivateEmployeeHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const body = req.body as DeactivateEmployeeDTO;
//   const employee = await employeeService.deactivateEmployee(
//     creator,
//     req.params.id,
//     body.reason,
//   );

//   res.status(StatusCodes.OK).json({
//     message: "Employee removed successfully",
//     data: employee,
//     success: true,
//   });
// }

// // NEW - the undo button. No body required; the reason for the
// // original deactivation stays visible on the employee record either
// // way.
// export async function reactivateEmployeeHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const employee = await employeeService.reactivateEmployee(
//     creator,
//     req.params.id,
//   );

//   res.status(StatusCodes.OK).json({
//     message: "Employee reactivated successfully",
//     data: employee,
//     success: true,
//   });
// }

// // NEW - genuine hard delete, separate from the default deactivate
// // path above. See employee.service.ts's hardDeleteEmployee for the
// // two-path logic (safe when no history exists, superadmin-confirmed
// // purge when it does).
// export async function hardDeleteEmployeeHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const body = req.body as HardDeleteEmployeeDTO;
//   const result = await employeeService.hardDeleteEmployee(
//     creator,
//     req.params.id,
//     body.reason,
//   );

//   res.status(StatusCodes.OK).json({
//     message:
//       result.purgedAttendanceRecords > 0
//         ? `Employee and ${result.purgedAttendanceRecords} attendance record(s) permanently deleted`
//         : "Employee permanently deleted",
//     data: result,
//     success: true,
//   });
// }

// export async function listEmployeesHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const page = req.query.page ? Number(req.query.page) : undefined;
//   const pageSize = req.query.pageSize ? Number(req.query.pageSize) : undefined;
//   const result = await employeeService.listEmployees(creator, {
//     locationId: req.query.locationId as string | undefined,
//     category: req.query.category as any,
//     status: req.query.status as any,
//     page,
//     pageSize,
//   });

//   res.status(StatusCodes.OK).json({
//     message: "Employees retrieved successfully",
//     data: result.employees,
//     pagination: result.pagination,
//     success: true,
//   });
// }

// export async function getEmployeeHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const employee = await employeeService.getEmployee(creator, req.params.id);

//   res.status(StatusCodes.OK).json({
//     message: "Employee retrieved successfully",
//     data: employee,
//     success: true,
//   });
// }

// export async function markAttendanceHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const record = await employeeService.markAttendance(
//     creator,
//     req.body as MarkAttendanceDTO,
//   );

//   res.status(StatusCodes.OK).json({
//     message: "Attendance saved successfully",
//     data: record,
//     success: true,
//   });
// }

// export async function getAttendanceForDateHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const locationId = req.query.locationId as string;
//   const date = req.query.date as string;
//   if (!locationId || !date) {
//     throw new BadRequestError(
//       "locationId and date query parameters are required",
//     );
//   }
//   const rows = await employeeService.getAttendanceForDate(creator, {
//     locationId,
//     date,
//   });

//   res.status(StatusCodes.OK).json({
//     message: "Attendance retrieved successfully",
//     data: rows,
//     success: true,
//   });
// }

// export async function getMonthlySummaryHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const year = Number(req.query.year);
//   const month = Number(req.query.month);
//   if (!year || !month) {
//     throw new BadRequestError("year and month query parameters are required");
//   }
//   const summary = await employeeService.getMonthlySummary(creator, {
//     employeeId: req.params.id,
//     year,
//     month,
//   });

//   res.status(StatusCodes.OK).json({
//     message: "Monthly summary retrieved successfully",
//     data: summary,
//     success: true,
//   });
// }

// // NEW - the cross-branch dashboard, tenant_super_admin only (enforced
// // inside the service itself, same pattern as getCardResetHistory).
// export async function getAllBranchesAttendanceSummaryHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const date = req.query.date as string;
//   if (!date) throw new BadRequestError("date query parameter is required");
//   const summary = await employeeService.getAllBranchesAttendanceSummary(
//     creator,
//     date,
//   );

//   res.status(StatusCodes.OK).json({
//     message: "Attendance summary retrieved successfully",
//     data: summary,
//     success: true,
//   });
// }

// src/controllers/employee.controller.ts
import { Request, Response, NextFunction } from "express";
import { StatusCodes } from "http-status-codes";
import employeeService from "../services/employee.service";
import {
  CreateEmployeeDTO,
  UpdateEmployeeDTO,
  DeactivateEmployeeDTO,
  HardDeleteEmployeeDTO,
  MarkAttendanceDTO,
} from "../dto/employee.dto";
import { BadRequestError, UnauthorizedError } from "../utils/errors/app.error";

function requireCreatorContext(req: Request) {
  const tenantId = req.user?.tenantId;
  if (!tenantId) {
    throw new UnauthorizedError("No tenant context on this request");
  }
  return {
    tenantId,
    userId: req.user!.id,
    role: req.user!.role,
    locationIds: req.user!.locationIds,
  };
}

export async function createEmployeeHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const employee = await employeeService.createEmployee(
    creator,
    req.body as CreateEmployeeDTO,
  );

  res.status(StatusCodes.CREATED).json({
    message: "Employee added successfully",
    data: employee,
    success: true,
  });
}

export async function updateEmployeeHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const employee = await employeeService.updateEmployee(
    creator,
    req.params.id,
    req.body as UpdateEmployeeDTO,
  );

  res.status(StatusCodes.OK).json({
    message: "Employee updated successfully",
    data: employee,
    success: true,
  });
}

export async function deactivateEmployeeHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const body = req.body as DeactivateEmployeeDTO;
  const employee = await employeeService.deactivateEmployee(
    creator,
    req.params.id,
    body.reason,
  );

  res.status(StatusCodes.OK).json({
    message: "Employee removed successfully",
    data: employee,
    success: true,
  });
}

// The undo button. No body required; the reason for the original
// deactivation stays visible on the employee record either way.
export async function reactivateEmployeeHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const employee = await employeeService.reactivateEmployee(
    creator,
    req.params.id,
  );

  res.status(StatusCodes.OK).json({
    message: "Employee reactivated successfully",
    data: employee,
    success: true,
  });
}

// Genuine hard delete, separate from the default deactivate path
// above. See employee.service.ts's hardDeleteEmployee for the
// two-path logic (safe when no history exists, superadmin-confirmed
// purge when it does).
export async function hardDeleteEmployeeHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const body = req.body as HardDeleteEmployeeDTO;
  const result = await employeeService.hardDeleteEmployee(
    creator,
    req.params.id,
    body.reason,
  );

  res.status(StatusCodes.OK).json({
    message:
      result.purgedAttendanceRecords > 0
        ? `Employee and ${result.purgedAttendanceRecords} attendance record(s) permanently deleted`
        : "Employee permanently deleted",
    data: result,
    success: true,
  });
}

export async function listEmployeesHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const page = req.query.page ? Number(req.query.page) : undefined;
  const pageSize = req.query.pageSize ? Number(req.query.pageSize) : undefined;
  const result = await employeeService.listEmployees(creator, {
    locationId: req.query.locationId as string | undefined,
    category: req.query.category as any,
    status: req.query.status as any,
    page,
    pageSize,
  });

  res.status(StatusCodes.OK).json({
    message: "Employees retrieved successfully",
    data: result.employees,
    pagination: result.pagination,
    success: true,
  });
}

export async function getEmployeeHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const employee = await employeeService.getEmployee(creator, req.params.id);

  res.status(StatusCodes.OK).json({
    message: "Employee retrieved successfully",
    data: employee,
    success: true,
  });
}

export async function markAttendanceHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const record = await employeeService.markAttendance(
    creator,
    req.body as MarkAttendanceDTO,
  );

  res.status(StatusCodes.OK).json({
    message: "Attendance saved successfully",
    data: record,
    success: true,
  });
}

export async function getAttendanceForDateHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const locationId = req.query.locationId as string;
  const date = req.query.date as string;
  if (!locationId || !date) {
    throw new BadRequestError(
      "locationId and date query parameters are required",
    );
  }
  const rows = await employeeService.getAttendanceForDate(creator, {
    locationId,
    date,
  });

  res.status(StatusCodes.OK).json({
    message: "Attendance retrieved successfully",
    data: rows,
    success: true,
  });
}

export async function getMonthlySummaryHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const year = Number(req.query.year);
  const month = Number(req.query.month);
  if (!year || !month) {
    throw new BadRequestError("year and month query parameters are required");
  }
  const summary = await employeeService.getMonthlySummary(creator, {
    employeeId: req.params.id,
    year,
    month,
  });

  res.status(StatusCodes.OK).json({
    message: "Monthly summary retrieved successfully",
    data: summary,
    success: true,
  });
}

// The cross-branch dashboard, tenant_super_admin only (enforced
// inside the service itself, same pattern as getCardResetHistory).
export async function getAllBranchesAttendanceSummaryHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const date = req.query.date as string;
  if (!date) throw new BadRequestError("date query parameter is required");
  const summary = await employeeService.getAllBranchesAttendanceSummary(
    creator,
    date,
  );

  res.status(StatusCodes.OK).json({
    message: "Attendance summary retrieved successfully",
    data: summary,
    success: true,
  });
}

// NEW - the "Reports" section's all-employees, date-range attendance
// report. Distinct from getAttendanceForDateHandler (one day, roster)
// and getMonthlySummaryHandler (one employee, one month).
export async function getAttendanceReportHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const result = await employeeService.getAttendanceReport(creator, {
    locationId: req.query.locationId as string | undefined,
    startDate: req.query.startDate as string | undefined,
    endDate: req.query.endDate as string | undefined,
    employeeId: req.query.employeeId as string | undefined,
    status: req.query.status as any,
    page: req.query.page ? Number(req.query.page) : undefined,
    pageSize: req.query.pageSize ? Number(req.query.pageSize) : undefined,
  });

  res.status(StatusCodes.OK).json({
    message: "Attendance report retrieved successfully",
    data: result,
    success: true,
  });
}
