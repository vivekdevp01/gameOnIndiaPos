// // // // import express from "express";
// // // // import {
// // // //   createBookingHandler,
// // // //   listBookingsHandler,
// // // //   getBookingHandler,
// // // //   updateBookingHandler,
// // // //   confirmBookingHandler,
// // // //   completeBookingHandler,
// // // //   cancelBookingHandler,
// // // //   recordBookingPaymentHandler,
// // // //   updateBookingGuestsHandler,
// // // //   editBookingPaymentTenderHandler,
// // // //   createRoomHandler,
// // // //   updateRoomHandler,
// // // //   listRoomsHandler,
// // // // } from "../../controllers/booking.controller";
// // // // import { validateRequestBody } from "../../validators";
// // // // import {
// // // //   createBookingSchema,
// // // //   updateBookingSchema,
// // // //   cancelBookingSchema,
// // // //   recordBookingPaymentSchema,
// // // //   editBookingPaymentTenderSchema,
// // // //   createRoomSchema,
// // // //   updateRoomSchema,
// // // //   updateGuestsSchema,
// // // // } from "../../dto/booking.dto";
// // // // import { authenticate } from "../../middlewares/authenticate.middleware";
// // // // import { authorize } from "../../middlewares/authorize.middleware";
// // // // import { requireFeature } from "../../middlewares/requireFeature.middleware";

// // // // const bookingRouter = express.Router();

// // // // bookingRouter.use(authenticate);
// // // // // NEW - a tenant on a plan without "bookings" can't use party/booking
// // // // // requests at all. Internal tenants (isInternal: true) always pass,
// // // // // regardless of what plan they're nominally on.
// // // // bookingRouter.use(requireFeature("bookings"));

// // // // // Both roles manage bookings - the service restricts location_admin
// // // // // to their own branch(es), same pattern as employees/cards throughout
// // // // // this codebase.
// // // // bookingRouter.post(
// // // //   "/",
// // // //   authorize("tenant_super_admin", "location_admin"),
// // // //   validateRequestBody(createBookingSchema),
// // // //   createBookingHandler,
// // // // );

// // // // // NEW - cashier can now READ bookings (list/get/rooms) - the
// // // // // frontend's Bookings.jsx and BookingDetailModal.jsx hide every
// // // // // create/edit/confirm/cancel/payment control for this role, but that
// // // // // alone is only a UI nicety; a cashier hitting these endpoints
// // // // // directly (devtools, a saved request) would otherwise still have
// // // // // been blocked by authorize() before this change, which is actually
// // // // // what made the page unusable for them in the first place - these
// // // // // three GETs are the only ones permission-widened, every mutating
// // // // // route below (create/update/confirm/complete/cancel/payments/room
// // // // // create+update) deliberately still requires tenant_super_admin or
// // // // // location_admin, which is what actually makes this "view-only" for
// // // // // a cashier at the one layer that can't be bypassed.
// // // // bookingRouter.get(
// // // //   "/",
// // // //   authorize("tenant_super_admin", "location_admin", "cashier"),
// // // //   listBookingsHandler,
// // // // );

// // // // // Room routes before "/:id" so Express doesn't try to match "rooms"
// // // // // as a booking id.
// // // // bookingRouter.get(
// // // //   "/rooms",
// // // //   authorize("tenant_super_admin", "location_admin", "cashier"),
// // // //   listRoomsHandler,
// // // // );

// // // // bookingRouter.post(
// // // //   "/rooms",
// // // //   authorize("tenant_super_admin", "location_admin"),
// // // //   validateRequestBody(createRoomSchema),
// // // //   createRoomHandler,
// // // // );

// // // // bookingRouter.patch(
// // // //   "/rooms/:id",
// // // //   authorize("tenant_super_admin", "location_admin"),
// // // //   validateRequestBody(updateRoomSchema),
// // // //   updateRoomHandler,
// // // // );

// // // // bookingRouter.get(
// // // //   "/:id",
// // // //   authorize("tenant_super_admin", "location_admin", "cashier"),
// // // //   getBookingHandler,
// // // // );

// // // // bookingRouter.patch(
// // // //   "/:id",
// // // //   authorize("tenant_super_admin", "location_admin"),
// // // //   validateRequestBody(updateBookingSchema),
// // // //   updateBookingHandler,
// // // // );

// // // // bookingRouter.patch(
// // // //   "/:id/confirm",
// // // //   authorize("tenant_super_admin", "location_admin"),
// // // //   confirmBookingHandler,
// // // // );

// // // // bookingRouter.patch(
// // // //   "/:id/complete",
// // // //   authorize("tenant_super_admin", "location_admin"),
// // // //   completeBookingHandler,
// // // // );

// // // // bookingRouter.patch(
// // // //   "/:id/cancel",
// // // //   authorize("tenant_super_admin", "location_admin"),
// // // //   validateRequestBody(cancelBookingSchema),
// // // //   cancelBookingHandler,
// // // // );

// // // // // NEW - cashier can correct guest numbers (no price override possible here).
// // // // bookingRouter.patch(
// // // //   "/:id/guests",
// // // //   authorize("tenant_super_admin", "location_admin", "cashier"),
// // // //   validateRequestBody(updateGuestsSchema),
// // // //   updateBookingGuestsHandler,
// // // // );

// // // // // CHANGED - cashier can take an advance at the counter.
// // // // bookingRouter.post(
// // // //   "/:id/payments",
// // // //   authorize("tenant_super_admin", "location_admin", "cashier"),
// // // //   validateRequestBody(recordBookingPaymentSchema),
// // // //   recordBookingPaymentHandler,
// // // // );

// // // // bookingRouter.post(
// // // //   "/:id/payments/:paymentId/edit-tender",
// // // //   authorize("tenant_super_admin", "location_admin"),
// // // //   validateRequestBody(editBookingPaymentTenderSchema),
// // // //   editBookingPaymentTenderHandler,
// // // // );

// // // // export default bookingRouter;

// // // // import express from "express";
// // // // import {
// // // //   createBookingHandler,
// // // //   listBookingsHandler,
// // // //   getBookingHandler,
// // // //   updateBookingHandler,
// // // //   confirmBookingHandler,
// // // //   completeBookingHandler,
// // // //   cancelBookingHandler,
// // // //   recordBookingPaymentHandler,
// // // //   editBookingPaymentTenderHandler,
// // // //   createRoomHandler,
// // // //   updateRoomHandler,
// // // //   listRoomsHandler,
// // // // } from "../../controllers/booking.controller";
// // // // import { validateRequestBody } from "../../validators";
// // // // import {
// // // //   createBookingSchema,
// // // //   updateBookingSchema,
// // // //   cancelBookingSchema,
// // // //   recordBookingPaymentSchema,
// // // //   editBookingPaymentTenderSchema,
// // // //   createRoomSchema,
// // // //   updateRoomSchema,
// // // // } from "../../dto/booking.dto";
// // // // import { authenticate } from "../../middlewares/authenticate.middleware";
// // // // import { authorize } from "../../middlewares/authorize.middleware";
// // // // import { requireFeature } from "../../middlewares/requireFeature.middleware";

// // // // const bookingRouter = express.Router();

// // // // bookingRouter.use(authenticate);
// // // // // NEW - a tenant on a plan without "bookings" can't use party/booking
// // // // // requests at all. Internal tenants (isInternal: true) always pass,
// // // // // regardless of what plan they're nominally on.
// // // // bookingRouter.use(requireFeature("bookings"));

// // // // // Both roles manage bookings - the service restricts location_admin
// // // // // to their own branch(es), same pattern as employees/cards throughout
// // // // // this codebase.
// // // // bookingRouter.post(
// // // //   "/",
// // // //   authorize("tenant_super_admin", "location_admin"),
// // // //   validateRequestBody(createBookingSchema),
// // // //   createBookingHandler,
// // // // );

// // // // // NEW - cashier can now READ bookings (list/get/rooms) - the
// // // // // frontend's Bookings.jsx and BookingDetailModal.jsx hide every
// // // // // create/edit/confirm/cancel/payment control for this role, but that
// // // // // alone is only a UI nicety; a cashier hitting these endpoints
// // // // // directly (devtools, a saved request) would otherwise still have
// // // // // been blocked by authorize() before this change, which is actually
// // // // // what made the page unusable for them in the first place - these
// // // // // three GETs are the only ones permission-widened, every mutating
// // // // // route below (create/update/confirm/complete/cancel/payments/room
// // // // // create+update) deliberately still requires tenant_super_admin or
// // // // // location_admin, which is what actually makes this "view-only" for
// // // // // a cashier at the one layer that can't be bypassed.
// // // // bookingRouter.get(
// // // //   "/",
// // // //   authorize("tenant_super_admin", "location_admin", "cashier"),
// // // //   listBookingsHandler,
// // // // );

// // // // // Room routes before "/:id" so Express doesn't try to match "rooms"
// // // // // as a booking id.
// // // // bookingRouter.get(
// // // //   "/rooms",
// // // //   authorize("tenant_super_admin", "location_admin", "cashier"),
// // // //   listRoomsHandler,
// // // // );

// // // // bookingRouter.post(
// // // //   "/rooms",
// // // //   authorize("tenant_super_admin", "location_admin"),
// // // //   validateRequestBody(createRoomSchema),
// // // //   createRoomHandler,
// // // // );

