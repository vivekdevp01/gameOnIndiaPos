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

// class Expense extends Model<
//   InferAttributes<Expense>,
//   InferCreationAttributes<Expense>
// > {
//   declare id: CreationOptional<string>;
//   declare tenantId: string;
//   declare locationId: string;
//   declare category:
//     | "rent"
//     | "utilities"
//     | "salaries"
//     | "maintenance"
//     | "inventory"
//     | "marketing"
//     | "other";
//   declare amount: string; // DECIMAL returns as string - never coerce to number for money math
//   declare description: string | null;
//   declare expenseDate: string;
//   declare paymentMode: "CASH" | "CARD" | "UPI" | null;
//     // NEW - genuinely only meaningful when category === "other". A
//   // manager types what the expense was actually for (e.g. "AC
//   // Repair"), and reports show THIS instead of a generic "Other"
//   // label - so the pie chart genuinely stays useful even for
//   // one-off expenses that don't fit the fixed categories.
//   declare customCategoryLabel: string | null;
//   // NEW - which cash bucket this expense was actually paid from.
//   // Independent of paymentMode above (paymentMode can be CARD/UPI too,
//   // in which case fundSource is irrelevant to the drawer - only CASH
//   // expenses genuinely move drawer money).
//   declare fundSource: CreationOptional<"main" | "petty">;
//   declare receiptUrl: string | null;
//   declare createdBy: string | null;
//   declare createdAt: CreationOptional<Date>;
//   declare updatedAt: CreationOptional<Date>;
//   declare deletedAt: CreationOptional<Date | null>;
// }

// Expense.init(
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
//     category: {
//       type: DataTypes.ENUM(
//         "rent",
//         "utilities",
//         "salaries",
//         "maintenance",
//         "inventory",
//         "marketing",
//         "other",
//       ),
//       allowNull: false,
//     },
//     amount: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
//     description: { type: DataTypes.TEXT, allowNull: true },
//     expenseDate: { type: DataTypes.DATEONLY, allowNull: false },
//     paymentMode: {
//       type: DataTypes.ENUM("CASH", "CARD", "UPI"),
//       allowNull: true,
//     },
//         customCategoryLabel: {
//       type: DataTypes.STRING(50),
//       allowNull: true,
//     },
//     fundSource: {
//       type: DataTypes.ENUM("main", "petty"),
//       allowNull: false,
//       defaultValue: "petty",
//     },
//     receiptUrl: { type: DataTypes.STRING(500), allowNull: true },
//     createdBy: {
//       type: DataTypes.UUID,
//       allowNull: true,
//       references: { model: User, key: "id" },
//     },
//     createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
//     updatedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
//     deletedAt: { type: DataTypes.DATE, defaultValue: null },
//   },
//   { tableName: "expenses", sequelize, underscored: true, timestamps: true },
// );

// Tenant.hasMany(Expense, { foreignKey: "tenantId", onDelete: "RESTRICT" });
// Expense.belongsTo(Tenant, { foreignKey: "tenantId", onDelete: "RESTRICT" });
// Location.hasMany(Expense, { foreignKey: "locationId", onDelete: "RESTRICT" });
// Expense.belongsTo(Location, { foreignKey: "locationId", onDelete: "RESTRICT" });
// User.hasMany(Expense, { foreignKey: "createdBy", onDelete: "SET NULL" });
// Expense.belongsTo(User, {
//   foreignKey: "createdBy",
//   onDelete: "SET NULL",
//   as: "creator",
// });

// export default Expense;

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

class Expense extends Model<
  InferAttributes<Expense>,
  InferCreationAttributes<Expense>
> {
  declare id: CreationOptional<string>;
  declare tenantId: string;
  declare locationId: string;
  declare category:
    | "rent"
    | "utilities"
    | "salaries"
    | "maintenance"
    | "inventory"
    | "marketing"
    | "other";
  declare amount: string; // DECIMAL returns as string - never coerce to number for money math
  declare description: string | null;
  declare expenseDate: string;
  declare paymentMode: "CASH" | "CARD" | "UPI" | null;
  // NEW - genuinely only meaningful when category === "other". A
  // manager types what the expense was actually for (e.g. "AC
  // Repair"), and reports show THIS instead of a generic "Other"
  // label - so the pie chart genuinely stays useful even for
  // one-off expenses that don't fit the fixed categories.
  declare customCategoryLabel: string | null;
  // NEW - which cash bucket this expense was actually paid from.
  // Independent of paymentMode above (paymentMode can be CARD/UPI too,
  // in which case fundSource is irrelevant to the drawer - only CASH
  // expenses genuinely move drawer money).
  declare fundSource: CreationOptional<"main" | "petty">;
  declare receiptUrl: string | null;
  // NEW - "gst" or "non_gst" when a bill photo was uploaded and
  // tagged; null whenever there's no bill at all (receiptUrl is also
  // null in that case) OR an older bill that was uploaded before this
  // field existed and hasn't been tagged yet. expense.service.ts is
  // what keeps this honest - it never lets billType be set without a
  // receiptUrl also being present.
  declare billType: "gst" | "non_gst" | null;
  declare createdBy: string | null;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
  declare deletedAt: CreationOptional<Date | null>;
}

Expense.init(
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
    category: {
      type: DataTypes.ENUM(
        "rent",
        "utilities",
        "salaries",
        "maintenance",
        "inventory",
        "marketing",
        "other",
      ),
      allowNull: false,
    },
    amount: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
    description: { type: DataTypes.TEXT, allowNull: true },
    expenseDate: { type: DataTypes.DATEONLY, allowNull: false },
    paymentMode: {
      type: DataTypes.ENUM("CASH", "CARD", "UPI"),
      allowNull: true,
    },
    customCategoryLabel: {
      type: DataTypes.STRING(50),
      allowNull: true,
    },
    fundSource: {
      type: DataTypes.ENUM("main", "petty"),
      allowNull: false,
      defaultValue: "petty",
    },
    receiptUrl: { type: DataTypes.STRING(500), allowNull: true },
    // NEW - matches the migration's nullable bill_type column.
    billType: {
      type: DataTypes.ENUM("gst", "non_gst"),
      allowNull: true,
    },
    createdBy: {
      type: DataTypes.UUID,
      allowNull: true,
      references: { model: User, key: "id" },
    },
    createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    updatedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    deletedAt: { type: DataTypes.DATE, defaultValue: null },
  },
  { tableName: "expenses", sequelize, underscored: true, timestamps: true },
);

Tenant.hasMany(Expense, { foreignKey: "tenantId", onDelete: "RESTRICT" });
Expense.belongsTo(Tenant, { foreignKey: "tenantId", onDelete: "RESTRICT" });
Location.hasMany(Expense, { foreignKey: "locationId", onDelete: "RESTRICT" });
Expense.belongsTo(Location, { foreignKey: "locationId", onDelete: "RESTRICT" });
User.hasMany(Expense, { foreignKey: "createdBy", onDelete: "SET NULL" });
Expense.belongsTo(User, {
  foreignKey: "createdBy",
  onDelete: "SET NULL",
  as: "creator",
});

export default Expense;
