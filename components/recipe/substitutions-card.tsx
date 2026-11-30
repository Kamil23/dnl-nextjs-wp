// "Czym zastąpić?" na stronie przepisu. Dostaje wyłącznie zaakceptowane
// zamienniki (filtrowanie po stronie serwera: listApprovedSubstitutions).
// Płaska lista bez rozwijania, więc bez eventu analytics (treść widoczna
// od razu także dla Google).

export type SubstitutionItem = {
  ingredientText: string;
  substitute: string;
  effect: string | null;
  kcalDelta: number | null;
};

export default function SubstitutionsCard({ items }: { items: SubstitutionItem[] }) {
  if (!items || items.length === 0) return null;

  return (
    <div className="card p-6 md:p-8 mt-4">
      <div className="flex items-baseline justify-between gap-3 mb-5">
        <h2 className="text-[24px] font-semibold tracking-[-0.025em]">Czym zastąpić?</h2>
        <p className="text-[13px] text-gray-500">sprawdzone zamiany</p>
      </div>
      <ul className="divide-y divide-gray-100">
        {items.map((it, idx) => (
          <li key={`${it.ingredientText}-${idx}`} className="py-3.5 first:pt-0 last:pb-0">
            <div className="flex items-start justify-between gap-3">
              <p className="min-w-0 text-[15px] text-gray-800">
                <span className="font-semibold">{it.ingredientText}</span>
                <span className="mx-1.5 text-gray-300">→</span>
                <span className="font-semibold">{it.substitute}</span>
              </p>
              <KcalBadge delta={it.kcalDelta} />
            </div>
            {it.effect && <p className="mt-1 text-[13px] text-gray-500">{it.effect}</p>}
          </li>
        ))}
      </ul>
    </div>
  );
}

function KcalBadge({ delta }: { delta: number | null }) {
  const d = delta ?? 0;
  const cls =
    d > 0
      ? "bg-brand-50 text-brand-700"
      : d < 0
        ? "bg-emerald-50 text-emerald-700"
        : "bg-gray-50 text-gray-400";
  const label = d > 0 ? `+${d} kcal` : d < 0 ? `${d} kcal` : "±0";
  return (
    <span
      title="Orientacyjna zmiana kalorii na porcję"
      className={`shrink-0 whitespace-nowrap rounded-full px-2.5 py-1 text-[12px] font-medium tabular-nums ${cls}`}
    >
      {label}
    </span>
  );
}
