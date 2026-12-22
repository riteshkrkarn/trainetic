import { randomUUID } from 'node:crypto';
import type { Exercise } from '../types.ts';
import { maxSets, withSummary } from '../training.ts';
import { setTypes, type ExerciseEntry } from '../types.ts';
import { proposalSchema } from '../schemas.ts';

export const kinds = ['exercises', 'routines', 'workouts', 'proposals'];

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

export function prepareRecord(kind: string, input: unknown, previous?: Record<string, unknown>, exercises: Exercise[] = []) {
  if (!kinds.includes(kind) || !input || typeof input !== 'object' || Array.isArray(input)) throw new Error('Invalid record');
  const record: Record<string, unknown> = kind === 'proposals' ? proposalSchema.parse(input) : { ...input };
  const { proposalId } = record;
  delete record.proposalId;
  if (proposalId !== undefined && (kind !== 'routines' || record.id !== undefined || typeof proposalId !== 'string' || !proposalId)) {
    throw new Error('A suggestion can only be saved as a new routine');
  }
  if (record.id !== undefined && (typeof record.id !== 'string' || !record.id)) throw new Error('Invalid record id');
  if (record.id && !previous) throw new Error('Record not found');
  const value: Record<string, any> = { ...previous, ...record };
  const name = typeof value.name === 'string' ? value.name.trim() : '';
  if (!name || name.length > 120) throw new Error('Name is required (maximum 120 characters)');
  if (kind === 'exercises') {
    // Guide metadata belongs to the bundled catalog, never to client input.
    const original = previous ?? {};
    for (const field of ['catalogId', 'alias', 'primary', 'secondary', 'level', 'discipline', 'illustration']) {
      value[field] = original[field];
    }
    for (const field of ['category', 'equipment', 'muscle']) {
      if (value[field] != null && typeof value[field] !== 'string') throw new Error(`Invalid ${field}`);
    }
    const existing = exercises.some(item => item.id !== record.id && item.name.toLowerCase() === name.toLowerCase());
    if (existing) throw new Error('An exercise with that name already exists. Choose a different name.');
  }
  if (kind !== 'exercises') {
    if (value.exercises === undefined) value.exercises = [];
    if (!Array.isArray(value.exercises) || value.exercises.some((exercise: unknown) => !exercise || typeof exercise !== 'object' || Array.isArray(exercise) || typeof (exercise as Record<string, unknown>).name !== 'string' || !(exercise as {name: string}).name.trim())) throw new Error('Exercises must be a list of named exercises');
    value.exercises = value.exercises.map(validateEntry);
    if (kind === 'proposals') {
      const names = new Set(exercises.map(item => item.name));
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
  return { value, proposalId };
}

export function recordId(input: unknown) {
  return input && typeof input === 'object' && 'id' in input && typeof input.id === 'string' ? input.id : undefined;
}

type MaybeAsync<T> = T | Promise<T>;
export type TrainingStore = {
  list: (kind: string) => MaybeAsync<any[]>;
  save: (kind: string, input: unknown) => MaybeAsync<Record<string, unknown>>;
  remove: (kind: string, id: string) => MaybeAsync<boolean>;
  exerciseGuide: (id: string) => MaybeAsync<string[] | null>;
};
