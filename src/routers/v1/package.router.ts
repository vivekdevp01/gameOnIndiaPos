// // import express from "express";
// // import {
// //   createPackageHandler,
// //   listPackagesHandler,
// //   getPackageByIdHandler,
// //   updatePackageHandler,
// //   deactivatePackageHandler,
// //   setPackageCustomerVisibilityHandler,
// //   deletePackageHandler,
// //   reactivatePackageHandler,
// //   assignPackageHandler,
// //   getCustomerPackagesHandler,
// // } from "../../controllers/package.controller";
// // import { validateRequestBody } from "../../validators";
// // import { setCustomerVisibilitySchema } from "../../dto/location.dto";
// // import {
// //   createPackageSchema,
// //   updatePackageSchema,
// //   assignPackageSchema,
// // } from "../../dto/package.dto";
// // import { authenticate } from "../../middlewares/authenticate.middleware";
// // import { authorize } from "../../middlewares/authorize.middleware";

// // const packageRouter = express.Router();
// // packageRouter.use(authenticate);

// // /**
// //  * @openapi
// //  * /packages:
// //  *   get:
// //  *     summary: List packages - active only by default, or all (including inactive) with ?all=true for the management screen
// //  *     tags: [Packages]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     parameters:
// //  *       - in: query
// //  *         name: all
// //  *         schema:
// //  *           type: boolean
// //  *         description: Set to true to include inactive packages (management view only)
// //  *     responses:
// //  *       200:
// //  *         description: Array of packages
// //  */
// // packageRouter.get("/", listPackagesHandler);

// // /**
// //  * @openapi
// //  * /packages/{id}:
// //  *   get:
// //  *     summary: Get one package by ID
// //  *     tags: [Packages]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     parameters:
// //  *       - in: path
// //  *         name: id
// //  *         required: true
// //  *         schema:
// //  *           type: string
// //  *           format: uuid
// //  *     responses:
// //  *       200:
// //  *         description: Package found
// //  *       404:
// //  *         description: Package not found
// //  */
// // packageRouter.get("/:id", getPackageByIdHandler);

// // /**
// //  * @openapi
// //  * /packages:
// //  *   post:
// //  *     summary: Create a package - tenant_super_admin or location_admin only
// //  *     tags: [Packages]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     requestBody:
// //  *       required: true
// //  *       content:
// //  *         application/json:
// //  *           schema:
// //  *             type: object
// //  *             required: [name, type, basePrice]
// //  *             properties:
// //  *               name:
// //  *                 type: string
// //  *                 example: Kids Birthday Blast
// //  *               type:
// //  *                 type: string
// //  *                 enum: [recharge_bonus, birthday_party, punch_card, combo, vip, complimentary, other]
// //  *               basePrice:
// //  *                 type: number
// //  *                 example: 2999
// //  *               bonusValue:
// //  *                 type: number
// //  *                 example: 500
// //  *               guestCount:
// //  *                 type: integer
// //  *                 nullable: true
// //  *                 example: 10
// //  *               validityDays:
// //  *                 type: integer
// //  *                 nullable: true
// //  *                 example: 90
// //  *               durationHours:
// //  *                 type: number
// //  *                 nullable: true
// //  *                 example: 1
// //  *                 description: Hours of timed play this package grants (credited to the card's timePlayBalance, and enforced as a hard session window at the reader)
// //  *               validityHours:
// //  *                 type: integer
// //  *                 nullable: true
// //  *                 example: 1
// //  *                 description: More granular alternative to validityDays - must be redeemed within N hours
// //  *     responses:
// //  *       201:
// //  *         description: Package created
// //  */
// // packageRouter.post(
// //   "/",
// //   authorize("tenant_super_admin", "location_admin"),
// //   validateRequestBody(createPackageSchema),
// //   createPackageHandler,
// // );

// // /**
// //  * @openapi
// //  * /packages/{id}:
// //  *   patch:
// //  *     summary: Edit a package's details - tenant_super_admin or location_admin only
// //  *     tags: [Packages]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     parameters:
// //  *       - in: path
// //  *         name: id
// //  *         required: true
// //  *         schema:
// //  *           type: string
// //  *           format: uuid
// //  *     requestBody:
// //  *       required: true
// //  *       content:
// //  *         application/json:
// //  *           schema:
// //  *             type: object
// //  *             properties:
// //  *               name:
// //  *                 type: string
// //  *               type:
// //  *                 type: string
// //  *                 enum: [recharge_bonus, birthday_party, punch_card, combo, vip, complimentary, other]
// //  *               basePrice:
// //  *                 type: number
// //  *               bonusValue:
// //  *                 type: number
// //  *               guestCount:
// //  *                 type: integer
// //  *                 nullable: true
// //  *               validityDays:
// //  *                 type: integer
// //  *                 nullable: true
// //  *               durationHours:
// //  *                 type: number
// //  *                 nullable: true
// //  *               validityHours:
// //  *                 type: integer
// //  *                 nullable: true
// //  *               status:
// //  *                 type: string
// //  *                 enum: [active, inactive]
// //  *     responses:
// //  *       200:
// //  *         description: Package updated
// //  *       404:
// //  *         description: Package not found
// //  */
// // packageRouter.patch(
// //   "/:id",
// //   authorize("tenant_super_admin", "location_admin"),
// //   validateRequestBody(updatePackageSchema),
// //   updatePackageHandler,
// // );

// // /**
// //  * @openapi
// //  * /packages/{id}/deactivate:
// //  *   post:
// //  *     summary: Deactivate a package (hides it from the active catalog, doesn't delete it)
// //  *     tags: [Packages]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     parameters:
// //  *       - in: path
// //  *         name: id
// //  *         required: true
// //  *         schema:
// //  *           type: string
// //  *           format: uuid
// //  *     responses:
// //  *       200:
// //  *         description: Package deactivated
// //  *       400:
// //  *         description: Package is already inactive
// //  */
// // packageRouter.post(
// //   "/:id/deactivate",
// //   authorize("tenant_super_admin", "location_admin"),
// //   deactivatePackageHandler,
// // );

// // /**
// //  * @openapi
// //  * /packages/{id}/customer-visibility:
// //  *   patch:
// //  *     summary: Show / hide a package in the customer app - tenant_super_admin only
// //  *     tags: [Packages]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     requestBody:
// //  *       required: true
// //  *       content:
// //  *         application/json:
// //  *           schema:
// //  *             type: object
// //  *             required: [showInCustomerApp]
// //  *             properties:
// //  *               showInCustomerApp:
// //  *                 type: boolean
// //  *     responses:
// //  *       200:
// //  *         description: Visibility updated
// //  *       403:
// //  *         description: Not a tenant_super_admin
// //  */
// // packageRouter.patch(
// //   "/:id/customer-visibility",
// //   authorize("tenant_super_admin"),
// //   validateRequestBody(setCustomerVisibilitySchema),
// //   setPackageCustomerVisibilityHandler,
// // );

// // /**
// //  * @openapi
// //  * /packages/{id}/reactivate:
// //  *   post:
// //  *     summary: Reactivate a previously-deactivated package
// //  *     tags: [Packages]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     parameters:
// //  *       - in: path
// //  *         name: id
// //  *         required: true
// //  *         schema:
// //  *           type: string
// //  *           format: uuid
// //  *     responses:
// //  *       200:
// //  *         description: Package reactivated
// //  *       400:
// //  *         description: Package is already active
// //  */
// // packageRouter.post(
// //   "/:id/reactivate",
// //   authorize("tenant_super_admin", "location_admin"),
// //   reactivatePackageHandler,
// // );

// // /**
// //  * @openapi
// //  * /packages/{id}:
// //  *   delete:
// //  *     summary: Permanently delete a package that was never used
// //  *     tags: [Packages]
// //  *     parameters:
// //  *       - in: path
// //  *         name: id
// //  *         required: true
// //  *         schema:
// //  *           type: string
// //  *     responses:
// //  *       200:
// //  *         description: Package deleted
// //  *       400:
// //  *         description: Package has history - deactivate it instead
// //  */
// // packageRouter.delete(
// //   "/:id",
// //   authorize("tenant_super_admin", "location_admin"),
// //   deletePackageHandler,
// // );

// // /**
// //  * @openapi
// //  * /packages/assign:
// //  *   post:
// //  *     summary: Assign a package to a customer - credits bonusValue/durationHours onto their card and records the redemption. This is the "select a package at customer creation / sell a package" action.
// //  *     tags: [Packages]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     requestBody:
// //  *       required: true
// //  *       content:
// //  *         application/json:
// //  *           schema:
// //  *             type: object
// //  *             required: [packageId, customerId, locationId]
// //  *             properties:
// //  *               packageId:
// //  *                 type: string
// //  *                 format: uuid
// //  *               customerId:
// //  *                 type: string
// //  *                 format: uuid
// //  *               cardId:
// //  *                 type: string
// //  *                 format: uuid
// //  *                 nullable: true
// //  *                 description: Card to credit the bonus/hours onto - omit if the customer doesn't have a card yet
// //  *               locationId:
// //  *                 type: string
// //  *                 format: uuid
// //  *               amountPaid:
// //  *                 type: number
// //  *                 description: Defaults to the package's basePrice if omitted
// //  *               guestCount:
// //  *                 type: integer
// //  *                 description: Overrides the package's default guestCount if provided
// //  *     responses:
// //  *       201:
// //  *         description: Package assigned, bonus/time credited
// //  *       404:
// //  *         description: Package or card not found
// //  *       400:
// //  *         description: Package is not active, or card is not active
// //  */
// // packageRouter.post(
// //   "/assign",
// //   validateRequestBody(assignPackageSchema),
// //   assignPackageHandler,
// // );