// // // // bookingRouter.patch(
// // // //   "/rooms/:id",
// // // //   authorize("tenant_super_admin", "location_admin"),
// // // //   validateRequestBody(updateRoomSchema),
// // // //   updateRoomHandler,
// // // // );

// // // // bookingRouter.get(
// // // //   "/:id",
// // // //   authorize("tenant_super_admin", "location_admin", "cashier"),
// // // //   getBookingHandler,
// // // // );

// // // // bookingRouter.patch(
// // // //   "/:id",
// // // //   authorize("tenant_super_admin", "location_admin"),
// // // //   validateRequestBody(updateBookingSchema),
// // // //   updateBookingHandler,
// // // // );

// // // // bookingRouter.patch(
// // // //   "/:id/confirm",
// // // //   authorize("tenant_super_admin", "location_admin"),
// // // //   confirmBookingHandler,
// // // // );

// // // // bookingRouter.patch(
// // // //   "/:id/complete",
// // // //   authorize("tenant_super_admin", "location_admin"),
// // // //   completeBookingHandler,
// // // // );

// // // // bookingRouter.patch(
// // // //   "/:id/cancel",
// // // //   authorize("tenant_super_admin", "location_admin"),
// // // //   validateRequestBody(cancelBookingSchema),
// // // //   cancelBookingHandler,
// // // // );

// // // // bookingRouter.post(
// // // //   "/:id/payments",
// // // //   authorize("tenant_super_admin", "location_admin"),
// // // //   validateRequestBody(recordBookingPaymentSchema),
// // // //   recordBookingPaymentHandler,
// // // // );

// // // // bookingRouter.post(
// // // //   "/:id/payments/:paymentId/edit-tender",
// // // //   authorize("tenant_super_admin", "location_admin"),
// // // //   validateRequestBody(editBookingPaymentTenderSchema),
// // // //   editBookingPaymentTenderHandler,
// // // // );

// // // // export default bookingRouter;

// // // import express from "express";
// // // import { requirePermission } from "../../middlewares/requirePermission.middleware";
// // // import {
// // //   createBookingHandler,
// // //   listBookingsHandler,
// // //   getBookingHandler,
// // //   updateBookingHandler,
// // //   confirmBookingHandler,
// // //   completeBookingHandler,
// // //   cancelBookingHandler,
// // //   recordBookingPaymentHandler,
// // //   updateBookingGuestsHandler,
// // //   editBookingPaymentTenderHandler,
// // //   createRoomHandler,
// // //   updateRoomHandler,
// // //   listRoomsHandler,
// // // } from "../../controllers/booking.controller";
// // // import { validateRequestBody } from "../../validators";
// // // import {
// // //   createBookingSchema,
// // //   updateBookingSchema,
// // //   cancelBookingSchema,
// // //   recordBookingPaymentSchema,
// // //   editBookingPaymentTenderSchema,
// // //   createRoomSchema,
// // //   updateRoomSchema,
// // //   updateGuestsSchema,
// // // } from "../../dto/booking.dto";
// // // import { authenticate } from "../../middlewares/authenticate.middleware";
// // // import { authorize } from "../../middlewares/authorize.middleware";
// // // import { requireFeature } from "../../middlewares/requireFeature.middleware";

// // // const bookingRouter = express.Router();

// // // bookingRouter.use(authenticate);
// // // // NEW - a tenant on a plan without "bookings" can't use party/booking
// // // // requests at all. Internal tenants (isInternal: true) always pass,
// // // // regardless of what plan they're nominally on.
// // // bookingRouter.use(requireFeature("bookings"));

// // // // Both roles manage bookings - the service restricts location_admin
// // // // to their own branch(es), same pattern as employees/cards throughout
// // // // this codebase.
// // // bookingRouter.post(
// // //   "/",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   validateRequestBody(createBookingSchema),
// // //   createBookingHandler,
// // // );

// // // // NEW - cashier can now READ bookings (list/get/rooms) - the
// // // // frontend's Bookings.jsx and BookingDetailModal.jsx hide every
// // // // create/edit/confirm/cancel/payment control for this role, but that
// // // // alone is only a UI nicety; a cashier hitting these endpoints
// // // // directly (devtools, a saved request) would otherwise still have
// // // // been blocked by authorize() before this change, which is actually
// // // // what made the page unusable for them in the first place - these
// // // // three GETs are the only ones permission-widened, every mutating
// // // // route below (create/update/confirm/complete/cancel/payments/room
// // // // create+update) deliberately still requires tenant_super_admin or
// // // // location_admin, which is what actually makes this "view-only" for
// // // // a cashier at the one layer that can't be bypassed.
// // // bookingRouter.get(
// // //   "/",
// // //   authorize("tenant_super_admin", "location_admin", "cashier"),
// // //   listBookingsHandler,
// // // );

// // // // Room routes before "/:id" so Express doesn't try to match "rooms"
// // // // as a booking id.
// // // bookingRouter.get(
// // //   "/rooms",
// // //   authorize("tenant_super_admin", "location_admin", "cashier"),
// // //   listRoomsHandler,
// // // );

// // // bookingRouter.post(
// // //   "/rooms",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   validateRequestBody(createRoomSchema),
// // //   createRoomHandler,
// // // );

// // // bookingRouter.patch(
// // //   "/rooms/:id",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   validateRequestBody(updateRoomSchema),
// // //   updateRoomHandler,
// // // );

// // // bookingRouter.get(
// // //   "/:id",
// // //   authorize("tenant_super_admin", "location_admin", "cashier"),
// // //   getBookingHandler,
// // // );

// // // bookingRouter.patch(
// // //   "/:id",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   validateRequestBody(updateBookingSchema),
// // //   updateBookingHandler,
// // // );

// // // bookingRouter.patch(
// // //   "/:id/confirm",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   requirePermission("bookings.confirm"),
// // //   confirmBookingHandler,
// // // );

// // // bookingRouter.patch(
// // //   "/:id/complete",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   completeBookingHandler,
// // // );

// // // bookingRouter.patch(
// // //   "/:id/cancel",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   requirePermission("bookings.cancel"),
// // //   validateRequestBody(cancelBookingSchema),
// // //   cancelBookingHandler,
// // // );

// // // // NEW - cashier can correct guest numbers (no price override possible here).
// // // bookingRouter.patch(
// // //   "/:id/guests",
// // //   authorize("tenant_super_admin", "location_admin", "cashier"),
// // //   validateRequestBody(updateGuestsSchema),
// // //   updateBookingGuestsHandler,
// // // );

// // // // CHANGED - cashier can take an advance at the counter.
// // // bookingRouter.post(
// // //   "/:id/payments",
// // //   authorize("tenant_super_admin", "location_admin", "cashier"),
// // //   validateRequestBody(recordBookingPaymentSchema),
// // //   recordBookingPaymentHandler,
// // // );

// // // bookingRouter.post(
// // //   "/:id/payments/:paymentId/edit-tender",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   validateRequestBody(editBookingPaymentTenderSchema),
// // //   editBookingPaymentTenderHandler,
// // // );

// // // export default bookingRouter;

// // // import express from "express";
// // // import {
// // //   createBookingHandler,
// // //   listBookingsHandler,
// // //   getBookingHandler,
// // //   updateBookingHandler,
// // //   confirmBookingHandler,
// // //   completeBookingHandler,
// // //   cancelBookingHandler,
// // //   recordBookingPaymentHandler,
// // //   updateBookingGuestsHandler,
// // //   editBookingPaymentTenderHandler,
// // //   createRoomHandler,
// // //   updateRoomHandler,
// // //   listRoomsHandler,
// // // } from "../../controllers/booking.controller";
// // // import { validateRequestBody } from "../../validators";
// // // import {
// // //   createBookingSchema,
// // //   updateBookingSchema,
// // //   cancelBookingSchema,
// // //   recordBookingPaymentSchema,
// // //   editBookingPaymentTenderSchema,
// // //   createRoomSchema,
// // //   updateRoomSchema,
// // //   updateGuestsSchema,
// // // } from "../../dto/booking.dto";
// // // import { authenticate } from "../../middlewares/authenticate.middleware";
// // // import { authorize } from "../../middlewares/authorize.middleware";
// // // import { requireFeature } from "../../middlewares/requireFeature.middleware";

// // // const bookingRouter = express.Router();

// // // bookingRouter.use(authenticate);
// // // // NEW - a tenant on a plan without "bookings" can't use party/booking
// // // // requests at all. Internal tenants (isInternal: true) always pass,
// // // // regardless of what plan they're nominally on.
// // // bookingRouter.use(requireFeature("bookings"));

// // // // Both roles manage bookings - the service restricts location_admin
// // // // to their own branch(es), same pattern as employees/cards throughout
// // // // this codebase.
// // // bookingRouter.post(
// // //   "/",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   validateRequestBody(createBookingSchema),
// // //   createBookingHandler,
// // // );

