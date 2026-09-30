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
  // NEW - which cash bucket this expense was actually paid from.
  // Independent of paymentMode above (paymentMode can be CARD/UPI too,
  // in which case fundSource is irrelevant to the drawer - only CASH
  // expenses genuinely move drawer money).
  declare fundSource: CreationOptional<"main" | "petty">;
  declare receiptUrl: string | null;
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
    fundSource: {
      type: DataTypes.ENUM("main", "petty"),
      allowNull: false,
      defaultValue: "petty",
    },
    receiptUrl: { type: DataTypes.STRING(500), allowNull: true },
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
