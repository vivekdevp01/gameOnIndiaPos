// // // // // import express from "express";
// // // // // import pingRouter from "./ping.router";
// // // // // import tenantRouter from "./tenant.router";
// // // // // import locationRouter from "./location.router";
// // // // // import authRouter from "./auth.router";
// // // // // import userRouter from "./user.router";
// // // // // import customerRouter from "./customer.router";
// // // // // import cardCategoryRouter from "./cardCategory.router";
// // // // // import cardRouter from "./card.router";
// // // // // // NEW - Live Tap Feed (all games, real time). Own router so card.router.ts is untouched.
// // // // // import liveTapsRouter from "./liveTaps.router";
// // // // // import deviceRouter from "./device.router";
// // // // // import expenseRouter from "./expense.router";
// // // // // import expenseCategoryRouter from "./expenseCategory.router";
// // // // // import couponRouter from "./coupon.router";
// // // // // import inventoryRouter from "./inventory.router";
// // // // // import prizeRouter from "./prize.router";
// // // // // import redemptionRouter from "./redemption.router";
// // // // // import readerGatewayRouter from "./readerGateway.router";
// // // // // import packageRouter from "./package.router";
// // // // // import reportRouter from "./report.router";
// // // // // import tenantSettingsRouter from "./tenantSettings.router";
// // // // // import locationReceiptSettingsRouter from "./locationReceiptSettings.router";
// // // // // import invoiceRouter from "./invoice.router";
// // // // // import invoiceSettingsRouter from "./invoiceSettings.router";
// // // // // import gstProfileRouter from "./tenantGstProfile.router";
// // // // // import customerAuthRouter from "./customerAuth.router";
// // // // // import permissionsRouter from "./permissions.router";
// // // // // import employeeRouter from "./employee.router";
// // // // // import bookingRouter from "./booking.router";
// // // // // import priceScheduleRouter from "./priceSchedule.router";
// // // // // import automationRuleRouter from "./automationRule.router";
// // // // // import offlineSyncRouter from "./offlineSync.router";
// // // // // import directSaleRouter from "./directSale.router";
// // // // // import dashboardRouter from "./dashboard.router";
// // // // // import paymentRouter from "./payment.router";
// // // // // import announcementRouter from "./announcement.router";
// // // // // import uploadRouter from "./upload.router";
// // // // // import promoSlideRouter from "./promoSlide.router";
// // // // // import softPlayRouter from "./softPlay.router";
// // // // // import migrationReportRouter from "./migrationReport.router";
// // // // // import expenseReportRouter from "./expenseReport.router";
// // // // // import platformRouter from "./platform.router";
// // // // // import appStatusRouter from "./appStatus.router";
// // // // // import eodRouter from "./eod.router";
// // // // // import eodEmailSettingsRouter from "./eodEmailSettings.router";
// // // // // import deviceFirmwareRouter from "./deviceFirmware.router";
// // // // // import loginLogRouter from "./loginLog.router";
// // // // // import customerSegmentRouter from "./customerSegment.router";
// // // // // import cashDrawerRouter from "./cashDrawer.router";
// // // // // import cashDrawerEmailSettingsRouter from "./cashDrawerEmailSettings.router";
// // // // // import auditLogRouter from "./auditLog.router";
// // // // // import eodWhatsappSettingsRouter from "./eodWhatsappSettings.router";
// // // // // import cashDrawerWhatsappSettingsRouter from "./cashDrawerWhatsappSettings.router";
// // // // // import partyRouter from "./party.router";
// // // // // import legacyMigrationRouter from "./legacyMigration.router";
// // // // // import testDataPurgeRouter from "./testDataPurge.router";
// // // // // import keycardRouter from "./keycard.router";
// // // // // import birthdayWishRouter from "./birthdayWish.router";
// // // // // import platformReleaseRouter from "./platformRelease.router";
// // // // // import appUpdateRouter from "./appUpdate.router";
// // // // // // import filesRouter from "./files.router";
// // // // // // import customerProfileRouter from "./customerProfile.router";
// // // // // // import customerProfileRouter from "./customerprofile.router";
// // // // // const v1Router = express.Router();

// // // // // v1Router.use("/ping", pingRouter);
// // // // // v1Router.use("/tenant-settings", tenantSettingsRouter);
// // // // // v1Router.use("/tenants", tenantRouter);
// // // // // v1Router.use("/locations", locationRouter);
// // // // // v1Router.use("/locations", locationReceiptSettingsRouter);
// // // // // v1Router.use("/auth", authRouter);
// // // // // v1Router.use("/users", userRouter);
// // // // // v1Router.use("/packages", packageRouter);
// // // // // v1Router.use("/customers", customerRouter);
// // // // // // NEW - must stay ABOVE the /cards router below so /cards/reports/live-taps is matched first.
// // // // // v1Router.use("/cards", liveTapsRouter);
// // // // // v1Router.use("/cards", cardRouter);
// // // // // v1Router.use("/legacy-migration", legacyMigrationRouter);
// // // // // v1Router.use("/data-purge", testDataPurgeRouter);
// // // // // v1Router.use("/keycards", keycardRouter);
// // // // // v1Router.use("/birthday-wishes", birthdayWishRouter);
// // // // // // NEW - Card Categories (Bronze/Silver/Gold/VIP, or a single
// // // // // // "Standard" category) with their own real stock, replacing
// // // // // // inventory_items.is_card_stock for card issuance.
// // // // // v1Router.use("/card-categories", cardCategoryRouter);
// // // // // v1Router.use("/devices", deviceRouter);
// // // // // v1Router.use("/expenses", expenseRouter);
// // // // // v1Router.use("/coupons", couponRouter);
// // // // // v1Router.use("/inventory", inventoryRouter);
// // // // // v1Router.use("/prizes", prizeRouter);
// // // // // v1Router.use("/redemptions", redemptionRouter);
// // // // // v1Router.use("/reader-gateway", readerGatewayRouter);
// // // // // v1Router.use("/reports", reportRouter);
// // // // // v1Router.use("/invoices", invoiceRouter);
// // // // // v1Router.use("/invoice-settings", invoiceSettingsRouter);
// // // // // v1Router.use("/gst-profiles", gstProfileRouter);
// // // // // v1Router.use("/customer-auth", customerAuthRouter);
// // // // // v1Router.use("/permissions", permissionsRouter);
// // // // // v1Router.use("/employees", employeeRouter);
// // // // // v1Router.use("/bookings", bookingRouter);
// // // // // v1Router.use("/parties", partyRouter);
// // // // // v1Router.use("/price-schedules", priceScheduleRouter);
// // // // // v1Router.use("/automation-rules", automationRuleRouter);
// // // // // v1Router.use("/offline", offlineSyncRouter);
// // // // // v1Router.use("/direct-sales", directSaleRouter);
// // // // // v1Router.use("/dashboard", dashboardRouter);
// // // // // v1Router.use("/payments", paymentRouter);
// // // // // v1Router.use("/announcements", announcementRouter);
// // // // // v1Router.use("/promo-slides", promoSlideRouter);
// // // // // v1Router.use("/uploads", uploadRouter);
// // // // // v1Router.use("/soft-play", softPlayRouter);
// // // // // v1Router.use("/reports", migrationReportRouter);
// // // // // v1Router.use("/reports", expenseReportRouter);

// // // // // v1Router.use("/updates", appUpdateRouter);
// // // // // v1Router.use("/platform/app-releases", platformReleaseRouter);
// // // // // v1Router.use("/platform", platformRouter);
// // // // // v1Router.use("/app-status", appStatusRouter);
// // // // // v1Router.use("/eod", eodRouter);
// // // // // v1Router.use("/eod-email-settings", eodEmailSettingsRouter);
// // // // // v1Router.use("/device-firmware", deviceFirmwareRouter);
// // // // // v1Router.use("/login-logs", loginLogRouter);
// // // // // v1Router.use("/customer-segments", customerSegmentRouter);
// // // // // v1Router.use("/cash-drawer", cashDrawerRouter);
// // // // // v1Router.use("/cash-drawer-email-settings", cashDrawerEmailSettingsRouter);
// // // // // v1Router.use("/audit-logs", auditLogRouter);
// // // // // v1Router.use(
// // // // //   "/cash-drawer-whatsapp-settings",
// // // // //   cashDrawerWhatsappSettingsRouter,
// // // // // );
// // // // // v1Router.use("/eod-whatsapp-settings", eodWhatsappSettingsRouter);
// // // // // v1Router.use("/expense-categories", expenseCategoryRouter);
// // // // // // v1Router.use("/files", filesRouter);
// // // // // // v1Router.use("/customer-profile", customerProfileRouter);

// // // // // export default v1Router;

// // // // import express from "express";
// // // // import pingRouter from "./ping.router";
// // // // import tenantRouter from "./tenant.router";
// // // // import locationRouter from "./location.router";
// // // // import authRouter from "./auth.router";
// // // // import userRouter from "./user.router";
// // // // import customerRouter from "./customer.router";
// // // // import cardCategoryRouter from "./cardCategory.router";
// // // // import cardRouter from "./card.router";
// // // // // NEW - Live Tap Feed (all games, real time). Own router so card.router.ts is untouched.
// // // // import liveTapsRouter from "./liveTaps.router";
// // // // import deviceRouter from "./device.router";
// // // // import expenseRouter from "./expense.router";
// // // // import expenseCategoryRouter from "./expenseCategory.router";
// // // // import couponRouter from "./coupon.router";
// // // // import inventoryRouter from "./inventory.router";
// // // // import prizeRouter from "./prize.router";
// // // // import redemptionRouter from "./redemption.router";
// // // // import readerGatewayRouter from "./readerGateway.router";
// // // // import packageRouter from "./package.router";
// // // // import reportRouter from "./report.router";
// // // // import tenantSettingsRouter from "./tenantSettings.router";
// // // // import locationReceiptSettingsRouter from "./locationReceiptSettings.router";
// // // // import invoiceRouter from "./invoice.router";
// // // // import invoiceSettingsRouter from "./invoiceSettings.router";
// // // // import gstProfileRouter from "./tenantGstProfile.router";
// // // // import customerAuthRouter from "./customerAuth.router";
// // // // import permissionsRouter from "./permissions.router";
// // // // import employeeRouter from "./employee.router";
// // // // import bookingRouter from "./booking.router";
// // // // import priceScheduleRouter from "./priceSchedule.router";
// // // // import automationRuleRouter from "./automationRule.router";
// // // // import offlineSyncRouter from "./offlineSync.router";
// // // // import directSaleRouter from "./directSale.router";
// // // // import dashboardRouter from "./dashboard.router";
// // // // import paymentRouter from "./payment.router";
// // // // import announcementRouter from "./announcement.router";
// // // // import uploadRouter from "./upload.router";
// // // // import promoSlideRouter from "./promoSlide.router";
// // // // import softPlayRouter from "./softPlay.router";
// // // // import migrationReportRouter from "./migrationReport.router";
// // // // import expenseReportRouter from "./expenseReport.router";
// // // // import platformRouter from "./platform.router";
// // // // import appStatusRouter from "./appStatus.router";
// // // // import eodRouter from "./eod.router";
// // // // import eodEmailSettingsRouter from "./eodEmailSettings.router";
// // // // import deviceFirmwareRouter from "./deviceFirmware.router";
// // // // import loginLogRouter from "./loginLog.router";
// // // // import customerSegmentRouter from "./customerSegment.router";
// // // // import cashDrawerRouter from "./cashDrawer.router";
// // // // import cashDrawerEmailSettingsRouter from "./cashDrawerEmailSettings.router";
// // // // import auditLogRouter from "./auditLog.router";
// // // // import eodWhatsappSettingsRouter from "./eodWhatsappSettings.router";
// // // // import cashDrawerWhatsappSettingsRouter from "./cashDrawerWhatsappSettings.router";
// // // // import partyRouter from "./party.router";
// // // // import legacyMigrationRouter from "./legacyMigration.router";
// // // // import testDataPurgeRouter from "./testDataPurge.router";
// // // // import keycardRouter from "./keycard.router";
// // // // import birthdayWishRouter from "./birthdayWish.router";
// // // // import platformReleaseRouter from "./platformRelease.router";
// // // // import { requireDeploymentMode } from "../../middlewares/requireDeploymentMode.middleware";
// // // // import appUpdateRouter from "./appUpdate.router";
// // // // // import filesRouter from "./files.router";
// // // // // import customerProfileRouter from "./customerProfile.router";
// // // // // import customerProfileRouter from "./customerprofile.router";
// // // // const v1Router = express.Router();

// // // // v1Router.use("/ping", pingRouter);
// // // // v1Router.use("/tenant-settings", tenantSettingsRouter);
// // // // v1Router.use("/tenants", tenantRouter);
// // // // v1Router.use("/locations", locationRouter);
// // // // v1Router.use("/locations", locationReceiptSettingsRouter);
// // // // v1Router.use("/auth", authRouter);
// // // // v1Router.use("/users", userRouter);
// // // // v1Router.use("/packages", packageRouter);
// // // // v1Router.use("/customers", customerRouter);
// // // // // NEW - must stay ABOVE the /cards router below so /cards/reports/live-taps is matched first.
// // // // v1Router.use("/cards", liveTapsRouter);
// // // // v1Router.use("/cards", cardRouter);
// // // // v1Router.use("/legacy-migration", legacyMigrationRouter);
// // // // v1Router.use("/data-purge", testDataPurgeRouter);
// // // // v1Router.use("/keycards", keycardRouter);
// // // // v1Router.use("/birthday-wishes", birthdayWishRouter);
// // // // // NEW - Card Categories (Bronze/Silver/Gold/VIP, or a single
// // // // // "Standard" category) with their own real stock, replacing
// // // // // inventory_items.is_card_stock for card issuance.
// // // // v1Router.use("/card-categories", cardCategoryRouter);
// // // // v1Router.use("/devices", deviceRouter);
// // // // v1Router.use("/expenses", expenseRouter);
// // // // v1Router.use("/coupons", couponRouter);
// // // // v1Router.use("/inventory", inventoryRouter);
// // // // v1Router.use("/prizes", prizeRouter);
// // // // v1Router.use("/redemptions", redemptionRouter);
// // // // v1Router.use("/reader-gateway", readerGatewayRouter);
// // // // v1Router.use("/reports", reportRouter);
// // // // v1Router.use("/invoices", invoiceRouter);
// // // // v1Router.use("/invoice-settings", invoiceSettingsRouter);
// // // // v1Router.use("/gst-profiles", gstProfileRouter);
// // // // v1Router.use("/customer-auth", customerAuthRouter);
// // // // v1Router.use("/permissions", permissionsRouter);
// // // // v1Router.use("/employees", employeeRouter);
// // // // v1Router.use("/bookings", bookingRouter);
// // // // v1Router.use("/parties", partyRouter);
// // // // v1Router.use("/price-schedules", priceScheduleRouter);
// // // // v1Router.use("/automation-rules", automationRuleRouter);
// // // // v1Router.use("/offline", offlineSyncRouter);
// // // // v1Router.use("/direct-sales", directSaleRouter);
// // // // v1Router.use("/dashboard", dashboardRouter);
// // // // v1Router.use("/payments", paymentRouter);
// // // // v1Router.use("/announcements", announcementRouter);
// // // // v1Router.use("/promo-slides", promoSlideRouter);
// // // // v1Router.use("/uploads", uploadRouter);
// // // // v1Router.use("/soft-play", softPlayRouter);
// // // // v1Router.use("/reports", migrationReportRouter);
// // // // v1Router.use("/reports", expenseReportRouter);

// // // // v1Router.use("/updates", appUpdateRouter);
// // // // // Phase 1B - the platform console exists only on the internal server. With
// // // // // DEPLOYMENT_MODE unset (today) this changes nothing; on a client server
// // // // // these answer 404.
// // // // v1Router.use(
// // // //   "/platform/app-releases",
// // // //   requireDeploymentMode("internal"),
// // // //   platformReleaseRouter,
// // // // );
// // // // v1Router.use("/platform", requireDeploymentMode("internal"), platformRouter);
// // // // v1Router.use("/app-status", appStatusRouter);
// // // // v1Router.use("/eod", eodRouter);
// // // // v1Router.use("/eod-email-settings", eodEmailSettingsRouter);
// // // // v1Router.use("/device-firmware", deviceFirmwareRouter);
// // // // v1Router.use("/login-logs", loginLogRouter);
// // // // v1Router.use("/customer-segments", customerSegmentRouter);
// // // // v1Router.use("/cash-drawer", cashDrawerRouter);
// // // // v1Router.use("/cash-drawer-email-settings", cashDrawerEmailSettingsRouter);
// // // // v1Router.use("/audit-logs", auditLogRouter);
// // // // v1Router.use(
// // // //   "/cash-drawer-whatsapp-settings",
// // // //   cashDrawerWhatsappSettingsRouter,
// // // // );
// // // // v1Router.use("/eod-whatsapp-settings", eodWhatsappSettingsRouter);
// // // // v1Router.use("/expense-categories", expenseCategoryRouter);
// // // // // v1Router.use("/files", filesRouter);
// // // // // v1Router.use("/customer-profile", customerProfileRouter);

// // // // export default v1Router;

// // // // import express from "express";
// // // // import pingRouter from "./ping.router";
// // // // import tenantRouter from "./tenant.router";
// // // // import locationRouter from "./location.router";
// // // // import authRouter from "./auth.router";
// // // // import userRouter from "./user.router";
// // // // import customerRouter from "./customer.router";
// // // // import cardCategoryRouter from "./cardCategory.router";
// // // // import cardRouter from "./card.router";
// // // // // NEW - Live Tap Feed (all games, real time). Own router so card.router.ts is untouched.
// // // // import liveTapsRouter from "./liveTaps.router";
// // // // import deviceRouter from "./device.router";
// // // // import expenseRouter from "./expense.router";
// // // // import expenseCategoryRouter from "./expenseCategory.router";
// // // // import couponRouter from "./coupon.router";
// // // // import inventoryRouter from "./inventory.router";
// // // // import prizeRouter from "./prize.router";
// // // // import redemptionRouter from "./redemption.router";
// // // // import readerGatewayRouter from "./readerGateway.router";
// // // // import packageRouter from "./package.router";
// // // // import reportRouter from "./report.router";
// // // // import tenantSettingsRouter from "./tenantSettings.router";
// // // // import locationReceiptSettingsRouter from "./locationReceiptSettings.router";
// // // // import invoiceRouter from "./invoice.router";
// // // // import invoiceSettingsRouter from "./invoiceSettings.router";
// // // // import gstProfileRouter from "./tenantGstProfile.router";
// // // // import customerAuthRouter from "./customerAuth.router";
// // // // import permissionsRouter from "./permissions.router";
// // // // import employeeRouter from "./employee.router";
// // // // import bookingRouter from "./booking.router";
// // // // import priceScheduleRouter from "./priceSchedule.router";
// // // // import automationRuleRouter from "./automationRule.router";
// // // // import offlineSyncRouter from "./offlineSync.router";
// // // // import directSaleRouter from "./directSale.router";
// // // // import dashboardRouter from "./dashboard.router";
// // // // import paymentRouter from "./payment.router";
// // // // import announcementRouter from "./announcement.router";
// // // // import uploadRouter from "./upload.router";
// // // // import promoSlideRouter from "./promoSlide.router";
// // // // import softPlayRouter from "./softPlay.router";
// // // // import migrationReportRouter from "./migrationReport.router";
// // // // import expenseReportRouter from "./expenseReport.router";
// // // // import platformRouter from "./platform.router";
// // // // import appStatusRouter from "./appStatus.router";
// // // // import eodRouter from "./eod.router";
// // // // import eodEmailSettingsRouter from "./eodEmailSettings.router";
// // // // import deviceFirmwareRouter from "./deviceFirmware.router";
// // // // import loginLogRouter from "./loginLog.router";
// // // // import customerSegmentRouter from "./customerSegment.router";
// // // // import cashDrawerRouter from "./cashDrawer.router";
// // // // import cashDrawerEmailSettingsRouter from "./cashDrawerEmailSettings.router";
// // // // import auditLogRouter from "./auditLog.router";
// // // // import eodWhatsappSettingsRouter from "./eodWhatsappSettings.router";
// // // // import cashDrawerWhatsappSettingsRouter from "./cashDrawerWhatsappSettings.router";
// // // // import partyRouter from "./party.router";
// // // // import legacyMigrationRouter from "./legacyMigration.router";
// // // // import testDataPurgeRouter from "./testDataPurge.router";
// // // // import keycardRouter from "./keycard.router";
// // // // import birthdayWishRouter from "./birthdayWish.router";
// // // // import platformReleaseRouter from "./platformRelease.router";
// // // // import appUpdateRouter from "./appUpdate.router";
// // // // // import filesRouter from "./files.router";
// // // // // import customerProfileRouter from "./customerProfile.router";
// // // // // import customerProfileRouter from "./customerprofile.router";
// // // // const v1Router = express.Router();

// // // // v1Router.use("/ping", pingRouter);
// // // // v1Router.use("/tenant-settings", tenantSettingsRouter);
// // // // v1Router.use("/tenants", tenantRouter);
// // // // v1Router.use("/locations", locationRouter);
// // // // v1Router.use("/locations", locationReceiptSettingsRouter);
// // // // v1Router.use("/auth", authRouter);
// // // // v1Router.use("/users", userRouter);
// // // // v1Router.use("/packages", packageRouter);
// // // // v1Router.use("/customers", customerRouter);
// // // // // NEW - must stay ABOVE the /cards router below so /cards/reports/live-taps is matched first.
// // // // v1Router.use("/cards", liveTapsRouter);
// // // // v1Router.use("/cards", cardRouter);
// // // // v1Router.use("/legacy-migration", legacyMigrationRouter);
// // // // v1Router.use("/data-purge", testDataPurgeRouter);
// // // // v1Router.use("/keycards", keycardRouter);
// // // // v1Router.use("/birthday-wishes", birthdayWishRouter);
// // // // // NEW - Card Categories (Bronze/Silver/Gold/VIP, or a single
// // // // // "Standard" category) with their own real stock, replacing
// // // // // inventory_items.is_card_stock for card issuance.
// // // // v1Router.use("/card-categories", cardCategoryRouter);
// // // // v1Router.use("/devices", deviceRouter);
// // // // v1Router.use("/expenses", expenseRouter);
// // // // v1Router.use("/coupons", couponRouter);
// // // // v1Router.use("/inventory", inventoryRouter);
// // // // v1Router.use("/prizes", prizeRouter);
// // // // v1Router.use("/redemptions", redemptionRouter);
// // // // v1Router.use("/reader-gateway", readerGatewayRouter);
// // // // v1Router.use("/reports", reportRouter);
// // // // v1Router.use("/invoices", invoiceRouter);
// // // // v1Router.use("/invoice-settings", invoiceSettingsRouter);
// // // // v1Router.use("/gst-profiles", gstProfileRouter);
// // // // v1Router.use("/customer-auth", customerAuthRouter);
// // // // v1Router.use("/permissions", permissionsRouter);
// // // // v1Router.use("/employees", employeeRouter);
// // // // v1Router.use("/bookings", bookingRouter);
// // // // v1Router.use("/parties", partyRouter);
// // // // v1Router.use("/price-schedules", priceScheduleRouter);
// // // // v1Router.use("/automation-rules", automationRuleRouter);
// // // // v1Router.use("/offline", offlineSyncRouter);
// // // // v1Router.use("/direct-sales", directSaleRouter);
// // // // v1Router.use("/dashboard", dashboardRouter);
// // // // v1Router.use("/payments", paymentRouter);
// // // // v1Router.use("/announcements", announcementRouter);
// // // // v1Router.use("/promo-slides", promoSlideRouter);
// // // // v1Router.use("/uploads", uploadRouter);
// // // // v1Router.use("/soft-play", softPlayRouter);
// // // // v1Router.use("/reports", migrationReportRouter);
// // // // v1Router.use("/reports", expenseReportRouter);

