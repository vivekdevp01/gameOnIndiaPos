// services/email.service.ts
//
// Matches sms.service.ts's exact convention (Twilio wrapper) - client
// initialized conditionally, a clear error thrown if not configured,
// rather than silently failing or crashing on a missing API key.
//
// REQUIRES: npm install resend handlebars
// REQUIRES: sign up at https://resend.com (free tier: 3,000
// emails/month, 100/day), then set these two env vars:
//   RESEND_API_KEY=re_xxxxxxxxxx
//   RESEND_FROM_EMAIL=platform@yourdomain.com
// (Resend requires you to verify a sending domain before FROM emails
// to arbitrary addresses work - until verified, you can only send to
// the email you signed up with. Their dashboard walks you through
// adding a couple of DNS records.)
import { Resend } from "resend";
import Handlebars from "handlebars";
import fs from "fs";
import path from "path";

const RESEND_API_KEY = process.env.RESEND_API_KEY;
const RESEND_FROM_EMAIL = process.env.RESEND_FROM_EMAIL;

const client = RESEND_API_KEY ? new Resend(RESEND_API_KEY) : null;

// NEW - templates compiled once at startup, not re-read/re-compiled
// on every email send. If you add more email types later, add them
// to this map the same way.
const templateCache = new Map<string, HandlebarsTemplateDelegate>();
function getTemplate(name: string): HandlebarsTemplateDelegate {
  if (!templateCache.has(name)) {
    const filePath = path.join(__dirname, "../templates", `${name}.hbs`);
    const source = fs.readFileSync(filePath, "utf-8");
    templateCache.set(name, Handlebars.compile(source));
  }
  return templateCache.get(name)!;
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
      // Falls back to the GameOn brand blue if a tenant never set
      // their own color - never send an email with no accent color.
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

  // NEW - lets you verify the whole pipeline (API key, domain
  // verification, template rendering) actually works, without
  // waiting for the 9am cron or a tenant's real expiry date. Sends
  // the exact same template with sample data.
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
}

export default new EmailService();
