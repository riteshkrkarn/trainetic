import { useState } from 'react';
import { ListChecks, Plus, SlidersHorizontal, Trash2 } from 'lucide-react';
import type { AppData, Draft, Routine } from '../../types';
import { Button, EmptyState, PageHeading, SectionHeading } from './ui';
import { RecordList, RecordRow } from './records';
import { RoutinePlanner } from './planner/routine-planner';
import { Suggestions } from './planner/suggestions';

type RoutinesProps = AppData & {
  onEdit: (routine?: Draft) => void;
  onStart: (routine: Routine) => void;
  onDelete: (id: string) => void;
};

export function Routines({ routines, exercises, workouts, onEdit, onStart, onDelete }: RoutinesProps) {
  const [planning, setPlanning] = useState(false);
  return (
    <>
      <PageHeading
        title="Your routines"
        description="Start from scratch or plan around the time you have."
        action={<Button onClick={() => onEdit()}><Plus size={17} /> New routine</Button>}
      />
      <Suggestions onEdit={onEdit} routines={routines} />
      <SectionHeading
        title="Saved routines"
        description={`${routines.length} in your collection`}
        action={
          <Button variant="outline" onClick={() => setPlanning(true)}>
            <SlidersHorizontal size={16} /> Suggest routine
          </Button>
        }
      />
      {planning && (
        <RoutinePlanner exercises={exercises} workouts={workouts} onEdit={onEdit} onClose={() => setPlanning(false)} />
      )}
      {routines.length ? (
        <RecordList>
          {routines.map(routine => (
            <RecordRow key={routine.id} icon={ListChecks} title={routine.name}
              detail={`${routine.exercises.length} ${routine.exercises.length === 1 ? 'exercise' : 'exercises'}`}>
              <div className="ml-auto flex items-center gap-2">
                <Button variant="small" onClick={() => onStart(routine)}>Start</Button>
                <Button variant="small" onClick={() => onEdit(routine)}>Edit</Button>
                <Button variant="icon" aria-label={`Delete ${routine.name}`} onClick={() => onDelete(routine.id)}>
                  <Trash2 size={17} />
                </Button>
              </div>
            </RecordRow>
          ))}
        </RecordList>
      ) : (
        <EmptyState
          icon={ListChecks}
          title="No routines yet."
          description="Create one to have a plan ready when you are."
          action={{ label: 'Create routine', onClick: () => onEdit() }}
        />
      )}
    </>
  );
}
