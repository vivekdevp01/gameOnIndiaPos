// // // // services/cashDrawerEmail.service.ts
// // // //
// // // // Genuinely independent of eodEmail.service.ts - its own recipients,
// // // // its own on/off switch, its own send time. Called by the scheduler's
// // // // per-minute tick (see cron/scheduler.ts), matching each internal-
// // // // tenant location's own cash_drawer_email_send_time against the
// // // // current minute, exactly the same pattern EOD email already uses.
// // // import { Op } from "sequelize";
// // // import Location from "../db/models/location";
// // // import Tenant from "../db/models/tenant";
// // // import emailService from "./email.service";
// // // import cashDrawerService from "./cashDrawer.service";

// // // function currentHHMM(): string {
// // //   const now = new Date();
// // //   const istString = now.toLocaleString("en-US", {
// // //     timeZone: "Asia/Kolkata",
// // //     hour12: false,
// // //     hour: "2-digit",
// // //     minute: "2-digit",
// // //   });
// // //   const [hRaw, m] = istString.split(":");
// // //   const h = hRaw === "24" ? "00" : hRaw;
// // //   return `${h}:${m}`;
// // // }

// // // function todayISODate(): string {
// // //   const now = new Date();
// // //   return now.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
// // // }

// // // function formatTimeLabel(hhmm: string): string {
// // //   const [hStr, mStr] = hhmm.split(":");
// // //   const h = Number(hStr);
// // //   const m = Number(mStr);
// // //   if (isNaN(h) || isNaN(m)) return hhmm;
// // //   const period = h >= 12 ? "PM" : "AM";
// // //   const h12 = h % 12 === 0 ? 12 : h % 12;
// // //   return `${h12}:${String(m).padStart(2, "0")} ${period}`;
// // // }

// // // class CashDrawerEmailService {
// // //   async runDueSends() {
// // //     const nowHHMM = currentHHMM();
// // //     const today = todayISODate();

// // //     const locations = await Location.findAll({
// // //       where: {
// // //         cashDrawerEmailEnabled: true,
// // //         cashDrawerEmailSendTime: nowHHMM,
// // //         [Op.or]: [
// // //           { cashDrawerEmailLastSentDate: null },
// // //           { cashDrawerEmailLastSentDate: { [Op.lt]: today } },
// // //         ],
// // //       },
// // //       include: [{ model: Tenant, where: { isInternal: true }, required: true }],
// // //     });

// // //     if (locations.length === 0) return { checked: 0, sent: 0 };

// // //     let sent = 0;
// // //     for (const loc of locations) {
// // //       try {
// // //         await this.sendForLocation(loc.tenantId, loc.id);
// // //         sent++;
// // //       } catch (err) {
// // //         console.error(
// // //           `[Cash Drawer Email] Failed for location ${loc.id} (${loc.name}):`,
// // //           err,
// // //         );
// // //       }
// // //     }
// // //     return { checked: locations.length, sent };
// // //   }

// // //   async sendForLocation(tenantId: string, locationId: string) {
// // //     const location = await Location.findOne({
// // //       where: { id: locationId, tenantId },
// // //     });
// // //     if (!location || !location.cashDrawerEmailEnabled) return;

// // //     const recipients = (location.cashDrawerEmailRecipients ?? []).filter(
// // //       (e): e is string => !!e && e.trim().length > 0,
// // //     );
// // //     if (recipients.length === 0) return;

// // //     const tenant = await Tenant.findByPk(tenantId);
// // //     const isoDate = todayISODate();
// // //     const shortDateLabel = new Date(isoDate).toLocaleDateString("en-GB", {
// // //       day: "2-digit",
// // //       month: "2-digit",
// // //       year: "2-digit",
// // //     });
// // //     const sendTimeLabel = formatTimeLabel(location.cashDrawerEmailSendTime);

// // //     const summary = await cashDrawerService.getDailySummary(
// // //       tenantId,
// // //       locationId,
// // //       isoDate,
// // //     );

// // //     const hasVariance =
// // //       (summary.varianceMain != null &&
// // //         Math.abs(summary.varianceMain) >= 0.01) ||
// // //       (summary.variancePetty != null &&
// // //         Math.abs(summary.variancePetty) >= 0.01);

// // //     await emailService.sendCashDrawerReportEmail(recipients, {
// // //       tenantName: tenant?.name || "GameOn India",
// // //       tenantLogoUrl: tenant?.logoUrl || null,
// // //       primaryColor: tenant?.primaryColor,
// // //       dateLabel: isoDate,
// // //       branchLabel: location.name,
// // //       subjectDateLabel: shortDateLabel,
// // //       sendTimeLabel,
// // //       openingMain: summary.openingMain,
// // //       closingMain: summary.closingMain,
// // //       openingPetty: summary.openingPetty,
// // //       closingPetty: summary.closingPetty,
// // //       cashSalesTotal: summary.cashSalesTotal,
// // //       expensesFromMain: summary.expensesFromMain,
// // //       expensesFromPetty: summary.expensesFromPetty,
// // //       transferredToPetty: summary.transferredToPetty,
// // //       isClosed: summary.isClosed,
// // //       varianceMain: summary.varianceMain,
// // //       variancePetty: summary.variancePetty,
// // //       hasVariance,
// // //       supportEmail: tenant?.supportEmail,
// // //       website: "https://www.gameonplay.in",
// // //     });

// // //     await location.update({
// // //       cashDrawerEmailLastSentDate: isoDate,
// // //     } as any);
// // //   }
// // // }

// // // export default new CashDrawerEmailService();

