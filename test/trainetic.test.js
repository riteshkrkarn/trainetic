import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn, execFileSync } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { once } from 'node:events';
import { DatabaseSync } from 'node:sqlite';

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
  const env = { ...process.env, TRAINETIC_DATA_DIR: dir, PORT: String(port) };
  const web = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-H', '127.0.0.1', '-p', String(port)], { env, stdio: ['ignore','pipe','pipe'] });
  try {
    const base = `http://127.0.0.1:${port}`;
    for (let attempts = 0; ; attempts++) {
      try { if ((await fetch(base)).ok) break; } catch {}
      if (attempts >= 100) throw new Error('Next.js server did not start');
      await new Promise(resolve => setTimeout(resolve, 200));
    }
    const exercises = await (await fetch(`${base}/api/exercises`)).json();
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
    const mcp = spawn(process.execPath, ['mcp.js'], { env, stdio: ['pipe','pipe','pipe'] });
    mcp.stdin.end([
      {jsonrpc:'2.0',id:1,method:'tools/call',params:{name:'list_workouts',arguments:{}}},
      {jsonrpc:'2.0',id:2,method:'tools/call',params:{name:'save_workout',arguments:{record:{id:saved.id,name:'Renamed session'}}}},
      {jsonrpc:'2.0',id:3,method:'tools/call',params:{name:'save_workout',arguments:{record:{id:saved.id,exercises:'invalid'}}}},
      {jsonrpc:'2.0',id:4,method:'tools/call',params:{name:'save_workout',arguments:{record:paired}}},
      {jsonrpc:'2.0',id:5,method:'tools/call',params:{name:'save_workout',arguments:{record:{name:'Invalid',exercises:[{name:'Row',setDetails:[{weight:-2}]}]}}}},
      {jsonrpc:'2.0',id:6,method:'tools/list'},
      {jsonrpc:'2.0',id:7,method:'tools/call',params:{name:'list_exercises',arguments:{query:'barbell squat',limit:1}}},
      {jsonrpc:'2.0',id:8,method:'tools/call',params:{name:'list_exercises',arguments:{}}}
    ].map(JSON.stringify).join('\n')+'\n');
    let output = ''; for await (const chunk of mcp.stdout) output += chunk;
    const [message, updated, invalid, created, badSet, schema, search, page] = output.trim().split('\n').map(JSON.parse);
    assert.deepEqual(JSON.parse(search.result.content[0].text).map(e => e.id), ['legacy-squat']);
    assert.equal(JSON.parse(page.result.content[0].text).length, 40);
    assert.equal((await (await fetch(`${base}/api/exercises`)).json()).length, exercises.length);
    assert.equal(JSON.parse(message.result.content[0].text)[0].id, saved.id);
    const updatedWorkout = JSON.parse(updated.result.content[0].text);
    assert.equal(updatedWorkout.name, 'Renamed session');
    assert.deepEqual(updatedWorkout.exercises, workout.exercises);
    assert.equal(updatedWorkout.status, 'completed');
    assert.equal(invalid.result.isError, true);
    assert.equal(badSet.result.isError, true);
    const saveTool = schema.result.tools.find(tool => tool.name === 'save_workout');
    const entry = saveTool.inputSchema.properties.record.properties.exercises.items;
    assert.ok(entry.properties.setDetails.items.properties.type.enum.includes('drop'));
    const persisted = await (await fetch(`${base}/api/workouts`)).json();
    assert.deepEqual(persisted.find(item => item.id === saved.id), updatedWorkout);
    const fromMcp = JSON.parse(created.result.content[0].text);
    assert.deepEqual(persisted.find(item => item.id === fromMcp.id), fromMcp);
    assert.equal(fromMcp.elapsedSeconds, 79);
    assert.equal(fromMcp.restRemainingSeconds, 25);
    assert.equal(fromMcp.exercises[0].supersetWithNext, true);
    assert.deepEqual(fromMcp.exercises[0].setDetails, paired.exercises[0].setDetails);
    assert.equal(fromMcp.exercises[0].sets, 2);
    assert.equal(fromMcp.exercises[0].weight, undefined);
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
    if (web.exitCode === null) {
      const exited = once(web, 'exit');
      if (process.platform === 'win32') { try { execFileSync('taskkill', ['/pid', String(web.pid), '/T', '/F'], { stdio:'ignore' }); } catch {} }
      else web.kill();
      await exited;
    }
    await rm(dir, { recursive:true, force:true, maxRetries:10, retryDelay:200 });
  }
});
