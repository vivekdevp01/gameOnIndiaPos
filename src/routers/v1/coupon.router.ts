// // // import express from "express";
// // // import {
// // //   createCouponHandler,
// // //   listCouponsHandler,
// // //   getCouponByIdHandler,
// // //   updateCouponHandler,
// // //   deleteCouponHandler,
// // //   validateCouponHandler,
// // //   recordCouponUsageHandler,
// // // } from "../../controllers/coupon.controller";
// // // import { validateRequestBody } from "../../validators";
// // // import {
// // //   createCouponSchema,
// // //   updateCouponSchema,
// // //   validateCouponSchema,
// // //   recordCouponUsageSchema,
// // // } from "../../dto/coupon.dto";
// // // import { authenticate } from "../../middlewares/authenticate.middleware";
// // // import { authorize } from "../../middlewares/authorize.middleware";
// // // import { requireFeature } from "../../middlewares/requireFeature.middleware";

// // // const couponRouter = express.Router();
// // // couponRouter.use(authenticate);
// // // // NEW - gated behind "coupons"
// // // couponRouter.use(requireFeature("coupons"));

// // // /**
// // //  * @openapi
// // //  * /coupons:
// // //  *   get:
// // //  *     summary: List every coupon for this tenant (tenant-wide, not branch-scoped)
// // //  *     tags: [Coupons]
// // //  *     security:
// // //  *       - bearerAuth: []
// // //  *     responses:
// // //  *       200:
// // //  *         description: Array of coupons
// // //  */
// // // couponRouter.get("/", listCouponsHandler);

// // // /**
// // //  * @openapi
// // //  * /coupons/{id}:
// // //  *   get:
// // //  *     summary: Get one coupon by ID
// // //  *     tags: [Coupons]
// // //  *     security:
// // //  *       - bearerAuth: []
// // //  *     parameters:
// // //  *       - in: path
// // //  *         name: id
// // //  *         required: true
// // //  *         schema:
// // //  *           type: string
// // //  *           format: uuid
// // //  *     responses:
// // //  *       200:
// // //  *         description: Coupon found
// // //  *       404:
// // //  *         description: Coupon not found
// // //  */
// // // couponRouter.get("/:id", getCouponByIdHandler);

// // // /**
// // //  * @openapi
// // //  * /coupons/validate:
// // //  *   post:
// // //  *     summary: Check a coupon code against a transaction amount and compute the discount. Include customerId to also enforce per_customer_limit - omit it during brand-new customer signup, since the customer doesn't exist yet at that point.
// // //  *     tags: [Coupons]
// // //  *     security:
// // //  *       - bearerAuth: []
// // //  *     requestBody:
// // //  *       required: true
// // //  *       content:
// // //  *         application/json:
// // //  *           schema:
// // //  *             type: object
// // //  *             required: [code, amount]
// // //  *             properties:
// // //  *               code:
// // //  *                 type: string
// // //  *                 example: WEEKEND20
// // //  *               amount:
// // //  *                 type: number
// // //  *                 example: 500
// // //  *               applies_to:
// // //  *                 type: string
// // //  *                 enum: [recharge, package, deposit]
// // //  *               customerId:
// // //  *                 type: string
// // //  *                 format: uuid
// // //  *     responses:
// // //  *       200:
// // //  *         description: Coupon valid - returns the computed discount and final amount
// // //  *       400:
// // //  *         description: Coupon expired, not yet valid, inactive, usage limit reached, per-customer limit reached, or amount below minimum
// // //  *       404:
// // //  *         description: Coupon code not found
// // //  */
// // // couponRouter.post(
// // //   "/validate",
// // //   validateRequestBody(validateCouponSchema),
// // //   validateCouponHandler,
// // // );

// // // /**
// // //  * @openapi
// // //  * /coupons/{id}/use:
// // //  *   post:
// // //  *     summary: Record that a coupon was actually used - call only after a sale genuinely completes, never on a bare validation check. Requires customerId to attribute the redemption for per_customer_limit tracking.
// // //  *     tags: [Coupons]
// // //  *     security:
// // //  *       - bearerAuth: []
// // //  *     parameters:
// // //  *       - in: path
// // //  *         name: id
// // //  *         required: true
// // //  *         schema:
// // //  *           type: string
// // //  *           format: uuid
// // //  *     requestBody:
// // //  *       required: true
// // //  *       content:
// // //  *         application/json:
// // //  *           schema:
// // //  *             type: object
// // //  *             required: [customerId]
// // //  *             properties:
// // //  *               customerId:
// // //  *                 type: string
// // //  *                 format: uuid
// // //  *               cardId:
// // //  *                 type: string
// // //  *                 format: uuid
// // //  *                 nullable: true
// // //  *     responses:
// // //  *       200:
// // //  *         description: Usage recorded
// // //  */
// // // couponRouter.post(
// // //   "/:id/use",
// // //   validateRequestBody(recordCouponUsageSchema),
// // //   recordCouponUsageHandler,
// // // );

// // // /**
// // //  * @openapi
// // //  * /coupons:
// // //  *   post:
// // //  *     summary: Create a new coupon - tenant_super_admin only
// // //  *     tags: [Coupons]
// // //  *     security:
// // //  *       - bearerAuth: []
// // //  *     requestBody:
// // //  *       required: true
// // //  *       content:
// // //  *         application/json:
// // //  *           schema:
// // //  *             type: object
// // //  *             required: [code, type, value]
// // //  *             properties:
// // //  *               code:
// // //  *                 type: string
// // //  *                 example: WEEKEND20
// // //  *               type:
// // //  *                 type: string
// // //  *                 enum: [percent, flat]
// // //  *               value:
// // //  *                 type: number
// // //  *                 example: 20
// // //  *               min_amount:
// // //  *                 type: number
// // //  *               max_discount:
// // //  *                 type: number
// // //  *                 nullable: true
// // //  *               applies_to:
// // //  *                 type: string
// // //  *                 enum: [all, recharge, package, deposit]
// // //  *               valid_from:
// // //  *                 type: string
// // //  *                 format: date-time
// // //  *                 nullable: true
// // //  *               valid_to:
// // //  *                 type: string
// // //  *                 format: date-time
// // //  *                 nullable: true
// // //  *               usage_limit:
// // //  *                 type: integer
// // //  *               per_customer_limit:
// // //  *                 type: integer
// // //  *               description:
// // //  *                 type: string
// // //  *     responses:
// // //  *       201:
// // //  *         description: Coupon created
// // //  *       409:
// // //  *         description: Coupon code already exists
// // //  */
// // // couponRouter.post(
// // //   "/",
// // //   authorize("tenant_super_admin"),
// // //   validateRequestBody(createCouponSchema),
// // //   createCouponHandler,
// // // );

// // // /**
// // //  * @openapi
// // //  * /coupons/{id}:
// // //  *   put:
// // //  *     summary: Full edit of a coupon - tenant_super_admin only
// // //  *     tags: [Coupons]
// // //  *     security:
// // //  *       - bearerAuth: []
// // //  *     parameters:
// // //  *       - in: path
// // //  *         name: id
// // //  *         required: true
// // //  *         schema:
// // //  *           type: string
// // //  *           format: uuid
// // //  *     requestBody:
// // //  *       required: true
// // //  *       content:
// // //  *         application/json:
// // //  *           schema:
// // //  *             type: object
// // //  *             properties:
// // //  *               code:
// // //  *                 type: string
// // //  *               type:
// // //  *                 type: string
// // //  *                 enum: [percent, flat]
// // //  *               value:
// // //  *                 type: number
// // //  *               min_amount:
// // //  *                 type: number
// // //  *               max_discount:
// // //  *                 type: number
// // //  *                 nullable: true
// // //  *               applies_to:
// // //  *                 type: string
// // //  *                 enum: [all, recharge, package, deposit]
// // //  *               valid_from:
// // //  *                 type: string
// // //  *                 format: date-time
// // //  *                 nullable: true
// // //  *               valid_to:
// // //  *                 type: string
// // //  *                 format: date-time
// // //  *                 nullable: true
// // //  *               usage_limit:
// // //  *                 type: integer
// // //  *               per_customer_limit:
// // //  *                 type: integer
// // //  *               description:
// // //  *                 type: string
// // //  *               status:
// // //  *                 type: string
// // //  *                 enum: [active, inactive]
// // //  *     responses:
// // //  *       200:
// // //  *         description: Coupon updated
// // //  *       404:
// // //  *         description: Coupon not found
// // //  *       409:
// // //  *         description: Coupon code already exists
// // //  */
// // // couponRouter.put(
// // //   "/:id",
// // //   authorize("tenant_super_admin"),
// // //   validateRequestBody(updateCouponSchema),
// // //   updateCouponHandler,
// // // );

