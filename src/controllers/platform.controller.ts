// // // // controllers/platform.controller.ts
// // // import { Request, Response, NextFunction } from "express";
// // // import { StatusCodes } from "http-status-codes";
// // // import platformService from "../services/platform.service";
// // // import {
// // //   createPlanSchema,
// // //   updatePlanSchema,
// // //   createTenantSchema,
// // //   updateTenantSchema,
// // // } from "../dto/platform.dto";

// // // // ---- Plans -------------------------------------------------------

// // // export async function listPlansHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   // Only the platform admin's own management screen should see
// // //   // deactivated plans - anyone else calling this (e.g. a tenant-facing
// // //   // pricing page, if one gets built later) should only see what's
// // //   // actually for sale right now.
// // //   const includeInactive = req.user?.role === "platform_admin";
// // //   const plans = await platformService.listPlans(includeInactive);
// // //   res.status(StatusCodes.OK).json({
// // //     message: "Plans retrieved successfully",
// // //     data: plans,
// // //     success: true,
// // //   });
// // // }

// // // export async function createPlanHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const data = createPlanSchema.parse(req.body);
// // //   const plan = await platformService.createPlan(data);
// // //   res.status(StatusCodes.CREATED).json({
// // //     message: "Plan created successfully",
// // //     data: plan,
// // //     success: true,
// // //   });
// // // }

// // // export async function updatePlanHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const data = updatePlanSchema.parse(req.body);
// // //   const plan = await platformService.updatePlan(req.params.id, data);
// // //   res.status(StatusCodes.OK).json({
// // //     message: "Plan updated successfully",
// // //     data: plan,
// // //     success: true,
// // //   });
// // // }

// // // export async function deactivatePlanHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const plan = await platformService.deactivatePlan(req.params.id);
// // //   res.status(StatusCodes.OK).json({
// // //     message: "Plan deactivated - existing tenants on it are unaffected",
// // //     data: plan,
// // //     success: true,
// // //   });
// // // }

// // // export async function reactivatePlanHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const plan = await platformService.reactivatePlan(req.params.id);
// // //   res.status(StatusCodes.OK).json({
// // //     message: "Plan reactivated",
// // //     data: plan,
// // //     success: true,
// // //   });
// // // }

// // // // ---- Tenants -------------------------------------------------------

// // // export async function listTenantsHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const tenants = await platformService.listTenants();
// // //   res.status(StatusCodes.OK).json({
// // //     message: "Tenants retrieved successfully",
// // //     data: tenants,
// // //     success: true,
// // //   });
// // // }

// // // export async function getPlatformSummaryHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const summary = await platformService.getPlatformSummary();
// // //   res.status(StatusCodes.OK).json({
// // //     message: "Platform summary retrieved successfully",
// // //     data: summary,
// // //     success: true,
// // //   });
// // // }

// // // export async function createTenantHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const data = createTenantSchema.parse(req.body);
// // //   const tenant = await platformService.createTenant(data);
// // //   res.status(StatusCodes.CREATED).json({
// // //     message: "Tenant created and admin provisioned successfully",
// // //     data: tenant,
// // //     success: true,
// // //   });
// // // }

// // // export async function updateTenantHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const data = updateTenantSchema.parse(req.body);
// // //   const tenant = await platformService.updateTenant(req.params.id, data);
// // //   res.status(StatusCodes.OK).json({
// // //     message: "Tenant updated successfully",
// // //     data: tenant,
// // //     success: true,
// // //   });
// // // }

