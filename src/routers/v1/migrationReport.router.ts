// // // routers/v1/migrationReport.router.ts
// // import express from "express";
// // import { getMigrationReportHandler } from "../../controllers/migrationReport.controller";
// // import { authenticate } from "../../middlewares/authenticate.middleware";
// // import { authorize } from "../../middlewares/authorize.middleware";

// // const migrationReportRouter = express.Router();

// // migrationReportRouter.use(authenticate);

// // /**
// //  * @openapi
// //  * /reports/migration:
// //  *   get:
// //  *     summary: Every legacy-system customer onboarded via /cards/migrate-legacy - never counted in revenue, this is the only place migration_credit transactions are surfaced. tenant_super_admin or location_admin only.
// //  *     tags: [Reports]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     parameters:
// //  *       - in: query
// //  *         name: locationId
// //  *         required: false
// //  *         schema:
// //  *           type: string
// //  *           format: uuid
// //  *         description: tenant_super_admin only - filter to one branch
// //  *       - in: query
// //  *         name: fromDate
// //  *         required: false
// //  *         schema:
// //  *           type: string
// //  *           format: date
// //  *       - in: query
// //  *         name: toDate
// //  *         required: false
// //  *         schema:
// //  *           type: string
// //  *           format: date
// //  *     responses:
// //  *       200:
// //  *         description: Migration report retrieved, with rows and a summary total
// //  */
// // migrationReportRouter.get(
// //   "/migration",
// //   authorize("tenant_super_admin", "location_admin"),
// //   getMigrationReportHandler,
// // );

// // export default migrationReportRouter;

// // routers/v1/migrationReport.router.ts
// import express from "express";
// import { getMigrationReportHandler } from "../../controllers/migrationReport.controller";
// import { authenticate } from "../../middlewares/authenticate.middleware";
// import { requireFeature } from "../../middlewares/requireFeature.middleware";
// import { authorize } from "../../middlewares/authorize.middleware";

// const migrationReportRouter = express.Router();

// migrationReportRouter.use(authenticate);
// // NEW - gated behind "advanced_reports"
// migrationReportRouter.use(requireFeature("advanced_reports"));

// /**
//  * @openapi
//  * /reports/migration:
//  *   get:
//  *     summary: Every legacy-system customer onboarded via /cards/migrate-legacy - never counted in revenue, this is the only place migration_credit transactions are surfaced. tenant_super_admin or location_admin only.
//  *     tags: [Reports]
//  *     security:
//  *       - bearerAuth: []
//  *     parameters:
//  *       - in: query
//  *         name: locationId
//  *         required: false
//  *         schema:
//  *           type: string
//  *           format: uuid
//  *         description: tenant_super_admin only - filter to one branch
//  *       - in: query
//  *         name: fromDate
//  *         required: false
//  *         schema:
//  *           type: string
//  *           format: date
//  *       - in: query
//  *         name: toDate
//  *         required: false
//  *         schema:
//  *           type: string
//  *           format: date
//  *     responses:
//  *       200:
//  *         description: Migration report retrieved, with rows and a summary total
//  */
// migrationReportRouter.get(
//   "/migration",
//   authorize("tenant_super_admin", "location_admin"),
//   getMigrationReportHandler,
// );

// export default migrationReportRouter;

// routers/v1/migrationReport.router.ts
import express from "express";
import { getMigrationReportHandler } from "../../controllers/migrationReport.controller";
import { authenticate } from "../../middlewares/authenticate.middleware";
import { requireFeature } from "../../middlewares/requireFeature.middleware";
import { authorize } from "../../middlewares/authorize.middleware";

const migrationReportRouter = express.Router();

migrationReportRouter.use(authenticate);

/**
 * @openapi
 * /reports/migration:
 *   get:
 *     summary: Every legacy-system customer onboarded via /cards/migrate-legacy - never counted in revenue, this is the only place migration_credit transactions are surfaced. tenant_super_admin or location_admin only.
 *     tags: [Reports]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: locationId
 *         required: false
 *         schema:
 *           type: string
 *           format: uuid
 *         description: tenant_super_admin only - filter to one branch
 *       - in: query
 *         name: fromDate
 *         required: false
 *         schema:
 *           type: string
 *           format: date
 *       - in: query
 *         name: toDate
 *         required: false
 *         schema:
 *           type: string
 *           format: date
 *     responses:
 *       200:
 *         description: Migration report retrieved, with rows and a summary total
 */
migrationReportRouter.get(
  "/migration",
  requireFeature("advanced_reports"),
  authorize("tenant_super_admin", "location_admin"),
  getMigrationReportHandler,
);

export default migrationReportRouter;
