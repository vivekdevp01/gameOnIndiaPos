import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from "sequelize";
import sequelize from "./sequelize";

class AppUpdateSettings extends Model<
  InferAttributes<AppUpdateSettings>,
  InferCreationAttributes<AppUpdateSettings>
> {
  declare id: number; // always 1 - single-row table
  declare paused: CreationOptional<boolean>;
  declare pausedReason: string | null;
  declare updatedBy: string | null;
  declare updatedAt: CreationOptional<Date>;
}

AppUpdateSettings.init(
  {
    id: { type: DataTypes.TINYINT.UNSIGNED, primaryKey: true },
    paused: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    pausedReason: { type: DataTypes.STRING(300), allowNull: true },
    updatedBy: { type: DataTypes.UUID, allowNull: true },
    updatedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  },
  {
    tableName: "app_update_settings",
    sequelize,
    underscored: true,
    timestamps: false,
  },
);

export default AppUpdateSettings;