// // // /**
// // //  * @openapi
// // //  * /coupons/{id}:
// // //  *   patch:
// // //  *     summary: Partial update - used to toggle active/inactive status, but any field below can be sent
// // //  *     tags: [Coupons]
// // //  *     security:
// // //  *       - bearerAuth: []
// // //  *     parameters:
// // //  *       - in: path
// // //  *         name: id
// // //  *         required: true
// // //  *         schema:
// // //  *           type: string
// // //  *           format: uuid
// // //  *     responses:
// // //  *       200:
// // //  *         description: Coupon updated
// // //  *       404:
// // //  *         description: Coupon not found
// // //  */
// // // couponRouter.patch(
// // //   "/:id",
// // //   authorize("tenant_super_admin"),
// // //   validateRequestBody(updateCouponSchema),
// // //   updateCouponHandler,
// // // );

// // // /**
// // //  * @openapi
// // //  * /coupons/{id}:
// // //  *   delete:
// // //  *     summary: Delete a coupon - tenant_super_admin only
// // //  *     tags: [Coupons]
// // //  *     security:
// // //  *       - bearerAuth: []
// // //  *     parameters:
// // //  *       - in: path
// // //  *         name: id
// // //  *         required: true
// // //  *         schema:
// // //  *           type: string
// // //  *           format: uuid
// // //  *     responses:
// // //  *       200:
// // //  *         description: Coupon deleted
// // //  *       404:
// // //  *         description: Coupon not found
// // //  */
// // // couponRouter.delete(
// // //   "/:id",
// // //   authorize("tenant_super_admin"),
// // //   deleteCouponHandler,
// // // );

// // // export default couponRouter;

// // import express from "express";
// // import {
// //   createCouponHandler,
// //   listCouponsHandler,
// //   getCouponByIdHandler,
// //   updateCouponHandler,
// //   deleteCouponHandler,
// //   validateCouponHandler,
// //   recordCouponUsageHandler,
// // } from "../../controllers/coupon.controller";
// // import { validateRequestBody } from "../../validators";
// // import {
// //   createCouponSchema,
// //   updateCouponSchema,
// //   validateCouponSchema,
// //   recordCouponUsageSchema,
// // } from "../../dto/coupon.dto";
// // import { authenticate } from "../../middlewares/authenticate.middleware";
// // import { authorize } from "../../middlewares/authorize.middleware";
// // import { requireFeature } from "../../middlewares/requireFeature.middleware";

// // const couponRouter = express.Router();
// // couponRouter.use(authenticate);
// // // NEW - gated behind "coupons"
// // couponRouter.use(requireFeature("coupons"));

// // /**
// //  * @openapi
// //  * /coupons:
// //  *   get:
// //  *     summary: List every coupon for this tenant (tenant-wide, not branch-scoped)
// //  *     tags: [Coupons]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     responses:
// //  *       200:
// //  *         description: Array of coupons
// //  */
// // couponRouter.get("/", listCouponsHandler);

// // /**
// //  * @openapi
// //  * /coupons/{id}:
// //  *   get:
// //  *     summary: Get one coupon by ID
// //  *     tags: [Coupons]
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
// //  *         description: Coupon found
// //  *       404:
// //  *         description: Coupon not found
// //  */
// // couponRouter.get("/:id", getCouponByIdHandler);

// // /**
// //  * @openapi
// //  * /coupons/validate:
// //  *   post:
// //  *     summary: Check a coupon code against a transaction amount and compute the discount. Include customerId to also enforce per_customer_limit - omit it during brand-new customer signup, since the customer doesn't exist yet at that point.
// //  *     tags: [Coupons]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     requestBody:
// //  *       required: true
// //  *       content:
// //  *         application/json:
// //  *           schema:
// //  *             type: object
// //  *             required: [code, amount]
// //  *             properties:
// //  *               code:
// //  *                 type: string
// //  *                 example: WEEKEND20
// //  *               amount:
// //  *                 type: number
// //  *                 example: 500
// //  *               applies_to:
// //  *                 type: string
// //  *                 enum: [recharge, package, deposit]
// //  *               customerId:
// //  *                 type: string
// //  *                 format: uuid
// //  *     responses:
// //  *       200:
// //  *         description: Coupon valid - returns the computed discount and final amount
// //  *       400:
// //  *         description: Coupon expired, not yet valid, inactive, usage limit reached, per-customer limit reached, or amount below minimum
// //  *       404:
// //  *         description: Coupon code not found
// //  */
// // couponRouter.post(
// //   "/validate",
// //   validateRequestBody(validateCouponSchema),
// //   validateCouponHandler,
// // );

// // /**
// //  * @openapi
// //  * /coupons/{id}/use:
// //  *   post:
// //  *     summary: Record that a coupon was actually used - call only after a sale genuinely completes, never on a bare validation check. Requires customerId to attribute the redemption for per_customer_limit tracking.
// //  *     tags: [Coupons]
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
// //  *             required: [customerId]
// //  *             properties:
// //  *               customerId:
// //  *                 type: string
// //  *                 format: uuid
// //  *               cardId:
// //  *                 type: string
// //  *                 format: uuid
// //  *                 nullable: true
// //  *     responses:
// //  *       200:
// //  *         description: Usage recorded
// //  */
// // couponRouter.post(
// //   "/:id/use",
// //   validateRequestBody(recordCouponUsageSchema),
// //   recordCouponUsageHandler,
// // );

// // /**
// //  * @openapi
// //  * /coupons:
// //  *   post:
// //  *     summary: Create a new coupon - tenant_super_admin or location_admin (store manager)
// //  *     tags: [Coupons]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     requestBody:
// //  *       required: true
// //  *       content:
// //  *         application/json:
// //  *           schema:
// //  *             type: object
// //  *             required: [code, type, value]
// //  *             properties:
// //  *               code:
// //  *                 type: string
// //  *                 example: WEEKEND20
// //  *               type:
// //  *                 type: string
// //  *                 enum: [percent, flat]
// //  *               value:
// //  *                 type: number
// //  *                 example: 20
// //  *               min_amount:
// //  *                 type: number
// //  *               max_discount:
// //  *                 type: number
// //  *                 nullable: true
// //  *               applies_to:
// //  *                 type: string
// //  *                 enum: [all, recharge, package, deposit]
// //  *               valid_from:
// //  *                 type: string
// //  *                 format: date-time
// //  *                 nullable: true
// //  *               valid_to:
// //  *                 type: string
// //  *                 format: date-time
// //  *                 nullable: true
// //  *               usage_limit:
// //  *                 type: integer
// //  *               per_customer_limit:
// //  *                 type: integer
// //  *               description:
// //  *                 type: string
// //  *     responses:
// //  *       201:
// //  *         description: Coupon created
// //  *       409:
// //  *         description: Coupon code already exists
// //  */
// // couponRouter.post(
// //   "/",
// //   // FIXED - was tenant_super_admin only. Store managers (location_admin)
// //   // couldn't create, edit, pause/activate or delete coupons at all,
// //   // even though the Coupons.jsx UI showed them those exact buttons -
// //   // every click just failed with a 403. location_admin now gets the
// //   // same coupon-management rights as tenant_super_admin, matching
// //   // what Coupons.jsx's role-based UI now actually offers them. Note:
// //   // coupons are tenant-wide, not branch-scoped (see listCoupons above),
// //   // so a store manager managing a coupon here affects every branch in
// //   // the tenant, not just their own - same as it always has for
// //   // tenant_super_admin, now just also true for location_admin.
// //   authorize("tenant_super_admin", "location_admin"),
// //   validateRequestBody(createCouponSchema),
// //   createCouponHandler,
// // );

