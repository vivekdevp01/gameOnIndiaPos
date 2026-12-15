// // import {
// //   CreationOptional,
// //   DataTypes,
// //   InferAttributes,
// //   InferCreationAttributes,
// //   Model,
// // } from "sequelize";
// // import sequelize from "./sequelize";

// // class Tenant extends Model<
// //   InferAttributes<Tenant>,
// //   InferCreationAttributes<Tenant>
// // > {
// //   declare id: CreationOptional<string>;
// //   declare name: string;
// //   declare slug: string;
// //   // FIXED - the migration changed this column from a fixed ENUM to
// //   // VARCHAR(50), matching the plan.id string (e.g. "starter",
// //   // "growth", "enterprise"). The old ENUM type here was what caused
// //   // the TypeScript error - once the DB column is a plain string,
// //   // this must be a plain string too.
// //   declare plan: CreationOptional<string>;
// //   // NEW - set once at tenant creation based on the plan's trialDays
// //   // at that moment. Never recalculated if the plan's trial policy
// //   // changes later.
// //   declare trialEndsAt: Date | null;
// //   // NEW - the general renewal/billing date for every tenant, trial
// //   // or paid. Actively managed by the platform admin (extended each
// //   // time a payment comes in) - unlike trialEndsAt, this is never
// //   // auto-computed.
// //   declare subscriptionExpiresAt: Date | null;
// //   // NEW - marks the platform owner's own company tenant, exempt from
// //   // billing and expiry reminders.
// //   declare isInternal: CreationOptional<boolean>;
// //   // NEW - prevents the daily reminder job from re-sending the same
// //   // "expiring soon" email every day a tenant sits in the reminder
// //   // window.
// //   declare lastReminderSentAt: Date | null;
// //   declare status: CreationOptional<"active" | "suspended" | "cancelled">;
// //   declare billingEmail: string | null;
// //   declare timezone: CreationOptional<string>;
// //   declare cardReissueFee: CreationOptional<string>;
// //   declare gstin: string | null;
// //   declare gstRate: CreationOptional<string>;
// //   declare logoUrl: string | null;
// //   declare supportPhone: string | null;
// //   declare supportEmail: string | null;
// //   declare tagline: string | null;
// //   declare primaryColor: CreationOptional<string>;
// //   // NEW - Invoicing
// //   declare pan: string | null;
// //   declare businessAddress: string | null;
// //   declare bankAccountName: string | null;
// //   declare bankAccountNumber: string | null;
// //   declare bankIfsc: string | null;
// //   declare bankAccountType: string | null;
// //   declare bankName: string | null;
// //   declare lastInvoiceNumber: CreationOptional<number>;
// //   declare loginLogRetentionDays: CreationOptional<number>;
// //   declare createdAt: CreationOptional<Date>;
// //   declare updatedAt: CreationOptional<Date>;
// //   declare deletedAt: CreationOptional<Date | null>;
// // }

