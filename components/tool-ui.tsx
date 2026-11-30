import { useId, type ReactNode } from "react";
import { stripEmoji } from "../lib/strip-emoji";

// Shared UI kit for the calculator and converter pages, in the site's
// Apple-like language: big tappable fields with the unit inside, iOS
// segmented controls instead of tiny selects, results as large numbers,
// FAQ as an accordion. Logic stays in the pages; this is presentation only.

// ── Page frame ──────────────────────────────────────────────────────────

export function ToolHeader({
  eyebrow,
  title,
  lead,
  children,
}: {
  eyebrow: string;
  title: string;
  lead?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <header className="pt-10 md:pt-16 max-w-3xl">
      {children}
      <p className="eyebrow mb-3">{eyebrow}</p>
      <h1 className="text-[38px] sm:text-[50px] lg:text-[60px] font-semibold leading-[1.04] tracking-[-0.04em] text-gray-900">
        {stripEmoji(title)}
      </h1>
      {lead && <p className="mt-5 text-[17px] md:text-[19px] leading-relaxed text-gray-500 max-w-2xl">{lead}</p>}
    </header>
  );
}

// Form on the left, result on the right (sticky while typing) from lg up
export function ToolLayout({ form, result }: { form: ReactNode; result: ReactNode }) {
  return (
    <div className="mt-10 md:mt-14 grid grid-cols-[minmax(0,1fr)] lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] gap-5 lg:gap-8 items-start">
      <div className="surface p-5 sm:p-7 md:p-8">{form}</div>
      <div className="lg:sticky lg:top-20" aria-live="polite">
        {result}
      </div>
    </div>
  );
}

export function ToolSection({ title, children, className = "" }: { title: string; children: ReactNode; className?: string }) {
  return (
    <section className={`mt-20 md:mt-24 max-w-3xl ${className}`}>
      <h2 className="text-[24px] md:text-[28px] font-semibold tracking-[-0.025em] mb-5">{title}</h2>
      {children}
    </section>
  );
}

// ── Fields ──────────────────────────────────────────────────────────────

const LABEL = "block text-[13px] font-medium text-gray-600 mb-2";

export function Field({ label, htmlFor, children, hint }: { label: string; htmlFor?: string; children: ReactNode; hint?: string }) {
  return (
    <div>
      <label htmlFor={htmlFor} className={LABEL}>
        {label}
      </label>
      {children}
      {hint && <p className="mt-1.5 text-[12px] text-gray-500">{hint}</p>}
    </div>
  );
}

// Number input with the unit inside the field, Apple Health style.
// Accepts "1,5" (Polish decimal comma) - the pages parse with replace(',', '.').
export function NumberField({
  label,
  value,
  onChange,
  unit,
  placeholder,
  decimal = true,
  hint,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  unit?: string;
  placeholder?: string;
  decimal?: boolean;
  hint?: string;
}) {
  const id = useId();
  return (
    <Field label={label} htmlFor={id} hint={hint}>
      <div className="group relative flex items-center rounded-2xl bg-white ring-1 ring-inset ring-black/[0.06] transition focus-within:ring-2 focus-within:ring-brand-500 hover:ring-black/[0.12]">
        <input
          id={id}
          inputMode={decimal ? "decimal" : "numeric"}
          autoComplete="off"
          value={value}
          onChange={(e) => onChange(e.target.value.replace(/[^\d.,]/g, ""))}
          placeholder={placeholder}
          className="w-full min-w-0 bg-transparent pl-3 pr-1 sm:pl-4 py-3.5 text-[17px] sm:text-[19px] font-medium tabular-nums text-gray-900 placeholder:font-normal placeholder:text-gray-400 focus:outline-none"
        />
        {unit && <span className="pr-3 sm:pr-4 text-[14px] sm:text-[15px] text-gray-500 select-none">{unit}</span>}
      </div>
    </Field>
  );
}

// Native select (best on phones: OS picker) dressed like the other fields
export function SelectField({
  label,
  value,
  onChange,
  children,
}: {
  label: string;
  value: string | number;
  onChange: (v: string) => void;
  children: ReactNode;
}) {
  const id = useId();
  return (
    <Field label={label} htmlFor={id}>
      <div className="relative">
        <select
          id={id}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full appearance-none rounded-2xl bg-white px-4 py-3.5 pr-11 text-[17px] text-gray-900 ring-1 ring-inset ring-black/[0.06] transition hover:ring-black/[0.12] focus:outline-none focus:ring-2 focus:ring-brand-500"
        >
          {children}
        </select>
        <svg aria-hidden viewBox="0 0 24 24" className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="m7 10 5 5 5-5" />
        </svg>
      </div>
    </Field>
  );
}

