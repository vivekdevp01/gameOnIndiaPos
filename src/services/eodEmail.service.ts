// import { Op } from "sequelize";
// import eodService from "./eod.service";
// import emailService from "./email.service";
// import whatsappService from "./whatsapp.service";
// import Location from "../db/models/location";
// import Tenant from "../db/models/tenant";
// import { buildEODPdfBuffer } from "../utils/eodPdfServer";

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

// const inrFmt = (n: number | null | undefined) =>
//   Number(n ?? 0).toLocaleString("en-IN", { maximumFractionDigits: 2 });

// // Builds every Handlebars variable the enriched email template
// // needs, from a single computed EOD summary. Pulled out so both the
// // scheduled send and sendWhatsappTest don't duplicate this logic.
// function buildEmailVars(summary: any) {
//   const sm = summary.financial.saleModes ?? {};
//   const cash = sm.cash?.amount ?? 0;
//   const upi = sm.upi?.amount ?? 0;
//   const card = sm.card?.amount ?? 0;
//   const app = sm.app?.amount ?? 0;
//   const other = sm.other?.amount ?? 0;
//   const modeMax = Math.max(cash, upi, card, app, other, 1);

//   const reversalTotal = summary.financial.moneySaleReversedTotal ?? 0;
//   const gameReversalTotal = summary.financial.gameReversalTotal ?? 0;
//   const gameReversalCount = summary.financial.gameReversalCount ?? 0;

//   const netTotal = Number(summary.financial.netTotalCollection);
//   const grossTotal = Number(summary.financial.totalCollection);
//   const hasGrossDifference = grossTotal !== netTotal;

//   const ct = summary.financial.directSale?.categoryTotals;
//   const inventoryTotal = ct?.inventory?.total ?? 0;
//   const redemptionTotal = ct?.redemption?.total ?? 0;
//   const reissueTotal = ct?.reissue?.total ?? 0;
//   const hasDirectSale =
//     inventoryTotal > 0 || redemptionTotal > 0 || reissueTotal > 0;

//   const comparison = summary.comparison;
//   const hasComparison = comparison?.changePct != null;
//   const comparisonUp = hasComparison && comparison.changePct >= 0;

//   const totalPlays = (summary.gameReport ?? []).reduce(
//     (s: number, g: any) => s + g.playCount,
//     0,
//   );

//   // NEW - New Card Issue vs Recharge. Same money as the card
//   // collection total, sliced by "was this the card's first recharge".
//   const kind = summary.financial.cardCollection?.byKind;
//   const hasKindSplit =
//     !!kind && (kind.newCard.netCount > 0 || kind.recharge.netCount > 0);

//   // NEW - discounts (section only appears on days one was given)
//   const disc = summary.financial.discountBreakdown;
//   const hasDiscounts = !!disc?.hasDiscounts;

//   // NEW - card replacements (reversed ones excluded from the fee total)
//   const reps: any[] = summary.cardIssuance?.cardReplacements ?? [];
//   const activeReps = reps.filter((r) => !r.reversed);

//   return {
//     // Raw numbers - genuinely kept alongside the formatted strings
//     // below, specifically for the WhatsApp send, which needs plain
//     // digit values (no ₹ symbol, comma formatting is fine) rather
//     // than the null-when-zero email strings.
//     cashNumber: cash,
//     upiNumber: upi,
//     cardNumber: card,
//     appNumber: app,
//     totalSaleAmount: netTotal.toLocaleString("en-IN"),
//     grossSaleAmount: grossTotal.toLocaleString("en-IN"),
//     hasGrossDifference,
//     cashAmount: cash > 0 ? cash.toLocaleString("en-IN") : null,
//     upiAmount: upi > 0 ? upi.toLocaleString("en-IN") : null,
//     cardAmount: card > 0 ? card.toLocaleString("en-IN") : null,
//     appAmount: app > 0 ? app.toLocaleString("en-IN") : null,
//     otherAmount: other > 0 ? other.toLocaleString("en-IN") : null,
//     cashPct: Math.round((cash / modeMax) * 100),
//     upiPct: Math.round((upi / modeMax) * 100),
//     cardPct: Math.round((card / modeMax) * 100),
//     appPct: Math.round((app / modeMax) * 100),
//     otherPct: Math.round((other / modeMax) * 100),
//     hasReversal: reversalTotal > 0,
//     reversalAmount:
//       reversalTotal > 0 ? reversalTotal.toLocaleString("en-IN") : undefined,
//     reversalCount: summary.financial.moneySaleReversedCount,
//     reversalPlural: summary.financial.moneySaleReversedCount !== 1,
//     hasGameReversal: gameReversalTotal > 0,
//     gameReversalAmount:
//       gameReversalTotal > 0
//         ? gameReversalTotal.toLocaleString("en-IN")
//         : undefined,
//     gameReversalCount,
//     gameReversalPlural: gameReversalCount !== 1,
//     hasDirectSale,
//     inventoryAmount:
//       inventoryTotal > 0 ? inventoryTotal.toLocaleString("en-IN") : null,
//     redemptionAmount:
//       redemptionTotal > 0 ? redemptionTotal.toLocaleString("en-IN") : null,
//     reissueAmount:
//       reissueTotal > 0 ? reissueTotal.toLocaleString("en-IN") : null,
//     hasComparison,
//     comparisonUp,
//     comparisonPct: hasComparison ? Math.abs(comparison.changePct) : null,
//     totalPlays,

//     // NEW - New Card Issue vs Recharge
//     hasKindSplit,
//     newCardAmount: hasKindSplit ? inrFmt(kind.newCard.netAmount) : null,
//     newCardCount: hasKindSplit ? kind.newCard.netCount : 0,
//     newCardPct: hasKindSplit ? kind.newCard.sharePct : 0,
//     rechargeAmount: hasKindSplit ? inrFmt(kind.recharge.netAmount) : null,
//     rechargeCount: hasKindSplit ? kind.recharge.netCount : 0,
//     rechargePct: hasKindSplit ? kind.recharge.sharePct : 0,

//     // NEW - discounts
//     hasDiscounts,
//     discountAmount: hasDiscounts ? inrFmt(disc.totals.discountAmount) : null,
//     discountCount: hasDiscounts ? disc.totals.count : 0,
//     discountPlural: hasDiscounts ? disc.totals.count !== 1 : false,
//     discountOriginalAmount: hasDiscounts
//       ? inrFmt(disc.totals.originalAmount)
//       : null,

//     // NEW - card replacements
//     hasReplacements: reps.length > 0,
//     replacementCount: reps.length,
//     replacementPlural: reps.length !== 1,
//     replacementFees: inrFmt(activeReps.reduce((s, r) => s + (r.fee ?? 0), 0)),
//   };
// }

// class EodEmailService {
//   async runDueSends() {
//     const nowHHMM = currentHHMM();
//     const today = todayISODate();