// // // // v1Router.use("/updates", appUpdateRouter);
// // // // v1Router.use("/platform/app-releases", platformReleaseRouter);
// // // // v1Router.use("/platform", platformRouter);
// // // // v1Router.use("/app-status", appStatusRouter);
// // // // v1Router.use("/eod", eodRouter);
// // // // v1Router.use("/eod-email-settings", eodEmailSettingsRouter);
// // // // v1Router.use("/device-firmware", deviceFirmwareRouter);
// // // // v1Router.use("/login-logs", loginLogRouter);
// // // // v1Router.use("/customer-segments", customerSegmentRouter);
// // // // v1Router.use("/cash-drawer", cashDrawerRouter);
// // // // v1Router.use("/cash-drawer-email-settings", cashDrawerEmailSettingsRouter);
// // // // v1Router.use("/audit-logs", auditLogRouter);
// // // // v1Router.use(
// // // //   "/cash-drawer-whatsapp-settings",
// // // //   cashDrawerWhatsappSettingsRouter,
// // // // );
// // // // v1Router.use("/eod-whatsapp-settings", eodWhatsappSettingsRouter);
// // // // v1Router.use("/expense-categories", expenseCategoryRouter);
// // // // // v1Router.use("/files", filesRouter);
// // // // // v1Router.use("/customer-profile", customerProfileRouter);

// // // // export default v1Router;

// // // import express from "express";
// // // import pingRouter from "./ping.router";
// // // import tenantRouter from "./tenant.router";
// // // import locationRouter from "./location.router";
// // // import authRouter from "./auth.router";
// // // import sessionRouter from "./session.router";
// // // import userRouter from "./user.router";
// // // import customerRouter from "./customer.router";
// // // import cardCategoryRouter from "./cardCategory.router";
// // // import cardRouter from "./card.router";
// // // // NEW - Live Tap Feed (all games, real time). Own router so card.router.ts is untouched.
// // // import liveTapsRouter from "./liveTaps.router";
// // // import deviceRouter from "./device.router";
// // // import expenseRouter from "./expense.router";
// // // import expenseCategoryRouter from "./expenseCategory.router";
// // // import couponRouter from "./coupon.router";
// // // import inventoryRouter from "./inventory.router";
// // // import prizeRouter from "./prize.router";
// // // import redemptionRouter from "./redemption.router";
// // // import readerGatewayRouter from "./readerGateway.router";
// // // import packageRouter from "./package.router";
// // // import reportRouter from "./report.router";
// // // import tenantSettingsRouter from "./tenantSettings.router";
// // // import locationReceiptSettingsRouter from "./locationReceiptSettings.router";
// // // import invoiceRouter from "./invoice.router";
// // // import invoiceSettingsRouter from "./invoiceSettings.router";
// // // import gstProfileRouter from "./tenantGstProfile.router";
// // // import customerAuthRouter from "./customerAuth.router";
// // // import permissionsRouter from "./permissions.router";
// // // import employeeRouter from "./employee.router";
// // // import bookingRouter from "./booking.router";
// // // import priceScheduleRouter from "./priceSchedule.router";
// // // import automationRuleRouter from "./automationRule.router";
// // // import offlineSyncRouter from "./offlineSync.router";
// // // import directSaleRouter from "./directSale.router";
// // // import dashboardRouter from "./dashboard.router";
// // // import paymentRouter from "./payment.router";
// // // import announcementRouter from "./announcement.router";
// // // import uploadRouter from "./upload.router";
// // // import promoSlideRouter from "./promoSlide.router";
// // // import softPlayRouter from "./softPlay.router";
// // // import migrationReportRouter from "./migrationReport.router";
// // // import expenseReportRouter from "./expenseReport.router";
// // // import platformRouter from "./platform.router";
// // // import appStatusRouter from "./appStatus.router";
// // // import eodRouter from "./eod.router";
// // // import eodEmailSettingsRouter from "./eodEmailSettings.router";
// // // import deviceFirmwareRouter from "./deviceFirmware.router";
// // // import loginLogRouter from "./loginLog.router";
// // // import customerSegmentRouter from "./customerSegment.router";
// // // import cashDrawerRouter from "./cashDrawer.router";
// // // import cashDrawerEmailSettingsRouter from "./cashDrawerEmailSettings.router";
// // // import auditLogRouter from "./auditLog.router";
// // // import eodWhatsappSettingsRouter from "./eodWhatsappSettings.router";
// // // import cashDrawerWhatsappSettingsRouter from "./cashDrawerWhatsappSettings.router";
// // // import partyRouter from "./party.router";
// // // import legacyMigrationRouter from "./legacyMigration.router";
// // // import testDataPurgeRouter from "./testDataPurge.router";
// // // import keycardRouter from "./keycard.router";
// // // import birthdayWishRouter from "./birthdayWish.router";
// // // import platformReleaseRouter from "./platformRelease.router";
// // // import { requireDeploymentMode } from "../../middlewares/requireDeploymentMode.middleware";
// // // import appUpdateRouter from "./appUpdate.router";
// // // // import filesRouter from "./files.router";
// // // // import customerProfileRouter from "./customerProfile.router";
// // // // import customerProfileRouter from "./customerprofile.router";
// // // const v1Router = express.Router();

// // // v1Router.use("/ping", pingRouter);
// // // v1Router.use("/tenant-settings", tenantSettingsRouter);
// // // v1Router.use("/tenants", tenantRouter);
// // // v1Router.use("/locations", locationRouter);
// // // v1Router.use("/locations", locationReceiptSettingsRouter);
// // // v1Router.use("/auth", authRouter);
// // // v1Router.use("/sessions", sessionRouter);
// // // v1Router.use("/users", userRouter);
// // // v1Router.use("/packages", packageRouter);
// // // v1Router.use("/customers", customerRouter);
// // // // NEW - must stay ABOVE the /cards router below so /cards/reports/live-taps is matched first.
// // // v1Router.use("/cards", liveTapsRouter);
// // // v1Router.use("/cards", cardRouter);
// // // v1Router.use("/legacy-migration", legacyMigrationRouter);
// // // v1Router.use("/data-purge", testDataPurgeRouter);
// // // v1Router.use("/keycards", keycardRouter);
// // // v1Router.use("/birthday-wishes", birthdayWishRouter);
// // // // NEW - Card Categories (Bronze/Silver/Gold/VIP, or a single
// // // // "Standard" category) with their own real stock, replacing
// // // // inventory_items.is_card_stock for card issuance.
// // // v1Router.use("/card-categories", cardCategoryRouter);
// // // v1Router.use("/devices", deviceRouter);
// // // v1Router.use("/expenses", expenseRouter);
// // // v1Router.use("/coupons", couponRouter);
// // // v1Router.use("/inventory", inventoryRouter);
// // // v1Router.use("/prizes", prizeRouter);
// // // v1Router.use("/redemptions", redemptionRouter);
// // // v1Router.use("/reader-gateway", readerGatewayRouter);
// // // v1Router.use("/reports", reportRouter);
// // // v1Router.use("/invoices", invoiceRouter);
// // // v1Router.use("/invoice-settings", invoiceSettingsRouter);
// // // v1Router.use("/gst-profiles", gstProfileRouter);
// // // v1Router.use("/customer-auth", customerAuthRouter);
// // // v1Router.use("/permissions", permissionsRouter);
// // // v1Router.use("/employees", employeeRouter);
// // // v1Router.use("/bookings", bookingRouter);
// // // v1Router.use("/parties", partyRouter);
// // // v1Router.use("/price-schedules", priceScheduleRouter);
// // // v1Router.use("/automation-rules", automationRuleRouter);
// // // v1Router.use("/offline", offlineSyncRouter);
// // // v1Router.use("/direct-sales", directSaleRouter);
// // // v1Router.use("/dashboard", dashboardRouter);
// // // v1Router.use("/payments", paymentRouter);
// // // v1Router.use("/announcements", announcementRouter);
// // // v1Router.use("/promo-slides", promoSlideRouter);
// // // v1Router.use("/uploads", uploadRouter);
// // // v1Router.use("/soft-play", softPlayRouter);
// // // v1Router.use("/reports", migrationReportRouter);
// // // v1Router.use("/reports", expenseReportRouter);

// // // v1Router.use("/updates", appUpdateRouter);
// // // // Phase 1B - the platform console exists only on the internal server. With
// // // // DEPLOYMENT_MODE unset (today) this changes nothing; on a client server
// // // // these answer 404.
// // // v1Router.use(
// // //   "/platform/app-releases",
// // //   requireDeploymentMode("internal"),
// // //   platformReleaseRouter,
// // // );
// // // v1Router.use("/platform", requireDeploymentMode("internal"), platformRouter);
// // // v1Router.use("/app-status", appStatusRouter);
// // // v1Router.use("/eod", eodRouter);
// // // v1Router.use("/eod-email-settings", eodEmailSettingsRouter);
// // // v1Router.use("/device-firmware", deviceFirmwareRouter);
// // // v1Router.use("/login-logs", loginLogRouter);
// // // v1Router.use("/customer-segments", customerSegmentRouter);
// // // v1Router.use("/cash-drawer", cashDrawerRouter);
// // // v1Router.use("/cash-drawer-email-settings", cashDrawerEmailSettingsRouter);
// // // v1Router.use("/audit-logs", auditLogRouter);
// // // v1Router.use(
// // //   "/cash-drawer-whatsapp-settings",
// // //   cashDrawerWhatsappSettingsRouter,
// // // );
// // // v1Router.use("/eod-whatsapp-settings", eodWhatsappSettingsRouter);
// // // v1Router.use("/expense-categories", expenseCategoryRouter);
// // // // v1Router.use("/files", filesRouter);
// // // // v1Router.use("/customer-profile", customerProfileRouter);

// // // export default v1Router;

// // // // import express from "express";
// // // // import pingRouter from "./ping.router";
// // // // import tenantRouter from "./tenant.router";
// // // // import locationRouter from "./location.router";
// // // // import authRouter from "./auth.router";
// // // // import userRouter from "./user.router";
// // // // import customerRouter from "./customer.router";
// // // // import cardCategoryRouter from "./cardCategory.router";
// // // // import cardRouter from "./card.router";
// // // // // NEW - Live Tap Feed (all games, real time). Own router so card.router.ts is untouched.
// // // // import liveTapsRouter from "./liveTaps.router";
// // // // import deviceRouter from "./device.router";
// // // // import expenseRouter from "./expense.router";
// // // // import expenseCategoryRouter from "./expenseCategory.router";
// // // // import couponRouter from "./coupon.router";
// // // // import inventoryRouter from "./inventory.router";
// // // // import prizeRouter from "./prize.router";
// // // // import redemptionRouter from "./redemption.router";
// // // // import readerGatewayRouter from "./readerGateway.router";
// // // // import packageRouter from "./package.router";
// // // // import reportRouter from "./report.router";
// // // // import tenantSettingsRouter from "./tenantSettings.router";
// // // // import locationReceiptSettingsRouter from "./locationReceiptSettings.router";
// // // // import invoiceRouter from "./invoice.router";
// // // // import invoiceSettingsRouter from "./invoiceSettings.router";
// // // // import gstProfileRouter from "./tenantGstProfile.router";
// // // // import customerAuthRouter from "./customerAuth.router";
// // // // import permissionsRouter from "./permissions.router";
// // // // import employeeRouter from "./employee.router";
// // // // import bookingRouter from "./booking.router";
// // // // import priceScheduleRouter from "./priceSchedule.router";
// // // // import automationRuleRouter from "./automationRule.router";
// // // // import offlineSyncRouter from "./offlineSync.router";
// // // // import directSaleRouter from "./directSale.router";
// // // // import dashboardRouter from "./dashboard.router";
// // // // import paymentRouter from "./payment.router";
// // // // import announcementRouter from "./announcement.router";
// // // // import uploadRouter from "./upload.router";
// // // // import promoSlideRouter from "./promoSlide.router";
// // // // import softPlayRouter from "./softPlay.router";
// // // // import migrationReportRouter from "./migrationReport.router";
// // // // import expenseReportRouter from "./expenseReport.router";
// // // // import platformRouter from "./platform.router";
// // // // import appStatusRouter from "./appStatus.router";
// // // // import eodRouter from "./eod.router";
// // // // import eodEmailSettingsRouter from "./eodEmailSettings.router";
// // // // import deviceFirmwareRouter from "./deviceFirmware.router";
// // // // import loginLogRouter from "./loginLog.router";
// // // // import customerSegmentRouter from "./customerSegment.router";
// // // // import cashDrawerRouter from "./cashDrawer.router";
// // // // import cashDrawerEmailSettingsRouter from "./cashDrawerEmailSettings.router";
// // // // import auditLogRouter from "./auditLog.router";
// // // // import eodWhatsappSettingsRouter from "./eodWhatsappSettings.router";
// // // // import cashDrawerWhatsappSettingsRouter from "./cashDrawerWhatsappSettings.router";
// // // // import partyRouter from "./party.router";
// // // // import legacyMigrationRouter from "./legacyMigration.router";
// // // // import testDataPurgeRouter from "./testDataPurge.router";
// // // // import keycardRouter from "./keycard.router";
// // // // import birthdayWishRouter from "./birthdayWish.router";
// // // // import platformReleaseRouter from "./platformRelease.router";
// // // // import appUpdateRouter from "./appUpdate.router";
// // // // // import filesRouter from "./files.router";
// // // // // import customerProfileRouter from "./customerProfile.router";
// // // // // import customerProfileRouter from "./customerprofile.router";
// // // // const v1Router = express.Router();

// // // // v1Router.use("/ping", pingRouter);
// // // // v1Router.use("/tenant-settings", tenantSettingsRouter);
// // // // v1Router.use("/tenants", tenantRouter);
// // // // v1Router.use("/locations", locationRouter);
// // // // v1Router.use("/locations", locationReceiptSettingsRouter);
// // // // v1Router.use("/auth", authRouter);
// // // // v1Router.use("/users", userRouter);
// // // // v1Router.use("/packages", packageRouter);
// // // // v1Router.use("/customers", customerRouter);
// // // // // NEW - must stay ABOVE the /cards router below so /cards/reports/live-taps is matched first.
// // // // v1Router.use("/cards", liveTapsRouter);
// // // // v1Router.use("/cards", cardRouter);
// // // // v1Router.use("/legacy-migration", legacyMigrationRouter);
// // // // v1Router.use("/data-purge", testDataPurgeRouter);
// // // // v1Router.use("/keycards", keycardRouter);
// // // // v1Router.use("/birthday-wishes", birthdayWishRouter);
// // // // // NEW - Card Categories (Bronze/Silver/Gold/VIP, or a single
// // // // // "Standard" category) with their own real stock, replacing
// // // // // inventory_items.is_card_stock for card issuance.
// // // // v1Router.use("/card-categories", cardCategoryRouter);
// // // // v1Router.use("/devices", deviceRouter);
// // // // v1Router.use("/expenses", expenseRouter);
// // // // v1Router.use("/coupons", couponRouter);
// // // // v1Router.use("/inventory", inventoryRouter);
// // // // v1Router.use("/prizes", prizeRouter);
// // // // v1Router.use("/redemptions", redemptionRouter);
// // // // v1Router.use("/reader-gateway", readerGatewayRouter);
// // // // v1Router.use("/reports", reportRouter);
// // // // v1Router.use("/invoices", invoiceRouter);
// // // // v1Router.use("/invoice-settings", invoiceSettingsRouter);
// // // // v1Router.use("/gst-profiles", gstProfileRouter);
// // // // v1Router.use("/customer-auth", customerAuthRouter);
// // // // v1Router.use("/permissions", permissionsRouter);
// // // // v1Router.use("/employees", employeeRouter);
// // // // v1Router.use("/bookings", bookingRouter);
// // // // v1Router.use("/parties", partyRouter);
// // // // v1Router.use("/price-schedules", priceScheduleRouter);
// // // // v1Router.use("/automation-rules", automationRuleRouter);
// // // // v1Router.use("/offline", offlineSyncRouter);
// // // // v1Router.use("/direct-sales", directSaleRouter);
// // // // v1Router.use("/dashboard", dashboardRouter);
// // // // v1Router.use("/payments", paymentRouter);
// // // // v1Router.use("/announcements", announcementRouter);
// // // // v1Router.use("/promo-slides", promoSlideRouter);
// // // // v1Router.use("/uploads", uploadRouter);
// // // // v1Router.use("/soft-play", softPlayRouter);
// // // // v1Router.use("/reports", migrationReportRouter);
// // // // v1Router.use("/reports", expenseReportRouter);

// // // // v1Router.use("/updates", appUpdateRouter);
// // // // v1Router.use("/platform/app-releases", platformReleaseRouter);
// // // // v1Router.use("/platform", platformRouter);
// // // // v1Router.use("/app-status", appStatusRouter);
// // // // v1Router.use("/eod", eodRouter);
// // // // v1Router.use("/eod-email-settings", eodEmailSettingsRouter);
// // // // v1Router.use("/device-firmware", deviceFirmwareRouter);
// // // // v1Router.use("/login-logs", loginLogRouter);
// // // // v1Router.use("/customer-segments", customerSegmentRouter);
// // // // v1Router.use("/cash-drawer", cashDrawerRouter);
// // // // v1Router.use("/cash-drawer-email-settings", cashDrawerEmailSettingsRouter);
// // // // v1Router.use("/audit-logs", auditLogRouter);
// // // // v1Router.use(
// // // //   "/cash-drawer-whatsapp-settings",
// // // //   cashDrawerWhatsappSettingsRouter,
// // // // );
// // // // v1Router.use("/eod-whatsapp-settings", eodWhatsappSettingsRouter);
// // // // v1Router.use("/expense-categories", expenseCategoryRouter);
// // // // // v1Router.use("/files", filesRouter);
// // // // // v1Router.use("/customer-profile", customerProfileRouter);

// // // // export default v1Router;

// // // import express from "express";
// // // import pingRouter from "./ping.router";
// // // import tenantRouter from "./tenant.router";
// // // import locationRouter from "./location.router";
// // // import authRouter from "./auth.router";
// // // import userRouter from "./user.router";
// // // import customerRouter from "./customer.router";
// // // import cardCategoryRouter from "./cardCategory.router";
// // // import cardRouter from "./card.router";
// // // // NEW - Live Tap Feed (all games, real time). Own router so card.router.ts is untouched.
// // // import liveTapsRouter from "./liveTaps.router";
// // // import deviceRouter from "./device.router";
// // // import expenseRouter from "./expense.router";
// // // import expenseCategoryRouter from "./expenseCategory.router";
// // // import couponRouter from "./coupon.router";
// // // import inventoryRouter from "./inventory.router";
// // // import prizeRouter from "./prize.router";
// // // import redemptionRouter from "./redemption.router";
// // // import readerGatewayRouter from "./readerGateway.router";
// // // import packageRouter from "./package.router";
// // // import reportRouter from "./report.router";
// // // import tenantSettingsRouter from "./tenantSettings.router";
// // // import locationReceiptSettingsRouter from "./locationReceiptSettings.router";
// // // import invoiceRouter from "./invoice.router";
// // // import invoiceSettingsRouter from "./invoiceSettings.router";
// // // import gstProfileRouter from "./tenantGstProfile.router";
// // // import customerAuthRouter from "./customerAuth.router";
// // // import permissionsRouter from "./permissions.router";
// // // import employeeRouter from "./employee.router";
// // // import bookingRouter from "./booking.router";
// // // import priceScheduleRouter from "./priceSchedule.router";
// // // import automationRuleRouter from "./automationRule.router";
// // // import offlineSyncRouter from "./offlineSync.router";
// // // import directSaleRouter from "./directSale.router";
// // // import dashboardRouter from "./dashboard.router";
// // // import paymentRouter from "./payment.router";
// // // import announcementRouter from "./announcement.router";
// // // import uploadRouter from "./upload.router";
// // // import promoSlideRouter from "./promoSlide.router";
// // // import softPlayRouter from "./softPlay.router";
// // // import migrationReportRouter from "./migrationReport.router";
// // // import expenseReportRouter from "./expenseReport.router";
// // // import platformRouter from "./platform.router";
// // // import appStatusRouter from "./appStatus.router";
// // // import eodRouter from "./eod.router";
// // // import eodEmailSettingsRouter from "./eodEmailSettings.router";
// // // import deviceFirmwareRouter from "./deviceFirmware.router";
// // // import loginLogRouter from "./loginLog.router";
// // // import customerSegmentRouter from "./customerSegment.router";
// // // import cashDrawerRouter from "./cashDrawer.router";
// // // import cashDrawerEmailSettingsRouter from "./cashDrawerEmailSettings.router";
// // // import auditLogRouter from "./auditLog.router";
// // // import eodWhatsappSettingsRouter from "./eodWhatsappSettings.router";
// // // import cashDrawerWhatsappSettingsRouter from "./cashDrawerWhatsappSettings.router";
// // // import partyRouter from "./party.router";
// // // import legacyMigrationRouter from "./legacyMigration.router";
// // // import testDataPurgeRouter from "./testDataPurge.router";
// // // import keycardRouter from "./keycard.router";
// // // import birthdayWishRouter from "./birthdayWish.router";
// // // import platformReleaseRouter from "./platformRelease.router";
// // // import { requireDeploymentMode } from "../../middlewares/requireDeploymentMode.middleware";
// // // import appUpdateRouter from "./appUpdate.router";
// // // // import filesRouter from "./files.router";
// // // // import customerProfileRouter from "./customerProfile.router";
// // // // import customerProfileRouter from "./customerprofile.router";
// // // const v1Router = express.Router();

// // // v1Router.use("/ping", pingRouter);
// // // v1Router.use("/tenant-settings", tenantSettingsRouter);
// // // v1Router.use("/tenants", tenantRouter);
// // // v1Router.use("/locations", locationRouter);
// // // v1Router.use("/locations", locationReceiptSettingsRouter);
// // // v1Router.use("/auth", authRouter);
// // // v1Router.use("/users", userRouter);
// // // v1Router.use("/packages", packageRouter);
// // // v1Router.use("/customers", customerRouter);
// // // // NEW - must stay ABOVE the /cards router below so /cards/reports/live-taps is matched first.
// // // v1Router.use("/cards", liveTapsRouter);
// // // v1Router.use("/cards", cardRouter);
// // // v1Router.use("/legacy-migration", legacyMigrationRouter);
// // // v1Router.use("/data-purge", testDataPurgeRouter);
// // // v1Router.use("/keycards", keycardRouter);
// // // v1Router.use("/birthday-wishes", birthdayWishRouter);
// // // // NEW - Card Categories (Bronze/Silver/Gold/VIP, or a single
// // // // "Standard" category) with their own real stock, replacing
// // // // inventory_items.is_card_stock for card issuance.
// // // v1Router.use("/card-categories", cardCategoryRouter);
// // // v1Router.use("/devices", deviceRouter);
// // // v1Router.use("/expenses", expenseRouter);
// // // v1Router.use("/coupons", couponRouter);
// // // v1Router.use("/inventory", inventoryRouter);
// // // v1Router.use("/prizes", prizeRouter);
// // // v1Router.use("/redemptions", redemptionRouter);
// // // v1Router.use("/reader-gateway", readerGatewayRouter);
// // // v1Router.use("/reports", reportRouter);
// // // v1Router.use("/invoices", invoiceRouter);
// // // v1Router.use("/invoice-settings", invoiceSettingsRouter);
// // // v1Router.use("/gst-profiles", gstProfileRouter);
// // // v1Router.use("/customer-auth", customerAuthRouter);
// // // v1Router.use("/permissions", permissionsRouter);
// // // v1Router.use("/employees", employeeRouter);
// // // v1Router.use("/bookings", bookingRouter);
// // // v1Router.use("/parties", partyRouter);
// // // v1Router.use("/price-schedules", priceScheduleRouter);
// // // v1Router.use("/automation-rules", automationRuleRouter);
// // // v1Router.use("/offline", offlineSyncRouter);
// // // v1Router.use("/direct-sales", directSaleRouter);
// // // v1Router.use("/dashboard", dashboardRouter);
// // // v1Router.use("/payments", paymentRouter);
// // // v1Router.use("/announcements", announcementRouter);
// // // v1Router.use("/promo-slides", promoSlideRouter);
// // // v1Router.use("/uploads", uploadRouter);
// // // v1Router.use("/soft-play", softPlayRouter);
// // // v1Router.use("/reports", migrationReportRouter);
// // // v1Router.use("/reports", expenseReportRouter);

