import { useEffect, useMemo, useRef, useState } from 'react';
import type { AppData, Draft, Exercise } from '../../types';
import { useAccount } from './account';

function createRequest(account?: string) {
  return async function request<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
    const headers = new Headers();
    if (body) headers.set('Content-Type', 'application/json');
    if (account) headers.set('X-Trainetic-Account', account);
    const response = await fetch(`/api/${path}`, { method, headers, body: body ? JSON.stringify(body) : undefined });
    if (account && (response.status === 401 || response.status === 403)) {
      window.location.replace('/');
      throw new Error('Account changed.');
    }
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'Could not complete the request');
    return result;
  };
}

export function useRequest() {
  const id = useAccount()?.id;
  return useMemo(() => createRequest(id), [id]);
}

async function loadData(request: ReturnType<typeof createRequest>): Promise<AppData> {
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

  const account = useAccount();
  const request = useRequest();
  const sequence = useRef(0);

  const sync = useMemo(() => async () => {
    const version = ++sequence.current;
    try {
      const value = await loadData(request);
      if (sequence.current === version) {
        setData(value);
        setError('');
      }
    } catch (err) {
      if (sequence.current === version) setError(err instanceof Error ? err.message : 'Could not refresh data');
    } finally {
      if (sequence.current === version) setLoading(false);
    }
  }, [request]);

  useEffect(() => {
    sync();
    if (account) {
      window.addEventListener('focus', sync);
      window.addEventListener('online', sync);
    }
    return () => {
      sequence.current++;
      window.removeEventListener('focus', sync);
      window.removeEventListener('online', sync);
    };
  }, [account, sync]);

  async function saveSession(kind: Sessions, draft: Draft) {
    await request(kind, 'POST', draft);
    await sync();
  }

  async function addExercise(exercise: Omit<Exercise, 'id'>) {
    await request('exercises', 'POST', exercise);
    await sync();
  }

  async function remove(kind: Sessions, id: string) {
    if (!window.confirm('Delete this item? This cannot be undone.')) return;
    setError('');
    try {
      await request(`${kind}/${id}`, 'DELETE');
      await sync();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete');
    }
  }

  return { data, loading, error, sync, clearError: () => setError(''), saveSession, addExercise, remove };
}
