import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from "sequelize";
import sequelize from "./sequelize";
import Tenant from "./tenant";
import User from "./user";

class Invoice extends Model<
  InferAttributes<Invoice>,
  InferCreationAttributes<Invoice>
> {
  declare id: CreationOptional<string>;
  declare tenantId: string;
  declare invoiceNumber: string | null;
  declare invoiceDate: string;
  declare billedToName: string;
  declare billedToAddress: string | null;
  declare billedToGstin: string | null;
  declare billedToPan: string | null;
  declare billedToState: string | null;
  declare notes: string | null;
  declare status: CreationOptional<"draft" | "issued" | "paid" | "cancelled">;
  declare subtotal: CreationOptional<string>;
  declare cgstTotal: CreationOptional<string>;
  declare sgstTotal: CreationOptional<string>;
  declare roundOff: CreationOptional<string>;
  declare grandTotal: CreationOptional<string>;
  declare createdBy: string | null;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

Invoice.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    tenantId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: Tenant, key: "id" },
    },
    invoiceNumber: { type: DataTypes.STRING(30), allowNull: true },
    invoiceDate: { type: DataTypes.DATEONLY, allowNull: false },
    billedToName: { type: DataTypes.STRING(200), allowNull: false },
    billedToAddress: { type: DataTypes.TEXT, allowNull: true },
    billedToGstin: { type: DataTypes.STRING(20), allowNull: true },
    billedToPan: { type: DataTypes.STRING(20), allowNull: true },
    billedToState: { type: DataTypes.STRING(100), allowNull: true },
    notes: { type: DataTypes.TEXT, allowNull: true },
    status: {
      type: DataTypes.ENUM("draft", "issued", "paid", "cancelled"),
      allowNull: false,
      defaultValue: "issued",
    },
    subtotal: { type: DataTypes.DECIMAL(12, 2), allowNull: false, defaultValue: 0 },
    cgstTotal: { type: DataTypes.DECIMAL(12, 2), allowNull: false, defaultValue: 0 },
    sgstTotal: { type: DataTypes.DECIMAL(12, 2), allowNull: false, defaultValue: 0 },
    roundOff: { type: DataTypes.DECIMAL(6, 2), allowNull: false, defaultValue: 0 },
    grandTotal: { type: DataTypes.DECIMAL(12, 2), allowNull: false, defaultValue: 0 },
    createdBy: {
      type: DataTypes.UUID,
      allowNull: true,
      references: { model: User, key: "id" },
    },
    createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    updatedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  },
  {
    tableName: "invoices",
    sequelize,
    underscored: true,
    timestamps: true,
  },
);

Tenant.hasMany(Invoice, { foreignKey: "tenantId", onDelete: "RESTRICT" });
Invoice.belongsTo(Tenant, { foreignKey: "tenantId", onDelete: "RESTRICT" });
User.hasMany(Invoice, { foreignKey: "createdBy", onDelete: "SET NULL" });
Invoice.belongsTo(User, { foreignKey: "createdBy", onDelete: "SET NULL", as: "creator" });

export default Invoice;