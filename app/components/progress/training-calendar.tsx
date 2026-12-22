import { ArrowUpRight, ChevronLeft, ChevronRight } from 'lucide-react';
import type { Workout } from '../../../types';
import { dayKey, monthLabel, shiftMonth, type ProgressData } from '../../lib/progress';
import { Button } from '../ui';

type CalendarProps = {
  data: ProgressData;
  onMonth: (month: string) => void;
  day: string;
  onDay: (day: string) => void;
  onWorkout: (workout: Workout) => void;
};

export function TrainingCalendar({ data, onMonth, day, onDay, onWorkout }: CalendarProps) {
  const month = data.current.month;
  const [year, number] = month.split('-').map(Number);
  const offset = (new Date(year, number - 1, 1).getDay() + 6) % 7;
  const length = new Date(year, number, 0).getDate();
  const today = dayKey(new Date());
  const end = [today.slice(0, 7), data.lastMonth ?? ''].sort().at(-1)!;
  const active = data.byDay.has(day) ? day : [...data.byDay.keys()].at(-1);

  return (
    <section aria-label="Training calendar" className="rounded-xl border border-line bg-white p-4 sm:p-5">
      <div className="mb-3 flex items-center justify-between">
        <Button variant="icon" aria-label="Previous month" onClick={() => onMonth(shiftMonth(month, -1))} disabled={!data.firstMonth || data.firstMonth >= month}>
          <ChevronLeft size={18} />
        </Button>
        <h2 className="font-display text-2xl font-bold">{monthLabel(month)}</h2>
        <Button variant="icon" aria-label="Next month" onClick={() => onMonth(shiftMonth(month, 1))} disabled={month >= end}>
          <ChevronRight size={18} />
        </Button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-xs tabular-nums">
        {['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map(label => (
          <span key={label} className="pb-2 font-semibold text-muted">{label}</span>
        ))}
        {Array.from({ length }, (_, index) => {
          const date = month + '-' + String(index + 1).padStart(2, '0');
          const sessions = data.byDay.get(date);
          return (
            <button
              key={date}
              style={index === 0 ? { gridColumnStart: offset + 1 } : undefined}
              disabled={!sessions}
              aria-label={`${date}, ${sessions?.length ?? 0} ${sessions?.length === 1 ? 'workout' : 'workouts'}`}
              aria-pressed={active === date}
              onClick={() => onDay(date)}
              className={`h-9 cursor-pointer rounded-lg bg-cobalt-light font-bold text-cobalt-dark enabled:hover:bg-cobalt-dark enabled:hover:text-white disabled:cursor-default disabled:bg-transparent disabled:font-normal disabled:text-muted aria-pressed:bg-cobalt aria-pressed:text-white ${date === today ? 'underline decoration-accent decoration-2 underline-offset-4' : ''}`}
            >
              {index + 1}
            </button>
          );
        })}
      </div>
      <div className="mt-4 border-t border-line pt-3">
        {active ? data.byDay.get(active)?.map(workout => (
          <button
            key={workout.id}
            onClick={() => onWorkout(workout)}
            className="flex min-h-10 w-full cursor-pointer items-center justify-between gap-2 text-left text-sm font-semibold wrap-anywhere text-cobalt-dark hover:underline"
          >
            {workout.name} <ArrowUpRight size={17} className="shrink-0" />
          </button>
        )) : <p className="text-sm text-muted">No matching workouts this month.</p>}
      </div>
    </section>
  );
}
