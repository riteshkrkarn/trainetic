import { useState } from 'react';
import { ArrowRight, Check, Dumbbell } from 'lucide-react';
import type { Exercise } from '../../../types';
import { Button } from '../ui';
import { Dialog, DialogFooter } from '../dialog';
import { emptyFilters, ExerciseFilters, exerciseTone, filterExercises, ResultsCaption } from './exercise-filters';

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
        <ResultsCaption count={matches.length}>SELECT TO ADD</ResultsCaption>
        {matches.map((exercise, index) => {
          const active = selected.some(item => item.id === exercise.id);
          return (
            <button
              type="button"
              key={exercise.id}
              aria-pressed={active}
              className="flex w-full cursor-pointer items-center gap-3 border-t border-line px-1 py-3 text-left hover:bg-[#f5f6ff] focus-visible:-outline-offset-2 aria-pressed:bg-cobalt-light"
              onClick={() => toggle(exercise)}
            >
              <span className={`grid size-11 shrink-0 place-items-center rounded-xl ${exerciseTone(index)}`}>
                <Dumbbell size={20} />
              </span>
              <span className="grid min-w-0 flex-1 gap-0.5 wrap-anywhere">
                <strong className="text-[13px]">{exercise.name}</strong>
                <small className="text-[11px] text-muted">{exercise.muscle || 'Other'} · {exercise.equipment || 'No equipment'}</small>
              </span>
              <span className="hidden max-w-1/4 text-[11px] wrap-anywhere text-muted tablet:block">{exercise.category || 'Other'}</span>
              <span className={`grid size-5 shrink-0 place-items-center rounded-md border text-white ${active ? 'border-cobalt bg-cobalt' : 'border-[#bfc6d5]'}`}>
                {active && <Check size={15} />}
              </span>
            </button>
          );
        })}
      </div>
      <DialogFooter>
        <span aria-live="polite">{selected.length} selected</span>
        <Button disabled={!selected.length} onClick={() => onAdd(selected)}>Add exercises <ArrowRight size={17} /></Button>
      </DialogFooter>
    </Dialog>
  );
}
