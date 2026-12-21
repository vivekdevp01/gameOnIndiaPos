// // // // import { Resend } from "resend";
// // // // import Handlebars from "handlebars";
// // // // import fs from "fs";
// // // // import path from "path";

// // // // const RESEND_API_KEY = process.env.RESEND_API_KEY;
// // // // const RESEND_FROM_EMAIL = process.env.RESEND_FROM_EMAIL;

// // // // const client = RESEND_API_KEY ? new Resend(RESEND_API_KEY) : null;

// // // // function getTemplate(name: string): HandlebarsTemplateDelegate {
// // // //   const filePath = path.join(__dirname, "../templates", `${name}.hbs`);
// // // //   const source = fs.readFileSync(filePath, "utf-8");
// // // //   return Handlebars.compile(source);
// // // // }

// // // // function darkenColor(hex: string, amount = 0.25): string {
// // // //   const m = hex.replace("#", "");
// // // //   const bigint = parseInt(m, 16);
// // // //   if (isNaN(bigint)) return hex;
// // // //   const r = Math.round(((bigint >> 16) & 255) * (1 - amount));
// // // //   const g = Math.round(((bigint >> 8) & 255) * (1 - amount));
// // // //   const b = Math.round((bigint & 255) * (1 - amount));
// // // //   return `#${[r, g, b].map((c) => c.toString(16).padStart(2, "0")).join("")}`;
// // // // }

// // // // class EmailService {
// // // //   async sendSubscriptionExpiringEmail(
// // // //     toEmail: string,
// // // //     companyName: string,
// // // //     daysRemaining: number,
// // // //     expiresOn: Date,
// // // //     primaryColor?: string | null,
// // // //   ): Promise<void> {
// // // //     if (!client || !RESEND_FROM_EMAIL) {
// // // //       throw new Error(
// // // //         "Resend not configured - set RESEND_API_KEY and RESEND_FROM_EMAIL",
// // // //       );
// // // //     }

// // // //     const expiryDateLabel = expiresOn.toLocaleDateString("en-IN", {
// // // //       day: "2-digit",
// // // //       month: "long",
// // // //       year: "numeric",
// // // //     });
// // // //     const urgency =
// // // //       daysRemaining <= 1
// // // //         ? "expires tomorrow"
// // // //         : `expires in ${daysRemaining} days`;

// // // //     const html = getTemplate("subscriptionExpiring")({
// // // //       companyName,
// // // //       urgency,
// // // //       expiryDateLabel,
// // // //       daysRemaining,
// // // //       primaryColor: primaryColor || "#3E63FF",
// // // //       isUrgent: daysRemaining <= 2,
// // // //     });

// // // //     await client.emails.send({
// // // //       from: RESEND_FROM_EMAIL,
// // // //       to: toEmail,
// // // //       subject: `Your GameOn subscription ${urgency}`,
// // // //       html,
// // // //     });
// // // //   }

// // // //   async sendTestEmail(toEmail: string): Promise<void> {
// // // //     if (!client || !RESEND_FROM_EMAIL) {
// // // //       throw new Error(
// // // //         "Resend not configured - set RESEND_API_KEY and RESEND_FROM_EMAIL",
// // // //       );
// // // //     }

// // // //     const html = getTemplate("subscriptionExpiring")({
// // // //       companyName: "Test Company",
// // // //       urgency: "expires in 5 days",
// // // //       expiryDateLabel: new Date(
// // // //         Date.now() + 5 * 24 * 60 * 60 * 1000,
// // // //       ).toLocaleDateString("en-IN", {
// // // //         day: "2-digit",
// // // //         month: "long",
// // // //         year: "numeric",
// // // //       }),
// // // //       daysRemaining: 5,
// // // //       primaryColor: "#3E63FF",
// // // //       isUrgent: false,
// // // //     });

// // // //     await client.emails.send({
// // // //       from: RESEND_FROM_EMAIL,
// // // //       to: toEmail,
// // // //       subject: "[TEST] Your GameOn subscription expires in 5 days",
// // // //       html,
// // // //     });
// // // //   }

// // // //   async sendEODReportEmail(
// // // //     toEmails: string[],
// // // //     data: {
// // // //       tenantName: string;
// // // //       tenantLogoUrl?: string | null;
// // // //       primaryColor?: string | null;
// // // //       dateLabel: string;
// // // //       branchLabel: string;
// // // //       managerName?: string | null;
// // // //       subjectDateLabel: string;
// // // //       sendTimeLabel: string;
// // // //       totalSaleAmount: string;
// // // //       grossSaleAmount?: string;
// // // //       hasGrossDifference?: boolean;
// // // //       cashAmount?: string | null;
// // // //       upiAmount?: string | null;
// // // //       cardAmount?: string | null;
// // // //       appAmount?: string | null;
// // // //       otherAmount?: string | null;
// // // //       cashPct?: number;
// // // //       upiPct?: number;
// // // //       cardPct?: number;
// // // //       appPct?: number;
// // // //       otherPct?: number;
// // // //       hasReversal: boolean;
// // // //       reversalAmount?: string;
// // // //       reversalCount?: number;
// // // //       hasGameReversal?: boolean;
// // // //       gameReversalAmount?: string;
// // // //       gameReversalCount?: number;
// // // //       gameReversalPlural?: boolean;
// // // //       hasDirectSale?: boolean;
// // // //       inventoryAmount?: string | null;
// // // //       redemptionAmount?: string | null;
// // // //       reissueAmount?: string | null;
// // // //       // NEW - parties. Were entirely absent from this email before -
// // // //       // buildEmailVars (eodEmail.service.ts) now computes these from
// // // //       // summary.parties, but they ALSO have to be listed here AND in
// // // //       // the explicit getTemplate("eodReport")({...}) call below -
// // // //       // this function builds that object field-by-field, it does NOT
// // // //       // spread `...data`, so anything missing from both of those two
// // // //       // spots silently never reaches the template no matter what
// // // //       // buildEmailVars sends in.
// // // //       hasParties?: boolean;
// // // //       partyCount?: number;
// // // //       partyCardCount?: number;
// // // //       partyRevenueAmount?: string | null;
// // // //       hasVoidedParties?: boolean;
// // // //       partyVoidedCount?: number;
// // // //       hasComparison?: boolean;
// // // //       comparisonUp?: boolean;
// // // //       comparisonPct?: number | null;
// // // //       totalPlays?: number;
// // // //       branchAddress?: string | null;
// // // //       branchPhone?: string | null;
// // // //       supportEmail?: string | null;
// // // //       website?: string | null;
// // // //       pdfBuffer: Buffer;
// // // //       pdfFileName: string;
// // // //     },
// // // //   ): Promise<void> {
// // // //     if (!client || !RESEND_FROM_EMAIL) {
// // // //       throw new Error(
// // // //         "Resend not configured - set RESEND_API_KEY and RESEND_FROM_EMAIL",
// // // //       );
// // // //     }
// // // //     if (!toEmails.length) {
// // // //       throw new Error("At least one recipient email is required");
// // // //     }

// // // //     const primaryColor = data.primaryColor || "#3E63FF";
// // // //     const html = getTemplate("eodReport")({
// // // //       tenantName: data.tenantName,
// // // //       tenantLogoUrl: data.tenantLogoUrl,
// // // //       tenantInitial: (data.tenantName || "G")[0].toUpperCase(),
// // // //       primaryColor,
// // // //       primaryColorDark: darkenColor(primaryColor, 0.28),
// // // //       dateLabel: data.dateLabel,
// // // //       branchLabel: data.branchLabel,
// // // //       managerName: data.managerName,
// // // //       sendTimeLabel: data.sendTimeLabel,
// // // //       totalSaleAmount: data.totalSaleAmount,
// // // //       grossSaleAmount: data.grossSaleAmount,
// // // //       hasGrossDifference: data.hasGrossDifference,
// // // //       hasModeBreakdown: !!(
// // // //         data.cashAmount ||
// // // //         data.upiAmount ||
// // // //         data.cardAmount ||
// // // //         data.appAmount ||
// // // //         data.otherAmount
// // // //       ),
// // // //       cashAmount: data.cashAmount,
// // // //       upiAmount: data.upiAmount,
// // // //       cardAmount: data.cardAmount,
// // // //       appAmount: data.appAmount,
// // // //       otherAmount: data.otherAmount,
// // // //       cashPct: data.cashPct,
// // // //       upiPct: data.upiPct,
// // // //       cardPct: data.cardPct,
// // // //       appPct: data.appPct,
// // // //       otherPct: data.otherPct,
// // // //       hasReversal: data.hasReversal,
// // // //       reversalAmount: data.reversalAmount,
// // // //       reversalCount: data.reversalCount,
// // // //       reversalPlural: (data.reversalCount ?? 0) !== 1,
// // // //       hasGameReversal: data.hasGameReversal,
// // // //       gameReversalAmount: data.gameReversalAmount,
// // // //       gameReversalCount: data.gameReversalCount,
// // // //       gameReversalPlural: data.gameReversalPlural,
// // // //       hasDirectSale: data.hasDirectSale,
// // // //       inventoryAmount: data.inventoryAmount,
// // // //       redemptionAmount: data.redemptionAmount,
// // // //       reissueAmount: data.reissueAmount,
// // // //       hasParties: data.hasParties,
// // // //       partyCount: data.partyCount,
// // // //       partyCardCount: data.partyCardCount,
// // // //       partyRevenueAmount: data.partyRevenueAmount,
// // // //       hasVoidedParties: data.hasVoidedParties,
// // // //       partyVoidedCount: data.partyVoidedCount,
// // // //       hasComparison: data.hasComparison,
// // // //       comparisonUp: data.comparisonUp,
// // // //       comparisonPct: data.comparisonPct,
// // // //       totalPlays: data.totalPlays,
// // // //       branchAddress: data.branchAddress,
// // // //       branchPhone: data.branchPhone,
// // // //       supportEmail: data.supportEmail,
// // // //       website: data.website,
// // // //       websiteLabel: data.website?.replace(/^https?:\/\//, ""),
// // // //     });

// // // //     await client.emails.send({
// // // //       from: RESEND_FROM_EMAIL,
// // // //       to: toEmails,
// // // //       subject: `Daily Sale Report — ${data.branchLabel} — ${data.subjectDateLabel}`,
// // // //       html,
// // // //       attachments: [
// // // //         {
// // // //           filename: data.pdfFileName,
// // // //           content: data.pdfBuffer.toString("base64"),
// // // //         },
// // // //       ],
// // // //     });
// // // //   }

// // // //   // The Cash Drawer Daily Report email.
// // // //   async sendCashDrawerReportEmail(
// // // //     toEmails: string[],
// // // //     data: {
// // // //       tenantName: string;
// // // //       tenantLogoUrl?: string | null;
// // // //       primaryColor?: string | null;
// // // //       dateLabel: string;
// // // //       branchLabel: string;
// // // //       subjectDateLabel: string;
// // // //       sendTimeLabel: string;
// // // //       openingMain: number | null;
// // // //       closingMain: number | null;
// // // //       openingPetty: number | null;
// // // //       closingPetty: number | null;
// // // //       cashSalesTotal: number;
// // // //       // NEW (Phase E) - breakdown of today's cash sales by source
// // // //       // (card recharges/reissues, direct sales, party/booking
// // // //       // payments) - optional, shown as one brief line only when
// // // //       // there's more than one source; full detail is in the PDF.
// // // //       cashSalesBySource?: {
// // // //         sourceType: string;
// // // //         label: string;
// // // //         amount: number;
// // // //       }[];
// // // //       expensesFromMain: number;
// // // //       expensesFromPetty: number;
// // // //       transferredToPetty: number;
// // // //       isClosed: boolean;
// // // //       varianceMain: number | null;
// // // //       variancePetty: number | null;
// // // //       hasVariance: boolean;
// // // //       // NEW - genuinely the itemized expense rows (time, which
// // // //       // account, reason, who logged it, amount), rendered as a table
// // // //       // in the email body and matched 1:1 in the attached PDF below.
// // // //       expenseEntries?: {
// // // //         time: Date | string;
// // // //         account: "main" | "petty";
// // // //         amount: number;
// // // //         note: string;
// // // //         performedByName: string;
// // // //       }[];
// // // //       supportEmail?: string | null;
// // // //       website?: string | null;
// // // //       // NEW - optional, since any caller without a built PDF can
// // // //       // still send the plain summary email.
// // // //       pdfBuffer?: Buffer;
// // // //       pdfFileName?: string;
// // // //     },
// // // //   ): Promise<void> {
// // // //     if (!client || !RESEND_FROM_EMAIL) {
// // // //       throw new Error(
// // // //         "Resend not configured - set RESEND_API_KEY and RESEND_FROM_EMAIL",
// // // //       );
// // // //     }
// // // //     if (!toEmails.length) {
// // // //       throw new Error("At least one recipient email is required");
// // // //     }

// // // //     const primaryColor = data.primaryColor || "#3E63FF";
// // // //     const fmt = (n: number | null) =>
// // // //       n == null ? "—" : n.toLocaleString("en-IN", { minimumFractionDigits: 2 });

// // // //     const netMain =
// // // //       data.closingMain != null && data.openingMain != null
// // // //         ? data.closingMain - data.openingMain
// // // //         : null;
// // // //     const netPetty =
// // // //       data.closingPetty != null && data.openingPetty != null
// // // //         ? data.closingPetty - data.openingPetty
// // // //         : null;

// // // //     // NEW - genuinely builds the Handlebars-ready expense rows (time
// // // //     // formatted in IST, a readable account label, amount formatted)
// // // //     // for the itemized table added to the template above.
// // // //     const entries = data.expenseEntries ?? [];
// // // //     const expenses = entries.map((e) => ({
// // // //       timeLabel: new Date(e.time).toLocaleTimeString("en-IN", {
// // // //         hour: "2-digit",
// // // //         minute: "2-digit",
// // // //         timeZone: "Asia/Kolkata",
// // // //       }),
// // // //       isMain: e.account === "main",
// // // //       accountLabel: e.account === "main" ? "Main" : "Petty",
// // // //       note: e.note,
// // // //       performedByName: e.performedByName,
// // // //       amount: fmt(e.amount),
// // // //     }));
// // // //     const totalExpenses = entries.reduce((s, e) => s + e.amount, 0);

// // // //     // NEW (Phase E) - one brief "from: X · Y · Z" line, only when
// // // //     // cash came from more than one source today - a branch that only
// // // //     // ever takes card recharges in cash gains nothing from a line
// // // //     // that would just repeat the Cash Sales figure above it.
// // // //     const bySource = data.cashSalesBySource ?? [];
// // // //     const hasCashSalesBreakdown = bySource.length > 1;
// // // //     const cashSalesBreakdownLine = hasCashSalesBreakdown
// // // //       ? bySource.map((s) => `${s.label} ${fmt(s.amount)}`).join("  •  ")
// // // //       : null;

// // // //     const html = getTemplate("cashDrawerReport")({
// // // //       tenantName: data.tenantName,
// // // //       tenantLogoUrl: data.tenantLogoUrl,
// // // //       tenantInitial: (data.tenantName || "G")[0].toUpperCase(),
// // // //       primaryColor,
// // // //       primaryColorDark: darkenColor(primaryColor, 0.28),
// // // //       dateLabel: data.dateLabel,
// // // //       branchLabel: data.branchLabel,
// // // //       sendTimeLabel: data.sendTimeLabel,
// // // //       openingMain: fmt(data.openingMain),
// // // //       closingMain: fmt(data.closingMain),
// // // //       openingPetty: fmt(data.openingPetty),
// // // //       closingPetty: fmt(data.closingPetty),
// // // //       cashSalesTotal: fmt(data.cashSalesTotal),
// // // //       hasCashSalesBreakdown,
// // // //       cashSalesBreakdownLine,
// // // //       expensesFromMain: fmt(data.expensesFromMain),
// // // //       expensesFromPetty: fmt(data.expensesFromPetty),
// // // //       transferredToPetty: fmt(data.transferredToPetty),
// // // //       isClosed: data.isClosed,
// // // //       hasVariance: data.hasVariance,
// // // //       varianceMain:
// // // //         data.varianceMain != null ? fmt(Math.abs(data.varianceMain)) : null,
// // // //       variancePetty:
// // // //         data.variancePetty != null ? fmt(Math.abs(data.variancePetty)) : null,
// // // //       varianceMainIsShort: (data.varianceMain ?? 0) < 0,
// // // //       variancePettyIsShort: (data.variancePetty ?? 0) < 0,
// // // //       netMain: netMain != null ? fmt(Math.abs(netMain)) : null,
// // // //       netMainIsPositive: (netMain ?? 0) >= 0,
// // // //       netPetty: netPetty != null ? fmt(Math.abs(netPetty)) : null,
// // // //       netPettyIsPositive: (netPetty ?? 0) >= 0,
// // // //       // NEW
// // // //       hasExpenses: entries.length > 0,
// // // //       expenseCount: entries.length,
// // // //       expenses,
// // // //       totalExpenses: fmt(totalExpenses),
// // // //       supportEmail: data.supportEmail,
// // // //       website: data.website,
// // // //       websiteLabel: data.website?.replace(/^https?:\/\//, ""),
// // // //     });

// // // //     await client.emails.send({
// // // //       from: RESEND_FROM_EMAIL,
// // // //       to: toEmails,
// // // //       subject: `Cash Drawer Report — ${data.branchLabel} — ${data.subjectDateLabel}`,
// // // //       html,
// // // //       // NEW - attached only when a PDF was actually built.
// // // //       ...(data.pdfBuffer && data.pdfFileName
// // // //         ? {
// // // //             attachments: [
// // // //               {
// // // //                 filename: data.pdfFileName,
// // // //                 content: data.pdfBuffer.toString("base64"),
// // // //               },
// // // //             ],
// // // //           }
// // // //         : {}),
// // // //     });
// // // //   }
// // // // }

// // // // export default new EmailService();

// // // import { Resend } from "resend";
// // // import Handlebars from "handlebars";
// // // import fs from "fs";
// // // import path from "path";

// // // const RESEND_API_KEY = process.env.RESEND_API_KEY;
// // // const RESEND_FROM_EMAIL = process.env.RESEND_FROM_EMAIL;

// // // const client = RESEND_API_KEY ? new Resend(RESEND_API_KEY) : null;

// // // function getTemplate(name: string): HandlebarsTemplateDelegate {
// // //   const filePath = path.join(__dirname, "../templates", `${name}.hbs`);
// // //   const source = fs.readFileSync(filePath, "utf-8");
// // //   return Handlebars.compile(source);
// // // }

// // // function darkenColor(hex: string, amount = 0.25): string {
// // //   const m = hex.replace("#", "");
// // //   const bigint = parseInt(m, 16);
// // //   if (isNaN(bigint)) return hex;
// // //   const r = Math.round(((bigint >> 16) & 255) * (1 - amount));
// // //   const g = Math.round(((bigint >> 8) & 255) * (1 - amount));
// // //   const b = Math.round((bigint & 255) * (1 - amount));
// // //   return `#${[r, g, b].map((c) => c.toString(16).padStart(2, "0")).join("")}`;
// // // }

// // // class EmailService {
// // //   async sendSubscriptionExpiringEmail(
// // //     toEmail: string,
// // //     companyName: string,
// // //     daysRemaining: number,
// // //     expiresOn: Date,
// // //     primaryColor?: string | null,
// // //   ): Promise<void> {
// // //     if (!client || !RESEND_FROM_EMAIL) {
// // //       throw new Error(
// // //         "Resend not configured - set RESEND_API_KEY and RESEND_FROM_EMAIL",
// // //       );
// // //     }

// // //     const expiryDateLabel = expiresOn.toLocaleDateString("en-IN", {
// // //       day: "2-digit",
// // //       month: "long",
// // //       year: "numeric",
// // //     });
// // //     const urgency =
// // //       daysRemaining <= 1
// // //         ? "expires tomorrow"
// // //         : `expires in ${daysRemaining} days`;

// // //     const html = getTemplate("subscriptionExpiring")({
// // //       companyName,
// // //       urgency,
// // //       expiryDateLabel,
// // //       daysRemaining,
// // //       primaryColor: primaryColor || "#3E63FF",
// // //       isUrgent: daysRemaining <= 2,
// // //     });

// // //     await client.emails.send({
// // //       from: RESEND_FROM_EMAIL,
// // //       to: toEmail,
// // //       subject: `Your GameOn subscription ${urgency}`,
// // //       html,
// // //     });
// // //   }

// // //   async sendTestEmail(toEmail: string): Promise<void> {
// // //     if (!client || !RESEND_FROM_EMAIL) {
// // //       throw new Error(
// // //         "Resend not configured - set RESEND_API_KEY and RESEND_FROM_EMAIL",
// // //       );
// // //     }

// // //     const html = getTemplate("subscriptionExpiring")({
// // //       companyName: "Test Company",
// // //       urgency: "expires in 5 days",
// // //       expiryDateLabel: new Date(
// // //         Date.now() + 5 * 24 * 60 * 60 * 1000,
// // //       ).toLocaleDateString("en-IN", {
// // //         day: "2-digit",
// // //         month: "long",
// // //         year: "numeric",
// // //       }),
// // //       daysRemaining: 5,
// // //       primaryColor: "#3E63FF",
// // //       isUrgent: false,
// // //     });

// // //     await client.emails.send({
// // //       from: RESEND_FROM_EMAIL,
// // //       to: toEmail,
// // //       subject: "[TEST] Your GameOn subscription expires in 5 days",
// // //       html,
// // //     });
// // //   }

// // //   async sendEODReportEmail(
// // //     toEmails: string[],
// // //     data: {
// // //       tenantName: string;
// // //       tenantLogoUrl?: string | null;
// // //       primaryColor?: string | null;
// // //       dateLabel: string;
// // //       branchLabel: string;
// // //       managerName?: string | null;
// // //       subjectDateLabel: string;
// // //       sendTimeLabel: string;
// // //       totalSaleAmount: string;
// // //       grossSaleAmount?: string;
// // //       hasGrossDifference?: boolean;
// // //       cashAmount?: string | null;
// // //       upiAmount?: string | null;
// // //       cardAmount?: string | null;
// // //       appAmount?: string | null;
// // //       otherAmount?: string | null;
// // //       cashPct?: number;
// // //       upiPct?: number;
// // //       cardPct?: number;
// // //       appPct?: number;
// // //       otherPct?: number;
// // //       hasReversal: boolean;
// // //       reversalAmount?: string;
// // //       reversalCount?: number;
// // //       hasGameReversal?: boolean;
// // //       gameReversalAmount?: string;
// // //       gameReversalCount?: number;
// // //       gameReversalPlural?: boolean;
// // //       hasDirectSale?: boolean;
// // //       inventoryAmount?: string | null;
// // //       redemptionAmount?: string | null;
// // //       reissueAmount?: string | null;
// // //       // NEW - parties. Were entirely absent from this email before -
// // //       // buildEmailVars (eodEmail.service.ts) now computes these from
// // //       // summary.parties, but they ALSO have to be listed here AND in
// // //       // the explicit getTemplate("eodReport")({...}) call below -
// // //       // this function builds that object field-by-field, it does NOT
// // //       // spread `...data`, so anything missing from both of those two
// // //       // spots silently never reaches the template no matter what
// // //       // buildEmailVars sends in.
// // //       hasParties?: boolean;
// // //       partyCount?: number;
// // //       partyCardCount?: number;
// // //       partyRevenueAmount?: string | null;
// // //       hasVoidedParties?: boolean;
// // //       partyVoidedCount?: number;
// // //       hasComparison?: boolean;
// // //       comparisonUp?: boolean;
// // //       comparisonPct?: number | null;
// // //       totalPlays?: number;
// // //       branchAddress?: string | null;
// // //       branchPhone?: string | null;
// // //       supportEmail?: string | null;
// // //       website?: string | null;
// // //       pdfBuffer: Buffer;
// // //       pdfFileName: string;
// // //     },
// // //   ): Promise<void> {
// // //     if (!client || !RESEND_FROM_EMAIL) {
// // //       throw new Error(
// // //         "Resend not configured - set RESEND_API_KEY and RESEND_FROM_EMAIL",
// // //       );
// // //     }
// // //     if (!toEmails.length) {
// // //       throw new Error("At least one recipient email is required");
// // //     }

// // //     const primaryColor = data.primaryColor || "#3E63FF";
// // //     const html = getTemplate("eodReport")({
// // //       tenantName: data.tenantName,
// // //       tenantLogoUrl: data.tenantLogoUrl,
// // //       tenantInitial: (data.tenantName || "G")[0].toUpperCase(),
// // //       primaryColor,
// // //       primaryColorDark: darkenColor(primaryColor, 0.28),
// // //       dateLabel: data.dateLabel,
// // //       branchLabel: data.branchLabel,
// // //       managerName: data.managerName,
// // //       sendTimeLabel: data.sendTimeLabel,
// // //       totalSaleAmount: data.totalSaleAmount,
// // //       grossSaleAmount: data.grossSaleAmount,
// // //       hasGrossDifference: data.hasGrossDifference,
// // //       hasModeBreakdown: !!(
// // //         data.cashAmount ||
// // //         data.upiAmount ||
// // //         data.cardAmount ||
// // //         data.appAmount ||
// // //         data.otherAmount
// // //       ),
// // //       cashAmount: data.cashAmount,
// // //       upiAmount: data.upiAmount,
// // //       cardAmount: data.cardAmount,
// // //       appAmount: data.appAmount,
// // //       otherAmount: data.otherAmount,
// // //       cashPct: data.cashPct,
// // //       upiPct: data.upiPct,
// // //       cardPct: data.cardPct,
// // //       appPct: data.appPct,
// // //       otherPct: data.otherPct,
// // //       hasReversal: data.hasReversal,
// // //       reversalAmount: data.reversalAmount,
// // //       reversalCount: data.reversalCount,
// // //       reversalPlural: (data.reversalCount ?? 0) !== 1,
// // //       hasGameReversal: data.hasGameReversal,
// // //       gameReversalAmount: data.gameReversalAmount,
// // //       gameReversalCount: data.gameReversalCount,
// // //       gameReversalPlural: data.gameReversalPlural,
// // //       hasDirectSale: data.hasDirectSale,
// // //       inventoryAmount: data.inventoryAmount,
// // //       redemptionAmount: data.redemptionAmount,
// // //       reissueAmount: data.reissueAmount,
// // //       hasParties: data.hasParties,
// // //       partyCount: data.partyCount,
// // //       partyCardCount: data.partyCardCount,
// // //       partyRevenueAmount: data.partyRevenueAmount,
// // //       hasVoidedParties: data.hasVoidedParties,
// // //       partyVoidedCount: data.partyVoidedCount,
// // //       hasComparison: data.hasComparison,
// // //       comparisonUp: data.comparisonUp,
// // //       comparisonPct: data.comparisonPct,
// // //       totalPlays: data.totalPlays,
// // //       branchAddress: data.branchAddress,
// // //       branchPhone: data.branchPhone,
// // //       supportEmail: data.supportEmail,
// // //       website: data.website,
// // //       websiteLabel: data.website?.replace(/^https?:\/\//, ""),
// // //     });

