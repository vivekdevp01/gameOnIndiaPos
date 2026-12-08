import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from "sequelize";
import sequelize from "./sequelize";

class PeriodicReportLog extends Model<
  InferAttributes<PeriodicReportLog>,
  InferCreationAttributes<PeriodicReportLog>
> {
  declare id: CreationOptional<string>;
  declare tenantId: string;
  declare locationId: string | null;
  declare scopeKey: string;
  declare kind: "monthly" | "quarterly" | "yearly";
  declare periodStart: string;
  declare periodEnd: string;
  declare channel: "email" | "whatsapp";
  declare status: "sent" | "failed";
  declare triggerType: CreationOptional<"auto" | "test">;
  declare recipientsCount: CreationOptional<number>;
  declare error: string | null;
  declare createdAt: CreationOptional<Date>;
}

PeriodicReportLog.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    tenantId: { type: DataTypes.UUID, allowNull: false },
    locationId: { type: DataTypes.UUID, allowNull: true },
    scopeKey: { type: DataTypes.STRING(40), allowNull: false },
    kind: {
      type: DataTypes.ENUM("monthly", "quarterly", "yearly"),
      allowNull: false,
    },
    periodStart: { type: DataTypes.DATEONLY, allowNull: false },
    periodEnd: { type: DataTypes.DATEONLY, allowNull: false },
    channel: { type: DataTypes.ENUM("email", "whatsapp"), allowNull: false },
    status: { type: DataTypes.ENUM("sent", "failed"), allowNull: false },
    triggerType: {
      type: DataTypes.ENUM("auto", "test"),
      defaultValue: "auto",
    },
    recipientsCount: { type: DataTypes.INTEGER, defaultValue: 0 },
    error: { type: DataTypes.STRING(500), allowNull: true },
    createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  },
  {
    tableName: "periodic_report_logs",
    sequelize,
    underscored: true,
    timestamps: false,
  },
);

export default PeriodicReportLog;