// // /**
// //  * @openapi
// //  * /packages/customer/{customerId}:
// //  *   get:
// //  *     summary: A customer's package redemption history
// //  *     tags: [Packages]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     parameters:
// //  *       - in: path
// //  *         name: customerId
// //  *         required: true
// //  *         schema:
// //  *           type: string
// //  *           format: uuid
// //  *     responses:
// //  *       200:
// //  *         description: Array of the customer's past package assignments
// //  */
// // packageRouter.get("/customer/:customerId", getCustomerPackagesHandler);

// // export default packageRouter;

// // import express from "express";
// // import {
// //   createPackageHandler,
// //   listPackagesHandler,
// //   getPackageByIdHandler,
// //   updatePackageHandler,
// //   deactivatePackageHandler,
// //   deletePackageHandler,
// //   reactivatePackageHandler,
// //   assignPackageHandler,
// //   getCustomerPackagesHandler,
// // } from "../../controllers/package.controller";
// // import { validateRequestBody } from "../../validators";
// // import {
// //   createPackageSchema,
// //   updatePackageSchema,
// //   assignPackageSchema,
// // } from "../../dto/package.dto";
// // import { authenticate } from "../../middlewares/authenticate.middleware";
// // import { authorize } from "../../middlewares/authorize.middleware";

// // const packageRouter = express.Router();
// // packageRouter.use(authenticate);

// // /**
// //  * @openapi
// //  * /packages:
// //  *   get:
// //  *     summary: List packages - active only by default, or all (including inactive) with ?all=true for the management screen
// //  *     tags: [Packages]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     parameters:
// //  *       - in: query
// //  *         name: all
// //  *         schema:
// //  *           type: boolean
// //  *         description: Set to true to include inactive packages (management view only)
// //  *     responses:
// //  *       200:
// //  *         description: Array of packages
// //  */
// // packageRouter.get("/", listPackagesHandler);

// // /**
// //  * @openapi
// //  * /packages/{id}:
// //  *   get:
// //  *     summary: Get one package by ID
// //  *     tags: [Packages]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     parameters:
// //  *       - in: path
// //  *         name: id
// //  *         required: true
// //  *         schema:
// //  *           type: string
// //  *           format: uuid
// //  *     responses:
// //  *       200:
// //  *         description: Package found
// //  *       404:
// //  *         description: Package not found
// //  */
// // packageRouter.get("/:id", getPackageByIdHandler);

// // /**
// //  * @openapi
// //  * /packages:
// //  *   post:
// //  *     summary: Create a package - tenant_super_admin or location_admin only
// //  *     tags: [Packages]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     requestBody:
// //  *       required: true
// //  *       content:
// //  *         application/json:
// //  *           schema:
// //  *             type: object
// //  *             required: [name, type, basePrice]
// //  *             properties:
// //  *               name:
// //  *                 type: string
// //  *                 example: Kids Birthday Blast
// //  *               type:
// //  *                 type: string
// //  *                 enum: [recharge_bonus, birthday_party, punch_card, combo, vip, complimentary, other]
// //  *               basePrice:
// //  *                 type: number
// //  *                 example: 2999
// //  *               bonusValue:
// //  *                 type: number
// //  *                 example: 500
// //  *               guestCount:
// //  *                 type: integer
// //  *                 nullable: true
// //  *                 example: 10
// //  *               validityDays:
// //  *                 type: integer
// //  *                 nullable: true
// //  *                 example: 90
// //  *               durationHours:
// //  *                 type: number
// //  *                 nullable: true
// //  *                 example: 1
// //  *                 description: Hours of timed play this package grants (credited to the card's timePlayBalance, and enforced as a hard session window at the reader)
// //  *               validityHours:
// //  *                 type: integer
// //  *                 nullable: true
// //  *                 example: 1
// //  *                 description: More granular alternative to validityDays - must be redeemed within N hours
// //  *     responses:
// //  *       201:
// //  *         description: Package created
// //  */
// // packageRouter.post(
// //   "/",
// //   authorize("tenant_super_admin", "location_admin"),
// //   validateRequestBody(createPackageSchema),
// //   createPackageHandler,
// // );

// // /**
// //  * @openapi
// //  * /packages/{id}:
// //  *   patch:
// //  *     summary: Edit a package's details - tenant_super_admin or location_admin only
// //  *     tags: [Packages]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     parameters:
// //  *       - in: path
// //  *         name: id
// //  *         required: true
// //  *         schema:
// //  *           type: string
// //  *           format: uuid
// //  *     requestBody:
// //  *       required: true
// //  *       content:
// //  *         application/json:
// //  *           schema:
// //  *             type: object
// //  *             properties:
// //  *               name:
// //  *                 type: string
// //  *               type:
// //  *                 type: string
// //  *                 enum: [recharge_bonus, birthday_party, punch_card, combo, vip, complimentary, other]
// //  *               basePrice:
// //  *                 type: number
// //  *               bonusValue:
// //  *                 type: number
// //  *               guestCount:
// //  *                 type: integer
// //  *                 nullable: true
// //  *               validityDays:
// //  *                 type: integer
// //  *                 nullable: true
// //  *               durationHours:
// //  *                 type: number
// //  *                 nullable: true
// //  *               validityHours:
// //  *                 type: integer
// //  *                 nullable: true
// //  *               status:
// //  *                 type: string
// //  *                 enum: [active, inactive]
// //  *     responses:
// //  *       200:
// //  *         description: Package updated
// //  *       404:
// //  *         description: Package not found
// //  */
// // packageRouter.patch(
// //   "/:id",
// //   authorize("tenant_super_admin", "location_admin"),
// //   validateRequestBody(updatePackageSchema),
// //   updatePackageHandler,
// // );

// // /**
// //  * @openapi
// //  * /packages/{id}/deactivate:
// //  *   post:
// //  *     summary: Deactivate a package (hides it from the active catalog, doesn't delete it)
// //  *     tags: [Packages]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     parameters:
// //  *       - in: path
// //  *         name: id
// //  *         required: true
// //  *         schema:
// //  *           type: string
// //  *           format: uuid
// //  *     responses:
// //  *       200:
// //  *         description: Package deactivated
// //  *       400:
// //  *         description: Package is already inactive
// //  */
// // packageRouter.post(
// //   "/:id/deactivate",
// //   authorize("tenant_super_admin", "location_admin"),
// //   deactivatePackageHandler,
// // );

// // /**
// //  * @openapi
// //  * /packages/{id}/reactivate:
// //  *   post:
// //  *     summary: Reactivate a previously-deactivated package
// //  *     tags: [Packages]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     parameters:
// //  *       - in: path
// //  *         name: id
// //  *         required: true
// //  *         schema:
// //  *           type: string
// //  *           format: uuid
// //  *     responses:
// //  *       200:
// //  *         description: Package reactivated
// //  *       400:
// //  *         description: Package is already active
// //  */
// // packageRouter.post(
// //   "/:id/reactivate",
// //   authorize("tenant_super_admin", "location_admin"),
// //   reactivatePackageHandler,
// // );

// // /**
// //  * @openapi
// //  * /packages/{id}:
// //  *   delete:
// //  *     summary: Permanently delete a package that was never used
// //  *     tags: [Packages]
// //  *     parameters:
// //  *       - in: path
// //  *         name: id
// //  *         required: true
// //  *         schema:
// //  *           type: string
// //  *     responses:
// //  *       200:
// //  *         description: Package deleted
// //  *       400:
// //  *         description: Package has history - deactivate it instead
// //  */
// // packageRouter.delete(
// //   "/:id",
// //   authorize("tenant_super_admin", "location_admin"),
// //   deletePackageHandler,
// // );

// // /**
// //  * @openapi
// //  * /packages/assign:
// //  *   post:
// //  *     summary: Assign a package to a customer - credits bonusValue/durationHours onto their card and records the redemption. This is the "select a package at customer creation / sell a package" action.
// //  *     tags: [Packages]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     requestBody:
// //  *       required: true
// //  *       content:
// //  *         application/json:
// //  *           schema:
// //  *             type: object
// //  *             required: [packageId, customerId, locationId]
// //  *             properties:
// //  *               packageId:
// //  *                 type: string
// //  *                 format: uuid
// //  *               customerId:
// //  *                 type: string
// //  *                 format: uuid
// //  *               cardId:
// //  *                 type: string
// //  *                 format: uuid
// //  *                 nullable: true
// //  *                 description: Card to credit the bonus/hours onto - omit if the customer doesn't have a card yet
// //  *               locationId:
// //  *                 type: string
// //  *                 format: uuid
// //  *               amountPaid:
// //  *                 type: number
// //  *                 description: Defaults to the package's basePrice if omitted
// //  *               guestCount:
// //  *                 type: integer
// //  *                 description: Overrides the package's default guestCount if provided
// //  *     responses:
// //  *       201:
// //  *         description: Package assigned, bonus/time credited
// //  *       404:
// //  *         description: Package or card not found
// //  *       400:
// //  *         description: Package is not active, or card is not active
// //  */
// // packageRouter.post(
// //   "/assign",
// //   validateRequestBody(assignPackageSchema),
// //   assignPackageHandler,
// // );

