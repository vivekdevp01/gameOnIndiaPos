// // import {
// //   CreationOptional,
// //   DataTypes,
// //   InferAttributes,
// //   InferCreationAttributes,
// //   Model,
// // } from "sequelize";
// // import sequelize from "./sequelize";
// // import Tenant from "./tenant";

// // // NEW (Secure legacy migration) - one row per tenant. NO row (or mode
// // // "off") = the feature is off and migration behaves exactly as before.
// // export type LegacyMigrationMode = "off" | "shadow" | "enforce";

// // class LegacyMigrationSettings extends Model<
// //   InferAttributes<LegacyMigrationSettings>,
// //   InferCreationAttributes<LegacyMigrationSettings>
// // > {
// //   declare id: CreationOptional<string>;
// //   declare tenantId: string;
// //   declare mode: CreationOptional<LegacyMigrationMode>;
// //   // AES-256-GCM (utils/crypto.util) - never returned by any API.
// //   declare secretEncrypted: string | null;
// //   declare sourceLabel: CreationOptional<string>;
// //   declare codeTtlMin: CreationOptional<number>;
// //   declare maxCardsPerMigration: CreationOptional<number>;
// //   declare requirePhoneMatch: CreationOptional<boolean>;
// //   declare oldUidPattern: string | null;
// //   declare newUidPattern: string | null;
// //   declare otpAboveValue: CreationOptional<string | null>;
// //   declare approvalAboveValue: CreationOptional<string | null>;
// //   declare idCheckAboveValue: CreationOptional<string | null>;
// //   declare noCardApprovalAbove: CreationOptional<string | null>;
// //   declare noCardIdCheckAbove: CreationOptional<string | null>;
// //   declare dormantDays: CreationOptional<number>;
// //   declare dormantAboveValue: CreationOptional<string | null>;
// //   declare manualOverrideMax: CreationOptional<string | null>;
// //   declare manualOverrideRoles: CreationOptional<string[] | null>;
// //   declare otpTemplateName: string | null;
// //   declare velocityPerHour: CreationOptional<number>;
// //   declare velocityPerDay: CreationOptional<number>;
// //   declare updatedBy: string | null;
// //   declare createdAt: CreationOptional<Date>;
// //   declare updatedAt: CreationOptional<Date>;
// // }

// // LegacyMigrationSettings.init(
// //   {
// //     id: {
// //       type: DataTypes.UUID,
// //       defaultValue: DataTypes.UUIDV4,
// //       primaryKey: true,
// //     },
// //     tenantId: {
// //       type: DataTypes.UUID,
// //       allowNull: false,
// //       unique: true,
// //       references: { model: Tenant, key: "id" },
// //     },
// //     mode: {
// //       type: DataTypes.ENUM("off", "shadow", "enforce"),
// //       allowNull: false,
// //       defaultValue: "off",
// //     },
// //     secretEncrypted: { type: DataTypes.TEXT, allowNull: true },
// //     sourceLabel: {
// //       type: DataTypes.STRING(60),
// //       allowNull: false,
// //       defaultValue: "legacy",
// //     },
// //     codeTtlMin: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 15 },
// //     maxCardsPerMigration: {
// //       type: DataTypes.INTEGER,
// //       allowNull: false,
// //       defaultValue: 5,
// //     },
// //     requirePhoneMatch: {
// //       type: DataTypes.BOOLEAN,
// //       allowNull: false,
// //       defaultValue: true,
// //     },
// //     oldUidPattern: { type: DataTypes.STRING(120), allowNull: true },
// //     newUidPattern: { type: DataTypes.STRING(120), allowNull: true },
// //     otpAboveValue: {
// //       type: DataTypes.DECIMAL(10, 2),
// //       allowNull: true,
// //       defaultValue: null,
// //     },
// //     approvalAboveValue: {
// //       type: DataTypes.DECIMAL(10, 2),
// //       allowNull: true,
// //       defaultValue: null,
// //     },
// //     idCheckAboveValue: {
// //       type: DataTypes.DECIMAL(10, 2),
// //       allowNull: true,
// //       defaultValue: null,
// //     },
// //     noCardApprovalAbove: {
// //       type: DataTypes.DECIMAL(10, 2),
// //       allowNull: true,
// //       defaultValue: "5000.00",
// //     },
// //     noCardIdCheckAbove: {
// //       type: DataTypes.DECIMAL(10, 2),
// //       allowNull: true,
// //       defaultValue: "10000.00",
// //     },
// //     dormantDays: {
// //       type: DataTypes.INTEGER,
// //       allowNull: false,
// //       defaultValue: 365,
// //     },
// //     dormantAboveValue: {
// //       type: DataTypes.DECIMAL(10, 2),
// //       allowNull: true,
// //       defaultValue: "2000.00",
// //     },
// //     manualOverrideMax: {
// //       type: DataTypes.DECIMAL(10, 2),
// //       allowNull: true,
// //       defaultValue: "20000.00",
// //     },
// //     manualOverrideRoles: { type: DataTypes.JSON, allowNull: true },
// //     otpTemplateName: { type: DataTypes.STRING(100), allowNull: true },
// //     velocityPerHour: {
// //       type: DataTypes.INTEGER,
// //       allowNull: false,
// //       defaultValue: 5,
// //     },
// //     velocityPerDay: {
// //       type: DataTypes.INTEGER,
// //       allowNull: false,
// //       defaultValue: 25,
// //     },
// //     updatedBy: { type: DataTypes.UUID, allowNull: true },
// //     createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
// //     updatedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
// //   },
// //   {
// //     tableName: "legacy_migration_settings",
// //     sequelize,
// //     underscored: true,
// //     timestamps: true,
// //   },
// // );

