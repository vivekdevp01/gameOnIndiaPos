// src/db/models/automationRule.ts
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

class AutomationRule extends Model<
  InferAttributes<AutomationRule>,
  InferCreationAttributes<AutomationRule>
> {
  declare id: CreationOptional<string>;
  declare tenantId: string;
  declare locationId: string | null;
  declare jobType:
    | "eod_report"
    | "booking_reminder"
    | "attendance_nag"
    | "package_activate"
    | "package_deactivate";
  declare config: Record<string, any>;
  declare scheduleType: "recurring" | "one_off";
  declare cronExpression: string | null;
  declare runAt: Date | null;
  declare status: CreationOptional<
    "active" | "paused" | "completed" | "cancelled"
  >;
  declare lastRunAt: Date | null;
  declare createdBy: string;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

AutomationRule.init(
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
      allowNull: true,
      references: { model: Location, key: "id" },
    },
    jobType: {
      type: DataTypes.ENUM(
        "eod_report",
        "booking_reminder",
        "attendance_nag",
        "package_activate",
        "package_deactivate",
      ),
      allowNull: false,
    },
    config: { type: DataTypes.JSON, allowNull: false },
    scheduleType: {
      type: DataTypes.ENUM("recurring", "one_off"),
      allowNull: false,
    },
    cronExpression: { type: DataTypes.STRING(50), allowNull: true },
    runAt: { type: DataTypes.DATE, allowNull: true },
    status: {
      type: DataTypes.ENUM("active", "paused", "completed", "cancelled"),
      allowNull: false,
      defaultValue: "active",
    },
    lastRunAt: { type: DataTypes.DATE, allowNull: true },
    createdBy: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: User, key: "id" },
    },
    createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    updatedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  },
  {
    tableName: "automation_rules",
    sequelize,
    underscored: true,
    timestamps: true,
  },
);

Tenant.hasMany(AutomationRule, {
  foreignKey: "tenantId",
  onDelete: "RESTRICT",
});
AutomationRule.belongsTo(Tenant, {
  foreignKey: "tenantId",
  onDelete: "RESTRICT",
});

Location.hasMany(AutomationRule, {
  foreignKey: "locationId",
  onDelete: "RESTRICT",
});
AutomationRule.belongsTo(Location, {
  foreignKey: "locationId",
  onDelete: "RESTRICT",
});

User.hasMany(AutomationRule, { foreignKey: "createdBy", onDelete: "RESTRICT" });
AutomationRule.belongsTo(User, {
  foreignKey: "createdBy",
  onDelete: "RESTRICT",
  as: "creator",
});

export default AutomationRule;
