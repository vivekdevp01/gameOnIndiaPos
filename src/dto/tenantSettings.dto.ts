// // // import { z } from "zod";

// // // export const updateReissueFeeSchema = z.object({
// // //   cardReissueFee: z.number().min(0, { message: "Fee cannot be negative" }),
// // // });
// // // export type UpdateReissueFeeDTO = z.infer<typeof updateReissueFeeSchema>;

// // // export const updateTenantProfileSchema = z.object({
// // //   name: z.string().min(2).optional(),
// // //   gstin: z.string().max(20).nullable().optional(),
// // //   gstRate: z.number().min(0).max(100).optional(),
// // //   logoUrl: z.string().url().nullable().optional(),
// // //   supportPhone: z.string().max(20).nullable().optional(),
// // //   supportEmail: z.string().email().nullable().optional(),
// // //   // NEW - Branding
// // //   tagline: z.string().max(200).nullable().optional(),
// // //   primaryColor: z.string().max(20).nullable().optional(),
// // // });
// // // export type UpdateTenantProfileDTO = z.infer<typeof updateTenantProfileSchema>;

// // import { z } from "zod";

// // export const updateReissueFeeSchema = z.object({
// //   cardReissueFee: z.number().min(0, { message: "Fee cannot be negative" }),
// // });
// // export type UpdateReissueFeeDTO = z.infer<typeof updateReissueFeeSchema>;

// // export const updateTenantProfileSchema = z.object({
// //   name: z.string().min(2).optional(),
// //   gstin: z.string().max(20).nullable().optional(),
// //   gstRate: z.number().min(0).max(100).optional(),
// //   logoUrl: z.string().url().nullable().optional(),
// //   supportPhone: z.string().max(20).nullable().optional(),
// //   supportEmail: z.string().email().nullable().optional(),
// //   // NEW - Branding
// //   tagline: z.string().max(200).nullable().optional(),
// //   primaryColor: z.string().max(20).nullable().optional(),
// // });
// // export type UpdateTenantProfileDTO = z.infer<typeof updateTenantProfileSchema>;

// // // NEW - lets tenant_super_admin set which payment gateway this
// // // tenant uses for online recharges (payment.service.ts reads
// // // whichever row is isActive). keySecret/webhookSecret are plaintext
// // // HERE ONLY (the request body, over HTTPS) - setPaymentGatewayConfig
// // // (tenantSettings.service.ts) encrypts both before anything touches
// // // the database. webhookSecret is optional on creation (you can add
// // // it once the webhook URL is registered in Razorpay's dashboard and
// // // a secret is generated there) but required for PAYMENT_MOCK_MODE to
// // // be turned off safely - verifyRazorpayWebhookSignature has nothing
// // // to check against otherwise.
// // export const setPaymentGatewayConfigSchema = z.object({
// //   gateway: z.enum(["razorpay"]),
// //   environment: z.enum(["sandbox", "production"]),
// //   keyId: z.string().min(1, { message: "keyId is required" }),
// //   keySecret: z.string().min(1, { message: "keySecret is required" }),
// //   webhookSecret: z.string().min(1).optional(),
// // });
// // export type SetPaymentGatewayConfigDTO = z.infer<
// //   typeof setPaymentGatewayConfigSchema
// // >;

// // import { z } from "zod";

// // export const updateReissueFeeSchema = z.object({
// //   cardReissueFee: z.number().min(0, { message: "Fee cannot be negative" }),
// // });
// // export type UpdateReissueFeeDTO = z.infer<typeof updateReissueFeeSchema>;

// // export const updateTenantProfileSchema = z.object({
// //   name: z.string().min(2).optional(),
// //   gstin: z.string().max(20).nullable().optional(),
// //   gstRate: z.number().min(0).max(100).optional(),
// //   logoUrl: z.string().url().nullable().optional(),
// //   supportPhone: z.string().max(20).nullable().optional(),
// //   supportEmail: z.string().email().nullable().optional(),
// //   // NEW - Branding
// //   tagline: z.string().max(200).nullable().optional(),
// //   primaryColor: z.string().max(20).nullable().optional(),
// // });
// // export type UpdateTenantProfileDTO = z.infer<typeof updateTenantProfileSchema>;

// import { z } from "zod";

