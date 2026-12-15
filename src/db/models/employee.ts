// // // src/db/models/employee.ts
// // import {
// //   CreationOptional,
// //   DataTypes,
// //   InferAttributes,
// //   InferCreationAttributes,
// //   Model,
// // } from "sequelize";
// // import sequelize from "./sequelize";
// // import Tenant from "./tenant";
// // import Location from "./location";
// // import User from "./user";

// // class Employee extends Model<
// //   InferAttributes<Employee>,
// //   InferCreationAttributes<Employee>
// // > {
// //   declare id: CreationOptional<string>;
// //   declare tenantId: string;
// //   declare locationId: string;
// //   declare name: string;
// //   declare category: CreationOptional<
// //     | "sweeper"
// //     | "game_operator"
// //     | "cashier"
// //     | "technician"
// //     | "manager"
// //     | "security"
// //     | "housekeeping"
// //     | "other"
// //   >;
// //   // Only meaningful when category is "other" - a tenant's own label
// //   // for a role that doesn't fit the preset list.
// //   declare customCategory: string | null;
// //   declare phone: string | null;
// //   declare dateOfJoining: string;
// //   declare status: CreationOptional<"active" | "inactive">;
// //   // NEVER hard-deleted. "Deleting" an employee in the UI actually
// //   // calls deactivate, which requires a reason and keeps every past
// //   // attendance row intact - the monthly report for someone who left
// //   // six months ago still needs to work correctly.
// //   declare deactivatedAt: Date | null;
// //   declare deactivatedReason: string | null;
// //   declare deactivatedBy: string | null;
// //   declare createdAt: CreationOptional<Date>;
// //   declare updatedAt: CreationOptional<Date>;
// // }

// // Employee.init(
// //   {
// //     id: {
// //       type: DataTypes.UUID,
// //       defaultValue: DataTypes.UUIDV4,
// //       primaryKey: true,
// //     },
// //     tenantId: {
// //       type: DataTypes.UUID,
// //       allowNull: false,
// //       references: { model: Tenant, key: "id" },
// //     },
// //     locationId: {
// //       type: DataTypes.UUID,
// //       allowNull: false,
// //       references: { model: Location, key: "id" },
// //     },
// //     name: { type: DataTypes.STRING(150), allowNull: false },
// //     category: {
// //       type: DataTypes.ENUM(
// //         "sweeper",
// //         "game_operator",
// //         "cashier",
// //         "technician",
// //         "manager",
// //         "security",
// //         "housekeeping",
// //         "other",
// //       ),
// //       allowNull: false,
// //       defaultValue: "other",
// //     },
// //     customCategory: { type: DataTypes.STRING(100), allowNull: true },
// //     phone: { type: DataTypes.STRING(20), allowNull: true },
// //     dateOfJoining: { type: DataTypes.DATEONLY, allowNull: false },
// //     status: {
// //       type: DataTypes.ENUM("active", "inactive"),
// //       allowNull: false,
// //       defaultValue: "active",
// //     },
// //     deactivatedAt: { type: DataTypes.DATE, allowNull: true },
// //     deactivatedReason: { type: DataTypes.TEXT, allowNull: true },
// //     deactivatedBy: {
// //       type: DataTypes.UUID,
// //       allowNull: true,
// //       references: { model: User, key: "id" },
// //     },
// //     createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
// //     updatedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
// //   },
// //   { tableName: "employees", sequelize, underscored: true, timestamps: true },
// // );

// // Tenant.hasMany(Employee, { foreignKey: "tenantId", onDelete: "RESTRICT" });
// // Employee.belongsTo(Tenant, { foreignKey: "tenantId", onDelete: "RESTRICT" });

// // Location.hasMany(Employee, {
// //   foreignKey: "locationId",
// //   onDelete: "RESTRICT",
// // });
// // Employee.belongsTo(Location, {
// //   foreignKey: "locationId",
// //   onDelete: "RESTRICT",
// // });

// // User.hasMany(Employee, {
// //   foreignKey: "deactivatedBy",
// //   as: "DeactivatedEmployees",
// //   onDelete: "SET NULL",
// // });
// // Employee.belongsTo(User, {
// //   foreignKey: "deactivatedBy",
// //   as: "DeactivatedByUser",
// //   onDelete: "SET NULL",
// // });

// // export default Employee;

