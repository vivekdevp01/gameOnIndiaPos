import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from "sequelize";
import sequelize from "./sequelize";

class AppDevice extends Model<
  InferAttributes<AppDevice>,
  InferCreationAttributes<AppDevice>
> {
  declare tenantId: string;
  declare deviceId: string;
  declare locationId: string | null;
  declare appVersion: string;
  declare platform: string | null;
  declare arch: string | null;
  declare osVersion: string | null;
  declare updateStatus: CreationOptional<string>;
  declare lastError: string | null;
  declare lastUserId: string | null;
  declare firstSeenAt: CreationOptional<Date>;
  declare lastSeenAt: CreationOptional<Date>;
}

AppDevice.init(
  {
    tenantId: { type: DataTypes.UUID, allowNull: false, primaryKey: true },
    deviceId: {
      type: DataTypes.STRING(64),
      allowNull: false,
      primaryKey: true,
    },
    locationId: { type: DataTypes.UUID, allowNull: true },
    appVersion: { type: DataTypes.STRING(32), allowNull: false },
    platform: { type: DataTypes.STRING(16), allowNull: true },
    arch: { type: DataTypes.STRING(16), allowNull: true },
    osVersion: { type: DataTypes.STRING(80), allowNull: true },
    updateStatus: {
      type: DataTypes.STRING(16),
      allowNull: false,
      defaultValue: "idle",
    },
    lastError: { type: DataTypes.STRING(300), allowNull: true },
    lastUserId: { type: DataTypes.UUID, allowNull: true },
    firstSeenAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    lastSeenAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  },
  { tableName: "app_devices", sequelize, underscored: true, timestamps: false },
);

export default AppDevice;