// // /**
// //  * @openapi
// //  * /coupons/{id}:
// //  *   put:
// //  *     summary: Full edit of a coupon - tenant_super_admin or location_admin (store manager)
// //  *     tags: [Coupons]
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
// //  *               code:
// //  *                 type: string
// //  *               type:
// //  *                 type: string
// //  *                 enum: [percent, flat]
// //  *               value:
// //  *                 type: number
// //  *               min_amount:
// //  *                 type: number
// //  *               max_discount:
// //  *                 type: number
// //  *                 nullable: true
// //  *               applies_to:
// //  *                 type: string
// //  *                 enum: [all, recharge, package, deposit]
// //  *               valid_from:
// //  *                 type: string
// //  *                 format: date-time
// //  *                 nullable: true
// //  *               valid_to:
// //  *                 type: string
// //  *                 format: date-time
// //  *                 nullable: true
// //  *               usage_limit:
// //  *                 type: integer
// //  *               per_customer_limit:
// //  *                 type: integer
// //  *               description:
// //  *                 type: string
// //  *               status:
// //  *                 type: string
// //  *                 enum: [active, inactive]
// //  *     responses:
// //  *       200:
// //  *         description: Coupon updated
// //  *       404:
// //  *         description: Coupon not found
// //  *       409:
// //  *         description: Coupon code already exists
// //  */
// // couponRouter.put(
// //   "/:id",
// //   // FIXED - see the POST route above for why location_admin is now included.
// //   authorize("tenant_super_admin", "location_admin"),
// //   validateRequestBody(updateCouponSchema),
// //   updateCouponHandler,
// // );

// // /**
// //  * @openapi
// //  * /coupons/{id}:
// //  *   patch:
// //  *     summary: Partial update - used to toggle active/inactive status, but any field below can be sent. tenant_super_admin or location_admin (store manager).
// //  *     tags: [Coupons]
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
// //  *         description: Coupon updated
// //  *       404:
// //  *         description: Coupon not found
// //  */
// // couponRouter.patch(
// //   "/:id",
// //   // FIXED - this is the route Coupons.jsx's "Activate / Pause" toggle
// //   // actually hits. See the POST route above for why location_admin is
// //   // now included - this was the specific endpoint store managers were
// //   // reporting as broken.
// //   authorize("tenant_super_admin", "location_admin"),
// //   validateRequestBody(updateCouponSchema),
// //   updateCouponHandler,
// // );

// // /**
// //  * @openapi
// //  * /coupons/{id}:
// //  *   delete:
// //  *     summary: Delete a coupon - tenant_super_admin or location_admin (store manager)
// //  *     tags: [Coupons]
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
// //  *         description: Coupon deleted
// //  *       404:
// //  *         description: Coupon not found
// //  */
// // couponRouter.delete(
// //   "/:id",
// //   // FIXED - see the POST route above for why location_admin is now included.
// //   authorize("tenant_super_admin", "location_admin"),
// //   deleteCouponHandler,
// // );

// // export default couponRouter;

// // import express from "express";
// // import {
// //   createCouponHandler,
// //   listCouponsHandler,
// //   getCouponByIdHandler,
// //   updateCouponHandler,
// //   deleteCouponHandler,
// //   validateCouponHandler,
// //   recordCouponUsageHandler,
// // } from "../../controllers/coupon.controller";
// // import { validateRequestBody } from "../../validators";
// // import {
// //   createCouponSchema,
// //   updateCouponSchema,
// //   validateCouponSchema,
// //   recordCouponUsageSchema,
// // } from "../../dto/coupon.dto";
// // import { authenticate } from "../../middlewares/authenticate.middleware";
// // import { authorize } from "../../middlewares/authorize.middleware";
// // import { requireFeature } from "../../middlewares/requireFeature.middleware";

// // const couponRouter = express.Router();
// // couponRouter.use(authenticate);
// // // NEW - gated behind "coupons"
// // couponRouter.use(requireFeature("coupons"));

// // /**
// //  * @openapi
// //  * /coupons:
// //  *   get:
// //  *     summary: List every coupon for this tenant (tenant-wide, not branch-scoped)
// //  *     tags: [Coupons]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     responses:
// //  *       200:
// //  *         description: Array of coupons
// //  */
// // couponRouter.get("/", listCouponsHandler);

// // /**
// //  * @openapi
// //  * /coupons/{id}:
// //  *   get:
// //  *     summary: Get one coupon by ID
// //  *     tags: [Coupons]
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
// //  *         description: Coupon found
// //  *       404:
// //  *         description: Coupon not found
// //  */
// // couponRouter.get("/:id", getCouponByIdHandler);

// // /**
// //  * @openapi
// //  * /coupons/validate:
// //  *   post:
// //  *     summary: Check a coupon code against a transaction amount and compute the discount. Include customerId to also enforce per_customer_limit - omit it during brand-new customer signup, since the customer doesn't exist yet at that point.
// //  *     tags: [Coupons]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     requestBody:
// //  *       required: true
// //  *       content:
// //  *         application/json:
// //  *           schema:
// //  *             type: object
// //  *             required: [code, amount]
// //  *             properties:
// //  *               code:
// //  *                 type: string
// //  *                 example: WEEKEND20
// //  *               amount:
// //  *                 type: number
// //  *                 example: 500
// //  *               applies_to:
// //  *                 type: string
// //  *                 enum: [recharge, package, deposit]
// //  *               customerId:
// //  *                 type: string
// //  *                 format: uuid
// //  *     responses:
// //  *       200:
// //  *         description: Coupon valid - returns the computed discount and final amount
// //  *       400:
// //  *         description: Coupon expired, not yet valid, inactive, usage limit reached, per-customer limit reached, or amount below minimum
// //  *       404:
// //  *         description: Coupon code not found
// //  */
// // couponRouter.post(
// //   "/validate",
// //   validateRequestBody(validateCouponSchema),
// //   validateCouponHandler,
// // );

// // /**
// //  * @openapi
// //  * /coupons/{id}/use:
// //  *   post:
// //  *     summary: Record that a coupon was actually used - call only after a sale genuinely completes, never on a bare validation check. Requires customerId to attribute the redemption for per_customer_limit tracking.
// //  *     tags: [Coupons]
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
// //  *             required: [customerId]
// //  *             properties:
// //  *               customerId:
// //  *                 type: string
// //  *                 format: uuid
// //  *               cardId:
// //  *                 type: string
// //  *                 format: uuid
// //  *                 nullable: true
// //  *     responses:
// //  *       200:
// //  *         description: Usage recorded
// //  */
// // couponRouter.post(
// //   "/:id/use",
// //   validateRequestBody(recordCouponUsageSchema),
// //   recordCouponUsageHandler,
// // );

// // /**
// //  * @openapi
// //  * /coupons:
// //  *   post:
// //  *     summary: Create a new coupon - tenant_super_admin only
// //  *     tags: [Coupons]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     requestBody:
// //  *       required: true
// //  *       content:
// //  *         application/json:
// //  *           schema:
// //  *             type: object
// //  *             required: [code, type, value]
// //  *             properties:
// //  *               code:
// //  *                 type: string
// //  *                 example: WEEKEND20
// //  *               type:
// //  *                 type: string
// //  *                 enum: [percent, flat]
// //  *               value:
// //  *                 type: number
// //  *                 example: 20
// //  *               min_amount:
// //  *                 type: number
// //  *               max_discount:
// //  *                 type: number
// //  *                 nullable: true
// //  *               applies_to:
// //  *                 type: string
// //  *                 enum: [all, recharge, package, deposit]
// //  *               valid_from:
// //  *                 type: string
// //  *                 format: date-time
// //  *                 nullable: true
// //  *               valid_to:
// //  *                 type: string
// //  *                 format: date-time
// //  *                 nullable: true
// //  *               usage_limit:
// //  *                 type: integer
// //  *               per_customer_limit:
// //  *                 type: integer
// //  *               description:
// //  *                 type: string
// //  *     responses:
// //  *       201:
// //  *         description: Coupon created
// //  *       409:
// //  *         description: Coupon code already exists
// //  */
// // couponRouter.post(
// //   "/",
// //   authorize("tenant_super_admin"),
// //   validateRequestBody(createCouponSchema),
// //   createCouponHandler,
// // );

