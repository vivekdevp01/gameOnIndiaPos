import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from "sequelize";
import sequelize from "./sequelize";
import Tenant from "./tenant";
import Invoice from "./invoice";

class InvoiceLineItem extends Model<
  InferAttributes<InvoiceLineItem>,
  InferCreationAttributes<InvoiceLineItem>
> {
  declare id: CreationOptional<string>;
  declare tenantId: string;
  declare invoiceId: string;
  declare description: string;
  declare hsnSac: string | null;
  declare quantity: string;
  declare rate: string;
  declare gstRate: CreationOptional<string>;
  declare amount: string;
  declare cgstAmount: CreationOptional<string>;
  declare sgstAmount: CreationOptional<string>;
  declare lineTotal: string;
  declare sortOrder: CreationOptional<number>;
  declare createdAt: CreationOptional<Date>;
}

InvoiceLineItem.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    tenantId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: Tenant, key: "id" },
    },
    invoiceId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: Invoice, key: "id" },
    },
    description: { type: DataTypes.STRING(255), allowNull: false },
    hsnSac: { type: DataTypes.STRING(20), allowNull: true },
    quantity: { type: DataTypes.DECIMAL(10, 2), allowNull: false, defaultValue: 1 },
    rate: { type: DataTypes.DECIMAL(12, 2), allowNull: false },
    gstRate: { type: DataTypes.DECIMAL(5, 2), allowNull: false, defaultValue: 0 },
    amount: { type: DataTypes.DECIMAL(12, 2), allowNull: false },
    cgstAmount: { type: DataTypes.DECIMAL(12, 2), allowNull: false, defaultValue: 0 },
    sgstAmount: { type: DataTypes.DECIMAL(12, 2), allowNull: false, defaultValue: 0 },
    lineTotal: { type: DataTypes.DECIMAL(12, 2), allowNull: false },
    sortOrder: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  },
  {
    tableName: "invoice_line_items",
    sequelize,
    underscored: true,
    timestamps: true,
    updatedAt: false,
  },
);

Invoice.hasMany(InvoiceLineItem, { foreignKey: "invoiceId", onDelete: "CASCADE", as: "lineItems" });
InvoiceLineItem.belongsTo(Invoice, { foreignKey: "invoiceId", onDelete: "CASCADE" });
Tenant.hasMany(InvoiceLineItem, { foreignKey: "tenantId", onDelete: "RESTRICT" });
InvoiceLineItem.belongsTo(Tenant, { foreignKey: "tenantId", onDelete: "RESTRICT" });

export default InvoiceLineItem;