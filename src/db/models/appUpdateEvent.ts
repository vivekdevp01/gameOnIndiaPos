import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from "sequelize";
import sequelize from "./sequelize";

class AppUpdateEvent extends Model<
  InferAttributes<AppUpdateEvent>,
  InferCreationAttributes<AppUpdateEvent>
> {
  declare id: CreationOptional<number>;
  declare tenantId: string;
  declare locationId: string | null;
  declare deviceId: string;
  declare event: string;
  declare fromVersion: string | null;
  declare toVersion: string | null;
  declare message: string | null;
  declare createdAt: CreationOptional<Date>;
}

AppUpdateEvent.init(
  {
    id: {
      type: DataTypes.BIGINT.UNSIGNED,
      autoIncrement: true,
      primaryKey: true,
    },
    tenantId: { type: DataTypes.UUID, allowNull: false },
    locationId: { type: DataTypes.UUID, allowNull: true },
    deviceId: { type: DataTypes.STRING(64), allowNull: false },
    event: { type: DataTypes.STRING(24), allowNull: false },
    fromVersion: { type: DataTypes.STRING(32), allowNull: true },
    toVersion: { type: DataTypes.STRING(32), allowNull: true },
    message: { type: DataTypes.STRING(400), allowNull: true },
    createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  },
  {
    tableName: "app_update_events",
    sequelize,
    underscored: true,
    timestamps: false,
  },
);

export default AppUpdateEvent;