//     const locations = await Location.findAll({
//       where: {
//         eodEmailSendTime: nowHHMM,
//         [Op.and]: [
//           {
//             [Op.or]: [
//               { eodEmailLastSentDate: null },
//               { eodEmailLastSentDate: { [Op.lt]: today } },
//             ],
//           },
//           {
//             [Op.or]: [{ eodEmailEnabled: true }, { eodWhatsappEnabled: true }],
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
//           `[EOD Email] Failed for location ${loc.id} (${loc.name}):`,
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

//     const emailRecipients = location.eodEmailEnabled
//       ? (location.eodEmailRecipients ?? []).filter(
//           (e): e is string => !!e && e.trim().length > 0,
//         )
//       : [];
//     const whatsappNumbers = location.eodWhatsappEnabled
//       ? (location.eodWhatsappNumbers ?? []).filter(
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
//     const sendTimeLabel = formatTimeLabel(location.eodEmailSendTime);

//     const managerName: string | null = null;

//     const summary = await eodService.getEODSummary(
//       { tenantId, role: "tenant_super_admin", locationIds: [] },
//       { locationId, startDate: isoDate, compareToPrevious: true },
//     );

//     const vars = buildEmailVars(summary);

//     if (emailRecipients.length > 0) {
//       const pdfBuffer = await buildEODPdfBuffer({
//         tenantName: tenant?.name || "GameOn India",
//         tenantLogoUrl: tenant?.logoUrl || null,
//         tenantColor: tenant?.primaryColor || "#3E63FF",
//         dateRangeLabel: isoDate,
//         branchLabel: location.name,
//         data: summary,
//       });

//       await emailService.sendEODReportEmail(emailRecipients, {
//         tenantName: tenant?.name || "GameOn India",
//         tenantLogoUrl: tenant?.logoUrl || null,
//         primaryColor: tenant?.primaryColor,
//         dateLabel: isoDate,
//         branchLabel: location.name,
//         managerName,
//         subjectDateLabel: shortDateLabel,
//         sendTimeLabel,
//         ...vars,
//         branchAddress: location.address,
//         branchPhone: location.phone,
//         supportEmail: tenant?.supportEmail,
//         website: "https://www.gameonplay.in",
//         pdfBuffer,
//         pdfFileName: `daily-sale-report-${location.name.replace(/\s+/g, "-")}-${isoDate}.pdf`,
//       });
//     }

//     if (whatsappNumbers.length > 0) {
//       for (const number of whatsappNumbers) {
//         try {
//           // appAmount matches the 7-parameter eod_daily_sale_report
//           // template. Uses the raw number (toLocaleString, not the
//           // null-when-zero email string) since the approved template
//           // always fills all 7 placeholders - a day with Rs. 0 from
//           // app should show "App: Rs. 0", not an empty gap.
//           await whatsappService.sendEodReport(number, {
//             branchLabel: location.name,
//             dateLabel: whatsappDateLabel,
//             totalSale: vars.totalSaleAmount,
//             cashAmount: vars.cashNumber.toLocaleString("en-IN"),
//             upiAmount: vars.upiNumber.toLocaleString("en-IN"),
//             cardAmount: vars.cardNumber.toLocaleString("en-IN"),
//             appAmount: vars.appNumber.toLocaleString("en-IN"),
//           });
//         } catch (err) {
//           console.error(
//             `[EOD WhatsApp] Failed for ${number} at location ${location.id}:`,
//             err,
//           );
//         }
//       }
//     }

//     await location.update({ eodEmailLastSentDate: isoDate } as any);
//   }

//   async sendWhatsappTest(tenantId: string, locationId: string) {
//     const location = await Location.findOne({
//       where: { id: locationId, tenantId },
//     });
//     if (!location) {
//       throw new Error("Location not found");
//     }

//     const whatsappNumbers = (location.eodWhatsappNumbers ?? []).filter(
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

//     const summary = await eodService.getEODSummary(
//       { tenantId, role: "tenant_super_admin", locationIds: [] },
//       { locationId, startDate: isoDate, compareToPrevious: true },
//     );
//     const vars = buildEmailVars(summary);

//     for (const number of whatsappNumbers) {
//       await whatsappService.sendEodReport(number, {
//         branchLabel: location.name,
//         dateLabel: whatsappDateLabel,
//         totalSale: vars.totalSaleAmount,
//         cashAmount: vars.cashNumber.toLocaleString("en-IN"),
//         upiAmount: vars.upiNumber.toLocaleString("en-IN"),
//         cardAmount: vars.cardNumber.toLocaleString("en-IN"),
//         appAmount: vars.appNumber.toLocaleString("en-IN"),
//       });
//     }

//     return { sentTo: whatsappNumbers.length };
//   }
// }

// export default new EodEmailService();

// // import { Op } from "sequelize";
// // import eodService from "./eod.service";
// // import emailService from "./email.service";
// // import whatsappService from "./whatsapp.service";
// // import Location from "../db/models/location";
// // import Tenant from "../db/models/tenant";
// // import { buildEODPdfBuffer } from "../utils/eodPdfServer";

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

// // // Builds every Handlebars variable the enriched email template
// // // needs, from a single computed EOD summary. Pulled out so both the
// // // scheduled send and sendWhatsappTest don't duplicate this logic.
// // function buildEmailVars(summary: any) {
// //   const sm = summary.financial.saleModes ?? {};
// //   const cash = sm.cash?.amount ?? 0;
// //   const upi = sm.upi?.amount ?? 0;
// //   const card = sm.card?.amount ?? 0;
// //   const app = sm.app?.amount ?? 0;
// //   const other = sm.other?.amount ?? 0;
// //   const modeMax = Math.max(cash, upi, card, app, other, 1);

// //   const reversalTotal = summary.financial.moneySaleReversedTotal ?? 0;
// //   const gameReversalTotal = summary.financial.gameReversalTotal ?? 0;
// //   const gameReversalCount = summary.financial.gameReversalCount ?? 0;

// //   const netTotal = Number(summary.financial.netTotalCollection);
// //   const grossTotal = Number(summary.financial.totalCollection);
// //   const hasGrossDifference = grossTotal !== netTotal;

// //   const ct = summary.financial.directSale?.categoryTotals;
// //   const inventoryTotal = ct?.inventory?.total ?? 0;
// //   const redemptionTotal = ct?.redemption?.total ?? 0;
// //   const reissueTotal = ct?.reissue?.total ?? 0;
// //   const hasDirectSale =
// //     inventoryTotal > 0 || redemptionTotal > 0 || reissueTotal > 0;

// //   const comparison = summary.comparison;
// //   const hasComparison = comparison?.changePct != null;
// //   const comparisonUp = hasComparison && comparison.changePct >= 0;

// //   const totalPlays = (summary.gameReport ?? []).reduce(
// //     (s: number, g: any) => s + g.playCount,
// //     0,
// //   );

