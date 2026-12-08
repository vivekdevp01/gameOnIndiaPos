import { Resend } from "resend";

const RESEND_API_KEY = process.env.RESEND_API_KEY;
const RESEND_FROM_EMAIL = process.env.RESEND_FROM_EMAIL;
const client = RESEND_API_KEY ? new Resend(RESEND_API_KEY) : null;

const esc = (s: string) =>
  s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

/**
 * Plain, safe, one-card notification email for the Support Center.
 * Best effort: a failure here is logged and never breaks a ticket action.
 * Kept separate from email.service.ts so no existing email code is touched.
 */
class SupportEmailService {
  isConfigured() {
    return !!client && !!RESEND_FROM_EMAIL;
  }

  async send(
    to: string[],
    data: {
      title: string;
      body?: string | null;
      ctaLabel?: string;
      ctaUrl?: string;
    },
  ): Promise<void> {
    const list = Array.from(new Set(to.filter(Boolean)));
    if (!client || !RESEND_FROM_EMAIL || !list.length) return;
    const body = data.body ? esc(data.body).replace(/\n/g, "<br>") : "";
    const cta =
      data.ctaUrl && data.ctaLabel
        ? `<p style="margin:22px 0 0"><a href="${esc(data.ctaUrl)}" style="background:#3E63FF;color:#fff;text-decoration:none;padding:11px 20px;border-radius:10px;font-weight:600;display:inline-block">${esc(data.ctaLabel)}</a></p>`
        : "";
    const html = `<!doctype html><html><body style="margin:0;background:#f4f5f9;padding:24px;font-family:Segoe UI,Arial,sans-serif;color:#1c2033">
      <div style="max-width:520px;margin:0 auto;background:#fff;border-radius:16px;padding:28px;border:1px solid #e6e8f0">
        <p style="margin:0 0 6px;font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:#6b7186;font-weight:700">GameOn Support</p>
        <h1 style="margin:0 0 12px;font-size:20px;line-height:1.3">${esc(data.title)}</h1>
        ${body ? `<p style="margin:0;font-size:14px;line-height:1.6;color:#3c4257">${body}</p>` : ""}
        ${cta}
      </div></body></html>`;
    try {
      await client.emails.send({
        from: RESEND_FROM_EMAIL,
        to: list,
        subject: data.title,
        html,
      });
    } catch (err) {
      console.error("[support-email] send failed:", (err as Error)?.message);
    }
  }
}

export default new SupportEmailService();
