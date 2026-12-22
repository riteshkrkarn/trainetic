export type Exercise = {
  id: string;
  version?: string;
  name: string;
  category?: string;
  equipment?: string;
  muscle?: string;
  catalogId?: string;
  alias?: string;
  primary?: string[];
  secondary?: string[];
  level?: string;
  discipline?: string;
  illustration?: number;
};
export const setTypes = ['normal', 'warmup', 'failure', 'drop'] as const;
export type TrainingSet = {
  type?: typeof setTypes[number];
  weight?: number | string;
  reps?: number | string;
  targetReps?: number | string;
  completed?: boolean;
};

export type ExerciseEntry = {
  name: string;
  setDetails?: TrainingSet[];
  supersetWithNext?: boolean;
  rest?: number | string;
  duration?: number | string;
  distance?: number | string;
  note?: string;
  // Summary fields used by the original app and existing MCP clients.
  sets?: number | string;
  reps?: number | string;
  weight?: number | string;
};
export type Routine = { id: string; version?: string; name: string; exercises: ExerciseEntry[] };
export type Workout = Routine & {
  date: string;
  duration?: number | string;
  elapsedSeconds?: number;
  restRemainingSeconds?: number;
  status: 'in_progress' | 'completed';
};
export type Proposal = Routine & { reason?: string };
export type Draft = Pick<Routine, 'name' | 'exercises'> & Partial<Workout> & { proposalId?: string };
export type AppData = { exercises: Exercise[]; routines: Routine[]; workouts: Workout[] };