// // // v1Router.use("/updates", appUpdateRouter);
// // // // Phase 1B - the platform console exists only on the internal server. With
// // // // DEPLOYMENT_MODE unset (today) this changes nothing; on a client server
// // // // these answer 404.
// // // v1Router.use(
// // //   "/platform/app-releases",
// // //   requireDeploymentMode("internal"),
// // //   platformReleaseRouter,
// // // );
// // // v1Router.use("/platform", requireDeploymentMode("internal"), platformRouter);
// // // v1Router.use("/app-status", appStatusRouter);
// // // v1Router.use("/eod", eodRouter);
// // // v1Router.use("/eod-email-settings", eodEmailSettingsRouter);
// // // v1Router.use("/device-firmware", deviceFirmwareRouter);
// // // v1Router.use("/login-logs", loginLogRouter);
// // // v1Router.use("/customer-segments", customerSegmentRouter);
// // // v1Router.use("/cash-drawer", cashDrawerRouter);
// // // v1Router.use("/cash-drawer-email-settings", cashDrawerEmailSettingsRouter);
// // // v1Router.use("/audit-logs", auditLogRouter);
// // // v1Router.use(
// // //   "/cash-drawer-whatsapp-settings",
// // //   cashDrawerWhatsappSettingsRouter,
// // // );
// // // v1Router.use("/eod-whatsapp-settings", eodWhatsappSettingsRouter);
// // // v1Router.use("/expense-categories", expenseCategoryRouter);
// // // // v1Router.use("/files", filesRouter);
// // // // v1Router.use("/customer-profile", customerProfileRouter);

// // // export default v1Router;

// // // import express from "express";
// // // import pingRouter from "./ping.router";
// // // import tenantRouter from "./tenant.router";
// // // import locationRouter from "./location.router";
// // // import authRouter from "./auth.router";
// // // import userRouter from "./user.router";
// // // import customerRouter from "./customer.router";
// // // import cardCategoryRouter from "./cardCategory.router";
// // // import cardRouter from "./card.router";
// // // // NEW - Live Tap Feed (all games, real time). Own router so card.router.ts is untouched.
// // // import liveTapsRouter from "./liveTaps.router";
// // // import deviceRouter from "./device.router";
// // // import expenseRouter from "./expense.router";
// // // import expenseCategoryRouter from "./expenseCategory.router";
// // // import couponRouter from "./coupon.router";
// // // import inventoryRouter from "./inventory.router";
// // // import prizeRouter from "./prize.router";
// // // import redemptionRouter from "./redemption.router";
// // // import readerGatewayRouter from "./readerGateway.router";
// // // import packageRouter from "./package.router";
// // // import reportRouter from "./report.router";
// // // import tenantSettingsRouter from "./tenantSettings.router";
// // // import locationReceiptSettingsRouter from "./locationReceiptSettings.router";
// // // import invoiceRouter from "./invoice.router";
// // // import invoiceSettingsRouter from "./invoiceSettings.router";
// // // import gstProfileRouter from "./tenantGstProfile.router";
// // // import customerAuthRouter from "./customerAuth.router";
// // // import permissionsRouter from "./permissions.router";
// // // import employeeRouter from "./employee.router";
// // // import bookingRouter from "./booking.router";
// // // import priceScheduleRouter from "./priceSchedule.router";
// // // import automationRuleRouter from "./automationRule.router";
// // // import offlineSyncRouter from "./offlineSync.router";
// // // import directSaleRouter from "./directSale.router";
// // // import dashboardRouter from "./dashboard.router";
// // // import paymentRouter from "./payment.router";
// // // import announcementRouter from "./announcement.router";
// // // import uploadRouter from "./upload.router";
// // // import promoSlideRouter from "./promoSlide.router";
// // // import softPlayRouter from "./softPlay.router";
// // // import migrationReportRouter from "./migrationReport.router";
// // // import expenseReportRouter from "./expenseReport.router";
// // // import platformRouter from "./platform.router";
// // // import appStatusRouter from "./appStatus.router";
// // // import eodRouter from "./eod.router";
// // // import eodEmailSettingsRouter from "./eodEmailSettings.router";
// // // import deviceFirmwareRouter from "./deviceFirmware.router";
// // // import loginLogRouter from "./loginLog.router";
// // // import customerSegmentRouter from "./customerSegment.router";
// // // import cashDrawerRouter from "./cashDrawer.router";
// // // import cashDrawerEmailSettingsRouter from "./cashDrawerEmailSettings.router";
// // // import auditLogRouter from "./auditLog.router";
// // // import eodWhatsappSettingsRouter from "./eodWhatsappSettings.router";
// // // import cashDrawerWhatsappSettingsRouter from "./cashDrawerWhatsappSettings.router";
// // // import partyRouter from "./party.router";
// // // import legacyMigrationRouter from "./legacyMigration.router";
// // // import testDataPurgeRouter from "./testDataPurge.router";
// // // import keycardRouter from "./keycard.router";
// // // import birthdayWishRouter from "./birthdayWish.router";
// // // import platformReleaseRouter from "./platformRelease.router";
// // // import appUpdateRouter from "./appUpdate.router";
// // // // import filesRouter from "./files.router";
// // // // import customerProfileRouter from "./customerProfile.router";
// // // // import customerProfileRouter from "./customerprofile.router";
// // // const v1Router = express.Router();

// // // v1Router.use("/ping", pingRouter);
// // // v1Router.use("/tenant-settings", tenantSettingsRouter);
// // // v1Router.use("/tenants", tenantRouter);
// // // v1Router.use("/locations", locationRouter);
// // // v1Router.use("/locations", locationReceiptSettingsRouter);
// // // v1Router.use("/auth", authRouter);
// // // v1Router.use("/users", userRouter);
// // // v1Router.use("/packages", packageRouter);
// // // v1Router.use("/customers", customerRouter);
// // // // NEW - must stay ABOVE the /cards router below so /cards/reports/live-taps is matched first.
// // // v1Router.use("/cards", liveTapsRouter);
// // // v1Router.use("/cards", cardRouter);
// // // v1Router.use("/legacy-migration", legacyMigrationRouter);
// // // v1Router.use("/data-purge", testDataPurgeRouter);
// // // v1Router.use("/keycards", keycardRouter);
// // // v1Router.use("/birthday-wishes", birthdayWishRouter);
// // // // NEW - Card Categories (Bronze/Silver/Gold/VIP, or a single
// // // // "Standard" category) with their own real stock, replacing
// // // // inventory_items.is_card_stock for card issuance.
// // // v1Router.use("/card-categories", cardCategoryRouter);
// // // v1Router.use("/devices", deviceRouter);
// // // v1Router.use("/expenses", expenseRouter);
// // // v1Router.use("/coupons", couponRouter);
// // // v1Router.use("/inventory", inventoryRouter);
// // // v1Router.use("/prizes", prizeRouter);
// // // v1Router.use("/redemptions", redemptionRouter);
// // // v1Router.use("/reader-gateway", readerGatewayRouter);
// // // v1Router.use("/reports", reportRouter);
// // // v1Router.use("/invoices", invoiceRouter);
// // // v1Router.use("/invoice-settings", invoiceSettingsRouter);
// // // v1Router.use("/gst-profiles", gstProfileRouter);
// // // v1Router.use("/customer-auth", customerAuthRouter);
// // // v1Router.use("/permissions", permissionsRouter);
// // // v1Router.use("/employees", employeeRouter);
// // // v1Router.use("/bookings", bookingRouter);
// // // v1Router.use("/parties", partyRouter);
// // // v1Router.use("/price-schedules", priceScheduleRouter);
// // // v1Router.use("/automation-rules", automationRuleRouter);
// // // v1Router.use("/offline", offlineSyncRouter);
// // // v1Router.use("/direct-sales", directSaleRouter);
// // // v1Router.use("/dashboard", dashboardRouter);
// // // v1Router.use("/payments", paymentRouter);
// // // v1Router.use("/announcements", announcementRouter);
// // // v1Router.use("/promo-slides", promoSlideRouter);
// // // v1Router.use("/uploads", uploadRouter);
// // // v1Router.use("/soft-play", softPlayRouter);
// // // v1Router.use("/reports", migrationReportRouter);
// // // v1Router.use("/reports", expenseReportRouter);

// // // v1Router.use("/updates", appUpdateRouter);
// // // v1Router.use("/platform/app-releases", platformReleaseRouter);
// // // v1Router.use("/platform", platformRouter);
// // // v1Router.use("/app-status", appStatusRouter);
// // // v1Router.use("/eod", eodRouter);
// // // v1Router.use("/eod-email-settings", eodEmailSettingsRouter);
// // // v1Router.use("/device-firmware", deviceFirmwareRouter);
// // // v1Router.use("/login-logs", loginLogRouter);
// // // v1Router.use("/customer-segments", customerSegmentRouter);
// // // v1Router.use("/cash-drawer", cashDrawerRouter);
// // // v1Router.use("/cash-drawer-email-settings", cashDrawerEmailSettingsRouter);
// // // v1Router.use("/audit-logs", auditLogRouter);
// // // v1Router.use(
// // //   "/cash-drawer-whatsapp-settings",
// // //   cashDrawerWhatsappSettingsRouter,
// // // );
// // // v1Router.use("/eod-whatsapp-settings", eodWhatsappSettingsRouter);
// // // v1Router.use("/expense-categories", expenseCategoryRouter);
// // // // v1Router.use("/files", filesRouter);
// // // // v1Router.use("/customer-profile", customerProfileRouter);

// // // export default v1Router;

// // import express from "express";
// // import pingRouter from "./ping.router";
// // import tenantRouter from "./tenant.router";
// // import locationRouter from "./location.router";
// // import authRouter from "./auth.router";
// // import sessionRouter from "./session.router";
// // import twoFactorRouter from "./twoFactor.router";
// // import userRouter from "./user.router";
// // import customerRouter from "./customer.router";
// // import cardCategoryRouter from "./cardCategory.router";
// // import cardRouter from "./card.router";
// // // NEW - Live Tap Feed (all games, real time). Own router so card.router.ts is untouched.
// // import liveTapsRouter from "./liveTaps.router";
// // import deviceRouter from "./device.router";
// // import expenseRouter from "./expense.router";
// // import expenseCategoryRouter from "./expenseCategory.router";
// // import couponRouter from "./coupon.router";
// // import inventoryRouter from "./inventory.router";
// // import prizeRouter from "./prize.router";
// // import redemptionRouter from "./redemption.router";
// // import readerGatewayRouter from "./readerGateway.router";
// // import packageRouter from "./package.router";
// // import reportRouter from "./report.router";
// // import tenantSettingsRouter from "./tenantSettings.router";
// // import locationReceiptSettingsRouter from "./locationReceiptSettings.router";
// // import invoiceRouter from "./invoice.router";
// // import invoiceSettingsRouter from "./invoiceSettings.router";
// // import gstProfileRouter from "./tenantGstProfile.router";
// // import customerAuthRouter from "./customerAuth.router";
// // import permissionsRouter from "./permissions.router";
// // import employeeRouter from "./employee.router";
// // import bookingRouter from "./booking.router";
// // import priceScheduleRouter from "./priceSchedule.router";
// // import automationRuleRouter from "./automationRule.router";
// // import offlineSyncRouter from "./offlineSync.router";
// // import directSaleRouter from "./directSale.router";
// // import dashboardRouter from "./dashboard.router";
// // import paymentRouter from "./payment.router";
// // import announcementRouter from "./announcement.router";
// // import uploadRouter from "./upload.router";
// // import promoSlideRouter from "./promoSlide.router";
// // import softPlayRouter from "./softPlay.router";
// // import migrationReportRouter from "./migrationReport.router";
// // import expenseReportRouter from "./expenseReport.router";
// // import platformRouter from "./platform.router";
// // import appStatusRouter from "./appStatus.router";
// // import eodRouter from "./eod.router";
// // import eodEmailSettingsRouter from "./eodEmailSettings.router";
// // import deviceFirmwareRouter from "./deviceFirmware.router";
// // import loginLogRouter from "./loginLog.router";
// // import customerSegmentRouter from "./customerSegment.router";
// // import cashDrawerRouter from "./cashDrawer.router";
// // import cashDrawerEmailSettingsRouter from "./cashDrawerEmailSettings.router";
// // import auditLogRouter from "./auditLog.router";
// // import eodWhatsappSettingsRouter from "./eodWhatsappSettings.router";
// // import cashDrawerWhatsappSettingsRouter from "./cashDrawerWhatsappSettings.router";
// // import partyRouter from "./party.router";
// // import legacyMigrationRouter from "./legacyMigration.router";
// // import testDataPurgeRouter from "./testDataPurge.router";
// // import keycardRouter from "./keycard.router";
// // import birthdayWishRouter from "./birthdayWish.router";
// // import platformReleaseRouter from "./platformRelease.router";
// // import { requireDeploymentMode } from "../../middlewares/requireDeploymentMode.middleware";
// // import appUpdateRouter from "./appUpdate.router";
// // // import filesRouter from "./files.router";
// // // import customerProfileRouter from "./customerProfile.router";
// // // import customerProfileRouter from "./customerprofile.router";
// // const v1Router = express.Router();

// // v1Router.use("/ping", pingRouter);
// // v1Router.use("/tenant-settings", tenantSettingsRouter);
// // v1Router.use("/tenants", tenantRouter);
// // v1Router.use("/locations", locationRouter);
// // v1Router.use("/locations", locationReceiptSettingsRouter);
// // v1Router.use("/auth", authRouter);
// // v1Router.use("/sessions", sessionRouter);
// // v1Router.use("/2fa", twoFactorRouter);
// // v1Router.use("/users", userRouter);
// // v1Router.use("/packages", packageRouter);
// // v1Router.use("/customers", customerRouter);
// // // NEW - must stay ABOVE the /cards router below so /cards/reports/live-taps is matched first.
// // v1Router.use("/cards", liveTapsRouter);
// // v1Router.use("/cards", cardRouter);
// // v1Router.use("/legacy-migration", legacyMigrationRouter);
// // v1Router.use("/data-purge", testDataPurgeRouter);
// // v1Router.use("/keycards", keycardRouter);
// // v1Router.use("/birthday-wishes", birthdayWishRouter);
// // // NEW - Card Categories (Bronze/Silver/Gold/VIP, or a single
// // // "Standard" category) with their own real stock, replacing
// // // inventory_items.is_card_stock for card issuance.
// // v1Router.use("/card-categories", cardCategoryRouter);
// // v1Router.use("/devices", deviceRouter);
// // v1Router.use("/expenses", expenseRouter);
// // v1Router.use("/coupons", couponRouter);
// // v1Router.use("/inventory", inventoryRouter);
// // v1Router.use("/prizes", prizeRouter);
// // v1Router.use("/redemptions", redemptionRouter);
// // v1Router.use("/reader-gateway", readerGatewayRouter);
// // v1Router.use("/reports", reportRouter);
// // v1Router.use("/invoices", invoiceRouter);
// // v1Router.use("/invoice-settings", invoiceSettingsRouter);
// // v1Router.use("/gst-profiles", gstProfileRouter);
// // v1Router.use("/customer-auth", customerAuthRouter);
// // v1Router.use("/permissions", permissionsRouter);
// // v1Router.use("/employees", employeeRouter);
// // v1Router.use("/bookings", bookingRouter);
// // v1Router.use("/parties", partyRouter);
// // v1Router.use("/price-schedules", priceScheduleRouter);
// // v1Router.use("/automation-rules", automationRuleRouter);
// // v1Router.use("/offline", offlineSyncRouter);
// // v1Router.use("/direct-sales", directSaleRouter);
// // v1Router.use("/dashboard", dashboardRouter);
// // v1Router.use("/payments", paymentRouter);
// // v1Router.use("/announcements", announcementRouter);
// // v1Router.use("/promo-slides", promoSlideRouter);
// // v1Router.use("/uploads", uploadRouter);
// // v1Router.use("/soft-play", softPlayRouter);
// // v1Router.use("/reports", migrationReportRouter);
// // v1Router.use("/reports", expenseReportRouter);

// // v1Router.use("/updates", appUpdateRouter);
// // // Phase 1B - the platform console exists only on the internal server. With
// // // DEPLOYMENT_MODE unset (today) this changes nothing; on a client server
// // // these answer 404.
// // v1Router.use(
// //   "/platform/app-releases",
// //   requireDeploymentMode("internal"),
// //   platformReleaseRouter,
// // );
// // v1Router.use("/platform", requireDeploymentMode("internal"), platformRouter);
// // v1Router.use("/app-status", appStatusRouter);
// // v1Router.use("/eod", eodRouter);
// // v1Router.use("/eod-email-settings", eodEmailSettingsRouter);
// // v1Router.use("/device-firmware", deviceFirmwareRouter);
// // v1Router.use("/login-logs", loginLogRouter);
// // v1Router.use("/customer-segments", customerSegmentRouter);
// // v1Router.use("/cash-drawer", cashDrawerRouter);
// // v1Router.use("/cash-drawer-email-settings", cashDrawerEmailSettingsRouter);
// // v1Router.use("/audit-logs", auditLogRouter);
// // v1Router.use(
// //   "/cash-drawer-whatsapp-settings",
// //   cashDrawerWhatsappSettingsRouter,
// // );
// // v1Router.use("/eod-whatsapp-settings", eodWhatsappSettingsRouter);
// // v1Router.use("/expense-categories", expenseCategoryRouter);
// // // v1Router.use("/files", filesRouter);
// // // v1Router.use("/customer-profile", customerProfileRouter);

// // export default v1Router;

// // // import express from "express";
// // // import pingRouter from "./ping.router";
// // // import tenantRouter from "./tenant.router";
// // // import locationRouter from "./location.router";
// // // import authRouter from "./auth.router";
// // // import userRouter from "./user.router";
// // // import customerRouter from "./customer.router";
// // // import cardCategoryRouter from "./cardCategory.router";
// // // import cardRouter from "./card.router";
// // // // NEW - Live Tap Feed (all games, real time). Own router so card.router.ts is untouched.
// // // import liveTapsRouter from "./liveTaps.router";
// // // import deviceRouter from "./device.router";
// // // import expenseRouter from "./expense.router";
// // // import expenseCategoryRouter from "./expenseCategory.router";
// // // import couponRouter from "./coupon.router";
// // // import inventoryRouter from "./inventory.router";
// // // import prizeRouter from "./prize.router";
// // // import redemptionRouter from "./redemption.router";
// // // import readerGatewayRouter from "./readerGateway.router";
// // // import packageRouter from "./package.router";
// // // import reportRouter from "./report.router";
// // // import tenantSettingsRouter from "./tenantSettings.router";
// // // import locationReceiptSettingsRouter from "./locationReceiptSettings.router";
// // // import invoiceRouter from "./invoice.router";
// // // import invoiceSettingsRouter from "./invoiceSettings.router";
// // // import gstProfileRouter from "./tenantGstProfile.router";
// // // import customerAuthRouter from "./customerAuth.router";
// // // import permissionsRouter from "./permissions.router";
// // // import employeeRouter from "./employee.router";
// // // import bookingRouter from "./booking.router";
// // // import priceScheduleRouter from "./priceSchedule.router";
// // // import automationRuleRouter from "./automationRule.router";
// // // import offlineSyncRouter from "./offlineSync.router";
// // // import directSaleRouter from "./directSale.router";
// // // import dashboardRouter from "./dashboard.router";
// // // import paymentRouter from "./payment.router";
// // // import announcementRouter from "./announcement.router";
// // // import uploadRouter from "./upload.router";
// // // import promoSlideRouter from "./promoSlide.router";
// // // import softPlayRouter from "./softPlay.router";
// // // import migrationReportRouter from "./migrationReport.router";
// // // import expenseReportRouter from "./expenseReport.router";
// // // import platformRouter from "./platform.router";
// // // import appStatusRouter from "./appStatus.router";
// // // import eodRouter from "./eod.router";
// // // import eodEmailSettingsRouter from "./eodEmailSettings.router";
// // // import deviceFirmwareRouter from "./deviceFirmware.router";
// // // import loginLogRouter from "./loginLog.router";
// // // import customerSegmentRouter from "./customerSegment.router";
// // // import cashDrawerRouter from "./cashDrawer.router";
// // // import cashDrawerEmailSettingsRouter from "./cashDrawerEmailSettings.router";
// // // import auditLogRouter from "./auditLog.router";
// // // import eodWhatsappSettingsRouter from "./eodWhatsappSettings.router";
// // // import cashDrawerWhatsappSettingsRouter from "./cashDrawerWhatsappSettings.router";
// // // import partyRouter from "./party.router";
// // // import legacyMigrationRouter from "./legacyMigration.router";
// // // import testDataPurgeRouter from "./testDataPurge.router";
// // // import keycardRouter from "./keycard.router";
// // // import birthdayWishRouter from "./birthdayWish.router";
// // // import platformReleaseRouter from "./platformRelease.router";
// // // import appUpdateRouter from "./appUpdate.router";
// // // // import filesRouter from "./files.router";
// // // // import customerProfileRouter from "./customerProfile.router";
// // // // import customerProfileRouter from "./customerprofile.router";
// // // const v1Router = express.Router();

// // // v1Router.use("/ping", pingRouter);
// // // v1Router.use("/tenant-settings", tenantSettingsRouter);
// // // v1Router.use("/tenants", tenantRouter);
// // // v1Router.use("/locations", locationRouter);
// // // v1Router.use("/locations", locationReceiptSettingsRouter);
// // // v1Router.use("/auth", authRouter);
// // // v1Router.use("/users", userRouter);
// // // v1Router.use("/packages", packageRouter);
// // // v1Router.use("/customers", customerRouter);
// // // // NEW - must stay ABOVE the /cards router below so /cards/reports/live-taps is matched first.
// // // v1Router.use("/cards", liveTapsRouter);
// // // v1Router.use("/cards", cardRouter);
// // // v1Router.use("/legacy-migration", legacyMigrationRouter);
// // // v1Router.use("/data-purge", testDataPurgeRouter);
// // // v1Router.use("/keycards", keycardRouter);
// // // v1Router.use("/birthday-wishes", birthdayWishRouter);
// // // // NEW - Card Categories (Bronze/Silver/Gold/VIP, or a single
// // // // "Standard" category) with their own real stock, replacing
// // // // inventory_items.is_card_stock for card issuance.
// // // v1Router.use("/card-categories", cardCategoryRouter);
// // // v1Router.use("/devices", deviceRouter);
// // // v1Router.use("/expenses", expenseRouter);
// // // v1Router.use("/coupons", couponRouter);
// // // v1Router.use("/inventory", inventoryRouter);
// // // v1Router.use("/prizes", prizeRouter);
// // // v1Router.use("/redemptions", redemptionRouter);
// // // v1Router.use("/reader-gateway", readerGatewayRouter);
// // // v1Router.use("/reports", reportRouter);
// // // v1Router.use("/invoices", invoiceRouter);
// // // v1Router.use("/invoice-settings", invoiceSettingsRouter);
// // // v1Router.use("/gst-profiles", gstProfileRouter);
// // // v1Router.use("/customer-auth", customerAuthRouter);
// // // v1Router.use("/permissions", permissionsRouter);
// // // v1Router.use("/employees", employeeRouter);
// // // v1Router.use("/bookings", bookingRouter);
// // // v1Router.use("/parties", partyRouter);
// // // v1Router.use("/price-schedules", priceScheduleRouter);
// // // v1Router.use("/automation-rules", automationRuleRouter);
// // // v1Router.use("/offline", offlineSyncRouter);
// // // v1Router.use("/direct-sales", directSaleRouter);
// // // v1Router.use("/dashboard", dashboardRouter);
// // // v1Router.use("/payments", paymentRouter);
// // // v1Router.use("/announcements", announcementRouter);
// // // v1Router.use("/promo-slides", promoSlideRouter);
// // // v1Router.use("/uploads", uploadRouter);
// // // v1Router.use("/soft-play", softPlayRouter);
// // // v1Router.use("/reports", migrationReportRouter);
// // // v1Router.use("/reports", expenseReportRouter);

