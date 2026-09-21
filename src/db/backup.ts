import { mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { db } from "./client";
mkdirSync("backups", { recursive: true });
const target = resolve(`backups/app-${new Date().toISOString().replaceAll(":", "-")}.db`);
await db().backup(target); console.log(`Backup created: ${target}`);
