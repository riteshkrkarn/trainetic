import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { kinds, prepareRecord, recordId } from './server/record.ts';
import catalog from './catalog/exercises.json' with { type: 'json' };

const dataDir = process.env.TRAINETIC_DATA_DIR || join(process.cwd(), 'data');
mkdirSync(dataDir, { recursive: true });
const db = new DatabaseSync(join(dataDir, 'trainetic.sqlite'));
db.exec(`PRAGMA busy_timeout=5000; PRAGMA journal_mode=WAL; CREATE TABLE IF NOT EXISTS records (kind TEXT NOT NULL, id TEXT NOT NULL, data TEXT NOT NULL, PRIMARY KEY(kind,id));`);
const put = db.prepare('INSERT INTO records(kind,id,data) VALUES(?,?,?) ON CONFLICT(kind,id) DO UPDATE SET data=excluded.data');
const guides = new Map(catalog.map(entry => [entry.id, entry.instructions]));

// The web server and the MCP process can open the same database simultaneously.
db.exec('BEGIN IMMEDIATE');
try {
  if (db.prepare('PRAGMA user_version').get()?.user_version === 0) {
    const existing = new Map(list('exercises').map(exercise => [exercise.name.trim().toLowerCase(), exercise]));
    // list() uses newest row first. Insert in reverse so starters lead the catalog.
    for (const { id, instructions, ...metadata } of [...catalog].reverse()) {
      const old = existing.get(metadata.name.toLowerCase());
      if (old && (old.equipment !== metadata.equipment || old.muscle !== metadata.muscle || old.category !== metadata.category)) continue;
      const entry = { ...metadata, ...old, id: old?.id ?? 'catalog-' + id, catalogId: id };
      put.run('exercises', entry.id, JSON.stringify(entry));
    }
    db.exec('PRAGMA user_version = 1');
  }
  db.exec('COMMIT');
} catch (error) {
  db.exec('ROLLBACK');
  throw error;
}

export function exerciseGuide(id: string) {
  const row = db.prepare("SELECT data FROM records WHERE kind='exercises' AND id=?").get(id);
  if (!row) return null;
  const { catalogId } = JSON.parse(row.data as string);
  return guides.get(catalogId) ?? null;
}
export function list(kind: string) {
  if (!kinds.includes(kind)) throw new Error('Unknown collection');
  const records = db.prepare('SELECT data FROM records WHERE kind=? ORDER BY rowid DESC').all(kind).map(row => JSON.parse(row.data as string));
  if (kind === 'exercises') {
    const order = (item: { catalogId?: string; illustration?: number }) => item.catalogId ? item.illustration ?? 12 : -1;
    records.sort((a, b) => order(a) - order(b));
  }
  return records;
}
export function save(kind: string, input: unknown) {
  const id = recordId(input);
  const previous = id ? db.prepare('SELECT data FROM records WHERE kind=? AND id=?').get(kind, id) : null;
  const { value, proposalId } = prepareRecord(kind, input, previous ? JSON.parse(previous.data as string) : undefined,
    kind === 'exercises' || kind === 'proposals' ? list('exercises') : []);
  if (typeof proposalId === 'string') {
    // A second tab must never turn the same suggestion into another routine.
    db.exec('BEGIN IMMEDIATE');
    try {
      if (!remove('proposals', proposalId)) throw new Error('This suggestion was already saved or dismissed.');
      put.run(kind, value.id, JSON.stringify(value));
      db.exec('COMMIT');
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    }
  } else {
    put.run(kind, value.id, JSON.stringify(value));
  }
  return value;
}
export function remove(kind: string, id: string) {
  if (!kinds.includes(kind)) throw new Error('Unknown collection');
  return db.prepare('DELETE FROM records WHERE kind=? AND id=?').run(kind, id).changes > 0;
}
