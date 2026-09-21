import Database from "better-sqlite3";
import { dirname, resolve } from "node:path";
import { mkdirSync } from "node:fs";
import { getEnv } from "@/lib/config";

let instance: Database.Database | undefined;
export function db(): Database.Database {
  if (instance) return instance;
  const path = resolve(getEnv().DATABASE_URL); mkdirSync(dirname(path), { recursive: true });
  instance = new Database(path); instance.pragma("foreign_keys = ON"); instance.pragma("journal_mode = WAL"); instance.pragma("busy_timeout = 5000");
  return instance;
}
export function resetDbForTests(): void { instance?.close(); instance = undefined; }
