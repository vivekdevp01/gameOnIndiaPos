import sequelize from "../src/db/models/sequelize";
import * as fs from "fs";
import * as path from "path";
(async () => {
  const dir = path.join(__dirname, "../src/db/models");
  for (const f of fs.readdirSync(dir)) {
    if (f.endsWith(".ts") && f !== "sequelize.ts") {
      try {
        require(path.join(dir, f));
      } catch (e: any) {
        console.log("skip", f, e.message.slice(0, 80));
      }
    }
  }
  await sequelize.query("SET FOREIGN_KEY_CHECKS=0");
  let bad: string[] = [];
  for (const m of Object.values(sequelize.models)) {
    try {
      await sequelize.query("SET FOREIGN_KEY_CHECKS=0");
      await m.sync({ force: true });
    } catch (e: any) {
      bad.push(m.name + ": " + e.message.slice(0, 80));
    }
  }
  console.log("models", Object.keys(sequelize.models).length, "failed", bad);
  process.exit(0);
})();
