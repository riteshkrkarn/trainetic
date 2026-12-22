import { useId, useLayoutEffect, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { Button } from './ui';

type DialogProps = {
  title: string;
  description: string;
  closeLabel: string;
  compact?: boolean;
  onClose: () => void;
  children: ReactNode;
};

export function Dialog({ title, description, closeLabel, compact, onClose, children }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useLayoutEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    dialog.querySelector('input')?.focus();
    return () => dialog.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={event => {
        event.stopPropagation();
        onClose();
      }}
      onClick={event => {
        if (event.target === event.currentTarget) onClose();
      }}
      className={`m-auto max-h-none w-[calc(100%-2rem)] max-w-none rounded-[14px] bg-white text-ink shadow-dialog backdrop:bg-[#131b2e]/60 ${compact ? 'sm:max-w-[510px]' : 'md:max-w-[760px]'}`}
    >
      <div className="flex max-h-[min(830px,92dvh)] flex-col overflow-y-auto overscroll-contain">
        <header className="flex justify-between gap-4 p-5 tablet:px-6 tablet:pt-6">
          <div>
            <h2 id={titleId} className="font-display text-3xl leading-none font-bold">{title}</h2>
            <p className="mt-2 text-xs text-muted">{description}</p>
          </div>
          <Button variant="icon" onClick={onClose} aria-label={closeLabel}><X size={21} /></Button>
        </header>
        {children}
      </div>
    </dialog>
  );
}

export function DialogFooter({ children }: { children: ReactNode }) {
  return (
    <footer className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-line px-5 py-4 text-xs text-muted tablet:px-6">
      {children}
    </footer>
  );
}
