import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from "sequelize";
import sequelize from "./sequelize";
import Tenant from "./tenant";
import Location from "./location";

/**
 * A fingerprint / face attendance device (to be connected later). The device
 * pushes punches with a secret token; only the SHA-256 of the token is kept.
 */
class AttendanceDevice extends Model<
  InferAttributes<AttendanceDevice>,
  InferCreationAttributes<AttendanceDevice>
> {
  declare id: CreationOptional<string>;
  declare tenantId: string;
  declare locationId: string;
  declare name: string;
  declare serialNo: string | null;
  declare tokenHash: string;
  declare status: CreationOptional<"active" | "disabled">;
  declare lastSeenAt: Date | null;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

AttendanceDevice.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    tenantId: { type: DataTypes.UUID, allowNull: false },
    locationId: { type: DataTypes.UUID, allowNull: false },
    name: { type: DataTypes.STRING(80), allowNull: false },
    serialNo: { type: DataTypes.STRING(80), allowNull: true },
    tokenHash: { type: DataTypes.CHAR(64), allowNull: false },
    status: {
      type: DataTypes.ENUM("active", "disabled"),
      allowNull: false,
      defaultValue: "active",
    },
    lastSeenAt: { type: DataTypes.DATE, allowNull: true },
    createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    updatedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  },
  {
    tableName: "attendance_devices",
    sequelize,
    underscored: true,
    timestamps: true,
  },
);

Tenant.hasMany(AttendanceDevice, { foreignKey: "tenantId" });
Location.hasMany(AttendanceDevice, { foreignKey: "locationId" });

export default AttendanceDevice;
