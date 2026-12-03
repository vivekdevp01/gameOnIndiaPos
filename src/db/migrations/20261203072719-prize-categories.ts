import { QueryInterface } from "sequelize";

async function hasTable(qi: QueryInterface, table: string) {
  const [rows] = (await qi.sequelize.query(
    `SELECT COUNT(*) AS c FROM information_schema.TABLES
      WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = '${table}'`,
  )) as any;
  return Number(rows[0]?.c ?? 0) > 0;
}

export async function up(queryInterface: QueryInterface) {
  if (await hasTable(queryInterface, "prize_categories")) return;
  await queryInterface.sequelize.query(`
    CREATE TABLE prize_categories (
      id CHAR(36) NOT NULL,
      tenant_id CHAR(36) NOT NULL,
      name VARCHAR(100) NOT NULL,
      created_at DATETIME NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME NULL DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (id),
      UNIQUE KEY uq_prize_categories_tenant_name (tenant_id, name)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
}

export async function down(queryInterface: QueryInterface) {
  if (await hasTable(queryInterface, "prize_categories")) {
    await queryInterface.sequelize.query(`DROP TABLE prize_categories`);
  }
}