// // // // NEW - cashier can now READ bookings (list/get/rooms) - the
// // // // frontend's Bookings.jsx and BookingDetailModal.jsx hide every
// // // // create/edit/confirm/cancel/payment control for this role, but that
// // // // alone is only a UI nicety; a cashier hitting these endpoints
// // // // directly (devtools, a saved request) would otherwise still have
// // // // been blocked by authorize() before this change, which is actually
// // // // what made the page unusable for them in the first place - these
// // // // three GETs are the only ones permission-widened, every mutating
// // // // route below (create/update/confirm/complete/cancel/payments/room
// // // // create+update) deliberately still requires tenant_super_admin or
// // // // location_admin, which is what actually makes this "view-only" for
// // // // a cashier at the one layer that can't be bypassed.
// // // bookingRouter.get(
// // //   "/",
// // //   authorize("tenant_super_admin", "location_admin", "cashier"),
// // //   listBookingsHandler,
// // // );

// // // // Room routes before "/:id" so Express doesn't try to match "rooms"
// // // // as a booking id.
// // // bookingRouter.get(
// // //   "/rooms",
// // //   authorize("tenant_super_admin", "location_admin", "cashier"),
// // //   listRoomsHandler,
// // // );

// // // bookingRouter.post(
// // //   "/rooms",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   validateRequestBody(createRoomSchema),
// // //   createRoomHandler,
// // // );

// // // bookingRouter.patch(
// // //   "/rooms/:id",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   validateRequestBody(updateRoomSchema),
// // //   updateRoomHandler,
// // // );

// // // bookingRouter.get(
// // //   "/:id",
// // //   authorize("tenant_super_admin", "location_admin", "cashier"),
// // //   getBookingHandler,
// // // );

// // // bookingRouter.patch(
// // //   "/:id",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   validateRequestBody(updateBookingSchema),
// // //   updateBookingHandler,
// // // );

// // // bookingRouter.patch(
// // //   "/:id/confirm",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   confirmBookingHandler,
// // // );

// // // bookingRouter.patch(
// // //   "/:id/complete",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   completeBookingHandler,
// // // );

// // // bookingRouter.patch(
// // //   "/:id/cancel",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   validateRequestBody(cancelBookingSchema),
// // //   cancelBookingHandler,
// // // );

// // // // NEW - cashier can correct guest numbers (no price override possible here).
// // // bookingRouter.patch(
// // //   "/:id/guests",
// // //   authorize("tenant_super_admin", "location_admin", "cashier"),
// // //   validateRequestBody(updateGuestsSchema),
// // //   updateBookingGuestsHandler,
// // // );

// // // // CHANGED - cashier can take an advance at the counter.
// // // bookingRouter.post(
// // //   "/:id/payments",
// // //   authorize("tenant_super_admin", "location_admin", "cashier"),
// // //   validateRequestBody(recordBookingPaymentSchema),
// // //   recordBookingPaymentHandler,
// // // );

// // // bookingRouter.post(
// // //   "/:id/payments/:paymentId/edit-tender",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   validateRequestBody(editBookingPaymentTenderSchema),
// // //   editBookingPaymentTenderHandler,
// // // );

// // // export default bookingRouter;

// // // import express from "express";
// // // import {
// // //   createBookingHandler,
// // //   listBookingsHandler,
// // //   getBookingHandler,
// // //   updateBookingHandler,
// // //   confirmBookingHandler,
// // //   completeBookingHandler,
// // //   cancelBookingHandler,
// // //   recordBookingPaymentHandler,
// // //   editBookingPaymentTenderHandler,
// // //   createRoomHandler,
// // //   updateRoomHandler,
// // //   listRoomsHandler,
// // // } from "../../controllers/booking.controller";
// // // import { validateRequestBody } from "../../validators";
// // // import {
// // //   createBookingSchema,
// // //   updateBookingSchema,
// // //   cancelBookingSchema,
// // //   recordBookingPaymentSchema,
// // //   editBookingPaymentTenderSchema,
// // //   createRoomSchema,
// // //   updateRoomSchema,
// // // } from "../../dto/booking.dto";
// // // import { authenticate } from "../../middlewares/authenticate.middleware";
// // // import { authorize } from "../../middlewares/authorize.middleware";
// // // import { requireFeature } from "../../middlewares/requireFeature.middleware";

// // // const bookingRouter = express.Router();

// // // bookingRouter.use(authenticate);
// // // // NEW - a tenant on a plan without "bookings" can't use party/booking
// // // // requests at all. Internal tenants (isInternal: true) always pass,
// // // // regardless of what plan they're nominally on.
// // // bookingRouter.use(requireFeature("bookings"));

// // // // Both roles manage bookings - the service restricts location_admin
// // // // to their own branch(es), same pattern as employees/cards throughout
// // // // this codebase.
// // // bookingRouter.post(
// // //   "/",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   validateRequestBody(createBookingSchema),
// // //   createBookingHandler,
// // // );

// // // // NEW - cashier can now READ bookings (list/get/rooms) - the
// // // // frontend's Bookings.jsx and BookingDetailModal.jsx hide every
// // // // create/edit/confirm/cancel/payment control for this role, but that
// // // // alone is only a UI nicety; a cashier hitting these endpoints
// // // // directly (devtools, a saved request) would otherwise still have
// // // // been blocked by authorize() before this change, which is actually
// // // // what made the page unusable for them in the first place - these
// // // // three GETs are the only ones permission-widened, every mutating
// // // // route below (create/update/confirm/complete/cancel/payments/room
// // // // create+update) deliberately still requires tenant_super_admin or
// // // // location_admin, which is what actually makes this "view-only" for
// // // // a cashier at the one layer that can't be bypassed.
// // // bookingRouter.get(
// // //   "/",
// // //   authorize("tenant_super_admin", "location_admin", "cashier"),
// // //   listBookingsHandler,
// // // );

// // // // Room routes before "/:id" so Express doesn't try to match "rooms"
// // // // as a booking id.
// // // bookingRouter.get(
// // //   "/rooms",
// // //   authorize("tenant_super_admin", "location_admin", "cashier"),
// // //   listRoomsHandler,
// // // );

// // // bookingRouter.post(
// // //   "/rooms",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   validateRequestBody(createRoomSchema),
// // //   createRoomHandler,
// // // );

// // // bookingRouter.patch(
// // //   "/rooms/:id",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   validateRequestBody(updateRoomSchema),
// // //   updateRoomHandler,
// // // );

// // // bookingRouter.get(
// // //   "/:id",
// // //   authorize("tenant_super_admin", "location_admin", "cashier"),
// // //   getBookingHandler,
// // // );

// // // bookingRouter.patch(
// // //   "/:id",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   validateRequestBody(updateBookingSchema),
// // //   updateBookingHandler,
// // // );

// // // bookingRouter.patch(
// // //   "/:id/confirm",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   confirmBookingHandler,
// // // );

// // // bookingRouter.patch(
// // //   "/:id/complete",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   completeBookingHandler,
// // // );

// // // bookingRouter.patch(
// // //   "/:id/cancel",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   validateRequestBody(cancelBookingSchema),
// // //   cancelBookingHandler,
// // // );

// // // bookingRouter.post(
// // //   "/:id/payments",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   validateRequestBody(recordBookingPaymentSchema),
// // //   recordBookingPaymentHandler,
// // // );

// // // bookingRouter.post(
// // //   "/:id/payments/:paymentId/edit-tender",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   validateRequestBody(editBookingPaymentTenderSchema),
// // //   editBookingPaymentTenderHandler,
// // // );

// // // export default bookingRouter;

// // import express from "express";
// // import { requirePermission } from "../../middlewares/requirePermission.middleware";
// // import {
// //   createBookingHandler,
// //   listBookingsHandler,
// //   getBookingHandler,
// //   updateBookingHandler,
// //   confirmBookingHandler,
// //   completeBookingHandler,
// //   cancelBookingHandler,
// //   recordBookingPaymentHandler,
// //   updateBookingGuestsHandler,
// //   editBookingPaymentTenderHandler,
// //   refundBookingPaymentHandler,
// //   createRoomHandler,
// //   updateRoomHandler,
// //   listRoomsHandler,
// // } from "../../controllers/booking.controller";
// // import { validateRequestBody } from "../../validators";
// // import {
// //   createBookingSchema,
// //   updateBookingSchema,
// //   cancelBookingSchema,
// //   recordBookingPaymentSchema,
// //   editBookingPaymentTenderSchema,
// //   refundBookingPaymentSchema,
// //   createRoomSchema,
// //   updateRoomSchema,
// //   updateGuestsSchema,
// // } from "../../dto/booking.dto";
// // import { authenticate } from "../../middlewares/authenticate.middleware";
// // import { authorize } from "../../middlewares/authorize.middleware";
// // import { requireFeature } from "../../middlewares/requireFeature.middleware";

// // const bookingRouter = express.Router();

// // bookingRouter.use(authenticate);
// // // NEW - a tenant on a plan without "bookings" can't use party/booking
// // // requests at all. Internal tenants (isInternal: true) always pass,
// // // regardless of what plan they're nominally on.
// // bookingRouter.use(requireFeature("bookings"));

// // // Both roles manage bookings - the service restricts location_admin
// // // to their own branch(es), same pattern as employees/cards throughout
// // // this codebase.
// // bookingRouter.post(
// //   "/",
// //   authorize("tenant_super_admin", "location_admin"),
// //   validateRequestBody(createBookingSchema),
// //   createBookingHandler,
// // );