// // Tenant.init(
// //   {
// //     id: {
// //       type: DataTypes.UUID,
// //       defaultValue: DataTypes.UUIDV4,
// //       primaryKey: true,
// //     },
// //     name: {
// //       type: DataTypes.STRING(150),
// //       allowNull: false,
// //     },
// //     slug: {
// //       type: DataTypes.STRING(80),
// //       allowNull: false,
// //       unique: true,
// //     },
// //     plan: {
// //       // FIXED - was DataTypes.ENUM("trial","basic","pro","enterprise"),
// //       // which matched the old column definition. The migration changed
// //       // this to VARCHAR(50) so new plan IDs can be added by the
// //       // platform admin without a schema migration each time.
// //       type: DataTypes.STRING(50),
// //       allowNull: false,
// //       defaultValue: "starter",
// //     },
// //     trialEndsAt: {
// //       type: DataTypes.DATE,
// //       allowNull: true,
// //     },
// //     subscriptionExpiresAt: {
// //       type: DataTypes.DATE,
// //       allowNull: true,
// //     },
// //     isInternal: {
// //       type: DataTypes.BOOLEAN,
// //       allowNull: false,
// //       defaultValue: false,
// //     },
// //     lastReminderSentAt: {
// //       type: DataTypes.DATE,
// //       allowNull: true,
// //     },
// //     status: {
// //       type: DataTypes.ENUM("active", "suspended", "cancelled"),
// //       allowNull: false,
// //       defaultValue: "active",
// //     },
// //     billingEmail: {
// //       type: DataTypes.STRING(150),
// //       allowNull: true,
// //     },
// //     timezone: {
// //       type: DataTypes.STRING(50),
// //       allowNull: false,
// //       defaultValue: "Asia/Kolkata",
// //     },
// //     cardReissueFee: {
// //       type: DataTypes.DECIMAL(10, 2),
// //       allowNull: false,
// //       defaultValue: 50.0,
// //     },
// //     businessAddress: { type: DataTypes.TEXT, allowNull: true },
// //     gstin: {
// //       type: DataTypes.STRING(20),
// //       allowNull: true,
// //     },
// //     gstRate: {
// //       type: DataTypes.DECIMAL(5, 2),
// //       allowNull: false,
// //       defaultValue: 18.0,
// //     },
// //     logoUrl: {
// //       type: DataTypes.STRING(500),
// //       allowNull: true,
// //     },
// //     supportPhone: {
// //       type: DataTypes.STRING(20),
// //       allowNull: true,
// //     },
// //     supportEmail: {
// //       type: DataTypes.STRING(150),
// //       allowNull: true,
// //     },
// //     tagline: {
// //       type: DataTypes.STRING(200),
// //       allowNull: true,
// //     },
// //     primaryColor: {
// //       type: DataTypes.STRING(20),
// //       allowNull: false,
// //       defaultValue: "#3E63FF",
// //     },
// //     pan: {
// //       type: DataTypes.STRING(20),
// //       allowNull: true,
// //     },
// //     bankAccountName: {
// //       type: DataTypes.STRING(150),
// //       allowNull: true,
// //     },
// //     bankAccountNumber: {
// //       type: DataTypes.STRING(50),
// //       allowNull: true,
// //     },
// //     bankIfsc: {
// //       type: DataTypes.STRING(20),
// //       allowNull: true,
// //     },
// //     bankAccountType: {
// //       type: DataTypes.STRING(30),
// //       allowNull: true,
// //     },
// //     bankName: {
// //       type: DataTypes.STRING(150),
// //       allowNull: true,
// //     },
// //     lastInvoiceNumber: {
// //       type: DataTypes.INTEGER,
// //       allowNull: false,
// //       defaultValue: 0,
// //     },
// //     loginLogRetentionDays: {
// //       type: DataTypes.INTEGER,
// //       allowNull: false,
// //       defaultValue: 90,
// //     },
// //     createdAt: {
// //       type: DataTypes.DATE,
// //       defaultValue: DataTypes.NOW,
// //     },
// //     updatedAt: {
// //       type: DataTypes.DATE,
// //       defaultValue: DataTypes.NOW,
// //     },
// //     deletedAt: {
// //       type: DataTypes.DATE,
// //       defaultValue: null,
// //     },
// //   },
// //   {
// //     tableName: "tenants",
// //     sequelize,
// //     underscored: true,
// //     timestamps: true,
// //   },
// // );

// // export default Tenant;

// import {
//   CreationOptional,
//   DataTypes,
//   InferAttributes,
//   InferCreationAttributes,
//   Model,
// } from "sequelize";
// import sequelize from "./sequelize";

// class Tenant extends Model<
//   InferAttributes<Tenant>,
//   InferCreationAttributes<Tenant>
// > {
//   declare id: CreationOptional<string>;
//   declare name: string;
//   declare slug: string;
//   // FIXED - the migration changed this column from a fixed ENUM to
//   // VARCHAR(50), matching the plan.id string (e.g. "starter",
//   // "growth", "enterprise"). The old ENUM type here was what caused
//   // the TypeScript error - once the DB column is a plain string,
//   // this must be a plain string too.
//   declare plan: CreationOptional<string>;
//   // NEW - set once at tenant creation based on the plan's trialDays
//   // at that moment. Never recalculated if the plan's trial policy
//   // changes later.
//   declare trialEndsAt: Date | null;
//   // NEW - the general renewal/billing date for every tenant, trial
//   // or paid. Actively managed by the platform admin (extended each
//   // time a payment comes in) - unlike trialEndsAt, this is never
//   // auto-computed.
//   declare subscriptionExpiresAt: Date | null;
//   // NEW - marks the platform owner's own company tenant, exempt from
//   // billing and expiry reminders.
//   declare isInternal: CreationOptional<boolean>;
//   // NEW - prevents the daily reminder job from re-sending the same
//   // "expiring soon" email every day a tenant sits in the reminder
//   // window.
//   declare lastReminderSentAt: Date | null;
//   declare status: CreationOptional<"active" | "suspended" | "cancelled">;
//   declare billingEmail: string | null;
//   declare timezone: CreationOptional<string>;
//   declare cardReissueFee: CreationOptional<string>;
//   // Phase 2 - default fee per party card that is not handed back
//   declare partyLostCardFee: CreationOptional<string>;
//   declare gstin: string | null;
//   declare gstRate: CreationOptional<string>;
//   declare logoUrl: string | null;
//   declare supportPhone: string | null;
//   declare supportEmail: string | null;
//   declare tagline: string | null;
//   declare primaryColor: CreationOptional<string>;
//   // NEW - Invoicing
//   declare pan: string | null;
//   declare businessAddress: string | null;
//   declare bankAccountName: string | null;
//   declare bankAccountNumber: string | null;
//   declare bankIfsc: string | null;
//   declare bankAccountType: string | null;
//   declare bankName: string | null;
//   declare lastInvoiceNumber: CreationOptional<number>;
//   declare loginLogRetentionDays: CreationOptional<number>;
//   declare createdAt: CreationOptional<Date>;
//   declare updatedAt: CreationOptional<Date>;
//   declare deletedAt: CreationOptional<Date | null>;
// }