// // export default LegacyMigrationSettings;

// import {
//   CreationOptional,
//   DataTypes,
//   InferAttributes,
//   InferCreationAttributes,
//   Model,
// } from "sequelize";
// import sequelize from "./sequelize";
// import Tenant from "./tenant";

// // NEW (Secure legacy migration) - one row per tenant. NO row (or mode
// // "off") = the feature is off and migration behaves exactly as before.
// export type LegacyMigrationMode = "off" | "shadow" | "enforce";

// class LegacyMigrationSettings extends Model<
//   InferAttributes<LegacyMigrationSettings>,
//   InferCreationAttributes<LegacyMigrationSettings>
// > {
//   declare id: CreationOptional<string>;
//   declare tenantId: string;
//   declare mode: CreationOptional<LegacyMigrationMode>;
//   // AES-256-GCM (utils/crypto.util) - never returned by any API.
//   declare secretEncrypted: string | null;
//   declare sourceLabel: CreationOptional<string>;
//   declare codeTtlMin: CreationOptional<number>;
//   declare maxCardsPerMigration: CreationOptional<number>;
//   declare requirePhoneMatch: CreationOptional<boolean>;
//   declare oldUidPattern: string | null;
//   declare newUidPattern: string | null;
//   declare otpAboveValue: CreationOptional<string | null>;
//   declare approvalAboveValue: CreationOptional<string | null>;
//   declare idCheckAboveValue: CreationOptional<string | null>;
//   declare noCardApprovalAbove: CreationOptional<string | null>;
//   declare noCardIdCheckAbove: CreationOptional<string | null>;
//   declare dormantDays: CreationOptional<number>;
//   declare dormantAboveValue: CreationOptional<string | null>;
//   declare manualOverrideMax: CreationOptional<string | null>;
//   declare manualOverrideRoles: CreationOptional<string[] | null>;
//   declare otpTemplateName: string | null;
//   declare velocityPerHour: CreationOptional<number>;
//   declare velocityPerDay: CreationOptional<number>;
//   declare legacyVipBonusEnabled: CreationOptional<boolean>;
//   declare legacyVipBonusPct: CreationOptional<number>;
//   declare legacyVipBonusLocationIds: CreationOptional<string[] | null>;
//   declare updatedBy: string | null;
//   declare createdAt: CreationOptional<Date>;
//   declare updatedAt: CreationOptional<Date>;
// }