// // // NEW - cashier can now READ bookings (list/get/rooms) - the
// // // frontend's Bookings.jsx and BookingDetailModal.jsx hide every
// // // create/edit/confirm/cancel/payment control for this role, but that
// // // alone is only a UI nicety; a cashier hitting these endpoints
// // // directly (devtools, a saved request) would otherwise still have
// // // been blocked by authorize() before this change, which is actually
// // // what made the page unusable for them in the first place - these
// // // three GETs are the only ones permission-widened, every mutating
// // // route below (create/update/confirm/complete/cancel/payments/room
// // // create+update) deliberately still requires tenant_super_admin or
// // // location_admin, which is what actually makes this "view-only" for
// // // a cashier at the one layer that can't be bypassed.
// // bookingRouter.get(
// //   "/",
// //   authorize("tenant_super_admin", "location_admin", "cashier"),
// //   listBookingsHandler,
// // );

// // // Room routes before "/:id" so Express doesn't try to match "rooms"
// // // as a booking id.
// // bookingRouter.get(
// //   "/rooms",
// //   authorize("tenant_super_admin", "location_admin", "cashier"),
// //   listRoomsHandler,
// // );

// // bookingRouter.post(
// //   "/rooms",
// //   authorize("tenant_super_admin", "location_admin"),
// //   validateRequestBody(createRoomSchema),
// //   createRoomHandler,
// // );

// // bookingRouter.patch(
// //   "/rooms/:id",
// //   authorize("tenant_super_admin", "location_admin"),
// //   validateRequestBody(updateRoomSchema),
// //   updateRoomHandler,
// // );

// // bookingRouter.get(
// //   "/:id",
// //   authorize("tenant_super_admin", "location_admin", "cashier"),
// //   getBookingHandler,
// // );

// // bookingRouter.patch(
// //   "/:id",
// //   authorize("tenant_super_admin", "location_admin"),
// //   validateRequestBody(updateBookingSchema),
// //   updateBookingHandler,
// // );

// // bookingRouter.patch(
// //   "/:id/confirm",
// //   authorize("tenant_super_admin", "location_admin"),
// //   requirePermission("bookings.confirm"),
// //   confirmBookingHandler,
// // );

// // bookingRouter.patch(
// //   "/:id/complete",
// //   authorize("tenant_super_admin", "location_admin"),
// //   completeBookingHandler,
// // );

// // bookingRouter.patch(
// //   "/:id/cancel",
// //   authorize("tenant_super_admin", "location_admin"),
// //   requirePermission("bookings.cancel"),
// //   validateRequestBody(cancelBookingSchema),
// //   cancelBookingHandler,
// // );

// // // NEW - cashier can correct guest numbers (no price override possible here).
// // bookingRouter.patch(
// //   "/:id/guests",
// //   authorize("tenant_super_admin", "location_admin", "cashier"),
// //   validateRequestBody(updateGuestsSchema),
// //   updateBookingGuestsHandler,
// // );

// // // CHANGED - cashier can take an advance at the counter.
// // bookingRouter.post(
// //   "/:id/payments",
// //   authorize("tenant_super_admin", "location_admin", "cashier"),
// //   validateRequestBody(recordBookingPaymentSchema),
// //   recordBookingPaymentHandler,
// // );

// // bookingRouter.post(
// //   "/:id/payments/:paymentId/edit-tender",
// //   authorize("tenant_super_admin", "location_admin"),
// //   validateRequestBody(editBookingPaymentTenderSchema),
// //   editBookingPaymentTenderHandler,
// // );

// // // NEW (Phase 1) - refund a payment (manager / owner only). Posts a negative
// // // row + cash drawer outflow; nothing is deleted.
// // bookingRouter.post(
// //   "/:id/payments/:paymentId/refund",
// //   authorize("tenant_super_admin", "location_admin"),
// //   validateRequestBody(refundBookingPaymentSchema),
// //   refundBookingPaymentHandler,
// // );

// // export default bookingRouter;

// // import express from "express";
// // import {
// //   createBookingHandler,
// //   listBookingsHandler,
// //   getBookingHandler,
// //   updateBookingHandler,
// //   confirmBookingHandler,
// //   completeBookingHandler,
// //   cancelBookingHandler,
// //   recordBookingPaymentHandler,
// //   updateBookingGuestsHandler,
// //   editBookingPaymentTenderHandler,
// //   createRoomHandler,
// //   updateRoomHandler,
// //   listRoomsHandler,
// // } from "../../controllers/booking.controller";
// // import { validateRequestBody } from "../../validators";
// // import {
// //   createBookingSchema,
// //   updateBookingSchema,
// //   cancelBookingSchema,
// //   recordBookingPaymentSchema,
// //   editBookingPaymentTenderSchema,
// //   createRoomSchema,
// //   updateRoomSchema,
// //   updateGuestsSchema,
// // } from "../../dto/booking.dto";
// // import { authenticate } from "../../middlewares/authenticate.middleware";
// // import { authorize } from "../../middlewares/authorize.middleware";
// // import { requireFeature } from "../../middlewares/requireFeature.middleware";

// // const bookingRouter = express.Router();

// // bookingRouter.use(authenticate);
// // // NEW - a tenant on a plan without "bookings" can't use party/booking
// // // requests at all. Internal tenants (isInternal: true) always pass,
// // // regardless of what plan they're nominally on.
// // bookingRouter.use(requireFeature("bookings"));

// // // Both roles manage bookings - the service restricts location_admin
// // // to their own branch(es), same pattern as employees/cards throughout
// // // this codebase.
// // bookingRouter.post(
// //   "/",
// //   authorize("tenant_super_admin", "location_admin"),
// //   validateRequestBody(createBookingSchema),
// //   createBookingHandler,
// // );

// // // NEW - cashier can now READ bookings (list/get/rooms) - the
// // // frontend's Bookings.jsx and BookingDetailModal.jsx hide every
// // // create/edit/confirm/cancel/payment control for this role, but that
// // // alone is only a UI nicety; a cashier hitting these endpoints
// // // directly (devtools, a saved request) would otherwise still have
// // // been blocked by authorize() before this change, which is actually
// // // what made the page unusable for them in the first place - these
// // // three GETs are the only ones permission-widened, every mutating
// // // route below (create/update/confirm/complete/cancel/payments/room
// // // create+update) deliberately still requires tenant_super_admin or
// // // location_admin, which is what actually makes this "view-only" for
// // // a cashier at the one layer that can't be bypassed.
// // bookingRouter.get(
// //   "/",
// //   authorize("tenant_super_admin", "location_admin", "cashier"),
// //   listBookingsHandler,
// // );

// // // Room routes before "/:id" so Express doesn't try to match "rooms"
// // // as a booking id.
// // bookingRouter.get(
// //   "/rooms",
// //   authorize("tenant_super_admin", "location_admin", "cashier"),
// //   listRoomsHandler,
// // );

// // bookingRouter.post(
// //   "/rooms",
// //   authorize("tenant_super_admin", "location_admin"),
// //   validateRequestBody(createRoomSchema),
// //   createRoomHandler,
// // );

// // bookingRouter.patch(
// //   "/rooms/:id",
// //   authorize("tenant_super_admin", "location_admin"),
// //   validateRequestBody(updateRoomSchema),
// //   updateRoomHandler,
// // );

// // bookingRouter.get(
// //   "/:id",
// //   authorize("tenant_super_admin", "location_admin", "cashier"),
// //   getBookingHandler,
// // );

// // bookingRouter.patch(
// //   "/:id",
// //   authorize("tenant_super_admin", "location_admin"),
// //   validateRequestBody(updateBookingSchema),
// //   updateBookingHandler,
// // );

// // bookingRouter.patch(
// //   "/:id/confirm",
// //   authorize("tenant_super_admin", "location_admin"),
// //   confirmBookingHandler,
// // );

// // bookingRouter.patch(
// //   "/:id/complete",
// //   authorize("tenant_super_admin", "location_admin"),
// //   completeBookingHandler,
// // );

// // bookingRouter.patch(
// //   "/:id/cancel",
// //   authorize("tenant_super_admin", "location_admin"),
// //   validateRequestBody(cancelBookingSchema),
// //   cancelBookingHandler,
// // );

// // // NEW - cashier can correct guest numbers (no price override possible here).
// // bookingRouter.patch(
// //   "/:id/guests",
// //   authorize("tenant_super_admin", "location_admin", "cashier"),
// //   validateRequestBody(updateGuestsSchema),
// //   updateBookingGuestsHandler,
// // );

// // // CHANGED - cashier can take an advance at the counter.
// // bookingRouter.post(
// //   "/:id/payments",
// //   authorize("tenant_super_admin", "location_admin", "cashier"),
// //   validateRequestBody(recordBookingPaymentSchema),
// //   recordBookingPaymentHandler,
// // );

// // bookingRouter.post(
// //   "/:id/payments/:paymentId/edit-tender",
// //   authorize("tenant_super_admin", "location_admin"),
// //   validateRequestBody(editBookingPaymentTenderSchema),
// //   editBookingPaymentTenderHandler,
// // );

// // export default bookingRouter;