// //   return {
// //     // Raw numbers - genuinely kept alongside the formatted strings
// //     // below, specifically for the WhatsApp send, which needs plain
// //     // digit values (no ₹ symbol, comma formatting is fine) rather
// //     // than the null-when-zero email strings.
// //     cashNumber: cash,
// //     upiNumber: upi,
// //     cardNumber: card,
// //     appNumber: app,
// //     totalSaleAmount: netTotal.toLocaleString("en-IN"),
// //     grossSaleAmount: grossTotal.toLocaleString("en-IN"),
// //     hasGrossDifference,
// //     cashAmount: cash > 0 ? cash.toLocaleString("en-IN") : null,
// //     upiAmount: upi > 0 ? upi.toLocaleString("en-IN") : null,
// //     cardAmount: card > 0 ? card.toLocaleString("en-IN") : null,
// //     appAmount: app > 0 ? app.toLocaleString("en-IN") : null,
// //     otherAmount: other > 0 ? other.toLocaleString("en-IN") : null,
// //     cashPct: Math.round((cash / modeMax) * 100),
// //     upiPct: Math.round((upi / modeMax) * 100),
// //     cardPct: Math.round((card / modeMax) * 100),
// //     appPct: Math.round((app / modeMax) * 100),
// //     otherPct: Math.round((other / modeMax) * 100),
// //     hasReversal: reversalTotal > 0,
// //     reversalAmount:
// //       reversalTotal > 0 ? reversalTotal.toLocaleString("en-IN") : undefined,
// //     reversalCount: summary.financial.moneySaleReversedCount,
// //     reversalPlural: summary.financial.moneySaleReversedCount !== 1,
// //     hasGameReversal: gameReversalTotal > 0,
// //     gameReversalAmount:
// //       gameReversalTotal > 0
// //         ? gameReversalTotal.toLocaleString("en-IN")
// //         : undefined,
// //     gameReversalCount,
// //     gameReversalPlural: gameReversalCount !== 1,
// //     hasDirectSale,
// //     inventoryAmount:
// //       inventoryTotal > 0 ? inventoryTotal.toLocaleString("en-IN") : null,
// //     redemptionAmount:
// //       redemptionTotal > 0 ? redemptionTotal.toLocaleString("en-IN") : null,
// //     reissueAmount:
// //       reissueTotal > 0 ? reissueTotal.toLocaleString("en-IN") : null,
// //     hasComparison,
// //     comparisonUp,
// //     comparisonPct: hasComparison ? Math.abs(comparison.changePct) : null,
// //     totalPlays,
// //   };
// // }

// // class EodEmailService {
// //   async runDueSends() {
// //     const nowHHMM = currentHHMM();
// //     const today = todayISODate();

// //     const locations = await Location.findAll({
// //       where: {
// //         eodEmailSendTime: nowHHMM,
// //         [Op.and]: [
// //           {
// //             [Op.or]: [
// //               { eodEmailLastSentDate: null },
// //               { eodEmailLastSentDate: { [Op.lt]: today } },
// //             ],
// //           },
// //           {
// //             [Op.or]: [{ eodEmailEnabled: true }, { eodWhatsappEnabled: true }],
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
// //           `[EOD Email] Failed for location ${loc.id} (${loc.name}):`,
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

// //     const emailRecipients = location.eodEmailEnabled
// //       ? (location.eodEmailRecipients ?? []).filter(
// //           (e): e is string => !!e && e.trim().length > 0,
// //         )
// //       : [];
// //     const whatsappNumbers = location.eodWhatsappEnabled
// //       ? (location.eodWhatsappNumbers ?? []).filter(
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
// //     const sendTimeLabel = formatTimeLabel(location.eodEmailSendTime);

// //     const managerName: string | null = null;

// //     const summary = await eodService.getEODSummary(
// //       { tenantId, role: "tenant_super_admin", locationIds: [] },
// //       { locationId, startDate: isoDate, compareToPrevious: true },
// //     );

// //     const vars = buildEmailVars(summary);

// //     if (emailRecipients.length > 0) {
// //       const pdfBuffer = await buildEODPdfBuffer({
// //         tenantName: tenant?.name || "GameOn India",
// //         tenantLogoUrl: tenant?.logoUrl || null,
// //         tenantColor: tenant?.primaryColor || "#3E63FF",
// //         dateRangeLabel: isoDate,
// //         branchLabel: location.name,
// //         data: summary,
// //       });

// //       await emailService.sendEODReportEmail(emailRecipients, {
// //         tenantName: tenant?.name || "GameOn India",
// //         tenantLogoUrl: tenant?.logoUrl || null,
// //         primaryColor: tenant?.primaryColor,
// //         dateLabel: isoDate,
// //         branchLabel: location.name,
// //         managerName,
// //         subjectDateLabel: shortDateLabel,
// //         sendTimeLabel,
// //         ...vars,
// //         branchAddress: location.address,
// //         branchPhone: location.phone,
// //         supportEmail: tenant?.supportEmail,
// //         website: "https://www.gameonplay.in",
// //         pdfBuffer,
// //         pdfFileName: `daily-sale-report-${location.name.replace(/\s+/g, "-")}-${isoDate}.pdf`,
// //       });
// //     }

// //     if (whatsappNumbers.length > 0) {
// //       for (const number of whatsappNumbers) {
// //         try {
// //           // FIXED - appAmount genuinely added, matching the new
// //           // 7-parameter eod_daily_sale_report template (was silently
// //           // missing "App" revenue from WhatsApp entirely before).
// //           // Uses the raw number (toLocaleString, not the null-when-
// //           // zero email string) since the approved template always
// //           // fills all 7 placeholders - a day with ₹0 from app
// //           // genuinely should show "App: ₹0", not an empty gap.
// //           await whatsappService.sendEodReport(number, {
// //             branchLabel: location.name,
// //             dateLabel: whatsappDateLabel,
// //             totalSale: vars.totalSaleAmount,
// //             cashAmount: vars.cashNumber.toLocaleString("en-IN"),
// //             upiAmount: vars.upiNumber.toLocaleString("en-IN"),
// //             cardAmount: vars.cardNumber.toLocaleString("en-IN"),
// //             appAmount: vars.appNumber.toLocaleString("en-IN"),
// //           });
// //         } catch (err) {
// //           console.error(
// //             `[EOD WhatsApp] Failed for ${number} at location ${location.id}:`,
// //             err,
// //           );
// //         }
// //       }
// //     }

// //     await location.update({ eodEmailLastSentDate: isoDate } as any);
// //   }

// //   async sendWhatsappTest(tenantId: string, locationId: string) {
// //     const location = await Location.findOne({
// //       where: { id: locationId, tenantId },
// //     });
// //     if (!location) {
// //       throw new Error("Location not found");
// //     }

