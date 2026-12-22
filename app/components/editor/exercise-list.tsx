import { memo, useState } from 'react';
import { ArrowDown, ArrowRight, ArrowUp, Dumbbell, Link2, Plus, Unlink } from 'lucide-react';
import type { Exercise } from '../../../types';
import { exerciseGroups, removeExercise, type previousPerformance } from '../../../training';
import { Button, SectionHeading } from '../ui';
import { ExercisePicker } from '../exercises/exercise-picker';
import { newEntry, type EditorEntry } from './entries';
import { ExerciseRow } from './exercise-row';

type ListProps = {
  routine: boolean;
  exercises: Exercise[];
  rows: EditorEntry[];
  previous: ReturnType<typeof previousPerformance>;
  onChange: (rows: EditorEntry[]) => void;
  onRest: (seconds: number, setId: string) => void;
  cancelRest: (setId?: string) => void;
};

export const ExerciseList = memo(function ExerciseList({ routine, exercises, rows, previous, onChange, onRest, cancelRest }: ListProps) {
  const [picking, setPicking] = useState(false);
  const groups = exerciseGroups(rows);

  function add(selected: Exercise[]) {
    onChange([...rows, ...selected.map(exercise => newEntry(exercise, routine))]);
    setPicking(false);
  }

  function update(row: EditorEntry) {
    onChange(rows.map(item => item.key === row.key ? row : item));
  }

  function move(groupIndex: number, direction: number) {
    const ordered = [...groups];
    const [group] = ordered.splice(groupIndex, 1);
    ordered.splice(groupIndex + direction, 0, group);
    onChange(ordered.flat());
  }

  function moveControls(index: number, name: string) {
    if (groups.length < 2) return null;
    return (
      <>
        <Button variant="icon" aria-label={`Move ${name} up`} disabled={index === 0} onClick={() => move(index, -1)}>
          <ArrowUp size={16} />
        </Button>
        <Button variant="icon" aria-label={`Move ${name} down`} disabled={index === groups.length - 1} onClick={() => move(index, 1)}>
          <ArrowDown size={16} />
        </Button>
      </>
    );
  }

  return (
    <section className="mb-4 rounded-xl border border-line bg-white p-4 tablet:p-6">
      <SectionHeading
        title={<>Exercises <span className="ml-1 font-sans text-[13px] font-semibold text-muted">{rows.length}</span></>}
        description={routine ? 'Set targets for each round.' : 'Check off each set as you go.'}
        action={<Button variant="outline" onClick={() => setPicking(true)}><Plus size={17} /> Add exercise</Button>}
      />
      {groups.map((group, groupIndex) => {
        const linked = group.length > 1;
        return (
          <div key={group[0].key} className="border-t border-line">
            {linked && (
              <div className="mt-3 flex items-center gap-2 rounded-lg bg-apricot px-3 py-1 text-rust">
                <Link2 size={16} />
                <strong className="mr-auto text-sm">Superset · {group.length} exercises</strong>
                {moveControls(groupIndex, 'superset')}
              </div>
            )}
            {group.map(row => {
              const index = rows.indexOf(row);
              const next = rows[index + 1];
              return (
                <div key={row.key}>
                  <ExerciseRow
                    row={row}
                    number={index + 1}
                    routine={routine}
                    exercise={exercises.find(exercise => exercise.name === row.name)}
                    previous={routine ? undefined : previous.get(row.name.toLowerCase())}
                    controls={!linked && moveControls(groupIndex, row.name)}
                    onChange={update}
                    onRemove={() => {
                      row.setDetails.forEach(set => cancelRest(set.key));
                      onChange(removeExercise(rows, index));
                    }}
                    onComplete={(set, setIndex) => {
                      const roundDone = group.every(other => {
                        const partner = other.setDetails[setIndex];
                        return other === row || !partner || partner.completed;
                      });
                      onRest(roundDone ? Number(row.rest) : 0, set.key);
                    }}
                    onUndo={key => {
                      const setIndex = row.setDetails.findIndex(set => set.key === key);
                      for (const member of group) {
                        const partner = member.setDetails[setIndex];
                        if (partner) cancelRest(partner.key);
                      }
                    }}
                  />
                  {next && (
                    <button
                      type="button"
                      className="mb-3 inline-flex min-h-10 max-w-full cursor-pointer items-center gap-2 rounded-lg px-2 text-left text-xs font-semibold wrap-anywhere text-cobalt hover:bg-cobalt-light"
                      aria-pressed={!!row.supersetWithNext}
                      onClick={() => update({ ...row, supersetWithNext: !row.supersetWithNext })}
                    >
                      {row.supersetWithNext ? <Unlink size={16} /> : <Link2 size={16} />}
                      {row.supersetWithNext ? 'Unlink from' : 'Superset with'} {next.name}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        );
      })}
      {rows.length === 0 && (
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
});
