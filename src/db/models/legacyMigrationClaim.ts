import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from "sequelize";
import sequelize from "./sequelize";
import Tenant from "./tenant";

// NEW (Secure legacy migration) - one row per OLD card that has been
// migrated. The UNIQUE (tenant_id, source_label, record_key) index is the
// final guard against the same old card being migrated twice.
class LegacyMigrationClaim extends Model<
  InferAttributes<LegacyMigrationClaim>,
  InferCreationAttributes<LegacyMigrationClaim>
> {
  declare id: CreationOptional<string>;
  declare tenantId: string;
  declare locationId: string | null;
  declare sourceLabel: string;
  declare recordKey: string;
  declare oldRfid: string | null;
  declare jti: string | null;
  declare kind: CreationOptional<"verified" | "manual">;
  declare amountMain: string;
  declare amountBonus: string;
  declare amountTickets: number;
  declare customerId: string | null;
  declare cardId: string | null;
  declare walletTransactionId: string | null;
  declare groupId: string;
  declare claimedBy: string;
  declare approvedBy: string | null;
  declare claimedAt: CreationOptional<Date>;
  declare reason: string | null;
  declare status: CreationOptional<"active" | "voided">;
  declare meta: Record<string, unknown> | null;
  declare createdAt: CreationOptional<Date>;
}

LegacyMigrationClaim.init(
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
    locationId: { type: DataTypes.UUID, allowNull: true },
    sourceLabel: { type: DataTypes.STRING(60), allowNull: false },
    recordKey: { type: DataTypes.STRING(100), allowNull: false },
    oldRfid: { type: DataTypes.STRING(50), allowNull: true },
    jti: { type: DataTypes.STRING(64), allowNull: true },
    kind: {
      type: DataTypes.ENUM("verified", "manual"),
      allowNull: false,
      defaultValue: "verified",
    },
    amountMain: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      defaultValue: "0.00",
    },
    amountBonus: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      defaultValue: "0.00",
    },
    amountTickets: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },
    customerId: { type: DataTypes.UUID, allowNull: true },
    cardId: { type: DataTypes.UUID, allowNull: true },
    walletTransactionId: { type: DataTypes.UUID, allowNull: true },
    groupId: { type: DataTypes.UUID, allowNull: false },
    claimedBy: { type: DataTypes.UUID, allowNull: false },
    approvedBy: { type: DataTypes.UUID, allowNull: true },
    claimedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    reason: { type: DataTypes.TEXT, allowNull: true },
    status: {
      type: DataTypes.ENUM("active", "voided"),
      allowNull: false,
      defaultValue: "active",
    },
    meta: { type: DataTypes.JSON, allowNull: true },
    createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  },
  {
    tableName: "legacy_migration_claims",
    sequelize,
    underscored: true,
    timestamps: false,
  },
);

export default LegacyMigrationClaim;
