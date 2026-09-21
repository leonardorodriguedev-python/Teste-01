import Database from "better-sqlite3";
import { readFileSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
const path = resolve(process.env.DATABASE_URL ?? "data/app.db"); mkdirSync(dirname(path), { recursive: true });
const database = new Database(path); database.exec(readFileSync(resolve("src/db/migrations/0001_initial.sql"), "utf8")); database.close();
console.log(`Database migrated: ${path}`);