// Tenant.init(
//   {
//     id: {
//       type: DataTypes.UUID,
//       defaultValue: DataTypes.UUIDV4,
//       primaryKey: true,
//     },
//     name: {
//       type: DataTypes.STRING(150),
//       allowNull: false,
//     },
//     slug: {
//       type: DataTypes.STRING(80),
//       allowNull: false,
//       unique: true,
//     },
//     plan: {
//       // FIXED - was DataTypes.ENUM("trial","basic","pro","enterprise"),
//       // which matched the old column definition. The migration changed
//       // this to VARCHAR(50) so new plan IDs can be added by the
//       // platform admin without a schema migration each time.
//       type: DataTypes.STRING(50),
//       allowNull: false,
//       defaultValue: "starter",
//     },
//     trialEndsAt: {
//       type: DataTypes.DATE,
//       allowNull: true,
//     },
//     subscriptionExpiresAt: {
//       type: DataTypes.DATE,
//       allowNull: true,
//     },
//     isInternal: {
//       type: DataTypes.BOOLEAN,
//       allowNull: false,
//       defaultValue: false,
//     },
//     lastReminderSentAt: {
//       type: DataTypes.DATE,
//       allowNull: true,
//     },
//     status: {
//       type: DataTypes.ENUM("active", "suspended", "cancelled"),
//       allowNull: false,
//       defaultValue: "active",
//     },
//     billingEmail: {
//       type: DataTypes.STRING(150),
//       allowNull: true,
//     },
//     timezone: {
//       type: DataTypes.STRING(50),
//       allowNull: false,
//       defaultValue: "Asia/Kolkata",
//     },
//     cardReissueFee: {
//       type: DataTypes.DECIMAL(10, 2),
//       allowNull: false,
//       defaultValue: 50.0,
//     },
//     partyLostCardFee: {
//       type: DataTypes.DECIMAL(10, 2),
//       allowNull: false,
//       defaultValue: 50.0,
//     },
//     businessAddress: { type: DataTypes.TEXT, allowNull: true },
//     gstin: {
//       type: DataTypes.STRING(20),
//       allowNull: true,
//     },
//     gstRate: {
//       type: DataTypes.DECIMAL(5, 2),
//       allowNull: false,
//       defaultValue: 18.0,
//     },
//     logoUrl: {
//       type: DataTypes.STRING(500),
//       allowNull: true,
//     },
//     supportPhone: {
//       type: DataTypes.STRING(20),
//       allowNull: true,
//     },
//     supportEmail: {
//       type: DataTypes.STRING(150),
//       allowNull: true,
//     },
//     tagline: {
//       type: DataTypes.STRING(200),
//       allowNull: true,
//     },
//     primaryColor: {
//       type: DataTypes.STRING(20),
//       allowNull: false,
//       defaultValue: "#3E63FF",
//     },
//     pan: {
//       type: DataTypes.STRING(20),
//       allowNull: true,
//     },
//     bankAccountName: {
//       type: DataTypes.STRING(150),
//       allowNull: true,
//     },
//     bankAccountNumber: {
//       type: DataTypes.STRING(50),
//       allowNull: true,
//     },
//     bankIfsc: {
//       type: DataTypes.STRING(20),
//       allowNull: true,
//     },
//     bankAccountType: {
//       type: DataTypes.STRING(30),
//       allowNull: true,
//     },
//     bankName: {
//       type: DataTypes.STRING(150),
//       allowNull: true,
//     },
//     lastInvoiceNumber: {
//       type: DataTypes.INTEGER,
//       allowNull: false,
//       defaultValue: 0,
//     },
//     loginLogRetentionDays: {
//       type: DataTypes.INTEGER,
//       allowNull: false,
//       defaultValue: 90,
//     },
//     createdAt: {
//       type: DataTypes.DATE,
//       defaultValue: DataTypes.NOW,
//     },
//     updatedAt: {
//       type: DataTypes.DATE,
//       defaultValue: DataTypes.NOW,
//     },
//     deletedAt: {
//       type: DataTypes.DATE,
//       defaultValue: null,
//     },
//   },
//   {
//     tableName: "tenants",
//     sequelize,
//     underscored: true,
//     timestamps: true,
//   },
// );

