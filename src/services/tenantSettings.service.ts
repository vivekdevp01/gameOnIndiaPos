// // // // // // import Tenant from "../db/models/tenant";
// // // // // // import { BadRequestError, NotFoundError } from "../utils/errors/app.error";
// // // // // // import {
// // // // // //   UpdateReissueFeeDTO,
// // // // // //   UpdateTenantProfileDTO,
// // // // // // } from "../dto/tenantSettings.dto";

// // // // // // class TenantSettingsService {
// // // // // //   async getReissueFee(tenantId: string) {
// // // // // //     const tenant = await Tenant.findByPk(tenantId);
// // // // // //     if (!tenant) throw new NotFoundError("Tenant not found");
// // // // // //     return { cardReissueFee: tenant.cardReissueFee };
// // // // // //   }

// // // // // //   async updateReissueFee(tenantId: string, data: UpdateReissueFeeDTO) {
// // // // // //     const tenant = await Tenant.findByPk(tenantId);
// // // // // //     if (!tenant) throw new NotFoundError("Tenant not found");
// // // // // //     await tenant.update({ cardReissueFee: data.cardReissueFee.toFixed(2) });
// // // // // //     return { cardReissueFee: tenant.cardReissueFee };
// // // // // //   }

// // // // // //   async getProfile(tenantId: string) {
// // // // // //     const tenant = await Tenant.findByPk(tenantId);
// // // // // //     if (!tenant) throw new NotFoundError("Tenant not found");
// // // // // //     return this.toProfileSummary(tenant);
// // // // // //   }

// // // // // //   // NEW - powers the "your subscription expires in N days" banner on
// // // // // //   // the tenant's own dashboard. Internal (platform owner's own)
// // // // // //   // tenants always get isExpiringSoon: false - they're never billed,
// // // // // //   // so there's nothing to warn them about.
// // // // // //   async getSubscriptionStatus(tenantId: string) {
// // // // // //     const tenant = await Tenant.findByPk(tenantId);
// // // // // //     if (!tenant) throw new NotFoundError("Tenant not found");

// // // // // //     if (tenant.isInternal || !tenant.subscriptionExpiresAt) {
// // // // // //       return {
// // // // // //         subscriptionExpiresAt: null,
// // // // // //         daysRemaining: null,
// // // // // //         isExpiringSoon: false,
// // // // // //         isExpired: false,
// // // // // //       };
// // // // // //     }

// // // // // //     const now = new Date();
// // // // // //     const daysRemaining = Math.ceil(
// // // // // //       (tenant.subscriptionExpiresAt.getTime() - now.getTime()) /
// // // // // //         (24 * 60 * 60 * 1000),
// // // // // //     );

// // // // // //     return {
// // // // // //       subscriptionExpiresAt: tenant.subscriptionExpiresAt,
// // // // // //       daysRemaining,
// // // // // //       isExpiringSoon: daysRemaining <= 7 && daysRemaining >= 0,
// // // // // //       isExpired: daysRemaining < 0,
// // // // // //     };
// // // // // //   }

// // // // // //   async updateProfile(tenantId: string, data: UpdateTenantProfileDTO) {
// // // // // //     const tenant = await Tenant.findByPk(tenantId);
// // // // // //     if (!tenant) throw new NotFoundError("Tenant not found");

// // // // // //     const updates: any = {};
// // // // // //     if (data.name !== undefined) updates.name = data.name;
// // // // // //     if (data.gstin !== undefined) updates.gstin = data.gstin;
// // // // // //     if (data.gstRate !== undefined) updates.gstRate = data.gstRate.toFixed(2);
// // // // // //     if (data.logoUrl !== undefined) updates.logoUrl = data.logoUrl;
// // // // // //     if (data.supportPhone !== undefined)
// // // // // //       updates.supportPhone = data.supportPhone;
// // // // // //     if (data.supportEmail !== undefined)
// // // // // //       updates.supportEmail = data.supportEmail;
// // // // // //     if (data.tagline !== undefined) updates.tagline = data.tagline;
// // // // // //     if (data.primaryColor !== undefined)
// // // // // //       updates.primaryColor = data.primaryColor;

// // // // // //     await tenant.update(updates);
// // // // // //     return this.toProfileSummary(tenant);
// // // // // //   }
// // // // // //   // NEW - login_logs retention, tenant's own choice. Clamped 30-365
// // // // // //   // days server-side (not just at the DTO/validation layer) so a
// // // // // //   // direct API call can't bypass sane bounds either - too short
// // // // // //   // genuinely defeats the audit trail's purpose, too long lets the
// // // // // //   // table grow without limit.
// // // // // //   async getLoginLogRetention(tenantId: string) {
// // // // // //     const tenant = await Tenant.findByPk(tenantId);
// // // // // //     if (!tenant) throw new NotFoundError("Tenant not found");
// // // // // //     return { loginLogRetentionDays: tenant.loginLogRetentionDays };
// // // // // //   }

// // // // // //   async updateLoginLogRetention(tenantId: string, days: number) {
// // // // // //     if (!Number.isInteger(days) || days < 30 || days > 365) {
// // // // // //       throw new BadRequestError(
// // // // // //         "Retention must be an integer between 30 and 365 days",
// // // // // //       );
// // // // // //     }
// // // // // //     const tenant = await Tenant.findByPk(tenantId);
// // // // // //     if (!tenant) throw new NotFoundError("Tenant not found");
// // // // // //     await tenant.update({ loginLogRetentionDays: days });
// // // // // //     return { loginLogRetentionDays: tenant.loginLogRetentionDays };
// // // // // //   }
// // // // // //   private toProfileSummary(tenant: Tenant) {
// // // // // //     return {
// // // // // //       id: tenant.id,
// // // // // //       name: tenant.name,
// // // // // //       plan: tenant.plan,
// // // // // //       status: tenant.status,
// // // // // //       gstin: tenant.gstin,
// // // // // //       gstRate: tenant.gstRate,
// // // // // //       logoUrl: tenant.logoUrl,
// // // // // //       supportPhone: tenant.supportPhone,
// // // // // //       supportEmail: tenant.supportEmail,
// // // // // //       tagline: tenant.tagline,
// // // // // //       primaryColor: tenant.primaryColor,
// // // // // //     };
// // // // // //   }
// // // // // // }
// // // // // // export default new TenantSettingsService();

// // // // // import Tenant from "../db/models/tenant";
// // // // // import PaymentGatewayConfig from "../db/models/paymentGatewayConfig";
// // // // // import { encryptSecret } from "../utils/crypto.util";
// // // // // import { BadRequestError, NotFoundError } from "../utils/errors/app.error";
// // // // // import {
// // // // //   UpdateReissueFeeDTO,
// // // // //   UpdateTenantProfileDTO,
// // // // //   SetPaymentGatewayConfigDTO,
// // // // // } from "../dto/tenantSettings.dto";

// // // // // class TenantSettingsService {
// // // // //   async getReissueFee(tenantId: string) {
// // // // //     const tenant = await Tenant.findByPk(tenantId);
// // // // //     if (!tenant) throw new NotFoundError("Tenant not found");
// // // // //     return { cardReissueFee: tenant.cardReissueFee };
// // // // //   }

// // // // //   async updateReissueFee(tenantId: string, data: UpdateReissueFeeDTO) {
// // // // //     const tenant = await Tenant.findByPk(tenantId);
// // // // //     if (!tenant) throw new NotFoundError("Tenant not found");
// // // // //     await tenant.update({ cardReissueFee: data.cardReissueFee.toFixed(2) });
// // // // //     return { cardReissueFee: tenant.cardReissueFee };
// // // // //   }

// // // // //   async getProfile(tenantId: string) {
// // // // //     const tenant = await Tenant.findByPk(tenantId);
// // // // //     if (!tenant) throw new NotFoundError("Tenant not found");
// // // // //     return this.toProfileSummary(tenant);
// // // // //   }

// // // // //   // NEW - powers the "your subscription expires in N days" banner on
// // // // //   // the tenant's own dashboard. Internal (platform owner's own)
// // // // //   // tenants always get isExpiringSoon: false - they're never billed,
// // // // //   // so there's nothing to warn them about.
// // // // //   async getSubscriptionStatus(tenantId: string) {
// // // // //     const tenant = await Tenant.findByPk(tenantId);
// // // // //     if (!tenant) throw new NotFoundError("Tenant not found");

// // // // //     if (tenant.isInternal || !tenant.subscriptionExpiresAt) {
// // // // //       return {
// // // // //         subscriptionExpiresAt: null,
// // // // //         daysRemaining: null,
// // // // //         isExpiringSoon: false,
// // // // //         isExpired: false,
// // // // //       };
// // // // //     }

// // // // //     const now = new Date();
// // // // //     const daysRemaining = Math.ceil(
// // // // //       (tenant.subscriptionExpiresAt.getTime() - now.getTime()) /
// // // // //         (24 * 60 * 60 * 1000),
// // // // //     );

// // // // //     return {
// // // // //       subscriptionExpiresAt: tenant.subscriptionExpiresAt,
// // // // //       daysRemaining,
// // // // //       isExpiringSoon: daysRemaining <= 7 && daysRemaining >= 0,
// // // // //       isExpired: daysRemaining < 0,
// // // // //     };
// // // // //   }

// // // // //   async updateProfile(tenantId: string, data: UpdateTenantProfileDTO) {
// // // // //     const tenant = await Tenant.findByPk(tenantId);
// // // // //     if (!tenant) throw new NotFoundError("Tenant not found");

// // // // //     const updates: any = {};
// // // // //     if (data.name !== undefined) updates.name = data.name;
// // // // //     if (data.gstin !== undefined) updates.gstin = data.gstin;
// // // // //     if (data.gstRate !== undefined) updates.gstRate = data.gstRate.toFixed(2);
// // // // //     if (data.logoUrl !== undefined) updates.logoUrl = data.logoUrl;
// // // // //     if (data.supportPhone !== undefined)
// // // // //       updates.supportPhone = data.supportPhone;
// // // // //     if (data.supportEmail !== undefined)
// // // // //       updates.supportEmail = data.supportEmail;
// // // // //     if (data.tagline !== undefined) updates.tagline = data.tagline;
// // // // //     if (data.primaryColor !== undefined)
// // // // //       updates.primaryColor = data.primaryColor;

// // // // //     await tenant.update(updates);
// // // // //     return this.toProfileSummary(tenant);
// // // // //   }
// // // // //   // NEW - login_logs retention, tenant's own choice. Clamped 30-365
// // // // //   // days server-side (not just at the DTO/validation layer) so a
// // // // //   // direct API call can't bypass sane bounds either - too short
// // // // //   // genuinely defeats the audit trail's purpose, too long lets the
// // // // //   // table grow without limit.
// // // // //   async getLoginLogRetention(tenantId: string) {
// // // // //     const tenant = await Tenant.findByPk(tenantId);
// // // // //     if (!tenant) throw new NotFoundError("Tenant not found");
// // // // //     return { loginLogRetentionDays: tenant.loginLogRetentionDays };
// // // // //   }

// // // // //   async updateLoginLogRetention(tenantId: string, days: number) {
// // // // //     if (!Number.isInteger(days) || days < 30 || days > 365) {
// // // // //       throw new BadRequestError(
// // // // //         "Retention must be an integer between 30 and 365 days",
// // // // //       );
// // // // //     }
// // // // //     const tenant = await Tenant.findByPk(tenantId);
// // // // //     if (!tenant) throw new NotFoundError("Tenant not found");
// // // // //     await tenant.update({ loginLogRetentionDays: days });
// // // // //     return { loginLogRetentionDays: tenant.loginLogRetentionDays };
// // // // //   }
// // // // //   // Returns which gateway/environment is active, and the key_id
// // // // //   // (clientId) for visual confirmation ("yes, this is the right
// // // // //   // account") - NEVER the secret itself, not even masked. If you
// // // // //   // genuinely need to check the secret is right, regenerate it and
// // // // //   // set it again; this endpoint is write-only for anything sensitive
// // // // //   // on purpose.
// // // // //   async getPaymentGatewayConfig(tenantId: string) {
// // // // //     const config = await PaymentGatewayConfig.findOne({
// // // // //       where: { tenantId, isActive: true },
// // // // //     });
// // // // //     if (!config) return null;
// // // // //     return {
// // // // //       gateway: config.gateway,
// // // // //       environment: config.environment,
// // // // //       clientId: config.clientId,
// // // // //       hasWebhookSecret: !!config.webhookSecretEncrypted,
// // // // //     };
// // // // //   }

// // // // //   // Sets (or replaces) this tenant's active gateway config. Secrets
// // // // //   // are encrypted here, at the very first point they're received -
// // // // //   // they are NEVER written to the database in plaintext, and never
// // // // //   // logged (don't add a console.log of `data` anywhere near this
// // // // //   // function). Any OTHER row for this tenant+environment is
// // // // //   // deactivated in the same breath, so createRechargeOrder's
// // // // //   // `isActive: true` lookup (payment.service.ts) can never find two
// // // // //   // active rows and accidentally pick the wrong one.
// // // // //   async setPaymentGatewayConfig(
// // // // //     tenantId: string,
// // // // //     data: SetPaymentGatewayConfigDTO,
// // // // //   ) {
// // // // //     await PaymentGatewayConfig.update(
// // // // //       { isActive: false },
// // // // //       { where: { tenantId, environment: data.environment, isActive: true } },
// // // // //     );

// // // // //     const config = await PaymentGatewayConfig.create({
// // // // //       tenantId,
// // // // //       gateway: data.gateway,
// // // // //       environment: data.environment,
// // // // //       clientId: data.keyId,
// // // // //       clientSecretEncrypted: encryptSecret(data.keySecret),
// // // // //       webhookSecretEncrypted: data.webhookSecret
// // // // //         ? encryptSecret(data.webhookSecret)
// // // // //         : null,
// // // // //       isActive: true,
// // // // //     } as any);

// // // // //     return {
// // // // //       gateway: config.gateway,
// // // // //       environment: config.environment,
// // // // //       clientId: config.clientId,
// // // // //       hasWebhookSecret: !!config.webhookSecretEncrypted,
// // // // //     };
// // // // //   }

// // // // //   private toProfileSummary(tenant: Tenant) {
// // // // //     return {
// // // // //       id: tenant.id,
// // // // //       name: tenant.name,
// // // // //       plan: tenant.plan,
// // // // //       status: tenant.status,
// // // // //       gstin: tenant.gstin,
// // // // //       gstRate: tenant.gstRate,
// // // // //       logoUrl: tenant.logoUrl,
// // // // //       supportPhone: tenant.supportPhone,
// // // // //       supportEmail: tenant.supportEmail,
// // // // //       tagline: tenant.tagline,
// // // // //       primaryColor: tenant.primaryColor,
// // // // //     };
// // // // //   }
// // // // // }
// // // // // export default new TenantSettingsService();

// // // // import Tenant from "../db/models/tenant";
// // // // import PaymentGatewayConfig from "../db/models/paymentGatewayConfig";
// // // // import { encryptSecret } from "../utils/crypto.util";
// // // // import { BadRequestError, NotFoundError } from "../utils/errors/app.error";
// // // // import {
// // // //   UpdateReissueFeeDTO,
// // // //   UpdateTenantProfileDTO,
// // // //   SetPaymentGatewayConfigDTO,
// // // // } from "../dto/tenantSettings.dto";

// // // // class TenantSettingsService {
// // // //   async getReissueFee(tenantId: string) {
// // // //     const tenant = await Tenant.findByPk(tenantId);
// // // //     if (!tenant) throw new NotFoundError("Tenant not found");
// // // //     return { cardReissueFee: tenant.cardReissueFee };
// // // //   }

// // // //   async updateReissueFee(tenantId: string, data: UpdateReissueFeeDTO) {
// // // //     const tenant = await Tenant.findByPk(tenantId);
// // // //     if (!tenant) throw new NotFoundError("Tenant not found");
// // // //     await tenant.update({ cardReissueFee: data.cardReissueFee.toFixed(2) });
// // // //     return { cardReissueFee: tenant.cardReissueFee };
// // // //   }

// // // //   async getProfile(tenantId: string) {
// // // //     const tenant = await Tenant.findByPk(tenantId);
// // // //     if (!tenant) throw new NotFoundError("Tenant not found");
// // // //     return this.toProfileSummary(tenant);
// // // //   }

// // // //   // NEW - powers the "your subscription expires in N days" banner on
// // // //   // the tenant's own dashboard. Internal (platform owner's own)
// // // //   // tenants always get isExpiringSoon: false - they're never billed,
// // // //   // so there's nothing to warn them about.
// // // //   async getSubscriptionStatus(tenantId: string) {
// // // //     const tenant = await Tenant.findByPk(tenantId);
// // // //     if (!tenant) throw new NotFoundError("Tenant not found");

// // // //     if (tenant.isInternal || !tenant.subscriptionExpiresAt) {
// // // //       return {
// // // //         subscriptionExpiresAt: null,
// // // //         daysRemaining: null,
// // // //         isExpiringSoon: false,
// // // //         isExpired: false,
// // // //       };
// // // //     }

// // // //     const now = new Date();
// // // //     const daysRemaining = Math.ceil(
// // // //       (tenant.subscriptionExpiresAt.getTime() - now.getTime()) /
// // // //         (24 * 60 * 60 * 1000),
// // // //     );

// // // //     return {
// // // //       subscriptionExpiresAt: tenant.subscriptionExpiresAt,
// // // //       daysRemaining,
// // // //       isExpiringSoon: daysRemaining <= 7 && daysRemaining >= 0,
// // // //       isExpired: daysRemaining < 0,
// // // //     };
// // // //   }

// // // //   async updateProfile(tenantId: string, data: UpdateTenantProfileDTO) {
// // // //     const tenant = await Tenant.findByPk(tenantId);
// // // //     if (!tenant) throw new NotFoundError("Tenant not found");

// // // //     const updates: any = {};
// // // //     if (data.name !== undefined) updates.name = data.name;
// // // //     if (data.gstin !== undefined) updates.gstin = data.gstin;
// // // //     if (data.gstRate !== undefined) updates.gstRate = data.gstRate.toFixed(2);
// // // //     if (data.logoUrl !== undefined) updates.logoUrl = data.logoUrl;
// // // //     if (data.supportPhone !== undefined)
// // // //       updates.supportPhone = data.supportPhone;
// // // //     if (data.supportEmail !== undefined)
// // // //       updates.supportEmail = data.supportEmail;
// // // //     if (data.tagline !== undefined) updates.tagline = data.tagline;
// // // //     if (data.primaryColor !== undefined)
// // // //       updates.primaryColor = data.primaryColor;

// // // //     await tenant.update(updates);
// // // //     return this.toProfileSummary(tenant);
// // // //   }
// // // //   // NEW - login_logs retention, tenant's own choice. Clamped 30-365
// // // //   // days server-side (not just at the DTO/validation layer) so a
// // // //   // direct API call can't bypass sane bounds either - too short
// // // //   // genuinely defeats the audit trail's purpose, too long lets the
// // // //   // table grow without limit.
// // // //   async getLoginLogRetention(tenantId: string) {
// // // //     const tenant = await Tenant.findByPk(tenantId);
// // // //     if (!tenant) throw new NotFoundError("Tenant not found");
// // // //     return { loginLogRetentionDays: tenant.loginLogRetentionDays };
// // // //   }

// // // //   async updateLoginLogRetention(tenantId: string, days: number) {
// // // //     if (!Number.isInteger(days) || days < 30 || days > 365) {
// // // //       throw new BadRequestError(
// // // //         "Retention must be an integer between 30 and 365 days",
// // // //       );
// // // //     }
// // // //     const tenant = await Tenant.findByPk(tenantId);
// // // //     if (!tenant) throw new NotFoundError("Tenant not found");
// // // //     await tenant.update({ loginLogRetentionDays: days });
// // // //     return { loginLogRetentionDays: tenant.loginLogRetentionDays };
// // // //   }
// // // //   // Returns which gateway/environment is active, and the key_id
// // // //   // (clientId) for visual confirmation ("yes, this is the right
// // // //   // account") - NEVER the secret itself, not even masked. If you
// // // //   // genuinely need to check the secret is right, regenerate it and
// // // //   // set it again; this endpoint is write-only for anything sensitive
// // // //   // on purpose.
// // // //   async getPaymentGatewayConfig(tenantId: string) {
// // // //     // order: createdAt DESC - same defensive reasoning as the
// // // //     // identical lookup in payment.service.ts's createRechargeOrder:
// // // //     // if more than one row is ever active at once (the exact bug
// // // //     // setPaymentGatewayConfig's fix above prevents going forward),
// // // //     // this shows whichever was saved MOST RECENTLY, matching what
// // // //     // someone looking at the Settings page would actually expect to
// // // //     // see as "currently active."
// // // //     const config = await PaymentGatewayConfig.findOne({
// // // //       where: { tenantId, isActive: true },
// // // //       order: [["createdAt", "DESC"]],
// // // //     });
// // // //     if (!config) return null;
// // // //     return {
// // // //       gateway: config.gateway,
// // // //       environment: config.environment,
// // // //       clientId: config.clientId,
// // // //       hasWebhookSecret: !!config.webhookSecretEncrypted,
// // // //     };
// // // //   }