// // src/db/models/employee.ts
// import {
//   CreationOptional,
//   DataTypes,
//   InferAttributes,
//   InferCreationAttributes,
//   Model,
// } from "sequelize";
// import sequelize from "./sequelize";
// import Tenant from "./tenant";
// import Location from "./location";
// import User from "./user";

// class Employee extends Model<
//   InferAttributes<Employee>,
//   InferCreationAttributes<Employee>
// > {
//   declare id: CreationOptional<string>;
//   declare tenantId: string;
//   declare locationId: string;
//   declare name: string;
//   declare category: CreationOptional<
//     | "sweeper"
//     | "game_operator"
//     | "cashier"
//     | "technician"
//     | "manager"
//     | "security"
//     | "housekeeping"
//     | "other"
//   >;
//   // Only meaningful when category is "other" - a tenant's own label
//   // for a role that doesn't fit the preset list.
//   declare customCategory: string | null;
//   declare phone: string | null;
//   declare dateOfJoining: string;
//   declare status: CreationOptional<"active" | "inactive">;
//   // NEW - "temporary" is for casual/daily-wage staff called in as
//   // needed (e.g. a weekend-only extra hand). hourlyRate is optional
//   // regardless of type - it's purely for an estimated-pay figure on
//   // the monthly summary, never required to add or manage an employee.
//   declare employmentType: CreationOptional<"permanent" | "temporary">;
//   declare hourlyRate: string | null;
//   // NEVER hard-deleted. "Deleting" an employee in the UI actually
//   // calls deactivate, which requires a reason and keeps every past
//   // attendance row intact - the monthly report for someone who left
//   // six months ago still needs to work correctly.
//   declare deactivatedAt: Date | null;
//   declare deactivatedReason: string | null;
//   declare deactivatedBy: string | null;
//   declare createdAt: CreationOptional<Date>;
//   declare updatedAt: CreationOptional<Date>;
// }

// Employee.init(
//   {
//     id: {
//       type: DataTypes.UUID,
//       defaultValue: DataTypes.UUIDV4,
//       primaryKey: true,
//     },
//     tenantId: {
//       type: DataTypes.UUID,
//       allowNull: false,
//       references: { model: Tenant, key: "id" },
//     },
//     locationId: {
//       type: DataTypes.UUID,
//       allowNull: false,
//       references: { model: Location, key: "id" },
//     },
//     name: { type: DataTypes.STRING(150), allowNull: false },
//     category: {
//       type: DataTypes.ENUM(
//         "sweeper",
//         "game_operator",
//         "cashier",
//         "technician",
//         "manager",
//         "security",
//         "housekeeping",
//         "other",
//       ),
//       allowNull: false,
//       defaultValue: "other",
//     },
//     customCategory: { type: DataTypes.STRING(100), allowNull: true },
//     phone: { type: DataTypes.STRING(20), allowNull: true },
//     dateOfJoining: { type: DataTypes.DATEONLY, allowNull: false },
//     status: {
//       type: DataTypes.ENUM("active", "inactive"),
//       allowNull: false,
//       defaultValue: "active",
//     },
//     employmentType: {
//       type: DataTypes.ENUM("permanent", "temporary"),
//       allowNull: false,
//       defaultValue: "permanent",
//     },
//     hourlyRate: { type: DataTypes.DECIMAL(10, 2), allowNull: true },
//     deactivatedAt: { type: DataTypes.DATE, allowNull: true },
//     deactivatedReason: { type: DataTypes.TEXT, allowNull: true },
//     deactivatedBy: {
//       type: DataTypes.UUID,
//       allowNull: true,
//       references: { model: User, key: "id" },
//     },
//     createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
//     updatedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
//   },
//   { tableName: "employees", sequelize, underscored: true, timestamps: true },
// );

// Tenant.hasMany(Employee, { foreignKey: "tenantId", onDelete: "RESTRICT" });
// Employee.belongsTo(Tenant, { foreignKey: "tenantId", onDelete: "RESTRICT" });

// Location.hasMany(Employee, {
//   foreignKey: "locationId",
//   onDelete: "RESTRICT",
// });
// Employee.belongsTo(Location, {
//   foreignKey: "locationId",
//   onDelete: "RESTRICT",
// });

