// // // // import { Request, Response, NextFunction } from "express";
// // // // import { StatusCodes } from "http-status-codes";
// // // // import bookingService from "../services/booking.service";
// // // // import {
// // // //   CreateBookingDTO,
// // // //   UpdateBookingDTO,
// // // //   CancelBookingDTO,
// // // //   RecordBookingPaymentDTO,
// // // //   EditBookingPaymentTenderDTO,
// // // //   BookingStatus,
// // // //   CreateRoomDTO,
// // // //   UpdateRoomDTO,
// // // // } from "../dto/booking.dto";
// // // // import { UnauthorizedError } from "../utils/errors/app.error";

// // // // function requireCreatorContext(req: Request) {
// // // //   const tenantId = req.user?.tenantId;
// // // //   if (!tenantId) {
// // // //     throw new UnauthorizedError("No tenant context on this request");
// // // //   }
// // // //   return {
// // // //     tenantId,
// // // //     userId: req.user!.id,
// // // //     role: req.user!.role,
// // // //     locationIds: req.user!.locationIds,
// // // //   };
// // // // }

// // // // export async function createBookingHandler(
// // // //   req: Request,
// // // //   res: Response,
// // // //   next: NextFunction,
// // // // ) {
// // // //   const creator = requireCreatorContext(req);
// // // //   const booking = await bookingService.createBooking(
// // // //     creator,
// // // //     req.body as CreateBookingDTO,
// // // //   );

// // // //   res.status(StatusCodes.CREATED).json({
// // // //     message: "Booking created successfully",
// // // //     data: booking,
// // // //     success: true,
// // // //   });
// // // // }

// // // // export async function listBookingsHandler(
// // // //   req: Request,
// // // //   res: Response,
// // // //   next: NextFunction,
// // // // ) {
// // // //   const creator = requireCreatorContext(req);
// // // //   const bookings = await bookingService.listBookings(creator, {
// // // //     locationId: req.query.locationId as string | undefined,
// // // //     status: req.query.status as BookingStatus | undefined,
// // // //     startDate: req.query.startDate as string | undefined,
// // // //     endDate: req.query.endDate as string | undefined,
// // // //     customerId: req.query.customerId as string | undefined,
// // // //     limit: req.query.limit ? Number(req.query.limit) : undefined,
// // // //   });

// // // //   res.status(StatusCodes.OK).json({
// // // //     message: "Bookings retrieved successfully",
// // // //     data: bookings,
// // // //     success: true,
// // // //   });
// // // // }

// // // // export async function getBookingHandler(
// // // //   req: Request,
// // // //   res: Response,
// // // //   next: NextFunction,
// // // // ) {
// // // //   const creator = requireCreatorContext(req);
// // // //   const booking = await bookingService.getBookingById(creator, req.params.id);

// // // //   res.status(StatusCodes.OK).json({
// // // //     message: "Booking retrieved successfully",
// // // //     data: booking,
// // // //     success: true,
// // // //   });
// // // // }

// // // // export async function updateBookingHandler(
// // // //   req: Request,
// // // //   res: Response,
// // // //   next: NextFunction,
// // // // ) {
// // // //   const creator = requireCreatorContext(req);
// // // //   const booking = await bookingService.updateBooking(
// // // //     creator,
// // // //     req.params.id,
// // // //     req.body as UpdateBookingDTO,
// // // //   );

// // // //   res.status(StatusCodes.OK).json({
// // // //     message: "Booking updated successfully",
// // // //     data: booking,
// // // //     success: true,
// // // //   });
// // // // }

// // // // export async function confirmBookingHandler(
// // // //   req: Request,
// // // //   res: Response,
// // // //   next: NextFunction,
// // // // ) {
// // // //   const creator = requireCreatorContext(req);
// // // //   const booking = await bookingService.confirmBooking(creator, req.params.id);

// // // //   res.status(StatusCodes.OK).json({
// // // //     message: "Booking confirmed successfully",
// // // //     data: booking,
// // // //     success: true,
// // // //   });
// // // // }

// // // // export async function completeBookingHandler(
// // // //   req: Request,
// // // //   res: Response,
// // // //   next: NextFunction,
// // // // ) {
// // // //   const creator = requireCreatorContext(req);
// // // //   const booking = await bookingService.completeBooking(creator, req.params.id);

// // // //   res.status(StatusCodes.OK).json({
// // // //     message: "Booking marked completed",
// // // //     data: booking,
// // // //     success: true,
// // // //   });
// // // // }

// // // // export async function cancelBookingHandler(
// // // //   req: Request,
// // // //   res: Response,
// // // //   next: NextFunction,
// // // // ) {
// // // //   const creator = requireCreatorContext(req);
// // // //   const body = req.body as CancelBookingDTO;
// // // //   const booking = await bookingService.cancelBooking(
// // // //     creator,
// // // //     req.params.id,
// // // //     body.reason,
// // // //   );

// // // //   res.status(StatusCodes.OK).json({
// // // //     message: "Booking cancelled",
// // // //     data: booking,
// // // //     success: true,
// // // //   });
// // // // }

// // // // export async function recordBookingPaymentHandler(
// // // //   req: Request,
// // // //   res: Response,
// // // //   next: NextFunction,
// // // // ) {
// // // //   const creator = requireCreatorContext(req);
// // // //   const booking = await bookingService.recordPayment(
// // // //     creator,
// // // //     req.params.id,
// // // //     req.body as RecordBookingPaymentDTO,
// // // //   );

// // // //   res.status(StatusCodes.OK).json({
// // // //     message: "Payment recorded successfully",
// // // //     data: booking,
// // // //     success: true,
// // // //   });
// // // // }

// // // // export async function editBookingPaymentTenderHandler(
// // // //   req: Request,
// // // //   res: Response,
// // // //   next: NextFunction,
// // // // ) {
// // // //   const creator = requireCreatorContext(req);
// // // //   const booking = await bookingService.editPaymentTender(
// // // //     creator,
// // // //     req.params.id,
// // // //     req.params.paymentId,
// // // //     req.body as EditBookingPaymentTenderDTO,
// // // //   );

