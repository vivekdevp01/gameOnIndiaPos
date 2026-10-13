// src/scripts/cleanup-dangling-category-fallbacks.ts
//
// ONE-TIME data fix. deleteCategory() in cardCategory.service.ts used
// to delete a CardCategory without checking whether any OTHER
// category's fallbackPriority still listed it - that check is fixed
// now (see deleteCategory's own comment), but that fix only guards
// FUTURE deletions. Any category deleted BEFORE that fix may have
// left a dead id sitting in a sibling's fallbackPriority array right
// now, in your actual data - and that dead id is exactly what makes
// resolveAndReserveStock report "every category (including
// fallback(s)) is out of stock" even when a totally unrelated
// category at the same branch has plenty of real stock.
//
// This scans every CardCategory across every tenant, strips any
// fallbackPriority entry that no longer points to a category that
// actually exists, and reports what it changed. Safe to run more than
// once - a category with nothing dangling is left untouched.
//
// Run with:
//   npx ts-node src/scripts/cleanup-dangling-category-fallbacks.ts
// or, against the compiled build:
//   node dist/scripts/cleanup-dangling-category-fallbacks.js
import sequelize from "../db/models/sequelize";
import CardCategory from "../db/models/cardCategory";

async function main() {
  const allCategories = await CardCategory.findAll();
  const existingIds = new Set(allCategories.map((c) => c.id));

  let fixedCount = 0;

  for (const category of allCategories) {
    const current = category.fallbackPriority ?? [];
    const cleaned = current.filter((fid) => existingIds.has(fid));

    if (cleaned.length !== current.length) {
      const removed = current.filter((fid) => !existingIds.has(fid));
      console.log(
        `"${category.name}" (${category.id}) - removing dead fallback id(s): ${removed.join(", ")}`,
      );
      await category.update({ fallbackPriority: cleaned });
      fixedCount++;
    }
  }

  console.log(
    fixedCount === 0
      ? "No dangling fallback references found - nothing to fix."
      : `Done - cleaned ${fixedCount} categor${fixedCount === 1 ? "y" : "ies"}.`,
  );
}

main()
  .then(() => sequelize.close())
  .catch((err) => {
    console.error(err);
    return sequelize.close().finally(() => process.exit(1));
  });