// // // services/cashDrawerEmail.service.ts
// // import { Op } from "sequelize";
// // import Location from "../db/models/location";
// // import Tenant from "../db/models/tenant";
// // import emailService from "./email.service";
// // import whatsappService from "./whatsapp.service";
// // import cashDrawerService from "./cashDrawer.service";

// // function currentHHMM(): string {
// //   const now = new Date();
// //   const istString = now.toLocaleString("en-US", {
// //     timeZone: "Asia/Kolkata",
// //     hour12: false,
// //     hour: "2-digit",
// //     minute: "2-digit",
// //   });
// //   const [hRaw, m] = istString.split(":");
// //   const h = hRaw === "24" ? "00" : hRaw;
// //   return `${h}:${m}`;
// // }

// // function todayISODate(): string {
// //   const now = new Date();
// //   return now.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
// // }

// // function formatTimeLabel(hhmm: string): string {
// //   const [hStr, mStr] = hhmm.split(":");
// //   const h = Number(hStr);
// //   const m = Number(mStr);
// //   if (isNaN(h) || isNaN(m)) return hhmm;
// //   const period = h >= 12 ? "PM" : "AM";
// //   const h12 = h % 12 === 0 ? 12 : h % 12;
// //   return `${h12}:${String(m).padStart(2, "0")} ${period}`;
// // }

// // function fmtAmount(n: number | null): string {
// //   return n == null
// //     ? "—"
// //     : n.toLocaleString("en-IN", { minimumFractionDigits: 2 });
// // }

// // class CashDrawerEmailService {
// //   async runDueSends() {
// //     const nowHHMM = currentHHMM();
// //     const today = todayISODate();

// //     const locations = await Location.findAll({
// //       where: {
// //         cashDrawerEmailSendTime: nowHHMM,
// //         [Op.and]: [
// //           {
// //             [Op.or]: [
// //               { cashDrawerEmailLastSentDate: null },
// //               { cashDrawerEmailLastSentDate: { [Op.lt]: today } },
// //             ],
// //           },
// //           {
// //             [Op.or]: [
// //               { cashDrawerEmailEnabled: true },
// //               { cashDrawerWhatsappEnabled: true },
// //             ],
// //           },
// //         ],
// //       },
// //       include: [{ model: Tenant, where: { isInternal: true }, required: true }],
// //     });

// //     if (locations.length === 0) return { checked: 0, sent: 0 };

// //     let sent = 0;
// //     for (const loc of locations) {
// //       try {
// //         await this.sendForLocation(loc.tenantId, loc.id);
// //         sent++;
// //       } catch (err) {
// //         console.error(
// //           `[Cash Drawer Email] Failed for location ${loc.id} (${loc.name}):`,
// //           err,
// //         );
// //       }
// //     }
// //     return { checked: locations.length, sent };
// //   }

// //   async sendForLocation(tenantId: string, locationId: string) {
// //     const location = await Location.findOne({
// //       where: { id: locationId, tenantId },
// //     });
// //     if (!location) return;

// //     const emailRecipients = location.cashDrawerEmailEnabled
// //       ? (location.cashDrawerEmailRecipients ?? []).filter(
// //           (e): e is string => !!e && e.trim().length > 0,
// //         )
// //       : [];
// //     const whatsappNumbers = location.cashDrawerWhatsappEnabled
// //       ? (location.cashDrawerWhatsappNumbers ?? []).filter(
// //           (n): n is string => !!n && n.trim().length > 0,
// //         )
// //       : [];

// //     if (emailRecipients.length === 0 && whatsappNumbers.length === 0) return;

// //     const tenant = await Tenant.findByPk(tenantId);
// //     const isoDate = todayISODate();
// //     const shortDateLabel = new Date(isoDate).toLocaleDateString("en-GB", {
// //       day: "2-digit",
// //       month: "2-digit",
// //       year: "2-digit",
// //     });
// //     const whatsappDateLabel = new Date(isoDate).toLocaleDateString("en-GB", {
// //       day: "numeric",
// //       month: "long",
// //       year: "numeric",
// //     });
// //     const sendTimeLabel = formatTimeLabel(location.cashDrawerEmailSendTime);

// //     const summary = await cashDrawerService.getDailySummary(
// //       tenantId,
// //       locationId,
// //       isoDate,
// //     );

// //     const hasVariance =
// //       (summary.varianceMain != null &&
// //         Math.abs(summary.varianceMain) >= 0.01) ||
// //       (summary.variancePetty != null &&
// //         Math.abs(summary.variancePetty) >= 0.01);

// //     if (emailRecipients.length > 0) {
// //       await emailService.sendCashDrawerReportEmail(emailRecipients, {
// //         tenantName: tenant?.name || "GameOn India",
// //         tenantLogoUrl: tenant?.logoUrl || null,
// //         primaryColor: tenant?.primaryColor,
// //         dateLabel: isoDate,
// //         branchLabel: location.name,
// //         subjectDateLabel: shortDateLabel,
// //         sendTimeLabel,
// //         openingMain: summary.openingMain,
// //         closingMain: summary.closingMain,
// //         openingPetty: summary.openingPetty,
// //         closingPetty: summary.closingPetty,
// //         cashSalesTotal: summary.cashSalesTotal,
// //         expensesFromMain: summary.expensesFromMain,
// //         expensesFromPetty: summary.expensesFromPetty,
// //         transferredToPetty: summary.transferredToPetty,
// //         isClosed: summary.isClosed,
// //         varianceMain: summary.varianceMain,
// //         variancePetty: summary.variancePetty,
// //         hasVariance,
// //         supportEmail: tenant?.supportEmail,
// //         website: "https://www.gameonplay.in",
// //       });
// //     }

