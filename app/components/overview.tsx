import { Activity, ArrowRight, ArrowUpRight, CalendarDays, ListChecks, Plus } from 'lucide-react';
import type { Workout } from '../../types';
import { Button, EmptyState, PageHeading, SectionHeading } from './ui';
import { dateLabel, RecordList, RecordRow } from './records';

type OverviewProps = {
  workouts: Workout[];
  routineCount: number;
  onWorkout: (workout?: Workout) => void;
  onHistory: () => void;
  onProgress: () => void;
  onCreateRoutine: () => void;
};

function TrainingBanner({ onStart }: { onStart: () => void }) {
  return (
    <section className="relative min-h-[310px] overflow-hidden rounded-[14px] bg-track text-white tablet:min-h-[342px]">
      <div aria-hidden="true" className="absolute inset-y-0 right-0 w-[65%] bg-[url('/training-session.png')] bg-cover bg-center opacity-80 tablet:w-[53%] tablet:opacity-100">
        <div className="h-full bg-linear-to-r from-track via-track/65 via-40% to-track/5 tablet:via-track/40 tablet:via-30%" />
      </div>
      <div className="relative w-[76%] p-6 tablet:w-[60%] tablet:px-8 tablet:py-9">
        <h2 className="font-display text-[40px] leading-[0.95] font-bold tracking-[-0.015em] tablet:text-[clamp(36px,3.8vw,54px)]">
          Plan it.<br />Log it.<br /><span className="text-peach">Make it yours.</span>
        </h2>
        <p className="mt-4 text-[13px] text-[#e0e6ff]">From lifting to long walks, keep it all together.</p>
        <Button variant="feature" className="mt-7" onClick={onStart}>
          <Plus size={18} /> Log a workout
        </Button>
      </div>
    </section>
  );
}

function Snapshot({ workouts, routineCount, onProgress }: Pick<OverviewProps, 'workouts' | 'routineCount' | 'onProgress'>) {
  const completed = workouts.filter(workout => workout.status === 'completed');
  const minutes = completed.reduce((total, workout) => total + (Number(workout.duration) || 0), 0);
  const stats = [
    { label: 'Workouts completed', value: String(completed.length).padStart(2, '0') },
    { label: 'Time in motion', value: minutes, unit: 'min' },
    { label: 'Routines ready', value: String(routineCount).padStart(2, '0') },
  ];

  return (
    <aside className="rounded-[14px] bg-[#e9eaf2] px-4 py-5 tablet:p-6">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-display text-[23px] leading-[1.1] font-bold">Your snapshot</h2>
        <span className="text-[10px] font-bold tracking-wider text-muted">ALL TIME</span>
      </div>
      <dl className="mt-4 grid grid-cols-3 gap-3 desktop:mt-0 desktop:block">
        {stats.map(({ label, value, unit }) => (
          <div key={label} className="flex flex-col justify-between gap-2 desktop:flex-row desktop:items-end desktop:border-b desktop:border-[#d4d8e2] desktop:pt-6 desktop:pb-4 desktop:last:border-0">
            <dt className="text-xs text-muted">{label}</dt>
            <dd className="font-display text-[27px] leading-none font-bold text-cobalt-dark tabular-nums wrap-anywhere tablet:text-[31px]">
              {value}{unit && <small className="ml-1 font-sans text-xs font-medium text-muted">{unit}</small>}
            </dd>
          </div>
        ))}
      </dl>
      <Button variant="text" className="mt-2" onClick={onProgress}>View progress <ArrowRight size={15} /></Button>
    </aside>
  );
}

function RecentActivity({ workouts, onWorkout, onHistory }: Pick<OverviewProps, 'workouts' | 'onWorkout' | 'onHistory'>) {
  return (
    <section>
      <SectionHeading
        title="Recent activity"
        description="Your work, all in one place."
        action={<Button variant="text" onClick={onHistory}>View history <ArrowRight size={16} /></Button>}
      />
      {workouts.length ? (
        <RecordList>
          {workouts.slice(0, 3).map(workout => (
            <RecordRow
              key={workout.id}
              icon={Activity}
              title={workout.name}
              detail={`${dateLabel(workout.date)} · ${workout.exercises.length} exercises`}
              onClick={() => onWorkout(workout)}
            >
              <ArrowUpRight size={18} />
            </RecordRow>
          ))}
        </RecordList>
      ) : (
        <EmptyState
          icon={Activity}
          title="Your first session starts here."
          description="Log a workout and it will show up here."
          action={{ label: 'Log workout', onClick: () => onWorkout() }}
        />
      )}
    </section>
  );
}

export function Overview({ workouts, routineCount, onWorkout, onHistory, onProgress, onCreateRoutine }: OverviewProps) {
  const date = new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' });

  return (
    <>
      <PageHeading
        title="Let’s get moving"
        description="Everything you need for the work you put in."
        action={
          <div className="hidden items-center gap-2 text-xs text-muted tablet:flex">
            <CalendarDays size={17} /> {date}
          </div>
        }
      />
      <div className="grid grid-cols-1 gap-[18px] desktop:grid-cols-[minmax(0,2.1fr)_minmax(230px,0.85fr)]">
        <TrainingBanner onStart={() => onWorkout()} />
        <Snapshot workouts={workouts} routineCount={routineCount} onProgress={onProgress} />
      </div>
      <div className="mt-8 grid grid-cols-1 gap-6 tablet:mt-10 desktop:grid-cols-[1.45fr_1fr] desktop:gap-9">
        <RecentActivity workouts={workouts} onWorkout={onWorkout} onHistory={onHistory} />
        <section>
          <SectionHeading title="Make a plan" description="Less thinking, more moving." />
          <div className="flex min-h-32 items-center gap-3.5 rounded-xl bg-apricot p-5">
            <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-[#f4d2b9] text-rust"><ListChecks size={21} /></span>
            <div>
              <strong className="text-[13px]">Build a routine</strong>
              <p className="my-1 text-xs text-[#805e4d]">Save your go-to sessions for later.</p>
            </div>
            <button
              aria-label="Create a routine"
              className="ml-auto grid size-10 shrink-0 cursor-pointer place-items-center rounded-full bg-white text-rust hover:bg-rust hover:text-white"
              onClick={onCreateRoutine}
            >
              <ArrowUpRight size={19} />
            </button>
          </div>
        </section>
      </div>
    </>
  );
}