// // //     await client.emails.send({
// // //       from: RESEND_FROM_EMAIL,
// // //       to: toEmails,
// // //       subject: `Daily Sale Report — ${data.branchLabel} — ${data.subjectDateLabel}`,
// // //       html,
// // //       attachments: [
// // //         {
// // //           filename: data.pdfFileName,
// // //           content: data.pdfBuffer.toString("base64"),
// // //         },
// // //       ],
// // //     });
// // //   }

// // //   // The Cash Drawer Daily Report email.
// // //   async sendCashDrawerReportEmail(
// // //     toEmails: string[],
// // //     data: {
// // //       tenantName: string;
// // //       tenantLogoUrl?: string | null;
// // //       primaryColor?: string | null;
// // //       dateLabel: string;
// // //       branchLabel: string;
// // //       subjectDateLabel: string;
// // //       sendTimeLabel: string;
// // //       openingMain: number | null;
// // //       closingMain: number | null;
// // //       openingPetty: number | null;
// // //       closingPetty: number | null;
// // //       cashSalesTotal: number;
// // //       // NEW (Phase E) - breakdown of today's cash sales by source
// // //       // (card recharges/reissues, direct sales, party/booking
// // //       // payments) - optional, shown as one brief line only when
// // //       // there's more than one source; full detail is in the PDF.
// // //       cashSalesBySource?: {
// // //         sourceType: string;
// // //         label: string;
// // //         amount: number;
// // //       }[];
// // //       expensesFromMain: number;
// // //       expensesFromPetty: number;
// // //       transferredToPetty: number;
// // //       handoverSent?: number;
// // //       handoverReceived?: number;
// // //       handoverReturned?: number;
// // //       isClosed: boolean;
// // //       varianceMain: number | null;
// // //       variancePetty: number | null;
// // //       hasVariance: boolean;
// // //       // NEW - genuinely the itemized expense rows (time, which
// // //       // account, reason, who logged it, amount), rendered as a table
// // //       // in the email body and matched 1:1 in the attached PDF below.
// // //       expenseEntries?: {
// // //         time: Date | string;
// // //         account: "main" | "petty";
// // //         amount: number;
// // //         note: string;
// // //         performedByName: string;
// // //       }[];
// // //       supportEmail?: string | null;
// // //       website?: string | null;
// // //       // NEW - optional, since any caller without a built PDF can
// // //       // still send the plain summary email.
// // //       pdfBuffer?: Buffer;
// // //       pdfFileName?: string;
// // //     },
// // //   ): Promise<void> {
// // //     if (!client || !RESEND_FROM_EMAIL) {
// // //       throw new Error(
// // //         "Resend not configured - set RESEND_API_KEY and RESEND_FROM_EMAIL",
// // //       );
// // //     }
// // //     if (!toEmails.length) {
// // //       throw new Error("At least one recipient email is required");
// // //     }

// // //     const primaryColor = data.primaryColor || "#3E63FF";
// // //     const fmt = (n: number | null) =>
// // //       n == null ? "—" : n.toLocaleString("en-IN", { minimumFractionDigits: 2 });

// // //     const netMain =
// // //       data.closingMain != null && data.openingMain != null
// // //         ? data.closingMain - data.openingMain
// // //         : null;
// // //     const netPetty =
// // //       data.closingPetty != null && data.openingPetty != null
// // //         ? data.closingPetty - data.openingPetty
// // //         : null;

// // //     // NEW - genuinely builds the Handlebars-ready expense rows (time
// // //     // formatted in IST, a readable account label, amount formatted)
// // //     // for the itemized table added to the template above.
// // //     const entries = data.expenseEntries ?? [];
// // //     const expenses = entries.map((e) => ({
// // //       timeLabel: new Date(e.time).toLocaleTimeString("en-IN", {
// // //         hour: "2-digit",
// // //         minute: "2-digit",
// // //         timeZone: "Asia/Kolkata",
// // //       }),
// // //       isMain: e.account === "main",
// // //       accountLabel: e.account === "main" ? "Main" : "Petty",
// // //       note: e.note,
// // //       performedByName: e.performedByName,
// // //       amount: fmt(e.amount),
// // //     }));
// // //     const totalExpenses = entries.reduce((s, e) => s + e.amount, 0);

// // //     // NEW (Phase E) - one brief "from: X · Y · Z" line, only when
// // //     // cash came from more than one source today - a branch that only
// // //     // ever takes card recharges in cash gains nothing from a line
// // //     // that would just repeat the Cash Sales figure above it.
// // //     const bySource = data.cashSalesBySource ?? [];
// // //     const hasCashSalesBreakdown = bySource.length > 1;
// // //     const cashSalesBreakdownLine = hasCashSalesBreakdown
// // //       ? bySource.map((s) => `${s.label} ${fmt(s.amount)}`).join("  •  ")
// // //       : null;

// // //     const html = getTemplate("cashDrawerReport")({
// // //       tenantName: data.tenantName,
// // //       tenantLogoUrl: data.tenantLogoUrl,
// // //       tenantInitial: (data.tenantName || "G")[0].toUpperCase(),
// // //       primaryColor,
// // //       primaryColorDark: darkenColor(primaryColor, 0.28),
// // //       dateLabel: data.dateLabel,
// // //       branchLabel: data.branchLabel,
// // //       sendTimeLabel: data.sendTimeLabel,
// // //       openingMain: fmt(data.openingMain),
// // //       closingMain: fmt(data.closingMain),
// // //       openingPetty: fmt(data.openingPetty),
// // //       closingPetty: fmt(data.closingPetty),
// // //       cashSalesTotal: fmt(data.cashSalesTotal),
// // //       hasCashSalesBreakdown,
// // //       cashSalesBreakdownLine,
// // //       expensesFromMain: fmt(data.expensesFromMain),
// // //       expensesFromPetty: fmt(data.expensesFromPetty),
// // //       transferredToPetty: fmt(data.transferredToPetty),
// // //       hasHandover:
// // //         (data.handoverSent ?? 0) > 0 ||
// // //         (data.handoverReceived ?? 0) > 0 ||
// // //         (data.handoverReturned ?? 0) > 0,
// // //       handoverSent:
// // //         (data.handoverSent ?? 0) > 0 ? fmt(data.handoverSent!) : null,
// // //       handoverReceived:
// // //         (data.handoverReceived ?? 0) > 0 ? fmt(data.handoverReceived!) : null,
// // //       handoverReturned:
// // //         (data.handoverReturned ?? 0) > 0 ? fmt(data.handoverReturned!) : null,
// // //       isClosed: data.isClosed,
// // //       hasVariance: data.hasVariance,
// // //       varianceMain:
// // //         data.varianceMain != null ? fmt(Math.abs(data.varianceMain)) : null,
// // //       variancePetty:
// // //         data.variancePetty != null ? fmt(Math.abs(data.variancePetty)) : null,
// // //       varianceMainIsShort: (data.varianceMain ?? 0) < 0,
// // //       variancePettyIsShort: (data.variancePetty ?? 0) < 0,
// // //       netMain: netMain != null ? fmt(Math.abs(netMain)) : null,
// // //       netMainIsPositive: (netMain ?? 0) >= 0,
// // //       netPetty: netPetty != null ? fmt(Math.abs(netPetty)) : null,
// // //       netPettyIsPositive: (netPetty ?? 0) >= 0,
// // //       // NEW
// // //       hasExpenses: entries.length > 0,
// // //       expenseCount: entries.length,
// // //       expenses,
// // //       totalExpenses: fmt(totalExpenses),
// // //       supportEmail: data.supportEmail,
// // //       website: data.website,
// // //       websiteLabel: data.website?.replace(/^https?:\/\//, ""),
// // //     });

// // //     await client.emails.send({
// // //       from: RESEND_FROM_EMAIL,
// // //       to: toEmails,
// // //       subject: `Cash Drawer Report — ${data.branchLabel} — ${data.subjectDateLabel}`,
// // //       html,
// // //       // NEW - attached only when a PDF was actually built.
// // //       ...(data.pdfBuffer && data.pdfFileName
// // //         ? {
// // //             attachments: [
// // //               {
// // //                 filename: data.pdfFileName,
// // //                 content: data.pdfBuffer.toString("base64"),
// // //               },
// // //             ],
// // //           }
// // //         : {}),
// // //     });
// // //   }
// // // }

// // // export default new EmailService();

// // // import { Resend } from "resend";
// // // import Handlebars from "handlebars";
// // // import fs from "fs";
// // // import path from "path";

// // // const RESEND_API_KEY = process.env.RESEND_API_KEY;
// // // const RESEND_FROM_EMAIL = process.env.RESEND_FROM_EMAIL;

// // // const client = RESEND_API_KEY ? new Resend(RESEND_API_KEY) : null;

// // // function getTemplate(name: string): HandlebarsTemplateDelegate {
// // //   const filePath = path.join(__dirname, "../templates", `${name}.hbs`);
// // //   const source = fs.readFileSync(filePath, "utf-8");
// // //   return Handlebars.compile(source);
// // // }

// // // function darkenColor(hex: string, amount = 0.25): string {
// // //   const m = hex.replace("#", "");
// // //   const bigint = parseInt(m, 16);
// // //   if (isNaN(bigint)) return hex;
// // //   const r = Math.round(((bigint >> 16) & 255) * (1 - amount));
// // //   const g = Math.round(((bigint >> 8) & 255) * (1 - amount));
// // //   const b = Math.round((bigint & 255) * (1 - amount));
// // //   return `#${[r, g, b].map((c) => c.toString(16).padStart(2, "0")).join("")}`;
// // // }

// // // class EmailService {
// // //   async sendSubscriptionExpiringEmail(
// // //     toEmail: string,
// // //     companyName: string,
// // //     daysRemaining: number,
// // //     expiresOn: Date,
// // //     primaryColor?: string | null,
// // //   ): Promise<void> {
// // //     if (!client || !RESEND_FROM_EMAIL) {
// // //       throw new Error(
// // //         "Resend not configured - set RESEND_API_KEY and RESEND_FROM_EMAIL",
// // //       );
// // //     }

// // //     const expiryDateLabel = expiresOn.toLocaleDateString("en-IN", {
// // //       day: "2-digit",
// // //       month: "long",
// // //       year: "numeric",
// // //     });
// // //     const urgency =
// // //       daysRemaining <= 1
// // //         ? "expires tomorrow"
// // //         : `expires in ${daysRemaining} days`;

// // //     const html = getTemplate("subscriptionExpiring")({
// // //       companyName,
// // //       urgency,
// // //       expiryDateLabel,
// // //       daysRemaining,
// // //       primaryColor: primaryColor || "#3E63FF",
// // //       isUrgent: daysRemaining <= 2,
// // //     });

// // //     await client.emails.send({
// // //       from: RESEND_FROM_EMAIL,
// // //       to: toEmail,
// // //       subject: `Your GameOn subscription ${urgency}`,
// // //       html,
// // //     });
// // //   }

// // //   async sendTestEmail(toEmail: string): Promise<void> {
// // //     if (!client || !RESEND_FROM_EMAIL) {
// // //       throw new Error(
// // //         "Resend not configured - set RESEND_API_KEY and RESEND_FROM_EMAIL",
// // //       );
// // //     }

// // //     const html = getTemplate("subscriptionExpiring")({
// // //       companyName: "Test Company",
// // //       urgency: "expires in 5 days",
// // //       expiryDateLabel: new Date(
// // //         Date.now() + 5 * 24 * 60 * 60 * 1000,
// // //       ).toLocaleDateString("en-IN", {
// // //         day: "2-digit",
// // //         month: "long",
// // //         year: "numeric",
// // //       }),
// // //       daysRemaining: 5,
// // //       primaryColor: "#3E63FF",
// // //       isUrgent: false,
// // //     });

// // //     await client.emails.send({
// // //       from: RESEND_FROM_EMAIL,
// // //       to: toEmail,
// // //       subject: "[TEST] Your GameOn subscription expires in 5 days",
// // //       html,
// // //     });
// // //   }

// // //   async sendEODReportEmail(
// // //     toEmails: string[],
// // //     data: {
// // //       tenantName: string;
// // //       tenantLogoUrl?: string | null;
// // //       primaryColor?: string | null;
// // //       dateLabel: string;
// // //       branchLabel: string;
// // //       managerName?: string | null;
// // //       subjectDateLabel: string;
// // //       sendTimeLabel: string;
// // //       totalSaleAmount: string;
// // //       grossSaleAmount?: string;
// // //       hasGrossDifference?: boolean;
// // //       cashAmount?: string | null;
// // //       upiAmount?: string | null;
// // //       cardAmount?: string | null;
// // //       appAmount?: string | null;
// // //       otherAmount?: string | null;
// // //       cashPct?: number;
// // //       upiPct?: number;
// // //       cardPct?: number;
// // //       appPct?: number;
// // //       otherPct?: number;
// // //       hasReversal: boolean;
// // //       reversalAmount?: string;
// // //       reversalCount?: number;
// // //       hasGameReversal?: boolean;
// // //       gameReversalAmount?: string;
// // //       gameReversalCount?: number;
// // //       gameReversalPlural?: boolean;
// // //       hasDirectSale?: boolean;
// // //       inventoryAmount?: string | null;
// // //       redemptionAmount?: string | null;
// // //       reissueAmount?: string | null;
// // //       // NEW - parties. Were entirely absent from this email before -
// // //       // buildEmailVars (eodEmail.service.ts) now computes these from
// // //       // summary.parties, but they ALSO have to be listed here AND in
// // //       // the explicit getTemplate("eodReport")({...}) call below -
// // //       // this function builds that object field-by-field, it does NOT
// // //       // spread `...data`, so anything missing from both of those two
// // //       // spots silently never reaches the template no matter what
// // //       // buildEmailVars sends in.
// // //       hasParties?: boolean;
// // //       partyCount?: number;
// // //       partyCardCount?: number;
// // //       partyRevenueAmount?: string | null;
// // //       hasVoidedParties?: boolean;
// // //       partyVoidedCount?: number;
// // //       hasComparison?: boolean;
// // //       comparisonUp?: boolean;
// // //       comparisonPct?: number | null;
// // //       totalPlays?: number;
// // //       branchAddress?: string | null;
// // //       branchPhone?: string | null;
// // //       supportEmail?: string | null;
// // //       website?: string | null;
// // //       pdfBuffer: Buffer;
// // //       pdfFileName: string;
// // //     },
// // //   ): Promise<void> {
// // //     if (!client || !RESEND_FROM_EMAIL) {
// // //       throw new Error(
// // //         "Resend not configured - set RESEND_API_KEY and RESEND_FROM_EMAIL",
// // //       );
// // //     }
// // //     if (!toEmails.length) {
// // //       throw new Error("At least one recipient email is required");
// // //     }

// // //     const primaryColor = data.primaryColor || "#3E63FF";
// // //     const html = getTemplate("eodReport")({
// // //       tenantName: data.tenantName,
// // //       tenantLogoUrl: data.tenantLogoUrl,
// // //       tenantInitial: (data.tenantName || "G")[0].toUpperCase(),
// // //       primaryColor,
// // //       primaryColorDark: darkenColor(primaryColor, 0.28),
// // //       dateLabel: data.dateLabel,
// // //       branchLabel: data.branchLabel,
// // //       managerName: data.managerName,
// // //       sendTimeLabel: data.sendTimeLabel,
// // //       totalSaleAmount: data.totalSaleAmount,
// // //       grossSaleAmount: data.grossSaleAmount,
// // //       hasGrossDifference: data.hasGrossDifference,
// // //       hasModeBreakdown: !!(
// // //         data.cashAmount ||
// // //         data.upiAmount ||
// // //         data.cardAmount ||
// // //         data.appAmount ||
// // //         data.otherAmount
// // //       ),
// // //       cashAmount: data.cashAmount,
// // //       upiAmount: data.upiAmount,
// // //       cardAmount: data.cardAmount,
// // //       appAmount: data.appAmount,
// // //       otherAmount: data.otherAmount,
// // //       cashPct: data.cashPct,
// // //       upiPct: data.upiPct,
// // //       cardPct: data.cardPct,
// // //       appPct: data.appPct,
// // //       otherPct: data.otherPct,
// // //       hasReversal: data.hasReversal,
// // //       reversalAmount: data.reversalAmount,
// // //       reversalCount: data.reversalCount,
// // //       reversalPlural: (data.reversalCount ?? 0) !== 1,
// // //       hasGameReversal: data.hasGameReversal,
// // //       gameReversalAmount: data.gameReversalAmount,
// // //       gameReversalCount: data.gameReversalCount,
// // //       gameReversalPlural: data.gameReversalPlural,
// // //       hasDirectSale: data.hasDirectSale,
// // //       inventoryAmount: data.inventoryAmount,
// // //       redemptionAmount: data.redemptionAmount,
// // //       reissueAmount: data.reissueAmount,
// // //       hasParties: data.hasParties,
// // //       partyCount: data.partyCount,
// // //       partyCardCount: data.partyCardCount,
// // //       partyRevenueAmount: data.partyRevenueAmount,
// // //       hasVoidedParties: data.hasVoidedParties,
// // //       partyVoidedCount: data.partyVoidedCount,
// // //       hasComparison: data.hasComparison,
// // //       comparisonUp: data.comparisonUp,
// // //       comparisonPct: data.comparisonPct,
// // //       totalPlays: data.totalPlays,
// // //       branchAddress: data.branchAddress,
// // //       branchPhone: data.branchPhone,
// // //       supportEmail: data.supportEmail,
// // //       website: data.website,
// // //       websiteLabel: data.website?.replace(/^https?:\/\//, ""),
// // //     });

// // //     await client.emails.send({
// // //       from: RESEND_FROM_EMAIL,
// // //       to: toEmails,
// // //       subject: `Daily Sale Report — ${data.branchLabel} — ${data.subjectDateLabel}`,
// // //       html,
// // //       attachments: [
// // //         {
// // //           filename: data.pdfFileName,
// // //           content: data.pdfBuffer.toString("base64"),
// // //         },
// // //       ],
// // //     });
// // //   }

// // //   // The Cash Drawer Daily Report email.
// // //   async sendCashDrawerReportEmail(
// // //     toEmails: string[],
// // //     data: {
// // //       tenantName: string;
// // //       tenantLogoUrl?: string | null;
// // //       primaryColor?: string | null;
// // //       dateLabel: string;
// // //       branchLabel: string;
// // //       subjectDateLabel: string;
// // //       sendTimeLabel: string;
// // //       openingMain: number | null;
// // //       closingMain: number | null;
// // //       openingPetty: number | null;
// // //       closingPetty: number | null;
// // //       cashSalesTotal: number;
// // //       // NEW (Phase E) - breakdown of today's cash sales by source
// // //       // (card recharges/reissues, direct sales, party/booking
// // //       // payments) - optional, shown as one brief line only when
// // //       // there's more than one source; full detail is in the PDF.
// // //       cashSalesBySource?: {
// // //         sourceType: string;
// // //         label: string;
// // //         amount: number;
// // //       }[];
// // //       expensesFromMain: number;
// // //       expensesFromPetty: number;
// // //       transferredToPetty: number;
// // //       isClosed: boolean;
// // //       varianceMain: number | null;
// // //       variancePetty: number | null;
// // //       hasVariance: boolean;
// // //       // NEW - genuinely the itemized expense rows (time, which
// // //       // account, reason, who logged it, amount), rendered as a table
// // //       // in the email body and matched 1:1 in the attached PDF below.
// // //       expenseEntries?: {
// // //         time: Date | string;
// // //         account: "main" | "petty";
// // //         amount: number;
// // //         note: string;
// // //         performedByName: string;
// // //       }[];
// // //       supportEmail?: string | null;
// // //       website?: string | null;
// // //       // NEW - optional, since any caller without a built PDF can
// // //       // still send the plain summary email.
// // //       pdfBuffer?: Buffer;
// // //       pdfFileName?: string;
// // //     },
// // //   ): Promise<void> {
// // //     if (!client || !RESEND_FROM_EMAIL) {
// // //       throw new Error(
// // //         "Resend not configured - set RESEND_API_KEY and RESEND_FROM_EMAIL",
// // //       );
// // //     }
// // //     if (!toEmails.length) {
// // //       throw new Error("At least one recipient email is required");
// // //     }

// // //     const primaryColor = data.primaryColor || "#3E63FF";
// // //     const fmt = (n: number | null) =>
// // //       n == null ? "—" : n.toLocaleString("en-IN", { minimumFractionDigits: 2 });

// // //     const netMain =
// // //       data.closingMain != null && data.openingMain != null
// // //         ? data.closingMain - data.openingMain
// // //         : null;
// // //     const netPetty =
// // //       data.closingPetty != null && data.openingPetty != null
// // //         ? data.closingPetty - data.openingPetty
// // //         : null;

// // //     // NEW - genuinely builds the Handlebars-ready expense rows (time
// // //     // formatted in IST, a readable account label, amount formatted)
// // //     // for the itemized table added to the template above.
// // //     const entries = data.expenseEntries ?? [];
// // //     const expenses = entries.map((e) => ({
// // //       timeLabel: new Date(e.time).toLocaleTimeString("en-IN", {
// // //         hour: "2-digit",
// // //         minute: "2-digit",
// // //         timeZone: "Asia/Kolkata",
// // //       }),
// // //       isMain: e.account === "main",
// // //       accountLabel: e.account === "main" ? "Main" : "Petty",
// // //       note: e.note,
// // //       performedByName: e.performedByName,
// // //       amount: fmt(e.amount),
// // //     }));
// // //     const totalExpenses = entries.reduce((s, e) => s + e.amount, 0);

// // //     // NEW (Phase E) - one brief "from: X · Y · Z" line, only when
// // //     // cash came from more than one source today - a branch that only
// // //     // ever takes card recharges in cash gains nothing from a line
// // //     // that would just repeat the Cash Sales figure above it.
// // //     const bySource = data.cashSalesBySource ?? [];
// // //     const hasCashSalesBreakdown = bySource.length > 1;
// // //     const cashSalesBreakdownLine = hasCashSalesBreakdown
// // //       ? bySource.map((s) => `${s.label} ${fmt(s.amount)}`).join("  •  ")
// // //       : null;

// // //     const html = getTemplate("cashDrawerReport")({
// // //       tenantName: data.tenantName,
// // //       tenantLogoUrl: data.tenantLogoUrl,
// // //       tenantInitial: (data.tenantName || "G")[0].toUpperCase(),
// // //       primaryColor,
// // //       primaryColorDark: darkenColor(primaryColor, 0.28),
// // //       dateLabel: data.dateLabel,
// // //       branchLabel: data.branchLabel,
// // //       sendTimeLabel: data.sendTimeLabel,
// // //       openingMain: fmt(data.openingMain),
// // //       closingMain: fmt(data.closingMain),
// // //       openingPetty: fmt(data.openingPetty),
// // //       closingPetty: fmt(data.closingPetty),
// // //       cashSalesTotal: fmt(data.cashSalesTotal),
// // //       hasCashSalesBreakdown,
// // //       cashSalesBreakdownLine,
// // //       expensesFromMain: fmt(data.expensesFromMain),
// // //       expensesFromPetty: fmt(data.expensesFromPetty),
// // //       transferredToPetty: fmt(data.transferredToPetty),
// // //       isClosed: data.isClosed,
// // //       hasVariance: data.hasVariance,
// // //       varianceMain:
// // //         data.varianceMain != null ? fmt(Math.abs(data.varianceMain)) : null,
// // //       variancePetty:
// // //         data.variancePetty != null ? fmt(Math.abs(data.variancePetty)) : null,
// // //       varianceMainIsShort: (data.varianceMain ?? 0) < 0,
// // //       variancePettyIsShort: (data.variancePetty ?? 0) < 0,
// // //       netMain: netMain != null ? fmt(Math.abs(netMain)) : null,
// // //       netMainIsPositive: (netMain ?? 0) >= 0,
// // //       netPetty: netPetty != null ? fmt(Math.abs(netPetty)) : null,
// // //       netPettyIsPositive: (netPetty ?? 0) >= 0,
// // //       // NEW
// // //       hasExpenses: entries.length > 0,
// // //       expenseCount: entries.length,
// // //       expenses,
// // //       totalExpenses: fmt(totalExpenses),
// // //       supportEmail: data.supportEmail,
// // //       website: data.website,
// // //       websiteLabel: data.website?.replace(/^https?:\/\//, ""),
// // //     });

