import { useState } from 'react';
import { formatValue, metrics, monthLabel, type Metric, type ProgressData } from '../../lib/progress';
import { MuscleMap } from '../exercises/muscle-map';

export function Trends({ data, onMonth, filtered }: { data: ProgressData; onMonth: (month: string) => void; filtered: boolean }) {
  const [choice, setChoice] = useState<Metric>();
  const metric = choice ?? (data.current.volume ? 'volume' : data.current.distance ? 'distance' : 'workouts');
  const max = Math.max(1, ...data.months.map(bucket => bucket[metric]));
  const active = metrics[metric];
  return (
    <section aria-label="Training trends" className="min-w-0 rounded-xl border border-line bg-white p-4 sm:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
        <h2 className="font-display text-2xl font-bold">Training trends</h2>
        <span className="text-xs text-muted">6 months through {monthLabel(data.current.month)}</span>
      </div>
      <div className="mt-4 grid grid-cols-3 gap-1 min-[550px]:grid-cols-5">
        {(Object.keys(metrics) as Metric[]).map(key => (
          <button
            key={key}
            onClick={() => setChoice(key)}
            aria-pressed={metric === key}
            className="min-w-0 cursor-pointer rounded-lg p-2 text-left hover:bg-cobalt-light aria-pressed:bg-track aria-pressed:text-white"
          >
            <span className="block text-[11px] font-medium">{metrics[key].name}{['distance', 'duration', 'volume'].includes(key) && ' (' + metrics[key].unit + ')'}</span>
            <strong className="font-display text-[22px] tabular-nums wrap-anywhere">{formatValue(data.current[key])}</strong>
          </button>
        ))}
      </div>
      <div className="mt-6 grid h-48 grid-cols-6 gap-1 border-b border-line">
        {data.months.map(bucket => (
          <button
            key={bucket.month}
            className="group flex min-w-0 cursor-pointer flex-col items-center gap-1.5 rounded-t-md pb-2 text-[11px] text-muted hover:bg-cobalt-light/50"
            disabled={!!data.firstMonth && bucket.month < data.firstMonth}
            onClick={() => { setChoice(metric); onMonth(bucket.month); }}
            aria-label={`${monthLabel(bucket.month)}, ${formatValue(bucket[metric])} ${active.unit}`}
          >
            <span className="flex min-h-0 w-full flex-1 flex-col justify-end">
              <span className="mb-1 text-center font-semibold tabular-nums wrap-anywhere">{formatValue(bucket[metric])}</span>
              <span
                className={`mx-auto block w-3/5 max-w-12 rounded-t-md group-hover:bg-cobalt-dark ${bucket.month === data.current.month ? 'bg-accent' : 'bg-cobalt'}`}
                style={{ height: `${bucket[metric] / max * 75}%`, minHeight: bucket[metric] ? 3 : 0 }}
              />
            </span>
            {monthLabel(bucket.month, true)}
          </button>
        ))}
      </div>
      <p className="mt-3 text-xs text-muted">
        {metric === 'volume' ? 'Volume is weight in kg × reps. Only checked working sets with numeric reps count.'
          : metric === 'sets' ? 'Checked sets only. Warm-ups are excluded.'
          : metric === 'duration' && filtered ? 'Minutes recorded on the selected exercise.'
          : `${active.name} per month in ${active.unit}.`}
      </p>
    </section>
  );
}

export function MuscleBreakdown({ muscles }: Pick<ProgressData, 'muscles'>) {
  const [selected, setSelected] = useState('');
  const active = muscles.find(([name]) => name === selected)?.[0] ?? muscles[0]?.[0];
  return (
    <section className="min-w-0 rounded-xl bg-[#e9eaf2] p-5">
      <h2 className="font-display text-2xl font-bold">Muscle groups</h2>
      <p className="mt-1 text-xs text-muted">Working sets per primary muscle this month.</p>
      {!active ? <p className="mt-6 text-muted">Check off sets to see where you trained.</p> : (
        <>
          <MuscleMap primary={[active]} className="mx-auto my-5 w-36" />
          <div className="grid gap-1">
            {muscles.map(([name, value]) => (
              <button
                key={name}
                className="grid min-h-9 cursor-pointer grid-cols-[minmax(70px,1fr)_1.15fr_2rem] items-center gap-2 rounded-lg px-2 text-left text-xs hover:bg-white/60 aria-pressed:bg-white aria-pressed:font-semibold"
                aria-pressed={active === name}
                onClick={() => setSelected(name)}
              >
                <span className="wrap-anywhere">{name}</span>
                <span className="h-2 rounded-full bg-cobalt" style={{ width: `${value / muscles[0][1] * 100}%` }} />
                <span className="text-right tabular-nums">{value}</span>
              </button>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