// // /**
// //  * @openapi
// //  * /coupons/{id}:
// //  *   put:
// //  *     summary: Full edit of a coupon - tenant_super_admin only
// //  *     tags: [Coupons]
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
// //  *               code:
// //  *                 type: string
// //  *               type:
// //  *                 type: string
// //  *                 enum: [percent, flat]
// //  *               value:
// //  *                 type: number
// //  *               min_amount:
// //  *                 type: number
// //  *               max_discount:
// //  *                 type: number
// //  *                 nullable: true
// //  *               applies_to:
// //  *                 type: string
// //  *                 enum: [all, recharge, package, deposit]
// //  *               valid_from:
// //  *                 type: string
// //  *                 format: date-time
// //  *                 nullable: true
// //  *               valid_to:
// //  *                 type: string
// //  *                 format: date-time
// //  *                 nullable: true
// //  *               usage_limit:
// //  *                 type: integer
// //  *               per_customer_limit:
// //  *                 type: integer
// //  *               description:
// //  *                 type: string
// //  *               status:
// //  *                 type: string
// //  *                 enum: [active, inactive]
// //  *     responses:
// //  *       200:
// //  *         description: Coupon updated
// //  *       404:
// //  *         description: Coupon not found
// //  *       409:
// //  *         description: Coupon code already exists
// //  */
// // couponRouter.put(
// //   "/:id",
// //   authorize("tenant_super_admin"),
// //   validateRequestBody(updateCouponSchema),
// //   updateCouponHandler,
// // );

// // /**
// //  * @openapi
// //  * /coupons/{id}:
// //  *   patch:
// //  *     summary: Partial update - used to toggle active/inactive status, but any field below can be sent
// //  *     tags: [Coupons]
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
// //  *         description: Coupon updated
// //  *       404:
// //  *         description: Coupon not found
// //  */
// // couponRouter.patch(
// //   "/:id",
// //   authorize("tenant_super_admin"),
// //   validateRequestBody(updateCouponSchema),
// //   updateCouponHandler,
// // );

// // /**
// //  * @openapi
// //  * /coupons/{id}:
// //  *   delete:
// //  *     summary: Delete a coupon - tenant_super_admin only
// //  *     tags: [Coupons]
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
// //  *         description: Coupon deleted
// //  *       404:
// //  *         description: Coupon not found
// //  */
// // couponRouter.delete(
// //   "/:id",
// //   authorize("tenant_super_admin"),
// //   deleteCouponHandler,
// // );

// // export default couponRouter;

// import express from "express";
// import { requirePermission } from "../../middlewares/requirePermission.middleware";
// import {
//   createCouponHandler,
//   listCouponsHandler,
//   getCouponByIdHandler,
//   updateCouponHandler,
//   deleteCouponHandler,
//   validateCouponHandler,
//   recordCouponUsageHandler,
// } from "../../controllers/coupon.controller";
// import { validateRequestBody } from "../../validators";
// import {
//   createCouponSchema,
//   updateCouponSchema,
//   validateCouponSchema,
//   recordCouponUsageSchema,
// } from "../../dto/coupon.dto";
// import { authenticate } from "../../middlewares/authenticate.middleware";
// import { authorize } from "../../middlewares/authorize.middleware";
// import { requireFeature } from "../../middlewares/requireFeature.middleware";

// const couponRouter = express.Router();
// couponRouter.use(authenticate);
// // NEW - gated behind "coupons"
// couponRouter.use(requireFeature("coupons"));

// /**
//  * @openapi
//  * /coupons:
//  *   get:
//  *     summary: List every coupon for this tenant (tenant-wide, not branch-scoped)
//  *     tags: [Coupons]
//  *     security:
//  *       - bearerAuth: []
//  *     responses:
//  *       200:
//  *         description: Array of coupons
//  */
// couponRouter.get("/", listCouponsHandler);

// /**
//  * @openapi
//  * /coupons/{id}:
//  *   get:
//  *     summary: Get one coupon by ID
//  *     tags: [Coupons]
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
//  *         description: Coupon found
//  *       404:
//  *         description: Coupon not found
//  */
// couponRouter.get("/:id", getCouponByIdHandler);

// /**
//  * @openapi
//  * /coupons/validate:
//  *   post:
//  *     summary: Check a coupon code against a transaction amount and compute the discount. Include customerId to also enforce per_customer_limit - omit it during brand-new customer signup, since the customer doesn't exist yet at that point.
//  *     tags: [Coupons]
//  *     security:
//  *       - bearerAuth: []
//  *     requestBody:
//  *       required: true
//  *       content:
//  *         application/json:
//  *           schema:
//  *             type: object
//  *             required: [code, amount]
//  *             properties:
//  *               code:
//  *                 type: string
//  *                 example: WEEKEND20
//  *               amount:
//  *                 type: number
//  *                 example: 500
//  *               applies_to:
//  *                 type: string
//  *                 enum: [recharge, package, deposit]
//  *               customerId:
//  *                 type: string
//  *                 format: uuid
//  *     responses:
//  *       200:
//  *         description: Coupon valid - returns the computed discount and final amount
//  *       400:
//  *         description: Coupon expired, not yet valid, inactive, usage limit reached, per-customer limit reached, or amount below minimum
//  *       404:
//  *         description: Coupon code not found
//  */
// couponRouter.post(
//   "/validate",
//   validateRequestBody(validateCouponSchema),
//   validateCouponHandler,
// );

// /**
//  * @openapi
//  * /coupons/{id}/use:
//  *   post:
//  *     summary: Record that a coupon was actually used - call only after a sale genuinely completes, never on a bare validation check. Requires customerId to attribute the redemption for per_customer_limit tracking.
//  *     tags: [Coupons]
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
//  *             required: [customerId]
//  *             properties:
//  *               customerId:
//  *                 type: string
//  *                 format: uuid
//  *               cardId:
//  *                 type: string
//  *                 format: uuid
//  *                 nullable: true
//  *     responses:
//  *       200:
//  *         description: Usage recorded
//  */
// couponRouter.post(
//   "/:id/use",
//   validateRequestBody(recordCouponUsageSchema),
//   recordCouponUsageHandler,
// );

// /**
//  * @openapi
//  * /coupons:
//  *   post:
//  *     summary: Create a new coupon - tenant_super_admin or location_admin (store manager)
//  *     tags: [Coupons]
//  *     security:
//  *       - bearerAuth: []
//  *     requestBody:
//  *       required: true
//  *       content:
//  *         application/json:
//  *           schema:
//  *             type: object
//  *             required: [code, type, value]
//  *             properties:
//  *               code:
//  *                 type: string
//  *                 example: WEEKEND20
//  *               type:
//  *                 type: string
//  *                 enum: [percent, flat]
//  *               value:
//  *                 type: number
//  *                 example: 20
//  *               min_amount:
//  *                 type: number
//  *               max_discount:
//  *                 type: number
//  *                 nullable: true
//  *               applies_to:
//  *                 type: string
//  *                 enum: [all, recharge, package, deposit]
//  *               valid_from:
//  *                 type: string
//  *                 format: date-time
//  *                 nullable: true
//  *               valid_to:
//  *                 type: string
//  *                 format: date-time
//  *                 nullable: true
//  *               usage_limit:
//  *                 type: integer
//  *               per_customer_limit:
//  *                 type: integer
//  *               description:
//  *                 type: string
//  *     responses:
//  *       201:
//  *         description: Coupon created
//  *       409:
//  *         description: Coupon code already exists
//  */
// couponRouter.post(
//   "/",
//   // FIXED - was tenant_super_admin only. Store managers (location_admin)
//   // couldn't create, edit, pause/activate or delete coupons at all,
//   // even though the Coupons.jsx UI showed them those exact buttons -
//   // every click just failed with a 403. location_admin now gets the
//   // same coupon-management rights as tenant_super_admin, matching
//   // what Coupons.jsx's role-based UI now actually offers them. Note:
//   // coupons are tenant-wide, not branch-scoped (see listCoupons above),
//   // so a store manager managing a coupon here affects every branch in
//   // the tenant, not just their own - same as it always has for
//   // tenant_super_admin, now just also true for location_admin.
//   authorize("tenant_super_admin", "location_admin"),
//   requirePermission("coupons.create"),
//   validateRequestBody(createCouponSchema),
//   createCouponHandler,
// );

