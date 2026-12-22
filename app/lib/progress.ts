import { setsFor } from '../../training';
import type { Exercise, ExerciseEntry, Workout } from '../../types';

export function dayKey(date: Date) {
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()].map(n => String(n).padStart(2, '0')).join('-');
}

export function shiftMonth(month: string, by: number) {
  const [year, index] = month.split('-').map(Number);
  return dayKey(new Date(year, index - 1 + by, 1, 12)).slice(0, 7);
}

export function monthLabel(month: string, short = false) {
  return new Date(month + '-01T12:00:00').toLocaleDateString('en', short
    ? { month: 'short' } : { month: 'long', year: 'numeric' });
}

export const metrics = {
  volume: { name: 'Volume', unit: 'kg' },
  sets: { name: 'Working sets', unit: 'sets' },
  workouts: { name: 'Workouts', unit: 'sessions' },
  duration: { name: 'Time', unit: 'min' },
  distance: { name: 'Distance', unit: 'km' },
};
export type Metric = keyof typeof metrics;
type Totals = Record<Metric, number>;
export const recordMetrics = {
  weight: { name: 'Heaviest set', unit: 'kg' },
  reps: { name: 'Most reps', unit: 'reps' },
  volume: { name: 'Best session volume', unit: 'kg' },
  distance: { name: 'Longest distance', unit: 'km' },
  duration: { name: 'Longest effort', unit: 'min' },
};
export type RecordMetric = keyof typeof recordMetrics;
type Best = { value: number; workout: Workout };
type PersonalRecords = { name: string; best: Partial<Record<RecordMetric, Best>> };

export function numeric(value?: number | string) {
  const result = Number(value);
  return Number.isFinite(result) && result > 0 ? result : 0;
}

export function entryMetrics(entry: ExerciseEntry) {
  const stats = {
    sets: 0, volume: 0, reps: 0, maxWeight: 0, maxReps: 0, missingReps: 0,
    distance: numeric(entry.distance), duration: numeric(entry.duration),
  };
  for (const set of setsFor(entry, true)) {
    if (!set.completed || set.type === 'warmup') continue;
    const weight = numeric(set.weight);
    const reps = numeric(set.reps);
    stats.sets++;
    stats.reps += reps;
    stats.volume += weight * reps;
    stats.maxReps = Math.max(stats.maxReps, reps);
    if (reps) stats.maxWeight = Math.max(stats.maxWeight, weight);
    else stats.missingReps++;
  }
  return stats;
}

function totals(): Totals {
  return { volume: 0, sets: 0, workouts: 0, duration: 0, distance: 0 };
}

function record(best: PersonalRecords['best'], key: RecordMetric, value: number, workout: Workout) {
  if (value > (best[key]?.value ?? 0)) best[key] = { value, workout };
}

export function progressFor(workouts: Workout[], exercises: Exercise[], month: string, selected = '') {
  const catalog = new Map(exercises.map(e => [e.name.toLowerCase(), e]));
  const byDay = new Map<string, Workout[]>();
  const months = Array.from({ length: 6 }, (_, i) => ({ month: shiftMonth(month, i - 5), ...totals() }));
  const series = new Map(months.map(bucket => [bucket.month, bucket]));
  const muscles = new Map<string, number>();
  const records = new Map<string, PersonalRecords>();
  const names = new Map<string, string>();
  const completed = workouts.filter(w => w.status === 'completed').sort((a, b) => a.date.localeCompare(b.date));

  for (const workout of completed) {
    const period = workout.date.slice(0, 7);
    const bucket = series.get(period);
    const sessionVolume = new Map<string, number>();
    let included = !selected;
    for (const entry of workout.exercises) {
      const key = entry.name.trim().toLowerCase();
      names.set(key, entry.name);
      if (selected && key !== selected) continue;
      included = true;
      const exercise = catalog.get(key);
      const primary = exercise?.primary?.length ? exercise.primary : [exercise?.muscle || 'Other'];
      const result = records.get(key) ?? { name: entry.name, best: {} };
      records.set(key, result);

      const { sets, volume, distance, duration: minutes, maxWeight, maxReps } = entryMetrics(entry);
      record(result.best, 'distance', distance, workout);
      record(result.best, 'duration', minutes, workout);
      record(result.best, 'weight', maxWeight, workout);
      record(result.best, 'reps', maxReps, workout);
      sessionVolume.set(key, (sessionVolume.get(key) ?? 0) + volume);
      if (bucket) {
        bucket.distance += distance;
        if (selected) bucket.duration += minutes;
        bucket.sets += sets;
        bucket.volume += volume;
      }
      if (period === month && sets) {
        for (const muscle of primary) muscles.set(muscle, (muscles.get(muscle) ?? 0) + sets);
      }
    }
    for (const [key, value] of sessionVolume) record(records.get(key)!.best, 'volume', value, workout);
    if (!included) continue;
    if (bucket) {
      bucket.workouts++;
      if (!selected) bucket.duration += numeric(workout.duration);
    }
    if (period === month) {
      const current = byDay.get(workout.date) ?? [];
      byDay.set(workout.date, [...current, workout]);
    }
  }
  return {
    months,
    current: months[months.length - 1],
    byDay,
    exercises: [...names].sort(([, a], [, b]) => a.localeCompare(b)),
    muscles: [...muscles].sort(([, a], [, b]) => b - a),
    records: [...records.values()].filter(item => Object.keys(item.best).length).sort((a, b) => a.name.localeCompare(b.name)),
    firstMonth: completed[0]?.date.slice(0, 7),
    lastMonth: completed.at(-1)?.date.slice(0, 7),
  };
}

export type ProgressData = ReturnType<typeof progressFor>;

export function formatValue(value: number) {
  return value.toLocaleString(undefined, { maximumFractionDigits: 2 });
}
