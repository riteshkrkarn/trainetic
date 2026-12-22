import { ListChecks, Plus, Trash2 } from 'lucide-react';
import type { Routine } from '../../types';
import { Button, EmptyState, PageHeading, SectionHeading } from './ui';
import { RecordList, RecordRow } from './records';

type RoutinesProps = {
  routines: Routine[];
  onEdit: (routine?: Routine) => void;
  onStart: (routine: Routine) => void;
  onDelete: (id: string) => void;
};

export function Routines({ routines, onEdit, onStart, onDelete }: RoutinesProps) {
  return (
    <>
      <PageHeading
        title="Your routines"
        description="Make a plan, then make it yours."
        action={<Button onClick={() => onEdit()}><Plus size={17} /> New routine</Button>}
      />
      <SectionHeading title="Saved routines" description={`${routines.length} in your collection`} />
      {routines.length ? (
        <RecordList>
          {routines.map(routine => (
            <RecordRow key={routine.id} icon={ListChecks} title={routine.name} detail={`${routine.exercises.length} exercises`}>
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