// // /**
// //  * @openapi
// //  * /packages/customer/{customerId}:
// //  *   get:
// //  *     summary: A customer's package redemption history
// //  *     tags: [Packages]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     parameters:
// //  *       - in: path
// //  *         name: customerId
// //  *         required: true
// //  *         schema:
// //  *           type: string
// //  *           format: uuid
// //  *     responses:
// //  *       200:
// //  *         description: Array of the customer's past package assignments
// //  */
// // packageRouter.get("/customer/:customerId", getCustomerPackagesHandler);

// // export default packageRouter;

// // import express from "express";
// // import {
// //   createPackageHandler,
// //   listPackagesHandler,
// //   getPackageByIdHandler,
// //   updatePackageHandler,
// //   deactivatePackageHandler,
// //   reactivatePackageHandler,
// //   assignPackageHandler,
// //   getCustomerPackagesHandler,
// // } from "../../controllers/package.controller";
// // import { validateRequestBody } from "../../validators";
// // import {
// //   createPackageSchema,
// //   updatePackageSchema,
// //   assignPackageSchema,
// // } from "../../dto/package.dto";
// // import { authenticate } from "../../middlewares/authenticate.middleware";
// // import { authorize } from "../../middlewares/authorize.middleware";

// // const packageRouter = express.Router();
// // packageRouter.use(authenticate);

// // /**
// //  * @openapi
// //  * /packages:
// //  *   get:
// //  *     summary: List packages - active only by default, or all (including inactive) with ?all=true for the management screen
// //  *     tags: [Packages]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     parameters:
// //  *       - in: query
// //  *         name: all
// //  *         schema:
// //  *           type: boolean
// //  *         description: Set to true to include inactive packages (management view only)
// //  *     responses:
// //  *       200:
// //  *         description: Array of packages
// //  */
// // packageRouter.get("/", listPackagesHandler);

// // /**
// //  * @openapi
// //  * /packages/{id}:
// //  *   get:
// //  *     summary: Get one package by ID
// //  *     tags: [Packages]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     parameters:
// //  *       - in: path
// //  *         name: id
// //  *         required: true
// //  *         schema:
// //  *           type: string
// //  *           format: uuid
// //  *     responses:
// //  *       200:
// //  *         description: Package found
// //  *       404:
// //  *         description: Package not found
// //  */
// // packageRouter.get("/:id", getPackageByIdHandler);

// // /**
// //  * @openapi
// //  * /packages:
// //  *   post:
// //  *     summary: Create a package - tenant_super_admin or location_admin only
// //  *     tags: [Packages]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     requestBody:
// //  *       required: true
// //  *       content:
// //  *         application/json:
// //  *           schema:
// //  *             type: object
// //  *             required: [name, type, basePrice]
// //  *             properties:
// //  *               name:
// //  *                 type: string
// //  *                 example: Kids Birthday Blast
// //  *               type:
// //  *                 type: string
// //  *                 enum: [recharge_bonus, birthday_party, punch_card, combo, vip, complimentary, other]
// //  *               basePrice:
// //  *                 type: number
// //  *                 example: 2999
// //  *               bonusValue:
// //  *                 type: number
// //  *                 example: 500
// //  *               guestCount:
// //  *                 type: integer
// //  *                 nullable: true
// //  *                 example: 10
// //  *               validityDays:
// //  *                 type: integer
// //  *                 nullable: true
// //  *                 example: 90
// //  *               durationHours:
// //  *                 type: number
// //  *                 nullable: true
// //  *                 example: 1
// //  *                 description: Hours of timed play this package grants (credited to the card's timePlayBalance, and enforced as a hard session window at the reader)
// //  *               validityHours:
// //  *                 type: integer
// //  *                 nullable: true
// //  *                 example: 1
// //  *                 description: More granular alternative to validityDays - must be redeemed within N hours
// //  *     responses:
// //  *       201:
// //  *         description: Package created
// //  */
// // packageRouter.post(
// //   "/",
// //   authorize("tenant_super_admin", "location_admin"),
// //   validateRequestBody(createPackageSchema),
// //   createPackageHandler,
// // );

// // /**
// //  * @openapi
// //  * /packages/{id}:
// //  *   patch:
// //  *     summary: Edit a package's details - tenant_super_admin or location_admin only
// //  *     tags: [Packages]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     parameters:
// //  *       - in: path
// //  *         name: id
// //  *         required: true
// //  *         schema:
// //  *           type: string
// //  *           format: uuid
// //  *     requestBody:
// //  *       required: true
// //  *       content:
// //  *         application/json:
// //  *           schema:
// //  *             type: object
// //  *             properties:
// //  *               name:
// //  *                 type: string
// //  *               type:
// //  *                 type: string
// //  *                 enum: [recharge_bonus, birthday_party, punch_card, combo, vip, complimentary, other]
// //  *               basePrice:
// //  *                 type: number
// //  *               bonusValue:
// //  *                 type: number
// //  *               guestCount:
// //  *                 type: integer
// //  *                 nullable: true
// //  *               validityDays:
// //  *                 type: integer
// //  *                 nullable: true
// //  *               durationHours:
// //  *                 type: number
// //  *                 nullable: true
// //  *               validityHours:
// //  *                 type: integer
// //  *                 nullable: true
// //  *               status:
// //  *                 type: string
// //  *                 enum: [active, inactive]
// //  *     responses:
// //  *       200:
// //  *         description: Package updated
// //  *       404:
// //  *         description: Package not found
// //  */
// // packageRouter.patch(
// //   "/:id",
// //   authorize("tenant_super_admin", "location_admin"),
// //   validateRequestBody(updatePackageSchema),
// //   updatePackageHandler,
// // );

// // /**
// //  * @openapi
// //  * /packages/{id}/deactivate:
// //  *   post:
// //  *     summary: Deactivate a package (hides it from the active catalog, doesn't delete it)
// //  *     tags: [Packages]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     parameters:
// //  *       - in: path
// //  *         name: id
// //  *         required: true
// //  *         schema:
// //  *           type: string
// //  *           format: uuid
// //  *     responses:
// //  *       200:
// //  *         description: Package deactivated
// //  *       400:
// //  *         description: Package is already inactive
// //  */
// // packageRouter.post(
// //   "/:id/deactivate",
// //   authorize("tenant_super_admin", "location_admin"),
// //   deactivatePackageHandler,
// // );

// // /**
// //  * @openapi
// //  * /packages/{id}/reactivate:
// //  *   post:
// //  *     summary: Reactivate a previously-deactivated package
// //  *     tags: [Packages]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     parameters:
// //  *       - in: path
// //  *         name: id
// //  *         required: true
// //  *         schema:
// //  *           type: string
// //  *           format: uuid
// //  *     responses:
// //  *       200:
// //  *         description: Package reactivated
// //  *       400:
// //  *         description: Package is already active
// //  */
// // packageRouter.post(
// //   "/:id/reactivate",
// //   authorize("tenant_super_admin", "location_admin"),
// //   reactivatePackageHandler,
// // );

// // /**
// //  * @openapi
// //  * /packages/assign:
// //  *   post:
// //  *     summary: Assign a package to a customer - credits bonusValue/durationHours onto their card and records the redemption. This is the "select a package at customer creation / sell a package" action.
// //  *     tags: [Packages]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     requestBody:
// //  *       required: true
// //  *       content:
// //  *         application/json:
// //  *           schema:
// //  *             type: object
// //  *             required: [packageId, customerId, locationId]
// //  *             properties:
// //  *               packageId:
// //  *                 type: string
// //  *                 format: uuid
// //  *               customerId:
// //  *                 type: string
// //  *                 format: uuid
// //  *               cardId:
// //  *                 type: string
// //  *                 format: uuid
// //  *                 nullable: true
// //  *                 description: Card to credit the bonus/hours onto - omit if the customer doesn't have a card yet
// //  *               locationId:
// //  *                 type: string
// //  *                 format: uuid
// //  *               amountPaid:
// //  *                 type: number
// //  *                 description: Defaults to the package's basePrice if omitted
// //  *               guestCount:
// //  *                 type: integer
// //  *                 description: Overrides the package's default guestCount if provided
// //  *     responses:
// //  *       201:
// //  *         description: Package assigned, bonus/time credited
// //  *       404:
// //  *         description: Package or card not found
// //  *       400:
// //  *         description: Package is not active, or card is not active
// //  */
// // packageRouter.post(
// //   "/assign",
// //   validateRequestBody(assignPackageSchema),
// //   assignPackageHandler,
// // );

