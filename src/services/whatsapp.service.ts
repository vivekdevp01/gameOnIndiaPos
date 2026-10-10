// // // // src/services/whatsapp.service.ts
// // // //
// // // // Direct Meta Cloud API integration - no BSP middleman. Mirrors
// // // // email.service.ts / sms.service.ts's config-check pattern, so the
// // // // rest of the app treats WhatsApp sends exactly like email/SMS sends.

// // // const WHATSAPP_ACCESS_TOKEN = process.env.WHATSAPP_ACCESS_TOKEN;
// // // const WHATSAPP_PHONE_NUMBER_ID = process.env.WHATSAPP_PHONE_NUMBER_ID;
// // // const WHATSAPP_API_VERSION = "v21.0";

// // // const GRAPH_API_BASE = `https://graph.facebook.com/${WHATSAPP_API_VERSION}`;

// // // interface TemplateComponent {
// // //   type: "body" | "header" | "button";
// // //   parameters: { type: "text"; text: string }[];
// // // }

// // // class WhatsAppService {
// // //   private assertConfigured() {
// // //     if (!WHATSAPP_ACCESS_TOKEN || !WHATSAPP_PHONE_NUMBER_ID) {
// // //       throw new Error(
// // //         "WhatsApp not configured - set WHATSAPP_ACCESS_TOKEN and WHATSAPP_PHONE_NUMBER_ID",
// // //       );
// // //     }
// // //   }

// // //   // The core send function - every OTP/report send goes through
// // //   // this. templateName must EXACTLY match an approved template's
// // //   // name (case-sensitive). bodyParams are the {{1}}, {{2}}, etc.
// // //   // placeholders in that template's body, IN ORDER - Meta takes
// // //   // positional, not named, variables.
// // //   private async sendTemplateMessage(
// // //     toPhone: string,
// // //     templateName: string,
// // //     languageCode: string,
// // //     bodyParams: string[],
// // //   ): Promise<void> {
// // //     this.assertConfigured();

// // //     // Meta wants E.164 WITHOUT the leading "+" - just digits,
// // //     // country code included (e.g. "919876543210"). Defaults to
// // //     // India (91) if the stored number has no country code at all,
// // //     // matching sms.service.ts's existing convention.
// // //     let cleanPhone = toPhone.replace(/[^0-9]/g, "");
// // //     if (cleanPhone.length === 10) cleanPhone = `91${cleanPhone}`;

// // //     const payload = {
// // //       messaging_product: "whatsapp",
// // //       to: cleanPhone,
// // //       type: "template",
// // //       template: {
// // //         name: templateName,
// // //         language: { code: languageCode },
// // //         components:
// // //           bodyParams.length > 0
// // //             ? [
// // //                 {
// // //                   type: "body",
// // //                   parameters: bodyParams.map((text) => ({
// // //                     type: "text",
// // //                     text,
// // //                   })),
// // //                 } as TemplateComponent,
// // //               ]
// // //             : [],
// // //       },
// // //     };

// // //     const response = await fetch(
// // //       `${GRAPH_API_BASE}/${WHATSAPP_PHONE_NUMBER_ID}/messages`,
// // //       {
// // //         method: "POST",
// // //         headers: {
// // //           Authorization: `Bearer ${WHATSAPP_ACCESS_TOKEN}`,
// // //           "Content-Type": "application/json",
// // //         },
// // //         body: JSON.stringify(payload),
// // //       },
// // //     );

// // //     if (!response.ok) {
// // //       const errorBody = await response.json().catch(() => null);
// // //       console.error("[WhatsApp] Send failed:", response.status, errorBody);
// // //       throw new Error(
// // //         `WhatsApp send failed: ${errorBody?.error?.message || response.statusText}`,
// // //       );
// // //     }
// // //   }

// // //   // Customer login OTP - template is Authentication category with
// // //   // "Copy code" delivery, so there's only ONE body parameter: the
// // //   // code itself.
// // //   async sendOtp(toPhone: string, otpCode: string): Promise<void> {
// // //     await this.sendTemplateMessage(toPhone, "customer_login_otp", "en", [
// // //       otpCode,
// // //     ]);
// // //   }

