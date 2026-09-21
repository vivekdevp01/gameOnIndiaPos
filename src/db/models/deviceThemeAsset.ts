import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from "sequelize";
import sequelize from "./sequelize";
import Device from "./device";

// One row per uploaded theme image (logo/background/ad). filename is
// a server-generated UUID (never vendor- or user-supplied) so
// DownloadImg's lookup can go straight by filename alone, safely,
// with no deviceId in the request at all - matching the vendor
// protocol exactly rather than asking the reader to send something
// it never will.
class DeviceThemeAsset extends Model<
  InferAttributes<DeviceThemeAsset>,
  InferCreationAttributes<DeviceThemeAsset>
> {
  declare id: CreationOptional<string>;
  declare deviceId: string;
  declare filename: string;
  declare assetType: "logo" | "background" | "ad";
  declare cloudinaryUrl: string;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

DeviceThemeAsset.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    deviceId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: Device, key: "id" },
    },
    filename: {
      type: DataTypes.STRING(100),
      allowNull: false,
      unique: true,
    },
    assetType: {
      type: DataTypes.ENUM("logo", "background", "ad"),
      allowNull: false,
    },
    cloudinaryUrl: { type: DataTypes.STRING(500), allowNull: false },
    createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    updatedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  },
  {
    tableName: "device_theme_assets",
    sequelize,
    underscored: true,
    timestamps: true,
  },
);

Device.hasMany(DeviceThemeAsset, {
  foreignKey: "deviceId",
  onDelete: "CASCADE",
});
DeviceThemeAsset.belongsTo(Device, {
  foreignKey: "deviceId",
  onDelete: "CASCADE",
});

export default DeviceThemeAsset;