// /**
//  * @openapi
//  * /coupons/{id}:
//  *   put:
//  *     summary: Full edit of a coupon - tenant_super_admin or location_admin (store manager)
//  *     tags: [Coupons]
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
//  *               code:
//  *                 type: string
//  *               type:
//  *                 type: string
//  *                 enum: [percent, flat]
//  *               value:
//  *                 type: number
//  *               min_amount:
//  *                 type: number
//  *               max_discount:
//  *                 type: number
//  *                 nullable: true
//  *               applies_to:
//  *                 type: string
//  *                 enum: [all, recharge, package, deposit]
//  *               valid_from:
//  *                 type: string
//  *                 format: date-time
//  *                 nullable: true
//  *               valid_to:
//  *                 type: string
//  *                 format: date-time
//  *                 nullable: true
//  *               usage_limit:
//  *                 type: integer
//  *               per_customer_limit:
//  *                 type: integer
//  *               description:
//  *                 type: string
//  *               status:
//  *                 type: string
//  *                 enum: [active, inactive]
//  *     responses:
//  *       200:
//  *         description: Coupon updated
//  *       404:
//  *         description: Coupon not found
//  *       409:
//  *         description: Coupon code already exists
//  */
// couponRouter.put(
//   "/:id",
//   // FIXED - see the POST route above for why location_admin is now included.
//   authorize("tenant_super_admin", "location_admin"),
//   requirePermission("coupons.edit"),
//   validateRequestBody(updateCouponSchema),
//   updateCouponHandler,
// );

// /**
//  * @openapi
//  * /coupons/{id}:
//  *   patch:
//  *     summary: Partial update - used to toggle active/inactive status, but any field below can be sent. tenant_super_admin or location_admin (store manager).
//  *     tags: [Coupons]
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
//  *         description: Coupon updated
//  *       404:
//  *         description: Coupon not found
//  */
// couponRouter.patch(
//   "/:id",
//   // FIXED - this is the route Coupons.jsx's "Activate / Pause" toggle
//   // actually hits. See the POST route above for why location_admin is
//   // now included - this was the specific endpoint store managers were
//   // reporting as broken.
//   authorize("tenant_super_admin", "location_admin"),
//   requirePermission("coupons.edit"),
//   validateRequestBody(updateCouponSchema),
//   updateCouponHandler,
// );

// /**
//  * @openapi
//  * /coupons/{id}:
//  *   delete:
//  *     summary: Delete a coupon - tenant_super_admin or location_admin (store manager)
//  *     tags: [Coupons]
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
//  *         description: Coupon deleted
//  *       404:
//  *         description: Coupon not found
//  */
// couponRouter.delete(
//   "/:id",
//   // FIXED - see the POST route above for why location_admin is now included.
//   authorize("tenant_super_admin", "location_admin"),
//   requirePermission("coupons.edit"),
//   deleteCouponHandler,
// );

// export default couponRouter;

// // import express from "express";
// // import {
// //   createCouponHandler,
// //   listCouponsHandler,
// //   getCouponByIdHandler,
// //   updateCouponHandler,
// //   deleteCouponHandler,
// //   validateCouponHandler,
// //   recordCouponUsageHandler,
// // } from "../../controllers/coupon.controller";
// // import { validateRequestBody } from "../../validators";
// // import {
// //   createCouponSchema,
// //   updateCouponSchema,
// //   validateCouponSchema,
// //   recordCouponUsageSchema,
// // } from "../../dto/coupon.dto";
// // import { authenticate } from "../../middlewares/authenticate.middleware";
// // import { authorize } from "../../middlewares/authorize.middleware";
// // import { requireFeature } from "../../middlewares/requireFeature.middleware";

// // const couponRouter = express.Router();
// // couponRouter.use(authenticate);
// // // NEW - gated behind "coupons"
// // couponRouter.use(requireFeature("coupons"));

// // /**
// //  * @openapi
// //  * /coupons:
// //  *   get:
// //  *     summary: List every coupon for this tenant (tenant-wide, not branch-scoped)
// //  *     tags: [Coupons]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     responses:
// //  *       200:
// //  *         description: Array of coupons
// //  */
// // couponRouter.get("/", listCouponsHandler);

// // /**
// //  * @openapi
// //  * /coupons/{id}:
// //  *   get:
// //  *     summary: Get one coupon by ID
// //  *     tags: [Coupons]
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
// //  *         description: Coupon found
// //  *       404:
// //  *         description: Coupon not found
// //  */
// // couponRouter.get("/:id", getCouponByIdHandler);

// // /**
// //  * @openapi
// //  * /coupons/validate:
// //  *   post:
// //  *     summary: Check a coupon code against a transaction amount and compute the discount. Include customerId to also enforce per_customer_limit - omit it during brand-new customer signup, since the customer doesn't exist yet at that point.
// //  *     tags: [Coupons]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     requestBody:
// //  *       required: true
// //  *       content:
// //  *         application/json:
// //  *           schema:
// //  *             type: object
// //  *             required: [code, amount]
// //  *             properties:
// //  *               code:
// //  *                 type: string
// //  *                 example: WEEKEND20
// //  *               amount:
// //  *                 type: number
// //  *                 example: 500
// //  *               applies_to:
// //  *                 type: string
// //  *                 enum: [recharge, package, deposit]
// //  *               customerId:
// //  *                 type: string
// //  *                 format: uuid
// //  *     responses:
// //  *       200:
// //  *         description: Coupon valid - returns the computed discount and final amount
// //  *       400:
// //  *         description: Coupon expired, not yet valid, inactive, usage limit reached, per-customer limit reached, or amount below minimum
// //  *       404:
// //  *         description: Coupon code not found
// //  */
// // couponRouter.post(
// //   "/validate",
// //   validateRequestBody(validateCouponSchema),
// //   validateCouponHandler,
// // );

// // /**
// //  * @openapi
// //  * /coupons/{id}/use:
// //  *   post:
// //  *     summary: Record that a coupon was actually used - call only after a sale genuinely completes, never on a bare validation check. Requires customerId to attribute the redemption for per_customer_limit tracking.
// //  *     tags: [Coupons]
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
// //  *             required: [customerId]
// //  *             properties:
// //  *               customerId:
// //  *                 type: string
// //  *                 format: uuid
// //  *               cardId:
// //  *                 type: string
// //  *                 format: uuid
// //  *                 nullable: true
// //  *     responses:
// //  *       200:
// //  *         description: Usage recorded
// //  */
// // couponRouter.post(
// //   "/:id/use",
// //   validateRequestBody(recordCouponUsageSchema),
// //   recordCouponUsageHandler,
// // );

// // /**
// //  * @openapi
// //  * /coupons:
// //  *   post:
// //  *     summary: Create a new coupon - tenant_super_admin only
// //  *     tags: [Coupons]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     requestBody:
// //  *       required: true
// //  *       content:
// //  *         application/json:
// //  *           schema:
// //  *             type: object
// //  *             required: [code, type, value]
// //  *             properties:
// //  *               code:
// //  *                 type: string
// //  *                 example: WEEKEND20
// //  *               type:
// //  *                 type: string
// //  *                 enum: [percent, flat]
// //  *               value:
// //  *                 type: number
// //  *                 example: 20
// //  *               min_amount:
// //  *                 type: number
// //  *               max_discount:
// //  *                 type: number
// //  *                 nullable: true
// //  *               applies_to:
// //  *                 type: string
// //  *                 enum: [all, recharge, package, deposit]
// //  *               valid_from:
// //  *                 type: string
// //  *                 format: date-time
// //  *                 nullable: true
// //  *               valid_to:
// //  *                 type: string
// //  *                 format: date-time
// //  *                 nullable: true
// //  *               usage_limit:
// //  *                 type: integer
// //  *               per_customer_limit:
// //  *                 type: integer
// //  *               description:
// //  *                 type: string
// //  *     responses:
// //  *       201:
// //  *         description: Coupon created
// //  *       409:
// //  *         description: Coupon code already exists
// //  */
// // couponRouter.post(
// //   "/",
// //   authorize("tenant_super_admin"),
// //   validateRequestBody(createCouponSchema),
// //   createCouponHandler,
// // );

// // /**
// //  * @openapi
// //  * /coupons/{id}:
// //  *   put:
// //  *     summary: Full edit of a coupon - tenant_super_admin only
// //  *     tags: [Coupons]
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
// //  *               code:
// //  *                 type: string
// //  *               type:
// //  *                 type: string
// //  *                 enum: [percent, flat]
// //  *               value:
// //  *                 type: number
// //  *               min_amount:
// //  *                 type: number
// //  *               max_discount:
// //  *                 type: number
// //  *                 nullable: true
// //  *               applies_to:
// //  *                 type: string
// //  *                 enum: [all, recharge, package, deposit]
// //  *               valid_from:
// //  *                 type: string
// //  *                 format: date-time
// //  *                 nullable: true
// //  *               valid_to:
// //  *                 type: string
// //  *                 format: date-time
// //  *                 nullable: true
// //  *               usage_limit:
// //  *                 type: integer
// //  *               per_customer_limit:
// //  *                 type: integer
// //  *               description:
// //  *                 type: string
// //  *               status:
// //  *                 type: string
// //  *                 enum: [active, inactive]
// //  *     responses:
// //  *       200:
// //  *         description: Coupon updated
// //  *       404:
// //  *         description: Coupon not found
// //  *       409:
// //  *         description: Coupon code already exists
// //  */
// // couponRouter.put(
// //   "/:id",
// //   authorize("tenant_super_admin"),
// //   validateRequestBody(updateCouponSchema),
// //   updateCouponHandler,
// // );