// // //   // Cash Drawer report - {{1}} branch, {{2}} date, {{3}} main-opening,
// // //   // {{4}} main-closing, {{5}} petty-opening, {{6}} petty-closing,
// // //   // {{7}} status.
// // //   async sendCashDrawerReport(
// // //     toPhone: string,
// // //     data: {
// // //       branchLabel: string;
// // //       dateLabel: string;
// // //       openingMain: string;
// // //       closingMain: string;
// // //       openingPetty: string;
// // //       closingPetty: string;
// // //       statusLabel: string;
// // //     },
// // //   ): Promise<void> {
// // //     await this.sendTemplateMessage(toPhone, "cash_drawer_daily_report", "en", [
// // //       data.branchLabel,
// // //       data.dateLabel,
// // //       data.openingMain,
// // //       data.closingMain,
// // //       data.openingPetty,
// // //       data.closingPetty,
// // //       data.statusLabel,
// // //     ]);
// // //   }

// // //   // EOD report - {{1}} branch, {{2}} date, {{3}} total, {{4}} cash,
// // //   // {{5}} upi, {{6}} card.
// // //   async sendEodReport(
// // //     toPhone: string,
// // //     data: {
// // //       branchLabel: string;
// // //       dateLabel: string;
// // //       totalSale: string;
// // //       cashAmount: string;
// // //       upiAmount: string;
// // //       cardAmount: string;
// // //     },
// // //   ): Promise<void> {
// // //     await this.sendTemplateMessage(toPhone, "eod_daily_sale_report", "en", [
// // //       data.branchLabel,
// // //       data.dateLabel,
// // //       data.totalSale,
// // //       data.cashAmount,
// // //       data.upiAmount,
// // //       data.cardAmount,
// // //     ]);
// // //   }
// // // }

// // // export default new WhatsAppService();

// // // src/services/whatsapp.service.ts
// // //
// // // Direct Meta Cloud API integration - no BSP middleman. Mirrors
// // // email.service.ts / sms.service.ts's config-check pattern, so the
// // // rest of the app treats WhatsApp sends exactly like email/SMS sends.

// // const WHATSAPP_ACCESS_TOKEN = process.env.WHATSAPP_ACCESS_TOKEN;
// // const WHATSAPP_PHONE_NUMBER_ID = process.env.WHATSAPP_PHONE_NUMBER_ID;
// // const WHATSAPP_API_VERSION = "v21.0";

// // const GRAPH_API_BASE = `https://graph.facebook.com/${WHATSAPP_API_VERSION}`;

// // interface TemplateComponent {
// //   type: "body" | "header" | "button";
// //   sub_type?: string;
// //   index?: string;
// //   parameters: { type: "text"; text: string }[];
// // }

// // class WhatsAppService {
// //   private assertConfigured() {
// //     if (!WHATSAPP_ACCESS_TOKEN || !WHATSAPP_PHONE_NUMBER_ID) {
// //       throw new Error(
// //         "WhatsApp not configured - set WHATSAPP_ACCESS_TOKEN and WHATSAPP_PHONE_NUMBER_ID",
// //       );
// //     }
// //   }

// //   private cleanPhoneNumber(toPhone: string): string {
// //     // Meta wants E.164 WITHOUT the leading "+" - just digits,
// //     // country code included (e.g. "919876543210"). Defaults to
// //     // India (91) if the stored number has no country code at all,
// //     // matching sms.service.ts's existing convention.
// //     let cleanPhone = toPhone.replace(/[^0-9]/g, "");
// //     if (cleanPhone.length === 10) cleanPhone = `91${cleanPhone}`;
// //     return cleanPhone;
// //   }

// //   private async postMessage(payload: Record<string, unknown>): Promise<void> {
// //     const response = await fetch(
// //       `${GRAPH_API_BASE}/${WHATSAPP_PHONE_NUMBER_ID}/messages`,
// //       {
// //         method: "POST",
// //         headers: {
// //           Authorization: `Bearer ${WHATSAPP_ACCESS_TOKEN}`,
// //           "Content-Type": "application/json",
// //         },
// //         body: JSON.stringify(payload),
// //       },
// //     );

// //     if (!response.ok) {
// //       const errorBody = await response.json().catch(() => null);
// //       console.error("[WhatsApp] Send failed:", response.status, errorBody);
// //       throw new Error(
// //         `WhatsApp send failed: ${errorBody?.error?.message || response.statusText}`,
// //       );
// //     }
// //   }

// //   // The core send function for button-less Utility templates (Cash
// //   // Drawer, EOD) - every placeholder in the body, in order. Not used
// //   // for the OTP template, which has its own method below because it
// //   // genuinely needs a button component too.
// //   private async sendTemplateMessage(
// //     toPhone: string,
// //     templateName: string,
// //     languageCode: string,
// //     bodyParams: string[],
// //   ): Promise<void> {
// //     this.assertConfigured();

