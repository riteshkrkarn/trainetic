import { useCallback, useEffect, useState } from 'react';
import { Check, Pause, Play, Timer, X } from 'lucide-react';
import type { Draft } from '../../../types';

function time(seconds: number) {
  const hours = Math.floor(seconds / 3600);
  const mm = String(Math.floor(seconds / 60) % 60).padStart(2, '0');
  const ss = String(seconds % 60).padStart(2, '0');
  return hours ? `${hours}:${mm}:${ss}` : `${mm}:${ss}`;
}

type Clock = { offset: number; startedAt: number | null };

function elapsed(clock: Clock, now: number) {
  return clock.offset + (clock.startedAt === null ? 0 : Math.max(0, now - clock.startedAt));
}

export function useWorkoutTimer(enabled: boolean, draft?: Draft) {
  const [now, setNow] = useState(Date.now);
  const [clock, setClock] = useState<Clock>(() => ({
    offset: (draft?.elapsedSeconds ?? (Number(draft?.duration) || 0) * 60) * 1000,
    startedAt: enabled && draft?.status !== 'completed' ? now : null,
  }));
  const [rest, setRest] = useState(() => {
    if (!enabled || draft?.status !== 'in_progress' || !draft.restRemainingSeconds) return null;
    return { end: clock.offset + draft.restRemainingSeconds * 1000, setId: '' };
  });

  // The interval only refreshes the display. Real timestamps account for background tabs.
  useEffect(() => {
    if (clock.startedAt === null) return;
    const interval = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(interval);
  }, [clock.startedAt]);

  function toggle() {
    const at = Date.now();
    setNow(at);
    setClock({ offset: elapsed(clock, at), startedAt: clock.startedAt === null ? at : null });
  }

  const startRest = useCallback((seconds: number, setId: string) => {
    const at = Date.now();
    setNow(at);
    setRest(seconds > 0 ? { end: elapsed(clock, at) + seconds * 1000, setId } : null);
  }, [clock]);

  const cancelRest = useCallback((setId?: string) => {
    setRest(current => !setId || !current?.setId || current.setId === setId ? null : current);
  }, []);

  function snapshot(at = Date.now()) {
    const ms = elapsed(clock, at);
    return {
      elapsedSeconds: Math.floor(ms / 1000),
      restRemainingSeconds: rest ? Math.max(0, Math.ceil((rest.end - ms) / 1000)) : 0,
    };
  }

  return {
    ...snapshot(now),
    running: clock.startedAt !== null,
    resting: rest !== null,
    toggle,
    startRest,
    cancelRest,
    extend: () => setRest(current => current && { ...current, end: Math.max(current.end, elapsed(clock, now)) + 15000 }),
    snapshot,
  };
}

export function WorkoutClock({ timer, completed, total }: {
  timer: ReturnType<typeof useWorkoutTimer>;
  completed: number;
  total: number;
}) {
  const { running, resting, elapsedSeconds, restRemainingSeconds } = timer;
  const control = 'inline-flex min-h-10 cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-white/15 px-3 text-xs font-semibold hover:bg-white/25';
  return (
    <section aria-label="Workout progress" className="sticky top-0 z-10 mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-track px-3 py-2 text-white tablet:px-5">
      <div className="flex items-center gap-3">
        <Timer size={19} className="hidden sm:block" />
        <span role="timer" aria-label="Workout time" className="font-display text-3xl font-bold tabular-nums">{time(elapsedSeconds)}</span>
        <button type="button" className={control} onClick={timer.toggle} aria-label={running ? 'Pause workout timer' : 'Resume workout timer'}>
          {running ? <Pause size={15} /> : <Play size={15} />}
          {running ? 'Pause' : 'Resume'}
        </button>
      </div>
      <span className="text-sm font-medium tabular-nums">{completed} / {total} sets</span>
      {resting && (
        <div className="flex w-full items-center justify-between gap-2 border-t border-white/25 pt-2 desktop:w-auto desktop:border-0 desktop:pt-0">
          <span role="status" className="text-sm font-semibold text-peach">
            {restRemainingSeconds ? (running ? 'Rest' : 'Rest paused') : 'Rest complete'}
          </span>
          {restRemainingSeconds > 0 && (
            <span role="timer" aria-label="Rest time" className="font-display text-2xl font-bold tabular-nums">{time(restRemainingSeconds)}</span>
          )}
          <button type="button" className={control} onClick={timer.extend}>+15s</button>
          <button type="button" className={control} onClick={() => timer.cancelRest()}>
            {restRemainingSeconds ? <><X size={14} /> Skip</> : <><Check size={14} /> Done</>}
          </button>
        </div>
      )}
    </section>
  );
}
