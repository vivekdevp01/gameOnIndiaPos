// // import express from "express";
// // import {
// //   createCustomerHandler,
// //   searchCustomersHandler,
// //   getCustomerByPhoneHandler,
// //   getCustomerByIdHandler,
// //   updateCustomerHandler,
// //   deleteCustomerHandler,
// //   listCustomersHandler,
// // } from "../../controllers/customer.controller";
// // import { validateRequestBody } from "../../validators";
// // import {
// //   createCustomerSchema,
// //   updateCustomerSchema,
// // } from "../../dto/customer.dto";
// // import { authenticate } from "../../middlewares/authenticate.middleware";
// // import { authorize } from "../../middlewares/authorize.middleware";

// // const customerRouter = express.Router();

// // customerRouter.use(authenticate);

// // /**
// //  * @openapi
// //  * /customers:
// //  *   post:
// //  *     summary: Register a new customer (without a card - see /cards/register-with-customer for the combined flow)
// //  *     tags: [Customers]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     requestBody:
// //  *       required: true
// //  *       content:
// //  *         application/json:
// //  *           schema:
// //  *             type: object
// //  *             required: [name, phone, locationId]
// //  *             properties:
// //  *               name:
// //  *                 type: string
// //  *                 minLength: 2
// //  *               phone:
// //  *                 type: string
// //  *                 example: "9876543210"
// //  *               email:
// //  *                 type: string
// //  *               dob:
// //  *                 type: string
// //  *                 format: date
// //  *               locationId:
// //  *                 type: string
// //  *                 format: uuid
// //  *     responses:
// //  *       201:
// //  *         description: Customer created
// //  *       403:
// //  *         description: You can only register customers at your own branch
// //  *       409:
// //  *         description: A customer with this phone number is already registered
// //  */
// // customerRouter.post(
// //   "/",
// //   validateRequestBody(createCustomerSchema),
// //   createCustomerHandler,
// // );

// // /**
// //  * @openapi
// //  * /customers:
// //  *   get:
// //  *     summary: List customers, paginated - branch-scoped for admins/cashiers, tenant-wide for super admin
// //  *     tags: [Customers]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     parameters:
// //  *       - in: query
// //  *         name: page
// //  *         schema:
// //  *           type: integer
// //  *           default: 1
// //  *       - in: query
// //  *         name: pageSize
// //  *         schema:
// //  *           type: integer
// //  *           default: 20
// //  *       - in: query
// //  *         name: locationId
// //  *         schema:
// //  *           type: string
// //  *           format: uuid
// //  *         description: Only honored for tenant_super_admin - narrows to one specific branch. Ignored for other roles (already branch-scoped).
// //  *       - in: query
// //  *         name: cardStatus
// //  *         schema:
// //  *           type: string
// //  *           enum: [active, blocked, expired, lost]
// //  *         description: Only show customers with at least one card in this status
// //  *     responses:
// //  *       200:
// //  *         description: Paginated customer list, each including their card(s)
// //  */
// // customerRouter.get("/", listCustomersHandler);

// // /**
// //  * @openapi
// //  * /customers/search:
// //  *   get:
// //  *     summary: Search customers by name or phone, branch-scoped for admins/cashiers (tenant-wide for super admin) - real RFID tap-lookups use cardService.lookupByRfid instead, which stays tenant-wide
// //  *     tags: [Customers]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     parameters:
// //  *       - in: query
// //  *         name: q
// //  *         required: true
// //  *         schema:
// //  *           type: string
// //  *         example: "98765"
// //  *       - in: query
// //  *         name: locationId
// //  *         schema:
// //  *           type: string
// //  *           format: uuid
// //  *         description: Only honored for tenant_super_admin
// //  *       - in: query
// //  *         name: cardStatus
// //  *         schema:
// //  *           type: string
// //  *           enum: [active, blocked, expired, lost]
// //  *     responses:
// //  *       200:
// //  *         description: Matching customers, each including their card(s)
// //  */
// // customerRouter.get("/search", searchCustomersHandler);

// // /**
// //  * @openapi
// //  * /customers/phone/{phone}:
// //  *   get:
// //  *     summary: Get a customer by their exact phone number
// //  *     tags: [Customers]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     parameters:
// //  *       - in: path
// //  *         name: phone
// //  *         required: true
// //  *         schema:
// //  *           type: string
// //  *     responses:
// //  *       200:
// //  *         description: Customer found
// //  *       404:
// //  *         description: Customer not found
// //  */
// // customerRouter.get("/phone/:phone", getCustomerByPhoneHandler);