// export default Tenant;

// import {
//   CreationOptional,
//   DataTypes,
//   InferAttributes,
//   InferCreationAttributes,
//   Model,
// } from "sequelize";
// import sequelize from "./sequelize";

// class Tenant extends Model<
//   InferAttributes<Tenant>,
//   InferCreationAttributes<Tenant>
// > {
//   declare id: CreationOptional<string>;
//   declare name: string;
//   declare slug: string;
//   // FIXED - the migration changed this column from a fixed ENUM to
//   // VARCHAR(50), matching the plan.id string (e.g. "starter",
//   // "growth", "enterprise"). The old ENUM type here was what caused
//   // the TypeScript error - once the DB column is a plain string,
//   // this must be a plain string too.
//   declare plan: CreationOptional<string>;
//   // NEW - set once at tenant creation based on the plan's trialDays
//   // at that moment. Never recalculated if the plan's trial policy
//   // changes later.
//   declare trialEndsAt: Date | null;
//   // NEW - the general renewal/billing date for every tenant, trial
//   // or paid. Actively managed by the platform admin (extended each
//   // time a payment comes in) - unlike trialEndsAt, this is never
//   // auto-computed.
//   declare subscriptionExpiresAt: Date | null;
//   // NEW - marks the platform owner's own company tenant, exempt from
//   // billing and expiry reminders.
//   declare isInternal: CreationOptional<boolean>;
//   // NEW - prevents the daily reminder job from re-sending the same
//   // "expiring soon" email every day a tenant sits in the reminder
//   // window.
//   declare lastReminderSentAt: Date | null;
//   declare status: CreationOptional<"active" | "suspended" | "cancelled">;
//   declare billingEmail: string | null;
//   declare timezone: CreationOptional<string>;
//   declare cardReissueFee: CreationOptional<string>;
//   declare gstin: string | null;
//   declare gstRate: CreationOptional<string>;
//   declare logoUrl: string | null;
//   declare supportPhone: string | null;
//   declare supportEmail: string | null;
//   declare tagline: string | null;
//   declare primaryColor: CreationOptional<string>;
//   // NEW - Invoicing
//   declare pan: string | null;
//   declare businessAddress: string | null;
//   declare bankAccountName: string | null;
//   declare bankAccountNumber: string | null;
//   declare bankIfsc: string | null;
//   declare bankAccountType: string | null;
//   declare bankName: string | null;
//   declare lastInvoiceNumber: CreationOptional<number>;
//   declare loginLogRetentionDays: CreationOptional<number>;
//   declare createdAt: CreationOptional<Date>;
//   declare updatedAt: CreationOptional<Date>;
//   declare deletedAt: CreationOptional<Date | null>;
// }

