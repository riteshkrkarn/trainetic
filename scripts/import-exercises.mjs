// Rebuild the bundled catalog with node scripts/import-exercises.mjs [local snapshot].
import { readFile, writeFile, mkdir } from 'node:fs/promises';

const revision = 'a304abf2afcf2d2e89db658431f2a1ae52b5ebf1';
const url = `https://raw.githubusercontent.com/yuhonas/free-exercise-db/${revision}/dist/exercises.json`;
const rows = process.argv[2] ? JSON.parse(await readFile(process.argv[2], 'utf8')) : await fetch(url).then(response => {
  if (!response.ok) throw new Error(`Catalog download failed (${response.status})`);
  return response.json();
});

// Match the existing starter names used in saved sessions and the original illustration sheet.
const starter = [
  ['Barbell_Squat', 'Squat', 'Legs', 'Barbell'],
  ['Barbell_Bench_Press_-_Medium_Grip', 'Bench press', 'Chest', 'Barbell'],
  ['Barbell_Deadlift', 'Deadlift', 'Back', 'Barbell'],
  ['One-Arm_Dumbbell_Row', 'Dumbbell row', 'Back', 'Dumbbell'],
  ['Dumbbell_Shoulder_Press', 'Overhead press', 'Shoulders', 'Dumbbell'],
  ['Pushups', 'Push-up', 'Chest', 'Bodyweight'],
  ['Running_Outdoor', 'Running', 'Cardio', 'None'],
  ['Bicycling', 'Cycling', 'Cardio', 'Bike'],
  ['Walking_Outdoor', 'Walking', 'Cardio', 'None'],
  ['Swimming_Freestyle', 'Swimming', 'Cardio', 'None'],
  ['Yoga', 'Yoga', 'Full body', 'None'],
  ['Seated_Floor_Hamstring_Stretch', 'Stretching', 'Full body', 'None'],
];

rows.push({
  id: 'Yoga', name: 'Yoga', category: 'stretching', level: 'beginner', equipment: 'body only',
  primaryMuscles: ['full body'], secondaryMuscles: [],
  instructions: [
    'For a standing Warrior II pose, step your feet apart and turn your front foot toward the short edge of the mat.',
    'Reach your arms in opposite directions at shoulder height. Bend your front knee in line with your toes and look along your front arm.',
    'Breathe steadily. Straighten your front leg, turn your feet forward and repeat on the other side.',
  ],
});

const clean = text => text.replace(/[\u2013\u2014]/g, '-').replaceAll(';', '.').replace(/\s+/g, ' ').trim();
const title = text => text.charAt(0).toUpperCase() + text.slice(1);
const equipment = { 'body only': 'Bodyweight', kettlebells: 'Kettlebell', 'e-z curl bar': 'EZ curl bar' };
const categories = { cardio: 'Cardio', stretching: 'Mobility' };
const entries = [];
for (const row of rows) {
  const instructions = row.instructions.map(step => clean(step).split(/(?<=[.!?]) /)
    .filter(sentence => !/calories/i.test(sentence)).join(' ')).filter(Boolean);
  if (!instructions.length) continue;
  const index = starter.findIndex(([id]) => id === row.id);
  const primary = row.primaryMuscles.map(title);
  const alias = starter[index];
  entries.push({
    id: row.id,
    name: alias?.[1] ?? clean(row.name),
    ...(alias && { illustration: index, alias: row.name }),
    muscle: alias?.[2] ?? primary[0],
    equipment: alias?.[3] ?? equipment[row.equipment] ?? title(row.equipment),
    category: categories[row.category] ?? 'Strength',
    discipline: title(row.category),
    level: title(row.level),
    primary, secondary: row.secondaryMuscles.map(title), instructions,
  });
}
entries.sort((a, b) => (a.illustration ?? 12) - (b.illustration ?? 12) || a.name.localeCompare(b.name, 'en'));
if (entries.filter(entry => entry.illustration != null).length !== 12 ||
    new Set(entries.map(entry => entry.name.toLowerCase())).size !== entries.length ||
    new Set(entries.map(entry => entry.id)).size !== entries.length ||
    entries.some(entry => !entry.primary.length || !entry.muscle)) {
  throw new Error('Check the starter matches, muscles and exercise names before refreshing');
}
await mkdir('catalog', { recursive: true });
await writeFile('catalog/exercises.json', '[\n' + entries.map(entry => JSON.stringify(entry)).join(',\n') + '\n]\n');
console.log(`Bundled ${entries.length} exercises from ${revision} and Trainetic`);
