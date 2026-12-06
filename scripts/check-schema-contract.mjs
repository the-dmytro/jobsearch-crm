#!/usr/bin/env node
// Fails when a table or view declared in types/database.types.ts is missing
// from the database named by DATABASE_URL. Needs `psql` on PATH.
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const typesFile = path.join(root, "types", "database.types.ts");

/** Keys directly inside `public: { <section>: { ... } }`. */
export function extractKeys(source, section) {
  const publicAt = source.search(/\bpublic:\s*\{/);
  if (publicAt < 0) throw new Error("No `public:` block in database types");
  const head = new RegExp(`\\b${section}:\\s*\\{`, "g");
  head.lastIndex = publicAt;
  const match = head.exec(source);
  if (!match) return [];
  const keys = [];
  let depth = 1;
  let i = match.index + match[0].length;
  let token = "";
  for (; i < source.length && depth > 0; i++) {
    const ch = source[i];
    if (ch === "{") {
      if (depth === 1) {
        const name = /([A-Za-z_][A-Za-z0-9_]*)\s*:\s*$/.exec(token);
        if (name) keys.push(name[1]);
      }
      depth++;
      token = "";
    } else if (ch === "}") {
      depth--;
      token = "";
    } else if (depth === 1) {
      token += ch;
      if (ch === ";" || ch === ",") token = "";
    }
  }
  return keys;
}

function main() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    console.error("DATABASE_URL is not set.");
    process.exit(2);
  }
  const source = readFileSync(typesFile, "utf8");
  const tables = extractKeys(source, "Tables");
  const views = extractKeys(source, "Views");
  if (tables.length === 0) {
    console.error("No tables found in types/database.types.ts; parser out of date?");
    process.exit(2);
  }
  const sql =
    "select table_name || '|' || table_type from information_schema.tables where table_schema = 'public'";
  const out = execFileSync("psql", [url, "-v", "ON_ERROR_STOP=1", "-At", "-c", sql], {
    encoding: "utf8",
  });
  const present = new Map(
    out.split("\n").filter(Boolean).map((line) => line.split("|"))
  );
  const missing = [
    ...tables.filter((t) => !present.has(t)).map((t) => `table ${t}`),
    ...views.filter((v) => !present.has(v)).map((v) => `view ${v}`),
  ];
  console.log(`Checked ${tables.length} tables and ${views.length} views.`);
  if (missing.length > 0) {
    console.error("Missing from the migrated database:\n  " + missing.join("\n  "));
    process.exit(1);
  }
  console.log("Schema contract OK.");
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
