import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from "sequelize";
import sequelize from "./sequelize";

class PeriodicReportSetting extends Model<
  InferAttributes<PeriodicReportSetting>,
  InferCreationAttributes<PeriodicReportSetting>
> {
  declare id: CreationOptional<string>;
  declare tenantId: string;
  declare locationId: string | null; // null = all branches combined
  declare scopeKey: string; // location id, or "ALL"
  declare emailEnabled: CreationOptional<boolean>;
  declare emailRecipients: CreationOptional<string[] | null>;
  declare whatsappEnabled: CreationOptional<boolean>;
  declare whatsappNumbers: CreationOptional<string[] | null>;
  declare monthlyEnabled: CreationOptional<boolean>;
  declare quarterlyEnabled: CreationOptional<boolean>;
  declare yearlyEnabled: CreationOptional<boolean>;
  declare sendTime: CreationOptional<string>; // "HH:MM" IST
  declare activeSince: string; // yyyy-mm-dd (IST) - no historical blast
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

PeriodicReportSetting.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    tenantId: { type: DataTypes.UUID, allowNull: false },
    locationId: { type: DataTypes.UUID, allowNull: true },
    scopeKey: { type: DataTypes.STRING(40), allowNull: false },
    emailEnabled: { type: DataTypes.BOOLEAN, defaultValue: false },
    emailRecipients: { type: DataTypes.JSON, allowNull: true },
    whatsappEnabled: { type: DataTypes.BOOLEAN, defaultValue: false },
    whatsappNumbers: { type: DataTypes.JSON, allowNull: true },
    monthlyEnabled: { type: DataTypes.BOOLEAN, defaultValue: false },
    quarterlyEnabled: { type: DataTypes.BOOLEAN, defaultValue: false },
    yearlyEnabled: { type: DataTypes.BOOLEAN, defaultValue: false },
    sendTime: { type: DataTypes.STRING(5), defaultValue: "09:00" },
    activeSince: { type: DataTypes.DATEONLY, allowNull: false },
    createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    updatedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  },
  {
    tableName: "periodic_report_settings",
    sequelize,
    underscored: true,
    timestamps: true,
  },
);

export default PeriodicReportSetting;