// //     if (whatsappNumbers.length > 0) {
// //       const statusLabel = summary.isClosed
// //         ? "Day closed and reconciled"
// //         : "Not yet closed for reconciliation";

// //       for (const number of whatsappNumbers) {
// //         try {
// //           await whatsappService.sendCashDrawerReport(number, {
// //             branchLabel: location.name,
// //             dateLabel: whatsappDateLabel,
// //             openingMain: fmtAmount(summary.openingMain),
// //             closingMain: fmtAmount(summary.closingMain),
// //             openingPetty: fmtAmount(summary.openingPetty),
// //             closingPetty: fmtAmount(summary.closingPetty),
// //             statusLabel,
// //           });
// //         } catch (err) {
// //           console.error(
// //             `[Cash Drawer WhatsApp] Failed for ${number} at location ${location.id}:`,
// //             err,
// //           );
// //         }
// //       }
// //     }

// //     await location.update({ cashDrawerEmailLastSentDate: isoDate } as any);
// //   }

// //   // "Send Test Now" for WhatsApp - same reasoning as
// //   // eodEmail.service.ts's version.
// //   async sendWhatsappTest(tenantId: string, locationId: string) {
// //     const location = await Location.findOne({
// //       where: { id: locationId, tenantId },
// //     });
// //     if (!location) {
// //       throw new Error("Location not found");
// //     }

// //     const whatsappNumbers = (location.cashDrawerWhatsappNumbers ?? []).filter(
// //       (n): n is string => !!n && n.trim().length > 0,
// //     );
// //     if (whatsappNumbers.length === 0) {
// //       throw new Error(
// //         "Add and save at least one WhatsApp number before testing",
// //       );
// //     }

// //     const isoDate = todayISODate();
// //     const whatsappDateLabel = new Date(isoDate).toLocaleDateString("en-GB", {
// //       day: "numeric",
// //       month: "long",
// //       year: "numeric",
// //     });

// //     const summary = await cashDrawerService.getDailySummary(
// //       tenantId,
// //       locationId,
// //       isoDate,
// //     );
// //     const statusLabel = summary.isClosed
// //       ? "Day closed and reconciled"
// //       : "Not yet closed for reconciliation";

// //     for (const number of whatsappNumbers) {
// //       await whatsappService.sendCashDrawerReport(number, {
// //         branchLabel: location.name,
// //         dateLabel: whatsappDateLabel,
// //         openingMain: fmtAmount(summary.openingMain),
// //         closingMain: fmtAmount(summary.closingMain),
// //         openingPetty: fmtAmount(summary.openingPetty),
// //         closingPetty: fmtAmount(summary.closingPetty),
// //         statusLabel,
// //       });
// //     }

// //     return { sentTo: whatsappNumbers.length };
// //   }
// // }

// // export default new CashDrawerEmailService();

// // services/cashDrawerEmail.service.ts
// import { Op } from "sequelize";
// import Location from "../db/models/location";
// import Tenant from "../db/models/tenant";
// import emailService from "./email.service";
// import whatsappService from "./whatsapp.service";
// import cashDrawerService from "./cashDrawer.service";
// import { buildCashDrawerPdfBuffer } from "../utils/cashDrawerPdfServer";

// function currentHHMM(): string {
//   const now = new Date();
//   const istString = now.toLocaleString("en-US", {
//     timeZone: "Asia/Kolkata",
//     hour12: false,
//     hour: "2-digit",
//     minute: "2-digit",
//   });
//   const [hRaw, m] = istString.split(":");
//   const h = hRaw === "24" ? "00" : hRaw;
//   return `${h}:${m}`;
// }

// function todayISODate(): string {
//   const now = new Date();
//   return now.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
// }

// function formatTimeLabel(hhmm: string): string {
//   const [hStr, mStr] = hhmm.split(":");
//   const h = Number(hStr);
//   const m = Number(mStr);
//   if (isNaN(h) || isNaN(m)) return hhmm;
//   const period = h >= 12 ? "PM" : "AM";
//   const h12 = h % 12 === 0 ? 12 : h % 12;
//   return `${h12}:${String(m).padStart(2, "0")} ${period}`;
// }

// function fmtAmount(n: number | null): string {
//   return n == null
//     ? "—"
//     : n.toLocaleString("en-IN", { minimumFractionDigits: 2 });
// }

// class CashDrawerEmailService {
//   async runDueSends() {
//     const nowHHMM = currentHHMM();
//     const today = todayISODate();

//     const locations = await Location.findAll({
//       where: {
//         cashDrawerEmailSendTime: nowHHMM,
//         [Op.and]: [
//           {
//             [Op.or]: [
//               { cashDrawerEmailLastSentDate: null },
//               { cashDrawerEmailLastSentDate: { [Op.lt]: today } },
//             ],
//           },
//           {
//             [Op.or]: [
//               { cashDrawerEmailEnabled: true },
//               { cashDrawerWhatsappEnabled: true },
//             ],
//           },
//         ],
//       },
//       include: [{ model: Tenant, where: { isInternal: true }, required: true }],
//     });

//     if (locations.length === 0) return { checked: 0, sent: 0 };

//     let sent = 0;
//     for (const loc of locations) {
//       try {
//         await this.sendForLocation(loc.tenantId, loc.id);
//         sent++;
//       } catch (err) {
//         console.error(
//           `[Cash Drawer Email] Failed for location ${loc.id} (${loc.name}):`,
//           err,
//         );
//       }
//     }
//     return { checked: locations.length, sent };
//   }

//   async sendForLocation(tenantId: string, locationId: string) {
//     const location = await Location.findOne({
//       where: { id: locationId, tenantId },
//     });
//     if (!location) return;

