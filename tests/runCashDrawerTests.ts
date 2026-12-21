/**
 * One-command runner for all cash-drawer tests.
 *
 *   npx ts-node --transpile-only tests/runCashDrawerTests.ts
 *
 * (uses ts-node, which is already a dependency of this project - nothing to
 * install. Needs Node 20.14+ / 22+ for the built-in test runner.)
 *
 * SAFETY: these tests re-create (DROP + CREATE) every table first, so this
 * runner REFUSES to start unless the database is on THIS computer and its
 * name clearly says it is a throw-away one (contains "test", "tmp",
 * "scratch" or "sandbox"). It can never run on Railway / production.
 *
 * Use a separate local database, e.g. in your .env (or inline):
 *   DB_HOST=localhost  DB_NAME=gameon_test  DB_USER=root  DB_PASSWORD=...
 */
import { spawnSync } from "child_process";
import { dbConfig } from "../src/config";

const LOCAL = ["localhost", "127.0.0.1", "::1"];
const SAFE_NAME = /(test|tmp|scratch|sandbox)/i;

if (!LOCAL.includes(String(dbConfig.DB_HOST).toLowerCase())) {
  console.error(
    `\nREFUSED: DB_HOST is "${dbConfig.DB_HOST}", not this computer.\nThese tests DROP every table - they only run on a local throw-away database.\n`,
  );
  process.exit(2);
}
if (!SAFE_NAME.test(String(dbConfig.DB_NAME))) {
  console.error(
    `\nREFUSED: DB_NAME "${dbConfig.DB_NAME}" does not look like a throw-away database.\nCreate an empty one named e.g. gameon_test and point DB_NAME at it.\nThese tests DROP every table.\n`,
  );
  process.exit(2);
}

const FILES = [
  "tests/cashDrawerFixes.test.ts",
  "tests/cashDrawerAudit.test.ts",
  "tests/expenseLock.test.ts",
];

const NODE_TS = "node -r ts-node/register/transpile-only";
const run = (cmd: string) =>
  spawnSync(cmd, {
    shell: true,
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
  });
const tail = (t: string, n = 25) => t.trim().split("\n").slice(-n).join("\n");

const [maj, min] = process.versions.node.split(".").map(Number);
if (maj < 20 || (maj === 20 && min < 14)) {
  console.error(
    `\nNode ${process.versions.node} is too old for these tests (need 20.14+ or 22+).\n`,
  );
  process.exit(2);
}

console.log(
  `Database: ${dbConfig.DB_NAME} @ ${dbConfig.DB_HOST} (throw-away, OK)\n`,
);
let failed = 0;
for (const f of FILES) {
  // fresh tables before every file (the tests use fixed ids)
  const sync = run(`${NODE_TS} tests/_sync.ts`);
  if (sync.status !== 0) {
    console.error(`Could not prepare tables:\n${sync.stdout}${sync.stderr}`);
    process.exit(1);
  }
  const r = run(
    `${NODE_TS} --test --test-force-exit --test-concurrency=1 ${f}`,
  );
  const out = `${r.stdout}\n${r.stderr}`;
  const pass = /(?:#|ℹ)\s*pass (\d+)/.exec(out)?.[1];
  const fail = /(?:#|ℹ)\s*fail (\d+)/.exec(out)?.[1];
  if (pass === undefined || fail === undefined) {
    // the test run itself did not start / crashed - show the real reason
    console.log(`FAIL  ${f}   (could not run - real error below)`);
    console.log(tail(out, 30).replace(/^/gm, "   | "));
    failed++;
    continue;
  }
  console.log(
    `${fail === "0" ? "PASS" : "FAIL"}  ${f}   passed ${pass}, failed ${fail}`,
  );
  for (const line of out.split("\n")) {
    if (/^not ok /.test(line))
      console.log("   x " + line.replace(/^not ok \d+ - /, ""));
  }
  if (fail !== "0") failed++;
}
console.log(
  failed
    ? `\n${failed} test file(s) FAILED`
    : "\nALL GOOD - every cash-drawer test passed",
);
process.exit(failed ? 1 : 0);