// //     const payload = {
// //       messaging_product: "whatsapp",
// //       to: this.cleanPhoneNumber(toPhone),
// //       type: "template",
// //       template: {
// //         name: templateName,
// //         language: { code: languageCode },
// //         components:
// //           bodyParams.length > 0
// //             ? [
// //                 {
// //                   type: "body",
// //                   parameters: bodyParams.map((text) => ({
// //                     type: "text",
// //                     text,
// //                   })),
// //                 } as TemplateComponent,
// //               ]
// //             : [],
// //       },
// //     };

// //     await this.postMessage(payload);
// //   }

// //   // Customer login OTP - template is Authentication category with a
// //   // "Copy code" button. FIXED - Authentication templates with a
// //   // Copy-Code button genuinely need the OTP sent TWICE in the API
// //   // call: once as the body parameter (so it shows in the message
// //   // text), and once as a separate "button" component (so the button
// //   // itself knows what code to copy/fill). Meta's error "Button at
// //   // index 0 of type Url requires a parameter" was genuinely this
// //   // missing button component - sendTemplateMessage()'s generic
// //   // helper above only sends body, which is correct for the Utility
// //   // templates (no buttons) but not this one.
// //   async sendOtp(toPhone: string, otpCode: string): Promise<void> {
// //     this.assertConfigured();

// //     const payload = {
// //       messaging_product: "whatsapp",
// //       to: this.cleanPhoneNumber(toPhone),
// //       type: "template",
// //       template: {
// //         name: "customer_login_otp",
// //         language: { code: "en" },
// //         components: [
// //           {
// //             type: "body",
// //             parameters: [{ type: "text", text: otpCode }],
// //           },
// //           {
// //             type: "button",
// //             sub_type: "url",
// //             index: "0",
// //             parameters: [{ type: "text", text: otpCode }],
// //           },
// //         ] as TemplateComponent[],
// //       },
// //     };

// //     await this.postMessage(payload);
// //   }

// //   // Cash Drawer report - {{1}} branch, {{2}} date, {{3}} main-opening,
// //   // {{4}} main-closing, {{5}} petty-opening, {{6}} petty-closing,
// //   // {{7}} status. No buttons - genuinely fine with the generic helper.
// //   async sendCashDrawerReport(
// //     toPhone: string,
// //     data: {
// //       branchLabel: string;
// //       dateLabel: string;
// //       openingMain: string;
// //       closingMain: string;
// //       openingPetty: string;
// //       closingPetty: string;
// //       statusLabel: string;
// //     },
// //   ): Promise<void> {
// //     await this.sendTemplateMessage(toPhone, "cash_drawer_daily_report", "en", [
// //       data.branchLabel,
// //       data.dateLabel,
// //       data.openingMain,
// //       data.closingMain,
// //       data.openingPetty,
// //       data.closingPetty,
// //       data.statusLabel,
// //     ]);
// //   }

// //   // EOD report - {{1}} branch, {{2}} date, {{3}} total, {{4}} cash,
// //   // {{5}} upi, {{6}} card. No buttons - genuinely fine with the
// //   // generic helper.
// //   async sendEodReport(
// //     toPhone: string,
// //     data: {
// //       branchLabel: string;
// //       dateLabel: string;
// //       totalSale: string;
// //       cashAmount: string;
// //       upiAmount: string;
// //       cardAmount: string;
// //     },
// //   ): Promise<void> {
// //     await this.sendTemplateMessage(toPhone, "eod_daily_sale_report", "en", [
// //       data.branchLabel,
// //       data.dateLabel,
// //       data.totalSale,
// //       data.cashAmount,
// //       data.upiAmount,
// //       data.cardAmount,
// //     ]);
// //   }
// // }

// // export default new WhatsAppService();

// // src/services/whatsapp.service.ts
// //
// // Direct Meta Cloud API integration - no BSP middleman. Mirrors
// // email.service.ts / sms.service.ts's config-check pattern, so the
// // rest of the app treats WhatsApp sends exactly like email/SMS sends.

// const WHATSAPP_ACCESS_TOKEN = process.env.WHATSAPP_ACCESS_TOKEN;
// const WHATSAPP_PHONE_NUMBER_ID = process.env.WHATSAPP_PHONE_NUMBER_ID;
// const WHATSAPP_API_VERSION = "v21.0";