// // //     await client.emails.send({
// // //       from: RESEND_FROM_EMAIL,
// // //       to: toEmails,
// // //       subject: `Cash Drawer Report — ${data.branchLabel} — ${data.subjectDateLabel}`,
// // //       html,
// // //       // NEW - attached only when a PDF was actually built.
// // //       ...(data.pdfBuffer && data.pdfFileName
// // //         ? {
// // //             attachments: [
// // //               {
// // //                 filename: data.pdfFileName,
// // //                 content: data.pdfBuffer.toString("base64"),
// // //               },
// // //             ],
// // //           }
// // //         : {}),
// // //     });
// // //   }
// // // }

// // // export default new EmailService();

// // import { Resend } from "resend";
// // import Handlebars from "handlebars";
// // import fs from "fs";
// // import path from "path";

// // const RESEND_API_KEY = process.env.RESEND_API_KEY;
// // const RESEND_FROM_EMAIL = process.env.RESEND_FROM_EMAIL;

// // const client = RESEND_API_KEY ? new Resend(RESEND_API_KEY) : null;

// // function getTemplate(name: string): HandlebarsTemplateDelegate {
// //   const filePath = path.join(__dirname, "../templates", `${name}.hbs`);
// //   const source = fs.readFileSync(filePath, "utf-8");
// //   return Handlebars.compile(source);
// // }

// // function darkenColor(hex: string, amount = 0.25): string {
// //   const m = hex.replace("#", "");
// //   const bigint = parseInt(m, 16);
// //   if (isNaN(bigint)) return hex;
// //   const r = Math.round(((bigint >> 16) & 255) * (1 - amount));
// //   const g = Math.round(((bigint >> 8) & 255) * (1 - amount));
// //   const b = Math.round((bigint & 255) * (1 - amount));
// //   return `#${[r, g, b].map((c) => c.toString(16).padStart(2, "0")).join("")}`;
// // }

// // class EmailService {
// //   async sendSubscriptionExpiringEmail(
// //     toEmail: string,
// //     companyName: string,
// //     daysRemaining: number,
// //     expiresOn: Date,
// //     primaryColor?: string | null,
// //   ): Promise<void> {
// //     if (!client || !RESEND_FROM_EMAIL) {
// //       throw new Error(
// //         "Resend not configured - set RESEND_API_KEY and RESEND_FROM_EMAIL",
// //       );
// //     }

// //     const expiryDateLabel = expiresOn.toLocaleDateString("en-IN", {
// //       day: "2-digit",
// //       month: "long",
// //       year: "numeric",
// //     });
// //     const urgency =
// //       daysRemaining <= 1
// //         ? "expires tomorrow"
// //         : `expires in ${daysRemaining} days`;

// //     const html = getTemplate("subscriptionExpiring")({
// //       companyName,
// //       urgency,
// //       expiryDateLabel,
// //       daysRemaining,
// //       primaryColor: primaryColor || "#3E63FF",
// //       isUrgent: daysRemaining <= 2,
// //     });

// //     await client.emails.send({
// //       from: RESEND_FROM_EMAIL,
// //       to: toEmail,
// //       subject: `Your GameOn subscription ${urgency}`,
// //       html,
// //     });
// //   }

// //   async sendTestEmail(toEmail: string): Promise<void> {
// //     if (!client || !RESEND_FROM_EMAIL) {
// //       throw new Error(
// //         "Resend not configured - set RESEND_API_KEY and RESEND_FROM_EMAIL",
// //       );
// //     }

// //     const html = getTemplate("subscriptionExpiring")({
// //       companyName: "Test Company",
// //       urgency: "expires in 5 days",
// //       expiryDateLabel: new Date(
// //         Date.now() + 5 * 24 * 60 * 60 * 1000,
// //       ).toLocaleDateString("en-IN", {
// //         day: "2-digit",
// //         month: "long",
// //         year: "numeric",
// //       }),
// //       daysRemaining: 5,
// //       primaryColor: "#3E63FF",
// //       isUrgent: false,
// //     });

// //     await client.emails.send({
// //       from: RESEND_FROM_EMAIL,
// //       to: toEmail,
// //       subject: "[TEST] Your GameOn subscription expires in 5 days",
// //       html,
// //     });
// //   }

// //   async sendEODReportEmail(
// //     toEmails: string[],
// //     data: {
// //       tenantName: string;
// //       tenantLogoUrl?: string | null;
// //       primaryColor?: string | null;
// //       dateLabel: string;
// //       branchLabel: string;
// //       managerName?: string | null;
// //       subjectDateLabel: string;
// //       sendTimeLabel: string;
// //       totalSaleAmount: string;
// //       grossSaleAmount?: string;
// //       hasGrossDifference?: boolean;
// //       cashAmount?: string | null;
// //       upiAmount?: string | null;
// //       cardAmount?: string | null;
// //       appAmount?: string | null;
// //       otherAmount?: string | null;
// //       cashPct?: number;
// //       upiPct?: number;
// //       cardPct?: number;
// //       appPct?: number;
// //       otherPct?: number;
// //       hasReversal: boolean;
// //       reversalAmount?: string;
// //       reversalCount?: number;
// //       hasGameReversal?: boolean;
// //       gameReversalAmount?: string;
// //       gameReversalCount?: number;
// //       gameReversalPlural?: boolean;
// //       hasDirectSale?: boolean;
// //       inventoryAmount?: string | null;
// //       redemptionAmount?: string | null;
// //       reissueAmount?: string | null;
// //       // NEW - parties. Were entirely absent from this email before -
// //       // buildEmailVars (eodEmail.service.ts) now computes these from
// //       // summary.parties, but they ALSO have to be listed here AND in
// //       // the explicit getTemplate("eodReport")({...}) call below -
// //       // this function builds that object field-by-field, it does NOT
// //       // spread `...data`, so anything missing from both of those two
// //       // spots silently never reaches the template no matter what
// //       // buildEmailVars sends in.
// //       hasParties?: boolean;
// //       partyCount?: number;
// //       partyCardCount?: number;
// //       partyRevenueAmount?: string | null;
// //       hasVoidedParties?: boolean;
// //       partyVoidedCount?: number;
// //       hasComparison?: boolean;
// //       comparisonUp?: boolean;
// //       comparisonPct?: number | null;
// //       totalPlays?: number;
// //       branchAddress?: string | null;
// //       branchPhone?: string | null;
// //       supportEmail?: string | null;
// //       website?: string | null;
// //       pdfBuffer: Buffer;
// //       pdfFileName: string;
// //     },
// //   ): Promise<void> {
// //     if (!client || !RESEND_FROM_EMAIL) {
// //       throw new Error(
// //         "Resend not configured - set RESEND_API_KEY and RESEND_FROM_EMAIL",
// //       );
// //     }
// //     if (!toEmails.length) {
// //       throw new Error("At least one recipient email is required");
// //     }

// //     const primaryColor = data.primaryColor || "#3E63FF";
// //     const html = getTemplate("eodReport")({
// //       tenantName: data.tenantName,
// //       tenantLogoUrl: data.tenantLogoUrl,
// //       tenantInitial: (data.tenantName || "G")[0].toUpperCase(),
// //       primaryColor,
// //       primaryColorDark: darkenColor(primaryColor, 0.28),
// //       dateLabel: data.dateLabel,
// //       branchLabel: data.branchLabel,
// //       managerName: data.managerName,
// //       sendTimeLabel: data.sendTimeLabel,
// //       totalSaleAmount: data.totalSaleAmount,
// //       grossSaleAmount: data.grossSaleAmount,
// //       hasGrossDifference: data.hasGrossDifference,
// //       hasModeBreakdown: !!(
// //         data.cashAmount ||
// //         data.upiAmount ||
// //         data.cardAmount ||
// //         data.appAmount ||
// //         data.otherAmount
// //       ),
// //       cashAmount: data.cashAmount,
// //       upiAmount: data.upiAmount,
// //       cardAmount: data.cardAmount,
// //       appAmount: data.appAmount,
// //       otherAmount: data.otherAmount,
// //       cashPct: data.cashPct,
// //       upiPct: data.upiPct,
// //       cardPct: data.cardPct,
// //       appPct: data.appPct,
// //       otherPct: data.otherPct,
// //       hasReversal: data.hasReversal,
// //       reversalAmount: data.reversalAmount,
// //       reversalCount: data.reversalCount,
// //       reversalPlural: (data.reversalCount ?? 0) !== 1,
// //       hasGameReversal: data.hasGameReversal,
// //       gameReversalAmount: data.gameReversalAmount,
// //       gameReversalCount: data.gameReversalCount,
// //       gameReversalPlural: data.gameReversalPlural,
// //       hasDirectSale: data.hasDirectSale,
// //       inventoryAmount: data.inventoryAmount,
// //       redemptionAmount: data.redemptionAmount,
// //       reissueAmount: data.reissueAmount,
// //       hasParties: data.hasParties,
// //       partyCount: data.partyCount,
// //       partyCardCount: data.partyCardCount,
// //       partyRevenueAmount: data.partyRevenueAmount,
// //       hasVoidedParties: data.hasVoidedParties,
// //       partyVoidedCount: data.partyVoidedCount,
// //       hasComparison: data.hasComparison,
// //       comparisonUp: data.comparisonUp,
// //       comparisonPct: data.comparisonPct,
// //       totalPlays: data.totalPlays,
// //       branchAddress: data.branchAddress,
// //       branchPhone: data.branchPhone,
// //       supportEmail: data.supportEmail,
// //       website: data.website,
// //       websiteLabel: data.website?.replace(/^https?:\/\//, ""),
// //     });

// //     await client.emails.send({
// //       from: RESEND_FROM_EMAIL,
// //       to: toEmails,
// //       subject: `Daily Sale Report — ${data.branchLabel} — ${data.subjectDateLabel}`,
// //       html,
// //       attachments: [
// //         {
// //           filename: data.pdfFileName,
// //           content: data.pdfBuffer.toString("base64"),
// //         },
// //       ],
// //     });
// //   }

// //   // The Cash Drawer Daily Report email.
// //   async sendPeriodicReportEmail(
// //     toEmails: string[],
// //     data: {
// //       tenantName: string;
// //       tenantLogoUrl?: string | null;
// //       primaryColor?: string | null;
// //       title: string;
// //       periodLabel: string;
// //       rangeLabel: string;
// //       branchLabel: string;
// //       values: Record<string, unknown>;
// //       pdfBuffer?: Buffer;
// //       pdfFileName?: string;
// //       supportEmail?: string | null;
// //       website?: string | null;
// //     },
// //   ): Promise<void> {
// //     if (!client || !RESEND_FROM_EMAIL) {
// //       throw new Error(
// //         "Resend not configured - set RESEND_API_KEY and RESEND_FROM_EMAIL",
// //       );
// //     }
// //     if (!toEmails.length) {
// //       throw new Error("At least one recipient email is required");
// //     }
// //     const primaryColor = data.primaryColor || "#3E63FF";
// //     const html = getTemplate("periodicReport")({
// //       tenantName: data.tenantName,
// //       tenantLogoUrl: data.tenantLogoUrl,
// //       tenantInitial: (data.tenantName || "G")[0].toUpperCase(),
// //       primaryColor,
// //       primaryColorDark: darkenColor(primaryColor, 0.28),
// //       title: data.title,
// //       periodLabel: data.periodLabel,
// //       rangeLabel: data.rangeLabel,
// //       branchLabel: data.branchLabel,
// //       hasPdf: !!data.pdfBuffer,
// //       supportEmail: data.supportEmail,
// //       website: data.website,
// //       websiteLabel: data.website?.replace(/^https?:\/\//, ""),
// //       ...data.values,
// //     });
// //     await client.emails.send({
// //       from: RESEND_FROM_EMAIL,
// //       to: toEmails,
// //       subject: `${data.title} — ${data.branchLabel} — ${data.periodLabel}`,
// //       html,
// //       ...(data.pdfBuffer && data.pdfFileName
// //         ? {
// //             attachments: [
// //               {
// //                 filename: data.pdfFileName,
// //                 content: data.pdfBuffer.toString("base64"),
// //               },
// //             ],
// //           }
// //         : {}),
// //     });
// //   }
// //   async sendCashDrawerReportEmail(
// //     toEmails: string[],
// //     data: {
// //       tenantName: string;
// //       tenantLogoUrl?: string | null;
// //       primaryColor?: string | null;
// //       dateLabel: string;
// //       branchLabel: string;
// //       subjectDateLabel: string;
// //       sendTimeLabel: string;
// //       openingMain: number | null;
// //       closingMain: number | null;
// //       openingPetty: number | null;
// //       closingPetty: number | null;
// //       cashSalesTotal: number;
// //       // NEW (Phase E) - breakdown of today's cash sales by source
// //       // (card recharges/reissues, direct sales, party/booking
// //       // payments) - optional, shown as one brief line only when
// //       // there's more than one source; full detail is in the PDF.
// //       cashSalesBySource?: {
// //         sourceType: string;
// //         label: string;
// //         amount: number;
// //       }[];
// //       expensesFromMain: number;
// //       expensesFromPetty: number;
// //       transferredToPetty: number;
// //       handoverSent?: number;
// //       handoverReceived?: number;
// //       handoverReturned?: number;
// //       isClosed: boolean;
// //       varianceMain: number | null;
// //       variancePetty: number | null;
// //       hasVariance: boolean;
// //       // NEW - genuinely the itemized expense rows (time, which
// //       // account, reason, who logged it, amount), rendered as a table
// //       // in the email body and matched 1:1 in the attached PDF below.
// //       expenseEntries?: {
// //         time: Date | string;
// //         account: "main" | "petty";
// //         amount: number;
// //         note: string;
// //         performedByName: string;
// //       }[];
// //       supportEmail?: string | null;
// //       website?: string | null;
// //       // NEW - optional, since any caller without a built PDF can
// //       // still send the plain summary email.
// //       pdfBuffer?: Buffer;
// //       pdfFileName?: string;
// //     },
// //   ): Promise<void> {
// //     if (!client || !RESEND_FROM_EMAIL) {
// //       throw new Error(
// //         "Resend not configured - set RESEND_API_KEY and RESEND_FROM_EMAIL",
// //       );
// //     }
// //     if (!toEmails.length) {
// //       throw new Error("At least one recipient email is required");
// //     }

// //     const primaryColor = data.primaryColor || "#3E63FF";
// //     const fmt = (n: number | null) =>
// //       n == null ? "—" : n.toLocaleString("en-IN", { minimumFractionDigits: 2 });

// //     const netMain =
// //       data.closingMain != null && data.openingMain != null
// //         ? data.closingMain - data.openingMain
// //         : null;
// //     const netPetty =
// //       data.closingPetty != null && data.openingPetty != null
// //         ? data.closingPetty - data.openingPetty
// //         : null;

// //     // NEW - genuinely builds the Handlebars-ready expense rows (time
// //     // formatted in IST, a readable account label, amount formatted)
// //     // for the itemized table added to the template above.
// //     const entries = data.expenseEntries ?? [];
// //     const expenses = entries.map((e) => ({
// //       timeLabel: new Date(e.time).toLocaleTimeString("en-IN", {
// //         hour: "2-digit",
// //         minute: "2-digit",
// //         timeZone: "Asia/Kolkata",
// //       }),
// //       isMain: e.account === "main",
// //       accountLabel: e.account === "main" ? "Main" : "Petty",
// //       note: e.note,
// //       performedByName: e.performedByName,
// //       amount: fmt(e.amount),
// //     }));
// //     const totalExpenses = entries.reduce((s, e) => s + e.amount, 0);

// //     // NEW (Phase E) - one brief "from: X · Y · Z" line, only when
// //     // cash came from more than one source today - a branch that only
// //     // ever takes card recharges in cash gains nothing from a line
// //     // that would just repeat the Cash Sales figure above it.
// //     const bySource = data.cashSalesBySource ?? [];
// //     const hasCashSalesBreakdown = bySource.length > 1;
// //     const cashSalesBreakdownLine = hasCashSalesBreakdown
// //       ? bySource.map((s) => `${s.label} ${fmt(s.amount)}`).join("  •  ")
// //       : null;

// //     const html = getTemplate("cashDrawerReport")({
// //       tenantName: data.tenantName,
// //       tenantLogoUrl: data.tenantLogoUrl,
// //       tenantInitial: (data.tenantName || "G")[0].toUpperCase(),
// //       primaryColor,
// //       primaryColorDark: darkenColor(primaryColor, 0.28),
// //       dateLabel: data.dateLabel,
// //       branchLabel: data.branchLabel,
// //       sendTimeLabel: data.sendTimeLabel,
// //       openingMain: fmt(data.openingMain),
// //       closingMain: fmt(data.closingMain),
// //       openingPetty: fmt(data.openingPetty),
// //       closingPetty: fmt(data.closingPetty),
// //       cashSalesTotal: fmt(data.cashSalesTotal),
// //       hasCashSalesBreakdown,
// //       cashSalesBreakdownLine,
// //       expensesFromMain: fmt(data.expensesFromMain),
// //       expensesFromPetty: fmt(data.expensesFromPetty),
// //       transferredToPetty: fmt(data.transferredToPetty),
// //       hasHandover:
// //         (data.handoverSent ?? 0) > 0 ||
// //         (data.handoverReceived ?? 0) > 0 ||
// //         (data.handoverReturned ?? 0) > 0,
// //       handoverSent:
// //         (data.handoverSent ?? 0) > 0 ? fmt(data.handoverSent!) : null,
// //       handoverReceived:
// //         (data.handoverReceived ?? 0) > 0 ? fmt(data.handoverReceived!) : null,
// //       handoverReturned:
// //         (data.handoverReturned ?? 0) > 0 ? fmt(data.handoverReturned!) : null,
// //       isClosed: data.isClosed,
// //       hasVariance: data.hasVariance,
// //       varianceMain:
// //         data.varianceMain != null ? fmt(Math.abs(data.varianceMain)) : null,
// //       variancePetty:
// //         data.variancePetty != null ? fmt(Math.abs(data.variancePetty)) : null,
// //       varianceMainIsShort: (data.varianceMain ?? 0) < 0,
// //       variancePettyIsShort: (data.variancePetty ?? 0) < 0,
// //       netMain: netMain != null ? fmt(Math.abs(netMain)) : null,
// //       netMainIsPositive: (netMain ?? 0) >= 0,
// //       netPetty: netPetty != null ? fmt(Math.abs(netPetty)) : null,
// //       netPettyIsPositive: (netPetty ?? 0) >= 0,
// //       // NEW
// //       hasExpenses: entries.length > 0,
// //       expenseCount: entries.length,
// //       expenses,
// //       totalExpenses: fmt(totalExpenses),
// //       supportEmail: data.supportEmail,
// //       website: data.website,
// //       websiteLabel: data.website?.replace(/^https?:\/\//, ""),
// //     });

// //     await client.emails.send({
// //       from: RESEND_FROM_EMAIL,
// //       to: toEmails,
// //       subject: `Cash Drawer Report — ${data.branchLabel} — ${data.subjectDateLabel}`,
// //       html,
// //       // NEW - attached only when a PDF was actually built.
// //       ...(data.pdfBuffer && data.pdfFileName
// //         ? {
// //             attachments: [
// //               {
// //                 filename: data.pdfFileName,
// //                 content: data.pdfBuffer.toString("base64"),
// //               },
// //             ],
// //           }
// //         : {}),
// //     });
// //   }
// // }

// // export default new EmailService();

// // import { Resend } from "resend";
// // import Handlebars from "handlebars";
// // import fs from "fs";
// // import path from "path";

// // const RESEND_API_KEY = process.env.RESEND_API_KEY;
// // const RESEND_FROM_EMAIL = process.env.RESEND_FROM_EMAIL;

// // const client = RESEND_API_KEY ? new Resend(RESEND_API_KEY) : null;

// // function getTemplate(name: string): HandlebarsTemplateDelegate {
// //   const filePath = path.join(__dirname, "../templates", `${name}.hbs`);
// //   const source = fs.readFileSync(filePath, "utf-8");
// //   return Handlebars.compile(source);
// // }

// // function darkenColor(hex: string, amount = 0.25): string {
// //   const m = hex.replace("#", "");
// //   const bigint = parseInt(m, 16);
// //   if (isNaN(bigint)) return hex;
// //   const r = Math.round(((bigint >> 16) & 255) * (1 - amount));
// //   const g = Math.round(((bigint >> 8) & 255) * (1 - amount));
// //   const b = Math.round((bigint & 255) * (1 - amount));
// //   return `#${[r, g, b].map((c) => c.toString(16).padStart(2, "0")).join("")}`;
// // }

// // class EmailService {
// //   async sendSubscriptionExpiringEmail(
// //     toEmail: string,
// //     companyName: string,
// //     daysRemaining: number,
// //     expiresOn: Date,
// //     primaryColor?: string | null,
// //   ): Promise<void> {
// //     if (!client || !RESEND_FROM_EMAIL) {
// //       throw new Error(
// //         "Resend not configured - set RESEND_API_KEY and RESEND_FROM_EMAIL",
// //       );
// //     }

// //     const expiryDateLabel = expiresOn.toLocaleDateString("en-IN", {
// //       day: "2-digit",
// //       month: "long",
// //       year: "numeric",
// //     });
// //     const urgency =
// //       daysRemaining <= 1
// //         ? "expires tomorrow"
// //         : `expires in ${daysRemaining} days`;

// //     const html = getTemplate("subscriptionExpiring")({
// //       companyName,
// //       urgency,
// //       expiryDateLabel,
// //       daysRemaining,
// //       primaryColor: primaryColor || "#3E63FF",
// //       isUrgent: daysRemaining <= 2,
// //     });

// //     await client.emails.send({
// //       from: RESEND_FROM_EMAIL,
// //       to: toEmail,
// //       subject: `Your GameOn subscription ${urgency}`,
// //       html,
// //     });
// //   }

// //   async sendTestEmail(toEmail: string): Promise<void> {
// //     if (!client || !RESEND_FROM_EMAIL) {
// //       throw new Error(
// //         "Resend not configured - set RESEND_API_KEY and RESEND_FROM_EMAIL",
// //       );
// //     }

// //     const html = getTemplate("subscriptionExpiring")({
// //       companyName: "Test Company",
// //       urgency: "expires in 5 days",
// //       expiryDateLabel: new Date(
// //         Date.now() + 5 * 24 * 60 * 60 * 1000,
// //       ).toLocaleDateString("en-IN", {
// //         day: "2-digit",
// //         month: "long",
// //         year: "numeric",
// //       }),
// //       daysRemaining: 5,
// //       primaryColor: "#3E63FF",
// //       isUrgent: false,
// //     });

// //     await client.emails.send({
// //       from: RESEND_FROM_EMAIL,
// //       to: toEmail,
// //       subject: "[TEST] Your GameOn subscription expires in 5 days",
// //       html,
// //     });
// //   }

// //   async sendEODReportEmail(
// //     toEmails: string[],
// //     data: {
// //       tenantName: string;
// //       tenantLogoUrl?: string | null;
// //       primaryColor?: string | null;
// //       dateLabel: string;
// //       branchLabel: string;
// //       managerName?: string | null;
// //       subjectDateLabel: string;
// //       sendTimeLabel: string;
// //       totalSaleAmount: string;
// //       grossSaleAmount?: string;
// //       hasGrossDifference?: boolean;
// //       cashAmount?: string | null;
// //       upiAmount?: string | null;
// //       cardAmount?: string | null;
// //       appAmount?: string | null;
// //       otherAmount?: string | null;
// //       cashPct?: number;
// //       upiPct?: number;
// //       cardPct?: number;
// //       appPct?: number;
// //       otherPct?: number;
// //       hasReversal: boolean;
// //       reversalAmount?: string;
// //       reversalCount?: number;
// //       hasGameReversal?: boolean;
// //       gameReversalAmount?: string;
// //       gameReversalCount?: number;
// //       gameReversalPlural?: boolean;
// //       hasDirectSale?: boolean;
// //       inventoryAmount?: string | null;
// //       redemptionAmount?: string | null;
// //       reissueAmount?: string | null;
// //       // NEW - parties. Were entirely absent from this email before -
// //       // buildEmailVars (eodEmail.service.ts) now computes these from
// //       // summary.parties, but they ALSO have to be listed here AND in
// //       // the explicit getTemplate("eodReport")({...}) call below -
// //       // this function builds that object field-by-field, it does NOT
// //       // spread `...data`, so anything missing from both of those two
// //       // spots silently never reaches the template no matter what
// //       // buildEmailVars sends in.
// //       hasParties?: boolean;
// //       partyCount?: number;
// //       partyCardCount?: number;
// //       partyRevenueAmount?: string | null;
// //       hasVoidedParties?: boolean;
// //       partyVoidedCount?: number;
// //       hasComparison?: boolean;
// //       comparisonUp?: boolean;
// //       comparisonPct?: number | null;
// //       totalPlays?: number;
// //       branchAddress?: string | null;
// //       branchPhone?: string | null;
// //       supportEmail?: string | null;
// //       website?: string | null;
// //       pdfBuffer: Buffer;
// //       pdfFileName: string;
// //     },
// //   ): Promise<void> {
// //     if (!client || !RESEND_FROM_EMAIL) {
// //       throw new Error(
// //         "Resend not configured - set RESEND_API_KEY and RESEND_FROM_EMAIL",
// //       );
// //     }
// //     if (!toEmails.length) {
// //       throw new Error("At least one recipient email is required");
// //     }

