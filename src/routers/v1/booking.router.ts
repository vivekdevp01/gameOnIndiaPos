// // src/routers/v1/booking.router.ts
// import express from "express";
// import {
//   createBookingHandler,
//   listBookingsHandler,
//   getBookingHandler,
//   updateBookingHandler,
//   confirmBookingHandler,
//   completeBookingHandler,
//   cancelBookingHandler,
//   recordBookingPaymentHandler,
//   editBookingPaymentTenderHandler,
//   createRoomHandler,
//   updateRoomHandler,
//   listRoomsHandler,
// } from "../../controllers/booking.controller";
// import { validateRequestBody } from "../../validators";
// import {
//   createBookingSchema,
//   updateBookingSchema,
//   cancelBookingSchema,
//   recordBookingPaymentSchema,
//   editBookingPaymentTenderSchema,
//   createRoomSchema,
//   updateRoomSchema,
// } from "../../dto/booking.dto";
// import { authenticate } from "../../middlewares/authenticate.middleware";
// import { authorize } from "../../middlewares/authorize.middleware";

// const bookingRouter = express.Router();

// bookingRouter.use(authenticate);

// // Both roles manage bookings - the service restricts location_admin
// // to their own branch(es), same pattern as employees/cards throughout
// // this codebase.
// bookingRouter.post(
//   "/",
//   authorize("tenant_super_admin", "location_admin"),
//   validateRequestBody(createBookingSchema),
//   createBookingHandler,
// );

// bookingRouter.get(
//   "/",
//   authorize("tenant_super_admin", "location_admin"),
//   listBookingsHandler,
// );

// // Room routes before "/:id" so Express doesn't try to match "rooms"
// // as a booking id.
// bookingRouter.get(
//   "/rooms",
//   authorize("tenant_super_admin", "location_admin"),
//   listRoomsHandler,
// );

// bookingRouter.post(
//   "/rooms",
//   authorize("tenant_super_admin", "location_admin"),
//   validateRequestBody(createRoomSchema),
//   createRoomHandler,
// );

// bookingRouter.patch(
//   "/rooms/:id",
//   authorize("tenant_super_admin", "location_admin"),
//   validateRequestBody(updateRoomSchema),
//   updateRoomHandler,
// );

// bookingRouter.get(
//   "/:id",
//   authorize("tenant_super_admin", "location_admin"),
//   getBookingHandler,
// );

// bookingRouter.patch(
//   "/:id",
//   authorize("tenant_super_admin", "location_admin"),
//   validateRequestBody(updateBookingSchema),
//   updateBookingHandler,
// );

// bookingRouter.patch(
//   "/:id/confirm",
//   authorize("tenant_super_admin", "location_admin"),
//   confirmBookingHandler,
// );

// bookingRouter.patch(
//   "/:id/complete",
//   authorize("tenant_super_admin", "location_admin"),
//   completeBookingHandler,
// );

// bookingRouter.patch(
//   "/:id/cancel",
//   authorize("tenant_super_admin", "location_admin"),
//   validateRequestBody(cancelBookingSchema),
//   cancelBookingHandler,
// );

// bookingRouter.post(
//   "/:id/payments",
//   authorize("tenant_super_admin", "location_admin"),
//   validateRequestBody(recordBookingPaymentSchema),
//   recordBookingPaymentHandler,
// );

// bookingRouter.post(
//   "/:id/payments/:paymentId/edit-tender",
//   authorize("tenant_super_admin", "location_admin"),
//   validateRequestBody(editBookingPaymentTenderSchema),
//   editBookingPaymentTenderHandler,
// );

// export default bookingRouter;

// // src/routers/v1/booking.router.ts
// import express from "express";
// import {
//   createBookingHandler,
//   listBookingsHandler,
//   getBookingHandler,
//   updateBookingHandler,
//   confirmBookingHandler,
//   completeBookingHandler,
//   cancelBookingHandler,
//   recordBookingPaymentHandler,
//   createRoomHandler,
//   updateRoomHandler,
//   listRoomsHandler,
// } from "../../controllers/booking.controller";
// import { validateRequestBody } from "../../validators";
// import {
//   createBookingSchema,
//   updateBookingSchema,
//   cancelBookingSchema,
//   recordBookingPaymentSchema,
//   createRoomSchema,
//   updateRoomSchema,
// } from "../../dto/booking.dto";
// import { authenticate } from "../../middlewares/authenticate.middleware";
// import { authorize } from "../../middlewares/authorize.middleware";

// const bookingRouter = express.Router();

// bookingRouter.use(authenticate);

// // Both roles manage bookings - the service restricts location_admin
// // to their own branch(es), same pattern as employees/cards throughout
// // this codebase.
// bookingRouter.post(
//   "/",
//   authorize("tenant_super_admin", "location_admin"),
//   validateRequestBody(createBookingSchema),
//   createBookingHandler,
// );

// bookingRouter.get(
//   "/",
//   authorize("tenant_super_admin", "location_admin"),
//   listBookingsHandler,
// );

// // Room routes before "/:id" so Express doesn't try to match "rooms"
// // as a booking id.
// bookingRouter.get(
//   "/rooms",
//   authorize("tenant_super_admin", "location_admin"),
//   listRoomsHandler,
// );