// const GRAPH_API_BASE = `https://graph.facebook.com/${WHATSAPP_API_VERSION}`;

// interface TemplateComponent {
//   type: "body" | "header" | "button";
//   sub_type?: string;
//   index?: string;
//   parameters: { type: "text"; text: string }[];
// }

// class WhatsAppService {
//   private assertConfigured() {
//     if (!WHATSAPP_ACCESS_TOKEN || !WHATSAPP_PHONE_NUMBER_ID) {
//       throw new Error(
//         "WhatsApp not configured - set WHATSAPP_ACCESS_TOKEN and WHATSAPP_PHONE_NUMBER_ID",
//       );
//     }
//   }

//   private cleanPhoneNumber(toPhone: string): string {
//     let cleanPhone = toPhone.replace(/[^0-9]/g, "");
//     if (cleanPhone.length === 10) cleanPhone = `91${cleanPhone}`;
//     return cleanPhone;
//   }

//   private async postMessage(payload: Record<string, unknown>): Promise<void> {
//     const response = await fetch(
//       `${GRAPH_API_BASE}/${WHATSAPP_PHONE_NUMBER_ID}/messages`,
//       {
//         method: "POST",
//         headers: {
//           Authorization: `Bearer ${WHATSAPP_ACCESS_TOKEN}`,
//           "Content-Type": "application/json",
//         },
//         body: JSON.stringify(payload),
//       },
//     );

//     if (!response.ok) {
//       const errorBody = await response.json().catch(() => null);
//       console.error("[WhatsApp] Send failed:", response.status, errorBody);
//       throw new Error(
//         `WhatsApp send failed: ${errorBody?.error?.message || response.statusText}`,
//       );
//     }
//   }

//   // The core send function for button-less Utility templates (Cash
//   // Drawer, EOD) - every placeholder in the body, in order. Not used
//   // for the OTP template, which has its own method below because it
//   // genuinely needs a button component too.
//   private async sendTemplateMessage(
//     toPhone: string,
//     templateName: string,
//     languageCode: string,
//     bodyParams: string[],
//   ): Promise<void> {
//     this.assertConfigured();

//     const payload = {
//       messaging_product: "whatsapp",
//       to: this.cleanPhoneNumber(toPhone),
//       type: "template",
//       template: {
//         name: templateName,
//         language: { code: languageCode },
//         components:
//           bodyParams.length > 0
//             ? [
//                 {
//                   type: "body",
//                   parameters: bodyParams.map((text) => ({
//                     type: "text",
//                     text,
//                   })),
//                 } as TemplateComponent,
//               ]
//             : [],
//       },
//     };

//     await this.postMessage(payload);
//   }

//   // Customer login OTP - template is Authentication category with a
//   // "Copy code" button. Sent TWICE in the API call: once as the body
//   // parameter (so it shows in the message text), and once as a
//   // separate "button" component (so the button itself knows what
//   // code to copy/fill).
//   async sendOtp(toPhone: string, otpCode: string): Promise<void> {
//     this.assertConfigured();

//     const payload = {
//       messaging_product: "whatsapp",
//       to: this.cleanPhoneNumber(toPhone),
//       type: "template",
//       template: {
//         name: "customer_login_otp",
//         language: { code: "en" },
//         components: [
//           {
//             type: "body",
//             parameters: [{ type: "text", text: otpCode }],
//           },
//           {
//             type: "button",
//             sub_type: "url",
//             index: "0",
//             parameters: [{ type: "text", text: otpCode }],
//           },
//         ] as TemplateComponent[],
//       },
//     };

//     await this.postMessage(payload);
//   }

//   // Cash Drawer report - {{1}} branch, {{2}} date, {{3}} main-opening,
//   // {{4}} main-closing, {{5}} petty-opening, {{6}} petty-closing,
//   // {{7}} status. No buttons - genuinely fine with the generic helper.
//   async sendCashDrawerReport(
//     toPhone: string,
//     data: {
//       branchLabel: string;
//       dateLabel: string;
//       openingMain: string;
//       closingMain: string;
//       openingPetty: string;
//       closingPetty: string;
//       statusLabel: string;
//     },
//   ): Promise<void> {
//     await this.sendTemplateMessage(toPhone, "cash_drawer_daily_report", "en", [
//       data.branchLabel,
//       data.dateLabel,
//       data.openingMain,
//       data.closingMain,
//       data.openingPetty,
//       data.closingPetty,
//       data.statusLabel,
//     ]);
//   }