// Tenant.init(
//   {
//     id: {
//       type: DataTypes.UUID,
//       defaultValue: DataTypes.UUIDV4,
//       primaryKey: true,
//     },
//     name: {
//       type: DataTypes.STRING(150),
//       allowNull: false,
//     },
//     slug: {
//       type: DataTypes.STRING(80),
//       allowNull: false,
//       unique: true,
//     },
//     plan: {
//       // FIXED - was DataTypes.ENUM("trial","basic","pro","enterprise"),
//       // which matched the old column definition. The migration changed
//       // this to VARCHAR(50) so new plan IDs can be added by the
//       // platform admin without a schema migration each time.
//       type: DataTypes.STRING(50),
//       allowNull: false,
//       defaultValue: "starter",
//     },
//     trialEndsAt: {
//       type: DataTypes.DATE,
//       allowNull: true,
//     },
//     subscriptionExpiresAt: {
//       type: DataTypes.DATE,
//       allowNull: true,
//     },
//     isInternal: {
//       type: DataTypes.BOOLEAN,
//       allowNull: false,
//       defaultValue: false,
//     },
//     lastReminderSentAt: {
//       type: DataTypes.DATE,
//       allowNull: true,
//     },
//     status: {
//       type: DataTypes.ENUM("active", "suspended", "cancelled"),
//       allowNull: false,
//       defaultValue: "active",
//     },
//     billingEmail: {
//       type: DataTypes.STRING(150),
//       allowNull: true,
//     },
//     timezone: {
//       type: DataTypes.STRING(50),
//       allowNull: false,
//       defaultValue: "Asia/Kolkata",
//     },
//     cardReissueFee: {
//       type: DataTypes.DECIMAL(10, 2),
//       allowNull: false,
//       defaultValue: 50.0,
//     },
//     businessAddress: { type: DataTypes.TEXT, allowNull: true },
//     gstin: {
//       type: DataTypes.STRING(20),
//       allowNull: true,
//     },
//     gstRate: {
//       type: DataTypes.DECIMAL(5, 2),
//       allowNull: false,
//       defaultValue: 18.0,
//     },
//     logoUrl: {
//       type: DataTypes.STRING(500),
//       allowNull: true,
//     },
//     supportPhone: {
//       type: DataTypes.STRING(20),
//       allowNull: true,
//     },
//     supportEmail: {
//       type: DataTypes.STRING(150),
//       allowNull: true,
//     },
//     tagline: {
//       type: DataTypes.STRING(200),
//       allowNull: true,
//     },
//     primaryColor: {
//       type: DataTypes.STRING(20),
//       allowNull: false,
//       defaultValue: "#3E63FF",
//     },
//     pan: {
//       type: DataTypes.STRING(20),
//       allowNull: true,
//     },
//     bankAccountName: {
//       type: DataTypes.STRING(150),
//       allowNull: true,
//     },
//     bankAccountNumber: {
//       type: DataTypes.STRING(50),
//       allowNull: true,
//     },
//     bankIfsc: {
//       type: DataTypes.STRING(20),
//       allowNull: true,
//     },
//     bankAccountType: {
//       type: DataTypes.STRING(30),
//       allowNull: true,
//     },
//     bankName: {
//       type: DataTypes.STRING(150),
//       allowNull: true,
//     },
//     lastInvoiceNumber: {
//       type: DataTypes.INTEGER,
//       allowNull: false,
//       defaultValue: 0,
//     },
//     loginLogRetentionDays: {
//       type: DataTypes.INTEGER,
//       allowNull: false,
//       defaultValue: 90,
//     },
//     createdAt: {
//       type: DataTypes.DATE,
//       defaultValue: DataTypes.NOW,
//     },
//     updatedAt: {
//       type: DataTypes.DATE,
//       defaultValue: DataTypes.NOW,
//     },
//     deletedAt: {
//       type: DataTypes.DATE,
//       defaultValue: null,
//     },
//   },
//   {
//     tableName: "tenants",
//     sequelize,
//     underscored: true,
//     timestamps: true,
//   },
// );

// export default Tenant;

import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from "sequelize";
import sequelize from "./sequelize";

class Tenant extends Model<
  InferAttributes<Tenant>,
  InferCreationAttributes<Tenant>
