// // // import WalletTransaction from "../db/models/walletTransaction";
// // // import DirectSale from "../db/models/directSale";
// // // import BookingPayment from "../db/models/bookingPayment";
// // // import Booking from "../db/models/booking";
// // // import cashDrawerService from "./cashDrawer.service";

// // // // Never runs cash-drawer logic synchronously inside the wallet
// // // // transaction's own lifecycle - registers via the outer transaction's
// // // // afterCommit hook instead (when one exists), so a recharge's own DB
// // // // connection is released and its HTTP response returned BEFORE the
// // // // drawer update even starts. Combined with the in-process
// // // // serialization inside cashDrawer.service.ts (applyCashMovement), a
// // // // burst of near-simultaneous cash recharges at one branch can never
// // // // hold multiple overlapping DB connections/locks against the same
// // // // balance row.
// // // export function registerCashDrawerHooks() {
// // //   WalletTransaction.addHook(
// // //     "afterCreate",
// // //     "cashDrawerCapture",
// // //     (tx: WalletTransaction, options: any) => {
// // //       const payload = {
// // //         id: tx.id,
// // //         tenantId: tx.tenantId,
// // //         locationId: tx.locationId,
// // //         type: tx.type,
// // //         paymentMode: tx.paymentMode,
// // //         finalAmount: tx.finalAmount,
// // //         isReversed: tx.isReversed,
// // //         cashierId: tx.cashierId,
// // //       };

// // //       const capture = () =>
// // //         cashDrawerService
// // //           .recordCashSaleFromTransaction(payload)
// // //           .catch((err) =>
// // //             console.error("[CashDrawer] afterCommit capture failed:", err),
// // //           );

// // //       if (options?.transaction) {
// // //         options.transaction.afterCommit(capture);
// // //       } else {
// // //         capture();
// // //       }
// // //       // Deliberately NOT returning/awaiting this - the hook itself
// // //       // must resolve immediately so Sequelize's afterCreate lifecycle
// // //       // (and the outer recharge transaction/response) is never held
// // //       // up by cash-drawer work.
// // //     },
// // //   );

// // //   // Handles two edge cases after a transaction already exists:
// // //   // reversal (isReversed flips true), and payment-mode correction
// // //   // (CASH<->non-CASH edit) - same afterCommit deferral applies here.
// // //   WalletTransaction.addHook(
// // //     "afterUpdate",
// // //     "cashDrawerReconcile",
// // //     (tx: WalletTransaction, options: any) => {
// // //       const changed = tx.changed() || [];
// // //       const previousMode = (tx as any)._previousDataValues?.paymentMode;

// // //       const run = () => {
// // //         if (changed.includes("isReversed") && tx.isReversed) {
// // //           cashDrawerService
// // //             .reverseCashSaleForTransaction(tx.id, tx.paymentModeEditedBy)
// // //             .catch((err) =>
// // //               console.error("[CashDrawer] reversal failed:", err),
// // //             );
// // //           return;
// // //         }

// // //         if (changed.includes("paymentMode")) {
// // //           const isRevenueType =
// // //             tx.type === "recharge" || tx.type === "reissue_fee";
// // //           if (!isRevenueType || tx.isReversed) return;

// // //           if (previousMode === "CASH" && tx.paymentMode !== "CASH") {
// // //             cashDrawerService
// // //               .reverseCashSaleForTransaction(tx.id, tx.paymentModeEditedBy)
// // //               .catch((err) =>
// // //                 console.error("[CashDrawer] mode-change reversal failed:", err),
// // //               );
// // //           } else if (previousMode !== "CASH" && tx.paymentMode === "CASH") {
// // //             cashDrawerService
// // //               .recordCashSaleFromTransaction({
// // //                 id: tx.id,
// // //                 tenantId: tx.tenantId,
// // //                 locationId: tx.locationId,
// // //                 type: tx.type,
// // //                 paymentMode: tx.paymentMode,
// // //                 finalAmount: tx.finalAmount,
// // //                 isReversed: tx.isReversed,
// // //                 cashierId: tx.paymentModeEditedBy,
// // //               })
// // //               .catch((err) =>
// // //                 console.error("[CashDrawer] mode-change capture failed:", err),
// // //               );
// // //           }
// // //         }
// // //       };

// // //       if (options?.transaction) {
// // //         options.transaction.afterCommit(run);
// // //       } else {
// // //         run();
// // //       }
// // //     },
// // //   );

// // //   // ══════════════════════════════════════════════════════════════
// // //   // NEW (Phase B) - direct sales. A prize or inventory item sold for
// // //   // cash used to never touch the drawer at all; createDirectSale()
// // //   // has no cash-drawer call anywhere in it today (confirmed directly
// // //   // before writing this). No reversal hook here - directSale.service.ts
// // //   // has no void/edit path to react to yet (see the note on
// // //   // recordCashForDirectSale in cashDrawer.service.ts).
// // //   // ══════════════════════════════════════════════════════════════
// // //   DirectSale.addHook(
// // //     "afterCreate",
// // //     "cashDrawerCaptureDirectSale",
// // //     (sale: DirectSale, options: any) => {
// // //       const payload = {
// // //         id: sale.id,
// // //         tenantId: sale.tenantId,
// // //         locationId: sale.locationId,
// // //         paymentMode: sale.paymentMode,
// // //         totalAmount: sale.totalAmount,
// // //         cashierId: sale.cashierId,
// // //       };

// // //       const capture = () =>
// // //         cashDrawerService
// // //           .recordCashForDirectSale(payload)
// // //           .catch((err) =>
// // //             console.error(
// // //               "[CashDrawer] direct sale afterCommit capture failed:",
// // //               err,
// // //             ),
// // //           );

// // //       if (options?.transaction) {
// // //         options.transaction.afterCommit(capture);
// // //       } else {
// // //         capture();
// // //       }
// // //     },
// // //   );

// // //   // ══════════════════════════════════════════════════════════════
// // //   // NEW (Phase B) - booking payments (party advances/balances). A
// // //   // cash payment recorded via booking.service.ts's recordPayment()
// // //   // used to never touch the drawer at all; same gap on
// // //   // editPaymentTender()'s tender correction. BookingPayment itself
// // //   // has no locationId column (only bookingId), so the Booking row is
// // //   // looked up here to get it - a small extra query, but it only ever
// // //   // runs after the triggering transaction has already committed, so
// // //   // it adds no latency to the booking request itself.
// // //   // ══════════════════════════════════════════════════════════════
// // //   BookingPayment.addHook(
// // //     "afterCreate",
// // //     "cashDrawerCaptureBooking",
// // //     (payment: BookingPayment, options: any) => {
// // //       const capture = async () => {
// // //         try {
// // //           const booking = await Booking.findByPk(payment.bookingId);
// // //           if (!booking) return;
// // //           await cashDrawerService.recordCashForBookingPayment({
// // //             id: payment.id,
// // //             tenantId: payment.tenantId,
// // //             locationId: booking.locationId,
// // //             tender: payment.tender,
// // //             amount: payment.amount,
// // //             recordedBy: payment.recordedBy,
// // //             guestName: (booking as any).guestName,
// // //           });
// // //         } catch (err) {
// // //           console.error(
// // //             "[CashDrawer] booking payment afterCommit capture failed:",
// // //             err,
// // //           );
// // //         }
// // //       };

// // //       if (options?.transaction) {
// // //         options.transaction.afterCommit(capture);
// // //       } else {
// // //         capture();
// // //       }
// // //     },
// // //   );

// // //   BookingPayment.addHook(
// // //     "afterUpdate",
// // //     "cashDrawerReconcileBooking",
// // //     (payment: BookingPayment, options: any) => {
// // //       const changed = payment.changed() || [];
// // //       if (!changed.includes("tender")) return;
// // //       const previousTender = (payment as any)._previousDataValues?.tender;

// // //       const run = async () => {
// // //         try {
// // //           const booking = await Booking.findByPk(payment.bookingId);
// // //           if (!booking) return;
// // //           await cashDrawerService.reconcileBookingPaymentTenderChange({
// // //             id: payment.id,
// // //             tenantId: payment.tenantId,
// // //             locationId: booking.locationId,
// // //             amount: payment.amount,
// // //             previousTender,
// // //             newTender: payment.tender,
// // //             performedBy: payment.tenderEditedBy,
// // //           });
// // //         } catch (err) {
// // //           console.error(
// // //             "[CashDrawer] booking payment tender reconcile failed:",
// // //             err,
// // //           );
// // //         }
// // //       };

// // //       if (options?.transaction) {
// // //         options.transaction.afterCommit(run);
// // //       } else {
// // //         run();
// // //       }
// // //     },
// // //   );
// // // }

// // // import WalletTransaction from "../db/models/walletTransaction";
// // // import DirectSale from "../db/models/directSale";
// // // import BookingPayment from "../db/models/bookingPayment";
// // // import Booking from "../db/models/booking";
// // // import cashDrawerService from "./cashDrawer.service";

// // // // Never runs cash-drawer logic synchronously inside the wallet
// // // // transaction's own lifecycle - registers via the outer transaction's
// // // // afterCommit hook instead (when one exists), so a recharge's own DB
// // // // connection is released and its HTTP response returned BEFORE the
// // // // drawer update even starts. Combined with the in-process
// // // // serialization inside cashDrawer.service.ts (applyCashMovement), a
// // // // burst of near-simultaneous cash recharges at one branch can never
// // // // hold multiple overlapping DB connections/locks against the same
// // // // balance row.
// // // export function registerCashDrawerHooks() {
// // //   WalletTransaction.addHook(
// // //     "afterCreate",
// // //     "cashDrawerCapture",
// // //     (tx: WalletTransaction, options: any) => {
// // //       const payload = {
// // //         id: tx.id,
// // //         tenantId: tx.tenantId,
// // //         locationId: tx.locationId,
// // //         type: tx.type,
// // //         paymentMode: tx.paymentMode,
// // //         finalAmount: tx.finalAmount,
// // //         isReversed: tx.isReversed,
// // //         cashierId: tx.cashierId,
// // //       };

// // //       const capture = () =>
// // //         cashDrawerService
// // //           .recordCashSaleFromTransaction(payload)
// // //           .catch((err) =>
// // //             console.error("[CashDrawer] afterCommit capture failed:", err),
// // //           );

// // //       if (options?.transaction) {
// // //         options.transaction.afterCommit(capture);
// // //       } else {
// // //         capture();
// // //       }
// // //       // Deliberately NOT returning/awaiting this - the hook itself
// // //       // must resolve immediately so Sequelize's afterCreate lifecycle
// // //       // (and the outer recharge transaction/response) is never held
// // //       // up by cash-drawer work.
// // //     },
// // //   );

// // //   // Handles two edge cases after a transaction already exists:
// // //   // reversal (isReversed flips true), and payment-mode correction
// // //   // (CASH<->non-CASH edit) - same afterCommit deferral applies here.
// // //   WalletTransaction.addHook(
// // //     "afterUpdate",
// // //     "cashDrawerReconcile",
// // //     (tx: WalletTransaction, options: any) => {
// // //       const changed = tx.changed() || [];
// // //       const previousMode = (tx as any)._previousDataValues?.paymentMode;

// // //       const run = () => {
// // //         if (changed.includes("isReversed") && tx.isReversed) {
// // //           cashDrawerService
// // //             .reverseCashSaleForTransaction(tx.id, tx.paymentModeEditedBy)
// // //             .catch((err) =>
// // //               console.error("[CashDrawer] reversal failed:", err),
// // //             );
// // //           return;
// // //         }

// // //         if (changed.includes("paymentMode")) {
// // //           const isRevenueType =
// // //             tx.type === "recharge" || tx.type === "reissue_fee";
// // //           if (!isRevenueType || tx.isReversed) return;

// // //           if (previousMode === "CASH" && tx.paymentMode !== "CASH") {
// // //             cashDrawerService
// // //               .reverseCashSaleForTransaction(tx.id, tx.paymentModeEditedBy)
// // //               .catch((err) =>
// // //                 console.error("[CashDrawer] mode-change reversal failed:", err),
// // //               );
// // //           } else if (previousMode !== "CASH" && tx.paymentMode === "CASH") {
// // //             cashDrawerService
// // //               .recordCashSaleFromTransaction({
// // //                 id: tx.id,
// // //                 tenantId: tx.tenantId,
// // //                 locationId: tx.locationId,
// // //                 type: tx.type,
// // //                 paymentMode: tx.paymentMode,
// // //                 finalAmount: tx.finalAmount,
// // //                 isReversed: tx.isReversed,
// // //                 cashierId: tx.paymentModeEditedBy,
// // //               })
// // //               .catch((err) =>
// // //                 console.error("[CashDrawer] mode-change capture failed:", err),
// // //               );
// // //           }
// // //         }
// // //       };