// LegacyMigrationSettings.init(
//   {
//     id: {
//       type: DataTypes.UUID,
//       defaultValue: DataTypes.UUIDV4,
//       primaryKey: true,
//     },
//     tenantId: {
//       type: DataTypes.UUID,
//       allowNull: false,
//       unique: true,
//       references: { model: Tenant, key: "id" },
//     },
//     mode: {
//       type: DataTypes.ENUM("off", "shadow", "enforce"),
//       allowNull: false,
//       defaultValue: "off",
//     },
//     secretEncrypted: { type: DataTypes.TEXT, allowNull: true },
//     sourceLabel: {
//       type: DataTypes.STRING(60),
//       allowNull: false,
//       defaultValue: "legacy",
//     },
//     codeTtlMin: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 15 },
//     maxCardsPerMigration: {
//       type: DataTypes.INTEGER,
//       allowNull: false,
//       defaultValue: 5,
//     },
//     requirePhoneMatch: {
//       type: DataTypes.BOOLEAN,
//       allowNull: false,
//       defaultValue: true,
//     },
//     oldUidPattern: { type: DataTypes.STRING(120), allowNull: true },
//     newUidPattern: { type: DataTypes.STRING(120), allowNull: true },
//     otpAboveValue: {
//       type: DataTypes.DECIMAL(10, 2),
//       allowNull: true,
//       defaultValue: null,
//     },
//     approvalAboveValue: {
//       type: DataTypes.DECIMAL(10, 2),
//       allowNull: true,
//       defaultValue: null,
//     },
//     idCheckAboveValue: {
//       type: DataTypes.DECIMAL(10, 2),
//       allowNull: true,
//       defaultValue: null,
//     },
//     noCardApprovalAbove: {
//       type: DataTypes.DECIMAL(10, 2),
//       allowNull: true,
//       defaultValue: "5000.00",
//     },
//     noCardIdCheckAbove: {
//       type: DataTypes.DECIMAL(10, 2),
//       allowNull: true,
//       defaultValue: "10000.00",
//     },
//     dormantDays: {
//       type: DataTypes.INTEGER,
//       allowNull: false,
//       defaultValue: 365,
//     },
//     dormantAboveValue: {
//       type: DataTypes.DECIMAL(10, 2),
//       allowNull: true,
//       defaultValue: "2000.00",
//     },
//     manualOverrideMax: {
//       type: DataTypes.DECIMAL(10, 2),
//       allowNull: true,
//       defaultValue: "20000.00",
//     },
//     manualOverrideRoles: { type: DataTypes.JSON, allowNull: true },
//     otpTemplateName: { type: DataTypes.STRING(100), allowNull: true },
//     velocityPerHour: {
//       type: DataTypes.INTEGER,
//       allowNull: false,
//       defaultValue: 5,
//     },
//     velocityPerDay: {
//       type: DataTypes.INTEGER,
//       allowNull: false,
//       defaultValue: 25,
//     },
//     legacyVipBonusEnabled: {
//       type: DataTypes.BOOLEAN,
//       allowNull: false,
//       defaultValue: false,
//     },
//     legacyVipBonusPct: {
//       type: DataTypes.INTEGER,
//       allowNull: false,
//       defaultValue: 10,
//     },
//     // null = every branch; array = only migrations done at these branches
//     legacyVipBonusLocationIds: { type: DataTypes.JSON, allowNull: true },
//     updatedBy: { type: DataTypes.UUID, allowNull: true },
//     createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
//     updatedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
//   },
//   {
//     tableName: "legacy_migration_settings",
//     sequelize,
//     underscored: true,
//     timestamps: true,
//   },
// );

// export default LegacyMigrationSettings;

// import {
//   CreationOptional,
//   DataTypes,
//   InferAttributes,
//   InferCreationAttributes,
//   Model,
// } from "sequelize";
// import sequelize from "./sequelize";
// import Tenant from "./tenant";

// // NEW (Secure legacy migration) - one row per tenant. NO row (or mode
// // "off") = the feature is off and migration behaves exactly as before.
// export type LegacyMigrationMode = "off" | "shadow" | "enforce";