//   // FIXED - EOD report template genuinely expanded from 6 to 7 body
//   // params: {{1}} branch, {{2}} date, {{3}} total sale, {{4}} cash,
//   // {{5}} upi, {{6}} card, {{7}} app. "App" revenue was always
//   // computed upstream (eodEmail.service.ts's buildEmailVars) but
//   // never actually included in the WhatsApp send before - the
//   // approved template now has a dedicated row for it, so this method
//   // genuinely needs the 7th parameter to match.
//   async sendEodReport(
//     toPhone: string,
//     data: {
//       branchLabel: string;
//       dateLabel: string;
//       totalSale: string;
//       cashAmount: string;
//       upiAmount: string;
//       cardAmount: string;
//       appAmount: string;
//     },
//   ): Promise<void> {
//     await this.sendTemplateMessage(toPhone, "eod_daily_sale_report", "en", [
//       data.branchLabel,
//       data.dateLabel,
//       data.totalSale,
//       data.cashAmount,
//       data.upiAmount,
//       data.cardAmount,
//       data.appAmount,
//     ]);
//   }
// }

// export default new WhatsAppService();

// // // src/services/whatsapp.service.ts
// // //
// // // Direct Meta Cloud API integration - no BSP middleman. Mirrors
// // // email.service.ts / sms.service.ts's config-check pattern, so the
// // // rest of the app treats WhatsApp sends exactly like email/SMS sends.

// // const WHATSAPP_ACCESS_TOKEN = process.env.WHATSAPP_ACCESS_TOKEN;
// // const WHATSAPP_PHONE_NUMBER_ID = process.env.WHATSAPP_PHONE_NUMBER_ID;
// // const WHATSAPP_API_VERSION = "v21.0";

// // const GRAPH_API_BASE = `https://graph.facebook.com/${WHATSAPP_API_VERSION}`;

// // interface TemplateComponent {
// //   type: "body" | "header" | "button";
// //   parameters: { type: "text"; text: string }[];
// // }

// // class WhatsAppService {
// //   private assertConfigured() {
// //     if (!WHATSAPP_ACCESS_TOKEN || !WHATSAPP_PHONE_NUMBER_ID) {
// //       throw new Error(
// //         "WhatsApp not configured - set WHATSAPP_ACCESS_TOKEN and WHATSAPP_PHONE_NUMBER_ID",
// //       );
// //     }
// //   }

// //   // The core send function - every OTP/report send goes through
// //   // this. templateName must EXACTLY match an approved template's
// //   // name (case-sensitive). bodyParams are the {{1}}, {{2}}, etc.
// //   // placeholders in that template's body, IN ORDER - Meta takes
// //   // positional, not named, variables.
// //   private async sendTemplateMessage(
// //     toPhone: string,
// //     templateName: string,
// //     languageCode: string,
// //     bodyParams: string[],
// //   ): Promise<void> {
// //     this.assertConfigured();

// //     // Meta wants E.164 WITHOUT the leading "+" - just digits,
// //     // country code included (e.g. "919876543210"). Defaults to
// //     // India (91) if the stored number has no country code at all,
// //     // matching sms.service.ts's existing convention.
// //     let cleanPhone = toPhone.replace(/[^0-9]/g, "");
// //     if (cleanPhone.length === 10) cleanPhone = `91${cleanPhone}`;

// //     const payload = {
// //       messaging_product: "whatsapp",
// //       to: cleanPhone,
// //       type: "template",
// //       template: {
// //         name: templateName,
// //         language: { code: languageCode },
// //         components:
// //           bodyParams.length > 0
// //             ? [
// //                 {
// //                   type: "body",
// //                   parameters: bodyParams.map((text) => ({
// //                     type: "text",
// //                     text,
// //                   })),
// //                 } as TemplateComponent,
// //               ]
// //             : [],
// //       },
// //     };

// //     const response = await fetch(
// //       `${GRAPH_API_BASE}/${WHATSAPP_PHONE_NUMBER_ID}/messages`,
// //       {
// //         method: "POST",
// //         headers: {
// //           Authorization: `Bearer ${WHATSAPP_ACCESS_TOKEN}`,
// //           "Content-Type": "application/json",
// //         },
// //         body: JSON.stringify(payload),
// //       },
// //     );

// //     if (!response.ok) {
// //       const errorBody = await response.json().catch(() => null);
// //       console.error("[WhatsApp] Send failed:", response.status, errorBody);
// //       throw new Error(
// //         `WhatsApp send failed: ${errorBody?.error?.message || response.statusText}`,
// //       );
// //     }
// //   }

