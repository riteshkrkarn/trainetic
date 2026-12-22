import { useState } from 'react';
import { Plus } from 'lucide-react';
import type { Exercise } from '../../../types';
import { Button, PageHeading } from '../ui';
import { CustomExercise } from './custom-exercise';
import { ExerciseFilters, filterExercises, type Filters } from './exercise-filters';
import { ExerciseResults } from './exercise-results';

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
      <ExerciseResults key={JSON.stringify(filters)} matches={matches} />
      {adding && <CustomExercise onSave={onSave} onClose={() => setAdding(false)} />}
    </>
  );
}