// // /**
// //  * @openapi
// //  * /coupons/{id}:
// //  *   patch:
// //  *     summary: Partial update - used to toggle active/inactive status, but any field below can be sent
// //  *     tags: [Coupons]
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
// //  *         description: Coupon updated
// //  *       404:
// //  *         description: Coupon not found
// //  */
// // couponRouter.patch(
// //   "/:id",
// //   authorize("tenant_super_admin"),
// //   validateRequestBody(updateCouponSchema),
// //   updateCouponHandler,
// // );

// // /**
// //  * @openapi
// //  * /coupons/{id}:
// //  *   delete:
// //  *     summary: Delete a coupon - tenant_super_admin only
// //  *     tags: [Coupons]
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
// //  *         description: Coupon deleted
// //  *       404:
// //  *         description: Coupon not found
// //  */
// // couponRouter.delete(
// //   "/:id",
// //   authorize("tenant_super_admin"),
// //   deleteCouponHandler,
// // );

// // export default couponRouter;

// import express from "express";
// import {
//   createCouponHandler,
//   listCouponsHandler,
//   getCouponByIdHandler,
//   updateCouponHandler,
//   deleteCouponHandler,
//   validateCouponHandler,
//   recordCouponUsageHandler,
// } from "../../controllers/coupon.controller";
// import { validateRequestBody } from "../../validators";
// import {
//   createCouponSchema,
//   updateCouponSchema,
//   validateCouponSchema,
//   recordCouponUsageSchema,
// } from "../../dto/coupon.dto";
// import { authenticate } from "../../middlewares/authenticate.middleware";
// import { authorize } from "../../middlewares/authorize.middleware";
// import { requireFeature } from "../../middlewares/requireFeature.middleware";

// const couponRouter = express.Router();
// couponRouter.use(authenticate);
// // NEW - gated behind "coupons"
// couponRouter.use(requireFeature("coupons"));

// /**
//  * @openapi
//  * /coupons:
//  *   get:
//  *     summary: List every coupon for this tenant (tenant-wide, not branch-scoped)
//  *     tags: [Coupons]
//  *     security:
//  *       - bearerAuth: []
//  *     responses:
//  *       200:
//  *         description: Array of coupons
//  */
// couponRouter.get("/", listCouponsHandler);

// /**
//  * @openapi
//  * /coupons/{id}:
//  *   get:
//  *     summary: Get one coupon by ID
//  *     tags: [Coupons]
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
//  *         description: Coupon found
//  *       404:
//  *         description: Coupon not found
//  */
// couponRouter.get("/:id", getCouponByIdHandler);

// /**
//  * @openapi
//  * /coupons/validate:
//  *   post:
//  *     summary: Check a coupon code against a transaction amount and compute the discount. Include customerId to also enforce per_customer_limit - omit it during brand-new customer signup, since the customer doesn't exist yet at that point.
//  *     tags: [Coupons]
//  *     security:
//  *       - bearerAuth: []
//  *     requestBody:
//  *       required: true
//  *       content:
//  *         application/json:
//  *           schema:
//  *             type: object
//  *             required: [code, amount]
//  *             properties:
//  *               code:
//  *                 type: string
//  *                 example: WEEKEND20
//  *               amount:
//  *                 type: number
//  *                 example: 500
//  *               applies_to:
//  *                 type: string
//  *                 enum: [recharge, package, deposit]
//  *               customerId:
//  *                 type: string
//  *                 format: uuid
//  *     responses:
//  *       200:
//  *         description: Coupon valid - returns the computed discount and final amount
//  *       400:
//  *         description: Coupon expired, not yet valid, inactive, usage limit reached, per-customer limit reached, or amount below minimum
//  *       404:
//  *         description: Coupon code not found
//  */
// couponRouter.post(
//   "/validate",
//   validateRequestBody(validateCouponSchema),
//   validateCouponHandler,
// );

// /**
//  * @openapi
//  * /coupons/{id}/use:
//  *   post:
//  *     summary: Record that a coupon was actually used - call only after a sale genuinely completes, never on a bare validation check. Requires customerId to attribute the redemption for per_customer_limit tracking.
//  *     tags: [Coupons]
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
//  *             required: [customerId]
//  *             properties:
//  *               customerId:
//  *                 type: string
//  *                 format: uuid
//  *               cardId:
//  *                 type: string
//  *                 format: uuid
//  *                 nullable: true
//  *     responses:
//  *       200:
//  *         description: Usage recorded
//  */
// couponRouter.post(
//   "/:id/use",
//   validateRequestBody(recordCouponUsageSchema),
//   recordCouponUsageHandler,
// );

// /**
//  * @openapi
//  * /coupons:
//  *   post:
//  *     summary: Create a new coupon - tenant_super_admin or location_admin (store manager)
//  *     tags: [Coupons]
//  *     security:
//  *       - bearerAuth: []
//  *     requestBody:
//  *       required: true
//  *       content:
//  *         application/json:
//  *           schema:
//  *             type: object
//  *             required: [code, type, value]
//  *             properties:
//  *               code:
//  *                 type: string
//  *                 example: WEEKEND20
//  *               type:
//  *                 type: string
//  *                 enum: [percent, flat]
//  *               value:
//  *                 type: number
//  *                 example: 20
//  *               min_amount:
//  *                 type: number
//  *               max_discount:
//  *                 type: number
//  *                 nullable: true
//  *               applies_to:
//  *                 type: string
//  *                 enum: [all, recharge, package, deposit]
//  *               valid_from:
//  *                 type: string
//  *                 format: date-time
//  *                 nullable: true
//  *               valid_to:
//  *                 type: string
//  *                 format: date-time
//  *                 nullable: true
//  *               usage_limit:
//  *                 type: integer
//  *               per_customer_limit:
//  *                 type: integer
//  *               description:
//  *                 type: string
//  *     responses:
//  *       201:
//  *         description: Coupon created
//  *       409:
//  *         description: Coupon code already exists
//  */
// couponRouter.post(
//   "/",
//   // FIXED - was tenant_super_admin only. Store managers (location_admin)
//   // couldn't create, edit, pause/activate or delete coupons at all,
//   // even though the Coupons.jsx UI showed them those exact buttons -
//   // every click just failed with a 403. location_admin now gets the
//   // same coupon-management rights as tenant_super_admin, matching
//   // what Coupons.jsx's role-based UI now actually offers them. Note:
//   // coupons are tenant-wide, not branch-scoped (see listCoupons above),
//   // so a store manager managing a coupon here affects every branch in
//   // the tenant, not just their own - same as it always has for
//   // tenant_super_admin, now just also true for location_admin.
//   authorize("tenant_super_admin", "location_admin"),
//   validateRequestBody(createCouponSchema),
//   createCouponHandler,
// );

// /**
//  * @openapi
//  * /coupons/{id}:
//  *   put:
//  *     summary: Full edit of a coupon - tenant_super_admin or location_admin (store manager)
//  *     tags: [Coupons]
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
//  *               code:
//  *                 type: string
//  *               type:
//  *                 type: string
//  *                 enum: [percent, flat]
//  *               value:
//  *                 type: number
//  *               min_amount:
//  *                 type: number
//  *               max_discount:
//  *                 type: number
//  *                 nullable: true
//  *               applies_to:
//  *                 type: string
//  *                 enum: [all, recharge, package, deposit]
//  *               valid_from:
//  *                 type: string
//  *                 format: date-time
//  *                 nullable: true
//  *               valid_to:
//  *                 type: string
//  *                 format: date-time
//  *                 nullable: true
//  *               usage_limit:
//  *                 type: integer
//  *               per_customer_limit:
//  *                 type: integer
//  *               description:
//  *                 type: string
//  *               status:
//  *                 type: string
//  *                 enum: [active, inactive]
//  *     responses:
//  *       200:
//  *         description: Coupon updated
//  *       404:
//  *         description: Coupon not found
//  *       409:
//  *         description: Coupon code already exists
//  */
// couponRouter.put(
//   "/:id",
//   // FIXED - see the POST route above for why location_admin is now included.
//   authorize("tenant_super_admin", "location_admin"),
//   validateRequestBody(updateCouponSchema),
//   updateCouponHandler,
// );

