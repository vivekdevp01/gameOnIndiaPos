import { QueryTypes, Transaction } from "sequelize";
import { randomUUID } from "crypto";
import sequelize from "../db/models/sequelize";
import { BadRequestError, NotFoundError } from "../utils/errors/app.error";

// The tenant's list of expense categories.
//
// Storage reminder: an expense keeps saying category = "other" plus its own
// custom_category_label (the name). Nothing about how an expense, the report
// or the cash drawer reads a category changes - this service only manages the
// NAMES the dropdown offers, and (for rename / merge / delete) keeps the
// labels already stored on past expenses in step.

export const SYSTEM_CATEGORIES: { key: string; name: string }[] = [
  { key: "rent", name: "Rent" },
  { key: "utilities", name: "Utilities" },
  { key: "salaries", name: "Salaries" },
  { key: "maintenance", name: "Maintenance" },
  { key: "inventory", name: "Inventory" },
  { key: "marketing", name: "Marketing" },
];

const MAX_NAME = 50; // same cap the expense DTO puts on a custom label
const MIN_NAME = 2;
const MAX_IMPORT = 300;

interface CategoryRow {
  id: string;
  tenant_id: string;
  category_key: string;
  name: string;
  kind: "system" | "custom";
  is_active: number | boolean;
  sort_order: number;
}

// "  staff   lunch " -> "staff lunch"
export function normalizeName(raw: unknown): string {
  return String(raw ?? "")
    .replace(/\s+/g, " ")
    .trim();
}

function assertValidName(name: string) {
  if (name.length < MIN_NAME)
    throw new BadRequestError(
      `Category name needs at least ${MIN_NAME} characters`,
    );
  if (name.length > MAX_NAME)
    throw new BadRequestError(
      `Keep the category name under ${MAX_NAME} characters`,
    );
}

class ExpenseCategoryService {
  // Built-in categories are created for a tenant the first time they are
  // needed (so no data migration is required for existing tenants).
  private async ensureSystem(tenantId: string) {
    for (let i = 0; i < SYSTEM_CATEGORIES.length; i++) {
      const c = SYSTEM_CATEGORIES[i];
      await sequelize.query(
        `INSERT IGNORE INTO expense_categories
           (id, tenant_id, category_key, name, kind, is_active, sort_order)
         VALUES (:id, :tenantId, :key, :name, 'system', 1, :sort)`,
        {
          replacements: {
            id: randomUUID(),
            tenantId,
            key: c.key,
            name: c.name,
            sort: i + 1,
          },
          type: QueryTypes.INSERT,
        },
      );
    }
  }

  private async findByName(
    tenantId: string,
    name: string,
    t?: Transaction,
  ): Promise<CategoryRow | null> {
    const rows = await sequelize.query<CategoryRow>(
      `SELECT * FROM expense_categories
       WHERE tenant_id = :tenantId AND name = :name LIMIT 1`,
      {
        replacements: { tenantId, name },
        type: QueryTypes.SELECT,
        transaction: t,
      },
    );
    return rows[0] ?? null;
  }

  private async findById(
    tenantId: string,
    id: string,
    t?: Transaction,
  ): Promise<CategoryRow> {
    const rows = await sequelize.query<CategoryRow>(
      `SELECT * FROM expense_categories
       WHERE tenant_id = :tenantId AND id = :id LIMIT 1`,
      {
        replacements: { tenantId, id },
        type: QueryTypes.SELECT,
        transaction: t,
      },
    );
    if (!rows[0]) throw new NotFoundError("Category not found");
    return rows[0];
  }

  private shape(r: CategoryRow, usageCount: number) {
    return {
      id: r.id,
      name: r.name,
      kind: r.kind,
      // The value the expense itself stores: a built-in key, or "other".
      categoryKey: r.category_key,
      isActive: !!r.is_active,
      usageCount,
    };
  }

  // How many existing expenses use each category / label.
  private async usageMaps(tenantId: string) {
    const rows = await sequelize.query<any>(
      // MIN(BINARY ...) makes the shown spelling deterministic: names that
      // differ only by capitals are one group, and the capitalised form
      // ("Staff lunch") wins over "staff LUNCH".
      `SELECT category,
              CONVERT(MIN(BINARY custom_category_label) USING utf8mb4) AS label,
              COUNT(*) AS n
       FROM expenses
       WHERE tenant_id = :tenantId
       GROUP BY category, custom_category_label`,
      { replacements: { tenantId }, type: QueryTypes.SELECT },
    );
    const byKey = new Map<string, number>();
    const byLabel = new Map<string, { name: string; n: number }>();
    let legacyOther = 0;
    for (const r of rows) {
      const n = Number(r.n);
      if (r.category !== "other") {
        byKey.set(r.category, (byKey.get(r.category) ?? 0) + n);
      } else if (r.label && normalizeName(r.label)) {
        const nm = normalizeName(r.label);
        const k = nm.toLowerCase();
        const cur = byLabel.get(k);
        byLabel.set(k, { name: cur?.name ?? nm, n: (cur?.n ?? 0) + n });
      } else {
        legacyOther += n;
      }
    }
    return { byKey, byLabel, legacyOther };
  }

