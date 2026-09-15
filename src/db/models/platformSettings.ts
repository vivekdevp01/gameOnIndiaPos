import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
} from "sequelize";
import { Model } from "sequelize";
import sequelize from "./sequelize";

class PlatformSettings extends Model<
  InferAttributes<PlatformSettings>,
  InferCreationAttributes<PlatformSettings>
> {
  declare id: CreationOptional<number>; // always 1 - single-row table
  declare maintenanceMode: CreationOptional<boolean>;
  declare maintenanceMessage: string | null;
  declare updatedAt: CreationOptional<Date>;
}

PlatformSettings.init(
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
    },
    maintenanceMode: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    maintenanceMessage: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    updatedAt: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
    },
  },
  {
    sequelize,
    modelName: "PlatformSettings",
    tableName: "platform_settings",
    timestamps: true,
    createdAt: false,
  },
);

export default PlatformSettings;
