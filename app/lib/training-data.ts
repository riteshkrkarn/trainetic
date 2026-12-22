import { useEffect, useState } from 'react';
import type { AppData, Draft, Exercise } from '../../types';

export async function request<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  const response = await fetch(`/api/${path}`, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : {},
    body: body ? JSON.stringify(body) : undefined,
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || 'Could not complete the request');
  return result;
}

async function loadData(): Promise<AppData> {
  const [exercises, routines, workouts] = await Promise.all([
    request<AppData['exercises']>('exercises'),
    request<AppData['routines']>('routines'),
    request<AppData['workouts']>('workouts'),
  ]);
  return { exercises, routines, workouts };
}

type Sessions = 'routines' | 'workouts';

export function useTrainingData() {
  const [data, setData] = useState<AppData>({ exercises: [], routines: [], workouts: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    loadData()
      .then(value => { if (active) setData(value); })
      .catch(err => { if (active) setError(err.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  async function saveSession(kind: Sessions, draft: Draft) {
    await request(kind, 'POST', draft);
    setData(await loadData());
  }

  async function addExercise(exercise: Omit<Exercise, 'id'>) {
    await request('exercises', 'POST', exercise);
    setData(await loadData());
  }

  async function remove(kind: Sessions, id: string) {
    if (!window.confirm('Delete this item? This cannot be undone.')) return;
    setError('');
    try {
      await request(`${kind}/${id}`, 'DELETE');
      setData(await loadData());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete');
    }
  }

  return { data, loading, error, clearError: () => setError(''), saveSession, addExercise, remove };
}