// // //       if (options?.transaction) {
// // //         options.transaction.afterCommit(run);
// // //       } else {
// // //         run();
// // //       }
// // //     },
// // //   );

// // //   // ══════════════════════════════════════════════════════════════
// // //   // NEW (Phase B) - direct sales. A prize or inventory item sold for
// // //   // cash used to never touch the drawer at all; createDirectSale()
// // //   // has no cash-drawer call anywhere in it today (confirmed directly
// // //   // before writing this). No reversal hook here - directSale.service.ts
// // //   // has no void/edit path to react to yet (see the note on
// // //   // recordCashForDirectSale in cashDrawer.service.ts).
// // //   // ══════════════════════════════════════════════════════════════
// // //   DirectSale.addHook(
// // //     "afterCreate",
// // //     "cashDrawerCaptureDirectSale",
// // //     (sale: DirectSale, options: any) => {
// // //       const payload = {
// // //         id: sale.id,
// // //         tenantId: sale.tenantId,
// // //         locationId: sale.locationId,
// // //         paymentMode: sale.paymentMode,
// // //         totalAmount: sale.totalAmount,
// // //         cashierId: sale.cashierId,
// // //       };

// // //       const capture = () =>
// // //         cashDrawerService
// // //           .recordCashForDirectSale(payload)
// // //           .catch((err) =>
// // //             console.error(
// // //               "[CashDrawer] direct sale afterCommit capture failed:",
// // //               err,
// // //             ),
// // //           );

// // //       if (options?.transaction) {
// // //         options.transaction.afterCommit(capture);
// // //       } else {
// // //         capture();
// // //       }
// // //     },
// // //   );

// // //   // ══════════════════════════════════════════════════════════════
// // //   // NEW (Phase B) - booking payments (party advances/balances). A
// // //   // cash payment recorded via booking.service.ts's recordPayment()
// // //   // used to never touch the drawer at all; same gap on
// // //   // editPaymentTender()'s tender correction. BookingPayment itself
// // //   // has no locationId column (only bookingId), so the Booking row is
// // //   // looked up here to get it - a small extra query, but it only ever
// // //   // runs after the triggering transaction has already committed, so
// // //   // it adds no latency to the booking request itself.
// // //   // ══════════════════════════════════════════════════════════════
// // //   BookingPayment.addHook(
// // //     "afterCreate",
// // //     "cashDrawerCaptureBooking",
// // //     (payment: BookingPayment, options: any) => {
// // //       const capture = async () => {
// // //         try {
// // //           const booking = await Booking.findByPk(payment.bookingId);
// // //           if (!booking) return;
// // //           await cashDrawerService.recordCashForBookingPayment({
// // //             id: payment.id,
// // //             tenantId: payment.tenantId,
// // //             locationId: booking.locationId,
// // //             tender: payment.tender,
// // //             amount: payment.amount,
// // //             recordedBy: payment.recordedBy,
// // //           });
// // //         } catch (err) {
// // //           console.error(
// // //             "[CashDrawer] booking payment afterCommit capture failed:",
// // //             err,
// // //           );
// // //         }
// // //       };

// // //       if (options?.transaction) {
// // //         options.transaction.afterCommit(capture);
// // //       } else {
// // //         capture();
// // //       }
// // //     },
// // //   );

// // //   BookingPayment.addHook(
// // //     "afterUpdate",
// // //     "cashDrawerReconcileBooking",
// // //     (payment: BookingPayment, options: any) => {
// // //       const changed = payment.changed() || [];
// // //       if (!changed.includes("tender")) return;
// // //       const previousTender = (payment as any)._previousDataValues?.tender;

// // //       const run = async () => {
// // //         try {
// // //           const booking = await Booking.findByPk(payment.bookingId);
// // //           if (!booking) return;
// // //           await cashDrawerService.reconcileBookingPaymentTenderChange({
// // //             id: payment.id,
// // //             tenantId: payment.tenantId,
// // //             locationId: booking.locationId,
// // //             amount: payment.amount,
// // //             previousTender,
// // //             newTender: payment.tender,
// // //             performedBy: payment.tenderEditedBy,
// // //           });
// // //         } catch (err) {
// // //           console.error(
// // //             "[CashDrawer] booking payment tender reconcile failed:",
// // //             err,
// // //           );
// // //         }
// // //       };

// // //       if (options?.transaction) {
// // //         options.transaction.afterCommit(run);
// // //       } else {
// // //         run();
// // //       }
// // //     },
// // //   );
// // // }

// // import WalletTransaction from "../db/models/walletTransaction";
// // import DirectSale from "../db/models/directSale";
// // import BookingPayment from "../db/models/bookingPayment";
// // import Booking from "../db/models/booking";
// // import cashDrawerService from "./cashDrawer.service";

// // // Never runs cash-drawer logic synchronously inside the wallet
// // // transaction's own lifecycle - registers via the outer transaction's
// // // afterCommit hook instead (when one exists), so a recharge's own DB
// // // connection is released and its HTTP response returned BEFORE the
// // // drawer update even starts. Combined with the in-process
// // // serialization inside cashDrawer.service.ts (applyCashMovement), a
// // // burst of near-simultaneous cash recharges at one branch can never
// // // hold multiple overlapping DB connections/locks against the same
// // // balance row.
// // export function registerCashDrawerHooks() {
// //   WalletTransaction.addHook(
// //     "afterCreate",
// //     "cashDrawerCapture",
// //     (tx: WalletTransaction, options: any) => {
// //       const payload = {
// //         id: tx.id,
// //         tenantId: tx.tenantId,
// //         locationId: tx.locationId,
// //         type: tx.type,
// //         paymentMode: tx.paymentMode,
// //         finalAmount: tx.finalAmount,
// //         isReversed: tx.isReversed,
// //         cashierId: tx.cashierId,
// //       };

// //       const capture = () =>
// //         cashDrawerService
// //           .recordCashSaleFromTransaction(payload)
// //           .catch((err) =>
// //             console.error("[CashDrawer] afterCommit capture failed:", err),
// //           );

// //       if (options?.transaction) {
// //         options.transaction.afterCommit(capture);
// //       } else {
// //         capture();
// //       }
// //       // Deliberately NOT returning/awaiting this - the hook itself
// //       // must resolve immediately so Sequelize's afterCreate lifecycle
// //       // (and the outer recharge transaction/response) is never held
// //       // up by cash-drawer work.
// //     },
// //   );

// //   // Handles two edge cases after a transaction already exists:
// //   // reversal (isReversed flips true), and payment-mode correction
// //   // (CASH<->non-CASH edit) - same afterCommit deferral applies here.
// //   WalletTransaction.addHook(
// //     "afterUpdate",
// //     "cashDrawerReconcile",
// //     (tx: WalletTransaction, options: any) => {
// //       const changed = tx.changed() || [];
// //       const previousMode = (tx as any)._previousDataValues?.paymentMode;

// //       const run = () => {
// //         if (changed.includes("isReversed") && tx.isReversed) {
// //           cashDrawerService
// //             .reverseCashSaleForTransaction(tx.id, tx.paymentModeEditedBy)
// //             .catch((err) =>
// //               console.error("[CashDrawer] reversal failed:", err),
// //             );
// //           return;
// //         }

// //         if (changed.includes("paymentMode")) {
// //           const isRevenueType =
// //             tx.type === "recharge" || tx.type === "reissue_fee";
// //           if (!isRevenueType || tx.isReversed) return;

// //           if (previousMode === "CASH" && tx.paymentMode !== "CASH") {
// //             cashDrawerService
// //               .reverseCashSaleForTransaction(tx.id, tx.paymentModeEditedBy)
// //               .catch((err) =>
// //                 console.error("[CashDrawer] mode-change reversal failed:", err),
// //               );
// //           } else if (previousMode !== "CASH" && tx.paymentMode === "CASH") {
// //             cashDrawerService
// //               .recordCashSaleFromTransaction({
// //                 id: tx.id,
// //                 tenantId: tx.tenantId,
// //                 locationId: tx.locationId,
// //                 type: tx.type,
// //                 paymentMode: tx.paymentMode,
// //                 finalAmount: tx.finalAmount,
// //                 isReversed: tx.isReversed,
// //                 cashierId: tx.paymentModeEditedBy,
// //               })
// //               .catch((err) =>
// //                 console.error("[CashDrawer] mode-change capture failed:", err),
// //               );
// //           }
// //         }
// //       };

// //       if (options?.transaction) {
// //         options.transaction.afterCommit(run);
// //       } else {
// //         run();
// //       }
// //     },
// //   );

// //   // ══════════════════════════════════════════════════════════════
// //   // NEW (Phase B) - direct sales. A prize or inventory item sold for
// //   // cash used to never touch the drawer at all; createDirectSale()
// //   // has no cash-drawer call anywhere in it today (confirmed directly
// //   // before writing this). The only later change a direct sale can get is a
// //   // payment-mode correction (directSale.service.ts editPaymentMode); that is
// //   // handled by the afterUpdate hook just above. There is no void/delete path.
// //   // ══════════════════════════════════════════════════════════════
// //   // NEW - the payment mode of a direct sale was corrected afterwards
// //   // (directSale.service.ts editPaymentMode). Move the cash in/out of the
// //   // drawer to match.
// //   DirectSale.addHook(
// //     "afterUpdate",
// //     "cashDrawerReconcileDirectSale",
// //     (sale: DirectSale, options: any) => {
// //       const changed = sale.changed() || [];
// //       if (!changed.includes("paymentMode")) return;
// //       const previousMode = (sale as any)._previousDataValues?.paymentMode;

// //       const run = () =>
// //         cashDrawerService
// //           .reconcileDirectSaleModeChange({
// //             id: sale.id,
// //             tenantId: sale.tenantId,
// //             locationId: sale.locationId,
// //             totalAmount: sale.totalAmount,
// //             previousMode,
// //             newMode: sale.paymentMode,
// //             performedBy: sale.paymentModeEditedBy ?? null,
// //           })
// //           .catch((err) =>
// //             console.error("[CashDrawer] direct sale reconcile failed:", err),
// //           );

// //       if (options?.transaction) {
// //         options.transaction.afterCommit(run);
// //       } else {
// //         run();
// //       }
// //     },
// //   );

// //   DirectSale.addHook(
// //     "afterCreate",
// //     "cashDrawerCaptureDirectSale",
// //     (sale: DirectSale, options: any) => {
// //       const payload = {
// //         id: sale.id,
// //         tenantId: sale.tenantId,
// //         locationId: sale.locationId,
// //         paymentMode: sale.paymentMode,
// //         totalAmount: sale.totalAmount,
// //         cashierId: sale.cashierId,
// //       };

// //       const capture = () =>
// //         cashDrawerService
// //           .recordCashForDirectSale(payload)
// //           .catch((err) =>
// //             console.error(
// //               "[CashDrawer] direct sale afterCommit capture failed:",
// //               err,
// //             ),
// //           );

// //       if (options?.transaction) {
// //         options.transaction.afterCommit(capture);
// //       } else {
// //         capture();
// //       }
// //     },
// //   );

// //   // ══════════════════════════════════════════════════════════════
// //   // NEW (Phase B) - booking payments (party advances/balances). A
// //   // cash payment recorded via booking.service.ts's recordPayment()
// //   // used to never touch the drawer at all; same gap on
// //   // editPaymentTender()'s tender correction. BookingPayment itself
// //   // has no locationId column (only bookingId), so the Booking row is
// //   // looked up here to get it - a small extra query, but it only ever
// //   // runs after the triggering transaction has already committed, so
// //   // it adds no latency to the booking request itself.
// //   // ══════════════════════════════════════════════════════════════
// //   BookingPayment.addHook(
// //     "afterCreate",
// //     "cashDrawerCaptureBooking",
// //     (payment: BookingPayment, options: any) => {
// //       const capture = async () => {
// //         try {
// //           const booking = await Booking.findByPk(payment.bookingId);
// //           if (!booking) return;
// //           await cashDrawerService.recordCashForBookingPayment({
// //             id: payment.id,
// //             tenantId: payment.tenantId,
// //             locationId: booking.locationId,
// //             tender: payment.tender,
// //             amount: payment.amount,
// //             recordedBy: payment.recordedBy,
// //             guestName: (booking as any).guestName,
// //           });
// //         } catch (err) {
// //           console.error(
// //             "[CashDrawer] booking payment afterCommit capture failed:",
// //             err,
// //           );
// //         }
// //       };