// // import express from "express";
// // import {
// //   createBookingHandler,
// //   listBookingsHandler,
// //   getBookingHandler,
// //   updateBookingHandler,
// //   confirmBookingHandler,
// //   completeBookingHandler,
// //   cancelBookingHandler,
// //   recordBookingPaymentHandler,
// //   editBookingPaymentTenderHandler,
// //   createRoomHandler,
// //   updateRoomHandler,
// //   listRoomsHandler,
// // } from "../../controllers/booking.controller";
// // import { validateRequestBody } from "../../validators";
// // import {
// //   createBookingSchema,
// //   updateBookingSchema,
// //   cancelBookingSchema,
// //   recordBookingPaymentSchema,
// //   editBookingPaymentTenderSchema,
// //   createRoomSchema,
// //   updateRoomSchema,
// // } from "../../dto/booking.dto";
// // import { authenticate } from "../../middlewares/authenticate.middleware";
// // import { authorize } from "../../middlewares/authorize.middleware";
// // import { requireFeature } from "../../middlewares/requireFeature.middleware";

// // const bookingRouter = express.Router();

// // bookingRouter.use(authenticate);
// // // NEW - a tenant on a plan without "bookings" can't use party/booking
// // // requests at all. Internal tenants (isInternal: true) always pass,
// // // regardless of what plan they're nominally on.
// // bookingRouter.use(requireFeature("bookings"));

// // // Both roles manage bookings - the service restricts location_admin
// // // to their own branch(es), same pattern as employees/cards throughout
// // // this codebase.
// // bookingRouter.post(
// //   "/",
// //   authorize("tenant_super_admin", "location_admin"),
// //   validateRequestBody(createBookingSchema),
// //   createBookingHandler,
// // );

// // // NEW - cashier can now READ bookings (list/get/rooms) - the
// // // frontend's Bookings.jsx and BookingDetailModal.jsx hide every
// // // create/edit/confirm/cancel/payment control for this role, but that
// // // alone is only a UI nicety; a cashier hitting these endpoints
// // // directly (devtools, a saved request) would otherwise still have
// // // been blocked by authorize() before this change, which is actually
// // // what made the page unusable for them in the first place - these
// // // three GETs are the only ones permission-widened, every mutating
// // // route below (create/update/confirm/complete/cancel/payments/room
// // // create+update) deliberately still requires tenant_super_admin or
// // // location_admin, which is what actually makes this "view-only" for
// // // a cashier at the one layer that can't be bypassed.
// // bookingRouter.get(
// //   "/",
// //   authorize("tenant_super_admin", "location_admin", "cashier"),
// //   listBookingsHandler,
// // );

// // // Room routes before "/:id" so Express doesn't try to match "rooms"
// // // as a booking id.
// // bookingRouter.get(
// //   "/rooms",
// //   authorize("tenant_super_admin", "location_admin", "cashier"),
// //   listRoomsHandler,
// // );

// // bookingRouter.post(
// //   "/rooms",
// //   authorize("tenant_super_admin", "location_admin"),
// //   validateRequestBody(createRoomSchema),
// //   createRoomHandler,
// // );

// // bookingRouter.patch(
// //   "/rooms/:id",
// //   authorize("tenant_super_admin", "location_admin"),
// //   validateRequestBody(updateRoomSchema),
// //   updateRoomHandler,
// // );

// // bookingRouter.get(
// //   "/:id",
// //   authorize("tenant_super_admin", "location_admin", "cashier"),
// //   getBookingHandler,
// // );

// // bookingRouter.patch(
// //   "/:id",
// //   authorize("tenant_super_admin", "location_admin"),
// //   validateRequestBody(updateBookingSchema),
// //   updateBookingHandler,
// // );

// // bookingRouter.patch(
// //   "/:id/confirm",
// //   authorize("tenant_super_admin", "location_admin"),
// //   confirmBookingHandler,
// // );

// // bookingRouter.patch(
// //   "/:id/complete",
// //   authorize("tenant_super_admin", "location_admin"),
// //   completeBookingHandler,
// // );

// // bookingRouter.patch(
// //   "/:id/cancel",
// //   authorize("tenant_super_admin", "location_admin"),
// //   validateRequestBody(cancelBookingSchema),
// //   cancelBookingHandler,
// // );

// // bookingRouter.post(
// //   "/:id/payments",
// //   authorize("tenant_super_admin", "location_admin"),
// //   validateRequestBody(recordBookingPaymentSchema),
// //   recordBookingPaymentHandler,
// // );

// // bookingRouter.post(
// //   "/:id/payments/:paymentId/edit-tender",
// //   authorize("tenant_super_admin", "location_admin"),
// //   validateRequestBody(editBookingPaymentTenderSchema),
// //   editBookingPaymentTenderHandler,
// // );

// // export default bookingRouter;

// import express from "express";
// import { requirePermission } from "../../middlewares/requirePermission.middleware";
// import {
//   createBookingHandler,
//   listBookingsHandler,
//   getBookingHandler,
//   updateBookingHandler,
//   confirmBookingHandler,
//   completeBookingHandler,
//   cancelBookingHandler,
//   recordBookingPaymentHandler,
//   getBookingRelatedHandler,
//   recordGroupPaymentHandler,
//   updateBookingGuestsHandler,
//   editBookingPaymentTenderHandler,
//   refundBookingPaymentHandler,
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
//   recordGroupPaymentSchema,
//   editBookingPaymentTenderSchema,
//   refundBookingPaymentSchema,
//   createRoomSchema,
//   updateRoomSchema,
//   updateGuestsSchema,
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
//   "/:id/related",
//   authorize("tenant_super_admin", "location_admin", "cashier"),
//   getBookingRelatedHandler,
// );

// bookingRouter.post(
//   "/group-payment",
//   authorize("tenant_super_admin", "location_admin", "cashier"),
//   validateRequestBody(recordGroupPaymentSchema),
//   recordGroupPaymentHandler,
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
//   requirePermission("bookings.confirm"),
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
//   requirePermission("bookings.cancel"),
//   validateRequestBody(cancelBookingSchema),
//   cancelBookingHandler,
// );

// // NEW - cashier can correct guest numbers (no price override possible here).
// bookingRouter.patch(
//   "/:id/guests",
//   authorize("tenant_super_admin", "location_admin", "cashier"),
//   validateRequestBody(updateGuestsSchema),
//   updateBookingGuestsHandler,
// );

// // CHANGED - cashier can take an advance at the counter.
// bookingRouter.post(
//   "/:id/payments",
//   authorize("tenant_super_admin", "location_admin", "cashier"),
//   validateRequestBody(recordBookingPaymentSchema),
//   recordBookingPaymentHandler,
// );

// bookingRouter.post(
//   "/:id/payments/:paymentId/edit-tender",
//   authorize("tenant_super_admin", "location_admin"),
//   validateRequestBody(editBookingPaymentTenderSchema),
//   editBookingPaymentTenderHandler,
// );

// // NEW (Phase 1) - refund a payment (manager / owner only). Posts a negative
// // row + cash drawer outflow; nothing is deleted.
// bookingRouter.post(
//   "/:id/payments/:paymentId/refund",
//   authorize("tenant_super_admin", "location_admin"),
//   validateRequestBody(refundBookingPaymentSchema),
//   refundBookingPaymentHandler,
// );

// export default bookingRouter;

// // // import express from "express";
// // // import {
// // //   createBookingHandler,
// // //   listBookingsHandler,
// // //   getBookingHandler,
// // //   updateBookingHandler,
// // //   confirmBookingHandler,
// // //   completeBookingHandler,
// // //   cancelBookingHandler,
// // //   recordBookingPaymentHandler,
// // //   updateBookingGuestsHandler,
// // //   editBookingPaymentTenderHandler,
// // //   createRoomHandler,
// // //   updateRoomHandler,
// // //   listRoomsHandler,
// // // } from "../../controllers/booking.controller";
// // // import { validateRequestBody } from "../../validators";
// // // import {
// // //   createBookingSchema,
// // //   updateBookingSchema,
// // //   cancelBookingSchema,
// // //   recordBookingPaymentSchema,
// // //   editBookingPaymentTenderSchema,
// // //   createRoomSchema,
// // //   updateRoomSchema,
// // //   updateGuestsSchema,
// // // } from "../../dto/booking.dto";
// // // import { authenticate } from "../../middlewares/authenticate.middleware";
// // // import { authorize } from "../../middlewares/authorize.middleware";
// // // import { requireFeature } from "../../middlewares/requireFeature.middleware";

// // // const bookingRouter = express.Router();

// // // bookingRouter.use(authenticate);
// // // // NEW - a tenant on a plan without "bookings" can't use party/booking
// // // // requests at all. Internal tenants (isInternal: true) always pass,
// // // // regardless of what plan they're nominally on.
// // // bookingRouter.use(requireFeature("bookings"));

// // // // Both roles manage bookings - the service restricts location_admin
// // // // to their own branch(es), same pattern as employees/cards throughout
// // // // this codebase.
// // // bookingRouter.post(
// // //   "/",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   validateRequestBody(createBookingSchema),
// // //   createBookingHandler,
// // // );