// // // //   // Sets (or replaces) this tenant's active gateway config. Secrets
// // // //   // are encrypted here, at the very first point they're received -
// // // //   // they are NEVER written to the database in plaintext, and never
// // // //   // logged (don't add a console.log of `data` anywhere near this
// // // //   // function). Any OTHER row for this tenant+environment is
// // // //   // deactivated in the same breath, so createRechargeOrder's
// // // //   // `isActive: true` lookup (payment.service.ts) can never find two
// // // //   // active rows and accidentally pick the wrong one.
// // // //   async setPaymentGatewayConfig(
// // // //     tenantId: string,
// // // //     data: SetPaymentGatewayConfigDTO,
// // // //   ) {
// // // //     // FIXED - was scoped to `environment: data.environment`, which
// // // //     // only deactivated OTHER rows in the SAME environment. Switching
// // // //     // from sandbox to production left the old sandbox row still
// // // //     // isActive: true, so the tenant ended up with TWO active rows at
// // // //     // once - getPaymentGatewayConfig's findOne({ isActive: true })
// // // //     // (and, far more seriously, createRechargeOrder's identical
// // // //     // lookup when a REAL recharge happens) would then return
// // // //     // whichever row the database happened to return first, not
// // // //     // necessarily the one just saved. "Exactly one active config per
// // // //     // tenant" is the invariant this whole payment system is built on
// // // //     // (see the comment on that same findOne in payment.service.ts) -
// // // //     // deactivating by tenantId alone, with NO environment filter, is
// // // //     // what actually guarantees it: every other row for this tenant,
// // // //     // sandbox or production, is turned off the moment a new one is
// // // //     // activated.
// // // //     await PaymentGatewayConfig.update(
// // // //       { isActive: false },
// // // //       { where: { tenantId, isActive: true } },
// // // //     );

// // // //     const config = await PaymentGatewayConfig.create({
// // // //       tenantId,
// // // //       gateway: data.gateway,
// // // //       environment: data.environment,
// // // //       clientId: data.keyId,
// // // //       clientSecretEncrypted: encryptSecret(data.keySecret),
// // // //       webhookSecretEncrypted: data.webhookSecret
// // // //         ? encryptSecret(data.webhookSecret)
// // // //         : null,
// // // //       isActive: true,
// // // //     } as any);

// // // //     return {
// // // //       gateway: config.gateway,
// // // //       environment: config.environment,
// // // //       clientId: config.clientId,
// // // //       hasWebhookSecret: !!config.webhookSecretEncrypted,
// // // //     };
// // // //   }

// // // //   private toProfileSummary(tenant: Tenant) {
// // // //     return {
// // // //       id: tenant.id,
// // // //       name: tenant.name,
// // // //       plan: tenant.plan,
// // // //       status: tenant.status,
// // // //       gstin: tenant.gstin,
// // // //       gstRate: tenant.gstRate,
// // // //       logoUrl: tenant.logoUrl,
// // // //       supportPhone: tenant.supportPhone,
// // // //       supportEmail: tenant.supportEmail,
// // // //       tagline: tenant.tagline,
// // // //       primaryColor: tenant.primaryColor,
// // // //     };
// // // //   }
// // // // }
// // // // export default new TenantSettingsService();

// // // import Tenant from "../db/models/tenant";
// // // import PaymentGatewayConfig from "../db/models/paymentGatewayConfig";
// // // import { encryptSecret } from "../utils/crypto.util";
// // // import { BadRequestError, NotFoundError } from "../utils/errors/app.error";
// // // import {
// // //   UpdateReissueFeeDTO,
// // //   UpdateTenantProfileDTO,
// // //   SetPaymentGatewayConfigDTO,
// // // } from "../dto/tenantSettings.dto";

// // // class TenantSettingsService {
// // //   async getReissueFee(tenantId: string) {
// // //     const tenant = await Tenant.findByPk(tenantId);
// // //     if (!tenant) throw new NotFoundError("Tenant not found");
// // //     return { cardReissueFee: tenant.cardReissueFee };
// // //   }

// // //   async updateReissueFee(tenantId: string, data: UpdateReissueFeeDTO) {
// // //     const tenant = await Tenant.findByPk(tenantId);
// // //     if (!tenant) throw new NotFoundError("Tenant not found");
// // //     await tenant.update({ cardReissueFee: data.cardReissueFee.toFixed(2) });
// // //     return { cardReissueFee: tenant.cardReissueFee };
// // //   }

// // //   async getProfile(tenantId: string) {
// // //     const tenant = await Tenant.findByPk(tenantId);
// // //     if (!tenant) throw new NotFoundError("Tenant not found");
// // //     return this.toProfileSummary(tenant);
// // //   }

// // //   // NEW - powers the "your subscription expires in N days" banner on
// // //   // the tenant's own dashboard. Internal (platform owner's own)
// // //   // tenants always get isExpiringSoon: false - they're never billed,
// // //   // so there's nothing to warn them about.
// // //   async getSubscriptionStatus(tenantId: string) {
// // //     const tenant = await Tenant.findByPk(tenantId);
// // //     if (!tenant) throw new NotFoundError("Tenant not found");

// // //     if (tenant.isInternal || !tenant.subscriptionExpiresAt) {
// // //       return {
// // //         subscriptionExpiresAt: null,
// // //         daysRemaining: null,
// // //         isExpiringSoon: false,
// // //         isExpired: false,
// // //       };
// // //     }

// // //     const now = new Date();
// // //     const daysRemaining = Math.ceil(
// // //       (tenant.subscriptionExpiresAt.getTime() - now.getTime()) /
// // //         (24 * 60 * 60 * 1000),
// // //     );

// // //     return {
// // //       subscriptionExpiresAt: tenant.subscriptionExpiresAt,
// // //       daysRemaining,
// // //       isExpiringSoon: daysRemaining <= 7 && daysRemaining >= 0,
// // //       isExpired: daysRemaining < 0,
// // //     };
// // //   }

// // //   async updateProfile(tenantId: string, data: UpdateTenantProfileDTO) {
// // //     const tenant = await Tenant.findByPk(tenantId);
// // //     if (!tenant) throw new NotFoundError("Tenant not found");

// // //     const updates: any = {};
// // //     if (data.name !== undefined) updates.name = data.name;
// // //     if (data.gstin !== undefined) updates.gstin = data.gstin;
// // //     if (data.gstRate !== undefined) updates.gstRate = data.gstRate.toFixed(2);
// // //     if (data.logoUrl !== undefined) updates.logoUrl = data.logoUrl;
// // //     if (data.supportPhone !== undefined)
// // //       updates.supportPhone = data.supportPhone;
// // //     if (data.supportEmail !== undefined)
// // //       updates.supportEmail = data.supportEmail;
// // //     if (data.tagline !== undefined) updates.tagline = data.tagline;
// // //     if (data.primaryColor !== undefined)
// // //       updates.primaryColor = data.primaryColor;

// // //     await tenant.update(updates);
// // //     return this.toProfileSummary(tenant);
// // //   }
// // //   // NEW - login_logs retention, tenant's own choice. Clamped 30-365
// // //   // days server-side (not just at the DTO/validation layer) so a
// // //   // direct API call can't bypass sane bounds either - too short
// // //   // genuinely defeats the audit trail's purpose, too long lets the
// // //   // table grow without limit.
// // //   async getLoginLogRetention(tenantId: string) {
// // //     const tenant = await Tenant.findByPk(tenantId);
// // //     if (!tenant) throw new NotFoundError("Tenant not found");
// // //     return { loginLogRetentionDays: tenant.loginLogRetentionDays };
// // //   }

// // //   async updateLoginLogRetention(tenantId: string, days: number) {
// // //     if (!Number.isInteger(days) || days < 30 || days > 365) {
// // //       throw new BadRequestError(
// // //         "Retention must be an integer between 30 and 365 days",
// // //       );
// // //     }
// // //     const tenant = await Tenant.findByPk(tenantId);
// // //     if (!tenant) throw new NotFoundError("Tenant not found");
// // //     await tenant.update({ loginLogRetentionDays: days });
// // //     return { loginLogRetentionDays: tenant.loginLogRetentionDays };
// // //   }
// // //   // Returns which gateway/environment is active, and the key_id
// // //   // (clientId) for visual confirmation ("yes, this is the right
// // //   // account") - NEVER the secret itself, not even masked. If you
// // //   // genuinely need to check the secret is right, regenerate it and
// // //   // set it again; this endpoint is write-only for anything sensitive
// // //   // on purpose.
// // //   async getPaymentGatewayConfig(tenantId: string) {
// // //     // order: createdAt DESC - same defensive reasoning as the
// // //     // identical lookup in payment.service.ts's createRechargeOrder:
// // //     // if more than one row is ever active at once (the exact bug
// // //     // setPaymentGatewayConfig's fix above prevents going forward),
// // //     // this shows whichever was saved MOST RECENTLY, matching what
// // //     // someone looking at the Settings page would actually expect to
// // //     // see as "currently active."
// // //     const config = await PaymentGatewayConfig.findOne({
// // //       where: { tenantId, isActive: true },
// // //       order: [["createdAt", "DESC"]],
// // //     });
// // //     if (!config) return null;
// // //     return {
// // //       gateway: config.gateway,
// // //       environment: config.environment,
// // //       clientId: config.clientId,
// // //       hasWebhookSecret: !!config.webhookSecretEncrypted,
// // //       // NEW - "when was this last changed", same thing a firmware
// // //       // version card shows. Timestamps only, never the secrets
// // //       // themselves - nothing new is exposed here, just visibility
// // //       // into WHEN the config currently in use was saved.
// // //       activatedAt: config.createdAt,
// // //       updatedAt: config.updatedAt,
// // //     };
// // //   }

// // //   // Sets (or replaces) this tenant's active gateway config. Secrets
// // //   // are encrypted here, at the very first point they're received -
// // //   // they are NEVER written to the database in plaintext, and never
// // //   // logged (don't add a console.log of `data` anywhere near this
// // //   // function). Any OTHER row for this tenant+environment is
// // //   // deactivated in the same breath, so createRechargeOrder's
// // //   // `isActive: true` lookup (payment.service.ts) can never find two
// // //   // active rows and accidentally pick the wrong one.
// // //   async setPaymentGatewayConfig(
// // //     tenantId: string,
// // //     data: SetPaymentGatewayConfigDTO,
// // //   ) {
// // //     // FIXED - was scoped to `environment: data.environment`, which
// // //     // only deactivated OTHER rows in the SAME environment. Switching
// // //     // from sandbox to production left the old sandbox row still
// // //     // isActive: true, so the tenant ended up with TWO active rows at
// // //     // once - getPaymentGatewayConfig's findOne({ isActive: true })
// // //     // (and, far more seriously, createRechargeOrder's identical
// // //     // lookup when a REAL recharge happens) would then return
// // //     // whichever row the database happened to return first, not
// // //     // necessarily the one just saved. "Exactly one active config per
// // //     // tenant" is the invariant this whole payment system is built on
// // //     // (see the comment on that same findOne in payment.service.ts) -
// // //     // deactivating by tenantId alone, with NO environment filter, is
// // //     // what actually guarantees it: every other row for this tenant,
// // //     // sandbox or production, is turned off the moment a new one is
// // //     // activated.
// // //     await PaymentGatewayConfig.update(
// // //       { isActive: false },
// // //       { where: { tenantId, isActive: true } },
// // //     );

// // //     const config = await PaymentGatewayConfig.create({
// // //       tenantId,
// // //       gateway: data.gateway,
// // //       environment: data.environment,
// // //       clientId: data.keyId,
// // //       clientSecretEncrypted: encryptSecret(data.keySecret),
// // //       webhookSecretEncrypted: data.webhookSecret
// // //         ? encryptSecret(data.webhookSecret)
// // //         : null,
// // //       isActive: true,
// // //     } as any);

// // //     return {
// // //       gateway: config.gateway,
// // //       environment: config.environment,
// // //       clientId: config.clientId,
// // //       hasWebhookSecret: !!config.webhookSecretEncrypted,
// // //     };
// // //   }

// // //   private toProfileSummary(tenant: Tenant) {
// // //     return {
// // //       id: tenant.id,
// // //       name: tenant.name,
// // //       plan: tenant.plan,
// // //       status: tenant.status,
// // //       gstin: tenant.gstin,
// // //       gstRate: tenant.gstRate,
// // //       logoUrl: tenant.logoUrl,
// // //       supportPhone: tenant.supportPhone,
// // //       supportEmail: tenant.supportEmail,
// // //       tagline: tenant.tagline,
// // //       primaryColor: tenant.primaryColor,
// // //     };
// // //   }
// // // }
// // // export default new TenantSettingsService();

// // import Tenant from "../db/models/tenant";
// // import PaymentGatewayConfig from "../db/models/paymentGatewayConfig";
// // import { encryptSecret } from "../utils/crypto.util";
// // import { BadRequestError, NotFoundError } from "../utils/errors/app.error";
// // import {
// //   UpdateReissueFeeDTO,
// //   UpdateTenantProfileDTO,
// //   SetPaymentGatewayConfigDTO,
// // } from "../dto/tenantSettings.dto";

// // class TenantSettingsService {
// //   async getReissueFee(tenantId: string) {
// //     const tenant = await Tenant.findByPk(tenantId);
// //     if (!tenant) throw new NotFoundError("Tenant not found");
// //     return { cardReissueFee: tenant.cardReissueFee };
// //   }

// //   async updateReissueFee(tenantId: string, data: UpdateReissueFeeDTO) {
// //     const tenant = await Tenant.findByPk(tenantId);
// //     if (!tenant) throw new NotFoundError("Tenant not found");
// //     await tenant.update({ cardReissueFee: data.cardReissueFee.toFixed(2) });
// //     return { cardReissueFee: tenant.cardReissueFee };
// //   }

// //   async getProfile(tenantId: string) {
// //     const tenant = await Tenant.findByPk(tenantId);
// //     if (!tenant) throw new NotFoundError("Tenant not found");
// //     return this.toProfileSummary(tenant);
// //   }

// //   // NEW - powers the "your subscription expires in N days" banner on
// //   // the tenant's own dashboard. Internal (platform owner's own)
// //   // tenants always get isExpiringSoon: false - they're never billed,
// //   // so there's nothing to warn them about.
// //   async getSubscriptionStatus(tenantId: string) {
// //     const tenant = await Tenant.findByPk(tenantId);
// //     if (!tenant) throw new NotFoundError("Tenant not found");

// //     if (tenant.isInternal || !tenant.subscriptionExpiresAt) {
// //       return {
// //         subscriptionExpiresAt: null,
// //         daysRemaining: null,
// //         isExpiringSoon: false,
// //         isExpired: false,
// //       };
// //     }

// //     const now = new Date();
// //     const daysRemaining = Math.ceil(
// //       (tenant.subscriptionExpiresAt.getTime() - now.getTime()) /
// //         (24 * 60 * 60 * 1000),
// //     );

// //     return {
// //       subscriptionExpiresAt: tenant.subscriptionExpiresAt,
// //       daysRemaining,
// //       isExpiringSoon: daysRemaining <= 7 && daysRemaining >= 0,
// //       isExpired: daysRemaining < 0,
// //     };
// //   }

// //   async updateProfile(tenantId: string, data: UpdateTenantProfileDTO) {
// //     const tenant = await Tenant.findByPk(tenantId);
// //     if (!tenant) throw new NotFoundError("Tenant not found");

// //     const updates: any = {};
// //     if (data.name !== undefined) updates.name = data.name;
// //     if (data.gstin !== undefined) updates.gstin = data.gstin;
// //     if (data.gstRate !== undefined) updates.gstRate = data.gstRate.toFixed(2);
// //     if (data.logoUrl !== undefined) updates.logoUrl = data.logoUrl;
// //     if (data.supportPhone !== undefined)
// //       updates.supportPhone = data.supportPhone;
// //     if (data.supportEmail !== undefined)
// //       updates.supportEmail = data.supportEmail;
// //     if (data.tagline !== undefined) updates.tagline = data.tagline;
// //     if (data.primaryColor !== undefined)
// //       updates.primaryColor = data.primaryColor;

// //     await tenant.update(updates);
// //     return this.toProfileSummary(tenant);
// //   }
// //   // NEW - login_logs retention, tenant's own choice. Clamped 30-365
// //   // days server-side (not just at the DTO/validation layer) so a
// //   // direct API call can't bypass sane bounds either - too short
// //   // genuinely defeats the audit trail's purpose, too long lets the
// //   // table grow without limit.
// //   async getLoginLogRetention(tenantId: string) {
// //     const tenant = await Tenant.findByPk(tenantId);
// //     if (!tenant) throw new NotFoundError("Tenant not found");
// //     return { loginLogRetentionDays: tenant.loginLogRetentionDays };
// //   }

// //   async updateLoginLogRetention(tenantId: string, days: number) {
// //     if (!Number.isInteger(days) || days < 30 || days > 365) {
// //       throw new BadRequestError(
// //         "Retention must be an integer between 30 and 365 days",
// //       );
// //     }
// //     const tenant = await Tenant.findByPk(tenantId);
// //     if (!tenant) throw new NotFoundError("Tenant not found");
// //     await tenant.update({ loginLogRetentionDays: days });
// //     return { loginLogRetentionDays: tenant.loginLogRetentionDays };
// //   }
// //   // Returns which gateway/environment is active, and the key_id
// //   // (clientId) for visual confirmation ("yes, this is the right
// //   // account") - NEVER the secret itself, not even masked. If you
// //   // genuinely need to check the secret is right, regenerate it and
// //   // set it again; this endpoint is write-only for anything sensitive
// //   // on purpose.
// //   async getPaymentGatewayConfig(tenantId: string) {
// //     // order: createdAt DESC - same defensive reasoning as the
// //     // identical lookup in payment.service.ts's createRechargeOrder:
// //     // if more than one row is ever active at once (the exact bug
// //     // setPaymentGatewayConfig's fix above prevents going forward),
// //     // this shows whichever was saved MOST RECENTLY, matching what
// //     // someone looking at the Settings page would actually expect to
// //     // see as "currently active."
// //     const config = await PaymentGatewayConfig.findOne({
// //       where: { tenantId, isActive: true },
// //       order: [["createdAt", "DESC"]],
// //     });
// //     if (!config) return null;
// //     return {
// //       gateway: config.gateway,
// //       environment: config.environment,
// //       clientId: config.clientId,
// //       hasWebhookSecret: !!config.webhookSecretEncrypted,
// //       // NEW - "when was this last changed", same thing a firmware
// //       // version card shows. Timestamps only, never the secrets
// //       // themselves - nothing new is exposed here, just visibility
// //       // into WHEN the config currently in use was saved.
// //       activatedAt: config.createdAt,
// //       updatedAt: config.updatedAt,
// //     };
// //   }

// //   // Sets (or replaces) this tenant's active gateway config. Secrets
// //   // are encrypted here, at the very first point they're received -
// //   // they are NEVER written to the database in plaintext, and never
// //   // logged (don't add a console.log of `data` anywhere near this
// //   // function). Any OTHER row for this tenant+environment is
// //   // deactivated in the same breath, so createRechargeOrder's
// //   // `isActive: true` lookup (payment.service.ts) can never find two
// //   // active rows and accidentally pick the wrong one.
// //   async setPaymentGatewayConfig(
// //     tenantId: string,
// //     data: SetPaymentGatewayConfigDTO,
// //   ) {
// //     // FIXED (properly, this time) - the table has a real DB-level
// //     // constraint, uq_pgc_tenant_gateway_env, UNIQUE on
// //     // (tenant_id, gateway, environment) - see the 20260820111629
// //     // migration. That means at most ONE ROW can ever exist for a
// //     // given tenant+gateway+environment combination, active or not -
// //     // a PREVIOUS version of this function called .create() on every
// //     // save, which worked exactly once (the very first save for that
// //     // combination) and then threw SequelizeUniqueConstraintError on
// //     // every subsequent save of the SAME environment, because a row
// //     // for that exact tuple already existed. The fix the table's own
// //     // design was always asking for is an upsert: find the existing
// //     // row for THIS tenant+gateway+environment and update it in place
// //     // if found, create it only if this is genuinely the first time.
// //     // Every OTHER row for this tenant (any other environment) is
// //     // still deactivated below - "exactly one ACTIVE config per
// //     // tenant" remains the invariant createRechargeOrder's lookup
// //     // depends on; this just stops conflating that with "exactly one
// //     // ROW per tenant+gateway+environment ever", which the database
// //     // was already enforcing on its own.
// //     await PaymentGatewayConfig.update(
// //       { isActive: false },
// //       { where: { tenantId, isActive: true } },
// //     );

