import { Check, ChevronDown, Plus, X } from 'lucide-react';
import { maxSets } from '../../../training';
import { setTypes, type TrainingSet } from '../../../types';
import { Button } from '../ui';
import { newSet, type EditorSet } from './entries';

const labels = { normal: 'Normal', warmup: 'Warm-up', failure: 'Failure', drop: 'Drop' };
const colors = {
  normal: 'bg-cobalt-light text-cobalt-dark',
  warmup: 'bg-apricot text-rust',
  failure: 'bg-[#fce4e2] text-[#962f26]',
  drop: 'bg-[#e8f3eb] text-[#226c50]',
};

type SetTableProps = {
  sets: EditorSet[];
  routine: boolean;
  previous?: TrainingSet[];
  onChange: (sets: EditorSet[]) => void;
  onComplete: (set: EditorSet, index: number) => void;
  onUndo: (key: string) => void;
};

function previousLabel(set: TrainingSet) {
  const weight = set.weight !== '' && set.weight != null ? `${set.weight} kg` : '';
  const reps = set.reps !== '' && set.reps != null ? `${set.reps} reps` : '';
  return [weight, reps].filter(Boolean).join(' × ');
}

export function SetTable({ sets, routine, previous, onChange, onComplete, onUndo }: SetTableProps) {
  const grid = routine
    ? 'grid grid-cols-[1.2fr_1fr_1fr_2rem] items-center gap-1 sm:gap-3'
    : 'grid grid-cols-[1fr_1.25fr_1fr_2.5rem_2rem] min-[380px]:grid-cols-[1.25fr_1fr_1fr_2.5rem_2rem] items-center gap-1 sm:gap-3';
  const input = 'h-10 w-full min-w-0 rounded-lg border border-line bg-white px-1 text-center text-sm font-semibold tabular-nums placeholder:font-normal placeholder:text-muted [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none';
  function update(index: number, patch: TrainingSet) {
    onChange(sets.map((set, i) => i === index ? { ...set, ...patch } : set));
  }

  function addSet() {
    const last = sets.at(-1);
    onChange([...sets, newSet({
      weight: last?.weight,
      targetReps: last?.targetReps,
      reps: routine ? last?.reps : '',
    })]);
  }

  return (
    <div>
      {sets.length > 0 && (
        <div aria-hidden="true" className={`${grid} mb-1 px-1 text-center text-[11px] font-semibold text-muted`}>
          <span>Set / type</span><span>Kg</span><span>{routine ? 'Rep target' : 'Reps'}</span>
          {!routine && <span>Done</span>}
        </div>
      )}
      {sets.map((set, index) => {
        const number = index + 1;
        const type = set.type ?? 'normal';
        const prior = previous?.[index];
        const last = prior?.completed && previousLabel(prior);
        return (
          <div key={set.key} className={`mb-1 rounded-lg p-1 ${set.completed && !routine ? 'bg-[#e8f3eb]' : ''}`}>
            <div className={grid}>
              <label className={`relative flex h-10 min-w-0 items-center justify-center gap-1 rounded-lg text-xs font-semibold ${colors[type]} has-focus-visible:outline-2 has-focus-visible:outline-focus`}>
                <span>{number}</span>
                <span className="hidden min-[380px]:inline max-sm:text-[11px]">{labels[type]}</span>
                <span className="min-[380px]:hidden">{type === 'normal' ? '' : labels[type][0]}</span>
                <ChevronDown size={13} />
                <select
                  aria-label={`Set ${number} type`}
                  className="absolute inset-0 size-full cursor-pointer opacity-0"
                  value={type}
                  onChange={event => update(index, { type: event.target.value as TrainingSet['type'] })}
                >
                  {setTypes.map(option => <option key={option} value={option}>{labels[option]}</option>)}
                </select>
              </label>
              <input
                className={input}
                aria-label={`Set ${number} weight kg`}
                type="number" min="0" step="any" inputMode="decimal"
                value={set.weight ?? ''} placeholder="0"
                onChange={event => update(index, { weight: event.target.value })}
              />
              <input
                className={input}
                aria-label={`Set ${number} ${routine ? 'rep target' : 'reps'}`}
                inputMode={routine ? 'text' : 'numeric'}
                value={set.reps ?? ''} placeholder={String(set.targetReps || (routine ? '8-12' : '0'))}
                onChange={event => update(index, { reps: event.target.value })}
              />
              {!routine && (
                <label className="relative grid size-10 cursor-pointer place-items-center">
                  <input
                    className="peer size-8 cursor-pointer appearance-none rounded-lg border border-[#9aa8bf] bg-white checked:border-[#226c50] checked:bg-[#226c50]"
                    type="checkbox"
                    aria-label={`Complete set ${number}`}
                    checked={!!set.completed}
                    onChange={event => {
                      const completed = event.target.checked;
                      update(index, { completed });
                      if (completed) onComplete(set, index);
                      else onUndo(set.key);
                    }}
                  />
                  <Check size={18} strokeWidth={3} className="pointer-events-none absolute hidden text-white peer-checked:block" />
                </label>
              )}
              <button
                type="button" aria-label={`Remove set ${number}`}
                className="grid h-10 cursor-pointer place-items-center rounded-lg text-muted hover:bg-apricot hover:text-rust"
                onClick={() => {
                  onUndo(set.key);
                  onChange(sets.filter((_, i) => i !== index));
                }}
              >
                <X size={16} />
              </button>
            </div>
            {!routine && (last || set.targetReps) && (
              <div className="flex flex-wrap items-center gap-x-4 px-1 pt-1 text-xs text-muted">
                {set.targetReps && <span>Target {set.targetReps} reps</span>}
                {last && (
                  <button
                    type="button"
                    className="cursor-pointer py-1 font-medium text-cobalt-dark hover:underline"
                    aria-label={`Copy previous set ${number}, ${last}`}
                    onClick={() => update(index, { weight: prior.weight ?? '', reps: prior.reps ?? '' })}
                  >
                    Previous {last} · Copy
                  </button>
                )}
              </div>
            )}
          </div>
        );
      })}
      <Button variant="text" onClick={addSet} disabled={sets.length >= maxSets}>
        <Plus size={15} /> Add set
      </Button>
    </div>
  );
}
