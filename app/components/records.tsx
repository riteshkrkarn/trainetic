import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';

export function dateLabel(value: string) {
  const date = new Date(`${String(value).slice(0, 10)}T12:00:00`);
  return Number.isNaN(date.getTime())
    ? 'Date not set'
    : date.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
}

export function RecordList({ children }: { children: ReactNode }) {
  return <ul className="grid min-w-0 grid-cols-1 gap-2">{children}</ul>;
}

type RecordProps = {
  icon: LucideIcon;
  iconStyle?: string;
  title: string;
  detail: string;
  children?: ReactNode;
  onClick?: () => void;
};

export function RecordRow({ icon: Icon, iconStyle, title, detail, children, onClick }: RecordProps) {
  const row = 'flex w-full flex-wrap items-center gap-3 rounded-xl border border-line bg-white px-4 py-3.5 text-left';
  const content = (
    <>
      <span className={`grid size-11 shrink-0 place-items-center rounded-xl ${iconStyle ?? 'bg-cobalt-light text-cobalt'}`}>
        <Icon size={19} />
      </span>
      <span className="grid min-w-0 flex-1 basis-32 gap-0.5 wrap-anywhere">
        <strong className="text-[13px]">{title}</strong>
        <small className="text-xs text-muted">{detail}</small>
      </span>
      {children}
    </>
  );

  if (!onClick) return <li className={row}>{content}</li>;
  return (
    <li>
      <button className={`${row} cursor-pointer hover:border-[#9daae6]`} onClick={onClick}>
        {content}
      </button>
    </li>
  );
}