// //     const existing = await PaymentGatewayConfig.findOne({
// //       where: { tenantId, gateway: data.gateway, environment: data.environment },
// //     });

// //     const updates: any = {
// //       clientId: data.keyId,
// //       clientSecretEncrypted: encryptSecret(data.keySecret),
// //       isActive: true,
// //     };
// //     // An empty/omitted webhookSecret means "keep the existing one",
// //     // not "erase it" - relevant when someone resaves just the
// //     // key_id/key_secret without retyping the webhook secret. A brand
// //     // new row with no webhookSecret genuinely has nothing to keep, so
// //     // it's explicitly null rather than left undefined.
// //     if (data.webhookSecret) {
// //       updates.webhookSecretEncrypted = encryptSecret(data.webhookSecret);
// //     } else if (!existing) {
// //       updates.webhookSecretEncrypted = null;
// //     }

// //     const config = existing
// //       ? await existing.update(updates)
// //       : await PaymentGatewayConfig.create({
// //           tenantId,
// //           gateway: data.gateway,
// //           environment: data.environment,
// //           ...updates,
// //         } as any);

// //     return {
// //       gateway: config.gateway,
// //       environment: config.environment,
// //       clientId: config.clientId,
// //       hasWebhookSecret: !!config.webhookSecretEncrypted,
// //     };
// //   }

// //   private toProfileSummary(tenant: Tenant) {
// //     return {
// //       id: tenant.id,
// //       name: tenant.name,
// //       plan: tenant.plan,
// //       status: tenant.status,
// //       gstin: tenant.gstin,
// //       gstRate: tenant.gstRate,
// //       logoUrl: tenant.logoUrl,
// //       supportPhone: tenant.supportPhone,
// //       supportEmail: tenant.supportEmail,
// //       tagline: tenant.tagline,
// //       primaryColor: tenant.primaryColor,
// //     };
// //   }
// // }
// // export default new TenantSettingsService();

// // // // // import Tenant from "../db/models/tenant";
// // // // // import { BadRequestError, NotFoundError } from "../utils/errors/app.error";
// // // // // import {
// // // // //   UpdateReissueFeeDTO,
// // // // //   UpdateTenantProfileDTO,
// // // // // } from "../dto/tenantSettings.dto";

// // // // // class TenantSettingsService {
// // // // //   async getReissueFee(tenantId: string) {
// // // // //     const tenant = await Tenant.findByPk(tenantId);
// // // // //     if (!tenant) throw new NotFoundError("Tenant not found");
// // // // //     return { cardReissueFee: tenant.cardReissueFee };
// // // // //   }

// // // // //   async updateReissueFee(tenantId: string, data: UpdateReissueFeeDTO) {
// // // // //     const tenant = await Tenant.findByPk(tenantId);
// // // // //     if (!tenant) throw new NotFoundError("Tenant not found");
// // // // //     await tenant.update({ cardReissueFee: data.cardReissueFee.toFixed(2) });
// // // // //     return { cardReissueFee: tenant.cardReissueFee };
// // // // //   }

// // // // //   async getProfile(tenantId: string) {
// // // // //     const tenant = await Tenant.findByPk(tenantId);
// // // // //     if (!tenant) throw new NotFoundError("Tenant not found");
// // // // //     return this.toProfileSummary(tenant);
// // // // //   }

// // // // //   // NEW - powers the "your subscription expires in N days" banner on
// // // // //   // the tenant's own dashboard. Internal (platform owner's own)
// // // // //   // tenants always get isExpiringSoon: false - they're never billed,
// // // // //   // so there's nothing to warn them about.
// // // // //   async getSubscriptionStatus(tenantId: string) {
// // // // //     const tenant = await Tenant.findByPk(tenantId);
// // // // //     if (!tenant) throw new NotFoundError("Tenant not found");

// // // // //     if (tenant.isInternal || !tenant.subscriptionExpiresAt) {
// // // // //       return {
// // // // //         subscriptionExpiresAt: null,
// // // // //         daysRemaining: null,
// // // // //         isExpiringSoon: false,
// // // // //         isExpired: false,
// // // // //       };
// // // // //     }

// // // // //     const now = new Date();
// // // // //     const daysRemaining = Math.ceil(
// // // // //       (tenant.subscriptionExpiresAt.getTime() - now.getTime()) /
// // // // //         (24 * 60 * 60 * 1000),
// // // // //     );

// // // // //     return {
// // // // //       subscriptionExpiresAt: tenant.subscriptionExpiresAt,
// // // // //       daysRemaining,
// // // // //       isExpiringSoon: daysRemaining <= 7 && daysRemaining >= 0,
// // // // //       isExpired: daysRemaining < 0,
// // // // //     };
// // // // //   }

// // // // //   async updateProfile(tenantId: string, data: UpdateTenantProfileDTO) {
// // // // //     const tenant = await Tenant.findByPk(tenantId);
// // // // //     if (!tenant) throw new NotFoundError("Tenant not found");

// // // // //     const updates: any = {};
// // // // //     if (data.name !== undefined) updates.name = data.name;
// // // // //     if (data.gstin !== undefined) updates.gstin = data.gstin;
// // // // //     if (data.gstRate !== undefined) updates.gstRate = data.gstRate.toFixed(2);
// // // // //     if (data.logoUrl !== undefined) updates.logoUrl = data.logoUrl;
// // // // //     if (data.supportPhone !== undefined)
// // // // //       updates.supportPhone = data.supportPhone;
// // // // //     if (data.supportEmail !== undefined)
// // // // //       updates.supportEmail = data.supportEmail;
// // // // //     if (data.tagline !== undefined) updates.tagline = data.tagline;
// // // // //     if (data.primaryColor !== undefined)
// // // // //       updates.primaryColor = data.primaryColor;

// // // // //     await tenant.update(updates);
// // // // //     return this.toProfileSummary(tenant);
// // // // //   }
// // // // //   // NEW - login_logs retention, tenant's own choice. Clamped 30-365
// // // // //   // days server-side (not just at the DTO/validation layer) so a
// // // // //   // direct API call can't bypass sane bounds either - too short
// // // // //   // genuinely defeats the audit trail's purpose, too long lets the
// // // // //   // table grow without limit.
// // // // //   async getLoginLogRetention(tenantId: string) {
// // // // //     const tenant = await Tenant.findByPk(tenantId);
// // // // //     if (!tenant) throw new NotFoundError("Tenant not found");
// // // // //     return { loginLogRetentionDays: tenant.loginLogRetentionDays };
// // // // //   }

// // // // //   async updateLoginLogRetention(tenantId: string, days: number) {
// // // // //     if (!Number.isInteger(days) || days < 30 || days > 365) {
// // // // //       throw new BadRequestError(
// // // // //         "Retention must be an integer between 30 and 365 days",
// // // // //       );
// // // // //     }
// // // // //     const tenant = await Tenant.findByPk(tenantId);
// // // // //     if (!tenant) throw new NotFoundError("Tenant not found");
// // // // //     await tenant.update({ loginLogRetentionDays: days });
// // // // //     return { loginLogRetentionDays: tenant.loginLogRetentionDays };
// // // // //   }
// // // // //   private toProfileSummary(tenant: Tenant) {
// // // // //     return {
// // // // //       id: tenant.id,
// // // // //       name: tenant.name,
// // // // //       plan: tenant.plan,
// // // // //       status: tenant.status,
// // // // //       gstin: tenant.gstin,
// // // // //       gstRate: tenant.gstRate,
// // // // //       logoUrl: tenant.logoUrl,
// // // // //       supportPhone: tenant.supportPhone,
// // // // //       supportEmail: tenant.supportEmail,
// // // // //       tagline: tenant.tagline,
// // // // //       primaryColor: tenant.primaryColor,
// // // // //     };
// // // // //   }
// // // // // }
// // // // // export default new TenantSettingsService();

// // // // import Tenant from "../db/models/tenant";
// // // // import PaymentGatewayConfig from "../db/models/paymentGatewayConfig";
// // // // import { encryptSecret } from "../utils/crypto.util";
// // // // import { BadRequestError, NotFoundError } from "../utils/errors/app.error";
// // // // import {
// // // //   UpdateReissueFeeDTO,
// // // //   UpdateTenantProfileDTO,
// // // //   SetPaymentGatewayConfigDTO,
// // // // } from "../dto/tenantSettings.dto";

// // // // class TenantSettingsService {
// // // //   async getReissueFee(tenantId: string) {
// // // //     const tenant = await Tenant.findByPk(tenantId);
// // // //     if (!tenant) throw new NotFoundError("Tenant not found");
// // // //     return { cardReissueFee: tenant.cardReissueFee };
// // // //   }

// // // //   async updateReissueFee(tenantId: string, data: UpdateReissueFeeDTO) {
// // // //     const tenant = await Tenant.findByPk(tenantId);
// // // //     if (!tenant) throw new NotFoundError("Tenant not found");
// // // //     await tenant.update({ cardReissueFee: data.cardReissueFee.toFixed(2) });
// // // //     return { cardReissueFee: tenant.cardReissueFee };
// // // //   }

// // // //   async getProfile(tenantId: string) {
// // // //     const tenant = await Tenant.findByPk(tenantId);
// // // //     if (!tenant) throw new NotFoundError("Tenant not found");
// // // //     return this.toProfileSummary(tenant);
// // // //   }

// // // //   // NEW - powers the "your subscription expires in N days" banner on
// // // //   // the tenant's own dashboard. Internal (platform owner's own)
// // // //   // tenants always get isExpiringSoon: false - they're never billed,
// // // //   // so there's nothing to warn them about.
// // // //   async getSubscriptionStatus(tenantId: string) {
// // // //     const tenant = await Tenant.findByPk(tenantId);
// // // //     if (!tenant) throw new NotFoundError("Tenant not found");

// // // //     if (tenant.isInternal || !tenant.subscriptionExpiresAt) {
// // // //       return {
// // // //         subscriptionExpiresAt: null,
// // // //         daysRemaining: null,
// // // //         isExpiringSoon: false,
// // // //         isExpired: false,
// // // //       };
// // // //     }

// // // //     const now = new Date();
// // // //     const daysRemaining = Math.ceil(
// // // //       (tenant.subscriptionExpiresAt.getTime() - now.getTime()) /
// // // //         (24 * 60 * 60 * 1000),
// // // //     );

// // // //     return {
// // // //       subscriptionExpiresAt: tenant.subscriptionExpiresAt,
// // // //       daysRemaining,
// // // //       isExpiringSoon: daysRemaining <= 7 && daysRemaining >= 0,
// // // //       isExpired: daysRemaining < 0,
// // // //     };
// // // //   }

// // // //   async updateProfile(tenantId: string, data: UpdateTenantProfileDTO) {
// // // //     const tenant = await Tenant.findByPk(tenantId);
// // // //     if (!tenant) throw new NotFoundError("Tenant not found");

// // // //     const updates: any = {};
// // // //     if (data.name !== undefined) updates.name = data.name;
// // // //     if (data.gstin !== undefined) updates.gstin = data.gstin;
// // // //     if (data.gstRate !== undefined) updates.gstRate = data.gstRate.toFixed(2);
// // // //     if (data.logoUrl !== undefined) updates.logoUrl = data.logoUrl;
// // // //     if (data.supportPhone !== undefined)
// // // //       updates.supportPhone = data.supportPhone;
// // // //     if (data.supportEmail !== undefined)
// // // //       updates.supportEmail = data.supportEmail;
// // // //     if (data.tagline !== undefined) updates.tagline = data.tagline;
// // // //     if (data.primaryColor !== undefined)
// // // //       updates.primaryColor = data.primaryColor;

// // // //     await tenant.update(updates);
// // // //     return this.toProfileSummary(tenant);
// // // //   }
// // // //   // NEW - login_logs retention, tenant's own choice. Clamped 30-365
// // // //   // days server-side (not just at the DTO/validation layer) so a
// // // //   // direct API call can't bypass sane bounds either - too short
// // // //   // genuinely defeats the audit trail's purpose, too long lets the
// // // //   // table grow without limit.
// // // //   async getLoginLogRetention(tenantId: string) {
// // // //     const tenant = await Tenant.findByPk(tenantId);
// // // //     if (!tenant) throw new NotFoundError("Tenant not found");
// // // //     return { loginLogRetentionDays: tenant.loginLogRetentionDays };
// // // //   }

// // // //   async updateLoginLogRetention(tenantId: string, days: number) {
// // // //     if (!Number.isInteger(days) || days < 30 || days > 365) {
// // // //       throw new BadRequestError(
// // // //         "Retention must be an integer between 30 and 365 days",
// // // //       );
// // // //     }
// // // //     const tenant = await Tenant.findByPk(tenantId);
// // // //     if (!tenant) throw new NotFoundError("Tenant not found");
// // // //     await tenant.update({ loginLogRetentionDays: days });
// // // //     return { loginLogRetentionDays: tenant.loginLogRetentionDays };
// // // //   }
// // // //   // Returns which gateway/environment is active, and the key_id
// // // //   // (clientId) for visual confirmation ("yes, this is the right
// // // //   // account") - NEVER the secret itself, not even masked. If you
// // // //   // genuinely need to check the secret is right, regenerate it and
// // // //   // set it again; this endpoint is write-only for anything sensitive
// // // //   // on purpose.
// // // //   async getPaymentGatewayConfig(tenantId: string) {
// // // //     const config = await PaymentGatewayConfig.findOne({
// // // //       where: { tenantId, isActive: true },
// // // //     });
// // // //     if (!config) return null;
// // // //     return {
// // // //       gateway: config.gateway,
// // // //       environment: config.environment,
// // // //       clientId: config.clientId,
// // // //       hasWebhookSecret: !!config.webhookSecretEncrypted,
// // // //     };
// // // //   }

// // // //   // Sets (or replaces) this tenant's active gateway config. Secrets
// // // //   // are encrypted here, at the very first point they're received -
// // // //   // they are NEVER written to the database in plaintext, and never
// // // //   // logged (don't add a console.log of `data` anywhere near this
// // // //   // function). Any OTHER row for this tenant+environment is
// // // //   // deactivated in the same breath, so createRechargeOrder's
// // // //   // `isActive: true` lookup (payment.service.ts) can never find two
// // // //   // active rows and accidentally pick the wrong one.
// // // //   async setPaymentGatewayConfig(
// // // //     tenantId: string,
// // // //     data: SetPaymentGatewayConfigDTO,
// // // //   ) {
// // // //     await PaymentGatewayConfig.update(
// // // //       { isActive: false },
// // // //       { where: { tenantId, environment: data.environment, isActive: true } },
// // // //     );

// // // //     const config = await PaymentGatewayConfig.create({
// // // //       tenantId,
// // // //       gateway: data.gateway,
// // // //       environment: data.environment,
// // // //       clientId: data.keyId,
// // // //       clientSecretEncrypted: encryptSecret(data.keySecret),
// // // //       webhookSecretEncrypted: data.webhookSecret
// // // //         ? encryptSecret(data.webhookSecret)
// // // //         : null,
// // // //       isActive: true,
// // // //     } as any);

// // // //     return {
// // // //       gateway: config.gateway,
// // // //       environment: config.environment,
// // // //       clientId: config.clientId,
// // // //       hasWebhookSecret: !!config.webhookSecretEncrypted,
// // // //     };
// // // //   }

// // // //   private toProfileSummary(tenant: Tenant) {
// // // //     return {
// // // //       id: tenant.id,
// // // //       name: tenant.name,
// // // //       plan: tenant.plan,
// // // //       status: tenant.status,
// // // //       gstin: tenant.gstin,
// // // //       gstRate: tenant.gstRate,
// // // //       logoUrl: tenant.logoUrl,
// // // //       supportPhone: tenant.supportPhone,
// // // //       supportEmail: tenant.supportEmail,
// // // //       tagline: tenant.tagline,
// // // //       primaryColor: tenant.primaryColor,
// // // //     };
// // // //   }
// // // // }
// // // // export default new TenantSettingsService();

// // // import Tenant from "../db/models/tenant";
// // // import PaymentGatewayConfig from "../db/models/paymentGatewayConfig";
// // // import { encryptSecret } from "../utils/crypto.util";
// // // import { BadRequestError, NotFoundError } from "../utils/errors/app.error";
// // // import {
// // //   UpdateReissueFeeDTO,
// // //   UpdateTenantProfileDTO,
// // //   SetPaymentGatewayConfigDTO,
// // // } from "../dto/tenantSettings.dto";

// // // class TenantSettingsService {
// // //   async getReissueFee(tenantId: string) {
// // //     const tenant = await Tenant.findByPk(tenantId);
// // //     if (!tenant) throw new NotFoundError("Tenant not found");
// // //     return { cardReissueFee: tenant.cardReissueFee };
// // //   }

// // //   async updateReissueFee(tenantId: string, data: UpdateReissueFeeDTO) {
// // //     const tenant = await Tenant.findByPk(tenantId);
// // //     if (!tenant) throw new NotFoundError("Tenant not found");
// // //     await tenant.update({ cardReissueFee: data.cardReissueFee.toFixed(2) });
// // //     return { cardReissueFee: tenant.cardReissueFee };
// // //   }

// // //   async getProfile(tenantId: string) {
// // //     const tenant = await Tenant.findByPk(tenantId);
// // //     if (!tenant) throw new NotFoundError("Tenant not found");
// // //     return this.toProfileSummary(tenant);
// // //   }

// // //   // NEW - powers the "your subscription expires in N days" banner on
// // //   // the tenant's own dashboard. Internal (platform owner's own)
// // //   // tenants always get isExpiringSoon: false - they're never billed,
// // //   // so there's nothing to warn them about.
// // //   async getSubscriptionStatus(tenantId: string) {
// // //     const tenant = await Tenant.findByPk(tenantId);
// // //     if (!tenant) throw new NotFoundError("Tenant not found");

// // //     if (tenant.isInternal || !tenant.subscriptionExpiresAt) {
// // //       return {
// // //         subscriptionExpiresAt: null,
// // //         daysRemaining: null,
// // //         isExpiringSoon: false,
// // //         isExpired: false,
// // //       };
// // //     }

// // //     const now = new Date();
// // //     const daysRemaining = Math.ceil(
// // //       (tenant.subscriptionExpiresAt.getTime() - now.getTime()) /
// // //         (24 * 60 * 60 * 1000),
// // //     );

// // //     return {
// // //       subscriptionExpiresAt: tenant.subscriptionExpiresAt,
// // //       daysRemaining,
// // //       isExpiringSoon: daysRemaining <= 7 && daysRemaining >= 0,
// // //       isExpired: daysRemaining < 0,
// // //     };
// // //   }

// // //   async updateProfile(tenantId: string, data: UpdateTenantProfileDTO) {
// // //     const tenant = await Tenant.findByPk(tenantId);
// // //     if (!tenant) throw new NotFoundError("Tenant not found");

// // //     const updates: any = {};
// // //     if (data.name !== undefined) updates.name = data.name;
// // //     if (data.gstin !== undefined) updates.gstin = data.gstin;
// // //     if (data.gstRate !== undefined) updates.gstRate = data.gstRate.toFixed(2);
// // //     if (data.logoUrl !== undefined) updates.logoUrl = data.logoUrl;
// // //     if (data.supportPhone !== undefined)
// // //       updates.supportPhone = data.supportPhone;
// // //     if (data.supportEmail !== undefined)
// // //       updates.supportEmail = data.supportEmail;
// // //     if (data.tagline !== undefined) updates.tagline = data.tagline;
// // //     if (data.primaryColor !== undefined)
// // //       updates.primaryColor = data.primaryColor;

// // //     await tenant.update(updates);
// // //     return this.toProfileSummary(tenant);
// // //   }
// // //   // NEW - login_logs retention, tenant's own choice. Clamped 30-365
// // //   // days server-side (not just at the DTO/validation layer) so a
// // //   // direct API call can't bypass sane bounds either - too short
// // //   // genuinely defeats the audit trail's purpose, too long lets the
// // //   // table grow without limit.
// // //   async getLoginLogRetention(tenantId: string) {
// // //     const tenant = await Tenant.findByPk(tenantId);
// // //     if (!tenant) throw new NotFoundError("Tenant not found");
// // //     return { loginLogRetentionDays: tenant.loginLogRetentionDays };
// // //   }