// //     const whatsappNumbers = (location.eodWhatsappNumbers ?? []).filter(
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

// //     const summary = await eodService.getEODSummary(
// //       { tenantId, role: "tenant_super_admin", locationIds: [] },
// //       { locationId, startDate: isoDate, compareToPrevious: true },
// //     );
// //     const vars = buildEmailVars(summary);

// //     for (const number of whatsappNumbers) {
// //       // FIXED - same appAmount addition as sendForLocation above.
// //       await whatsappService.sendEodReport(number, {
// //         branchLabel: location.name,
// //         dateLabel: whatsappDateLabel,
// //         totalSale: vars.totalSaleAmount,
// //         cashAmount: vars.cashNumber.toLocaleString("en-IN"),
// //         upiAmount: vars.upiNumber.toLocaleString("en-IN"),
// //         cardAmount: vars.cardNumber.toLocaleString("en-IN"),
// //         appAmount: vars.appNumber.toLocaleString("en-IN"),
// //       });
// //     }

// //     return { sentTo: whatsappNumbers.length };
// //   }
// // }

// // export default new EodEmailService();

// import { Op } from "sequelize";
// import eodService from "./eod.service";
// import emailService from "./email.service";
// import whatsappService from "./whatsapp.service";
// import Location from "../db/models/location";
// import Tenant from "../db/models/tenant";
// import { buildEODPdfBuffer } from "../utils/eodPdfServer";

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

// const inrFmt = (n: number | null | undefined) =>
//   Number(n ?? 0).toLocaleString("en-IN", { maximumFractionDigits: 2 });

// // Builds every Handlebars variable the enriched email template
// // needs, from a single computed EOD summary. Pulled out so both the
// // scheduled send and sendWhatsappTest don't duplicate this logic.
// function buildEmailVars(summary: any) {
//   const sm = summary.financial.saleModes ?? {};
//   const cash = sm.cash?.amount ?? 0;
//   const upi = sm.upi?.amount ?? 0;
//   const card = sm.card?.amount ?? 0;
//   const app = sm.app?.amount ?? 0;
//   const other = sm.other?.amount ?? 0;
//   const modeMax = Math.max(cash, upi, card, app, other, 1);

//   const reversalTotal = summary.financial.moneySaleReversedTotal ?? 0;
//   const gameReversalTotal = summary.financial.gameReversalTotal ?? 0;
//   const gameReversalCount = summary.financial.gameReversalCount ?? 0;

//   const netTotal = Number(summary.financial.netTotalCollection);
//   const grossTotal = Number(summary.financial.totalCollection);
//   const hasGrossDifference = grossTotal !== netTotal;

//   const ct = summary.financial.directSale?.categoryTotals;
//   const inventoryTotal = ct?.inventory?.total ?? 0;
//   const redemptionTotal = ct?.redemption?.total ?? 0;
//   const reissueTotal = ct?.reissue?.total ?? 0;
//   const hasDirectSale =
//     inventoryTotal > 0 || redemptionTotal > 0 || reissueTotal > 0;

//   const comparison = summary.comparison;
//   const hasComparison = comparison?.changePct != null;
//   const comparisonUp = hasComparison && comparison.changePct >= 0;

//   const totalPlays = (summary.gameReport ?? []).reduce(
//     (s: number, g: any) => s + g.playCount,
//     0,
//   );

//   // NEW - New Card Issue vs Recharge. Same money as the card
//   // collection total, sliced by "was this the card's first recharge".
//   const kind = summary.financial.cardCollection?.byKind;
//   const hasKindSplit =
//     !!kind && (kind.newCard.netCount > 0 || kind.recharge.netCount > 0);

//   // NEW - discounts (section only appears on days one was given)
//   const disc = summary.financial.discountBreakdown;
//   const hasDiscounts = !!disc?.hasDiscounts;

//   // NEW - card replacements (reversed ones excluded from the fee total)
//   const reps: any[] = summary.cardIssuance?.cardReplacements ?? [];
//   const activeReps = reps.filter((r) => !r.reversed);

//   return {
//     // Raw numbers - genuinely kept alongside the formatted strings
//     // below, specifically for the WhatsApp send, which needs plain
//     // digit values (no ₹ symbol, comma formatting is fine) rather
//     // than the null-when-zero email strings.
//     cashNumber: cash,
//     upiNumber: upi,
//     cardNumber: card,
//     appNumber: app,
//     totalSaleAmount: netTotal.toLocaleString("en-IN"),
//     grossSaleAmount: grossTotal.toLocaleString("en-IN"),
//     hasGrossDifference,
//     cashAmount: cash > 0 ? cash.toLocaleString("en-IN") : null,
//     upiAmount: upi > 0 ? upi.toLocaleString("en-IN") : null,
//     cardAmount: card > 0 ? card.toLocaleString("en-IN") : null,
//     appAmount: app > 0 ? app.toLocaleString("en-IN") : null,
//     otherAmount: other > 0 ? other.toLocaleString("en-IN") : null,
//     cashPct: Math.round((cash / modeMax) * 100),
//     upiPct: Math.round((upi / modeMax) * 100),
//     cardPct: Math.round((card / modeMax) * 100),
//     appPct: Math.round((app / modeMax) * 100),
//     otherPct: Math.round((other / modeMax) * 100),
//     hasReversal: reversalTotal > 0,
//     reversalAmount:
//       reversalTotal > 0 ? reversalTotal.toLocaleString("en-IN") : undefined,
//     reversalCount: summary.financial.moneySaleReversedCount,
//     reversalPlural: summary.financial.moneySaleReversedCount !== 1,
//     hasGameReversal: gameReversalTotal > 0,
//     gameReversalAmount:
//       gameReversalTotal > 0
//         ? gameReversalTotal.toLocaleString("en-IN")
//         : undefined,
//     gameReversalCount,
//     gameReversalPlural: gameReversalCount !== 1,
//     hasDirectSale,
//     inventoryAmount:
//       inventoryTotal > 0 ? inventoryTotal.toLocaleString("en-IN") : null,
//     redemptionAmount:
//       redemptionTotal > 0 ? redemptionTotal.toLocaleString("en-IN") : null,
//     reissueAmount:
//       reissueTotal > 0 ? reissueTotal.toLocaleString("en-IN") : null,
//     hasComparison,
//     comparisonUp,
//     comparisonPct: hasComparison ? Math.abs(comparison.changePct) : null,
//     totalPlays,

//     // NEW - New Card Issue vs Recharge
//     hasKindSplit,
//     newCardAmount: hasKindSplit ? inrFmt(kind.newCard.netAmount) : null,
//     newCardCount: hasKindSplit ? kind.newCard.netCount : 0,
//     newCardPct: hasKindSplit ? kind.newCard.sharePct : 0,
//     rechargeAmount: hasKindSplit ? inrFmt(kind.recharge.netAmount) : null,
//     rechargeCount: hasKindSplit ? kind.recharge.netCount : 0,
//     rechargePct: hasKindSplit ? kind.recharge.sharePct : 0,

