// src/db/models/directSaleItem.ts
import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from "sequelize";
import sequelize from "./sequelize";
import DirectSale from "./directSale";
import Prize from "./prize";
import InventoryItem from "./inventoryItem";

class DirectSaleItem extends Model<
  InferAttributes<DirectSaleItem>,
  InferCreationAttributes<DirectSaleItem>
> {
  declare id: CreationOptional<string>;
  declare directSaleId: string;
  // At most ONE of these two is ever set - which real thing this
  // line actually came from.
  declare prizeId: string | null;
  declare inventoryItemId: string | null;
  declare itemName: string; // snapshotted - stays accurate if the source item is later renamed
  declare qty: number;
  declare unitPrice: string;
  declare lineTotal: string;
}

DirectSaleItem.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    directSaleId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: DirectSale, key: "id" },
    },
    prizeId: {
      type: DataTypes.UUID,
      allowNull: true,
      references: { model: Prize, key: "id" },
    },
    inventoryItemId: {
      type: DataTypes.UUID,
      allowNull: true,
      references: { model: InventoryItem, key: "id" },
    },
    itemName: { type: DataTypes.STRING(200), allowNull: false },
    qty: { type: DataTypes.INTEGER, allowNull: false },
    unitPrice: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
    lineTotal: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
  },
  {
    tableName: "direct_sale_items",
    sequelize,
    underscored: true,
    timestamps: false,
  },
);

DirectSale.hasMany(DirectSaleItem, {
  foreignKey: "directSaleId",
  onDelete: "RESTRICT",
});
DirectSaleItem.belongsTo(DirectSale, {
  foreignKey: "directSaleId",
  onDelete: "RESTRICT",
});
Prize.hasMany(DirectSaleItem, { foreignKey: "prizeId", onDelete: "RESTRICT" });
DirectSaleItem.belongsTo(Prize, {
  foreignKey: "prizeId",
  onDelete: "RESTRICT",
});
InventoryItem.hasMany(DirectSaleItem, {
  foreignKey: "inventoryItemId",
  onDelete: "RESTRICT",
});
DirectSaleItem.belongsTo(InventoryItem, {
  foreignKey: "inventoryItemId",
  onDelete: "RESTRICT",
});

export default DirectSaleItem;