// // // // FIXED - the actual bug the frontend's api/platform.js already
// // // // expected: DELETE /platform/tenants/:id with a plain call suspends,
// // // // the SAME route with ?hard=true permanently deletes. This single
// // // // handler branches on that query param rather than needing two
// // // // separate routes, matching exactly what suspendTenant()/
// // // // hardDeleteTenant() in the frontend already call.
// // // export async function suspendOrDeleteTenantHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const isHardDelete = req.query.hard === "true";
// // //   if (isHardDelete) {
// // //     await platformService.hardDeleteTenant(req.params.id);
// // //     res.status(StatusCodes.OK).json({
// // //       message: "Tenant permanently deleted",
// // //       data: null,
// // //       success: true,
// // //     });
// // //     return;
// // //   }
// // //   const tenant = await platformService.suspendTenant(req.params.id);
// // //   res.status(StatusCodes.OK).json({
// // //     message: "Tenant suspended",
// // //     data: tenant,
// // //     success: true,
// // //   });
// // // }

// // // export async function reactivateTenantHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const tenant = await platformService.reactivateTenant(req.params.id);
// // //   res.status(StatusCodes.OK).json({
// // //     message: "Tenant reactivated",
// // //     data: tenant,
// // //     success: true,
// // //   });
// // // }
// // // controllers/platform.controller.ts
// // import { Request, Response, NextFunction } from "express";
// // import { StatusCodes } from "http-status-codes";
// // import platformService from "../services/platform.service";
// // import emailService from "../services/email.service";
// // import {
// //   createPlanSchema,
// //   updatePlanSchema,
// //   createTenantSchema,
// //   updateTenantSchema,
// //   bulkTenantActionSchema,
// //   extendSubscriptionSchema,
// // } from "../dto/platform.dto";

// // // ---- Plans -------------------------------------------------------

// // export async function listPlansHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   // Only the platform admin's own management screen should see
// //   // deactivated plans - anyone else calling this (e.g. a tenant-facing
// //   // pricing page, if one gets built later) should only see what's
// //   // actually for sale right now.
// //   const includeInactive = req.user?.role === "platform_admin";
// //   const plans = await platformService.listPlans(includeInactive);
// //   res.status(StatusCodes.OK).json({
// //     message: "Plans retrieved successfully",
// //     data: plans,
// //     success: true,
// //   });
// // }

// // export async function createPlanHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const data = createPlanSchema.parse(req.body);
// //   const plan = await platformService.createPlan(data);
// //   res.status(StatusCodes.CREATED).json({
// //     message: "Plan created successfully",
// //     data: plan,
// //     success: true,
// //   });
// // }

// // export async function updatePlanHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const data = updatePlanSchema.parse(req.body);
// //   const plan = await platformService.updatePlan(req.params.id, data);
// //   res.status(StatusCodes.OK).json({
// //     message: "Plan updated successfully",
// //     data: plan,
// //     success: true,
// //   });
// // }

// // export async function deactivatePlanHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const plan = await platformService.deactivatePlan(req.params.id);
// //   res.status(StatusCodes.OK).json({
// //     message: "Plan deactivated - existing tenants on it are unaffected",
// //     data: plan,
// //     success: true,
// //   });
// // }

// // export async function reactivatePlanHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const plan = await platformService.reactivatePlan(req.params.id);
// //   res.status(StatusCodes.OK).json({
// //     message: "Plan reactivated",
// //     data: plan,
// //     success: true,
// //   });
// // }

// // // ---- Tenants -------------------------------------------------------

// // export async function listTenantsHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const tenants = await platformService.listTenants();
// //   res.status(StatusCodes.OK).json({
// //     message: "Tenants retrieved successfully",
// //     data: tenants,
// //     success: true,
// //   });
// // }

// // // NEW - the detail drawer's data source
// // export async function getTenantDetailHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const tenant = await platformService.getTenantDetail(req.params.id);
// //   res.status(StatusCodes.OK).json({
// //     message: "Tenant detail retrieved successfully",
// //     data: tenant,
// //     success: true,
// //   });
// // }

// // // NEW - bulk actions for multiple selected tenants at once
// // export async function bulkTenantActionHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const data = bulkTenantActionSchema.parse(req.body);
// //   const result = await platformService.bulkTenantAction(data);
// //   res.status(StatusCodes.OK).json({
// //     message: `${result.succeeded} of ${result.total} tenant(s) updated successfully`,
// //     data: result,
// //     success: true,
// //   });
// // }

