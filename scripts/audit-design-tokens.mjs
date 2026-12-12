#!/usr/bin/env node
/**
 * Static design-token audit: finds CSS custom properties that are referenced
 * (in CSS or inline styles) but never defined anywhere in the project.
 *
 * Usage: node scripts/audit-design-tokens.mjs
 */
import { readdirSync, readFileSync, statSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";

const roots = ["src"];
const files = [];
function walk(dir) {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    const stat = statSync(full);
    if (stat.isDirectory()) walk(full);
    else if (/\.(css|tsx?|jsx?)$/.test(entry)) files.push(full);
  }
}
roots.forEach(walk);

const defined = new Set();
const used = new Map(); // token -> first files
for (const file of files) {
  const source = readFileSync(file, "utf8");
  for (const match of source.matchAll(/(--[a-zA-Z0-9-_]+)\s*:/g)) defined.add(match[1]);
  for (const match of source.matchAll(/var\(\s*(--[a-zA-Z0-9-_]+)/g)) {
    if (!used.has(match[1])) used.set(match[1], []);
    const list = used.get(match[1]);
    if (list.length < 3 && !list.includes(file)) list.push(file);
  }
  for (const match of source.matchAll(/["'`]var\((--[a-zA-Z0-9-_]+)/g)) {
    if (!used.has(match[1])) used.set(match[1], []);
  }
}

const missing = [...used.entries()]
  .filter(([token]) => !defined.has(token))
  .sort(([a], [b]) => a.localeCompare(b));

mkdirSync(".ai/audits", { recursive: true });
writeFileSync(
  ".ai/audits/design-tokens.json",
  JSON.stringify(
    {
      generatedAt: new Date().toISOString(),
      filesScanned: files.length,
      definedTokens: defined.size,
      referencedTokens: used.size,
      missing: missing.map(([token, where]) => ({ token, where })),
    },
    null,
    2,
  ),
);

console.log(`scanned ${files.length} files · defined ${defined.size} · referenced ${used.size}`);
if (!missing.length) {
  console.log("no undefined tokens");
} else {
  console.log(`\n${missing.length} referenced-but-undefined tokens:`);
  for (const [token, where] of missing) {
    console.log(`  ${token}  ← ${where.join(", ") || "inline"}`);
  }
}
process.exitCode = missing.length ? 1 : 0;