// //       if (options?.transaction) {
// //         options.transaction.afterCommit(capture);
// //       } else {
// //         capture();
// //       }
// //     },
// //   );

// //   BookingPayment.addHook(
// //     "afterUpdate",
// //     "cashDrawerReconcileBooking",
// //     (payment: BookingPayment, options: any) => {
// //       const changed = payment.changed() || [];
// //       if (!changed.includes("tender")) return;
// //       const previousTender = (payment as any)._previousDataValues?.tender;

// //       const run = async () => {
// //         try {
// //           const booking = await Booking.findByPk(payment.bookingId);
// //           if (!booking) return;
// //           await cashDrawerService.reconcileBookingPaymentTenderChange({
// //             id: payment.id,
// //             tenantId: payment.tenantId,
// //             locationId: booking.locationId,
// //             amount: payment.amount,
// //             previousTender,
// //             newTender: payment.tender,
// //             performedBy: payment.tenderEditedBy,
// //           });
// //         } catch (err) {
// //           console.error(
// //             "[CashDrawer] booking payment tender reconcile failed:",
// //             err,
// //           );
// //         }
// //       };

// //       if (options?.transaction) {
// //         options.transaction.afterCommit(run);
// //       } else {
// //         run();
// //       }
// //     },
// //   );
// // }

// // import WalletTransaction from "../db/models/walletTransaction";
// // import DirectSale from "../db/models/directSale";
// // import BookingPayment from "../db/models/bookingPayment";
// // import Booking from "../db/models/booking";
// // import cashDrawerService from "./cashDrawer.service";

// // // Never runs cash-drawer logic synchronously inside the wallet
// // // transaction's own lifecycle - registers via the outer transaction's
// // // afterCommit hook instead (when one exists), so a recharge's own DB
// // // connection is released and its HTTP response returned BEFORE the
// // // drawer update even starts. Combined with the in-process
// // // serialization inside cashDrawer.service.ts (applyCashMovement), a
// // // burst of near-simultaneous cash recharges at one branch can never
// // // hold multiple overlapping DB connections/locks against the same
// // // balance row.
// // export function registerCashDrawerHooks() {
// //   WalletTransaction.addHook(
// //     "afterCreate",
// //     "cashDrawerCapture",
// //     (tx: WalletTransaction, options: any) => {
// //       const payload = {
// //         id: tx.id,
// //         tenantId: tx.tenantId,
// //         locationId: tx.locationId,
// //         type: tx.type,
// //         paymentMode: tx.paymentMode,
// //         finalAmount: tx.finalAmount,
// //         isReversed: tx.isReversed,
// //         cashierId: tx.cashierId,
// //       };

// //       const capture = () =>
// //         cashDrawerService
// //           .recordCashSaleFromTransaction(payload)
// //           .catch((err) =>
// //             console.error("[CashDrawer] afterCommit capture failed:", err),
// //           );

// //       if (options?.transaction) {
// //         options.transaction.afterCommit(capture);
// //       } else {
// //         capture();
// //       }
// //       // Deliberately NOT returning/awaiting this - the hook itself
// //       // must resolve immediately so Sequelize's afterCreate lifecycle
// //       // (and the outer recharge transaction/response) is never held
// //       // up by cash-drawer work.
// //     },
// //   );

// //   // Handles two edge cases after a transaction already exists:
// //   // reversal (isReversed flips true), and payment-mode correction
// //   // (CASH<->non-CASH edit) - same afterCommit deferral applies here.
// //   WalletTransaction.addHook(
// //     "afterUpdate",
// //     "cashDrawerReconcile",
// //     (tx: WalletTransaction, options: any) => {
// //       const changed = tx.changed() || [];
// //       const previousMode = (tx as any)._previousDataValues?.paymentMode;

// //       const run = () => {
// //         if (changed.includes("isReversed") && tx.isReversed) {
// //           cashDrawerService
// //             .reverseCashSaleForTransaction(tx.id, tx.paymentModeEditedBy)
// //             .catch((err) =>
// //               console.error("[CashDrawer] reversal failed:", err),
// //             );
// //           return;
// //         }

// //         if (changed.includes("paymentMode")) {
// //           const isRevenueType =
// //             tx.type === "recharge" || tx.type === "reissue_fee";
// //           if (!isRevenueType || tx.isReversed) return;

// //           if (previousMode === "CASH" && tx.paymentMode !== "CASH") {
// //             cashDrawerService
// //               .reverseCashSaleForTransaction(tx.id, tx.paymentModeEditedBy)
// //               .catch((err) =>
// //                 console.error("[CashDrawer] mode-change reversal failed:", err),
// //               );
// //           } else if (previousMode !== "CASH" && tx.paymentMode === "CASH") {
// //             cashDrawerService
// //               .recordCashSaleFromTransaction({
// //                 id: tx.id,
// //                 tenantId: tx.tenantId,
// //                 locationId: tx.locationId,
// //                 type: tx.type,
// //                 paymentMode: tx.paymentMode,
// //                 finalAmount: tx.finalAmount,
// //                 isReversed: tx.isReversed,
// //                 cashierId: tx.paymentModeEditedBy,
// //               })
// //               .catch((err) =>
// //                 console.error("[CashDrawer] mode-change capture failed:", err),
// //               );
// //           }
// //         }
// //       };

// //       if (options?.transaction) {
// //         options.transaction.afterCommit(run);
// //       } else {
// //         run();
// //       }
// //     },
// //   );

// //   // ══════════════════════════════════════════════════════════════
// //   // NEW (Phase B) - direct sales. A prize or inventory item sold for
// //   // cash used to never touch the drawer at all; createDirectSale()
// //   // has no cash-drawer call anywhere in it today (confirmed directly
// //   // before writing this). No reversal hook here - directSale.service.ts
// //   // has no void/edit path to react to yet (see the note on
// //   // recordCashForDirectSale in cashDrawer.service.ts).
// //   // ══════════════════════════════════════════════════════════════
// //   DirectSale.addHook(
// //     "afterCreate",
// //     "cashDrawerCaptureDirectSale",
// //     (sale: DirectSale, options: any) => {
// //       const payload = {
// //         id: sale.id,
// //         tenantId: sale.tenantId,
// //         locationId: sale.locationId,
// //         paymentMode: sale.paymentMode,
// //         totalAmount: sale.totalAmount,
// //         cashierId: sale.cashierId,
// //       };

// //       const capture = () =>
// //         cashDrawerService
// //           .recordCashForDirectSale(payload)
// //           .catch((err) =>
// //             console.error(
// //               "[CashDrawer] direct sale afterCommit capture failed:",
// //               err,
// //             ),
// //           );

// //       if (options?.transaction) {
// //         options.transaction.afterCommit(capture);
// //       } else {
// //         capture();
// //       }
// //     },
// //   );

// //   // ══════════════════════════════════════════════════════════════
// //   // NEW (Phase B) - booking payments (party advances/balances). A
// //   // cash payment recorded via booking.service.ts's recordPayment()
// //   // used to never touch the drawer at all; same gap on
// //   // editPaymentTender()'s tender correction. BookingPayment itself
// //   // has no locationId column (only bookingId), so the Booking row is
// //   // looked up here to get it - a small extra query, but it only ever
// //   // runs after the triggering transaction has already committed, so
// //   // it adds no latency to the booking request itself.
// //   // ══════════════════════════════════════════════════════════════
// //   BookingPayment.addHook(
// //     "afterCreate",
// //     "cashDrawerCaptureBooking",
// //     (payment: BookingPayment, options: any) => {
// //       const capture = async () => {
// //         try {
// //           const booking = await Booking.findByPk(payment.bookingId);
// //           if (!booking) return;
// //           await cashDrawerService.recordCashForBookingPayment({
// //             id: payment.id,
// //             tenantId: payment.tenantId,
// //             locationId: booking.locationId,
// //             tender: payment.tender,
// //             amount: payment.amount,
// //             recordedBy: payment.recordedBy,
// //             guestName: (booking as any).guestName,
// //           });
// //         } catch (err) {
// //           console.error(
// //             "[CashDrawer] booking payment afterCommit capture failed:",
// //             err,
// //           );
// //         }
// //       };

// //       if (options?.transaction) {
// //         options.transaction.afterCommit(capture);
// //       } else {
// //         capture();
// //       }
// //     },
// //   );

// //   BookingPayment.addHook(
// //     "afterUpdate",
// //     "cashDrawerReconcileBooking",
// //     (payment: BookingPayment, options: any) => {
// //       const changed = payment.changed() || [];
// //       if (!changed.includes("tender")) return;
// //       const previousTender = (payment as any)._previousDataValues?.tender;

// //       const run = async () => {
// //         try {
// //           const booking = await Booking.findByPk(payment.bookingId);
// //           if (!booking) return;
// //           await cashDrawerService.reconcileBookingPaymentTenderChange({
// //             id: payment.id,
// //             tenantId: payment.tenantId,
// //             locationId: booking.locationId,
// //             amount: payment.amount,
// //             previousTender,
// //             newTender: payment.tender,
// //             performedBy: payment.tenderEditedBy,
// //           });
// //         } catch (err) {
// //           console.error(
// //             "[CashDrawer] booking payment tender reconcile failed:",
// //             err,
// //           );
// //         }
// //       };

// //       if (options?.transaction) {
// //         options.transaction.afterCommit(run);
// //       } else {
// //         run();
// //       }
// //     },
// //   );
// // }

// // import WalletTransaction from "../db/models/walletTransaction";
// // import DirectSale from "../db/models/directSale";
// // import BookingPayment from "../db/models/bookingPayment";
// // import Booking from "../db/models/booking";
// // import cashDrawerService from "./cashDrawer.service";

// // // Never runs cash-drawer logic synchronously inside the wallet
// // // transaction's own lifecycle - registers via the outer transaction's
// // // afterCommit hook instead (when one exists), so a recharge's own DB
// // // connection is released and its HTTP response returned BEFORE the
// // // drawer update even starts. Combined with the in-process
// // // serialization inside cashDrawer.service.ts (applyCashMovement), a
// // // burst of near-simultaneous cash recharges at one branch can never
// // // hold multiple overlapping DB connections/locks against the same
// // // balance row.
// // export function registerCashDrawerHooks() {
// //   WalletTransaction.addHook(
// //     "afterCreate",
// //     "cashDrawerCapture",
// //     (tx: WalletTransaction, options: any) => {
// //       const payload = {
// //         id: tx.id,
// //         tenantId: tx.tenantId,
// //         locationId: tx.locationId,
// //         type: tx.type,
// //         paymentMode: tx.paymentMode,
// //         finalAmount: tx.finalAmount,
// //         isReversed: tx.isReversed,
// //         cashierId: tx.cashierId,
// //       };

// //       const capture = () =>
// //         cashDrawerService
// //           .recordCashSaleFromTransaction(payload)
// //           .catch((err) =>
// //             console.error("[CashDrawer] afterCommit capture failed:", err),
// //           );

// //       if (options?.transaction) {
// //         options.transaction.afterCommit(capture);
// //       } else {
// //         capture();
// //       }
// //       // Deliberately NOT returning/awaiting this - the hook itself
// //       // must resolve immediately so Sequelize's afterCreate lifecycle
// //       // (and the outer recharge transaction/response) is never held
// //       // up by cash-drawer work.
// //     },
// //   );

// //   // Handles two edge cases after a transaction already exists:
// //   // reversal (isReversed flips true), and payment-mode correction
// //   // (CASH<->non-CASH edit) - same afterCommit deferral applies here.
// //   WalletTransaction.addHook(
// //     "afterUpdate",
// //     "cashDrawerReconcile",
// //     (tx: WalletTransaction, options: any) => {
// //       const changed = tx.changed() || [];
// //       const previousMode = (tx as any)._previousDataValues?.paymentMode;

// //       const run = () => {
// //         if (changed.includes("isReversed") && tx.isReversed) {
// //           cashDrawerService
// //             .reverseCashSaleForTransaction(tx.id, tx.paymentModeEditedBy)
// //             .catch((err) =>
// //               console.error("[CashDrawer] reversal failed:", err),
// //             );
// //           return;
// //         }

// //         if (changed.includes("paymentMode")) {
// //           const isRevenueType =
// //             tx.type === "recharge" || tx.type === "reissue_fee";
// //           if (!isRevenueType || tx.isReversed) return;

