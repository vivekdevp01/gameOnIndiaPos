// migrations/20260820000000-create-payment-tables.ts
import { QueryInterface } from "sequelize";

export async function up(queryInterface: QueryInterface) {
  // payment_gateway_configs - tenant-scoped credentials, superadmin
  // managed. Tenant-scoped by default (not a single global config)
  // to match the rest of this platform's multi-tenant architecture -
  // costs nothing extra even if only one tenant uses it today, and
  // avoids a retrofit later if another arcade business joins the
  // platform and needs their own PhonePe account.
  await queryInterface.sequelize.query(`
    CREATE TABLE payment_gateway_configs (
      id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
      tenant_id CHAR(36) NOT NULL,
      gateway ENUM('phonepe') NOT NULL DEFAULT 'phonepe',
      environment ENUM('sandbox', 'production') NOT NULL DEFAULT 'sandbox',
      client_id VARCHAR(255) NOT NULL,
      -- Encrypted at the application layer before insert, never
      -- stored plaintext - see payment.service.ts's encrypt/decrypt
      -- helpers once built.
      client_secret_encrypted TEXT NOT NULL,
      client_version VARCHAR(20) NOT NULL DEFAULT '1',
      merchant_id VARCHAR(255) NOT NULL,
      is_active BOOLEAN NOT NULL DEFAULT true,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      CONSTRAINT fk_pgc_tenant FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE RESTRICT,
      -- One active config per tenant+gateway+environment - prevents
      -- accidentally having two "active" production configs for the
      -- same tenant with no way to know which one is actually live.
      UNIQUE KEY uq_pgc_tenant_gateway_env (tenant_id, gateway, environment)
    );
  `);

  // payment_orders - the idempotent order ledger. This table is
  // created and written to BEFORE any request ever reaches PhonePe,
  // which is what makes retries/duplicate taps safe: merchant_order_id
  // is unique, so a retried "recharge" tap that somehow fires twice
  // can never create two orders for the same intent.
  await queryInterface.sequelize.query(`
    CREATE TABLE payment_orders (
      id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
      tenant_id CHAR(36) NOT NULL,
      customer_id CHAR(36) NOT NULL,
      card_id CHAR(36) NOT NULL,
      location_id CHAR(36) NULL,
      -- The amount the customer pays. bonus_amount is what the wallet
      -- gets credited ON TOP of amount if a recharge-bonus promotion
      -- applies at confirmation time - resolved server-side, never
      -- trusted from the client.
      amount DECIMAL(10,2) NOT NULL,
      bonus_amount DECIMAL(10,2) NOT NULL DEFAULT 0,
      status ENUM('pending', 'success', 'failed', 'cancelled', 'expired') NOT NULL DEFAULT 'pending',
      gateway ENUM('phonepe') NOT NULL DEFAULT 'phonepe',
      environment ENUM('sandbox', 'production') NOT NULL,
      -- The ID WE generate and send to PhonePe as merchantOrderId -
      -- this is the actual idempotency key for the whole flow.
      merchant_order_id VARCHAR(64) NOT NULL,
      -- PhonePe's own transaction reference, populated once we get a
      -- response back - null until then.
      gateway_transaction_id VARCHAR(128) NULL,
      -- Raw webhook body, kept for audit/debugging - money disputes
      -- are exactly the kind of thing you want the original payload
      -- for, not just your own parsed interpretation of it.
      webhook_payload JSON NULL,
      -- Set once the wallet has actually been credited, linking this
      -- order to the real ledger entry it produced. A non-null value
      -- here is the actual proof the customer's balance was updated -
      -- status='success' alone is not enough to guarantee that, which
      -- is exactly the kind of gap a reconciliation job checks for.
      wallet_transaction_id CHAR(36) NULL,
      failure_reason VARCHAR(255) NULL,
      -- When this order should be considered abandoned if still
      -- pending - the reconciliation job's cutoff for "check PhonePe's
      -- status API directly, the webhook may have been lost."
      expires_at DATETIME NOT NULL,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      CONSTRAINT fk_po_tenant FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE RESTRICT,
      CONSTRAINT fk_po_customer FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE RESTRICT,
      CONSTRAINT fk_po_card FOREIGN KEY (card_id) REFERENCES cards(id) ON DELETE RESTRICT,
      CONSTRAINT fk_po_location FOREIGN KEY (location_id) REFERENCES locations(id) ON DELETE SET NULL,
      CONSTRAINT fk_po_wallet_tx FOREIGN KEY (wallet_transaction_id) REFERENCES wallet_transactions(id) ON DELETE SET NULL,
      UNIQUE KEY uq_po_merchant_order_id (merchant_order_id),
      INDEX idx_po_status_expires (status, expires_at),
      INDEX idx_po_customer (customer_id)
    );
  `);

  // NEW - payment_refunds. A refund is tracked as its own record
  // rather than just a status flip on payment_orders, because one
  // order could theoretically be partially refunded, and because a
  // refund has its own separate lifecycle with PhonePe (it can be
  // pending/failed independently of the original payment already
  // being a settled success).
  await queryInterface.sequelize.query(`
    CREATE TABLE payment_refunds (
      id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
      tenant_id CHAR(36) NOT NULL,
      payment_order_id CHAR(36) NOT NULL,
      -- Same idempotency pattern as payment_orders.merchant_order_id -
      -- generated by whoever initiates the refund (staff action or an
      -- automated process), unique so a retried refund request can't
      -- issue money back twice.
      merchant_refund_id VARCHAR(64) NOT NULL,
      amount DECIMAL(10,2) NOT NULL,
      reason VARCHAR(255) NULL,
      status ENUM('pending', 'success', 'failed') NOT NULL DEFAULT 'pending',
      gateway_refund_id VARCHAR(128) NULL,
      -- Who/what triggered this - a staff user ID for manual refunds,
      -- or NULL for a system-initiated one (e.g. a future automated
      -- "payment succeeded at gateway but never got credited" fix-up).
      initiated_by CHAR(36) NULL,
      webhook_payload JSON NULL,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      CONSTRAINT fk_pr_tenant FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE RESTRICT,
      CONSTRAINT fk_pr_order FOREIGN KEY (payment_order_id) REFERENCES payment_orders(id) ON DELETE RESTRICT,
      CONSTRAINT fk_pr_staff FOREIGN KEY (initiated_by) REFERENCES users(id) ON DELETE SET NULL,
      UNIQUE KEY uq_pr_merchant_refund_id (merchant_refund_id),
      INDEX idx_pr_order (payment_order_id)
    );
  `);
}

export async function down(queryInterface: QueryInterface) {
  await queryInterface.sequelize.query(`DROP TABLE IF EXISTS payment_refunds;`);
  await queryInterface.sequelize.query(`DROP TABLE IF EXISTS payment_orders;`);
  await queryInterface.sequelize.query(
    `DROP TABLE IF EXISTS payment_gateway_configs;`,
  );
}