// // /**
// //  * @openapi
// //  * /packages/customer/{customerId}:
// //  *   get:
// //  *     summary: A customer's package redemption history
// //  *     tags: [Packages]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     parameters:
// //  *       - in: path
// //  *         name: customerId
// //  *         required: true
// //  *         schema:
// //  *           type: string
// //  *           format: uuid
// //  *     responses:
// //  *       200:
// //  *         description: Array of the customer's past package assignments
// //  */
// // packageRouter.get("/customer/:customerId", getCustomerPackagesHandler);

// // export default packageRouter;

// import express from "express";
// import { requirePermission } from "../../middlewares/requirePermission.middleware";
// import {
//   createPackageHandler,
//   listPackagesHandler,
//   getPackageByIdHandler,
//   updatePackageHandler,
//   deactivatePackageHandler,
//   setPackageCustomerVisibilityHandler,
//   deletePackageHandler,
//   reactivatePackageHandler,
//   assignPackageHandler,
//   getCustomerPackagesHandler,
// } from "../../controllers/package.controller";
// import { validateRequestBody } from "../../validators";
// import { setCustomerVisibilitySchema } from "../../dto/location.dto";
// import {
//   createPackageSchema,
//   updatePackageSchema,
//   assignPackageSchema,
// } from "../../dto/package.dto";
// import { authenticate } from "../../middlewares/authenticate.middleware";
// import { authorize } from "../../middlewares/authorize.middleware";

// const packageRouter = express.Router();
// packageRouter.use(authenticate);

// /**
//  * @openapi
//  * /packages:
//  *   get:
//  *     summary: List packages - active only by default, or all (including inactive) with ?all=true for the management screen
//  *     tags: [Packages]
//  *     security:
//  *       - bearerAuth: []
//  *     parameters:
//  *       - in: query
//  *         name: all
//  *         schema:
//  *           type: boolean
//  *         description: Set to true to include inactive packages (management view only)
//  *     responses:
//  *       200:
//  *         description: Array of packages
//  */
// packageRouter.get("/", listPackagesHandler);

// /**
//  * @openapi
//  * /packages/{id}:
//  *   get:
//  *     summary: Get one package by ID
//  *     tags: [Packages]
//  *     security:
//  *       - bearerAuth: []
//  *     parameters:
//  *       - in: path
//  *         name: id
//  *         required: true
//  *         schema:
//  *           type: string
//  *           format: uuid
//  *     responses:
//  *       200:
//  *         description: Package found
//  *       404:
//  *         description: Package not found
//  */
// packageRouter.get("/:id", getPackageByIdHandler);

// /**
//  * @openapi
//  * /packages:
//  *   post:
//  *     summary: Create a package - tenant_super_admin or location_admin only
//  *     tags: [Packages]
//  *     security:
//  *       - bearerAuth: []
//  *     requestBody:
//  *       required: true
//  *       content:
//  *         application/json:
//  *           schema:
//  *             type: object
//  *             required: [name, type, basePrice]
//  *             properties:
//  *               name:
//  *                 type: string
//  *                 example: Kids Birthday Blast
//  *               type:
//  *                 type: string
//  *                 enum: [recharge_bonus, birthday_party, punch_card, combo, vip, complimentary, other]
//  *               basePrice:
//  *                 type: number
//  *                 example: 2999
//  *               bonusValue:
//  *                 type: number
//  *                 example: 500
//  *               guestCount:
//  *                 type: integer
//  *                 nullable: true
//  *                 example: 10
//  *               validityDays:
//  *                 type: integer
//  *                 nullable: true
//  *                 example: 90
//  *               durationHours:
//  *                 type: number
//  *                 nullable: true
//  *                 example: 1
//  *                 description: Hours of timed play this package grants (credited to the card's timePlayBalance, and enforced as a hard session window at the reader)
//  *               validityHours:
//  *                 type: integer
//  *                 nullable: true
//  *                 example: 1
//  *                 description: More granular alternative to validityDays - must be redeemed within N hours
//  *     responses:
//  *       201:
//  *         description: Package created
//  */
// packageRouter.post(
//   "/",
//   authorize("tenant_super_admin", "location_admin"),
//   requirePermission("packages.create"),
//   validateRequestBody(createPackageSchema),
//   createPackageHandler,
// );

// /**
//  * @openapi
//  * /packages/{id}:
//  *   patch:
//  *     summary: Edit a package's details - tenant_super_admin or location_admin only
//  *     tags: [Packages]
//  *     security:
//  *       - bearerAuth: []
//  *     parameters:
//  *       - in: path
//  *         name: id
//  *         required: true
//  *         schema:
//  *           type: string
//  *           format: uuid
//  *     requestBody:
//  *       required: true
//  *       content:
//  *         application/json:
//  *           schema:
//  *             type: object
//  *             properties:
//  *               name:
//  *                 type: string
//  *               type:
//  *                 type: string
//  *                 enum: [recharge_bonus, birthday_party, punch_card, combo, vip, complimentary, other]
//  *               basePrice:
//  *                 type: number
//  *               bonusValue:
//  *                 type: number
//  *               guestCount:
//  *                 type: integer
//  *                 nullable: true
//  *               validityDays:
//  *                 type: integer
//  *                 nullable: true
//  *               durationHours:
//  *                 type: number
//  *                 nullable: true
//  *               validityHours:
//  *                 type: integer
//  *                 nullable: true
//  *               status:
//  *                 type: string
//  *                 enum: [active, inactive]
//  *     responses:
//  *       200:
//  *         description: Package updated
//  *       404:
//  *         description: Package not found
//  */
// packageRouter.patch(
//   "/:id",
//   authorize("tenant_super_admin", "location_admin"),
//   requirePermission("packages.edit"),
//   validateRequestBody(updatePackageSchema),
//   updatePackageHandler,
// );

// /**
//  * @openapi
//  * /packages/{id}/deactivate:
//  *   post:
//  *     summary: Deactivate a package (hides it from the active catalog, doesn't delete it)
//  *     tags: [Packages]
//  *     security:
//  *       - bearerAuth: []
//  *     parameters:
//  *       - in: path
//  *         name: id
//  *         required: true
//  *         schema:
//  *           type: string
//  *           format: uuid
//  *     responses:
//  *       200:
//  *         description: Package deactivated
//  *       400:
//  *         description: Package is already inactive
//  */
// packageRouter.post(
//   "/:id/deactivate",
//   authorize("tenant_super_admin", "location_admin"),
//   requirePermission("packages.deactivate"),
//   deactivatePackageHandler,
// );

// /**
//  * @openapi
//  * /packages/{id}/customer-visibility:
//  *   patch:
//  *     summary: Show / hide a package in the customer app - tenant_super_admin only
//  *     tags: [Packages]
//  *     security:
//  *       - bearerAuth: []
//  *     requestBody:
//  *       required: true
//  *       content:
//  *         application/json:
//  *           schema:
//  *             type: object
//  *             required: [showInCustomerApp]
//  *             properties:
//  *               showInCustomerApp:
//  *                 type: boolean
//  *     responses:
//  *       200:
//  *         description: Visibility updated
//  *       403:
//  *         description: Not a tenant_super_admin
//  */
// packageRouter.patch(
//   "/:id/customer-visibility",
//   authorize("tenant_super_admin"),
//   validateRequestBody(setCustomerVisibilitySchema),
//   setPackageCustomerVisibilityHandler,
// );

// /**
//  * @openapi
//  * /packages/{id}/reactivate:
//  *   post:
//  *     summary: Reactivate a previously-deactivated package
//  *     tags: [Packages]
//  *     security:
//  *       - bearerAuth: []
//  *     parameters:
//  *       - in: path
//  *         name: id
//  *         required: true
//  *         schema:
//  *           type: string
//  *           format: uuid
//  *     responses:
//  *       200:
//  *         description: Package reactivated
//  *       400:
//  *         description: Package is already active
//  */
// packageRouter.post(
//   "/:id/reactivate",
//   authorize("tenant_super_admin", "location_admin"),
//   requirePermission("packages.deactivate"),
//   reactivatePackageHandler,
// );

// /**
//  * @openapi
//  * /packages/{id}:
//  *   delete:
//  *     summary: Permanently delete a package that was never used
//  *     tags: [Packages]
//  *     parameters:
//  *       - in: path
//  *         name: id
//  *         required: true
//  *         schema:
//  *           type: string
//  *     responses:
//  *       200:
//  *         description: Package deleted
//  *       400:
//  *         description: Package has history - deactivate it instead
//  */
// packageRouter.delete(
//   "/:id",
//   authorize("tenant_super_admin", "location_admin"),
//   requirePermission("packages.deactivate"),
//   deletePackageHandler,
// );

