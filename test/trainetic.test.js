import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn, execFileSync } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { once } from 'node:events';
import { DatabaseSync } from 'node:sqlite';
import { Client } from '@modelcontextprotocol/client';
import { StdioClientTransport } from '@modelcontextprotocol/client/stdio';

test('web API and MCP share persisted workout data', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'trainetic-test-'));
  // Simulate the original installation with one starter and two custom entries.
  const legacy = new DatabaseSync(join(dir, 'trainetic.sqlite'));
  legacy.exec('CREATE TABLE records (kind TEXT NOT NULL, id TEXT NOT NULL, data TEXT NOT NULL, PRIMARY KEY(kind,id))');
  const insert = legacy.prepare("INSERT INTO records VALUES ('exercises', ?, ?)");
  for (const exercise of [
    { id: 'legacy-squat', name: 'Squat', category: 'Strength', equipment: 'Barbell', muscle: 'Legs' },
    { id: 'custom', name: 'My movement', category: 'Mobility' },
    { id: 'custom-row', name: 'Dumbbell row', muscle: 'Custom target', category: 'Other' },
  ]) insert.run(exercise.id, JSON.stringify(exercise));
  legacy.close();
  const port = 31357;
  const env = { ...process.env, TRAINETIC_MODE: 'local', TRAINETIC_DATA_DIR: dir, PORT: String(port) };
  const mcp = new Client({ name: 'trainetic-test', version: '1.0' });
  const web = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-H', '127.0.0.1', '-p', String(port)], { env, stdio: ['ignore','pipe','pipe'] });
  try {
    const base = `http://127.0.0.1:${port}`;
    for (let attempts = 0; ; attempts++) {
      try { if ((await fetch(base)).ok) break; } catch {}
      if (attempts >= 100) throw new Error('Next.js server did not start');
      await new Promise(resolve => setTimeout(resolve, 200));
    }
    const exercises = await (await fetch(`${base}/api/exercises`)).json();
    assert.equal((await fetch(base + '/api/mcp')).status, 404);
    assert.equal((await fetch(base + '/api/auth/ok')).status, 404);
    assert.equal(exercises.length, 897);
    assert.equal(new Set(exercises.map(exercise => exercise.name.toLowerCase())).size, exercises.length);
    assert.equal(exercises.find(exercise => exercise.id === 'custom-row').muscle, 'Custom target');
    assert.equal(exercises.find(exercise => exercise.name === 'Squat').id, 'legacy-squat');
    assert.equal(exercises.find(exercise => exercise.id === 'custom').name, 'My movement');
    const guide = await (await fetch(`${base}/api/exercises/legacy-squat`)).json();
    assert.ok(guide.instructions.length > 0);
    assert.equal((await fetch(`${base}/api/exercises/custom`)).status, 404);
    assert.equal((await fetch(`${base}/api/exercises/legacy-squat`, { headers: { origin: 'http://evil.example' } })).status, 400);
    const routineInput = {name:'Push', exercises:[{name:'Bench press', sets:3, reps:'8-12', rest:90}]};
    const routine = await (await fetch(`${base}/api/routines`, {method:'POST', headers:{'content-type':'application/json'}, body:JSON.stringify(routineInput)})).json();
    assert.deepEqual((await (await fetch(`${base}/api/routines`)).json())[0].exercises, routineInput.exercises);
    const editedRoutine = await (await fetch(`${base}/api/routines`, {method:'POST', headers:{'content-type':'application/json'}, body:JSON.stringify({id:routine.id,name:'Push day'})})).json();
    assert.deepEqual(editedRoutine.exercises, routineInput.exercises);
    const workout = { name: 'Test session', date: '2026-12-08', status: 'completed', exercises: [{ name: 'Squat', sets: 3, reps: '10, 8, 8', weight: 40 }] };
    const response = await fetch(`${base}/api/workouts`, { method:'POST', headers:{'content-type':'application/json'}, body:JSON.stringify(workout) });
    assert.equal(response.status, 200);
    const saved = await response.json();
    const paired = {
      name: 'Paired session',
      elapsedSeconds: 79,
      restRemainingSeconds: 25,
      exercises: [
        { name: 'Squat', rest: 60, supersetWithNext: true, setDetails: [
          { type: 'warmup', weight: 20, reps: 10, completed: true },
          { type: 'normal', weight: 40, reps: 8, targetReps: '8-12', completed: false },
        ] },
        { name: 'Push-up', setDetails: [{ type: 'failure', reps: 20, completed: true }] },
      ],
    };
    await mcp.connect(new StdioClientTransport({ command: process.execPath, args: ['mcp.js'], env }));
    const call = (name, args = {}) => mcp.callTool({ name, arguments: args });
    const message = await call('list_workouts');
    const updated = await call('save_workout', { record: { id: saved.id, name: 'Renamed session' } });
    const invalid = await call('save_workout', { record: { id: saved.id, exercises: 'invalid' } });
    const created = await call('save_workout', { record: paired });
    const badSet = await call('save_workout', { record: { name: 'Invalid', exercises: [{ name: 'Row', setDetails: [{ weight: -2 }] }] } });
    const schema = await mcp.listTools();
    const search = await call('list_exercises', { query: 'barbell squat', limit: 1 });
    const page = await call('list_exercises');
    assert.deepEqual(JSON.parse(search.content[0].text).map(e => e.id), ['legacy-squat']);
    assert.equal(JSON.parse(page.content[0].text).length, 40);
    assert.equal((await (await fetch(`${base}/api/exercises`)).json()).length, exercises.length);
    assert.equal(JSON.parse(message.content[0].text)[0].id, saved.id);
    const updatedWorkout = JSON.parse(updated.content[0].text);
    assert.equal(updatedWorkout.name, 'Renamed session');
    assert.deepEqual(updatedWorkout.exercises, workout.exercises);
    assert.equal(updatedWorkout.status, 'completed');
    assert.equal(invalid.isError, true);
    assert.equal(badSet.isError, true);
    const saveTool = schema.tools.find(tool => tool.name === 'save_workout');
    const entry = saveTool.inputSchema.properties.record.properties.exercises.items;
    assert.ok(entry.properties.setDetails.items.properties.type.enum.includes('drop'));
    const persisted = await (await fetch(`${base}/api/workouts`)).json();
    assert.deepEqual(persisted.find(item => item.id === saved.id), updatedWorkout);
    const fromMcp = JSON.parse(created.content[0].text);
    assert.deepEqual(persisted.find(item => item.id === fromMcp.id), fromMcp);
    assert.equal(fromMcp.elapsedSeconds, 79);
    assert.equal(fromMcp.restRemainingSeconds, 25);
    assert.equal(fromMcp.exercises[0].supersetWithNext, true);
    assert.deepEqual(fromMcp.exercises[0].setDetails, paired.exercises[0].setDetails);
    assert.equal(fromMcp.exercises[0].sets, 2);
    assert.equal(fromMcp.exercises[0].weight, undefined);

    assert.equal(schema.tools.length, 12);
    assert.equal(schema.tools.find(t => t.name === 'training_insights').annotations.readOnlyHint, true);
    assert.equal(schema.tools.find(t => t.name === 'propose_routine').annotations.readOnlyHint, false);
    assert.equal(page.structuredContent.nextOffset, 40);
    assert.equal(page.structuredContent.total, exercises.length);
    assert.deepEqual((await call('get_exercise_guide', { id: 'legacy-squat' })).structuredContent.instructions, guide.instructions);
    assert.equal((await call('get_exercise_guide', { id: 'custom' })).isError, true);
    assert.deepEqual((await mcp.listPrompts()).prompts.map(p => p.name).sort(), ['plan_routine', 'review_training']);
    const plan = await mcp.getPrompt({ name: 'plan_routine', arguments: { request: '15 min at home' } });
    assert.match(plan.messages[0].content.text, /15 min at home[\s\S]*propose_routine/);
    const review = await mcp.getPrompt({ name: 'review_training', arguments: { month: '2026-12' } });
    assert.match(review.messages[0].content.text, /2026-12[\s\S]*read-only/);
    const preview = (await call('suggest_routine', { equipment: 'bodyweight', minutes: 15 })).structuredContent;
    assert.equal(preview.record.exercises.length, 3);
    assert.equal((await call('suggest_routine', { minutes: 1 })).isError, true);
    const pending = async () => (await fetch(base + '/api/proposals')).json();
    assert.deepEqual(await pending(), []);
    assert.equal((await call('propose_routine', { record: { name: 'Unknown', exercises: [{ name: 'Nonexistent' }] } })).isError, true);
    const proposed = await call('propose_routine', { record: { ...preview.record, reason: 'Short session' } });
    assert.equal(proposed.structuredContent.status, 'pending_review');
    assert.equal((await pending())[0].reason, 'Short session');
    assert.equal((await call('list_routines')).structuredContent.total, 1);
    const accept = name => fetch(base + '/api/routines', {
      method: 'POST', body: JSON.stringify({ ...preview.record, name, proposalId: proposed.structuredContent.id }),
    });
    assert.equal((await accept('')).status, 400);
    assert.equal((await pending()).length, 1);
    const attempts = await Promise.all([accept('My short plan'), accept('My short plan')]);
    assert.deepEqual(attempts.map(response => response.status).sort(), [200, 400]);
    assert.deepEqual(await pending(), []);
    const after = (await call('list_routines')).structuredContent;
    assert.equal(after.total, 2);
    assert.equal(after.items[0].name, 'My short plan');
    assert.equal(after.items[0].proposalId, undefined);

    const analysis = await call('analyze_workout', { id: saved.id });
    assert.equal(analysis.structuredContent.totals.volume, 1040);
    assert.equal((await call('analyze_workout', { id: fromMcp.id })).isError, true);
    const month = (await call('training_insights', { month: '2026-12' })).structuredContent;
    assert.equal(month.current.volume, 1040);
    assert.equal(month.current.sets, 3);
    assert.equal(month.days, 1);
    assert.equal((await call('training_insights', { month: '2026-13' })).isError, true);
    const completedOnly = await call('list_workouts', { from: '2026-12-08', to: '2026-12-08', status: 'completed' });
    assert.deepEqual(completedOnly.structuredContent.items.map(item => item.id), [saved.id]);
    const prs = (await call('get_personal_records', { exercise: 'squat' })).structuredContent.items;
    assert.equal(prs[0].best.find(item => item.metric === 'volume').value, 1040);
    assert.equal(prs[0].best.find(item => item.metric === 'weight').workoutId, saved.id);
    assert.equal(prs[0].best.find(item => item.metric === 'reps').value, 10);
    for (const fields of [
      { elapsedSeconds: -1 },
      { restRemainingSeconds: 0.5 },
      { exercises: [{ name: 'Run', supersetWithNext: true }] },
      ...[null, [{ reps: -1 }], [{ type: 'invalid' }], [{ completed: 'true' }]].map(setDetails => ({
        exercises: [{ name: 'Row', setDetails }],
      })),
    ]) {
      const invalidWorkout = await fetch(`${base}/api/workouts`, {
        method: 'POST', body: JSON.stringify({ name: 'Invalid', ...fields }),
      });
      assert.equal(invalidWorkout.status, 400);
    }
    assert.equal((await fetch(`${base}/api/workouts`, { method:'POST', headers:{'content-type':'application/json'}, body:JSON.stringify({name:'Invalid date',date:'2026-02-31'}) })).status, 400);
    assert.equal((await fetch(`${base}/api/workouts`, { method:'POST', headers:{'content-type':'application/json'}, body:'{"name":""}' })).status, 400);
    const draft = await (await fetch(`${base}/api/workouts`, {method:'POST', headers:{'content-type':'application/json'}, body:JSON.stringify({name:'Draft'})})).json();
    assert.equal(draft.status, 'in_progress');
    const completed = await (await fetch(`${base}/api/workouts`, {method:'POST', headers:{'content-type':'application/json'}, body:JSON.stringify({id:draft.id,status:'completed'})})).json();
    assert.equal(completed.status, 'completed');
    assert.equal((await fetch(`${base}/api/workouts`, { headers:{ origin:'http://evil.example' } })).status, 400);
  } finally {
    await mcp.close();
    if (web.exitCode === null) {
      const exited = once(web, 'exit');
      if (process.platform === 'win32') { try { execFileSync('taskkill', ['/pid', String(web.pid), '/T', '/F'], { stdio:'ignore' }); } catch {} }
      else web.kill();
      await exited;
    }
    await rm(dir, { recursive:true, force:true, maxRetries:10, retryDelay:200 });
  }
});