// // /**
// //  * @openapi
// //  * /customers/{id}:
// //  *   get:
// //  *     summary: Get a customer by ID
// //  *     tags: [Customers]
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
// //  *         description: Customer found
// //  *       404:
// //  *         description: Customer not found
// //  */
// // customerRouter.get("/:id", getCustomerByIdHandler);

// // /**
// //  * @openapi
// //  * /customers/{id}:
// //  *   patch:
// //  *     summary: Update a customer's details (name, phone, email, dob - not their branch)
// //  *     tags: [Customers]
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
// //  *               phone:
// //  *                 type: string
// //  *               email:
// //  *                 type: string
// //  *               dob:
// //  *                 type: string
// //  *                 format: date
// //  *     responses:
// //  *       200:
// //  *         description: Customer updated
// //  *       404:
// //  *         description: Customer not found
// //  *       409:
// //  *         description: A customer with this phone number is already registered
// //  */
// // customerRouter.patch(
// //   "/:id",
// //   validateRequestBody(updateCustomerSchema),
// //   updateCustomerHandler,
// // );

// // /**
// //  * @openapi
// //  * /customers/{id}:
// //  *   delete:
// //  *     summary: Permanently remove a customer - tenant_super_admin or location_admin only
// //  *     tags: [Customers]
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
// //  *         description: Customer deleted
// //  *       403:
// //  *         description: Not authorized (cashiers cannot delete customers)
// //  *       404:
// //  *         description: Customer not found
// //  */
// // customerRouter.delete(
// //   "/:id",
// //   authorize("tenant_super_admin", "location_admin"),
// //   deleteCustomerHandler,
// // );

// // export default customerRouter;

// import express from "express";
// import {
//   createCustomerHandler,
//   searchCustomersHandler,
//   getCustomerByPhoneHandler,
//   getCustomersByPhoneHandler,
//   getCustomerByIdHandler,
//   updateCustomerHandler,
//   deleteCustomerHandler,
//   listCustomersHandler,
// } from "../../controllers/customer.controller";
// import { validateRequestBody } from "../../validators";
// import {
//   createCustomerSchema,
//   updateCustomerSchema,
// } from "../../dto/customer.dto";
// import { authenticate } from "../../middlewares/authenticate.middleware";
// import { authorize } from "../../middlewares/authorize.middleware";

// const customerRouter = express.Router();

// customerRouter.use(authenticate);

// /**
//  * @openapi
//  * /customers:
//  *   post:
//  *     summary: Register a new customer (without a card - see /cards/register-with-customer for the combined flow)
//  *     tags: [Customers]
//  *     security:
//  *       - bearerAuth: []
//  *     requestBody:
//  *       required: true
//  *       content:
//  *         application/json:
//  *           schema:
//  *             type: object
//  *             required: [name, phone, locationId]
//  *             properties:
//  *               name:
//  *                 type: string
//  *                 minLength: 2
//  *               phone:
//  *                 type: string
//  *                 example: "9876543210"
//  *               email:
//  *                 type: string
//  *               dob:
//  *                 type: string
//  *                 format: date
//  *               locationId:
//  *                 type: string
//  *                 format: uuid
//  *     responses:
//  *       201:
//  *         description: Customer created
//  *       403:
//  *         description: You can only register customers at your own branch
//  *       409:
//  *         description: A customer with this phone number is already registered
//  */
// customerRouter.post(
//   "/",
//   validateRequestBody(createCustomerSchema),
//   createCustomerHandler,
// );

// /**
//  * @openapi
//  * /customers:
//  *   get:
//  *     summary: List customers, paginated - branch-scoped for admins/cashiers, tenant-wide for super admin
//  *     tags: [Customers]
//  *     security:
//  *       - bearerAuth: []
//  *     parameters:
//  *       - in: query
//  *         name: page
//  *         schema:
//  *           type: integer
//  *           default: 1
//  *       - in: query
//  *         name: pageSize
//  *         schema:
//  *           type: integer
//  *           default: 20
//  *       - in: query
//  *         name: locationId
//  *         schema:
//  *           type: string
//  *           format: uuid
//  *         description: Only honored for tenant_super_admin - narrows to one specific branch. Ignored for other roles (already branch-scoped).
//  *       - in: query
//  *         name: cardStatus
//  *         schema:
//  *           type: string
//  *           enum: [active, blocked, expired, lost]
//  *         description: Only show customers with at least one card in this status
//  *     responses:
//  *       200:
//  *         description: Paginated customer list, each including their card(s)
//  */
// customerRouter.get("/", listCustomersHandler);