> {
  declare id: CreationOptional<string>;
  declare name: string;
  declare slug: string;
  // FIXED - the migration changed this column from a fixed ENUM to
  // VARCHAR(50), matching the plan.id string (e.g. "starter",
  // "growth", "enterprise"). The old ENUM type here was what caused
  // the TypeScript error - once the DB column is a plain string,
  // this must be a plain string too.
  declare plan: CreationOptional<string>;
  // NEW - set once at tenant creation based on the plan's trialDays
  // at that moment. Never recalculated if the plan's trial policy
  // changes later.
  declare trialEndsAt: Date | null;
  // NEW - the general renewal/billing date for every tenant, trial
  // or paid. Actively managed by the platform admin (extended each
  // time a payment comes in) - unlike trialEndsAt, this is never
  // auto-computed.
  declare subscriptionExpiresAt: Date | null;
  // NEW - marks the platform owner's own company tenant, exempt from
  // billing and expiry reminders.
  declare isInternal: CreationOptional<boolean>;
  // NEW - prevents the daily reminder job from re-sending the same
  // "expiring soon" email every day a tenant sits in the reminder
  // window.
  declare lastReminderSentAt: Date | null;
  declare status: CreationOptional<"active" | "suspended" | "cancelled">;
  declare billingEmail: string | null;
  declare timezone: CreationOptional<string>;
  declare cardReissueFee: CreationOptional<string>;
  // Phase 2 - default fee per party card that is not handed back
  declare partyLostCardFee: CreationOptional<string>;
  declare gstin: string | null;
  declare gstRate: CreationOptional<string>;
  // NEW - super admin switch: show the CGST / SGST split in the Payment Report
  declare gstInPaymentReport: CreationOptional<boolean>;
  // NEW - which lines get the GST split; null = recharges, online, party, card fees
  declare gstReportLines: CreationOptional<string[] | null>;
  declare logoUrl: string | null;
  declare supportPhone: string | null;
  declare supportEmail: string | null;
  declare tagline: string | null;
  declare primaryColor: CreationOptional<string>;
  // NEW - Invoicing
  declare pan: string | null;
  declare businessAddress: string | null;
  declare bankAccountName: string | null;
  declare bankAccountNumber: string | null;
  declare bankIfsc: string | null;
  declare bankAccountType: string | null;
  declare bankName: string | null;
  declare lastInvoiceNumber: CreationOptional<number>;
  declare loginLogRetentionDays: CreationOptional<number>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
  declare deletedAt: CreationOptional<Date | null>;
}

Tenant.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    name: {
      type: DataTypes.STRING(150),
      allowNull: false,
    },
    slug: {
      type: DataTypes.STRING(80),
      allowNull: false,
      unique: true,
    },
    plan: {
      // FIXED - was DataTypes.ENUM("trial","basic","pro","enterprise"),
      // which matched the old column definition. The migration changed
      // this to VARCHAR(50) so new plan IDs can be added by the
      // platform admin without a schema migration each time.
      type: DataTypes.STRING(50),
      allowNull: false,
      defaultValue: "starter",
    },
    trialEndsAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    subscriptionExpiresAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    isInternal: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    lastReminderSentAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    status: {
      type: DataTypes.ENUM("active", "suspended", "cancelled"),
      allowNull: false,
      defaultValue: "active",
    },
    billingEmail: {
      type: DataTypes.STRING(150),
      allowNull: true,
    },
    timezone: {
      type: DataTypes.STRING(50),
      allowNull: false,
      defaultValue: "Asia/Kolkata",
    },
    cardReissueFee: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      defaultValue: 50.0,
    },
    partyLostCardFee: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      defaultValue: 50.0,
    },
    businessAddress: { type: DataTypes.TEXT, allowNull: true },
    gstin: {
      type: DataTypes.STRING(20),
      allowNull: true,
    },
    gstRate: {
      type: DataTypes.DECIMAL(5, 2),
      allowNull: false,
      defaultValue: 18.0,
    },
    // NEW - default OFF: the Payment Report looks exactly as before until the
    // super admin switches the GST split on.
    gstInPaymentReport: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    gstReportLines: { type: DataTypes.JSON, allowNull: true },
    logoUrl: {
      type: DataTypes.STRING(500),
      allowNull: true,
    },
    supportPhone: {
      type: DataTypes.STRING(20),
      allowNull: true,
    },
    supportEmail: {
      type: DataTypes.STRING(150),
      allowNull: true,
    },
    tagline: {
      type: DataTypes.STRING(200),
      allowNull: true,
    },
    primaryColor: {
      type: DataTypes.STRING(20),
      allowNull: false,
      defaultValue: "#3E63FF",
    },
    pan: {
      type: DataTypes.STRING(20),
      allowNull: true,
    },
    bankAccountName: {
      type: DataTypes.STRING(150),
      allowNull: true,
    },
    bankAccountNumber: {
      type: DataTypes.STRING(50),
      allowNull: true,
    },
    bankIfsc: {
      type: DataTypes.STRING(20),
      allowNull: true,
    },
    bankAccountType: {
      type: DataTypes.STRING(30),
      allowNull: true,
    },
    bankName: {
      type: DataTypes.STRING(150),
      allowNull: true,
    },
    lastInvoiceNumber: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },
    loginLogRetentionDays: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 90,
    },
    createdAt: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
    },
    updatedAt: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
    },
    deletedAt: {
      type: DataTypes.DATE,
      defaultValue: null,
    },
  },
  {
    tableName: "tenants",
    sequelize,
    underscored: true,
    timestamps: true,
  },
);

export default Tenant;
