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
 * Which attendance features are switched on. One row per branch (an
 * override) and optionally one row with locationId = null (the company
 * default). A branch with no row uses the company default, and a company with
 * no row uses the built-in defaults (see utils/attendanceCalc.ts).
 */
class AttendanceSetting extends Model<
  InferAttributes<AttendanceSetting>,
  InferCreationAttributes<AttendanceSetting>
> {
  declare id: CreationOptional<string>;
  declare tenantId: string;
  declare locationId: string | null;
  declare config: Record<string, unknown>;
  declare updatedBy: string | null;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

AttendanceSetting.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    tenantId: { type: DataTypes.UUID, allowNull: false },
    locationId: { type: DataTypes.UUID, allowNull: true },
    config: { type: DataTypes.JSON, allowNull: false },
    updatedBy: { type: DataTypes.UUID, allowNull: true },
    createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    updatedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  },
  {
    tableName: "attendance_settings",
    sequelize,
    underscored: true,
    timestamps: true,
  },
);

Tenant.hasMany(AttendanceSetting, { foreignKey: "tenantId" });
Location.hasMany(AttendanceSetting, { foreignKey: "locationId" });

export default AttendanceSetting;
