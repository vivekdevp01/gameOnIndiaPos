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
import Device from "./device";
import InventoryItem from "./inventoryItem";

// How many of a given InventoryItem (tickets, Teddy Bear, Earbuds,
// ...) are currently loaded into ONE specific physical device right
// now. One row per (deviceId, itemId) combo - enforced by the
// migration's UNIQUE(device_id, item_id). `quantity` is the running
// total (same role as inventory_items.stockQty); every change that
// led to it is permanently recorded in DeviceStockMovement, never
// overwritten.
class DeviceStock extends Model<
  InferAttributes<DeviceStock>,
  InferCreationAttributes<DeviceStock>
> {
  declare id: CreationOptional<string>;
  declare tenantId: string;
  declare locationId: string;
  declare deviceId: string;
  declare itemId: string;
  declare quantity: CreationOptional<number>;
  declare reorderLevel: CreationOptional<number>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

DeviceStock.init(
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
    deviceId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: Device, key: "id" },
    },
    itemId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: InventoryItem, key: "id" },
    },
    quantity: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    // NEW - per-device threshold, separate from the central
    // InventoryItem's own reorderLevel. A big claw machine and a
    // small one can each want a different "refill me" line, even for
    // the same ticket roll.
    reorderLevel: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 20,
    },
    createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    updatedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  },
  {
    tableName: "device_stock",
    sequelize,
    underscored: true,
    timestamps: true,
  },
);

Tenant.hasMany(DeviceStock, { foreignKey: "tenantId", onDelete: "RESTRICT" });
DeviceStock.belongsTo(Tenant, { foreignKey: "tenantId", onDelete: "RESTRICT" });
Location.hasMany(DeviceStock, {
  foreignKey: "locationId",
  onDelete: "RESTRICT",
});
DeviceStock.belongsTo(Location, {
  foreignKey: "locationId",
  onDelete: "RESTRICT",
});
Device.hasMany(DeviceStock, { foreignKey: "deviceId", onDelete: "RESTRICT" });
DeviceStock.belongsTo(Device, { foreignKey: "deviceId", onDelete: "RESTRICT" });
InventoryItem.hasMany(DeviceStock, {
  foreignKey: "itemId",
  onDelete: "RESTRICT",
});
DeviceStock.belongsTo(InventoryItem, {
  foreignKey: "itemId",
  onDelete: "RESTRICT",
  as: "item",
});

export default DeviceStock;
