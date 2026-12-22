import { z } from 'zod/v4';
import { maxSets } from './training.ts';
import { setTypes } from './types.ts';

const name = z.string().trim().min(1).max(120);
const seconds = z.int().nonnegative();
const measurement = z.union([z.number().nonnegative(), z.string().trim().regex(/^\d*(?:\.\d+)?$/)]);
const reps = z.union([seconds, z.string().trim().regex(/^(?:\d+(?:\s*(?:-|to)\s*\d+)?)?$/i)]);
const entry = z.strictObject({
  name,
  note: z.string().max(2000).optional(),
  duration: measurement.optional().describe('Minutes'),
  distance: measurement.optional().describe('Kilometres'),
  rest: measurement.optional().describe('Rest seconds after a set or superset round. Zero disables rest.'),
  supersetWithNext: z.boolean().optional().describe('Link to the next exercise in this ordered list.'),
  setDetails: z.array(z.strictObject({
    type: z.enum(setTypes).optional(),
    weight: measurement.optional().describe('Kilograms'),
    reps: reps.optional().describe('Performed reps or a routine target like 8-12'),
    targetReps: reps.optional().describe('Planned reps carried into a workout'),
    completed: z.boolean().optional(),
  })).max(maxSets).optional().describe('Ordered sets. Takes precedence over legacy sets, reps and weight.'),
  sets: z.union([seconds.max(maxSets), z.string().regex(/^\d*$/).refine(n => Number(n) <= maxSets)]).optional(),
  reps: z.union([seconds, z.string().refine(value => {
    const parts = value.split(',');
    return parts.length <= maxSets && parts.every(part => reps.safeParse(part).success);
  }, 'Use whole reps, ranges or a comma-separated list')]).optional(),
  weight: measurement.optional(),
});

const identity = {
  id: z.string().min(1).optional(), name: name.optional(),
  version: z.uuid().optional().describe('For a cloud update, include the version returned by the latest read.'),
};
const exercises = z.array(entry).describe('Ordered exercises. Supplying this field replaces the entire list.');
export const saveSchemas = {
  exercise: z.strictObject({
    ...identity, category: z.string().optional(), muscle: z.string().optional(), equipment: z.string().optional(),
  }),
  routine: z.strictObject({ ...identity, exercises: exercises.optional() }),
  workout: z.strictObject({
    ...identity,
    exercises: exercises.optional(),
    date: z.iso.date().optional(),
    status: z.enum(['completed', 'in_progress']).optional(),
    duration: measurement.optional().describe('Workout minutes'),
    elapsedSeconds: seconds.optional(),
    restRemainingSeconds: seconds.optional(),
  }),
};
export const proposalSchema = z.strictObject({
  name,
  exercises: exercises.min(1).max(30),
  reason: z.string().trim().max(500).optional(),
});