// // //   async updateLoginLogRetention(tenantId: string, days: number) {
// // //     if (!Number.isInteger(days) || days < 30 || days > 365) {
// // //       throw new BadRequestError(
// // //         "Retention must be an integer between 30 and 365 days",
// // //       );
// // //     }
// // //     const tenant = await Tenant.findByPk(tenantId);
// // //     if (!tenant) throw new NotFoundError("Tenant not found");
// // //     await tenant.update({ loginLogRetentionDays: days });
// // //     return { loginLogRetentionDays: tenant.loginLogRetentionDays };
// // //   }
// // //   // Returns which gateway/environment is active, and the key_id
// // //   // (clientId) for visual confirmation ("yes, this is the right
// // //   // account") - NEVER the secret itself, not even masked. If you
// // //   // genuinely need to check the secret is right, regenerate it and
// // //   // set it again; this endpoint is write-only for anything sensitive
// // //   // on purpose.
// // //   async getPaymentGatewayConfig(tenantId: string) {
// // //     // order: createdAt DESC - same defensive reasoning as the
// // //     // identical lookup in payment.service.ts's createRechargeOrder:
// // //     // if more than one row is ever active at once (the exact bug
// // //     // setPaymentGatewayConfig's fix above prevents going forward),
// // //     // this shows whichever was saved MOST RECENTLY, matching what
// // //     // someone looking at the Settings page would actually expect to
// // //     // see as "currently active."
// // //     const config = await PaymentGatewayConfig.findOne({
// // //       where: { tenantId, isActive: true },
// // //       order: [["createdAt", "DESC"]],
// // //     });
// // //     if (!config) return null;
// // //     return {
// // //       gateway: config.gateway,
// // //       environment: config.environment,
// // //       clientId: config.clientId,
// // //       hasWebhookSecret: !!config.webhookSecretEncrypted,
// // //     };
// // //   }

// // //   // Sets (or replaces) this tenant's active gateway config. Secrets
// // //   // are encrypted here, at the very first point they're received -
// // //   // they are NEVER written to the database in plaintext, and never
// // //   // logged (don't add a console.log of `data` anywhere near this
// // //   // function). Any OTHER row for this tenant+environment is
// // //   // deactivated in the same breath, so createRechargeOrder's
// // //   // `isActive: true` lookup (payment.service.ts) can never find two
// // //   // active rows and accidentally pick the wrong one.
// // //   async setPaymentGatewayConfig(
// // //     tenantId: string,
// // //     data: SetPaymentGatewayConfigDTO,
// // //   ) {
// // //     // FIXED - was scoped to `environment: data.environment`, which
// // //     // only deactivated OTHER rows in the SAME environment. Switching
// // //     // from sandbox to production left the old sandbox row still
// // //     // isActive: true, so the tenant ended up with TWO active rows at
// // //     // once - getPaymentGatewayConfig's findOne({ isActive: true })
// // //     // (and, far more seriously, createRechargeOrder's identical
// // //     // lookup when a REAL recharge happens) would then return
// // //     // whichever row the database happened to return first, not
// // //     // necessarily the one just saved. "Exactly one active config per
// // //     // tenant" is the invariant this whole payment system is built on
// // //     // (see the comment on that same findOne in payment.service.ts) -
// // //     // deactivating by tenantId alone, with NO environment filter, is
// // //     // what actually guarantees it: every other row for this tenant,
// // //     // sandbox or production, is turned off the moment a new one is
// // //     // activated.
// // //     await PaymentGatewayConfig.update(
// // //       { isActive: false },
// // //       { where: { tenantId, isActive: true } },
// // //     );

// // //     const config = await PaymentGatewayConfig.create({
// // //       tenantId,
// // //       gateway: data.gateway,
// // //       environment: data.environment,
// // //       clientId: data.keyId,
// // //       clientSecretEncrypted: encryptSecret(data.keySecret),
// // //       webhookSecretEncrypted: data.webhookSecret
// // //         ? encryptSecret(data.webhookSecret)
// // //         : null,
// // //       isActive: true,
// // //     } as any);

// // //     return {
// // //       gateway: config.gateway,
// // //       environment: config.environment,
// // //       clientId: config.clientId,
// // //       hasWebhookSecret: !!config.webhookSecretEncrypted,
// // //     };
// // //   }

// // //   private toProfileSummary(tenant: Tenant) {
// // //     return {
// // //       id: tenant.id,
// // //       name: tenant.name,
// // //       plan: tenant.plan,
// // //       status: tenant.status,
// // //       gstin: tenant.gstin,
// // //       gstRate: tenant.gstRate,
// // //       logoUrl: tenant.logoUrl,
// // //       supportPhone: tenant.supportPhone,
// // //       supportEmail: tenant.supportEmail,
// // //       tagline: tenant.tagline,
// // //       primaryColor: tenant.primaryColor,
// // //     };
// // //   }
// // // }
// // // export default new TenantSettingsService();

// // import Tenant from "../db/models/tenant";
// // import PaymentGatewayConfig from "../db/models/paymentGatewayConfig";
// // import { encryptSecret } from "../utils/crypto.util";
// // import { BadRequestError, NotFoundError } from "../utils/errors/app.error";
// // import {
// //   UpdateReissueFeeDTO,
// //   UpdateTenantProfileDTO,
// //   SetPaymentGatewayConfigDTO,
// // } from "../dto/tenantSettings.dto";

// // class TenantSettingsService {
// //   async getReissueFee(tenantId: string) {
// //     const tenant = await Tenant.findByPk(tenantId);
// //     if (!tenant) throw new NotFoundError("Tenant not found");
// //     return { cardReissueFee: tenant.cardReissueFee };
// //   }

// //   async updateReissueFee(tenantId: string, data: UpdateReissueFeeDTO) {
// //     const tenant = await Tenant.findByPk(tenantId);
// //     if (!tenant) throw new NotFoundError("Tenant not found");
// //     await tenant.update({ cardReissueFee: data.cardReissueFee.toFixed(2) });
// //     return { cardReissueFee: tenant.cardReissueFee };
// //   }

// //   async getProfile(tenantId: string) {
// //     const tenant = await Tenant.findByPk(tenantId);
// //     if (!tenant) throw new NotFoundError("Tenant not found");
// //     return this.toProfileSummary(tenant);
// //   }

// //   // NEW - powers the "your subscription expires in N days" banner on
// //   // the tenant's own dashboard. Internal (platform owner's own)
// //   // tenants always get isExpiringSoon: false - they're never billed,
// //   // so there's nothing to warn them about.
// //   async getSubscriptionStatus(tenantId: string) {
// //     const tenant = await Tenant.findByPk(tenantId);
// //     if (!tenant) throw new NotFoundError("Tenant not found");

// //     if (tenant.isInternal || !tenant.subscriptionExpiresAt) {
// //       return {
// //         subscriptionExpiresAt: null,
// //         daysRemaining: null,
// //         isExpiringSoon: false,
// //         isExpired: false,
// //       };
// //     }

// //     const now = new Date();
// //     const daysRemaining = Math.ceil(
// //       (tenant.subscriptionExpiresAt.getTime() - now.getTime()) /
// //         (24 * 60 * 60 * 1000),
// //     );

// //     return {
// //       subscriptionExpiresAt: tenant.subscriptionExpiresAt,
// //       daysRemaining,
// //       isExpiringSoon: daysRemaining <= 7 && daysRemaining >= 0,
// //       isExpired: daysRemaining < 0,
// //     };
// //   }

// //   async updateProfile(tenantId: string, data: UpdateTenantProfileDTO) {
// //     const tenant = await Tenant.findByPk(tenantId);
// //     if (!tenant) throw new NotFoundError("Tenant not found");

// //     const updates: any = {};
// //     if (data.name !== undefined) updates.name = data.name;
// //     if (data.gstin !== undefined) updates.gstin = data.gstin;
// //     if (data.gstRate !== undefined) updates.gstRate = data.gstRate.toFixed(2);
// //     if (data.logoUrl !== undefined) updates.logoUrl = data.logoUrl;
// //     if (data.supportPhone !== undefined)
// //       updates.supportPhone = data.supportPhone;
// //     if (data.supportEmail !== undefined)
// //       updates.supportEmail = data.supportEmail;
// //     if (data.tagline !== undefined) updates.tagline = data.tagline;
// //     if (data.primaryColor !== undefined)
// //       updates.primaryColor = data.primaryColor;

// //     await tenant.update(updates);
// //     return this.toProfileSummary(tenant);
// //   }
// //   // NEW - login_logs retention, tenant's own choice. Clamped 30-365
// //   // days server-side (not just at the DTO/validation layer) so a
// //   // direct API call can't bypass sane bounds either - too short
// //   // genuinely defeats the audit trail's purpose, too long lets the
// //   // table grow without limit.
// //   async getLoginLogRetention(tenantId: string) {
// //     const tenant = await Tenant.findByPk(tenantId);
// //     if (!tenant) throw new NotFoundError("Tenant not found");
// //     return { loginLogRetentionDays: tenant.loginLogRetentionDays };
// //   }

// //   async updateLoginLogRetention(tenantId: string, days: number) {
// //     if (!Number.isInteger(days) || days < 30 || days > 365) {
// //       throw new BadRequestError(
// //         "Retention must be an integer between 30 and 365 days",
// //       );
// //     }
// //     const tenant = await Tenant.findByPk(tenantId);
// //     if (!tenant) throw new NotFoundError("Tenant not found");
// //     await tenant.update({ loginLogRetentionDays: days });
// //     return { loginLogRetentionDays: tenant.loginLogRetentionDays };
// //   }
// //   // Returns which gateway/environment is active, and the key_id
// //   // (clientId) for visual confirmation ("yes, this is the right
// //   // account") - NEVER the secret itself, not even masked. If you
// //   // genuinely need to check the secret is right, regenerate it and
// //   // set it again; this endpoint is write-only for anything sensitive
// //   // on purpose.
// //   async getPaymentGatewayConfig(tenantId: string) {
// //     // order: createdAt DESC - same defensive reasoning as the
// //     // identical lookup in payment.service.ts's createRechargeOrder:
// //     // if more than one row is ever active at once (the exact bug
// //     // setPaymentGatewayConfig's fix above prevents going forward),
// //     // this shows whichever was saved MOST RECENTLY, matching what
// //     // someone looking at the Settings page would actually expect to
// //     // see as "currently active."
// //     const config = await PaymentGatewayConfig.findOne({
// //       where: { tenantId, isActive: true },
// //       order: [["createdAt", "DESC"]],
// //     });
// //     if (!config) return null;
// //     return {
// //       gateway: config.gateway,
// //       environment: config.environment,
// //       clientId: config.clientId,
// //       hasWebhookSecret: !!config.webhookSecretEncrypted,
// //       // NEW - "when was this last changed", same thing a firmware
// //       // version card shows. Timestamps only, never the secrets
// //       // themselves - nothing new is exposed here, just visibility
// //       // into WHEN the config currently in use was saved.
// //       activatedAt: config.createdAt,
// //       updatedAt: config.updatedAt,
// //     };
// //   }

// //   // Sets (or replaces) this tenant's active gateway config. Secrets
// //   // are encrypted here, at the very first point they're received -
// //   // they are NEVER written to the database in plaintext, and never
// //   // logged (don't add a console.log of `data` anywhere near this
// //   // function). Any OTHER row for this tenant+environment is
// //   // deactivated in the same breath, so createRechargeOrder's
// //   // `isActive: true` lookup (payment.service.ts) can never find two
// //   // active rows and accidentally pick the wrong one.
// //   async setPaymentGatewayConfig(
// //     tenantId: string,
// //     data: SetPaymentGatewayConfigDTO,
// //   ) {
// //     // FIXED - was scoped to `environment: data.environment`, which
// //     // only deactivated OTHER rows in the SAME environment. Switching
// //     // from sandbox to production left the old sandbox row still
// //     // isActive: true, so the tenant ended up with TWO active rows at
// //     // once - getPaymentGatewayConfig's findOne({ isActive: true })
// //     // (and, far more seriously, createRechargeOrder's identical
// //     // lookup when a REAL recharge happens) would then return
// //     // whichever row the database happened to return first, not
// //     // necessarily the one just saved. "Exactly one active config per
// //     // tenant" is the invariant this whole payment system is built on
// //     // (see the comment on that same findOne in payment.service.ts) -
// //     // deactivating by tenantId alone, with NO environment filter, is
// //     // what actually guarantees it: every other row for this tenant,
// //     // sandbox or production, is turned off the moment a new one is
// //     // activated.
// //     await PaymentGatewayConfig.update(
// //       { isActive: false },
// //       { where: { tenantId, isActive: true } },
// //     );

// //     const config = await PaymentGatewayConfig.create({
// //       tenantId,
// //       gateway: data.gateway,
// //       environment: data.environment,
// //       clientId: data.keyId,
// //       clientSecretEncrypted: encryptSecret(data.keySecret),
// //       webhookSecretEncrypted: data.webhookSecret
// //         ? encryptSecret(data.webhookSecret)
// //         : null,
// //       isActive: true,
// //     } as any);

// //     return {
// //       gateway: config.gateway,
// //       environment: config.environment,
// //       clientId: config.clientId,
// //       hasWebhookSecret: !!config.webhookSecretEncrypted,
// //     };
// //   }

// //   private toProfileSummary(tenant: Tenant) {
// //     return {
// //       id: tenant.id,
// //       name: tenant.name,
// //       plan: tenant.plan,
// //       status: tenant.status,
// //       gstin: tenant.gstin,
// //       gstRate: tenant.gstRate,
// //       logoUrl: tenant.logoUrl,
// //       supportPhone: tenant.supportPhone,
// //       supportEmail: tenant.supportEmail,
// //       tagline: tenant.tagline,
// //       primaryColor: tenant.primaryColor,
// //     };
// //   }
// // }
// // export default new TenantSettingsService();

// import Tenant from "../db/models/tenant";
// import PaymentGatewayConfig from "../db/models/paymentGatewayConfig";
// import { encryptSecret } from "../utils/crypto.util";
// import { BadRequestError, NotFoundError } from "../utils/errors/app.error";
// import {
//   UpdateReissueFeeDTO,
//   UpdateTenantProfileDTO,
//   SetPaymentGatewayConfigDTO,
// } from "../dto/tenantSettings.dto";

// class TenantSettingsService {
//   async getReissueFee(tenantId: string) {
//     const tenant = await Tenant.findByPk(tenantId);
//     if (!tenant) throw new NotFoundError("Tenant not found");
//     return {
//       cardReissueFee: tenant.cardReissueFee,
//       partyLostCardFee: tenant.partyLostCardFee,
//     };
//   }

//   async updateReissueFee(tenantId: string, data: UpdateReissueFeeDTO) {
//     const tenant = await Tenant.findByPk(tenantId);
//     if (!tenant) throw new NotFoundError("Tenant not found");
//     const upd: any = {};
//     if (data.cardReissueFee != null)
//       upd.cardReissueFee = data.cardReissueFee.toFixed(2);
//     if (data.partyLostCardFee != null)
//       upd.partyLostCardFee = data.partyLostCardFee.toFixed(2);
//     await tenant.update(upd);
//     return {
//       cardReissueFee: tenant.cardReissueFee,
//       partyLostCardFee: tenant.partyLostCardFee,
//     };
//   }

//   async getProfile(tenantId: string) {
//     const tenant = await Tenant.findByPk(tenantId);
//     if (!tenant) throw new NotFoundError("Tenant not found");
//     return this.toProfileSummary(tenant);
//   }

//   // NEW - powers the "your subscription expires in N days" banner on
//   // the tenant's own dashboard. Internal (platform owner's own)
//   // tenants always get isExpiringSoon: false - they're never billed,
//   // so there's nothing to warn them about.
//   async getSubscriptionStatus(tenantId: string) {
//     const tenant = await Tenant.findByPk(tenantId);
//     if (!tenant) throw new NotFoundError("Tenant not found");

//     if (tenant.isInternal || !tenant.subscriptionExpiresAt) {
//       return {
//         subscriptionExpiresAt: null,
//         daysRemaining: null,
//         isExpiringSoon: false,
//         isExpired: false,
//       };
//     }

//     const now = new Date();
//     const daysRemaining = Math.ceil(
//       (tenant.subscriptionExpiresAt.getTime() - now.getTime()) /
//         (24 * 60 * 60 * 1000),
//     );

//     return {
//       subscriptionExpiresAt: tenant.subscriptionExpiresAt,
//       daysRemaining,
//       isExpiringSoon: daysRemaining <= 7 && daysRemaining >= 0,
//       isExpired: daysRemaining < 0,
//     };
//   }

//   async updateProfile(tenantId: string, data: UpdateTenantProfileDTO) {
//     const tenant = await Tenant.findByPk(tenantId);
//     if (!tenant) throw new NotFoundError("Tenant not found");

//     const updates: any = {};
//     if (data.name !== undefined) updates.name = data.name;
//     if (data.gstin !== undefined) updates.gstin = data.gstin;
//     if (data.gstRate !== undefined) updates.gstRate = data.gstRate.toFixed(2);
//     if (data.logoUrl !== undefined) updates.logoUrl = data.logoUrl;
//     if (data.supportPhone !== undefined)
//       updates.supportPhone = data.supportPhone;
//     if (data.supportEmail !== undefined)
//       updates.supportEmail = data.supportEmail;
//     if (data.tagline !== undefined) updates.tagline = data.tagline;
//     if (data.primaryColor !== undefined)
//       updates.primaryColor = data.primaryColor;

//     await tenant.update(updates);
//     return this.toProfileSummary(tenant);
//   }
//   // NEW - login_logs retention, tenant's own choice. Clamped 30-365
//   // days server-side (not just at the DTO/validation layer) so a
//   // direct API call can't bypass sane bounds either - too short
//   // genuinely defeats the audit trail's purpose, too long lets the
//   // table grow without limit.
//   async getLoginLogRetention(tenantId: string) {
//     const tenant = await Tenant.findByPk(tenantId);
//     if (!tenant) throw new NotFoundError("Tenant not found");
//     return { loginLogRetentionDays: tenant.loginLogRetentionDays };
//   }

//   async updateLoginLogRetention(tenantId: string, days: number) {
//     if (!Number.isInteger(days) || days < 30 || days > 365) {
//       throw new BadRequestError(
//         "Retention must be an integer between 30 and 365 days",
//       );
//     }
//     const tenant = await Tenant.findByPk(tenantId);
//     if (!tenant) throw new NotFoundError("Tenant not found");
//     await tenant.update({ loginLogRetentionDays: days });
//     return { loginLogRetentionDays: tenant.loginLogRetentionDays };
//   }
//   // Returns which gateway/environment is active, and the key_id
//   // (clientId) for visual confirmation ("yes, this is the right
//   // account") - NEVER the secret itself, not even masked. If you
//   // genuinely need to check the secret is right, regenerate it and
//   // set it again; this endpoint is write-only for anything sensitive
//   // on purpose.
//   async getPaymentGatewayConfig(tenantId: string) {
//     // order: createdAt DESC - same defensive reasoning as the
//     // identical lookup in payment.service.ts's createRechargeOrder:
//     // if more than one row is ever active at once (the exact bug
//     // setPaymentGatewayConfig's fix above prevents going forward),
//     // this shows whichever was saved MOST RECENTLY, matching what
//     // someone looking at the Settings page would actually expect to
//     // see as "currently active."
//     const config = await PaymentGatewayConfig.findOne({
//       where: { tenantId, isActive: true },
//       order: [["createdAt", "DESC"]],
//     });
//     if (!config) return null;
//     return {
//       gateway: config.gateway,
//       environment: config.environment,
//       clientId: config.clientId,
//       hasWebhookSecret: !!config.webhookSecretEncrypted,
//       // NEW - "when was this last changed", same thing a firmware
//       // version card shows. Timestamps only, never the secrets
//       // themselves - nothing new is exposed here, just visibility
//       // into WHEN the config currently in use was saved.
//       activatedAt: config.createdAt,
//       updatedAt: config.updatedAt,
//     };
//   }

//   // Sets (or replaces) this tenant's active gateway config. Secrets
//   // are encrypted here, at the very first point they're received -
//   // they are NEVER written to the database in plaintext, and never
//   // logged (don't add a console.log of `data` anywhere near this
//   // function). Any OTHER row for this tenant+environment is
//   // deactivated in the same breath, so createRechargeOrder's
//   // `isActive: true` lookup (payment.service.ts) can never find two
//   // active rows and accidentally pick the wrong one.
//   async setPaymentGatewayConfig(
//     tenantId: string,
//     data: SetPaymentGatewayConfigDTO,
//   ) {
//     // FIXED (properly, this time) - the table has a real DB-level
//     // constraint, uq_pgc_tenant_gateway_env, UNIQUE on
//     // (tenant_id, gateway, environment) - see the 20260820111629
//     // migration. That means at most ONE ROW can ever exist for a
//     // given tenant+gateway+environment combination, active or not -
//     // a PREVIOUS version of this function called .create() on every
//     // save, which worked exactly once (the very first save for that
//     // combination) and then threw SequelizeUniqueConstraintError on
//     // every subsequent save of the SAME environment, because a row
//     // for that exact tuple already existed. The fix the table's own
//     // design was always asking for is an upsert: find the existing
//     // row for THIS tenant+gateway+environment and update it in place
//     // if found, create it only if this is genuinely the first time.
//     // Every OTHER row for this tenant (any other environment) is
//     // still deactivated below - "exactly one ACTIVE config per
//     // tenant" remains the invariant createRechargeOrder's lookup
//     // depends on; this just stops conflating that with "exactly one
//     // ROW per tenant+gateway+environment ever", which the database
//     // was already enforcing on its own.
//     await PaymentGatewayConfig.update(
//       { isActive: false },
//       { where: { tenantId, isActive: true } },
//     );

