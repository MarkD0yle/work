/**
 * The demo database image, shared by the build script that writes it and the page that opens it.
 * The image ships without its secondary indexes; their definitions travel in this table.
 */
export const DEFERRED_INDEXES = '_demo_deferred_indexes';

interface Client {
  prepare(sql: string): { all(): unknown[] };
  exec(sql: string): unknown;
}

/** Recreates the indexes left out of the image, in one transaction, then forgets their definitions. */
export function restoreIndexes(client: Client): void {
  const rows = client.prepare(`SELECT sql FROM ${DEFERRED_INDEXES}`).all() as Array<{ sql: string }>;
  client.exec(
    ['BEGIN', ...rows.map((row) => row.sql), `DROP TABLE ${DEFERRED_INDEXES}`, 'COMMIT'].join(';\n'),
  );
}
