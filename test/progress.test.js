import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tsImport } from 'tsx/esm/api';

const { progressFor, shiftMonth } = await tsImport('../app/lib/progress.ts', import.meta.url);
const exercises = [
  { name: 'Row', primary: ['Lats', 'Middle back'] },
  { name: 'Squat', muscle: 'Legs' },
];
const all = [
  { id: 'old', date: '2024-12-31', status: 'completed', duration: 24,
    exercises: [{ name: 'Squat', sets: 2, reps: '10, 6', weight: 55 }] },
  { id: 'draft', date: '2025-01-15', status: 'in_progress', duration: 24,
    exercises: [{ name: 'Squat', sets: 1, reps: 100, weight: 999 }] },
  { id: 'one', date: '2025-01-01', status: 'completed', duration: 45,
    exercises: [
      { name: 'Row', setDetails: [
        { type: 'warmup', weight: 200, reps: 99, completed: true },
        { weight: 100, reps: 99, completed: false },
        { weight: 32.5, reps: '8', completed: true },
        { type: 'drop', weight: 20, reps: 12, completed: true },
        { weight: 99, reps: '8-12', completed: true },
      ] },
      { name: 'Row', setDetails: [{ type: 'failure', weight: 10, reps: 10, completed: true }] },
      { name: 'Squat', sets: 1, reps: 5, weight: 70 },
    ] },
  { id: 'two', date: '2025-01-01', status: 'completed', duration: 35,
    exercises: [{ name: 'Running', duration: '30', distance: '5.25' }] },
];

test('calendar, trends and records ignore drafts, warm-ups and skipped sets', () => {
  const result = progressFor(all, exercises, '2025-01');
  assert.deepEqual(result.current, { month: '2025-01', volume: 950, sets: 5, distance: 5.25, duration: 80, workouts: 2 });
  assert.deepEqual(result.byDay.get('2025-01-01').map(w => w.id), ['one', 'two']);
  assert.equal(result.byDay.size, 1);
  assert.equal(result.months[4].volume, 880);
  assert.equal(result.months.length, 6);
  assert.deepEqual(Object.fromEntries(result.muscles), { Lats: 4, 'Middle back': 4, Legs: 1 });
  const row = result.records.find(item => item.name === 'Row').best;
  assert.equal(row.weight.value, 32.5);
  assert.equal(row.volume.value, 600);
  assert.equal(row.reps.value, 12);
  const squat = result.records.find(item => item.name === 'Squat').best;
  assert.equal(squat.weight.value, 70);
  assert.equal(squat.volume.workout.id, 'old');
});

test('exercise filters separate session time from exercise time and retain historical bests', () => {
  const result = progressFor(all, exercises, '2025-01', 'running');
  assert.deepEqual(result.current, { month: '2025-01', volume: 0, sets: 0, distance: 5.25, duration: 30, workouts: 1 });
  assert.equal(result.records[0].best.distance.value, 5.25);
  assert.equal(result.records.length, 1);
  assert.equal(result.byDay.get('2025-01-01').length, 1);
  assert.equal(shiftMonth('2025-01', -1), '2024-12');
  assert.equal(shiftMonth('2024-02', 1), '2024-03');
  assert.equal(progressFor([], [], '2025-01').firstMonth, undefined);
});
