// import { Request, Response, NextFunction } from "express";
// import { StatusCodes } from "http-status-codes";
// import automationRuleService from "../services/automationRule.service";
// import {
//   CreateRecurringRuleDTO,
//   SchedulePackageWindowDTO,
//   ListAutomationRulesDTO,
// } from "../dto/automationRule.dto";
// import { UnauthorizedError } from "../utils/errors/app.error";

// function requireCreatorContext(req: Request) {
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

// export async function createRecurringRuleHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const rule = await automationRuleService.createRecurringRule(
//     creator,
//     req.body as CreateRecurringRuleDTO,
//   );

//   res.status(StatusCodes.CREATED).json({
//     message: "Automation rule created successfully",
//     data: rule,
//     success: true,
//   });
// }

// export async function schedulePackageWindowHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const result = await automationRuleService.schedulePackageWindow(
//     creator,
//     req.body as SchedulePackageWindowDTO,
//   );

//   res.status(StatusCodes.CREATED).json({
//     message: "Package activation window scheduled",
//     data: result,
//     success: true,
//   });
// }

// export async function listAutomationRulesHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const page = req.query.page ? Number(req.query.page) : undefined;
//   const pageSize = req.query.pageSize ? Number(req.query.pageSize) : undefined;
//   const result = await automationRuleService.listRules(creator, {
//     locationId: req.query.locationId as string | undefined,
//     jobType: req.query.jobType as string | undefined,
//     status: req.query.status as ListAutomationRulesDTO["status"],
//     page,
//     pageSize,
//   });

//   res.status(StatusCodes.OK).json({
//     message: "Automation rules retrieved successfully",
//     data: result.rules,
//     pagination: result.pagination,
//     success: true,
//   });
// }

// export async function cancelAutomationRuleHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const rule = await automationRuleService.cancelRule(creator, req.params.id);

//   res.status(StatusCodes.OK).json({
//     message: "Automation rule cancelled",
//     data: rule,
//     success: true,
//   });
// }

// export async function getRunLogsHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const logs = await automationRuleService.getRunLogs(creator, req.params.id);

//   res.status(StatusCodes.OK).json({
//     message: "Run history retrieved successfully",
//     data: logs,
//     success: true,
//   });
// }

import { Request, Response, NextFunction } from "express";
import { StatusCodes } from "http-status-codes";
import automationRuleService from "../services/automationRule.service";
import {
  CreateRecurringRuleDTO,
  SchedulePackageWindowDTO,
  ListAutomationRulesDTO,
} from "../dto/automationRule.dto";
import { UnauthorizedError } from "../utils/errors/app.error";

function requireCreatorContext(req: Request) {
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

export async function createRecurringRuleHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const rule = await automationRuleService.createRecurringRule(
    creator,
    req.body as CreateRecurringRuleDTO,
  );

  res.status(StatusCodes.CREATED).json({
    message: "Automation rule created successfully",
    data: rule,
    success: true,
  });
}

export async function schedulePackageWindowHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const result = await automationRuleService.schedulePackageWindow(
    creator,
    req.body as SchedulePackageWindowDTO,
  );

  res.status(StatusCodes.CREATED).json({
    message: "Package activation window scheduled",
    data: result,
    success: true,
  });
}

export async function listAutomationRulesHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const page = req.query.page ? Number(req.query.page) : undefined;
  const pageSize = req.query.pageSize ? Number(req.query.pageSize) : undefined;
  const result = await automationRuleService.listRules(creator, {
    locationId: req.query.locationId as string | undefined,
    jobType: req.query.jobType as string | undefined,
    status: req.query.status as ListAutomationRulesDTO["status"],
    page,
    pageSize,
  });

  res.status(StatusCodes.OK).json({
    message: "Automation rules retrieved successfully",
    data: result.rules,
    pagination: result.pagination,
    success: true,
  });
}

export async function cancelAutomationRuleHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const rule = await automationRuleService.cancelRule(creator, req.params.id);

  res.status(StatusCodes.OK).json({
    message: "Automation rule cancelled",
    data: rule,
    success: true,
  });
}

// NEW - "Test Now" for an automation rule. Fires the rule immediately
// via the same dispatch/logRun path the cron tick uses - the response
// carries the fresh log entry so the frontend can show "sent X,
// failed Y" right away instead of the user having to open Run History
// separately to find out what happened.
export async function runAutomationRuleNowHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const result = await automationRuleService.runRuleNow(creator, req.params.id);

  res.status(StatusCodes.OK).json({
    message: "Automation rule triggered",
    data: result,
    success: true,
  });
}

export async function getRunLogsHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const logs = await automationRuleService.getRunLogs(creator, req.params.id);

  res.status(StatusCodes.OK).json({
    message: "Run history retrieved successfully",
    data: logs,
    success: true,
  });
}
