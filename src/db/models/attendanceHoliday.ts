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

/** A public / company holiday of one branch. */
class AttendanceHoliday extends Model<
  InferAttributes<AttendanceHoliday>,
  InferCreationAttributes<AttendanceHoliday>
> {
  declare id: CreationOptional<string>;
  declare tenantId: string;
  declare locationId: string;
  declare holidayDate: string; // YYYY-MM-DD
  declare name: string;
  declare createdBy: string | null;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

AttendanceHoliday.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    tenantId: { type: DataTypes.UUID, allowNull: false },
    locationId: { type: DataTypes.UUID, allowNull: false },
    holidayDate: { type: DataTypes.DATEONLY, allowNull: false },
    name: { type: DataTypes.STRING(100), allowNull: false },
    createdBy: { type: DataTypes.UUID, allowNull: true },
    createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    updatedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  },
  {
    tableName: "attendance_holidays",
    sequelize,
    underscored: true,
    timestamps: true,
  },
);

Tenant.hasMany(AttendanceHoliday, { foreignKey: "tenantId" });
Location.hasMany(AttendanceHoliday, { foreignKey: "locationId" });

export default AttendanceHoliday;