// //   // Customer login OTP - template is Authentication category with
// //   // "Copy code" delivery, so there's only ONE body parameter: the
// //   // code itself.
// //   async sendOtp(toPhone: string, otpCode: string): Promise<void> {
// //     await this.sendTemplateMessage(toPhone, "customer_login_otp", "en", [
// //       otpCode,
// //     ]);
// //   }

// //   // Cash Drawer report - {{1}} branch, {{2}} date, {{3}} main-opening,
// //   // {{4}} main-closing, {{5}} petty-opening, {{6}} petty-closing,
// //   // {{7}} status.
// //   async sendCashDrawerReport(
// //     toPhone: string,
// //     data: {
// //       branchLabel: string;
// //       dateLabel: string;
// //       openingMain: string;
// //       closingMain: string;
// //       openingPetty: string;
// //       closingPetty: string;
// //       statusLabel: string;
// //     },
// //   ): Promise<void> {
// //     await this.sendTemplateMessage(toPhone, "cash_drawer_daily_report", "en", [
// //       data.branchLabel,
// //       data.dateLabel,
// //       data.openingMain,
// //       data.closingMain,
// //       data.openingPetty,
// //       data.closingPetty,
// //       data.statusLabel,
// //     ]);
// //   }

// //   // EOD report - {{1}} branch, {{2}} date, {{3}} total, {{4}} cash,
// //   // {{5}} upi, {{6}} card.
// //   async sendEodReport(
// //     toPhone: string,
// //     data: {
// //       branchLabel: string;
// //       dateLabel: string;
// //       totalSale: string;
// //       cashAmount: string;
// //       upiAmount: string;
// //       cardAmount: string;
// //     },
// //   ): Promise<void> {
// //     await this.sendTemplateMessage(toPhone, "eod_daily_sale_report", "en", [
// //       data.branchLabel,
// //       data.dateLabel,
// //       data.totalSale,
// //       data.cashAmount,
// //       data.upiAmount,
// //       data.cardAmount,
// //     ]);
// //   }
// // }

// // export default new WhatsAppService();

// // src/services/whatsapp.service.ts
// //
// // Direct Meta Cloud API integration - no BSP middleman. Mirrors
// // email.service.ts / sms.service.ts's config-check pattern, so the
// // rest of the app treats WhatsApp sends exactly like email/SMS sends.

// const WHATSAPP_ACCESS_TOKEN = process.env.WHATSAPP_ACCESS_TOKEN;
// const WHATSAPP_PHONE_NUMBER_ID = process.env.WHATSAPP_PHONE_NUMBER_ID;
// const WHATSAPP_API_VERSION = "v21.0";

// const GRAPH_API_BASE = `https://graph.facebook.com/${WHATSAPP_API_VERSION}`;

// interface TemplateComponent {
//   type: "body" | "header" | "button";
//   sub_type?: string;
//   index?: string;
//   parameters: { type: "text"; text: string }[];
// }

// class WhatsAppService {
//   private assertConfigured() {
//     if (!WHATSAPP_ACCESS_TOKEN || !WHATSAPP_PHONE_NUMBER_ID) {
//       throw new Error(
//         "WhatsApp not configured - set WHATSAPP_ACCESS_TOKEN and WHATSAPP_PHONE_NUMBER_ID",
//       );
//     }
//   }

//   private cleanPhoneNumber(toPhone: string): string {
//     // Meta wants E.164 WITHOUT the leading "+" - just digits,
//     // country code included (e.g. "919876543210"). Defaults to
//     // India (91) if the stored number has no country code at all,
//     // matching sms.service.ts's existing convention.
//     let cleanPhone = toPhone.replace(/[^0-9]/g, "");
//     if (cleanPhone.length === 10) cleanPhone = `91${cleanPhone}`;
//     return cleanPhone;
//   }

//   private async postMessage(payload: Record<string, unknown>): Promise<void> {
//     const response = await fetch(
//       `${GRAPH_API_BASE}/${WHATSAPP_PHONE_NUMBER_ID}/messages`,
//       {
//         method: "POST",
//         headers: {
//           Authorization: `Bearer ${WHATSAPP_ACCESS_TOKEN}`,
//           "Content-Type": "application/json",
//         },
//         body: JSON.stringify(payload),
//       },
//     );

