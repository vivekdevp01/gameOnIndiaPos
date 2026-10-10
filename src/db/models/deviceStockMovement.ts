import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from "sequelize";
import sequelize from "./sequelize";
import Tenant from "./tenant";
import DeviceStock from "./deviceStock";
import User from "./user";

// Immutable ledger for DeviceStock, same principle as
// InventoryMovement/wallet_transactions - deviceStock.quantity is the
// current running total, but every single change that led there is
// permanently recorded here.
//
// `reason` is a typed enum (unlike InventoryMovement's free-text
// reason) because every caller of this table is internal/structured -
// a store manager loading stock, an automatic win-deduction, a manual
// correction, or removing stock entirely - never a free-form note:
//   loaded        - store manager put stock INTO the device
//   dispensed_win - automatic deduction when a customer wins tickets/
//                   a gift from this device (Phase 3 hook)
//   adjustment    - manual correction (e.g. after a physical recount)
//   removed       - stock taken back OUT of the device (returned to
//                   central inventory, or written off)
//
// `referenceId` ties a `dispensed_win` row back to the exact
// DeviceTicketEvent.requestId that caused it - Phase 3's idempotency
// check (has this requestId already been applied to this device's
// stock?) queries this column before writing a new movement, so a
// retried CARD_SWIPE win-tickets call can never double-deduct.
class DeviceStockMovement extends Model<
  InferAttributes<DeviceStockMovement>,
  InferCreationAttributes<DeviceStockMovement>
> {
  declare id: CreationOptional<string>;
  declare tenantId: string;
  declare deviceStockId: string;
  declare changeQty: number;
  declare reason: "loaded" | "dispensed_win" | "adjustment" | "removed";
  declare resultingQty: number;
  declare operatorId: string | null;
  declare referenceId: string | null;
  declare createdAt: CreationOptional<Date>;
}

DeviceStockMovement.init(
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
    deviceStockId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: DeviceStock, key: "id" },
    },
    changeQty: { type: DataTypes.INTEGER, allowNull: false },
    reason: {
      type: DataTypes.ENUM("loaded", "dispensed_win", "adjustment", "removed"),
      allowNull: false,
    },
    resultingQty: { type: DataTypes.INTEGER, allowNull: false },
    operatorId: {
      type: DataTypes.UUID,
      allowNull: true,
      references: { model: User, key: "id" },
    },
    referenceId: { type: DataTypes.STRING(100), allowNull: true },
    createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  },
  {
    tableName: "device_stock_movements",
    sequelize,
    underscored: true,
    timestamps: false,
  },
);

Tenant.hasMany(DeviceStockMovement, {
  foreignKey: "tenantId",
  onDelete: "RESTRICT",
});
DeviceStockMovement.belongsTo(Tenant, {
  foreignKey: "tenantId",
  onDelete: "RESTRICT",
});
DeviceStock.hasMany(DeviceStockMovement, {
  foreignKey: "deviceStockId",
  onDelete: "RESTRICT",
});
DeviceStockMovement.belongsTo(DeviceStock, {
  foreignKey: "deviceStockId",
  onDelete: "RESTRICT",
  as: "deviceStock",
});
User.hasMany(DeviceStockMovement, {
  foreignKey: "operatorId",
  onDelete: "SET NULL",
});
DeviceStockMovement.belongsTo(User, {
  foreignKey: "operatorId",
  onDelete: "SET NULL",
  as: "operator",
});

export default DeviceStockMovement;