// /**
//  * @openapi
//  * /customers/search:
//  *   get:
//  *     summary: Search customers by name or phone, branch-scoped for admins/cashiers (tenant-wide for super admin) - real RFID tap-lookups use cardService.lookupByRfid instead, which stays tenant-wide
//  *     tags: [Customers]
//  *     security:
//  *       - bearerAuth: []
//  *     parameters:
//  *       - in: query
//  *         name: q
//  *         required: true
//  *         schema:
//  *           type: string
//  *         example: "98765"
//  *       - in: query
//  *         name: locationId
//  *         schema:
//  *           type: string
//  *           format: uuid
//  *         description: Only honored for tenant_super_admin
//  *       - in: query
//  *         name: cardStatus
//  *         schema:
//  *           type: string
//  *           enum: [active, blocked, expired, lost]
//  *     responses:
//  *       200:
//  *         description: Matching customers, each including their card(s)
//  */
// customerRouter.get("/search", searchCustomersHandler);

// /**
//  * @openapi
//  * /customers/phone/{phone}:
//  *   get:
//  *     summary: Get a customer by their exact phone number
//  *     tags: [Customers]
//  *     security:
//  *       - bearerAuth: []
//  *     parameters:
//  *       - in: path
//  *         name: phone
//  *         required: true
//  *         schema:
//  *           type: string
//  *     responses:
//  *       200:
//  *         description: Customer found
//  *       404:
//  *         description: Customer not found
//  */
// customerRouter.get("/phone/:phone", getCustomerByPhoneHandler);

// /**
//  * @openapi
//  * /customers/phone/{phone}/all:
//  *   get:
//  *     summary: List every customer profile registered under this phone number
//  *     description: >
//  *       Unlike GET /customers/phone/{phone} (which returns a single
//  *       match), this returns every profile sharing this number - the
//  *       case where a parent has registered several children on their
//  *       own phone. Returns an empty array, never a 404, when nothing
//  *       matches - "no profiles yet" is a valid state here.
//  *     tags: [Customers]
//  *     security:
//  *       - bearerAuth: []
//  *     parameters:
//  *       - in: path
//  *         name: phone
//  *         required: true
//  *         schema:
//  *           type: string
//  *     responses:
//  *       200:
//  *         description: Zero or more matching customer profiles, each with their card(s)
//  */
// customerRouter.get("/phone/:phone/all", getCustomersByPhoneHandler);

// /**
//  * @openapi
//  * /customers/{id}:
//  *   get:
//  *     summary: Get a customer by ID
//  *     tags: [Customers]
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
//  *         description: Customer found
//  *       404:
//  *         description: Customer not found
//  */
// customerRouter.get("/:id", getCustomerByIdHandler);

// /**
//  * @openapi
//  * /customers/{id}:
//  *   patch:
//  *     summary: Update a customer's details (name, phone, email, dob - not their branch)
//  *     tags: [Customers]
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
//  *               phone:
//  *                 type: string
//  *               email:
//  *                 type: string
//  *               dob:
//  *                 type: string
//  *                 format: date
//  *     responses:
//  *       200:
//  *         description: Customer updated
//  *       404:
//  *         description: Customer not found
//  *       409:
//  *         description: A customer with this phone number is already registered
//  */
// customerRouter.patch(
//   "/:id",
//   validateRequestBody(updateCustomerSchema),
//   updateCustomerHandler,
// );

// /**
//  * @openapi
//  * /customers/{id}:
//  *   delete:
//  *     summary: Permanently remove a customer - tenant_super_admin or location_admin only
//  *     tags: [Customers]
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
//  *         description: Customer deleted
//  *       403:
//  *         description: Not authorized (cashiers cannot delete customers)
//  *       404:
//  *         description: Customer not found
//  */
// customerRouter.delete(
//   "/:id",
//   authorize("tenant_super_admin", "location_admin"),
//   deleteCustomerHandler,
// );

// export default customerRouter;

import express from "express";
import {
  createCustomerHandler,
  searchCustomersHandler,
  getCustomerByPhoneHandler,
  getCustomersByPhoneHandler,
  getCustomerByIdHandler,
  updateCustomerHandler,
  deleteCustomerHandler,
  listCustomersHandler,
} from "../../controllers/customer.controller";
import { validateRequestBody } from "../../validators";
import {
  createCustomerSchema,
  updateCustomerSchema,
} from "../../dto/customer.dto";
import { authenticate } from "../../middlewares/authenticate.middleware";
import { authorize } from "../../middlewares/authorize.middleware";
import { requirePermission } from "../../middlewares/requirePermission.middleware";

const customerRouter = express.Router();

customerRouter.use(authenticate);