// // // // NEW - cashier can now READ bookings (list/get/rooms) - the
// // // // frontend's Bookings.jsx and BookingDetailModal.jsx hide every
// // // // create/edit/confirm/cancel/payment control for this role, but that
// // // // alone is only a UI nicety; a cashier hitting these endpoints
// // // // directly (devtools, a saved request) would otherwise still have
// // // // been blocked by authorize() before this change, which is actually
// // // // what made the page unusable for them in the first place - these
// // // // three GETs are the only ones permission-widened, every mutating
// // // // route below (create/update/confirm/complete/cancel/payments/room
// // // // create+update) deliberately still requires tenant_super_admin or
// // // // location_admin, which is what actually makes this "view-only" for
// // // // a cashier at the one layer that can't be bypassed.
// // // bookingRouter.get(
// // //   "/",
// // //   authorize("tenant_super_admin", "location_admin", "cashier"),
// // //   listBookingsHandler,
// // // );

// // // // Room routes before "/:id" so Express doesn't try to match "rooms"
// // // // as a booking id.
// // // bookingRouter.get(
// // //   "/rooms",
// // //   authorize("tenant_super_admin", "location_admin", "cashier"),
// // //   listRoomsHandler,
// // // );

// // // bookingRouter.post(
// // //   "/rooms",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   validateRequestBody(createRoomSchema),
// // //   createRoomHandler,
// // // );

// // // bookingRouter.patch(
// // //   "/rooms/:id",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   validateRequestBody(updateRoomSchema),
// // //   updateRoomHandler,
// // // );

// // // bookingRouter.get(
// // //   "/:id",
// // //   authorize("tenant_super_admin", "location_admin", "cashier"),
// // //   getBookingHandler,
// // // );

// // // bookingRouter.patch(
// // //   "/:id",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   validateRequestBody(updateBookingSchema),
// // //   updateBookingHandler,
// // // );

// // // bookingRouter.patch(
// // //   "/:id/confirm",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   confirmBookingHandler,
// // // );

// // // bookingRouter.patch(
// // //   "/:id/complete",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   completeBookingHandler,
// // // );

// // // bookingRouter.patch(
// // //   "/:id/cancel",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   validateRequestBody(cancelBookingSchema),
// // //   cancelBookingHandler,
// // // );

// // // // NEW - cashier can correct guest numbers (no price override possible here).
// // // bookingRouter.patch(
// // //   "/:id/guests",
// // //   authorize("tenant_super_admin", "location_admin", "cashier"),
// // //   validateRequestBody(updateGuestsSchema),
// // //   updateBookingGuestsHandler,
// // // );

// // // // CHANGED - cashier can take an advance at the counter.
// // // bookingRouter.post(
// // //   "/:id/payments",
// // //   authorize("tenant_super_admin", "location_admin", "cashier"),
// // //   validateRequestBody(recordBookingPaymentSchema),
// // //   recordBookingPaymentHandler,
// // // );

// // // bookingRouter.post(
// // //   "/:id/payments/:paymentId/edit-tender",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   validateRequestBody(editBookingPaymentTenderSchema),
// // //   editBookingPaymentTenderHandler,
// // // );

// // // export default bookingRouter;

// // // import express from "express";
// // // import {
// // //   createBookingHandler,
// // //   listBookingsHandler,
// // //   getBookingHandler,
// // //   updateBookingHandler,
// // //   confirmBookingHandler,
// // //   completeBookingHandler,
// // //   cancelBookingHandler,
// // //   recordBookingPaymentHandler,
// // //   editBookingPaymentTenderHandler,
// // //   createRoomHandler,
// // //   updateRoomHandler,
// // //   listRoomsHandler,
// // // } from "../../controllers/booking.controller";
// // // import { validateRequestBody } from "../../validators";
// // // import {
// // //   createBookingSchema,
// // //   updateBookingSchema,
// // //   cancelBookingSchema,
// // //   recordBookingPaymentSchema,
// // //   editBookingPaymentTenderSchema,
// // //   createRoomSchema,
// // //   updateRoomSchema,
// // // } from "../../dto/booking.dto";
// // // import { authenticate } from "../../middlewares/authenticate.middleware";
// // // import { authorize } from "../../middlewares/authorize.middleware";
// // // import { requireFeature } from "../../middlewares/requireFeature.middleware";

// // // const bookingRouter = express.Router();

// // // bookingRouter.use(authenticate);
// // // // NEW - a tenant on a plan without "bookings" can't use party/booking
// // // // requests at all. Internal tenants (isInternal: true) always pass,
// // // // regardless of what plan they're nominally on.
// // // bookingRouter.use(requireFeature("bookings"));

// // // // Both roles manage bookings - the service restricts location_admin
// // // // to their own branch(es), same pattern as employees/cards throughout
// // // // this codebase.
// // // bookingRouter.post(
// // //   "/",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   validateRequestBody(createBookingSchema),
// // //   createBookingHandler,
// // // );

// // // // NEW - cashier can now READ bookings (list/get/rooms) - the
// // // // frontend's Bookings.jsx and BookingDetailModal.jsx hide every
// // // // create/edit/confirm/cancel/payment control for this role, but that
// // // // alone is only a UI nicety; a cashier hitting these endpoints
// // // // directly (devtools, a saved request) would otherwise still have
// // // // been blocked by authorize() before this change, which is actually
// // // // what made the page unusable for them in the first place - these
// // // // three GETs are the only ones permission-widened, every mutating
// // // // route below (create/update/confirm/complete/cancel/payments/room
// // // // create+update) deliberately still requires tenant_super_admin or
// // // // location_admin, which is what actually makes this "view-only" for
// // // // a cashier at the one layer that can't be bypassed.
// // // bookingRouter.get(
// // //   "/",
// // //   authorize("tenant_super_admin", "location_admin", "cashier"),
// // //   listBookingsHandler,
// // // );

// // // // Room routes before "/:id" so Express doesn't try to match "rooms"
// // // // as a booking id.
// // // bookingRouter.get(
// // //   "/rooms",
// // //   authorize("tenant_super_admin", "location_admin", "cashier"),
// // //   listRoomsHandler,
// // // );

// // // bookingRouter.post(
// // //   "/rooms",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   validateRequestBody(createRoomSchema),
// // //   createRoomHandler,
// // // );

// // // bookingRouter.patch(
// // //   "/rooms/:id",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   validateRequestBody(updateRoomSchema),
// // //   updateRoomHandler,
// // // );

// // // bookingRouter.get(
// // //   "/:id",
// // //   authorize("tenant_super_admin", "location_admin", "cashier"),
// // //   getBookingHandler,
// // // );

// // // bookingRouter.patch(
// // //   "/:id",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   validateRequestBody(updateBookingSchema),
// // //   updateBookingHandler,
// // // );

// // // bookingRouter.patch(
// // //   "/:id/confirm",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   confirmBookingHandler,
// // // );

// // // bookingRouter.patch(
// // //   "/:id/complete",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   completeBookingHandler,
// // // );

// // // bookingRouter.patch(
// // //   "/:id/cancel",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   validateRequestBody(cancelBookingSchema),
// // //   cancelBookingHandler,
// // // );

// // // bookingRouter.post(
// // //   "/:id/payments",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   validateRequestBody(recordBookingPaymentSchema),
// // //   recordBookingPaymentHandler,
// // // );

// // // bookingRouter.post(
// // //   "/:id/payments/:paymentId/edit-tender",
// // //   authorize("tenant_super_admin", "location_admin"),
// // //   validateRequestBody(editBookingPaymentTenderSchema),
// // //   editBookingPaymentTenderHandler,
// // // );

// // // export default bookingRouter;

// // import express from "express";
// // import { requirePermission } from "../../middlewares/requirePermission.middleware";
// // import {
// //   createBookingHandler,
// //   listBookingsHandler,
// //   getBookingHandler,
// //   updateBookingHandler,
// //   confirmBookingHandler,
// //   completeBookingHandler,
// //   cancelBookingHandler,
// //   recordBookingPaymentHandler,
// //   updateBookingGuestsHandler,
// //   editBookingPaymentTenderHandler,
// //   createRoomHandler,
// //   updateRoomHandler,
// //   listRoomsHandler,
// // } from "../../controllers/booking.controller";
// // import { validateRequestBody } from "../../validators";
// // import {
// //   createBookingSchema,
// //   updateBookingSchema,
// //   cancelBookingSchema,
// //   recordBookingPaymentSchema,
// //   editBookingPaymentTenderSchema,
// //   createRoomSchema,
// //   updateRoomSchema,
// //   updateGuestsSchema,
// // } from "../../dto/booking.dto";
// // import { authenticate } from "../../middlewares/authenticate.middleware";
// // import { authorize } from "../../middlewares/authorize.middleware";
// // import { requireFeature } from "../../middlewares/requireFeature.middleware";

// // const bookingRouter = express.Router();

// // bookingRouter.use(authenticate);
// // // NEW - a tenant on a plan without "bookings" can't use party/booking
// // // requests at all. Internal tenants (isInternal: true) always pass,
// // // regardless of what plan they're nominally on.
// // bookingRouter.use(requireFeature("bookings"));

// // // Both roles manage bookings - the service restricts location_admin
// // // to their own branch(es), same pattern as employees/cards throughout
// // // this codebase.
// // bookingRouter.post(
// //   "/",
// //   authorize("tenant_super_admin", "location_admin"),
// //   validateRequestBody(createBookingSchema),
// //   createBookingHandler,
// // );