// // // //   res.status(StatusCodes.OK).json({
// // // //     message: "Payment tender corrected",
// // // //     data: booking,
// // // //     success: true,
// // // //   });
// // // // }

// // // // export async function createRoomHandler(
// // // //   req: Request,
// // // //   res: Response,
// // // //   next: NextFunction,
// // // // ) {
// // // //   const creator = requireCreatorContext(req);
// // // //   const room = await bookingService.createRoom(
// // // //     creator,
// // // //     req.body as CreateRoomDTO,
// // // //   );

// // // //   res.status(StatusCodes.CREATED).json({
// // // //     message: "Room added successfully",
// // // //     data: room,
// // // //     success: true,
// // // //   });
// // // // }

// // // // export async function updateRoomHandler(
// // // //   req: Request,
// // // //   res: Response,
// // // //   next: NextFunction,
// // // // ) {
// // // //   const creator = requireCreatorContext(req);
// // // //   const room = await bookingService.updateRoom(
// // // //     creator,
// // // //     req.params.id,
// // // //     req.body as UpdateRoomDTO,
// // // //   );

// // // //   res.status(StatusCodes.OK).json({
// // // //     message: "Room updated successfully",
// // // //     data: room,
// // // //     success: true,
// // // //   });
// // // // }

// // // // export async function listRoomsHandler(
// // // //   req: Request,
// // // //   res: Response,
// // // //   next: NextFunction,
// // // // ) {
// // // //   const creator = requireCreatorContext(req);
// // // //   const rooms = await bookingService.listRooms(
// // // //     creator,
// // // //     req.query.locationId as string | undefined,
// // // //   );

// // // //   res.status(StatusCodes.OK).json({
// // // //     message: "Rooms retrieved successfully",
// // // //     data: rooms,
// // // //     success: true,
// // // //   });
// // // // }

// // // import { Request, Response, NextFunction } from "express";
// // // import { StatusCodes } from "http-status-codes";
// // // import bookingService from "../services/booking.service";
// // // import {
// // //   CreateBookingDTO,
// // //   UpdateBookingDTO,
// // //   CancelBookingDTO,
// // //   RecordBookingPaymentDTO,
// // //   EditBookingPaymentTenderDTO,
// // //   BookingStatus,
// // //   CreateRoomDTO,
// // //   UpdateRoomDTO,
// // //   UpdateGuestsDTO,
// // // } from "../dto/booking.dto";
// // // import { UnauthorizedError } from "../utils/errors/app.error";

// // // function requireCreatorContext(req: Request) {
// // //   const tenantId = req.user?.tenantId;
// // //   if (!tenantId) {
// // //     throw new UnauthorizedError("No tenant context on this request");
// // //   }
// // //   return {
// // //     tenantId,
// // //     userId: req.user!.id,
// // //     role: req.user!.role,
// // //     locationIds: req.user!.locationIds,
// // //   };
// // // }

// // // export async function createBookingHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const creator = requireCreatorContext(req);
// // //   const booking = await bookingService.createBooking(
// // //     creator,
// // //     req.body as CreateBookingDTO,
// // //   );

// // //   res.status(StatusCodes.CREATED).json({
// // //     message: "Booking created successfully",
// // //     data: booking,
// // //     success: true,
// // //   });
// // // }

// // // export async function listBookingsHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const creator = requireCreatorContext(req);
// // //   const bookings = await bookingService.listBookings(creator, {
// // //     locationId: req.query.locationId as string | undefined,
// // //     status: req.query.status as BookingStatus | undefined,
// // //     startDate: req.query.startDate as string | undefined,
// // //     endDate: req.query.endDate as string | undefined,
// // //     customerId: req.query.customerId as string | undefined,
// // //     limit: req.query.limit ? Number(req.query.limit) : undefined,
// // //   });

// // //   res.status(StatusCodes.OK).json({
// // //     message: "Bookings retrieved successfully",
// // //     data: bookings,
// // //     success: true,
// // //   });
// // // }

// // // export async function getBookingHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const creator = requireCreatorContext(req);
// // //   const booking = await bookingService.getBookingById(creator, req.params.id);

// // //   res.status(StatusCodes.OK).json({
// // //     message: "Booking retrieved successfully",
// // //     data: booking,
// // //     success: true,
// // //   });
// // // }

// // // export async function updateBookingHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const creator = requireCreatorContext(req);
// // //   const booking = await bookingService.updateBooking(
// // //     creator,
// // //     req.params.id,
// // //     req.body as UpdateBookingDTO,
// // //   );

// // //   res.status(StatusCodes.OK).json({
// // //     message: "Booking updated successfully",
// // //     data: booking,
// // //     success: true,
// // //   });
// // // }

// // // export async function confirmBookingHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const creator = requireCreatorContext(req);
// // //   const booking = await bookingService.confirmBooking(
// // //     creator,
// // //     req.params.id,
// // //     req.body?.force === true,
// // //   );

// // //   res.status(StatusCodes.OK).json({
// // //     message: "Booking confirmed successfully",
// // //     data: booking,
// // //     success: true,
// // //   });
// // // }

// // // export async function completeBookingHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const creator = requireCreatorContext(req);
// // //   const booking = await bookingService.completeBooking(creator, req.params.id);

// // //   res.status(StatusCodes.OK).json({
// // //     message: "Booking marked completed",
// // //     data: booking,
// // //     success: true,
// // //   });
// // // }

// // // export async function cancelBookingHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const creator = requireCreatorContext(req);
// // //   const body = req.body as CancelBookingDTO;
// // //   const booking = await bookingService.cancelBooking(
// // //     creator,
// // //     req.params.id,
// // //     body.reason,
// // //     body.advanceAction,
// // //   );