// User.hasMany(Employee, {
//   foreignKey: "deactivatedBy",
//   as: "DeactivatedEmployees",
//   onDelete: "SET NULL",
// });
// Employee.belongsTo(User, {
//   foreignKey: "deactivatedBy",
//   as: "DeactivatedByUser",
//   onDelete: "SET NULL",
// });

// export default Employee;

// // src/db/models/employee.ts
// import {
//   CreationOptional,
//   DataTypes,
//   InferAttributes,
//   InferCreationAttributes,
//   Model,
// } from "sequelize";
// import sequelize from "./sequelize";
// import Tenant from "./tenant";
// import Location from "./location";
// import User from "./user";

// class Employee extends Model<
//   InferAttributes<Employee>,
//   InferCreationAttributes<Employee>
// > {
//   declare id: CreationOptional<string>;
//   declare tenantId: string;
//   declare locationId: string;
//   declare name: string;
//   declare category: CreationOptional<
//     | "sweeper"
//     | "game_operator"
//     | "cashier"
//     | "technician"
//     | "manager"
//     | "security"
//     | "housekeeping"
//     | "other"
//   >;
//   // Only meaningful when category is "other" - a tenant's own label
//   // for a role that doesn't fit the preset list.
//   declare customCategory: string | null;
//   declare phone: string | null;
//   declare dateOfJoining: string;
//   declare status: CreationOptional<"active" | "inactive">;
//   // NEVER hard-deleted. "Deleting" an employee in the UI actually
//   // calls deactivate, which requires a reason and keeps every past
//   // attendance row intact - the monthly report for someone who left
//   // six months ago still needs to work correctly.
//   declare deactivatedAt: Date | null;
//   declare deactivatedReason: string | null;
//   declare deactivatedBy: string | null;
//   declare createdAt: CreationOptional<Date>;
//   declare updatedAt: CreationOptional<Date>;
// }

// Employee.init(
//   {
//     id: {
//       type: DataTypes.UUID,
//       defaultValue: DataTypes.UUIDV4,
//       primaryKey: true,
//     },
//     tenantId: {
//       type: DataTypes.UUID,
//       allowNull: false,
//       references: { model: Tenant, key: "id" },
//     },
//     locationId: {
//       type: DataTypes.UUID,
//       allowNull: false,
//       references: { model: Location, key: "id" },
//     },
//     name: { type: DataTypes.STRING(150), allowNull: false },
//     category: {
//       type: DataTypes.ENUM(
//         "sweeper",
//         "game_operator",
//         "cashier",
//         "technician",
//         "manager",
//         "security",
//         "housekeeping",
//         "other",
//       ),
//       allowNull: false,
//       defaultValue: "other",
//     },
//     customCategory: { type: DataTypes.STRING(100), allowNull: true },
//     phone: { type: DataTypes.STRING(20), allowNull: true },
//     dateOfJoining: { type: DataTypes.DATEONLY, allowNull: false },
//     status: {
//       type: DataTypes.ENUM("active", "inactive"),
//       allowNull: false,
//       defaultValue: "active",
//     },
//     deactivatedAt: { type: DataTypes.DATE, allowNull: true },
//     deactivatedReason: { type: DataTypes.TEXT, allowNull: true },
//     deactivatedBy: {
//       type: DataTypes.UUID,
//       allowNull: true,
//       references: { model: User, key: "id" },
//     },
//     createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
//     updatedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
//   },
//   { tableName: "employees", sequelize, underscored: true, timestamps: true },
// );

// Tenant.hasMany(Employee, { foreignKey: "tenantId", onDelete: "RESTRICT" });
// Employee.belongsTo(Tenant, { foreignKey: "tenantId", onDelete: "RESTRICT" });

// Location.hasMany(Employee, {
//   foreignKey: "locationId",
//   onDelete: "RESTRICT",
// });
// Employee.belongsTo(Location, {
//   foreignKey: "locationId",
//   onDelete: "RESTRICT",
// });

// User.hasMany(Employee, {
//   foreignKey: "deactivatedBy",
//   as: "DeactivatedEmployees",
//   onDelete: "SET NULL",
// });
// Employee.belongsTo(User, {
//   foreignKey: "deactivatedBy",
//   as: "DeactivatedByUser",
//   onDelete: "SET NULL",
// });

// export default Employee;

// src/db/models/employee.ts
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
import User from "./user";

class Employee extends Model<
  InferAttributes<Employee>,
  InferCreationAttributes<Employee>
