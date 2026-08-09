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

class InventoryItem extends Model<
  InferAttributes<InventoryItem>,
  InferCreationAttributes<InventoryItem>
> {
  declare id: CreationOptional<string>;
  declare tenantId: string;
  declare locationId: string;
  declare name: string;
  declare category: CreationOptional<
    "prize" | "fnb" | "consumable" | "merchandise" | "other"
  >;
  declare sku: string | null;
  declare unit: CreationOptional<string>;
  declare stockQty: CreationOptional<number>;
  declare reorderLevel: CreationOptional<number>;
  declare costPrice: CreationOptional<string>;
  declare salePrice: CreationOptional<string>;
  declare description: string | null;
  declare createdBy: string | null;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
  declare deletedAt: CreationOptional<Date | null>;
}

InventoryItem.init(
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
    name: { type: DataTypes.STRING(200), allowNull: false },
    category: {
      type: DataTypes.ENUM(
        "prize",
        "fnb",
        "consumable",
        "merchandise",
        "other",
      ),
      allowNull: false,
      defaultValue: "consumable",
    },
    sku: { type: DataTypes.STRING(100), allowNull: true },
    unit: { type: DataTypes.STRING(20), allowNull: false, defaultValue: "pcs" },
    stockQty: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    reorderLevel: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 5,
    },
    costPrice: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      defaultValue: 0,
    },
    salePrice: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      defaultValue: 0,
    },
    description: { type: DataTypes.TEXT, allowNull: true },
    createdBy: {
      type: DataTypes.UUID,
      allowNull: true,
      references: { model: User, key: "id" },
    },
    createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    updatedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    deletedAt: { type: DataTypes.DATE, defaultValue: null },
  },
  {
    tableName: "inventory_items",
    sequelize,
    underscored: true,
    timestamps: true,
  },
);

Tenant.hasMany(InventoryItem, { foreignKey: "tenantId", onDelete: "RESTRICT" });
InventoryItem.belongsTo(Tenant, {
  foreignKey: "tenantId",
  onDelete: "RESTRICT",
});
Location.hasMany(InventoryItem, {
  foreignKey: "locationId",
  onDelete: "RESTRICT",
});
InventoryItem.belongsTo(Location, {
  foreignKey: "locationId",
  onDelete: "RESTRICT",
});
User.hasMany(InventoryItem, { foreignKey: "createdBy", onDelete: "SET NULL" });
InventoryItem.belongsTo(User, {
  foreignKey: "createdBy",
  onDelete: "SET NULL",
  as: "creator",
});

export default InventoryItem;