// // // v1Router.use("/updates", appUpdateRouter);
// // // v1Router.use("/platform/app-releases", platformReleaseRouter);
// // // v1Router.use("/platform", platformRouter);
// // // v1Router.use("/app-status", appStatusRouter);
// // // v1Router.use("/eod", eodRouter);
// // // v1Router.use("/eod-email-settings", eodEmailSettingsRouter);
// // // v1Router.use("/device-firmware", deviceFirmwareRouter);
// // // v1Router.use("/login-logs", loginLogRouter);
// // // v1Router.use("/customer-segments", customerSegmentRouter);
// // // v1Router.use("/cash-drawer", cashDrawerRouter);
// // // v1Router.use("/cash-drawer-email-settings", cashDrawerEmailSettingsRouter);
// // // v1Router.use("/audit-logs", auditLogRouter);
// // // v1Router.use(
// // //   "/cash-drawer-whatsapp-settings",
// // //   cashDrawerWhatsappSettingsRouter,
// // // );
// // // v1Router.use("/eod-whatsapp-settings", eodWhatsappSettingsRouter);
// // // v1Router.use("/expense-categories", expenseCategoryRouter);
// // // // v1Router.use("/files", filesRouter);
// // // // v1Router.use("/customer-profile", customerProfileRouter);

// // // export default v1Router;

// // import express from "express";
// // import pingRouter from "./ping.router";
// // import tenantRouter from "./tenant.router";
// // import locationRouter from "./location.router";
// // import authRouter from "./auth.router";
// // import userRouter from "./user.router";
// // import customerRouter from "./customer.router";
// // import cardCategoryRouter from "./cardCategory.router";
// // import cardRouter from "./card.router";
// // // NEW - Live Tap Feed (all games, real time). Own router so card.router.ts is untouched.
// // import liveTapsRouter from "./liveTaps.router";
// // import deviceRouter from "./device.router";
// // import expenseRouter from "./expense.router";
// // import expenseCategoryRouter from "./expenseCategory.router";
// // import couponRouter from "./coupon.router";
// // import inventoryRouter from "./inventory.router";
// // import prizeRouter from "./prize.router";
// // import redemptionRouter from "./redemption.router";
// // import readerGatewayRouter from "./readerGateway.router";
// // import packageRouter from "./package.router";
// // import reportRouter from "./report.router";
// // import tenantSettingsRouter from "./tenantSettings.router";
// // import locationReceiptSettingsRouter from "./locationReceiptSettings.router";
// // import invoiceRouter from "./invoice.router";
// // import invoiceSettingsRouter from "./invoiceSettings.router";
// // import gstProfileRouter from "./tenantGstProfile.router";
// // import customerAuthRouter from "./customerAuth.router";
// // import permissionsRouter from "./permissions.router";
// // import employeeRouter from "./employee.router";
// // import bookingRouter from "./booking.router";
// // import priceScheduleRouter from "./priceSchedule.router";
// // import automationRuleRouter from "./automationRule.router";
// // import offlineSyncRouter from "./offlineSync.router";
// // import directSaleRouter from "./directSale.router";
// // import dashboardRouter from "./dashboard.router";
// // import paymentRouter from "./payment.router";
// // import announcementRouter from "./announcement.router";
// // import uploadRouter from "./upload.router";
// // import promoSlideRouter from "./promoSlide.router";
// // import softPlayRouter from "./softPlay.router";
// // import migrationReportRouter from "./migrationReport.router";
// // import expenseReportRouter from "./expenseReport.router";
// // import platformRouter from "./platform.router";
// // import appStatusRouter from "./appStatus.router";
// // import eodRouter from "./eod.router";
// // import eodEmailSettingsRouter from "./eodEmailSettings.router";
// // import deviceFirmwareRouter from "./deviceFirmware.router";
// // import loginLogRouter from "./loginLog.router";
// // import customerSegmentRouter from "./customerSegment.router";
// // import cashDrawerRouter from "./cashDrawer.router";
// // import cashDrawerEmailSettingsRouter from "./cashDrawerEmailSettings.router";
// // import auditLogRouter from "./auditLog.router";
// // import eodWhatsappSettingsRouter from "./eodWhatsappSettings.router";
// // import cashDrawerWhatsappSettingsRouter from "./cashDrawerWhatsappSettings.router";
// // import partyRouter from "./party.router";
// // import legacyMigrationRouter from "./legacyMigration.router";
// // import testDataPurgeRouter from "./testDataPurge.router";
// // import keycardRouter from "./keycard.router";
// // import birthdayWishRouter from "./birthdayWish.router";
// // import platformReleaseRouter from "./platformRelease.router";
// // import { requireDeploymentMode } from "../../middlewares/requireDeploymentMode.middleware";
// // import appUpdateRouter from "./appUpdate.router";
// // // import filesRouter from "./files.router";
// // // import customerProfileRouter from "./customerProfile.router";
// // // import customerProfileRouter from "./customerprofile.router";
// // const v1Router = express.Router();

// // v1Router.use("/ping", pingRouter);
// // v1Router.use("/tenant-settings", tenantSettingsRouter);
// // v1Router.use("/tenants", tenantRouter);
// // v1Router.use("/locations", locationRouter);
// // v1Router.use("/locations", locationReceiptSettingsRouter);
// // v1Router.use("/auth", authRouter);
// // v1Router.use("/users", userRouter);
// // v1Router.use("/packages", packageRouter);
// // v1Router.use("/customers", customerRouter);
// // // NEW - must stay ABOVE the /cards router below so /cards/reports/live-taps is matched first.
// // v1Router.use("/cards", liveTapsRouter);
// // v1Router.use("/cards", cardRouter);
// // v1Router.use("/legacy-migration", legacyMigrationRouter);
// // v1Router.use("/data-purge", testDataPurgeRouter);
// // v1Router.use("/keycards", keycardRouter);
// // v1Router.use("/birthday-wishes", birthdayWishRouter);
// // // NEW - Card Categories (Bronze/Silver/Gold/VIP, or a single
// // // "Standard" category) with their own real stock, replacing
// // // inventory_items.is_card_stock for card issuance.
// // v1Router.use("/card-categories", cardCategoryRouter);
// // v1Router.use("/devices", deviceRouter);
// // v1Router.use("/expenses", expenseRouter);
// // v1Router.use("/coupons", couponRouter);
// // v1Router.use("/inventory", inventoryRouter);
// // v1Router.use("/prizes", prizeRouter);
// // v1Router.use("/redemptions", redemptionRouter);
// // v1Router.use("/reader-gateway", readerGatewayRouter);
// // v1Router.use("/reports", reportRouter);
// // v1Router.use("/invoices", invoiceRouter);
// // v1Router.use("/invoice-settings", invoiceSettingsRouter);
// // v1Router.use("/gst-profiles", gstProfileRouter);
// // v1Router.use("/customer-auth", customerAuthRouter);
// // v1Router.use("/permissions", permissionsRouter);
// // v1Router.use("/employees", employeeRouter);
// // v1Router.use("/bookings", bookingRouter);
// // v1Router.use("/parties", partyRouter);
// // v1Router.use("/price-schedules", priceScheduleRouter);
// // v1Router.use("/automation-rules", automationRuleRouter);
// // v1Router.use("/offline", offlineSyncRouter);
// // v1Router.use("/direct-sales", directSaleRouter);
// // v1Router.use("/dashboard", dashboardRouter);
// // v1Router.use("/payments", paymentRouter);
// // v1Router.use("/announcements", announcementRouter);
// // v1Router.use("/promo-slides", promoSlideRouter);
// // v1Router.use("/uploads", uploadRouter);
// // v1Router.use("/soft-play", softPlayRouter);
// // v1Router.use("/reports", migrationReportRouter);
// // v1Router.use("/reports", expenseReportRouter);

// // v1Router.use("/updates", appUpdateRouter);
// // // Phase 1B - the platform console exists only on the internal server. With
// // // DEPLOYMENT_MODE unset (today) this changes nothing; on a client server
// // // these answer 404.
// // v1Router.use(
// //   "/platform/app-releases",
// //   requireDeploymentMode("internal"),
// //   platformReleaseRouter,
// // );
// // v1Router.use("/platform", requireDeploymentMode("internal"), platformRouter);
// // v1Router.use("/app-status", appStatusRouter);
// // v1Router.use("/eod", eodRouter);
// // v1Router.use("/eod-email-settings", eodEmailSettingsRouter);
// // v1Router.use("/device-firmware", deviceFirmwareRouter);
// // v1Router.use("/login-logs", loginLogRouter);
// // v1Router.use("/customer-segments", customerSegmentRouter);
// // v1Router.use("/cash-drawer", cashDrawerRouter);
// // v1Router.use("/cash-drawer-email-settings", cashDrawerEmailSettingsRouter);
// // v1Router.use("/audit-logs", auditLogRouter);
// // v1Router.use(
// //   "/cash-drawer-whatsapp-settings",
// //   cashDrawerWhatsappSettingsRouter,
// // );
// // v1Router.use("/eod-whatsapp-settings", eodWhatsappSettingsRouter);
// // v1Router.use("/expense-categories", expenseCategoryRouter);
// // // v1Router.use("/files", filesRouter);
// // // v1Router.use("/customer-profile", customerProfileRouter);

// // export default v1Router;

// // import express from "express";
// // import pingRouter from "./ping.router";
// // import tenantRouter from "./tenant.router";
// // import locationRouter from "./location.router";
// // import authRouter from "./auth.router";
// // import userRouter from "./user.router";
// // import customerRouter from "./customer.router";
// // import cardCategoryRouter from "./cardCategory.router";
// // import cardRouter from "./card.router";
// // // NEW - Live Tap Feed (all games, real time). Own router so card.router.ts is untouched.
// // import liveTapsRouter from "./liveTaps.router";
// // import deviceRouter from "./device.router";
// // import expenseRouter from "./expense.router";
// // import expenseCategoryRouter from "./expenseCategory.router";
// // import couponRouter from "./coupon.router";
// // import inventoryRouter from "./inventory.router";
// // import prizeRouter from "./prize.router";
// // import redemptionRouter from "./redemption.router";
// // import readerGatewayRouter from "./readerGateway.router";
// // import packageRouter from "./package.router";
// // import reportRouter from "./report.router";
// // import tenantSettingsRouter from "./tenantSettings.router";
// // import locationReceiptSettingsRouter from "./locationReceiptSettings.router";
// // import invoiceRouter from "./invoice.router";
// // import invoiceSettingsRouter from "./invoiceSettings.router";
// // import gstProfileRouter from "./tenantGstProfile.router";
// // import customerAuthRouter from "./customerAuth.router";
// // import permissionsRouter from "./permissions.router";
// // import employeeRouter from "./employee.router";
// // import bookingRouter from "./booking.router";
// // import priceScheduleRouter from "./priceSchedule.router";
// // import automationRuleRouter from "./automationRule.router";
// // import offlineSyncRouter from "./offlineSync.router";
// // import directSaleRouter from "./directSale.router";
// // import dashboardRouter from "./dashboard.router";
// // import paymentRouter from "./payment.router";
// // import announcementRouter from "./announcement.router";
// // import uploadRouter from "./upload.router";
// // import promoSlideRouter from "./promoSlide.router";
// // import softPlayRouter from "./softPlay.router";
// // import migrationReportRouter from "./migrationReport.router";
// // import expenseReportRouter from "./expenseReport.router";
// // import platformRouter from "./platform.router";
// // import appStatusRouter from "./appStatus.router";
// // import eodRouter from "./eod.router";
// // import eodEmailSettingsRouter from "./eodEmailSettings.router";
// // import deviceFirmwareRouter from "./deviceFirmware.router";
// // import loginLogRouter from "./loginLog.router";
// // import customerSegmentRouter from "./customerSegment.router";
// // import cashDrawerRouter from "./cashDrawer.router";
// // import cashDrawerEmailSettingsRouter from "./cashDrawerEmailSettings.router";
// // import auditLogRouter from "./auditLog.router";
// // import eodWhatsappSettingsRouter from "./eodWhatsappSettings.router";
// // import cashDrawerWhatsappSettingsRouter from "./cashDrawerWhatsappSettings.router";
// // import partyRouter from "./party.router";
// // import legacyMigrationRouter from "./legacyMigration.router";
// // import testDataPurgeRouter from "./testDataPurge.router";
// // import keycardRouter from "./keycard.router";
// // import birthdayWishRouter from "./birthdayWish.router";
// // import platformReleaseRouter from "./platformRelease.router";
// // import appUpdateRouter from "./appUpdate.router";
// // // import filesRouter from "./files.router";
// // // import customerProfileRouter from "./customerProfile.router";
// // // import customerProfileRouter from "./customerprofile.router";
// // const v1Router = express.Router();

// // v1Router.use("/ping", pingRouter);
// // v1Router.use("/tenant-settings", tenantSettingsRouter);
// // v1Router.use("/tenants", tenantRouter);
// // v1Router.use("/locations", locationRouter);
// // v1Router.use("/locations", locationReceiptSettingsRouter);
// // v1Router.use("/auth", authRouter);
// // v1Router.use("/users", userRouter);
// // v1Router.use("/packages", packageRouter);
// // v1Router.use("/customers", customerRouter);
// // // NEW - must stay ABOVE the /cards router below so /cards/reports/live-taps is matched first.
// // v1Router.use("/cards", liveTapsRouter);
// // v1Router.use("/cards", cardRouter);
// // v1Router.use("/legacy-migration", legacyMigrationRouter);
// // v1Router.use("/data-purge", testDataPurgeRouter);
// // v1Router.use("/keycards", keycardRouter);
// // v1Router.use("/birthday-wishes", birthdayWishRouter);
// // // NEW - Card Categories (Bronze/Silver/Gold/VIP, or a single
// // // "Standard" category) with their own real stock, replacing
// // // inventory_items.is_card_stock for card issuance.
// // v1Router.use("/card-categories", cardCategoryRouter);
// // v1Router.use("/devices", deviceRouter);
// // v1Router.use("/expenses", expenseRouter);
// // v1Router.use("/coupons", couponRouter);
// // v1Router.use("/inventory", inventoryRouter);
// // v1Router.use("/prizes", prizeRouter);
// // v1Router.use("/redemptions", redemptionRouter);
// // v1Router.use("/reader-gateway", readerGatewayRouter);
// // v1Router.use("/reports", reportRouter);
// // v1Router.use("/invoices", invoiceRouter);
// // v1Router.use("/invoice-settings", invoiceSettingsRouter);
// // v1Router.use("/gst-profiles", gstProfileRouter);
// // v1Router.use("/customer-auth", customerAuthRouter);
// // v1Router.use("/permissions", permissionsRouter);
// // v1Router.use("/employees", employeeRouter);
// // v1Router.use("/bookings", bookingRouter);
// // v1Router.use("/parties", partyRouter);
// // v1Router.use("/price-schedules", priceScheduleRouter);
// // v1Router.use("/automation-rules", automationRuleRouter);
// // v1Router.use("/offline", offlineSyncRouter);
// // v1Router.use("/direct-sales", directSaleRouter);
// // v1Router.use("/dashboard", dashboardRouter);
// // v1Router.use("/payments", paymentRouter);
// // v1Router.use("/announcements", announcementRouter);
// // v1Router.use("/promo-slides", promoSlideRouter);
// // v1Router.use("/uploads", uploadRouter);
// // v1Router.use("/soft-play", softPlayRouter);
// // v1Router.use("/reports", migrationReportRouter);
// // v1Router.use("/reports", expenseReportRouter);

// // v1Router.use("/updates", appUpdateRouter);
// // v1Router.use("/platform/app-releases", platformReleaseRouter);
// // v1Router.use("/platform", platformRouter);
// // v1Router.use("/app-status", appStatusRouter);
// // v1Router.use("/eod", eodRouter);
// // v1Router.use("/eod-email-settings", eodEmailSettingsRouter);
// // v1Router.use("/device-firmware", deviceFirmwareRouter);
// // v1Router.use("/login-logs", loginLogRouter);
// // v1Router.use("/customer-segments", customerSegmentRouter);
// // v1Router.use("/cash-drawer", cashDrawerRouter);
// // v1Router.use("/cash-drawer-email-settings", cashDrawerEmailSettingsRouter);
// // v1Router.use("/audit-logs", auditLogRouter);
// // v1Router.use(
// //   "/cash-drawer-whatsapp-settings",
// //   cashDrawerWhatsappSettingsRouter,
// // );
// // v1Router.use("/eod-whatsapp-settings", eodWhatsappSettingsRouter);
// // v1Router.use("/expense-categories", expenseCategoryRouter);
// // // v1Router.use("/files", filesRouter);
// // // v1Router.use("/customer-profile", customerProfileRouter);

// // export default v1Router;

// import express from "express";
// import pingRouter from "./ping.router";
// import tenantRouter from "./tenant.router";
// import locationRouter from "./location.router";
// import authRouter from "./auth.router";
// import sessionRouter from "./session.router";
// import twoFactorRouter from "./twoFactor.router";
// import counterRouter from "./counter.router";
// import userRouter from "./user.router";
// import customerRouter from "./customer.router";
// import cardCategoryRouter from "./cardCategory.router";
// import cardRouter from "./card.router";
// // NEW - Live Tap Feed (all games, real time). Own router so card.router.ts is untouched.
// import liveTapsRouter from "./liveTaps.router";
// import deviceRouter from "./device.router";
// import expenseRouter from "./expense.router";
// import expenseCategoryRouter from "./expenseCategory.router";
// import couponRouter from "./coupon.router";
// import inventoryRouter from "./inventory.router";
// import prizeRouter from "./prize.router";
// import redemptionRouter from "./redemption.router";
// import readerGatewayRouter from "./readerGateway.router";
// import packageRouter from "./package.router";
// import reportRouter from "./report.router";
// import tenantSettingsRouter from "./tenantSettings.router";
// import locationReceiptSettingsRouter from "./locationReceiptSettings.router";
// import invoiceRouter from "./invoice.router";
// import invoiceSettingsRouter from "./invoiceSettings.router";
// import gstProfileRouter from "./tenantGstProfile.router";
// import customerAuthRouter from "./customerAuth.router";
// import permissionsRouter from "./permissions.router";
// import employeeRouter from "./employee.router";
// import bookingRouter from "./booking.router";
// import priceScheduleRouter from "./priceSchedule.router";
// import automationRuleRouter from "./automationRule.router";
// import offlineSyncRouter from "./offlineSync.router";
// import directSaleRouter from "./directSale.router";
// import dashboardRouter from "./dashboard.router";
// import paymentRouter from "./payment.router";
// import announcementRouter from "./announcement.router";
// import uploadRouter from "./upload.router";
// import promoSlideRouter from "./promoSlide.router";
// import softPlayRouter from "./softPlay.router";
// import migrationReportRouter from "./migrationReport.router";
// import expenseReportRouter from "./expenseReport.router";
// import platformRouter from "./platform.router";
// import appStatusRouter from "./appStatus.router";
// import eodRouter from "./eod.router";
// import eodEmailSettingsRouter from "./eodEmailSettings.router";
// import periodicReportRouter from "./periodicReport.router";
// import supportRouter from "./support.router";
// import platformSupportRouter from "./platformSupport.router";
// import notificationRouter from "./notification.router";
// import deviceFirmwareRouter from "./deviceFirmware.router";
// import loginLogRouter from "./loginLog.router";
// import customerSegmentRouter from "./customerSegment.router";
// import cashDrawerRouter from "./cashDrawer.router";
// import cashDrawerEmailSettingsRouter from "./cashDrawerEmailSettings.router";
// import auditLogRouter from "./auditLog.router";
// import eodWhatsappSettingsRouter from "./eodWhatsappSettings.router";
// import cashDrawerWhatsappSettingsRouter from "./cashDrawerWhatsappSettings.router";
// import partyRouter from "./party.router";
// import legacyMigrationRouter from "./legacyMigration.router";
// import testDataPurgeRouter from "./testDataPurge.router";
// import keycardRouter from "./keycard.router";
// import birthdayWishRouter from "./birthdayWish.router";
// import platformReleaseRouter from "./platformRelease.router";
// import { requireDeploymentMode } from "../../middlewares/requireDeploymentMode.middleware";
// import appUpdateRouter from "./appUpdate.router";
// // import filesRouter from "./files.router";
// // import customerProfileRouter from "./customerProfile.router";
// // import customerProfileRouter from "./customerprofile.router";
// const v1Router = express.Router();

// v1Router.use("/ping", pingRouter);
// v1Router.use("/tenant-settings", tenantSettingsRouter);
// v1Router.use("/tenants", tenantRouter);
// v1Router.use("/locations", locationRouter);
// v1Router.use("/locations", locationReceiptSettingsRouter);
// v1Router.use("/auth", authRouter);
// v1Router.use("/sessions", sessionRouter);
// v1Router.use("/2fa", twoFactorRouter);
// v1Router.use("/counters", counterRouter);
// v1Router.use("/users", userRouter);
// v1Router.use("/packages", packageRouter);
// v1Router.use("/customers", customerRouter);
// // NEW - must stay ABOVE the /cards router below so /cards/reports/live-taps is matched first.
// v1Router.use("/cards", liveTapsRouter);
// v1Router.use("/cards", cardRouter);
// v1Router.use("/legacy-migration", legacyMigrationRouter);
// v1Router.use("/data-purge", testDataPurgeRouter);
// v1Router.use("/keycards", keycardRouter);
// v1Router.use("/birthday-wishes", birthdayWishRouter);
// // NEW - Card Categories (Bronze/Silver/Gold/VIP, or a single
// // "Standard" category) with their own real stock, replacing
// // inventory_items.is_card_stock for card issuance.
// v1Router.use("/card-categories", cardCategoryRouter);
// v1Router.use("/devices", deviceRouter);
// v1Router.use("/expenses", expenseRouter);
// v1Router.use("/coupons", couponRouter);
// v1Router.use("/inventory", inventoryRouter);
// v1Router.use("/prizes", prizeRouter);
// v1Router.use("/redemptions", redemptionRouter);
// v1Router.use("/reader-gateway", readerGatewayRouter);
// v1Router.use("/reports", reportRouter);
// v1Router.use("/invoices", invoiceRouter);
// v1Router.use("/invoice-settings", invoiceSettingsRouter);
// v1Router.use("/gst-profiles", gstProfileRouter);
// v1Router.use("/customer-auth", customerAuthRouter);
// v1Router.use("/permissions", permissionsRouter);
// v1Router.use("/employees", employeeRouter);
// v1Router.use("/bookings", bookingRouter);
// v1Router.use("/parties", partyRouter);
// v1Router.use("/price-schedules", priceScheduleRouter);
// v1Router.use("/automation-rules", automationRuleRouter);
// v1Router.use("/offline", offlineSyncRouter);
// v1Router.use("/direct-sales", directSaleRouter);
// v1Router.use("/dashboard", dashboardRouter);
// v1Router.use("/payments", paymentRouter);
// v1Router.use("/announcements", announcementRouter);
// v1Router.use("/promo-slides", promoSlideRouter);
// v1Router.use("/uploads", uploadRouter);
// v1Router.use("/soft-play", softPlayRouter);
// v1Router.use("/reports", migrationReportRouter);
// v1Router.use("/reports", expenseReportRouter);

