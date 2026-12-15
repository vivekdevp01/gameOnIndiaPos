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

/** A work shift of one branch (start, end, grace before "late"). */
class AttendanceShift extends Model<
  InferAttributes<AttendanceShift>,
  InferCreationAttributes<AttendanceShift>
> {
  declare id: CreationOptional<string>;
  declare tenantId: string;
  declare locationId: string;
  declare name: string;
  declare startTime: string; // HH:mm:ss
  declare endTime: string; // HH:mm:ss (earlier than start = night shift)
  declare graceMinutes: CreationOptional<number>;
  declare isActive: CreationOptional<boolean>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

AttendanceShift.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    tenantId: { type: DataTypes.UUID, allowNull: false },
    locationId: { type: DataTypes.UUID, allowNull: false },
    name: { type: DataTypes.STRING(60), allowNull: false },
    startTime: { type: DataTypes.TIME, allowNull: false },
    endTime: { type: DataTypes.TIME, allowNull: false },
    graceMinutes: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 10,
    },
    isActive: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
    createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    updatedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  },
  {
    tableName: "attendance_shifts",
    sequelize,
    underscored: true,
    timestamps: true,
  },
);

Tenant.hasMany(AttendanceShift, { foreignKey: "tenantId" });
Location.hasMany(AttendanceShift, { foreignKey: "locationId" });

export default AttendanceShift;