//     // NEW - discounts
//     hasDiscounts,
//     discountAmount: hasDiscounts ? inrFmt(disc.totals.discountAmount) : null,
//     discountCount: hasDiscounts ? disc.totals.count : 0,
//     discountPlural: hasDiscounts ? disc.totals.count !== 1 : false,
//     discountOriginalAmount: hasDiscounts
//       ? inrFmt(disc.totals.originalAmount)
//       : null,

//     // NEW - card replacements
//     hasReplacements: reps.length > 0,
//     replacementCount: reps.length,
//     replacementPlural: reps.length !== 1,
//     replacementFees: inrFmt(activeReps.reduce((s, r) => s + (r.fee ?? 0), 0)),
//   };
// }

// class EodEmailService {
//   async runDueSends() {
//     const nowHHMM = currentHHMM();
//     const today = todayISODate();

//     const locations = await Location.findAll({
//       where: {
//         eodEmailSendTime: nowHHMM,
//         [Op.and]: [
//           {
//             [Op.or]: [
//               { eodEmailLastSentDate: null },
//               { eodEmailLastSentDate: { [Op.lt]: today } },
//             ],
//           },
//           {
//             [Op.or]: [{ eodEmailEnabled: true }, { eodWhatsappEnabled: true }],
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
//           `[EOD Email] Failed for location ${loc.id} (${loc.name}):`,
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

//     const emailRecipients = location.eodEmailEnabled
//       ? (location.eodEmailRecipients ?? []).filter(
//           (e): e is string => !!e && e.trim().length > 0,
//         )
//       : [];
//     const whatsappNumbers = location.eodWhatsappEnabled
//       ? (location.eodWhatsappNumbers ?? []).filter(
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
//     const sendTimeLabel = formatTimeLabel(location.eodEmailSendTime);

//     const managerName: string | null = null;

//     const summary = await eodService.getEODSummary(
//       { tenantId, role: "tenant_super_admin", locationIds: [] },
//       { locationId, startDate: isoDate, compareToPrevious: true },
//     );

//     const vars = buildEmailVars(summary);

//     if (emailRecipients.length > 0) {
//       const pdfBuffer = await buildEODPdfBuffer({
//         tenantName: tenant?.name || "GameOn India",
//         tenantLogoUrl: tenant?.logoUrl || null,
//         tenantColor: tenant?.primaryColor || "#3E63FF",
//         dateRangeLabel: isoDate,
//         branchLabel: location.name,
//         data: summary,
//       });

//       await emailService.sendEODReportEmail(emailRecipients, {
//         tenantName: tenant?.name || "GameOn India",
//         tenantLogoUrl: tenant?.logoUrl || null,
//         primaryColor: tenant?.primaryColor,
//         dateLabel: isoDate,
//         branchLabel: location.name,
//         managerName,
//         subjectDateLabel: shortDateLabel,
//         sendTimeLabel,
//         ...vars,
//         branchAddress: location.address,
//         branchPhone: location.phone,
//         supportEmail: tenant?.supportEmail,
//         website: "https://www.gameonplay.in",
//         pdfBuffer,
//         pdfFileName: `daily-sale-report-${location.name.replace(/\s+/g, "-")}-${isoDate}.pdf`,
//       });
//     }

//     if (whatsappNumbers.length > 0) {
//       for (const number of whatsappNumbers) {
//         try {
//           // appAmount matches the 7-parameter eod_daily_sale_report
//           // template. Uses the raw number (toLocaleString, not the
//           // null-when-zero email string) since the approved template
//           // always fills all 7 placeholders - a day with Rs. 0 from
//           // app should show "App: Rs. 0", not an empty gap.
//           await whatsappService.sendEodReport(number, {
//             branchLabel: location.name,
//             dateLabel: whatsappDateLabel,
//             totalSale: vars.totalSaleAmount,
//             cashAmount: vars.cashNumber.toLocaleString("en-IN"),
//             upiAmount: vars.upiNumber.toLocaleString("en-IN"),
//             cardAmount: vars.cardNumber.toLocaleString("en-IN"),
//             appAmount: vars.appNumber.toLocaleString("en-IN"),
//           });
//         } catch (err) {
//           console.error(
//             `[EOD WhatsApp] Failed for ${number} at location ${location.id}:`,
//             err,
//           );
//         }
//       }
//     }

//     await location.update({ eodEmailLastSentDate: isoDate } as any);
//   }

//   async sendWhatsappTest(tenantId: string, locationId: string) {
//     const location = await Location.findOne({
//       where: { id: locationId, tenantId },
//     });
//     if (!location) {
//       throw new Error("Location not found");
//     }

//     const whatsappNumbers = (location.eodWhatsappNumbers ?? []).filter(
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

//     const summary = await eodService.getEODSummary(
//       { tenantId, role: "tenant_super_admin", locationIds: [] },
//       { locationId, startDate: isoDate, compareToPrevious: true },
//     );
//     const vars = buildEmailVars(summary);

//     for (const number of whatsappNumbers) {
//       await whatsappService.sendEodReport(number, {
//         branchLabel: location.name,
//         dateLabel: whatsappDateLabel,
//         totalSale: vars.totalSaleAmount,
//         cashAmount: vars.cashNumber.toLocaleString("en-IN"),
//         upiAmount: vars.upiNumber.toLocaleString("en-IN"),
//         cardAmount: vars.cardNumber.toLocaleString("en-IN"),
//         appAmount: vars.appNumber.toLocaleString("en-IN"),
//       });
//     }

//     return { sentTo: whatsappNumbers.length };
//   }
// }

// export default new EodEmailService();

// import { Op } from "sequelize";
// import eodService from "./eod.service";
// import emailService from "./email.service";
// import whatsappService from "./whatsapp.service";
// import Location from "../db/models/location";
// import Tenant from "../db/models/tenant";
// import { buildEODPdfBuffer } from "../utils/eodPdfServer";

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

// // Builds every Handlebars variable the enriched email template
// // needs, from a single computed EOD summary. Pulled out so both the
// // scheduled send and sendWhatsappTest don't duplicate this logic.
// function buildEmailVars(summary: any) {
//   const sm = summary.financial.saleModes ?? {};
//   const cash = sm.cash?.amount ?? 0;
//   const upi = sm.upi?.amount ?? 0;
//   const card = sm.card?.amount ?? 0;
//   const app = sm.app?.amount ?? 0;
//   const other = sm.other?.amount ?? 0;
//   const modeMax = Math.max(cash, upi, card, app, other, 1);

//   const reversalTotal = summary.financial.moneySaleReversedTotal ?? 0;
//   const gameReversalTotal = summary.financial.gameReversalTotal ?? 0;
//   const gameReversalCount = summary.financial.gameReversalCount ?? 0;