//     const emailRecipients = location.cashDrawerEmailEnabled
//       ? (location.cashDrawerEmailRecipients ?? []).filter(
//           (e): e is string => !!e && e.trim().length > 0,
//         )
//       : [];
//     const whatsappNumbers = location.cashDrawerWhatsappEnabled
//       ? (location.cashDrawerWhatsappNumbers ?? []).filter(
//           (n): n is string => !!n && n.trim().length > 0,
//         )
//       : [];

//     if (emailRecipients.length === 0 && whatsappNumbers.length === 0) return;

//     const tenant = await Tenant.findByPk(tenantId);
//     const isoDate = todayISODate();
//     const shortDateLabel = new Date(isoDate).toLocaleDateString("en-GB", {
//       day: "2-digit",
//       month: "2-digit",
//       year: "2-digit",
//     });
//     const whatsappDateLabel = new Date(isoDate).toLocaleDateString("en-GB", {
//       day: "numeric",
//       month: "long",
//       year: "numeric",
//     });
//     const sendTimeLabel = formatTimeLabel(location.cashDrawerEmailSendTime);

//     const summary = await cashDrawerService.getDailySummary(
//       tenantId,
//       locationId,
//       isoDate,
//     );

//     const hasVariance =
//       (summary.varianceMain != null &&
//         Math.abs(summary.varianceMain) >= 0.01) ||
//       (summary.variancePetty != null &&
//         Math.abs(summary.variancePetty) >= 0.01);

//     if (emailRecipients.length > 0) {
//       // NEW - genuinely builds the itemized PDF, same
//       // computeOnce-reuse pattern eodEmail.service.ts already follows
//       // for buildEODPdfBuffer.
//       const pdfBuffer = await buildCashDrawerPdfBuffer({
//         tenantName: tenant?.name || "GameOn India",
//         tenantLogoUrl: tenant?.logoUrl || null,
//         tenantColor: tenant?.primaryColor || "#3E63FF",
//         dateLabel: isoDate,
//         branchLabel: location.name,
//         openingMain: summary.openingMain,
//         closingMain: summary.closingMain,
//         openingPetty: summary.openingPetty,
//         closingPetty: summary.closingPetty,
//         cashSalesTotal: summary.cashSalesTotal,
//         expensesFromMain: summary.expensesFromMain,
//         expensesFromPetty: summary.expensesFromPetty,
//         transferredToPetty: summary.transferredToPetty,
//         expenseEntries: summary.expenseEntries,
//         isClosed: summary.isClosed,
//         varianceMain: summary.varianceMain,
//         variancePetty: summary.variancePetty,
//       });

//       await emailService.sendCashDrawerReportEmail(emailRecipients, {
//         tenantName: tenant?.name || "GameOn India",
//         tenantLogoUrl: tenant?.logoUrl || null,
//         primaryColor: tenant?.primaryColor,
//         dateLabel: isoDate,
//         branchLabel: location.name,
//         subjectDateLabel: shortDateLabel,
//         sendTimeLabel,
//         openingMain: summary.openingMain,
//         closingMain: summary.closingMain,
//         openingPetty: summary.openingPetty,
//         closingPetty: summary.closingPetty,
//         cashSalesTotal: summary.cashSalesTotal,
//         expensesFromMain: summary.expensesFromMain,
//         expensesFromPetty: summary.expensesFromPetty,
//         transferredToPetty: summary.transferredToPetty,
//         isClosed: summary.isClosed,
//         varianceMain: summary.varianceMain,
//         variancePetty: summary.variancePetty,
//         hasVariance,
//         // NEW
//         expenseEntries: summary.expenseEntries,
//         supportEmail: tenant?.supportEmail,
//         website: "https://www.gameonplay.in",
//         pdfBuffer,
//         pdfFileName: `cash-drawer-report-${location.name.replace(/\s+/g, "-")}-${isoDate}.pdf`,
//       });
//     }

//     if (whatsappNumbers.length > 0) {
//       const statusLabel = summary.isClosed
//         ? "Day closed and reconciled"
//         : "Not yet closed for reconciliation";

//       for (const number of whatsappNumbers) {
//         try {
//           await whatsappService.sendCashDrawerReport(number, {
//             branchLabel: location.name,
//             dateLabel: whatsappDateLabel,
//             openingMain: fmtAmount(summary.openingMain),
//             closingMain: fmtAmount(summary.closingMain),
//             openingPetty: fmtAmount(summary.openingPetty),
//             closingPetty: fmtAmount(summary.closingPetty),
//             statusLabel,
//           });
//         } catch (err) {
//           console.error(
//             `[Cash Drawer WhatsApp] Failed for ${number} at location ${location.id}:`,
//             err,
//           );
//         }
//       }
//     }

//     await location.update({ cashDrawerEmailLastSentDate: isoDate } as any);
//   }

//   async sendWhatsappTest(tenantId: string, locationId: string) {
//     const location = await Location.findOne({
//       where: { id: locationId, tenantId },
//     });
//     if (!location) {
//       throw new Error("Location not found");
//     }

//     const whatsappNumbers = (location.cashDrawerWhatsappNumbers ?? []).filter(
//       (n): n is string => !!n && n.trim().length > 0,
//     );
//     if (whatsappNumbers.length === 0) {
//       throw new Error(
//         "Add and save at least one WhatsApp number before testing",
//       );
//     }

//     const isoDate = todayISODate();
//     const whatsappDateLabel = new Date(isoDate).toLocaleDateString("en-GB", {
//       day: "numeric",
//       month: "long",
//       year: "numeric",
//     });

