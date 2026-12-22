import type { Workout } from '../../types';
import { entryMetrics, formatValue, monthLabel, numeric, type ProgressData } from './progress';

type Performance = ReturnType<typeof entryMetrics>;
type Result = { name: string; current: Performance; previous?: Performance & { date: string; id: string } };

function resultsFor(workout: Workout) {
  const results = new Map<string, Result>();
  for (const entry of workout.exercises) {
    const key = entry.name.trim().toLowerCase();
    const metrics = entryMetrics(entry);
    const existing = results.get(key);
    if (!existing) {
      results.set(key, { name: entry.name, current: metrics });
      continue;
    }
    const { current } = existing;
    for (const field of ['reps', 'sets', 'volume', 'duration', 'distance', 'missingReps'] as const) {
      current[field] += metrics[field];
    }
    current.maxWeight = Math.max(current.maxWeight, metrics.maxWeight);
    current.maxReps = Math.max(current.maxReps, metrics.maxReps);
  }
  return results;
}

// Store order is newest insert first. A stable sort preserves same-day ordering.
export function analyzeWorkout(workouts: Workout[], id: string) {
  const completed = workouts.filter(w => w.status === 'completed').sort((a, b) => b.date.localeCompare(a.date));
  const index = completed.findIndex(w => w.id === id);
  if (index === -1) throw new Error('Choose a completed workout ID from list_workouts.');
  const workout = completed[index];
  const results = resultsFor(workout);
  const pending = new Set(results.keys());
  for (let i = index + 1; i < completed.length && pending.size; i++) {
    const older = completed[i];
    for (const [key, { current }] of resultsFor(older)) {
      if (!pending.has(key) || !(current.reps || current.distance || current.duration)) continue;
      results.get(key)!.previous = { ...current, date: older.date, id: older.id };
      pending.delete(key);
    }
  }
  const exercises = [...results.values()];
  const totals = { sets: 0, volume: 0, reps: 0, distance: 0, missingReps: 0, duration: numeric(workout.duration) };
  for (const { current } of exercises) {
    for (const key of ['sets', 'volume', 'reps', 'distance', 'missingReps'] as const) totals[key] += current[key];
  }
  return { id, name: workout.name, date: workout.date, totals, exercises };
}

export function trainingInsights(data: ProgressData) {
  const { current, byDay, muscles } = data;
  const previous = data.months.at(-2)!;
  const days = byDay.size;
  const observations: string[] = [];
  if (!current.workouts) {
    observations.push('No completed sessions for this selection. Pick another month or exercise.');
  } else {
    const sessions = current.workouts === 1 ? 'session' : 'sessions';
    observations.push(`${current.workouts} ${sessions} on ${days} training ${days === 1 ? 'day' : 'days'}.`);
    if (previous.workouts) {
      const [key, unit] = current.volume && previous.volume ? ['volume', 'kg lifted'] as const
        : current.distance && previous.distance ? ['distance', 'km'] as const
        : current.sets && previous.sets ? ['sets', 'working sets'] as const
        : ['workouts', 'sessions'] as const;
      observations.push(`${formatValue(current[key])} ${unit}, compared with ${formatValue(previous[key])} in ${monthLabel(previous.month)}.`);
    } else {
      observations.push(`No sessions logged in ${monthLabel(previous.month)} to compare with.`);
    }
    if (muscles.length) {
      const top = muscles.filter(([, count]) => count === muscles[0][1]);
      const [muscle, count] = top[0];
      const leaders = top.length > 3 ? `${top.length} muscle groups`
        : new Intl.ListFormat('en').format(top.map(([name]) => name));
      const unit = count === 1 ? 'working set' : 'working sets';
      observations.push(top.length > 1
        ? `${leaders} tied for the most work with ${count} ${unit} each.`
        : `${muscle} led with ${count} ${unit}.`);
    } else if (current.distance) {
      observations.push(`${formatValue(current.distance / days)} km per training day on average.`);
    } else if (current.duration) {
      observations.push(`${formatValue(current.duration / current.workouts)} minutes per session on average.`);
    }
  }
  return { current, previous, days, muscles, observations };
}