// v1Router.use("/updates", appUpdateRouter);
// // Phase 1B - the platform console exists only on the internal server. With
// // DEPLOYMENT_MODE unset (today) this changes nothing; on a client server
// // these answer 404.
// v1Router.use(
//   "/platform/app-releases",
//   requireDeploymentMode("internal"),
//   platformReleaseRouter,
// );
// v1Router.use("/platform", requireDeploymentMode("internal"), platformRouter);
// v1Router.use("/app-status", appStatusRouter);
// v1Router.use("/eod", eodRouter);
// v1Router.use("/eod-email-settings", eodEmailSettingsRouter);
// v1Router.use("/periodic-reports", periodicReportRouter);
// v1Router.use("/support", supportRouter);
// v1Router.use("/notifications", notificationRouter);
// v1Router.use(
//   "/platform-support",
//   requireDeploymentMode("internal"),
//   platformSupportRouter,
// );
// v1Router.use("/device-firmware", deviceFirmwareRouter);
// v1Router.use("/login-logs", loginLogRouter);
// v1Router.use("/customer-segments", customerSegmentRouter);
// v1Router.use("/cash-drawer", cashDrawerRouter);
// v1Router.use("/cash-drawer-email-settings", cashDrawerEmailSettingsRouter);
// v1Router.use("/audit-logs", auditLogRouter);
// v1Router.use(
//   "/cash-drawer-whatsapp-settings",
//   cashDrawerWhatsappSettingsRouter,
// );
// v1Router.use("/eod-whatsapp-settings", eodWhatsappSettingsRouter);
// v1Router.use("/expense-categories", expenseCategoryRouter);
// // v1Router.use("/files", filesRouter);
// // v1Router.use("/customer-profile", customerProfileRouter);

// export default v1Router;
// // // // import express from "express";
// // // // import pingRouter from "./ping.router";
// // // // import tenantRouter from "./tenant.router";
// // // // import locationRouter from "./location.router";
// // // // import authRouter from "./auth.router";
// // // // import userRouter from "./user.router";
// // // // import customerRouter from "./customer.router";
// // // // import cardCategoryRouter from "./cardCategory.router";
// // // // import cardRouter from "./card.router";
// // // // // NEW - Live Tap Feed (all games, real time). Own router so card.router.ts is untouched.
// // // // import liveTapsRouter from "./liveTaps.router";
// // // // import deviceRouter from "./device.router";
// // // // import expenseRouter from "./expense.router";
// // // // import expenseCategoryRouter from "./expenseCategory.router";
// // // // import couponRouter from "./coupon.router";
// // // // import inventoryRouter from "./inventory.router";
// // // // import prizeRouter from "./prize.router";
// // // // import redemptionRouter from "./redemption.router";
// // // // import readerGatewayRouter from "./readerGateway.router";
// // // // import packageRouter from "./package.router";
// // // // import reportRouter from "./report.router";
// // // // import tenantSettingsRouter from "./tenantSettings.router";
// // // // import locationReceiptSettingsRouter from "./locationReceiptSettings.router";
// // // // import invoiceRouter from "./invoice.router";
// // // // import invoiceSettingsRouter from "./invoiceSettings.router";
// // // // import gstProfileRouter from "./tenantGstProfile.router";
// // // // import customerAuthRouter from "./customerAuth.router";
// // // // import permissionsRouter from "./permissions.router";
// // // // import employeeRouter from "./employee.router";
// // // // import bookingRouter from "./booking.router";
// // // // import priceScheduleRouter from "./priceSchedule.router";
// // // // import automationRuleRouter from "./automationRule.router";
// // // // import offlineSyncRouter from "./offlineSync.router";
// // // // import directSaleRouter from "./directSale.router";
// // // // import dashboardRouter from "./dashboard.router";
// // // // import paymentRouter from "./payment.router";
// // // // import announcementRouter from "./announcement.router";
// // // // import uploadRouter from "./upload.router";
// // // // import promoSlideRouter from "./promoSlide.router";
// // // // import softPlayRouter from "./softPlay.router";
// // // // import migrationReportRouter from "./migrationReport.router";
// // // // import expenseReportRouter from "./expenseReport.router";
// // // // import platformRouter from "./platform.router";
// // // // import appStatusRouter from "./appStatus.router";
// // // // import eodRouter from "./eod.router";
// // // // import eodEmailSettingsRouter from "./eodEmailSettings.router";
// // // // import deviceFirmwareRouter from "./deviceFirmware.router";
// // // // import loginLogRouter from "./loginLog.router";
// // // // import customerSegmentRouter from "./customerSegment.router";
// // // // import cashDrawerRouter from "./cashDrawer.router";
// // // // import cashDrawerEmailSettingsRouter from "./cashDrawerEmailSettings.router";
// // // // import auditLogRouter from "./auditLog.router";
// // // // import eodWhatsappSettingsRouter from "./eodWhatsappSettings.router";
// // // // import cashDrawerWhatsappSettingsRouter from "./cashDrawerWhatsappSettings.router";
// // // // import partyRouter from "./party.router";
// // // // import legacyMigrationRouter from "./legacyMigration.router";
// // // // import testDataPurgeRouter from "./testDataPurge.router";
// // // // import keycardRouter from "./keycard.router";
// // // // import birthdayWishRouter from "./birthdayWish.router";
// // // // import platformReleaseRouter from "./platformRelease.router";
// // // // import appUpdateRouter from "./appUpdate.router";
// // // // // import filesRouter from "./files.router";
// // // // // import customerProfileRouter from "./customerProfile.router";
// // // // // import customerProfileRouter from "./customerprofile.router";
// // // // const v1Router = express.Router();

// // // // v1Router.use("/ping", pingRouter);
// // // // v1Router.use("/tenant-settings", tenantSettingsRouter);
// // // // v1Router.use("/tenants", tenantRouter);
// // // // v1Router.use("/locations", locationRouter);
// // // // v1Router.use("/locations", locationReceiptSettingsRouter);
// // // // v1Router.use("/auth", authRouter);
// // // // v1Router.use("/users", userRouter);
// // // // v1Router.use("/packages", packageRouter);
// // // // v1Router.use("/customers", customerRouter);
// // // // // NEW - must stay ABOVE the /cards router below so /cards/reports/live-taps is matched first.
// // // // v1Router.use("/cards", liveTapsRouter);
// // // // v1Router.use("/cards", cardRouter);
// // // // v1Router.use("/legacy-migration", legacyMigrationRouter);
// // // // v1Router.use("/data-purge", testDataPurgeRouter);
// // // // v1Router.use("/keycards", keycardRouter);
// // // // v1Router.use("/birthday-wishes", birthdayWishRouter);
// // // // // NEW - Card Categories (Bronze/Silver/Gold/VIP, or a single
// // // // // "Standard" category) with their own real stock, replacing
// // // // // inventory_items.is_card_stock for card issuance.
// // // // v1Router.use("/card-categories", cardCategoryRouter);
// // // // v1Router.use("/devices", deviceRouter);
// // // // v1Router.use("/expenses", expenseRouter);
// // // // v1Router.use("/coupons", couponRouter);
// // // // v1Router.use("/inventory", inventoryRouter);
// // // // v1Router.use("/prizes", prizeRouter);
// // // // v1Router.use("/redemptions", redemptionRouter);
// // // // v1Router.use("/reader-gateway", readerGatewayRouter);
// // // // v1Router.use("/reports", reportRouter);
// // // // v1Router.use("/invoices", invoiceRouter);
// // // // v1Router.use("/invoice-settings", invoiceSettingsRouter);
// // // // v1Router.use("/gst-profiles", gstProfileRouter);
// // // // v1Router.use("/customer-auth", customerAuthRouter);
// // // // v1Router.use("/permissions", permissionsRouter);
// // // // v1Router.use("/employees", employeeRouter);
// // // // v1Router.use("/bookings", bookingRouter);
// // // // v1Router.use("/parties", partyRouter);
// // // // v1Router.use("/price-schedules", priceScheduleRouter);
// // // // v1Router.use("/automation-rules", automationRuleRouter);
// // // // v1Router.use("/offline", offlineSyncRouter);
// // // // v1Router.use("/direct-sales", directSaleRouter);
// // // // v1Router.use("/dashboard", dashboardRouter);
// // // // v1Router.use("/payments", paymentRouter);
// // // // v1Router.use("/announcements", announcementRouter);
// // // // v1Router.use("/promo-slides", promoSlideRouter);
// // // // v1Router.use("/uploads", uploadRouter);
// // // // v1Router.use("/soft-play", softPlayRouter);
// // // // v1Router.use("/reports", migrationReportRouter);
// // // // v1Router.use("/reports", expenseReportRouter);

// // // // v1Router.use("/updates", appUpdateRouter);
// // // // v1Router.use("/platform/app-releases", platformReleaseRouter);
// // // // v1Router.use("/platform", platformRouter);
// // // // v1Router.use("/app-status", appStatusRouter);
// // // // v1Router.use("/eod", eodRouter);
// // // // v1Router.use("/eod-email-settings", eodEmailSettingsRouter);
// // // // v1Router.use("/device-firmware", deviceFirmwareRouter);
// // // // v1Router.use("/login-logs", loginLogRouter);
// // // // v1Router.use("/customer-segments", customerSegmentRouter);
// // // // v1Router.use("/cash-drawer", cashDrawerRouter);
// // // // v1Router.use("/cash-drawer-email-settings", cashDrawerEmailSettingsRouter);
// // // // v1Router.use("/audit-logs", auditLogRouter);
// // // // v1Router.use(
// // // //   "/cash-drawer-whatsapp-settings",
// // // //   cashDrawerWhatsappSettingsRouter,
// // // // );
// // // // v1Router.use("/eod-whatsapp-settings", eodWhatsappSettingsRouter);
// // // // v1Router.use("/expense-categories", expenseCategoryRouter);
// // // // // v1Router.use("/files", filesRouter);
// // // // // v1Router.use("/customer-profile", customerProfileRouter);

// // // // export default v1Router;

// // // import express from "express";
// // // import pingRouter from "./ping.router";
// // // import tenantRouter from "./tenant.router";
// // // import locationRouter from "./location.router";
// // // import authRouter from "./auth.router";
// // // import userRouter from "./user.router";
// // // import customerRouter from "./customer.router";
// // // import cardCategoryRouter from "./cardCategory.router";
// // // import cardRouter from "./card.router";
// // // // NEW - Live Tap Feed (all games, real time). Own router so card.router.ts is untouched.
// // // import liveTapsRouter from "./liveTaps.router";
// // // import deviceRouter from "./device.router";
// // // import expenseRouter from "./expense.router";
// // // import expenseCategoryRouter from "./expenseCategory.router";
// // // import couponRouter from "./coupon.router";
// // // import inventoryRouter from "./inventory.router";
// // // import prizeRouter from "./prize.router";
// // // import redemptionRouter from "./redemption.router";
// // // import readerGatewayRouter from "./readerGateway.router";
// // // import packageRouter from "./package.router";
// // // import reportRouter from "./report.router";
// // // import tenantSettingsRouter from "./tenantSettings.router";
// // // import locationReceiptSettingsRouter from "./locationReceiptSettings.router";
// // // import invoiceRouter from "./invoice.router";
// // // import invoiceSettingsRouter from "./invoiceSettings.router";
// // // import gstProfileRouter from "./tenantGstProfile.router";
// // // import customerAuthRouter from "./customerAuth.router";
// // // import permissionsRouter from "./permissions.router";
// // // import employeeRouter from "./employee.router";
// // // import bookingRouter from "./booking.router";
// // // import priceScheduleRouter from "./priceSchedule.router";
// // // import automationRuleRouter from "./automationRule.router";
// // // import offlineSyncRouter from "./offlineSync.router";
// // // import directSaleRouter from "./directSale.router";
// // // import dashboardRouter from "./dashboard.router";
// // // import paymentRouter from "./payment.router";
// // // import announcementRouter from "./announcement.router";
// // // import uploadRouter from "./upload.router";
// // // import promoSlideRouter from "./promoSlide.router";
// // // import softPlayRouter from "./softPlay.router";
// // // import migrationReportRouter from "./migrationReport.router";
// // // import expenseReportRouter from "./expenseReport.router";
// // // import platformRouter from "./platform.router";
// // // import appStatusRouter from "./appStatus.router";
// // // import eodRouter from "./eod.router";
// // // import eodEmailSettingsRouter from "./eodEmailSettings.router";
// // // import deviceFirmwareRouter from "./deviceFirmware.router";
// // // import loginLogRouter from "./loginLog.router";
// // // import customerSegmentRouter from "./customerSegment.router";
// // // import cashDrawerRouter from "./cashDrawer.router";
// // // import cashDrawerEmailSettingsRouter from "./cashDrawerEmailSettings.router";
// // // import auditLogRouter from "./auditLog.router";
// // // import eodWhatsappSettingsRouter from "./eodWhatsappSettings.router";
// // // import cashDrawerWhatsappSettingsRouter from "./cashDrawerWhatsappSettings.router";
// // // import partyRouter from "./party.router";
// // // import legacyMigrationRouter from "./legacyMigration.router";
// // // import testDataPurgeRouter from "./testDataPurge.router";
// // // import keycardRouter from "./keycard.router";
// // // import birthdayWishRouter from "./birthdayWish.router";
// // // import platformReleaseRouter from "./platformRelease.router";
// // // import { requireDeploymentMode } from "../../middlewares/requireDeploymentMode.middleware";
// // // import appUpdateRouter from "./appUpdate.router";
// // // // import filesRouter from "./files.router";
// // // // import customerProfileRouter from "./customerProfile.router";
// // // // import customerProfileRouter from "./customerprofile.router";
// // // const v1Router = express.Router();

// // // v1Router.use("/ping", pingRouter);
// // // v1Router.use("/tenant-settings", tenantSettingsRouter);
// // // v1Router.use("/tenants", tenantRouter);
// // // v1Router.use("/locations", locationRouter);
// // // v1Router.use("/locations", locationReceiptSettingsRouter);
// // // v1Router.use("/auth", authRouter);
// // // v1Router.use("/users", userRouter);
// // // v1Router.use("/packages", packageRouter);
// // // v1Router.use("/customers", customerRouter);
// // // // NEW - must stay ABOVE the /cards router below so /cards/reports/live-taps is matched first.
// // // v1Router.use("/cards", liveTapsRouter);
// // // v1Router.use("/cards", cardRouter);
// // // v1Router.use("/legacy-migration", legacyMigrationRouter);
// // // v1Router.use("/data-purge", testDataPurgeRouter);
// // // v1Router.use("/keycards", keycardRouter);
// // // v1Router.use("/birthday-wishes", birthdayWishRouter);
// // // // NEW - Card Categories (Bronze/Silver/Gold/VIP, or a single
// // // // "Standard" category) with their own real stock, replacing
// // // // inventory_items.is_card_stock for card issuance.
// // // v1Router.use("/card-categories", cardCategoryRouter);
// // // v1Router.use("/devices", deviceRouter);
// // // v1Router.use("/expenses", expenseRouter);
// // // v1Router.use("/coupons", couponRouter);
// // // v1Router.use("/inventory", inventoryRouter);
// // // v1Router.use("/prizes", prizeRouter);
// // // v1Router.use("/redemptions", redemptionRouter);
// // // v1Router.use("/reader-gateway", readerGatewayRouter);
// // // v1Router.use("/reports", reportRouter);
// // // v1Router.use("/invoices", invoiceRouter);
// // // v1Router.use("/invoice-settings", invoiceSettingsRouter);
// // // v1Router.use("/gst-profiles", gstProfileRouter);
// // // v1Router.use("/customer-auth", customerAuthRouter);
// // // v1Router.use("/permissions", permissionsRouter);
// // // v1Router.use("/employees", employeeRouter);
// // // v1Router.use("/bookings", bookingRouter);
// // // v1Router.use("/parties", partyRouter);
// // // v1Router.use("/price-schedules", priceScheduleRouter);
// // // v1Router.use("/automation-rules", automationRuleRouter);
// // // v1Router.use("/offline", offlineSyncRouter);
// // // v1Router.use("/direct-sales", directSaleRouter);
// // // v1Router.use("/dashboard", dashboardRouter);
// // // v1Router.use("/payments", paymentRouter);
// // // v1Router.use("/announcements", announcementRouter);
// // // v1Router.use("/promo-slides", promoSlideRouter);
// // // v1Router.use("/uploads", uploadRouter);
// // // v1Router.use("/soft-play", softPlayRouter);
// // // v1Router.use("/reports", migrationReportRouter);
// // // v1Router.use("/reports", expenseReportRouter);

// // // v1Router.use("/updates", appUpdateRouter);
// // // // Phase 1B - the platform console exists only on the internal server. With
// // // // DEPLOYMENT_MODE unset (today) this changes nothing; on a client server
// // // // these answer 404.
// // // v1Router.use(
// // //   "/platform/app-releases",
// // //   requireDeploymentMode("internal"),
// // //   platformReleaseRouter,
// // // );
// // // v1Router.use("/platform", requireDeploymentMode("internal"), platformRouter);
// // // v1Router.use("/app-status", appStatusRouter);
// // // v1Router.use("/eod", eodRouter);
// // // v1Router.use("/eod-email-settings", eodEmailSettingsRouter);
// // // v1Router.use("/device-firmware", deviceFirmwareRouter);
// // // v1Router.use("/login-logs", loginLogRouter);
// // // v1Router.use("/customer-segments", customerSegmentRouter);
// // // v1Router.use("/cash-drawer", cashDrawerRouter);
// // // v1Router.use("/cash-drawer-email-settings", cashDrawerEmailSettingsRouter);
// // // v1Router.use("/audit-logs", auditLogRouter);
// // // v1Router.use(
// // //   "/cash-drawer-whatsapp-settings",
// // //   cashDrawerWhatsappSettingsRouter,
// // // );
// // // v1Router.use("/eod-whatsapp-settings", eodWhatsappSettingsRouter);
// // // v1Router.use("/expense-categories", expenseCategoryRouter);
// // // // v1Router.use("/files", filesRouter);
// // // // v1Router.use("/customer-profile", customerProfileRouter);

// // // export default v1Router;

// // // import express from "express";
// // // import pingRouter from "./ping.router";
// // // import tenantRouter from "./tenant.router";
// // // import locationRouter from "./location.router";
// // // import authRouter from "./auth.router";
// // // import userRouter from "./user.router";
// // // import customerRouter from "./customer.router";
// // // import cardCategoryRouter from "./cardCategory.router";
// // // import cardRouter from "./card.router";
// // // // NEW - Live Tap Feed (all games, real time). Own router so card.router.ts is untouched.
// // // import liveTapsRouter from "./liveTaps.router";
// // // import deviceRouter from "./device.router";
// // // import expenseRouter from "./expense.router";
// // // import expenseCategoryRouter from "./expenseCategory.router";
// // // import couponRouter from "./coupon.router";
// // // import inventoryRouter from "./inventory.router";
// // // import prizeRouter from "./prize.router";
// // // import redemptionRouter from "./redemption.router";
// // // import readerGatewayRouter from "./readerGateway.router";
// // // import packageRouter from "./package.router";
// // // import reportRouter from "./report.router";
// // // import tenantSettingsRouter from "./tenantSettings.router";
// // // import locationReceiptSettingsRouter from "./locationReceiptSettings.router";
// // // import invoiceRouter from "./invoice.router";
// // // import invoiceSettingsRouter from "./invoiceSettings.router";
// // // import gstProfileRouter from "./tenantGstProfile.router";
// // // import customerAuthRouter from "./customerAuth.router";
// // // import permissionsRouter from "./permissions.router";
// // // import employeeRouter from "./employee.router";
// // // import bookingRouter from "./booking.router";
// // // import priceScheduleRouter from "./priceSchedule.router";
// // // import automationRuleRouter from "./automationRule.router";
// // // import offlineSyncRouter from "./offlineSync.router";
// // // import directSaleRouter from "./directSale.router";
// // // import dashboardRouter from "./dashboard.router";
// // // import paymentRouter from "./payment.router";
// // // import announcementRouter from "./announcement.router";
// // // import uploadRouter from "./upload.router";
// // // import promoSlideRouter from "./promoSlide.router";
// // // import softPlayRouter from "./softPlay.router";
// // // import migrationReportRouter from "./migrationReport.router";
// // // import expenseReportRouter from "./expenseReport.router";
// // // import platformRouter from "./platform.router";
// // // import appStatusRouter from "./appStatus.router";
// // // import eodRouter from "./eod.router";
// // // import eodEmailSettingsRouter from "./eodEmailSettings.router";
// // // import deviceFirmwareRouter from "./deviceFirmware.router";
// // // import loginLogRouter from "./loginLog.router";
// // // import customerSegmentRouter from "./customerSegment.router";
// // // import cashDrawerRouter from "./cashDrawer.router";
// // // import cashDrawerEmailSettingsRouter from "./cashDrawerEmailSettings.router";
// // // import auditLogRouter from "./auditLog.router";
// // // import eodWhatsappSettingsRouter from "./eodWhatsappSettings.router";
// // // import cashDrawerWhatsappSettingsRouter from "./cashDrawerWhatsappSettings.router";
// // // import partyRouter from "./party.router";
// // // import legacyMigrationRouter from "./legacyMigration.router";
// // // import testDataPurgeRouter from "./testDataPurge.router";
// // // import keycardRouter from "./keycard.router";
// // // import birthdayWishRouter from "./birthdayWish.router";
// // // import platformReleaseRouter from "./platformRelease.router";
// // // import appUpdateRouter from "./appUpdate.router";
// // // // import filesRouter from "./files.router";
// // // // import customerProfileRouter from "./customerProfile.router";
// // // // import customerProfileRouter from "./customerprofile.router";
// // // const v1Router = express.Router();

// // // v1Router.use("/ping", pingRouter);
// // // v1Router.use("/tenant-settings", tenantSettingsRouter);
// // // v1Router.use("/tenants", tenantRouter);
// // // v1Router.use("/locations", locationRouter);
// // // v1Router.use("/locations", locationReceiptSettingsRouter);
// // // v1Router.use("/auth", authRouter);
// // // v1Router.use("/users", userRouter);
// // // v1Router.use("/packages", packageRouter);
// // // v1Router.use("/customers", customerRouter);
// // // // NEW - must stay ABOVE the /cards router below so /cards/reports/live-taps is matched first.
// // // v1Router.use("/cards", liveTapsRouter);
// // // v1Router.use("/cards", cardRouter);
// // // v1Router.use("/legacy-migration", legacyMigrationRouter);
// // // v1Router.use("/data-purge", testDataPurgeRouter);
// // // v1Router.use("/keycards", keycardRouter);
// // // v1Router.use("/birthday-wishes", birthdayWishRouter);
// // // // NEW - Card Categories (Bronze/Silver/Gold/VIP, or a single
// // // // "Standard" category) with their own real stock, replacing
// // // // inventory_items.is_card_stock for card issuance.
// // // v1Router.use("/card-categories", cardCategoryRouter);
// // // v1Router.use("/devices", deviceRouter);
// // // v1Router.use("/expenses", expenseRouter);
// // // v1Router.use("/coupons", couponRouter);
// // // v1Router.use("/inventory", inventoryRouter);
// // // v1Router.use("/prizes", prizeRouter);
// // // v1Router.use("/redemptions", redemptionRouter);
// // // v1Router.use("/reader-gateway", readerGatewayRouter);
// // // v1Router.use("/reports", reportRouter);
// // // v1Router.use("/invoices", invoiceRouter);
// // // v1Router.use("/invoice-settings", invoiceSettingsRouter);
// // // v1Router.use("/gst-profiles", gstProfileRouter);
// // // v1Router.use("/customer-auth", customerAuthRouter);
// // // v1Router.use("/permissions", permissionsRouter);
// // // v1Router.use("/employees", employeeRouter);
// // // v1Router.use("/bookings", bookingRouter);
// // // v1Router.use("/parties", partyRouter);
// // // v1Router.use("/price-schedules", priceScheduleRouter);
// // // v1Router.use("/automation-rules", automationRuleRouter);
// // // v1Router.use("/offline", offlineSyncRouter);
// // // v1Router.use("/direct-sales", directSaleRouter);
// // // v1Router.use("/dashboard", dashboardRouter);
// // // v1Router.use("/payments", paymentRouter);
// // // v1Router.use("/announcements", announcementRouter);
// // // v1Router.use("/promo-slides", promoSlideRouter);
// // // v1Router.use("/uploads", uploadRouter);
// // // v1Router.use("/soft-play", softPlayRouter);
// // // v1Router.use("/reports", migrationReportRouter);
// // // v1Router.use("/reports", expenseReportRouter);