//     const existing = await PaymentGatewayConfig.findOne({
//       where: { tenantId, gateway: data.gateway, environment: data.environment },
//     });

//     const updates: any = {
//       clientId: data.keyId,
//       clientSecretEncrypted: encryptSecret(data.keySecret),
//       isActive: true,
//     };
//     // An empty/omitted webhookSecret means "keep the existing one",
//     // not "erase it" - relevant when someone resaves just the
//     // key_id/key_secret without retyping the webhook secret. A brand
//     // new row with no webhookSecret genuinely has nothing to keep, so
//     // it's explicitly null rather than left undefined.
//     if (data.webhookSecret) {
//       updates.webhookSecretEncrypted = encryptSecret(data.webhookSecret);
//     } else if (!existing) {
//       updates.webhookSecretEncrypted = null;
//     }

//     const config = existing
//       ? await existing.update(updates)
//       : await PaymentGatewayConfig.create({
//           tenantId,
//           gateway: data.gateway,
//           environment: data.environment,
//           ...updates,
//         } as any);

//     return {
//       gateway: config.gateway,
//       environment: config.environment,
//       clientId: config.clientId,
//       hasWebhookSecret: !!config.webhookSecretEncrypted,
//     };
//   }

//   private toProfileSummary(tenant: Tenant) {
//     return {
//       id: tenant.id,
//       name: tenant.name,
//       plan: tenant.plan,
//       status: tenant.status,
//       gstin: tenant.gstin,
//       gstRate: tenant.gstRate,
//       logoUrl: tenant.logoUrl,
//       supportPhone: tenant.supportPhone,
//       supportEmail: tenant.supportEmail,
//       tagline: tenant.tagline,
//       primaryColor: tenant.primaryColor,
//     };
//   }
// }
// export default new TenantSettingsService();

// // // // // import Tenant from "../db/models/tenant";
// // // // // import { BadRequestError, NotFoundError } from "../utils/errors/app.error";
// // // // // import {
// // // // //   UpdateReissueFeeDTO,
// // // // //   UpdateTenantProfileDTO,
// // // // // } from "../dto/tenantSettings.dto";

// // // // // class TenantSettingsService {
// // // // //   async getReissueFee(tenantId: string) {
// // // // //     const tenant = await Tenant.findByPk(tenantId);
// // // // //     if (!tenant) throw new NotFoundError("Tenant not found");
// // // // //     return { cardReissueFee: tenant.cardReissueFee };
// // // // //   }

// // // // //   async updateReissueFee(tenantId: string, data: UpdateReissueFeeDTO) {
// // // // //     const tenant = await Tenant.findByPk(tenantId);
// // // // //     if (!tenant) throw new NotFoundError("Tenant not found");
// // // // //     await tenant.update({ cardReissueFee: data.cardReissueFee.toFixed(2) });
// // // // //     return { cardReissueFee: tenant.cardReissueFee };
// // // // //   }

// // // // //   async getProfile(tenantId: string) {
// // // // //     const tenant = await Tenant.findByPk(tenantId);
// // // // //     if (!tenant) throw new NotFoundError("Tenant not found");
// // // // //     return this.toProfileSummary(tenant);
// // // // //   }

// // // // //   // NEW - powers the "your subscription expires in N days" banner on
// // // // //   // the tenant's own dashboard. Internal (platform owner's own)
// // // // //   // tenants always get isExpiringSoon: false - they're never billed,
// // // // //   // so there's nothing to warn them about.
// // // // //   async getSubscriptionStatus(tenantId: string) {
// // // // //     const tenant = await Tenant.findByPk(tenantId);
// // // // //     if (!tenant) throw new NotFoundError("Tenant not found");

// // // // //     if (tenant.isInternal || !tenant.subscriptionExpiresAt) {
// // // // //       return {
// // // // //         subscriptionExpiresAt: null,
// // // // //         daysRemaining: null,
// // // // //         isExpiringSoon: false,
// // // // //         isExpired: false,
// // // // //       };
// // // // //     }

// // // // //     const now = new Date();
// // // // //     const daysRemaining = Math.ceil(
// // // // //       (tenant.subscriptionExpiresAt.getTime() - now.getTime()) /
// // // // //         (24 * 60 * 60 * 1000),
// // // // //     );

// // // // //     return {
// // // // //       subscriptionExpiresAt: tenant.subscriptionExpiresAt,
// // // // //       daysRemaining,
// // // // //       isExpiringSoon: daysRemaining <= 7 && daysRemaining >= 0,
// // // // //       isExpired: daysRemaining < 0,
// // // // //     };
// // // // //   }

// // // // //   async updateProfile(tenantId: string, data: UpdateTenantProfileDTO) {
// // // // //     const tenant = await Tenant.findByPk(tenantId);
// // // // //     if (!tenant) throw new NotFoundError("Tenant not found");

// // // // //     const updates: any = {};
// // // // //     if (data.name !== undefined) updates.name = data.name;
// // // // //     if (data.gstin !== undefined) updates.gstin = data.gstin;
// // // // //     if (data.gstRate !== undefined) updates.gstRate = data.gstRate.toFixed(2);
// // // // //     if (data.logoUrl !== undefined) updates.logoUrl = data.logoUrl;
// // // // //     if (data.supportPhone !== undefined)
// // // // //       updates.supportPhone = data.supportPhone;
// // // // //     if (data.supportEmail !== undefined)
// // // // //       updates.supportEmail = data.supportEmail;
// // // // //     if (data.tagline !== undefined) updates.tagline = data.tagline;
// // // // //     if (data.primaryColor !== undefined)
// // // // //       updates.primaryColor = data.primaryColor;

// // // // //     await tenant.update(updates);
// // // // //     return this.toProfileSummary(tenant);
// // // // //   }
// // // // //   // NEW - login_logs retention, tenant's own choice. Clamped 30-365
// // // // //   // days server-side (not just at the DTO/validation layer) so a
// // // // //   // direct API call can't bypass sane bounds either - too short
// // // // //   // genuinely defeats the audit trail's purpose, too long lets the
// // // // //   // table grow without limit.
// // // // //   async getLoginLogRetention(tenantId: string) {
// // // // //     const tenant = await Tenant.findByPk(tenantId);
// // // // //     if (!tenant) throw new NotFoundError("Tenant not found");
// // // // //     return { loginLogRetentionDays: tenant.loginLogRetentionDays };
// // // // //   }

// // // // //   async updateLoginLogRetention(tenantId: string, days: number) {
// // // // //     if (!Number.isInteger(days) || days < 30 || days > 365) {
// // // // //       throw new BadRequestError(
// // // // //         "Retention must be an integer between 30 and 365 days",
// // // // //       );
// // // // //     }
// // // // //     const tenant = await Tenant.findByPk(tenantId);
// // // // //     if (!tenant) throw new NotFoundError("Tenant not found");
// // // // //     await tenant.update({ loginLogRetentionDays: days });
// // // // //     return { loginLogRetentionDays: tenant.loginLogRetentionDays };
// // // // //   }
// // // // //   private toProfileSummary(tenant: Tenant) {
// // // // //     return {
// // // // //       id: tenant.id,
// // // // //       name: tenant.name,
// // // // //       plan: tenant.plan,
// // // // //       status: tenant.status,
// // // // //       gstin: tenant.gstin,
// // // // //       gstRate: tenant.gstRate,
// // // // //       logoUrl: tenant.logoUrl,
// // // // //       supportPhone: tenant.supportPhone,
// // // // //       supportEmail: tenant.supportEmail,
// // // // //       tagline: tenant.tagline,
// // // // //       primaryColor: tenant.primaryColor,
// // // // //     };
// // // // //   }
// // // // // }
// // // // // export default new TenantSettingsService();

// // // // import Tenant from "../db/models/tenant";
// // // // import PaymentGatewayConfig from "../db/models/paymentGatewayConfig";
// // // // import { encryptSecret } from "../utils/crypto.util";
// // // // import { BadRequestError, NotFoundError } from "../utils/errors/app.error";
// // // // import {
// // // //   UpdateReissueFeeDTO,
// // // //   UpdateTenantProfileDTO,
// // // //   SetPaymentGatewayConfigDTO,
// // // // } from "../dto/tenantSettings.dto";

// // // // class TenantSettingsService {
// // // //   async getReissueFee(tenantId: string) {
// // // //     const tenant = await Tenant.findByPk(tenantId);
// // // //     if (!tenant) throw new NotFoundError("Tenant not found");
// // // //     return { cardReissueFee: tenant.cardReissueFee };
// // // //   }

// // // //   async updateReissueFee(tenantId: string, data: UpdateReissueFeeDTO) {
// // // //     const tenant = await Tenant.findByPk(tenantId);
// // // //     if (!tenant) throw new NotFoundError("Tenant not found");
// // // //     await tenant.update({ cardReissueFee: data.cardReissueFee.toFixed(2) });
// // // //     return { cardReissueFee: tenant.cardReissueFee };
// // // //   }

// // // //   async getProfile(tenantId: string) {
// // // //     const tenant = await Tenant.findByPk(tenantId);
// // // //     if (!tenant) throw new NotFoundError("Tenant not found");
// // // //     return this.toProfileSummary(tenant);
// // // //   }

// // // //   // NEW - powers the "your subscription expires in N days" banner on
// // // //   // the tenant's own dashboard. Internal (platform owner's own)
// // // //   // tenants always get isExpiringSoon: false - they're never billed,
// // // //   // so there's nothing to warn them about.
// // // //   async getSubscriptionStatus(tenantId: string) {
// // // //     const tenant = await Tenant.findByPk(tenantId);
// // // //     if (!tenant) throw new NotFoundError("Tenant not found");

// // // //     if (tenant.isInternal || !tenant.subscriptionExpiresAt) {
// // // //       return {
// // // //         subscriptionExpiresAt: null,
// // // //         daysRemaining: null,
// // // //         isExpiringSoon: false,
// // // //         isExpired: false,
// // // //       };
// // // //     }

// // // //     const now = new Date();
// // // //     const daysRemaining = Math.ceil(
// // // //       (tenant.subscriptionExpiresAt.getTime() - now.getTime()) /
// // // //         (24 * 60 * 60 * 1000),
// // // //     );

// // // //     return {
// // // //       subscriptionExpiresAt: tenant.subscriptionExpiresAt,
// // // //       daysRemaining,
// // // //       isExpiringSoon: daysRemaining <= 7 && daysRemaining >= 0,
// // // //       isExpired: daysRemaining < 0,
// // // //     };
// // // //   }

// // // //   async updateProfile(tenantId: string, data: UpdateTenantProfileDTO) {
// // // //     const tenant = await Tenant.findByPk(tenantId);
// // // //     if (!tenant) throw new NotFoundError("Tenant not found");

// // // //     const updates: any = {};
// // // //     if (data.name !== undefined) updates.name = data.name;
// // // //     if (data.gstin !== undefined) updates.gstin = data.gstin;
// // // //     if (data.gstRate !== undefined) updates.gstRate = data.gstRate.toFixed(2);
// // // //     if (data.logoUrl !== undefined) updates.logoUrl = data.logoUrl;
// // // //     if (data.supportPhone !== undefined)
// // // //       updates.supportPhone = data.supportPhone;
// // // //     if (data.supportEmail !== undefined)
// // // //       updates.supportEmail = data.supportEmail;
// // // //     if (data.tagline !== undefined) updates.tagline = data.tagline;
// // // //     if (data.primaryColor !== undefined)
// // // //       updates.primaryColor = data.primaryColor;

// // // //     await tenant.update(updates);
// // // //     return this.toProfileSummary(tenant);
// // // //   }
// // // //   // NEW - login_logs retention, tenant's own choice. Clamped 30-365
// // // //   // days server-side (not just at the DTO/validation layer) so a
// // // //   // direct API call can't bypass sane bounds either - too short
// // // //   // genuinely defeats the audit trail's purpose, too long lets the
// // // //   // table grow without limit.
// // // //   async getLoginLogRetention(tenantId: string) {
// // // //     const tenant = await Tenant.findByPk(tenantId);
// // // //     if (!tenant) throw new NotFoundError("Tenant not found");
// // // //     return { loginLogRetentionDays: tenant.loginLogRetentionDays };
// // // //   }

// // // //   async updateLoginLogRetention(tenantId: string, days: number) {
// // // //     if (!Number.isInteger(days) || days < 30 || days > 365) {
// // // //       throw new BadRequestError(
// // // //         "Retention must be an integer between 30 and 365 days",
// // // //       );
// // // //     }
// // // //     const tenant = await Tenant.findByPk(tenantId);
// // // //     if (!tenant) throw new NotFoundError("Tenant not found");
// // // //     await tenant.update({ loginLogRetentionDays: days });
// // // //     return { loginLogRetentionDays: tenant.loginLogRetentionDays };
// // // //   }
// // // //   // Returns which gateway/environment is active, and the key_id
// // // //   // (clientId) for visual confirmation ("yes, this is the right
// // // //   // account") - NEVER the secret itself, not even masked. If you
// // // //   // genuinely need to check the secret is right, regenerate it and
// // // //   // set it again; this endpoint is write-only for anything sensitive
// // // //   // on purpose.
// // // //   async getPaymentGatewayConfig(tenantId: string) {
// // // //     const config = await PaymentGatewayConfig.findOne({
// // // //       where: { tenantId, isActive: true },
// // // //     });
// // // //     if (!config) return null;
// // // //     return {
// // // //       gateway: config.gateway,
// // // //       environment: config.environment,
// // // //       clientId: config.clientId,
// // // //       hasWebhookSecret: !!config.webhookSecretEncrypted,
// // // //     };
// // // //   }

// // // //   // Sets (or replaces) this tenant's active gateway config. Secrets
// // // //   // are encrypted here, at the very first point they're received -
// // // //   // they are NEVER written to the database in plaintext, and never
// // // //   // logged (don't add a console.log of `data` anywhere near this
// // // //   // function). Any OTHER row for this tenant+environment is
// // // //   // deactivated in the same breath, so createRechargeOrder's
// // // //   // `isActive: true` lookup (payment.service.ts) can never find two
// // // //   // active rows and accidentally pick the wrong one.
// // // //   async setPaymentGatewayConfig(
// // // //     tenantId: string,
// // // //     data: SetPaymentGatewayConfigDTO,
// // // //   ) {
// // // //     await PaymentGatewayConfig.update(
// // // //       { isActive: false },
// // // //       { where: { tenantId, environment: data.environment, isActive: true } },
// // // //     );

// // // //     const config = await PaymentGatewayConfig.create({
// // // //       tenantId,
// // // //       gateway: data.gateway,
// // // //       environment: data.environment,
// // // //       clientId: data.keyId,
// // // //       clientSecretEncrypted: encryptSecret(data.keySecret),
// // // //       webhookSecretEncrypted: data.webhookSecret
// // // //         ? encryptSecret(data.webhookSecret)
// // // //         : null,
// // // //       isActive: true,
// // // //     } as any);

// // // //     return {
// // // //       gateway: config.gateway,
// // // //       environment: config.environment,
// // // //       clientId: config.clientId,
// // // //       hasWebhookSecret: !!config.webhookSecretEncrypted,
// // // //     };
// // // //   }

// // // //   private toProfileSummary(tenant: Tenant) {
// // // //     return {
// // // //       id: tenant.id,
// // // //       name: tenant.name,
// // // //       plan: tenant.plan,
// // // //       status: tenant.status,
// // // //       gstin: tenant.gstin,
// // // //       gstRate: tenant.gstRate,
// // // //       logoUrl: tenant.logoUrl,
// // // //       supportPhone: tenant.supportPhone,
// // // //       supportEmail: tenant.supportEmail,
// // // //       tagline: tenant.tagline,
// // // //       primaryColor: tenant.primaryColor,
// // // //     };
// // // //   }
// // // // }
// // // // export default new TenantSettingsService();

// // // import Tenant from "../db/models/tenant";
// // // import PaymentGatewayConfig from "../db/models/paymentGatewayConfig";
// // // import { encryptSecret } from "../utils/crypto.util";
// // // import { BadRequestError, NotFoundError } from "../utils/errors/app.error";
// // // import {
// // //   UpdateReissueFeeDTO,
// // //   UpdateTenantProfileDTO,
// // //   SetPaymentGatewayConfigDTO,
// // // } from "../dto/tenantSettings.dto";

// // // class TenantSettingsService {
// // //   async getReissueFee(tenantId: string) {
// // //     const tenant = await Tenant.findByPk(tenantId);
// // //     if (!tenant) throw new NotFoundError("Tenant not found");
// // //     return { cardReissueFee: tenant.cardReissueFee };
// // //   }

// // //   async updateReissueFee(tenantId: string, data: UpdateReissueFeeDTO) {
// // //     const tenant = await Tenant.findByPk(tenantId);
// // //     if (!tenant) throw new NotFoundError("Tenant not found");
// // //     await tenant.update({ cardReissueFee: data.cardReissueFee.toFixed(2) });
// // //     return { cardReissueFee: tenant.cardReissueFee };
// // //   }

// // //   async getProfile(tenantId: string) {
// // //     const tenant = await Tenant.findByPk(tenantId);
// // //     if (!tenant) throw new NotFoundError("Tenant not found");
// // //     return this.toProfileSummary(tenant);
// // //   }

// // //   // NEW - powers the "your subscription expires in N days" banner on
// // //   // the tenant's own dashboard. Internal (platform owner's own)
// // //   // tenants always get isExpiringSoon: false - they're never billed,
// // //   // so there's nothing to warn them about.
// // //   async getSubscriptionStatus(tenantId: string) {
// // //     const tenant = await Tenant.findByPk(tenantId);
// // //     if (!tenant) throw new NotFoundError("Tenant not found");

// // //     if (tenant.isInternal || !tenant.subscriptionExpiresAt) {
// // //       return {
// // //         subscriptionExpiresAt: null,
// // //         daysRemaining: null,
// // //         isExpiringSoon: false,
// // //         isExpired: false,
// // //       };
// // //     }

// // //     const now = new Date();
// // //     const daysRemaining = Math.ceil(
// // //       (tenant.subscriptionExpiresAt.getTime() - now.getTime()) /
// // //         (24 * 60 * 60 * 1000),
// // //     );

// // //     return {
// // //       subscriptionExpiresAt: tenant.subscriptionExpiresAt,
// // //       daysRemaining,
// // //       isExpiringSoon: daysRemaining <= 7 && daysRemaining >= 0,
// // //       isExpired: daysRemaining < 0,
// // //     };
// // //   }

// // //   async updateProfile(tenantId: string, data: UpdateTenantProfileDTO) {
// // //     const tenant = await Tenant.findByPk(tenantId);
// // //     if (!tenant) throw new NotFoundError("Tenant not found");

// // //     const updates: any = {};
// // //     if (data.name !== undefined) updates.name = data.name;
// // //     if (data.gstin !== undefined) updates.gstin = data.gstin;
// // //     if (data.gstRate !== undefined) updates.gstRate = data.gstRate.toFixed(2);
// // //     if (data.logoUrl !== undefined) updates.logoUrl = data.logoUrl;
// // //     if (data.supportPhone !== undefined)
// // //       updates.supportPhone = data.supportPhone;
// // //     if (data.supportEmail !== undefined)
// // //       updates.supportEmail = data.supportEmail;
// // //     if (data.tagline !== undefined) updates.tagline = data.tagline;
// // //     if (data.primaryColor !== undefined)
// // //       updates.primaryColor = data.primaryColor;

// // //     await tenant.update(updates);
// // //     return this.toProfileSummary(tenant);
// // //   }
// // //   // NEW - login_logs retention, tenant's own choice. Clamped 30-365
// // //   // days server-side (not just at the DTO/validation layer) so a
// // //   // direct API call can't bypass sane bounds either - too short
// // //   // genuinely defeats the audit trail's purpose, too long lets the
// // //   // table grow without limit.
// // //   async getLoginLogRetention(tenantId: string) {
// // //     const tenant = await Tenant.findByPk(tenantId);
// // //     if (!tenant) throw new NotFoundError("Tenant not found");
// // //     return { loginLogRetentionDays: tenant.loginLogRetentionDays };
// // //   }