// // //   res.status(StatusCodes.OK).json({
// // //     message: "Booking cancelled",
// // //     data: booking,
// // //     success: true,
// // //   });
// // // }

// // // export async function updateBookingGuestsHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const creator = requireCreatorContext(req);
// // //   const booking = await bookingService.updateGuests(
// // //     creator,
// // //     req.params.id,
// // //     req.body as UpdateGuestsDTO,
// // //   );
// // //   res.status(StatusCodes.OK).json({
// // //     message: "Guest numbers updated",
// // //     data: booking,
// // //     success: true,
// // //   });
// // // }

// // // export async function recordBookingPaymentHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const creator = requireCreatorContext(req);
// // //   const booking = await bookingService.recordPayment(
// // //     creator,
// // //     req.params.id,
// // //     req.body as RecordBookingPaymentDTO,
// // //   );

// // //   res.status(StatusCodes.OK).json({
// // //     message: "Payment recorded successfully",
// // //     data: booking,
// // //     success: true,
// // //   });
// // // }

// // // export async function editBookingPaymentTenderHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const creator = requireCreatorContext(req);
// // //   const booking = await bookingService.editPaymentTender(
// // //     creator,
// // //     req.params.id,
// // //     req.params.paymentId,
// // //     req.body as EditBookingPaymentTenderDTO,
// // //   );

// // //   res.status(StatusCodes.OK).json({
// // //     message: "Payment tender corrected",
// // //     data: booking,
// // //     success: true,
// // //   });
// // // }

// // // export async function createRoomHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const creator = requireCreatorContext(req);
// // //   const room = await bookingService.createRoom(
// // //     creator,
// // //     req.body as CreateRoomDTO,
// // //   );

// // //   res.status(StatusCodes.CREATED).json({
// // //     message: "Room added successfully",
// // //     data: room,
// // //     success: true,
// // //   });
// // // }

// // // export async function updateRoomHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const creator = requireCreatorContext(req);
// // //   const room = await bookingService.updateRoom(
// // //     creator,
// // //     req.params.id,
// // //     req.body as UpdateRoomDTO,
// // //   );

// // //   res.status(StatusCodes.OK).json({
// // //     message: "Room updated successfully",
// // //     data: room,
// // //     success: true,
// // //   });
// // // }

// // // export async function listRoomsHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const creator = requireCreatorContext(req);
// // //   const rooms = await bookingService.listRooms(
// // //     creator,
// // //     req.query.locationId as string | undefined,
// // //   );

// // //   res.status(StatusCodes.OK).json({
// // //     message: "Rooms retrieved successfully",
// // //     data: rooms,
// // //     success: true,
// // //   });
// // // }

// // // import { Request, Response, NextFunction } from "express";
// // // import { StatusCodes } from "http-status-codes";
// // // import bookingService from "../services/booking.service";
// // // import {
// // //   CreateBookingDTO,
// // //   UpdateBookingDTO,
// // //   CancelBookingDTO,
// // //   RecordBookingPaymentDTO,
// // //   EditBookingPaymentTenderDTO,
// // //   BookingStatus,
// // //   CreateRoomDTO,
// // //   UpdateRoomDTO,
// // // } from "../dto/booking.dto";
// // // import { UnauthorizedError } from "../utils/errors/app.error";

// // // function requireCreatorContext(req: Request) {
// // //   const tenantId = req.user?.tenantId;
// // //   if (!tenantId) {
// // //     throw new UnauthorizedError("No tenant context on this request");
// // //   }
// // //   return {
// // //     tenantId,
// // //     userId: req.user!.id,
// // //     role: req.user!.role,
// // //     locationIds: req.user!.locationIds,
// // //   };
// // // }

// // // export async function createBookingHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const creator = requireCreatorContext(req);
// // //   const booking = await bookingService.createBooking(
// // //     creator,
// // //     req.body as CreateBookingDTO,
// // //   );

// // //   res.status(StatusCodes.CREATED).json({
// // //     message: "Booking created successfully",
// // //     data: booking,
// // //     success: true,
// // //   });
// // // }

// // // export async function listBookingsHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const creator = requireCreatorContext(req);
// // //   const bookings = await bookingService.listBookings(creator, {
// // //     locationId: req.query.locationId as string | undefined,
// // //     status: req.query.status as BookingStatus | undefined,
// // //     startDate: req.query.startDate as string | undefined,
// // //     endDate: req.query.endDate as string | undefined,
// // //     customerId: req.query.customerId as string | undefined,
// // //     limit: req.query.limit ? Number(req.query.limit) : undefined,
// // //   });

// // //   res.status(StatusCodes.OK).json({
// // //     message: "Bookings retrieved successfully",
// // //     data: bookings,
// // //     success: true,
// // //   });
// // // }

// // // export async function getBookingHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const creator = requireCreatorContext(req);
// // //   const booking = await bookingService.getBookingById(creator, req.params.id);

// // //   res.status(StatusCodes.OK).json({
// // //     message: "Booking retrieved successfully",
// // //     data: booking,
// // //     success: true,
// // //   });
// // // }

// // // export async function updateBookingHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const creator = requireCreatorContext(req);
// // //   const booking = await bookingService.updateBooking(
// // //     creator,
// // //     req.params.id,
// // //     req.body as UpdateBookingDTO,
// // //   );

// // //   res.status(StatusCodes.OK).json({
// // //     message: "Booking updated successfully",
// // //     data: booking,
// // //     success: true,
// // //   });
// // // }

// // // export async function confirmBookingHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const creator = requireCreatorContext(req);
// // //   const booking = await bookingService.confirmBooking(creator, req.params.id);

// // //   res.status(StatusCodes.OK).json({
// // //     message: "Booking confirmed successfully",
// // //     data: booking,
// // //     success: true,
// // //   });
// // // }

