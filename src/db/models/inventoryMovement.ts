import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from "sequelize";
import sequelize from "./sequelize";
import Tenant from "./tenant";
import InventoryItem from "./inventoryItem";
import User from "./user";

class InventoryMovement extends Model<
  InferAttributes<InventoryMovement>,
  InferCreationAttributes<InventoryMovement>
> {
  declare id: CreationOptional<string>;
  declare tenantId: string;
  declare itemId: string;
  declare changeQty: number;
  declare reason: string | null;
  declare resultingQty: number;
  declare operatorId: string | null;
  declare createdAt: CreationOptional<Date>;
}

InventoryMovement.init(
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
    itemId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: InventoryItem, key: "id" },
    },
    changeQty: { type: DataTypes.INTEGER, allowNull: false },
    reason: { type: DataTypes.STRING(500), allowNull: true },
    resultingQty: { type: DataTypes.INTEGER, allowNull: false },
    operatorId: {
      type: DataTypes.UUID,
      allowNull: true,
      references: { model: User, key: "id" },
    },
    createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  },
  {
    tableName: "inventory_movements",
    sequelize,
    underscored: true,
    timestamps: false,
  },
);

Tenant.hasMany(InventoryMovement, {
  foreignKey: "tenantId",
  onDelete: "RESTRICT",
});
InventoryMovement.belongsTo(Tenant, {
  foreignKey: "tenantId",
  onDelete: "RESTRICT",
});
InventoryItem.hasMany(InventoryMovement, {
  foreignKey: "itemId",
  onDelete: "RESTRICT",
});
InventoryMovement.belongsTo(InventoryItem, {
  foreignKey: "itemId",
  onDelete: "RESTRICT",
});
User.hasMany(InventoryMovement, {
  foreignKey: "operatorId",
  onDelete: "SET NULL",
});
InventoryMovement.belongsTo(User, {
  foreignKey: "operatorId",
  onDelete: "SET NULL",
  as: "operator",
});

export default InventoryMovement;