// /**
//  * @openapi
//  * /packages/assign:
//  *   post:
//  *     summary: Assign a package to a customer - credits bonusValue/durationHours onto their card and records the redemption. This is the "select a package at customer creation / sell a package" action.
//  *     tags: [Packages]
//  *     security:
//  *       - bearerAuth: []
//  *     requestBody:
//  *       required: true
//  *       content:
//  *         application/json:
//  *           schema:
//  *             type: object
//  *             required: [packageId, customerId, locationId]
//  *             properties:
//  *               packageId:
//  *                 type: string
//  *                 format: uuid
//  *               customerId:
//  *                 type: string
//  *                 format: uuid
//  *               cardId:
//  *                 type: string
//  *                 format: uuid
//  *                 nullable: true
//  *                 description: Card to credit the bonus/hours onto - omit if the customer doesn't have a card yet
//  *               locationId:
//  *                 type: string
//  *                 format: uuid
//  *               amountPaid:
//  *                 type: number
//  *                 description: Defaults to the package's basePrice if omitted
//  *               guestCount:
//  *                 type: integer
//  *                 description: Overrides the package's default guestCount if provided
//  *     responses:
//  *       201:
//  *         description: Package assigned, bonus/time credited
//  *       404:
//  *         description: Package or card not found
//  *       400:
//  *         description: Package is not active, or card is not active
//  */
// packageRouter.post(
//   "/assign",
//   validateRequestBody(assignPackageSchema),
//   assignPackageHandler,
// );

// /**
//  * @openapi
//  * /packages/customer/{customerId}:
//  *   get:
//  *     summary: A customer's package redemption history
//  *     tags: [Packages]
//  *     security:
//  *       - bearerAuth: []
//  *     parameters:
//  *       - in: path
//  *         name: customerId
//  *         required: true
//  *         schema:
//  *           type: string
//  *           format: uuid
//  *     responses:
//  *       200:
//  *         description: Array of the customer's past package assignments
//  */
// packageRouter.get("/customer/:customerId", getCustomerPackagesHandler);

// export default packageRouter;

// import express from "express";
// import {
//   createPackageHandler,
//   listPackagesHandler,
//   getPackageByIdHandler,
//   updatePackageHandler,
//   deactivatePackageHandler,
//   setPackageCustomerVisibilityHandler,
//   deletePackageHandler,
//   reactivatePackageHandler,
//   assignPackageHandler,
//   getCustomerPackagesHandler,
// } from "../../controllers/package.controller";
// import { validateRequestBody } from "../../validators";
// import { setCustomerVisibilitySchema } from "../../dto/location.dto";
// import {
//   createPackageSchema,
//   updatePackageSchema,
//   assignPackageSchema,
// } from "../../dto/package.dto";
// import { authenticate } from "../../middlewares/authenticate.middleware";
// import { authorize } from "../../middlewares/authorize.middleware";

// const packageRouter = express.Router();
// packageRouter.use(authenticate);

// /**
//  * @openapi
//  * /packages:
//  *   get:
//  *     summary: List packages - active only by default, or all (including inactive) with ?all=true for the management screen
//  *     tags: [Packages]
//  *     security:
//  *       - bearerAuth: []
//  *     parameters:
//  *       - in: query
//  *         name: all
//  *         schema:
//  *           type: boolean
//  *         description: Set to true to include inactive packages (management view only)
//  *     responses:
//  *       200:
//  *         description: Array of packages
//  */
// packageRouter.get("/", listPackagesHandler);

// /**
//  * @openapi
//  * /packages/{id}:
//  *   get:
//  *     summary: Get one package by ID
//  *     tags: [Packages]
//  *     security:
//  *       - bearerAuth: []
//  *     parameters:
//  *       - in: path
//  *         name: id
//  *         required: true
//  *         schema:
//  *           type: string
//  *           format: uuid
//  *     responses:
//  *       200:
//  *         description: Package found
//  *       404:
//  *         description: Package not found
//  */
// packageRouter.get("/:id", getPackageByIdHandler);

// /**
//  * @openapi
//  * /packages:
//  *   post:
//  *     summary: Create a package - tenant_super_admin or location_admin only
//  *     tags: [Packages]
//  *     security:
//  *       - bearerAuth: []
//  *     requestBody:
//  *       required: true
//  *       content:
//  *         application/json:
//  *           schema:
//  *             type: object
//  *             required: [name, type, basePrice]
//  *             properties:
//  *               name:
//  *                 type: string
//  *                 example: Kids Birthday Blast
//  *               type:
//  *                 type: string
//  *                 enum: [recharge_bonus, birthday_party, punch_card, combo, vip, complimentary, other]
//  *               basePrice:
//  *                 type: number
//  *                 example: 2999
//  *               bonusValue:
//  *                 type: number
//  *                 example: 500
//  *               guestCount:
//  *                 type: integer
//  *                 nullable: true
//  *                 example: 10
//  *               validityDays:
//  *                 type: integer
//  *                 nullable: true
//  *                 example: 90
//  *               durationHours:
//  *                 type: number
//  *                 nullable: true
//  *                 example: 1
//  *                 description: Hours of timed play this package grants (credited to the card's timePlayBalance, and enforced as a hard session window at the reader)
//  *               validityHours:
//  *                 type: integer
//  *                 nullable: true
//  *                 example: 1
//  *                 description: More granular alternative to validityDays - must be redeemed within N hours
//  *     responses:
//  *       201:
//  *         description: Package created
//  */
// packageRouter.post(
//   "/",
//   authorize("tenant_super_admin", "location_admin"),
//   validateRequestBody(createPackageSchema),
//   createPackageHandler,
// );

// /**
//  * @openapi
//  * /packages/{id}:
//  *   patch:
//  *     summary: Edit a package's details - tenant_super_admin or location_admin only
//  *     tags: [Packages]
//  *     security:
//  *       - bearerAuth: []
//  *     parameters:
//  *       - in: path
//  *         name: id
//  *         required: true
//  *         schema:
//  *           type: string
//  *           format: uuid
//  *     requestBody:
//  *       required: true
//  *       content:
//  *         application/json:
//  *           schema:
//  *             type: object
//  *             properties:
//  *               name:
//  *                 type: string
//  *               type:
//  *                 type: string
//  *                 enum: [recharge_bonus, birthday_party, punch_card, combo, vip, complimentary, other]
//  *               basePrice:
//  *                 type: number
//  *               bonusValue:
//  *                 type: number
//  *               guestCount:
//  *                 type: integer
//  *                 nullable: true
//  *               validityDays:
//  *                 type: integer
//  *                 nullable: true
//  *               durationHours:
//  *                 type: number
//  *                 nullable: true
//  *               validityHours:
//  *                 type: integer
//  *                 nullable: true
//  *               status:
//  *                 type: string
//  *                 enum: [active, inactive]
//  *     responses:
//  *       200:
//  *         description: Package updated
//  *       404:
//  *         description: Package not found
//  */
// packageRouter.patch(
//   "/:id",
//   authorize("tenant_super_admin", "location_admin"),
//   validateRequestBody(updatePackageSchema),
//   updatePackageHandler,
// );

// /**
//  * @openapi
//  * /packages/{id}/deactivate:
//  *   post:
//  *     summary: Deactivate a package (hides it from the active catalog, doesn't delete it)
//  *     tags: [Packages]
//  *     security:
//  *       - bearerAuth: []
//  *     parameters:
//  *       - in: path
//  *         name: id
//  *         required: true
//  *         schema:
//  *           type: string
//  *           format: uuid
//  *     responses:
//  *       200:
//  *         description: Package deactivated
//  *       400:
//  *         description: Package is already inactive
//  */
// packageRouter.post(
//   "/:id/deactivate",
//   authorize("tenant_super_admin", "location_admin"),
//   deactivatePackageHandler,
// );

// /**
//  * @openapi
//  * /packages/{id}/customer-visibility:
//  *   patch:
//  *     summary: Show / hide a package in the customer app - tenant_super_admin only
//  *     tags: [Packages]
//  *     security:
//  *       - bearerAuth: []
//  *     requestBody:
//  *       required: true
//  *       content:
//  *         application/json:
//  *           schema:
//  *             type: object
//  *             required: [showInCustomerApp]
//  *             properties:
//  *               showInCustomerApp:
//  *                 type: boolean
//  *     responses:
//  *       200:
//  *         description: Visibility updated
//  *       403:
//  *         description: Not a tenant_super_admin
//  */
// packageRouter.patch(
//   "/:id/customer-visibility",
//   authorize("tenant_super_admin"),
//   validateRequestBody(setCustomerVisibilitySchema),
//   setPackageCustomerVisibilityHandler,
// );

// /**
//  * @openapi
//  * /packages/{id}/reactivate:
//  *   post:
//  *     summary: Reactivate a previously-deactivated package
//  *     tags: [Packages]
//  *     security:
//  *       - bearerAuth: []
//  *     parameters:
//  *       - in: path
//  *         name: id
//  *         required: true
//  *         schema:
//  *           type: string
//  *           format: uuid
//  *     responses:
//  *       200:
//  *         description: Package reactivated
//  *       400:
//  *         description: Package is already active
//  */
// packageRouter.post(
//   "/:id/reactivate",
//   authorize("tenant_super_admin", "location_admin"),
//   reactivatePackageHandler,
// );