// // // export async function completeBookingHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const creator = requireCreatorContext(req);
// // //   const booking = await bookingService.completeBooking(creator, req.params.id);

// // //   res.status(StatusCodes.OK).json({
// // //     message: "Booking marked completed",
// // //     data: booking,
// // //     success: true,
// // //   });
// // // }

// // // export async function cancelBookingHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const creator = requireCreatorContext(req);
// // //   const body = req.body as CancelBookingDTO;
// // //   const booking = await bookingService.cancelBooking(
// // //     creator,
// // //     req.params.id,
// // //     body.reason,
// // //   );

// // //   res.status(StatusCodes.OK).json({
// // //     message: "Booking cancelled",
// // //     data: booking,
// // //     success: true,
// // //   });
// // // }

// // // export async function recordBookingPaymentHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const creator = requireCreatorContext(req);
// // //   const booking = await bookingService.recordPayment(
// // //     creator,
// // //     req.params.id,
// // //     req.body as RecordBookingPaymentDTO,
// // //   );

// // //   res.status(StatusCodes.OK).json({
// // //     message: "Payment recorded successfully",
// // //     data: booking,
// // //     success: true,
// // //   });
// // // }

// // // export async function editBookingPaymentTenderHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const creator = requireCreatorContext(req);
// // //   const booking = await bookingService.editPaymentTender(
// // //     creator,
// // //     req.params.id,
// // //     req.params.paymentId,
// // //     req.body as EditBookingPaymentTenderDTO,
// // //   );

// // //   res.status(StatusCodes.OK).json({
// // //     message: "Payment tender corrected",
// // //     data: booking,
// // //     success: true,
// // //   });
// // // }

// // // export async function createRoomHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const creator = requireCreatorContext(req);
// // //   const room = await bookingService.createRoom(
// // //     creator,
// // //     req.body as CreateRoomDTO,
// // //   );

// // //   res.status(StatusCodes.CREATED).json({
// // //     message: "Room added successfully",
// // //     data: room,
// // //     success: true,
// // //   });
// // // }

// // // export async function updateRoomHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const creator = requireCreatorContext(req);
// // //   const room = await bookingService.updateRoom(
// // //     creator,
// // //     req.params.id,
// // //     req.body as UpdateRoomDTO,
// // //   );

// // //   res.status(StatusCodes.OK).json({
// // //     message: "Room updated successfully",
// // //     data: room,
// // //     success: true,
// // //   });
// // // }

// // // export async function listRoomsHandler(
// // //   req: Request,
// // //   res: Response,
// // //   next: NextFunction,
// // // ) {
// // //   const creator = requireCreatorContext(req);
// // //   const rooms = await bookingService.listRooms(
// // //     creator,
// // //     req.query.locationId as string | undefined,
// // //   );

// // //   res.status(StatusCodes.OK).json({
// // //     message: "Rooms retrieved successfully",
// // //     data: rooms,
// // //     success: true,
// // //   });
// // // }

// // import { Request, Response, NextFunction } from "express";
// // import { StatusCodes } from "http-status-codes";
// // import bookingService from "../services/booking.service";
// // import {
// //   CreateBookingDTO,
// //   UpdateBookingDTO,
// //   CancelBookingDTO,
// //   RecordBookingPaymentDTO,
// //   RefundBookingPaymentDTO,
// //   EditBookingPaymentTenderDTO,
// //   BookingStatus,
// //   CreateRoomDTO,
// //   UpdateRoomDTO,
// //   UpdateGuestsDTO,
// // } from "../dto/booking.dto";
// // import { UnauthorizedError } from "../utils/errors/app.error";

// // function requireCreatorContext(req: Request) {
// //   const tenantId = req.user?.tenantId;
// //   if (!tenantId) {
// //     throw new UnauthorizedError("No tenant context on this request");
// //   }
// //   return {
// //     tenantId,
// //     userId: req.user!.id,
// //     role: req.user!.role,
// //     locationIds: req.user!.locationIds,
// //   };
// // }

// // export async function createBookingHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const booking = await bookingService.createBooking(
// //     creator,
// //     req.body as CreateBookingDTO,
// //   );

// //   res.status(StatusCodes.CREATED).json({
// //     message: "Booking created successfully",
// //     data: booking,
// //     success: true,
// //   });
// // }

// // export async function listBookingsHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const bookings = await bookingService.listBookings(creator, {
// //     locationId: req.query.locationId as string | undefined,
// //     status: req.query.status as BookingStatus | undefined,
// //     startDate: req.query.startDate as string | undefined,
// //     endDate: req.query.endDate as string | undefined,
// //     customerId: req.query.customerId as string | undefined,
// //     limit: req.query.limit ? Number(req.query.limit) : undefined,
// //   });

// //   res.status(StatusCodes.OK).json({
// //     message: "Bookings retrieved successfully",
// //     data: bookings,
// //     success: true,
// //   });
// // }

// // export async function getBookingHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const booking = await bookingService.getBookingById(creator, req.params.id);

// //   res.status(StatusCodes.OK).json({
// //     message: "Booking retrieved successfully",
// //     data: booking,
// //     success: true,
// //   });
// // }

// // export async function updateBookingHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const booking = await bookingService.updateBooking(
// //     creator,
// //     req.params.id,
// //     req.body as UpdateBookingDTO,
// //   );

// //   res.status(StatusCodes.OK).json({
// //     message: "Booking updated successfully",
// //     data: booking,
// //     success: true,
// //   });
// // }

// // export async function confirmBookingHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const booking = await bookingService.confirmBooking(
// //     creator,
// //     req.params.id,
// //     req.body?.force === true,
// //   );

// //   res.status(StatusCodes.OK).json({
// //     message: "Booking confirmed successfully",
// //     data: booking,
// //     success: true,
// //   });
// // }

// // export async function completeBookingHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const booking = await bookingService.completeBooking(creator, req.params.id);