// /**
//  * @openapi
//  * /coupons/{id}:
//  *   patch:
//  *     summary: Partial update - used to toggle active/inactive status, but any field below can be sent. tenant_super_admin or location_admin (store manager).
//  *     tags: [Coupons]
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
//  *         description: Coupon updated
//  *       404:
//  *         description: Coupon not found
//  */
// couponRouter.patch(
//   "/:id",
//   // FIXED - this is the route Coupons.jsx's "Activate / Pause" toggle
//   // actually hits. See the POST route above for why location_admin is
//   // now included - this was the specific endpoint store managers were
//   // reporting as broken.
//   authorize("tenant_super_admin", "location_admin"),
//   validateRequestBody(updateCouponSchema),
//   updateCouponHandler,
// );

// /**
//  * @openapi
//  * /coupons/{id}:
//  *   delete:
//  *     summary: Delete a coupon - tenant_super_admin or location_admin (store manager)
//  *     tags: [Coupons]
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
//  *         description: Coupon deleted
//  *       404:
//  *         description: Coupon not found
//  */
// couponRouter.delete(
//   "/:id",
//   // FIXED - see the POST route above for why location_admin is now included.
//   authorize("tenant_super_admin", "location_admin"),
//   deleteCouponHandler,
// );

// export default couponRouter;

// import express from "express";
// import {
//   createCouponHandler,
//   listCouponsHandler,
//   getCouponByIdHandler,
//   updateCouponHandler,
//   deleteCouponHandler,
//   validateCouponHandler,
//   recordCouponUsageHandler,
// } from "../../controllers/coupon.controller";
// import { validateRequestBody } from "../../validators";
// import {
//   createCouponSchema,
//   updateCouponSchema,
//   validateCouponSchema,
//   recordCouponUsageSchema,
// } from "../../dto/coupon.dto";
// import { authenticate } from "../../middlewares/authenticate.middleware";
// import { authorize } from "../../middlewares/authorize.middleware";
// import { requireFeature } from "../../middlewares/requireFeature.middleware";

// const couponRouter = express.Router();
// couponRouter.use(authenticate);
// // NEW - gated behind "coupons"
// couponRouter.use(requireFeature("coupons"));

// /**
//  * @openapi
//  * /coupons:
//  *   get:
//  *     summary: List every coupon for this tenant (tenant-wide, not branch-scoped)
//  *     tags: [Coupons]
//  *     security:
//  *       - bearerAuth: []
//  *     responses:
//  *       200:
//  *         description: Array of coupons
//  */
// couponRouter.get("/", listCouponsHandler);

// /**
//  * @openapi
//  * /coupons/{id}:
//  *   get:
//  *     summary: Get one coupon by ID
//  *     tags: [Coupons]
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
//  *         description: Coupon found
//  *       404:
//  *         description: Coupon not found
//  */
// couponRouter.get("/:id", getCouponByIdHandler);

// /**
//  * @openapi
//  * /coupons/validate:
//  *   post:
//  *     summary: Check a coupon code against a transaction amount and compute the discount. Include customerId to also enforce per_customer_limit - omit it during brand-new customer signup, since the customer doesn't exist yet at that point.
//  *     tags: [Coupons]
//  *     security:
//  *       - bearerAuth: []
//  *     requestBody:
//  *       required: true
//  *       content:
//  *         application/json:
//  *           schema:
//  *             type: object
//  *             required: [code, amount]
//  *             properties:
//  *               code:
//  *                 type: string
//  *                 example: WEEKEND20
//  *               amount:
//  *                 type: number
//  *                 example: 500
//  *               applies_to:
//  *                 type: string
//  *                 enum: [recharge, package, deposit]
//  *               customerId:
//  *                 type: string
//  *                 format: uuid
//  *     responses:
//  *       200:
//  *         description: Coupon valid - returns the computed discount and final amount
//  *       400:
//  *         description: Coupon expired, not yet valid, inactive, usage limit reached, per-customer limit reached, or amount below minimum
//  *       404:
//  *         description: Coupon code not found
//  */
// couponRouter.post(
//   "/validate",
//   validateRequestBody(validateCouponSchema),
//   validateCouponHandler,
// );

// /**
//  * @openapi
//  * /coupons/{id}/use:
//  *   post:
//  *     summary: Record that a coupon was actually used - call only after a sale genuinely completes, never on a bare validation check. Requires customerId to attribute the redemption for per_customer_limit tracking.
//  *     tags: [Coupons]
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
//  *             required: [customerId]
//  *             properties:
//  *               customerId:
//  *                 type: string
//  *                 format: uuid
//  *               cardId:
//  *                 type: string
//  *                 format: uuid
//  *                 nullable: true
//  *     responses:
//  *       200:
//  *         description: Usage recorded
//  */
// couponRouter.post(
//   "/:id/use",
//   validateRequestBody(recordCouponUsageSchema),
//   recordCouponUsageHandler,
// );

// /**
//  * @openapi
//  * /coupons:
//  *   post:
//  *     summary: Create a new coupon - tenant_super_admin only
//  *     tags: [Coupons]
//  *     security:
//  *       - bearerAuth: []
//  *     requestBody:
//  *       required: true
//  *       content:
//  *         application/json:
//  *           schema:
//  *             type: object
//  *             required: [code, type, value]
//  *             properties:
//  *               code:
//  *                 type: string
//  *                 example: WEEKEND20
//  *               type:
//  *                 type: string
//  *                 enum: [percent, flat]
//  *               value:
//  *                 type: number
//  *                 example: 20
//  *               min_amount:
//  *                 type: number
//  *               max_discount:
//  *                 type: number
//  *                 nullable: true
//  *               applies_to:
//  *                 type: string
//  *                 enum: [all, recharge, package, deposit]
//  *               valid_from:
//  *                 type: string
//  *                 format: date-time
//  *                 nullable: true
//  *               valid_to:
//  *                 type: string
//  *                 format: date-time
//  *                 nullable: true
//  *               usage_limit:
//  *                 type: integer
//  *               per_customer_limit:
//  *                 type: integer
//  *               description:
//  *                 type: string
//  *     responses:
//  *       201:
//  *         description: Coupon created
//  *       409:
//  *         description: Coupon code already exists
//  */
// couponRouter.post(
//   "/",
//   authorize("tenant_super_admin"),
//   validateRequestBody(createCouponSchema),
//   createCouponHandler,
// );

// /**
//  * @openapi
//  * /coupons/{id}:
//  *   put:
//  *     summary: Full edit of a coupon - tenant_super_admin only
//  *     tags: [Coupons]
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
//  *               code:
//  *                 type: string
//  *               type:
//  *                 type: string
//  *                 enum: [percent, flat]
//  *               value:
//  *                 type: number
//  *               min_amount:
//  *                 type: number
//  *               max_discount:
//  *                 type: number
//  *                 nullable: true
//  *               applies_to:
//  *                 type: string
//  *                 enum: [all, recharge, package, deposit]
//  *               valid_from:
//  *                 type: string
//  *                 format: date-time
//  *                 nullable: true
//  *               valid_to:
//  *                 type: string
//  *                 format: date-time
//  *                 nullable: true
//  *               usage_limit:
//  *                 type: integer
//  *               per_customer_limit:
//  *                 type: integer
//  *               description:
//  *                 type: string
//  *               status:
//  *                 type: string
//  *                 enum: [active, inactive]
//  *     responses:
//  *       200:
//  *         description: Coupon updated
//  *       404:
//  *         description: Coupon not found
//  *       409:
//  *         description: Coupon code already exists
//  */
// couponRouter.put(
//   "/:id",
//   authorize("tenant_super_admin"),
//   validateRequestBody(updateCouponSchema),
//   updateCouponHandler,
// );

