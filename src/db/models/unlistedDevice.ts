
import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from "sequelize";
import sequelize from "./sequelize";

class UnlistedDevice extends Model<
  InferAttributes<UnlistedDevice>,
  InferCreationAttributes<UnlistedDevice>
> {
  declare macAddress: string;
  declare deviceId: CreationOptional<string | null>; // vendor's deviceId, when known
  declare firstSeen: CreationOptional<Date>;
  declare lastSeen: CreationOptional<Date>;
}

UnlistedDevice.init(
  {
    macAddress: { type: DataTypes.STRING(20), primaryKey: true },
    deviceId: { type: DataTypes.STRING(50), allowNull: true },
    firstSeen: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    lastSeen: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  },
  {
    tableName: "unlisted_devices",
    sequelize,
    underscored: true,
    timestamps: false,
  },
);

export default UnlistedDevice;
