import { useState } from 'react';
import { Activity, ArrowDownLeft, ArrowRight, ArrowUpRight, Dumbbell, Plus } from 'lucide-react';
import type { Draft, Exercise, ExerciseEntry, Workout } from '../../../types';
import { Button, ErrorMessage, Field, PageHeading, SectionHeading } from '../ui';
import { ExercisePicker } from '../exercises/exercise-picker';
import { ExerciseRow } from './exercise-row';

type EditorProps = {
  mode: 'routine' | 'workout';
  draft?: Draft;
  exercises: Exercise[];
  onSave: (draft: Draft) => Promise<void>;
  onCancel: () => void;
};

const panel = 'mb-4 rounded-xl border border-line bg-white p-4 tablet:p-6';

function ExerciseList({ routine, exercises, rows, onChange }: {
  routine: boolean;
  exercises: Exercise[];
  rows: ExerciseEntry[];
  onChange: (rows: ExerciseEntry[]) => void;
}) {
  const [picking, setPicking] = useState(false);

  function add(selected: Exercise[]) {
    const entries = selected.map(({ name }) => ({ name, sets: routine ? 3 : '', reps: '', rest: '' }));
    onChange([...rows, ...entries]);
    setPicking(false);
  }

  return (
    <section className={panel}>
      <SectionHeading
        title={<>Exercises <span className="ml-1 font-sans text-[13px] font-semibold text-muted">{rows.length}</span></>}
        description="Build a session that works for you."
        action={<Button variant="outline" onClick={() => setPicking(true)}><Plus size={17} /> Add exercise</Button>}
      />
      {rows.length ? rows.map((row, index) => (
        <ExerciseRow
          key={`${index}-${row.name}`}
          row={row}
          number={index + 1}
          routine={routine}
          muscle={exercises.find(exercise => exercise.name === row.name)?.muscle}
          onChange={updated => onChange(rows.map((item, i) => i === index ? updated : item))}
          onRemove={() => onChange(rows.filter((_, i) => i !== index))}
        />
      )) : (
        <div className="flex flex-wrap items-center gap-3 rounded-xl bg-[#f5f6fb] p-5">
          <Dumbbell size={25} className="text-cobalt" />
          <div className="flex-1 basis-48">
            <strong className="text-[13px]">Nothing here yet</strong>
            <p className="my-1 text-xs text-muted">Choose exercises to start building your session.</p>
          </div>
          <Button variant="text" className="ml-auto" onClick={() => setPicking(true)}>
            Browse exercises <ArrowRight size={16} />
          </Button>
        </div>
      )}
      {picking && <ExercisePicker exercises={exercises} onClose={() => setPicking(false)} onAdd={add} />}
    </section>
  );
}

function TrainingNote() {
  return (
    <aside className="hidden self-start rounded-xl bg-apricot p-6 desktop:block">
      <span className="grid size-9 place-items-center rounded-lg bg-[#f4d3bb] text-rust">
        <Activity size={18} />
      </span>
      <h3 className="mt-4 mb-2 font-display text-[25px] font-bold">Make it yours.</h3>
      <p className="text-xs text-[#805e4d]">Strength, cardio, mobility. There is no one way to move.</p>
      <div className="mt-7 flex justify-between border-t border-[#e8c9b6] pt-3.5 text-[10px] font-bold tracking-wider text-rust">
        TRAINING IS PERSONAL <ArrowUpRight size={16} />
      </div>
    </aside>
  );
}

export function SessionEditor({ mode, draft, exercises, onSave, onCancel }: EditorProps) {
  const routine = mode === 'routine';
  const [name, setName] = useState(draft?.name ?? '');
  const [date, setDate] = useState(() => draft?.date ?? new Date().toLocaleDateString('en-CA'));
  const [duration, setDuration] = useState(draft?.duration ?? '');
  const [rows, setRows] = useState(draft?.exercises ?? []);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function submit(status: Workout['status'] = 'completed') {
    if (!name.trim()) {
      setError('Add a name before saving.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await onSave({
        id: draft?.id,
        name,
        exercises: rows,
        ...(!routine && { date, duration, status }),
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
    <>
      <PageHeading
        title={title}
        description={routine ? 'Give your next session a head start.' : 'Record the work you put in today.'}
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
      {error && <ErrorMessage>{error}</ErrorMessage>}
      <div className="grid grid-cols-1 gap-6 desktop:grid-cols-[minmax(0,1fr)_250px]">
        <div>
          <section className={panel}>
            <SectionHeading title="The details" description={`Give this ${mode} a name.`} />
            <div className="grid gap-4 tablet:grid-cols-2">
              <Field
                wide
                label={routine ? 'Routine name' : 'Workout name'}
                value={name}
                onChange={event => setName(event.target.value)}
                placeholder={routine ? 'e.g. Push day' : 'e.g. Morning strength'}
                maxLength={120}
              />
              {!routine && (
                <>
                  <Field label="Date" type="date" value={date} onChange={event => setDate(event.target.value)} />
                  <Field label="Duration in minutes" type="number" min="0" value={duration} onChange={event => setDuration(event.target.value)} placeholder="0" />
                </>
              )}
            </div>
          </section>
          <ExerciseList routine={routine} exercises={exercises} rows={rows} onChange={setRows} />
          {!routine && (
            <Button variant="outline" disabled={saving} onClick={() => submit('in_progress')}>Save for later</Button>
          )}
        </div>
        <TrainingNote />
      </div>
    </>
  );
}
