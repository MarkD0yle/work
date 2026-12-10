/**
 * Builds the demo's database image: migrate and seed exactly as `pnpm db:reset` does,
 * then save one self-contained SQLite file that the browser loads at start-up.
 */
import { mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { migrateDb, openDb } from '../../api/src/db/client';
import { seed } from '../../api/src/db/seed';
import { DEFERRED_INDEXES } from '../src/image';

const out = fileURLToPath(new URL('../.cache/ledgerline.sqlite', import.meta.url));
const image = fileURLToPath(new URL('../public/ledgerline.sqlite.gz', import.meta.url));
mkdirSync(fileURLToPath(new URL('../public', import.meta.url)), { recursive: true });
mkdirSync(fileURLToPath(new URL('../.cache', import.meta.url)), { recursive: true });
for (const suffix of ['', '-wal', '-shm']) rmSync(out + suffix, { force: true });

const db = openDb(out);
migrateDb(db);
const result = seed(db, 'small');

// Secondary indexes are about a quarter of the compressed image, and the browser rebuilds them faster
// than it can download them. Keep their definitions in the image; boot.ts recreates them.
const indexes = db.$client
  .prepare(`SELECT name, sql FROM sqlite_master WHERE type = 'index' AND sql IS NOT NULL`)
  .all() as Array<{ name: string; sql: string }>;
db.$client.exec(`CREATE TABLE ${DEFERRED_INDEXES} (sql TEXT NOT NULL)`);
const keep = db.$client.prepare(`INSERT INTO ${DEFERRED_INDEXES} (sql) VALUES (?)`);
for (const { name, sql } of indexes) {
  keep.run(sql);
  db.$client.exec(`DROP INDEX "${name}"`);
}

// One file, no write-ahead log, compacted: the browser loads it as a single image.
db.$client.pragma('journal_mode = DELETE');
db.$client.exec('VACUUM');
db.$client.close();

// Shipped gzipped (about a fifth of the size); the page inflates it at start-up.
writeFileSync(image, gzipSync(readFileSync(out), { level: 9 }));
console.log(
  `==> Ledgerline demo: database image ${(statSync(out).size / 1e6).toFixed(1)} MB, ${(statSync(image).size / 1e6).toFixed(1)} MB gzipped, checksum ${result.checksum}`,
);