// //     const primaryColor = data.primaryColor || "#3E63FF";
// //     const html = getTemplate("eodReport")({
// //       tenantName: data.tenantName,
// //       tenantLogoUrl: data.tenantLogoUrl,
// //       tenantInitial: (data.tenantName || "G")[0].toUpperCase(),
// //       primaryColor,
// //       primaryColorDark: darkenColor(primaryColor, 0.28),
// //       dateLabel: data.dateLabel,
// //       branchLabel: data.branchLabel,
// //       managerName: data.managerName,
// //       sendTimeLabel: data.sendTimeLabel,
// //       totalSaleAmount: data.totalSaleAmount,
// //       grossSaleAmount: data.grossSaleAmount,
// //       hasGrossDifference: data.hasGrossDifference,
// //       hasModeBreakdown: !!(
// //         data.cashAmount ||
// //         data.upiAmount ||
// //         data.cardAmount ||
// //         data.appAmount ||
// //         data.otherAmount
// //       ),
// //       cashAmount: data.cashAmount,
// //       upiAmount: data.upiAmount,
// //       cardAmount: data.cardAmount,
// //       appAmount: data.appAmount,
// //       otherAmount: data.otherAmount,
// //       cashPct: data.cashPct,
// //       upiPct: data.upiPct,
// //       cardPct: data.cardPct,
// //       appPct: data.appPct,
// //       otherPct: data.otherPct,
// //       hasReversal: data.hasReversal,
// //       reversalAmount: data.reversalAmount,
// //       reversalCount: data.reversalCount,
// //       reversalPlural: (data.reversalCount ?? 0) !== 1,
// //       hasGameReversal: data.hasGameReversal,
// //       gameReversalAmount: data.gameReversalAmount,
// //       gameReversalCount: data.gameReversalCount,
// //       gameReversalPlural: data.gameReversalPlural,
// //       hasDirectSale: data.hasDirectSale,
// //       inventoryAmount: data.inventoryAmount,
// //       redemptionAmount: data.redemptionAmount,
// //       reissueAmount: data.reissueAmount,
// //       hasParties: data.hasParties,
// //       partyCount: data.partyCount,
// //       partyCardCount: data.partyCardCount,
// //       partyRevenueAmount: data.partyRevenueAmount,
// //       hasVoidedParties: data.hasVoidedParties,
// //       partyVoidedCount: data.partyVoidedCount,
// //       hasComparison: data.hasComparison,
// //       comparisonUp: data.comparisonUp,
// //       comparisonPct: data.comparisonPct,
// //       totalPlays: data.totalPlays,
// //       branchAddress: data.branchAddress,
// //       branchPhone: data.branchPhone,
// //       supportEmail: data.supportEmail,
// //       website: data.website,
// //       websiteLabel: data.website?.replace(/^https?:\/\//, ""),
// //     });

// //     await client.emails.send({
// //       from: RESEND_FROM_EMAIL,
// //       to: toEmails,
// //       subject: `Daily Sale Report — ${data.branchLabel} — ${data.subjectDateLabel}`,
// //       html,
// //       attachments: [
// //         {
// //           filename: data.pdfFileName,
// //           content: data.pdfBuffer.toString("base64"),
// //         },
// //       ],
// //     });
// //   }

// //   // The Cash Drawer Daily Report email.
// //   async sendCashDrawerReportEmail(
// //     toEmails: string[],
// //     data: {
// //       tenantName: string;
// //       tenantLogoUrl?: string | null;
// //       primaryColor?: string | null;
// //       dateLabel: string;
// //       branchLabel: string;
// //       subjectDateLabel: string;
// //       sendTimeLabel: string;
// //       openingMain: number | null;
// //       closingMain: number | null;
// //       openingPetty: number | null;
// //       closingPetty: number | null;
// //       cashSalesTotal: number;
// //       // NEW (Phase E) - breakdown of today's cash sales by source
// //       // (card recharges/reissues, direct sales, party/booking
// //       // payments) - optional, shown as one brief line only when
// //       // there's more than one source; full detail is in the PDF.
// //       cashSalesBySource?: {
// //         sourceType: string;
// //         label: string;
// //         amount: number;
// //       }[];
// //       expensesFromMain: number;
// //       expensesFromPetty: number;
// //       transferredToPetty: number;
// //       isClosed: boolean;
// //       varianceMain: number | null;
// //       variancePetty: number | null;
// //       hasVariance: boolean;
// //       // NEW - genuinely the itemized expense rows (time, which
// //       // account, reason, who logged it, amount), rendered as a table
// //       // in the email body and matched 1:1 in the attached PDF below.
// //       expenseEntries?: {
// //         time: Date | string;
// //         account: "main" | "petty";
// //         amount: number;
// //         note: string;
// //         performedByName: string;
// //       }[];
// //       supportEmail?: string | null;
// //       website?: string | null;
// //       // NEW - optional, since any caller without a built PDF can
// //       // still send the plain summary email.
// //       pdfBuffer?: Buffer;
// //       pdfFileName?: string;
// //     },
// //   ): Promise<void> {
// //     if (!client || !RESEND_FROM_EMAIL) {
// //       throw new Error(
// //         "Resend not configured - set RESEND_API_KEY and RESEND_FROM_EMAIL",
// //       );
// //     }
// //     if (!toEmails.length) {
// //       throw new Error("At least one recipient email is required");
// //     }

// //     const primaryColor = data.primaryColor || "#3E63FF";
// //     const fmt = (n: number | null) =>
// //       n == null ? "—" : n.toLocaleString("en-IN", { minimumFractionDigits: 2 });

// //     const netMain =
// //       data.closingMain != null && data.openingMain != null
// //         ? data.closingMain - data.openingMain
// //         : null;
// //     const netPetty =
// //       data.closingPetty != null && data.openingPetty != null
// //         ? data.closingPetty - data.openingPetty
// //         : null;

// //     // NEW - genuinely builds the Handlebars-ready expense rows (time
// //     // formatted in IST, a readable account label, amount formatted)
// //     // for the itemized table added to the template above.
// //     const entries = data.expenseEntries ?? [];
// //     const expenses = entries.map((e) => ({
// //       timeLabel: new Date(e.time).toLocaleTimeString("en-IN", {
// //         hour: "2-digit",
// //         minute: "2-digit",
// //         timeZone: "Asia/Kolkata",
// //       }),
// //       isMain: e.account === "main",
// //       accountLabel: e.account === "main" ? "Main" : "Petty",
// //       note: e.note,
// //       performedByName: e.performedByName,
// //       amount: fmt(e.amount),
// //     }));
// //     const totalExpenses = entries.reduce((s, e) => s + e.amount, 0);

// //     // NEW (Phase E) - one brief "from: X · Y · Z" line, only when
// //     // cash came from more than one source today - a branch that only
// //     // ever takes card recharges in cash gains nothing from a line
// //     // that would just repeat the Cash Sales figure above it.
// //     const bySource = data.cashSalesBySource ?? [];
// //     const hasCashSalesBreakdown = bySource.length > 1;
// //     const cashSalesBreakdownLine = hasCashSalesBreakdown
// //       ? bySource.map((s) => `${s.label} ${fmt(s.amount)}`).join("  •  ")
// //       : null;

// //     const html = getTemplate("cashDrawerReport")({
// //       tenantName: data.tenantName,
// //       tenantLogoUrl: data.tenantLogoUrl,
// //       tenantInitial: (data.tenantName || "G")[0].toUpperCase(),
// //       primaryColor,
// //       primaryColorDark: darkenColor(primaryColor, 0.28),
// //       dateLabel: data.dateLabel,
// //       branchLabel: data.branchLabel,
// //       sendTimeLabel: data.sendTimeLabel,
// //       openingMain: fmt(data.openingMain),
// //       closingMain: fmt(data.closingMain),
// //       openingPetty: fmt(data.openingPetty),
// //       closingPetty: fmt(data.closingPetty),
// //       cashSalesTotal: fmt(data.cashSalesTotal),
// //       hasCashSalesBreakdown,
// //       cashSalesBreakdownLine,
// //       expensesFromMain: fmt(data.expensesFromMain),
// //       expensesFromPetty: fmt(data.expensesFromPetty),
// //       transferredToPetty: fmt(data.transferredToPetty),
// //       isClosed: data.isClosed,
// //       hasVariance: data.hasVariance,
// //       varianceMain:
// //         data.varianceMain != null ? fmt(Math.abs(data.varianceMain)) : null,
// //       variancePetty:
// //         data.variancePetty != null ? fmt(Math.abs(data.variancePetty)) : null,
// //       varianceMainIsShort: (data.varianceMain ?? 0) < 0,
// //       variancePettyIsShort: (data.variancePetty ?? 0) < 0,
// //       netMain: netMain != null ? fmt(Math.abs(netMain)) : null,
// //       netMainIsPositive: (netMain ?? 0) >= 0,
// //       netPetty: netPetty != null ? fmt(Math.abs(netPetty)) : null,
// //       netPettyIsPositive: (netPetty ?? 0) >= 0,
// //       // NEW
// //       hasExpenses: entries.length > 0,
// //       expenseCount: entries.length,
// //       expenses,
// //       totalExpenses: fmt(totalExpenses),
// //       supportEmail: data.supportEmail,
// //       website: data.website,
// //       websiteLabel: data.website?.replace(/^https?:\/\//, ""),
// //     });

// //     await client.emails.send({
// //       from: RESEND_FROM_EMAIL,
// //       to: toEmails,
// //       subject: `Cash Drawer Report — ${data.branchLabel} — ${data.subjectDateLabel}`,
// //       html,
// //       // NEW - attached only when a PDF was actually built.
// //       ...(data.pdfBuffer && data.pdfFileName
// //         ? {
// //             attachments: [
// //               {
// //                 filename: data.pdfFileName,
// //                 content: data.pdfBuffer.toString("base64"),
// //               },
// //             ],
// //           }
// //         : {}),
// //     });
// //   }
// // }

// // export default new EmailService();

// import { Resend } from "resend";
// import Handlebars from "handlebars";
// import fs from "fs";
// import path from "path";

// const RESEND_API_KEY = process.env.RESEND_API_KEY;
// const RESEND_FROM_EMAIL = process.env.RESEND_FROM_EMAIL;

// const client = RESEND_API_KEY ? new Resend(RESEND_API_KEY) : null;

// function getTemplate(name: string): HandlebarsTemplateDelegate {
//   const filePath = path.join(__dirname, "../templates", `${name}.hbs`);
//   const source = fs.readFileSync(filePath, "utf-8");
//   return Handlebars.compile(source);
// }

// function darkenColor(hex: string, amount = 0.25): string {
//   const m = hex.replace("#", "");
//   const bigint = parseInt(m, 16);
//   if (isNaN(bigint)) return hex;
//   const r = Math.round(((bigint >> 16) & 255) * (1 - amount));
//   const g = Math.round(((bigint >> 8) & 255) * (1 - amount));
//   const b = Math.round((bigint & 255) * (1 - amount));
//   return `#${[r, g, b].map((c) => c.toString(16).padStart(2, "0")).join("")}`;
// }

// class EmailService {
//   async sendSubscriptionExpiringEmail(
//     toEmail: string,
//     companyName: string,
//     daysRemaining: number,
//     expiresOn: Date,
//     primaryColor?: string | null,
//   ): Promise<void> {
//     if (!client || !RESEND_FROM_EMAIL) {
//       throw new Error(
//         "Resend not configured - set RESEND_API_KEY and RESEND_FROM_EMAIL",
//       );
//     }

//     const expiryDateLabel = expiresOn.toLocaleDateString("en-IN", {
//       day: "2-digit",
//       month: "long",
//       year: "numeric",
//     });
//     const urgency =
//       daysRemaining <= 1
//         ? "expires tomorrow"
//         : `expires in ${daysRemaining} days`;

//     const html = getTemplate("subscriptionExpiring")({
//       companyName,
//       urgency,
//       expiryDateLabel,
//       daysRemaining,
//       primaryColor: primaryColor || "#3E63FF",
//       isUrgent: daysRemaining <= 2,
//     });

//     await client.emails.send({
//       from: RESEND_FROM_EMAIL,
//       to: toEmail,
//       subject: `Your GameOn subscription ${urgency}`,
//       html,
//     });
//   }

//   async sendTestEmail(toEmail: string): Promise<void> {
//     if (!client || !RESEND_FROM_EMAIL) {
//       throw new Error(
//         "Resend not configured - set RESEND_API_KEY and RESEND_FROM_EMAIL",
//       );
//     }

//     const html = getTemplate("subscriptionExpiring")({
//       companyName: "Test Company",
//       urgency: "expires in 5 days",
//       expiryDateLabel: new Date(
//         Date.now() + 5 * 24 * 60 * 60 * 1000,
//       ).toLocaleDateString("en-IN", {
//         day: "2-digit",
//         month: "long",
//         year: "numeric",
//       }),
//       daysRemaining: 5,
//       primaryColor: "#3E63FF",
//       isUrgent: false,
//     });

//     await client.emails.send({
//       from: RESEND_FROM_EMAIL,
//       to: toEmail,
//       subject: "[TEST] Your GameOn subscription expires in 5 days",
//       html,
//     });
//   }

//   async sendEODReportEmail(
//     toEmails: string[],
//     data: {
//       tenantName: string;
//       tenantLogoUrl?: string | null;
//       primaryColor?: string | null;
//       dateLabel: string;
//       branchLabel: string;
//       managerName?: string | null;
//       subjectDateLabel: string;
//       sendTimeLabel: string;
//       totalSaleAmount: string;
//       grossSaleAmount?: string;
//       hasGrossDifference?: boolean;
//       cashAmount?: string | null;
//       upiAmount?: string | null;
//       cardAmount?: string | null;
//       appAmount?: string | null;
//       otherAmount?: string | null;
//       cashPct?: number;
//       upiPct?: number;
//       cardPct?: number;
//       appPct?: number;
//       otherPct?: number;
//       hasReversal: boolean;
//       reversalAmount?: string;
//       reversalCount?: number;
//       hasGameReversal?: boolean;
//       gameReversalAmount?: string;
//       gameReversalCount?: number;
//       gameReversalPlural?: boolean;
//       hasDirectSale?: boolean;
//       inventoryAmount?: string | null;
//       redemptionAmount?: string | null;
//       reissueAmount?: string | null;
//       // NEW - parties. Were entirely absent from this email before -
//       // buildEmailVars (eodEmail.service.ts) now computes these from
//       // summary.parties, but they ALSO have to be listed here AND in
//       // the explicit getTemplate("eodReport")({...}) call below -
//       // this function builds that object field-by-field, it does NOT
//       // spread `...data`, so anything missing from both of those two
//       // spots silently never reaches the template no matter what
//       // buildEmailVars sends in.
//       hasParties?: boolean;
//       partyCount?: number;
//       partyCardCount?: number;
//       partyRevenueAmount?: string | null;
//       hasVoidedParties?: boolean;
//       partyVoidedCount?: number;
//       hasComparison?: boolean;
//       comparisonUp?: boolean;
//       comparisonPct?: number | null;
//       totalPlays?: number;
//       branchAddress?: string | null;
//       branchPhone?: string | null;
//       supportEmail?: string | null;
//       website?: string | null;
//       pdfBuffer: Buffer;
//       pdfFileName: string;
//     },
//   ): Promise<void> {
//     if (!client || !RESEND_FROM_EMAIL) {
//       throw new Error(
//         "Resend not configured - set RESEND_API_KEY and RESEND_FROM_EMAIL",
//       );
//     }
//     if (!toEmails.length) {
//       throw new Error("At least one recipient email is required");
//     }

//     const primaryColor = data.primaryColor || "#3E63FF";
//     const html = getTemplate("eodReport")({
//       tenantName: data.tenantName,
//       tenantLogoUrl: data.tenantLogoUrl,
//       tenantInitial: (data.tenantName || "G")[0].toUpperCase(),
//       primaryColor,
//       primaryColorDark: darkenColor(primaryColor, 0.28),
//       dateLabel: data.dateLabel,
//       branchLabel: data.branchLabel,
//       managerName: data.managerName,
//       sendTimeLabel: data.sendTimeLabel,
//       totalSaleAmount: data.totalSaleAmount,
//       grossSaleAmount: data.grossSaleAmount,
//       hasGrossDifference: data.hasGrossDifference,
//       hasModeBreakdown: !!(
//         data.cashAmount ||
//         data.upiAmount ||
//         data.cardAmount ||
//         data.appAmount ||
//         data.otherAmount
//       ),
//       cashAmount: data.cashAmount,
//       upiAmount: data.upiAmount,
//       cardAmount: data.cardAmount,
//       appAmount: data.appAmount,
//       otherAmount: data.otherAmount,
//       cashPct: data.cashPct,
//       upiPct: data.upiPct,
//       cardPct: data.cardPct,
//       appPct: data.appPct,
//       otherPct: data.otherPct,
//       hasReversal: data.hasReversal,
//       reversalAmount: data.reversalAmount,
//       reversalCount: data.reversalCount,
//       reversalPlural: (data.reversalCount ?? 0) !== 1,
//       hasGameReversal: data.hasGameReversal,
//       gameReversalAmount: data.gameReversalAmount,
//       gameReversalCount: data.gameReversalCount,
//       gameReversalPlural: data.gameReversalPlural,
//       hasDirectSale: data.hasDirectSale,
//       inventoryAmount: data.inventoryAmount,
//       redemptionAmount: data.redemptionAmount,
//       reissueAmount: data.reissueAmount,
//       hasParties: data.hasParties,
//       partyCount: data.partyCount,
//       partyCardCount: data.partyCardCount,
//       partyRevenueAmount: data.partyRevenueAmount,
//       hasVoidedParties: data.hasVoidedParties,
//       partyVoidedCount: data.partyVoidedCount,
//       hasComparison: data.hasComparison,
//       comparisonUp: data.comparisonUp,
//       comparisonPct: data.comparisonPct,
//       totalPlays: data.totalPlays,
//       branchAddress: data.branchAddress,
//       branchPhone: data.branchPhone,
//       supportEmail: data.supportEmail,
//       website: data.website,
//       websiteLabel: data.website?.replace(/^https?:\/\//, ""),
//     });

//     await client.emails.send({
//       from: RESEND_FROM_EMAIL,
//       to: toEmails,
//       subject: `Daily Sale Report — ${data.branchLabel} — ${data.subjectDateLabel}`,
//       html,
//       attachments: [
//         {
//           filename: data.pdfFileName,
//           content: data.pdfBuffer.toString("base64"),
//         },
//       ],
//     });
//   }

//   // The Cash Drawer Daily Report email.
//   async sendPeriodicReportEmail(
//     toEmails: string[],
//     data: {
//       tenantName: string;
//       tenantLogoUrl?: string | null;
//       primaryColor?: string | null;
//       title: string;
//       periodLabel: string;
//       rangeLabel: string;
//       branchLabel: string;
//       values: Record<string, unknown>;
//       pdfBuffer?: Buffer;
//       pdfFileName?: string;
//       supportEmail?: string | null;
//       website?: string | null;
//     },
//   ): Promise<void> {
//     if (!client || !RESEND_FROM_EMAIL) {
//       throw new Error(
//         "Resend not configured - set RESEND_API_KEY and RESEND_FROM_EMAIL",
//       );
//     }
//     if (!toEmails.length) {
//       throw new Error("At least one recipient email is required");
//     }
//     const primaryColor = data.primaryColor || "#3E63FF";
//     const html = getTemplate("periodicReport")({
//       tenantName: data.tenantName,
//       tenantLogoUrl: data.tenantLogoUrl,
//       tenantInitial: (data.tenantName || "G")[0].toUpperCase(),
//       primaryColor,
//       primaryColorDark: darkenColor(primaryColor, 0.28),
//       title: data.title,
//       periodLabel: data.periodLabel,
//       rangeLabel: data.rangeLabel,
//       branchLabel: data.branchLabel,
//       hasPdf: !!data.pdfBuffer,
//       supportEmail: data.supportEmail,
//       website: data.website,
//       websiteLabel: data.website?.replace(/^https?:\/\//, ""),
//       ...data.values,
//     });
//     await client.emails.send({
//       from: RESEND_FROM_EMAIL,
//       to: toEmails,
//       subject: `${data.title} — ${data.branchLabel} — ${data.periodLabel}`,
//       html,
//       ...(data.pdfBuffer && data.pdfFileName
//         ? {
//             attachments: [
//               {
//                 filename: data.pdfFileName,
//                 content: data.pdfBuffer.toString("base64"),
//               },
//             ],
//           }
//         : {}),
//     });
//   }
//   async sendCashDrawerReportEmail(
//     toEmails: string[],
//     data: {
//       tenantName: string;
//       tenantLogoUrl?: string | null;
//       primaryColor?: string | null;
//       dateLabel: string;
//       branchLabel: string;
//       subjectDateLabel: string;
//       sendTimeLabel: string;
//       openingMain: number | null;
//       closingMain: number | null;
//       openingPetty: number | null;
//       closingPetty: number | null;
//       cashSalesTotal: number;
//       // NEW (Phase E) - breakdown of today's cash sales by source
//       // (card recharges/reissues, direct sales, party/booking
//       // payments) - optional, shown as one brief line only when
//       // there's more than one source; full detail is in the PDF.
//       cashSalesBySource?: {
//         sourceType: string;
//         label: string;
//         amount: number;
//       }[];
//       expensesFromMain: number;
//       expensesFromPetty: number;
//       transferredToPetty: number;
//       handoverSent?: number;
//       handoverReceived?: number;
//       handoverReturned?: number;
//       isClosed: boolean;
//       varianceMain: number | null;
//       variancePetty: number | null;
//       hasVariance: boolean;
//       // NEW - genuinely the itemized expense rows (time, which
//       // account, reason, who logged it, amount), rendered as a table
//       // in the email body and matched 1:1 in the attached PDF below.
//       expenseEntries?: {
//         time: Date | string;
//         account: "main" | "petty";
//         amount: number;
//         note: string;
//         performedByName: string;
//         // NEW - set only for an edited expense.
//         edit?: {
//           count: number;
//           editorName: string | null;
//           editedAt: Date | string | null;
//           remarks: string | null;
//           wasAmount: number | null;
//           changes: string[];
//         } | null;
//       }[];
//       supportEmail?: string | null;
//       website?: string | null;
//       // NEW - optional, since any caller without a built PDF can
//       // still send the plain summary email.
//       pdfBuffer?: Buffer;
//       pdfFileName?: string;
//     },
//   ): Promise<void> {
//     if (!client || !RESEND_FROM_EMAIL) {
//       throw new Error(
//         "Resend not configured - set RESEND_API_KEY and RESEND_FROM_EMAIL",
//       );
//     }
//     if (!toEmails.length) {
//       throw new Error("At least one recipient email is required");
//     }

//     const primaryColor = data.primaryColor || "#3E63FF";
//     const fmt = (n: number | null) =>
//       n == null ? "—" : n.toLocaleString("en-IN", { minimumFractionDigits: 2 });

//     const netMain =
//       data.closingMain != null && data.openingMain != null
//         ? data.closingMain - data.openingMain
//         : null;
//     const netPetty =
//       data.closingPetty != null && data.openingPetty != null
//         ? data.closingPetty - data.openingPetty
//         : null;

//     // NEW - genuinely builds the Handlebars-ready expense rows (time
//     // formatted in IST, a readable account label, amount formatted)
//     // for the itemized table added to the template above.
//     const entries = data.expenseEntries ?? [];
//     const expenses = entries.map((e) => ({
//       timeLabel: new Date(e.time).toLocaleTimeString("en-IN", {
//         hour: "2-digit",
//         minute: "2-digit",
//         timeZone: "Asia/Kolkata",
//       }),
//       isMain: e.account === "main",
//       accountLabel: e.account === "main" ? "Main" : "Petty",
//       note: e.note,
//       performedByName: e.performedByName,
//       amount: fmt(e.amount),
//       // NEW - one line per expense, with a clear "edited" note instead
//       // of a second, look-alike row.
//       isEdited: !!e.edit,
//       editChanges: e.edit?.changes?.length
//         ? `Changed \u2014 ${e.edit.changes.join("  \u00B7  ")}`
//         : e.edit
//           ? "Details were corrected"
//           : null,
//       editMeta: e.edit
//         ? [
//             e.edit.editorName ? `Edited by ${e.edit.editorName}` : "Edited",
//             e.edit.editedAt
//               ? `at ${new Date(e.edit.editedAt).toLocaleTimeString("en-IN", {
//                   hour: "2-digit",
//                   minute: "2-digit",
//                   timeZone: "Asia/Kolkata",
//                 })}`
//               : null,
//           ]
//             .filter(Boolean)
//             .join(" ") +
//           (e.edit.remarks ? ` \u2014 \u201C${e.edit.remarks}\u201D` : "")
//         : null,
//       wasAmount: e.edit?.wasAmount != null ? fmt(e.edit.wasAmount) : null,
//     }));
//     const totalExpenses = entries.reduce((s, e) => s + e.amount, 0);

//     // NEW (Phase E) - one brief "from: X · Y · Z" line, only when
//     // cash came from more than one source today - a branch that only
//     // ever takes card recharges in cash gains nothing from a line
//     // that would just repeat the Cash Sales figure above it.
//     const bySource = data.cashSalesBySource ?? [];
//     const hasCashSalesBreakdown = bySource.length > 1;
//     const cashSalesBreakdownLine = hasCashSalesBreakdown
//       ? bySource.map((s) => `${s.label} ${fmt(s.amount)}`).join("  •  ")
//       : null;