//     const summary = await cashDrawerService.getDailySummary(
//       tenantId,
//       locationId,
//       isoDate,
//     );
//     const statusLabel = summary.isClosed
//       ? "Day closed and reconciled"
//       : "Not yet closed for reconciliation";

//     for (const number of whatsappNumbers) {
//       await whatsappService.sendCashDrawerReport(number, {
//         branchLabel: location.name,
//         dateLabel: whatsappDateLabel,
//         openingMain: fmtAmount(summary.openingMain),
//         closingMain: fmtAmount(summary.closingMain),
//         openingPetty: fmtAmount(summary.openingPetty),
//         closingPetty: fmtAmount(summary.closingPetty),
//         statusLabel,
//       });
//     }

//     return { sentTo: whatsappNumbers.length };
//   }
// }

// export default new CashDrawerEmailService();

// // // services/cashDrawerEmail.service.ts
// // //
// // // Genuinely independent of eodEmail.service.ts - its own recipients,
// // // its own on/off switch, its own send time. Called by the scheduler's
// // // per-minute tick (see cron/scheduler.ts), matching each internal-
// // // tenant location's own cash_drawer_email_send_time against the
// // // current minute, exactly the same pattern EOD email already uses.
// // import { Op } from "sequelize";
// // import Location from "../db/models/location";
// // import Tenant from "../db/models/tenant";
// // import emailService from "./email.service";
// // import cashDrawerService from "./cashDrawer.service";

// // function currentHHMM(): string {
// //   const now = new Date();
// //   const istString = now.toLocaleString("en-US", {
// //     timeZone: "Asia/Kolkata",
// //     hour12: false,
// //     hour: "2-digit",
// //     minute: "2-digit",
// //   });
// //   const [hRaw, m] = istString.split(":");
// //   const h = hRaw === "24" ? "00" : hRaw;
// //   return `${h}:${m}`;
// // }

// // function todayISODate(): string {
// //   const now = new Date();
// //   return now.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
// // }

// // function formatTimeLabel(hhmm: string): string {
// //   const [hStr, mStr] = hhmm.split(":");
// //   const h = Number(hStr);
// //   const m = Number(mStr);
// //   if (isNaN(h) || isNaN(m)) return hhmm;
// //   const period = h >= 12 ? "PM" : "AM";
// //   const h12 = h % 12 === 0 ? 12 : h % 12;
// //   return `${h12}:${String(m).padStart(2, "0")} ${period}`;
// // }

// // class CashDrawerEmailService {
// //   async runDueSends() {
// //     const nowHHMM = currentHHMM();
// //     const today = todayISODate();

// //     const locations = await Location.findAll({
// //       where: {
// //         cashDrawerEmailEnabled: true,
// //         cashDrawerEmailSendTime: nowHHMM,
// //         [Op.or]: [
// //           { cashDrawerEmailLastSentDate: null },
// //           { cashDrawerEmailLastSentDate: { [Op.lt]: today } },
// //         ],
// //       },
// //       include: [{ model: Tenant, where: { isInternal: true }, required: true }],
// //     });

// //     if (locations.length === 0) return { checked: 0, sent: 0 };

// //     let sent = 0;
// //     for (const loc of locations) {
// //       try {
// //         await this.sendForLocation(loc.tenantId, loc.id);
// //         sent++;
// //       } catch (err) {
// //         console.error(
// //           `[Cash Drawer Email] Failed for location ${loc.id} (${loc.name}):`,
// //           err,
// //         );
// //       }
// //     }
// //     return { checked: locations.length, sent };
// //   }

// //   async sendForLocation(tenantId: string, locationId: string) {
// //     const location = await Location.findOne({
// //       where: { id: locationId, tenantId },
// //     });
// //     if (!location || !location.cashDrawerEmailEnabled) return;

// //     const recipients = (location.cashDrawerEmailRecipients ?? []).filter(
// //       (e): e is string => !!e && e.trim().length > 0,
// //     );
// //     if (recipients.length === 0) return;

// //     const tenant = await Tenant.findByPk(tenantId);
// //     const isoDate = todayISODate();
// //     const shortDateLabel = new Date(isoDate).toLocaleDateString("en-GB", {
// //       day: "2-digit",
// //       month: "2-digit",
// //       year: "2-digit",
// //     });
// //     const sendTimeLabel = formatTimeLabel(location.cashDrawerEmailSendTime);

// //     const summary = await cashDrawerService.getDailySummary(
// //       tenantId,
// //       locationId,
// //       isoDate,
// //     );

// //     const hasVariance =
// //       (summary.varianceMain != null &&
// //         Math.abs(summary.varianceMain) >= 0.01) ||
// //       (summary.variancePetty != null &&
// //         Math.abs(summary.variancePetty) >= 0.01);

// //     await emailService.sendCashDrawerReportEmail(recipients, {
// //       tenantName: tenant?.name || "GameOn India",
// //       tenantLogoUrl: tenant?.logoUrl || null,
// //       primaryColor: tenant?.primaryColor,
// //       dateLabel: isoDate,
// //       branchLabel: location.name,
// //       subjectDateLabel: shortDateLabel,
// //       sendTimeLabel,
// //       openingMain: summary.openingMain,
// //       closingMain: summary.closingMain,
// //       openingPetty: summary.openingPetty,
// //       closingPetty: summary.closingPetty,
// //       cashSalesTotal: summary.cashSalesTotal,
// //       expensesFromMain: summary.expensesFromMain,
// //       expensesFromPetty: summary.expensesFromPetty,
// //       transferredToPetty: summary.transferredToPetty,
// //       isClosed: summary.isClosed,
// //       varianceMain: summary.varianceMain,
// //       variancePetty: summary.variancePetty,
// //       hasVariance,
// //       supportEmail: tenant?.supportEmail,
// //       website: "https://www.gameonplay.in",
// //     });

