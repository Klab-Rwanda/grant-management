import React from 'react';

export const ApiPage: React.FC<{
  title: string;
  description: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}> = ({ title, description, actions, children }) => (
  <div className="mx-auto max-w-6xl space-y-5">
    <header className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
      <div>
        <h1 className="text-3xl font-serif font-normal tracking-tight text-[#16213A]">{title}</h1>
        <p className="mt-1 max-w-3xl text-xs text-[#5A6275]">{description}</p>
      </div>
      {actions}
    </header>
    {children}
  </div>
);

export const ApiPanel: React.FC<{
  title: string;
  description?: string;
  children: React.ReactNode;
}> = ({ title, description, children }) => (
  <section className="rounded-xl border border-[#DDD8CC] bg-white p-5 shadow-ledger">
    <h2 className="text-sm font-semibold text-[#16213A]">{title}</h2>
    {description && <p className="mt-1 text-[11px] text-[#5A6275]">{description}</p>}
    <div className="mt-4">{children}</div>
  </section>
);

export const ApiNotice: React.FC<{ children: React.ReactNode; kind?: 'error' | 'success' }> = ({
  children,
  kind = 'success',
}) => (
  <div
    role={kind === 'error' ? 'alert' : 'status'}
    className={`rounded-lg border p-3 text-xs ${
      kind === 'error'
        ? 'border-[#F7C6C2] bg-[#FBE6E4] text-[#9B1C1C]'
        : 'border-[#C8E4D1] bg-[#E4F1E8] text-[#1D5E3A]'
    }`}
  >
    {children}
  </div>
);

export const ApiEmpty: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <p className="rounded-lg border border-dashed border-[#DDD8CC] bg-[#FAF9F5] p-5 text-xs text-[#5A6275]">
    {children}
  </p>
);

export function ApiField(props: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  required?: boolean;
  placeholder?: string;
  min?: string;
  step?: string;
  className?: string;
}) {
  return (
    <label className={`block text-xs font-medium text-[#16213A] ${props.className ?? ''}`}>
      {props.label}
      <input
        type={props.type ?? 'text'}
        required={props.required}
        min={props.min}
        step={props.step}
        value={props.value}
        placeholder={props.placeholder}
        onChange={(event) => props.onChange(event.target.value)}
        className="mt-1 w-full rounded-md border border-[#DDD8CC] bg-white px-3 py-2 text-xs font-normal text-[#16213A] focus:border-[#0E6466] focus:outline-none"
      />
    </label>
  );
}

export function ApiSelect(props: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: Array<{ value: string; label: string }>;
  required?: boolean;
  className?: string;
}) {
  return (
    <label className={`block text-xs font-medium text-[#16213A] ${props.className ?? ''}`}>
      {props.label}
      <select
        required={props.required}
        value={props.value}
        onChange={(event) => props.onChange(event.target.value)}
        className="mt-1 w-full rounded-md border border-[#DDD8CC] bg-white px-3 py-2 text-xs font-normal text-[#16213A] focus:border-[#0E6466] focus:outline-none"
      >
        {props.options.map((option) => (
          <option key={option.value} value={option.value}>{option.label}</option>
        ))}
      </select>
    </label>
  );
}

export const ApiSubmitButton: React.FC<{
  children: React.ReactNode;
  disabled?: boolean;
}> = ({ children, disabled }) => (
  <button
    type="submit"
    disabled={disabled}
    className="rounded-md bg-[#0E6466] px-4 py-2 text-xs font-medium text-white hover:bg-[#0B4F51] disabled:cursor-not-allowed disabled:opacity-60"
  >
    {children}
  </button>
);

export function ApiRecordCard(props: {
  title: string;
  subtitle?: string;
  status?: string;
  detail?: React.ReactNode;
  actions?: React.ReactNode;
}) {
  return (
    <article className="flex flex-col justify-between gap-3 rounded-lg border border-[#EEEAE2] p-3 sm:flex-row sm:items-center">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="text-xs font-semibold text-[#16213A]">{props.title}</h3>
          {props.status && (
            <span className="rounded-full bg-[#ECEAE4] px-2 py-0.5 text-[10px] font-medium text-[#4A5266]">
              {props.status.replaceAll('_', ' ')}
            </span>
          )}
        </div>
        {props.subtitle && <p className="mt-1 break-all text-[11px] text-[#5A6275]">{props.subtitle}</p>}
        {props.detail && <div className="mt-2 text-[11px] text-[#5A6275]">{props.detail}</div>}
      </div>
      {props.actions && <div className="flex shrink-0 flex-wrap gap-2">{props.actions}</div>}
    </article>
  );
}
