import { Trash2 } from 'lucide-react';
import type { ExerciseEntry } from '../../../types';
import { Button, Field } from '../ui';

type RowProps = {
  row: ExerciseEntry;
  number: number;
  muscle?: string;
  routine: boolean;
  onChange: (row: ExerciseEntry) => void;
  onRemove: () => void;
};

export function ExerciseRow({ row, number, muscle, routine, onChange, onRemove }: RowProps) {
  function bind(key: keyof ExerciseEntry) {
    return {
      value: row[key] ?? '',
      onChange: (event: React.ChangeEvent<HTMLInputElement>) => onChange({ ...row, [key]: event.target.value }),
    };
  }

  return (
    <article className="border-t border-line py-4">
      <div className="flex items-center gap-3">
        <span className="rounded-lg bg-cobalt-light px-2.5 py-2 font-display text-xl font-bold text-cobalt">
          {String(number).padStart(2, '0')}
        </span>
        <div className="min-w-0 wrap-anywhere">
          <h3 className="font-bold">{row.name}</h3>
          <span className="text-[11px] text-muted">{muscle || 'Exercise'}</span>
        </div>
        <Button variant="icon" className="ml-auto" aria-label={`Remove ${row.name}`} onClick={onRemove}>
          <Trash2 size={17} />
        </Button>
      </div>
      <div className="mt-3.5 grid grid-cols-[repeat(auto-fit,minmax(95px,1fr))] gap-2.5">
        <Field compact label="Sets" type="number" min="0" placeholder="3" {...bind('sets')} />
        <Field compact label={routine ? 'Rep target' : 'Reps per set'} placeholder={routine ? '8 to 12' : '10, 10, 8'} {...bind('reps')} />
        <Field
          compact
          label={routine ? 'Rest seconds' : 'Weight kg'}
          type="number"
          min="0"
          step="any"
          placeholder="0"
          {...bind(routine ? 'rest' : 'weight')}
        />
        {!routine && (
          <>
            <Field compact label="Minutes" type="number" min="0" step="any" placeholder="0" {...bind('duration')} />
            <Field compact label="Distance km" type="number" min="0" step="any" placeholder="0" {...bind('distance')} />
          </>
        )}
        <Field wide compact label="Note" placeholder="Add a note for this exercise" {...bind('note')} />
      </div>
    </article>
  );
}
