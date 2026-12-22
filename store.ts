import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { join } from 'node:path';
import { maxSets, withSummary } from './training.ts';
import { setTypes, type ExerciseEntry } from './types.ts';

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
db.exec(`PRAGMA journal_mode=WAL; CREATE TABLE IF NOT EXISTS records (kind TEXT NOT NULL, id TEXT NOT NULL, data TEXT NOT NULL, PRIMARY KEY(kind,id));`);
const kinds = ['exercises', 'routines', 'workouts'];
const initial = [
  ['Squat', 'Strength', 'Barbell', 'Legs'], ['Bench press', 'Strength', 'Barbell', 'Chest'],
  ['Deadlift', 'Strength', 'Barbell', 'Back'], ['Dumbbell row', 'Strength', 'Dumbbell', 'Back'],
  ['Overhead press', 'Strength', 'Dumbbell', 'Shoulders'], ['Push-up', 'Strength', 'Bodyweight', 'Chest'],
  ['Running', 'Cardio', 'None', 'Cardio'], ['Cycling', 'Cardio', 'Bike', 'Cardio'],
  ['Walking', 'Cardio', 'None', 'Cardio'], ['Swimming', 'Cardio', 'None', 'Cardio'],
  ['Yoga', 'Mobility', 'None', 'Full body'], ['Stretching', 'Mobility', 'None', 'Full body']
];
const put = db.prepare('INSERT INTO records(kind,id,data) VALUES(?,?,?) ON CONFLICT(kind,id) DO UPDATE SET data=excluded.data');
if (!db.prepare("SELECT count(*) AS count FROM records WHERE kind='exercises'").get()?.count) {
  for (const [name, category, equipment, muscle] of initial) {
    const value = { id: randomUUID(), name, category, equipment, muscle };
    put.run('exercises', value.id, JSON.stringify(value));
  }
}
export function list(kind: string) {
  if (!kinds.includes(kind)) throw new Error('Unknown collection');
  return db.prepare('SELECT data FROM records WHERE kind=? ORDER BY rowid DESC').all(kind).map(row => JSON.parse(row.data as string));
}
export function save(kind: string, input: unknown) {
  if (!kinds.includes(kind) || !input || typeof input !== 'object' || Array.isArray(input)) throw new Error('Invalid record');
  const record = input as Record<string, unknown>;
  if (record.id !== undefined && (typeof record.id !== 'string' || !record.id)) throw new Error('Invalid record id');
  const previous = typeof record.id === 'string' ? db.prepare('SELECT data FROM records WHERE kind=? AND id=?').get(kind, record.id) : null;
  if (record.id && !previous) throw new Error('Record not found');
  const value = { ...(previous ? JSON.parse(previous.data as string) : {}), ...record };
  const name = typeof value.name === 'string' ? value.name.trim() : '';
  if (!name || name.length > 120) throw new Error('Name is required (maximum 120 characters)');
  if (kind !== 'exercises') {
    if (value.exercises === undefined) value.exercises = [];
    if (!Array.isArray(value.exercises) || value.exercises.some((exercise: unknown) => !exercise || typeof exercise !== 'object' || Array.isArray(exercise) || typeof (exercise as Record<string, unknown>).name !== 'string' || !(exercise as {name: string}).name.trim())) throw new Error('Exercises must be a list of named exercises');
    value.exercises = value.exercises.map(validateEntry);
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
  put.run(kind, value.id, JSON.stringify(value));
  return value;
}
export function remove(kind: string, id: string) {
  if (!kinds.includes(kind)) throw new Error('Unknown collection');
  return db.prepare('DELETE FROM records WHERE kind=? AND id=?').run(kind, id).changes > 0;
}
