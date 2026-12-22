import { memo } from 'react';
import type { Exercise } from '../../../types';

// One half of each body chart. Mirror around the vertical centre line so
// every muscle can be coloured consistently in guides and the progress view.
const front = {
  Neck: 'M0 22 L6 20 L7 27 L13 30 L0 32Z',
  Shoulders: 'M14 30 Q26 29 25 45 L19 43 Q19 34 14 30',
  Chest: 'M1 33 Q8 31 14 31 Q19 34 18 43 Q11 50 1 45Z',
  Biceps: 'M19 44 L25 46 Q28 54 27 61 L22 62 Q18 57 19 44',
  Forearms: 'M22 63 L28 62 Q34 68 35 82 L31 84 Q24 75 22 63',
  Abdominals: 'M1 47 Q10 50 17 45 L13 60 L15 69 L1 81Z',
  Abductors: 'M15 69 Q21 79 20 94 L16 84 L12 73Z',
  Adductors: 'M1 82 L10 74 L5 102 L2 97Z',
  Quadriceps: 'M11 75 Q25 90 16 112 L9 113 L5 103Z',
  Calves: 'M9 119 L16 117 Q21 130 13 151 L9 151 Q5 133 9 119',
};

const back = {
  Neck: front.Neck,
  Shoulders: front.Shoulders,
  Triceps: front.Biceps,
  Forearms: front.Forearms,
  Traps: 'M1 28 L15 30 L1 45Z',
  'Middle back': 'M1 46 L15 31 L18 42 L11 50 L1 56Z',
  Lats: 'M18 43 L13 64 L6 54Z',
  'Lower back': 'M1 57 L5 55 L13 65 L15 72 L1 69Z',
  Glutes: 'M1 70 Q18 68 19 85 Q14 91 1 86Z',
  Hamstrings: 'M2 87 Q11 92 19 86 Q22 96 16 113 L9 112Z',
  Calves: 'M9 116 L16 116 Q21 130 15 137 L13 151 L9 151 Q6 134 6 130 Q6 122 9 116',
};

function Figure({ side, fill }: { side: typeof front | typeof back; fill: (muscle: string) => string }) {
  return (
    <g stroke="white" strokeWidth="0.85" strokeLinejoin="round">
      <path d="M-8 10 Q-8 1 0 1 Q9 1 8 12 L6 20 Q0 28 -6 20Z" fill="#b7c1d1" />
      {[1, -1].map(direction => (
        <g key={direction} transform={`scale(${direction} 1)`}>
          <path fill="#ced6e2" stroke="none" d="M0 22 L6 20 L7 27 L20 31 L25 43 L28 61 L35 82 L39 90 L38 96 L32 92 L30 85 L22 63 L18 51 L14 60 L15 69 L20 84 L20 100 L16 115 Q22 129 13 151 L19 157 L18 160 L8 159 L8 148 L6 129 L8 115 L2 97 L1 86 L0 84Z" />
          {Object.entries(side).map(([muscle, path]) => (
            <path key={muscle} d={path} fill={fill(muscle)} />
          ))}
        </g>
      ))}
    </g>
  );
}

export const MuscleMap = memo(function MuscleMap({ primary, secondary = [], className }: {
  primary: string[];
  secondary?: string[];
  className: string;
}) {
  function fill(muscle: string) {
    if (primary.includes(muscle) || primary.includes('Full body')) return 'var(--color-cobalt)';
    if (secondary.includes(muscle)) return 'var(--color-accent)';
    return '#c6cfdf';
  }
  return (
    <svg viewBox="0 0 170 162" aria-hidden="true" className={className}>
      <g transform="translate(41 0)"><Figure side={front} fill={fill} /></g>
      <g transform="translate(129 0)"><Figure side={back} fill={fill} /></g>
    </svg>
  );
});

export function ExerciseVisual({ exercise, large = false }: { exercise: Exercise; large?: boolean }) {
  const index = exercise.illustration;
  const size = large ? 'size-40' : 'size-14 shrink-0';
  if (index == null) {
    return <MuscleMap primary={exercise.primary ?? [exercise.muscle ?? '']} secondary={exercise.secondary} className={size} />;
  }
  return (
    <span
      role="img"
      aria-label={large ? exercise.name : undefined}
      aria-hidden={!large}
      className={`block rounded-lg bg-[url('/movements.png')] bg-size-[400%_300%] bg-no-repeat ${size}`}
      style={{ backgroundPosition: `${(index % 4) * 100 / 3}% ${Math.floor(index / 4) * 50}%` }}
    />
  );
}