// //           if (previousMode === "CASH" && tx.paymentMode !== "CASH") {
// //             cashDrawerService
// //               .reverseCashSaleForTransaction(tx.id, tx.paymentModeEditedBy)
// //               .catch((err) =>
// //                 console.error("[CashDrawer] mode-change reversal failed:", err),
// //               );
// //           } else if (previousMode !== "CASH" && tx.paymentMode === "CASH") {
// //             cashDrawerService
// //               .recordCashSaleFromTransaction({
// //                 id: tx.id,
// //                 tenantId: tx.tenantId,
// //                 locationId: tx.locationId,
// //                 type: tx.type,
// //                 paymentMode: tx.paymentMode,
// //                 finalAmount: tx.finalAmount,
// //                 isReversed: tx.isReversed,
// //                 cashierId: tx.paymentModeEditedBy,
// //               })
// //               .catch((err) =>
// //                 console.error("[CashDrawer] mode-change capture failed:", err),
// //               );
// //           }
// //         }
// //       };

// //       if (options?.transaction) {
// //         options.transaction.afterCommit(run);
// //       } else {
// //         run();
// //       }
// //     },
// //   );

// //   // ══════════════════════════════════════════════════════════════
// //   // NEW (Phase B) - direct sales. A prize or inventory item sold for
// //   // cash used to never touch the drawer at all; createDirectSale()
// //   // has no cash-drawer call anywhere in it today (confirmed directly
// //   // before writing this). No reversal hook here - directSale.service.ts
// //   // has no void/edit path to react to yet (see the note on
// //   // recordCashForDirectSale in cashDrawer.service.ts).
// //   // ══════════════════════════════════════════════════════════════
// //   DirectSale.addHook(
// //     "afterCreate",
// //     "cashDrawerCaptureDirectSale",
// //     (sale: DirectSale, options: any) => {
// //       const payload = {
// //         id: sale.id,
// //         tenantId: sale.tenantId,
// //         locationId: sale.locationId,
// //         paymentMode: sale.paymentMode,
// //         totalAmount: sale.totalAmount,
// //         cashierId: sale.cashierId,
// //       };

// //       const capture = () =>
// //         cashDrawerService
// //           .recordCashForDirectSale(payload)
// //           .catch((err) =>
// //             console.error(
// //               "[CashDrawer] direct sale afterCommit capture failed:",
// //               err,
// //             ),
// //           );

// //       if (options?.transaction) {
// //         options.transaction.afterCommit(capture);
// //       } else {
// //         capture();
// //       }
// //     },
// //   );

// //   // ══════════════════════════════════════════════════════════════
// //   // NEW (Phase B) - booking payments (party advances/balances). A
// //   // cash payment recorded via booking.service.ts's recordPayment()
// //   // used to never touch the drawer at all; same gap on
// //   // editPaymentTender()'s tender correction. BookingPayment itself
// //   // has no locationId column (only bookingId), so the Booking row is
// //   // looked up here to get it - a small extra query, but it only ever
// //   // runs after the triggering transaction has already committed, so
// //   // it adds no latency to the booking request itself.
// //   // ══════════════════════════════════════════════════════════════
// //   BookingPayment.addHook(
// //     "afterCreate",
// //     "cashDrawerCaptureBooking",
// //     (payment: BookingPayment, options: any) => {
// //       const capture = async () => {
// //         try {
// //           const booking = await Booking.findByPk(payment.bookingId);
// //           if (!booking) return;
// //           await cashDrawerService.recordCashForBookingPayment({
// //             id: payment.id,
// //             tenantId: payment.tenantId,
// //             locationId: booking.locationId,
// //             tender: payment.tender,
// //             amount: payment.amount,
// //             recordedBy: payment.recordedBy,
// //           });
// //         } catch (err) {
// //           console.error(
// //             "[CashDrawer] booking payment afterCommit capture failed:",
// //             err,
// //           );
// //         }
// //       };

// //       if (options?.transaction) {
// //         options.transaction.afterCommit(capture);
// //       } else {
// //         capture();
// //       }
// //     },
// //   );

// //   BookingPayment.addHook(
// //     "afterUpdate",
// //     "cashDrawerReconcileBooking",
// //     (payment: BookingPayment, options: any) => {
// //       const changed = payment.changed() || [];
// //       if (!changed.includes("tender")) return;
// //       const previousTender = (payment as any)._previousDataValues?.tender;

// //       const run = async () => {
// //         try {
// //           const booking = await Booking.findByPk(payment.bookingId);
// //           if (!booking) return;
// //           await cashDrawerService.reconcileBookingPaymentTenderChange({
// //             id: payment.id,
// //             tenantId: payment.tenantId,
// //             locationId: booking.locationId,
// //             amount: payment.amount,
// //             previousTender,
// //             newTender: payment.tender,
// //             performedBy: payment.tenderEditedBy,
// //           });
// //         } catch (err) {
// //           console.error(
// //             "[CashDrawer] booking payment tender reconcile failed:",
// //             err,
// //           );
// //         }
// //       };

// //       if (options?.transaction) {
// //         options.transaction.afterCommit(run);
// //       } else {
// //         run();
// //       }
// //     },
// //   );
// // }

// import WalletTransaction from "../db/models/walletTransaction";
// import DirectSale from "../db/models/directSale";
// import BookingPayment from "../db/models/bookingPayment";
// import Booking from "../db/models/booking";
// import cashDrawerService from "./cashDrawer.service";

// // Never runs cash-drawer logic synchronously inside the wallet
// // transaction's own lifecycle - registers via the outer transaction's
// // afterCommit hook instead (when one exists), so a recharge's own DB
// // connection is released and its HTTP response returned BEFORE the
// // drawer update even starts. Combined with the in-process
// // serialization inside cashDrawer.service.ts (applyCashMovement), a
// // burst of near-simultaneous cash recharges at one branch can never
// // hold multiple overlapping DB connections/locks against the same
// // balance row.
// export function registerCashDrawerHooks() {
//   WalletTransaction.addHook(
//     "afterCreate",
//     "cashDrawerCapture",
//     (tx: WalletTransaction, options: any) => {
//       const payload = {
//         id: tx.id,
//         tenantId: tx.tenantId,
//         locationId: tx.locationId,
//         type: tx.type,
//         paymentMode: tx.paymentMode,
//         finalAmount: tx.finalAmount,
//         isReversed: tx.isReversed,
//         cashierId: tx.cashierId,
//       };

//       const capture = () =>
//         cashDrawerService
//           .recordCashSaleFromTransaction(payload)
//           .catch((err) =>
//             console.error("[CashDrawer] afterCommit capture failed:", err),
//           );

//       if (options?.transaction) {
//         options.transaction.afterCommit(capture);
//       } else {
//         capture();
//       }
//       // Deliberately NOT returning/awaiting this - the hook itself
//       // must resolve immediately so Sequelize's afterCreate lifecycle
//       // (and the outer recharge transaction/response) is never held
//       // up by cash-drawer work.
//     },
//   );

//   // Handles two edge cases after a transaction already exists:
//   // reversal (isReversed flips true), and payment-mode correction
//   // (CASH<->non-CASH edit) - same afterCommit deferral applies here.
//   WalletTransaction.addHook(
//     "afterUpdate",
//     "cashDrawerReconcile",
//     (tx: WalletTransaction, options: any) => {
//       const changed = tx.changed() || [];
//       const previousMode = (tx as any)._previousDataValues?.paymentMode;

//       const run = () => {
//         if (changed.includes("isReversed") && tx.isReversed) {
//           cashDrawerService
//             .reverseCashSaleForTransaction(tx.id, tx.paymentModeEditedBy)
//             .catch((err) =>
//               console.error("[CashDrawer] reversal failed:", err),
//             );
//           return;
//         }

//         if (changed.includes("paymentMode")) {
//           const isRevenueType =
//             tx.type === "recharge" || tx.type === "reissue_fee";
//           if (!isRevenueType || tx.isReversed) return;

//           if (previousMode === "CASH" && tx.paymentMode !== "CASH") {
//             cashDrawerService
//               .reverseCashSaleForTransaction(tx.id, tx.paymentModeEditedBy)
//               .catch((err) =>
//                 console.error("[CashDrawer] mode-change reversal failed:", err),
//               );
//           } else if (previousMode !== "CASH" && tx.paymentMode === "CASH") {
//             cashDrawerService
//               .recordCashSaleFromTransaction({
//                 id: tx.id,
//                 tenantId: tx.tenantId,
//                 locationId: tx.locationId,
//                 type: tx.type,
//                 paymentMode: tx.paymentMode,
//                 finalAmount: tx.finalAmount,
//                 isReversed: tx.isReversed,
//                 cashierId: tx.paymentModeEditedBy,
//               })
//               .catch((err) =>
//                 console.error("[CashDrawer] mode-change capture failed:", err),
//               );
//           }
//         }
//       };

//       if (options?.transaction) {
//         options.transaction.afterCommit(run);
//       } else {
//         run();
//       }
//     },
//   );

//   // ══════════════════════════════════════════════════════════════
//   // NEW (Phase B) - direct sales. A prize or inventory item sold for
//   // cash used to never touch the drawer at all; createDirectSale()
//   // has no cash-drawer call anywhere in it today (confirmed directly
//   // before writing this). The only later change a direct sale can get is a
//   // payment-mode correction (directSale.service.ts editPaymentMode); that is
//   // handled by the afterUpdate hook just above. There is no void/delete path.
//   // ══════════════════════════════════════════════════════════════
//   // NEW - the payment mode of a direct sale was corrected afterwards
//   // (directSale.service.ts editPaymentMode). Move the cash in/out of the
//   // drawer to match.
//   DirectSale.addHook(
//     "afterUpdate",
//     "cashDrawerReconcileDirectSale",
//     (sale: DirectSale, options: any) => {
//       const changed = sale.changed() || [];
//       if (!changed.includes("paymentMode")) return;
//       const previousMode = (sale as any)._previousDataValues?.paymentMode;

//       const run = () =>
//         cashDrawerService
//           .reconcileDirectSaleModeChange({
//             id: sale.id,
//             tenantId: sale.tenantId,
//             locationId: sale.locationId,
//             totalAmount: sale.totalAmount,
//             previousMode,
//             newMode: sale.paymentMode,
//             performedBy: sale.paymentModeEditedBy ?? null,
//           })
//           .catch((err) =>
//             console.error("[CashDrawer] direct sale reconcile failed:", err),
//           );

//       if (options?.transaction) {
//         options.transaction.afterCommit(run);
//       } else {
//         run();
//       }
//     },
//   );

//   DirectSale.addHook(
//     "afterCreate",
//     "cashDrawerCaptureDirectSale",
//     (sale: DirectSale, options: any) => {
//       const payload = {
//         id: sale.id,
//         tenantId: sale.tenantId,
//         locationId: sale.locationId,
//         paymentMode: sale.paymentMode,
//         totalAmount: sale.totalAmount,
//         cashierId: sale.cashierId,
//       };

//       const capture = () =>
//         cashDrawerService
//           .recordCashForDirectSale(payload)
//           .catch((err) =>
//             console.error(
//               "[CashDrawer] direct sale afterCommit capture failed:",
//               err,
//             ),
//           );

//       if (options?.transaction) {
//         options.transaction.afterCommit(capture);
//       } else {
//         capture();
//       }
//     },
//   );

//   // ══════════════════════════════════════════════════════════════
//   // NEW (Phase B) - booking payments (party advances/balances). A
//   // cash payment recorded via booking.service.ts's recordPayment()
//   // used to never touch the drawer at all; same gap on
//   // editPaymentTender()'s tender correction. BookingPayment itself
//   // has no locationId column (only bookingId), so the Booking row is
//   // looked up here to get it - a small extra query, but it only ever
//   // runs after the triggering transaction has already committed, so
//   // it adds no latency to the booking request itself.
//   // ══════════════════════════════════════════════════════════════
//   BookingPayment.addHook(
//     "afterCreate",
//     "cashDrawerCaptureBooking",
//     (payment: BookingPayment, options: any) => {
//       // NEW (Phase 1) - a refund row's cash movement is posted by
//       // bookingRefund.service inside the same transaction; never twice.
//       if ((payment as any).kind === "refund") return;
//       const capture = async () => {
//         try {
//           const booking = await Booking.findByPk(payment.bookingId);
//           if (!booking) return;
//           await cashDrawerService.recordCashForBookingPayment({
//             id: payment.id,
//             tenantId: payment.tenantId,
//             locationId: booking.locationId,
//             tender: payment.tender,
//             amount: payment.amount,
//             recordedBy: payment.recordedBy,
//             guestName: (booking as any).guestName,
//           });
//         } catch (err) {
//           console.error(
//             "[CashDrawer] booking payment afterCommit capture failed:",
//             err,
//           );
//         }
//       };

//       if (options?.transaction) {
//         options.transaction.afterCommit(capture);
//       } else {
//         capture();
//       }
//     },
//   );

