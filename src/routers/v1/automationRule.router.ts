// // src/routers/v1/automationRule.router.ts
// import express from "express";
// import {
//   createRecurringRuleHandler,
//   schedulePackageWindowHandler,
//   listAutomationRulesHandler,
//   cancelAutomationRuleHandler,
//   getRunLogsHandler,
// } from "../../controllers/automationRule.controller";
// import { validateRequestBody } from "../../validators";
// import {
//   createRecurringRuleSchema,
//   schedulePackageWindowSchema,
// } from "../../dto/automationRule.dto";
// import { authenticate } from "../../middlewares/authenticate.middleware";
// import { authorize } from "../../middlewares/authorize.middleware";

// const automationRuleRouter = express.Router();

// automationRuleRouter.use(authenticate);

// automationRuleRouter.post(
//   "/",
//   authorize("tenant_super_admin", "location_admin"),
//   validateRequestBody(createRecurringRuleSchema),
//   createRecurringRuleHandler,
// );

// automationRuleRouter.post(
//   "/package-window",
//   authorize("tenant_super_admin", "location_admin"),
//   validateRequestBody(schedulePackageWindowSchema),
//   schedulePackageWindowHandler,
// );

// automationRuleRouter.get(
//   "/",
//   authorize("tenant_super_admin", "location_admin"),
//   listAutomationRulesHandler,
// );

// automationRuleRouter.post(
//   "/:id/cancel",
//   authorize("tenant_super_admin", "location_admin"),
//   cancelAutomationRuleHandler,
// );

// automationRuleRouter.get(
//   "/:id/logs",
//   authorize("tenant_super_admin", "location_admin"),
//   getRunLogsHandler,
// );

// export default automationRuleRouter;

// src/routers/v1/automationRule.router.ts
import express from "express";
import {
  createRecurringRuleHandler,
  schedulePackageWindowHandler,
  listAutomationRulesHandler,
  cancelAutomationRuleHandler,
  getRunLogsHandler,
} from "../../controllers/automationRule.controller";
import { validateRequestBody } from "../../validators";
import {
  createRecurringRuleSchema,
  schedulePackageWindowSchema,
} from "../../dto/automationRule.dto";
import { authenticate } from "../../middlewares/authenticate.middleware";
import { requireFeature } from "../../middlewares/requireFeature.middleware";
import { authorize } from "../../middlewares/authorize.middleware";

const automationRuleRouter = express.Router();

automationRuleRouter.use(authenticate);
// NEW - gated behind "automation". Internal tenants and any plan
// that includes it pass through unaffected.
automationRuleRouter.use(requireFeature("automation"));

automationRuleRouter.post(
  "/",
  authorize("tenant_super_admin", "location_admin"),
  validateRequestBody(createRecurringRuleSchema),
  createRecurringRuleHandler,
);

automationRuleRouter.post(
  "/package-window",
  authorize("tenant_super_admin", "location_admin"),
  validateRequestBody(schedulePackageWindowSchema),
  schedulePackageWindowHandler,
);

automationRuleRouter.get(
  "/",
  authorize("tenant_super_admin", "location_admin"),
  listAutomationRulesHandler,
);

automationRuleRouter.post(
  "/:id/cancel",
  authorize("tenant_super_admin", "location_admin"),
  cancelAutomationRuleHandler,
);

automationRuleRouter.get(
  "/:id/logs",
  authorize("tenant_super_admin", "location_admin"),
  getRunLogsHandler,
);

export default automationRuleRouter;