// /**
//  * @openapi
//  * /packages/{id}:
//  *   delete:
//  *     summary: Permanently delete a package that was never used
//  *     tags: [Packages]
//  *     parameters:
//  *       - in: path
//  *         name: id
//  *         required: true
//  *         schema:
//  *           type: string
//  *     responses:
//  *       200:
//  *         description: Package deleted
//  *       400:
//  *         description: Package has history - deactivate it instead
//  */
// packageRouter.delete(
//   "/:id",
//   authorize("tenant_super_admin", "location_admin"),
//   deletePackageHandler,
// );

// /**
//  * @openapi
//  * /packages/assign:
//  *   post:
//  *     summary: Assign a package to a customer - credits bonusValue/durationHours onto their card and records the redemption. This is the "select a package at customer creation / sell a package" action.
//  *     tags: [Packages]
//  *     security:
//  *       - bearerAuth: []
//  *     requestBody:
//  *       required: true
//  *       content:
//  *         application/json:
//  *           schema:
//  *             type: object
//  *             required: [packageId, customerId, locationId]
//  *             properties:
//  *               packageId:
//  *                 type: string
//  *                 format: uuid
//  *               customerId:
//  *                 type: string
//  *                 format: uuid
//  *               cardId:
//  *                 type: string
//  *                 format: uuid
//  *                 nullable: true
//  *                 description: Card to credit the bonus/hours onto - omit if the customer doesn't have a card yet
//  *               locationId:
//  *                 type: string
//  *                 format: uuid
//  *               amountPaid:
//  *                 type: number
//  *                 description: Defaults to the package's basePrice if omitted
//  *               guestCount:
//  *                 type: integer
//  *                 description: Overrides the package's default guestCount if provided
//  *     responses:
//  *       201:
//  *         description: Package assigned, bonus/time credited
//  *       404:
//  *         description: Package or card not found
//  *       400:
//  *         description: Package is not active, or card is not active
//  */
// packageRouter.post(
//   "/assign",
//   validateRequestBody(assignPackageSchema),
//   assignPackageHandler,
// );

// /**
//  * @openapi
//  * /packages/customer/{customerId}:
//  *   get:
//  *     summary: A customer's package redemption history
//  *     tags: [Packages]
//  *     security:
//  *       - bearerAuth: []
//  *     parameters:
//  *       - in: path
//  *         name: customerId
//  *         required: true
//  *         schema:
//  *           type: string
//  *           format: uuid
//  *     responses:
//  *       200:
//  *         description: Array of the customer's past package assignments
//  */
// packageRouter.get("/customer/:customerId", getCustomerPackagesHandler);

// export default packageRouter;

// import express from "express";
// import {
//   createPackageHandler,
//   listPackagesHandler,
//   getPackageByIdHandler,
//   updatePackageHandler,
//   deactivatePackageHandler,
//   deletePackageHandler,
//   reactivatePackageHandler,
//   assignPackageHandler,
//   getCustomerPackagesHandler,
// } from "../../controllers/package.controller";
// import { validateRequestBody } from "../../validators";
// import {
//   createPackageSchema,
//   updatePackageSchema,
//   assignPackageSchema,
// } from "../../dto/package.dto";
// import { authenticate } from "../../middlewares/authenticate.middleware";
// import { authorize } from "../../middlewares/authorize.middleware";

// const packageRouter = express.Router();
// packageRouter.use(authenticate);

// /**
//  * @openapi
//  * /packages:
//  *   get:
//  *     summary: List packages - active only by default, or all (including inactive) with ?all=true for the management screen
//  *     tags: [Packages]
//  *     security:
//  *       - bearerAuth: []
//  *     parameters:
//  *       - in: query
//  *         name: all
//  *         schema:
//  *           type: boolean
//  *         description: Set to true to include inactive packages (management view only)
//  *     responses:
//  *       200:
//  *         description: Array of packages
//  */
// packageRouter.get("/", listPackagesHandler);

// /**
//  * @openapi
//  * /packages/{id}:
//  *   get:
//  *     summary: Get one package by ID
//  *     tags: [Packages]
//  *     security:
//  *       - bearerAuth: []
//  *     parameters:
//  *       - in: path
//  *         name: id
//  *         required: true
//  *         schema:
//  *           type: string
//  *           format: uuid
//  *     responses:
//  *       200:
//  *         description: Package found
//  *       404:
//  *         description: Package not found
//  */
// packageRouter.get("/:id", getPackageByIdHandler);

// /**
//  * @openapi
//  * /packages:
//  *   post:
//  *     summary: Create a package - tenant_super_admin or location_admin only
//  *     tags: [Packages]
//  *     security:
//  *       - bearerAuth: []
//  *     requestBody:
//  *       required: true
//  *       content:
//  *         application/json:
//  *           schema:
//  *             type: object
//  *             required: [name, type, basePrice]
//  *             properties:
//  *               name:
//  *                 type: string
//  *                 example: Kids Birthday Blast
//  *               type:
//  *                 type: string
//  *                 enum: [recharge_bonus, birthday_party, punch_card, combo, vip, complimentary, other]
//  *               basePrice:
//  *                 type: number
//  *                 example: 2999
//  *               bonusValue:
//  *                 type: number
//  *                 example: 500
//  *               guestCount:
//  *                 type: integer
//  *                 nullable: true
//  *                 example: 10
//  *               validityDays:
//  *                 type: integer
//  *                 nullable: true
//  *                 example: 90
//  *               durationHours:
//  *                 type: number
//  *                 nullable: true
//  *                 example: 1
//  *                 description: Hours of timed play this package grants (credited to the card's timePlayBalance, and enforced as a hard session window at the reader)
//  *               validityHours:
//  *                 type: integer
//  *                 nullable: true
//  *                 example: 1
//  *                 description: More granular alternative to validityDays - must be redeemed within N hours
//  *     responses:
//  *       201:
//  *         description: Package created
//  */
// packageRouter.post(
//   "/",
//   authorize("tenant_super_admin", "location_admin"),
//   validateRequestBody(createPackageSchema),
//   createPackageHandler,
// );

// /**
//  * @openapi
//  * /packages/{id}:
//  *   patch:
//  *     summary: Edit a package's details - tenant_super_admin or location_admin only
//  *     tags: [Packages]
//  *     security:
//  *       - bearerAuth: []
//  *     parameters:
//  *       - in: path
//  *         name: id
//  *         required: true
//  *         schema:
//  *           type: string
//  *           format: uuid
//  *     requestBody:
//  *       required: true
//  *       content:
//  *         application/json:
//  *           schema:
//  *             type: object
//  *             properties:
//  *               name:
//  *                 type: string
//  *               type:
//  *                 type: string
//  *                 enum: [recharge_bonus, birthday_party, punch_card, combo, vip, complimentary, other]
//  *               basePrice:
//  *                 type: number
//  *               bonusValue:
//  *                 type: number
//  *               guestCount:
//  *                 type: integer
//  *                 nullable: true
//  *               validityDays:
//  *                 type: integer
//  *                 nullable: true
//  *               durationHours:
//  *                 type: number
//  *                 nullable: true
//  *               validityHours:
//  *                 type: integer
//  *                 nullable: true
//  *               status:
//  *                 type: string
//  *                 enum: [active, inactive]
//  *     responses:
//  *       200:
//  *         description: Package updated
//  *       404:
//  *         description: Package not found
//  */
// packageRouter.patch(
//   "/:id",
//   authorize("tenant_super_admin", "location_admin"),
//   validateRequestBody(updatePackageSchema),
//   updatePackageHandler,
// );

// /**
//  * @openapi
//  * /packages/{id}/deactivate:
//  *   post:
//  *     summary: Deactivate a package (hides it from the active catalog, doesn't delete it)
//  *     tags: [Packages]
//  *     security:
//  *       - bearerAuth: []
//  *     parameters:
//  *       - in: path
//  *         name: id
//  *         required: true
//  *         schema:
//  *           type: string
//  *           format: uuid
//  *     responses:
//  *       200:
//  *         description: Package deactivated
//  *       400:
//  *         description: Package is already inactive
//  */
// packageRouter.post(
//   "/:id/deactivate",
//   authorize("tenant_super_admin", "location_admin"),
//   deactivatePackageHandler,
// );

// /**
//  * @openapi
//  * /packages/{id}/reactivate:
//  *   post:
//  *     summary: Reactivate a previously-deactivated package
//  *     tags: [Packages]
//  *     security:
//  *       - bearerAuth: []
//  *     parameters:
//  *       - in: path
//  *         name: id
//  *         required: true
//  *         schema:
//  *           type: string
//  *           format: uuid
//  *     responses:
//  *       200:
//  *         description: Package reactivated
//  *       400:
//  *         description: Package is already active
//  */
// packageRouter.post(
//   "/:id/reactivate",
//   authorize("tenant_super_admin", "location_admin"),
//   reactivatePackageHandler,
// );