//     if (!response.ok) {
//       const errorBody = await response.json().catch(() => null);
//       console.error("[WhatsApp] Send failed:", response.status, errorBody);
//       throw new Error(
//         `WhatsApp send failed: ${errorBody?.error?.message || response.statusText}`,
//       );
//     }
//   }

//   // The core send function for button-less Utility templates (Cash
//   // Drawer, EOD) - every placeholder in the body, in order. Not used
//   // for the OTP template, which has its own method below because it
//   // genuinely needs a button component too.
//   private async sendTemplateMessage(
//     toPhone: string,
//     templateName: string,
//     languageCode: string,
//     bodyParams: string[],
//   ): Promise<void> {
//     this.assertConfigured();

//     const payload = {
//       messaging_product: "whatsapp",
//       to: this.cleanPhoneNumber(toPhone),
//       type: "template",
//       template: {
//         name: templateName,
//         language: { code: languageCode },
//         components:
//           bodyParams.length > 0
//             ? [
//                 {
//                   type: "body",
//                   parameters: bodyParams.map((text) => ({
//                     type: "text",
//                     text,
//                   })),
//                 } as TemplateComponent,
//               ]
//             : [],
//       },
//     };

//     await this.postMessage(payload);
//   }

//   // Customer login OTP - template is Authentication category with a
//   // "Copy code" button. FIXED - Authentication templates with a
//   // Copy-Code button genuinely need the OTP sent TWICE in the API
//   // call: once as the body parameter (so it shows in the message
//   // text), and once as a separate "button" component (so the button
//   // itself knows what code to copy/fill). Meta's error "Button at
//   // index 0 of type Url requires a parameter" was genuinely this
//   // missing button component - sendTemplateMessage()'s generic
//   // helper above only sends body, which is correct for the Utility
//   // templates (no buttons) but not this one.
//   async sendOtp(toPhone: string, otpCode: string): Promise<void> {
//     this.assertConfigured();

//     const payload = {
//       messaging_product: "whatsapp",
//       to: this.cleanPhoneNumber(toPhone),
//       type: "template",
//       template: {
//         name: "customer_login_otp",
//         language: { code: "en" },
//         components: [
//           {
//             type: "body",
//             parameters: [{ type: "text", text: otpCode }],
//           },
//           {
//             type: "button",
//             sub_type: "url",
//             index: "0",
//             parameters: [{ type: "text", text: otpCode }],
//           },
//         ] as TemplateComponent[],
//       },
//     };

//     await this.postMessage(payload);
//   }

//   // Cash Drawer report - {{1}} branch, {{2}} date, {{3}} main-opening,
//   // {{4}} main-closing, {{5}} petty-opening, {{6}} petty-closing,
//   // {{7}} status. No buttons - genuinely fine with the generic helper.
//   async sendCashDrawerReport(
//     toPhone: string,
//     data: {
//       branchLabel: string;
//       dateLabel: string;
//       openingMain: string;
//       closingMain: string;
//       openingPetty: string;
//       closingPetty: string;
//       statusLabel: string;
//     },
//   ): Promise<void> {
//     await this.sendTemplateMessage(toPhone, "cash_drawer_daily_report", "en", [
//       data.branchLabel,
//       data.dateLabel,
//       data.openingMain,
//       data.closingMain,
//       data.openingPetty,
//       data.closingPetty,
//       data.statusLabel,
//     ]);
//   }

//   // EOD report - {{1}} branch, {{2}} date, {{3}} total, {{4}} cash,
//   // {{5}} upi, {{6}} card. No buttons - genuinely fine with the
//   // generic helper.
//   async sendEodReport(
//     toPhone: string,
//     data: {
//       branchLabel: string;
//       dateLabel: string;
//       totalSale: string;
//       cashAmount: string;
//       upiAmount: string;
//       cardAmount: string;
//     },
//   ): Promise<void> {
//     await this.sendTemplateMessage(toPhone, "eod_daily_sale_report", "en", [
//       data.branchLabel,
//       data.dateLabel,
//       data.totalSale,
//       data.cashAmount,
//       data.upiAmount,
//       data.cardAmount,
//     ]);
//   }
// }

