import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from "sequelize";
import sequelize from "./sequelize";
import Tenant from "./tenant";
import AttendanceDevice from "./attendanceDevice";

/** One raw punch from a device (shop local date + time). */
class AttendancePunch extends Model<
  InferAttributes<AttendancePunch>,
  InferCreationAttributes<AttendancePunch>
> {
  declare id: CreationOptional<string>;
  declare tenantId: string;
  declare locationId: string;
  declare deviceId: string;
  declare employeeId: string | null;
  declare deviceUserId: string;
  declare punchDate: string; // YYYY-MM-DD
  declare punchTime: string; // HH:mm:ss
  declare processed: CreationOptional<boolean>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

AttendancePunch.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    tenantId: { type: DataTypes.UUID, allowNull: false },
    locationId: { type: DataTypes.UUID, allowNull: false },
    deviceId: { type: DataTypes.UUID, allowNull: false },
    employeeId: { type: DataTypes.UUID, allowNull: true },
    deviceUserId: { type: DataTypes.STRING(40), allowNull: false },
    punchDate: { type: DataTypes.DATEONLY, allowNull: false },
    punchTime: { type: DataTypes.TIME, allowNull: false },
    processed: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    updatedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  },
  {
    tableName: "attendance_punches",
    sequelize,
    underscored: true,
    timestamps: true,
  },
);

Tenant.hasMany(AttendancePunch, { foreignKey: "tenantId" });
AttendanceDevice.hasMany(AttendancePunch, { foreignKey: "deviceId" });

export default AttendancePunch;
