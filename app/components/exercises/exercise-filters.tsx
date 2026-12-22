import { ChevronDown, Search } from 'lucide-react';
import type { Exercise } from '../../../types';

const filters = [
  { key: 'muscle', label: 'Muscle group', placeholder: 'All muscles' },
  { key: 'equipment', label: 'Equipment', placeholder: 'All equipment' },
  { key: 'category', label: 'Activity type', placeholder: 'All types' },
] as const;

export const emptyFilters = { query: '', muscle: '', equipment: '', category: '' };
export type Filters = typeof emptyFilters;

export function filterExercises(exercises: Exercise[], values: Filters) {
  const query = values.query.trim().toLowerCase();
  return exercises.filter(exercise => {
    const text = [exercise.name, exercise.muscle, exercise.equipment].join(' ').toLowerCase();
    return text.includes(query) && filters.every(({ key }) => !values[key] || exercise[key] === values[key]);
  });
}

type FilterProps = {
  exercises: Exercise[];
  values: Filters;
  onChange: (values: Filters) => void;
  showActivity?: boolean;
};

export function ExerciseFilters({ exercises, values, onChange, showActivity }: FilterProps) {
  const fields = showActivity ? filters : filters.slice(0, 2);

  return (
    <div className={showActivity ? 'grid gap-3 px-5 pb-4 tablet:px-6' : 'mb-6 grid items-end gap-4 tablet:grid-cols-[1fr_minmax(295px,42%)]'}>
      <label className="relative min-w-0">
        <Search size={18} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted" />
        <input
          aria-label="Search exercises"
          placeholder="Search exercises"
          value={values.query}
          onChange={event => onChange({ ...values, query: event.target.value })}
          className="h-11 w-full rounded-lg border border-line bg-white pr-3 pl-10 text-ink placeholder:text-muted"
        />
      </label>
      <div className={`grid grid-cols-2 gap-2.5 ${showActivity ? 'min-[480px]:grid-cols-3' : ''}`}>
        {fields.map(({ key, label, placeholder }) => {
          const options = [...new Set(exercises.map(exercise => exercise[key]).filter(Boolean))].sort();
          return (
            <label
              key={key}
              className="relative grid min-w-0 gap-1 text-[11px] font-semibold text-muted max-[480px]:last:odd:col-span-full"
            >
              {label}
              <select
                className="h-11 w-full min-w-0 cursor-pointer appearance-none rounded-lg border border-line bg-white pr-7 pl-2.5 text-xs font-normal text-ink"
                value={values[key]}
                onChange={event => onChange({ ...values, [key]: event.target.value })}
              >
                <option value="">{placeholder}</option>
                {options.map(value => <option key={value}>{value}</option>)}
              </select>
              <ChevronDown size={15} className="pointer-events-none absolute right-2 bottom-3.5" />
            </label>
          );
        })}
      </div>
    </div>
  );
}

const tones = [
  'bg-cobalt-light text-cobalt',
  'bg-apricot text-rust',
  'bg-[#e3f2e8] text-[#2e7152]',
  'bg-[#f0eafa] text-[#7450a6]',
];

export function exerciseTone(index: number) {
  return tones[index % tones.length];
}

export function ResultsCaption({ count, children }: { count: number; children: React.ReactNode }) {
  return (
    <>
      <div className="mb-3 flex items-center justify-between text-[11px] font-semibold text-muted">
        <span role="status">{count} {count === 1 ? 'exercise' : 'exercises'}</span>
        {children}
      </div>
      {!count && <p className="px-3 py-10 text-center text-muted">No matching exercises. Try a different filter.</p>}
    </>
  );
}