// // export async function getPlatformSummaryHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const summary = await platformService.getPlatformSummary();
// //   res.status(StatusCodes.OK).json({
// //     message: "Platform summary retrieved successfully",
// //     data: summary,
// //     success: true,
// //   });
// // }

// // export async function createTenantHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const data = createTenantSchema.parse(req.body);
// //   const tenant = await platformService.createTenant(data);
// //   res.status(StatusCodes.CREATED).json({
// //     message: "Tenant created and admin provisioned successfully",
// //     data: tenant,
// //     success: true,
// //   });
// // }

// // export async function updateTenantHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const data = updateTenantSchema.parse(req.body);
// //   const tenant = await platformService.updateTenant(req.params.id, data);
// //   res.status(StatusCodes.OK).json({
// //     message: "Tenant updated successfully",
// //     data: tenant,
// //     success: true,
// //   });
// // }

// // // NEW - the "Extend by 30 days" / "Extend by 1 year" quick-action
// // export async function extendSubscriptionHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const data = extendSubscriptionSchema.parse(req.body);
// //   const tenant = await platformService.extendSubscription(req.params.id, data);
// //   res.status(StatusCodes.OK).json({
// //     message: `Subscription extended by ${data.days} day(s)`,
// //     data: tenant,
// //     success: true,
// //   });
// // }

// // // FIXED - the actual bug the frontend's api/platform.js already
// // // expected: DELETE /platform/tenants/:id with a plain call suspends,
// // // the SAME route with ?hard=true permanently deletes. This single
// // // handler branches on that query param rather than needing two
// // // separate routes, matching exactly what suspendTenant()/
// // // hardDeleteTenant() in the frontend already call.
// // export async function suspendOrDeleteTenantHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const isHardDelete = req.query.hard === "true";
// //   if (isHardDelete) {
// //     await platformService.hardDeleteTenant(req.params.id);
// //     res.status(StatusCodes.OK).json({
// //       message: "Tenant permanently deleted",
// //       data: null,
// //       success: true,
// //     });
// //     return;
// //   }
// //   const tenant = await platformService.suspendTenant(req.params.id);
// //   res.status(StatusCodes.OK).json({
// //     message: "Tenant suspended",
// //     data: tenant,
// //     success: true,
// //   });
// // }

// // export async function reactivateTenantHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const tenant = await platformService.reactivateTenant(req.params.id);
// //   res.status(StatusCodes.OK).json({
// //     message: "Tenant reactivated",
// //     data: tenant,
// //     success: true,
// //   });
// // }

// // // NEW - lets you verify the whole email pipeline works (API key,
// // // domain verification, template rendering) right now, from the
// // // platform admin console, without waiting for the 9am cron job or a
// // // real tenant's expiry date to roll around.
// // export async function sendTestEmailHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const { email } = req.body;
// //   if (!email || typeof email !== "string") {
// //     res.status(400).json({
// //       success: false,
// //       message: "email is required in the request body",
// //     });
// //     return;
// //   }
// //   await emailService.sendTestEmail(email);
// //   res.status(StatusCodes.OK).json({
// //     message: `Test email sent to ${email}`,
// //     data: null,
// //     success: true,
// //   });
// // }

// // controllers/platform.controller.ts
// import { Request, Response, NextFunction } from "express";
// import { StatusCodes } from "http-status-codes";
// import platformService from "../services/platform.service";
// import emailService from "../services/email.service";
// import {
//   createPlanSchema,
//   updatePlanSchema,
//   createTenantSchema,
//   updateTenantSchema,
//   bulkTenantActionSchema,
//   extendSubscriptionSchema,
//   recordPaymentSchema,
// } from "../dto/platform.dto";

// // ---- Plans -------------------------------------------------------