// /**
//  * @openapi
//  * /packages/{id}:
//  *   delete:
//  *     summary: Permanently delete a package that was never used
//  *     tags: [Packages]
//  *     parameters:
//  *       - in: path
//  *         name: id
//  *         required: true
//  *         schema:
//  *           type: string
//  *     responses:
//  *       200:
//  *         description: Package deleted
//  *       400:
//  *         description: Package has history - deactivate it instead
//  */
// packageRouter.delete(
//   "/:id",
//   authorize("tenant_super_admin", "location_admin"),
//   deletePackageHandler,
// );

// /**
//  * @openapi
//  * /packages/assign:
//  *   post:
//  *     summary: Assign a package to a customer - credits bonusValue/durationHours onto their card and records the redemption. This is the "select a package at customer creation / sell a package" action.
//  *     tags: [Packages]
//  *     security:
//  *       - bearerAuth: []
//  *     requestBody:
//  *       required: true
//  *       content:
//  *         application/json:
//  *           schema:
//  *             type: object
//  *             required: [packageId, customerId, locationId]
//  *             properties:
//  *               packageId:
//  *                 type: string
//  *                 format: uuid
//  *               customerId:
//  *                 type: string
//  *                 format: uuid
//  *               cardId:
//  *                 type: string
//  *                 format: uuid
//  *                 nullable: true
//  *                 description: Card to credit the bonus/hours onto - omit if the customer doesn't have a card yet
//  *               locationId:
//  *                 type: string
//  *                 format: uuid
//  *               amountPaid:
//  *                 type: number
//  *                 description: Defaults to the package's basePrice if omitted
//  *               guestCount:
//  *                 type: integer
//  *                 description: Overrides the package's default guestCount if provided
//  *     responses:
//  *       201:
//  *         description: Package assigned, bonus/time credited
//  *       404:
//  *         description: Package or card not found
//  *       400:
//  *         description: Package is not active, or card is not active
//  */
// packageRouter.post(
//   "/assign",
//   validateRequestBody(assignPackageSchema),
//   assignPackageHandler,
// );

// /**
//  * @openapi
//  * /packages/customer/{customerId}:
//  *   get:
//  *     summary: A customer's package redemption history
//  *     tags: [Packages]
//  *     security:
//  *       - bearerAuth: []
//  *     parameters:
//  *       - in: path
//  *         name: customerId
//  *         required: true
//  *         schema:
//  *           type: string
//  *           format: uuid
//  *     responses:
//  *       200:
//  *         description: Array of the customer's past package assignments
//  */
// packageRouter.get("/customer/:customerId", getCustomerPackagesHandler);

// export default packageRouter;

// import express from "express";
// import {
//   createPackageHandler,
//   listPackagesHandler,
//   getPackageByIdHandler,
//   updatePackageHandler,
//   deactivatePackageHandler,
//   reactivatePackageHandler,
//   assignPackageHandler,
//   getCustomerPackagesHandler,
// } from "../../controllers/package.controller";
// import { validateRequestBody } from "../../validators";
// import {
//   createPackageSchema,
//   updatePackageSchema,
//   assignPackageSchema,
// } from "../../dto/package.dto";
// import { authenticate } from "../../middlewares/authenticate.middleware";
// import { authorize } from "../../middlewares/authorize.middleware";

// const packageRouter = express.Router();
// packageRouter.use(authenticate);

// /**
//  * @openapi
//  * /packages:
//  *   get:
//  *     summary: List packages - active only by default, or all (including inactive) with ?all=true for the management screen
//  *     tags: [Packages]
//  *     security:
//  *       - bearerAuth: []
//  *     parameters:
//  *       - in: query
//  *         name: all
//  *         schema:
//  *           type: boolean
//  *         description: Set to true to include inactive packages (management view only)
//  *     responses:
//  *       200:
//  *         description: Array of packages
//  */
// packageRouter.get("/", listPackagesHandler);

// /**
//  * @openapi
//  * /packages/{id}:
//  *   get:
//  *     summary: Get one package by ID
//  *     tags: [Packages]
//  *     security:
//  *       - bearerAuth: []
//  *     parameters:
//  *       - in: path
//  *         name: id
//  *         required: true
//  *         schema:
//  *           type: string
//  *           format: uuid
//  *     responses:
//  *       200:
//  *         description: Package found
//  *       404:
//  *         description: Package not found
//  */
// packageRouter.get("/:id", getPackageByIdHandler);

// /**
//  * @openapi
//  * /packages:
//  *   post:
//  *     summary: Create a package - tenant_super_admin or location_admin only
//  *     tags: [Packages]
//  *     security:
//  *       - bearerAuth: []
//  *     requestBody:
//  *       required: true
//  *       content:
//  *         application/json:
//  *           schema:
//  *             type: object
//  *             required: [name, type, basePrice]
//  *             properties:
//  *               name:
//  *                 type: string
//  *                 example: Kids Birthday Blast
//  *               type:
//  *                 type: string
//  *                 enum: [recharge_bonus, birthday_party, punch_card, combo, vip, complimentary, other]
//  *               basePrice:
//  *                 type: number
//  *                 example: 2999
//  *               bonusValue:
//  *                 type: number
//  *                 example: 500
//  *               guestCount:
//  *                 type: integer
//  *                 nullable: true
//  *                 example: 10
//  *               validityDays:
//  *                 type: integer
//  *                 nullable: true
//  *                 example: 90
//  *               durationHours:
//  *                 type: number
//  *                 nullable: true
//  *                 example: 1
//  *                 description: Hours of timed play this package grants (credited to the card's timePlayBalance, and enforced as a hard session window at the reader)
//  *               validityHours:
//  *                 type: integer
//  *                 nullable: true
//  *                 example: 1
//  *                 description: More granular alternative to validityDays - must be redeemed within N hours
//  *     responses:
//  *       201:
//  *         description: Package created
//  */
// packageRouter.post(
//   "/",
//   authorize("tenant_super_admin", "location_admin"),
//   validateRequestBody(createPackageSchema),
//   createPackageHandler,
// );

// /**
//  * @openapi
//  * /packages/{id}:
//  *   patch:
//  *     summary: Edit a package's details - tenant_super_admin or location_admin only
//  *     tags: [Packages]
//  *     security:
//  *       - bearerAuth: []
//  *     parameters:
//  *       - in: path
//  *         name: id
//  *         required: true
//  *         schema:
//  *           type: string
//  *           format: uuid
//  *     requestBody:
//  *       required: true
//  *       content:
//  *         application/json:
//  *           schema:
//  *             type: object
//  *             properties:
//  *               name:
//  *                 type: string
//  *               type:
//  *                 type: string
//  *                 enum: [recharge_bonus, birthday_party, punch_card, combo, vip, complimentary, other]
//  *               basePrice:
//  *                 type: number
//  *               bonusValue:
//  *                 type: number
//  *               guestCount:
//  *                 type: integer
//  *                 nullable: true
//  *               validityDays:
//  *                 type: integer
//  *                 nullable: true
//  *               durationHours:
//  *                 type: number
//  *                 nullable: true
//  *               validityHours:
//  *                 type: integer
//  *                 nullable: true
//  *               status:
//  *                 type: string
//  *                 enum: [active, inactive]
//  *     responses:
//  *       200:
//  *         description: Package updated
//  *       404:
//  *         description: Package not found
//  */
// packageRouter.patch(
//   "/:id",
//   authorize("tenant_super_admin", "location_admin"),
//   validateRequestBody(updatePackageSchema),
//   updatePackageHandler,
// );

// /**
//  * @openapi
//  * /packages/{id}/deactivate:
//  *   post:
//  *     summary: Deactivate a package (hides it from the active catalog, doesn't delete it)
//  *     tags: [Packages]
//  *     security:
//  *       - bearerAuth: []
//  *     parameters:
//  *       - in: path
//  *         name: id
//  *         required: true
//  *         schema:
//  *           type: string
//  *           format: uuid
//  *     responses:
//  *       200:
//  *         description: Package deactivated
//  *       400:
//  *         description: Package is already inactive
//  */
// packageRouter.post(
//   "/:id/deactivate",
//   authorize("tenant_super_admin", "location_admin"),
//   deactivatePackageHandler,
// );

// /**
//  * @openapi
//  * /packages/{id}/reactivate:
//  *   post:
//  *     summary: Reactivate a previously-deactivated package
//  *     tags: [Packages]
//  *     security:
//  *       - bearerAuth: []
//  *     parameters:
//  *       - in: path
//  *         name: id
//  *         required: true
//  *         schema:
//  *           type: string
//  *           format: uuid
//  *     responses:
//  *       200:
//  *         description: Package reactivated
//  *       400:
//  *         description: Package is already active
//  */
// packageRouter.post(
//   "/:id/reactivate",
//   authorize("tenant_super_admin", "location_admin"),
//   reactivatePackageHandler,
// );

