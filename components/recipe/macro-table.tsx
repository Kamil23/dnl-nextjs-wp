// Nutrition per portion as a quiet spec grid: big numbers, small labels.
export default function MacroTable({ recipe }) {
  const rows = [
    recipe.kcal && { label: "Kalorie", value: recipe.kcal, unit: "kcal" },
    recipe.protein && { label: "Białko", value: recipe.protein, unit: "g" },
    recipe.fat && { label: "Tłuszcz", value: recipe.fat, unit: "g" },
    recipe.carbs && { label: "Węglowodany", value: recipe.carbs, unit: "g" },
  ].filter(Boolean);

  if (rows.length === 0) return null;

  return (
    <div className="surface p-6 md:p-8 mt-10">
      <div className="flex items-baseline justify-between gap-3 mb-6">
        <h2 className="text-[24px] font-semibold tracking-[-0.025em]">Wartości odżywcze</h2>
        <p className="text-[13px] text-gray-500">na porcję</p>
      </div>
      <dl className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {rows.map((r) => (
          <div key={r.label} className="flex flex-col-reverse rounded-2xl bg-white px-4 py-4">
            <dt className="mt-1.5 text-[13px] text-gray-500">{r.label}</dt>
            <dd className="text-[26px] font-semibold leading-none tracking-[-0.03em] text-gray-900 tabular-nums">
              {r.value}
              <span className="ml-1 text-[14px] font-medium tracking-normal text-gray-500">{r.unit}</span>
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
