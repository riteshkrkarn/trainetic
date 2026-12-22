import { useState } from 'react';
import { Check, ChevronRight, Info } from 'lucide-react';
import type { Exercise } from '../../../types';
import { Button } from '../ui';
import { ExerciseGuide } from './exercise-guide';
import { ExerciseVisual } from './muscle-map';

export function ExerciseResults({ matches, selection }: {
  matches: Exercise[];
  selection?: { selected: Exercise[]; toggle: (exercise: Exercise) => void };
}) {
  const [guide, setGuide] = useState<Exercise>();
  const [limit, setLimit] = useState(24);
  return (
    <>
      <div className="mb-3 flex items-center justify-between text-xs font-medium text-muted">
        <span role="status">{matches.length} {matches.length === 1 ? 'exercise' : 'exercises'}</span>
        <span>{selection ? 'Select to add' : 'Select for instructions'}</span>
      </div>
      {!matches.length && <p className="px-3 py-10 text-center text-muted">No matching exercises. Try a different filter.</p>}
      <ul className={selection ? 'divide-y divide-line' : 'grid grid-cols-1 gap-2 desktop:grid-cols-2'}>
        {matches.slice(0, limit).map(exercise => {
          const active = selection?.selected.some(item => item.id === exercise.id);
          return (
            <li key={exercise.id} className={`flex min-w-0 items-center bg-white ${selection ? '' : 'rounded-xl border border-line hover:border-cobalt'}`}>
              <button
                type="button"
                aria-pressed={active}
                className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 rounded-xl px-2 py-3 text-left hover:bg-cobalt-light/40 focus-visible:-outline-offset-2 aria-pressed:bg-cobalt-light tablet:px-4"
                onClick={() => selection ? selection.toggle(exercise) : setGuide(exercise)}
              >
                <ExerciseVisual exercise={exercise} />
                <span className="grid min-w-0 flex-1 gap-0.5 wrap-anywhere">
                  <strong className="text-[13px]">{exercise.name}</strong>
                  <small className="text-xs text-muted">{exercise.muscle || 'Other'} · {exercise.equipment || 'None'}</small>
                </span>
                <span className="hidden text-[11px] text-muted min-[540px]:block">{exercise.category}</span>
                {selection ? (
                  <span className={`grid size-5 shrink-0 place-items-center rounded-md border text-white ${active ? 'border-cobalt bg-cobalt' : 'border-[#bfc6d5]'}`}>
                    {active && <Check size={15} />}
                  </span>
                ) : <ChevronRight size={17} className="text-muted" />}
              </button>
              {!!selection && (
                <Button variant="icon" aria-label={`Guide for ${exercise.name}`} onClick={() => setGuide(exercise)}>
                  <Info size={17} />
                </Button>
              )}
            </li>
          );
        })}
      </ul>
      {matches.length > limit && (
        <div className="mt-4 text-center">
          <Button variant="outline" onClick={() => setLimit(limit + 24)}>Show more ({matches.length - limit} left)</Button>
        </div>
      )}
      {guide && <ExerciseGuide exercise={guide} onClose={() => setGuide(undefined)} />}
    </>
  );
}