// // // v1Router.use("/updates", appUpdateRouter);
// // // v1Router.use("/platform/app-releases", platformReleaseRouter);
// // // v1Router.use("/platform", platformRouter);
// // // v1Router.use("/app-status", appStatusRouter);
// // // v1Router.use("/eod", eodRouter);
// // // v1Router.use("/eod-email-settings", eodEmailSettingsRouter);
// // // v1Router.use("/device-firmware", deviceFirmwareRouter);
// // // v1Router.use("/login-logs", loginLogRouter);
// // // v1Router.use("/customer-segments", customerSegmentRouter);
// // // v1Router.use("/cash-drawer", cashDrawerRouter);
// // // v1Router.use("/cash-drawer-email-settings", cashDrawerEmailSettingsRouter);
// // // v1Router.use("/audit-logs", auditLogRouter);
// // // v1Router.use(
// // //   "/cash-drawer-whatsapp-settings",
// // //   cashDrawerWhatsappSettingsRouter,
// // // );
// // // v1Router.use("/eod-whatsapp-settings", eodWhatsappSettingsRouter);
// // // v1Router.use("/expense-categories", expenseCategoryRouter);
// // // // v1Router.use("/files", filesRouter);
// // // // v1Router.use("/customer-profile", customerProfileRouter);

// // // export default v1Router;

// // import express from "express";
// // import pingRouter from "./ping.router";
// // import tenantRouter from "./tenant.router";
// // import locationRouter from "./location.router";
// // import authRouter from "./auth.router";
// // import sessionRouter from "./session.router";
// // import userRouter from "./user.router";
// // import customerRouter from "./customer.router";
// // import cardCategoryRouter from "./cardCategory.router";
// // import cardRouter from "./card.router";
// // // NEW - Live Tap Feed (all games, real time). Own router so card.router.ts is untouched.
// // import liveTapsRouter from "./liveTaps.router";
// // import deviceRouter from "./device.router";
// // import expenseRouter from "./expense.router";
// // import expenseCategoryRouter from "./expenseCategory.router";
// // import couponRouter from "./coupon.router";
// // import inventoryRouter from "./inventory.router";
// // import prizeRouter from "./prize.router";
// // import redemptionRouter from "./redemption.router";
// // import readerGatewayRouter from "./readerGateway.router";
// // import packageRouter from "./package.router";
// // import reportRouter from "./report.router";
// // import tenantSettingsRouter from "./tenantSettings.router";
// // import locationReceiptSettingsRouter from "./locationReceiptSettings.router";
// // import invoiceRouter from "./invoice.router";
// // import invoiceSettingsRouter from "./invoiceSettings.router";
// // import gstProfileRouter from "./tenantGstProfile.router";
// // import customerAuthRouter from "./customerAuth.router";
// // import permissionsRouter from "./permissions.router";
// // import employeeRouter from "./employee.router";
// // import bookingRouter from "./booking.router";
// // import priceScheduleRouter from "./priceSchedule.router";
// // import automationRuleRouter from "./automationRule.router";
// // import offlineSyncRouter from "./offlineSync.router";
// // import directSaleRouter from "./directSale.router";
// // import dashboardRouter from "./dashboard.router";
// // import paymentRouter from "./payment.router";
// // import announcementRouter from "./announcement.router";
// // import uploadRouter from "./upload.router";
// // import promoSlideRouter from "./promoSlide.router";
// // import softPlayRouter from "./softPlay.router";
// // import migrationReportRouter from "./migrationReport.router";
// // import expenseReportRouter from "./expenseReport.router";
// // import platformRouter from "./platform.router";
// // import appStatusRouter from "./appStatus.router";
// // import eodRouter from "./eod.router";
// // import eodEmailSettingsRouter from "./eodEmailSettings.router";
// // import deviceFirmwareRouter from "./deviceFirmware.router";
// // import loginLogRouter from "./loginLog.router";
// // import customerSegmentRouter from "./customerSegment.router";
// // import cashDrawerRouter from "./cashDrawer.router";
// // import cashDrawerEmailSettingsRouter from "./cashDrawerEmailSettings.router";
// // import auditLogRouter from "./auditLog.router";
// // import eodWhatsappSettingsRouter from "./eodWhatsappSettings.router";
// // import cashDrawerWhatsappSettingsRouter from "./cashDrawerWhatsappSettings.router";
// // import partyRouter from "./party.router";
// // import legacyMigrationRouter from "./legacyMigration.router";
// // import testDataPurgeRouter from "./testDataPurge.router";
// // import keycardRouter from "./keycard.router";
// // import birthdayWishRouter from "./birthdayWish.router";
// // import platformReleaseRouter from "./platformRelease.router";
// // import { requireDeploymentMode } from "../../middlewares/requireDeploymentMode.middleware";
// // import appUpdateRouter from "./appUpdate.router";
// // // import filesRouter from "./files.router";
// // // import customerProfileRouter from "./customerProfile.router";
// // // import customerProfileRouter from "./customerprofile.router";
// // const v1Router = express.Router();

// // v1Router.use("/ping", pingRouter);
// // v1Router.use("/tenant-settings", tenantSettingsRouter);
// // v1Router.use("/tenants", tenantRouter);
// // v1Router.use("/locations", locationRouter);
// // v1Router.use("/locations", locationReceiptSettingsRouter);
// // v1Router.use("/auth", authRouter);
// // v1Router.use("/sessions", sessionRouter);
// // v1Router.use("/users", userRouter);
// // v1Router.use("/packages", packageRouter);
// // v1Router.use("/customers", customerRouter);
// // // NEW - must stay ABOVE the /cards router below so /cards/reports/live-taps is matched first.
// // v1Router.use("/cards", liveTapsRouter);
// // v1Router.use("/cards", cardRouter);
// // v1Router.use("/legacy-migration", legacyMigrationRouter);
// // v1Router.use("/data-purge", testDataPurgeRouter);
// // v1Router.use("/keycards", keycardRouter);
// // v1Router.use("/birthday-wishes", birthdayWishRouter);
// // // NEW - Card Categories (Bronze/Silver/Gold/VIP, or a single
// // // "Standard" category) with their own real stock, replacing
// // // inventory_items.is_card_stock for card issuance.
// // v1Router.use("/card-categories", cardCategoryRouter);
// // v1Router.use("/devices", deviceRouter);
// // v1Router.use("/expenses", expenseRouter);
// // v1Router.use("/coupons", couponRouter);
// // v1Router.use("/inventory", inventoryRouter);
// // v1Router.use("/prizes", prizeRouter);
// // v1Router.use("/redemptions", redemptionRouter);
// // v1Router.use("/reader-gateway", readerGatewayRouter);
// // v1Router.use("/reports", reportRouter);
// // v1Router.use("/invoices", invoiceRouter);
// // v1Router.use("/invoice-settings", invoiceSettingsRouter);
// // v1Router.use("/gst-profiles", gstProfileRouter);
// // v1Router.use("/customer-auth", customerAuthRouter);
// // v1Router.use("/permissions", permissionsRouter);
// // v1Router.use("/employees", employeeRouter);
// // v1Router.use("/bookings", bookingRouter);
// // v1Router.use("/parties", partyRouter);
// // v1Router.use("/price-schedules", priceScheduleRouter);
// // v1Router.use("/automation-rules", automationRuleRouter);
// // v1Router.use("/offline", offlineSyncRouter);
// // v1Router.use("/direct-sales", directSaleRouter);
// // v1Router.use("/dashboard", dashboardRouter);
// // v1Router.use("/payments", paymentRouter);
// // v1Router.use("/announcements", announcementRouter);
// // v1Router.use("/promo-slides", promoSlideRouter);
// // v1Router.use("/uploads", uploadRouter);
// // v1Router.use("/soft-play", softPlayRouter);
// // v1Router.use("/reports", migrationReportRouter);
// // v1Router.use("/reports", expenseReportRouter);

// // v1Router.use("/updates", appUpdateRouter);
// // // Phase 1B - the platform console exists only on the internal server. With
// // // DEPLOYMENT_MODE unset (today) this changes nothing; on a client server
// // // these answer 404.
// // v1Router.use(
// //   "/platform/app-releases",
// //   requireDeploymentMode("internal"),
// //   platformReleaseRouter,
// // );
// // v1Router.use("/platform", requireDeploymentMode("internal"), platformRouter);
// // v1Router.use("/app-status", appStatusRouter);
// // v1Router.use("/eod", eodRouter);
// // v1Router.use("/eod-email-settings", eodEmailSettingsRouter);
// // v1Router.use("/device-firmware", deviceFirmwareRouter);
// // v1Router.use("/login-logs", loginLogRouter);
// // v1Router.use("/customer-segments", customerSegmentRouter);
// // v1Router.use("/cash-drawer", cashDrawerRouter);
// // v1Router.use("/cash-drawer-email-settings", cashDrawerEmailSettingsRouter);
// // v1Router.use("/audit-logs", auditLogRouter);
// // v1Router.use(
// //   "/cash-drawer-whatsapp-settings",
// //   cashDrawerWhatsappSettingsRouter,
// // );
// // v1Router.use("/eod-whatsapp-settings", eodWhatsappSettingsRouter);
// // v1Router.use("/expense-categories", expenseCategoryRouter);
// // // v1Router.use("/files", filesRouter);
// // // v1Router.use("/customer-profile", customerProfileRouter);

// // export default v1Router;

// // // import express from "express";
// // // import pingRouter from "./ping.router";
// // // import tenantRouter from "./tenant.router";
// // // import locationRouter from "./location.router";
// // // import authRouter from "./auth.router";
// // // import userRouter from "./user.router";
// // // import customerRouter from "./customer.router";
// // // import cardCategoryRouter from "./cardCategory.router";
// // // import cardRouter from "./card.router";
// // // // NEW - Live Tap Feed (all games, real time). Own router so card.router.ts is untouched.
// // // import liveTapsRouter from "./liveTaps.router";
// // // import deviceRouter from "./device.router";
// // // import expenseRouter from "./expense.router";
// // // import expenseCategoryRouter from "./expenseCategory.router";
// // // import couponRouter from "./coupon.router";
// // // import inventoryRouter from "./inventory.router";
// // // import prizeRouter from "./prize.router";
// // // import redemptionRouter from "./redemption.router";
// // // import readerGatewayRouter from "./readerGateway.router";
// // // import packageRouter from "./package.router";
// // // import reportRouter from "./report.router";
// // // import tenantSettingsRouter from "./tenantSettings.router";
// // // import locationReceiptSettingsRouter from "./locationReceiptSettings.router";
// // // import invoiceRouter from "./invoice.router";
// // // import invoiceSettingsRouter from "./invoiceSettings.router";
// // // import gstProfileRouter from "./tenantGstProfile.router";
// // // import customerAuthRouter from "./customerAuth.router";
// // // import permissionsRouter from "./permissions.router";
// // // import employeeRouter from "./employee.router";
// // // import bookingRouter from "./booking.router";
// // // import priceScheduleRouter from "./priceSchedule.router";
// // // import automationRuleRouter from "./automationRule.router";
// // // import offlineSyncRouter from "./offlineSync.router";
// // // import directSaleRouter from "./directSale.router";
// // // import dashboardRouter from "./dashboard.router";
// // // import paymentRouter from "./payment.router";
// // // import announcementRouter from "./announcement.router";
// // // import uploadRouter from "./upload.router";
// // // import promoSlideRouter from "./promoSlide.router";
// // // import softPlayRouter from "./softPlay.router";
// // // import migrationReportRouter from "./migrationReport.router";
// // // import expenseReportRouter from "./expenseReport.router";
// // // import platformRouter from "./platform.router";
// // // import appStatusRouter from "./appStatus.router";
// // // import eodRouter from "./eod.router";
// // // import eodEmailSettingsRouter from "./eodEmailSettings.router";
// // // import deviceFirmwareRouter from "./deviceFirmware.router";
// // // import loginLogRouter from "./loginLog.router";
// // // import customerSegmentRouter from "./customerSegment.router";
// // // import cashDrawerRouter from "./cashDrawer.router";
// // // import cashDrawerEmailSettingsRouter from "./cashDrawerEmailSettings.router";
// // // import auditLogRouter from "./auditLog.router";
// // // import eodWhatsappSettingsRouter from "./eodWhatsappSettings.router";
// // // import cashDrawerWhatsappSettingsRouter from "./cashDrawerWhatsappSettings.router";
// // // import partyRouter from "./party.router";
// // // import legacyMigrationRouter from "./legacyMigration.router";
// // // import testDataPurgeRouter from "./testDataPurge.router";
// // // import keycardRouter from "./keycard.router";
// // // import birthdayWishRouter from "./birthdayWish.router";
// // // import platformReleaseRouter from "./platformRelease.router";
// // // import appUpdateRouter from "./appUpdate.router";
// // // // import filesRouter from "./files.router";
// // // // import customerProfileRouter from "./customerProfile.router";
// // // // import customerProfileRouter from "./customerprofile.router";
// // // const v1Router = express.Router();

// // // v1Router.use("/ping", pingRouter);
// // // v1Router.use("/tenant-settings", tenantSettingsRouter);
// // // v1Router.use("/tenants", tenantRouter);
// // // v1Router.use("/locations", locationRouter);
// // // v1Router.use("/locations", locationReceiptSettingsRouter);
// // // v1Router.use("/auth", authRouter);
// // // v1Router.use("/users", userRouter);
// // // v1Router.use("/packages", packageRouter);
// // // v1Router.use("/customers", customerRouter);
// // // // NEW - must stay ABOVE the /cards router below so /cards/reports/live-taps is matched first.
// // // v1Router.use("/cards", liveTapsRouter);
// // // v1Router.use("/cards", cardRouter);
// // // v1Router.use("/legacy-migration", legacyMigrationRouter);
// // // v1Router.use("/data-purge", testDataPurgeRouter);
// // // v1Router.use("/keycards", keycardRouter);
// // // v1Router.use("/birthday-wishes", birthdayWishRouter);
// // // // NEW - Card Categories (Bronze/Silver/Gold/VIP, or a single
// // // // "Standard" category) with their own real stock, replacing
// // // // inventory_items.is_card_stock for card issuance.
// // // v1Router.use("/card-categories", cardCategoryRouter);
// // // v1Router.use("/devices", deviceRouter);
// // // v1Router.use("/expenses", expenseRouter);
// // // v1Router.use("/coupons", couponRouter);
// // // v1Router.use("/inventory", inventoryRouter);
// // // v1Router.use("/prizes", prizeRouter);
// // // v1Router.use("/redemptions", redemptionRouter);
// // // v1Router.use("/reader-gateway", readerGatewayRouter);
// // // v1Router.use("/reports", reportRouter);
// // // v1Router.use("/invoices", invoiceRouter);
// // // v1Router.use("/invoice-settings", invoiceSettingsRouter);
// // // v1Router.use("/gst-profiles", gstProfileRouter);
// // // v1Router.use("/customer-auth", customerAuthRouter);
// // // v1Router.use("/permissions", permissionsRouter);
// // // v1Router.use("/employees", employeeRouter);
// // // v1Router.use("/bookings", bookingRouter);
// // // v1Router.use("/parties", partyRouter);
// // // v1Router.use("/price-schedules", priceScheduleRouter);
// // // v1Router.use("/automation-rules", automationRuleRouter);
// // // v1Router.use("/offline", offlineSyncRouter);
// // // v1Router.use("/direct-sales", directSaleRouter);
// // // v1Router.use("/dashboard", dashboardRouter);
// // // v1Router.use("/payments", paymentRouter);
// // // v1Router.use("/announcements", announcementRouter);
// // // v1Router.use("/promo-slides", promoSlideRouter);
// // // v1Router.use("/uploads", uploadRouter);
// // // v1Router.use("/soft-play", softPlayRouter);
// // // v1Router.use("/reports", migrationReportRouter);
// // // v1Router.use("/reports", expenseReportRouter);

// // // v1Router.use("/updates", appUpdateRouter);
// // // v1Router.use("/platform/app-releases", platformReleaseRouter);
// // // v1Router.use("/platform", platformRouter);
// // // v1Router.use("/app-status", appStatusRouter);
// // // v1Router.use("/eod", eodRouter);
// // // v1Router.use("/eod-email-settings", eodEmailSettingsRouter);
// // // v1Router.use("/device-firmware", deviceFirmwareRouter);
// // // v1Router.use("/login-logs", loginLogRouter);
// // // v1Router.use("/customer-segments", customerSegmentRouter);
// // // v1Router.use("/cash-drawer", cashDrawerRouter);
// // // v1Router.use("/cash-drawer-email-settings", cashDrawerEmailSettingsRouter);
// // // v1Router.use("/audit-logs", auditLogRouter);
// // // v1Router.use(
// // //   "/cash-drawer-whatsapp-settings",
// // //   cashDrawerWhatsappSettingsRouter,
// // // );
// // // v1Router.use("/eod-whatsapp-settings", eodWhatsappSettingsRouter);
// // // v1Router.use("/expense-categories", expenseCategoryRouter);
// // // // v1Router.use("/files", filesRouter);
// // // // v1Router.use("/customer-profile", customerProfileRouter);

// // // export default v1Router;

// // import express from "express";
// // import pingRouter from "./ping.router";
// // import tenantRouter from "./tenant.router";
// // import locationRouter from "./location.router";
// // import authRouter from "./auth.router";
// // import userRouter from "./user.router";
// // import customerRouter from "./customer.router";
// // import cardCategoryRouter from "./cardCategory.router";
// // import cardRouter from "./card.router";
// // // NEW - Live Tap Feed (all games, real time). Own router so card.router.ts is untouched.
// // import liveTapsRouter from "./liveTaps.router";
// // import deviceRouter from "./device.router";
// // import expenseRouter from "./expense.router";
// // import expenseCategoryRouter from "./expenseCategory.router";
// // import couponRouter from "./coupon.router";
// // import inventoryRouter from "./inventory.router";
// // import prizeRouter from "./prize.router";
// // import redemptionRouter from "./redemption.router";
// // import readerGatewayRouter from "./readerGateway.router";
// // import packageRouter from "./package.router";
// // import reportRouter from "./report.router";
// // import tenantSettingsRouter from "./tenantSettings.router";
// // import locationReceiptSettingsRouter from "./locationReceiptSettings.router";
// // import invoiceRouter from "./invoice.router";
// // import invoiceSettingsRouter from "./invoiceSettings.router";
// // import gstProfileRouter from "./tenantGstProfile.router";
// // import customerAuthRouter from "./customerAuth.router";
// // import permissionsRouter from "./permissions.router";
// // import employeeRouter from "./employee.router";
// // import bookingRouter from "./booking.router";
// // import priceScheduleRouter from "./priceSchedule.router";
// // import automationRuleRouter from "./automationRule.router";
// // import offlineSyncRouter from "./offlineSync.router";
// // import directSaleRouter from "./directSale.router";
// // import dashboardRouter from "./dashboard.router";
// // import paymentRouter from "./payment.router";
// // import announcementRouter from "./announcement.router";
// // import uploadRouter from "./upload.router";
// // import promoSlideRouter from "./promoSlide.router";
// // import softPlayRouter from "./softPlay.router";
// // import migrationReportRouter from "./migrationReport.router";
// // import expenseReportRouter from "./expenseReport.router";
// // import platformRouter from "./platform.router";
// // import appStatusRouter from "./appStatus.router";
// // import eodRouter from "./eod.router";
// // import eodEmailSettingsRouter from "./eodEmailSettings.router";
// // import deviceFirmwareRouter from "./deviceFirmware.router";
// // import loginLogRouter from "./loginLog.router";
// // import customerSegmentRouter from "./customerSegment.router";
// // import cashDrawerRouter from "./cashDrawer.router";
// // import cashDrawerEmailSettingsRouter from "./cashDrawerEmailSettings.router";
// // import auditLogRouter from "./auditLog.router";
// // import eodWhatsappSettingsRouter from "./eodWhatsappSettings.router";
// // import cashDrawerWhatsappSettingsRouter from "./cashDrawerWhatsappSettings.router";
// // import partyRouter from "./party.router";
// // import legacyMigrationRouter from "./legacyMigration.router";
// // import testDataPurgeRouter from "./testDataPurge.router";
// // import keycardRouter from "./keycard.router";
// // import birthdayWishRouter from "./birthdayWish.router";
// // import platformReleaseRouter from "./platformRelease.router";
// // import { requireDeploymentMode } from "../../middlewares/requireDeploymentMode.middleware";
// // import appUpdateRouter from "./appUpdate.router";
// // // import filesRouter from "./files.router";
// // // import customerProfileRouter from "./customerProfile.router";
// // // import customerProfileRouter from "./customerprofile.router";
// // const v1Router = express.Router();

// // v1Router.use("/ping", pingRouter);
// // v1Router.use("/tenant-settings", tenantSettingsRouter);
// // v1Router.use("/tenants", tenantRouter);
// // v1Router.use("/locations", locationRouter);
// // v1Router.use("/locations", locationReceiptSettingsRouter);
// // v1Router.use("/auth", authRouter);
// // v1Router.use("/users", userRouter);
// // v1Router.use("/packages", packageRouter);
// // v1Router.use("/customers", customerRouter);
// // // NEW - must stay ABOVE the /cards router below so /cards/reports/live-taps is matched first.
// // v1Router.use("/cards", liveTapsRouter);
// // v1Router.use("/cards", cardRouter);
// // v1Router.use("/legacy-migration", legacyMigrationRouter);
// // v1Router.use("/data-purge", testDataPurgeRouter);
// // v1Router.use("/keycards", keycardRouter);
// // v1Router.use("/birthday-wishes", birthdayWishRouter);
// // // NEW - Card Categories (Bronze/Silver/Gold/VIP, or a single
// // // "Standard" category) with their own real stock, replacing
// // // inventory_items.is_card_stock for card issuance.
// // v1Router.use("/card-categories", cardCategoryRouter);
// // v1Router.use("/devices", deviceRouter);
// // v1Router.use("/expenses", expenseRouter);
// // v1Router.use("/coupons", couponRouter);
// // v1Router.use("/inventory", inventoryRouter);
// // v1Router.use("/prizes", prizeRouter);
// // v1Router.use("/redemptions", redemptionRouter);
// // v1Router.use("/reader-gateway", readerGatewayRouter);
// // v1Router.use("/reports", reportRouter);
// // v1Router.use("/invoices", invoiceRouter);
// // v1Router.use("/invoice-settings", invoiceSettingsRouter);
// // v1Router.use("/gst-profiles", gstProfileRouter);
// // v1Router.use("/customer-auth", customerAuthRouter);
// // v1Router.use("/permissions", permissionsRouter);
// // v1Router.use("/employees", employeeRouter);
// // v1Router.use("/bookings", bookingRouter);
// // v1Router.use("/parties", partyRouter);
// // v1Router.use("/price-schedules", priceScheduleRouter);
// // v1Router.use("/automation-rules", automationRuleRouter);
// // v1Router.use("/offline", offlineSyncRouter);
// // v1Router.use("/direct-sales", directSaleRouter);
// // v1Router.use("/dashboard", dashboardRouter);
// // v1Router.use("/payments", paymentRouter);
// // v1Router.use("/announcements", announcementRouter);
// // v1Router.use("/promo-slides", promoSlideRouter);
// // v1Router.use("/uploads", uploadRouter);
// // v1Router.use("/soft-play", softPlayRouter);
// // v1Router.use("/reports", migrationReportRouter);
// // v1Router.use("/reports", expenseReportRouter);