// export async function listPlansHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   // Only the platform admin's own management screen should see
//   // deactivated plans - anyone else calling this (e.g. a tenant-facing
//   // pricing page, if one gets built later) should only see what's
//   // actually for sale right now.
//   const includeInactive = req.user?.role === "platform_admin";
//   const plans = await platformService.listPlans(includeInactive);
//   res.status(StatusCodes.OK).json({
//     message: "Plans retrieved successfully",
//     data: plans,
//     success: true,
//   });
// }

// export async function createPlanHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const data = createPlanSchema.parse(req.body);
//   const plan = await platformService.createPlan(data);
//   res.status(StatusCodes.CREATED).json({
//     message: "Plan created successfully",
//     data: plan,
//     success: true,
//   });
// }

// export async function updatePlanHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const data = updatePlanSchema.parse(req.body);
//   const plan = await platformService.updatePlan(req.params.id, data);
//   res.status(StatusCodes.OK).json({
//     message: "Plan updated successfully",
//     data: plan,
//     success: true,
//   });
// }

// export async function deactivatePlanHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const plan = await platformService.deactivatePlan(req.params.id);
//   res.status(StatusCodes.OK).json({
//     message: "Plan deactivated - existing tenants on it are unaffected",
//     data: plan,
//     success: true,
//   });
// }

// export async function reactivatePlanHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const plan = await platformService.reactivatePlan(req.params.id);
//   res.status(StatusCodes.OK).json({
//     message: "Plan reactivated",
//     data: plan,
//     success: true,
//   });
// }

// // ---- Tenants -------------------------------------------------------

// export async function listTenantsHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const tenants = await platformService.listTenants();
//   res.status(StatusCodes.OK).json({
//     message: "Tenants retrieved successfully",
//     data: tenants,
//     success: true,
//   });
// }

// // NEW - the detail drawer's data source
// export async function getTenantDetailHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const tenant = await platformService.getTenantDetail(req.params.id);
//   res.status(StatusCodes.OK).json({
//     message: "Tenant detail retrieved successfully",
//     data: tenant,
//     success: true,
//   });
// }

// // NEW - bulk actions for multiple selected tenants at once
// export async function bulkTenantActionHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const data = bulkTenantActionSchema.parse(req.body);
//   const result = await platformService.bulkTenantAction(data, req.user!.id);
//   res.status(StatusCodes.OK).json({
//     message: `${result.succeeded} of ${result.total} tenant(s) updated successfully`,
//     data: result,
//     success: true,
//   });
// }

// export async function getPlatformSummaryHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const summary = await platformService.getPlatformSummary();
//   res.status(StatusCodes.OK).json({
//     message: "Platform summary retrieved successfully",
//     data: summary,
//     success: true,
//   });
// }

// export async function createTenantHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const data = createTenantSchema.parse(req.body);
//   const tenant = await platformService.createTenant(data);
//   res.status(StatusCodes.CREATED).json({
//     message: "Tenant created and admin provisioned successfully",
//     data: tenant,
//     success: true,
//   });
// }

// export async function updateTenantHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const data = updateTenantSchema.parse(req.body);
//   const tenant = await platformService.updateTenant(
//     req.params.id,
//     data,
//     req.user!.id,
//   );
//   res.status(StatusCodes.OK).json({
//     message: "Tenant updated successfully",
//     data: tenant,
//     success: true,
//   });
// }

// // NEW - the "Extend by 30 days" / "Extend by 1 year" quick-action
// export async function extendSubscriptionHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const data = extendSubscriptionSchema.parse(req.body);
//   const tenant = await platformService.extendSubscription(
//     req.params.id,
//     data,
//     req.user!.id,
//   );
//   res.status(StatusCodes.OK).json({
//     message: `Subscription extended by ${data.days} day(s)`,
//     data: tenant,
//     success: true,
//   });
// }

// // NEW - a real payment record with history, not just a date bump
// export async function recordPaymentHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const data = recordPaymentSchema.parse(req.body);
//   const payment = await platformService.recordPayment(
//     req.params.id,
//     data,
//     req.user!.id,
//   );
//   res.status(StatusCodes.CREATED).json({
//     message: "Payment recorded successfully",
//     data: payment,
//     success: true,
//   });
// }

