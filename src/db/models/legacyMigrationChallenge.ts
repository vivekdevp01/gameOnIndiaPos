import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from "sequelize";
import sequelize from "./sequelize";
import Tenant from "./tenant";

// NEW (Secure legacy migration) - purpose-scoped OTP / manager-approval
// challenges. Deliberately NOT the customer-portal OTP store: that one is
// keyed by tenant+phone only, so sharing it would let a portal login OTP
// unlock a migration (and the reverse).
//   otp           - code sent to the phone being recorded
//   approval      - a second person's username+password check, bound to the
//                   exact set of old cards + total + phone + acting user
//   approval_fail - one row per failed approval attempt (lockout counter)
export type ChallengePurpose = "otp" | "approval" | "approval_fail";

class LegacyMigrationChallenge extends Model<
  InferAttributes<LegacyMigrationChallenge>,
  InferCreationAttributes<LegacyMigrationChallenge>
> {
  declare id: CreationOptional<string>;
  declare tenantId: string;
  declare purpose: ChallengePurpose;
  declare phone: string | null;
  declare codeHash: string | null;
  declare attempts: CreationOptional<number>;
  declare subjectHash: string | null;
  declare actingUserId: string | null;
  declare approverId: string | null;
  declare locationId: string | null;
  declare ref: string | null;
  declare reason: string | null;
  declare expiresAt: Date;
  declare verifiedAt: Date | null;
  declare consumedAt: Date | null;
  declare createdAt: CreationOptional<Date>;
}

LegacyMigrationChallenge.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    tenantId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: Tenant, key: "id" },
    },
    purpose: {
      type: DataTypes.ENUM("otp", "approval", "approval_fail"),
      allowNull: false,
    },
    phone: { type: DataTypes.STRING(20), allowNull: true },
    codeHash: { type: DataTypes.STRING(64), allowNull: true },
    attempts: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    subjectHash: { type: DataTypes.STRING(64), allowNull: true },
    actingUserId: { type: DataTypes.UUID, allowNull: true },
    approverId: { type: DataTypes.UUID, allowNull: true },
    locationId: { type: DataTypes.UUID, allowNull: true },
    ref: { type: DataTypes.STRING(150), allowNull: true },
    reason: { type: DataTypes.TEXT, allowNull: true },
    expiresAt: { type: DataTypes.DATE, allowNull: false },
    verifiedAt: { type: DataTypes.DATE, allowNull: true },
    consumedAt: { type: DataTypes.DATE, allowNull: true },
    createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  },
  {
    tableName: "legacy_migration_challenges",
    sequelize,
    underscored: true,
    timestamps: false,
  },
);

export default LegacyMigrationChallenge;