// //   res.status(StatusCodes.OK).json({
// //     message: "Booking marked completed",
// //     data: booking,
// //     success: true,
// //   });
// // }

// // export async function cancelBookingHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const body = req.body as CancelBookingDTO;
// //   const booking = await bookingService.cancelBooking(
// //     creator,
// //     req.params.id,
// //     body.reason,
// //     body.advanceAction,
// //   );

// //   res.status(StatusCodes.OK).json({
// //     message: "Booking cancelled",
// //     data: booking,
// //     success: true,
// //   });
// // }

// // export async function updateBookingGuestsHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const booking = await bookingService.updateGuests(
// //     creator,
// //     req.params.id,
// //     req.body as UpdateGuestsDTO,
// //   );
// //   res.status(StatusCodes.OK).json({
// //     message: "Guest numbers updated",
// //     data: booking,
// //     success: true,
// //   });
// // }

// // export async function recordBookingPaymentHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const booking = await bookingService.recordPayment(
// //     creator,
// //     req.params.id,
// //     req.body as RecordBookingPaymentDTO,
// //   );

// //   res.status(StatusCodes.OK).json({
// //     message: "Payment recorded successfully",
// //     data: booking,
// //     success: true,
// //   });
// // }

// // export async function editBookingPaymentTenderHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const booking = await bookingService.editPaymentTender(
// //     creator,
// //     req.params.id,
// //     req.params.paymentId,
// //     req.body as EditBookingPaymentTenderDTO,
// //   );

// //   res.status(StatusCodes.OK).json({
// //     message: "Payment tender corrected",
// //     data: booking,
// //     success: true,
// //   });
// // }

// // export async function refundBookingPaymentHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const booking = await bookingService.refundPayment(
// //     creator,
// //     req.params.id,
// //     req.params.paymentId,
// //     req.body as RefundBookingPaymentDTO,
// //   );

// //   res.status(StatusCodes.OK).json({
// //     message: "Refund recorded",
// //     data: booking,
// //     success: true,
// //   });
// // }

// // export async function createRoomHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const room = await bookingService.createRoom(
// //     creator,
// //     req.body as CreateRoomDTO,
// //   );

// //   res.status(StatusCodes.CREATED).json({
// //     message: "Room added successfully",
// //     data: room,
// //     success: true,
// //   });
// // }

// // export async function updateRoomHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const room = await bookingService.updateRoom(
// //     creator,
// //     req.params.id,
// //     req.body as UpdateRoomDTO,
// //   );

// //   res.status(StatusCodes.OK).json({
// //     message: "Room updated successfully",
// //     data: room,
// //     success: true,
// //   });
// // }

// // export async function listRoomsHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const rooms = await bookingService.listRooms(
// //     creator,
// //     req.query.locationId as string | undefined,
// //   );

// //   res.status(StatusCodes.OK).json({
// //     message: "Rooms retrieved successfully",
// //     data: rooms,
// //     success: true,
// //   });
// // }

// // import { Request, Response, NextFunction } from "express";
// // import { StatusCodes } from "http-status-codes";
// // import bookingService from "../services/booking.service";
// // import {
// //   CreateBookingDTO,
// //   UpdateBookingDTO,
// //   CancelBookingDTO,
// //   RecordBookingPaymentDTO,
// //   EditBookingPaymentTenderDTO,
// //   BookingStatus,
// //   CreateRoomDTO,
// //   UpdateRoomDTO,
// // } from "../dto/booking.dto";
// // import { UnauthorizedError } from "../utils/errors/app.error";

// // function requireCreatorContext(req: Request) {
// //   const tenantId = req.user?.tenantId;
// //   if (!tenantId) {
// //     throw new UnauthorizedError("No tenant context on this request");
// //   }
// //   return {
// //     tenantId,
// //     userId: req.user!.id,
// //     role: req.user!.role,
// //     locationIds: req.user!.locationIds,
// //   };
// // }

// // export async function createBookingHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const booking = await bookingService.createBooking(
// //     creator,
// //     req.body as CreateBookingDTO,
// //   );

// //   res.status(StatusCodes.CREATED).json({
// //     message: "Booking created successfully",
// //     data: booking,
// //     success: true,
// //   });
// // }

// // export async function listBookingsHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const bookings = await bookingService.listBookings(creator, {
// //     locationId: req.query.locationId as string | undefined,
// //     status: req.query.status as BookingStatus | undefined,
// //     startDate: req.query.startDate as string | undefined,
// //     endDate: req.query.endDate as string | undefined,
// //     customerId: req.query.customerId as string | undefined,
// //     limit: req.query.limit ? Number(req.query.limit) : undefined,
// //   });

// //   res.status(StatusCodes.OK).json({
// //     message: "Bookings retrieved successfully",
// //     data: bookings,
// //     success: true,
// //   });
// // }

// // export async function getBookingHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const booking = await bookingService.getBookingById(creator, req.params.id);

// //   res.status(StatusCodes.OK).json({
// //     message: "Booking retrieved successfully",
// //     data: booking,
// //     success: true,
// //   });
// // }

// // export async function updateBookingHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const booking = await bookingService.updateBooking(
// //     creator,
// //     req.params.id,
// //     req.body as UpdateBookingDTO,
// //   );

// //   res.status(StatusCodes.OK).json({
// //     message: "Booking updated successfully",
// //     data: booking,
// //     success: true,
// //   });
// // }

// // export async function confirmBookingHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const booking = await bookingService.confirmBooking(creator, req.params.id);

// //   res.status(StatusCodes.OK).json({
// //     message: "Booking confirmed successfully",
// //     data: booking,
// //     success: true,
// //   });
// // }

// // export async function completeBookingHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const booking = await bookingService.completeBooking(creator, req.params.id);

// //   res.status(StatusCodes.OK).json({
// //     message: "Booking marked completed",
// //     data: booking,
// //     success: true,
// //   });
// // }