// export default new WhatsAppService();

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
  sub_type?: string;
  index?: string;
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

  private cleanPhoneNumber(toPhone: string): string {
    let cleanPhone = toPhone.replace(/[^0-9]/g, "");
    if (cleanPhone.length === 10) cleanPhone = `91${cleanPhone}`;
    return cleanPhone;
  }

  private async postMessage(payload: Record<string, unknown>): Promise<void> {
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

  // The core send function for button-less Utility templates (Cash
  // Drawer, EOD) - every placeholder in the body, in order. Not used
  // for the OTP template, which has its own method below because it
  // genuinely needs a button component too.
  private async sendTemplateMessage(
    toPhone: string,
    templateName: string,
    languageCode: string,
    bodyParams: string[],
  ): Promise<void> {
    this.assertConfigured();

    const payload = {
      messaging_product: "whatsapp",
      to: this.cleanPhoneNumber(toPhone),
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

    await this.postMessage(payload);
  }

  // Customer login OTP - template is Authentication category with a
  // "Copy code" button. Sent TWICE in the API call: once as the body
  // parameter (so it shows in the message text), and once as a
  // separate "button" component (so the button itself knows what
  // code to copy/fill).
  async sendOtp(toPhone: string, otpCode: string): Promise<void> {
    this.assertConfigured();

    const payload = {
      messaging_product: "whatsapp",
      to: this.cleanPhoneNumber(toPhone),
      type: "template",
      template: {
        name: "customer_login_otp",
        language: { code: "en" },
        components: [
          {
            type: "body",
            parameters: [{ type: "text", text: otpCode }],
          },
          {
            type: "button",
            sub_type: "url",
            index: "0",
            parameters: [{ type: "text", text: otpCode }],
          },
        ] as TemplateComponent[],
      },
    };

    await this.postMessage(payload);
  }

  // Cash Drawer report - {{1}} branch, {{2}} date, {{3}} main-opening,
  // {{4}} main-closing, {{5}} petty-opening, {{6}} petty-closing,
  // {{7}} status. No buttons - genuinely fine with the generic helper.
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

  // FIXED - EOD report template genuinely expanded from 6 to 7 body
  // params: {{1}} branch, {{2}} date, {{3}} total sale, {{4}} cash,
  // {{5}} upi, {{6}} card, {{7}} app. "App" revenue was always
  // computed upstream (eodEmail.service.ts's buildEmailVars) but
  // never actually included in the WhatsApp send before - the
  // approved template now has a dedicated row for it, so this method
  // genuinely needs the 7th parameter to match.
  async sendEodReport(
    toPhone: string,
    data: {
      branchLabel: string;
      dateLabel: string;
      totalSale: string;
      cashAmount: string;
      upiAmount: string;
      cardAmount: string;
      appAmount: string;
    },
  ): Promise<void> {
    await this.sendTemplateMessage(toPhone, "eod_daily_sale_report", "en", [
      data.branchLabel,
      data.dateLabel,
      data.totalSale,
      data.cashAmount,
      data.upiAmount,
      data.cardAmount,
      data.appAmount,
    ]);
  }

  // NEW (Phase 2 - Automation) - the customer-facing booking reminder.
  // Template is "booking_reminder" (Utility category), 4 body
  // placeholders: {{1}} customer name, {{2}} branch, {{3}} date,
  // {{4}} time - matches the template text submitted for Meta
  // approval. No buttons needed, so the generic helper is enough,
  // same as Cash Drawer/EOD above.
  async sendBookingReminder(
    toPhone: string,
    data: {
      customerName: string;
      branchLabel: string;
      dateLabel: string;
      timeLabel: string;
    },
  ): Promise<void> {
    await this.sendTemplateMessage(toPhone, "booking_reminder", "en", [
      data.customerName,
      data.branchLabel,
      data.dateLabel,
      data.timeLabel,
    ]);
  }

  // NEW (Phase 2 - Automation) - category-aware variant of the above,
  // used only when booking.category === "birthday_party". Template is
  // "birthday_party_booking_reminder" (Utility category), same 4 body
  // placeholders in the same order: {{1}} name, {{2}} branch, {{3}}
  // date, {{4}} time. The wording deliberately addresses the BOOKER
  // ("the birthday party you booked"), not a presumed birthday person -
  // the Booking model has no separate celebrant-name field, so the
  // registered contact and the actual birthday person can be two
  // different people (e.g. a parent booking for their child).
  async sendBirthdayPartyBookingReminder(
    toPhone: string,
    data: {
      customerName: string;
      branchLabel: string;
      dateLabel: string;
      timeLabel: string;
    },
  ): Promise<void> {
    await this.sendTemplateMessage(
      toPhone,
      "birthday_party_booking_reminder",
      "en",
      [data.customerName, data.branchLabel, data.dateLabel, data.timeLabel],
    );
  }
}

export default new WhatsAppService();