// // //   async updateLoginLogRetention(tenantId: string, days: number) {
// // //     if (!Number.isInteger(days) || days < 30 || days > 365) {
// // //       throw new BadRequestError(
// // //         "Retention must be an integer between 30 and 365 days",
// // //       );
// // //     }
// // //     const tenant = await Tenant.findByPk(tenantId);
// // //     if (!tenant) throw new NotFoundError("Tenant not found");
// // //     await tenant.update({ loginLogRetentionDays: days });
// // //     return { loginLogRetentionDays: tenant.loginLogRetentionDays };
// // //   }
// // //   // Returns which gateway/environment is active, and the key_id
// // //   // (clientId) for visual confirmation ("yes, this is the right
// // //   // account") - NEVER the secret itself, not even masked. If you
// // //   // genuinely need to check the secret is right, regenerate it and
// // //   // set it again; this endpoint is write-only for anything sensitive
// // //   // on purpose.
// // //   async getPaymentGatewayConfig(tenantId: string) {
// // //     // order: createdAt DESC - same defensive reasoning as the
// // //     // identical lookup in payment.service.ts's createRechargeOrder:
// // //     // if more than one row is ever active at once (the exact bug
// // //     // setPaymentGatewayConfig's fix above prevents going forward),
// // //     // this shows whichever was saved MOST RECENTLY, matching what
// // //     // someone looking at the Settings page would actually expect to
// // //     // see as "currently active."
// // //     const config = await PaymentGatewayConfig.findOne({
// // //       where: { tenantId, isActive: true },
// // //       order: [["createdAt", "DESC"]],
// // //     });
// // //     if (!config) return null;
// // //     return {
// // //       gateway: config.gateway,
// // //       environment: config.environment,
// // //       clientId: config.clientId,
// // //       hasWebhookSecret: !!config.webhookSecretEncrypted,
// // //     };
// // //   }

// // //   // Sets (or replaces) this tenant's active gateway config. Secrets
// // //   // are encrypted here, at the very first point they're received -
// // //   // they are NEVER written to the database in plaintext, and never
// // //   // logged (don't add a console.log of `data` anywhere near this
// // //   // function). Any OTHER row for this tenant+environment is
// // //   // deactivated in the same breath, so createRechargeOrder's
// // //   // `isActive: true` lookup (payment.service.ts) can never find two
// // //   // active rows and accidentally pick the wrong one.
// // //   async setPaymentGatewayConfig(
// // //     tenantId: string,
// // //     data: SetPaymentGatewayConfigDTO,
// // //   ) {
// // //     // FIXED - was scoped to `environment: data.environment`, which
// // //     // only deactivated OTHER rows in the SAME environment. Switching
// // //     // from sandbox to production left the old sandbox row still
// // //     // isActive: true, so the tenant ended up with TWO active rows at
// // //     // once - getPaymentGatewayConfig's findOne({ isActive: true })
// // //     // (and, far more seriously, createRechargeOrder's identical
// // //     // lookup when a REAL recharge happens) would then return
// // //     // whichever row the database happened to return first, not
// // //     // necessarily the one just saved. "Exactly one active config per
// // //     // tenant" is the invariant this whole payment system is built on
// // //     // (see the comment on that same findOne in payment.service.ts) -
// // //     // deactivating by tenantId alone, with NO environment filter, is
// // //     // what actually guarantees it: every other row for this tenant,
// // //     // sandbox or production, is turned off the moment a new one is
// // //     // activated.
// // //     await PaymentGatewayConfig.update(
// // //       { isActive: false },
// // //       { where: { tenantId, isActive: true } },
// // //     );

// // //     const config = await PaymentGatewayConfig.create({
// // //       tenantId,
// // //       gateway: data.gateway,
// // //       environment: data.environment,
// // //       clientId: data.keyId,
// // //       clientSecretEncrypted: encryptSecret(data.keySecret),
// // //       webhookSecretEncrypted: data.webhookSecret
// // //         ? encryptSecret(data.webhookSecret)
// // //         : null,
// // //       isActive: true,
// // //     } as any);

// // //     return {
// // //       gateway: config.gateway,
// // //       environment: config.environment,
// // //       clientId: config.clientId,
// // //       hasWebhookSecret: !!config.webhookSecretEncrypted,
// // //     };
// // //   }

// // //   private toProfileSummary(tenant: Tenant) {
// // //     return {
// // //       id: tenant.id,
// // //       name: tenant.name,
// // //       plan: tenant.plan,
// // //       status: tenant.status,
// // //       gstin: tenant.gstin,
// // //       gstRate: tenant.gstRate,
// // //       logoUrl: tenant.logoUrl,
// // //       supportPhone: tenant.supportPhone,
// // //       supportEmail: tenant.supportEmail,
// // //       tagline: tenant.tagline,
// // //       primaryColor: tenant.primaryColor,
// // //     };
// // //   }
// // // }
// // // export default new TenantSettingsService();

// // import Tenant from "../db/models/tenant";
// // import PaymentGatewayConfig from "../db/models/paymentGatewayConfig";
// // import { encryptSecret } from "../utils/crypto.util";
// // import { BadRequestError, NotFoundError } from "../utils/errors/app.error";
// // import {
// //   UpdateReissueFeeDTO,
// //   UpdateTenantProfileDTO,
// //   SetPaymentGatewayConfigDTO,
// // } from "../dto/tenantSettings.dto";

// // class TenantSettingsService {
// //   async getReissueFee(tenantId: string) {
// //     const tenant = await Tenant.findByPk(tenantId);
// //     if (!tenant) throw new NotFoundError("Tenant not found");
// //     return { cardReissueFee: tenant.cardReissueFee };
// //   }

// //   async updateReissueFee(tenantId: string, data: UpdateReissueFeeDTO) {
// //     const tenant = await Tenant.findByPk(tenantId);
// //     if (!tenant) throw new NotFoundError("Tenant not found");
// //     await tenant.update({ cardReissueFee: data.cardReissueFee.toFixed(2) });
// //     return { cardReissueFee: tenant.cardReissueFee };
// //   }

// //   async getProfile(tenantId: string) {
// //     const tenant = await Tenant.findByPk(tenantId);
// //     if (!tenant) throw new NotFoundError("Tenant not found");
// //     return this.toProfileSummary(tenant);
// //   }

// //   // NEW - powers the "your subscription expires in N days" banner on
// //   // the tenant's own dashboard. Internal (platform owner's own)
// //   // tenants always get isExpiringSoon: false - they're never billed,
// //   // so there's nothing to warn them about.
// //   async getSubscriptionStatus(tenantId: string) {
// //     const tenant = await Tenant.findByPk(tenantId);
// //     if (!tenant) throw new NotFoundError("Tenant not found");

// //     if (tenant.isInternal || !tenant.subscriptionExpiresAt) {
// //       return {
// //         subscriptionExpiresAt: null,
// //         daysRemaining: null,
// //         isExpiringSoon: false,
// //         isExpired: false,
// //       };
// //     }

// //     const now = new Date();
// //     const daysRemaining = Math.ceil(
// //       (tenant.subscriptionExpiresAt.getTime() - now.getTime()) /
// //         (24 * 60 * 60 * 1000),
// //     );

// //     return {
// //       subscriptionExpiresAt: tenant.subscriptionExpiresAt,
// //       daysRemaining,
// //       isExpiringSoon: daysRemaining <= 7 && daysRemaining >= 0,
// //       isExpired: daysRemaining < 0,
// //     };
// //   }

// //   async updateProfile(tenantId: string, data: UpdateTenantProfileDTO) {
// //     const tenant = await Tenant.findByPk(tenantId);
// //     if (!tenant) throw new NotFoundError("Tenant not found");

// //     const updates: any = {};
// //     if (data.name !== undefined) updates.name = data.name;
// //     if (data.gstin !== undefined) updates.gstin = data.gstin;
// //     if (data.gstRate !== undefined) updates.gstRate = data.gstRate.toFixed(2);
// //     if (data.logoUrl !== undefined) updates.logoUrl = data.logoUrl;
// //     if (data.supportPhone !== undefined)
// //       updates.supportPhone = data.supportPhone;
// //     if (data.supportEmail !== undefined)
// //       updates.supportEmail = data.supportEmail;
// //     if (data.tagline !== undefined) updates.tagline = data.tagline;
// //     if (data.primaryColor !== undefined)
// //       updates.primaryColor = data.primaryColor;

// //     await tenant.update(updates);
// //     return this.toProfileSummary(tenant);
// //   }
// //   // NEW - login_logs retention, tenant's own choice. Clamped 30-365
// //   // days server-side (not just at the DTO/validation layer) so a
// //   // direct API call can't bypass sane bounds either - too short
// //   // genuinely defeats the audit trail's purpose, too long lets the
// //   // table grow without limit.
// //   async getLoginLogRetention(tenantId: string) {
// //     const tenant = await Tenant.findByPk(tenantId);
// //     if (!tenant) throw new NotFoundError("Tenant not found");
// //     return { loginLogRetentionDays: tenant.loginLogRetentionDays };
// //   }

// //   async updateLoginLogRetention(tenantId: string, days: number) {
// //     if (!Number.isInteger(days) || days < 30 || days > 365) {
// //       throw new BadRequestError(
// //         "Retention must be an integer between 30 and 365 days",
// //       );
// //     }
// //     const tenant = await Tenant.findByPk(tenantId);
// //     if (!tenant) throw new NotFoundError("Tenant not found");
// //     await tenant.update({ loginLogRetentionDays: days });
// //     return { loginLogRetentionDays: tenant.loginLogRetentionDays };
// //   }
// //   // Returns which gateway/environment is active, and the key_id
// //   // (clientId) for visual confirmation ("yes, this is the right
// //   // account") - NEVER the secret itself, not even masked. If you
// //   // genuinely need to check the secret is right, regenerate it and
// //   // set it again; this endpoint is write-only for anything sensitive
// //   // on purpose.
// //   async getPaymentGatewayConfig(tenantId: string) {
// //     // order: createdAt DESC - same defensive reasoning as the
// //     // identical lookup in payment.service.ts's createRechargeOrder:
// //     // if more than one row is ever active at once (the exact bug
// //     // setPaymentGatewayConfig's fix above prevents going forward),
// //     // this shows whichever was saved MOST RECENTLY, matching what
// //     // someone looking at the Settings page would actually expect to
// //     // see as "currently active."
// //     const config = await PaymentGatewayConfig.findOne({
// //       where: { tenantId, isActive: true },
// //       order: [["createdAt", "DESC"]],
// //     });
// //     if (!config) return null;
// //     return {
// //       gateway: config.gateway,
// //       environment: config.environment,
// //       clientId: config.clientId,
// //       hasWebhookSecret: !!config.webhookSecretEncrypted,
// //       // NEW - "when was this last changed", same thing a firmware
// //       // version card shows. Timestamps only, never the secrets
// //       // themselves - nothing new is exposed here, just visibility
// //       // into WHEN the config currently in use was saved.
// //       activatedAt: config.createdAt,
// //       updatedAt: config.updatedAt,
// //     };
// //   }

// //   // Sets (or replaces) this tenant's active gateway config. Secrets
// //   // are encrypted here, at the very first point they're received -
// //   // they are NEVER written to the database in plaintext, and never
// //   // logged (don't add a console.log of `data` anywhere near this
// //   // function). Any OTHER row for this tenant+environment is
// //   // deactivated in the same breath, so createRechargeOrder's
// //   // `isActive: true` lookup (payment.service.ts) can never find two
// //   // active rows and accidentally pick the wrong one.
// //   async setPaymentGatewayConfig(
// //     tenantId: string,
// //     data: SetPaymentGatewayConfigDTO,
// //   ) {
// //     // FIXED - was scoped to `environment: data.environment`, which
// //     // only deactivated OTHER rows in the SAME environment. Switching
// //     // from sandbox to production left the old sandbox row still
// //     // isActive: true, so the tenant ended up with TWO active rows at
// //     // once - getPaymentGatewayConfig's findOne({ isActive: true })
// //     // (and, far more seriously, createRechargeOrder's identical
// //     // lookup when a REAL recharge happens) would then return
// //     // whichever row the database happened to return first, not
// //     // necessarily the one just saved. "Exactly one active config per
// //     // tenant" is the invariant this whole payment system is built on
// //     // (see the comment on that same findOne in payment.service.ts) -
// //     // deactivating by tenantId alone, with NO environment filter, is
// //     // what actually guarantees it: every other row for this tenant,
// //     // sandbox or production, is turned off the moment a new one is
// //     // activated.
// //     await PaymentGatewayConfig.update(
// //       { isActive: false },
// //       { where: { tenantId, isActive: true } },
// //     );

// //     const config = await PaymentGatewayConfig.create({
// //       tenantId,
// //       gateway: data.gateway,
// //       environment: data.environment,
// //       clientId: data.keyId,
// //       clientSecretEncrypted: encryptSecret(data.keySecret),
// //       webhookSecretEncrypted: data.webhookSecret
// //         ? encryptSecret(data.webhookSecret)
// //         : null,
// //       isActive: true,
// //     } as any);

// //     return {
// //       gateway: config.gateway,
// //       environment: config.environment,
// //       clientId: config.clientId,
// //       hasWebhookSecret: !!config.webhookSecretEncrypted,
// //     };
// //   }

// //   private toProfileSummary(tenant: Tenant) {
// //     return {
// //       id: tenant.id,
// //       name: tenant.name,
// //       plan: tenant.plan,
// //       status: tenant.status,
// //       gstin: tenant.gstin,
// //       gstRate: tenant.gstRate,
// //       logoUrl: tenant.logoUrl,
// //       supportPhone: tenant.supportPhone,
// //       supportEmail: tenant.supportEmail,
// //       tagline: tenant.tagline,
// //       primaryColor: tenant.primaryColor,
// //     };
// //   }
// // }
// // export default new TenantSettingsService();

// import Tenant from "../db/models/tenant";
// import PaymentGatewayConfig from "../db/models/paymentGatewayConfig";
// import { encryptSecret } from "../utils/crypto.util";
// import { BadRequestError, NotFoundError } from "../utils/errors/app.error";
// import {
//   UpdateReissueFeeDTO,
//   UpdateTenantProfileDTO,
//   SetPaymentGatewayConfigDTO,
// } from "../dto/tenantSettings.dto";

// class TenantSettingsService {
//   async getReissueFee(tenantId: string) {
//     const tenant = await Tenant.findByPk(tenantId);
//     if (!tenant) throw new NotFoundError("Tenant not found");
//     return { cardReissueFee: tenant.cardReissueFee };
//   }

//   async updateReissueFee(tenantId: string, data: UpdateReissueFeeDTO) {
//     const tenant = await Tenant.findByPk(tenantId);
//     if (!tenant) throw new NotFoundError("Tenant not found");
//     await tenant.update({ cardReissueFee: data.cardReissueFee.toFixed(2) });
//     return { cardReissueFee: tenant.cardReissueFee };
//   }

//   async getProfile(tenantId: string) {
//     const tenant = await Tenant.findByPk(tenantId);
//     if (!tenant) throw new NotFoundError("Tenant not found");
//     return this.toProfileSummary(tenant);
//   }

//   // NEW - powers the "your subscription expires in N days" banner on
//   // the tenant's own dashboard. Internal (platform owner's own)
//   // tenants always get isExpiringSoon: false - they're never billed,
//   // so there's nothing to warn them about.
//   async getSubscriptionStatus(tenantId: string) {
//     const tenant = await Tenant.findByPk(tenantId);
//     if (!tenant) throw new NotFoundError("Tenant not found");

//     if (tenant.isInternal || !tenant.subscriptionExpiresAt) {
//       return {
//         subscriptionExpiresAt: null,
//         daysRemaining: null,
//         isExpiringSoon: false,
//         isExpired: false,
//       };
//     }

//     const now = new Date();
//     const daysRemaining = Math.ceil(
//       (tenant.subscriptionExpiresAt.getTime() - now.getTime()) /
//         (24 * 60 * 60 * 1000),
//     );

//     return {
//       subscriptionExpiresAt: tenant.subscriptionExpiresAt,
//       daysRemaining,
//       isExpiringSoon: daysRemaining <= 7 && daysRemaining >= 0,
//       isExpired: daysRemaining < 0,
//     };
//   }

//   async updateProfile(tenantId: string, data: UpdateTenantProfileDTO) {
//     const tenant = await Tenant.findByPk(tenantId);
//     if (!tenant) throw new NotFoundError("Tenant not found");

//     const updates: any = {};
//     if (data.name !== undefined) updates.name = data.name;
//     if (data.gstin !== undefined) updates.gstin = data.gstin;
//     if (data.gstRate !== undefined) updates.gstRate = data.gstRate.toFixed(2);
//     if (data.logoUrl !== undefined) updates.logoUrl = data.logoUrl;
//     if (data.supportPhone !== undefined)
//       updates.supportPhone = data.supportPhone;
//     if (data.supportEmail !== undefined)
//       updates.supportEmail = data.supportEmail;
//     if (data.tagline !== undefined) updates.tagline = data.tagline;
//     if (data.primaryColor !== undefined)
//       updates.primaryColor = data.primaryColor;

//     await tenant.update(updates);
//     return this.toProfileSummary(tenant);
//   }
//   // NEW - login_logs retention, tenant's own choice. Clamped 30-365
//   // days server-side (not just at the DTO/validation layer) so a
//   // direct API call can't bypass sane bounds either - too short
//   // genuinely defeats the audit trail's purpose, too long lets the
//   // table grow without limit.
//   async getLoginLogRetention(tenantId: string) {
//     const tenant = await Tenant.findByPk(tenantId);
//     if (!tenant) throw new NotFoundError("Tenant not found");
//     return { loginLogRetentionDays: tenant.loginLogRetentionDays };
//   }

//   async updateLoginLogRetention(tenantId: string, days: number) {
//     if (!Number.isInteger(days) || days < 30 || days > 365) {
//       throw new BadRequestError(
//         "Retention must be an integer between 30 and 365 days",
//       );
//     }
//     const tenant = await Tenant.findByPk(tenantId);
//     if (!tenant) throw new NotFoundError("Tenant not found");
//     await tenant.update({ loginLogRetentionDays: days });
//     return { loginLogRetentionDays: tenant.loginLogRetentionDays };
//   }
//   // Returns which gateway/environment is active, and the key_id
//   // (clientId) for visual confirmation ("yes, this is the right
//   // account") - NEVER the secret itself, not even masked. If you
//   // genuinely need to check the secret is right, regenerate it and
//   // set it again; this endpoint is write-only for anything sensitive
//   // on purpose.
//   async getPaymentGatewayConfig(tenantId: string) {
//     // order: createdAt DESC - same defensive reasoning as the
//     // identical lookup in payment.service.ts's createRechargeOrder:
//     // if more than one row is ever active at once (the exact bug
//     // setPaymentGatewayConfig's fix above prevents going forward),
//     // this shows whichever was saved MOST RECENTLY, matching what
//     // someone looking at the Settings page would actually expect to
//     // see as "currently active."
//     const config = await PaymentGatewayConfig.findOne({
//       where: { tenantId, isActive: true },
//       order: [["createdAt", "DESC"]],
//     });
//     if (!config) return null;
//     return {
//       gateway: config.gateway,
//       environment: config.environment,
//       clientId: config.clientId,
//       hasWebhookSecret: !!config.webhookSecretEncrypted,
//       // NEW - "when was this last changed", same thing a firmware
//       // version card shows. Timestamps only, never the secrets
//       // themselves - nothing new is exposed here, just visibility
//       // into WHEN the config currently in use was saved.
//       activatedAt: config.createdAt,
//       updatedAt: config.updatedAt,
//     };
//   }

//   // Sets (or replaces) this tenant's active gateway config. Secrets
//   // are encrypted here, at the very first point they're received -
//   // they are NEVER written to the database in plaintext, and never
//   // logged (don't add a console.log of `data` anywhere near this
//   // function). Any OTHER row for this tenant+environment is
//   // deactivated in the same breath, so createRechargeOrder's
//   // `isActive: true` lookup (payment.service.ts) can never find two
//   // active rows and accidentally pick the wrong one.
//   async setPaymentGatewayConfig(
//     tenantId: string,
//     data: SetPaymentGatewayConfigDTO,
//   ) {
//     // FIXED (properly, this time) - the table has a real DB-level
//     // constraint, uq_pgc_tenant_gateway_env, UNIQUE on
//     // (tenant_id, gateway, environment) - see the 20260820111629
//     // migration. That means at most ONE ROW can ever exist for a
//     // given tenant+gateway+environment combination, active or not -
//     // a PREVIOUS version of this function called .create() on every
//     // save, which worked exactly once (the very first save for that
//     // combination) and then threw SequelizeUniqueConstraintError on
//     // every subsequent save of the SAME environment, because a row
//     // for that exact tuple already existed. The fix the table's own
//     // design was always asking for is an upsert: find the existing
//     // row for THIS tenant+gateway+environment and update it in place
//     // if found, create it only if this is genuinely the first time.
//     // Every OTHER row for this tenant (any other environment) is
//     // still deactivated below - "exactly one ACTIVE config per
//     // tenant" remains the invariant createRechargeOrder's lookup
//     // depends on; this just stops conflating that with "exactly one
//     // ROW per tenant+gateway+environment ever", which the database
//     // was already enforcing on its own.
//     await PaymentGatewayConfig.update(
//       { isActive: false },
//       { where: { tenantId, isActive: true } },
//     );

//     const existing = await PaymentGatewayConfig.findOne({
//       where: { tenantId, gateway: data.gateway, environment: data.environment },
//     });

