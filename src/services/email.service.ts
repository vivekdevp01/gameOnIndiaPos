// // import { Resend } from "resend";
// // import Handlebars from "handlebars";
// // import fs from "fs";
// // import path from "path";

// // const RESEND_API_KEY = process.env.RESEND_API_KEY;
// // const RESEND_FROM_EMAIL = process.env.RESEND_FROM_EMAIL;

// // const client = RESEND_API_KEY ? new Resend(RESEND_API_KEY) : null;

// // const templateCache = new Map<string, HandlebarsTemplateDelegate>();
// // function getTemplate(name: string): HandlebarsTemplateDelegate {
// //   if (!templateCache.has(name)) {
// //     const filePath = path.join(__dirname, "../templates", `${name}.hbs`);
// //     const source = fs.readFileSync(filePath, "utf-8");
// //     templateCache.set(name, Handlebars.compile(source));
// //   }
// //   return templateCache.get(name)!;
// // }

// // // Darkens a hex color by a percentage, purely for the EOD email's
// // // gradient header (primaryColor -> a darker shade of the same
// // // color, computed here since Handlebars can't do color math).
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

// //   // The Daily Sale / EOD report email. toEmails accepts however many
// //   // recipients the branch has configured - Resend's `to` field
// //   // natively takes an array, so all of them get the same email in
// //   // ONE send.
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
// //       totalSaleAmount: string; // net-of-reversal, formatted number, no prefix
// //       cashAmount?: string | null;
// //       upiAmount?: string | null;
// //       cardAmount?: string | null;
// //       appAmount?: string | null; // NEW - its own mutually-exclusive mode row
// //       cashPct?: number;
// //       upiPct?: number;
// //       cardPct?: number;
// //       appPct?: number; // NEW
// //       hasReversal: boolean;
// //       reversalAmount?: string;
// //       reversalCount?: number;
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
// //       hasModeBreakdown: !!(
// //         data.cashAmount ||
// //         data.upiAmount ||
// //         data.cardAmount ||
// //         data.appAmount
// //       ),
// //       cashAmount: data.cashAmount,
// //       upiAmount: data.upiAmount,
// //       cardAmount: data.cardAmount,
// //       appAmount: data.appAmount,
// //       cashPct: data.cashPct,
// //       upiPct: data.upiPct,
// //       cardPct: data.cardPct,
// //       appPct: data.appPct,
// //       hasReversal: data.hasReversal,
// //       reversalAmount: data.reversalAmount,
// //       reversalCount: data.reversalCount,
// //       reversalPlural: (data.reversalCount ?? 0) !== 1,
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
// // }

// // export default new EmailService();

// import { Resend } from "resend";
// import Handlebars from "handlebars";
// import fs from "fs";
// import path from "path";

// const RESEND_API_KEY = process.env.RESEND_API_KEY;
// const RESEND_FROM_EMAIL = process.env.RESEND_FROM_EMAIL;

// const client = RESEND_API_KEY ? new Resend(RESEND_API_KEY) : null;

// const templateCache = new Map<string, HandlebarsTemplateDelegate>();
// function getTemplate(name: string): HandlebarsTemplateDelegate {
//   if (!templateCache.has(name)) {
//     const filePath = path.join(__dirname, "../templates", `${name}.hbs`);
//     const source = fs.readFileSync(filePath, "utf-8");
//     templateCache.set(name, Handlebars.compile(source));
//   }
//   return templateCache.get(name)!;
// }

// // Darkens a hex color by a percentage, purely for the EOD/Cash Drawer
// // emails' gradient headers (primaryColor -> a darker shade of the
// // same color, computed here since Handlebars can't do color math).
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

//   // The Daily Sale / EOD report email. toEmails accepts however many
//   // recipients the branch has configured - Resend's `to` field
//   // natively takes an array, so all of them get the same email in
//   // ONE send.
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
//       totalSaleAmount: string; // net-of-reversal, formatted number, no prefix
//       cashAmount?: string | null;
//       upiAmount?: string | null;
//       cardAmount?: string | null;
//       appAmount?: string | null; // NEW - its own mutually-exclusive mode row
//       cashPct?: number;
//       upiPct?: number;
//       cardPct?: number;
//       appPct?: number; // NEW
//       hasReversal: boolean;
//       reversalAmount?: string;
//       reversalCount?: number;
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
//       hasModeBreakdown: !!(
//         data.cashAmount ||
//         data.upiAmount ||
//         data.cardAmount ||
//         data.appAmount
//       ),
//       cashAmount: data.cashAmount,
//       upiAmount: data.upiAmount,
//       cardAmount: data.cardAmount,
//       appAmount: data.appAmount,
//       cashPct: data.cashPct,
//       upiPct: data.upiPct,
//       cardPct: data.cardPct,
//       appPct: data.appPct,
//       hasReversal: data.hasReversal,
//       reversalAmount: data.reversalAmount,
//       reversalCount: data.reversalCount,
//       reversalPlural: (data.reversalCount ?? 0) !== 1,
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

