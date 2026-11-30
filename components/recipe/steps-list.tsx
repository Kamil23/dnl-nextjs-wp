import { useState } from "react";

// Numbered preparation steps; tapping a number marks the step as done.
export default function StepsList({ steps }) {
  const [done, setDone] = useState<Record<number, boolean>>({});

  return (
    <div className="print-recipe">
      <h2 className="text-[24px] md:text-[28px] font-semibold tracking-[-0.025em] mb-2">Przygotowanie</h2>
      <p className="text-[14px] text-gray-500 mb-6 print:hidden">Stuknij numer, żeby odhaczyć krok.</p>
      <ol className="divide-y divide-gray-100">
        {steps.map((step, i) => (
          <li
            key={i}
            id={`krok-${i + 1}`}
            className={`scroll-mt-24 py-6 first:pt-0 transition-opacity duration-500 ${done[i] ? "opacity-50" : ""}`}
          >
            <div className="flex gap-5">
              <button
                onClick={() => setDone((d) => ({ ...d, [i]: !d[i] }))}
                className={`shrink-0 w-10 h-10 rounded-full text-[15px] font-semibold flex items-center justify-center transition duration-300 ease-apple tabular-nums ${
                  done[i]
                    ? "bg-brand-600 text-white"
                    : "bg-gray-100 text-gray-900 hover:bg-gray-900 hover:text-white"
                }`}
                aria-label={done[i] ? `Krok ${i + 1} - zrobiony` : `Oznacz krok ${i + 1} jako zrobiony`}
              >
                {done[i] ? "✓" : i + 1}
              </button>
              <div className="pt-1.5 min-w-0">
                {step.title && (
                  <h3 className="text-[19px] font-semibold tracking-[-0.02em] text-gray-900 mb-1.5">{step.title}</h3>
                )}
                <p className={`text-[17px] leading-[1.6] ${done[i] ? "text-gray-400 line-through decoration-gray-300" : "text-gray-700"}`}>
                  {step.body}
                </p>
                {step.image && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={step.image}
                    alt={step.title || `Krok ${i + 1}`}
                    loading="lazy"
                    className="mt-4 rounded-[20px] max-h-80 w-auto"
                  />
                )}
                {step.tip && (
                  <p className="mt-4 text-[15px] leading-relaxed bg-brand-50 text-brand-900 rounded-2xl px-4 py-3">
                    <span className="font-semibold">Wskazówka: </span>
                    {step.tip}
                  </p>
                )}
              </div>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
