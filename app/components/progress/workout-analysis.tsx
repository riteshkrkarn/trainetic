import type { Workout } from '../../../types';
import { analyzeWorkout } from '../../lib/insights';
import { formatValue } from '../../lib/progress';
import { Dialog, DialogFooter } from '../dialog';
import { dateLabel } from '../records';
import { Button } from '../ui';

type Props = { workouts: Workout[]; id: string; onClose: () => void };
type Stats = ReturnType<typeof analyzeWorkout>['exercises'][number]['current'];

function summary(stats: Pick<Stats, 'sets' | 'reps' | 'volume' | 'distance' | 'duration'>) {
  return [
    stats.sets && `${stats.sets} ${stats.sets === 1 ? 'set' : 'sets'}`,
    stats.reps && `${stats.reps} reps`,
    stats.volume && `${formatValue(stats.volume)} kg lifted`,
    stats.distance && `${formatValue(stats.distance)} km`,
    stats.duration && `${formatValue(stats.duration)} min`,
  ].filter(Boolean).join(' · ') || 'No working sets, time or distance logged';
}

function difference(current: Stats, previous: Stats) {
  for (const [key, unit] of [['volume', 'kg lifted'], ['distance', 'km'], ['reps', 'reps'], ['duration', 'min']] as const) {
    if (!current[key] || !previous[key]) continue;
    const delta = Number((current[key] - previous[key]).toFixed(2));
    if (delta === 0) return { volume: 'Same volume', distance: 'Same distance', reps: 'Same reps', duration: 'Same time' }[key];
    return `${delta > 0 ? '+' : ''}${formatValue(delta)} ${unit}`;
  }
}

export function WorkoutAnalysis({ workouts, id, onClose }: Props) {
  const { name, date, totals, exercises } = analyzeWorkout(workouts, id);
  return (
    <Dialog title="Workout analysis" description={dateLabel(date)} closeLabel="Close analysis" onClose={onClose}>
      <div className="overflow-y-auto px-5 pb-3 tablet:px-6">
        <div className="rounded-xl border-l-4 border-accent bg-track px-4 py-3 text-white">
          <h3 className="font-display text-2xl font-bold wrap-anywhere">{name}</h3>
          <p className="mt-1 text-[13px]">{summary(totals)}</p>
        </div>
        <p className="mt-4 text-xs text-muted">Each exercise is compared with the last time you logged reps, time or distance.</p>
        {totals.missingReps > 0 && <p className="mt-2 text-xs text-rust">Sets without a performed rep count contribute no volume.</p>}
        <ul className="divide-y divide-line">
          {exercises.map(({ name, current, previous }) => (
            <li key={name} className="flex flex-wrap items-center justify-between gap-2 py-4 text-[13px]">
              <div className="min-w-0">
                <strong className="wrap-anywhere">{name}</strong>
                <p className="mt-1">{summary(current)}</p>
                <p className="mt-1 text-xs text-muted">
                  {previous ? `${dateLabel(previous.date)} · ${summary(previous)}` : 'No earlier results to compare.'}
                </p>
              </div>
              {previous && <strong className="text-cobalt-dark tabular-nums">{difference(current, previous)}</strong>}
            </li>
          ))}
        </ul>
      </div>
      <DialogFooter>
        <span>Warm-ups and unchecked sets are excluded.</span>
        <Button onClick={onClose}>Done</Button>
      </DialogFooter>
    </Dialog>
  );
}