//   const netTotal = Number(summary.financial.netTotalCollection);
//   const grossTotal = Number(summary.financial.totalCollection);
//   const hasGrossDifference = grossTotal !== netTotal;

//   const ct = summary.financial.directSale?.categoryTotals;
//   const inventoryTotal = ct?.inventory?.total ?? 0;
//   const redemptionTotal = ct?.redemption?.total ?? 0;
//   const reissueTotal = ct?.reissue?.total ?? 0;
//   const hasDirectSale =
//     inventoryTotal > 0 || redemptionTotal > 0 || reissueTotal > 0;

//   const comparison = summary.comparison;
//   const hasComparison = comparison?.changePct != null;
//   const comparisonUp = hasComparison && comparison.changePct >= 0;

//   const totalPlays = (summary.gameReport ?? []).reduce(
//     (s: number, g: any) => s + g.playCount,
//     0,
//   );

//   return {
//     // Raw numbers - genuinely kept alongside the formatted strings
//     // below, specifically for the WhatsApp send, which needs plain
//     // digit values (no ₹ symbol, comma formatting is fine) rather
//     // than the null-when-zero email strings.
//     cashNumber: cash,
//     upiNumber: upi,
//     cardNumber: card,
//     appNumber: app,
//     totalSaleAmount: netTotal.toLocaleString("en-IN"),
//     grossSaleAmount: grossTotal.toLocaleString("en-IN"),
//     hasGrossDifference,
//     cashAmount: cash > 0 ? cash.toLocaleString("en-IN") : null,
//     upiAmount: upi > 0 ? upi.toLocaleString("en-IN") : null,
//     cardAmount: card > 0 ? card.toLocaleString("en-IN") : null,
//     appAmount: app > 0 ? app.toLocaleString("en-IN") : null,
//     otherAmount: other > 0 ? other.toLocaleString("en-IN") : null,
//     cashPct: Math.round((cash / modeMax) * 100),
//     upiPct: Math.round((upi / modeMax) * 100),
//     cardPct: Math.round((card / modeMax) * 100),
//     appPct: Math.round((app / modeMax) * 100),
//     otherPct: Math.round((other / modeMax) * 100),
//     hasReversal: reversalTotal > 0,
//     reversalAmount:
//       reversalTotal > 0 ? reversalTotal.toLocaleString("en-IN") : undefined,
//     reversalCount: summary.financial.moneySaleReversedCount,
//     reversalPlural: summary.financial.moneySaleReversedCount !== 1,
//     hasGameReversal: gameReversalTotal > 0,
//     gameReversalAmount:
//       gameReversalTotal > 0
//         ? gameReversalTotal.toLocaleString("en-IN")
//         : undefined,
//     gameReversalCount,
//     gameReversalPlural: gameReversalCount !== 1,
//     hasDirectSale,
//     inventoryAmount:
//       inventoryTotal > 0 ? inventoryTotal.toLocaleString("en-IN") : null,
//     redemptionAmount:
//       redemptionTotal > 0 ? redemptionTotal.toLocaleString("en-IN") : null,
//     reissueAmount:
//       reissueTotal > 0 ? reissueTotal.toLocaleString("en-IN") : null,
//     hasComparison,
//     comparisonUp,
//     comparisonPct: hasComparison ? Math.abs(comparison.changePct) : null,
//     totalPlays,
//   };
// }

// class EodEmailService {
//   async runDueSends() {
//     const nowHHMM = currentHHMM();
//     const today = todayISODate();

//     const locations = await Location.findAll({
//       where: {
//         eodEmailSendTime: nowHHMM,
//         [Op.and]: [
//           {
//             [Op.or]: [
//               { eodEmailLastSentDate: null },
//               { eodEmailLastSentDate: { [Op.lt]: today } },
//             ],
//           },
//           {
//             [Op.or]: [{ eodEmailEnabled: true }, { eodWhatsappEnabled: true }],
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
//           `[EOD Email] Failed for location ${loc.id} (${loc.name}):`,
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

//     const emailRecipients = location.eodEmailEnabled
//       ? (location.eodEmailRecipients ?? []).filter(
//           (e): e is string => !!e && e.trim().length > 0,
//         )
//       : [];
//     const whatsappNumbers = location.eodWhatsappEnabled
//       ? (location.eodWhatsappNumbers ?? []).filter(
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
//     const sendTimeLabel = formatTimeLabel(location.eodEmailSendTime);

//     const managerName: string | null = null;

//     const summary = await eodService.getEODSummary(
//       { tenantId, role: "tenant_super_admin", locationIds: [] },
//       { locationId, startDate: isoDate, compareToPrevious: true },
//     );

//     const vars = buildEmailVars(summary);

//     if (emailRecipients.length > 0) {
//       const pdfBuffer = await buildEODPdfBuffer({
//         tenantName: tenant?.name || "GameOn India",
//         tenantLogoUrl: tenant?.logoUrl || null,
//         tenantColor: tenant?.primaryColor || "#3E63FF",
//         dateRangeLabel: isoDate,
//         branchLabel: location.name,
//         data: summary,
//       });

//       await emailService.sendEODReportEmail(emailRecipients, {
//         tenantName: tenant?.name || "GameOn India",
//         tenantLogoUrl: tenant?.logoUrl || null,
//         primaryColor: tenant?.primaryColor,
//         dateLabel: isoDate,
//         branchLabel: location.name,
//         managerName,
//         subjectDateLabel: shortDateLabel,
//         sendTimeLabel,
//         ...vars,
//         branchAddress: location.address,
//         branchPhone: location.phone,
//         supportEmail: tenant?.supportEmail,
//         website: "https://www.gameonplay.in",
//         pdfBuffer,
//         pdfFileName: `daily-sale-report-${location.name.replace(/\s+/g, "-")}-${isoDate}.pdf`,
//       });
//     }

//     if (whatsappNumbers.length > 0) {
//       for (const number of whatsappNumbers) {
//         try {
//           // FIXED - appAmount genuinely added, matching the new
//           // 7-parameter eod_daily_sale_report template (was silently
//           // missing "App" revenue from WhatsApp entirely before).
//           // Uses the raw number (toLocaleString, not the null-when-
//           // zero email string) since the approved template always
//           // fills all 7 placeholders - a day with ₹0 from app
//           // genuinely should show "App: ₹0", not an empty gap.
//           await whatsappService.sendEodReport(number, {
//             branchLabel: location.name,
//             dateLabel: whatsappDateLabel,
//             totalSale: vars.totalSaleAmount,
//             cashAmount: vars.cashNumber.toLocaleString("en-IN"),
//             upiAmount: vars.upiNumber.toLocaleString("en-IN"),
//             cardAmount: vars.cardNumber.toLocaleString("en-IN"),
//             appAmount: vars.appNumber.toLocaleString("en-IN"),
//           });
//         } catch (err) {
//           console.error(
//             `[EOD WhatsApp] Failed for ${number} at location ${location.id}:`,
//             err,
//           );
//         }
//       }
//     }

