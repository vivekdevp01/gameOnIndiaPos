import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from "sequelize";
import sequelize from "./sequelize";
import Tenant from "./tenant";
import Expense from "./expense";
import User from "./user";

class ExpenseAuditLog extends Model<
  InferAttributes<ExpenseAuditLog>,
  InferCreationAttributes<ExpenseAuditLog>
> {
  declare id: CreationOptional<string>;
  declare expenseId: string;
  declare tenantId: string;
  declare editedBy: string | null;
  declare remarks: string;
  declare previousData: object;
  declare newData: object;
  declare createdAt: CreationOptional<Date>;
}

ExpenseAuditLog.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    expenseId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: Expense, key: "id" },
    },
    tenantId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: Tenant, key: "id" },
    },
    editedBy: {
      type: DataTypes.UUID,
      allowNull: true,
      references: { model: User, key: "id" },
    },
    remarks: { type: DataTypes.TEXT, allowNull: false },
    previousData: { type: DataTypes.JSON, allowNull: false },
    newData: { type: DataTypes.JSON, allowNull: false },
    createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  },
  {
    tableName: "expense_audit_logs",
    sequelize,
    underscored: true,
    timestamps: false,
  },
);

Expense.hasMany(ExpenseAuditLog, {
  foreignKey: "expenseId",
  onDelete: "RESTRICT",
});
ExpenseAuditLog.belongsTo(Expense, {
  foreignKey: "expenseId",
  onDelete: "RESTRICT",
});
Tenant.hasMany(ExpenseAuditLog, {
  foreignKey: "tenantId",
  onDelete: "RESTRICT",
});
ExpenseAuditLog.belongsTo(Tenant, {
  foreignKey: "tenantId",
  onDelete: "RESTRICT",
});
User.hasMany(ExpenseAuditLog, { foreignKey: "editedBy", onDelete: "SET NULL" });
ExpenseAuditLog.belongsTo(User, {
  foreignKey: "editedBy",
  onDelete: "SET NULL",
  as: "editor",
});

export default ExpenseAuditLog;