  async list(tenantId: string) {
    await this.ensureSystem(tenantId);
    const rows = await sequelize.query<CategoryRow>(
      `SELECT * FROM expense_categories WHERE tenant_id = :tenantId
       ORDER BY (kind = 'custom'), sort_order, name`,
      { replacements: { tenantId }, type: QueryTypes.SELECT },
    );
    const { byKey, byLabel, legacyOther } = await this.usageMaps(tenantId);

    const categories = rows.map((r) =>
      this.shape(
        r,
        r.kind === "system"
          ? (byKey.get(r.category_key) ?? 0)
          : (byLabel.get(r.name.toLowerCase())?.n ?? 0),
      ),
    );

    // Names that already sit on past expenses but are not in the list yet
    // (typed by hand before categories existed).
    const known = new Set(rows.map((r) => r.name.toLowerCase()));
    const unlisted = Array.from(byLabel.entries())
      .filter(([k]) => !known.has(k))
      .map(([, v]) => ({ name: v.name, usageCount: v.n }))
      .sort((a, b) => b.usageCount - a.usageCount);

    return { categories, unlisted, legacyOtherCount: legacyOther };
  }

  // Add a category. Idempotent: asking for a name that already exists just
  // returns it (two managers adding "Staff Food" at once is not an error),
  // and re-adding a hidden built-in simply shows it again.
  async create(tenantId: string, userId: string, rawName: string) {
    const name = normalizeName(rawName);
    assertValidName(name);
    await this.ensureSystem(tenantId);

    const existing = await this.findByName(tenantId, name);
    if (existing) {
      if (!existing.is_active) {
        await sequelize.query(
          `UPDATE expense_categories SET is_active = 1
           WHERE tenant_id = :tenantId AND id = :id`,
          {
            replacements: { tenantId, id: existing.id },
            type: QueryTypes.UPDATE,
          },
        );
      }
      const usage = await this.usageMaps(tenantId);
      return {
        created: false,
        category: this.shape(
          { ...existing, is_active: 1 },
          existing.kind === "system"
            ? (usage.byKey.get(existing.category_key) ?? 0)
            : (usage.byLabel.get(existing.name.toLowerCase())?.n ?? 0),
        ),
      };
    }

    await sequelize.query(
      `INSERT IGNORE INTO expense_categories
         (id, tenant_id, category_key, name, kind, is_active, sort_order, created_by)
       VALUES (:id, :tenantId, 'other', :name, 'custom', 1, 100, :userId)`,
      {
        replacements: { id: randomUUID(), tenantId, name, userId },
        type: QueryTypes.INSERT,
      },
    );
    const row = await this.findByName(tenantId, name);
    if (!row) throw new BadRequestError("Could not add the category");
    const usage = await this.usageMaps(tenantId);
    return {
      created: true,
      category: this.shape(row, usage.byLabel.get(name.toLowerCase())?.n ?? 0),
    };
  }

  // Add many names at once (the "found in older entries" list).
  async importNames(tenantId: string, userId: string, names: string[]) {
    // First spelling of a name wins ("Brand New" before "brand new").
    const seen = new Map<string, string>();
    for (const raw of names) {
      const n = normalizeName(raw);
      if (n.length < MIN_NAME || n.length > MAX_NAME) continue;
      if (!seen.has(n.toLowerCase())) seen.set(n.toLowerCase(), n);
    }
    const clean = Array.from(seen.values()).slice(0, MAX_IMPORT);
    let added = 0;
    for (const n of clean) {
      const r = await this.create(tenantId, userId, n);
      if (r.created) added += 1;
    }
    return { added };
  }

  // Move every past expense that uses `from` to `target`, inside the caller's
  // transaction. A custom target changes the label; a built-in target changes
  // the category itself (and clears the label).
  private async moveExpenses(
    tenantId: string,
    from: CategoryRow,
    target: CategoryRow,
    t: Transaction,
  ): Promise<number> {
    if (from.kind !== "custom") return 0;
    const [, meta]: any = await sequelize.query(
      target.kind === "custom"
        ? `UPDATE expenses SET custom_category_label = :targetName
           WHERE tenant_id = :tenantId AND category = 'other'
             AND custom_category_label = :fromName`
        : `UPDATE expenses SET category = :targetKey, custom_category_label = NULL
           WHERE tenant_id = :tenantId AND category = 'other'
             AND custom_category_label = :fromName`,
      {
        replacements: {
          tenantId,
          fromName: from.name,
          targetName: target.name,
          targetKey: target.category_key,
        },
        type: QueryTypes.UPDATE,
        transaction: t,
      },
    );
    return Number(meta ?? 0);
  }