// // v1Router.use("/updates", appUpdateRouter);
// // // Phase 1B - the platform console exists only on the internal server. With
// // // DEPLOYMENT_MODE unset (today) this changes nothing; on a client server
// // // these answer 404.
// // v1Router.use(
// //   "/platform/app-releases",
// //   requireDeploymentMode("internal"),
// //   platformReleaseRouter,
// // );
// // v1Router.use("/platform", requireDeploymentMode("internal"), platformRouter);
// // v1Router.use("/app-status", appStatusRouter);
// // v1Router.use("/eod", eodRouter);
// // v1Router.use("/eod-email-settings", eodEmailSettingsRouter);
// // v1Router.use("/device-firmware", deviceFirmwareRouter);
// // v1Router.use("/login-logs", loginLogRouter);
// // v1Router.use("/customer-segments", customerSegmentRouter);
// // v1Router.use("/cash-drawer", cashDrawerRouter);
// // v1Router.use("/cash-drawer-email-settings", cashDrawerEmailSettingsRouter);
// // v1Router.use("/audit-logs", auditLogRouter);
// // v1Router.use(
// //   "/cash-drawer-whatsapp-settings",
// //   cashDrawerWhatsappSettingsRouter,
// // );
// // v1Router.use("/eod-whatsapp-settings", eodWhatsappSettingsRouter);
// // v1Router.use("/expense-categories", expenseCategoryRouter);
// // // v1Router.use("/files", filesRouter);
// // // v1Router.use("/customer-profile", customerProfileRouter);

// // export default v1Router;

// // import express from "express";
// // import pingRouter from "./ping.router";
// // import tenantRouter from "./tenant.router";
// // import locationRouter from "./location.router";
// // import authRouter from "./auth.router";
// // import userRouter from "./user.router";
// // import customerRouter from "./customer.router";
// // import cardCategoryRouter from "./cardCategory.router";
// // import cardRouter from "./card.router";
// // // NEW - Live Tap Feed (all games, real time). Own router so card.router.ts is untouched.
// // import liveTapsRouter from "./liveTaps.router";
// // import deviceRouter from "./device.router";
// // import expenseRouter from "./expense.router";
// // import expenseCategoryRouter from "./expenseCategory.router";
// // import couponRouter from "./coupon.router";
// // import inventoryRouter from "./inventory.router";
// // import prizeRouter from "./prize.router";
// // import redemptionRouter from "./redemption.router";
// // import readerGatewayRouter from "./readerGateway.router";
// // import packageRouter from "./package.router";
// // import reportRouter from "./report.router";
// // import tenantSettingsRouter from "./tenantSettings.router";
// // import locationReceiptSettingsRouter from "./locationReceiptSettings.router";
// // import invoiceRouter from "./invoice.router";
// // import invoiceSettingsRouter from "./invoiceSettings.router";
// // import gstProfileRouter from "./tenantGstProfile.router";
// // import customerAuthRouter from "./customerAuth.router";
// // import permissionsRouter from "./permissions.router";
// // import employeeRouter from "./employee.router";
// // import bookingRouter from "./booking.router";
// // import priceScheduleRouter from "./priceSchedule.router";
// // import automationRuleRouter from "./automationRule.router";
// // import offlineSyncRouter from "./offlineSync.router";
// // import directSaleRouter from "./directSale.router";
// // import dashboardRouter from "./dashboard.router";
// // import paymentRouter from "./payment.router";
// // import announcementRouter from "./announcement.router";
// // import uploadRouter from "./upload.router";
// // import promoSlideRouter from "./promoSlide.router";
// // import softPlayRouter from "./softPlay.router";
// // import migrationReportRouter from "./migrationReport.router";
// // import expenseReportRouter from "./expenseReport.router";
// // import platformRouter from "./platform.router";
// // import appStatusRouter from "./appStatus.router";
// // import eodRouter from "./eod.router";
// // import eodEmailSettingsRouter from "./eodEmailSettings.router";
// // import deviceFirmwareRouter from "./deviceFirmware.router";
// // import loginLogRouter from "./loginLog.router";
// // import customerSegmentRouter from "./customerSegment.router";
// // import cashDrawerRouter from "./cashDrawer.router";
// // import cashDrawerEmailSettingsRouter from "./cashDrawerEmailSettings.router";
// // import auditLogRouter from "./auditLog.router";
// // import eodWhatsappSettingsRouter from "./eodWhatsappSettings.router";
// // import cashDrawerWhatsappSettingsRouter from "./cashDrawerWhatsappSettings.router";
// // import partyRouter from "./party.router";
// // import legacyMigrationRouter from "./legacyMigration.router";
// // import testDataPurgeRouter from "./testDataPurge.router";
// // import keycardRouter from "./keycard.router";
// // import birthdayWishRouter from "./birthdayWish.router";
// // import platformReleaseRouter from "./platformRelease.router";
// // import appUpdateRouter from "./appUpdate.router";
// // // import filesRouter from "./files.router";
// // // import customerProfileRouter from "./customerProfile.router";
// // // import customerProfileRouter from "./customerprofile.router";
// // const v1Router = express.Router();

// // v1Router.use("/ping", pingRouter);
// // v1Router.use("/tenant-settings", tenantSettingsRouter);
// // v1Router.use("/tenants", tenantRouter);
// // v1Router.use("/locations", locationRouter);
// // v1Router.use("/locations", locationReceiptSettingsRouter);
// // v1Router.use("/auth", authRouter);
// // v1Router.use("/users", userRouter);
// // v1Router.use("/packages", packageRouter);
// // v1Router.use("/customers", customerRouter);
// // // NEW - must stay ABOVE the /cards router below so /cards/reports/live-taps is matched first.
// // v1Router.use("/cards", liveTapsRouter);
// // v1Router.use("/cards", cardRouter);
// // v1Router.use("/legacy-migration", legacyMigrationRouter);
// // v1Router.use("/data-purge", testDataPurgeRouter);
// // v1Router.use("/keycards", keycardRouter);
// // v1Router.use("/birthday-wishes", birthdayWishRouter);
// // // NEW - Card Categories (Bronze/Silver/Gold/VIP, or a single
// // // "Standard" category) with their own real stock, replacing
// // // inventory_items.is_card_stock for card issuance.
// // v1Router.use("/card-categories", cardCategoryRouter);
// // v1Router.use("/devices", deviceRouter);
// // v1Router.use("/expenses", expenseRouter);
// // v1Router.use("/coupons", couponRouter);
// // v1Router.use("/inventory", inventoryRouter);
// // v1Router.use("/prizes", prizeRouter);
// // v1Router.use("/redemptions", redemptionRouter);
// // v1Router.use("/reader-gateway", readerGatewayRouter);
// // v1Router.use("/reports", reportRouter);
// // v1Router.use("/invoices", invoiceRouter);
// // v1Router.use("/invoice-settings", invoiceSettingsRouter);
// // v1Router.use("/gst-profiles", gstProfileRouter);
// // v1Router.use("/customer-auth", customerAuthRouter);
// // v1Router.use("/permissions", permissionsRouter);
// // v1Router.use("/employees", employeeRouter);
// // v1Router.use("/bookings", bookingRouter);
// // v1Router.use("/parties", partyRouter);
// // v1Router.use("/price-schedules", priceScheduleRouter);
// // v1Router.use("/automation-rules", automationRuleRouter);
// // v1Router.use("/offline", offlineSyncRouter);
// // v1Router.use("/direct-sales", directSaleRouter);
// // v1Router.use("/dashboard", dashboardRouter);
// // v1Router.use("/payments", paymentRouter);
// // v1Router.use("/announcements", announcementRouter);
// // v1Router.use("/promo-slides", promoSlideRouter);
// // v1Router.use("/uploads", uploadRouter);
// // v1Router.use("/soft-play", softPlayRouter);
// // v1Router.use("/reports", migrationReportRouter);
// // v1Router.use("/reports", expenseReportRouter);

// // v1Router.use("/updates", appUpdateRouter);
// // v1Router.use("/platform/app-releases", platformReleaseRouter);
// // v1Router.use("/platform", platformRouter);
// // v1Router.use("/app-status", appStatusRouter);
// // v1Router.use("/eod", eodRouter);
// // v1Router.use("/eod-email-settings", eodEmailSettingsRouter);
// // v1Router.use("/device-firmware", deviceFirmwareRouter);
// // v1Router.use("/login-logs", loginLogRouter);
// // v1Router.use("/customer-segments", customerSegmentRouter);
// // v1Router.use("/cash-drawer", cashDrawerRouter);
// // v1Router.use("/cash-drawer-email-settings", cashDrawerEmailSettingsRouter);
// // v1Router.use("/audit-logs", auditLogRouter);
// // v1Router.use(
// //   "/cash-drawer-whatsapp-settings",
// //   cashDrawerWhatsappSettingsRouter,
// // );
// // v1Router.use("/eod-whatsapp-settings", eodWhatsappSettingsRouter);
// // v1Router.use("/expense-categories", expenseCategoryRouter);
// // // v1Router.use("/files", filesRouter);
// // // v1Router.use("/customer-profile", customerProfileRouter);

// // export default v1Router;

// import express from "express";
// import pingRouter from "./ping.router";
// import tenantRouter from "./tenant.router";
// import locationRouter from "./location.router";
// import authRouter from "./auth.router";
// import sessionRouter from "./session.router";
// import twoFactorRouter from "./twoFactor.router";
// import userRouter from "./user.router";
// import customerRouter from "./customer.router";
// import cardCategoryRouter from "./cardCategory.router";
// import cardRouter from "./card.router";
// // NEW - Live Tap Feed (all games, real time). Own router so card.router.ts is untouched.
// import liveTapsRouter from "./liveTaps.router";
// import deviceRouter from "./device.router";
// import expenseRouter from "./expense.router";
// import expenseCategoryRouter from "./expenseCategory.router";
// import couponRouter from "./coupon.router";
// import inventoryRouter from "./inventory.router";
// import prizeRouter from "./prize.router";
// import redemptionRouter from "./redemption.router";
// import readerGatewayRouter from "./readerGateway.router";
// import packageRouter from "./package.router";
// import reportRouter from "./report.router";
// import tenantSettingsRouter from "./tenantSettings.router";
// import locationReceiptSettingsRouter from "./locationReceiptSettings.router";
// import invoiceRouter from "./invoice.router";
// import invoiceSettingsRouter from "./invoiceSettings.router";
// import gstProfileRouter from "./tenantGstProfile.router";
// import customerAuthRouter from "./customerAuth.router";
// import permissionsRouter from "./permissions.router";
// import employeeRouter from "./employee.router";
// import bookingRouter from "./booking.router";
// import priceScheduleRouter from "./priceSchedule.router";
// import automationRuleRouter from "./automationRule.router";
// import offlineSyncRouter from "./offlineSync.router";
// import directSaleRouter from "./directSale.router";
// import dashboardRouter from "./dashboard.router";
// import paymentRouter from "./payment.router";
// import announcementRouter from "./announcement.router";
// import uploadRouter from "./upload.router";
// import promoSlideRouter from "./promoSlide.router";
// import softPlayRouter from "./softPlay.router";
// import migrationReportRouter from "./migrationReport.router";
// import expenseReportRouter from "./expenseReport.router";
// import platformRouter from "./platform.router";
// import appStatusRouter from "./appStatus.router";
// import eodRouter from "./eod.router";
// import eodEmailSettingsRouter from "./eodEmailSettings.router";
// import deviceFirmwareRouter from "./deviceFirmware.router";
// import loginLogRouter from "./loginLog.router";
// import customerSegmentRouter from "./customerSegment.router";
// import cashDrawerRouter from "./cashDrawer.router";
// import cashDrawerEmailSettingsRouter from "./cashDrawerEmailSettings.router";
// import auditLogRouter from "./auditLog.router";
// import eodWhatsappSettingsRouter from "./eodWhatsappSettings.router";
// import cashDrawerWhatsappSettingsRouter from "./cashDrawerWhatsappSettings.router";
// import partyRouter from "./party.router";
// import legacyMigrationRouter from "./legacyMigration.router";
// import testDataPurgeRouter from "./testDataPurge.router";
// import keycardRouter from "./keycard.router";
// import birthdayWishRouter from "./birthdayWish.router";
// import platformReleaseRouter from "./platformRelease.router";
// import { requireDeploymentMode } from "../../middlewares/requireDeploymentMode.middleware";
// import appUpdateRouter from "./appUpdate.router";
// // import filesRouter from "./files.router";
// // import customerProfileRouter from "./customerProfile.router";
// // import customerProfileRouter from "./customerprofile.router";
// const v1Router = express.Router();

// v1Router.use("/ping", pingRouter);
// v1Router.use("/tenant-settings", tenantSettingsRouter);
// v1Router.use("/tenants", tenantRouter);
// v1Router.use("/locations", locationRouter);
// v1Router.use("/locations", locationReceiptSettingsRouter);
// v1Router.use("/auth", authRouter);
// v1Router.use("/sessions", sessionRouter);
// v1Router.use("/2fa", twoFactorRouter);
// v1Router.use("/users", userRouter);
// v1Router.use("/packages", packageRouter);
// v1Router.use("/customers", customerRouter);
// // NEW - must stay ABOVE the /cards router below so /cards/reports/live-taps is matched first.
// v1Router.use("/cards", liveTapsRouter);
// v1Router.use("/cards", cardRouter);
// v1Router.use("/legacy-migration", legacyMigrationRouter);
// v1Router.use("/data-purge", testDataPurgeRouter);
// v1Router.use("/keycards", keycardRouter);
// v1Router.use("/birthday-wishes", birthdayWishRouter);
// // NEW - Card Categories (Bronze/Silver/Gold/VIP, or a single
// // "Standard" category) with their own real stock, replacing
// // inventory_items.is_card_stock for card issuance.
// v1Router.use("/card-categories", cardCategoryRouter);
// v1Router.use("/devices", deviceRouter);
// v1Router.use("/expenses", expenseRouter);
// v1Router.use("/coupons", couponRouter);
// v1Router.use("/inventory", inventoryRouter);
// v1Router.use("/prizes", prizeRouter);
// v1Router.use("/redemptions", redemptionRouter);
// v1Router.use("/reader-gateway", readerGatewayRouter);
// v1Router.use("/reports", reportRouter);
// v1Router.use("/invoices", invoiceRouter);
// v1Router.use("/invoice-settings", invoiceSettingsRouter);
// v1Router.use("/gst-profiles", gstProfileRouter);
// v1Router.use("/customer-auth", customerAuthRouter);
// v1Router.use("/permissions", permissionsRouter);
// v1Router.use("/employees", employeeRouter);
// v1Router.use("/bookings", bookingRouter);
// v1Router.use("/parties", partyRouter);
// v1Router.use("/price-schedules", priceScheduleRouter);
// v1Router.use("/automation-rules", automationRuleRouter);
// v1Router.use("/offline", offlineSyncRouter);
// v1Router.use("/direct-sales", directSaleRouter);
// v1Router.use("/dashboard", dashboardRouter);
// v1Router.use("/payments", paymentRouter);
// v1Router.use("/announcements", announcementRouter);
// v1Router.use("/promo-slides", promoSlideRouter);
// v1Router.use("/uploads", uploadRouter);
// v1Router.use("/soft-play", softPlayRouter);
// v1Router.use("/reports", migrationReportRouter);
// v1Router.use("/reports", expenseReportRouter);

// v1Router.use("/updates", appUpdateRouter);
// // Phase 1B - the platform console exists only on the internal server. With
// // DEPLOYMENT_MODE unset (today) this changes nothing; on a client server
// // these answer 404.
// v1Router.use(
//   "/platform/app-releases",
//   requireDeploymentMode("internal"),
//   platformReleaseRouter,
// );
// v1Router.use("/platform", requireDeploymentMode("internal"), platformRouter);
// v1Router.use("/app-status", appStatusRouter);
// v1Router.use("/eod", eodRouter);
// v1Router.use("/eod-email-settings", eodEmailSettingsRouter);
// v1Router.use("/device-firmware", deviceFirmwareRouter);
// v1Router.use("/login-logs", loginLogRouter);
// v1Router.use("/customer-segments", customerSegmentRouter);
// v1Router.use("/cash-drawer", cashDrawerRouter);
// v1Router.use("/cash-drawer-email-settings", cashDrawerEmailSettingsRouter);
// v1Router.use("/audit-logs", auditLogRouter);
// v1Router.use(
//   "/cash-drawer-whatsapp-settings",
//   cashDrawerWhatsappSettingsRouter,
// );
// v1Router.use("/eod-whatsapp-settings", eodWhatsappSettingsRouter);
// v1Router.use("/expense-categories", expenseCategoryRouter);
// // v1Router.use("/files", filesRouter);
// // v1Router.use("/customer-profile", customerProfileRouter);

// export default v1Router;

// // import express from "express";
// // import pingRouter from "./ping.router";
// // import tenantRouter from "./tenant.router";
// // import locationRouter from "./location.router";
// // import authRouter from "./auth.router";
// // import userRouter from "./user.router";
// // import customerRouter from "./customer.router";
// // import cardCategoryRouter from "./cardCategory.router";
// // import cardRouter from "./card.router";
// // // NEW - Live Tap Feed (all games, real time). Own router so card.router.ts is untouched.
// // import liveTapsRouter from "./liveTaps.router";
// // import deviceRouter from "./device.router";
// // import expenseRouter from "./expense.router";
// // import expenseCategoryRouter from "./expenseCategory.router";
// // import couponRouter from "./coupon.router";
// // import inventoryRouter from "./inventory.router";
// // import prizeRouter from "./prize.router";
// // import redemptionRouter from "./redemption.router";
// // import readerGatewayRouter from "./readerGateway.router";
// // import packageRouter from "./package.router";
// // import reportRouter from "./report.router";
// // import tenantSettingsRouter from "./tenantSettings.router";
// // import locationReceiptSettingsRouter from "./locationReceiptSettings.router";
// // import invoiceRouter from "./invoice.router";
// // import invoiceSettingsRouter from "./invoiceSettings.router";
// // import gstProfileRouter from "./tenantGstProfile.router";
// // import customerAuthRouter from "./customerAuth.router";
// // import permissionsRouter from "./permissions.router";
// // import employeeRouter from "./employee.router";
// // import bookingRouter from "./booking.router";
// // import priceScheduleRouter from "./priceSchedule.router";
// // import automationRuleRouter from "./automationRule.router";
// // import offlineSyncRouter from "./offlineSync.router";
// // import directSaleRouter from "./directSale.router";
// // import dashboardRouter from "./dashboard.router";
// // import paymentRouter from "./payment.router";
// // import announcementRouter from "./announcement.router";
// // import uploadRouter from "./upload.router";
// // import promoSlideRouter from "./promoSlide.router";
// // import softPlayRouter from "./softPlay.router";
// // import migrationReportRouter from "./migrationReport.router";
// // import expenseReportRouter from "./expenseReport.router";
// // import platformRouter from "./platform.router";
// // import appStatusRouter from "./appStatus.router";
// // import eodRouter from "./eod.router";
// // import eodEmailSettingsRouter from "./eodEmailSettings.router";
// // import deviceFirmwareRouter from "./deviceFirmware.router";
// // import loginLogRouter from "./loginLog.router";
// // import customerSegmentRouter from "./customerSegment.router";
// // import cashDrawerRouter from "./cashDrawer.router";
// // import cashDrawerEmailSettingsRouter from "./cashDrawerEmailSettings.router";
// // import auditLogRouter from "./auditLog.router";
// // import eodWhatsappSettingsRouter from "./eodWhatsappSettings.router";
// // import cashDrawerWhatsappSettingsRouter from "./cashDrawerWhatsappSettings.router";
// // import partyRouter from "./party.router";
// // import legacyMigrationRouter from "./legacyMigration.router";
// // import testDataPurgeRouter from "./testDataPurge.router";
// // import keycardRouter from "./keycard.router";
// // import birthdayWishRouter from "./birthdayWish.router";
// // import platformReleaseRouter from "./platformRelease.router";
// // import appUpdateRouter from "./appUpdate.router";
// // // import filesRouter from "./files.router";
// // // import customerProfileRouter from "./customerProfile.router";
// // // import customerProfileRouter from "./customerprofile.router";
// // const v1Router = express.Router();

// // v1Router.use("/ping", pingRouter);
// // v1Router.use("/tenant-settings", tenantSettingsRouter);
// // v1Router.use("/tenants", tenantRouter);
// // v1Router.use("/locations", locationRouter);
// // v1Router.use("/locations", locationReceiptSettingsRouter);
// // v1Router.use("/auth", authRouter);
// // v1Router.use("/users", userRouter);
// // v1Router.use("/packages", packageRouter);
// // v1Router.use("/customers", customerRouter);
// // // NEW - must stay ABOVE the /cards router below so /cards/reports/live-taps is matched first.
// // v1Router.use("/cards", liveTapsRouter);
// // v1Router.use("/cards", cardRouter);
// // v1Router.use("/legacy-migration", legacyMigrationRouter);
// // v1Router.use("/data-purge", testDataPurgeRouter);
// // v1Router.use("/keycards", keycardRouter);
// // v1Router.use("/birthday-wishes", birthdayWishRouter);
// // // NEW - Card Categories (Bronze/Silver/Gold/VIP, or a single
// // // "Standard" category) with their own real stock, replacing
// // // inventory_items.is_card_stock for card issuance.
// // v1Router.use("/card-categories", cardCategoryRouter);
// // v1Router.use("/devices", deviceRouter);
// // v1Router.use("/expenses", expenseRouter);
// // v1Router.use("/coupons", couponRouter);
// // v1Router.use("/inventory", inventoryRouter);
// // v1Router.use("/prizes", prizeRouter);
// // v1Router.use("/redemptions", redemptionRouter);
// // v1Router.use("/reader-gateway", readerGatewayRouter);
// // v1Router.use("/reports", reportRouter);
// // v1Router.use("/invoices", invoiceRouter);
// // v1Router.use("/invoice-settings", invoiceSettingsRouter);
// // v1Router.use("/gst-profiles", gstProfileRouter);
// // v1Router.use("/customer-auth", customerAuthRouter);
// // v1Router.use("/permissions", permissionsRouter);
// // v1Router.use("/employees", employeeRouter);
// // v1Router.use("/bookings", bookingRouter);
// // v1Router.use("/parties", partyRouter);
// // v1Router.use("/price-schedules", priceScheduleRouter);
// // v1Router.use("/automation-rules", automationRuleRouter);
// // v1Router.use("/offline", offlineSyncRouter);
// // v1Router.use("/direct-sales", directSaleRouter);
// // v1Router.use("/dashboard", dashboardRouter);
// // v1Router.use("/payments", paymentRouter);
// // v1Router.use("/announcements", announcementRouter);
// // v1Router.use("/promo-slides", promoSlideRouter);
// // v1Router.use("/uploads", uploadRouter);
// // v1Router.use("/soft-play", softPlayRouter);
// // v1Router.use("/reports", migrationReportRouter);
// // v1Router.use("/reports", expenseReportRouter);

