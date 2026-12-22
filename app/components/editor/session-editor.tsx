import { useMemo, useState } from 'react';
import { ArrowDownLeft, ArrowRight } from 'lucide-react';
import { previousPerformance } from '../../../training';
import type { Draft, Exercise, Workout } from '../../../types';
import { Button, ErrorMessage, Field, PageHeading } from '../ui';
import { editEntry, serializeEntry } from './entries';
import { ExerciseList } from './exercise-list';
import { useWorkoutTimer, WorkoutClock } from './workout-clock';

type EditorProps = {
  mode: 'routine' | 'workout';
  draft?: Draft;
  exercises: Exercise[];
  workouts: Workout[];
  onSave: (draft: Draft) => Promise<void>;
  onCancel: () => void;
};

export function SessionEditor({ mode, draft, exercises, workouts, onSave, onCancel }: EditorProps) {
  const routine = mode === 'routine';
  const [name, setName] = useState(draft?.name ?? '');
  const [date, setDate] = useState(() => draft?.date ?? new Date().toLocaleDateString('en-CA'));
  const [duration, setDuration] = useState(draft?.duration ?? '');
  const [rows, setRows] = useState(() =>
    (draft?.exercises ?? []).map(entry => editEntry(entry, draft?.status === 'completed')),
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const timer = useWorkoutTimer(!routine, draft);
  const previous = useMemo(() => previousPerformance(routine ? [] : workouts, date, draft?.id), [routine, workouts, date, draft?.id]);
  const progress = useMemo(() => {
    const sets = rows.flatMap(row => row.setDetails);
    return { total: sets.length, completed: sets.filter(set => set.completed).length };
  }, [rows]);

  async function submit(status: Workout['status'] = 'completed') {
    if (!name.trim()) {
      setError('Add a name before saving.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const { elapsedSeconds, restRemainingSeconds } = timer.snapshot();
      const autoMinutes = status === 'completed' ? Math.ceil(elapsedSeconds / 60) : '';
      await onSave({
        id: draft?.id,
        version: draft?.version,
        proposalId: draft?.proposalId,
        name,
        exercises: rows.map(serializeEntry),
        ...(!routine && {
          date,
          status,
          elapsedSeconds,
          restRemainingSeconds: status === 'completed' ? 0 : restRemainingSeconds,
          duration: duration === '' ? autoMinutes : duration,
        }),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save');
      setSaving(false);
    }
  }

  const title = routine
    ? (draft?.id ? 'Edit routine' : 'Build a routine')
    : (draft?.id ? 'Your workout' : 'Log a workout');

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeading
        title={title}
        description={routine ? 'Plan your sets, weights and rest times.' : 'Your timer pauses when you save for later.'}
        back={
          <button className="mb-3.5 flex cursor-pointer items-center gap-1 text-xs font-semibold text-muted hover:text-cobalt" onClick={onCancel}>
            <ArrowDownLeft size={15} /> Back
          </button>
        }
        action={
          <Button disabled={saving} onClick={() => submit()}>
            {saving ? 'Saving...' : routine ? 'Save routine' : 'Finish workout'} <ArrowRight size={17} />
          </Button>
        }
      />
      {!routine && <WorkoutClock timer={timer} {...progress} />}
      {error && <ErrorMessage>{error}</ErrorMessage>}
      <section className="mb-4 rounded-xl border border-line bg-white p-4 tablet:p-6">
        <div className={routine ? 'grid' : 'grid gap-4 min-[370px]:grid-cols-2 desktop:grid-cols-[1.6fr_1fr_1fr] max-desktop:[&>label:first-child]:col-span-full'}>
          <Field
            label={routine ? 'Routine name' : 'Workout name'}
            value={name}
            onChange={event => setName(event.target.value)}
            placeholder={routine ? 'e.g. Push day' : 'e.g. Morning strength'}
            maxLength={120}
          />
          {!routine && (
            <>
              <Field label="Date" type="date" value={date} onChange={event => setDate(event.target.value)} />
              <Field label="Duration in minutes" type="number" min="0" value={duration} onChange={event => setDuration(event.target.value)} placeholder="Use timer" />
            </>
          )}
        </div>
      </section>
      <ExerciseList
        routine={routine}
        exercises={exercises}
        rows={rows}
        previous={previous}
        onChange={setRows}
        onRest={timer.startRest}
        cancelRest={timer.cancelRest}
      />
      {!routine && (
        <Button variant="outline" disabled={saving} onClick={() => submit('in_progress')}>Save for later</Button>
      )}
    </div>
  );
}
