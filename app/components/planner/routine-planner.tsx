import { useMemo, useState } from 'react';
import { ArrowRight, RefreshCw } from 'lucide-react';
import type { AppData, Draft } from '../../../types';
import { durations, equipment, focuses, goals, suggestRoutine, type PlanOptions } from '../../lib/planner';
import { Dialog, DialogFooter } from '../dialog';
import { ExerciseVisual } from '../exercises/muscle-map';
import { Button, controlStyles } from '../ui';

type Props = Pick<AppData, 'exercises' | 'workouts'> & {
  onClose: () => void;
  onEdit: (draft: Draft) => void;
};

const labels = {
  strength: 'Strength', muscle: 'Build muscle', endurance: 'Muscular endurance',
  full: 'Full body', upper: 'Upper body', lower: 'Lower body',
  gym: 'Full gym', dumbbells: 'Dumbbells + bodyweight', bodyweight: 'Bodyweight only',
};

const selectLabel = 'grid min-w-0 gap-1.5 text-xs font-semibold text-muted';

export function RoutinePlanner({ exercises, workouts, onClose, onEdit }: Props) {
  const [options, setOptions] = useState<PlanOptions>({ goal: 'strength', equipment: 'gym', focus: 'full', minutes: 30 });
  const [exclude, setExclude] = useState<string[]>([]);
  const catalog = useMemo(() => new Map(exercises.map(item => [item.name, item])), [exercises]);
  const { record, reason, shortfall } = useMemo(
    () => suggestRoutine(exercises, workouts, { ...options, exclude }), [exercises, workouts, options, exclude],
  );
  const first = record.exercises[0];
  function update(change: Partial<PlanOptions>) {
    setOptions({ ...options, ...change });
    setExclude([]);
  }

  return (
    <Dialog title="Suggest a routine" description="Preview a plan from your local library. Adjust any exercise or set before saving."
      closeLabel="Close planner" onClose={onClose}>
      <div className="grid gap-5 overflow-y-auto px-5 pb-5 tablet:grid-cols-[215px_1fr] tablet:px-6">
        <div className="grid grid-cols-2 content-start gap-3 tablet:grid-cols-1">
          <label className={selectLabel}>
            Goal
            <select className={controlStyles} value={options.goal} onChange={e => update({ goal: e.target.value as PlanOptions['goal'] })}>
              {goals.map(value => <option key={value} value={value}>{labels[value]}</option>)}
            </select>
          </label>
          <label className={selectLabel}>
            Focus
            <select className={controlStyles} value={options.focus} onChange={e => update({ focus: e.target.value as PlanOptions['focus'] })}>
              {focuses.map(value => <option key={value} value={value}>{labels[value]}</option>)}
            </select>
          </label>
          <label className={`${selectLabel} col-span-full`}>
            Equipment
            <select className={controlStyles} value={options.equipment} onChange={e => update({ equipment: e.target.value as PlanOptions['equipment'] })}>
              {equipment.map(value => <option key={value} value={value}>{labels[value]}</option>)}
            </select>
          </label>
          <fieldset className="col-span-full">
            <legend className="mb-1.5 text-xs font-semibold text-muted">Time budget (min)</legend>
            <div className="flex gap-1">
              {durations.map(minutes => (
                <Button key={minutes} variant={options.minutes === minutes ? 'primary' : 'small'}
                  className="h-10 flex-1" aria-pressed={options.minutes === minutes} onClick={() => update({ minutes })}>
                  {minutes}
                </Button>
              ))}
            </div>
          </fieldset>
          <details className="col-span-full text-xs leading-relaxed text-muted">
            <summary className="cursor-pointer font-semibold text-cobalt">Plan with an AI assistant</summary>
            <p className="mt-2">In your connected MCP client, use <code>plan_routine</code> or ask it to propose a routine. Return to Routines to review it.</p>
          </details>
        </div>
        <div className="min-w-0">
          <div aria-live="polite" className="rounded-t-xl border-l-4 border-accent bg-track px-4 py-3 text-white">
            <h3 className="font-display text-2xl font-bold leading-tight">{record.name}</h3>
            {first && <p className="mt-1 text-xs">{record.exercises.length} exercises · {first.setDetails?.length} sets each · {first.rest}s rest</p>}
          </div>
          <ol className="divide-y divide-line">
            {record.exercises.map(entry => (
              <li key={entry.name} className="flex items-center gap-3 py-2">
                <ExerciseVisual exercise={catalog.get(entry.name)!} />
                <div className="min-w-0 flex-1 text-[13px]">
                  <strong className="wrap-anywhere">{entry.name}</strong>
                  <p className="text-xs text-muted">{entry.setDetails?.[0].reps} reps · {catalog.get(entry.name)?.equipment}</p>
                </div>
                <Button variant="icon" aria-label={`Skip ${entry.name}`} title="Skip and rebuild"
                  onClick={() => setExclude([...exclude, entry.name])}><RefreshCw size={16} /></Button>
              </li>
            ))}
          </ol>
          <p className="border-t border-line pt-3 text-xs leading-relaxed text-muted">
            {shortfall ? 'Fewer matches available. Reset skipped exercises or change equipment.' : reason}
          </p>
        </div>
      </div>
      <DialogFooter>
        {exclude.length ? <Button variant="text" onClick={() => setExclude([])}>Reset skips</Button> : <span>Approx. {options.minutes} min</span>}
        <Button onClick={() => onEdit(record)} disabled={!first}>Review &amp; edit <ArrowRight size={15} /></Button>
      </DialogFooter>
    </Dialog>
  );
}