// export async function getPaymentHistoryHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const payments = await platformService.getPaymentHistory(req.params.id);
//   res.status(StatusCodes.OK).json({
//     message: "Payment history retrieved successfully",
//     data: payments,
//     success: true,
//   });
// }

// export async function getAuditLogHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const logs = await platformService.getAuditLog(req.params.id);
//   res.status(StatusCodes.OK).json({
//     message: "Audit log retrieved successfully",
//     data: logs,
//     success: true,
//   });
// }

// // FIXED - the actual bug the frontend's api/platform.js already
// // expected: DELETE /platform/tenants/:id with a plain call suspends,
// // the SAME route with ?hard=true permanently deletes. This single
// // handler branches on that query param rather than needing two
// // separate routes, matching exactly what suspendTenant()/
// // hardDeleteTenant() in the frontend already call.
// export async function suspendOrDeleteTenantHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const isHardDelete = req.query.hard === "true";
//   if (isHardDelete) {
//     await platformService.hardDeleteTenant(req.params.id, req.user!.id);
//     res.status(StatusCodes.OK).json({
//       message: "Tenant permanently deleted",
//       data: null,
//       success: true,
//     });
//     return;
//   }
//   const tenant = await platformService.suspendTenant(
//     req.params.id,
//     req.user!.id,
//   );
//   res.status(StatusCodes.OK).json({
//     message: "Tenant suspended",
//     data: tenant,
//     success: true,
//   });
// }

// export async function reactivateTenantHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const tenant = await platformService.reactivateTenant(
//     req.params.id,
//     req.user!.id,
//   );
//   res.status(StatusCodes.OK).json({
//     message: "Tenant reactivated",
//     data: tenant,
//     success: true,
//   });
// }

// // NEW - lets you verify the whole email pipeline works (API key,
// // domain verification, template rendering) right now, from the
// // platform admin console, without waiting for the 9am cron job or a
// // real tenant's expiry date to roll around.
// export async function sendTestEmailHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const { email } = req.body;
//   if (!email || typeof email !== "string") {
//     res.status(400).json({
//       success: false,
//       message: "email is required in the request body",
//     });
//     return;
//   }
//   await emailService.sendTestEmail(email);
//   res.status(StatusCodes.OK).json({
//     message: `Test email sent to ${email}`,
//     data: null,
//     success: true,
//   });
// }

// controllers/platform.controller.ts
import { Request, Response, NextFunction } from "express";
import { StatusCodes } from "http-status-codes";
import platformService from "../services/platform.service";
import emailService from "../services/email.service";
import {
  createPlanSchema,
  updatePlanSchema,
  createTenantSchema,
  updateTenantSchema,
  bulkTenantActionSchema,
  extendSubscriptionSchema,
  recordPaymentSchema,
} from "../dto/platform.dto";

// ---- Plans -------------------------------------------------------

export async function listPlansHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  // Only the platform admin's own management screen should see
  // deactivated plans - anyone else calling this (e.g. a tenant-facing
  // pricing page, if one gets built later) should only see what's
  // actually for sale right now.
  const includeInactive = req.user?.role === "platform_admin";
  const plans = await platformService.listPlans(includeInactive);
  res.status(StatusCodes.OK).json({
    message: "Plans retrieved successfully",
    data: plans,
    success: true,
  });
}

export async function createPlanHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const data = createPlanSchema.parse(req.body);
  const plan = await platformService.createPlan(data);
  res.status(StatusCodes.CREATED).json({
    message: "Plan created successfully",
    data: plan,
    success: true,
  });
}

export async function updatePlanHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const data = updatePlanSchema.parse(req.body);
  const plan = await platformService.updatePlan(req.params.id, data);
  res.status(StatusCodes.OK).json({
    message: "Plan updated successfully",
    data: plan,
    success: true,
  });
}

