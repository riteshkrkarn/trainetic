import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Client } from '@modelcontextprotocol/client';
import { StdioClientTransport } from '@modelcontextprotocol/client/stdio';
import { tsImport } from 'tsx/esm/api';
import library from '../catalog/exercises.json' with { type: 'json' };

const { analyzeWorkout, trainingInsights } = await tsImport('../app/lib/insights.ts', import.meta.url);
const { progressFor } = await tsImport('../app/lib/progress.ts', import.meta.url);
const { durations, equipment, focuses, goals, suggestRoutine } = await tsImport('../app/lib/planner.ts', import.meta.url);
const exercises = library.map(item => ({ ...item, catalogId: item.id }));
const workouts = [
  { id: 'later', date: '2025-02-04', status: 'completed', exercises: [{ name: 'Squat', reps: 20 }] },
  { id: 'now', date: '2025-02-04', status: 'completed', duration: 35, exercises: [
    { name: 'Squat', setDetails: [
      { weight: 100, reps: 8, type: 'warmup' }, { weight: 110, reps: 1, completed: false },
      { weight: 70, reps: 6 }, { weight: 50, reps: '8-12' },
    ] },
    { name: 'squat', sets: 2, reps: '5, 4', weight: 60 },
    { name: 'Walking', distance: 2.5, duration: 30 },
  ] },
  { id: 'draft', date: '2025-02-04', status: 'in_progress', exercises: [{ name: 'Squat', reps: 90 }] },
  { id: 'empty', date: '2025-02-04', status: 'completed', exercises: [{ name: 'Squat', setDetails: [{ completed: false }] }] },
  { id: 'before', date: '2025-02-04', status: 'completed', exercises: [{ name: 'Squat', reps: 4, weight: 50 }] },
  { id: 'earlier', date: '2025-01-04', status: 'completed', exercises: [{ name: 'Walking', duration: 20, distance: 1.5 }] },
];

test('compare like exercises with the latest prior measured session, including same-day ties', () => {
  const report = analyzeWorkout(workouts, 'now');
  assert.deepEqual(report.totals, { sets: 4, volume: 960, reps: 15, duration: 35, distance: 2.5, missingReps: 1 });
  const [squat, walk] = report.exercises;
  assert.equal(report.exercises.length, 2);
  assert.equal(squat.current.maxWeight, 70);
  assert.equal(squat.previous.id, 'before');
  assert.equal(squat.previous.volume, 200);
  assert.equal(walk.previous.distance, 1.5);
  assert.equal(walk.current.duration, 30);
  assert.equal(analyzeWorkout(workouts, 'earlier').exercises[0].previous, undefined);
  assert.throws(() => analyzeWorkout(workouts, 'draft'), /completed/);
});

test('monthly insights follow progress filters and distinguish sessions from days', () => {
  const data = trainingInsights(progressFor(workouts, exercises, '2025-02'));
  assert.equal(data.current.workouts, 4);
  assert.equal(data.days, 1);
  assert.equal(data.current.volume, 1160);
  assert.equal(data.current.duration, 35);
  const walk = trainingInsights(progressFor(workouts, exercises, '2025-02', 'walking'));
  assert.equal(walk.current.duration, 30);
  assert.equal(walk.previous.duration, 20);
  assert.match(walk.observations.join(' '), /2.5 km, compared with 1.5/);
  assert.equal(trainingInsights(progressFor([], exercises, '2025-02')).days, 0);
});

test('each combination of time, goal, equipment and focus gives distinct library movements without invented loads', () => {
  const items = new Map(exercises.map(item => [item.name, item]));
  for (const minutes of durations) for (const goal of goals) for (const kit of equipment) for (const focus of focuses) {
    const { record, shortfall } = suggestRoutine(exercises, [], { minutes, goal, equipment: kit, focus });
    assert.equal(shortfall, 0, JSON.stringify({ minutes, goal, kit, focus }));
    assert.equal(new Set(record.exercises.map(item => item.name)).size, record.exercises.length);
    for (const item of record.exercises) {
      const exercise = items.get(item.name);
      assert.ok(exercise);
      if (kit === 'bodyweight') assert.equal(exercise.equipment, 'Bodyweight');
      if (kit === 'dumbbells') {
        assert.ok(['Dumbbell', 'Bodyweight'].includes(exercise.equipment));
        assert.ok(!['Overhead press', 'Dumbbell row'].includes(item.name));
      }
      assert.ok(item.setDetails.every(set => set.reps && set.weight === undefined));
    }
  }
});

test('suggestions prefer completed movements within each group and respect exclusions and missing entries', () => {
  const options = { minutes: 15, goal: 'strength', equipment: 'gym', focus: 'full' };
  const history = [{ status: 'completed', date: '2025-02-04', exercises: [
    { name: 'Push-up', reps: 4 }, { name: 'Dumbbell Squat', setDetails: [{ reps: 10, completed: false }] },
  ] }];
  assert.deepEqual(suggestRoutine(exercises, history, options).record.exercises.map(item => item.name),
    ['Squat', 'Push-up', 'Dumbbell row']);
  const excluded = suggestRoutine(exercises, history, { ...options, exclude: ['Push-Up'] });
  assert.equal(excluded.record.exercises[1].name, 'Bench press');
  assert.equal(suggestRoutine([], history, options).shortfall, 3);
});

test('MCP read tools reproduce the ten coaching evaluation answers', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'trainetic-evaluation-'));
  const client = new Client({ name: 'trainetic-evaluation', version: '1.0' });
  async function call(name, args = {}) {
    const reply = await client.callTool({ name, arguments: args });
    assert.ok(!reply.isError, reply.content[0].text);
    return reply.structuredContent;
  }
  try {
    await client.connect(new StdioClientTransport({
      command: process.execPath, args: ['mcp.js'], env: { ...process.env, TRAINETIC_DATA_DIR: dir },
    }));
    for (const { id, ...workout } of [...workouts].reverse()) {
      await call('save_workout', { record: { name: id, ...workout } });
    }
    const sessions = (await call('list_workouts', { status: 'completed' })).items;
    const summary = await call('analyze_workout', { id: sessions.find(item => item.name === 'now').id });
    const squat = summary.exercises.find(item => item.name === 'Squat');
    const month = await call('training_insights', { month: '2025-02' });
    const walk = await call('training_insights', { month: '2025-02', exercise: 'Walking' });
    const records = (await call('get_personal_records')).items;
    const bestSquat = records.find(item => item.name.toLowerCase() === 'squat').best;
    const mostReps = bestSquat.find(item => item.metric === 'reps');
    const farthest = records.flatMap(item => item.best.map(best => ({ name: item.name, ...best })))
      .filter(item => item.metric === 'distance').sort((a, b) => b.value - a.value)[0];
    const plan = await call('suggest_routine', { equipment: 'bodyweight', minutes: 15 });
    const xml = await readFile(new URL('coach-evaluation.xml', import.meta.url), 'utf8');
    const expected = Array.from(xml.matchAll(/<answer>(.*?)<\/answer>/g), match => match[1]);
    assert.deepEqual([
      squat.current.volume, squat.current.volume - squat.previous.volume, summary.totals.missingReps,
      walk.current.distance - walk.previous.distance, month.current.workouts / month.days,
      month.current.duration - walk.current.duration, sessions.find(item => item.id === mostReps.workoutId).name,
      bestSquat.find(item => item.metric === 'weight').value, farthest.name + ' ' + farthest.value,
      plan.record.exercises.reduce((sum, item) => sum + item.setDetails.length, 0),
    ].map(String), expected);
  } finally {
    await client.close();
    await rm(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
  }
});
