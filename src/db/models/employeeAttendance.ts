// src/db/models/employeeAttendance.ts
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
import Employee from "./employee";
import User from "./user";

class EmployeeAttendance extends Model<
  InferAttributes<EmployeeAttendance>,
  InferCreationAttributes<EmployeeAttendance>
> {
  declare id: CreationOptional<string>;
  declare tenantId: string;
  declare locationId: string;
  declare employeeId: string;
  declare attendanceDate: string;
  declare status: "present" | "absent" | "half_day";
  // A general note the store manager can add at any time - separate
  // from editRemarks below, which is specifically the required
  // justification for CHANGING an already-marked day.
  declare remarks: string | null;
  declare markedBy: string;
  declare editedBy: string | null;
  declare editedAt: Date | null;
  declare editRemarks: string | null;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

EmployeeAttendance.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    tenantId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: Tenant, key: "id" },
    },
    locationId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: Location, key: "id" },
    },
    employeeId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: Employee, key: "id" },
    },
    attendanceDate: { type: DataTypes.DATEONLY, allowNull: false },
    status: {
      type: DataTypes.ENUM("present", "absent", "half_day"),
      allowNull: false,
    },
    remarks: { type: DataTypes.TEXT, allowNull: true },
    markedBy: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: User, key: "id" },
    },
    editedBy: {
      type: DataTypes.UUID,
      allowNull: true,
      references: { model: User, key: "id" },
    },
    editedAt: { type: DataTypes.DATE, allowNull: true },
    editRemarks: { type: DataTypes.TEXT, allowNull: true },
    createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    updatedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  },
  {
    tableName: "employee_attendance",
    sequelize,
    underscored: true,
    timestamps: true,
  },
);

Tenant.hasMany(EmployeeAttendance, {
  foreignKey: "tenantId",
  onDelete: "RESTRICT",
});
EmployeeAttendance.belongsTo(Tenant, {
  foreignKey: "tenantId",
  onDelete: "RESTRICT",
});

Location.hasMany(EmployeeAttendance, {
  foreignKey: "locationId",
  onDelete: "RESTRICT",
});
EmployeeAttendance.belongsTo(Location, {
  foreignKey: "locationId",
  onDelete: "RESTRICT",
});

Employee.hasMany(EmployeeAttendance, {
  foreignKey: "employeeId",
  as: "AttendanceRecords",
  onDelete: "RESTRICT",
});
EmployeeAttendance.belongsTo(Employee, {
  foreignKey: "employeeId",
  as: "Employee",
  onDelete: "RESTRICT",
});

User.hasMany(EmployeeAttendance, {
  foreignKey: "markedBy",
  as: "MarkedAttendance",
  onDelete: "RESTRICT",
});
EmployeeAttendance.belongsTo(User, {
  foreignKey: "markedBy",
  as: "MarkedByUser",
  onDelete: "RESTRICT",
});

User.hasMany(EmployeeAttendance, {
  foreignKey: "editedBy",
  as: "EditedAttendance",
  onDelete: "SET NULL",
});
EmployeeAttendance.belongsTo(User, {
  foreignKey: "editedBy",
  as: "EditedByUser",
  onDelete: "SET NULL",
});

export default EmployeeAttendance;
