import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { join } from 'node:path';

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
  }
  if (kind === 'workouts') {
    if (value.date === undefined) value.date = new Date().toLocaleDateString('en-CA');
    if (typeof value.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value.date) || Number.isNaN(Date.parse(value.date)) || new Date(value.date).toISOString().slice(0, 10) !== value.date) throw new Error('Date must be a valid date in YYYY-MM-DD format');
    if (value.status === undefined) value.status = 'in_progress';
    if (!['in_progress', 'completed'].includes(value.status)) throw new Error('Invalid workout status');
    if (value.duration !== undefined && value.duration !== '' && (!Number.isFinite(Number(value.duration)) || Number(value.duration) < 0)) throw new Error('Duration must be a non-negative number');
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