export async function deactivatePlanHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const plan = await platformService.deactivatePlan(req.params.id);
  res.status(StatusCodes.OK).json({
    message: "Plan deactivated - existing tenants on it are unaffected",
    data: plan,
    success: true,
  });
}

export async function reactivatePlanHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const plan = await platformService.reactivatePlan(req.params.id);
  res.status(StatusCodes.OK).json({
    message: "Plan reactivated",
    data: plan,
    success: true,
  });
}

// ---- Tenants -------------------------------------------------------

export async function listTenantsHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const tenants = await platformService.listTenants();
  res.status(StatusCodes.OK).json({
    message: "Tenants retrieved successfully",
    data: tenants,
    success: true,
  });
}

// NEW - the detail drawer's data source
export async function getTenantDetailHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const tenant = await platformService.getTenantDetail(req.params.id);
  res.status(StatusCodes.OK).json({
    message: "Tenant detail retrieved successfully",
    data: tenant,
    success: true,
  });
}

// NEW - bulk actions for multiple selected tenants at once
export async function bulkTenantActionHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const data = bulkTenantActionSchema.parse(req.body);
  const result = await platformService.bulkTenantAction(data, req.user!.id);
  res.status(StatusCodes.OK).json({
    message: `${result.succeeded} of ${result.total} tenant(s) updated successfully`,
    data: result,
    success: true,
  });
}

export async function getPlatformSummaryHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const summary = await platformService.getPlatformSummary();
  res.status(StatusCodes.OK).json({
    message: "Platform summary retrieved successfully",
    data: summary,
    success: true,
  });
}

export async function createTenantHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const data = createTenantSchema.parse(req.body);
  const tenant = await platformService.createTenant(data);
  res.status(StatusCodes.CREATED).json({
    message: "Tenant created and admin provisioned successfully",
    data: tenant,
    success: true,
  });
}

export async function updateTenantHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const data = updateTenantSchema.parse(req.body);
  const tenant = await platformService.updateTenant(
    req.params.id,
    data,
    req.user!.id,
  );
  res.status(StatusCodes.OK).json({
    message: "Tenant updated successfully",
    data: tenant,
    success: true,
  });
}

// NEW - the "Extend by 30 days" / "Extend by 1 year" quick-action
export async function extendSubscriptionHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const data = extendSubscriptionSchema.parse(req.body);
  const tenant = await platformService.extendSubscription(
    req.params.id,
    data,
    req.user!.id,
  );
  res.status(StatusCodes.OK).json({
    message: `Subscription extended by ${data.days} day(s)`,
    data: tenant,
    success: true,
  });
}

// NEW - a real payment record with history, not just a date bump
export async function recordPaymentHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const data = recordPaymentSchema.parse(req.body);
  const payment = await platformService.recordPayment(
    req.params.id,
    data,
    req.user!.id,
  );
  res.status(StatusCodes.CREATED).json({
    message: "Payment recorded successfully",
    data: payment,
    success: true,
  });
}

export async function getPaymentHistoryHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const page = req.query.page ? Number(req.query.page) : undefined;
  const pageSize = req.query.pageSize ? Number(req.query.pageSize) : undefined;
  const result = await platformService.getPaymentHistory(
    req.params.id,
    page,
    pageSize,
  );
  res.status(StatusCodes.OK).json({
    message: "Payment history retrieved successfully",
    data: result.payments,
    pagination: result.pagination,
    success: true,
  });
}

export async function getAuditLogHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const page = req.query.page ? Number(req.query.page) : undefined;
  const pageSize = req.query.pageSize ? Number(req.query.pageSize) : undefined;
  const result = await platformService.getAuditLog(
    req.params.id,
    page,
    pageSize,
  );
  res.status(StatusCodes.OK).json({
    message: "Audit log retrieved successfully",
    data: result.logs,
    pagination: result.pagination,
    success: true,
  });
}