//     const html = getTemplate("cashDrawerReport")({
//       tenantName: data.tenantName,
//       tenantLogoUrl: data.tenantLogoUrl,
//       tenantInitial: (data.tenantName || "G")[0].toUpperCase(),
//       primaryColor,
//       primaryColorDark: darkenColor(primaryColor, 0.28),
//       dateLabel: data.dateLabel,
//       branchLabel: data.branchLabel,
//       sendTimeLabel: data.sendTimeLabel,
//       openingMain: fmt(data.openingMain),
//       closingMain: fmt(data.closingMain),
//       openingPetty: fmt(data.openingPetty),
//       closingPetty: fmt(data.closingPetty),
//       cashSalesTotal: fmt(data.cashSalesTotal),
//       hasCashSalesBreakdown,
//       cashSalesBreakdownLine,
//       expensesFromMain: fmt(data.expensesFromMain),
//       expensesFromPetty: fmt(data.expensesFromPetty),
//       transferredToPetty: fmt(data.transferredToPetty),
//       hasHandover:
//         (data.handoverSent ?? 0) > 0 ||
//         (data.handoverReceived ?? 0) > 0 ||
//         (data.handoverReturned ?? 0) > 0,
//       handoverSent:
//         (data.handoverSent ?? 0) > 0 ? fmt(data.handoverSent!) : null,
//       handoverReceived:
//         (data.handoverReceived ?? 0) > 0 ? fmt(data.handoverReceived!) : null,
//       handoverReturned:
//         (data.handoverReturned ?? 0) > 0 ? fmt(data.handoverReturned!) : null,
//       isClosed: data.isClosed,
//       hasVariance: data.hasVariance,
//       varianceMain:
//         data.varianceMain != null ? fmt(Math.abs(data.varianceMain)) : null,
//       variancePetty:
//         data.variancePetty != null ? fmt(Math.abs(data.variancePetty)) : null,
//       varianceMainIsShort: (data.varianceMain ?? 0) < 0,
//       variancePettyIsShort: (data.variancePetty ?? 0) < 0,
//       netMain: netMain != null ? fmt(Math.abs(netMain)) : null,
//       netMainIsPositive: (netMain ?? 0) >= 0,
//       netPetty: netPetty != null ? fmt(Math.abs(netPetty)) : null,
//       netPettyIsPositive: (netPetty ?? 0) >= 0,
//       // NEW
//       hasExpenses: entries.length > 0,
//       expenseCount: entries.length,
//       expenses,
//       totalExpenses: fmt(totalExpenses),
//       supportEmail: data.supportEmail,
//       website: data.website,
//       websiteLabel: data.website?.replace(/^https?:\/\//, ""),
//     });

//     await client.emails.send({
//       from: RESEND_FROM_EMAIL,
//       to: toEmails,
//       subject: `Cash Drawer Report — ${data.branchLabel} — ${data.subjectDateLabel}`,
//       html,
//       // NEW - attached only when a PDF was actually built.
//       ...(data.pdfBuffer && data.pdfFileName
//         ? {
//             attachments: [
//               {
//                 filename: data.pdfFileName,
//                 content: data.pdfBuffer.toString("base64"),
//               },
//             ],
//           }
//         : {}),
//     });
//   }
// }

// export default new EmailService();

// // // import { Resend } from "resend";
// // // import Handlebars from "handlebars";
// // // import fs from "fs";
// // // import path from "path";

// // // const RESEND_API_KEY = process.env.RESEND_API_KEY;
// // // const RESEND_FROM_EMAIL = process.env.RESEND_FROM_EMAIL;

// // // const client = RESEND_API_KEY ? new Resend(RESEND_API_KEY) : null;

// // // function getTemplate(name: string): HandlebarsTemplateDelegate {
// // //   const filePath = path.join(__dirname, "../templates", `${name}.hbs`);
// // //   const source = fs.readFileSync(filePath, "utf-8");
// // //   return Handlebars.compile(source);
// // // }

// // // function darkenColor(hex: string, amount = 0.25): string {
// // //   const m = hex.replace("#", "");
// // //   const bigint = parseInt(m, 16);
// // //   if (isNaN(bigint)) return hex;
// // //   const r = Math.round(((bigint >> 16) & 255) * (1 - amount));
// // //   const g = Math.round(((bigint >> 8) & 255) * (1 - amount));
// // //   const b = Math.round((bigint & 255) * (1 - amount));
// // //   return `#${[r, g, b].map((c) => c.toString(16).padStart(2, "0")).join("")}`;
// // // }

// // // class EmailService {
// // //   async sendSubscriptionExpiringEmail(
// // //     toEmail: string,
// // //     companyName: string,
// // //     daysRemaining: number,
// // //     expiresOn: Date,
// // //     primaryColor?: string | null,
// // //   ): Promise<void> {
// // //     if (!client || !RESEND_FROM_EMAIL) {
// // //       throw new Error(
// // //         "Resend not configured - set RESEND_API_KEY and RESEND_FROM_EMAIL",
// // //       );
// // //     }

// // //     const expiryDateLabel = expiresOn.toLocaleDateString("en-IN", {
// // //       day: "2-digit",
// // //       month: "long",
// // //       year: "numeric",
// // //     });
// // //     const urgency =
// // //       daysRemaining <= 1
// // //         ? "expires tomorrow"
// // //         : `expires in ${daysRemaining} days`;

// // //     const html = getTemplate("subscriptionExpiring")({
// // //       companyName,
// // //       urgency,
// // //       expiryDateLabel,
// // //       daysRemaining,
// // //       primaryColor: primaryColor || "#3E63FF",
// // //       isUrgent: daysRemaining <= 2,
// // //     });

// // //     await client.emails.send({
// // //       from: RESEND_FROM_EMAIL,
// // //       to: toEmail,
// // //       subject: `Your GameOn subscription ${urgency}`,
// // //       html,
// // //     });
// // //   }

// // //   async sendTestEmail(toEmail: string): Promise<void> {
// // //     if (!client || !RESEND_FROM_EMAIL) {
// // //       throw new Error(
// // //         "Resend not configured - set RESEND_API_KEY and RESEND_FROM_EMAIL",
// // //       );
// // //     }

// // //     const html = getTemplate("subscriptionExpiring")({
// // //       companyName: "Test Company",
// // //       urgency: "expires in 5 days",
// // //       expiryDateLabel: new Date(
// // //         Date.now() + 5 * 24 * 60 * 60 * 1000,
// // //       ).toLocaleDateString("en-IN", {
// // //         day: "2-digit",
// // //         month: "long",
// // //         year: "numeric",
// // //       }),
// // //       daysRemaining: 5,
// // //       primaryColor: "#3E63FF",
// // //       isUrgent: false,
// // //     });

// // //     await client.emails.send({
// // //       from: RESEND_FROM_EMAIL,
// // //       to: toEmail,
// // //       subject: "[TEST] Your GameOn subscription expires in 5 days",
// // //       html,
// // //     });
// // //   }

// // //   async sendEODReportEmail(
// // //     toEmails: string[],
// // //     data: {
// // //       tenantName: string;
// // //       tenantLogoUrl?: string | null;
// // //       primaryColor?: string | null;
// // //       dateLabel: string;
// // //       branchLabel: string;
// // //       managerName?: string | null;
// // //       subjectDateLabel: string;
// // //       sendTimeLabel: string;
// // //       totalSaleAmount: string;
// // //       grossSaleAmount?: string;
// // //       hasGrossDifference?: boolean;
// // //       cashAmount?: string | null;
// // //       upiAmount?: string | null;
// // //       cardAmount?: string | null;
// // //       appAmount?: string | null;
// // //       otherAmount?: string | null;
// // //       cashPct?: number;
// // //       upiPct?: number;
// // //       cardPct?: number;
// // //       appPct?: number;
// // //       otherPct?: number;
// // //       hasReversal: boolean;
// // //       reversalAmount?: string;
// // //       reversalCount?: number;
// // //       hasGameReversal?: boolean;
// // //       gameReversalAmount?: string;
// // //       gameReversalCount?: number;
// // //       gameReversalPlural?: boolean;
// // //       hasDirectSale?: boolean;
// // //       inventoryAmount?: string | null;
// // //       redemptionAmount?: string | null;
// // //       reissueAmount?: string | null;
// // //       // NEW - parties. Were entirely absent from this email before -
// // //       // buildEmailVars (eodEmail.service.ts) now computes these from
// // //       // summary.parties, but they ALSO have to be listed here AND in
// // //       // the explicit getTemplate("eodReport")({...}) call below -
// // //       // this function builds that object field-by-field, it does NOT
// // //       // spread `...data`, so anything missing from both of those two
// // //       // spots silently never reaches the template no matter what
// // //       // buildEmailVars sends in.
// // //       hasParties?: boolean;
// // //       partyCount?: number;
// // //       partyCardCount?: number;
// // //       partyRevenueAmount?: string | null;
// // //       hasVoidedParties?: boolean;
// // //       partyVoidedCount?: number;
// // //       hasComparison?: boolean;
// // //       comparisonUp?: boolean;
// // //       comparisonPct?: number | null;
// // //       totalPlays?: number;
// // //       branchAddress?: string | null;
// // //       branchPhone?: string | null;
// // //       supportEmail?: string | null;
// // //       website?: string | null;
// // //       pdfBuffer: Buffer;
// // //       pdfFileName: string;
// // //     },
// // //   ): Promise<void> {
// // //     if (!client || !RESEND_FROM_EMAIL) {
// // //       throw new Error(
// // //         "Resend not configured - set RESEND_API_KEY and RESEND_FROM_EMAIL",
// // //       );
// // //     }
// // //     if (!toEmails.length) {
// // //       throw new Error("At least one recipient email is required");
// // //     }

// // //     const primaryColor = data.primaryColor || "#3E63FF";
// // //     const html = getTemplate("eodReport")({
// // //       tenantName: data.tenantName,
// // //       tenantLogoUrl: data.tenantLogoUrl,
// // //       tenantInitial: (data.tenantName || "G")[0].toUpperCase(),
// // //       primaryColor,
// // //       primaryColorDark: darkenColor(primaryColor, 0.28),
// // //       dateLabel: data.dateLabel,
// // //       branchLabel: data.branchLabel,
// // //       managerName: data.managerName,
// // //       sendTimeLabel: data.sendTimeLabel,
// // //       totalSaleAmount: data.totalSaleAmount,
// // //       grossSaleAmount: data.grossSaleAmount,
// // //       hasGrossDifference: data.hasGrossDifference,
// // //       hasModeBreakdown: !!(
// // //         data.cashAmount ||
// // //         data.upiAmount ||
// // //         data.cardAmount ||
// // //         data.appAmount ||
// // //         data.otherAmount
// // //       ),
// // //       cashAmount: data.cashAmount,
// // //       upiAmount: data.upiAmount,
// // //       cardAmount: data.cardAmount,
// // //       appAmount: data.appAmount,
// // //       otherAmount: data.otherAmount,
// // //       cashPct: data.cashPct,
// // //       upiPct: data.upiPct,
// // //       cardPct: data.cardPct,
// // //       appPct: data.appPct,
// // //       otherPct: data.otherPct,
// // //       hasReversal: data.hasReversal,
// // //       reversalAmount: data.reversalAmount,
// // //       reversalCount: data.reversalCount,
// // //       reversalPlural: (data.reversalCount ?? 0) !== 1,
// // //       hasGameReversal: data.hasGameReversal,
// // //       gameReversalAmount: data.gameReversalAmount,
// // //       gameReversalCount: data.gameReversalCount,
// // //       gameReversalPlural: data.gameReversalPlural,
// // //       hasDirectSale: data.hasDirectSale,
// // //       inventoryAmount: data.inventoryAmount,
// // //       redemptionAmount: data.redemptionAmount,
// // //       reissueAmount: data.reissueAmount,
// // //       hasParties: data.hasParties,
// // //       partyCount: data.partyCount,
// // //       partyCardCount: data.partyCardCount,
// // //       partyRevenueAmount: data.partyRevenueAmount,
// // //       hasVoidedParties: data.hasVoidedParties,
// // //       partyVoidedCount: data.partyVoidedCount,
// // //       hasComparison: data.hasComparison,
// // //       comparisonUp: data.comparisonUp,
// // //       comparisonPct: data.comparisonPct,
// // //       totalPlays: data.totalPlays,
// // //       branchAddress: data.branchAddress,
// // //       branchPhone: data.branchPhone,
// // //       supportEmail: data.supportEmail,
// // //       website: data.website,
// // //       websiteLabel: data.website?.replace(/^https?:\/\//, ""),
// // //     });

// // //     await client.emails.send({
// // //       from: RESEND_FROM_EMAIL,
// // //       to: toEmails,
// // //       subject: `Daily Sale Report — ${data.branchLabel} — ${data.subjectDateLabel}`,
// // //       html,
// // //       attachments: [
// // //         {
// // //           filename: data.pdfFileName,
// // //           content: data.pdfBuffer.toString("base64"),
// // //         },
// // //       ],
// // //     });
// // //   }

// // //   // The Cash Drawer Daily Report email.
// // //   async sendCashDrawerReportEmail(
// // //     toEmails: string[],
// // //     data: {
// // //       tenantName: string;
// // //       tenantLogoUrl?: string | null;
// // //       primaryColor?: string | null;
// // //       dateLabel: string;
// // //       branchLabel: string;
// // //       subjectDateLabel: string;
// // //       sendTimeLabel: string;
// // //       openingMain: number | null;
// // //       closingMain: number | null;
// // //       openingPetty: number | null;
// // //       closingPetty: number | null;
// // //       cashSalesTotal: number;
// // //       // NEW (Phase E) - breakdown of today's cash sales by source
// // //       // (card recharges/reissues, direct sales, party/booking
// // //       // payments) - optional, shown as one brief line only when
// // //       // there's more than one source; full detail is in the PDF.
// // //       cashSalesBySource?: {
// // //         sourceType: string;
// // //         label: string;
// // //         amount: number;
// // //       }[];
// // //       expensesFromMain: number;
// // //       expensesFromPetty: number;
// // //       transferredToPetty: number;
// // //       isClosed: boolean;
// // //       varianceMain: number | null;
// // //       variancePetty: number | null;
// // //       hasVariance: boolean;
// // //       // NEW - genuinely the itemized expense rows (time, which
// // //       // account, reason, who logged it, amount), rendered as a table
// // //       // in the email body and matched 1:1 in the attached PDF below.
// // //       expenseEntries?: {
// // //         time: Date | string;
// // //         account: "main" | "petty";
// // //         amount: number;
// // //         note: string;
// // //         performedByName: string;
// // //       }[];
// // //       supportEmail?: string | null;
// // //       website?: string | null;
// // //       // NEW - optional, since any caller without a built PDF can
// // //       // still send the plain summary email.
// // //       pdfBuffer?: Buffer;
// // //       pdfFileName?: string;
// // //     },
// // //   ): Promise<void> {
// // //     if (!client || !RESEND_FROM_EMAIL) {
// // //       throw new Error(
// // //         "Resend not configured - set RESEND_API_KEY and RESEND_FROM_EMAIL",
// // //       );
// // //     }
// // //     if (!toEmails.length) {
// // //       throw new Error("At least one recipient email is required");
// // //     }

// // //     const primaryColor = data.primaryColor || "#3E63FF";
// // //     const fmt = (n: number | null) =>
// // //       n == null ? "—" : n.toLocaleString("en-IN", { minimumFractionDigits: 2 });

// // //     const netMain =
// // //       data.closingMain != null && data.openingMain != null
// // //         ? data.closingMain - data.openingMain
// // //         : null;
// // //     const netPetty =
// // //       data.closingPetty != null && data.openingPetty != null
// // //         ? data.closingPetty - data.openingPetty
// // //         : null;

// // //     // NEW - genuinely builds the Handlebars-ready expense rows (time
// // //     // formatted in IST, a readable account label, amount formatted)
// // //     // for the itemized table added to the template above.
// // //     const entries = data.expenseEntries ?? [];
// // //     const expenses = entries.map((e) => ({
// // //       timeLabel: new Date(e.time).toLocaleTimeString("en-IN", {
// // //         hour: "2-digit",
// // //         minute: "2-digit",
// // //         timeZone: "Asia/Kolkata",
// // //       }),
// // //       isMain: e.account === "main",
// // //       accountLabel: e.account === "main" ? "Main" : "Petty",
// // //       note: e.note,
// // //       performedByName: e.performedByName,
// // //       amount: fmt(e.amount),
// // //     }));
// // //     const totalExpenses = entries.reduce((s, e) => s + e.amount, 0);

// // //     // NEW (Phase E) - one brief "from: X · Y · Z" line, only when
// // //     // cash came from more than one source today - a branch that only
// // //     // ever takes card recharges in cash gains nothing from a line
// // //     // that would just repeat the Cash Sales figure above it.
// // //     const bySource = data.cashSalesBySource ?? [];
// // //     const hasCashSalesBreakdown = bySource.length > 1;
// // //     const cashSalesBreakdownLine = hasCashSalesBreakdown
// // //       ? bySource.map((s) => `${s.label} ${fmt(s.amount)}`).join("  •  ")
// // //       : null;

// // //     const html = getTemplate("cashDrawerReport")({
// // //       tenantName: data.tenantName,
// // //       tenantLogoUrl: data.tenantLogoUrl,
// // //       tenantInitial: (data.tenantName || "G")[0].toUpperCase(),
// // //       primaryColor,
// // //       primaryColorDark: darkenColor(primaryColor, 0.28),
// // //       dateLabel: data.dateLabel,
// // //       branchLabel: data.branchLabel,
// // //       sendTimeLabel: data.sendTimeLabel,
// // //       openingMain: fmt(data.openingMain),
// // //       closingMain: fmt(data.closingMain),
// // //       openingPetty: fmt(data.openingPetty),
// // //       closingPetty: fmt(data.closingPetty),
// // //       cashSalesTotal: fmt(data.cashSalesTotal),
// // //       hasCashSalesBreakdown,
// // //       cashSalesBreakdownLine,
// // //       expensesFromMain: fmt(data.expensesFromMain),
// // //       expensesFromPetty: fmt(data.expensesFromPetty),
// // //       transferredToPetty: fmt(data.transferredToPetty),
// // //       isClosed: data.isClosed,
// // //       hasVariance: data.hasVariance,
// // //       varianceMain:
// // //         data.varianceMain != null ? fmt(Math.abs(data.varianceMain)) : null,
// // //       variancePetty:
// // //         data.variancePetty != null ? fmt(Math.abs(data.variancePetty)) : null,
// // //       varianceMainIsShort: (data.varianceMain ?? 0) < 0,
// // //       variancePettyIsShort: (data.variancePetty ?? 0) < 0,
// // //       netMain: netMain != null ? fmt(Math.abs(netMain)) : null,
// // //       netMainIsPositive: (netMain ?? 0) >= 0,
// // //       netPetty: netPetty != null ? fmt(Math.abs(netPetty)) : null,
// // //       netPettyIsPositive: (netPetty ?? 0) >= 0,
// // //       // NEW
// // //       hasExpenses: entries.length > 0,
// // //       expenseCount: entries.length,
// // //       expenses,
// // //       totalExpenses: fmt(totalExpenses),
// // //       supportEmail: data.supportEmail,
// // //       website: data.website,
// // //       websiteLabel: data.website?.replace(/^https?:\/\//, ""),
// // //     });

// // //     await client.emails.send({
// // //       from: RESEND_FROM_EMAIL,
// // //       to: toEmails,
// // //       subject: `Cash Drawer Report — ${data.branchLabel} — ${data.subjectDateLabel}`,
// // //       html,
// // //       // NEW - attached only when a PDF was actually built.
// // //       ...(data.pdfBuffer && data.pdfFileName
// // //         ? {
// // //             attachments: [
// // //               {
// // //                 filename: data.pdfFileName,
// // //                 content: data.pdfBuffer.toString("base64"),
// // //               },
// // //             ],
// // //           }
// // //         : {}),
// // //     });
// // //   }
// // // }

// // // export default new EmailService();

// // import { Resend } from "resend";
// // import Handlebars from "handlebars";
// // import fs from "fs";
// // import path from "path";

// // const RESEND_API_KEY = process.env.RESEND_API_KEY;
// // const RESEND_FROM_EMAIL = process.env.RESEND_FROM_EMAIL;

// // const client = RESEND_API_KEY ? new Resend(RESEND_API_KEY) : null;

// // function getTemplate(name: string): HandlebarsTemplateDelegate {
// //   const filePath = path.join(__dirname, "../templates", `${name}.hbs`);
// //   const source = fs.readFileSync(filePath, "utf-8");
// //   return Handlebars.compile(source);
// // }

// // function darkenColor(hex: string, amount = 0.25): string {
// //   const m = hex.replace("#", "");
// //   const bigint = parseInt(m, 16);
// //   if (isNaN(bigint)) return hex;
// //   const r = Math.round(((bigint >> 16) & 255) * (1 - amount));
// //   const g = Math.round(((bigint >> 8) & 255) * (1 - amount));
// //   const b = Math.round((bigint & 255) * (1 - amount));
// //   return `#${[r, g, b].map((c) => c.toString(16).padStart(2, "0")).join("")}`;
// // }

// // class EmailService {
// //   async sendSubscriptionExpiringEmail(
// //     toEmail: string,
// //     companyName: string,
// //     daysRemaining: number,
// //     expiresOn: Date,
// //     primaryColor?: string | null,
// //   ): Promise<void> {
// //     if (!client || !RESEND_FROM_EMAIL) {
// //       throw new Error(
// //         "Resend not configured - set RESEND_API_KEY and RESEND_FROM_EMAIL",
// //       );
// //     }

// //     const expiryDateLabel = expiresOn.toLocaleDateString("en-IN", {
// //       day: "2-digit",
// //       month: "long",
// //       year: "numeric",
// //     });
// //     const urgency =
// //       daysRemaining <= 1
// //         ? "expires tomorrow"
// //         : `expires in ${daysRemaining} days`;

// //     const html = getTemplate("subscriptionExpiring")({
// //       companyName,
// //       urgency,
// //       expiryDateLabel,
// //       daysRemaining,
// //       primaryColor: primaryColor || "#3E63FF",
// //       isUrgent: daysRemaining <= 2,
// //     });

// //     await client.emails.send({
// //       from: RESEND_FROM_EMAIL,
// //       to: toEmail,
// //       subject: `Your GameOn subscription ${urgency}`,
// //       html,
// //     });
// //   }

// //   async sendTestEmail(toEmail: string): Promise<void> {
// //     if (!client || !RESEND_FROM_EMAIL) {
// //       throw new Error(
// //         "Resend not configured - set RESEND_API_KEY and RESEND_FROM_EMAIL",
// //       );
// //     }

// //     const html = getTemplate("subscriptionExpiring")({
// //       companyName: "Test Company",
// //       urgency: "expires in 5 days",
// //       expiryDateLabel: new Date(
// //         Date.now() + 5 * 24 * 60 * 60 * 1000,
// //       ).toLocaleDateString("en-IN", {
// //         day: "2-digit",
// //         month: "long",
// //         year: "numeric",
// //       }),
// //       daysRemaining: 5,
// //       primaryColor: "#3E63FF",
// //       isUrgent: false,
// //     });

// //     await client.emails.send({
// //       from: RESEND_FROM_EMAIL,
// //       to: toEmail,
// //       subject: "[TEST] Your GameOn subscription expires in 5 days",
// //       html,
// //     });
// //   }

// //   async sendEODReportEmail(
// //     toEmails: string[],
// //     data: {
// //       tenantName: string;
// //       tenantLogoUrl?: string | null;
// //       primaryColor?: string | null;
// //       dateLabel: string;
// //       branchLabel: string;
// //       managerName?: string | null;
// //       subjectDateLabel: string;
// //       sendTimeLabel: string;
// //       totalSaleAmount: string;
// //       grossSaleAmount?: string;
// //       hasGrossDifference?: boolean;
// //       cashAmount?: string | null;
// //       upiAmount?: string | null;
// //       cardAmount?: string | null;
// //       appAmount?: string | null;
// //       otherAmount?: string | null;
// //       cashPct?: number;
// //       upiPct?: number;
// //       cardPct?: number;
// //       appPct?: number;
// //       otherPct?: number;
// //       hasReversal: boolean;
// //       reversalAmount?: string;
// //       reversalCount?: number;
// //       hasGameReversal?: boolean;
// //       gameReversalAmount?: string;
// //       gameReversalCount?: number;
// //       gameReversalPlural?: boolean;
// //       hasDirectSale?: boolean;
// //       inventoryAmount?: string | null;
// //       redemptionAmount?: string | null;
// //       reissueAmount?: string | null;
// //       // NEW - parties. Were entirely absent from this email before -
// //       // buildEmailVars (eodEmail.service.ts) now computes these from
// //       // summary.parties, but they ALSO have to be listed here AND in
// //       // the explicit getTemplate("eodReport")({...}) call below -
// //       // this function builds that object field-by-field, it does NOT
// //       // spread `...data`, so anything missing from both of those two
// //       // spots silently never reaches the template no matter what
// //       // buildEmailVars sends in.
// //       hasParties?: boolean;
// //       partyCount?: number;
// //       partyCardCount?: number;
// //       partyRevenueAmount?: string | null;
// //       hasVoidedParties?: boolean;
// //       partyVoidedCount?: number;
// //       hasComparison?: boolean;
// //       comparisonUp?: boolean;
// //       comparisonPct?: number | null;
// //       totalPlays?: number;
// //       branchAddress?: string | null;
// //       branchPhone?: string | null;
// //       supportEmail?: string | null;
// //       website?: string | null;
// //       pdfBuffer: Buffer;
// //       pdfFileName: string;
// //     },
// //   ): Promise<void> {
// //     if (!client || !RESEND_FROM_EMAIL) {
// //       throw new Error(
// //         "Resend not configured - set RESEND_API_KEY and RESEND_FROM_EMAIL",
// //       );
// //     }
// //     if (!toEmails.length) {
// //       throw new Error("At least one recipient email is required");
// //     }