//   BookingPayment.addHook(
//     "afterUpdate",
//     "cashDrawerReconcileBooking",
//     (payment: BookingPayment, options: any) => {
//       if ((payment as any).kind === "refund") return;
//       const changed = payment.changed() || [];
//       if (!changed.includes("tender")) return;
//       const previousTender = (payment as any)._previousDataValues?.tender;

//       const run = async () => {
//         try {
//           const booking = await Booking.findByPk(payment.bookingId);
//           if (!booking) return;
//           await cashDrawerService.reconcileBookingPaymentTenderChange({
//             id: payment.id,
//             tenantId: payment.tenantId,
//             locationId: booking.locationId,
//             amount: payment.amount,
//             previousTender,
//             newTender: payment.tender,
//             performedBy: payment.tenderEditedBy,
//           });
//         } catch (err) {
//           console.error(
//             "[CashDrawer] booking payment tender reconcile failed:",
//             err,
//           );
//         }
//       };

//       if (options?.transaction) {
//         options.transaction.afterCommit(run);
//       } else {
//         run();
//       }
//     },
//   );
// }

// // import WalletTransaction from "../db/models/walletTransaction";
// // import DirectSale from "../db/models/directSale";
// // import BookingPayment from "../db/models/bookingPayment";
// // import Booking from "../db/models/booking";
// // import cashDrawerService from "./cashDrawer.service";

// // // Never runs cash-drawer logic synchronously inside the wallet
// // // transaction's own lifecycle - registers via the outer transaction's
// // // afterCommit hook instead (when one exists), so a recharge's own DB
// // // connection is released and its HTTP response returned BEFORE the
// // // drawer update even starts. Combined with the in-process
// // // serialization inside cashDrawer.service.ts (applyCashMovement), a
// // // burst of near-simultaneous cash recharges at one branch can never
// // // hold multiple overlapping DB connections/locks against the same
// // // balance row.
// // export function registerCashDrawerHooks() {
// //   WalletTransaction.addHook(
// //     "afterCreate",
// //     "cashDrawerCapture",
// //     (tx: WalletTransaction, options: any) => {
// //       const payload = {
// //         id: tx.id,
// //         tenantId: tx.tenantId,
// //         locationId: tx.locationId,
// //         type: tx.type,
// //         paymentMode: tx.paymentMode,
// //         finalAmount: tx.finalAmount,
// //         isReversed: tx.isReversed,
// //         cashierId: tx.cashierId,
// //       };

// //       const capture = () =>
// //         cashDrawerService
// //           .recordCashSaleFromTransaction(payload)
// //           .catch((err) =>
// //             console.error("[CashDrawer] afterCommit capture failed:", err),
// //           );

// //       if (options?.transaction) {
// //         options.transaction.afterCommit(capture);
// //       } else {
// //         capture();
// //       }
// //       // Deliberately NOT returning/awaiting this - the hook itself
// //       // must resolve immediately so Sequelize's afterCreate lifecycle
// //       // (and the outer recharge transaction/response) is never held
// //       // up by cash-drawer work.
// //     },
// //   );

// //   // Handles two edge cases after a transaction already exists:
// //   // reversal (isReversed flips true), and payment-mode correction
// //   // (CASH<->non-CASH edit) - same afterCommit deferral applies here.
// //   WalletTransaction.addHook(
// //     "afterUpdate",
// //     "cashDrawerReconcile",
// //     (tx: WalletTransaction, options: any) => {
// //       const changed = tx.changed() || [];
// //       const previousMode = (tx as any)._previousDataValues?.paymentMode;

// //       const run = () => {
// //         if (changed.includes("isReversed") && tx.isReversed) {
// //           cashDrawerService
// //             .reverseCashSaleForTransaction(tx.id, tx.paymentModeEditedBy)
// //             .catch((err) =>
// //               console.error("[CashDrawer] reversal failed:", err),
// //             );
// //           return;
// //         }

// //         if (changed.includes("paymentMode")) {
// //           const isRevenueType =
// //             tx.type === "recharge" || tx.type === "reissue_fee";
// //           if (!isRevenueType || tx.isReversed) return;

// //           if (previousMode === "CASH" && tx.paymentMode !== "CASH") {
// //             cashDrawerService
// //               .reverseCashSaleForTransaction(tx.id, tx.paymentModeEditedBy)
// //               .catch((err) =>
// //                 console.error("[CashDrawer] mode-change reversal failed:", err),
// //               );
// //           } else if (previousMode !== "CASH" && tx.paymentMode === "CASH") {
// //             cashDrawerService
// //               .recordCashSaleFromTransaction({
// //                 id: tx.id,
// //                 tenantId: tx.tenantId,
// //                 locationId: tx.locationId,
// //                 type: tx.type,
// //                 paymentMode: tx.paymentMode,
// //                 finalAmount: tx.finalAmount,
// //                 isReversed: tx.isReversed,
// //                 cashierId: tx.paymentModeEditedBy,
// //               })
// //               .catch((err) =>
// //                 console.error("[CashDrawer] mode-change capture failed:", err),
// //               );
// //           }
// //         }
// //       };

// //       if (options?.transaction) {
// //         options.transaction.afterCommit(run);
// //       } else {
// //         run();
// //       }
// //     },
// //   );

// //   // ══════════════════════════════════════════════════════════════
// //   // NEW (Phase B) - direct sales. A prize or inventory item sold for
// //   // cash used to never touch the drawer at all; createDirectSale()
// //   // has no cash-drawer call anywhere in it today (confirmed directly
// //   // before writing this). No reversal hook here - directSale.service.ts
// //   // has no void/edit path to react to yet (see the note on
// //   // recordCashForDirectSale in cashDrawer.service.ts).
// //   // ══════════════════════════════════════════════════════════════
// //   DirectSale.addHook(
// //     "afterCreate",
// //     "cashDrawerCaptureDirectSale",
// //     (sale: DirectSale, options: any) => {
// //       const payload = {
// //         id: sale.id,
// //         tenantId: sale.tenantId,
// //         locationId: sale.locationId,
// //         paymentMode: sale.paymentMode,
// //         totalAmount: sale.totalAmount,
// //         cashierId: sale.cashierId,
// //       };

// //       const capture = () =>
// //         cashDrawerService
// //           .recordCashForDirectSale(payload)
// //           .catch((err) =>
// //             console.error(
// //               "[CashDrawer] direct sale afterCommit capture failed:",
// //               err,
// //             ),
// //           );

// //       if (options?.transaction) {
// //         options.transaction.afterCommit(capture);
// //       } else {
// //         capture();
// //       }
// //     },
// //   );

// //   // ══════════════════════════════════════════════════════════════
// //   // NEW (Phase B) - booking payments (party advances/balances). A
// //   // cash payment recorded via booking.service.ts's recordPayment()
// //   // used to never touch the drawer at all; same gap on
// //   // editPaymentTender()'s tender correction. BookingPayment itself
// //   // has no locationId column (only bookingId), so the Booking row is
// //   // looked up here to get it - a small extra query, but it only ever
// //   // runs after the triggering transaction has already committed, so
// //   // it adds no latency to the booking request itself.
// //   // ══════════════════════════════════════════════════════════════
// //   BookingPayment.addHook(
// //     "afterCreate",
// //     "cashDrawerCaptureBooking",
// //     (payment: BookingPayment, options: any) => {
// //       const capture = async () => {
// //         try {
// //           const booking = await Booking.findByPk(payment.bookingId);
// //           if (!booking) return;
// //           await cashDrawerService.recordCashForBookingPayment({
// //             id: payment.id,
// //             tenantId: payment.tenantId,
// //             locationId: booking.locationId,
// //             tender: payment.tender,
// //             amount: payment.amount,
// //             recordedBy: payment.recordedBy,
// //             guestName: (booking as any).guestName,
// //           });
// //         } catch (err) {
// //           console.error(
// //             "[CashDrawer] booking payment afterCommit capture failed:",
// //             err,
// //           );
// //         }
// //       };

// //       if (options?.transaction) {
// //         options.transaction.afterCommit(capture);
// //       } else {
// //         capture();
// //       }
// //     },
// //   );

// //   BookingPayment.addHook(
// //     "afterUpdate",
// //     "cashDrawerReconcileBooking",
// //     (payment: BookingPayment, options: any) => {
// //       const changed = payment.changed() || [];
// //       if (!changed.includes("tender")) return;
// //       const previousTender = (payment as any)._previousDataValues?.tender;

// //       const run = async () => {
// //         try {
// //           const booking = await Booking.findByPk(payment.bookingId);
// //           if (!booking) return;
// //           await cashDrawerService.reconcileBookingPaymentTenderChange({
// //             id: payment.id,
// //             tenantId: payment.tenantId,
// //             locationId: booking.locationId,
// //             amount: payment.amount,
// //             previousTender,
// //             newTender: payment.tender,
// //             performedBy: payment.tenderEditedBy,
// //           });
// //         } catch (err) {
// //           console.error(
// //             "[CashDrawer] booking payment tender reconcile failed:",
// //             err,
// //           );
// //         }
// //       };

// //       if (options?.transaction) {
// //         options.transaction.afterCommit(run);
// //       } else {
// //         run();
// //       }
// //     },
// //   );
// // }

// // import WalletTransaction from "../db/models/walletTransaction";
// // import DirectSale from "../db/models/directSale";
// // import BookingPayment from "../db/models/bookingPayment";
// // import Booking from "../db/models/booking";
// // import cashDrawerService from "./cashDrawer.service";

// // // Never runs cash-drawer logic synchronously inside the wallet
// // // transaction's own lifecycle - registers via the outer transaction's
// // // afterCommit hook instead (when one exists), so a recharge's own DB
// // // connection is released and its HTTP response returned BEFORE the
// // // drawer update even starts. Combined with the in-process
// // // serialization inside cashDrawer.service.ts (applyCashMovement), a
// // // burst of near-simultaneous cash recharges at one branch can never
// // // hold multiple overlapping DB connections/locks against the same
// // // balance row.
// // export function registerCashDrawerHooks() {
// //   WalletTransaction.addHook(
// //     "afterCreate",
// //     "cashDrawerCapture",
// //     (tx: WalletTransaction, options: any) => {
// //       const payload = {
// //         id: tx.id,
// //         tenantId: tx.tenantId,
// //         locationId: tx.locationId,
// //         type: tx.type,
// //         paymentMode: tx.paymentMode,
// //         finalAmount: tx.finalAmount,
// //         isReversed: tx.isReversed,
// //         cashierId: tx.cashierId,
// //       };

// //       const capture = () =>
// //         cashDrawerService
// //           .recordCashSaleFromTransaction(payload)
// //           .catch((err) =>
// //             console.error("[CashDrawer] afterCommit capture failed:", err),
// //           );

// //       if (options?.transaction) {
// //         options.transaction.afterCommit(capture);
// //       } else {
// //         capture();
// //       }
// //       // Deliberately NOT returning/awaiting this - the hook itself
// //       // must resolve immediately so Sequelize's afterCreate lifecycle
// //       // (and the outer recharge transaction/response) is never held
// //       // up by cash-drawer work.
// //     },
// //   );

// //   // Handles two edge cases after a transaction already exists:
// //   // reversal (isReversed flips true), and payment-mode correction
// //   // (CASH<->non-CASH edit) - same afterCommit deferral applies here.
// //   WalletTransaction.addHook(
// //     "afterUpdate",
// //     "cashDrawerReconcile",
// //     (tx: WalletTransaction, options: any) => {
// //       const changed = tx.changed() || [];
// //       const previousMode = (tx as any)._previousDataValues?.paymentMode;

// //       const run = () => {
// //         if (changed.includes("isReversed") && tx.isReversed) {
// //           cashDrawerService
// //             .reverseCashSaleForTransaction(tx.id, tx.paymentModeEditedBy)
// //             .catch((err) =>
// //               console.error("[CashDrawer] reversal failed:", err),
// //             );
// //           return;
// //         }

// //         if (changed.includes("paymentMode")) {
// //           const isRevenueType =
// //             tx.type === "recharge" || tx.type === "reissue_fee";
// //           if (!isRevenueType || tx.isReversed) return;

