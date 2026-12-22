import { createInterface } from 'node:readline';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
process.chdir(dirname(fileURLToPath(import.meta.url)));
const { list, save } = await import('./store.ts');

const { setTypes } = await import('./types.ts');
const { maxSets } = await import('./training.ts');
const measurement = { type: ['number', 'string'] };
const seconds = { type: 'integer', minimum: 0 };
const entrySchema = {
  type: 'object',
  required: ['name'],
  properties: {
    name: { type: 'string' },
    note: { type: 'string' },
    duration: { ...measurement, description: 'Minutes' },
    distance: { ...measurement, description: 'Kilometres' },
    rest: { ...measurement, description: 'Rest seconds after a set or superset round. Zero disables rest.' },
    supersetWithNext: { type: 'boolean', description: 'Link to the next exercise in this ordered list.' },
    setDetails: {
      type: 'array',
      maxItems: maxSets,
      description: 'Ordered sets. Takes precedence over legacy sets, reps and weight fields.',
      items: {
        type: 'object',
        properties: {
          type: { type: 'string', enum: setTypes },
          weight: { ...measurement, description: 'Kilograms' },
          reps: { ...measurement, description: 'Reps performed, or a target such as 8-12 in routines' },
          targetReps: { ...measurement, description: 'Planned reps carried into a workout' },
          completed: { type: 'boolean' },
        },
      },
    },
    sets: measurement,
    reps: measurement,
    weight: measurement,
  },
};

const recordSchema = {
  type: 'object',
  description: 'Provide name for a new record and id to update an existing one.',
  properties: {
    name: { type: 'string' },
    id: { type: 'string' },
    date: { type: 'string', description: 'Workout date, YYYY-MM-DD' },
    status: { type: 'string', enum: ['in_progress', 'completed'] },
    duration: { ...measurement, description: 'Workout duration in minutes' },
    elapsedSeconds: seconds,
    restRemainingSeconds: seconds,
    exercises: {
      type: 'array',
      description: 'Ordered exercises. Supplying this field replaces the entire list.',
      items: entrySchema,
    },
    category: { type: 'string' },
    equipment: { type: 'string' },
    muscle: { type: 'string' },
  },
};

const collections = ['exercises', 'routines', 'workouts'];
const tools = [
  ...collections.map(kind => ({
    name: `list_${kind}`,
    description: kind === 'exercises'
      ? 'Search local exercises by name, muscle or equipment. Returns 40 at a time by default. Use offset for the next page.'
      : `List local ${kind}`,
    inputSchema: {
      type: 'object',
      properties: kind === 'exercises' ? {
        query: { type: 'string' },
        offset: { type: 'integer', minimum: 0 },
        limit: { type: 'integer', minimum: 1, maximum: 100, default: 40 },
      } : {},
      additionalProperties: false,
    },
  })),
  ...collections.map(kind => ({
    name: `save_${kind.slice(0, -1)}`,
    description: `Create or update a local ${kind.slice(0, -1)}. Omitted fields are preserved. New workouts default to today and in progress.`,
    inputSchema: {
      type: 'object',
      properties: { record: recordSchema },
      required: ['record'],
      additionalProperties: false,
    },
  })),
];
const mapping: Record<string, string> = { save_exercise: 'exercises', save_routine: 'routines', save_workout: 'workouts' };

function searchExercises({ query = '', offset = 0, limit = 40 }) {
  if (typeof query !== 'string' || !Number.isSafeInteger(offset) || offset < 0 ||
      !Number.isSafeInteger(limit) || limit < 1 || limit > 100) {
    throw new Error('Use a text query, non-negative offset and limit between 1 and 100');
  }
  const normalized = query.trim().toLowerCase();
  return list('exercises').filter(item =>
    [item.name, item.alias, item.muscle, item.primary, item.equipment].join(' ').toLowerCase().includes(normalized)
  ).slice(offset, offset + limit);
}
for await (const line of createInterface({ input: process.stdin, crlfDelay: Infinity })) {
  let msg; try { msg = JSON.parse(line); } catch { continue; }
  if (msg.id === undefined) continue;
  try {
    let result;
    if (msg.method === 'initialize') result = { protocolVersion: '2025-03-26', capabilities: { tools: {} }, serverInfo: { name: 'trainetic', version: '0.1.0' } };
    else if (msg.method === 'ping') result = {};
    else if (msg.method === 'tools/list') result = { tools };
    else if (msg.method === 'tools/call') {
      const name = msg.params?.name;
      if (!tools.some(t => t.name === name)) throw new Error('Unknown tool');
      try {
        const value = name === 'list_exercises' ? searchExercises(msg.params.arguments ?? {})
          : name.startsWith('list_') ? list(name.slice(5)) : save(mapping[name], msg.params.arguments?.record);
        result = { content: [{ type: 'text', text: JSON.stringify(value) }] };
      }
      catch (error) { result = { isError: true, content: [{ type: 'text', text: error instanceof Error ? error.message : 'Invalid request' }] }; }
    } else throw new Error('Method not found');
    console.log(JSON.stringify({ jsonrpc: '2.0', id: msg.id, result }));
  } catch (error) { console.log(JSON.stringify({ jsonrpc: '2.0', id: msg.id, error: { code: -32601, message: error instanceof Error ? error.message : 'Invalid request' } })); }
}
