import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from "sequelize";
import sequelize from "./sequelize";
import User from "./user";

// Deliberately no tenantId - firmware is a hardware-model concern
// (T12A/P08A), shared across every tenant's readers, not per-tenant
// business data.
class DeviceFirmwareVersion extends Model<
  InferAttributes<DeviceFirmwareVersion>,
  InferCreationAttributes<DeviceFirmwareVersion>
> {
  declare id: CreationOptional<string>;
  declare version: string;
  declare fileUrl: string;
  declare fileSizeBytes: number;
  declare isCurrent: CreationOptional<boolean>;
  declare uploadedBy: string | null;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

DeviceFirmwareVersion.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    version: { type: DataTypes.STRING(50), allowNull: false },
    fileUrl: { type: DataTypes.STRING(500), allowNull: false },
    fileSizeBytes: { type: DataTypes.INTEGER, allowNull: false },
    isCurrent: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    uploadedBy: {
      type: DataTypes.UUID,
      allowNull: true,
      references: { model: User, key: "id" },
    },
    createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    updatedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  },
  {
    tableName: "device_firmware_versions",
    sequelize,
    underscored: true,
    timestamps: true,
  },
);

User.hasMany(DeviceFirmwareVersion, {
  foreignKey: "uploadedBy",
  onDelete: "SET NULL",
});
DeviceFirmwareVersion.belongsTo(User, {
  foreignKey: "uploadedBy",
  onDelete: "SET NULL",
});

export default DeviceFirmwareVersion;