/**
 * @openapi
 * /customers:
 *   post:
 *     summary: Register a new customer (without a card - see /cards/register-with-customer for the combined flow)
 *     tags: [Customers]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, phone, locationId]
 *             properties:
 *               name:
 *                 type: string
 *                 minLength: 2
 *               phone:
 *                 type: string
 *                 example: "9876543210"
 *               email:
 *                 type: string
 *               dob:
 *                 type: string
 *                 format: date
 *               locationId:
 *                 type: string
 *                 format: uuid
 *     responses:
 *       201:
 *         description: Customer created
 *       403:
 *         description: You can only register customers at your own branch
 *       409:
 *         description: A customer with this phone number is already registered
 */
customerRouter.post(
  "/",
  requirePermission("customers.create"),
  validateRequestBody(createCustomerSchema),
  createCustomerHandler,
);

/**
 * @openapi
 * /customers:
 *   get:
 *     summary: List customers, paginated - branch-scoped for admins/cashiers, tenant-wide for super admin
 *     tags: [Customers]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *       - in: query
 *         name: pageSize
 *         schema:
 *           type: integer
 *           default: 20
 *       - in: query
 *         name: locationId
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Only honored for tenant_super_admin - narrows to one specific branch. Ignored for other roles (already branch-scoped).
 *       - in: query
 *         name: cardStatus
 *         schema:
 *           type: string
 *           enum: [active, blocked, expired, lost]
 *         description: Only show customers with at least one card in this status
 *     responses:
 *       200:
 *         description: Paginated customer list, each including their card(s)
 */
customerRouter.get("/", listCustomersHandler);

/**
 * @openapi
 * /customers/search:
 *   get:
 *     summary: Search customers by name or phone, branch-scoped for admins/cashiers (tenant-wide for super admin) - real RFID tap-lookups use cardService.lookupByRfid instead, which stays tenant-wide
 *     tags: [Customers]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: q
 *         required: true
 *         schema:
 *           type: string
 *         example: "98765"
 *       - in: query
 *         name: locationId
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Only honored for tenant_super_admin
 *       - in: query
 *         name: cardStatus
 *         schema:
 *           type: string
 *           enum: [active, blocked, expired, lost]
 *     responses:
 *       200:
 *         description: Matching customers, each including their card(s)
 */
customerRouter.get("/search", searchCustomersHandler);

/**
 * @openapi
 * /customers/phone/{phone}:
 *   get:
 *     summary: Get a customer by their exact phone number
 *     tags: [Customers]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: phone
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Customer found
 *       404:
 *         description: Customer not found
 */
customerRouter.get("/phone/:phone", getCustomerByPhoneHandler);

/**
 * @openapi
 * /customers/phone/{phone}/all:
 *   get:
 *     summary: List every customer profile registered under this phone number
 *     description: >
 *       Unlike GET /customers/phone/{phone} (which returns a single
 *       match), this returns every profile sharing this number - the
 *       case where a parent has registered several children on their
 *       own phone. Returns an empty array, never a 404, when nothing
 *       matches - "no profiles yet" is a valid state here.
 *     tags: [Customers]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: phone
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Zero or more matching customer profiles, each with their card(s)
 */
customerRouter.get("/phone/:phone/all", getCustomersByPhoneHandler);

/**
 * @openapi
 * /customers/{id}:
 *   get:
 *     summary: Get a customer by ID
 *     tags: [Customers]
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
 *         description: Customer found
 *       404:
 *         description: Customer not found
 */
customerRouter.get("/:id", getCustomerByIdHandler);

/**
 * @openapi
 * /customers/{id}:
 *   patch:
 *     summary: Update a customer's details (name, phone, email, dob - not their branch)
 *     tags: [Customers]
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
 *               phone:
 *                 type: string
 *               email:
 *                 type: string
 *               dob:
 *                 type: string
 *                 format: date
 *     responses:
 *       200:
 *         description: Customer updated
 *       404:
 *         description: Customer not found
 *       409:
 *         description: A customer with this phone number is already registered
 */
customerRouter.patch(
  "/:id",
  requirePermission("customers.edit"),
  validateRequestBody(updateCustomerSchema),
  updateCustomerHandler,
);

/**
 * @openapi
 * /customers/{id}:
 *   delete:
 *     summary: Permanently remove a customer - tenant_super_admin or location_admin only
 *     tags: [Customers]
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
 *         description: Customer deleted
 *       403:
 *         description: Not authorized (cashiers cannot delete customers)
 *       404:
 *         description: Customer not found
 */
customerRouter.delete(
  "/:id",
  authorize("tenant_super_admin", "location_admin"),
  requirePermission("customers.delete"),
  deleteCustomerHandler,
);

export default customerRouter;