// /**
//  * @openapi
//  * /packages/assign:
//  *   post:
//  *     summary: Assign a package to a customer - credits bonusValue/durationHours onto their card and records the redemption. This is the "select a package at customer creation / sell a package" action.
//  *     tags: [Packages]
//  *     security:
//  *       - bearerAuth: []
//  *     requestBody:
//  *       required: true
//  *       content:
//  *         application/json:
//  *           schema:
//  *             type: object
//  *             required: [packageId, customerId, locationId]
//  *             properties:
//  *               packageId:
//  *                 type: string
//  *                 format: uuid
//  *               customerId:
//  *                 type: string
//  *                 format: uuid
//  *               cardId:
//  *                 type: string
//  *                 format: uuid
//  *                 nullable: true
//  *                 description: Card to credit the bonus/hours onto - omit if the customer doesn't have a card yet
//  *               locationId:
//  *                 type: string
//  *                 format: uuid
//  *               amountPaid:
//  *                 type: number
//  *                 description: Defaults to the package's basePrice if omitted
//  *               guestCount:
//  *                 type: integer
//  *                 description: Overrides the package's default guestCount if provided
//  *     responses:
//  *       201:
//  *         description: Package assigned, bonus/time credited
//  *       404:
//  *         description: Package or card not found
//  *       400:
//  *         description: Package is not active, or card is not active
//  */
// packageRouter.post(
//   "/assign",
//   validateRequestBody(assignPackageSchema),
//   assignPackageHandler,
// );

// /**
//  * @openapi
//  * /packages/customer/{customerId}:
//  *   get:
//  *     summary: A customer's package redemption history
//  *     tags: [Packages]
//  *     security:
//  *       - bearerAuth: []
//  *     parameters:
//  *       - in: path
//  *         name: customerId
//  *         required: true
//  *         schema:
//  *           type: string
//  *           format: uuid
//  *     responses:
//  *       200:
//  *         description: Array of the customer's past package assignments
//  */
// packageRouter.get("/customer/:customerId", getCustomerPackagesHandler);

// export default packageRouter;

import express from "express";
import { requirePermission } from "../../middlewares/requirePermission.middleware";
import {
  createPackageHandler,
  listPackagesHandler,
  getPackageByIdHandler,
  updatePackageHandler,
  deactivatePackageHandler,
  setPackageCustomerVisibilityHandler,
  deletePackageHandler,
  reactivatePackageHandler,
  assignPackageHandler,
  getCustomerPackagesHandler,
} from "../../controllers/package.controller";
import { validateRequestBody } from "../../validators";
import { setCustomerVisibilitySchema } from "../../dto/location.dto";
import {
  createPackageSchema,
  updatePackageSchema,
  assignPackageSchema,
} from "../../dto/package.dto";
import { authenticate } from "../../middlewares/authenticate.middleware";
import { authorize } from "../../middlewares/authorize.middleware";

const packageRouter = express.Router();
packageRouter.use(authenticate);

/**
 * @openapi
 * /packages:
 *   get:
 *     summary: List packages - active only by default, or all (including inactive) with ?all=true for the management screen
 *     tags: [Packages]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: all
 *         schema:
 *           type: boolean
 *         description: Set to true to include inactive packages (management view only)
 *     responses:
 *       200:
 *         description: Array of packages
 */
packageRouter.get("/", listPackagesHandler);

/**
 * @openapi
 * /packages/{id}:
 *   get:
 *     summary: Get one package by ID
 *     tags: [Packages]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     responses:
 *       200:
 *         description: Package found
 *       404:
 *         description: Package not found
 */
packageRouter.get("/:id", getPackageByIdHandler);

/**
 * @openapi
 * /packages:
 *   post:
 *     summary: Create a package - tenant_super_admin or location_admin only
 *     tags: [Packages]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, type, basePrice]
 *             properties:
 *               name:
 *                 type: string
 *                 example: Kids Birthday Blast
 *               type:
 *                 type: string
 *                 enum: [recharge_bonus, birthday_party, punch_card, combo, vip, complimentary, other]
 *               basePrice:
 *                 type: number
 *                 example: 2999
 *               bonusValue:
 *                 type: number
 *                 example: 500
 *               guestCount:
 *                 type: integer
 *                 nullable: true
 *                 example: 10
 *               validityDays:
 *                 type: integer
 *                 nullable: true
 *                 example: 90
 *               durationHours:
 *                 type: number
 *                 nullable: true
 *                 example: 1
 *                 description: Hours of timed play this package grants (credited to the card's timePlayBalance, and enforced as a hard session window at the reader)
 *               validityHours:
 *                 type: integer
 *                 nullable: true
 *                 example: 1
 *                 description: More granular alternative to validityDays - must be redeemed within N hours
 *     responses:
 *       201:
 *         description: Package created
 */
packageRouter.post(
  "/",
  authorize("tenant_super_admin", "location_admin", "cashier"),
  requirePermission("packages.create"),
  validateRequestBody(createPackageSchema),
  createPackageHandler,
);

/**
 * @openapi
 * /packages/{id}:
 *   patch:
 *     summary: Edit a package's details - tenant_super_admin or location_admin only
 *     tags: [Packages]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *               type:
 *                 type: string
 *                 enum: [recharge_bonus, birthday_party, punch_card, combo, vip, complimentary, other]
 *               basePrice:
 *                 type: number
 *               bonusValue:
 *                 type: number
 *               guestCount:
 *                 type: integer
 *                 nullable: true
 *               validityDays:
 *                 type: integer
 *                 nullable: true
 *               durationHours:
 *                 type: number
 *                 nullable: true
 *               validityHours:
 *                 type: integer
 *                 nullable: true
 *               status:
 *                 type: string
 *                 enum: [active, inactive]
 *     responses:
 *       200:
 *         description: Package updated
 *       404:
 *         description: Package not found
 */
packageRouter.patch(
  "/:id",
  authorize("tenant_super_admin", "location_admin", "cashier"),
  requirePermission("packages.edit"),
  validateRequestBody(updatePackageSchema),
  updatePackageHandler,
);

/**
 * @openapi
 * /packages/{id}/deactivate:
 *   post:
 *     summary: Deactivate a package (hides it from the active catalog, doesn't delete it)
 *     tags: [Packages]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     responses:
 *       200:
 *         description: Package deactivated
 *       400:
 *         description: Package is already inactive
 */
packageRouter.post(
  "/:id/deactivate",
  authorize("tenant_super_admin", "location_admin", "cashier"),
  requirePermission("packages.deactivate"),
  deactivatePackageHandler,
);

/**
 * @openapi
 * /packages/{id}/customer-visibility:
 *   patch:
 *     summary: Show / hide a package in the customer app - tenant_super_admin only
 *     tags: [Packages]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [showInCustomerApp]
 *             properties:
 *               showInCustomerApp:
 *                 type: boolean
 *     responses:
 *       200:
 *         description: Visibility updated
 *       403:
 *         description: Not a tenant_super_admin
 */
packageRouter.patch(
  "/:id/customer-visibility",
  authorize("tenant_super_admin"),
  validateRequestBody(setCustomerVisibilitySchema),
  setPackageCustomerVisibilityHandler,
);

/**
 * @openapi
 * /packages/{id}/reactivate:
 *   post:
 *     summary: Reactivate a previously-deactivated package
 *     tags: [Packages]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     responses:
 *       200:
 *         description: Package reactivated
 *       400:
 *         description: Package is already active
 */
packageRouter.post(
  "/:id/reactivate",
  authorize("tenant_super_admin", "location_admin", "cashier"),
  requirePermission("packages.deactivate"),
  reactivatePackageHandler,
);

/**
 * @openapi
 * /packages/{id}:
 *   delete:
 *     summary: Permanently delete a package that was never used
 *     tags: [Packages]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Package deleted
 *       400:
 *         description: Package has history - deactivate it instead
 */
packageRouter.delete(
  "/:id",
  authorize("tenant_super_admin", "location_admin", "cashier"),
  requirePermission("packages.deactivate"),
  deletePackageHandler,
);

/**
 * @openapi
 * /packages/assign:
 *   post:
 *     summary: Assign a package to a customer - credits bonusValue/durationHours onto their card and records the redemption. This is the "select a package at customer creation / sell a package" action.
 *     tags: [Packages]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [packageId, customerId, locationId]
 *             properties:
 *               packageId:
 *                 type: string
 *                 format: uuid
 *               customerId:
 *                 type: string
 *                 format: uuid
 *               cardId:
 *                 type: string
 *                 format: uuid
 *                 nullable: true
 *                 description: Card to credit the bonus/hours onto - omit if the customer doesn't have a card yet
 *               locationId:
 *                 type: string
 *                 format: uuid
 *               amountPaid:
 *                 type: number
 *                 description: Defaults to the package's basePrice if omitted
 *               guestCount:
 *                 type: integer
 *                 description: Overrides the package's default guestCount if provided
 *     responses:
 *       201:
 *         description: Package assigned, bonus/time credited
 *       404:
 *         description: Package or card not found
 *       400:
 *         description: Package is not active, or card is not active
 */
packageRouter.post(
  "/assign",
  validateRequestBody(assignPackageSchema),
  assignPackageHandler,
);

/**
 * @openapi
 * /packages/customer/{customerId}:
 *   get:
 *     summary: A customer's package redemption history
 *     tags: [Packages]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: customerId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     responses:
 *       200:
 *         description: Array of the customer's past package assignments
 */
packageRouter.get("/customer/:customerId", getCustomerPackagesHandler);

export default packageRouter;