// // // NEW - cashier can now READ bookings (list/get/rooms) - the
// // // frontend's Bookings.jsx and BookingDetailModal.jsx hide every
// // // create/edit/confirm/cancel/payment control for this role, but that
// // // alone is only a UI nicety; a cashier hitting these endpoints
// // // directly (devtools, a saved request) would otherwise still have
// // // been blocked by authorize() before this change, which is actually
// // // what made the page unusable for them in the first place - these
// // // three GETs are the only ones permission-widened, every mutating
// // // route below (create/update/confirm/complete/cancel/payments/room
// // // create+update) deliberately still requires tenant_super_admin or
// // // location_admin, which is what actually makes this "view-only" for
// // // a cashier at the one layer that can't be bypassed.
// // bookingRouter.get(
// //   "/",
// //   authorize("tenant_super_admin", "location_admin", "cashier"),
// //   listBookingsHandler,
// // );

// // // Room routes before "/:id" so Express doesn't try to match "rooms"
// // // as a booking id.
// // bookingRouter.get(
// //   "/rooms",
// //   authorize("tenant_super_admin", "location_admin", "cashier"),
// //   listRoomsHandler,
// // );

// // bookingRouter.post(
// //   "/rooms",
// //   authorize("tenant_super_admin", "location_admin"),
// //   validateRequestBody(createRoomSchema),
// //   createRoomHandler,
// // );

// // bookingRouter.patch(
// //   "/rooms/:id",
// //   authorize("tenant_super_admin", "location_admin"),
// //   validateRequestBody(updateRoomSchema),
// //   updateRoomHandler,
// // );

// // bookingRouter.get(
// //   "/:id",
// //   authorize("tenant_super_admin", "location_admin", "cashier"),
// //   getBookingHandler,
// // );

// // bookingRouter.patch(
// //   "/:id",
// //   authorize("tenant_super_admin", "location_admin"),
// //   validateRequestBody(updateBookingSchema),
// //   updateBookingHandler,
// // );

// // bookingRouter.patch(
// //   "/:id/confirm",
// //   authorize("tenant_super_admin", "location_admin"),
// //   requirePermission("bookings.confirm"),
// //   confirmBookingHandler,
// // );

// // bookingRouter.patch(
// //   "/:id/complete",
// //   authorize("tenant_super_admin", "location_admin"),
// //   completeBookingHandler,
// // );

// // bookingRouter.patch(
// //   "/:id/cancel",
// //   authorize("tenant_super_admin", "location_admin"),
// //   requirePermission("bookings.cancel"),
// //   validateRequestBody(cancelBookingSchema),
// //   cancelBookingHandler,
// // );

// // // NEW - cashier can correct guest numbers (no price override possible here).
// // bookingRouter.patch(
// //   "/:id/guests",
// //   authorize("tenant_super_admin", "location_admin", "cashier"),
// //   validateRequestBody(updateGuestsSchema),
// //   updateBookingGuestsHandler,
// // );

// // // CHANGED - cashier can take an advance at the counter.
// // bookingRouter.post(
// //   "/:id/payments",
// //   authorize("tenant_super_admin", "location_admin", "cashier"),
// //   validateRequestBody(recordBookingPaymentSchema),
// //   recordBookingPaymentHandler,
// // );

// // bookingRouter.post(
// //   "/:id/payments/:paymentId/edit-tender",
// //   authorize("tenant_super_admin", "location_admin"),
// //   validateRequestBody(editBookingPaymentTenderSchema),
// //   editBookingPaymentTenderHandler,
// // );

// // export default bookingRouter;

// // import express from "express";
// // import {
// //   createBookingHandler,
// //   listBookingsHandler,
// //   getBookingHandler,
// //   updateBookingHandler,
// //   confirmBookingHandler,
// //   completeBookingHandler,
// //   cancelBookingHandler,
// //   recordBookingPaymentHandler,
// //   updateBookingGuestsHandler,
// //   editBookingPaymentTenderHandler,
// //   createRoomHandler,
// //   updateRoomHandler,
// //   listRoomsHandler,
// // } from "../../controllers/booking.controller";
// // import { validateRequestBody } from "../../validators";
// // import {
// //   createBookingSchema,
// //   updateBookingSchema,
// //   cancelBookingSchema,
// //   recordBookingPaymentSchema,
// //   editBookingPaymentTenderSchema,
// //   createRoomSchema,
// //   updateRoomSchema,
// //   updateGuestsSchema,
// // } from "../../dto/booking.dto";
// // import { authenticate } from "../../middlewares/authenticate.middleware";
// // import { authorize } from "../../middlewares/authorize.middleware";
// // import { requireFeature } from "../../middlewares/requireFeature.middleware";

// // const bookingRouter = express.Router();

// // bookingRouter.use(authenticate);
// // // NEW - a tenant on a plan without "bookings" can't use party/booking
// // // requests at all. Internal tenants (isInternal: true) always pass,
// // // regardless of what plan they're nominally on.
// // bookingRouter.use(requireFeature("bookings"));

// // // Both roles manage bookings - the service restricts location_admin
// // // to their own branch(es), same pattern as employees/cards throughout
// // // this codebase.
// // bookingRouter.post(
// //   "/",
// //   authorize("tenant_super_admin", "location_admin"),
// //   validateRequestBody(createBookingSchema),
// //   createBookingHandler,
// // );

// // // NEW - cashier can now READ bookings (list/get/rooms) - the
// // // frontend's Bookings.jsx and BookingDetailModal.jsx hide every
// // // create/edit/confirm/cancel/payment control for this role, but that
// // // alone is only a UI nicety; a cashier hitting these endpoints
// // // directly (devtools, a saved request) would otherwise still have
// // // been blocked by authorize() before this change, which is actually
// // // what made the page unusable for them in the first place - these
// // // three GETs are the only ones permission-widened, every mutating
// // // route below (create/update/confirm/complete/cancel/payments/room
// // // create+update) deliberately still requires tenant_super_admin or
// // // location_admin, which is what actually makes this "view-only" for
// // // a cashier at the one layer that can't be bypassed.
// // bookingRouter.get(
// //   "/",
// //   authorize("tenant_super_admin", "location_admin", "cashier"),
// //   listBookingsHandler,
// // );

// // // Room routes before "/:id" so Express doesn't try to match "rooms"
// // // as a booking id.
// // bookingRouter.get(
// //   "/rooms",
// //   authorize("tenant_super_admin", "location_admin", "cashier"),
// //   listRoomsHandler,
// // );

// // bookingRouter.post(
// //   "/rooms",
// //   authorize("tenant_super_admin", "location_admin"),
// //   validateRequestBody(createRoomSchema),
// //   createRoomHandler,
// // );

// // bookingRouter.patch(
// //   "/rooms/:id",
// //   authorize("tenant_super_admin", "location_admin"),
// //   validateRequestBody(updateRoomSchema),
// //   updateRoomHandler,
// // );

// // bookingRouter.get(
// //   "/:id",
// //   authorize("tenant_super_admin", "location_admin", "cashier"),
// //   getBookingHandler,
// // );

// // bookingRouter.patch(
// //   "/:id",
// //   authorize("tenant_super_admin", "location_admin"),
// //   validateRequestBody(updateBookingSchema),
// //   updateBookingHandler,
// // );

// // bookingRouter.patch(
// //   "/:id/confirm",
// //   authorize("tenant_super_admin", "location_admin"),
// //   confirmBookingHandler,
// // );

// // bookingRouter.patch(
// //   "/:id/complete",
// //   authorize("tenant_super_admin", "location_admin"),
// //   completeBookingHandler,
// // );

// // bookingRouter.patch(
// //   "/:id/cancel",
// //   authorize("tenant_super_admin", "location_admin"),
// //   validateRequestBody(cancelBookingSchema),
// //   cancelBookingHandler,
// // );

// // // NEW - cashier can correct guest numbers (no price override possible here).
// // bookingRouter.patch(
// //   "/:id/guests",
// //   authorize("tenant_super_admin", "location_admin", "cashier"),
// //   validateRequestBody(updateGuestsSchema),
// //   updateBookingGuestsHandler,
// // );

// // // CHANGED - cashier can take an advance at the counter.
// // bookingRouter.post(
// //   "/:id/payments",
// //   authorize("tenant_super_admin", "location_admin", "cashier"),
// //   validateRequestBody(recordBookingPaymentSchema),
// //   recordBookingPaymentHandler,
// // );

// // bookingRouter.post(
// //   "/:id/payments/:paymentId/edit-tender",
// //   authorize("tenant_super_admin", "location_admin"),
// //   validateRequestBody(editBookingPaymentTenderSchema),
// //   editBookingPaymentTenderHandler,
// // );

// // export default bookingRouter;

