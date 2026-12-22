import { useState } from 'react';
import { Dumbbell, Plus, SlidersHorizontal } from 'lucide-react';
import type { Exercise } from '../../../types';
import { RecordList, RecordRow } from '../records';
import { Button, PageHeading } from '../ui';
import { CustomExercise } from './custom-exercise';
import { ExerciseFilters, exerciseTone, filterExercises, ResultsCaption, type Filters } from './exercise-filters';

type LibraryProps = {
  exercises: Exercise[];
  filters: Filters;
  onFilter: (filters: Filters) => void;
  onSave: (exercise: Omit<Exercise, 'id'>) => Promise<void>;
};

export function ExerciseLibrary({ exercises, filters, onFilter, onSave }: LibraryProps) {
  const [adding, setAdding] = useState(false);
  const matches = filterExercises(exercises, filters);

  return (
    <>
      <PageHeading
        title="Exercise library"
        description="Find a movement that fits your session."
        action={<Button onClick={() => setAdding(true)}><Plus size={17} /> Custom exercise</Button>}
      />
      <ExerciseFilters exercises={exercises} values={filters} onChange={onFilter} />
      <ResultsCaption count={matches.length}><SlidersHorizontal size={17} /></ResultsCaption>
      <RecordList>
        {matches.map((exercise, index) => (
          <RecordRow
            key={exercise.id}
            icon={Dumbbell}
            iconStyle={exerciseTone(index)}
            title={exercise.name}
            detail={`${exercise.muscle || 'Other'} · ${exercise.equipment || 'None'}`}
          >
            <span className="max-w-full text-[11px] wrap-anywhere text-muted">{exercise.category}</span>
          </RecordRow>
        ))}
      </RecordList>
      {adding && <CustomExercise onSave={onSave} onClose={() => setAdding(false)} />}
    </>
  );
}