// //     const primaryColor = data.primaryColor || "#3E63FF";
// //     const html = getTemplate("eodReport")({
// //       tenantName: data.tenantName,
// //       tenantLogoUrl: data.tenantLogoUrl,
// //       tenantInitial: (data.tenantName || "G")[0].toUpperCase(),
// //       primaryColor,
// //       primaryColorDark: darkenColor(primaryColor, 0.28),
// //       dateLabel: data.dateLabel,
// //       branchLabel: data.branchLabel,
// //       managerName: data.managerName,
// //       sendTimeLabel: data.sendTimeLabel,
// //       totalSaleAmount: data.totalSaleAmount,
// //       grossSaleAmount: data.grossSaleAmount,
// //       hasGrossDifference: data.hasGrossDifference,
// //       hasModeBreakdown: !!(
// //         data.cashAmount ||
// //         data.upiAmount ||
// //         data.cardAmount ||
// //         data.appAmount ||
// //         data.otherAmount
// //       ),
// //       cashAmount: data.cashAmount,
// //       upiAmount: data.upiAmount,
// //       cardAmount: data.cardAmount,
// //       appAmount: data.appAmount,
// //       otherAmount: data.otherAmount,
// //       cashPct: data.cashPct,
// //       upiPct: data.upiPct,
// //       cardPct: data.cardPct,
// //       appPct: data.appPct,
// //       otherPct: data.otherPct,
// //       hasReversal: data.hasReversal,
// //       reversalAmount: data.reversalAmount,
// //       reversalCount: data.reversalCount,
// //       reversalPlural: (data.reversalCount ?? 0) !== 1,
// //       hasGameReversal: data.hasGameReversal,
// //       gameReversalAmount: data.gameReversalAmount,
// //       gameReversalCount: data.gameReversalCount,
// //       gameReversalPlural: data.gameReversalPlural,
// //       hasDirectSale: data.hasDirectSale,
// //       inventoryAmount: data.inventoryAmount,
// //       redemptionAmount: data.redemptionAmount,
// //       reissueAmount: data.reissueAmount,
// //       hasParties: data.hasParties,
// //       partyCount: data.partyCount,
// //       partyCardCount: data.partyCardCount,
// //       partyRevenueAmount: data.partyRevenueAmount,
// //       hasVoidedParties: data.hasVoidedParties,
// //       partyVoidedCount: data.partyVoidedCount,
// //       hasComparison: data.hasComparison,
// //       comparisonUp: data.comparisonUp,
// //       comparisonPct: data.comparisonPct,
// //       totalPlays: data.totalPlays,
// //       branchAddress: data.branchAddress,
// //       branchPhone: data.branchPhone,
// //       supportEmail: data.supportEmail,
// //       website: data.website,
// //       websiteLabel: data.website?.replace(/^https?:\/\//, ""),
// //     });

// //     await client.emails.send({
// //       from: RESEND_FROM_EMAIL,
// //       to: toEmails,
// //       subject: `Daily Sale Report — ${data.branchLabel} — ${data.subjectDateLabel}`,
// //       html,
// //       attachments: [
// //         {
// //           filename: data.pdfFileName,
// //           content: data.pdfBuffer.toString("base64"),
// //         },
// //       ],
// //     });
// //   }

// //   // The Cash Drawer Daily Report email.
// //   async sendCashDrawerReportEmail(
// //     toEmails: string[],
// //     data: {
// //       tenantName: string;
// //       tenantLogoUrl?: string | null;
// //       primaryColor?: string | null;
// //       dateLabel: string;
// //       branchLabel: string;
// //       subjectDateLabel: string;
// //       sendTimeLabel: string;
// //       openingMain: number | null;
// //       closingMain: number | null;
// //       openingPetty: number | null;
// //       closingPetty: number | null;
// //       cashSalesTotal: number;
// //       // NEW (Phase E) - breakdown of today's cash sales by source
// //       // (card recharges/reissues, direct sales, party/booking
// //       // payments) - optional, shown as one brief line only when
// //       // there's more than one source; full detail is in the PDF.
// //       cashSalesBySource?: {
// //         sourceType: string;
// //         label: string;
// //         amount: number;
// //       }[];
// //       expensesFromMain: number;
// //       expensesFromPetty: number;
// //       transferredToPetty: number;
// //       handoverSent?: number;
// //       handoverReceived?: number;
// //       handoverReturned?: number;
// //       isClosed: boolean;
// //       varianceMain: number | null;
// //       variancePetty: number | null;
// //       hasVariance: boolean;
// //       // NEW - genuinely the itemized expense rows (time, which
// //       // account, reason, who logged it, amount), rendered as a table
// //       // in the email body and matched 1:1 in the attached PDF below.
// //       expenseEntries?: {
// //         time: Date | string;
// //         account: "main" | "petty";
// //         amount: number;
// //         note: string;
// //         performedByName: string;
// //       }[];
// //       supportEmail?: string | null;
// //       website?: string | null;
// //       // NEW - optional, since any caller without a built PDF can
// //       // still send the plain summary email.
// //       pdfBuffer?: Buffer;
// //       pdfFileName?: string;
// //     },
// //   ): Promise<void> {
// //     if (!client || !RESEND_FROM_EMAIL) {
// //       throw new Error(
// //         "Resend not configured - set RESEND_API_KEY and RESEND_FROM_EMAIL",
// //       );
// //     }
// //     if (!toEmails.length) {
// //       throw new Error("At least one recipient email is required");
// //     }

// //     const primaryColor = data.primaryColor || "#3E63FF";
// //     const fmt = (n: number | null) =>
// //       n == null ? "—" : n.toLocaleString("en-IN", { minimumFractionDigits: 2 });

// //     const netMain =
// //       data.closingMain != null && data.openingMain != null
// //         ? data.closingMain - data.openingMain
// //         : null;
// //     const netPetty =
// //       data.closingPetty != null && data.openingPetty != null
// //         ? data.closingPetty - data.openingPetty
// //         : null;

// //     // NEW - genuinely builds the Handlebars-ready expense rows (time
// //     // formatted in IST, a readable account label, amount formatted)
// //     // for the itemized table added to the template above.
// //     const entries = data.expenseEntries ?? [];
// //     const expenses = entries.map((e) => ({
// //       timeLabel: new Date(e.time).toLocaleTimeString("en-IN", {
// //         hour: "2-digit",
// //         minute: "2-digit",
// //         timeZone: "Asia/Kolkata",
// //       }),
// //       isMain: e.account === "main",
// //       accountLabel: e.account === "main" ? "Main" : "Petty",
// //       note: e.note,
// //       performedByName: e.performedByName,
// //       amount: fmt(e.amount),
// //     }));
// //     const totalExpenses = entries.reduce((s, e) => s + e.amount, 0);

// //     // NEW (Phase E) - one brief "from: X · Y · Z" line, only when
// //     // cash came from more than one source today - a branch that only
// //     // ever takes card recharges in cash gains nothing from a line
// //     // that would just repeat the Cash Sales figure above it.
// //     const bySource = data.cashSalesBySource ?? [];
// //     const hasCashSalesBreakdown = bySource.length > 1;
// //     const cashSalesBreakdownLine = hasCashSalesBreakdown
// //       ? bySource.map((s) => `${s.label} ${fmt(s.amount)}`).join("  •  ")
// //       : null;

// //     const html = getTemplate("cashDrawerReport")({
// //       tenantName: data.tenantName,
// //       tenantLogoUrl: data.tenantLogoUrl,
// //       tenantInitial: (data.tenantName || "G")[0].toUpperCase(),
// //       primaryColor,
// //       primaryColorDark: darkenColor(primaryColor, 0.28),
// //       dateLabel: data.dateLabel,
// //       branchLabel: data.branchLabel,
// //       sendTimeLabel: data.sendTimeLabel,
// //       openingMain: fmt(data.openingMain),
// //       closingMain: fmt(data.closingMain),
// //       openingPetty: fmt(data.openingPetty),
// //       closingPetty: fmt(data.closingPetty),
// //       cashSalesTotal: fmt(data.cashSalesTotal),
// //       hasCashSalesBreakdown,
// //       cashSalesBreakdownLine,
// //       expensesFromMain: fmt(data.expensesFromMain),
// //       expensesFromPetty: fmt(data.expensesFromPetty),
// //       transferredToPetty: fmt(data.transferredToPetty),
// //       hasHandover:
// //         (data.handoverSent ?? 0) > 0 ||
// //         (data.handoverReceived ?? 0) > 0 ||
// //         (data.handoverReturned ?? 0) > 0,
// //       handoverSent:
// //         (data.handoverSent ?? 0) > 0 ? fmt(data.handoverSent!) : null,
// //       handoverReceived:
// //         (data.handoverReceived ?? 0) > 0 ? fmt(data.handoverReceived!) : null,
// //       handoverReturned:
// //         (data.handoverReturned ?? 0) > 0 ? fmt(data.handoverReturned!) : null,
// //       isClosed: data.isClosed,
// //       hasVariance: data.hasVariance,
// //       varianceMain:
// //         data.varianceMain != null ? fmt(Math.abs(data.varianceMain)) : null,
// //       variancePetty:
// //         data.variancePetty != null ? fmt(Math.abs(data.variancePetty)) : null,
// //       varianceMainIsShort: (data.varianceMain ?? 0) < 0,
// //       variancePettyIsShort: (data.variancePetty ?? 0) < 0,
// //       netMain: netMain != null ? fmt(Math.abs(netMain)) : null,
// //       netMainIsPositive: (netMain ?? 0) >= 0,
// //       netPetty: netPetty != null ? fmt(Math.abs(netPetty)) : null,
// //       netPettyIsPositive: (netPetty ?? 0) >= 0,
// //       // NEW
// //       hasExpenses: entries.length > 0,
// //       expenseCount: entries.length,
// //       expenses,
// //       totalExpenses: fmt(totalExpenses),
// //       supportEmail: data.supportEmail,
// //       website: data.website,
// //       websiteLabel: data.website?.replace(/^https?:\/\//, ""),
// //     });

// //     await client.emails.send({
// //       from: RESEND_FROM_EMAIL,
// //       to: toEmails,
// //       subject: `Cash Drawer Report — ${data.branchLabel} — ${data.subjectDateLabel}`,
// //       html,
// //       // NEW - attached only when a PDF was actually built.
// //       ...(data.pdfBuffer && data.pdfFileName
// //         ? {
// //             attachments: [
// //               {
// //                 filename: data.pdfFileName,
// //                 content: data.pdfBuffer.toString("base64"),
// //               },
// //             ],
// //           }
// //         : {}),
// //     });
// //   }
// // }

// // export default new EmailService();

// // import { Resend } from "resend";
// // import Handlebars from "handlebars";
// // import fs from "fs";
// // import path from "path";

// // const RESEND_API_KEY = process.env.RESEND_API_KEY;
// // const RESEND_FROM_EMAIL = process.env.RESEND_FROM_EMAIL;

// // const client = RESEND_API_KEY ? new Resend(RESEND_API_KEY) : null;

// // function getTemplate(name: string): HandlebarsTemplateDelegate {
// //   const filePath = path.join(__dirname, "../templates", `${name}.hbs`);
// //   const source = fs.readFileSync(filePath, "utf-8");
// //   return Handlebars.compile(source);
// // }

// // function darkenColor(hex: string, amount = 0.25): string {
// //   const m = hex.replace("#", "");
// //   const bigint = parseInt(m, 16);
// //   if (isNaN(bigint)) return hex;
// //   const r = Math.round(((bigint >> 16) & 255) * (1 - amount));
// //   const g = Math.round(((bigint >> 8) & 255) * (1 - amount));
// //   const b = Math.round((bigint & 255) * (1 - amount));
// //   return `#${[r, g, b].map((c) => c.toString(16).padStart(2, "0")).join("")}`;
// // }

// // class EmailService {
// //   async sendSubscriptionExpiringEmail(
// //     toEmail: string,
// //     companyName: string,
// //     daysRemaining: number,
// //     expiresOn: Date,
// //     primaryColor?: string | null,
// //   ): Promise<void> {
// //     if (!client || !RESEND_FROM_EMAIL) {
// //       throw new Error(
// //         "Resend not configured - set RESEND_API_KEY and RESEND_FROM_EMAIL",
// //       );
// //     }

// //     const expiryDateLabel = expiresOn.toLocaleDateString("en-IN", {
// //       day: "2-digit",
// //       month: "long",
// //       year: "numeric",
// //     });
// //     const urgency =
// //       daysRemaining <= 1
// //         ? "expires tomorrow"
// //         : `expires in ${daysRemaining} days`;

// //     const html = getTemplate("subscriptionExpiring")({
// //       companyName,
// //       urgency,
// //       expiryDateLabel,
// //       daysRemaining,
// //       primaryColor: primaryColor || "#3E63FF",
// //       isUrgent: daysRemaining <= 2,
// //     });

// //     await client.emails.send({
// //       from: RESEND_FROM_EMAIL,
// //       to: toEmail,
// //       subject: `Your GameOn subscription ${urgency}`,
// //       html,
// //     });
// //   }

// //   async sendTestEmail(toEmail: string): Promise<void> {
// //     if (!client || !RESEND_FROM_EMAIL) {
// //       throw new Error(
// //         "Resend not configured - set RESEND_API_KEY and RESEND_FROM_EMAIL",
// //       );
// //     }

// //     const html = getTemplate("subscriptionExpiring")({
// //       companyName: "Test Company",
// //       urgency: "expires in 5 days",
// //       expiryDateLabel: new Date(
// //         Date.now() + 5 * 24 * 60 * 60 * 1000,
// //       ).toLocaleDateString("en-IN", {
// //         day: "2-digit",
// //         month: "long",
// //         year: "numeric",
// //       }),
// //       daysRemaining: 5,
// //       primaryColor: "#3E63FF",
// //       isUrgent: false,
// //     });

// //     await client.emails.send({
// //       from: RESEND_FROM_EMAIL,
// //       to: toEmail,
// //       subject: "[TEST] Your GameOn subscription expires in 5 days",
// //       html,
// //     });
// //   }

// //   async sendEODReportEmail(
// //     toEmails: string[],
// //     data: {
// //       tenantName: string;
// //       tenantLogoUrl?: string | null;
// //       primaryColor?: string | null;
// //       dateLabel: string;
// //       branchLabel: string;
// //       managerName?: string | null;
// //       subjectDateLabel: string;
// //       sendTimeLabel: string;
// //       totalSaleAmount: string;
// //       grossSaleAmount?: string;
// //       hasGrossDifference?: boolean;
// //       cashAmount?: string | null;
// //       upiAmount?: string | null;
// //       cardAmount?: string | null;
// //       appAmount?: string | null;
// //       otherAmount?: string | null;
// //       cashPct?: number;
// //       upiPct?: number;
// //       cardPct?: number;
// //       appPct?: number;
// //       otherPct?: number;
// //       hasReversal: boolean;
// //       reversalAmount?: string;
// //       reversalCount?: number;
// //       hasGameReversal?: boolean;
// //       gameReversalAmount?: string;
// //       gameReversalCount?: number;
// //       gameReversalPlural?: boolean;
// //       hasDirectSale?: boolean;
// //       inventoryAmount?: string | null;
// //       redemptionAmount?: string | null;
// //       reissueAmount?: string | null;
// //       // NEW - parties. Were entirely absent from this email before -
// //       // buildEmailVars (eodEmail.service.ts) now computes these from
// //       // summary.parties, but they ALSO have to be listed here AND in
// //       // the explicit getTemplate("eodReport")({...}) call below -
// //       // this function builds that object field-by-field, it does NOT
// //       // spread `...data`, so anything missing from both of those two
// //       // spots silently never reaches the template no matter what
// //       // buildEmailVars sends in.
// //       hasParties?: boolean;
// //       partyCount?: number;
// //       partyCardCount?: number;
// //       partyRevenueAmount?: string | null;
// //       hasVoidedParties?: boolean;
// //       partyVoidedCount?: number;
// //       hasComparison?: boolean;
// //       comparisonUp?: boolean;
// //       comparisonPct?: number | null;
// //       totalPlays?: number;
// //       branchAddress?: string | null;
// //       branchPhone?: string | null;
// //       supportEmail?: string | null;
// //       website?: string | null;
// //       pdfBuffer: Buffer;
// //       pdfFileName: string;
// //     },
// //   ): Promise<void> {
// //     if (!client || !RESEND_FROM_EMAIL) {
// //       throw new Error(
// //         "Resend not configured - set RESEND_API_KEY and RESEND_FROM_EMAIL",
// //       );
// //     }
// //     if (!toEmails.length) {
// //       throw new Error("At least one recipient email is required");
// //     }

// //     const primaryColor = data.primaryColor || "#3E63FF";
// //     const html = getTemplate("eodReport")({
// //       tenantName: data.tenantName,
// //       tenantLogoUrl: data.tenantLogoUrl,
// //       tenantInitial: (data.tenantName || "G")[0].toUpperCase(),
// //       primaryColor,
// //       primaryColorDark: darkenColor(primaryColor, 0.28),
// //       dateLabel: data.dateLabel,
// //       branchLabel: data.branchLabel,
// //       managerName: data.managerName,
// //       sendTimeLabel: data.sendTimeLabel,
// //       totalSaleAmount: data.totalSaleAmount,
// //       grossSaleAmount: data.grossSaleAmount,
// //       hasGrossDifference: data.hasGrossDifference,
// //       hasModeBreakdown: !!(
// //         data.cashAmount ||
// //         data.upiAmount ||
// //         data.cardAmount ||
// //         data.appAmount ||
// //         data.otherAmount
// //       ),
// //       cashAmount: data.cashAmount,
// //       upiAmount: data.upiAmount,
// //       cardAmount: data.cardAmount,
// //       appAmount: data.appAmount,
// //       otherAmount: data.otherAmount,
// //       cashPct: data.cashPct,
// //       upiPct: data.upiPct,
// //       cardPct: data.cardPct,
// //       appPct: data.appPct,
// //       otherPct: data.otherPct,
// //       hasReversal: data.hasReversal,
// //       reversalAmount: data.reversalAmount,
// //       reversalCount: data.reversalCount,
// //       reversalPlural: (data.reversalCount ?? 0) !== 1,
// //       hasGameReversal: data.hasGameReversal,
// //       gameReversalAmount: data.gameReversalAmount,
// //       gameReversalCount: data.gameReversalCount,
// //       gameReversalPlural: data.gameReversalPlural,
// //       hasDirectSale: data.hasDirectSale,
// //       inventoryAmount: data.inventoryAmount,
// //       redemptionAmount: data.redemptionAmount,
// //       reissueAmount: data.reissueAmount,
// //       hasParties: data.hasParties,
// //       partyCount: data.partyCount,
// //       partyCardCount: data.partyCardCount,
// //       partyRevenueAmount: data.partyRevenueAmount,
// //       hasVoidedParties: data.hasVoidedParties,
// //       partyVoidedCount: data.partyVoidedCount,
// //       hasComparison: data.hasComparison,
// //       comparisonUp: data.comparisonUp,
// //       comparisonPct: data.comparisonPct,
// //       totalPlays: data.totalPlays,
// //       branchAddress: data.branchAddress,
// //       branchPhone: data.branchPhone,
// //       supportEmail: data.supportEmail,
// //       website: data.website,
// //       websiteLabel: data.website?.replace(/^https?:\/\//, ""),
// //     });

// //     await client.emails.send({
// //       from: RESEND_FROM_EMAIL,
// //       to: toEmails,
// //       subject: `Daily Sale Report — ${data.branchLabel} — ${data.subjectDateLabel}`,
// //       html,
// //       attachments: [
// //         {
// //           filename: data.pdfFileName,
// //           content: data.pdfBuffer.toString("base64"),
// //         },
// //       ],
// //     });
// //   }

// //   // The Cash Drawer Daily Report email.
// //   async sendCashDrawerReportEmail(
// //     toEmails: string[],
// //     data: {
// //       tenantName: string;
// //       tenantLogoUrl?: string | null;
// //       primaryColor?: string | null;
// //       dateLabel: string;
// //       branchLabel: string;
// //       subjectDateLabel: string;
// //       sendTimeLabel: string;
// //       openingMain: number | null;
// //       closingMain: number | null;
// //       openingPetty: number | null;
// //       closingPetty: number | null;
// //       cashSalesTotal: number;
// //       // NEW (Phase E) - breakdown of today's cash sales by source
// //       // (card recharges/reissues, direct sales, party/booking
// //       // payments) - optional, shown as one brief line only when
// //       // there's more than one source; full detail is in the PDF.
// //       cashSalesBySource?: {
// //         sourceType: string;
// //         label: string;
// //         amount: number;
// //       }[];
// //       expensesFromMain: number;
// //       expensesFromPetty: number;
// //       transferredToPetty: number;
// //       isClosed: boolean;
// //       varianceMain: number | null;
// //       variancePetty: number | null;
// //       hasVariance: boolean;
// //       // NEW - genuinely the itemized expense rows (time, which
// //       // account, reason, who logged it, amount), rendered as a table
// //       // in the email body and matched 1:1 in the attached PDF below.
// //       expenseEntries?: {
// //         time: Date | string;
// //         account: "main" | "petty";
// //         amount: number;
// //         note: string;
// //         performedByName: string;
// //       }[];
// //       supportEmail?: string | null;
// //       website?: string | null;
// //       // NEW - optional, since any caller without a built PDF can
// //       // still send the plain summary email.
// //       pdfBuffer?: Buffer;
// //       pdfFileName?: string;
// //     },
// //   ): Promise<void> {
// //     if (!client || !RESEND_FROM_EMAIL) {
// //       throw new Error(
// //         "Resend not configured - set RESEND_API_KEY and RESEND_FROM_EMAIL",
// //       );
// //     }
// //     if (!toEmails.length) {
// //       throw new Error("At least one recipient email is required");
// //     }

// //     const primaryColor = data.primaryColor || "#3E63FF";
// //     const fmt = (n: number | null) =>
// //       n == null ? "—" : n.toLocaleString("en-IN", { minimumFractionDigits: 2 });

// //     const netMain =
// //       data.closingMain != null && data.openingMain != null
// //         ? data.closingMain - data.openingMain
// //         : null;
// //     const netPetty =
// //       data.closingPetty != null && data.openingPetty != null
// //         ? data.closingPetty - data.openingPetty
// //         : null;

// //     // NEW - genuinely builds the Handlebars-ready expense rows (time
// //     // formatted in IST, a readable account label, amount formatted)
// //     // for the itemized table added to the template above.
// //     const entries = data.expenseEntries ?? [];
// //     const expenses = entries.map((e) => ({
// //       timeLabel: new Date(e.time).toLocaleTimeString("en-IN", {
// //         hour: "2-digit",
// //         minute: "2-digit",
// //         timeZone: "Asia/Kolkata",
// //       }),
// //       isMain: e.account === "main",
// //       accountLabel: e.account === "main" ? "Main" : "Petty",
// //       note: e.note,
// //       performedByName: e.performedByName,
// //       amount: fmt(e.amount),
// //     }));
// //     const totalExpenses = entries.reduce((s, e) => s + e.amount, 0);

// //     // NEW (Phase E) - one brief "from: X · Y · Z" line, only when
// //     // cash came from more than one source today - a branch that only
// //     // ever takes card recharges in cash gains nothing from a line
// //     // that would just repeat the Cash Sales figure above it.
// //     const bySource = data.cashSalesBySource ?? [];
// //     const hasCashSalesBreakdown = bySource.length > 1;
// //     const cashSalesBreakdownLine = hasCashSalesBreakdown
// //       ? bySource.map((s) => `${s.label} ${fmt(s.amount)}`).join("  •  ")
// //       : null;

// //     const html = getTemplate("cashDrawerReport")({
// //       tenantName: data.tenantName,
// //       tenantLogoUrl: data.tenantLogoUrl,
// //       tenantInitial: (data.tenantName || "G")[0].toUpperCase(),
// //       primaryColor,
// //       primaryColorDark: darkenColor(primaryColor, 0.28),
// //       dateLabel: data.dateLabel,
// //       branchLabel: data.branchLabel,
// //       sendTimeLabel: data.sendTimeLabel,
// //       openingMain: fmt(data.openingMain),
// //       closingMain: fmt(data.closingMain),
// //       openingPetty: fmt(data.openingPetty),
// //       closingPetty: fmt(data.closingPetty),
// //       cashSalesTotal: fmt(data.cashSalesTotal),
// //       hasCashSalesBreakdown,
// //       cashSalesBreakdownLine,
// //       expensesFromMain: fmt(data.expensesFromMain),
// //       expensesFromPetty: fmt(data.expensesFromPetty),
// //       transferredToPetty: fmt(data.transferredToPetty),
// //       isClosed: data.isClosed,
// //       hasVariance: data.hasVariance,
// //       varianceMain:
// //         data.varianceMain != null ? fmt(Math.abs(data.varianceMain)) : null,
// //       variancePetty:
// //         data.variancePetty != null ? fmt(Math.abs(data.variancePetty)) : null,
// //       varianceMainIsShort: (data.varianceMain ?? 0) < 0,
// //       variancePettyIsShort: (data.variancePetty ?? 0) < 0,
// //       netMain: netMain != null ? fmt(Math.abs(netMain)) : null,
// //       netMainIsPositive: (netMain ?? 0) >= 0,
// //       netPetty: netPetty != null ? fmt(Math.abs(netPetty)) : null,
// //       netPettyIsPositive: (netPetty ?? 0) >= 0,
// //       // NEW
// //       hasExpenses: entries.length > 0,
// //       expenseCount: entries.length,
// //       expenses,
// //       totalExpenses: fmt(totalExpenses),
// //       supportEmail: data.supportEmail,
// //       website: data.website,
// //       websiteLabel: data.website?.replace(/^https?:\/\//, ""),
// //     });

// //     await client.emails.send({
// //       from: RESEND_FROM_EMAIL,
// //       to: toEmails,
// //       subject: `Cash Drawer Report — ${data.branchLabel} — ${data.subjectDateLabel}`,
// //       html,
// //       // NEW - attached only when a PDF was actually built.
// //       ...(data.pdfBuffer && data.pdfFileName
// //         ? {
// //             attachments: [
// //               {
// //                 filename: data.pdfFileName,
// //                 content: data.pdfBuffer.toString("base64"),
// //               },
// //             ],
// //           }
// //         : {}),
// //     });
// //   }
// // }