// // import express from "express";
// // import {
// //   createBookingHandler,
// //   listBookingsHandler,
// //   getBookingHandler,
// //   updateBookingHandler,
// //   confirmBookingHandler,
// //   completeBookingHandler,
// //   cancelBookingHandler,
// //   recordBookingPaymentHandler,
// //   editBookingPaymentTenderHandler,
// //   createRoomHandler,
// //   updateRoomHandler,
// //   listRoomsHandler,
// // } from "../../controllers/booking.controller";
// // import { validateRequestBody } from "../../validators";
// // import {
// //   createBookingSchema,
// //   updateBookingSchema,
// //   cancelBookingSchema,
// //   recordBookingPaymentSchema,
// //   editBookingPaymentTenderSchema,
// //   createRoomSchema,
// //   updateRoomSchema,
// // } from "../../dto/booking.dto";
// // import { authenticate } from "../../middlewares/authenticate.middleware";
// // import { authorize } from "../../middlewares/authorize.middleware";
// // import { requireFeature } from "../../middlewares/requireFeature.middleware";

// // const bookingRouter = express.Router();

// // bookingRouter.use(authenticate);
// // // NEW - a tenant on a plan without "bookings" can't use party/booking
// // // requests at all. Internal tenants (isInternal: true) always pass,
// // // regardless of what plan they're nominally on.
// // bookingRouter.use(requireFeature("bookings"));

// // // Both roles manage bookings - the service restricts location_admin
// // // to their own branch(es), same pattern as employees/cards throughout
// // // this codebase.
// // bookingRouter.post(
// //   "/",
// //   authorize("tenant_super_admin", "location_admin"),
// //   validateRequestBody(createBookingSchema),
// //   createBookingHandler,
// // );

// // // NEW - cashier can now READ bookings (list/get/rooms) - the
// // // frontend's Bookings.jsx and BookingDetailModal.jsx hide every
// // // create/edit/confirm/cancel/payment control for this role, but that
// // // alone is only a UI nicety; a cashier hitting these endpoints
// // // directly (devtools, a saved request) would otherwise still have
// // // been blocked by authorize() before this change, which is actually
// // // what made the page unusable for them in the first place - these
// // // three GETs are the only ones permission-widened, every mutating
// // // route below (create/update/confirm/complete/cancel/payments/room
// // // create+update) deliberately still requires tenant_super_admin or
// // // location_admin, which is what actually makes this "view-only" for
// // // a cashier at the one layer that can't be bypassed.
// // bookingRouter.get(
// //   "/",
// //   authorize("tenant_super_admin", "location_admin", "cashier"),
// //   listBookingsHandler,
// // );

// // // Room routes before "/:id" so Express doesn't try to match "rooms"
// // // as a booking id.
// // bookingRouter.get(
// //   "/rooms",
// //   authorize("tenant_super_admin", "location_admin", "cashier"),
// //   listRoomsHandler,
// // );

// // bookingRouter.post(
// //   "/rooms",
// //   authorize("tenant_super_admin", "location_admin"),
// //   validateRequestBody(createRoomSchema),
// //   createRoomHandler,
// // );

// // bookingRouter.patch(
// //   "/rooms/:id",
// //   authorize("tenant_super_admin", "location_admin"),
// //   validateRequestBody(updateRoomSchema),
// //   updateRoomHandler,
// // );

// // bookingRouter.get(
// //   "/:id",
// //   authorize("tenant_super_admin", "location_admin", "cashier"),
// //   getBookingHandler,
// // );

// // bookingRouter.patch(
// //   "/:id",
// //   authorize("tenant_super_admin", "location_admin"),
// //   validateRequestBody(updateBookingSchema),
// //   updateBookingHandler,
// // );

// // bookingRouter.patch(
// //   "/:id/confirm",
// //   authorize("tenant_super_admin", "location_admin"),
// //   confirmBookingHandler,
// // );

// // bookingRouter.patch(
// //   "/:id/complete",
// //   authorize("tenant_super_admin", "location_admin"),
// //   completeBookingHandler,
// // );

// // bookingRouter.patch(
// //   "/:id/cancel",
// //   authorize("tenant_super_admin", "location_admin"),
// //   validateRequestBody(cancelBookingSchema),
// //   cancelBookingHandler,
// // );

// // bookingRouter.post(
// //   "/:id/payments",
// //   authorize("tenant_super_admin", "location_admin"),
// //   validateRequestBody(recordBookingPaymentSchema),
// //   recordBookingPaymentHandler,
// // );

// // bookingRouter.post(
// //   "/:id/payments/:paymentId/edit-tender",
// //   authorize("tenant_super_admin", "location_admin"),
// //   validateRequestBody(editBookingPaymentTenderSchema),
// //   editBookingPaymentTenderHandler,
// // );

// // export default bookingRouter;

// import express from "express";
// import { requirePermission } from "../../middlewares/requirePermission.middleware";
// import {
//   createBookingHandler,
//   listBookingsHandler,
//   getBookingHandler,
//   updateBookingHandler,
//   confirmBookingHandler,
//   completeBookingHandler,
//   cancelBookingHandler,
//   recordBookingPaymentHandler,
//   updateBookingGuestsHandler,
//   editBookingPaymentTenderHandler,
//   refundBookingPaymentHandler,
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
//   refundBookingPaymentSchema,
//   createRoomSchema,
//   updateRoomSchema,
//   updateGuestsSchema,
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
//   requirePermission("bookings.confirm"),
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
//   requirePermission("bookings.cancel"),
//   validateRequestBody(cancelBookingSchema),
//   cancelBookingHandler,
// );

// // NEW - cashier can correct guest numbers (no price override possible here).
// bookingRouter.patch(
//   "/:id/guests",
//   authorize("tenant_super_admin", "location_admin", "cashier"),
//   validateRequestBody(updateGuestsSchema),
//   updateBookingGuestsHandler,
// );

// // CHANGED - cashier can take an advance at the counter.
// bookingRouter.post(
//   "/:id/payments",
//   authorize("tenant_super_admin", "location_admin", "cashier"),
//   validateRequestBody(recordBookingPaymentSchema),
//   recordBookingPaymentHandler,
// );

// bookingRouter.post(
//   "/:id/payments/:paymentId/edit-tender",
//   authorize("tenant_super_admin", "location_admin"),
//   validateRequestBody(editBookingPaymentTenderSchema),
//   editBookingPaymentTenderHandler,
// );

// // NEW (Phase 1) - refund a payment (manager / owner only). Posts a negative
// // row + cash drawer outflow; nothing is deleted.
// bookingRouter.post(
//   "/:id/payments/:paymentId/refund",
//   authorize("tenant_super_admin", "location_admin"),
//   validateRequestBody(refundBookingPaymentSchema),
//   refundBookingPaymentHandler,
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
//   updateBookingGuestsHandler,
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
//   updateGuestsSchema,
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

// // NEW - cashier can correct guest numbers (no price override possible here).
// bookingRouter.patch(
//   "/:id/guests",
//   authorize("tenant_super_admin", "location_admin", "cashier"),
//   validateRequestBody(updateGuestsSchema),
//   updateBookingGuestsHandler,
// );

// // CHANGED - cashier can take an advance at the counter.
// bookingRouter.post(
//   "/:id/payments",
//   authorize("tenant_super_admin", "location_admin", "cashier"),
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

import express from "express";
import { requirePermission } from "../../middlewares/requirePermission.middleware";
import {
  createBookingHandler,
  listBookingsHandler,
  getBookingHandler,
  updateBookingHandler,
  confirmBookingHandler,
  completeBookingHandler,
  cancelBookingHandler,
  recordBookingPaymentHandler,
  getBookingRelatedHandler,
  recordGroupPaymentHandler,
  updateBookingGuestsHandler,
  editBookingPaymentTenderHandler,
  refundBookingPaymentHandler,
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
  recordGroupPaymentSchema,
  editBookingPaymentTenderSchema,
  refundBookingPaymentSchema,
  createRoomSchema,
  updateRoomSchema,
  updateGuestsSchema,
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
  "/:id/related",
  authorize("tenant_super_admin", "location_admin", "cashier"),
  getBookingRelatedHandler,
);

bookingRouter.post(
  "/group-payment",
  authorize("tenant_super_admin", "location_admin", "cashier"),
  validateRequestBody(recordGroupPaymentSchema),
  recordGroupPaymentHandler,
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
  authorize("tenant_super_admin", "location_admin", "cashier"),
  requirePermission("bookings.confirm"),
  confirmBookingHandler,
);

bookingRouter.patch(
  "/:id/complete",
  authorize("tenant_super_admin", "location_admin"),
  completeBookingHandler,
);

bookingRouter.patch(
  "/:id/cancel",
  authorize("tenant_super_admin", "location_admin", "cashier"),
  requirePermission("bookings.cancel"),
  validateRequestBody(cancelBookingSchema),
  cancelBookingHandler,
);

// NEW - cashier can correct guest numbers (no price override possible here).
bookingRouter.patch(
  "/:id/guests",
  authorize("tenant_super_admin", "location_admin", "cashier"),
  validateRequestBody(updateGuestsSchema),
  updateBookingGuestsHandler,
);

// CHANGED - cashier can take an advance at the counter.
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

// NEW (Phase 1) - refund a payment (manager / owner only). Posts a negative
// row + cash drawer outflow; nothing is deleted.
bookingRouter.post(
  "/:id/payments/:paymentId/refund",
  authorize("tenant_super_admin", "location_admin"),
  validateRequestBody(refundBookingPaymentSchema),
  refundBookingPaymentHandler,
);

export default bookingRouter;
