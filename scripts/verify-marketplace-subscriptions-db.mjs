// A fresh temporary PostgreSQL cluster; never connects to a hosted database.
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const bin = process.env.TEST_PG_BIN || "/usr/local/opt/postgresql@16/bin";
const directory = mkdtempSync(join(tmpdir(), "tamrakar-marketplace-pg-"));
const port = "55441";
let started = false;
try {
  execFileSync(`${bin}/initdb`, ["-D", directory, "-A", "trust", "--no-locale"], { stdio: "pipe" });
  execFileSync(`${bin}/pg_ctl`, ["-D", directory, "-l", join(directory, "server.log"), "-o", `-h 127.0.0.1 -p ${port} -k ${directory}`, "-w", "start"], { stdio: "pipe" });
  started = true;
  execFileSync(process.execPath, ["scripts/verify-commerce-database.mjs"], {
    env: { ...process.env, TEST_PG_BIN: bin, TEST_PG_PORT: port, TEST_MARKETPLACE_STOREFRONTS: "1" }, stdio: "inherit",
  });
} finally {
  if (started) execFileSync(`${bin}/pg_ctl`, ["-D", directory, "-m", "fast", "-w", "stop"], { stdio: "pipe" });
  rmSync(directory, { recursive: true, force: true });
}