// // export default new EmailService();

// import { Resend } from "resend";
// import Handlebars from "handlebars";
// import fs from "fs";
// import path from "path";

// const RESEND_API_KEY = process.env.RESEND_API_KEY;
// const RESEND_FROM_EMAIL = process.env.RESEND_FROM_EMAIL;

// const client = RESEND_API_KEY ? new Resend(RESEND_API_KEY) : null;

// function getTemplate(name: string): HandlebarsTemplateDelegate {
//   const filePath = path.join(__dirname, "../templates", `${name}.hbs`);
//   const source = fs.readFileSync(filePath, "utf-8");
//   return Handlebars.compile(source);
// }

// function darkenColor(hex: string, amount = 0.25): string {
//   const m = hex.replace("#", "");
//   const bigint = parseInt(m, 16);
//   if (isNaN(bigint)) return hex;
//   const r = Math.round(((bigint >> 16) & 255) * (1 - amount));
//   const g = Math.round(((bigint >> 8) & 255) * (1 - amount));
//   const b = Math.round((bigint & 255) * (1 - amount));
//   return `#${[r, g, b].map((c) => c.toString(16).padStart(2, "0")).join("")}`;
// }

// class EmailService {
//   async sendSubscriptionExpiringEmail(
//     toEmail: string,
//     companyName: string,
//     daysRemaining: number,
//     expiresOn: Date,
//     primaryColor?: string | null,
//   ): Promise<void> {
//     if (!client || !RESEND_FROM_EMAIL) {
//       throw new Error(
//         "Resend not configured - set RESEND_API_KEY and RESEND_FROM_EMAIL",
//       );
//     }

//     const expiryDateLabel = expiresOn.toLocaleDateString("en-IN", {
//       day: "2-digit",
//       month: "long",
//       year: "numeric",
//     });
//     const urgency =
//       daysRemaining <= 1
//         ? "expires tomorrow"
//         : `expires in ${daysRemaining} days`;

//     const html = getTemplate("subscriptionExpiring")({
//       companyName,
//       urgency,
//       expiryDateLabel,
//       daysRemaining,
//       primaryColor: primaryColor || "#3E63FF",
//       isUrgent: daysRemaining <= 2,
//     });

//     await client.emails.send({
//       from: RESEND_FROM_EMAIL,
//       to: toEmail,
//       subject: `Your GameOn subscription ${urgency}`,
//       html,
//     });
//   }

//   async sendTestEmail(toEmail: string): Promise<void> {
//     if (!client || !RESEND_FROM_EMAIL) {
//       throw new Error(
//         "Resend not configured - set RESEND_API_KEY and RESEND_FROM_EMAIL",
//       );
//     }

//     const html = getTemplate("subscriptionExpiring")({
//       companyName: "Test Company",
//       urgency: "expires in 5 days",
//       expiryDateLabel: new Date(
//         Date.now() + 5 * 24 * 60 * 60 * 1000,
//       ).toLocaleDateString("en-IN", {
//         day: "2-digit",
//         month: "long",
//         year: "numeric",
//       }),
//       daysRemaining: 5,
//       primaryColor: "#3E63FF",
//       isUrgent: false,
//     });

//     await client.emails.send({
//       from: RESEND_FROM_EMAIL,
//       to: toEmail,
//       subject: "[TEST] Your GameOn subscription expires in 5 days",
//       html,
//     });
//   }

//   async sendEODReportEmail(
//     toEmails: string[],
//     data: {
//       tenantName: string;
//       tenantLogoUrl?: string | null;
//       primaryColor?: string | null;
//       dateLabel: string;
//       branchLabel: string;
//       managerName?: string | null;
//       subjectDateLabel: string;
//       sendTimeLabel: string;
//       totalSaleAmount: string;
//       grossSaleAmount?: string;
//       hasGrossDifference?: boolean;
//       cashAmount?: string | null;
//       upiAmount?: string | null;
//       cardAmount?: string | null;
//       appAmount?: string | null;
//       otherAmount?: string | null;
//       cashPct?: number;
//       upiPct?: number;
//       cardPct?: number;
//       appPct?: number;
//       otherPct?: number;
//       hasReversal: boolean;
//       reversalAmount?: string;
//       reversalCount?: number;
//       hasGameReversal?: boolean;
//       gameReversalAmount?: string;
//       gameReversalCount?: number;
//       gameReversalPlural?: boolean;
//       hasDirectSale?: boolean;
//       inventoryAmount?: string | null;
//       redemptionAmount?: string | null;
//       reissueAmount?: string | null;
//       // NEW - parties. Were entirely absent from this email before -
//       // buildEmailVars (eodEmail.service.ts) now computes these from
//       // summary.parties, but they ALSO have to be listed here AND in
//       // the explicit getTemplate("eodReport")({...}) call below -
//       // this function builds that object field-by-field, it does NOT
//       // spread `...data`, so anything missing from both of those two
//       // spots silently never reaches the template no matter what
//       // buildEmailVars sends in.
//       hasParties?: boolean;
//       partyCount?: number;
//       partyCardCount?: number;
//       partyRevenueAmount?: string | null;
//       hasVoidedParties?: boolean;
//       partyVoidedCount?: number;
//       hasComparison?: boolean;
//       comparisonUp?: boolean;
//       comparisonPct?: number | null;
//       totalPlays?: number;
//       branchAddress?: string | null;
//       branchPhone?: string | null;
//       supportEmail?: string | null;
//       website?: string | null;
//       pdfBuffer: Buffer;
//       pdfFileName: string;
//     },
//   ): Promise<void> {
//     if (!client || !RESEND_FROM_EMAIL) {
//       throw new Error(
//         "Resend not configured - set RESEND_API_KEY and RESEND_FROM_EMAIL",
//       );
//     }
//     if (!toEmails.length) {
//       throw new Error("At least one recipient email is required");
//     }

//     const primaryColor = data.primaryColor || "#3E63FF";
//     const html = getTemplate("eodReport")({
//       tenantName: data.tenantName,
//       tenantLogoUrl: data.tenantLogoUrl,
//       tenantInitial: (data.tenantName || "G")[0].toUpperCase(),
//       primaryColor,
//       primaryColorDark: darkenColor(primaryColor, 0.28),
//       dateLabel: data.dateLabel,
//       branchLabel: data.branchLabel,
//       managerName: data.managerName,
//       sendTimeLabel: data.sendTimeLabel,
//       totalSaleAmount: data.totalSaleAmount,
//       grossSaleAmount: data.grossSaleAmount,
//       hasGrossDifference: data.hasGrossDifference,
//       hasModeBreakdown: !!(
//         data.cashAmount ||
//         data.upiAmount ||
//         data.cardAmount ||
//         data.appAmount ||
//         data.otherAmount
//       ),
//       cashAmount: data.cashAmount,
//       upiAmount: data.upiAmount,
//       cardAmount: data.cardAmount,
//       appAmount: data.appAmount,
//       otherAmount: data.otherAmount,
//       cashPct: data.cashPct,
//       upiPct: data.upiPct,
//       cardPct: data.cardPct,
//       appPct: data.appPct,
//       otherPct: data.otherPct,
//       hasReversal: data.hasReversal,
//       reversalAmount: data.reversalAmount,
//       reversalCount: data.reversalCount,
//       reversalPlural: (data.reversalCount ?? 0) !== 1,
//       hasGameReversal: data.hasGameReversal,
//       gameReversalAmount: data.gameReversalAmount,
//       gameReversalCount: data.gameReversalCount,
//       gameReversalPlural: data.gameReversalPlural,
//       hasDirectSale: data.hasDirectSale,
//       inventoryAmount: data.inventoryAmount,
//       redemptionAmount: data.redemptionAmount,
//       reissueAmount: data.reissueAmount,
//       hasParties: data.hasParties,
//       partyCount: data.partyCount,
//       partyCardCount: data.partyCardCount,
//       partyRevenueAmount: data.partyRevenueAmount,
//       hasVoidedParties: data.hasVoidedParties,
//       partyVoidedCount: data.partyVoidedCount,
//       hasComparison: data.hasComparison,
//       comparisonUp: data.comparisonUp,
//       comparisonPct: data.comparisonPct,
//       totalPlays: data.totalPlays,
//       branchAddress: data.branchAddress,
//       branchPhone: data.branchPhone,
//       supportEmail: data.supportEmail,
//       website: data.website,
//       websiteLabel: data.website?.replace(/^https?:\/\//, ""),
//     });

//     await client.emails.send({
//       from: RESEND_FROM_EMAIL,
//       to: toEmails,
//       subject: `Daily Sale Report — ${data.branchLabel} — ${data.subjectDateLabel}`,
//       html,
//       attachments: [
//         {
//           filename: data.pdfFileName,
//           content: data.pdfBuffer.toString("base64"),
//         },
//       ],
//     });
//   }

//   // The Cash Drawer Daily Report email.
//   async sendPeriodicReportEmail(
//     toEmails: string[],
//     data: {
//       tenantName: string;
//       tenantLogoUrl?: string | null;
//       primaryColor?: string | null;
//       title: string;
//       periodLabel: string;
//       rangeLabel: string;
//       branchLabel: string;
//       values: Record<string, unknown>;
//       pdfBuffer?: Buffer;
//       pdfFileName?: string;
//       supportEmail?: string | null;
//       website?: string | null;
//     },
//   ): Promise<void> {
//     if (!client || !RESEND_FROM_EMAIL) {
//       throw new Error(
//         "Resend not configured - set RESEND_API_KEY and RESEND_FROM_EMAIL",
//       );
//     }
//     if (!toEmails.length) {
//       throw new Error("At least one recipient email is required");
//     }
//     const primaryColor = data.primaryColor || "#3E63FF";
//     const html = getTemplate("periodicReport")({
//       tenantName: data.tenantName,
//       tenantLogoUrl: data.tenantLogoUrl,
//       tenantInitial: (data.tenantName || "G")[0].toUpperCase(),
//       primaryColor,
//       primaryColorDark: darkenColor(primaryColor, 0.28),
//       title: data.title,
//       periodLabel: data.periodLabel,
//       rangeLabel: data.rangeLabel,
//       branchLabel: data.branchLabel,
//       hasPdf: !!data.pdfBuffer,
//       supportEmail: data.supportEmail,
//       website: data.website,
//       websiteLabel: data.website?.replace(/^https?:\/\//, ""),
//       ...data.values,
//     });
//     await client.emails.send({
//       from: RESEND_FROM_EMAIL,
//       to: toEmails,
//       subject: `${data.title} — ${data.branchLabel} — ${data.periodLabel}`,
//       html,
//       ...(data.pdfBuffer && data.pdfFileName
//         ? {
//             attachments: [
//               {
//                 filename: data.pdfFileName,
//                 content: data.pdfBuffer.toString("base64"),
//               },
//             ],
//           }
//         : {}),
//     });
//   }
//   async sendCashDrawerReportEmail(
//     toEmails: string[],
//     data: {
//       tenantName: string;
//       tenantLogoUrl?: string | null;
//       primaryColor?: string | null;
//       dateLabel: string;
//       branchLabel: string;
//       subjectDateLabel: string;
//       sendTimeLabel: string;
//       openingMain: number | null;
//       closingMain: number | null;
//       openingPetty: number | null;
//       closingPetty: number | null;
//       cashSalesTotal: number;
//       // NEW (Phase E) - breakdown of today's cash sales by source
//       // (card recharges/reissues, direct sales, party/booking
//       // payments) - optional, shown as one brief line only when
//       // there's more than one source; full detail is in the PDF.
//       cashSalesBySource?: {
//         sourceType: string;
//         label: string;
//         amount: number;
//       }[];
//       expensesFromMain: number;
//       expensesFromPetty: number;
//       transferredToPetty: number;
//       handoverSent?: number;
//       handoverReceived?: number;
//       handoverReturned?: number;
//       isClosed: boolean;
//       varianceMain: number | null;
//       variancePetty: number | null;
//       hasVariance: boolean;
//       // NEW - genuinely the itemized expense rows (time, which
//       // account, reason, who logged it, amount), rendered as a table
//       // in the email body and matched 1:1 in the attached PDF below.
//       expenseEntries?: {
//         time: Date | string;
//         account: "main" | "petty";
//         amount: number;
//         note: string;
//         performedByName: string;
//       }[];
//       supportEmail?: string | null;
//       website?: string | null;
//       // NEW - optional, since any caller without a built PDF can
//       // still send the plain summary email.
//       pdfBuffer?: Buffer;
//       pdfFileName?: string;
//     },
//   ): Promise<void> {
//     if (!client || !RESEND_FROM_EMAIL) {
//       throw new Error(
//         "Resend not configured - set RESEND_API_KEY and RESEND_FROM_EMAIL",
//       );
//     }
//     if (!toEmails.length) {
//       throw new Error("At least one recipient email is required");
//     }

//     const primaryColor = data.primaryColor || "#3E63FF";
//     const fmt = (n: number | null) =>
//       n == null ? "—" : n.toLocaleString("en-IN", { minimumFractionDigits: 2 });

//     const netMain =
//       data.closingMain != null && data.openingMain != null
//         ? data.closingMain - data.openingMain
//         : null;
//     const netPetty =
//       data.closingPetty != null && data.openingPetty != null
//         ? data.closingPetty - data.openingPetty
//         : null;

//     // NEW - genuinely builds the Handlebars-ready expense rows (time
//     // formatted in IST, a readable account label, amount formatted)
//     // for the itemized table added to the template above.
//     const entries = data.expenseEntries ?? [];
//     const expenses = entries.map((e) => ({
//       timeLabel: new Date(e.time).toLocaleTimeString("en-IN", {
//         hour: "2-digit",
//         minute: "2-digit",
//         timeZone: "Asia/Kolkata",
//       }),
//       isMain: e.account === "main",
//       accountLabel: e.account === "main" ? "Main" : "Petty",
//       note: e.note,
//       performedByName: e.performedByName,
//       amount: fmt(e.amount),
//     }));
//     const totalExpenses = entries.reduce((s, e) => s + e.amount, 0);

//     // NEW (Phase E) - one brief "from: X · Y · Z" line, only when
//     // cash came from more than one source today - a branch that only
//     // ever takes card recharges in cash gains nothing from a line
//     // that would just repeat the Cash Sales figure above it.
//     const bySource = data.cashSalesBySource ?? [];
//     const hasCashSalesBreakdown = bySource.length > 1;
//     const cashSalesBreakdownLine = hasCashSalesBreakdown
//       ? bySource.map((s) => `${s.label} ${fmt(s.amount)}`).join("  •  ")
//       : null;

//     const html = getTemplate("cashDrawerReport")({
//       tenantName: data.tenantName,
//       tenantLogoUrl: data.tenantLogoUrl,
//       tenantInitial: (data.tenantName || "G")[0].toUpperCase(),
//       primaryColor,
//       primaryColorDark: darkenColor(primaryColor, 0.28),
//       dateLabel: data.dateLabel,
//       branchLabel: data.branchLabel,
//       sendTimeLabel: data.sendTimeLabel,
//       openingMain: fmt(data.openingMain),
//       closingMain: fmt(data.closingMain),
//       openingPetty: fmt(data.openingPetty),
//       closingPetty: fmt(data.closingPetty),
//       cashSalesTotal: fmt(data.cashSalesTotal),
//       hasCashSalesBreakdown,
//       cashSalesBreakdownLine,
//       expensesFromMain: fmt(data.expensesFromMain),
//       expensesFromPetty: fmt(data.expensesFromPetty),
//       transferredToPetty: fmt(data.transferredToPetty),
//       hasHandover:
//         (data.handoverSent ?? 0) > 0 ||
//         (data.handoverReceived ?? 0) > 0 ||
//         (data.handoverReturned ?? 0) > 0,
//       handoverSent:
//         (data.handoverSent ?? 0) > 0 ? fmt(data.handoverSent!) : null,
//       handoverReceived:
//         (data.handoverReceived ?? 0) > 0 ? fmt(data.handoverReceived!) : null,
//       handoverReturned:
//         (data.handoverReturned ?? 0) > 0 ? fmt(data.handoverReturned!) : null,
//       isClosed: data.isClosed,
//       hasVariance: data.hasVariance,
//       varianceMain:
//         data.varianceMain != null ? fmt(Math.abs(data.varianceMain)) : null,
//       variancePetty:
//         data.variancePetty != null ? fmt(Math.abs(data.variancePetty)) : null,
//       varianceMainIsShort: (data.varianceMain ?? 0) < 0,
//       variancePettyIsShort: (data.variancePetty ?? 0) < 0,
//       netMain: netMain != null ? fmt(Math.abs(netMain)) : null,
//       netMainIsPositive: (netMain ?? 0) >= 0,
//       netPetty: netPetty != null ? fmt(Math.abs(netPetty)) : null,
//       netPettyIsPositive: (netPetty ?? 0) >= 0,
//       // NEW
//       hasExpenses: entries.length > 0,
//       expenseCount: entries.length,
//       expenses,
//       totalExpenses: fmt(totalExpenses),
//       supportEmail: data.supportEmail,
//       website: data.website,
//       websiteLabel: data.website?.replace(/^https?:\/\//, ""),
//     });

//     await client.emails.send({
//       from: RESEND_FROM_EMAIL,
//       to: toEmails,
//       subject: `Cash Drawer Report — ${data.branchLabel} — ${data.subjectDateLabel}`,
//       html,
//       // NEW - attached only when a PDF was actually built.
//       ...(data.pdfBuffer && data.pdfFileName
//         ? {
//             attachments: [
//               {
//                 filename: data.pdfFileName,
//                 content: data.pdfBuffer.toString("base64"),
//               },
//             ],
//           }
//         : {}),
//     });
//   }
// }

// export default new EmailService();

// import { Resend } from "resend";
// import Handlebars from "handlebars";
// import fs from "fs";
// import path from "path";

// const RESEND_API_KEY = process.env.RESEND_API_KEY;
// const RESEND_FROM_EMAIL = process.env.RESEND_FROM_EMAIL;

// const client = RESEND_API_KEY ? new Resend(RESEND_API_KEY) : null;

// function getTemplate(name: string): HandlebarsTemplateDelegate {
//   const filePath = path.join(__dirname, "../templates", `${name}.hbs`);
//   const source = fs.readFileSync(filePath, "utf-8");
//   return Handlebars.compile(source);
// }

// function darkenColor(hex: string, amount = 0.25): string {
//   const m = hex.replace("#", "");
//   const bigint = parseInt(m, 16);
//   if (isNaN(bigint)) return hex;
//   const r = Math.round(((bigint >> 16) & 255) * (1 - amount));
//   const g = Math.round(((bigint >> 8) & 255) * (1 - amount));
//   const b = Math.round((bigint & 255) * (1 - amount));
//   return `#${[r, g, b].map((c) => c.toString(16).padStart(2, "0")).join("")}`;
// }

// class EmailService {
//   async sendSubscriptionExpiringEmail(
//     toEmail: string,
//     companyName: string,
//     daysRemaining: number,
//     expiresOn: Date,
//     primaryColor?: string | null,
//   ): Promise<void> {
//     if (!client || !RESEND_FROM_EMAIL) {
//       throw new Error(
//         "Resend not configured - set RESEND_API_KEY and RESEND_FROM_EMAIL",
//       );
//     }

//     const expiryDateLabel = expiresOn.toLocaleDateString("en-IN", {
//       day: "2-digit",
//       month: "long",
//       year: "numeric",
//     });
//     const urgency =
//       daysRemaining <= 1
//         ? "expires tomorrow"
//         : `expires in ${daysRemaining} days`;

//     const html = getTemplate("subscriptionExpiring")({
//       companyName,
//       urgency,
//       expiryDateLabel,
//       daysRemaining,
//       primaryColor: primaryColor || "#3E63FF",
//       isUrgent: daysRemaining <= 2,
//     });

//     await client.emails.send({
//       from: RESEND_FROM_EMAIL,
//       to: toEmail,
//       subject: `Your GameOn subscription ${urgency}`,
//       html,
//     });
//   }

//   async sendTestEmail(toEmail: string): Promise<void> {
//     if (!client || !RESEND_FROM_EMAIL) {
//       throw new Error(
//         "Resend not configured - set RESEND_API_KEY and RESEND_FROM_EMAIL",
//       );
//     }

//     const html = getTemplate("subscriptionExpiring")({
//       companyName: "Test Company",
//       urgency: "expires in 5 days",
//       expiryDateLabel: new Date(
//         Date.now() + 5 * 24 * 60 * 60 * 1000,
//       ).toLocaleDateString("en-IN", {
//         day: "2-digit",
//         month: "long",
//         year: "numeric",
//       }),
//       daysRemaining: 5,
//       primaryColor: "#3E63FF",
//       isUrgent: false,
//     });

//     await client.emails.send({
//       from: RESEND_FROM_EMAIL,
//       to: toEmail,
//       subject: "[TEST] Your GameOn subscription expires in 5 days",
//       html,
//     });
//   }

//   async sendEODReportEmail(
//     toEmails: string[],
//     data: {
//       tenantName: string;
//       tenantLogoUrl?: string | null;
//       primaryColor?: string | null;
//       dateLabel: string;
//       branchLabel: string;
//       managerName?: string | null;
//       subjectDateLabel: string;
//       sendTimeLabel: string;
//       totalSaleAmount: string;
//       grossSaleAmount?: string;
//       hasGrossDifference?: boolean;
//       cashAmount?: string | null;
//       upiAmount?: string | null;
//       cardAmount?: string | null;
//       appAmount?: string | null;
//       otherAmount?: string | null;
//       cashPct?: number;
//       upiPct?: number;
//       cardPct?: number;
//       appPct?: number;
//       otherPct?: number;
//       hasReversal: boolean;
//       reversalAmount?: string;
//       reversalCount?: number;
//       hasGameReversal?: boolean;
//       gameReversalAmount?: string;
//       gameReversalCount?: number;
//       gameReversalPlural?: boolean;
//       hasDirectSale?: boolean;
//       inventoryAmount?: string | null;
//       redemptionAmount?: string | null;
//       reissueAmount?: string | null;
//       // NEW - parties. Were entirely absent from this email before -
//       // buildEmailVars (eodEmail.service.ts) now computes these from
//       // summary.parties, but they ALSO have to be listed here AND in
//       // the explicit getTemplate("eodReport")({...}) call below -
//       // this function builds that object field-by-field, it does NOT
//       // spread `...data`, so anything missing from both of those two
//       // spots silently never reaches the template no matter what
//       // buildEmailVars sends in.
//       hasParties?: boolean;
//       partyCount?: number;
//       partyCardCount?: number;
//       partyRevenueAmount?: string | null;
//       hasVoidedParties?: boolean;
//       partyVoidedCount?: number;
//       hasComparison?: boolean;
//       comparisonUp?: boolean;
//       comparisonPct?: number | null;
//       totalPlays?: number;
//       branchAddress?: string | null;
//       branchPhone?: string | null;
//       supportEmail?: string | null;
//       website?: string | null;
//       pdfBuffer: Buffer;
//       pdfFileName: string;
//     },
//   ): Promise<void> {
//     if (!client || !RESEND_FROM_EMAIL) {
//       throw new Error(
//         "Resend not configured - set RESEND_API_KEY and RESEND_FROM_EMAIL",
//       );
//     }
//     if (!toEmails.length) {
//       throw new Error("At least one recipient email is required");
//     }

//     const primaryColor = data.primaryColor || "#3E63FF";
//     const html = getTemplate("eodReport")({
//       tenantName: data.tenantName,
//       tenantLogoUrl: data.tenantLogoUrl,
//       tenantInitial: (data.tenantName || "G")[0].toUpperCase(),
//       primaryColor,
//       primaryColorDark: darkenColor(primaryColor, 0.28),
//       dateLabel: data.dateLabel,
//       branchLabel: data.branchLabel,
//       managerName: data.managerName,
//       sendTimeLabel: data.sendTimeLabel,
//       totalSaleAmount: data.totalSaleAmount,
//       grossSaleAmount: data.grossSaleAmount,
//       hasGrossDifference: data.hasGrossDifference,
//       hasModeBreakdown: !!(
//         data.cashAmount ||
//         data.upiAmount ||
//         data.cardAmount ||
//         data.appAmount ||
//         data.otherAmount
//       ),
//       cashAmount: data.cashAmount,
//       upiAmount: data.upiAmount,
//       cardAmount: data.cardAmount,
//       appAmount: data.appAmount,
//       otherAmount: data.otherAmount,
//       cashPct: data.cashPct,
//       upiPct: data.upiPct,
//       cardPct: data.cardPct,
//       appPct: data.appPct,
//       otherPct: data.otherPct,
//       hasReversal: data.hasReversal,
//       reversalAmount: data.reversalAmount,
//       reversalCount: data.reversalCount,
//       reversalPlural: (data.reversalCount ?? 0) !== 1,
//       hasGameReversal: data.hasGameReversal,
//       gameReversalAmount: data.gameReversalAmount,
//       gameReversalCount: data.gameReversalCount,
//       gameReversalPlural: data.gameReversalPlural,
//       hasDirectSale: data.hasDirectSale,
//       inventoryAmount: data.inventoryAmount,
//       redemptionAmount: data.redemptionAmount,
//       reissueAmount: data.reissueAmount,
//       hasParties: data.hasParties,
//       partyCount: data.partyCount,
//       partyCardCount: data.partyCardCount,
//       partyRevenueAmount: data.partyRevenueAmount,
//       hasVoidedParties: data.hasVoidedParties,
//       partyVoidedCount: data.partyVoidedCount,
//       hasComparison: data.hasComparison,
//       comparisonUp: data.comparisonUp,
//       comparisonPct: data.comparisonPct,
//       totalPlays: data.totalPlays,
//       branchAddress: data.branchAddress,
//       branchPhone: data.branchPhone,
//       supportEmail: data.supportEmail,
//       website: data.website,
//       websiteLabel: data.website?.replace(/^https?:\/\//, ""),
//     });

