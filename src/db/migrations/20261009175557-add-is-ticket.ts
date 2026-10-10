// Mirrors 20260817081232-add-is-card-stock.ts exactly - same
// "designate one item per location as the tracker for X" pattern,
// now for tickets instead of cards.
//
// WHY THIS IS NEEDED (Phase 3): when a device dispenses tickets
// (ticketType=1 in the vendor protocol), the physical reader only
// ever reports a COUNT - it never says which InventoryItem that
// ticket roll corresponds to. Without a reliable way to identify
// "which item in this branch's inventory IS the ticket stock",
// Phase 3's auto-deduct-on-win hook would have to guess, and a wrong
// guess means silently deducting from the wrong item. Flagging the
// one item that represents tickets (same as is_card_stock already
// does for cards) removes the guesswork entirely.
import { QueryInterface } from "sequelize";

export async function up(queryInterface: QueryInterface) {
  await queryInterface.sequelize.query(`
    ALTER TABLE inventory_items
    ADD COLUMN is_ticket_stock BOOLEAN NOT NULL DEFAULT false;
  `);
}

export async function down(queryInterface: QueryInterface) {
  await queryInterface.sequelize.query(`
    ALTER TABLE inventory_items
    DROP COLUMN is_ticket_stock;
  `);
}