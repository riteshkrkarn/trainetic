import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { join } from 'node:path';
import { maxSets, withSummary } from './training.ts';
import { setTypes, type ExerciseEntry } from './types.ts';
import { proposalSchema } from './schemas.ts';
import catalog from './catalog/exercises.json' with { type: 'json' };

function measurement(value: unknown, label: string) {
  if (value === undefined || value === '') return;
  if ((typeof value !== 'number' && typeof value !== 'string') ||
      !String(value).trim() || !Number.isFinite(Number(value)) || Number(value) < 0) {
    throw new Error(`${label} must be a non-negative number`);
  }
}

function validateEntry(entry: ExerciseEntry, index: number, entries: ExerciseEntry[]) {
  if (entry.supersetWithNext !== undefined && typeof entry.supersetWithNext !== 'boolean') {
    throw new Error('Superset links must be true or false');
  }
  if (entry.supersetWithNext && !entries[index + 1]) throw new Error('A superset needs another exercise');
  if (entry.setDetails === undefined) return entry;
  if (!Array.isArray(entry.setDetails) || entry.setDetails.length > maxSets) {
    throw new Error(`Provide up to ${maxSets} sets per exercise`);
  }
  measurement(entry.rest, 'Rest time');
  measurement(entry.duration, 'Exercise duration');
  measurement(entry.distance, 'Distance');
  for (const set of entry.setDetails) {
    if (!set || typeof set !== 'object' || Array.isArray(set)) throw new Error('Invalid set');
    if (set.type !== undefined && !setTypes.includes(set.type)) throw new Error('Unknown set type');
    if (set.completed !== undefined && typeof set.completed !== 'boolean') throw new Error('Invalid set completion');
    measurement(set.weight, 'Weight');
    for (const reps of [set.reps, set.targetReps]) {
      if (reps === undefined || reps === '') continue;
      if ((typeof reps !== 'string' && typeof reps !== 'number') ||
          !/^\d+(?:\s*(?:-|to)\s*\d+)?$/i.test(String(reps).trim())) {
        throw new Error('Use whole numbers or a range like 8-12 for reps');
      }
    }
  }
  return withSummary(entry);
}

const dataDir = process.env.TRAINETIC_DATA_DIR || join(process.cwd(), 'data');
mkdirSync(dataDir, { recursive: true });
const db = new DatabaseSync(join(dataDir, 'trainetic.sqlite'));
db.exec(`PRAGMA busy_timeout=5000; PRAGMA journal_mode=WAL; CREATE TABLE IF NOT EXISTS records (kind TEXT NOT NULL, id TEXT NOT NULL, data TEXT NOT NULL, PRIMARY KEY(kind,id));`);
const kinds = ['exercises', 'routines', 'workouts', 'proposals'];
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
  if (!kinds.includes(kind) || !input || typeof input !== 'object' || Array.isArray(input)) throw new Error('Invalid record');
  const record: Record<string, unknown> = kind === 'proposals' ? proposalSchema.parse(input) : { ...input };
  const { proposalId } = record;
  delete record.proposalId;
  if (proposalId !== undefined && (kind !== 'routines' || record.id !== undefined || typeof proposalId !== 'string' || !proposalId)) {
    throw new Error('A suggestion can only be saved as a new routine');
  }
  if (record.id !== undefined && (typeof record.id !== 'string' || !record.id)) throw new Error('Invalid record id');
  const previous = typeof record.id === 'string' ? db.prepare('SELECT data FROM records WHERE kind=? AND id=?').get(kind, record.id) : null;
  if (record.id && !previous) throw new Error('Record not found');
  const value = { ...(previous ? JSON.parse(previous.data as string) : {}), ...record };
  const name = typeof value.name === 'string' ? value.name.trim() : '';
  if (!name || name.length > 120) throw new Error('Name is required (maximum 120 characters)');
  if (kind === 'exercises') {
    // Guide metadata belongs to the bundled catalog, never to client input.
    const original = previous ? JSON.parse(previous.data as string) : {};
    for (const field of ['catalogId', 'alias', 'primary', 'secondary', 'level', 'discipline', 'illustration']) {
      value[field] = original[field];
    }
    for (const field of ['category', 'equipment', 'muscle']) {
      if (value[field] != null && typeof value[field] !== 'string') throw new Error(`Invalid ${field}`);
    }
    const existing = db.prepare("SELECT id FROM records WHERE kind='exercises' AND lower(json_extract(data,'$.name'))=lower(?) AND id<>?").get(name, record.id ?? '');
    if (existing) throw new Error('An exercise with that name already exists. Choose a different name.');
  }
  if (kind !== 'exercises') {
    if (value.exercises === undefined) value.exercises = [];
    if (!Array.isArray(value.exercises) || value.exercises.some((exercise: unknown) => !exercise || typeof exercise !== 'object' || Array.isArray(exercise) || typeof (exercise as Record<string, unknown>).name !== 'string' || !(exercise as {name: string}).name.trim())) throw new Error('Exercises must be a list of named exercises');
    value.exercises = value.exercises.map(validateEntry);
    if (kind === 'proposals') {
      const names = new Set(list('exercises').map(item => item.name));
      for (const entry of value.exercises) {
        if (!names.has(entry.name)) throw new Error(`Unknown exercise "${entry.name}". Use exact names from list_exercises.`);
      }
    }
  }
  if (kind === 'workouts') {
    if (value.date === undefined) value.date = new Date().toLocaleDateString('en-CA');
    if (typeof value.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value.date) || Number.isNaN(Date.parse(value.date)) || new Date(value.date).toISOString().slice(0, 10) !== value.date) throw new Error('Date must be a valid date in YYYY-MM-DD format');
    if (value.status === undefined) value.status = 'in_progress';
    if (!['in_progress', 'completed'].includes(value.status)) throw new Error('Invalid workout status');
    measurement(value.duration, 'Duration');
    for (const seconds of [value.elapsedSeconds, value.restRemainingSeconds]) {
      if (seconds !== undefined && (!Number.isSafeInteger(seconds) || seconds < 0)) {
        throw new Error('Timer values must be non-negative whole seconds');
      }
    }
  }
  value.id = record.id || randomUUID();
  value.name = name;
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
