import { useRef, type ReactNode } from 'react';
import { Activity, CalendarDays, ChartNoAxesCombined, Home, Library, ListChecks, Menu, X } from 'lucide-react';
import { Button } from './ui';

const views = [
  ['overview', 'Overview', Home],
  ['workout', 'Log workout', Activity],
  ['routines', 'Routines', ListChecks],
  ['history', 'History', CalendarDays],
  ['progress', 'Progress', ChartNoAxesCombined],
  ['exercises', 'Exercises', Library],
] as const;

export type View = typeof views[number][0] | 'routine-editor';

type NavigationProps = {
  view: View;
  onNavigate: (view: View) => void;
};

function Navigation({ view, onNavigate }: NavigationProps) {
  const current = view === 'routine-editor' ? 'routines' : view;
  return (
    <div className="flex min-h-full flex-col bg-shell px-4 pt-8 pb-6">
      <button
        className="flex cursor-pointer items-center gap-2.5 px-1 text-left font-display text-[28px] leading-none font-extrabold tracking-[-0.02em]"
        onClick={() => onNavigate('overview')}
      >
        <span aria-hidden="true" className="flex size-9 -skew-x-[13deg] items-end gap-[3px]">
          <span className="h-[17px] w-2 bg-cobalt" />
          <span className="h-[27px] w-2 bg-cobalt" />
          <span className="h-[34px] w-2 bg-accent" />
        </span>
        <span>
          trainetic
          <small className="mt-1 block font-sans text-[9px] leading-snug font-bold tracking-widest text-muted">
            YOUR TRAINING SPACE
          </small>
        </span>
      </button>

      <div className="mx-3 mt-16 mb-3.5 text-[10px] font-bold tracking-widest text-muted">YOUR SPACE</div>
      <nav aria-label="Main" className="mb-6 grid gap-1.5">
        {views.map(([id, label, Icon]) => (
          <button
            key={id}
            onClick={() => onNavigate(id)}
            aria-current={current === id ? 'page' : undefined}
            className="flex w-full cursor-pointer items-center gap-3 rounded-lg p-3 text-left font-medium text-muted hover:bg-[#efefed] hover:text-ink aria-[current=page]:bg-cobalt-light aria-[current=page]:font-bold aria-[current=page]:text-cobalt-dark"
          >
            <Icon size={19} />
            {label}
            {current === id && <span className="ml-auto size-1.5 rounded-full bg-cobalt" />}
          </button>
        ))}
      </nav>
      <div className="mt-auto border-t border-line px-2.5 pt-5">
        <div className="flex items-center gap-2 text-[10px] font-bold tracking-wider text-muted">
          <span className="size-2 rounded-full bg-online" /> LOCAL WORKSPACE
        </div>
        <p className="my-3 text-xs text-muted">Made for the way you move.</p>
      </div>
    </div>
  );
}

export function AppShell({ view, onNavigate, children }: NavigationProps & { children: ReactNode }) {
  const drawer = useRef<HTMLDialogElement>(null);
  const title = views.find(([id]) => id === view)?.[1] ?? 'Routine editor';

  return (
    <div className="min-h-screen tablet:pl-56">
      <aside className="fixed inset-y-0 left-0 hidden w-56 overflow-y-auto border-r border-line tablet:block">
        <Navigation view={view} onNavigate={onNavigate} />
      </aside>
      <dialog
        ref={drawer}
        aria-label="Navigation"
        className="inset-y-0 left-0 h-dvh max-h-none w-64 bg-shell text-ink shadow-dialog backdrop:bg-[#131b2e]/50"
        onClick={event => {
          if (event.target === event.currentTarget) drawer.current?.close();
        }}
      >
        <Button variant="icon" className="absolute top-8 right-2" aria-label="Close navigation" onClick={() => drawer.current?.close()}>
          <X size={20} />
        </Button>
        <Navigation view={view} onNavigate={next => {
          drawer.current?.close();
          onNavigate(next);
        }} />
      </dialog>
      <header className="flex h-16 items-center justify-between border-b border-line bg-shell/80 px-[5%] tablet:h-[72px]">
        <Button variant="icon" className="mr-2 tablet:hidden" aria-label="Open navigation" onClick={() => drawer.current?.showModal()}>
          <Menu size={22} />
        </Button>
        <div className="mr-auto text-[10px] font-bold tracking-wider text-muted">
          TRAINETIC <span className="mx-2 text-[#a7acb5]">/</span> <strong className="font-semibold uppercase text-ink">{title}</strong>
        </div>
        <div className="flex items-center gap-2 text-[10px] font-bold tracking-wider text-muted">
          <span className="size-2 rounded-full bg-online" />
          <span className="max-tablet:sr-only">LOCAL MODE</span>
          <span className="grid size-8 place-items-center rounded-full bg-cobalt-light text-sm text-cobalt-dark tablet:ml-3.5">T</span>
        </div>
      </header>
      <main className="mx-auto max-w-[1490px] px-[5%] pt-8 pb-16 tablet:pt-11 tablet:pb-20">
        {children}
      </main>
    </div>
  );
}
