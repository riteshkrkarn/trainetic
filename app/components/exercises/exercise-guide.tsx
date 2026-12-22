import { useEffect, useState } from 'react';
import type { Exercise } from '../../../types';
import { Dialog } from '../dialog';
import { Button, ErrorMessage } from '../ui';
import { ExerciseVisual, MuscleMap } from './muscle-map';
import { useAccount } from '../../lib/account';

export function ExerciseGuide({ exercise, onClose }: { exercise: Exercise; onClose: () => void }) {
  const [steps, setSteps] = useState<string[]>([]);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const primary = exercise.primary ?? [exercise.muscle || 'Other'];
  const account = useAccount();

  useEffect(() => {
    if (!exercise.catalogId) return;
    const controller = new AbortController();
    setError(false);
    fetch(`/api/exercises/${encodeURIComponent(exercise.id)}`, {
      signal: controller.signal,
      headers: account ? { 'X-Trainetic-Account': account.id } : {},
    })
      .then(response => {
        if (!response.ok) throw new Error('Guide unavailable');
        return response.json();
      })
      .then(data => setSteps(data.instructions))
      .catch(() => { if (!controller.signal.aborted) setError(true); });
    return () => controller.abort();
  }, [exercise, attempt, account]);

  return (
    <Dialog
      title={exercise.name}
      description={[exercise.discipline || exercise.category, exercise.equipment, exercise.level].filter(Boolean).join(' · ')}
      closeLabel="Close guide"
      onClose={onClose}
    >
      <div className="overflow-y-auto px-5 pb-6 tablet:px-6">
        <div className="flex flex-wrap items-center justify-evenly gap-4 border-y border-line py-5">
          {exercise.illustration != null && <ExerciseVisual exercise={exercise} large />}
          <MuscleMap primary={primary} secondary={exercise.secondary} className="w-36 max-sm:w-28" />
          <dl className="flex min-w-0 flex-1 basis-40 flex-col gap-3 text-sm wrap-anywhere">
            <div>
              <dt className="flex items-center gap-2 text-xs font-semibold text-muted"><span className="size-3 rounded-sm bg-cobalt" /> Primary</dt>
              <dd className="mt-1 font-semibold">{primary.join(', ')}</dd>
            </div>
            {!!exercise.secondary?.length && (
              <div>
                <dt className="flex items-center gap-2 text-xs font-semibold text-muted"><span className="size-3 rounded-sm bg-accent" /> Secondary</dt>
                <dd className="mt-1">{exercise.secondary.join(', ')}</dd>
              </div>
            )}
          </dl>
        </div>
        <h3 className="mt-5 mb-3 font-display text-2xl font-bold">How to perform it</h3>
        {!exercise.catalogId ? <p className="text-muted">This custom exercise has no built-in guide.</p>
          : error ? (
            <ErrorMessage>Could not load the guide. <Button variant="text" onClick={() => setAttempt(attempt + 1)}>Try again</Button></ErrorMessage>
          ) : !steps.length ? <p role="status">Loading instructions...</p> : (
            <ol className="grid max-w-[72ch] list-decimal gap-3 pl-5 leading-relaxed marker:font-bold marker:text-cobalt">
              {steps.map((step, index) => <li key={index} className="pl-1">{step}</li>)}
            </ol>
          )}
        {exercise.catalogId && exercise.catalogId !== 'Yoga' && (
          <p className="mt-5 text-xs text-muted">Instructions adapted from Free Exercise DB.</p>
        )}
      </div>
    </Dialog>
  );
}