  // Rename a custom category. Renaming it to a name that already exists is a
  // merge: its expenses move to that category and this one disappears.
  async rename(tenantId: string, id: string, rawName: string) {
    const name = normalizeName(rawName);
    assertValidName(name);
    await this.ensureSystem(tenantId);

    return sequelize.transaction(async (t) => {
      const row = await this.findById(tenantId, id, t);
      if (row.kind !== "custom")
        throw new BadRequestError("Built-in categories can't be renamed");

      const clash = await this.findByName(tenantId, name, t);
      if (clash && clash.id !== row.id) {
        const moved = await this.moveExpenses(tenantId, row, clash, t);
        await sequelize.query(
          `DELETE FROM expense_categories WHERE tenant_id = :tenantId AND id = :id`,
          {
            replacements: { tenantId, id: row.id },
            type: QueryTypes.DELETE,
            transaction: t,
          },
        );
        if (!clash.is_active) {
          await sequelize.query(
            `UPDATE expense_categories SET is_active = 1 WHERE id = :id`,
            {
              replacements: { id: clash.id },
              type: QueryTypes.UPDATE,
              transaction: t,
            },
          );
        }
        return { merged: true, updatedExpenses: moved, name: clash.name };
      }

      // Plain rename (or just a change of capital letters).
      const [, meta]: any = await sequelize.query(
        `UPDATE expenses SET custom_category_label = :name
         WHERE tenant_id = :tenantId AND category = 'other'
           AND custom_category_label = :oldName`,
        {
          replacements: { tenantId, name, oldName: row.name },
          type: QueryTypes.UPDATE,
          transaction: t,
        },
      );
      await sequelize.query(
        `UPDATE expense_categories SET name = :name WHERE tenant_id = :tenantId AND id = :id`,
        {
          replacements: { tenantId, id: row.id, name },
          type: QueryTypes.UPDATE,
          transaction: t,
        },
      );
      return { merged: false, updatedExpenses: Number(meta ?? 0), name };
    });
  }

  // Show / hide a built-in category in the dropdown. (Hiding never touches
  // past expenses; they keep their category.)
  async setActive(tenantId: string, id: string, active: boolean) {
    await this.ensureSystem(tenantId);
    const row = await this.findById(tenantId, id);
    if (row.kind !== "system")
      throw new BadRequestError(
        "Only built-in categories can be hidden - delete a custom one instead",
      );
    await sequelize.query(
      `UPDATE expense_categories SET is_active = :active
       WHERE tenant_id = :tenantId AND id = :id`,
      {
        replacements: { tenantId, id, active: active ? 1 : 0 },
        type: QueryTypes.UPDATE,
      },
    );
    return { id, isActive: active };
  }

  // Delete a custom category. If past expenses use it, they must be moved to
  // another category (moveToId) - nothing is ever left pointing at a name the
  // owner just deleted.
  async remove(tenantId: string, id: string, moveToId?: string | null) {
    await this.ensureSystem(tenantId);
    return sequelize.transaction(async (t) => {
      const row = await this.findById(tenantId, id, t);
      if (row.kind !== "custom")
        throw new BadRequestError(
          "Built-in categories can't be deleted - hide them instead",
        );

      const used = await sequelize.query<any>(
        `SELECT COUNT(*) AS n FROM expenses
         WHERE tenant_id = :tenantId AND category = 'other'
           AND custom_category_label = :name`,
        {
          replacements: { tenantId, name: row.name },
          type: QueryTypes.SELECT,
          transaction: t,
        },
      );
      const usageCount = Number(used[0]?.n ?? 0);

      let moved = 0;
      if (usageCount > 0) {
        if (!moveToId)
          throw new BadRequestError(
            `${usageCount} past expense${usageCount === 1 ? " uses" : "s use"} "${row.name}" - choose a category to move ${usageCount === 1 ? "it" : "them"} to`,
          );
        if (moveToId === row.id)
          throw new BadRequestError(
            "Choose a different category to move the entries to",
          );
        const target = await this.findById(tenantId, moveToId, t);
        moved = await this.moveExpenses(tenantId, row, target, t);
      }

      await sequelize.query(
        `DELETE FROM expense_categories WHERE tenant_id = :tenantId AND id = :id`,
        {
          replacements: { tenantId, id },
          type: QueryTypes.DELETE,
          transaction: t,
        },
      );
      return { deleted: true, movedExpenses: moved };
    });
  }

  // Used by the expense service when a custom label is saved: if the name
  // matches a category the owner already has (any capitalisation), the
  // category's own spelling is stored, so "staff lunch" and "Staff Lunch"
  // never become two slices of the same chart. NEVER throws - if anything
  // goes wrong the typed label is used as-is, so saving an expense (and the
  // cash-drawer entry that follows it) can never be blocked by this.
  async canonicalLabel(tenantId: string, rawLabel: string): Promise<string> {
    const typed = normalizeName(rawLabel);
    try {
      if (!typed) return typed;
      const row = await this.findByName(tenantId, typed);
      if (row && row.kind === "custom") return row.name;
      return typed;
    } catch (err) {
      console.error(
        "[expenseCategory] canonicalLabel failed, using typed label:",
        err,
      );
      return typed;
    }
  }
}

export default new ExpenseCategoryService();