// // export async function cancelBookingHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const body = req.body as CancelBookingDTO;
// //   const booking = await bookingService.cancelBooking(
// //     creator,
// //     req.params.id,
// //     body.reason,
// //   );

// //   res.status(StatusCodes.OK).json({
// //     message: "Booking cancelled",
// //     data: booking,
// //     success: true,
// //   });
// // }

// // export async function recordBookingPaymentHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const booking = await bookingService.recordPayment(
// //     creator,
// //     req.params.id,
// //     req.body as RecordBookingPaymentDTO,
// //   );

// //   res.status(StatusCodes.OK).json({
// //     message: "Payment recorded successfully",
// //     data: booking,
// //     success: true,
// //   });
// // }

// // export async function editBookingPaymentTenderHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const booking = await bookingService.editPaymentTender(
// //     creator,
// //     req.params.id,
// //     req.params.paymentId,
// //     req.body as EditBookingPaymentTenderDTO,
// //   );

// //   res.status(StatusCodes.OK).json({
// //     message: "Payment tender corrected",
// //     data: booking,
// //     success: true,
// //   });
// // }

// // export async function createRoomHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const room = await bookingService.createRoom(
// //     creator,
// //     req.body as CreateRoomDTO,
// //   );

// //   res.status(StatusCodes.CREATED).json({
// //     message: "Room added successfully",
// //     data: room,
// //     success: true,
// //   });
// // }

// // export async function updateRoomHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const room = await bookingService.updateRoom(
// //     creator,
// //     req.params.id,
// //     req.body as UpdateRoomDTO,
// //   );

// //   res.status(StatusCodes.OK).json({
// //     message: "Room updated successfully",
// //     data: room,
// //     success: true,
// //   });
// // }

// // export async function listRoomsHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const rooms = await bookingService.listRooms(
// //     creator,
// //     req.query.locationId as string | undefined,
// //   );

// //   res.status(StatusCodes.OK).json({
// //     message: "Rooms retrieved successfully",
// //     data: rooms,
// //     success: true,
// //   });
// // }

// import { Request, Response, NextFunction } from "express";
// import { StatusCodes } from "http-status-codes";
// import bookingService from "../services/booking.service";
// import {
//   CreateBookingDTO,
//   UpdateBookingDTO,
//   CancelBookingDTO,
//   RecordBookingPaymentDTO,
//   RefundBookingPaymentDTO,
//   EditBookingPaymentTenderDTO,
//   BookingStatus,
//   CreateRoomDTO,
//   UpdateRoomDTO,
//   UpdateGuestsDTO,
// } from "../dto/booking.dto";
// import { UnauthorizedError } from "../utils/errors/app.error";

// function requireCreatorContext(req: Request) {
//   const tenantId = req.user?.tenantId;
//   if (!tenantId) {
//     throw new UnauthorizedError("No tenant context on this request");
//   }
//   return {
//     tenantId,
//     userId: req.user!.id,
//     role: req.user!.role,
//     locationIds: req.user!.locationIds,
//   };
// }

// export async function createBookingHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const booking = await bookingService.createBooking(
//     creator,
//     req.body as CreateBookingDTO,
//   );

//   res.status(StatusCodes.CREATED).json({
//     message: "Booking created successfully",
//     data: booking,
//     success: true,
//   });
// }

// export async function listBookingsHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const bookings = await bookingService.listBookings(creator, {
//     locationId: req.query.locationId as string | undefined,
//     status: req.query.status as BookingStatus | undefined,
//     startDate: req.query.startDate as string | undefined,
//     endDate: req.query.endDate as string | undefined,
//     customerId: req.query.customerId as string | undefined,
//     limit: req.query.limit ? Number(req.query.limit) : undefined,
//   });

//   res.status(StatusCodes.OK).json({
//     message: "Bookings retrieved successfully",
//     data: bookings,
//     success: true,
//   });
// }

// export async function getBookingHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const booking = await bookingService.getBookingById(creator, req.params.id);

//   res.status(StatusCodes.OK).json({
//     message: "Booking retrieved successfully",
//     data: booking,
//     success: true,
//   });
// }

// export async function updateBookingHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const booking = await bookingService.updateBooking(
//     creator,
//     req.params.id,
//     req.body as UpdateBookingDTO,
//   );

//   res.status(StatusCodes.OK).json({
//     message: "Booking updated successfully",
//     data: booking,
//     success: true,
//   });
// }

// export async function confirmBookingHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const booking = await bookingService.confirmBooking(
//     creator,
//     req.params.id,
//     req.body?.force === true,
//   );

//   res.status(StatusCodes.OK).json({
//     message: "Booking confirmed successfully",
//     data: booking,
//     success: true,
//   });
// }

// export async function completeBookingHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const booking = await bookingService.completeBooking(creator, req.params.id);

//   res.status(StatusCodes.OK).json({
//     message: "Booking marked completed",
//     data: booking,
//     success: true,
//   });
// }

// export async function cancelBookingHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const body = req.body as CancelBookingDTO;
//   const booking = await bookingService.cancelBooking(
//     creator,
//     req.params.id,
//     body.reason,
//     body.advanceAction,
//     body.cancelFee,
//   );

//   res.status(StatusCodes.OK).json({
//     message: "Booking cancelled",
//     data: booking,
//     success: true,
//   });
// }

// export async function updateBookingGuestsHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const booking = await bookingService.updateGuests(
//     creator,
//     req.params.id,
//     req.body as UpdateGuestsDTO,
//   );
//   res.status(StatusCodes.OK).json({
//     message: "Guest numbers updated",
//     data: booking,
//     success: true,
//   });
// }

// export async function recordBookingPaymentHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const booking = await bookingService.recordPayment(
//     creator,
//     req.params.id,
//     req.body as RecordBookingPaymentDTO,
//   );

//   res.status(StatusCodes.OK).json({
//     message: "Payment recorded successfully",
//     data: booking,
//     success: true,
//   });
// }

