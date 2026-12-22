import { Timer, Trash2 } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import type { Exercise, TrainingSet } from '../../../types';
import { dateLabel } from '../records';
import { Button, Field } from '../ui';
import { type EditorEntry, type EditorSet } from './entries';
import { SetTable } from './set-table';

type RowProps = {
  row: EditorEntry;
  number: number;
  exercise?: Exercise;
  routine: boolean;
  previous?: { date: string; sets: TrainingSet[] };
  controls: ReactNode;
  onChange: (row: EditorEntry) => void;
  onRemove: () => void;
  onComplete: (set: EditorSet, index: number) => void;
  onUndo: (key: string) => void;
};

export function ExerciseRow({ row, number, exercise, routine, previous, controls, onChange, onRemove, onComplete, onUndo }: RowProps) {
  const [showMetrics, setShowMetrics] = useState(() =>
    !!row.duration || !!row.distance || exercise?.category === 'Cardio' || exercise?.category === 'Mobility',
  );
  return (
    <article aria-label={row.name} className="py-4">
      <div className="mb-4 flex items-center gap-2">
        <span className="rounded-lg bg-cobalt-light px-2.5 py-2 font-display text-xl font-bold text-cobalt">
          {String(number).padStart(2, '0')}
        </span>
        <div className="min-w-0 flex-1 wrap-anywhere">
          <h3 className="text-base font-bold">{row.name}</h3>
          <p className="text-xs text-muted">
            {exercise?.muscle || 'Exercise'}
            {previous && <> · Last logged {dateLabel(previous.date)}</>}
          </p>
        </div>
        <div className="flex items-center">
          {controls}
          <Button variant="icon" aria-label={`Remove ${row.name}`} onClick={onRemove}><Trash2 size={17} /></Button>
        </div>
      </div>

      <SetTable
        sets={row.setDetails}
        routine={routine}
        previous={previous?.sets}
        onChange={setDetails => onChange({ ...row, setDetails })}
        onComplete={onComplete}
        onUndo={onUndo}
      />
      <div className="mt-1 grid items-end gap-3 sm:grid-cols-[140px_1fr]">
        <label className="flex h-11 items-center gap-2 rounded-lg bg-cobalt-light px-3 text-xs font-semibold text-cobalt-dark">
          <Timer size={16} />
          Rest
          <input
            type="number" min="0" step="1" inputMode="numeric" aria-label="Rest seconds"
            className="ml-auto h-8 w-12 rounded-md bg-white text-center text-ink"
            value={row.rest ?? ''}
            placeholder="0"
            onChange={event => onChange({ ...row, rest: event.target.value })}
          />
          s
        </label>
        <Field compact label="Note" placeholder="Add a note for this exercise" value={row.note ?? ''} onChange={event => onChange({ ...row, note: event.target.value })} />
      </div>
      <Button variant="text" aria-expanded={showMetrics} onClick={() => setShowMetrics(!showMetrics)}>
        {showMetrics ? 'Hide time and distance' : 'Time and distance'}
      </Button>
      {showMetrics && (
        <div className="grid grid-cols-2 gap-3">
          <Field compact label="Minutes" type="number" min="0" step="any" value={row.duration ?? ''} placeholder="0" onChange={event => onChange({ ...row, duration: event.target.value })} />
          <Field compact label="Distance km" type="number" min="0" step="any" value={row.distance ?? ''} placeholder="0" onChange={event => onChange({ ...row, distance: event.target.value })} />
        </div>
      )}
    </article>
  );
}