// /**
//  * @openapi
//  * /coupons/{id}:
//  *   patch:
//  *     summary: Partial update - used to toggle active/inactive status, but any field below can be sent
//  *     tags: [Coupons]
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
//  *         description: Coupon updated
//  *       404:
//  *         description: Coupon not found
//  */
// couponRouter.patch(
//   "/:id",
//   authorize("tenant_super_admin"),
//   validateRequestBody(updateCouponSchema),
//   updateCouponHandler,
// );

// /**
//  * @openapi
//  * /coupons/{id}:
//  *   delete:
//  *     summary: Delete a coupon - tenant_super_admin only
//  *     tags: [Coupons]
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
//  *         description: Coupon deleted
//  *       404:
//  *         description: Coupon not found
//  */
// couponRouter.delete(
//   "/:id",
//   authorize("tenant_super_admin"),
//   deleteCouponHandler,
// );

// export default couponRouter;

import express from "express";
import { requirePermission } from "../../middlewares/requirePermission.middleware";
import {
  createCouponHandler,
  listCouponsHandler,
  getCouponByIdHandler,
  updateCouponHandler,
  deleteCouponHandler,
  validateCouponHandler,
  recordCouponUsageHandler,
} from "../../controllers/coupon.controller";
import { validateRequestBody } from "../../validators";
import {
  createCouponSchema,
  updateCouponSchema,
  validateCouponSchema,
  recordCouponUsageSchema,
} from "../../dto/coupon.dto";
import { authenticate } from "../../middlewares/authenticate.middleware";
import { authorize } from "../../middlewares/authorize.middleware";
import { requireFeature } from "../../middlewares/requireFeature.middleware";

const couponRouter = express.Router();
couponRouter.use(authenticate);
// NEW - gated behind "coupons"
couponRouter.use(requireFeature("coupons"));

/**
 * @openapi
 * /coupons:
 *   get:
 *     summary: List every coupon for this tenant (tenant-wide, not branch-scoped)
 *     tags: [Coupons]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Array of coupons
 */
couponRouter.get("/", listCouponsHandler);

/**
 * @openapi
 * /coupons/{id}:
 *   get:
 *     summary: Get one coupon by ID
 *     tags: [Coupons]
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
 *         description: Coupon found
 *       404:
 *         description: Coupon not found
 */
couponRouter.get("/:id", getCouponByIdHandler);

/**
 * @openapi
 * /coupons/validate:
 *   post:
 *     summary: Check a coupon code against a transaction amount and compute the discount. Include customerId to also enforce per_customer_limit - omit it during brand-new customer signup, since the customer doesn't exist yet at that point.
 *     tags: [Coupons]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [code, amount]
 *             properties:
 *               code:
 *                 type: string
 *                 example: WEEKEND20
 *               amount:
 *                 type: number
 *                 example: 500
 *               applies_to:
 *                 type: string
 *                 enum: [recharge, package, deposit]
 *               customerId:
 *                 type: string
 *                 format: uuid
 *     responses:
 *       200:
 *         description: Coupon valid - returns the computed discount and final amount
 *       400:
 *         description: Coupon expired, not yet valid, inactive, usage limit reached, per-customer limit reached, or amount below minimum
 *       404:
 *         description: Coupon code not found
 */
couponRouter.post(
  "/validate",
  validateRequestBody(validateCouponSchema),
  validateCouponHandler,
);

/**
 * @openapi
 * /coupons/{id}/use:
 *   post:
 *     summary: Record that a coupon was actually used - call only after a sale genuinely completes, never on a bare validation check. Requires customerId to attribute the redemption for per_customer_limit tracking.
 *     tags: [Coupons]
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
 *             required: [customerId]
 *             properties:
 *               customerId:
 *                 type: string
 *                 format: uuid
 *               cardId:
 *                 type: string
 *                 format: uuid
 *                 nullable: true
 *     responses:
 *       200:
 *         description: Usage recorded
 */
couponRouter.post(
  "/:id/use",
  validateRequestBody(recordCouponUsageSchema),
  recordCouponUsageHandler,
);

/**
 * @openapi
 * /coupons:
 *   post:
 *     summary: Create a new coupon - tenant_super_admin or location_admin (store manager)
 *     tags: [Coupons]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [code, type, value]
 *             properties:
 *               code:
 *                 type: string
 *                 example: WEEKEND20
 *               type:
 *                 type: string
 *                 enum: [percent, flat]
 *               value:
 *                 type: number
 *                 example: 20
 *               min_amount:
 *                 type: number
 *               max_discount:
 *                 type: number
 *                 nullable: true
 *               applies_to:
 *                 type: string
 *                 enum: [all, recharge, package, deposit]
 *               valid_from:
 *                 type: string
 *                 format: date-time
 *                 nullable: true
 *               valid_to:
 *                 type: string
 *                 format: date-time
 *                 nullable: true
 *               usage_limit:
 *                 type: integer
 *               per_customer_limit:
 *                 type: integer
 *               description:
 *                 type: string
 *     responses:
 *       201:
 *         description: Coupon created
 *       409:
 *         description: Coupon code already exists
 */
couponRouter.post(
  "/",
  // FIXED - was tenant_super_admin only. Store managers (location_admin)
  // couldn't create, edit, pause/activate or delete coupons at all,
  // even though the Coupons.jsx UI showed them those exact buttons -
  // every click just failed with a 403. location_admin now gets the
  // same coupon-management rights as tenant_super_admin, matching
  // what Coupons.jsx's role-based UI now actually offers them. Note:
  // coupons are tenant-wide, not branch-scoped (see listCoupons above),
  // so a store manager managing a coupon here affects every branch in
  // the tenant, not just their own - same as it always has for
  // tenant_super_admin, now just also true for location_admin.
  authorize("tenant_super_admin", "location_admin", "cashier"),
  requirePermission("coupons.create"),
  validateRequestBody(createCouponSchema),
  createCouponHandler,
);

/**
 * @openapi
 * /coupons/{id}:
 *   put:
 *     summary: Full edit of a coupon - tenant_super_admin or location_admin (store manager)
 *     tags: [Coupons]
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
 *               code:
 *                 type: string
 *               type:
 *                 type: string
 *                 enum: [percent, flat]
 *               value:
 *                 type: number
 *               min_amount:
 *                 type: number
 *               max_discount:
 *                 type: number
 *                 nullable: true
 *               applies_to:
 *                 type: string
 *                 enum: [all, recharge, package, deposit]
 *               valid_from:
 *                 type: string
 *                 format: date-time
 *                 nullable: true
 *               valid_to:
 *                 type: string
 *                 format: date-time
 *                 nullable: true
 *               usage_limit:
 *                 type: integer
 *               per_customer_limit:
 *                 type: integer
 *               description:
 *                 type: string
 *               status:
 *                 type: string
 *                 enum: [active, inactive]
 *     responses:
 *       200:
 *         description: Coupon updated
 *       404:
 *         description: Coupon not found
 *       409:
 *         description: Coupon code already exists
 */
couponRouter.put(
  "/:id",
  // FIXED - see the POST route above for why location_admin is now included.
  authorize("tenant_super_admin", "location_admin", "cashier"),
  requirePermission("coupons.edit"),
  validateRequestBody(updateCouponSchema),
  updateCouponHandler,
);

/**
 * @openapi
 * /coupons/{id}:
 *   patch:
 *     summary: Partial update - used to toggle active/inactive status, but any field below can be sent. tenant_super_admin or location_admin (store manager).
 *     tags: [Coupons]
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
 *         description: Coupon updated
 *       404:
 *         description: Coupon not found
 */
couponRouter.patch(
  "/:id",
  // FIXED - this is the route Coupons.jsx's "Activate / Pause" toggle
  // actually hits. See the POST route above for why location_admin is
  // now included - this was the specific endpoint store managers were
  // reporting as broken.
  authorize("tenant_super_admin", "location_admin", "cashier"),
  requirePermission("coupons.edit"),
  validateRequestBody(updateCouponSchema),
  updateCouponHandler,
);

/**
 * @openapi
 * /coupons/{id}:
 *   delete:
 *     summary: Delete a coupon - tenant_super_admin or location_admin (store manager)
 *     tags: [Coupons]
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
 *         description: Coupon deleted
 *       404:
 *         description: Coupon not found
 */
couponRouter.delete(
  "/:id",
  // FIXED - see the POST route above for why location_admin is now included.
  authorize("tenant_super_admin", "location_admin", "cashier"),
  requirePermission("coupons.edit"),
  deleteCouponHandler,
);

export default couponRouter;