// export async function editBookingPaymentTenderHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const booking = await bookingService.editPaymentTender(
//     creator,
//     req.params.id,
//     req.params.paymentId,
//     req.body as EditBookingPaymentTenderDTO,
//   );

//   res.status(StatusCodes.OK).json({
//     message: "Payment tender corrected",
//     data: booking,
//     success: true,
//   });
// }

// export async function refundBookingPaymentHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const booking = await bookingService.refundPayment(
//     creator,
//     req.params.id,
//     req.params.paymentId,
//     req.body as RefundBookingPaymentDTO,
//   );

//   res.status(StatusCodes.OK).json({
//     message: "Refund recorded",
//     data: booking,
//     success: true,
//   });
// }

// export async function createRoomHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const room = await bookingService.createRoom(
//     creator,
//     req.body as CreateRoomDTO,
//   );

//   res.status(StatusCodes.CREATED).json({
//     message: "Room added successfully",
//     data: room,
//     success: true,
//   });
// }

// export async function updateRoomHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const room = await bookingService.updateRoom(
//     creator,
//     req.params.id,
//     req.body as UpdateRoomDTO,
//   );

//   res.status(StatusCodes.OK).json({
//     message: "Room updated successfully",
//     data: room,
//     success: true,
//   });
// }

// export async function listRoomsHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const rooms = await bookingService.listRooms(
//     creator,
//     req.query.locationId as string | undefined,
//   );

//   res.status(StatusCodes.OK).json({
//     message: "Rooms retrieved successfully",
//     data: rooms,
//     success: true,
//   });
// }

// import { Request, Response, NextFunction } from "express";
// import { StatusCodes } from "http-status-codes";
// import bookingService from "../services/booking.service";
// import {
//   CreateBookingDTO,
//   UpdateBookingDTO,
//   CancelBookingDTO,
//   RecordBookingPaymentDTO,
//   EditBookingPaymentTenderDTO,
//   BookingStatus,
//   CreateRoomDTO,
//   UpdateRoomDTO,
// } from "../dto/booking.dto";
// import { UnauthorizedError } from "../utils/errors/app.error";

// function requireCreatorContext(req: Request) {
//   const tenantId = req.user?.tenantId;
//   if (!tenantId) {
//     throw new UnauthorizedError("No tenant context on this request");
//   }
//   return {
//     tenantId,
//     userId: req.user!.id,
//     role: req.user!.role,
//     locationIds: req.user!.locationIds,
//   };
// }

// export async function createBookingHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const booking = await bookingService.createBooking(
//     creator,
//     req.body as CreateBookingDTO,
//   );

//   res.status(StatusCodes.CREATED).json({
//     message: "Booking created successfully",
//     data: booking,
//     success: true,
//   });
// }

// export async function listBookingsHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const bookings = await bookingService.listBookings(creator, {
//     locationId: req.query.locationId as string | undefined,
//     status: req.query.status as BookingStatus | undefined,
//     startDate: req.query.startDate as string | undefined,
//     endDate: req.query.endDate as string | undefined,
//     customerId: req.query.customerId as string | undefined,
//     limit: req.query.limit ? Number(req.query.limit) : undefined,
//   });

//   res.status(StatusCodes.OK).json({
//     message: "Bookings retrieved successfully",
//     data: bookings,
//     success: true,
//   });
// }

// export async function getBookingHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const booking = await bookingService.getBookingById(creator, req.params.id);

//   res.status(StatusCodes.OK).json({
//     message: "Booking retrieved successfully",
//     data: booking,
//     success: true,
//   });
// }

// export async function updateBookingHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const booking = await bookingService.updateBooking(
//     creator,
//     req.params.id,
//     req.body as UpdateBookingDTO,
//   );

//   res.status(StatusCodes.OK).json({
//     message: "Booking updated successfully",
//     data: booking,
//     success: true,
//   });
// }

// export async function confirmBookingHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const booking = await bookingService.confirmBooking(creator, req.params.id);

//   res.status(StatusCodes.OK).json({
//     message: "Booking confirmed successfully",
//     data: booking,
//     success: true,
//   });
// }

// export async function completeBookingHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const booking = await bookingService.completeBooking(creator, req.params.id);

//   res.status(StatusCodes.OK).json({
//     message: "Booking marked completed",
//     data: booking,
//     success: true,
//   });
// }

// export async function cancelBookingHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const body = req.body as CancelBookingDTO;
//   const booking = await bookingService.cancelBooking(
//     creator,
//     req.params.id,
//     body.reason,
//   );

//   res.status(StatusCodes.OK).json({
//     message: "Booking cancelled",
//     data: booking,
//     success: true,
//   });
// }

// export async function recordBookingPaymentHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const booking = await bookingService.recordPayment(
//     creator,
//     req.params.id,
//     req.body as RecordBookingPaymentDTO,
//   );

//   res.status(StatusCodes.OK).json({
//     message: "Payment recorded successfully",
//     data: booking,
//     success: true,
//   });
// }

// export async function editBookingPaymentTenderHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const booking = await bookingService.editPaymentTender(
//     creator,
//     req.params.id,
//     req.params.paymentId,
//     req.body as EditBookingPaymentTenderDTO,
//   );

//   res.status(StatusCodes.OK).json({
//     message: "Payment tender corrected",
//     data: booking,
//     success: true,
//   });
// }

// export async function createRoomHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const room = await bookingService.createRoom(
//     creator,
//     req.body as CreateRoomDTO,
//   );

//   res.status(StatusCodes.CREATED).json({
//     message: "Room added successfully",
//     data: room,
//     success: true,
//   });
// }

// export async function updateRoomHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const room = await bookingService.updateRoom(
//     creator,
//     req.params.id,
//     req.body as UpdateRoomDTO,
//   );

//   res.status(StatusCodes.OK).json({
//     message: "Room updated successfully",
//     data: room,
//     success: true,
//   });
// }