// iOS segmented control - for 2-4 short, mutually exclusive options
export function Segmented<T extends string | number>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
}) {
  const id = useId();
  const idx = Math.max(0, options.findIndex((o) => o.value === value));
  return (
    <div>
      <span id={id} className={LABEL}>
        {label}
      </span>
      <div role="radiogroup" aria-labelledby={id} className="relative grid rounded-2xl bg-gray-200/70 p-1" style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}>
        {/* sliding thumb */}
        <span
          aria-hidden
          className="absolute top-1 bottom-1 rounded-xl bg-white shadow-[0_1px_3px_rgba(0,0,0,0.12),0_1px_1px_rgba(0,0,0,0.04)] transition-transform duration-300 ease-apple"
          style={{ width: `calc((100% - 0.5rem) / ${options.length})`, left: "0.25rem", transform: `translateX(${idx * 100}%)` }}
        />
        {options.map((o) => (
          <button
            key={String(o.value)}
            type="button"
            role="radio"
            aria-checked={o.value === value}
            onClick={() => onChange(o.value)}
            className={`relative z-10 rounded-xl px-2 py-2.5 text-[15px] font-medium transition-colors duration-300 ${
              o.value === value ? "text-gray-900" : "text-gray-600 hover:text-gray-900"
            }`}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

// Vertical list of choices with a title + description (activity level)
export function ChoiceList<T extends string | number>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { value: T; title: string; desc?: string }[];
  value: T;
  onChange: (v: T) => void;
}) {
  const id = useId();
  return (
    <div>
      <span id={id} className={LABEL}>
        {label}
      </span>
      <div role="radiogroup" aria-labelledby={id} className="rounded-2xl bg-white ring-1 ring-inset ring-black/[0.06] divide-y divide-gray-100 overflow-hidden">
        {options.map((o) => {
          const active = o.value === value;
          return (
            <button
              key={String(o.value)}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => onChange(o.value)}
              className={`flex w-full items-center gap-3 px-4 py-3 text-left transition-colors ${active ? "bg-brand-50/60" : "hover:bg-gray-50"}`}
            >
              <span
                aria-hidden
                className={`w-5 h-5 shrink-0 rounded-full flex items-center justify-center transition ${
                  active ? "bg-brand-600" : "ring-[1.5px] ring-inset ring-gray-300"
                }`}
              >
                {active && <span className="w-2 h-2 rounded-full bg-white" />}
              </span>
              <span className="min-w-0">
                <span className={`block text-[15px] ${active ? "font-semibold text-gray-900" : "font-medium text-gray-800"}`}>{o.title}</span>
                {o.desc && <span className="block text-[13px] text-gray-500">{o.desc}</span>}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

// "Umiarkowana (3–4 treningi w tygodniu)" -> { title, desc }
export function splitLabel(label: string): { title: string; desc?: string } {
  const m = label.match(/^(.*?)\s*\((.*)\)$/);
  return m ? { title: m[1], desc: m[2] } : { title: label };
}

// ── Results ─────────────────────────────────────────────────────────────

export function ResultCard({ children }: { children: ReactNode }) {
  return <div className="card p-6 sm:p-8 animate-scale-in">{children}</div>;
}

// Big number with unit, label above, note below
export function BigStat({
  label,
  value,
  unit,
  note,
  tone = "text-gray-900",
  size = "lg",
}: {
  label: string;
  value: ReactNode;
  unit?: string;
  note?: ReactNode;
  tone?: string;
  size?: "lg" | "md";
}) {
  return (
    <div>
      <p className="text-[13px] font-medium text-gray-500">{label}</p>
      <p
        className={`mt-1 font-semibold leading-none tracking-[-0.04em] tabular-nums ${tone} ${
          size === "lg" ? "text-[52px] sm:text-[60px]" : "text-[34px] sm:text-[38px]"
        }`}
      >
        {value}
        {unit && <span className="ml-1.5 text-[17px] font-medium tracking-normal text-gray-500">{unit}</span>}
      </p>
      {note && <p className="mt-2 text-[14px] text-gray-500">{note}</p>}
    </div>
  );
}

// One row of a result breakdown (macro, deficit tier, measure)
export function ResultRow({
  title,
  sub,
  value,
  unit,
  valueSub,
  accent,
}: {
  title: ReactNode;
  sub?: ReactNode;
  value: ReactNode;
  unit?: string;
  valueSub?: ReactNode;
  accent?: string;
}) {
  return (
    <div className="flex items-center justify-between gap-4 py-3.5">
      <div className="min-w-0 flex items-center gap-3">
        {accent && <span aria-hidden className={`w-2.5 h-2.5 rounded-full shrink-0 ${accent}`} />}
        <div className="min-w-0">
          <p className="text-[15px] font-semibold text-gray-900">{title}</p>
          {sub && <p className="text-[13px] text-gray-500">{sub}</p>}
        </div>
      </div>
      <div className="text-right shrink-0">
        <p className="text-[22px] font-semibold leading-tight tracking-[-0.025em] tabular-nums text-gray-900">
          {value}
          {unit && <span className="ml-1 text-[14px] font-medium tracking-normal text-gray-500">{unit}</span>}
        </p>
        {valueSub && <p className="text-[12px] text-gray-500 tabular-nums">{valueSub}</p>}
      </div>
    </div>
  );
}

// Placeholder until the form is complete
export function EmptyResult({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-[28px] border-[1.5px] border-dashed border-gray-300 p-8 text-center">
      <span className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-gray-100 text-gray-500" aria-hidden>
        <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <rect x="5" y="3" width="14" height="18" rx="3" />
          <path d="M8.5 7.5h7M8.5 12h1M12 12h1M15.5 12h0M8.5 15.5h1M12 15.5h1M15.5 15.5h0" />
        </svg>
      </span>
      <p className="text-[15px] text-gray-500">{children}</p>
    </div>
  );
}

// ── Tables & FAQ ────────────────────────────────────────────────────────

export const TABLE = {
  wrap: "surface overflow-hidden",
  table: "w-full text-[14px] sm:text-[15px]",
  head: "text-left text-[13px] text-gray-500",
  th: "px-3 sm:px-5 py-3.5 font-medium",
  body: "divide-y divide-gray-200/70",
  td: "px-3 sm:px-5 py-3.5",
};

// Same accordion as the shopping-list FAQ. Answers stay in the DOM, so
// they remain indexable and match the FAQPage JSON-LD word for word.
export function ToolFaq({ items, title = "Częste pytania" }: { items: { q: string; a: string }[]; title?: string }) {
  return (
    <ToolSection title={title}>
      <div className="divide-y divide-gray-200 border-y border-gray-200">
        {items.map((f) => (
          <details key={f.q} className="group py-4">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 [&::-webkit-details-marker]:hidden">
              <h3 className="text-[17px] font-medium text-gray-900">{f.q}</h3>
              <span className="text-gray-400 text-[22px] leading-none transition-transform duration-300 group-open:rotate-45" aria-hidden>
                +
              </span>
            </summary>
            <p className="mt-3 text-[15px] leading-relaxed text-gray-600">{f.a}</p>
          </details>
        ))}
      </div>
    </ToolSection>
  );
}

// Toggleable filter chip (search facets, dinner picker, fridge suggestions).
// Active = dark pill; optional live result count; disabled when it would
// return nothing.
export function ToggleChip({
  active = false,
  disabled = false,
  count,
  onClick,
  children,
}: {
  active?: boolean;
  disabled?: boolean;
  count?: number;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={active}
      className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-[14px] font-medium transition duration-300 ease-apple disabled:opacity-35 disabled:cursor-not-allowed ${
        active ? "bg-gray-900 text-white" : "bg-white text-gray-800 ring-1 ring-inset ring-black/[0.08] hover:ring-black/20"
      }`}
    >
      {children}
      {count != null && (
        <span className={`tabular-nums text-[12px] ${active ? "text-white/60" : "text-gray-400"}`}>{count}</span>
      )}
    </button>
  );
}

// Labelled row of chips inside a filter panel
export function ChipRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
      <span className="text-[13px] font-medium text-gray-500 sm:w-20 sm:shrink-0">{label}</span>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}

// Centered status screen (newsletter confirm / unsubscribe / broken link)
const STATUS_ICONS = {
  success: { cls: "bg-emerald-50 text-emerald-600", path: "m5 12.5 4.5 4.5L19 7.5" },
  info: { cls: "bg-gray-100 text-gray-700", path: "M4 7.5h16v10H4zM4 8l8 5.5L20 8" },
  warning: { cls: "bg-brand-50 text-brand-700", path: "M12 8v5M12 16.5v.01M10.3 4.2 2.8 17.5A2 2 0 0 0 4.5 20.5h15a2 2 0 0 0 1.7-3L13.7 4.2a2 2 0 0 0-3.4 0Z" },
} as const;

export function StatusMessage({
  tone,
  title,
  children,
  actions,
}: {
  tone: keyof typeof STATUS_ICONS;
  title: string;
  children?: ReactNode;
  actions?: ReactNode;
}) {
  const icon = STATUS_ICONS[tone];
  return (
    <section className="min-h-[56vh] flex flex-col items-center justify-center text-center py-24 animate-fade-up">
      <span className={`mb-6 flex h-16 w-16 items-center justify-center rounded-full ${icon.cls}`} aria-hidden>
        <svg viewBox="0 0 24 24" className="w-7 h-7" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <path d={icon.path} />
        </svg>
      </span>
      <h1 className="text-[34px] md:text-[44px] font-semibold tracking-[-0.03em] leading-tight">{title}</h1>
      {children && <div className="mt-4 max-w-md text-[17px] leading-relaxed text-gray-500">{children}</div>}
      {actions && <div className="mt-9 flex flex-wrap items-center justify-center gap-3">{actions}</div>}
    </section>
  );
}