// //     await location.update({
// //       cashDrawerEmailLastSentDate: isoDate,
// //     } as any);
// //   }
// // }

// // export default new CashDrawerEmailService();

// // services/cashDrawerEmail.service.ts
// import { Op } from "sequelize";
// import Location from "../db/models/location";
// import Tenant from "../db/models/tenant";
// import emailService from "./email.service";
// import whatsappService from "./whatsapp.service";
// import cashDrawerService from "./cashDrawer.service";

// function currentHHMM(): string {
//   const now = new Date();
//   const istString = now.toLocaleString("en-US", {
//     timeZone: "Asia/Kolkata",
//     hour12: false,
//     hour: "2-digit",
//     minute: "2-digit",
//   });
//   const [hRaw, m] = istString.split(":");
//   const h = hRaw === "24" ? "00" : hRaw;
//   return `${h}:${m}`;
// }

// function todayISODate(): string {
//   const now = new Date();
//   return now.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
// }

// function formatTimeLabel(hhmm: string): string {
//   const [hStr, mStr] = hhmm.split(":");
//   const h = Number(hStr);
//   const m = Number(mStr);
//   if (isNaN(h) || isNaN(m)) return hhmm;
//   const period = h >= 12 ? "PM" : "AM";
//   const h12 = h % 12 === 0 ? 12 : h % 12;
//   return `${h12}:${String(m).padStart(2, "0")} ${period}`;
// }

// function fmtAmount(n: number | null): string {
//   return n == null
//     ? "—"
//     : n.toLocaleString("en-IN", { minimumFractionDigits: 2 });
// }

// class CashDrawerEmailService {
//   async runDueSends() {
//     const nowHHMM = currentHHMM();
//     const today = todayISODate();

//     const locations = await Location.findAll({
//       where: {
//         cashDrawerEmailSendTime: nowHHMM,
//         [Op.and]: [
//           {
//             [Op.or]: [
//               { cashDrawerEmailLastSentDate: null },
//               { cashDrawerEmailLastSentDate: { [Op.lt]: today } },
//             ],
//           },
//           {
//             [Op.or]: [
//               { cashDrawerEmailEnabled: true },
//               { cashDrawerWhatsappEnabled: true },
//             ],
//           },
//         ],
//       },
//       include: [{ model: Tenant, where: { isInternal: true }, required: true }],
//     });

//     if (locations.length === 0) return { checked: 0, sent: 0 };

//     let sent = 0;
//     for (const loc of locations) {
//       try {
//         await this.sendForLocation(loc.tenantId, loc.id);
//         sent++;
//       } catch (err) {
//         console.error(
//           `[Cash Drawer Email] Failed for location ${loc.id} (${loc.name}):`,
//           err,
//         );
//       }
//     }
//     return { checked: locations.length, sent };
//   }

//   async sendForLocation(tenantId: string, locationId: string) {
//     const location = await Location.findOne({
//       where: { id: locationId, tenantId },
//     });
//     if (!location) return;

//     const emailRecipients = location.cashDrawerEmailEnabled
//       ? (location.cashDrawerEmailRecipients ?? []).filter(
//           (e): e is string => !!e && e.trim().length > 0,
//         )
//       : [];
//     const whatsappNumbers = location.cashDrawerWhatsappEnabled
//       ? (location.cashDrawerWhatsappNumbers ?? []).filter(
//           (n): n is string => !!n && n.trim().length > 0,
//         )
//       : [];

//     if (emailRecipients.length === 0 && whatsappNumbers.length === 0) return;

//     const tenant = await Tenant.findByPk(tenantId);
//     const isoDate = todayISODate();
//     const shortDateLabel = new Date(isoDate).toLocaleDateString("en-GB", {
//       day: "2-digit",
//       month: "2-digit",
//       year: "2-digit",
//     });
//     const whatsappDateLabel = new Date(isoDate).toLocaleDateString("en-GB", {
//       day: "numeric",
//       month: "long",
//       year: "numeric",
//     });
//     const sendTimeLabel = formatTimeLabel(location.cashDrawerEmailSendTime);

//     const summary = await cashDrawerService.getDailySummary(
//       tenantId,
//       locationId,
//       isoDate,
//     );

//     const hasVariance =
//       (summary.varianceMain != null &&
//         Math.abs(summary.varianceMain) >= 0.01) ||
//       (summary.variancePetty != null &&
//         Math.abs(summary.variancePetty) >= 0.01);

//     if (emailRecipients.length > 0) {
//       await emailService.sendCashDrawerReportEmail(emailRecipients, {
//         tenantName: tenant?.name || "GameOn India",
//         tenantLogoUrl: tenant?.logoUrl || null,
//         primaryColor: tenant?.primaryColor,
//         dateLabel: isoDate,
//         branchLabel: location.name,
//         subjectDateLabel: shortDateLabel,
//         sendTimeLabel,
//         openingMain: summary.openingMain,
//         closingMain: summary.closingMain,
//         openingPetty: summary.openingPetty,
//         closingPetty: summary.closingPetty,
//         cashSalesTotal: summary.cashSalesTotal,
//         expensesFromMain: summary.expensesFromMain,
//         expensesFromPetty: summary.expensesFromPetty,
//         transferredToPetty: summary.transferredToPetty,
//         isClosed: summary.isClosed,
//         varianceMain: summary.varianceMain,
//         variancePetty: summary.variancePetty,
//         hasVariance,
//         supportEmail: tenant?.supportEmail,
//         website: "https://www.gameonplay.in",
//       });
//     }

