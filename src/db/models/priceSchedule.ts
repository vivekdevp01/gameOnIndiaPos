// src/db/models/priceSchedule.ts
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
import User from "./user";

class PriceSchedule extends Model<
  InferAttributes<PriceSchedule>,
  InferCreationAttributes<PriceSchedule>
> {
  declare id: CreationOptional<string>;
  declare tenantId: string;
  declare locationId: string;
  declare deviceIds: string[];
  declare ruleType: "one_off" | "recurring";
  declare newPrice: string;
  declare note: string | null;
  declare effectiveAt: Date | null;
  declare revertAt: Date | null;
  declare daysOfWeek: number[] | null;
  declare startTime: string | null;
  declare endTime: string | null;
  // Keyed by device id - {"device-uuid": "20.00", ...} - so a
  // multi-device schedule spanning devices with different starting
  // prices can revert each one to its own real original value, not a
  // single shared number.
  declare originalPrices: Record<string, string>;
  declare status: CreationOptional<
    "pending" | "active" | "applied" | "reverted" | "cancelled"
  >;
  // Explicit state the cron tick checks rather than inferring it from
  // a device's live price - see the migration's comment on this
  // column for why.
  declare currentlyActive: CreationOptional<boolean>;
  declare createdBy: string;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

PriceSchedule.init(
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
    locationId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: Location, key: "id" },
    },
    deviceIds: { type: DataTypes.JSON, allowNull: false },
    ruleType: {
      type: DataTypes.ENUM("one_off", "recurring"),
      allowNull: false,
    },
    newPrice: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
    note: { type: DataTypes.STRING(255), allowNull: true },
    effectiveAt: { type: DataTypes.DATE, allowNull: true },
    revertAt: { type: DataTypes.DATE, allowNull: true },
    daysOfWeek: { type: DataTypes.JSON, allowNull: true },
    startTime: { type: DataTypes.TIME, allowNull: true },
    endTime: { type: DataTypes.TIME, allowNull: true },
    originalPrices: { type: DataTypes.JSON, allowNull: false },
    status: {
      type: DataTypes.ENUM(
        "pending",
        "active",
        "applied",
        "reverted",
        "cancelled",
      ),
      allowNull: false,
      defaultValue: "pending",
    },
    currentlyActive: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    createdBy: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: User, key: "id" },
    },
    createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    updatedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  },
  {
    tableName: "price_schedules",
    sequelize,
    underscored: true,
    timestamps: true,
  },
);

Tenant.hasMany(PriceSchedule, { foreignKey: "tenantId", onDelete: "RESTRICT" });
PriceSchedule.belongsTo(Tenant, {
  foreignKey: "tenantId",
  onDelete: "RESTRICT",
});

Location.hasMany(PriceSchedule, {
  foreignKey: "locationId",
  onDelete: "RESTRICT",
});
PriceSchedule.belongsTo(Location, {
  foreignKey: "locationId",
  onDelete: "RESTRICT",
});

User.hasMany(PriceSchedule, { foreignKey: "createdBy", onDelete: "RESTRICT" });
PriceSchedule.belongsTo(User, {
  foreignKey: "createdBy",
  onDelete: "RESTRICT",
  as: "creator",
});

export default PriceSchedule;