//     const updates: any = {
//       clientId: data.keyId,
//       clientSecretEncrypted: encryptSecret(data.keySecret),
//       isActive: true,
//     };
//     // An empty/omitted webhookSecret means "keep the existing one",
//     // not "erase it" - relevant when someone resaves just the
//     // key_id/key_secret without retyping the webhook secret. A brand
//     // new row with no webhookSecret genuinely has nothing to keep, so
//     // it's explicitly null rather than left undefined.
//     if (data.webhookSecret) {
//       updates.webhookSecretEncrypted = encryptSecret(data.webhookSecret);
//     } else if (!existing) {
//       updates.webhookSecretEncrypted = null;
//     }

//     const config = existing
//       ? await existing.update(updates)
//       : await PaymentGatewayConfig.create({
//           tenantId,
//           gateway: data.gateway,
//           environment: data.environment,
//           ...updates,
//         } as any);

//     return {
//       gateway: config.gateway,
//       environment: config.environment,
//       clientId: config.clientId,
//       hasWebhookSecret: !!config.webhookSecretEncrypted,
//     };
//   }

//   private toProfileSummary(tenant: Tenant) {
//     return {
//       id: tenant.id,
//       name: tenant.name,
//       plan: tenant.plan,
//       status: tenant.status,
//       gstin: tenant.gstin,
//       gstRate: tenant.gstRate,
//       logoUrl: tenant.logoUrl,
//       supportPhone: tenant.supportPhone,
//       supportEmail: tenant.supportEmail,
//       tagline: tenant.tagline,
//       primaryColor: tenant.primaryColor,
//     };
//   }
// }
// export default new TenantSettingsService();

// // // // import Tenant from "../db/models/tenant";
// // // // import { BadRequestError, NotFoundError } from "../utils/errors/app.error";
// // // // import {
// // // //   UpdateReissueFeeDTO,
// // // //   UpdateTenantProfileDTO,
// // // // } from "../dto/tenantSettings.dto";

// // // // class TenantSettingsService {
// // // //   async getReissueFee(tenantId: string) {
// // // //     const tenant = await Tenant.findByPk(tenantId);
// // // //     if (!tenant) throw new NotFoundError("Tenant not found");
// // // //     return { cardReissueFee: tenant.cardReissueFee };
// // // //   }

// // // //   async updateReissueFee(tenantId: string, data: UpdateReissueFeeDTO) {
// // // //     const tenant = await Tenant.findByPk(tenantId);
// // // //     if (!tenant) throw new NotFoundError("Tenant not found");
// // // //     await tenant.update({ cardReissueFee: data.cardReissueFee.toFixed(2) });
// // // //     return { cardReissueFee: tenant.cardReissueFee };
// // // //   }

// // // //   async getProfile(tenantId: string) {
// // // //     const tenant = await Tenant.findByPk(tenantId);
// // // //     if (!tenant) throw new NotFoundError("Tenant not found");
// // // //     return this.toProfileSummary(tenant);
// // // //   }

// // // //   // NEW - powers the "your subscription expires in N days" banner on
// // // //   // the tenant's own dashboard. Internal (platform owner's own)
// // // //   // tenants always get isExpiringSoon: false - they're never billed,
// // // //   // so there's nothing to warn them about.
// // // //   async getSubscriptionStatus(tenantId: string) {
// // // //     const tenant = await Tenant.findByPk(tenantId);
// // // //     if (!tenant) throw new NotFoundError("Tenant not found");

// // // //     if (tenant.isInternal || !tenant.subscriptionExpiresAt) {
// // // //       return {
// // // //         subscriptionExpiresAt: null,
// // // //         daysRemaining: null,
// // // //         isExpiringSoon: false,
// // // //         isExpired: false,
// // // //       };
// // // //     }

// // // //     const now = new Date();
// // // //     const daysRemaining = Math.ceil(
// // // //       (tenant.subscriptionExpiresAt.getTime() - now.getTime()) /
// // // //         (24 * 60 * 60 * 1000),
// // // //     );

// // // //     return {
// // // //       subscriptionExpiresAt: tenant.subscriptionExpiresAt,
// // // //       daysRemaining,
// // // //       isExpiringSoon: daysRemaining <= 7 && daysRemaining >= 0,
// // // //       isExpired: daysRemaining < 0,
// // // //     };
// // // //   }

// // // //   async updateProfile(tenantId: string, data: UpdateTenantProfileDTO) {
// // // //     const tenant = await Tenant.findByPk(tenantId);
// // // //     if (!tenant) throw new NotFoundError("Tenant not found");

// // // //     const updates: any = {};
// // // //     if (data.name !== undefined) updates.name = data.name;
// // // //     if (data.gstin !== undefined) updates.gstin = data.gstin;
// // // //     if (data.gstRate !== undefined) updates.gstRate = data.gstRate.toFixed(2);
// // // //     if (data.logoUrl !== undefined) updates.logoUrl = data.logoUrl;
// // // //     if (data.supportPhone !== undefined)
// // // //       updates.supportPhone = data.supportPhone;
// // // //     if (data.supportEmail !== undefined)
// // // //       updates.supportEmail = data.supportEmail;
// // // //     if (data.tagline !== undefined) updates.tagline = data.tagline;
// // // //     if (data.primaryColor !== undefined)
// // // //       updates.primaryColor = data.primaryColor;

// // // //     await tenant.update(updates);
// // // //     return this.toProfileSummary(tenant);
// // // //   }
// // // //   // NEW - login_logs retention, tenant's own choice. Clamped 30-365
// // // //   // days server-side (not just at the DTO/validation layer) so a
// // // //   // direct API call can't bypass sane bounds either - too short
// // // //   // genuinely defeats the audit trail's purpose, too long lets the
// // // //   // table grow without limit.
// // // //   async getLoginLogRetention(tenantId: string) {
// // // //     const tenant = await Tenant.findByPk(tenantId);
// // // //     if (!tenant) throw new NotFoundError("Tenant not found");
// // // //     return { loginLogRetentionDays: tenant.loginLogRetentionDays };
// // // //   }

// // // //   async updateLoginLogRetention(tenantId: string, days: number) {
// // // //     if (!Number.isInteger(days) || days < 30 || days > 365) {
// // // //       throw new BadRequestError(
// // // //         "Retention must be an integer between 30 and 365 days",
// // // //       );
// // // //     }
// // // //     const tenant = await Tenant.findByPk(tenantId);
// // // //     if (!tenant) throw new NotFoundError("Tenant not found");
// // // //     await tenant.update({ loginLogRetentionDays: days });
// // // //     return { loginLogRetentionDays: tenant.loginLogRetentionDays };
// // // //   }
// // // //   private toProfileSummary(tenant: Tenant) {
// // // //     return {
// // // //       id: tenant.id,
// // // //       name: tenant.name,
// // // //       plan: tenant.plan,
// // // //       status: tenant.status,
// // // //       gstin: tenant.gstin,
// // // //       gstRate: tenant.gstRate,
// // // //       logoUrl: tenant.logoUrl,
// // // //       supportPhone: tenant.supportPhone,
// // // //       supportEmail: tenant.supportEmail,
// // // //       tagline: tenant.tagline,
// // // //       primaryColor: tenant.primaryColor,
// // // //     };
// // // //   }
// // // // }
// // // // export default new TenantSettingsService();

// // // import Tenant from "../db/models/tenant";
// // // import PaymentGatewayConfig from "../db/models/paymentGatewayConfig";
// // // import { encryptSecret } from "../utils/crypto.util";
// // // import { BadRequestError, NotFoundError } from "../utils/errors/app.error";
// // // import {
// // //   UpdateReissueFeeDTO,
// // //   UpdateTenantProfileDTO,
// // //   SetPaymentGatewayConfigDTO,
// // // } from "../dto/tenantSettings.dto";

// // // class TenantSettingsService {
// // //   async getReissueFee(tenantId: string) {
// // //     const tenant = await Tenant.findByPk(tenantId);
// // //     if (!tenant) throw new NotFoundError("Tenant not found");
// // //     return { cardReissueFee: tenant.cardReissueFee };
// // //   }

// // //   async updateReissueFee(tenantId: string, data: UpdateReissueFeeDTO) {
// // //     const tenant = await Tenant.findByPk(tenantId);
// // //     if (!tenant) throw new NotFoundError("Tenant not found");
// // //     await tenant.update({ cardReissueFee: data.cardReissueFee.toFixed(2) });
// // //     return { cardReissueFee: tenant.cardReissueFee };
// // //   }

// // //   async getProfile(tenantId: string) {
// // //     const tenant = await Tenant.findByPk(tenantId);
// // //     if (!tenant) throw new NotFoundError("Tenant not found");
// // //     return this.toProfileSummary(tenant);
// // //   }

// // //   // NEW - powers the "your subscription expires in N days" banner on
// // //   // the tenant's own dashboard. Internal (platform owner's own)
// // //   // tenants always get isExpiringSoon: false - they're never billed,
// // //   // so there's nothing to warn them about.
// // //   async getSubscriptionStatus(tenantId: string) {
// // //     const tenant = await Tenant.findByPk(tenantId);
// // //     if (!tenant) throw new NotFoundError("Tenant not found");

// // //     if (tenant.isInternal || !tenant.subscriptionExpiresAt) {
// // //       return {
// // //         subscriptionExpiresAt: null,
// // //         daysRemaining: null,
// // //         isExpiringSoon: false,
// // //         isExpired: false,
// // //       };
// // //     }

// // //     const now = new Date();
// // //     const daysRemaining = Math.ceil(
// // //       (tenant.subscriptionExpiresAt.getTime() - now.getTime()) /
// // //         (24 * 60 * 60 * 1000),
// // //     );

// // //     return {
// // //       subscriptionExpiresAt: tenant.subscriptionExpiresAt,
// // //       daysRemaining,
// // //       isExpiringSoon: daysRemaining <= 7 && daysRemaining >= 0,
// // //       isExpired: daysRemaining < 0,
// // //     };
// // //   }

// // //   async updateProfile(tenantId: string, data: UpdateTenantProfileDTO) {
// // //     const tenant = await Tenant.findByPk(tenantId);
// // //     if (!tenant) throw new NotFoundError("Tenant not found");

// // //     const updates: any = {};
// // //     if (data.name !== undefined) updates.name = data.name;
// // //     if (data.gstin !== undefined) updates.gstin = data.gstin;
// // //     if (data.gstRate !== undefined) updates.gstRate = data.gstRate.toFixed(2);
// // //     if (data.logoUrl !== undefined) updates.logoUrl = data.logoUrl;
// // //     if (data.supportPhone !== undefined)
// // //       updates.supportPhone = data.supportPhone;
// // //     if (data.supportEmail !== undefined)
// // //       updates.supportEmail = data.supportEmail;
// // //     if (data.tagline !== undefined) updates.tagline = data.tagline;
// // //     if (data.primaryColor !== undefined)
// // //       updates.primaryColor = data.primaryColor;

// // //     await tenant.update(updates);
// // //     return this.toProfileSummary(tenant);
// // //   }
// // //   // NEW - login_logs retention, tenant's own choice. Clamped 30-365
// // //   // days server-side (not just at the DTO/validation layer) so a
// // //   // direct API call can't bypass sane bounds either - too short
// // //   // genuinely defeats the audit trail's purpose, too long lets the
// // //   // table grow without limit.
// // //   async getLoginLogRetention(tenantId: string) {
// // //     const tenant = await Tenant.findByPk(tenantId);
// // //     if (!tenant) throw new NotFoundError("Tenant not found");
// // //     return { loginLogRetentionDays: tenant.loginLogRetentionDays };
// // //   }

// // //   async updateLoginLogRetention(tenantId: string, days: number) {
// // //     if (!Number.isInteger(days) || days < 30 || days > 365) {
// // //       throw new BadRequestError(
// // //         "Retention must be an integer between 30 and 365 days",
// // //       );
// // //     }
// // //     const tenant = await Tenant.findByPk(tenantId);
// // //     if (!tenant) throw new NotFoundError("Tenant not found");
// // //     await tenant.update({ loginLogRetentionDays: days });
// // //     return { loginLogRetentionDays: tenant.loginLogRetentionDays };
// // //   }
// // //   // Returns which gateway/environment is active, and the key_id
// // //   // (clientId) for visual confirmation ("yes, this is the right
// // //   // account") - NEVER the secret itself, not even masked. If you
// // //   // genuinely need to check the secret is right, regenerate it and
// // //   // set it again; this endpoint is write-only for anything sensitive
// // //   // on purpose.
// // //   async getPaymentGatewayConfig(tenantId: string) {
// // //     const config = await PaymentGatewayConfig.findOne({
// // //       where: { tenantId, isActive: true },
// // //     });
// // //     if (!config) return null;
// // //     return {
// // //       gateway: config.gateway,
// // //       environment: config.environment,
// // //       clientId: config.clientId,
// // //       hasWebhookSecret: !!config.webhookSecretEncrypted,
// // //     };
// // //   }

// // //   // Sets (or replaces) this tenant's active gateway config. Secrets
// // //   // are encrypted here, at the very first point they're received -
// // //   // they are NEVER written to the database in plaintext, and never
// // //   // logged (don't add a console.log of `data` anywhere near this
// // //   // function). Any OTHER row for this tenant+environment is
// // //   // deactivated in the same breath, so createRechargeOrder's
// // //   // `isActive: true` lookup (payment.service.ts) can never find two
// // //   // active rows and accidentally pick the wrong one.
// // //   async setPaymentGatewayConfig(
// // //     tenantId: string,
// // //     data: SetPaymentGatewayConfigDTO,
// // //   ) {
// // //     await PaymentGatewayConfig.update(
// // //       { isActive: false },
// // //       { where: { tenantId, environment: data.environment, isActive: true } },
// // //     );

// // //     const config = await PaymentGatewayConfig.create({
// // //       tenantId,
// // //       gateway: data.gateway,
// // //       environment: data.environment,
// // //       clientId: data.keyId,
// // //       clientSecretEncrypted: encryptSecret(data.keySecret),
// // //       webhookSecretEncrypted: data.webhookSecret
// // //         ? encryptSecret(data.webhookSecret)
// // //         : null,
// // //       isActive: true,
// // //     } as any);

// // //     return {
// // //       gateway: config.gateway,
// // //       environment: config.environment,
// // //       clientId: config.clientId,
// // //       hasWebhookSecret: !!config.webhookSecretEncrypted,
// // //     };
// // //   }

// // //   private toProfileSummary(tenant: Tenant) {
// // //     return {
// // //       id: tenant.id,
// // //       name: tenant.name,
// // //       plan: tenant.plan,
// // //       status: tenant.status,
// // //       gstin: tenant.gstin,
// // //       gstRate: tenant.gstRate,
// // //       logoUrl: tenant.logoUrl,
// // //       supportPhone: tenant.supportPhone,
// // //       supportEmail: tenant.supportEmail,
// // //       tagline: tenant.tagline,
// // //       primaryColor: tenant.primaryColor,
// // //     };
// // //   }
// // // }
// // // export default new TenantSettingsService();

// // import Tenant from "../db/models/tenant";
// // import PaymentGatewayConfig from "../db/models/paymentGatewayConfig";
// // import { encryptSecret } from "../utils/crypto.util";
// // import { BadRequestError, NotFoundError } from "../utils/errors/app.error";
// // import {
// //   UpdateReissueFeeDTO,
// //   UpdateTenantProfileDTO,
// //   SetPaymentGatewayConfigDTO,
// // } from "../dto/tenantSettings.dto";

// // class TenantSettingsService {
// //   async getReissueFee(tenantId: string) {
// //     const tenant = await Tenant.findByPk(tenantId);
// //     if (!tenant) throw new NotFoundError("Tenant not found");
// //     return { cardReissueFee: tenant.cardReissueFee };
// //   }

// //   async updateReissueFee(tenantId: string, data: UpdateReissueFeeDTO) {
// //     const tenant = await Tenant.findByPk(tenantId);
// //     if (!tenant) throw new NotFoundError("Tenant not found");
// //     await tenant.update({ cardReissueFee: data.cardReissueFee.toFixed(2) });
// //     return { cardReissueFee: tenant.cardReissueFee };
// //   }

// //   async getProfile(tenantId: string) {
// //     const tenant = await Tenant.findByPk(tenantId);
// //     if (!tenant) throw new NotFoundError("Tenant not found");
// //     return this.toProfileSummary(tenant);
// //   }

// //   // NEW - powers the "your subscription expires in N days" banner on
// //   // the tenant's own dashboard. Internal (platform owner's own)
// //   // tenants always get isExpiringSoon: false - they're never billed,
// //   // so there's nothing to warn them about.
// //   async getSubscriptionStatus(tenantId: string) {
// //     const tenant = await Tenant.findByPk(tenantId);
// //     if (!tenant) throw new NotFoundError("Tenant not found");

// //     if (tenant.isInternal || !tenant.subscriptionExpiresAt) {
// //       return {
// //         subscriptionExpiresAt: null,
// //         daysRemaining: null,
// //         isExpiringSoon: false,
// //         isExpired: false,
// //       };
// //     }

// //     const now = new Date();
// //     const daysRemaining = Math.ceil(
// //       (tenant.subscriptionExpiresAt.getTime() - now.getTime()) /
// //         (24 * 60 * 60 * 1000),
// //     );

// //     return {
// //       subscriptionExpiresAt: tenant.subscriptionExpiresAt,
// //       daysRemaining,
// //       isExpiringSoon: daysRemaining <= 7 && daysRemaining >= 0,
// //       isExpired: daysRemaining < 0,
// //     };
// //   }

// //   async updateProfile(tenantId: string, data: UpdateTenantProfileDTO) {
// //     const tenant = await Tenant.findByPk(tenantId);
// //     if (!tenant) throw new NotFoundError("Tenant not found");

// //     const updates: any = {};
// //     if (data.name !== undefined) updates.name = data.name;
// //     if (data.gstin !== undefined) updates.gstin = data.gstin;
// //     if (data.gstRate !== undefined) updates.gstRate = data.gstRate.toFixed(2);
// //     if (data.logoUrl !== undefined) updates.logoUrl = data.logoUrl;
// //     if (data.supportPhone !== undefined)
// //       updates.supportPhone = data.supportPhone;
// //     if (data.supportEmail !== undefined)
// //       updates.supportEmail = data.supportEmail;
// //     if (data.tagline !== undefined) updates.tagline = data.tagline;
// //     if (data.primaryColor !== undefined)
// //       updates.primaryColor = data.primaryColor;

// //     await tenant.update(updates);
// //     return this.toProfileSummary(tenant);
// //   }
// //   // NEW - login_logs retention, tenant's own choice. Clamped 30-365
// //   // days server-side (not just at the DTO/validation layer) so a
// //   // direct API call can't bypass sane bounds either - too short
// //   // genuinely defeats the audit trail's purpose, too long lets the
// //   // table grow without limit.
// //   async getLoginLogRetention(tenantId: string) {
// //     const tenant = await Tenant.findByPk(tenantId);
// //     if (!tenant) throw new NotFoundError("Tenant not found");
// //     return { loginLogRetentionDays: tenant.loginLogRetentionDays };
// //   }

// //   async updateLoginLogRetention(tenantId: string, days: number) {
// //     if (!Number.isInteger(days) || days < 30 || days > 365) {
// //       throw new BadRequestError(
// //         "Retention must be an integer between 30 and 365 days",
// //       );
// //     }
// //     const tenant = await Tenant.findByPk(tenantId);
// //     if (!tenant) throw new NotFoundError("Tenant not found");
// //     await tenant.update({ loginLogRetentionDays: days });
// //     return { loginLogRetentionDays: tenant.loginLogRetentionDays };
// //   }
// //   // Returns which gateway/environment is active, and the key_id
// //   // (clientId) for visual confirmation ("yes, this is the right
// //   // account") - NEVER the secret itself, not even masked. If you
// //   // genuinely need to check the secret is right, regenerate it and
// //   // set it again; this endpoint is write-only for anything sensitive
// //   // on purpose.
// //   async getPaymentGatewayConfig(tenantId: string) {
// //     // order: createdAt DESC - same defensive reasoning as the
// //     // identical lookup in payment.service.ts's createRechargeOrder:
// //     // if more than one row is ever active at once (the exact bug
// //     // setPaymentGatewayConfig's fix above prevents going forward),
// //     // this shows whichever was saved MOST RECENTLY, matching what
// //     // someone looking at the Settings page would actually expect to
// //     // see as "currently active."
// //     const config = await PaymentGatewayConfig.findOne({
// //       where: { tenantId, isActive: true },
// //       order: [["createdAt", "DESC"]],
// //     });
// //     if (!config) return null;
// //     return {
// //       gateway: config.gateway,
// //       environment: config.environment,
// //       clientId: config.clientId,
// //       hasWebhookSecret: !!config.webhookSecretEncrypted,
// //     };
// //   }

