// Game On's physical-ticket machines (ticketType=1 in the T12A/P08A
// reader protocol - see the vendor's own HTTP API doc, section 3.6
// "Win Tickets") send a WIN_TICKETS call with NO cardNo at all - the
// doc is explicit: "When ticketType=1, set [cardNo] to empty". That's
// because for a physical-ticket game, the reward IS the paper ticket
// that physically comes out of the machine - there's no card, no
// wallet, nothing to credit at THIS step. The digital ticket balance
// only gets credited LATER, separately, via a different API
// (SAVE_TICKET) when the customer deposits those physical tickets
// into a different machine (a "ticket storage machine") and swipes
// their card there.
//
// wallet_transactions has cardId as NOT NULL (it's inherently a
// per-card ledger) - there was nowhere to record a cardless
// WIN_TICKETS event at all, so every physical-ticket win was
// silently discarded the moment it arrived, with no record anywhere
// that it ever happened. This table exists specifically to be that
// record: a plain, card-independent audit log of every ticket a
// MACHINE has ever reported dispensing, whether or not a card was
// involved - the actual data source the Game Report's per-device
// ticket columns need to be accurate.
import { QueryInterface } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    await queryInterface.sequelize.query(`
      CREATE TABLE device_ticket_events (
        id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
        tenant_id CHAR(36) NOT NULL,
        device_id CHAR(36) NOT NULL,
        location_id CHAR(36) NOT NULL,
        -- The reader's own requestId, as a string (the vendor doc
        -- shows it as a plain integer, but storing as a string here
        -- keeps this column agnostic to whatever format any given
        -- reader model actually sends).
        request_id VARCHAR(32) NOT NULL,
        tickets_won INT NOT NULL,
        -- 0 = E-ticket (a card WAS involved - this same win is also
        -- in wallet_transactions as a "ticket_credit" row), 1 =
        -- Physical ticket (no card - this table is the ONLY record
        -- of it anywhere).
        ticket_type TINYINT NOT NULL DEFAULT 1,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT fk_dte_tenant FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE RESTRICT,
        CONSTRAINT fk_dte_device FOREIGN KEY (device_id) REFERENCES devices(id) ON DELETE RESTRICT,
        CONSTRAINT fk_dte_location FOREIGN KEY (location_id) REFERENCES locations(id) ON DELETE RESTRICT,
        -- The actual dedup mechanism - a retried/duplicate WIN_TICKETS
        -- call for the same device+requestId hits this constraint and
        -- is treated as a harmless no-op (see readerGateway.service.ts's
        -- winTickets(), which catches exactly this error), the same
        -- protection wallet_transactions.reference_id already gives
        -- the E-ticket/card-crediting path.
        UNIQUE KEY uq_dte_device_request (device_id, request_id)
      );
    `);
    await queryInterface.sequelize.query(`
      CREATE INDEX idx_dte_tenant_device_created
      ON device_ticket_events (tenant_id, device_id, created_at);
    `);
  },

  down: async (queryInterface: QueryInterface) => {
    await queryInterface.sequelize.query(`DROP TABLE device_ticket_events;`);
  },
};