// export const updateReissueFeeSchema = z
//   .object({
//     cardReissueFee: z
//       .number()
//       .min(0, { message: "Fee cannot be negative" })
//       .optional(),
//     // Phase 2 - fee per party card that is not handed back
//     partyLostCardFee: z
//       .number()
//       .min(0, { message: "Fee cannot be negative" })
//       .optional(),
//   })
//   .refine((d) => d.cardReissueFee != null || d.partyLostCardFee != null, {
//     message: "Nothing to change",
//     path: ["cardReissueFee"],
//   });
// export type UpdateReissueFeeDTO = z.infer<typeof updateReissueFeeSchema>;

// export const updateTenantProfileSchema = z.object({
//   name: z.string().min(2).optional(),
//   gstin: z.string().max(20).nullable().optional(),
//   gstRate: z.number().min(0).max(100).optional(),
//   logoUrl: z.string().url().nullable().optional(),
//   supportPhone: z.string().max(20).nullable().optional(),
//   supportEmail: z.string().email().nullable().optional(),
//   // NEW - Branding
//   tagline: z.string().max(200).nullable().optional(),
//   primaryColor: z.string().max(20).nullable().optional(),
// });
// export type UpdateTenantProfileDTO = z.infer<typeof updateTenantProfileSchema>;

// // NEW - lets tenant_super_admin set which payment gateway this
// // tenant uses for online recharges (payment.service.ts reads
// // whichever row is isActive). keySecret/webhookSecret are plaintext
// // HERE ONLY (the request body, over HTTPS) - setPaymentGatewayConfig
// // (tenantSettings.service.ts) encrypts both before anything touches
// // the database. webhookSecret is optional on creation (you can add
// // it once the webhook URL is registered in Razorpay's dashboard and
// // a secret is generated there) but required for PAYMENT_MOCK_MODE to
// // be turned off safely - verifyRazorpayWebhookSignature has nothing
// // to check against otherwise.
// export const setPaymentGatewayConfigSchema = z.object({
//   gateway: z.enum(["razorpay"]),
//   environment: z.enum(["sandbox", "production"]),
//   keyId: z.string().min(1, { message: "keyId is required" }),
//   keySecret: z.string().min(1, { message: "keySecret is required" }),
//   webhookSecret: z.string().min(1).optional(),
// });
// export type SetPaymentGatewayConfigDTO = z.infer<
//   typeof setPaymentGatewayConfigSchema
// >;

// // import { z } from "zod";

// // export const updateReissueFeeSchema = z.object({
// //   cardReissueFee: z.number().min(0, { message: "Fee cannot be negative" }),
// // });
// // export type UpdateReissueFeeDTO = z.infer<typeof updateReissueFeeSchema>;

// // export const updateTenantProfileSchema = z.object({
// //   name: z.string().min(2).optional(),
// //   gstin: z.string().max(20).nullable().optional(),
// //   gstRate: z.number().min(0).max(100).optional(),
// //   logoUrl: z.string().url().nullable().optional(),
// //   supportPhone: z.string().max(20).nullable().optional(),
// //   supportEmail: z.string().email().nullable().optional(),
// //   // NEW - Branding
// //   tagline: z.string().max(200).nullable().optional(),
// //   primaryColor: z.string().max(20).nullable().optional(),
// // });
// // export type UpdateTenantProfileDTO = z.infer<typeof updateTenantProfileSchema>;

// import { z } from "zod";

// export const updateReissueFeeSchema = z.object({
//   cardReissueFee: z.number().min(0, { message: "Fee cannot be negative" }),
// });
// export type UpdateReissueFeeDTO = z.infer<typeof updateReissueFeeSchema>;

// export const updateTenantProfileSchema = z.object({
//   name: z.string().min(2).optional(),
//   gstin: z.string().max(20).nullable().optional(),
//   gstRate: z.number().min(0).max(100).optional(),
//   logoUrl: z.string().url().nullable().optional(),
//   supportPhone: z.string().max(20).nullable().optional(),
//   supportEmail: z.string().email().nullable().optional(),
//   // NEW - Branding
//   tagline: z.string().max(200).nullable().optional(),
//   primaryColor: z.string().max(20).nullable().optional(),
// });
// export type UpdateTenantProfileDTO = z.infer<typeof updateTenantProfileSchema>;

