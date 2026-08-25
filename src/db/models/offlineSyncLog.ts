// src/db/models/offlineSyncLog.ts
import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from "sequelize";
import sequelize from "./sequelize";
import Tenant from "./tenant";
import Location from "./location";
import Card from "./card";
import User from "./user";

class OfflineSyncLog extends Model<
  InferAttributes<OfflineSyncLog>,
  InferCreationAttributes<OfflineSyncLog>
> {
  declare id: string; // client-generated - the idempotency key itself, not a UUIDV4 default here
  declare tenantId: string;
  declare locationId: string;
  declare cardId: string;
  declare actionType: "recharge" | "deduct";
  declare amount: string;
  declare status: CreationOptional<"applied" | "flagged">;
  declare balanceAfter: string;
  declare clientRecordedAt: Date;
  declare appliedAt: CreationOptional<Date>;
  declare appliedBy: string;
}

OfflineSyncLog.init(
  {
    id: { type: DataTypes.UUID, primaryKey: true }, // no defaultValue - always supplied by the client
    tenantId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: Tenant, key: "id" },
    },
    locationId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: Location, key: "id" },
    },
    cardId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: Card, key: "id" },
    },
    actionType: {
      type: DataTypes.ENUM("recharge", "deduct"),
      allowNull: false,
    },
    amount: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
    status: {
      type: DataTypes.ENUM("applied", "flagged"),
      allowNull: false,
      defaultValue: "applied",
    },
    balanceAfter: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
    clientRecordedAt: { type: DataTypes.DATE, allowNull: false },
    appliedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    appliedBy: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: User, key: "id" },
    },
  },
  {
    tableName: "offline_sync_logs",
    sequelize,
    underscored: true,
    timestamps: false,
  },
);

Tenant.hasMany(OfflineSyncLog, {
  foreignKey: "tenantId",
  onDelete: "RESTRICT",
});
OfflineSyncLog.belongsTo(Tenant, {
  foreignKey: "tenantId",
  onDelete: "RESTRICT",
});

Location.hasMany(OfflineSyncLog, {
  foreignKey: "locationId",
  onDelete: "RESTRICT",
});
OfflineSyncLog.belongsTo(Location, {
  foreignKey: "locationId",
  onDelete: "RESTRICT",
});

Card.hasMany(OfflineSyncLog, { foreignKey: "cardId", onDelete: "RESTRICT" });
OfflineSyncLog.belongsTo(Card, { foreignKey: "cardId", onDelete: "RESTRICT" });

User.hasMany(OfflineSyncLog, { foreignKey: "appliedBy", onDelete: "RESTRICT" });
OfflineSyncLog.belongsTo(User, {
  foreignKey: "appliedBy",
  onDelete: "RESTRICT",
  as: "applier",
});

export default OfflineSyncLog;