// //           if (previousMode === "CASH" && tx.paymentMode !== "CASH") {
// //             cashDrawerService
// //               .reverseCashSaleForTransaction(tx.id, tx.paymentModeEditedBy)
// //               .catch((err) =>
// //                 console.error("[CashDrawer] mode-change reversal failed:", err),
// //               );
// //           } else if (previousMode !== "CASH" && tx.paymentMode === "CASH") {
// //             cashDrawerService
// //               .recordCashSaleFromTransaction({
// //                 id: tx.id,
// //                 tenantId: tx.tenantId,
// //                 locationId: tx.locationId,
// //                 type: tx.type,
// //                 paymentMode: tx.paymentMode,
// //                 finalAmount: tx.finalAmount,
// //                 isReversed: tx.isReversed,
// //                 cashierId: tx.paymentModeEditedBy,
// //               })
// //               .catch((err) =>
// //                 console.error("[CashDrawer] mode-change capture failed:", err),
// //               );
// //           }
// //         }
// //       };

// //       if (options?.transaction) {
// //         options.transaction.afterCommit(run);
// //       } else {
// //         run();
// //       }
// //     },
// //   );

// //   // ══════════════════════════════════════════════════════════════
// //   // NEW (Phase B) - direct sales. A prize or inventory item sold for
// //   // cash used to never touch the drawer at all; createDirectSale()
// //   // has no cash-drawer call anywhere in it today (confirmed directly
// //   // before writing this). No reversal hook here - directSale.service.ts
// //   // has no void/edit path to react to yet (see the note on
// //   // recordCashForDirectSale in cashDrawer.service.ts).
// //   // ══════════════════════════════════════════════════════════════
// //   DirectSale.addHook(
// //     "afterCreate",
// //     "cashDrawerCaptureDirectSale",
// //     (sale: DirectSale, options: any) => {
// //       const payload = {
// //         id: sale.id,
// //         tenantId: sale.tenantId,
// //         locationId: sale.locationId,
// //         paymentMode: sale.paymentMode,
// //         totalAmount: sale.totalAmount,
// //         cashierId: sale.cashierId,
// //       };

// //       const capture = () =>
// //         cashDrawerService
// //           .recordCashForDirectSale(payload)
// //           .catch((err) =>
// //             console.error(
// //               "[CashDrawer] direct sale afterCommit capture failed:",
// //               err,
// //             ),
// //           );

// //       if (options?.transaction) {
// //         options.transaction.afterCommit(capture);
// //       } else {
// //         capture();
// //       }
// //     },
// //   );

// //   // ══════════════════════════════════════════════════════════════
// //   // NEW (Phase B) - booking payments (party advances/balances). A
// //   // cash payment recorded via booking.service.ts's recordPayment()
// //   // used to never touch the drawer at all; same gap on
// //   // editPaymentTender()'s tender correction. BookingPayment itself
// //   // has no locationId column (only bookingId), so the Booking row is
// //   // looked up here to get it - a small extra query, but it only ever
// //   // runs after the triggering transaction has already committed, so
// //   // it adds no latency to the booking request itself.
// //   // ══════════════════════════════════════════════════════════════
// //   BookingPayment.addHook(
// //     "afterCreate",
// //     "cashDrawerCaptureBooking",
// //     (payment: BookingPayment, options: any) => {
// //       const capture = async () => {
// //         try {
// //           const booking = await Booking.findByPk(payment.bookingId);
// //           if (!booking) return;
// //           await cashDrawerService.recordCashForBookingPayment({
// //             id: payment.id,
// //             tenantId: payment.tenantId,
// //             locationId: booking.locationId,
// //             tender: payment.tender,
// //             amount: payment.amount,
// //             recordedBy: payment.recordedBy,
// //           });
// //         } catch (err) {
// //           console.error(
// //             "[CashDrawer] booking payment afterCommit capture failed:",
// //             err,
// //           );
// //         }
// //       };

// //       if (options?.transaction) {
// //         options.transaction.afterCommit(capture);
// //       } else {
// //         capture();
// //       }
// //     },
// //   );

// //   BookingPayment.addHook(
// //     "afterUpdate",
// //     "cashDrawerReconcileBooking",
// //     (payment: BookingPayment, options: any) => {
// //       const changed = payment.changed() || [];
// //       if (!changed.includes("tender")) return;
// //       const previousTender = (payment as any)._previousDataValues?.tender;

// //       const run = async () => {
// //         try {
// //           const booking = await Booking.findByPk(payment.bookingId);
// //           if (!booking) return;
// //           await cashDrawerService.reconcileBookingPaymentTenderChange({
// //             id: payment.id,
// //             tenantId: payment.tenantId,
// //             locationId: booking.locationId,
// //             amount: payment.amount,
// //             previousTender,
// //             newTender: payment.tender,
// //             performedBy: payment.tenderEditedBy,
// //           });
// //         } catch (err) {
// //           console.error(
// //             "[CashDrawer] booking payment tender reconcile failed:",
// //             err,
// //           );
// //         }
// //       };

// //       if (options?.transaction) {
// //         options.transaction.afterCommit(run);
// //       } else {
// //         run();
// //       }
// //     },
// //   );
// // }

// import WalletTransaction from "../db/models/walletTransaction";
// import DirectSale from "../db/models/directSale";
// import BookingPayment from "../db/models/bookingPayment";
// import Booking from "../db/models/booking";
// import cashDrawerService from "./cashDrawer.service";

// // Never runs cash-drawer logic synchronously inside the wallet
// // transaction's own lifecycle - registers via the outer transaction's
// // afterCommit hook instead (when one exists), so a recharge's own DB
// // connection is released and its HTTP response returned BEFORE the
// // drawer update even starts. Combined with the in-process
// // serialization inside cashDrawer.service.ts (applyCashMovement), a
// // burst of near-simultaneous cash recharges at one branch can never
// // hold multiple overlapping DB connections/locks against the same
// // balance row.
// export function registerCashDrawerHooks() {
//   WalletTransaction.addHook(
//     "afterCreate",
//     "cashDrawerCapture",
//     (tx: WalletTransaction, options: any) => {
//       const payload = {
//         id: tx.id,
//         tenantId: tx.tenantId,
//         locationId: tx.locationId,
//         type: tx.type,
//         paymentMode: tx.paymentMode,
//         finalAmount: tx.finalAmount,
//         isReversed: tx.isReversed,
//         cashierId: tx.cashierId,
//       };

//       const capture = () =>
//         cashDrawerService
//           .recordCashSaleFromTransaction(payload)
//           .catch((err) =>
//             console.error("[CashDrawer] afterCommit capture failed:", err),
//           );

//       if (options?.transaction) {
//         options.transaction.afterCommit(capture);
//       } else {
//         capture();
//       }
//       // Deliberately NOT returning/awaiting this - the hook itself
//       // must resolve immediately so Sequelize's afterCreate lifecycle
//       // (and the outer recharge transaction/response) is never held
//       // up by cash-drawer work.
//     },
//   );

//   // Handles two edge cases after a transaction already exists:
//   // reversal (isReversed flips true), and payment-mode correction
//   // (CASH<->non-CASH edit) - same afterCommit deferral applies here.
//   WalletTransaction.addHook(
//     "afterUpdate",
//     "cashDrawerReconcile",
//     (tx: WalletTransaction, options: any) => {
//       const changed = tx.changed() || [];
//       const previousMode = (tx as any)._previousDataValues?.paymentMode;

//       const run = () => {
//         if (changed.includes("isReversed") && tx.isReversed) {
//           cashDrawerService
//             .reverseCashSaleForTransaction(tx.id, tx.paymentModeEditedBy)
//             .catch((err) =>
//               console.error("[CashDrawer] reversal failed:", err),
//             );
//           return;
//         }

//         if (changed.includes("paymentMode")) {
//           const isRevenueType =
//             tx.type === "recharge" || tx.type === "reissue_fee";
//           if (!isRevenueType || tx.isReversed) return;

//           if (previousMode === "CASH" && tx.paymentMode !== "CASH") {
//             cashDrawerService
//               .reverseCashSaleForTransaction(tx.id, tx.paymentModeEditedBy)
//               .catch((err) =>
//                 console.error("[CashDrawer] mode-change reversal failed:", err),
//               );
//           } else if (previousMode !== "CASH" && tx.paymentMode === "CASH") {
//             cashDrawerService
//               .recordCashSaleFromTransaction({
//                 id: tx.id,
//                 tenantId: tx.tenantId,
//                 locationId: tx.locationId,
//                 type: tx.type,
//                 paymentMode: tx.paymentMode,
//                 finalAmount: tx.finalAmount,
//                 isReversed: tx.isReversed,
//                 cashierId: tx.paymentModeEditedBy,
//               })
//               .catch((err) =>
//                 console.error("[CashDrawer] mode-change capture failed:", err),
//               );
//           }
//         }
//       };

//       if (options?.transaction) {
//         options.transaction.afterCommit(run);
//       } else {
//         run();
//       }
//     },
//   );

//   // ══════════════════════════════════════════════════════════════
//   // NEW (Phase B) - direct sales. A prize or inventory item sold for
//   // cash used to never touch the drawer at all; createDirectSale()
//   // has no cash-drawer call anywhere in it today (confirmed directly
//   // before writing this). The only later change a direct sale can get is a
//   // payment-mode correction (directSale.service.ts editPaymentMode); that is
//   // handled by the afterUpdate hook just above. There is no void/delete path.
//   // ══════════════════════════════════════════════════════════════
//   // NEW - the payment mode of a direct sale was corrected afterwards
//   // (directSale.service.ts editPaymentMode). Move the cash in/out of the
//   // drawer to match.
//   DirectSale.addHook(
//     "afterUpdate",
//     "cashDrawerReconcileDirectSale",
//     (sale: DirectSale, options: any) => {
//       const changed = sale.changed() || [];
//       if (!changed.includes("paymentMode")) return;
//       const previousMode = (sale as any)._previousDataValues?.paymentMode;

//       const run = () =>
//         cashDrawerService
//           .reconcileDirectSaleModeChange({
//             id: sale.id,
//             tenantId: sale.tenantId,
//             locationId: sale.locationId,
//             totalAmount: sale.totalAmount,
//             previousMode,
//             newMode: sale.paymentMode,
//             performedBy: sale.paymentModeEditedBy ?? null,
//           })
//           .catch((err) =>
//             console.error("[CashDrawer] direct sale reconcile failed:", err),
//           );

//       if (options?.transaction) {
//         options.transaction.afterCommit(run);
//       } else {
//         run();
//       }
//     },
//   );

//   DirectSale.addHook(
//     "afterCreate",
//     "cashDrawerCaptureDirectSale",
//     (sale: DirectSale, options: any) => {
//       const payload = {
//         id: sale.id,
//         tenantId: sale.tenantId,
//         locationId: sale.locationId,
//         paymentMode: sale.paymentMode,
//         totalAmount: sale.totalAmount,
//         cashierId: sale.cashierId,
//       };

//       const capture = () =>
//         cashDrawerService
//           .recordCashForDirectSale(payload)
//           .catch((err) =>
//             console.error(
//               "[CashDrawer] direct sale afterCommit capture failed:",
//               err,
//             ),
//           );

//       if (options?.transaction) {
//         options.transaction.afterCommit(capture);
//       } else {
//         capture();
//       }
//     },
//   );

//   // ══════════════════════════════════════════════════════════════
//   // NEW (Phase B) - booking payments (party advances/balances). A
//   // cash payment recorded via booking.service.ts's recordPayment()
//   // used to never touch the drawer at all; same gap on
//   // editPaymentTender()'s tender correction. BookingPayment itself
//   // has no locationId column (only bookingId), so the Booking row is
//   // looked up here to get it - a small extra query, but it only ever
//   // runs after the triggering transaction has already committed, so
//   // it adds no latency to the booking request itself.
//   // ══════════════════════════════════════════════════════════════
//   BookingPayment.addHook(
//     "afterCreate",
//     "cashDrawerCaptureBooking",
//     (payment: BookingPayment, options: any) => {
//       const capture = async () => {
//         try {
//           const booking = await Booking.findByPk(payment.bookingId);
//           if (!booking) return;
//           await cashDrawerService.recordCashForBookingPayment({
//             id: payment.id,
//             tenantId: payment.tenantId,
//             locationId: booking.locationId,
//             tender: payment.tender,
//             amount: payment.amount,
//             recordedBy: payment.recordedBy,
//             guestName: (booking as any).guestName,
//           });
//         } catch (err) {
//           console.error(
//             "[CashDrawer] booking payment afterCommit capture failed:",
//             err,
//           );
//         }
//       };

//       if (options?.transaction) {
//         options.transaction.afterCommit(capture);
//       } else {
//         capture();
//       }
//     },
//   );

//   BookingPayment.addHook(
//     "afterUpdate",
//     "cashDrawerReconcileBooking",
//     (payment: BookingPayment, options: any) => {
//       const changed = payment.changed() || [];
//       if (!changed.includes("tender")) return;
//       const previousTender = (payment as any)._previousDataValues?.tender;