//     await location.update({ eodEmailLastSentDate: isoDate } as any);
//   }

//   async sendWhatsappTest(tenantId: string, locationId: string) {
//     const location = await Location.findOne({
//       where: { id: locationId, tenantId },
//     });
//     if (!location) {
//       throw new Error("Location not found");
//     }

//     const whatsappNumbers = (location.eodWhatsappNumbers ?? []).filter(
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

//     const summary = await eodService.getEODSummary(
//       { tenantId, role: "tenant_super_admin", locationIds: [] },
//       { locationId, startDate: isoDate, compareToPrevious: true },
//     );
//     const vars = buildEmailVars(summary);

//     for (const number of whatsappNumbers) {
//       // FIXED - same appAmount addition as sendForLocation above.
//       await whatsappService.sendEodReport(number, {
//         branchLabel: location.name,
//         dateLabel: whatsappDateLabel,
//         totalSale: vars.totalSaleAmount,
//         cashAmount: vars.cashNumber.toLocaleString("en-IN"),
//         upiAmount: vars.upiNumber.toLocaleString("en-IN"),
//         cardAmount: vars.cardNumber.toLocaleString("en-IN"),
//         appAmount: vars.appNumber.toLocaleString("en-IN"),
//       });
//     }

//     return { sentTo: whatsappNumbers.length };
//   }
// }

// export default new EodEmailService();

import { Op } from "sequelize";
import eodService from "./eod.service";
import emailService from "./email.service";
import whatsappService from "./whatsapp.service";
import Location from "../db/models/location";
import Tenant from "../db/models/tenant";
import { buildEODPdfBuffer } from "../utils/eodPdfServer";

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

const inrFmt = (n: number | null | undefined) =>
  Number(n ?? 0).toLocaleString("en-IN", { maximumFractionDigits: 2 });

// Builds every Handlebars variable the enriched email template
// needs, from a single computed EOD summary. Pulled out so both the
// scheduled send and sendWhatsappTest don't duplicate this logic.
function buildEmailVars(summary: any) {
  const sm = summary.financial.saleModes ?? {};
  const cash = sm.cash?.amount ?? 0;
  const upi = sm.upi?.amount ?? 0;
  const card = sm.card?.amount ?? 0;
  const app = sm.app?.amount ?? 0;
  const other = sm.other?.amount ?? 0;
  const modeMax = Math.max(cash, upi, card, app, other, 1);

  const reversalTotal = summary.financial.moneySaleReversedTotal ?? 0;
  const gameReversalTotal = summary.financial.gameReversalTotal ?? 0;
  const gameReversalCount = summary.financial.gameReversalCount ?? 0;

  const netTotal = Number(summary.financial.netTotalCollection);
  const grossTotal = Number(summary.financial.totalCollection);
  const hasGrossDifference = grossTotal !== netTotal;

  const ct = summary.financial.directSale?.categoryTotals;
  const inventoryTotal = ct?.inventory?.total ?? 0;
  const redemptionTotal = ct?.redemption?.total ?? 0;
  const reissueTotal = ct?.reissue?.total ?? 0;
  const hasDirectSale =
    inventoryTotal > 0 || redemptionTotal > 0 || reissueTotal > 0;

  const comparison = summary.comparison;
  const hasComparison = comparison?.changePct != null;
  const comparisonUp = hasComparison && comparison.changePct >= 0;

  const totalPlays = (summary.gameReport ?? []).reduce(
    (s: number, g: any) => s + g.playCount,
    0,
  );

  // NEW - New Card Issue vs Recharge. Same money as the card
  // collection total, sliced by "was this the card's first recharge".
  const kind = summary.financial.cardCollection?.byKind;
  const hasKindSplit =
    !!kind && (kind.newCard.netCount > 0 || kind.recharge.netCount > 0);

  // NEW - discounts (section only appears on days one was given)
  const disc = summary.financial.discountBreakdown;
  const hasDiscounts = !!disc?.hasDiscounts;

  // NEW - card replacements (reversed ones excluded from the fee total)
  const reps: any[] = summary.cardIssuance?.cardReplacements ?? [];
  const activeReps = reps.filter((r) => !r.reversed);

  // NEW - parties. This email digest had NO visibility into party
  // activity at all before this - not even a count, despite it being
  // a real chunk of the day's money and already shown on the in-app
  // EOD page (EODPartySummary.jsx) and in both PDF builders (see the
  // matching "Parties" section just added to eodPdfServer.ts and the
  // frontend's eodPdf.js). partyRevenueAmount reads
  // summary.financial.partyRevenue.total, which is now the NET figure
  // (eod.service.ts excludes a voided party's cancelled-booking
  // payment from it) - so this number and the Net Collection figure
  // above it can never disagree.
  const partiesData = summary.parties;
  const partyTotals = partiesData?.totals;
  const hasParties = (partyTotals?.count ?? 0) > 0;
  const voidedCount = partyTotals?.voidedCount ?? 0;

  return {
    // Raw numbers - genuinely kept alongside the formatted strings
    // below, specifically for the WhatsApp send, which needs plain
    // digit values (no ₹ symbol, comma formatting is fine) rather
    // than the null-when-zero email strings.
    cashNumber: cash,
    upiNumber: upi,
    cardNumber: card,
    appNumber: app,
    totalSaleAmount: netTotal.toLocaleString("en-IN"),
    grossSaleAmount: grossTotal.toLocaleString("en-IN"),
    hasGrossDifference,
    cashAmount: cash > 0 ? cash.toLocaleString("en-IN") : null,
    upiAmount: upi > 0 ? upi.toLocaleString("en-IN") : null,
    cardAmount: card > 0 ? card.toLocaleString("en-IN") : null,
    appAmount: app > 0 ? app.toLocaleString("en-IN") : null,
    otherAmount: other > 0 ? other.toLocaleString("en-IN") : null,
    cashPct: Math.round((cash / modeMax) * 100),
    upiPct: Math.round((upi / modeMax) * 100),
    cardPct: Math.round((card / modeMax) * 100),
    appPct: Math.round((app / modeMax) * 100),
    otherPct: Math.round((other / modeMax) * 100),
    hasReversal: reversalTotal > 0,
    reversalAmount:
      reversalTotal > 0 ? reversalTotal.toLocaleString("en-IN") : undefined,
    reversalCount: summary.financial.moneySaleReversedCount,
    reversalPlural: summary.financial.moneySaleReversedCount !== 1,
    hasGameReversal: gameReversalTotal > 0,
    gameReversalAmount:
      gameReversalTotal > 0
        ? gameReversalTotal.toLocaleString("en-IN")
        : undefined,
    gameReversalCount,
    gameReversalPlural: gameReversalCount !== 1,
    hasDirectSale,
    inventoryAmount:
      inventoryTotal > 0 ? inventoryTotal.toLocaleString("en-IN") : null,
    redemptionAmount:
      redemptionTotal > 0 ? redemptionTotal.toLocaleString("en-IN") : null,
    reissueAmount:
      reissueTotal > 0 ? reissueTotal.toLocaleString("en-IN") : null,
    hasComparison,
    comparisonUp,
    comparisonPct: hasComparison ? Math.abs(comparison.changePct) : null,
    totalPlays,

    // NEW - New Card Issue vs Recharge
    hasKindSplit,
    newCardAmount: hasKindSplit ? inrFmt(kind.newCard.netAmount) : null,
    newCardCount: hasKindSplit ? kind.newCard.netCount : 0,
    newCardPct: hasKindSplit ? kind.newCard.sharePct : 0,
    rechargeAmount: hasKindSplit ? inrFmt(kind.recharge.netAmount) : null,
    rechargeCount: hasKindSplit ? kind.recharge.netCount : 0,
    rechargePct: hasKindSplit ? kind.recharge.sharePct : 0,

    // NEW - discounts
    hasDiscounts,
    discountAmount: hasDiscounts ? inrFmt(disc.totals.discountAmount) : null,
    discountCount: hasDiscounts ? disc.totals.count : 0,
    discountPlural: hasDiscounts ? disc.totals.count !== 1 : false,
    discountOriginalAmount: hasDiscounts
      ? inrFmt(disc.totals.originalAmount)
      : null,

    // NEW - card replacements
    hasReplacements: reps.length > 0,
    replacementCount: reps.length,
    replacementPlural: reps.length !== 1,
    replacementFees: inrFmt(activeReps.reduce((s, r) => s + (r.fee ?? 0), 0)),

    // NEW - parties
    hasParties,
    partyCount: hasParties ? partyTotals.count : 0,
    partyCardCount: hasParties ? partyTotals.totalCards : 0,
    partyRevenueAmount: hasParties
      ? inrFmt(summary.financial.partyRevenue?.total ?? 0)
      : null,
    hasVoidedParties: voidedCount > 0,
    partyVoidedCount: voidedCount,
  };
}

