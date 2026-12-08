import { QueryInterface } from "sequelize";

/**
 * Support Center + Live-access foundation (Batch 1: Phase 5 + 6).
 *
 * Every table is NEW - nothing existing is touched. Safe to re-run
 * (CREATE TABLE IF NOT EXISTS).
 *
 *  - support_tickets          : one row per ticket
 *  - support_ticket_messages  : the conversation (client / support / system,
 *                               plus support-only internal notes)
 *  - support_files            : private attachments. Also carries the columns
 *                               the later "Support Files" feature needs
 *                               (direction, is_sensitive, expires_at, revoked_at,
 *                               one_time) so that table never has to change.
 *  - notifications            : in-app bell, per user
 *  - notification_preferences : per user, per event: in-app / email on-off
 *  - live_access_sessions     : a request -> approval -> session record
 *                               (mode: view | control). The actual screen
 *                               streaming arrives in Batch 2; the request,
 *                               approval, expiry and kill-switch work now.
 *  - live_access_events       : append-only audit trail of every step
 */
export default {
  async up(queryInterface: QueryInterface) {
    const q = queryInterface.sequelize;

    await q.query(`
      CREATE TABLE IF NOT EXISTS support_tickets (
        id CHAR(36) NOT NULL PRIMARY KEY,
        ticket_no INT UNSIGNED NOT NULL AUTO_INCREMENT,
        tenant_id CHAR(36) NOT NULL,
        location_id CHAR(36) NULL,
        created_by CHAR(36) NOT NULL,
        created_by_name VARCHAR(120) NOT NULL,
        created_by_role VARCHAR(40) NOT NULL,
        subject VARCHAR(160) NOT NULL,
        category ENUM('billing','hardware','bug','how_to','other') NOT NULL DEFAULT 'other',
        priority ENUM('low','normal','high','urgent') NOT NULL DEFAULT 'normal',
        status ENUM('open','in_progress','waiting_on_client','resolved','closed') NOT NULL DEFAULT 'open',
        assigned_to CHAR(36) NULL,
        assigned_to_name VARCHAR(120) NULL,
        context JSON NULL,
        first_response_at DATETIME NULL,
        last_message_at DATETIME NULL,
        last_client_message_at DATETIME NULL,
        last_support_message_at DATETIME NULL,
        resolved_at DATETIME NULL,
        closed_at DATETIME NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        UNIQUE KEY uq_support_ticket_no (ticket_no),
        INDEX idx_support_tickets_tenant (tenant_id, status, last_message_at),
        INDEX idx_support_tickets_creator (tenant_id, created_by),
        INDEX idx_support_tickets_location (tenant_id, location_id),
        INDEX idx_support_tickets_inbox (status, priority, last_message_at),
        INDEX idx_support_tickets_assignee (assigned_to, status)
      );
    `);

    await q.query(`
      CREATE TABLE IF NOT EXISTS support_ticket_messages (
        id CHAR(36) NOT NULL PRIMARY KEY,
        ticket_id CHAR(36) NOT NULL,
        tenant_id CHAR(36) NOT NULL,
        author_type ENUM('client','support','system') NOT NULL,
        author_id CHAR(36) NULL,
        author_name VARCHAR(120) NOT NULL,
        body TEXT NOT NULL,
        is_internal BOOLEAN NOT NULL DEFAULT FALSE,
        created_at TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP(3),
        INDEX idx_support_msgs_ticket (ticket_id, created_at),
        INDEX idx_support_msgs_tenant (tenant_id)
      );
    `);

    await q.query(`
      CREATE TABLE IF NOT EXISTS support_files (
        id CHAR(36) NOT NULL PRIMARY KEY,
        tenant_id CHAR(36) NOT NULL,
        ticket_id CHAR(36) NULL,
        message_id CHAR(36) NULL,
        session_id CHAR(36) NULL,
        direction ENUM('client_to_support','support_to_client') NOT NULL DEFAULT 'client_to_support',
        storage_key VARCHAR(300) NOT NULL,
        file_name VARCHAR(200) NOT NULL,
        mime_type VARCHAR(100) NOT NULL,
        size_bytes INT UNSIGNED NOT NULL,
        is_sensitive BOOLEAN NOT NULL DEFAULT FALSE,
        one_time BOOLEAN NOT NULL DEFAULT FALSE,
        expires_at DATETIME NULL,
        revoked_at DATETIME NULL,
        downloaded_at DATETIME NULL,
        uploaded_by CHAR(36) NOT NULL,
        uploaded_by_name VARCHAR(120) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_support_files_ticket (ticket_id),
        INDEX idx_support_files_message (message_id),
        INDEX idx_support_files_tenant (tenant_id)
      );
    `);

    await q.query(`
      CREATE TABLE IF NOT EXISTS notifications (
        id CHAR(36) NOT NULL PRIMARY KEY,
        tenant_id CHAR(36) NULL,
        user_id CHAR(36) NOT NULL,
        event_key VARCHAR(50) NOT NULL,
        title VARCHAR(160) NOT NULL,
        body VARCHAR(400) NULL,
        link VARCHAR(255) NULL,
        entity_type VARCHAR(30) NULL,
        entity_id CHAR(36) NULL,
        is_read BOOLEAN NOT NULL DEFAULT FALSE,
        read_at DATETIME NULL,
        created_at TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP(3),
        INDEX idx_notifications_user (user_id, is_read, created_at),
        INDEX idx_notifications_entity (entity_type, entity_id)
      );
    `);

    await q.query(`
      CREATE TABLE IF NOT EXISTS notification_preferences (
        id CHAR(36) NOT NULL PRIMARY KEY,
        user_id CHAR(36) NOT NULL,
        event_key VARCHAR(50) NOT NULL,
        in_app BOOLEAN NOT NULL DEFAULT TRUE,
        email BOOLEAN NOT NULL DEFAULT TRUE,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        UNIQUE KEY uq_notification_pref (user_id, event_key)
      );
    `);

    await q.query(`
      CREATE TABLE IF NOT EXISTS live_access_sessions (
        id CHAR(36) NOT NULL PRIMARY KEY,
        tenant_id CHAR(36) NOT NULL,
        location_id CHAR(36) NULL,
        ticket_id CHAR(36) NULL,
        target_user_id CHAR(36) NULL,
        target_client ENUM('any','web','desktop') NOT NULL DEFAULT 'any',
        mode ENUM('view','control') NOT NULL DEFAULT 'view',
        status ENUM('requested','approved','declined','active','ended','expired','cancelled','revoked') NOT NULL DEFAULT 'requested',
        reason VARCHAR(300) NOT NULL,
        duration_minutes INT UNSIGNED NOT NULL DEFAULT 30,
        requested_by CHAR(36) NOT NULL,
        requested_by_name VARCHAR(120) NOT NULL,
        requested_at DATETIME NOT NULL,
        request_expires_at DATETIME NOT NULL,
        decided_by CHAR(36) NULL,
        decided_by_name VARCHAR(120) NULL,
        decided_at DATETIME NULL,
        decision_note VARCHAR(300) NULL,
        approved_until DATETIME NULL,
        started_at DATETIME NULL,
        ends_at DATETIME NULL,
        ended_at DATETIME NULL,
        ended_by_name VARCHAR(120) NULL,
        end_reason VARCHAR(120) NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_live_sessions_tenant (tenant_id, status, requested_at),
        INDEX idx_live_sessions_ticket (ticket_id),
        INDEX idx_live_sessions_requester (requested_by, status)
      );
    `);

    await q.query(`
      CREATE TABLE IF NOT EXISTS live_access_events (
        id CHAR(36) NOT NULL PRIMARY KEY,
        session_id CHAR(36) NOT NULL,
        tenant_id CHAR(36) NOT NULL,
        actor_type ENUM('support','client','system') NOT NULL,
        actor_id CHAR(36) NULL,
        actor_name VARCHAR(120) NOT NULL,
        event VARCHAR(40) NOT NULL,
        detail JSON NULL,
        created_at TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP(3),
        INDEX idx_live_events_session (session_id, created_at),
        INDEX idx_live_events_tenant (tenant_id, created_at)
      );
    `);
  },

  async down(queryInterface: QueryInterface) {
    const q = queryInterface.sequelize;
    for (const t of [
      "live_access_events",
      "live_access_sessions",
      "notification_preferences",
      "notifications",
      "support_files",
      "support_ticket_messages",
      "support_tickets",
    ]) {
      await q.query(`DROP TABLE IF EXISTS ${t};`);
    }
  },
};
