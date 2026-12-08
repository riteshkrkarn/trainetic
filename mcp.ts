import { createInterface } from 'node:readline';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
process.chdir(dirname(fileURLToPath(import.meta.url)));
const { list, save } = await import('./store.ts');

const tools = [
  ...['exercises', 'routines', 'workouts'].map(kind => ({ name: `list_${kind}`, description: `List local ${kind}`, inputSchema: { type: 'object', properties: {}, additionalProperties: false } })),
  ...['exercises', 'routines', 'workouts'].map(kind => ({ name: `save_${kind.slice(0,-1)}`, description: `Create or update a local ${kind.slice(0,-1)}. Supply id to update an existing record; omitted fields are preserved. New workouts default to today and in progress.`, inputSchema: { type: 'object', properties: { record: { type: 'object', description: 'Provide name for a new record; supply id to update.', properties: { name: { type: 'string' }, id: { type: 'string' }, date: { type: 'string', description: 'Workout date, YYYY-MM-DD' }, status: { type: 'string', enum: ['in_progress', 'completed'] }, duration: { type: ['number', 'string'], description: 'Workout duration in minutes' }, exercises: { type: 'array', description: 'Ordered exercises; replaces the full existing list when supplied.', items: { type: 'object', properties: { name: { type: 'string' }, sets: { type: ['number', 'string'] }, reps: { type: ['string', 'number'] }, weight: { type: ['number', 'string'] }, duration: { type: ['number', 'string'] }, distance: { type: ['number', 'string'] }, rest: { type: ['number', 'string'] }, note: { type: 'string' } }, required: ['name'] } }, category: { type: 'string' }, equipment: { type: 'string' }, muscle: { type: 'string' } }, additionalProperties: true } }, required: ['record'], additionalProperties: false } }))
];
const mapping: Record<string, string> = { save_exercise: 'exercises', save_routine: 'routines', save_workout: 'workouts' };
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
      try { const value = name.startsWith('list_') ? list(name.slice(5)) : save(mapping[name], msg.params.arguments?.record); result = { content: [{ type: 'text', text: JSON.stringify(value) }] }; }
      catch (error) { result = { isError: true, content: [{ type: 'text', text: error instanceof Error ? error.message : 'Invalid request' }] }; }
    } else throw new Error('Method not found');
    console.log(JSON.stringify({ jsonrpc: '2.0', id: msg.id, result }));
  } catch (error) { console.log(JSON.stringify({ jsonrpc: '2.0', id: msg.id, error: { code: -32601, message: error instanceof Error ? error.message : 'Invalid request' } })); }
}