class EodEmailService {
  async runDueSends() {
    const nowHHMM = currentHHMM();
    const today = todayISODate();

    const locations = await Location.findAll({
      where: {
        eodEmailSendTime: nowHHMM,
        [Op.and]: [
          {
            [Op.or]: [
              { eodEmailLastSentDate: null },
              { eodEmailLastSentDate: { [Op.lt]: today } },
            ],
          },
          {
            [Op.or]: [{ eodEmailEnabled: true }, { eodWhatsappEnabled: true }],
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
          `[EOD Email] Failed for location ${loc.id} (${loc.name}):`,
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

    const emailRecipients = location.eodEmailEnabled
      ? (location.eodEmailRecipients ?? []).filter(
          (e): e is string => !!e && e.trim().length > 0,
        )
      : [];
    const whatsappNumbers = location.eodWhatsappEnabled
      ? (location.eodWhatsappNumbers ?? []).filter(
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
    const sendTimeLabel = formatTimeLabel(location.eodEmailSendTime);

    const managerName: string | null = null;

    const summary = await eodService.getEODSummary(
      { tenantId, role: "tenant_super_admin", locationIds: [] },
      { locationId, startDate: isoDate, compareToPrevious: true },
    );

    const vars = buildEmailVars(summary);

    if (emailRecipients.length > 0) {
      const pdfBuffer = await buildEODPdfBuffer({
        tenantName: tenant?.name || "GameOn India",
        tenantLogoUrl: tenant?.logoUrl || null,
        tenantColor: tenant?.primaryColor || "#3E63FF",
        dateRangeLabel: isoDate,
        branchLabel: location.name,
        data: summary,
      });

      await emailService.sendEODReportEmail(emailRecipients, {
        tenantName: tenant?.name || "GameOn India",
        tenantLogoUrl: tenant?.logoUrl || null,
        primaryColor: tenant?.primaryColor,
        dateLabel: isoDate,
        branchLabel: location.name,
        managerName,
        subjectDateLabel: shortDateLabel,
        sendTimeLabel,
        ...vars,
        branchAddress: location.address,
        branchPhone: location.phone,
        supportEmail: tenant?.supportEmail,
        website: "https://www.gameonplay.in",
        pdfBuffer,
        pdfFileName: `daily-sale-report-${location.name.replace(/\s+/g, "-")}-${isoDate}.pdf`,
      });
    }

    if (whatsappNumbers.length > 0) {
      for (const number of whatsappNumbers) {
        try {
          // appAmount matches the 7-parameter eod_daily_sale_report
          // template. Uses the raw number (toLocaleString, not the
          // null-when-zero email string) since the approved template
          // always fills all 7 placeholders - a day with Rs. 0 from
          // app should show "App: Rs. 0", not an empty gap.
          await whatsappService.sendEodReport(number, {
            branchLabel: location.name,
            dateLabel: whatsappDateLabel,
            totalSale: vars.totalSaleAmount,
            cashAmount: vars.cashNumber.toLocaleString("en-IN"),
            upiAmount: vars.upiNumber.toLocaleString("en-IN"),
            cardAmount: vars.cardNumber.toLocaleString("en-IN"),
            appAmount: vars.appNumber.toLocaleString("en-IN"),
          });
        } catch (err) {
          console.error(
            `[EOD WhatsApp] Failed for ${number} at location ${location.id}:`,
            err,
          );
        }
      }
    }

    await location.update({ eodEmailLastSentDate: isoDate } as any);
  }

  async sendWhatsappTest(tenantId: string, locationId: string) {
    const location = await Location.findOne({
      where: { id: locationId, tenantId },
    });
    if (!location) {
      throw new Error("Location not found");
    }

    const whatsappNumbers = (location.eodWhatsappNumbers ?? []).filter(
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

    const summary = await eodService.getEODSummary(
      { tenantId, role: "tenant_super_admin", locationIds: [] },
      { locationId, startDate: isoDate, compareToPrevious: true },
    );
    const vars = buildEmailVars(summary);

    for (const number of whatsappNumbers) {
      await whatsappService.sendEodReport(number, {
        branchLabel: location.name,
        dateLabel: whatsappDateLabel,
        totalSale: vars.totalSaleAmount,
        cashAmount: vars.cashNumber.toLocaleString("en-IN"),
        upiAmount: vars.upiNumber.toLocaleString("en-IN"),
        cardAmount: vars.cardNumber.toLocaleString("en-IN"),
        appAmount: vars.appNumber.toLocaleString("en-IN"),
      });
    }

    return { sentTo: whatsappNumbers.length };
  }
}

export default new EodEmailService();
