import { dirname, resolve } from "node:path";
import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { testDatabaseUrl } from "./test-database";
const require = createRequire(import.meta.url);
const cli = resolve(
  dirname(require.resolve("prisma/package.json")),
  require("prisma/package.json").bin.prisma,
);
const result = spawnSync(process.execPath, [cli, "migrate", "deploy"], {
  stdio: "inherit",
  env: { ...process.env, DATABASE_URL: testDatabaseUrl() },
});
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
