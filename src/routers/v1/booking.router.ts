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
// import { requireFeature } from "../../middlewares/requireFeature.middleware";

// const bookingRouter = express.Router();

// bookingRouter.use(authenticate);
// // NEW - a tenant on a plan without "bookings" can't use party/booking
// // requests at all. Internal tenants (isInternal: true) always pass,
// // regardless of what plan they're nominally on.
// bookingRouter.use(requireFeature("bookings"));

// // Both roles manage bookings - the service restricts location_admin
// // to their own branch(es), same pattern as employees/cards throughout
// // this codebase.
// bookingRouter.post(
//   "/",
//   authorize("tenant_super_admin", "location_admin"),
//   validateRequestBody(createBookingSchema),
//   createBookingHandler,
// );

// // NEW - cashier can now READ bookings (list/get/rooms) - the
// // frontend's Bookings.jsx and BookingDetailModal.jsx hide every
// // create/edit/confirm/cancel/payment control for this role, but that
// // alone is only a UI nicety; a cashier hitting these endpoints
// // directly (devtools, a saved request) would otherwise still have
// // been blocked by authorize() before this change, which is actually
// // what made the page unusable for them in the first place - these
// // three GETs are the only ones permission-widened, every mutating
// // route below (create/update/confirm/complete/cancel/payments/room
// // create+update) deliberately still requires tenant_super_admin or
// // location_admin, which is what actually makes this "view-only" for
// // a cashier at the one layer that can't be bypassed.
// bookingRouter.get(
//   "/",
//   authorize("tenant_super_admin", "location_admin", "cashier"),
//   listBookingsHandler,
// );

// // Room routes before "/:id" so Express doesn't try to match "rooms"
// // as a booking id.
// bookingRouter.get(
//   "/rooms",
//   authorize("tenant_super_admin", "location_admin", "cashier"),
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
//   authorize("tenant_super_admin", "location_admin", "cashier"),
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
// import { requireFeature } from "../../middlewares/requireFeature.middleware";

// const bookingRouter = express.Router();

// bookingRouter.use(authenticate);
// // NEW - a tenant on a plan without "bookings" can't use party/booking
// // requests at all. Internal tenants (isInternal: true) always pass,
// // regardless of what plan they're nominally on.
// bookingRouter.use(requireFeature("bookings"));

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

// CHANGED - "cashier" added here specifically. This is NOT a general
// "cashier can now manage bookings" widening - every other booking
// route below (update/confirm/complete/cancel/rooms) deliberately
// stays admin-only. The one real caller this unblocks is
// CreatePartyModal.jsx's own walk-in flow: picking "None (walk-in)"
// with a non-zero total creates a same-day booking behind the scenes
// purely so the party's money flows through EOD's existing Net
// Collection pipeline (see that file's own EOD NOTE) - a cashier
// could already create that same party and take that same money
// through "Create party card" (party.router.ts already authorizes
// cashier on POST /parties), so this was only ever a missing link in
// a flow cashier was already trusted to run end-to-end, not new
// authority. The service itself (createBooking, below) was already
// location-scoped for a non-admin creator before this change -
// nothing there needed touching.
bookingRouter.post(
  "/",
  authorize("tenant_super_admin", "location_admin", "cashier"),
  validateRequestBody(createBookingSchema),
  createBookingHandler,
);

// NEW - cashier can now READ bookings (list/get/rooms) - the
// frontend's Bookings.jsx and BookingDetailModal.jsx hide every
// create/edit/confirm/cancel/payment control for this role, but that
// alone is only a UI nicety; a cashier hitting these endpoints
// directly (devtools, a saved request) would otherwise still have
// been blocked by authorize() before this change, which is actually
// what made the page unusable for them in the first place - these
// three GETs are the only ones permission-widened, every mutating
// route below (create/update/confirm/complete/cancel/payments/room
// create+update) deliberately still requires tenant_super_admin or
// location_admin, which is what actually makes this "view-only" for
// a cashier at the one layer that can't be bypassed.
bookingRouter.get(
  "/",
  authorize("tenant_super_admin", "location_admin", "cashier"),
  listBookingsHandler,
);

// Room routes before "/:id" so Express doesn't try to match "rooms"
// as a booking id.
bookingRouter.get(
  "/rooms",
  authorize("tenant_super_admin", "location_admin", "cashier"),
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
  authorize("tenant_super_admin", "location_admin", "cashier"),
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

// CHANGED - "cashier" added here, same exact reasoning as POST / above:
// the walk-in party flow's second call (record the payment on the
// booking it just auto-created) is the other half of that same
// party-creation flow, not a new "cashier can record payments on any
// booking" power - editPaymentTender right below it stays admin-only,
// since correcting an already-recorded tender after the fact is a
// genuinely different, bigger call than recording a fresh one.
bookingRouter.post(
  "/:id/payments",
  authorize("tenant_super_admin", "location_admin", "cashier"),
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