//       const run = async () => {
//         try {
//           const booking = await Booking.findByPk(payment.bookingId);
//           if (!booking) return;
//           await cashDrawerService.reconcileBookingPaymentTenderChange({
//             id: payment.id,
//             tenantId: payment.tenantId,
//             locationId: booking.locationId,
//             amount: payment.amount,
//             previousTender,
//             newTender: payment.tender,
//             performedBy: payment.tenderEditedBy,
//           });
//         } catch (err) {
//           console.error(
//             "[CashDrawer] booking payment tender reconcile failed:",
//             err,
//           );
//         }
//       };

//       if (options?.transaction) {
//         options.transaction.afterCommit(run);
//       } else {
//         run();
//       }
//     },
//   );
// }

// import WalletTransaction from "../db/models/walletTransaction";
// import DirectSale from "../db/models/directSale";
// import BookingPayment from "../db/models/bookingPayment";
// import Booking from "../db/models/booking";
// import cashDrawerService from "./cashDrawer.service";

// // Never runs cash-drawer logic synchronously inside the wallet
// // transaction's own lifecycle - registers via the outer transaction's
// // afterCommit hook instead (when one exists), so a recharge's own DB
// // connection is released and its HTTP response returned BEFORE the
// // drawer update even starts. Combined with the in-process
// // serialization inside cashDrawer.service.ts (applyCashMovement), a
// // burst of near-simultaneous cash recharges at one branch can never
// // hold multiple overlapping DB connections/locks against the same
// // balance row.
// export function registerCashDrawerHooks() {
//   WalletTransaction.addHook(
//     "afterCreate",
//     "cashDrawerCapture",
//     (tx: WalletTransaction, options: any) => {
//       const payload = {
//         id: tx.id,
//         tenantId: tx.tenantId,
//         locationId: tx.locationId,
//         type: tx.type,
//         paymentMode: tx.paymentMode,
//         finalAmount: tx.finalAmount,
//         isReversed: tx.isReversed,
//         cashierId: tx.cashierId,
//       };

//       const capture = () =>
//         cashDrawerService
//           .recordCashSaleFromTransaction(payload)
//           .catch((err) =>
//             console.error("[CashDrawer] afterCommit capture failed:", err),
//           );

//       if (options?.transaction) {
//         options.transaction.afterCommit(capture);
//       } else {
//         capture();
//       }
//       // Deliberately NOT returning/awaiting this - the hook itself
//       // must resolve immediately so Sequelize's afterCreate lifecycle
//       // (and the outer recharge transaction/response) is never held
//       // up by cash-drawer work.
//     },
//   );

//   // Handles two edge cases after a transaction already exists:
//   // reversal (isReversed flips true), and payment-mode correction
//   // (CASH<->non-CASH edit) - same afterCommit deferral applies here.
//   WalletTransaction.addHook(
//     "afterUpdate",
//     "cashDrawerReconcile",
//     (tx: WalletTransaction, options: any) => {
//       const changed = tx.changed() || [];
//       const previousMode = (tx as any)._previousDataValues?.paymentMode;

//       const run = () => {
//         if (changed.includes("isReversed") && tx.isReversed) {
//           cashDrawerService
//             .reverseCashSaleForTransaction(tx.id, tx.paymentModeEditedBy)
//             .catch((err) =>
//               console.error("[CashDrawer] reversal failed:", err),
//             );
//           return;
//         }

//         if (changed.includes("paymentMode")) {
//           const isRevenueType =
//             tx.type === "recharge" || tx.type === "reissue_fee";
//           if (!isRevenueType || tx.isReversed) return;

//           if (previousMode === "CASH" && tx.paymentMode !== "CASH") {
//             cashDrawerService
//               .reverseCashSaleForTransaction(tx.id, tx.paymentModeEditedBy)
//               .catch((err) =>
//                 console.error("[CashDrawer] mode-change reversal failed:", err),
//               );
//           } else if (previousMode !== "CASH" && tx.paymentMode === "CASH") {
//             cashDrawerService
//               .recordCashSaleFromTransaction({
//                 id: tx.id,
//                 tenantId: tx.tenantId,
//                 locationId: tx.locationId,
//                 type: tx.type,
//                 paymentMode: tx.paymentMode,
//                 finalAmount: tx.finalAmount,
//                 isReversed: tx.isReversed,
//                 cashierId: tx.paymentModeEditedBy,
//               })
//               .catch((err) =>
//                 console.error("[CashDrawer] mode-change capture failed:", err),
//               );
//           }
//         }
//       };

//       if (options?.transaction) {
//         options.transaction.afterCommit(run);
//       } else {
//         run();
//       }
//     },
//   );

//   // ══════════════════════════════════════════════════════════════
//   // NEW (Phase B) - direct sales. A prize or inventory item sold for
//   // cash used to never touch the drawer at all; createDirectSale()
//   // has no cash-drawer call anywhere in it today (confirmed directly
//   // before writing this). No reversal hook here - directSale.service.ts
//   // has no void/edit path to react to yet (see the note on
//   // recordCashForDirectSale in cashDrawer.service.ts).
//   // ══════════════════════════════════════════════════════════════
//   DirectSale.addHook(
//     "afterCreate",
//     "cashDrawerCaptureDirectSale",
//     (sale: DirectSale, options: any) => {
//       const payload = {
//         id: sale.id,
//         tenantId: sale.tenantId,
//         locationId: sale.locationId,
//         paymentMode: sale.paymentMode,
//         totalAmount: sale.totalAmount,
//         cashierId: sale.cashierId,
//       };

//       const capture = () =>
//         cashDrawerService
//           .recordCashForDirectSale(payload)
//           .catch((err) =>
//             console.error(
//               "[CashDrawer] direct sale afterCommit capture failed:",
//               err,
//             ),
//           );

//       if (options?.transaction) {
//         options.transaction.afterCommit(capture);
//       } else {
//         capture();
//       }
//     },
//   );

//   // ══════════════════════════════════════════════════════════════
//   // NEW (Phase B) - booking payments (party advances/balances). A
//   // cash payment recorded via booking.service.ts's recordPayment()
//   // used to never touch the drawer at all; same gap on
//   // editPaymentTender()'s tender correction. BookingPayment itself
//   // has no locationId column (only bookingId), so the Booking row is
//   // looked up here to get it - a small extra query, but it only ever
//   // runs after the triggering transaction has already committed, so
//   // it adds no latency to the booking request itself.
//   // ══════════════════════════════════════════════════════════════
//   BookingPayment.addHook(
//     "afterCreate",
//     "cashDrawerCaptureBooking",
//     (payment: BookingPayment, options: any) => {
//       const capture = async () => {
//         try {
//           const booking = await Booking.findByPk(payment.bookingId);
//           if (!booking) return;
//           await cashDrawerService.recordCashForBookingPayment({
//             id: payment.id,
//             tenantId: payment.tenantId,
//             locationId: booking.locationId,
//             tender: payment.tender,
//             amount: payment.amount,
//             recordedBy: payment.recordedBy,
//             guestName: (booking as any).guestName,
//           });
//         } catch (err) {
//           console.error(
//             "[CashDrawer] booking payment afterCommit capture failed:",
//             err,
//           );
//         }
//       };

//       if (options?.transaction) {
//         options.transaction.afterCommit(capture);
//       } else {
//         capture();
//       }
//     },
//   );

//   BookingPayment.addHook(
//     "afterUpdate",
//     "cashDrawerReconcileBooking",
//     (payment: BookingPayment, options: any) => {
//       const changed = payment.changed() || [];
//       if (!changed.includes("tender")) return;
//       const previousTender = (payment as any)._previousDataValues?.tender;

//       const run = async () => {
//         try {
//           const booking = await Booking.findByPk(payment.bookingId);
//           if (!booking) return;
//           await cashDrawerService.reconcileBookingPaymentTenderChange({
//             id: payment.id,
//             tenantId: payment.tenantId,
//             locationId: booking.locationId,
//             amount: payment.amount,
//             previousTender,
//             newTender: payment.tender,
//             performedBy: payment.tenderEditedBy,
//           });
//         } catch (err) {
//           console.error(
//             "[CashDrawer] booking payment tender reconcile failed:",
//             err,
//           );
//         }
//       };

//       if (options?.transaction) {
//         options.transaction.afterCommit(run);
//       } else {
//         run();
//       }
//     },
//   );
// }

// import WalletTransaction from "../db/models/walletTransaction";
// import DirectSale from "../db/models/directSale";
// import BookingPayment from "../db/models/bookingPayment";
// import Booking from "../db/models/booking";
// import cashDrawerService from "./cashDrawer.service";

// // Never runs cash-drawer logic synchronously inside the wallet
// // transaction's own lifecycle - registers via the outer transaction's
// // afterCommit hook instead (when one exists), so a recharge's own DB
// // connection is released and its HTTP response returned BEFORE the
// // drawer update even starts. Combined with the in-process
// // serialization inside cashDrawer.service.ts (applyCashMovement), a
// // burst of near-simultaneous cash recharges at one branch can never
// // hold multiple overlapping DB connections/locks against the same
// // balance row.
// export function registerCashDrawerHooks() {
//   WalletTransaction.addHook(
//     "afterCreate",
//     "cashDrawerCapture",
//     (tx: WalletTransaction, options: any) => {
//       const payload = {
//         id: tx.id,
//         tenantId: tx.tenantId,
//         locationId: tx.locationId,
//         type: tx.type,
//         paymentMode: tx.paymentMode,
//         finalAmount: tx.finalAmount,
//         isReversed: tx.isReversed,
//         cashierId: tx.cashierId,
//       };

//       const capture = () =>
//         cashDrawerService
//           .recordCashSaleFromTransaction(payload)
//           .catch((err) =>
//             console.error("[CashDrawer] afterCommit capture failed:", err),
//           );

//       if (options?.transaction) {
//         options.transaction.afterCommit(capture);
//       } else {
//         capture();
//       }
//       // Deliberately NOT returning/awaiting this - the hook itself
//       // must resolve immediately so Sequelize's afterCreate lifecycle
//       // (and the outer recharge transaction/response) is never held
//       // up by cash-drawer work.
//     },
//   );

//   // Handles two edge cases after a transaction already exists:
//   // reversal (isReversed flips true), and payment-mode correction
//   // (CASH<->non-CASH edit) - same afterCommit deferral applies here.
//   WalletTransaction.addHook(
//     "afterUpdate",
//     "cashDrawerReconcile",
//     (tx: WalletTransaction, options: any) => {
//       const changed = tx.changed() || [];
//       const previousMode = (tx as any)._previousDataValues?.paymentMode;

//       const run = () => {
//         if (changed.includes("isReversed") && tx.isReversed) {
//           cashDrawerService
//             .reverseCashSaleForTransaction(tx.id, tx.paymentModeEditedBy)
//             .catch((err) =>
//               console.error("[CashDrawer] reversal failed:", err),
//             );
//           return;
//         }

//         if (changed.includes("paymentMode")) {
//           const isRevenueType =
//             tx.type === "recharge" || tx.type === "reissue_fee";
//           if (!isRevenueType || tx.isReversed) return;

//           if (previousMode === "CASH" && tx.paymentMode !== "CASH") {
//             cashDrawerService
//               .reverseCashSaleForTransaction(tx.id, tx.paymentModeEditedBy)
//               .catch((err) =>
//                 console.error("[CashDrawer] mode-change reversal failed:", err),
//               );
//           } else if (previousMode !== "CASH" && tx.paymentMode === "CASH") {
//             cashDrawerService
//               .recordCashSaleFromTransaction({
//                 id: tx.id,
//                 tenantId: tx.tenantId,
//                 locationId: tx.locationId,
//                 type: tx.type,
//                 paymentMode: tx.paymentMode,
//                 finalAmount: tx.finalAmount,
//                 isReversed: tx.isReversed,
//                 cashierId: tx.paymentModeEditedBy,
//               })
//               .catch((err) =>
//                 console.error("[CashDrawer] mode-change capture failed:", err),
//               );
//           }
//         }
//       };

//       if (options?.transaction) {
//         options.transaction.afterCommit(run);
//       } else {
//         run();
//       }
//     },
//   );

//   // ══════════════════════════════════════════════════════════════
//   // NEW (Phase B) - direct sales. A prize or inventory item sold for
//   // cash used to never touch the drawer at all; createDirectSale()
//   // has no cash-drawer call anywhere in it today (confirmed directly
//   // before writing this). No reversal hook here - directSale.service.ts
//   // has no void/edit path to react to yet (see the note on
//   // recordCashForDirectSale in cashDrawer.service.ts).
//   // ══════════════════════════════════════════════════════════════
//   DirectSale.addHook(
//     "afterCreate",
//     "cashDrawerCaptureDirectSale",
//     (sale: DirectSale, options: any) => {
//       const payload = {
//         id: sale.id,
//         tenantId: sale.tenantId,
//         locationId: sale.locationId,
//         paymentMode: sale.paymentMode,
//         totalAmount: sale.totalAmount,
//         cashierId: sale.cashierId,
//       };