//     if (whatsappNumbers.length > 0) {
//       const statusLabel = summary.isClosed
//         ? "Day closed and reconciled"
//         : "Not yet closed for reconciliation";

//       for (const number of whatsappNumbers) {
//         try {
//           await whatsappService.sendCashDrawerReport(number, {
//             branchLabel: location.name,
//             dateLabel: whatsappDateLabel,
//             openingMain: fmtAmount(summary.openingMain),
//             closingMain: fmtAmount(summary.closingMain),
//             openingPetty: fmtAmount(summary.openingPetty),
//             closingPetty: fmtAmount(summary.closingPetty),
//             statusLabel,
//           });
//         } catch (err) {
//           console.error(
//             `[Cash Drawer WhatsApp] Failed for ${number} at location ${location.id}:`,
//             err,
//           );
//         }
//       }
//     }

//     await location.update({ cashDrawerEmailLastSentDate: isoDate } as any);
//   }

//   // "Send Test Now" for WhatsApp - same reasoning as
//   // eodEmail.service.ts's version.
//   async sendWhatsappTest(tenantId: string, locationId: string) {
//     const location = await Location.findOne({
//       where: { id: locationId, tenantId },
//     });
//     if (!location) {
//       throw new Error("Location not found");
//     }

//     const whatsappNumbers = (location.cashDrawerWhatsappNumbers ?? []).filter(
//       (n): n is string => !!n && n.trim().length > 0,
//     );
//     if (whatsappNumbers.length === 0) {
//       throw new Error(
//         "Add and save at least one WhatsApp number before testing",
//       );
//     }

//     const isoDate = todayISODate();
//     const whatsappDateLabel = new Date(isoDate).toLocaleDateString("en-GB", {
//       day: "numeric",
//       month: "long",
//       year: "numeric",
//     });

//     const summary = await cashDrawerService.getDailySummary(
//       tenantId,
//       locationId,
//       isoDate,
//     );
//     const statusLabel = summary.isClosed
//       ? "Day closed and reconciled"
//       : "Not yet closed for reconciliation";

//     for (const number of whatsappNumbers) {
//       await whatsappService.sendCashDrawerReport(number, {
//         branchLabel: location.name,
//         dateLabel: whatsappDateLabel,
//         openingMain: fmtAmount(summary.openingMain),
//         closingMain: fmtAmount(summary.closingMain),
//         openingPetty: fmtAmount(summary.openingPetty),
//         closingPetty: fmtAmount(summary.closingPetty),
//         statusLabel,
//       });
//     }

//     return { sentTo: whatsappNumbers.length };
//   }
// }

// export default new CashDrawerEmailService();

// services/cashDrawerEmail.service.ts
import { Op } from "sequelize";
import Location from "../db/models/location";
import Tenant from "../db/models/tenant";
import emailService from "./email.service";
import whatsappService from "./whatsapp.service";
import cashDrawerService from "./cashDrawer.service";
import { buildCashDrawerPdfBuffer } from "../utils/cashDrawerPdfServer";

function currentHHMM(): string {
  const now = new Date();
  const istString = now.toLocaleString("en-US", {
    timeZone: "Asia/Kolkata",
    hour12: false,
    hour: "2-digit",
    minute: "2-digit",
  });
  const [hRaw, m] = istString.split(":");
  const h = hRaw === "24" ? "00" : hRaw;
  return `${h}:${m}`;
}

function todayISODate(): string {
  const now = new Date();
  return now.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
}

