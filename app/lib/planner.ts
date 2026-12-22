import type { Exercise, ExerciseEntry, Workout } from '../../types';
import { dayKey, entryMetrics } from './progress';

export const goals = ['strength', 'muscle', 'endurance'] as const;
export const focuses = ['full', 'upper', 'lower'] as const;
export const equipment = ['gym', 'dumbbells', 'bodyweight'] as const;
export const durations = [15, 30, 45, 60] as const;
export type PlanOptions = {
  goal: typeof goals[number];
  focus: typeof focuses[number];
  equipment: typeof equipment[number];
  minutes: typeof durations[number];
  exclude?: string[];
};

const targets = {
  strength: { label: 'Strength', reps: '5-8', rest: 90 },
  muscle: { label: 'Muscle building', reps: '8-12', rest: 75 },
  endurance: { label: 'Muscular endurance', reps: '12-15', rest: 45 },
};
const timeSlots = {
  15: { count: 3, sets: 2 }, 30: { count: 4, sets: 3 },
  45: { count: 5, sets: 3 }, 60: { count: 6, sets: 4 },
};
const focusLabels = { full: 'Full body', upper: 'Upper body', lower: 'Lower body' };

// Curated alternatives keep bodyweight sessions free of benches, bars and machines.
const movements = {
  squat: ['Squat', 'Dumbbell Squat', 'Bodyweight Squat', 'Plie Dumbbell Squat'],
  press: ['Bench press', 'Push-up', 'Push-Up Wide'],
  back: ['Dumbbell row', 'Bent Over Barbell Row', 'Bent Over Two-Dumbbell Row', 'Superman', 'Lower Back Curl'],
  hips: ['Deadlift', 'Stiff-Legged Dumbbell Deadlift', 'Butt Lift (Bridge)', 'Single Leg Glute Bridge'],
  shoulders: ['Overhead press', 'Standing Dumbbell Press', 'Arm Circles', 'Front Dumbbell Raise'],
  lunge: ['Dumbbell Lunges', 'Bodyweight Walking Lunge', 'Barbell Walking Lunge', 'Split Squat with Dumbbells'],
  core: ['Crunches', 'Reverse Crunch', 'Cross-Body Crunch', 'Flutter Kicks'],
  arms: ['Hammer Curls', 'Barbell Curl', 'Push-Ups - Close Triceps Position', 'Dumbbell Bicep Curl'],
  glutes: ['Glute Kickback', 'Rear Leg Raises'],
  balance: ['Push Up to Side Plank', 'Inchworm'],
};
const order: Record<PlanOptions['focus'], (keyof typeof movements)[]> = {
  full: ['squat', 'press', 'back', 'hips', 'shoulders', 'core', 'lunge', 'arms', 'glutes'],
  upper: ['press', 'back', 'shoulders', 'arms', 'balance', 'back'],
  lower: ['squat', 'hips', 'lunge', 'glutes', 'hips', 'glutes'],
};

export function suggestRoutine(catalog: Exercise[], workouts: Workout[], options: PlanOptions) {
  const { goal, focus, equipment, minutes } = options;
  const { count, sets } = timeSlots[minutes];
  const { label, reps, rest } = targets[goal];
  const excluded = new Set(options.exclude?.map(name => name.trim().toLowerCase()));
  const allowed = new Set(catalog.filter(item =>
    (equipment === 'gym' || !['Dumbbell row', 'Overhead press'].includes(item.name)) &&
    item.catalogId && (equipment === 'gym' || item.equipment === 'Bodyweight' ||
      (equipment === 'dumbbells' && item.equipment === 'Dumbbell'))
  ).map(item => item.name));
  const last = new Map<string, string>();
  const today = dayKey(new Date());
  for (const workout of workouts) {
    if (workout.status !== 'completed' || workout.date > today) continue;
    for (const entry of workout.exercises) {
      if (workout.date > (last.get(entry.name) ?? '') && entryMetrics(entry).reps) last.set(entry.name, workout.date);
    }
  }

  const exercises: ExerciseEntry[] = [];
  const familiar: string[] = [];
  for (const group of order[focus]) {
    const candidates = movements[group].filter(name => allowed.has(name) && !excluded.has(name.toLowerCase()));
    candidates.sort((a, b) => (last.get(b) ?? '').localeCompare(last.get(a) ?? ''));
    const name = candidates[0];
    if (!name) continue;
    excluded.add(name.toLowerCase());
    if (last.has(name)) familiar.push(name);
    exercises.push({ name, rest, setDetails: Array.from({ length: sets }, () => ({ type: 'normal', reps })) });
    if (exercises.length === count) break;
  }
  const reason = familiar.length
    ? `Included ${new Intl.ListFormat('en').format(familiar)} based on your completed sets.`
    : 'Picked from the exercise library for your focus and available equipment.';
  return {
    record: { name: `${focusLabels[focus]} · ${label}`, exercises },
    reason,
    minutes,
    shortfall: count - exercises.length,
  };
}
