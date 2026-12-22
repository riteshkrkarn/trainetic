import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tsImport } from 'tsx/esm/api';

const { setsFor, startRoutine, withSummary, previousPerformance, exerciseGroups, removeExercise } =
  await tsImport('../training.ts', import.meta.url);
const { editEntry, serializeEntry } = await tsImport('../app/components/editor/entries.ts', import.meta.url);

test('never overwrite an oversized legacy record with only the displayed sets', () => {
  const [entry] = startRoutine([{ name: 'Row', sets: 201, reps: 5 }]);
  assert.throws(() => serializeEntry(editEntry(entry)), /original record is unchanged/);
});

test('expand old workout summaries without changing the record or losing rep values', () => {
  const original = { name: 'Squat', weight: 40, sets: 3, reps: '10, 8, 6' };
  const sets = setsFor(original, true);
  assert.deepEqual(sets.map(set => set.reps), ['10', '8', '6']);
  assert.ok(sets.every(set => set.completed && set.weight === 40));
  assert.equal(original.setDetails, undefined);
  assert.equal(withSummary({ name: original.name, setDetails: sets }).weight, 40);
  assert.deepEqual(setsFor({ name: 'Walking', distance: 4 }), []);
});

test('carry targets and rest into a workout without treating planned reps as completed', () => {
  const old = { name: 'Squat', sets: '3', reps: '8-12', rest: 90 };
  const planned = { name: 'Row', setDetails: [{ type: 'drop', reps: 10, weight: 15, completed: true }] };
  const [squat, row] = startRoutine([old, planned]);
  assert.equal(squat.rest, 90);
  assert.deepEqual(squat.setDetails.map(set => set.targetReps), ['8-12', '8-12', '8-12']);
  assert.deepEqual(row.setDetails[0], { type: 'drop', targetReps: 10, weight: 15, reps: '', completed: false });
  assert.equal(planned.setDetails[0].completed, true);
});

test('previous performance respects dates, incomplete workouts and skipped sets', () => {
  const workout = (id, date, status = 'completed', details = [{ reps: 12 }]) => ({
    id, date, status, exercises: [{ name: 'Squat', setDetails: details }],
  });
  const history = [
    workout('later', '2026-12-09'),
    workout('same-day-later', '2026-12-08'),
    workout('editing', '2026-12-08'),
    workout('draft', '2026-12-07', 'in_progress'),
    workout('older', '2026-12-03'),
    workout('previous', '2026-12-06', 'completed', [{ completed: false }, { completed: true, reps: 8 }]),
  ];
  const last = previousPerformance(history, '2026-12-08', 'editing').get('squat');
  assert.equal(last.date, '2026-12-06');
  assert.equal(last.sets[0].completed, false);
  assert.equal(last.sets[1].reps, 8);
});

test('removing a superset member never links an unrelated exercise', () => {
  const rows = [
    { name: 'Squat', supersetWithNext: true },
    { name: 'Row', supersetWithNext: true },
    { name: 'Press' },
    { name: 'Run' },
  ];
  const groups = list => exerciseGroups(list).map(group => group.map(row => row.name));
  assert.deepEqual(groups(removeExercise(rows, 1)), [['Squat', 'Press'], ['Run']]);
  assert.deepEqual(groups(removeExercise(rows, 2)), [['Squat', 'Row'], ['Run']]);
  assert.deepEqual(groups(rows), [['Squat', 'Row', 'Press'], ['Run']]);
});
