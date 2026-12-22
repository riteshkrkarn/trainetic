import type { ExerciseEntry, TrainingSet, Workout } from './types';

export const maxSets = 200;

export function legacySetCount(entry: ExerciseEntry) {
  const hasMeasurements = [entry.reps, entry.weight].some(value => value != null && value !== '');
  const listed = hasMeasurements ? String(entry.reps ?? '').split(',').length : 0;
  return Math.max(Number(entry.sets) || 0, listed);
}

// Expand old records only when reading them. A single rep target applies to every set.
export function setsFor(entry: ExerciseEntry, completed = false): TrainingSet[] {
  if (entry.setDetails) {
    return entry.setDetails.map(set => ({ ...set, completed: set.completed ?? completed }));
  }
  const reps = String(entry.reps ?? '').split(',').map(rep => rep.trim());
  return Array.from({ length: Math.min(maxSets, legacySetCount(entry)) }, (_, index) => ({
    type: 'normal',
    weight: entry.weight ?? '',
    reps: reps.length === 1 ? reps[0] : reps[index] ?? '',
    completed,
  }));
}

export function startRoutine(entries: ExerciseEntry[]): ExerciseEntry[] {
  return entries.map(entry => {
    if (!entry.setDetails && legacySetCount(entry) > maxSets) return entry;
    return {
      ...entry,
      setDetails: setsFor(entry).map(set => ({
        ...set,
        targetReps: set.reps,
        reps: '',
        completed: false,
      })),
    };
  });
}

// Only report a shared weight when it really applies to every set.
export function withSummary(entry: ExerciseEntry): ExerciseEntry {
  const sets = entry.setDetails;
  if (!sets) return entry;
  const weights = new Set(sets.map(set => String(set.weight ?? '')));
  return {
    ...entry,
    sets: sets.length,
    reps: sets.map(set => set.reps ?? '').join(', '),
    weight: weights.size === 1 ? sets[0].weight : undefined,
  };
}

export function previousPerformance(workouts: Workout[], date: string, currentId?: string) {
  const previous = new Map<string, { date: string; sets: TrainingSet[] }>();
  const currentIndex = workouts.findIndex(workout => workout.id === currentId);
  // The store returns newest inserts first. Use that order to break same-day ties.
  for (const [index, workout] of workouts.entries()) {
    if (workout.id === currentId || workout.status !== 'completed' || workout.date > date) continue;
    if (workout.date === date && currentIndex >= 0 && index < currentIndex) continue;
    for (const entry of workout.exercises) {
      const key = entry.name.toLowerCase();
      const last = previous.get(key);
      if (last && last.date >= workout.date) continue;
      // Keep skipped slots so that completing only set 2 never fills in set 1.
      const sets = setsFor(entry, true);
      if (sets.some(set => set.completed)) previous.set(key, { date: workout.date, sets });
    }
  }
  return previous;
}

// A link joins adjacent exercises. Groups can move without changing their membership.
export function exerciseGroups<T extends ExerciseEntry>(entries: T[]): T[][] {
  const groups: T[][] = [];
  entries.forEach((entry, index) => {
    if (entries[index - 1]?.supersetWithNext) groups[groups.length - 1].push(entry);
    else groups.push([entry]);
  });
  return groups;
}

export function removeExercise<T extends ExerciseEntry>(entries: T[], index: number): T[] {
  const remaining = entries.filter((_, i) => i !== index);
  if (remaining[index - 1]?.supersetWithNext && !entries[index].supersetWithNext) {
    remaining[index - 1] = { ...remaining[index - 1], supersetWithNext: false };
  }
  return remaining;
}
