import { QueryTypes, Transaction } from "sequelize";
import sequelize from "../db/models/sequelize";

/**
 * Permanently removes a tenant and EVERYTHING that hangs off it.
 *
 * Why this exists: the `tenants` table is referenced by ~56 foreign keys
 * (login_logs, packages, card_categories, invoices, cards, gst profiles,
 * promo slides, ...). Deleting only users + the tenant row fails with an
 * FK error as soon as the tenant has been used even once.
 *
 * How it works: we read the real foreign-key graph from information_schema
 * (so new tables added by future migrations are covered automatically),
 * then delete child rows first, parent rows last, all inside ONE
 * transaction. If anything fails, nothing is deleted.
 */

type FkEdge = { childTable: string; childColumn: string; refColumn: string };

const SAFE_IDENT = /^[A-Za-z0-9_]+$/;

function q(ident: string): string {
  if (!SAFE_IDENT.test(ident)) {
    throw new Error(`Unsafe SQL identifier from information_schema: ${ident}`);
  }
  return `\`${ident}\``;
}

async function loadForeignKeyGraph(
  t: Transaction,
): Promise<Map<string, FkEdge[]>> {
  const rows = await sequelize.query<{
    parent: string;
    child: string;
    childCol: string;
    refCol: string;
  }>(
    `SELECT REFERENCED_TABLE_NAME AS parent,
            TABLE_NAME            AS child,
            COLUMN_NAME           AS childCol,
            REFERENCED_COLUMN_NAME AS refCol
       FROM information_schema.KEY_COLUMN_USAGE
      WHERE TABLE_SCHEMA = DATABASE()
        AND REFERENCED_TABLE_NAME IS NOT NULL`,
    { type: QueryTypes.SELECT, transaction: t },
  );

  const graph = new Map<string, FkEdge[]>();
  for (const r of rows) {
    const list = graph.get(r.parent) ?? [];
    list.push({
      childTable: r.child,
      childColumn: r.childCol,
      refColumn: r.refCol,
    });
    graph.set(r.parent, list);
  }
  return graph;
}

export type PurgeResult = {
  tablesTouched: number;
  rowsDeleted: number;
};

export async function purgeTenantData(tenantId: string): Promise<PurgeResult> {
  return sequelize.transaction(async (t) => {
    const graph = await loadForeignKeyGraph(t);
    const done = new Set<string>();
    const touched = new Set<string>();
    let rowsDeleted = 0;

    // FK checks are relaxed ONLY on this transaction's connection, and are
    // always restored in `finally` so the pooled connection is left clean.
    await sequelize.query("SET FOREIGN_KEY_CHECKS = 0", { transaction: t });
    try {
      const purge = async (
        table: string,
        whereSql: string,
        path: string[],
      ): Promise<void> => {
        const key = `${table}|${whereSql}`;
        if (done.has(key)) return;
        done.add(key);

        for (const edge of graph.get(table) ?? []) {
          // self-reference or cycle: the rows are removed by the same
          // WHERE below / by an ancestor, so don't recurse.
          if (edge.childTable === table || path.includes(edge.childTable)) {
            continue;
          }
          const childWhere = `${q(edge.childColumn)} IN (SELECT ${q(
            edge.refColumn,
          )} FROM ${q(table)} WHERE ${whereSql})`;
          await purge(edge.childTable, childWhere, [...path, table]);
        }

        const [, meta] = (await sequelize.query(
          `DELETE FROM ${q(table)} WHERE ${whereSql}`,
          { replacements: { tenantId }, transaction: t },
        )) as unknown as [unknown, { affectedRows?: number } | number];
        const affected =
          typeof meta === "number" ? meta : (meta?.affectedRows ?? 0);
        if (affected > 0) {
          touched.add(table);
          rowsDeleted += affected;
        }
      };

      await purge("tenants", "`id` = :tenantId", []);
    } finally {
      await sequelize.query("SET FOREIGN_KEY_CHECKS = 1", { transaction: t });
    }

    return { tablesTouched: touched.size, rowsDeleted };
  });
}