// class LegacyMigrationSettings extends Model<
//   InferAttributes<LegacyMigrationSettings>,
//   InferCreationAttributes<LegacyMigrationSettings>
// > {
//   declare id: CreationOptional<string>;
//   declare tenantId: string;
//   declare mode: CreationOptional<LegacyMigrationMode>;
//   // AES-256-GCM (utils/crypto.util) - never returned by any API.
//   declare secretEncrypted: string | null;
//   declare sourceLabel: CreationOptional<string>;
//   declare codeTtlMin: CreationOptional<number>;
//   declare maxCardsPerMigration: CreationOptional<number>;
//   declare requirePhoneMatch: CreationOptional<boolean>;
//   declare oldUidPattern: string | null;
//   declare newUidPattern: string | null;
//   declare otpAboveValue: CreationOptional<string | null>;
//   declare approvalAboveValue: CreationOptional<string | null>;
//   declare idCheckAboveValue: CreationOptional<string | null>;
//   declare noCardApprovalAbove: CreationOptional<string | null>;
//   declare noCardIdCheckAbove: CreationOptional<string | null>;
//   declare dormantDays: CreationOptional<number>;
//   declare dormantAboveValue: CreationOptional<string | null>;
//   declare manualOverrideMax: CreationOptional<string | null>;
//   declare manualOverrideRoles: CreationOptional<string[] | null>;
//   declare otpTemplateName: string | null;
//   declare velocityPerHour: CreationOptional<number>;
//   declare velocityPerDay: CreationOptional<number>;
//   declare updatedBy: string | null;
//   declare createdAt: CreationOptional<Date>;
//   declare updatedAt: CreationOptional<Date>;
// }

// LegacyMigrationSettings.init(
//   {
//     id: {
//       type: DataTypes.UUID,
//       defaultValue: DataTypes.UUIDV4,
//       primaryKey: true,
//     },
//     tenantId: {
//       type: DataTypes.UUID,
//       allowNull: false,
//       unique: true,
//       references: { model: Tenant, key: "id" },
//     },
//     mode: {
//       type: DataTypes.ENUM("off", "shadow", "enforce"),
//       allowNull: false,
//       defaultValue: "off",
//     },
//     secretEncrypted: { type: DataTypes.TEXT, allowNull: true },
//     sourceLabel: {
//       type: DataTypes.STRING(60),
//       allowNull: false,
//       defaultValue: "legacy",
//     },
//     codeTtlMin: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 15 },
//     maxCardsPerMigration: {
//       type: DataTypes.INTEGER,
//       allowNull: false,
//       defaultValue: 5,
//     },
//     requirePhoneMatch: {
//       type: DataTypes.BOOLEAN,
//       allowNull: false,
//       defaultValue: true,
//     },
//     oldUidPattern: { type: DataTypes.STRING(120), allowNull: true },
//     newUidPattern: { type: DataTypes.STRING(120), allowNull: true },
//     otpAboveValue: {
//       type: DataTypes.DECIMAL(10, 2),
//       allowNull: true,
//       defaultValue: null,
//     },
//     approvalAboveValue: {
//       type: DataTypes.DECIMAL(10, 2),
//       allowNull: true,
//       defaultValue: null,
//     },
//     idCheckAboveValue: {
//       type: DataTypes.DECIMAL(10, 2),
//       allowNull: true,
//       defaultValue: null,
//     },
//     noCardApprovalAbove: {
//       type: DataTypes.DECIMAL(10, 2),
//       allowNull: true,
//       defaultValue: "5000.00",
//     },
//     noCardIdCheckAbove: {
//       type: DataTypes.DECIMAL(10, 2),
//       allowNull: true,
//       defaultValue: "10000.00",
//     },
//     dormantDays: {
//       type: DataTypes.INTEGER,
//       allowNull: false,
//       defaultValue: 365,
//     },
//     dormantAboveValue: {
//       type: DataTypes.DECIMAL(10, 2),
//       allowNull: true,
//       defaultValue: "2000.00",
//     },
//     manualOverrideMax: {
//       type: DataTypes.DECIMAL(10, 2),
//       allowNull: true,
//       defaultValue: "20000.00",
//     },
//     manualOverrideRoles: { type: DataTypes.JSON, allowNull: true },
//     otpTemplateName: { type: DataTypes.STRING(100), allowNull: true },
//     velocityPerHour: {
//       type: DataTypes.INTEGER,
//       allowNull: false,
//       defaultValue: 5,
//     },
//     velocityPerDay: {
//       type: DataTypes.INTEGER,
//       allowNull: false,
//       defaultValue: 25,
//     },
//     updatedBy: { type: DataTypes.UUID, allowNull: true },
//     createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
//     updatedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
//   },
//   {
//     tableName: "legacy_migration_settings",
//     sequelize,
//     underscored: true,
//     timestamps: true,
//   },
// );

// export default LegacyMigrationSettings;

import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from "sequelize";
import sequelize from "./sequelize";
import Tenant from "./tenant";