// NEW - paginated branches, separate from the lightweight overview
export async function getTenantBranchesHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const page = req.query.page ? Number(req.query.page) : undefined;
  const pageSize = req.query.pageSize ? Number(req.query.pageSize) : undefined;
  const result = await platformService.getTenantBranches(
    req.params.id,
    page,
    pageSize,
  );
  res.status(StatusCodes.OK).json({
    message: "Branches retrieved successfully",
    data: result.branches,
    pagination: result.pagination,
    success: true,
  });
}

// NEW - paginated staff, separate from the lightweight overview
export async function getTenantStaffHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const page = req.query.page ? Number(req.query.page) : undefined;
  const pageSize = req.query.pageSize ? Number(req.query.pageSize) : undefined;
  const result = await platformService.getTenantStaff(
    req.params.id,
    page,
    pageSize,
  );
  res.status(StatusCodes.OK).json({
    message: "Staff retrieved successfully",
    data: result.staff,
    pagination: result.pagination,
    success: true,
  });
}

// FIXED - the actual bug the frontend's api/platform.js already
// expected: DELETE /platform/tenants/:id with a plain call suspends,
// the SAME route with ?hard=true permanently deletes. This single
// handler branches on that query param rather than needing two
// separate routes, matching exactly what suspendTenant()/
// hardDeleteTenant() in the frontend already call.
export async function suspendOrDeleteTenantHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const isHardDelete = req.query.hard === "true";
  if (isHardDelete) {
    await platformService.hardDeleteTenant(req.params.id, req.user!.id);
    res.status(StatusCodes.OK).json({
      message: "Tenant permanently deleted",
      data: null,
      success: true,
    });
    return;
  }
  const tenant = await platformService.suspendTenant(
    req.params.id,
    req.user!.id,
  );
  res.status(StatusCodes.OK).json({
    message: "Tenant suspended",
    data: tenant,
    success: true,
  });
}

export async function reactivateTenantHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const tenant = await platformService.reactivateTenant(
    req.params.id,
    req.user!.id,
  );
  res.status(StatusCodes.OK).json({
    message: "Tenant reactivated",
    data: tenant,
    success: true,
  });
}

// NEW - lets you verify the whole email pipeline works (API key,
// domain verification, template rendering) right now, from the
// platform admin console, without waiting for the 9am cron job or a
// real tenant's expiry date to roll around.
export async function sendTestEmailHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const { email } = req.body;
  if (!email || typeof email !== "string") {
    res.status(400).json({
      success: false,
      message: "email is required in the request body",
    });
    return;
  }
  await emailService.sendTestEmail(email);
  res.status(StatusCodes.OK).json({
    message: `Test email sent to ${email}`,
    data: null,
    success: true,
  });
}

export async function getMaintenanceStatusHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const status = await platformService.getMaintenanceStatus();
  res.status(StatusCodes.OK).json({
    message: "Maintenance status retrieved successfully",
    data: status,
    success: true,
  });
}

// export async function updateMaintenanceModeHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const { maintenanceMode, maintenanceMessage } = req.body;
//   const status = await platformService.setMaintenanceMode(
//     !!maintenanceMode,
//     maintenanceMessage ?? null,
//   );
//   res.status(StatusCodes.OK).json({
//     message: maintenanceMode
//       ? "Maintenance mode turned ON"
//       : "Maintenance mode turned OFF",
//     data: status,
//     success: true,
//   });
// }

export async function updateMaintenanceModeHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const { maintenanceMode, maintenanceMessage } = req.body;
  const status = await platformService.setMaintenanceMode({
    maintenanceMode:
      typeof maintenanceMode === "boolean" ? maintenanceMode : undefined,
    maintenanceMessage:
      maintenanceMessage !== undefined ? maintenanceMessage : undefined,
  });
  res.status(StatusCodes.OK).json({
    message:
      typeof maintenanceMode === "boolean"
        ? maintenanceMode
          ? "Maintenance mode turned ON"
          : "Maintenance mode turned OFF"
        : "Message updated",
    data: status,
    success: true,
  });
}
