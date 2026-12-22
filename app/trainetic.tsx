'use client';

import { useState } from 'react';
import type { Draft } from '../types';
import { startRoutine } from '../training';
import { AppShell, type View } from './components/app-shell';
import { SessionEditor } from './components/editor/session-editor';
import { emptyFilters } from './components/exercises/exercise-filters';
import { ExerciseLibrary } from './components/exercises/exercise-library';
import { History } from './components/history';
import { Overview } from './components/overview';
import { Progress } from './components/progress/progress';
import { Routines } from './components/routines';
import { ErrorMessage } from './components/ui';
import { useTrainingData } from './lib/training-data';

export default function Trainetic() {
  const { data, loading, error, clearError, saveSession, addExercise, remove, sync } = useTrainingData();
  const [{ view, draft }, setScreen] = useState<{ view: View; draft?: Draft }>({ view: 'overview' });
  const [libraryFilters, setLibraryFilters] = useState(emptyFilters);

  function open(view: View, draft?: Draft) {
    setScreen({ view, draft });
    clearError();
    window.scrollTo(0, 0);
  }

  function screen() {
    switch (view) {
      case 'overview':
        return (
          <Overview
            workouts={data.workouts}
            routineCount={data.routines.length}
            onWorkout={workout => open('workout', workout)}
            onHistory={() => open('history')}
            onProgress={() => open('progress')}
            onCreateRoutine={() => open('routine-editor')}
          />
        );
      case 'routines':
        return (
          <Routines
            exercises={data.exercises}
            workouts={data.workouts}
            routines={data.routines}
            onEdit={routine => open('routine-editor', routine)}
            onStart={({ name, exercises }) => open('workout', { name, exercises: startRoutine(exercises) })}
            onDelete={id => remove('routines', id)}
          />
        );
      case 'history':
        return (
          <History
            workouts={data.workouts}
            onWorkout={workout => open('workout', workout)}
            onDelete={id => remove('workouts', id)}
          />
        );
      case 'progress':
        return <Progress workouts={data.workouts} exercises={data.exercises} onWorkout={workout => open('workout', workout)} />;
      case 'exercises':
        return (
          <ExerciseLibrary
            exercises={data.exercises}
            filters={libraryFilters}
            onFilter={setLibraryFilters}
            onSave={addExercise}
          />
        );
      case 'routine-editor':
      case 'workout': {
        const routine = view === 'routine-editor';
        return (
          <SessionEditor
            key={`${view}-${draft?.id ?? 'new'}`}
            mode={routine ? 'routine' : 'workout'}
            draft={draft}
            exercises={data.exercises}
            workouts={data.workouts}
            onCancel={() => open(routine ? 'routines' : 'overview')}
            onSave={async session => {
              await saveSession(routine ? 'routines' : 'workouts', session);
              open(routine ? 'routines' : 'history');
            }}
          />
        );
      }
    }
  }

  return (
    <AppShell view={view} onNavigate={open} onRefresh={sync}>
      {error && <ErrorMessage>{error}</ErrorMessage>}
      {loading ? <p role="status" className="p-12 text-muted">Loading your training...</p> : screen()}
    </AppShell>
  );
}