// //   // Sets (or replaces) this tenant's active gateway config. Secrets
// //   // are encrypted here, at the very first point they're received -
// //   // they are NEVER written to the database in plaintext, and never
// //   // logged (don't add a console.log of `data` anywhere near this
// //   // function). Any OTHER row for this tenant+environment is
// //   // deactivated in the same breath, so createRechargeOrder's
// //   // `isActive: true` lookup (payment.service.ts) can never find two
// //   // active rows and accidentally pick the wrong one.
// //   async setPaymentGatewayConfig(
// //     tenantId: string,
// //     data: SetPaymentGatewayConfigDTO,
// //   ) {
// //     // FIXED - was scoped to `environment: data.environment`, which
// //     // only deactivated OTHER rows in the SAME environment. Switching
// //     // from sandbox to production left the old sandbox row still
// //     // isActive: true, so the tenant ended up with TWO active rows at
// //     // once - getPaymentGatewayConfig's findOne({ isActive: true })
// //     // (and, far more seriously, createRechargeOrder's identical
// //     // lookup when a REAL recharge happens) would then return
// //     // whichever row the database happened to return first, not
// //     // necessarily the one just saved. "Exactly one active config per
// //     // tenant" is the invariant this whole payment system is built on
// //     // (see the comment on that same findOne in payment.service.ts) -
// //     // deactivating by tenantId alone, with NO environment filter, is
// //     // what actually guarantees it: every other row for this tenant,
// //     // sandbox or production, is turned off the moment a new one is
// //     // activated.
// //     await PaymentGatewayConfig.update(
// //       { isActive: false },
// //       { where: { tenantId, isActive: true } },
// //     );

// //     const config = await PaymentGatewayConfig.create({
// //       tenantId,
// //       gateway: data.gateway,
// //       environment: data.environment,
// //       clientId: data.keyId,
// //       clientSecretEncrypted: encryptSecret(data.keySecret),
// //       webhookSecretEncrypted: data.webhookSecret
// //         ? encryptSecret(data.webhookSecret)
// //         : null,
// //       isActive: true,
// //     } as any);

// //     return {
// //       gateway: config.gateway,
// //       environment: config.environment,
// //       clientId: config.clientId,
// //       hasWebhookSecret: !!config.webhookSecretEncrypted,
// //     };
// //   }

// //   private toProfileSummary(tenant: Tenant) {
// //     return {
// //       id: tenant.id,
// //       name: tenant.name,
// //       plan: tenant.plan,
// //       status: tenant.status,
// //       gstin: tenant.gstin,
// //       gstRate: tenant.gstRate,
// //       logoUrl: tenant.logoUrl,
// //       supportPhone: tenant.supportPhone,
// //       supportEmail: tenant.supportEmail,
// //       tagline: tenant.tagline,
// //       primaryColor: tenant.primaryColor,
// //     };
// //   }
// // }
// // export default new TenantSettingsService();

// import Tenant from "../db/models/tenant";
// import PaymentGatewayConfig from "../db/models/paymentGatewayConfig";
// import { encryptSecret } from "../utils/crypto.util";
// import { BadRequestError, NotFoundError } from "../utils/errors/app.error";
// import {
//   UpdateReissueFeeDTO,
//   UpdateTenantProfileDTO,
//   SetPaymentGatewayConfigDTO,
// } from "../dto/tenantSettings.dto";

// class TenantSettingsService {
//   async getReissueFee(tenantId: string) {
//     const tenant = await Tenant.findByPk(tenantId);
//     if (!tenant) throw new NotFoundError("Tenant not found");
//     return { cardReissueFee: tenant.cardReissueFee };
//   }

//   async updateReissueFee(tenantId: string, data: UpdateReissueFeeDTO) {
//     const tenant = await Tenant.findByPk(tenantId);
//     if (!tenant) throw new NotFoundError("Tenant not found");
//     await tenant.update({ cardReissueFee: data.cardReissueFee.toFixed(2) });
//     return { cardReissueFee: tenant.cardReissueFee };
//   }

//   async getProfile(tenantId: string) {
//     const tenant = await Tenant.findByPk(tenantId);
//     if (!tenant) throw new NotFoundError("Tenant not found");
//     return this.toProfileSummary(tenant);
//   }

//   // NEW - powers the "your subscription expires in N days" banner on
//   // the tenant's own dashboard. Internal (platform owner's own)
//   // tenants always get isExpiringSoon: false - they're never billed,
//   // so there's nothing to warn them about.
//   async getSubscriptionStatus(tenantId: string) {
//     const tenant = await Tenant.findByPk(tenantId);
//     if (!tenant) throw new NotFoundError("Tenant not found");

//     if (tenant.isInternal || !tenant.subscriptionExpiresAt) {
//       return {
//         subscriptionExpiresAt: null,
//         daysRemaining: null,
//         isExpiringSoon: false,
//         isExpired: false,
//       };
//     }

//     const now = new Date();
//     const daysRemaining = Math.ceil(
//       (tenant.subscriptionExpiresAt.getTime() - now.getTime()) /
//         (24 * 60 * 60 * 1000),
//     );

//     return {
//       subscriptionExpiresAt: tenant.subscriptionExpiresAt,
//       daysRemaining,
//       isExpiringSoon: daysRemaining <= 7 && daysRemaining >= 0,
//       isExpired: daysRemaining < 0,
//     };
//   }

//   async updateProfile(tenantId: string, data: UpdateTenantProfileDTO) {
//     const tenant = await Tenant.findByPk(tenantId);
//     if (!tenant) throw new NotFoundError("Tenant not found");

//     const updates: any = {};
//     if (data.name !== undefined) updates.name = data.name;
//     if (data.gstin !== undefined) updates.gstin = data.gstin;
//     if (data.gstRate !== undefined) updates.gstRate = data.gstRate.toFixed(2);
//     if (data.logoUrl !== undefined) updates.logoUrl = data.logoUrl;
//     if (data.supportPhone !== undefined)
//       updates.supportPhone = data.supportPhone;
//     if (data.supportEmail !== undefined)
//       updates.supportEmail = data.supportEmail;
//     if (data.tagline !== undefined) updates.tagline = data.tagline;
//     if (data.primaryColor !== undefined)
//       updates.primaryColor = data.primaryColor;

//     await tenant.update(updates);
//     return this.toProfileSummary(tenant);
//   }
//   // NEW - login_logs retention, tenant's own choice. Clamped 30-365
//   // days server-side (not just at the DTO/validation layer) so a
//   // direct API call can't bypass sane bounds either - too short
//   // genuinely defeats the audit trail's purpose, too long lets the
//   // table grow without limit.
//   async getLoginLogRetention(tenantId: string) {
//     const tenant = await Tenant.findByPk(tenantId);
//     if (!tenant) throw new NotFoundError("Tenant not found");
//     return { loginLogRetentionDays: tenant.loginLogRetentionDays };
//   }

//   async updateLoginLogRetention(tenantId: string, days: number) {
//     if (!Number.isInteger(days) || days < 30 || days > 365) {
//       throw new BadRequestError(
//         "Retention must be an integer between 30 and 365 days",
//       );
//     }
//     const tenant = await Tenant.findByPk(tenantId);
//     if (!tenant) throw new NotFoundError("Tenant not found");
//     await tenant.update({ loginLogRetentionDays: days });
//     return { loginLogRetentionDays: tenant.loginLogRetentionDays };
//   }
//   // Returns which gateway/environment is active, and the key_id
//   // (clientId) for visual confirmation ("yes, this is the right
//   // account") - NEVER the secret itself, not even masked. If you
//   // genuinely need to check the secret is right, regenerate it and
//   // set it again; this endpoint is write-only for anything sensitive
//   // on purpose.
//   async getPaymentGatewayConfig(tenantId: string) {
//     // order: createdAt DESC - same defensive reasoning as the
//     // identical lookup in payment.service.ts's createRechargeOrder:
//     // if more than one row is ever active at once (the exact bug
//     // setPaymentGatewayConfig's fix above prevents going forward),
//     // this shows whichever was saved MOST RECENTLY, matching what
//     // someone looking at the Settings page would actually expect to
//     // see as "currently active."
//     const config = await PaymentGatewayConfig.findOne({
//       where: { tenantId, isActive: true },
//       order: [["createdAt", "DESC"]],
//     });
//     if (!config) return null;
//     return {
//       gateway: config.gateway,
//       environment: config.environment,
//       clientId: config.clientId,
//       hasWebhookSecret: !!config.webhookSecretEncrypted,
//       // NEW - "when was this last changed", same thing a firmware
//       // version card shows. Timestamps only, never the secrets
//       // themselves - nothing new is exposed here, just visibility
//       // into WHEN the config currently in use was saved.
//       activatedAt: config.createdAt,
//       updatedAt: config.updatedAt,
//     };
//   }

//   // Sets (or replaces) this tenant's active gateway config. Secrets
//   // are encrypted here, at the very first point they're received -
//   // they are NEVER written to the database in plaintext, and never
//   // logged (don't add a console.log of `data` anywhere near this
//   // function). Any OTHER row for this tenant+environment is
//   // deactivated in the same breath, so createRechargeOrder's
//   // `isActive: true` lookup (payment.service.ts) can never find two
//   // active rows and accidentally pick the wrong one.
//   async setPaymentGatewayConfig(
//     tenantId: string,
//     data: SetPaymentGatewayConfigDTO,
//   ) {
//     // FIXED - was scoped to `environment: data.environment`, which
//     // only deactivated OTHER rows in the SAME environment. Switching
//     // from sandbox to production left the old sandbox row still
//     // isActive: true, so the tenant ended up with TWO active rows at
//     // once - getPaymentGatewayConfig's findOne({ isActive: true })
//     // (and, far more seriously, createRechargeOrder's identical
//     // lookup when a REAL recharge happens) would then return
//     // whichever row the database happened to return first, not
//     // necessarily the one just saved. "Exactly one active config per
//     // tenant" is the invariant this whole payment system is built on
//     // (see the comment on that same findOne in payment.service.ts) -
//     // deactivating by tenantId alone, with NO environment filter, is
//     // what actually guarantees it: every other row for this tenant,
//     // sandbox or production, is turned off the moment a new one is
//     // activated.
//     await PaymentGatewayConfig.update(
//       { isActive: false },
//       { where: { tenantId, isActive: true } },
//     );

//     const config = await PaymentGatewayConfig.create({
//       tenantId,
//       gateway: data.gateway,
//       environment: data.environment,
//       clientId: data.keyId,
//       clientSecretEncrypted: encryptSecret(data.keySecret),
//       webhookSecretEncrypted: data.webhookSecret
//         ? encryptSecret(data.webhookSecret)
//         : null,
//       isActive: true,
//     } as any);

//     return {
//       gateway: config.gateway,
//       environment: config.environment,
//       clientId: config.clientId,
//       hasWebhookSecret: !!config.webhookSecretEncrypted,
//     };
//   }

//   private toProfileSummary(tenant: Tenant) {
//     return {
//       id: tenant.id,
//       name: tenant.name,
//       plan: tenant.plan,
//       status: tenant.status,
//       gstin: tenant.gstin,
//       gstRate: tenant.gstRate,
//       logoUrl: tenant.logoUrl,
//       supportPhone: tenant.supportPhone,
//       supportEmail: tenant.supportEmail,
//       tagline: tenant.tagline,
//       primaryColor: tenant.primaryColor,
//     };
//   }
// }
// export default new TenantSettingsService();

import Tenant from "../db/models/tenant";
import PaymentGatewayConfig from "../db/models/paymentGatewayConfig";
import { encryptSecret } from "../utils/crypto.util";
import { BadRequestError, NotFoundError } from "../utils/errors/app.error";
import {
  UpdateReissueFeeDTO,
  UpdateTenantProfileDTO,
  SetPaymentGatewayConfigDTO,
} from "../dto/tenantSettings.dto";

class TenantSettingsService {
  async getReissueFee(tenantId: string) {
    const tenant = await Tenant.findByPk(tenantId);
    if (!tenant) throw new NotFoundError("Tenant not found");
    return {
      cardReissueFee: tenant.cardReissueFee,
      partyLostCardFee: tenant.partyLostCardFee,
    };
  }

  async updateReissueFee(tenantId: string, data: UpdateReissueFeeDTO) {
    const tenant = await Tenant.findByPk(tenantId);
    if (!tenant) throw new NotFoundError("Tenant not found");
    const upd: any = {};
    if (data.cardReissueFee != null)
      upd.cardReissueFee = data.cardReissueFee.toFixed(2);
    if (data.partyLostCardFee != null)
      upd.partyLostCardFee = data.partyLostCardFee.toFixed(2);
    await tenant.update(upd);
    return {
      cardReissueFee: tenant.cardReissueFee,
      partyLostCardFee: tenant.partyLostCardFee,
    };
  }

  async getProfile(tenantId: string) {
    const tenant = await Tenant.findByPk(tenantId);
    if (!tenant) throw new NotFoundError("Tenant not found");
    return this.toProfileSummary(tenant);
  }

  // NEW - powers the "your subscription expires in N days" banner on
  // the tenant's own dashboard. Internal (platform owner's own)
  // tenants always get isExpiringSoon: false - they're never billed,
  // so there's nothing to warn them about.
  async getSubscriptionStatus(tenantId: string) {
    const tenant = await Tenant.findByPk(tenantId);
    if (!tenant) throw new NotFoundError("Tenant not found");

    if (tenant.isInternal || !tenant.subscriptionExpiresAt) {
      return {
        subscriptionExpiresAt: null,
        daysRemaining: null,
        isExpiringSoon: false,
        isExpired: false,
      };
    }

    const now = new Date();
    const daysRemaining = Math.ceil(
      (tenant.subscriptionExpiresAt.getTime() - now.getTime()) /
        (24 * 60 * 60 * 1000),
    );

    return {
      subscriptionExpiresAt: tenant.subscriptionExpiresAt,
      daysRemaining,
      isExpiringSoon: daysRemaining <= 7 && daysRemaining >= 0,
      isExpired: daysRemaining < 0,
    };
  }

  async updateProfile(tenantId: string, data: UpdateTenantProfileDTO) {
    const tenant = await Tenant.findByPk(tenantId);
    if (!tenant) throw new NotFoundError("Tenant not found");

    const updates: any = {};
    if (data.name !== undefined) updates.name = data.name;
    if (data.gstin !== undefined) updates.gstin = data.gstin;
    if (data.gstRate !== undefined) updates.gstRate = data.gstRate.toFixed(2);
    if (data.gstInPaymentReport !== undefined)
      updates.gstInPaymentReport = data.gstInPaymentReport;
    if (data.gstReportLines !== undefined)
      updates.gstReportLines = Array.from(new Set(data.gstReportLines));
    if (data.logoUrl !== undefined) updates.logoUrl = data.logoUrl;
    if (data.supportPhone !== undefined)
      updates.supportPhone = data.supportPhone;
    if (data.supportEmail !== undefined)
      updates.supportEmail = data.supportEmail;
    if (data.tagline !== undefined) updates.tagline = data.tagline;
    if (data.primaryColor !== undefined)
      updates.primaryColor = data.primaryColor;

    await tenant.update(updates);
    return this.toProfileSummary(tenant);
  }
  // NEW - login_logs retention, tenant's own choice. Clamped 30-365
  // days server-side (not just at the DTO/validation layer) so a
  // direct API call can't bypass sane bounds either - too short
  // genuinely defeats the audit trail's purpose, too long lets the
  // table grow without limit.
  async getLoginLogRetention(tenantId: string) {
    const tenant = await Tenant.findByPk(tenantId);
    if (!tenant) throw new NotFoundError("Tenant not found");
    return { loginLogRetentionDays: tenant.loginLogRetentionDays };
  }

  async updateLoginLogRetention(tenantId: string, days: number) {
    if (!Number.isInteger(days) || days < 30 || days > 365) {
      throw new BadRequestError(
        "Retention must be an integer between 30 and 365 days",
      );
    }
    const tenant = await Tenant.findByPk(tenantId);
    if (!tenant) throw new NotFoundError("Tenant not found");
    await tenant.update({ loginLogRetentionDays: days });
    return { loginLogRetentionDays: tenant.loginLogRetentionDays };
  }
  // Returns which gateway/environment is active, and the key_id
  // (clientId) for visual confirmation ("yes, this is the right
  // account") - NEVER the secret itself, not even masked. If you
  // genuinely need to check the secret is right, regenerate it and
  // set it again; this endpoint is write-only for anything sensitive
  // on purpose.
  async getPaymentGatewayConfig(tenantId: string) {
    // order: createdAt DESC - same defensive reasoning as the
    // identical lookup in payment.service.ts's createRechargeOrder:
    // if more than one row is ever active at once (the exact bug
    // setPaymentGatewayConfig's fix above prevents going forward),
    // this shows whichever was saved MOST RECENTLY, matching what
    // someone looking at the Settings page would actually expect to
    // see as "currently active."
    const config = await PaymentGatewayConfig.findOne({
      where: { tenantId, isActive: true },
      order: [["createdAt", "DESC"]],
    });
    if (!config) return null;
    return {
      gateway: config.gateway,
      environment: config.environment,
      clientId: config.clientId,
      hasWebhookSecret: !!config.webhookSecretEncrypted,
      // NEW - "when was this last changed", same thing a firmware
      // version card shows. Timestamps only, never the secrets
      // themselves - nothing new is exposed here, just visibility
      // into WHEN the config currently in use was saved.
      activatedAt: config.createdAt,
      updatedAt: config.updatedAt,
    };
  }

  // Sets (or replaces) this tenant's active gateway config. Secrets
  // are encrypted here, at the very first point they're received -
  // they are NEVER written to the database in plaintext, and never
  // logged (don't add a console.log of `data` anywhere near this
  // function). Any OTHER row for this tenant+environment is
  // deactivated in the same breath, so createRechargeOrder's
  // `isActive: true` lookup (payment.service.ts) can never find two
  // active rows and accidentally pick the wrong one.
  async setPaymentGatewayConfig(
    tenantId: string,
    data: SetPaymentGatewayConfigDTO,
  ) {
    // FIXED (properly, this time) - the table has a real DB-level
    // constraint, uq_pgc_tenant_gateway_env, UNIQUE on
    // (tenant_id, gateway, environment) - see the 20260820111629
    // migration. That means at most ONE ROW can ever exist for a
    // given tenant+gateway+environment combination, active or not -
    // a PREVIOUS version of this function called .create() on every
    // save, which worked exactly once (the very first save for that
    // combination) and then threw SequelizeUniqueConstraintError on
    // every subsequent save of the SAME environment, because a row
    // for that exact tuple already existed. The fix the table's own
    // design was always asking for is an upsert: find the existing
    // row for THIS tenant+gateway+environment and update it in place
    // if found, create it only if this is genuinely the first time.
    // Every OTHER row for this tenant (any other environment) is
    // still deactivated below - "exactly one ACTIVE config per
    // tenant" remains the invariant createRechargeOrder's lookup
    // depends on; this just stops conflating that with "exactly one
    // ROW per tenant+gateway+environment ever", which the database
    // was already enforcing on its own.
    await PaymentGatewayConfig.update(
      { isActive: false },
      { where: { tenantId, isActive: true } },
    );

    const existing = await PaymentGatewayConfig.findOne({
      where: { tenantId, gateway: data.gateway, environment: data.environment },
    });

    const updates: any = {
      clientId: data.keyId,
      clientSecretEncrypted: encryptSecret(data.keySecret),
      isActive: true,
    };
    // An empty/omitted webhookSecret means "keep the existing one",
    // not "erase it" - relevant when someone resaves just the
    // key_id/key_secret without retyping the webhook secret. A brand
    // new row with no webhookSecret genuinely has nothing to keep, so
    // it's explicitly null rather than left undefined.
    if (data.webhookSecret) {
      updates.webhookSecretEncrypted = encryptSecret(data.webhookSecret);
    } else if (!existing) {
      updates.webhookSecretEncrypted = null;
    }

    const config = existing
      ? await existing.update(updates)
      : await PaymentGatewayConfig.create({
          tenantId,
          gateway: data.gateway,
          environment: data.environment,
          ...updates,
        } as any);

    return {
      gateway: config.gateway,
      environment: config.environment,
      clientId: config.clientId,
      hasWebhookSecret: !!config.webhookSecretEncrypted,
    };
  }

  private toProfileSummary(tenant: Tenant) {
    return {
      id: tenant.id,
      name: tenant.name,
      plan: tenant.plan,
      status: tenant.status,
      gstin: tenant.gstin,
      gstRate: tenant.gstRate,
      gstInPaymentReport: tenant.gstInPaymentReport === true,
      gstReportLines: Array.isArray(tenant.gstReportLines)
        ? tenant.gstReportLines
        : ["recharges", "online", "party", "cardFees"],
      logoUrl: tenant.logoUrl,
      supportPhone: tenant.supportPhone,
      supportEmail: tenant.supportEmail,
      tagline: tenant.tagline,
      primaryColor: tenant.primaryColor,
    };
  }
}
export default new TenantSettingsService();
