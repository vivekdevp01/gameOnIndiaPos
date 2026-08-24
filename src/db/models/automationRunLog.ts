// src/db/models/automationRunLog.ts
import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from "sequelize";
import sequelize from "./sequelize";
import Tenant from "./tenant";
import AutomationRule from "./automationRule";

class AutomationRunLog extends Model<
  InferAttributes<AutomationRunLog>,
  InferCreationAttributes<AutomationRunLog>
> {
  declare id: CreationOptional<string>;
  declare tenantId: string;
  declare ruleId: string;
  declare status: "success" | "failed";
  declare message: string | null;
  declare ranAt: CreationOptional<Date>;
  declare durationMs: number | null;
}

AutomationRunLog.init(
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
    ruleId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: AutomationRule, key: "id" },
    },
    status: { type: DataTypes.ENUM("success", "failed"), allowNull: false },
    message: { type: DataTypes.TEXT, allowNull: true },
    ranAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    durationMs: { type: DataTypes.INTEGER, allowNull: true },
  },
  {
    tableName: "automation_run_logs",
    sequelize,
    underscored: true,
    timestamps: false,
  },
);

Tenant.hasMany(AutomationRunLog, {
  foreignKey: "tenantId",
  onDelete: "RESTRICT",
});
AutomationRunLog.belongsTo(Tenant, {
  foreignKey: "tenantId",
  onDelete: "RESTRICT",
});

AutomationRule.hasMany(AutomationRunLog, {
  foreignKey: "ruleId",
  as: "RunLogs",
  onDelete: "RESTRICT",
});
AutomationRunLog.belongsTo(AutomationRule, {
  foreignKey: "ruleId",
  onDelete: "RESTRICT",
});

export default AutomationRunLog;
