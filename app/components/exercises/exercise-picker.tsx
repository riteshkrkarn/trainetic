import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import type { Exercise } from '../../../types';
import { Button } from '../ui';
import { Dialog, DialogFooter } from '../dialog';
import { emptyFilters, ExerciseFilters, filterExercises } from './exercise-filters';
import { ExerciseResults } from './exercise-results';

type PickerProps = {
  exercises: Exercise[];
  onClose: () => void;
  onAdd: (selected: Exercise[]) => void;
};

export function ExercisePicker({ exercises, onClose, onAdd }: PickerProps) {
  const [filters, setFilters] = useState(emptyFilters);
  const [selected, setSelected] = useState<Exercise[]>([]);
  const matches = filterExercises(exercises, filters);

  function toggle(exercise: Exercise) {
    setSelected(current => current.some(item => item.id === exercise.id)
      ? current.filter(item => item.id !== exercise.id)
      : [...current, exercise]);
  }

  return (
    <Dialog
      title="Find your movement"
      description="Choose one or more exercises for this session."
      closeLabel="Close exercise picker"
      onClose={onClose}
    >
      <ExerciseFilters exercises={exercises} values={filters} onChange={setFilters} showActivity />
      <div className="min-h-28 overflow-y-auto overscroll-contain px-5 pb-4 tablet:px-6">
        <ExerciseResults key={JSON.stringify(filters)} matches={matches} selection={{ selected, toggle }} />
      </div>
      <DialogFooter>
        <span aria-live="polite">{selected.length} selected</span>
        <Button disabled={!selected.length} onClick={() => onAdd(selected)}>Add exercises <ArrowRight size={17} /></Button>
      </DialogFooter>
    </Dialog>
  );
}
