export type Exercise = { id: string; name: string; category?: string; equipment?: string; muscle?: string };
export type ExerciseEntry = { name: string; sets?: number | string; reps?: number | string; rest?: number | string; weight?: number | string; duration?: number | string; distance?: number | string; note?: string };
export type Routine = { id: string; name: string; exercises: ExerciseEntry[] };
export type Workout = { id: string; name: string; exercises: ExerciseEntry[]; date: string; duration?: number | string; status: 'in_progress' | 'completed' };
export type Draft = { id?: string; name: string; exercises: ExerciseEntry[]; date?: string; duration?: number | string; status?: Workout['status'] };
export type AppData = { exercises: Exercise[]; routines: Routine[]; workouts: Workout[] };