//       const capture = () =>
//         cashDrawerService
//           .recordCashForDirectSale(payload)
//           .catch((err) =>
//             console.error(
//               "[CashDrawer] direct sale afterCommit capture failed:",
//               err,
//             ),
//           );

//       if (options?.transaction) {
//         options.transaction.afterCommit(capture);
//       } else {
//         capture();
//       }
//     },
//   );

//   // ══════════════════════════════════════════════════════════════
//   // NEW (Phase B) - booking payments (party advances/balances). A
//   // cash payment recorded via booking.service.ts's recordPayment()
//   // used to never touch the drawer at all; same gap on
//   // editPaymentTender()'s tender correction. BookingPayment itself
//   // has no locationId column (only bookingId), so the Booking row is
//   // looked up here to get it - a small extra query, but it only ever
//   // runs after the triggering transaction has already committed, so
//   // it adds no latency to the booking request itself.
//   // ══════════════════════════════════════════════════════════════
//   BookingPayment.addHook(
//     "afterCreate",
//     "cashDrawerCaptureBooking",
//     (payment: BookingPayment, options: any) => {
//       const capture = async () => {
//         try {
//           const booking = await Booking.findByPk(payment.bookingId);
//           if (!booking) return;
//           await cashDrawerService.recordCashForBookingPayment({
//             id: payment.id,
//             tenantId: payment.tenantId,
//             locationId: booking.locationId,
//             tender: payment.tender,
//             amount: payment.amount,
//             recordedBy: payment.recordedBy,
//           });
//         } catch (err) {
//           console.error(
//             "[CashDrawer] booking payment afterCommit capture failed:",
//             err,
//           );
//         }
//       };

//       if (options?.transaction) {
//         options.transaction.afterCommit(capture);
//       } else {
//         capture();
//       }
//     },
//   );

//   BookingPayment.addHook(
//     "afterUpdate",
//     "cashDrawerReconcileBooking",
//     (payment: BookingPayment, options: any) => {
//       const changed = payment.changed() || [];
//       if (!changed.includes("tender")) return;
//       const previousTender = (payment as any)._previousDataValues?.tender;

//       const run = async () => {
//         try {
//           const booking = await Booking.findByPk(payment.bookingId);
//           if (!booking) return;
//           await cashDrawerService.reconcileBookingPaymentTenderChange({
//             id: payment.id,
//             tenantId: payment.tenantId,
//             locationId: booking.locationId,
//             amount: payment.amount,
//             previousTender,
//             newTender: payment.tender,
//             performedBy: payment.tenderEditedBy,
//           });
//         } catch (err) {
//           console.error(
//             "[CashDrawer] booking payment tender reconcile failed:",
//             err,
//           );
//         }
//       };

//       if (options?.transaction) {
//         options.transaction.afterCommit(run);
//       } else {
//         run();
//       }
//     },
//   );
// }

import WalletTransaction from "../db/models/walletTransaction";
import DirectSale from "../db/models/directSale";
import BookingPayment from "../db/models/bookingPayment";
import Booking from "../db/models/booking";
import cashDrawerService from "./cashDrawer.service";

// Never runs cash-drawer logic synchronously inside the wallet
// transaction's own lifecycle - registers via the outer transaction's
// afterCommit hook instead (when one exists), so a recharge's own DB
// connection is released and its HTTP response returned BEFORE the
// drawer update even starts. Combined with the in-process
// serialization inside cashDrawer.service.ts (applyCashMovement), a
// burst of near-simultaneous cash recharges at one branch can never
// hold multiple overlapping DB connections/locks against the same
// balance row.
// NEW - plain-English ledger notes (the screen turns "->" into an arrow).
const MODE_LABELS: Record<string, string> = {
  CASH: "Cash",
  UPI: "UPI",
  CARD: "Card",
  MIXED: "Split",
};
function modeLabel(mode: string | null | undefined): string {
  return MODE_LABELS[(mode || "").toUpperCase()] || "Other";
}
const REVERSAL_REASON_LABELS: Record<string, string> = {
  wrong_package: "Wrong package selected",
  cashier_error: "Cashier entry error",
  customer_changed_mind: "Customer changed mind",
  duplicate_charge: "Duplicate charge",
  other: "Other",
};
function reversalNote(reason: string | null | undefined): string {
  const label = reason ? REVERSAL_REASON_LABELS[reason] : undefined;
  return label ? `Sale reversed - ${label}` : "Transaction reversed";
}

export function registerCashDrawerHooks() {
  WalletTransaction.addHook(
    "afterCreate",
    "cashDrawerCapture",
    (tx: WalletTransaction, options: any) => {
      const payload = {
        id: tx.id,
        tenantId: tx.tenantId,
        locationId: tx.locationId,
        type: tx.type,
        paymentMode: tx.paymentMode,
        finalAmount: tx.finalAmount,
        isReversed: tx.isReversed,
        cashierId: tx.cashierId,
      };

      const capture = () =>
        cashDrawerService
          .recordCashSaleFromTransaction(payload)
          .catch((err) =>
            console.error("[CashDrawer] afterCommit capture failed:", err),
          );

      if (options?.transaction) {
        options.transaction.afterCommit(capture);
      } else {
        capture();
      }
      // Deliberately NOT returning/awaiting this - the hook itself
      // must resolve immediately so Sequelize's afterCreate lifecycle
      // (and the outer recharge transaction/response) is never held
      // up by cash-drawer work.
    },
  );

  // Handles two edge cases after a transaction already exists:
  // reversal (isReversed flips true), and payment-mode correction
  // (CASH<->non-CASH edit) - same afterCommit deferral applies here.
  WalletTransaction.addHook(
    "afterUpdate",
    "cashDrawerReconcile",
    (tx: WalletTransaction, options: any) => {
      const changed = tx.changed() || [];
      const previousMode = (tx as any)._previousDataValues?.paymentMode;

      const run = () => {
        if (changed.includes("isReversed") && tx.isReversed) {
          cashDrawerService
            .reverseCashSaleForTransaction(
              tx.id,
              tx.paymentModeEditedBy,
              reversalNote((tx as any).reversalReason),
            )
            .catch((err) =>
              console.error("[CashDrawer] reversal failed:", err),
            );
          return;
        }

        if (changed.includes("paymentMode")) {
          const isRevenueType =
            tx.type === "recharge" || tx.type === "reissue_fee";
          if (!isRevenueType || tx.isReversed) return;

          if (previousMode === "CASH" && tx.paymentMode !== "CASH") {
            cashDrawerService
              .reverseCashSaleForTransaction(
                tx.id,
                tx.paymentModeEditedBy,
                `Payment mode changed: Cash -> ${modeLabel(tx.paymentMode)}`,
              )
              .catch((err) =>
                console.error("[CashDrawer] mode-change reversal failed:", err),
              );
          } else if (previousMode !== "CASH" && tx.paymentMode === "CASH") {
            cashDrawerService
              .recordCashSaleFromTransaction({
                id: tx.id,
                tenantId: tx.tenantId,
                locationId: tx.locationId,
                type: tx.type,
                paymentMode: tx.paymentMode,
                finalAmount: tx.finalAmount,
                isReversed: tx.isReversed,
                cashierId: tx.paymentModeEditedBy,
                noteOverride: `Payment mode changed: ${modeLabel(previousMode)} -> Cash`,
              })
              .catch((err) =>
                console.error("[CashDrawer] mode-change capture failed:", err),
              );
          }
        }
      };

      if (options?.transaction) {
        options.transaction.afterCommit(run);
      } else {
        run();
      }
    },
  );

  // ══════════════════════════════════════════════════════════════
  // NEW (Phase B) - direct sales. A prize or inventory item sold for
  // cash used to never touch the drawer at all; createDirectSale()
  // has no cash-drawer call anywhere in it today (confirmed directly
  // before writing this). The only later change a direct sale can get is a
  // payment-mode correction (directSale.service.ts editPaymentMode); that is
  // handled by the afterUpdate hook just above. There is no void/delete path.
  // ══════════════════════════════════════════════════════════════
  // NEW - the payment mode of a direct sale was corrected afterwards
  // (directSale.service.ts editPaymentMode). Move the cash in/out of the
  // drawer to match.
  DirectSale.addHook(
    "afterUpdate",
    "cashDrawerReconcileDirectSale",
    (sale: DirectSale, options: any) => {
      const changed = sale.changed() || [];
      if (!changed.includes("paymentMode")) return;
      const previousMode = (sale as any)._previousDataValues?.paymentMode;

      const run = () =>
        cashDrawerService
          .reconcileDirectSaleModeChange({
            id: sale.id,
            tenantId: sale.tenantId,
            locationId: sale.locationId,
            totalAmount: sale.totalAmount,
            previousMode,
            newMode: sale.paymentMode,
            performedBy: sale.paymentModeEditedBy ?? null,
          })
          .catch((err) =>
            console.error("[CashDrawer] direct sale reconcile failed:", err),
          );

      if (options?.transaction) {
        options.transaction.afterCommit(run);
      } else {
        run();
      }
    },
  );

  DirectSale.addHook(
    "afterCreate",
    "cashDrawerCaptureDirectSale",
    (sale: DirectSale, options: any) => {
      const payload = {
        id: sale.id,
        tenantId: sale.tenantId,
        locationId: sale.locationId,
        paymentMode: sale.paymentMode,
        totalAmount: sale.totalAmount,
        cashierId: sale.cashierId,
      };

      const capture = () =>
        cashDrawerService
          .recordCashForDirectSale(payload)
          .catch((err) =>
            console.error(
              "[CashDrawer] direct sale afterCommit capture failed:",
              err,
            ),
          );

      if (options?.transaction) {
        options.transaction.afterCommit(capture);
      } else {
        capture();
      }
    },
  );

  // ══════════════════════════════════════════════════════════════
  // NEW (Phase B) - booking payments (party advances/balances). A
  // cash payment recorded via booking.service.ts's recordPayment()
  // used to never touch the drawer at all; same gap on
  // editPaymentTender()'s tender correction. BookingPayment itself
  // has no locationId column (only bookingId), so the Booking row is
  // looked up here to get it - a small extra query, but it only ever
  // runs after the triggering transaction has already committed, so
  // it adds no latency to the booking request itself.
  // ══════════════════════════════════════════════════════════════
  BookingPayment.addHook(
    "afterCreate",
    "cashDrawerCaptureBooking",
    (payment: BookingPayment, options: any) => {
      // NEW (Phase 1) - a refund row's cash movement is posted by
      // bookingRefund.service inside the same transaction; never twice.
      if ((payment as any).kind === "refund") return;
      const capture = async () => {
        try {
          const booking = await Booking.findByPk(payment.bookingId);
          if (!booking) return;
          await cashDrawerService.recordCashForBookingPayment({
            id: payment.id,
            tenantId: payment.tenantId,
            locationId: booking.locationId,
            tender: payment.tender,
            amount: payment.amount,
            recordedBy: payment.recordedBy,
            guestName: (booking as any).guestName,
          });
        } catch (err) {
          console.error(
            "[CashDrawer] booking payment afterCommit capture failed:",
            err,
          );
        }
      };

      if (options?.transaction) {
        options.transaction.afterCommit(capture);
      } else {
        capture();
      }
    },
  );

  BookingPayment.addHook(
    "afterUpdate",
    "cashDrawerReconcileBooking",
    (payment: BookingPayment, options: any) => {
      if ((payment as any).kind === "refund") return;
      const changed = payment.changed() || [];
      if (!changed.includes("tender")) return;
      const previousTender = (payment as any)._previousDataValues?.tender;

      const run = async () => {
        try {
          const booking = await Booking.findByPk(payment.bookingId);
          if (!booking) return;
          await cashDrawerService.reconcileBookingPaymentTenderChange({
            id: payment.id,
            tenantId: payment.tenantId,
            locationId: booking.locationId,
            amount: payment.amount,
            previousTender,
            newTender: payment.tender,
            performedBy: payment.tenderEditedBy,
          });
        } catch (err) {
          console.error(
            "[CashDrawer] booking payment tender reconcile failed:",
            err,
          );
        }
      };

      if (options?.transaction) {
        options.transaction.afterCommit(run);
      } else {
        run();
      }
    },
  );
}
