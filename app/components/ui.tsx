import type { ComponentProps, ReactNode } from 'react';
import { ArrowRight, type LucideIcon } from 'lucide-react';

const buttonStyles = {
  primary: 'rounded-lg bg-cobalt px-2.5 py-2.5 text-xs font-bold text-white hover:bg-cobalt-dark tablet:px-4 tablet:py-3 tablet:text-[13px]',
  outline: 'rounded-lg border border-[#d3daef] bg-white px-4 py-3 text-[13px] font-bold text-cobalt-dark hover:bg-cobalt-light',
  small: 'rounded-md bg-[#eef0f8] px-3 py-2 text-xs font-bold text-[#3c4e9c] hover:bg-[#dfe4f9]',
  text: 'py-2 text-xs font-bold text-cobalt hover:text-cobalt-dark',
  icon: 'size-10 shrink-0 rounded-lg text-muted hover:bg-[#edf0f4] hover:text-ink tablet:size-9',
  feature: 'rounded-lg bg-white px-4 py-3 font-bold text-track hover:bg-[#fff0e5]',
};

type ButtonProps = ComponentProps<'button'> & { variant?: keyof typeof buttonStyles };

export function Button({ variant = 'primary', type = 'button', className = '', ...props }: ButtonProps) {
  return (
    <button
      type={type}
      className={`inline-flex cursor-pointer items-center justify-center gap-2 whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-50 ${buttonStyles[variant]} ${className}`}
      {...props}
    />
  );
}

type HeadingProps = {
  title: ReactNode;
  description: string;
  action?: ReactNode;
};

export function PageHeading({ title, description, action, back }: HeadingProps & { back?: ReactNode }) {
  return (
    <div className="mb-8 flex items-start justify-between gap-4 max-[370px]:flex-wrap tablet:items-end tablet:gap-5">
      <div>
        {back}
        <h1 className="font-display text-[40px] leading-[0.95] font-bold tracking-[-0.02em] tablet:text-[clamp(42px,4vw,56px)]">
          {title}{!back && <span className="text-accent">.</span>}
        </h1>
        <p className="mt-2 text-muted">{description}</p>
      </div>
      {action}
    </div>
  );
}

export function SectionHeading({ title, description, action }: HeadingProps) {
  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
      <div className="min-w-0 flex-1 basis-32">
        <h2 className="font-display text-[23px] leading-[1.1] font-bold">{title}</h2>
        <p className="mt-1.5 text-xs text-muted">{description}</p>
      </div>
      {action}
    </div>
  );
}

type EmptyProps = {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: { label: string; onClick: () => void };
};

export function EmptyState({ icon: Icon, title, description, action }: EmptyProps) {
  return (
    <div className="flex min-h-32 flex-wrap items-center gap-3.5 rounded-xl border border-line bg-white p-5">
      <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-cobalt-light text-cobalt">
        <Icon size={23} />
      </span>
      <div className="flex-1 basis-40">
        <strong className="text-[13px]">{title}</strong>
        <p className="my-1 text-xs text-muted">{description}</p>
      </div>
      {action && (
        <Button variant="text" className="ml-auto" onClick={action.onClick}>
          {action.label} <ArrowRight size={16} />
        </Button>
      )}
    </div>
  );
}

export function ErrorMessage({ children }: { children: ReactNode }) {
  return (
    <p className="mb-4 rounded-lg bg-[#fff0ed] px-3.5 py-3 text-[#9d2e26]" role="alert">
      {children}
    </p>
  );
}

export const controlStyles = 'h-11 w-full min-w-0 rounded-lg border border-[#dce0e8] bg-[#fbfcfd] px-3 text-ink placeholder:text-muted';

type FieldProps = ComponentProps<'input'> & {
  label: string;
  wide?: boolean;
  compact?: boolean;
};

export function Field({ label, wide, compact, ...props }: FieldProps) {
  return (
    <label className={`grid min-w-0 gap-1.5 font-semibold text-muted ${wide ? 'col-span-full' : ''} ${compact ? 'text-[11px]' : 'text-xs'}`}>
      {label}
      <input className={controlStyles} {...props} />
    </label>
  );
}
