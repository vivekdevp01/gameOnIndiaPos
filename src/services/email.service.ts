// // // services/email.service.ts
// // //
// // // Matches sms.service.ts's exact convention (Twilio wrapper) - client
// // // initialized conditionally, a clear error thrown if not configured,
// // // rather than silently failing or crashing on a missing API key.
// // //
// // // REQUIRES: npm install resend handlebars
// // // REQUIRES: sign up at https://resend.com (free tier: 3,000
// // // emails/month, 100/day), then set these two env vars:
// // //   RESEND_API_KEY=re_xxxxxxxxxx
// // //   RESEND_FROM_EMAIL=platform@yourdomain.com
// // // (Resend requires you to verify a sending domain before FROM emails
// // // to arbitrary addresses work - until verified, you can only send to
// // // the email you signed up with. Their dashboard walks you through
// // // adding a couple of DNS records.)
// // import { Resend } from "resend";
// // import Handlebars from "handlebars";
// // import fs from "fs";
// // import path from "path";

// // const RESEND_API_KEY = process.env.RESEND_API_KEY;
// // const RESEND_FROM_EMAIL = process.env.RESEND_FROM_EMAIL;

// // const client = RESEND_API_KEY ? new Resend(RESEND_API_KEY) : null;

// // // NEW - templates compiled once at startup, not re-read/re-compiled
// // // on every email send. If you add more email types later, add them
// // // to this map the same way.
// // const templateCache = new Map<string, HandlebarsTemplateDelegate>();
// // function getTemplate(name: string): HandlebarsTemplateDelegate {
// //   if (!templateCache.has(name)) {
// //     const filePath = path.join(__dirname, "../templates", `${name}.hbs`);
// //     const source = fs.readFileSync(filePath, "utf-8");
// //     templateCache.set(name, Handlebars.compile(source));
// //   }
// //   return templateCache.get(name)!;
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
// //       // Falls back to the GameOn brand blue if a tenant never set
// //       // their own color - never send an email with no accent color.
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

// //   // NEW - lets you verify the whole pipeline (API key, domain
// //   // verification, template rendering) actually works, without
// //   // waiting for the 9am cron or a tenant's real expiry date. Sends
// //   // the exact same template with sample data.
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
// // }

// // export default new EmailService();

// // services/email.service.ts
// //
// // Matches sms.service.ts's exact convention (Twilio wrapper) - client
// // initialized conditionally, a clear error thrown if not configured.
// //
// // REQUIRES: npm install resend handlebars
// // REQUIRES: sign up at https://resend.com, then set:
// //   RESEND_API_KEY=re_xxxxxxxxxx
// //   RESEND_FROM_EMAIL=platform@yourdomain.com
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
//   // recipients the branch has configured (1 to MAX_RECIPIENTS,
//   // enforced in eodEmailSettings.controller.ts) - Resend's `to`
//   // field natively takes an array, so all of them get the same email
//   // in ONE send, not one call per recipient.
//   async sendEODReportEmail(
//     toEmails: string[],
//     data: {
//       tenantName: string;
//       tenantLogoUrl?: string | null; // NEW
//       primaryColor?: string | null;
//       dateLabel: string;
//       branchLabel: string;
//       managerName?: string | null;
//       subjectDateLabel: string;
//       sendTimeLabel: string; // NEW - so the footer reflects THIS branch's own configured time, not a hardcoded "11:00 PM"
//       netCollection: string;
//       hasComparison: boolean;
//       trendPct?: number;
//       trendDirection?: "up" | "down";
//       newCards: number;
//       totalPlays: number;
//       cashierCount: number;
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

//     const html = getTemplate("eodReport")({
//       tenantName: data.tenantName,
//       tenantLogoUrl: data.tenantLogoUrl,
//       primaryColor: data.primaryColor || "#3E63FF",
//       dateLabel: data.dateLabel,
//       branchLabel: data.branchLabel,
//       managerName: data.managerName,
//       sendTimeLabel: data.sendTimeLabel,
//       hasComparison: data.hasComparison,
//       trendPct: data.trendPct,
//       trendDirection: data.trendDirection,
//       trendArrow: data.trendDirection === "up" ? "▲" : "▼",
//       netCollection: data.netCollection,
//       newCards: data.newCards,
//       totalPlays: data.totalPlays,
//       cashierCount: data.cashierCount,
//       branchAddress: data.branchAddress,
//       branchPhone: data.branchPhone,
//       supportEmail: data.supportEmail,
//       website: data.website,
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
// }

// export default new EmailService();

// services/email.service.ts
//
// Matches sms.service.ts's exact convention (Twilio wrapper) - client
// initialized conditionally, a clear error thrown if not configured.
//
// REQUIRES: npm install resend handlebars
// REQUIRES: sign up at https://resend.com, then set:
//   RESEND_API_KEY=re_xxxxxxxxxx
//   RESEND_FROM_EMAIL=platform@yourdomain.com
import { Resend } from "resend";
import Handlebars from "handlebars";
import fs from "fs";
import path from "path";

const RESEND_API_KEY = process.env.RESEND_API_KEY;
const RESEND_FROM_EMAIL = process.env.RESEND_FROM_EMAIL;

const client = RESEND_API_KEY ? new Resend(RESEND_API_KEY) : null;

const templateCache = new Map<string, HandlebarsTemplateDelegate>();
function getTemplate(name: string): HandlebarsTemplateDelegate {
  if (!templateCache.has(name)) {
    const filePath = path.join(__dirname, "../templates", `${name}.hbs`);
    const source = fs.readFileSync(filePath, "utf-8");
    templateCache.set(name, Handlebars.compile(source));
  }
  return templateCache.get(name)!;
}

// Darkens a hex color by a percentage, purely for the EOD email's
// gradient header (primaryColor -> a darker shade of the same
// color, computed here since Handlebars can't do color math).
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
      appAmount?: string | null; // NEW - its own mutually-exclusive mode row
      cashPct?: number;
      upiPct?: number;
      cardPct?: number;
      appPct?: number; // NEW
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
}

export default new EmailService();