//     await client.emails.send({
//       from: RESEND_FROM_EMAIL,
//       to: toEmails,
//       subject: `Daily Sale Report — ${data.branchLabel} — ${data.subjectDateLabel}`,
//       html,
//       attachments: [
//         {
//           filename: data.pdfFileName,
//           content: data.pdfBuffer.toString("base64"),
//         },
//       ],
//     });
//   }

//   // The Cash Drawer Daily Report email.
//   async sendCashDrawerReportEmail(
//     toEmails: string[],
//     data: {
//       tenantName: string;
//       tenantLogoUrl?: string | null;
//       primaryColor?: string | null;
//       dateLabel: string;
//       branchLabel: string;
//       subjectDateLabel: string;
//       sendTimeLabel: string;
//       openingMain: number | null;
//       closingMain: number | null;
//       openingPetty: number | null;
//       closingPetty: number | null;
//       cashSalesTotal: number;
//       // NEW (Phase E) - breakdown of today's cash sales by source
//       // (card recharges/reissues, direct sales, party/booking
//       // payments) - optional, shown as one brief line only when
//       // there's more than one source; full detail is in the PDF.
//       cashSalesBySource?: {
//         sourceType: string;
//         label: string;
//         amount: number;
//       }[];
//       expensesFromMain: number;
//       expensesFromPetty: number;
//       transferredToPetty: number;
//       isClosed: boolean;
//       varianceMain: number | null;
//       variancePetty: number | null;
//       hasVariance: boolean;
//       // NEW - genuinely the itemized expense rows (time, which
//       // account, reason, who logged it, amount), rendered as a table
//       // in the email body and matched 1:1 in the attached PDF below.
//       expenseEntries?: {
//         time: Date | string;
//         account: "main" | "petty";
//         amount: number;
//         note: string;
//         performedByName: string;
//       }[];
//       supportEmail?: string | null;
//       website?: string | null;
//       // NEW - optional, since any caller without a built PDF can
//       // still send the plain summary email.
//       pdfBuffer?: Buffer;
//       pdfFileName?: string;
//     },
//   ): Promise<void> {
//     if (!client || !RESEND_FROM_EMAIL) {
//       throw new Error(
//         "Resend not configured - set RESEND_API_KEY and RESEND_FROM_EMAIL",
//       );
//     }
//     if (!toEmails.length) {
//       throw new Error("At least one recipient email is required");
//     }

//     const primaryColor = data.primaryColor || "#3E63FF";
//     const fmt = (n: number | null) =>
//       n == null ? "—" : n.toLocaleString("en-IN", { minimumFractionDigits: 2 });

//     const netMain =
//       data.closingMain != null && data.openingMain != null
//         ? data.closingMain - data.openingMain
//         : null;
//     const netPetty =
//       data.closingPetty != null && data.openingPetty != null
//         ? data.closingPetty - data.openingPetty
//         : null;

//     // NEW - genuinely builds the Handlebars-ready expense rows (time
//     // formatted in IST, a readable account label, amount formatted)
//     // for the itemized table added to the template above.
//     const entries = data.expenseEntries ?? [];
//     const expenses = entries.map((e) => ({
//       timeLabel: new Date(e.time).toLocaleTimeString("en-IN", {
//         hour: "2-digit",
//         minute: "2-digit",
//         timeZone: "Asia/Kolkata",
//       }),
//       isMain: e.account === "main",
//       accountLabel: e.account === "main" ? "Main" : "Petty",
//       note: e.note,
//       performedByName: e.performedByName,
//       amount: fmt(e.amount),
//     }));
//     const totalExpenses = entries.reduce((s, e) => s + e.amount, 0);

//     // NEW (Phase E) - one brief "from: X · Y · Z" line, only when
//     // cash came from more than one source today - a branch that only
//     // ever takes card recharges in cash gains nothing from a line
//     // that would just repeat the Cash Sales figure above it.
//     const bySource = data.cashSalesBySource ?? [];
//     const hasCashSalesBreakdown = bySource.length > 1;
//     const cashSalesBreakdownLine = hasCashSalesBreakdown
//       ? bySource.map((s) => `${s.label} ${fmt(s.amount)}`).join("  •  ")
//       : null;

//     const html = getTemplate("cashDrawerReport")({
//       tenantName: data.tenantName,
//       tenantLogoUrl: data.tenantLogoUrl,
//       tenantInitial: (data.tenantName || "G")[0].toUpperCase(),
//       primaryColor,
//       primaryColorDark: darkenColor(primaryColor, 0.28),
//       dateLabel: data.dateLabel,
//       branchLabel: data.branchLabel,
//       sendTimeLabel: data.sendTimeLabel,
//       openingMain: fmt(data.openingMain),
//       closingMain: fmt(data.closingMain),
//       openingPetty: fmt(data.openingPetty),
//       closingPetty: fmt(data.closingPetty),
//       cashSalesTotal: fmt(data.cashSalesTotal),
//       hasCashSalesBreakdown,
//       cashSalesBreakdownLine,
//       expensesFromMain: fmt(data.expensesFromMain),
//       expensesFromPetty: fmt(data.expensesFromPetty),
//       transferredToPetty: fmt(data.transferredToPetty),
//       isClosed: data.isClosed,
//       hasVariance: data.hasVariance,
//       varianceMain:
//         data.varianceMain != null ? fmt(Math.abs(data.varianceMain)) : null,
//       variancePetty:
//         data.variancePetty != null ? fmt(Math.abs(data.variancePetty)) : null,
//       varianceMainIsShort: (data.varianceMain ?? 0) < 0,
//       variancePettyIsShort: (data.variancePetty ?? 0) < 0,
//       netMain: netMain != null ? fmt(Math.abs(netMain)) : null,
//       netMainIsPositive: (netMain ?? 0) >= 0,
//       netPetty: netPetty != null ? fmt(Math.abs(netPetty)) : null,
//       netPettyIsPositive: (netPetty ?? 0) >= 0,
//       // NEW
//       hasExpenses: entries.length > 0,
//       expenseCount: entries.length,
//       expenses,
//       totalExpenses: fmt(totalExpenses),
//       supportEmail: data.supportEmail,
//       website: data.website,
//       websiteLabel: data.website?.replace(/^https?:\/\//, ""),
//     });

//     await client.emails.send({
//       from: RESEND_FROM_EMAIL,
//       to: toEmails,
//       subject: `Cash Drawer Report — ${data.branchLabel} — ${data.subjectDateLabel}`,
//       html,
//       // NEW - attached only when a PDF was actually built.
//       ...(data.pdfBuffer && data.pdfFileName
//         ? {
//             attachments: [
//               {
//                 filename: data.pdfFileName,
//                 content: data.pdfBuffer.toString("base64"),
//               },
//             ],
//           }
//         : {}),
//     });
//   }
// }

// export default new EmailService();

import { Resend } from "resend";
import Handlebars from "handlebars";
import fs from "fs";
import path from "path";

const RESEND_API_KEY = process.env.RESEND_API_KEY;
const RESEND_FROM_EMAIL = process.env.RESEND_FROM_EMAIL;

const client = RESEND_API_KEY ? new Resend(RESEND_API_KEY) : null;

function getTemplate(name: string): HandlebarsTemplateDelegate {
  const filePath = path.join(__dirname, "../templates", `${name}.hbs`);
  const source = fs.readFileSync(filePath, "utf-8");
  return Handlebars.compile(source);
}

function darkenColor(hex: string, amount = 0.25): string {
  const m = hex.replace("#", "");
  const bigint = parseInt(m, 16);
  if (isNaN(bigint)) return hex;
  const r = Math.round(((bigint >> 16) & 255) * (1 - amount));
  const g = Math.round(((bigint >> 8) & 255) * (1 - amount));
  const b = Math.round((bigint & 255) * (1 - amount));
  return `#${[r, g, b].map((c) => c.toString(16).padStart(2, "0")).join("")}`;
}

class EmailService {
  async sendSubscriptionExpiringEmail(
    toEmail: string,
    companyName: string,
    daysRemaining: number,
    expiresOn: Date,
    primaryColor?: string | null,
  ): Promise<void> {
    if (!client || !RESEND_FROM_EMAIL) {
      throw new Error(
        "Resend not configured - set RESEND_API_KEY and RESEND_FROM_EMAIL",
      );
    }

    const expiryDateLabel = expiresOn.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    });
    const urgency =
      daysRemaining <= 1
        ? "expires tomorrow"
        : `expires in ${daysRemaining} days`;

    const html = getTemplate("subscriptionExpiring")({
      companyName,
      urgency,
      expiryDateLabel,
      daysRemaining,
      primaryColor: primaryColor || "#3E63FF",
      isUrgent: daysRemaining <= 2,
    });

    await client.emails.send({
      from: RESEND_FROM_EMAIL,
      to: toEmail,
      subject: `Your GameOn subscription ${urgency}`,
      html,
    });
  }

  async sendTestEmail(toEmail: string): Promise<void> {
    if (!client || !RESEND_FROM_EMAIL) {
      throw new Error(
        "Resend not configured - set RESEND_API_KEY and RESEND_FROM_EMAIL",
      );
    }

    const html = getTemplate("subscriptionExpiring")({
      companyName: "Test Company",
      urgency: "expires in 5 days",
      expiryDateLabel: new Date(
        Date.now() + 5 * 24 * 60 * 60 * 1000,
      ).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "long",
        year: "numeric",
      }),
      daysRemaining: 5,
      primaryColor: "#3E63FF",
      isUrgent: false,
    });

    await client.emails.send({
      from: RESEND_FROM_EMAIL,
      to: toEmail,
      subject: "[TEST] Your GameOn subscription expires in 5 days",
      html,
    });
  }

  async sendEODReportEmail(
    toEmails: string[],
    data: {
      tenantName: string;
      tenantLogoUrl?: string | null;
      primaryColor?: string | null;
      dateLabel: string;
      branchLabel: string;
      managerName?: string | null;
      subjectDateLabel: string;
      sendTimeLabel: string;
      totalSaleAmount: string;
      grossSaleAmount?: string;
      hasGrossDifference?: boolean;
      cashAmount?: string | null;
      upiAmount?: string | null;
      cardAmount?: string | null;
      appAmount?: string | null;
      otherAmount?: string | null;
      cashPct?: number;
      upiPct?: number;
      cardPct?: number;
      appPct?: number;
      otherPct?: number;
      hasReversal: boolean;
      reversalAmount?: string;
      reversalCount?: number;
      hasGameReversal?: boolean;
      gameReversalAmount?: string;
      gameReversalCount?: number;
      gameReversalPlural?: boolean;
      hasDirectSale?: boolean;
      inventoryAmount?: string | null;
      redemptionAmount?: string | null;
      reissueAmount?: string | null;
      // NEW - parties. Were entirely absent from this email before -
      // buildEmailVars (eodEmail.service.ts) now computes these from
      // summary.parties, but they ALSO have to be listed here AND in
      // the explicit getTemplate("eodReport")({...}) call below -
      // this function builds that object field-by-field, it does NOT
      // spread `...data`, so anything missing from both of those two
      // spots silently never reaches the template no matter what
      // buildEmailVars sends in.
      hasParties?: boolean;
      partyCount?: number;
      partyCardCount?: number;
      partyRevenueAmount?: string | null;
      hasVoidedParties?: boolean;
      partyVoidedCount?: number;
      hasComparison?: boolean;
      comparisonUp?: boolean;
      comparisonPct?: number | null;
      totalPlays?: number;
      branchAddress?: string | null;
      branchPhone?: string | null;
      supportEmail?: string | null;
      website?: string | null;
      pdfBuffer: Buffer;
      pdfFileName: string;
    },
  ): Promise<void> {
    if (!client || !RESEND_FROM_EMAIL) {
      throw new Error(
        "Resend not configured - set RESEND_API_KEY and RESEND_FROM_EMAIL",
      );
    }
    if (!toEmails.length) {
      throw new Error("At least one recipient email is required");
    }

    const primaryColor = data.primaryColor || "#3E63FF";
    const html = getTemplate("eodReport")({
      tenantName: data.tenantName,
      tenantLogoUrl: data.tenantLogoUrl,
      tenantInitial: (data.tenantName || "G")[0].toUpperCase(),
      primaryColor,
      primaryColorDark: darkenColor(primaryColor, 0.28),
      dateLabel: data.dateLabel,
      branchLabel: data.branchLabel,
      managerName: data.managerName,
      sendTimeLabel: data.sendTimeLabel,
      totalSaleAmount: data.totalSaleAmount,
      grossSaleAmount: data.grossSaleAmount,
      hasGrossDifference: data.hasGrossDifference,
      hasModeBreakdown: !!(
        data.cashAmount ||
        data.upiAmount ||
        data.cardAmount ||
        data.appAmount ||
        data.otherAmount
      ),
      cashAmount: data.cashAmount,
      upiAmount: data.upiAmount,
      cardAmount: data.cardAmount,
      appAmount: data.appAmount,
      otherAmount: data.otherAmount,
      cashPct: data.cashPct,
      upiPct: data.upiPct,
      cardPct: data.cardPct,
      appPct: data.appPct,
      otherPct: data.otherPct,
      hasReversal: data.hasReversal,
      reversalAmount: data.reversalAmount,
      reversalCount: data.reversalCount,
      reversalPlural: (data.reversalCount ?? 0) !== 1,
      hasGameReversal: data.hasGameReversal,
      gameReversalAmount: data.gameReversalAmount,
      gameReversalCount: data.gameReversalCount,
      gameReversalPlural: data.gameReversalPlural,
      hasDirectSale: data.hasDirectSale,
      inventoryAmount: data.inventoryAmount,
      redemptionAmount: data.redemptionAmount,
      reissueAmount: data.reissueAmount,
      hasParties: data.hasParties,
      partyCount: data.partyCount,
      partyCardCount: data.partyCardCount,
      partyRevenueAmount: data.partyRevenueAmount,
      hasVoidedParties: data.hasVoidedParties,
      partyVoidedCount: data.partyVoidedCount,
      hasComparison: data.hasComparison,
      comparisonUp: data.comparisonUp,
      comparisonPct: data.comparisonPct,
      totalPlays: data.totalPlays,
      branchAddress: data.branchAddress,
      branchPhone: data.branchPhone,
      supportEmail: data.supportEmail,
      website: data.website,
      websiteLabel: data.website?.replace(/^https?:\/\//, ""),
    });

    await client.emails.send({
      from: RESEND_FROM_EMAIL,
      to: toEmails,
      subject: `Daily Sale Report — ${data.branchLabel} — ${data.subjectDateLabel}`,
      html,
      attachments: [
        {
          filename: data.pdfFileName,
          content: data.pdfBuffer.toString("base64"),
        },
      ],
    });
  }

  // The Cash Drawer Daily Report email.
  async sendPeriodicReportEmail(
    toEmails: string[],
    data: {
      tenantName: string;
      tenantLogoUrl?: string | null;
      primaryColor?: string | null;
      title: string;
      periodLabel: string;
      rangeLabel: string;
      branchLabel: string;
      values: Record<string, unknown>;
      pdfBuffer?: Buffer;
      pdfFileName?: string;
      supportEmail?: string | null;
      website?: string | null;
    },
  ): Promise<void> {
    if (!client || !RESEND_FROM_EMAIL) {
      throw new Error(
        "Resend not configured - set RESEND_API_KEY and RESEND_FROM_EMAIL",
      );
    }
    if (!toEmails.length) {
      throw new Error("At least one recipient email is required");
    }
    const primaryColor = data.primaryColor || "#3E63FF";
    const html = getTemplate("periodicReport")({
      tenantName: data.tenantName,
      tenantLogoUrl: data.tenantLogoUrl,
      tenantInitial: (data.tenantName || "G")[0].toUpperCase(),
      primaryColor,
      primaryColorDark: darkenColor(primaryColor, 0.28),
      title: data.title,
      periodLabel: data.periodLabel,
      rangeLabel: data.rangeLabel,
      branchLabel: data.branchLabel,
      hasPdf: !!data.pdfBuffer,
      supportEmail: data.supportEmail,
      website: data.website,
      websiteLabel: data.website?.replace(/^https?:\/\//, ""),
      ...data.values,
    });
    await client.emails.send({
      from: RESEND_FROM_EMAIL,
      to: toEmails,
      subject: `${data.title} — ${data.branchLabel} — ${data.periodLabel}`,
      html,
      ...(data.pdfBuffer && data.pdfFileName
        ? {
            attachments: [
              {
                filename: data.pdfFileName,
                content: data.pdfBuffer.toString("base64"),
              },
            ],
          }
        : {}),
    });
  }
  async sendCashDrawerReportEmail(
    toEmails: string[],
    data: {
      tenantName: string;
      tenantLogoUrl?: string | null;
      primaryColor?: string | null;
      dateLabel: string;
      branchLabel: string;
      subjectDateLabel: string;
      sendTimeLabel: string;
      openingMain: number | null;
      closingMain: number | null;
      openingPetty: number | null;
      closingPetty: number | null;
      cashSalesTotal: number;
      // NEW (Phase E) - breakdown of today's cash sales by source
      // (card recharges/reissues, direct sales, party/booking
      // payments) - optional, shown as one brief line only when
      // there's more than one source; full detail is in the PDF.
      cashSalesBySource?: {
        sourceType: string;
        label: string;
        amount: number;
      }[];
      expensesFromMain: number;
      expensesFromPetty: number;
      transferredToPetty: number;
      manualAdjustmentMain?: number;
      manualAdjustmentPetty?: number;
      handoverSent?: number;
      handoverReceived?: number;
      handoverReturned?: number;
      isClosed: boolean;
      varianceMain: number | null;
      variancePetty: number | null;
      hasVariance: boolean;
      // NEW - genuinely the itemized expense rows (time, which
      // account, reason, who logged it, amount), rendered as a table
      // in the email body and matched 1:1 in the attached PDF below.
      expenseEntries?: {
        time: Date | string;
        account: "main" | "petty";
        amount: number;
        note: string;
        performedByName: string;
        // NEW - set only for an edited expense.
        edit?: {
          count: number;
          editorName: string | null;
          editedAt: Date | string | null;
          remarks: string | null;
          wasAmount: number | null;
          changes: string[];
        } | null;
      }[];
      supportEmail?: string | null;
      website?: string | null;
      // NEW - optional, since any caller without a built PDF can
      // still send the plain summary email.
      pdfBuffer?: Buffer;
      pdfFileName?: string;
    },
  ): Promise<void> {
    if (!client || !RESEND_FROM_EMAIL) {
      throw new Error(
        "Resend not configured - set RESEND_API_KEY and RESEND_FROM_EMAIL",
      );
    }
    if (!toEmails.length) {
      throw new Error("At least one recipient email is required");
    }

    const primaryColor = data.primaryColor || "#3E63FF";
    const fmt = (n: number | null) =>
      n == null ? "—" : n.toLocaleString("en-IN", { minimumFractionDigits: 2 });

    const netMain =
      data.closingMain != null && data.openingMain != null
        ? data.closingMain - data.openingMain
        : null;
    const netPetty =
      data.closingPetty != null && data.openingPetty != null
        ? data.closingPetty - data.openingPetty
        : null;

    // NEW - genuinely builds the Handlebars-ready expense rows (time
    // formatted in IST, a readable account label, amount formatted)
    // for the itemized table added to the template above.
    const entries = data.expenseEntries ?? [];
    const expenses = entries.map((e) => ({
      timeLabel: new Date(e.time).toLocaleTimeString("en-IN", {
        hour: "2-digit",
        minute: "2-digit",
        timeZone: "Asia/Kolkata",
      }),
      isMain: e.account === "main",
      accountLabel: e.account === "main" ? "Main" : "Petty",
      note: e.note,
      performedByName: e.performedByName,
      amount: fmt(e.amount),
      // NEW - one line per expense, with a clear "edited" note instead
      // of a second, look-alike row.
      isEdited: !!e.edit,
      editChanges: e.edit?.changes?.length
        ? `Changed \u2014 ${e.edit.changes.join("  \u00B7  ")}`
        : e.edit
          ? "Details were corrected"
          : null,
      editMeta: e.edit
        ? [
            e.edit.editorName ? `Edited by ${e.edit.editorName}` : "Edited",
            e.edit.editedAt
              ? `at ${new Date(e.edit.editedAt).toLocaleTimeString("en-IN", {
                  hour: "2-digit",
                  minute: "2-digit",
                  timeZone: "Asia/Kolkata",
                })}`
              : null,
          ]
            .filter(Boolean)
            .join(" ") +
          (e.edit.remarks ? ` \u2014 \u201C${e.edit.remarks}\u201D` : "")
        : null,
      wasAmount: e.edit?.wasAmount != null ? fmt(e.edit.wasAmount) : null,
    }));
    const totalExpenses = entries.reduce((s, e) => s + e.amount, 0);

    // NEW (Phase E) - one brief "from: X · Y · Z" line, only when
    // cash came from more than one source today - a branch that only
    // ever takes card recharges in cash gains nothing from a line
    // that would just repeat the Cash Sales figure above it.
    const bySource = data.cashSalesBySource ?? [];
    const hasCashSalesBreakdown = bySource.length > 1;
    const cashSalesBreakdownLine = hasCashSalesBreakdown
      ? bySource.map((s) => `${s.label} ${fmt(s.amount)}`).join("  •  ")
      : null;

    const html = getTemplate("cashDrawerReport")({
      tenantName: data.tenantName,
      tenantLogoUrl: data.tenantLogoUrl,
      tenantInitial: (data.tenantName || "G")[0].toUpperCase(),
      primaryColor,
      primaryColorDark: darkenColor(primaryColor, 0.28),
      dateLabel: data.dateLabel,
      branchLabel: data.branchLabel,
      sendTimeLabel: data.sendTimeLabel,
      openingMain: fmt(data.openingMain),
      closingMain: fmt(data.closingMain),
      openingPetty: fmt(data.openingPetty),
      closingPetty: fmt(data.closingPetty),
      cashSalesTotal: fmt(data.cashSalesTotal),
      hasCashSalesBreakdown,
      cashSalesBreakdownLine,
      expensesFromMain: fmt(data.expensesFromMain),
      expensesFromPetty: fmt(data.expensesFromPetty),
      transferredToPetty: fmt(data.transferredToPetty),
      // net cash moved main -> petty today. Negative = petty cash was moved
      // back to main (Super Admin), so the signs / labels flip.
      ...(() => {
        const n = Number(data.transferredToPetty) || 0;
        const man = (v?: number) => {
          const x = Number(v) || 0;
          return {
            amt: Math.abs(x) > 0.004 ? fmt(Math.abs(x)) : null,
            sign: x >= 0 ? "+" : "&minus;",
            color: x >= 0 ? "#059669" : "#dc2626",
          };
        };
        const mm = man(data.manualAdjustmentMain);
        const mp = man(data.manualAdjustmentPetty);
        return {
          mainTransferLabel:
            n >= 0 ? "Transferred to Petty Cash" : "Moved back from Petty Cash",
          mainTransferSign: n >= 0 ? "&minus;" : "+",
          mainTransferColor: n >= 0 ? "#dc2626" : "#059669",
          mainTransferAmount: fmt(Math.abs(n)),
          pettyTransferLabel:
            n >= 0 ? "Received from Main" : "Moved back to Main",
          pettyTransferSign: n >= 0 ? "+" : "&minus;",
          pettyTransferColor: n >= 0 ? "#059669" : "#dc2626",
          pettyTransferAmount: fmt(Math.abs(n)),
          manualMain: mm.amt,
          manualMainSign: mm.sign,
          manualMainColor: mm.color,
          manualPetty: mp.amt,
          manualPettySign: mp.sign,
          manualPettyColor: mp.color,
        };
      })(),
      hasHandover:
        (data.handoverSent ?? 0) > 0 ||
        (data.handoverReceived ?? 0) > 0 ||
        (data.handoverReturned ?? 0) > 0,
      handoverSent:
        (data.handoverSent ?? 0) > 0 ? fmt(data.handoverSent!) : null,
      handoverReceived:
        (data.handoverReceived ?? 0) > 0 ? fmt(data.handoverReceived!) : null,
      handoverReturned:
        (data.handoverReturned ?? 0) > 0 ? fmt(data.handoverReturned!) : null,
      isClosed: data.isClosed,
      hasVariance: data.hasVariance,
      varianceMain:
        data.varianceMain != null ? fmt(Math.abs(data.varianceMain)) : null,
      variancePetty:
        data.variancePetty != null ? fmt(Math.abs(data.variancePetty)) : null,
      varianceMainIsShort: (data.varianceMain ?? 0) < 0,
      variancePettyIsShort: (data.variancePetty ?? 0) < 0,
      netMain: netMain != null ? fmt(Math.abs(netMain)) : null,
      netMainIsPositive: (netMain ?? 0) >= 0,
      netPetty: netPetty != null ? fmt(Math.abs(netPetty)) : null,
      netPettyIsPositive: (netPetty ?? 0) >= 0,
      // NEW
      hasExpenses: entries.length > 0,
      expenseCount: entries.length,
      expenses,
      totalExpenses: fmt(totalExpenses),
      supportEmail: data.supportEmail,
      website: data.website,
      websiteLabel: data.website?.replace(/^https?:\/\//, ""),
    });

    await client.emails.send({
      from: RESEND_FROM_EMAIL,
      to: toEmails,
      subject: `Cash Drawer Report — ${data.branchLabel} — ${data.subjectDateLabel}`,
      html,
      // NEW - attached only when a PDF was actually built.
      ...(data.pdfBuffer && data.pdfFileName
        ? {
            attachments: [
              {
                filename: data.pdfFileName,
                content: data.pdfBuffer.toString("base64"),
              },
            ],
          }
        : {}),
    });
  }
}

export default new EmailService();