// bookingRouter.post(
//   "/rooms",
//   authorize("tenant_super_admin", "location_admin"),
//   validateRequestBody(createRoomSchema),
//   createRoomHandler,
// );

// bookingRouter.patch(
//   "/rooms/:id",
//   authorize("tenant_super_admin", "location_admin"),
//   validateRequestBody(updateRoomSchema),
//   updateRoomHandler,
// );

// bookingRouter.get(
//   "/:id",
//   authorize("tenant_super_admin", "location_admin"),
//   getBookingHandler,
// );

// bookingRouter.patch(
//   "/:id",
//   authorize("tenant_super_admin", "location_admin"),
//   validateRequestBody(updateBookingSchema),
//   updateBookingHandler,
// );

// bookingRouter.patch(
//   "/:id/confirm",
//   authorize("tenant_super_admin", "location_admin"),
//   confirmBookingHandler,
// );

// bookingRouter.patch(
//   "/:id/complete",
//   authorize("tenant_super_admin", "location_admin"),
//   completeBookingHandler,
// );

// bookingRouter.patch(
//   "/:id/cancel",
//   authorize("tenant_super_admin", "location_admin"),
//   validateRequestBody(cancelBookingSchema),
//   cancelBookingHandler,
// );

// bookingRouter.post(
//   "/:id/payments",
//   authorize("tenant_super_admin", "location_admin"),
//   validateRequestBody(recordBookingPaymentSchema),
//   recordBookingPaymentHandler,
// );

// export default bookingRouter;

// src/routers/v1/booking.router.ts
import express from "express";
import {
  createBookingHandler,
  listBookingsHandler,
  getBookingHandler,
  updateBookingHandler,
  confirmBookingHandler,
  completeBookingHandler,
  cancelBookingHandler,
  recordBookingPaymentHandler,
  editBookingPaymentTenderHandler,
  createRoomHandler,
  updateRoomHandler,
  listRoomsHandler,
} from "../../controllers/booking.controller";
import { validateRequestBody } from "../../validators";
import {
  createBookingSchema,
  updateBookingSchema,
  cancelBookingSchema,
  recordBookingPaymentSchema,
  editBookingPaymentTenderSchema,
  createRoomSchema,
  updateRoomSchema,
} from "../../dto/booking.dto";
import { authenticate } from "../../middlewares/authenticate.middleware";
import { authorize } from "../../middlewares/authorize.middleware";
import { requireFeature } from "../../middlewares/requireFeature.middleware";

const bookingRouter = express.Router();

bookingRouter.use(authenticate);
// NEW - a tenant on a plan without "bookings" can't use party/booking
// requests at all. Internal tenants (isInternal: true) always pass,
// regardless of what plan they're nominally on.
bookingRouter.use(requireFeature("bookings"));

// Both roles manage bookings - the service restricts location_admin
// to their own branch(es), same pattern as employees/cards throughout
// this codebase.
bookingRouter.post(
  "/",
  authorize("tenant_super_admin", "location_admin"),
  validateRequestBody(createBookingSchema),
  createBookingHandler,
);

bookingRouter.get(
  "/",
  authorize("tenant_super_admin", "location_admin"),
  listBookingsHandler,
);

// Room routes before "/:id" so Express doesn't try to match "rooms"
// as a booking id.
bookingRouter.get(
  "/rooms",
  authorize("tenant_super_admin", "location_admin"),
  listRoomsHandler,
);

bookingRouter.post(
  "/rooms",
  authorize("tenant_super_admin", "location_admin"),
  validateRequestBody(createRoomSchema),
  createRoomHandler,
);

bookingRouter.patch(
  "/rooms/:id",
  authorize("tenant_super_admin", "location_admin"),
  validateRequestBody(updateRoomSchema),
  updateRoomHandler,
);

bookingRouter.get(
  "/:id",
  authorize("tenant_super_admin", "location_admin"),
  getBookingHandler,
);

bookingRouter.patch(
  "/:id",
  authorize("tenant_super_admin", "location_admin"),
  validateRequestBody(updateBookingSchema),
  updateBookingHandler,
);

bookingRouter.patch(
  "/:id/confirm",
  authorize("tenant_super_admin", "location_admin"),
  confirmBookingHandler,
);

bookingRouter.patch(
  "/:id/complete",
  authorize("tenant_super_admin", "location_admin"),
  completeBookingHandler,
);

bookingRouter.patch(
  "/:id/cancel",
  authorize("tenant_super_admin", "location_admin"),
  validateRequestBody(cancelBookingSchema),
  cancelBookingHandler,
);

bookingRouter.post(
  "/:id/payments",
  authorize("tenant_super_admin", "location_admin"),
  validateRequestBody(recordBookingPaymentSchema),
  recordBookingPaymentHandler,
);

bookingRouter.post(
  "/:id/payments/:paymentId/edit-tender",
  authorize("tenant_super_admin", "location_admin"),
  validateRequestBody(editBookingPaymentTenderSchema),
  editBookingPaymentTenderHandler,
);

export default bookingRouter;
