import type { ReactNode } from 'react';

export function AccessLayout({ children }: { children: ReactNode }) {
  return (
    <main className="mx-auto grid min-h-dvh max-w-[1550px] content-center gap-8 p-5 sm:p-10 desktop:grid-cols-2 desktop:items-center desktop:gap-16">
      <div className="relative isolate flex min-h-44 flex-col justify-between overflow-hidden rounded-2xl bg-track p-6 text-white sm:p-10 desktop:min-h-[min(780px,85dvh)]">
        <div aria-hidden="true" className="absolute inset-0 -z-20 bg-[url('/training-session.png')] bg-cover bg-[50%_38%] opacity-80" />
        <div aria-hidden="true" className="absolute inset-0 -z-10 bg-linear-to-r from-track to-transparent desktop:bg-linear-to-t desktop:from-track desktop:via-track/30 desktop:to-track/40" />
        <div className="flex items-center gap-3 font-display text-3xl leading-none font-extrabold">
          <span aria-hidden="true" className="flex h-8 -skew-x-[13deg] items-end gap-[3px]">
            <span className="h-4 w-2 bg-white" /><span className="h-6 w-2 bg-white" /><span className="h-8 w-2 bg-accent" />
          </span>
          trainetic
        </div>
        <p className="mt-6 font-display text-4xl leading-[0.96] font-bold sm:text-6xl desktop:text-[clamp(60px,6vw,98px)]">
          Your training.<br /><span className="text-peach">Everywhere.</span>
        </p>
      </div>
      <div className="mx-auto w-full max-w-[420px] pb-5 desktop:pb-0">{children}</div>
    </main>
  );
}