//   // NEW - the Cash Drawer Daily Report email. Genuinely independent
//   // of sendEODReportEmail() above - own template, own subject line,
//   // no PDF attachment (the numbers here are simple enough for a plain
//   // HTML email).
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
//       expensesFromMain: number;
//       expensesFromPetty: number;
//       transferredToPetty: number;
//       isClosed: boolean;
//       varianceMain: number | null;
//       variancePetty: number | null;
//       hasVariance: boolean;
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
//     const fmt = (n: number | null) =>
//       n == null ? "—" : n.toLocaleString("en-IN", { minimumFractionDigits: 2 });

//     // Net movement lines - genuinely helps a reader see "did this
//     // account grow or shrink today" at a glance, not just raw ins/outs.
//     const netMain =
//       data.closingMain != null && data.openingMain != null
//         ? data.closingMain - data.openingMain
//         : null;
//     const netPetty =
//       data.closingPetty != null && data.openingPetty != null
//         ? data.closingPetty - data.openingPetty
//         : null;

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
//       supportEmail: data.supportEmail,
//       website: data.website,
//       websiteLabel: data.website?.replace(/^https?:\/\//, ""),
//     });

//     await client.emails.send({
//       from: RESEND_FROM_EMAIL,
//       to: toEmails,
//       subject: `Cash Drawer Report — ${data.branchLabel} — ${data.subjectDateLabel}`,
//       html,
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

// FIXED - the actual bug behind the automatic Cash Drawer email
// showing a broken header with its title/branch-name block missing
// entirely, while a manually-clicked "Send Test Now" (sent minutes
// later from the same server) rendered correctly. The old version
// permanently cached every compiled template in `templateCache` for
// the lifetime of the running process - so if a deploy updated a
// .hbs file on disk while the OLD process was still alive and
// serving the scheduled cron tick, that process kept using whatever
// version it had cached from before, while a request that happened
// to hit a freshly-restarted process (or ran after the cache was
// naturally re-populated) got the new one. Two code paths hitting
// the exact same function ended up rendering two different outputs
// purely based on process-lifetime timing - genuinely not something
// that should ever be possible.
//
// Fix: read and recompile the .hbs from disk on every single call,
// no caching at all. Email volume here is low (report/notification
// emails, not a high-throughput transactional path), so the extra
// disk read + Handlebars.compile() per send is genuinely negligible
// cost - and it makes this entire class of staleness bug
// structurally impossible going forward, regardless of deploy timing
// or process lifetime.
function getTemplate(name: string): HandlebarsTemplateDelegate {
  const filePath = path.join(__dirname, "../templates", `${name}.hbs`);
  const source = fs.readFileSync(filePath, "utf-8");
  return Handlebars.compile(source);
}

// Darkens a hex color by a percentage, purely for the EOD/Cash Drawer
// emails' gradient headers (primaryColor -> a darker shade of the
// same color, computed here since Handlebars can't do color math).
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

  // The Daily Sale / EOD report email. toEmails accepts however many
  // recipients the branch has configured - Resend's `to` field
  // natively takes an array, so all of them get the same email in
  // ONE send.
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
      totalSaleAmount: string; // net-of-reversal, formatted number, no prefix
      cashAmount?: string | null;
      upiAmount?: string | null;
      cardAmount?: string | null;
      appAmount?: string | null;
      cashPct?: number;
      upiPct?: number;
      cardPct?: number;
      appPct?: number;
      hasReversal: boolean;
      reversalAmount?: string;
      reversalCount?: number;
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
      hasModeBreakdown: !!(
        data.cashAmount ||
        data.upiAmount ||
        data.cardAmount ||
        data.appAmount
      ),
      cashAmount: data.cashAmount,
      upiAmount: data.upiAmount,
      cardAmount: data.cardAmount,
      appAmount: data.appAmount,
      cashPct: data.cashPct,
      upiPct: data.upiPct,
      cardPct: data.cardPct,
      appPct: data.appPct,
      hasReversal: data.hasReversal,
      reversalAmount: data.reversalAmount,
      reversalCount: data.reversalCount,
      reversalPlural: (data.reversalCount ?? 0) !== 1,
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

  // The Cash Drawer Daily Report email. Genuinely independent of
  // sendEODReportEmail() above - own template, own subject line, no
  // PDF attachment.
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
      expensesFromMain: number;
      expensesFromPetty: number;
      transferredToPetty: number;
      isClosed: boolean;
      varianceMain: number | null;
      variancePetty: number | null;
      hasVariance: boolean;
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
    const fmt = (n: number | null) =>
      n == null ? "—" : n.toLocaleString("en-IN", { minimumFractionDigits: 2 });

    // Net movement lines - genuinely helps a reader see "did this
    // account grow or shrink today" at a glance, not just raw ins/outs.
    const netMain =
      data.closingMain != null && data.openingMain != null
        ? data.closingMain - data.openingMain
        : null;
    const netPetty =
      data.closingPetty != null && data.openingPetty != null
        ? data.closingPetty - data.openingPetty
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
      expensesFromMain: fmt(data.expensesFromMain),
      expensesFromPetty: fmt(data.expensesFromPetty),
      transferredToPetty: fmt(data.transferredToPetty),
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
      supportEmail: data.supportEmail,
      website: data.website,
      websiteLabel: data.website?.replace(/^https?:\/\//, ""),
    });

    await client.emails.send({
      from: RESEND_FROM_EMAIL,
      to: toEmails,
      subject: `Cash Drawer Report — ${data.branchLabel} — ${data.subjectDateLabel}`,
      html,
    });
  }
}

export default new EmailService();