> {
  declare id: CreationOptional<string>;
  declare tenantId: string;
  declare locationId: string;
  declare name: string;
  declare category: CreationOptional<
    | "sweeper"
    | "game_operator"
    | "cashier"
    | "technician"
    | "manager"
    | "security"
    | "housekeeping"
    | "other"
  >;
  // Only meaningful when category is "other" - a tenant's own label
  // for a role that doesn't fit the preset list.
  declare customCategory: string | null;
  // Optional staff / payroll code shown on reports.
  declare employeeCode: string | null;
  declare phone: string | null;
  declare dateOfJoining: string;
  declare status: CreationOptional<"active" | "inactive">;
  // NEW - "temporary" is for casual/daily-wage staff called in as
  // needed (e.g. a weekend-only extra hand). hourlyRate is optional
  // regardless of type - it's purely for an estimated-pay figure on
  // the monthly summary, never required to add or manage an employee.
  declare employmentType: CreationOptional<"permanent" | "temporary">;
  declare hourlyRate: string | null;
  // Weekly off: days of the week (0 = Sunday ... 6 = Saturday) that are filled
  // in automatically as WEEK OFF. weeklyOffFrom = first date the rule applies
  // (older days are never touched when the rule is changed).
  declare weeklyOffDays: number[] | null;
  declare weeklyOffFrom: string | null;
  declare shiftId: string | null;
  // Id of this person inside a biometric / face attendance device (later).
  declare deviceUserId: string | null;
  // NEVER hard-deleted. "Deleting" an employee in the UI actually
  // calls deactivate, which requires a reason and keeps every past
  // attendance row intact - the monthly report for someone who left
  // six months ago still needs to work correctly.
  declare deactivatedAt: Date | null;
  declare deactivatedReason: string | null;
  declare deactivatedBy: string | null;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

Employee.init(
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
    name: { type: DataTypes.STRING(150), allowNull: false },
    category: {
      type: DataTypes.ENUM(
        "sweeper",
        "game_operator",
        "cashier",
        "technician",
        "manager",
        "security",
        "housekeeping",
        "other",
      ),
      allowNull: false,
      defaultValue: "other",
    },
    customCategory: { type: DataTypes.STRING(100), allowNull: true },
    employeeCode: { type: DataTypes.STRING(30), allowNull: true },
    phone: { type: DataTypes.STRING(20), allowNull: true },
    dateOfJoining: { type: DataTypes.DATEONLY, allowNull: false },
    status: {
      type: DataTypes.ENUM("active", "inactive"),
      allowNull: false,
      defaultValue: "active",
    },
    employmentType: {
      type: DataTypes.ENUM("permanent", "temporary"),
      allowNull: false,
      defaultValue: "permanent",
    },
    hourlyRate: { type: DataTypes.DECIMAL(10, 2), allowNull: true },
    weeklyOffDays: { type: DataTypes.JSON, allowNull: true },
    weeklyOffFrom: { type: DataTypes.DATEONLY, allowNull: true },
    shiftId: { type: DataTypes.UUID, allowNull: true },
    deviceUserId: { type: DataTypes.STRING(40), allowNull: true },
    deactivatedAt: { type: DataTypes.DATE, allowNull: true },
    deactivatedReason: { type: DataTypes.TEXT, allowNull: true },
    deactivatedBy: {
      type: DataTypes.UUID,
      allowNull: true,
      references: { model: User, key: "id" },
    },
    createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    updatedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  },
  { tableName: "employees", sequelize, underscored: true, timestamps: true },
);

Tenant.hasMany(Employee, { foreignKey: "tenantId", onDelete: "RESTRICT" });
Employee.belongsTo(Tenant, { foreignKey: "tenantId", onDelete: "RESTRICT" });

Location.hasMany(Employee, {
  foreignKey: "locationId",
  onDelete: "RESTRICT",
});
Employee.belongsTo(Location, {
  foreignKey: "locationId",
  onDelete: "RESTRICT",
});

User.hasMany(Employee, {
  foreignKey: "deactivatedBy",
  as: "DeactivatedEmployees",
  onDelete: "SET NULL",
});
Employee.belongsTo(User, {
  foreignKey: "deactivatedBy",
  as: "DeactivatedByUser",
  onDelete: "SET NULL",
});

export default Employee;
