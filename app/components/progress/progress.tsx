import { useMemo, useState } from 'react';
import { ArrowUpRight, ChartNoAxesCombined, Trophy } from 'lucide-react';
import type { Exercise, Workout } from '../../../types';
import { dayKey, formatValue, monthLabel, progressFor, recordMetrics, type ProgressData, type RecordMetric } from '../../lib/progress';
import { trainingInsights } from '../../lib/insights';
import { dateLabel } from '../records';
import { controlStyles, EmptyState, PageHeading } from '../ui';
import { TrainingCalendar } from './training-calendar';
import { MuscleBreakdown, Trends } from './trends';

type ProgressProps = {
  workouts: Workout[];
  exercises: Exercise[];
  onWorkout: (workout?: Workout) => void;
};

function PersonalRecords({ records, onWorkout }: Pick<ProgressData, 'records'> & Pick<ProgressProps, 'onWorkout'>) {
  return (
    <section aria-label="Personal records" className="min-w-0 rounded-xl border border-line bg-white p-4 max-desktop:order-last sm:p-6">
      <div className="flex items-center gap-2">
        <Trophy size={20} className="text-rust" />
        <h2 className="font-display text-2xl font-bold">Personal records</h2>
      </div>
      <p className="mt-1 text-xs text-muted">All-time bests. Select a result to open its workout.</p>
      {!records.length && <p className="mt-6 text-muted">Log reps, distance or exercise time to set a record.</p>}
      {records.map(({ name, best }) => (
        <div key={name} className="mt-5 border-t border-line pt-4">
          <h3 className="font-bold wrap-anywhere">{name}</h3>
          {(Object.keys(recordMetrics) as RecordMetric[]).map(key => {
            const item = best[key];
            if (!item) return null;
            return (
              <button
                key={key}
                onClick={() => onWorkout(item.workout)}
                className="flex min-h-11 w-full cursor-pointer flex-wrap items-center justify-between gap-x-3 rounded-md py-1 text-left text-[13px] hover:bg-cobalt-light"
              >
                <span>{recordMetrics[key].name}</span>
                <strong className="ml-auto text-cobalt-dark tabular-nums">{formatValue(item.value)} {recordMetrics[key].unit}</strong>
                <span className="flex items-center gap-2 text-xs text-muted">{dateLabel(item.workout.date)} <ArrowUpRight size={15} /></span>
              </button>
            );
          })}
        </div>
      ))}
    </section>
  );
}

export function Progress({ exercises, workouts, onWorkout }: ProgressProps) {
  const [month, setMonth] = useState(() =>
    workouts.filter(w => w.status === 'completed').map(w => w.date.slice(0, 7)).sort().at(-1) ?? dayKey(new Date()).slice(0, 7),
  );
  const [day, setDay] = useState('');
  const [selected, setSelected] = useState('');
  const data = useMemo(() => progressFor(workouts, exercises, month, selected), [workouts, exercises, month, selected]);

  return (
    <>
      <PageHeading
        title="Your progress"
        description="Explore your completed workouts, month by month."
      />
      {!data.firstMonth ? (
        <EmptyState
          icon={ChartNoAxesCombined}
          title="Your first workout sets the baseline."
          description="Finish a session to see your calendar, training trends and records."
          action={{ label: 'Log workout', onClick: () => onWorkout() }}
        />
      ) : (
        <div className="grid grid-cols-1 items-start gap-5 desktop:grid-cols-[minmax(0,1.65fr)_minmax(300px,1fr)]">
          <label className="col-span-full -mt-3 flex min-w-0 flex-wrap items-center gap-2 text-xs font-semibold text-muted">
            Filter progress by exercise
            <select className={`${controlStyles} sm:max-w-72 text-sm font-medium`} value={selected} onChange={event => setSelected(event.target.value)}>
              <option value="">All exercises</option>
              {data.exercises.map(([key, label]) => <option key={key} value={key}>{label}</option>)}
            </select>
          </label>
          <section aria-label="Training insights" className="col-span-full flex flex-wrap items-center gap-x-6 gap-y-2 rounded-r-lg border-l-4 border-accent bg-cobalt-light px-4 py-3">
            <div>
              <h2 className="font-display text-xl leading-tight font-bold text-cobalt-dark">Training insights</h2>
              <span className="text-xs text-muted">{monthLabel(month)}{month === dayKey(new Date()).slice(0, 7) && ' so far'}</span>
            </div>
            <p className="flex-1 basis-64 text-[13px] leading-relaxed" aria-live="polite">
              {trainingInsights(data).observations.join(' ')}
            </p>
          </section>
          <Trends data={data} filtered={!!selected} onMonth={setMonth} />
          <TrainingCalendar data={data} onMonth={setMonth} day={day} onDay={setDay} onWorkout={onWorkout} />
          <PersonalRecords records={data.records} onWorkout={onWorkout} />
          <MuscleBreakdown muscles={data.muscles} />
        </div>
      )}
    </>
  );
}
