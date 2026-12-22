import type { Exercise, ExerciseEntry, TrainingSet } from '../../../types';
import { legacySetCount, maxSets, setsFor } from '../../../training';

export type EditorSet = TrainingSet & { key: string };
export type EditorEntry = Omit<ExerciseEntry, 'setDetails'> & { key: string; setDetails: EditorSet[] };

export function newSet(set: TrainingSet = {}): EditorSet {
  return { type: 'normal', completed: false, ...set, key: crypto.randomUUID() };
}

export function editEntry(entry: ExerciseEntry, completed = false): EditorEntry {
  return {
    ...entry,
    key: crypto.randomUUID(),
    setDetails: setsFor(entry, completed).map(newSet),
  };
}

export function newEntry(exercise: Exercise, routine: boolean): EditorEntry {
  const strength = !exercise.category || exercise.category === 'Strength';
  return editEntry({
    name: exercise.name,
    sets: strength ? (routine ? 3 : 1) : 0,
    rest: strength ? 90 : 0,
  });
}

export function serializeEntry({ key, setDetails, ...entry }: EditorEntry): ExerciseEntry {
  if (legacySetCount(entry) > maxSets) {
    throw new Error(`${entry.name} exceeds the editor limit of ${maxSets} sets. The original record is unchanged.`);
  }
  return { ...entry, setDetails: setDetails.map(({ key, ...set }) => set) };
}