function formatTimeLabel(hhmm: string): string {
  const [hStr, mStr] = hhmm.split(":");
  const h = Number(hStr);
  const m = Number(mStr);
  if (isNaN(h) || isNaN(m)) return hhmm;
  const period = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, "0")} ${period}`;
}

function fmtAmount(n: number | null): string {
  return n == null
    ? "—"
    : n.toLocaleString("en-IN", { minimumFractionDigits: 2 });
}

class CashDrawerEmailService {
  async runDueSends() {
    const nowHHMM = currentHHMM();
    const today = todayISODate();

    const locations = await Location.findAll({
      where: {
        cashDrawerEmailSendTime: nowHHMM,
        [Op.and]: [
          {
            [Op.or]: [
              { cashDrawerEmailLastSentDate: null },
              { cashDrawerEmailLastSentDate: { [Op.lt]: today } },
            ],
          },
          {
            [Op.or]: [
              { cashDrawerEmailEnabled: true },
              { cashDrawerWhatsappEnabled: true },
            ],
          },
        ],
      },
      include: [{ model: Tenant, where: { isInternal: true }, required: true }],
    });

    if (locations.length === 0) return { checked: 0, sent: 0 };

    let sent = 0;
    for (const loc of locations) {
      try {
        await this.sendForLocation(loc.tenantId, loc.id);
        sent++;
      } catch (err) {
        console.error(
          `[Cash Drawer Email] Failed for location ${loc.id} (${loc.name}):`,
          err,
        );
      }
    }
    return { checked: locations.length, sent };
  }

  async sendForLocation(tenantId: string, locationId: string) {
    const location = await Location.findOne({
      where: { id: locationId, tenantId },
    });
    if (!location) return;

    const emailRecipients = location.cashDrawerEmailEnabled
      ? (location.cashDrawerEmailRecipients ?? []).filter(
          (e): e is string => !!e && e.trim().length > 0,
        )
      : [];
    const whatsappNumbers = location.cashDrawerWhatsappEnabled
      ? (location.cashDrawerWhatsappNumbers ?? []).filter(
          (n): n is string => !!n && n.trim().length > 0,
        )
      : [];

    if (emailRecipients.length === 0 && whatsappNumbers.length === 0) return;

    const tenant = await Tenant.findByPk(tenantId);
    const isoDate = todayISODate();
    const shortDateLabel = new Date(isoDate).toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "2-digit",
      year: "2-digit",
    });
    const whatsappDateLabel = new Date(isoDate).toLocaleDateString("en-GB", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
    const sendTimeLabel = formatTimeLabel(location.cashDrawerEmailSendTime);

    const summary = await cashDrawerService.getDailySummary(
      tenantId,
      locationId,
      isoDate,
    );

    const hasVariance =
      (summary.varianceMain != null &&
        Math.abs(summary.varianceMain) >= 0.01) ||
      (summary.variancePetty != null &&
        Math.abs(summary.variancePetty) >= 0.01);

    if (emailRecipients.length > 0) {
      // NEW - genuinely builds the itemized PDF, same
      // computeOnce-reuse pattern eodEmail.service.ts already follows
      // for buildEODPdfBuffer.
      const pdfBuffer = await buildCashDrawerPdfBuffer({
        tenantName: tenant?.name || "GameOn India",
        tenantLogoUrl: tenant?.logoUrl || null,
        tenantColor: tenant?.primaryColor || "#3E63FF",
        dateLabel: isoDate,
        branchLabel: location.name,
        openingMain: summary.openingMain,
        closingMain: summary.closingMain,
        openingPetty: summary.openingPetty,
        closingPetty: summary.closingPetty,
        cashSalesTotal: summary.cashSalesTotal,
        // NEW (Phase E) - breakdown of today's cash sales by where it
        // came from (card recharges, direct sales, party payments).
        cashSalesBySource: summary.cashSalesBySource,
        expensesFromMain: summary.expensesFromMain,
        expensesFromPetty: summary.expensesFromPetty,
        transferredToPetty: summary.transferredToPetty,
        expenseEntries: summary.expenseEntries,
        isClosed: summary.isClosed,
        varianceMain: summary.varianceMain,
        variancePetty: summary.variancePetty,
      });

      await emailService.sendCashDrawerReportEmail(emailRecipients, {
        tenantName: tenant?.name || "GameOn India",
        tenantLogoUrl: tenant?.logoUrl || null,
        primaryColor: tenant?.primaryColor,
        dateLabel: isoDate,
        branchLabel: location.name,
        subjectDateLabel: shortDateLabel,
        sendTimeLabel,
        openingMain: summary.openingMain,
        closingMain: summary.closingMain,
        openingPetty: summary.openingPetty,
        closingPetty: summary.closingPetty,
        cashSalesTotal: summary.cashSalesTotal,
        cashSalesBySource: summary.cashSalesBySource,
        expensesFromMain: summary.expensesFromMain,
        expensesFromPetty: summary.expensesFromPetty,
        transferredToPetty: summary.transferredToPetty,
        isClosed: summary.isClosed,
        varianceMain: summary.varianceMain,
        variancePetty: summary.variancePetty,
        hasVariance,
        // NEW
        expenseEntries: summary.expenseEntries,
        supportEmail: tenant?.supportEmail,
        website: "https://www.gameonplay.in",
        pdfBuffer,
        pdfFileName: `cash-drawer-report-${location.name.replace(/\s+/g, "-")}-${isoDate}.pdf`,
      });
    }

    if (whatsappNumbers.length > 0) {
      const statusLabel = summary.isClosed
        ? "Day closed and reconciled"
        : "Not yet closed for reconciliation";

      for (const number of whatsappNumbers) {
        try {
          await whatsappService.sendCashDrawerReport(number, {
            branchLabel: location.name,
            dateLabel: whatsappDateLabel,
            openingMain: fmtAmount(summary.openingMain),
            closingMain: fmtAmount(summary.closingMain),
            openingPetty: fmtAmount(summary.openingPetty),
            closingPetty: fmtAmount(summary.closingPetty),
            statusLabel,
          });
        } catch (err) {
          console.error(
            `[Cash Drawer WhatsApp] Failed for ${number} at location ${location.id}:`,
            err,
          );
        }
      }
    }

    await location.update({ cashDrawerEmailLastSentDate: isoDate } as any);
  }

  async sendWhatsappTest(tenantId: string, locationId: string) {
    const location = await Location.findOne({
      where: { id: locationId, tenantId },
    });
    if (!location) {
      throw new Error("Location not found");
    }

    const whatsappNumbers = (location.cashDrawerWhatsappNumbers ?? []).filter(
      (n): n is string => !!n && n.trim().length > 0,
    );
    if (whatsappNumbers.length === 0) {
      throw new Error(
        "Add and save at least one WhatsApp number before testing",
      );
    }

    const isoDate = todayISODate();
    const whatsappDateLabel = new Date(isoDate).toLocaleDateString("en-GB", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });

    const summary = await cashDrawerService.getDailySummary(
      tenantId,
      locationId,
      isoDate,
    );
    const statusLabel = summary.isClosed
      ? "Day closed and reconciled"
      : "Not yet closed for reconciliation";

    for (const number of whatsappNumbers) {
      await whatsappService.sendCashDrawerReport(number, {
        branchLabel: location.name,
        dateLabel: whatsappDateLabel,
        openingMain: fmtAmount(summary.openingMain),
        closingMain: fmtAmount(summary.closingMain),
        openingPetty: fmtAmount(summary.openingPetty),
        closingPetty: fmtAmount(summary.closingPetty),
        statusLabel,
      });
    }

    return { sentTo: whatsappNumbers.length };
  }
}

export default new CashDrawerEmailService();
