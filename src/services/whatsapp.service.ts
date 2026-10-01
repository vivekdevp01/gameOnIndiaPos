// src/services/whatsapp.service.ts
//
// Direct Meta Cloud API integration - no BSP middleman. Mirrors
// email.service.ts / sms.service.ts's config-check pattern, so the
// rest of the app treats WhatsApp sends exactly like email/SMS sends.

const WHATSAPP_ACCESS_TOKEN = process.env.WHATSAPP_ACCESS_TOKEN;
const WHATSAPP_PHONE_NUMBER_ID = process.env.WHATSAPP_PHONE_NUMBER_ID;
const WHATSAPP_API_VERSION = "v21.0";

const GRAPH_API_BASE = `https://graph.facebook.com/${WHATSAPP_API_VERSION}`;

interface TemplateComponent {
  type: "body" | "header" | "button";
  parameters: { type: "text"; text: string }[];
}

class WhatsAppService {
  private assertConfigured() {
    if (!WHATSAPP_ACCESS_TOKEN || !WHATSAPP_PHONE_NUMBER_ID) {
      throw new Error(
        "WhatsApp not configured - set WHATSAPP_ACCESS_TOKEN and WHATSAPP_PHONE_NUMBER_ID",
      );
    }
  }

  // The core send function - every OTP/report send goes through
  // this. templateName must EXACTLY match an approved template's
  // name (case-sensitive). bodyParams are the {{1}}, {{2}}, etc.
  // placeholders in that template's body, IN ORDER - Meta takes
  // positional, not named, variables.
  private async sendTemplateMessage(
    toPhone: string,
    templateName: string,
    languageCode: string,
    bodyParams: string[],
  ): Promise<void> {
    this.assertConfigured();

    // Meta wants E.164 WITHOUT the leading "+" - just digits,
    // country code included (e.g. "919876543210"). Defaults to
    // India (91) if the stored number has no country code at all,
    // matching sms.service.ts's existing convention.
    let cleanPhone = toPhone.replace(/[^0-9]/g, "");
    if (cleanPhone.length === 10) cleanPhone = `91${cleanPhone}`;

    const payload = {
      messaging_product: "whatsapp",
      to: cleanPhone,
      type: "template",
      template: {
        name: templateName,
        language: { code: languageCode },
        components:
          bodyParams.length > 0
            ? [
                {
                  type: "body",
                  parameters: bodyParams.map((text) => ({
                    type: "text",
                    text,
                  })),
                } as TemplateComponent,
              ]
            : [],
      },
    };

    const response = await fetch(
      `${GRAPH_API_BASE}/${WHATSAPP_PHONE_NUMBER_ID}/messages`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${WHATSAPP_ACCESS_TOKEN}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      },
    );

    if (!response.ok) {
      const errorBody = await response.json().catch(() => null);
      console.error("[WhatsApp] Send failed:", response.status, errorBody);
      throw new Error(
        `WhatsApp send failed: ${errorBody?.error?.message || response.statusText}`,
      );
    }
  }

  // Customer login OTP - template is Authentication category with
  // "Copy code" delivery, so there's only ONE body parameter: the
  // code itself.
  async sendOtp(toPhone: string, otpCode: string): Promise<void> {
    await this.sendTemplateMessage(toPhone, "customer_login_otp", "en", [
      otpCode,
    ]);
  }

  // Cash Drawer report - {{1}} branch, {{2}} date, {{3}} main-opening,
  // {{4}} main-closing, {{5}} petty-opening, {{6}} petty-closing,
  // {{7}} status.
  async sendCashDrawerReport(
    toPhone: string,
    data: {
      branchLabel: string;
      dateLabel: string;
      openingMain: string;
      closingMain: string;
      openingPetty: string;
      closingPetty: string;
      statusLabel: string;
    },
  ): Promise<void> {
    await this.sendTemplateMessage(toPhone, "cash_drawer_daily_report", "en", [
      data.branchLabel,
      data.dateLabel,
      data.openingMain,
      data.closingMain,
      data.openingPetty,
      data.closingPetty,
      data.statusLabel,
    ]);
  }

  // EOD report - {{1}} branch, {{2}} date, {{3}} total, {{4}} cash,
  // {{5}} upi, {{6}} card.
  async sendEodReport(
    toPhone: string,
    data: {
      branchLabel: string;
      dateLabel: string;
      totalSale: string;
      cashAmount: string;
      upiAmount: string;
      cardAmount: string;
    },
  ): Promise<void> {
    await this.sendTemplateMessage(toPhone, "eod_daily_sale_report", "en", [
      data.branchLabel,
      data.dateLabel,
      data.totalSale,
      data.cashAmount,
      data.upiAmount,
      data.cardAmount,
    ]);
  }
}

export default new WhatsAppService();