// // v1Router.use("/updates", appUpdateRouter);
// // v1Router.use("/platform/app-releases", platformReleaseRouter);
// // v1Router.use("/platform", platformRouter);
// // v1Router.use("/app-status", appStatusRouter);
// // v1Router.use("/eod", eodRouter);
// // v1Router.use("/eod-email-settings", eodEmailSettingsRouter);
// // v1Router.use("/device-firmware", deviceFirmwareRouter);
// // v1Router.use("/login-logs", loginLogRouter);
// // v1Router.use("/customer-segments", customerSegmentRouter);
// // v1Router.use("/cash-drawer", cashDrawerRouter);
// // v1Router.use("/cash-drawer-email-settings", cashDrawerEmailSettingsRouter);
// // v1Router.use("/audit-logs", auditLogRouter);
// // v1Router.use(
// //   "/cash-drawer-whatsapp-settings",
// //   cashDrawerWhatsappSettingsRouter,
// // );
// // v1Router.use("/eod-whatsapp-settings", eodWhatsappSettingsRouter);
// // v1Router.use("/expense-categories", expenseCategoryRouter);
// // // v1Router.use("/files", filesRouter);
// // // v1Router.use("/customer-profile", customerProfileRouter);

// // export default v1Router;

// import express from "express";
// import pingRouter from "./ping.router";
// import tenantRouter from "./tenant.router";
// import locationRouter from "./location.router";
// import authRouter from "./auth.router";
// import userRouter from "./user.router";
// import customerRouter from "./customer.router";
// import cardCategoryRouter from "./cardCategory.router";
// import cardRouter from "./card.router";
// // NEW - Live Tap Feed (all games, real time). Own router so card.router.ts is untouched.
// import liveTapsRouter from "./liveTaps.router";
// import deviceRouter from "./device.router";
// import expenseRouter from "./expense.router";
// import expenseCategoryRouter from "./expenseCategory.router";
// import couponRouter from "./coupon.router";
// import inventoryRouter from "./inventory.router";
// import prizeRouter from "./prize.router";
// import redemptionRouter from "./redemption.router";
// import readerGatewayRouter from "./readerGateway.router";
// import packageRouter from "./package.router";
// import reportRouter from "./report.router";
// import tenantSettingsRouter from "./tenantSettings.router";
// import locationReceiptSettingsRouter from "./locationReceiptSettings.router";
// import invoiceRouter from "./invoice.router";
// import invoiceSettingsRouter from "./invoiceSettings.router";
// import gstProfileRouter from "./tenantGstProfile.router";
// import customerAuthRouter from "./customerAuth.router";
// import permissionsRouter from "./permissions.router";
// import employeeRouter from "./employee.router";
// import bookingRouter from "./booking.router";
// import priceScheduleRouter from "./priceSchedule.router";
// import automationRuleRouter from "./automationRule.router";
// import offlineSyncRouter from "./offlineSync.router";
// import directSaleRouter from "./directSale.router";
// import dashboardRouter from "./dashboard.router";
// import paymentRouter from "./payment.router";
// import announcementRouter from "./announcement.router";
// import uploadRouter from "./upload.router";
// import promoSlideRouter from "./promoSlide.router";
// import softPlayRouter from "./softPlay.router";
// import migrationReportRouter from "./migrationReport.router";
// import expenseReportRouter from "./expenseReport.router";
// import platformRouter from "./platform.router";
// import appStatusRouter from "./appStatus.router";
// import eodRouter from "./eod.router";
// import eodEmailSettingsRouter from "./eodEmailSettings.router";
// import deviceFirmwareRouter from "./deviceFirmware.router";
// import loginLogRouter from "./loginLog.router";
// import customerSegmentRouter from "./customerSegment.router";
// import cashDrawerRouter from "./cashDrawer.router";
// import cashDrawerEmailSettingsRouter from "./cashDrawerEmailSettings.router";
// import auditLogRouter from "./auditLog.router";
// import eodWhatsappSettingsRouter from "./eodWhatsappSettings.router";
// import cashDrawerWhatsappSettingsRouter from "./cashDrawerWhatsappSettings.router";
// import partyRouter from "./party.router";
// import legacyMigrationRouter from "./legacyMigration.router";
// import testDataPurgeRouter from "./testDataPurge.router";
// import keycardRouter from "./keycard.router";
// import birthdayWishRouter from "./birthdayWish.router";
// import platformReleaseRouter from "./platformRelease.router";
// import { requireDeploymentMode } from "../../middlewares/requireDeploymentMode.middleware";
// import appUpdateRouter from "./appUpdate.router";
// // import filesRouter from "./files.router";
// // import customerProfileRouter from "./customerProfile.router";
// // import customerProfileRouter from "./customerprofile.router";
// const v1Router = express.Router();

// v1Router.use("/ping", pingRouter);
// v1Router.use("/tenant-settings", tenantSettingsRouter);
// v1Router.use("/tenants", tenantRouter);
// v1Router.use("/locations", locationRouter);
// v1Router.use("/locations", locationReceiptSettingsRouter);
// v1Router.use("/auth", authRouter);
// v1Router.use("/users", userRouter);
// v1Router.use("/packages", packageRouter);
// v1Router.use("/customers", customerRouter);
// // NEW - must stay ABOVE the /cards router below so /cards/reports/live-taps is matched first.
// v1Router.use("/cards", liveTapsRouter);
// v1Router.use("/cards", cardRouter);
// v1Router.use("/legacy-migration", legacyMigrationRouter);
// v1Router.use("/data-purge", testDataPurgeRouter);
// v1Router.use("/keycards", keycardRouter);
// v1Router.use("/birthday-wishes", birthdayWishRouter);
// // NEW - Card Categories (Bronze/Silver/Gold/VIP, or a single
// // "Standard" category) with their own real stock, replacing
// // inventory_items.is_card_stock for card issuance.
// v1Router.use("/card-categories", cardCategoryRouter);
// v1Router.use("/devices", deviceRouter);
// v1Router.use("/expenses", expenseRouter);
// v1Router.use("/coupons", couponRouter);
// v1Router.use("/inventory", inventoryRouter);
// v1Router.use("/prizes", prizeRouter);
// v1Router.use("/redemptions", redemptionRouter);
// v1Router.use("/reader-gateway", readerGatewayRouter);
// v1Router.use("/reports", reportRouter);
// v1Router.use("/invoices", invoiceRouter);
// v1Router.use("/invoice-settings", invoiceSettingsRouter);
// v1Router.use("/gst-profiles", gstProfileRouter);
// v1Router.use("/customer-auth", customerAuthRouter);
// v1Router.use("/permissions", permissionsRouter);
// v1Router.use("/employees", employeeRouter);
// v1Router.use("/bookings", bookingRouter);
// v1Router.use("/parties", partyRouter);
// v1Router.use("/price-schedules", priceScheduleRouter);
// v1Router.use("/automation-rules", automationRuleRouter);
// v1Router.use("/offline", offlineSyncRouter);
// v1Router.use("/direct-sales", directSaleRouter);
// v1Router.use("/dashboard", dashboardRouter);
// v1Router.use("/payments", paymentRouter);
// v1Router.use("/announcements", announcementRouter);
// v1Router.use("/promo-slides", promoSlideRouter);
// v1Router.use("/uploads", uploadRouter);
// v1Router.use("/soft-play", softPlayRouter);
// v1Router.use("/reports", migrationReportRouter);
// v1Router.use("/reports", expenseReportRouter);

// v1Router.use("/updates", appUpdateRouter);
// // Phase 1B - the platform console exists only on the internal server. With
// // DEPLOYMENT_MODE unset (today) this changes nothing; on a client server
// // these answer 404.
// v1Router.use(
//   "/platform/app-releases",
//   requireDeploymentMode("internal"),
//   platformReleaseRouter,
// );
// v1Router.use("/platform", requireDeploymentMode("internal"), platformRouter);
// v1Router.use("/app-status", appStatusRouter);
// v1Router.use("/eod", eodRouter);
// v1Router.use("/eod-email-settings", eodEmailSettingsRouter);
// v1Router.use("/device-firmware", deviceFirmwareRouter);
// v1Router.use("/login-logs", loginLogRouter);
// v1Router.use("/customer-segments", customerSegmentRouter);
// v1Router.use("/cash-drawer", cashDrawerRouter);
// v1Router.use("/cash-drawer-email-settings", cashDrawerEmailSettingsRouter);
// v1Router.use("/audit-logs", auditLogRouter);
// v1Router.use(
//   "/cash-drawer-whatsapp-settings",
//   cashDrawerWhatsappSettingsRouter,
// );
// v1Router.use("/eod-whatsapp-settings", eodWhatsappSettingsRouter);
// v1Router.use("/expense-categories", expenseCategoryRouter);
// // v1Router.use("/files", filesRouter);
// // v1Router.use("/customer-profile", customerProfileRouter);

// export default v1Router;

// import express from "express";
// import pingRouter from "./ping.router";
// import tenantRouter from "./tenant.router";
// import locationRouter from "./location.router";
// import authRouter from "./auth.router";
// import userRouter from "./user.router";
// import customerRouter from "./customer.router";
// import cardCategoryRouter from "./cardCategory.router";
// import cardRouter from "./card.router";
// // NEW - Live Tap Feed (all games, real time). Own router so card.router.ts is untouched.
// import liveTapsRouter from "./liveTaps.router";
// import deviceRouter from "./device.router";
// import expenseRouter from "./expense.router";
// import expenseCategoryRouter from "./expenseCategory.router";
// import couponRouter from "./coupon.router";
// import inventoryRouter from "./inventory.router";
// import prizeRouter from "./prize.router";
// import redemptionRouter from "./redemption.router";
// import readerGatewayRouter from "./readerGateway.router";
// import packageRouter from "./package.router";
// import reportRouter from "./report.router";
// import tenantSettingsRouter from "./tenantSettings.router";
// import locationReceiptSettingsRouter from "./locationReceiptSettings.router";
// import invoiceRouter from "./invoice.router";
// import invoiceSettingsRouter from "./invoiceSettings.router";
// import gstProfileRouter from "./tenantGstProfile.router";
// import customerAuthRouter from "./customerAuth.router";
// import permissionsRouter from "./permissions.router";
// import employeeRouter from "./employee.router";
// import bookingRouter from "./booking.router";
// import priceScheduleRouter from "./priceSchedule.router";
// import automationRuleRouter from "./automationRule.router";
// import offlineSyncRouter from "./offlineSync.router";
// import directSaleRouter from "./directSale.router";
// import dashboardRouter from "./dashboard.router";
// import paymentRouter from "./payment.router";
// import announcementRouter from "./announcement.router";
// import uploadRouter from "./upload.router";
// import promoSlideRouter from "./promoSlide.router";
// import softPlayRouter from "./softPlay.router";
// import migrationReportRouter from "./migrationReport.router";
// import expenseReportRouter from "./expenseReport.router";
// import platformRouter from "./platform.router";
// import appStatusRouter from "./appStatus.router";
// import eodRouter from "./eod.router";
// import eodEmailSettingsRouter from "./eodEmailSettings.router";
// import deviceFirmwareRouter from "./deviceFirmware.router";
// import loginLogRouter from "./loginLog.router";
// import customerSegmentRouter from "./customerSegment.router";
// import cashDrawerRouter from "./cashDrawer.router";
// import cashDrawerEmailSettingsRouter from "./cashDrawerEmailSettings.router";
// import auditLogRouter from "./auditLog.router";
// import eodWhatsappSettingsRouter from "./eodWhatsappSettings.router";
// import cashDrawerWhatsappSettingsRouter from "./cashDrawerWhatsappSettings.router";
// import partyRouter from "./party.router";
// import legacyMigrationRouter from "./legacyMigration.router";
// import testDataPurgeRouter from "./testDataPurge.router";
// import keycardRouter from "./keycard.router";
// import birthdayWishRouter from "./birthdayWish.router";
// import platformReleaseRouter from "./platformRelease.router";
// import appUpdateRouter from "./appUpdate.router";
// // import filesRouter from "./files.router";
// // import customerProfileRouter from "./customerProfile.router";
// // import customerProfileRouter from "./customerprofile.router";
// const v1Router = express.Router();

// v1Router.use("/ping", pingRouter);
// v1Router.use("/tenant-settings", tenantSettingsRouter);
// v1Router.use("/tenants", tenantRouter);
// v1Router.use("/locations", locationRouter);
// v1Router.use("/locations", locationReceiptSettingsRouter);
// v1Router.use("/auth", authRouter);
// v1Router.use("/users", userRouter);
// v1Router.use("/packages", packageRouter);
// v1Router.use("/customers", customerRouter);
// // NEW - must stay ABOVE the /cards router below so /cards/reports/live-taps is matched first.
// v1Router.use("/cards", liveTapsRouter);
// v1Router.use("/cards", cardRouter);
// v1Router.use("/legacy-migration", legacyMigrationRouter);
// v1Router.use("/data-purge", testDataPurgeRouter);
// v1Router.use("/keycards", keycardRouter);
// v1Router.use("/birthday-wishes", birthdayWishRouter);
// // NEW - Card Categories (Bronze/Silver/Gold/VIP, or a single
// // "Standard" category) with their own real stock, replacing
// // inventory_items.is_card_stock for card issuance.
// v1Router.use("/card-categories", cardCategoryRouter);
// v1Router.use("/devices", deviceRouter);
// v1Router.use("/expenses", expenseRouter);
// v1Router.use("/coupons", couponRouter);
// v1Router.use("/inventory", inventoryRouter);
// v1Router.use("/prizes", prizeRouter);
// v1Router.use("/redemptions", redemptionRouter);
// v1Router.use("/reader-gateway", readerGatewayRouter);
// v1Router.use("/reports", reportRouter);
// v1Router.use("/invoices", invoiceRouter);
// v1Router.use("/invoice-settings", invoiceSettingsRouter);
// v1Router.use("/gst-profiles", gstProfileRouter);
// v1Router.use("/customer-auth", customerAuthRouter);
// v1Router.use("/permissions", permissionsRouter);
// v1Router.use("/employees", employeeRouter);
// v1Router.use("/bookings", bookingRouter);
// v1Router.use("/parties", partyRouter);
// v1Router.use("/price-schedules", priceScheduleRouter);
// v1Router.use("/automation-rules", automationRuleRouter);
// v1Router.use("/offline", offlineSyncRouter);
// v1Router.use("/direct-sales", directSaleRouter);
// v1Router.use("/dashboard", dashboardRouter);
// v1Router.use("/payments", paymentRouter);
// v1Router.use("/announcements", announcementRouter);
// v1Router.use("/promo-slides", promoSlideRouter);
// v1Router.use("/uploads", uploadRouter);
// v1Router.use("/soft-play", softPlayRouter);
// v1Router.use("/reports", migrationReportRouter);
// v1Router.use("/reports", expenseReportRouter);

// v1Router.use("/updates", appUpdateRouter);
// v1Router.use("/platform/app-releases", platformReleaseRouter);
// v1Router.use("/platform", platformRouter);
// v1Router.use("/app-status", appStatusRouter);
// v1Router.use("/eod", eodRouter);
// v1Router.use("/eod-email-settings", eodEmailSettingsRouter);
// v1Router.use("/device-firmware", deviceFirmwareRouter);
// v1Router.use("/login-logs", loginLogRouter);
// v1Router.use("/customer-segments", customerSegmentRouter);
// v1Router.use("/cash-drawer", cashDrawerRouter);
// v1Router.use("/cash-drawer-email-settings", cashDrawerEmailSettingsRouter);
// v1Router.use("/audit-logs", auditLogRouter);
// v1Router.use(
//   "/cash-drawer-whatsapp-settings",
//   cashDrawerWhatsappSettingsRouter,
// );
// v1Router.use("/eod-whatsapp-settings", eodWhatsappSettingsRouter);
// v1Router.use("/expense-categories", expenseCategoryRouter);
// // v1Router.use("/files", filesRouter);
// // v1Router.use("/customer-profile", customerProfileRouter);

// export default v1Router;

import express from "express";
import pingRouter from "./ping.router";
import tenantRouter from "./tenant.router";
import locationRouter from "./location.router";
import authRouter from "./auth.router";
import sessionRouter from "./session.router";
import twoFactorRouter from "./twoFactor.router";
import counterRouter from "./counter.router";
import userRouter from "./user.router";
import customerRouter from "./customer.router";
import cardCategoryRouter from "./cardCategory.router";
import cardRouter from "./card.router";
// NEW - Live Tap Feed (all games, real time). Own router so card.router.ts is untouched.
import liveTapsRouter from "./liveTaps.router";
import deviceRouter from "./device.router";
import expenseRouter from "./expense.router";
import expenseCategoryRouter from "./expenseCategory.router";
import couponRouter from "./coupon.router";
import inventoryRouter from "./inventory.router";
import prizeRouter from "./prize.router";
import redemptionRouter from "./redemption.router";
import readerGatewayRouter from "./readerGateway.router";
import packageRouter from "./package.router";
import reportRouter from "./report.router";
import tenantSettingsRouter from "./tenantSettings.router";
import locationReceiptSettingsRouter from "./locationReceiptSettings.router";
import cardMoneyRouter from "./cardMoney.router";
import invoiceRouter from "./invoice.router";
import invoiceSettingsRouter from "./invoiceSettings.router";
import gstProfileRouter from "./tenantGstProfile.router";
import customerAuthRouter from "./customerAuth.router";
import permissionsRouter from "./permissions.router";
import employeeRouter from "./employee.router";
import bookingRouter from "./booking.router";
import priceScheduleRouter from "./priceSchedule.router";
import automationRuleRouter from "./automationRule.router";
import offlineSyncRouter from "./offlineSync.router";
import directSaleRouter from "./directSale.router";
import dashboardRouter from "./dashboard.router";
import paymentRouter from "./payment.router";
import announcementRouter from "./announcement.router";
import uploadRouter from "./upload.router";
import promoSlideRouter from "./promoSlide.router";
import softPlayRouter from "./softPlay.router";
import migrationReportRouter from "./migrationReport.router";
import expenseReportRouter from "./expenseReport.router";
import platformRouter from "./platform.router";
import appStatusRouter from "./appStatus.router";
import eodRouter from "./eod.router";
import eodEmailSettingsRouter from "./eodEmailSettings.router";
import periodicReportRouter from "./periodicReport.router";
import supportRouter from "./support.router";
import platformSupportRouter from "./platformSupport.router";
import notificationRouter from "./notification.router";
import deviceFirmwareRouter from "./deviceFirmware.router";
import loginLogRouter from "./loginLog.router";
import customerSegmentRouter from "./customerSegment.router";
import cashDrawerRouter from "./cashDrawer.router";
import cashDrawerEmailSettingsRouter from "./cashDrawerEmailSettings.router";
import auditLogRouter from "./auditLog.router";
import eodWhatsappSettingsRouter from "./eodWhatsappSettings.router";
import cashDrawerWhatsappSettingsRouter from "./cashDrawerWhatsappSettings.router";
import partyRouter from "./party.router";
import legacyMigrationRouter from "./legacyMigration.router";
import testDataPurgeRouter from "./testDataPurge.router";
import keycardRouter from "./keycard.router";
import birthdayWishRouter from "./birthdayWish.router";
import platformReleaseRouter from "./platformRelease.router";
import { requireDeploymentMode } from "../../middlewares/requireDeploymentMode.middleware";
import appUpdateRouter from "./appUpdate.router";
// import filesRouter from "./files.router";
// import customerProfileRouter from "./customerProfile.router";
// import customerProfileRouter from "./customerprofile.router";
const v1Router = express.Router();

v1Router.use("/ping", pingRouter);
v1Router.use("/tenant-settings", tenantSettingsRouter);
v1Router.use("/tenants", tenantRouter);
v1Router.use("/locations", locationRouter);
v1Router.use("/locations", locationReceiptSettingsRouter);
v1Router.use("/card-money", cardMoneyRouter);
v1Router.use("/auth", authRouter);
v1Router.use("/sessions", sessionRouter);
v1Router.use("/2fa", twoFactorRouter);
v1Router.use("/counters", counterRouter);
v1Router.use("/users", userRouter);
v1Router.use("/packages", packageRouter);
v1Router.use("/customers", customerRouter);
// NEW - must stay ABOVE the /cards router below so /cards/reports/live-taps is matched first.
v1Router.use("/cards", liveTapsRouter);
v1Router.use("/cards", cardRouter);
v1Router.use("/legacy-migration", legacyMigrationRouter);
v1Router.use("/data-purge", testDataPurgeRouter);
v1Router.use("/keycards", keycardRouter);
v1Router.use("/birthday-wishes", birthdayWishRouter);
// NEW - Card Categories (Bronze/Silver/Gold/VIP, or a single
// "Standard" category) with their own real stock, replacing
// inventory_items.is_card_stock for card issuance.
v1Router.use("/card-categories", cardCategoryRouter);
v1Router.use("/devices", deviceRouter);
v1Router.use("/expenses", expenseRouter);
v1Router.use("/coupons", couponRouter);
v1Router.use("/inventory", inventoryRouter);
v1Router.use("/prizes", prizeRouter);
v1Router.use("/redemptions", redemptionRouter);
v1Router.use("/reader-gateway", readerGatewayRouter);
v1Router.use("/reports", reportRouter);
v1Router.use("/invoices", invoiceRouter);
v1Router.use("/invoice-settings", invoiceSettingsRouter);
v1Router.use("/gst-profiles", gstProfileRouter);
v1Router.use("/customer-auth", customerAuthRouter);
v1Router.use("/permissions", permissionsRouter);
v1Router.use("/employees", employeeRouter);
v1Router.use("/bookings", bookingRouter);
v1Router.use("/parties", partyRouter);
v1Router.use("/price-schedules", priceScheduleRouter);
v1Router.use("/automation-rules", automationRuleRouter);
v1Router.use("/offline", offlineSyncRouter);
v1Router.use("/direct-sales", directSaleRouter);
v1Router.use("/dashboard", dashboardRouter);
v1Router.use("/payments", paymentRouter);
v1Router.use("/announcements", announcementRouter);
v1Router.use("/promo-slides", promoSlideRouter);
v1Router.use("/uploads", uploadRouter);
v1Router.use("/soft-play", softPlayRouter);
v1Router.use("/reports", migrationReportRouter);
v1Router.use("/reports", expenseReportRouter);

v1Router.use("/updates", appUpdateRouter);
// Phase 1B - the platform console exists only on the internal server. With
// DEPLOYMENT_MODE unset (today) this changes nothing; on a client server
// these answer 404.
v1Router.use(
  "/platform/app-releases",
  requireDeploymentMode("internal"),
  platformReleaseRouter,
);
v1Router.use("/platform", requireDeploymentMode("internal"), platformRouter);
v1Router.use("/app-status", appStatusRouter);
v1Router.use("/eod", eodRouter);
v1Router.use("/eod-email-settings", eodEmailSettingsRouter);
v1Router.use("/periodic-reports", periodicReportRouter);
v1Router.use("/support", supportRouter);
v1Router.use("/notifications", notificationRouter);
v1Router.use(
  "/platform-support",
  requireDeploymentMode("internal"),
  platformSupportRouter,
);
v1Router.use("/device-firmware", deviceFirmwareRouter);
v1Router.use("/login-logs", loginLogRouter);
v1Router.use("/customer-segments", customerSegmentRouter);
v1Router.use("/cash-drawer", cashDrawerRouter);
v1Router.use("/cash-drawer-email-settings", cashDrawerEmailSettingsRouter);
v1Router.use("/audit-logs", auditLogRouter);
v1Router.use(
  "/cash-drawer-whatsapp-settings",
  cashDrawerWhatsappSettingsRouter,
);
v1Router.use("/eod-whatsapp-settings", eodWhatsappSettingsRouter);
v1Router.use("/expense-categories", expenseCategoryRouter);
// v1Router.use("/files", filesRouter);
// v1Router.use("/customer-profile", customerProfileRouter);

export default v1Router;
