import Link from "next/link";
import type { ReactNode } from "react";

export const inputClass =
  "w-full rounded-xl border border-white/12 bg-black/40 px-3.5 py-2.5 text-sm text-white placeholder:text-white/35 outline-none transition focus:border-brand focus-visible:ring-2 focus-visible:ring-brand/35";

export const selectClass = `${inputClass} appearance-none bg-[url('data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" stroke-opacity="0.55" stroke-width="2"><path d="m6 9 6 6 6-6"/></svg>')] bg-[length:16px_16px] bg-[right_0.75rem_center] bg-no-repeat pr-9`;

export function AdminPanel({
  title,
  description,
  actions,
  children,
  className = "",
}: {
  title?: string;
  description?: string;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`rounded-2xl border border-white/10 bg-white/[0.025] p-5 ${className}`}
    >
      {(title || description || actions) && (
        <header className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            {title && (
              <h2 className="text-[15px] font-semibold text-white text-balance">
                {title}
              </h2>
            )}
            {description && (
              <p className="mt-1 max-w-xl text-[12.5px] leading-relaxed text-mist text-pretty">
                {description}
              </p>
            )}
          </div>
          {actions}
        </header>
      )}
      {children}
    </section>
  );
}

export function PageHeading({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <h1 className="text-[26px] font-bold leading-tight tracking-[-0.01em] text-white text-balance">
          {title}
        </h1>
        {description && (
          <p className="mt-1.5 max-w-2xl text-[13px] leading-relaxed text-mist text-pretty">
            {description}
          </p>
        )}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </header>
  );
}

export function Field({
  label,
  hint,
  htmlFor,
  children,
  className = "",
}: {
  label: string;
  hint?: string;
  htmlFor?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <label
        htmlFor={htmlFor}
        className="mb-1.5 block text-[11.5px] font-semibold uppercase tracking-[0.12em] text-white/60"
      >
        {label}
      </label>
      {children}
      {hint && (
        <p className="mt-1.5 text-[11.5px] leading-relaxed text-white/45">
          {hint}
        </p>
      )}
    </div>
  );
}

export function Toggle({
  checked,
  onChange,
  label,
  description,
  id,
  disabled,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  description?: string;
  id?: string;
  disabled?: boolean;
}) {
  return (
    <div className="flex items-start justify-between gap-4 rounded-xl border border-white/10 bg-black/25 px-4 py-3">
      <div className="min-w-0">
        <label
          htmlFor={id}
          className="block cursor-pointer text-[13px] font-semibold text-white"
        >
          {label}
        </label>
        {description && (
          <p className="mt-1 text-[11.5px] leading-relaxed text-white/45 text-pretty">
            {description}
          </p>
        )}
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={`relative mt-0.5 h-6 w-11 shrink-0 rounded-full border transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:opacity-50 ${
          checked
            ? "border-brand bg-brand"
            : "border-white/15 bg-white/10 hover:bg-white/15"
        }`}
      >
        <span
          className={`absolute top-1/2 block h-4 w-4 -translate-y-1/2 rounded-full bg-white shadow transition-all ${
            checked ? "left-[calc(100%-1.125rem)]" : "left-1"
          }`}
        />
      </button>
    </div>
  );
}

type BadgeTone = "brand" | "neutral" | "success" | "warning" | "danger";

const BADGE_TONES: Record<BadgeTone, string> = {
  brand: "border-brand/40 bg-brand/15 text-brand",
  neutral: "border-white/15 bg-white/[0.06] text-white/70",
  success: "border-emerald-400/35 bg-emerald-500/12 text-emerald-300",
  warning: "border-amber-400/35 bg-amber-500/12 text-amber-300",
  danger: "border-red-400/35 bg-red-500/12 text-red-300",
};

export function Badge({
  tone = "neutral",
  children,
}: {
  tone?: BadgeTone;
  children: ReactNode;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10.5px] font-semibold uppercase leading-5 tracking-[0.06em] ${BADGE_TONES[tone]}`}
    >
      {children}
    </span>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-dashed border-white/12 bg-white/[0.015] px-6 py-12 text-center">
      <p className="text-sm font-semibold text-white">{title}</p>
      {description && (
        <p className="mx-auto mt-1.5 max-w-md text-[12.5px] leading-relaxed text-mist text-pretty">
          {description}
        </p>
      )}
      {action && <div className="mt-4 flex justify-center">{action}</div>}
    </div>
  );
}

export function Notice({
  tone = "neutral",
  children,
}: {
  tone?: "neutral" | "success" | "danger" | "warning";
  children: ReactNode;
}) {
  const tones = {
    neutral: "border-white/12 bg-white/[0.04] text-white/75",
    success: "border-emerald-400/30 bg-emerald-500/10 text-emerald-200",
    danger: "border-red-400/30 bg-red-500/10 text-red-200",
    warning: "border-amber-400/30 bg-amber-500/10 text-amber-200",
  } as const;
  return (
    <p
      role={tone === "danger" ? "alert" : "status"}
      className={`rounded-xl border px-4 py-2.5 text-[12.5px] leading-relaxed ${tones[tone]}`}
    >
      {children}
    </p>
  );
}

export const btnPrimary =
  "inline-flex items-center justify-center gap-1.5 rounded-full bg-brand px-4 py-2 text-[12.5px] font-semibold leading-none text-[color:var(--brand-ink)] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white";

export const btnSecondary =
  "inline-flex items-center justify-center gap-1.5 rounded-full border border-white/15 bg-white/[0.05] px-4 py-2 text-[12.5px] font-semibold leading-none text-white transition hover:bg-white/[0.12] disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white";

export const btnDanger =
  "inline-flex items-center justify-center gap-1.5 rounded-full border border-red-400/35 bg-red-500/10 px-4 py-2 text-[12.5px] font-semibold leading-none text-red-200 transition hover:bg-red-500/20 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white";

export const btnSmall =
  "inline-flex items-center justify-center gap-1 rounded-full px-3 py-1.5 text-[11.5px] font-semibold leading-none transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white";

export function TextLink({
  href,
  children,
}: {
  href: string;
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      className="text-[12.5px] font-semibold text-brand underline-offset-4 transition hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
    >
      {children}
    </Link>
  );
}

export function StatCard({
  label,
  value,
  hint,
  href,
}: {
  label: string;
  value: string | number;
  hint?: string;
  href?: string;
}) {
  const body = (
    <>
      <p className="text-[11.5px] font-semibold uppercase tracking-[0.12em] text-white/50">
        {label}
      </p>
      <p className="mt-2 text-[28px] font-bold leading-none text-white tabular-nums">
        {value}
      </p>
      {hint && <p className="mt-2 text-[11.5px] text-white/45">{hint}</p>}
    </>
  );

  if (href) {
    return (
      <Link
        href={href}
        className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 transition hover:border-white/20 hover:bg-white/[0.06] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
      >
        {body}
      </Link>
    );
  }

  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
      {body}
    </div>
  );
}