// NEW (Secure legacy migration) - one row per tenant. NO row (or mode
// "off") = the feature is off and migration behaves exactly as before.
export type LegacyMigrationMode = "off" | "shadow" | "enforce";

class LegacyMigrationSettings extends Model<
  InferAttributes<LegacyMigrationSettings>,
  InferCreationAttributes<LegacyMigrationSettings>
> {
  declare id: CreationOptional<string>;
  declare tenantId: string;
  declare mode: CreationOptional<LegacyMigrationMode>;
  // AES-256-GCM (utils/crypto.util) - never returned by any API.
  declare secretEncrypted: string | null;
  declare sourceLabel: CreationOptional<string>;
  declare codeTtlMin: CreationOptional<number>;
  declare maxCardsPerMigration: CreationOptional<number>;
  declare requirePhoneMatch: CreationOptional<boolean>;
  declare oldUidPattern: string | null;
  declare newUidPattern: string | null;
  declare otpAboveValue: CreationOptional<string | null>;
  declare approvalAboveValue: CreationOptional<string | null>;
  declare idCheckAboveValue: CreationOptional<string | null>;
  declare noCardApprovalAbove: CreationOptional<string | null>;
  declare noCardIdCheckAbove: CreationOptional<string | null>;
  declare dormantDays: CreationOptional<number>;
  declare dormantAboveValue: CreationOptional<string | null>;
  declare manualOverrideMax: CreationOptional<string | null>;
  declare manualOverrideRoles: CreationOptional<string[] | null>;
  declare otpTemplateName: string | null;
  declare velocityPerHour: CreationOptional<number>;
  declare velocityPerDay: CreationOptional<number>;
  // NEW - when false, no second person is asked to approve (OTP stays).
  declare requireSecondApproval: CreationOptional<boolean>;
  declare legacyVipBonusEnabled: CreationOptional<boolean>;
  declare legacyVipBonusPct: CreationOptional<number>;
  declare legacyVipBonusLocationIds: CreationOptional<string[] | null>;
  declare updatedBy: string | null;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

LegacyMigrationSettings.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    tenantId: {
      type: DataTypes.UUID,
      allowNull: false,
      unique: true,
      references: { model: Tenant, key: "id" },
    },
    mode: {
      type: DataTypes.ENUM("off", "shadow", "enforce"),
      allowNull: false,
      defaultValue: "off",
    },
    secretEncrypted: { type: DataTypes.TEXT, allowNull: true },
    sourceLabel: {
      type: DataTypes.STRING(60),
      allowNull: false,
      defaultValue: "legacy",
    },
    codeTtlMin: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 15 },
    maxCardsPerMigration: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 5,
    },
    requirePhoneMatch: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    },
    oldUidPattern: { type: DataTypes.STRING(120), allowNull: true },
    newUidPattern: { type: DataTypes.STRING(120), allowNull: true },
    otpAboveValue: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: true,
      defaultValue: null,
    },
    approvalAboveValue: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: true,
      defaultValue: null,
    },
    idCheckAboveValue: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: true,
      defaultValue: null,
    },
    noCardApprovalAbove: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: true,
      defaultValue: "5000.00",
    },
    noCardIdCheckAbove: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: true,
      defaultValue: "10000.00",
    },
    dormantDays: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 365,
    },
    dormantAboveValue: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: true,
      defaultValue: "2000.00",
    },
    manualOverrideMax: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: true,
      defaultValue: "20000.00",
    },
    manualOverrideRoles: { type: DataTypes.JSON, allowNull: true },
    otpTemplateName: { type: DataTypes.STRING(100), allowNull: true },
    velocityPerHour: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 5,
    },
    velocityPerDay: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 25,
    },
    // NEW - default TRUE = exactly the old behaviour (second-person approval).
    requireSecondApproval: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    },
    legacyVipBonusEnabled: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    legacyVipBonusPct: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 10,
    },
    // null = every branch; array = only migrations done at these branches
    legacyVipBonusLocationIds: { type: DataTypes.JSON, allowNull: true },
    updatedBy: { type: DataTypes.UUID, allowNull: true },
    createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    updatedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  },
  {
    tableName: "legacy_migration_settings",
    sequelize,
    underscored: true,
    timestamps: true,
  },
);

export default LegacyMigrationSettings;
