// src/scripts/inspect-category-stock.ts
//
// READ-ONLY diagnostic. Prints, branch by branch, every card category,
// its configured fallback chain (by name, not just id), its amount
// range (if any), and its actual current stock at that branch - all
// the inputs resolveAndReserveStock (cardCategory.service.ts) actually
// uses when it decides "out of stock, and its fallback(s) are too".
//
// Use this whenever that error shows up and the numbers in the UI
// don't seem to match - it shows exactly what the backend sees,
// branch by branch, instead of guessing. Changes nothing - safe to
// run anytime, as many times as you want.
//
// Run with:
//   npx ts-node src/scripts/inspect-category-stock.ts
// or, against the compiled build:
//   node dist/scripts/inspect-category-stock.js
//
// Optionally pass a branch name (or part of one) to only show that
// branch:
//   npx ts-node src/scripts/inspect-category-stock.ts Amritsar
import sequelize from "../db/models/sequelize";
import Location from "../db/models/location";
import CardCategory from "../db/models/cardCategory";
import CardCategoryStock from "../db/models/cardCategoryStock";

async function main() {
  const filterArg = process.argv[2]?.toLowerCase();

  const locations = await Location.findAll({ order: [["name", "ASC"]] });
  const categories = await CardCategory.findAll();
  const stockRows = await CardCategoryStock.findAll();
  const categoryById = new Map(categories.map((c) => [c.id, c]));

  const targets = filterArg
    ? locations.filter((l) => l.name.toLowerCase().includes(filterArg))
    : locations;

  if (targets.length === 0) {
    console.log(`No branch matching "${process.argv[2]}" found.`);
    await sequelize.close();
    return;
  }

  for (const loc of targets) {
    console.log(`\n================ ${loc.name} (${loc.id}) ================`);

    const locCategories = categories.filter((c) => c.locationId === loc.id);
    if (locCategories.length === 0) {
      console.log(
        "  (!) NO card categories exist for this branch at all - every " +
          "issuance/reissue/reset-replacement here will fail until at " +
          "least one is created for THIS branch specifically (categories " +
          "don't carry over from other branches since the per-location " +
          "migration).",
      );
      continue;
    }

    for (const cat of locCategories) {
      const stockRow = stockRows.find(
        (s) => s.locationId === loc.id && s.categoryId === cat.id,
      );
      const qty = stockRow?.stockQty ?? null;
      const qtyLabel =
        qty === null
          ? "NO STOCK ROW (treated as 0)"
          : qty === 0
            ? "0 (OUT OF STOCK)"
            : String(qty);

      const range =
        cat.rechargeMin != null && cat.rechargeMax != null
          ? `${cat.rechargeMin} - ${cat.rechargeMax}`
          : "(no amount range)";

      const fallbackNames = (cat.fallbackPriority ?? []).map((fid) => {
        const f = categoryById.get(fid);
        if (!f) return `${fid} (!) DANGLING - this category no longer exists`;
        if (f.locationId !== cat.locationId)
          return `${f.name} (!) WRONG BRANCH - belongs to a different location, can never be reserved here`;
        return f.name;
      });

      console.log(
        `  - ${cat.name}  [${cat.isActive ? "active" : "INACTIVE"}]  stock: ${qtyLabel}  range: ${range}`,
      );
      console.log(
        `      fallback chain: ${
          fallbackNames.length
            ? fallbackNames.join(" -> ")
            : "(none configured)"
        }`,
      );
    }
  }

  console.log("\nDone.");
  await sequelize.close();
}

main().catch((err) => {
  console.error(err);
  sequelize.close().finally(() => process.exit(1));
});
