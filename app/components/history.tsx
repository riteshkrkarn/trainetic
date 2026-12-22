import { useState } from 'react';
import { Activity, Clock3, Plus, Trash2 } from 'lucide-react';
import type { Workout } from '../../types';
import { Button, EmptyState, PageHeading, SectionHeading } from './ui';
import { dateLabel, RecordList, RecordRow } from './records';
import { WorkoutAnalysis } from './progress/workout-analysis';

type HistoryProps = {
  workouts: Workout[];
  onWorkout: (workout?: Workout) => void;
  onDelete: (id: string) => void;
};

export function History({ workouts, onWorkout, onDelete }: HistoryProps) {
  const [selected, setSelected] = useState<Workout>();
  return (
    <>
      <PageHeading
        title="Your history"
        description="Every session has a story."
        action={<Button onClick={() => onWorkout()}><Plus size={17} /> Log workout</Button>}
      />
      <SectionHeading title="All sessions" description="Completed and in progress" />
      {workouts.length ? (
        <RecordList>
          {workouts.map(workout => {
            const completed = workout.status === 'completed';
            const status = completed ? 'Completed' : 'In progress';
            return (
              <RecordRow
                key={workout.id}
                icon={Activity}
                title={workout.name}
                detail={`${dateLabel(workout.date)} · ${status} · ${workout.exercises.length} exercises`}
              >
                <div className="ml-auto flex items-center gap-2">
                  {completed && <Button variant="text" onClick={() => setSelected(workout)}>Analyze</Button>}
                  <Button variant="small" onClick={() => onWorkout(workout)}>{completed ? 'Edit' : 'Resume'}</Button>
                  <Button variant="icon" aria-label={`Delete ${workout.name}`} onClick={() => onDelete(workout.id)}>
                    <Trash2 size={17} />
                  </Button>
                </div>
              </RecordRow>
            );
          })}
        </RecordList>
      ) : (
        <EmptyState icon={Clock3} title="No sessions yet." description="Your training history will appear here." />
      )}
      {selected && <WorkoutAnalysis workouts={workouts} id={selected.id} onClose={() => setSelected(undefined)} />}
    </>
  );
}
