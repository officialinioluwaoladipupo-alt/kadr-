import { promises as fs } from "node:fs";
import path from "node:path";
import { seedDb } from "./seed";
import type { Db } from "./types";

/**
 * Local JSON store. It keeps the product usable before Supabase keys are set.
 * Replace this file with Supabase queries when the project is created.
 * Server code only.
 */

const file = path.join(process.cwd(), ".data", "kadr.json");

let cache: Db | null = null;
let queue: Promise<unknown> = Promise.resolve();

async function persist(db: Db) {
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.writeFile(file, JSON.stringify(db, null, 2), "utf8");
}

async function load(): Promise<Db> {
  if (cache) return cache;
  try {
    cache = JSON.parse(await fs.readFile(file, "utf8")) as Db;
  } catch {
    cache = seedDb();
    await persist(cache);
  }
  return cache;
}

export async function read<T>(fn: (db: Db) => T): Promise<T> {
  return fn(await load());
}

export async function write<T>(fn: (db: Db) => T): Promise<T> {
  const run = async () => {
    const db = await load();
    const result = fn(db);
    await persist(db);
    return result;
  };
  const next = queue.then(run, run);
  queue = next.catch(() => undefined);
  return next;
}