// // NEW - lets tenant_super_admin set which payment gateway this
// // tenant uses for online recharges (payment.service.ts reads
// // whichever row is isActive). keySecret/webhookSecret are plaintext
// // HERE ONLY (the request body, over HTTPS) - setPaymentGatewayConfig
// // (tenantSettings.service.ts) encrypts both before anything touches
// // the database. webhookSecret is optional on creation (you can add
// // it once the webhook URL is registered in Razorpay's dashboard and
// // a secret is generated there) but required for PAYMENT_MOCK_MODE to
// // be turned off safely - verifyRazorpayWebhookSignature has nothing
// // to check against otherwise.
// export const setPaymentGatewayConfigSchema = z.object({
//   gateway: z.enum(["razorpay"]),
//   environment: z.enum(["sandbox", "production"]),
//   keyId: z.string().min(1, { message: "keyId is required" }),
//   keySecret: z.string().min(1, { message: "keySecret is required" }),
//   webhookSecret: z.string().min(1).optional(),
// });
// export type SetPaymentGatewayConfigDTO = z.infer<
//   typeof setPaymentGatewayConfigSchema
// >;

// import { z } from "zod";

// export const updateReissueFeeSchema = z.object({
//   cardReissueFee: z.number().min(0, { message: "Fee cannot be negative" }),
// });
// export type UpdateReissueFeeDTO = z.infer<typeof updateReissueFeeSchema>;

// export const updateTenantProfileSchema = z.object({
//   name: z.string().min(2).optional(),
//   gstin: z.string().max(20).nullable().optional(),
//   gstRate: z.number().min(0).max(100).optional(),
//   logoUrl: z.string().url().nullable().optional(),
//   supportPhone: z.string().max(20).nullable().optional(),
//   supportEmail: z.string().email().nullable().optional(),
//   // NEW - Branding
//   tagline: z.string().max(200).nullable().optional(),
//   primaryColor: z.string().max(20).nullable().optional(),
// });
// export type UpdateTenantProfileDTO = z.infer<typeof updateTenantProfileSchema>;

import { z } from "zod";

export const updateReissueFeeSchema = z
  .object({
    cardReissueFee: z
      .number()
      .min(0, { message: "Fee cannot be negative" })
      .optional(),
    // Phase 2 - fee per party card that is not handed back
    partyLostCardFee: z
      .number()
      .min(0, { message: "Fee cannot be negative" })
      .optional(),
  })
  .refine((d) => d.cardReissueFee != null || d.partyLostCardFee != null, {
    message: "Nothing to change",
    path: ["cardReissueFee"],
  });
export type UpdateReissueFeeDTO = z.infer<typeof updateReissueFeeSchema>;

export const updateTenantProfileSchema = z.object({
  name: z.string().min(2).optional(),
  gstin: z.string().max(20).nullable().optional(),
  gstRate: z.number().min(0).max(100).optional(),
  // NEW - show the CGST / SGST split in the Payment Report
  gstInPaymentReport: z.boolean().optional(),
  // NEW - which lines get the split (recharges, online, party, card fees, direct sales)
  gstReportLines: z
    .array(z.enum(["recharges", "online", "party", "cardFees", "directSales"]))
    .max(5)
    .optional(),
  logoUrl: z.string().url().nullable().optional(),
  supportPhone: z.string().max(20).nullable().optional(),
  supportEmail: z.string().email().nullable().optional(),
  // NEW - Branding
  tagline: z.string().max(200).nullable().optional(),
  primaryColor: z.string().max(20).nullable().optional(),
});
export type UpdateTenantProfileDTO = z.infer<typeof updateTenantProfileSchema>;

// NEW - lets tenant_super_admin set which payment gateway this
// tenant uses for online recharges (payment.service.ts reads
// whichever row is isActive). keySecret/webhookSecret are plaintext
// HERE ONLY (the request body, over HTTPS) - setPaymentGatewayConfig
// (tenantSettings.service.ts) encrypts both before anything touches
// the database. webhookSecret is optional on creation (you can add
// it once the webhook URL is registered in Razorpay's dashboard and
// a secret is generated there) but required for PAYMENT_MOCK_MODE to
// be turned off safely - verifyRazorpayWebhookSignature has nothing
// to check against otherwise.
export const setPaymentGatewayConfigSchema = z.object({
  gateway: z.enum(["razorpay"]),
  environment: z.enum(["sandbox", "production"]),
  keyId: z.string().min(1, { message: "keyId is required" }),
  keySecret: z.string().min(1, { message: "keySecret is required" }),
  webhookSecret: z.string().min(1).optional(),
});
export type SetPaymentGatewayConfigDTO = z.infer<
  typeof setPaymentGatewayConfigSchema
>;