// export async function listRoomsHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const rooms = await bookingService.listRooms(
//     creator,
//     req.query.locationId as string | undefined,
//   );

//   res.status(StatusCodes.OK).json({
//     message: "Rooms retrieved successfully",
//     data: rooms,
//     success: true,
//   });
// }

import { Request, Response, NextFunction } from "express";
import { StatusCodes } from "http-status-codes";
import bookingService from "../services/booking.service";
import {
  CreateBookingDTO,
  UpdateBookingDTO,
  CancelBookingDTO,
  RecordBookingPaymentDTO,
  RecordGroupPaymentDTO,
  RefundBookingPaymentDTO,
  EditBookingPaymentTenderDTO,
  BookingStatus,
  CreateRoomDTO,
  UpdateRoomDTO,
  UpdateGuestsDTO,
} from "../dto/booking.dto";
import { UnauthorizedError } from "../utils/errors/app.error";

function requireCreatorContext(req: Request) {
  const tenantId = req.user?.tenantId;
  if (!tenantId) {
    throw new UnauthorizedError("No tenant context on this request");
  }
  return {
    tenantId,
    userId: req.user!.id,
    role: req.user!.role,
    locationIds: req.user!.locationIds,
  };
}

export async function createBookingHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const booking = await bookingService.createBooking(
    creator,
    req.body as CreateBookingDTO,
  );

  res.status(StatusCodes.CREATED).json({
    message: "Booking created successfully",
    data: booking,
    success: true,
  });
}

export async function listBookingsHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const bookings = await bookingService.listBookings(creator, {
    locationId: req.query.locationId as string | undefined,
    status: req.query.status as BookingStatus | undefined,
    startDate: req.query.startDate as string | undefined,
    endDate: req.query.endDate as string | undefined,
    customerId: req.query.customerId as string | undefined,
    limit: req.query.limit ? Number(req.query.limit) : undefined,
  });

  res.status(StatusCodes.OK).json({
    message: "Bookings retrieved successfully",
    data: bookings,
    success: true,
  });
}

export async function getBookingHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const booking = await bookingService.getBookingById(creator, req.params.id);

  res.status(StatusCodes.OK).json({
    message: "Booking retrieved successfully",
    data: booking,
    success: true,
  });
}

export async function updateBookingHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const booking = await bookingService.updateBooking(
    creator,
    req.params.id,
    req.body as UpdateBookingDTO,
  );

  res.status(StatusCodes.OK).json({
    message: "Booking updated successfully",
    data: booking,
    success: true,
  });
}

export async function confirmBookingHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const booking = await bookingService.confirmBooking(
    creator,
    req.params.id,
    req.body?.force === true,
  );

  res.status(StatusCodes.OK).json({
    message: "Booking confirmed successfully",
    data: booking,
    success: true,
  });
}

export async function completeBookingHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const booking = await bookingService.completeBooking(creator, req.params.id);

  res.status(StatusCodes.OK).json({
    message: "Booking marked completed",
    data: booking,
    success: true,
  });
}

export async function cancelBookingHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const body = req.body as CancelBookingDTO;
  const booking = await bookingService.cancelBooking(
    creator,
    req.params.id,
    body.reason,
    body.advanceAction,
    body.cancelFee,
  );

  res.status(StatusCodes.OK).json({
    message: "Booking cancelled",
    data: booking,
    success: true,
  });
}

export async function updateBookingGuestsHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const booking = await bookingService.updateGuests(
    creator,
    req.params.id,
    req.body as UpdateGuestsDTO,
  );
  res.status(StatusCodes.OK).json({
    message: "Guest numbers updated",
    data: booking,
    success: true,
  });
}

export async function getBookingRelatedHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const data = await bookingService.getRelated(creator, req.params.id);
  res.status(StatusCodes.OK).json({ data, success: true });
}

export async function recordGroupPaymentHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const data = await bookingService.recordGroupPayment(
    creator,
    req.body as RecordGroupPaymentDTO,
  );
  res.status(StatusCodes.OK).json({
    message: data.alreadyRecorded
      ? "This payment was already recorded"
      : `₹${data.totalPaid} recorded across ${data.payments.length} booking(s)`,
    data,
    success: true,
  });
}

export async function recordBookingPaymentHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const booking = await bookingService.recordPayment(
    creator,
    req.params.id,
    req.body as RecordBookingPaymentDTO,
  );

  res.status(StatusCodes.OK).json({
    message: "Payment recorded successfully",
    data: booking,
    success: true,
  });
}

export async function editBookingPaymentTenderHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const booking = await bookingService.editPaymentTender(
    creator,
    req.params.id,
    req.params.paymentId,
    req.body as EditBookingPaymentTenderDTO,
  );

  res.status(StatusCodes.OK).json({
    message: "Payment tender corrected",
    data: booking,
    success: true,
  });
}

export async function refundBookingPaymentHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const booking = await bookingService.refundPayment(
    creator,
    req.params.id,
    req.params.paymentId,
    req.body as RefundBookingPaymentDTO,
  );

  res.status(StatusCodes.OK).json({
    message: "Refund recorded",
    data: booking,
    success: true,
  });
}

export async function createRoomHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const room = await bookingService.createRoom(
    creator,
    req.body as CreateRoomDTO,
  );

  res.status(StatusCodes.CREATED).json({
    message: "Room added successfully",
    data: room,
    success: true,
  });
}

export async function updateRoomHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const room = await bookingService.updateRoom(
    creator,
    req.params.id,
    req.body as UpdateRoomDTO,
  );

  res.status(StatusCodes.OK).json({
    message: "Room updated successfully",
    data: room,
    success: true,
  });
}

export async function listRoomsHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const rooms = await bookingService.listRooms(
    creator,
    req.query.locationId as string | undefined,
  );

  res.status(StatusCodes.OK).json({
    message: "Rooms retrieved successfully",
    data: rooms,
    success: true,
  });
}
