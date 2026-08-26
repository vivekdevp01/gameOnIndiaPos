// migrations/20260826030000-create-direct-sales.ts
//
// Direct Sale = paying real money for something instead of the usual
// path - a prize item sold for cash instead of tickets (kid insists
// on a toy they don't have enough tickets for), or a plain inventory
// item sold outright (water bottles, snacks) that was never part of
// the prize/redemption system at all. Deliberately NOT tied to a
// card balance - this is cash/card/UPI changing hands directly, same
// as a booking payment, not a wallet deduction. customerId is
// nullable on purpose: a walk-up sale might have no tapped card at
// all.
import { QueryInterface, DataTypes } from "sequelize";

export async function up(queryInterface: QueryInterface) {
  await queryInterface.createTable("direct_sales", {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    tenant_id: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: "tenants", key: "id" },
    },
    location_id: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: "locations", key: "id" },
    },
    customer_id: {
      type: DataTypes.UUID,
      allowNull: true,
      references: { model: "customers", key: "id" },
    },
    total_amount: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
    payment_mode: {
      type: DataTypes.ENUM("CASH", "CARD", "UPI", "MIXED"),
      allowNull: false,
    },
    cashier_id: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: "users", key: "id" },
    },
    receipt_number: { type: DataTypes.STRING(20), allowNull: true },
    notes: { type: DataTypes.TEXT, allowNull: true },
    created_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  });

  await queryInterface.createTable("direct_sale_items", {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    direct_sale_id: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: "direct_sales", key: "id" },
    },
    // Which real thing this line came from - at most ONE of these two
    // is ever set. A plain inventory item (water bottle) has no
    // prize_id; a prize sold directly for cash has no separate
    // inventory_item_id of its own here (that link, if any, already
    // lives on the prize itself and gets resolved at sale time).
    prize_id: {
      type: DataTypes.UUID,
      allowNull: true,
      references: { model: "prizes", key: "id" },
    },
    inventory_item_id: {
      type: DataTypes.UUID,
      allowNull: true,
      references: { model: "inventory_items", key: "id" },
    },
    item_name: { type: DataTypes.STRING(200), allowNull: false }, // snapshotted, stays accurate if the source item is later renamed
    qty: { type: DataTypes.INTEGER, allowNull: false },
    unit_price: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
    line_total: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
  });
}

export async function down(queryInterface: QueryInterface) {
  await queryInterface.dropTable("direct_sale_items");
  await queryInterface.dropTable("direct_sales");
}
