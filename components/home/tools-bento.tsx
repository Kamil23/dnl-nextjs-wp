import Link from "next/link";
import Reveal from "../reveal";
import SectionHeader from "./section-header";

// "More than recipes": the interactive tools as an Apple-style feature
// bento. Big statement typography, one link each - internal links to the
// pages that convert best (calculator waitlist, dinner picker, fridge search).
const TOOLS = [
  {
    eyebrow: "Kalkulator kalorii",
    title: "Ile naprawdę potrzebujesz?",
    text: "Twoje zapotrzebowanie i makro w minutę, bez zakładania konta.",
    href: "/kalkulator-kalorii/",
    cta: "Policz teraz",
    tone: "bg-gray-900 text-white",
    big: true,
  },
  {
    eyebrow: "Co na obiad?",
    title: "Nie wiesz, co dziś zjeść?",
    text: "Losuj obiad z moich przepisów, aż trafisz w swój smak.",
    href: "/co-na-obiad/",
    cta: "Losuj obiad",
    tone: "bg-gradient-to-br from-brand-50 to-rose-50 text-gray-900",
  },
  {
    eyebrow: "Z lodówki",
    title: "Ugotuj z tego, co masz.",
    text: "Wpisz składniki, a podpowiem, co z nich zrobić.",
    href: "/z-lodowki/",
    cta: "Szukaj po składnikach",
    tone: "bg-gray-50 text-gray-900",
  },
];

export default function ToolsBento() {
  return (
    <section className="shell py-20 md:py-28">
      <SectionHeader title="Narzędzia, które liczą za Ciebie" lead="Darmowe, bez logowania." />
      <div className="mt-10 grid gap-4 md:grid-cols-2 md:grid-rows-2">
        {TOOLS.map((t, i) => (
          <Reveal key={t.href} delay={i * 90} className={t.big ? "md:row-span-2" : ""}>
            <Link
              href={t.href}
              className={`group relative overflow-hidden flex h-full flex-col justify-between rounded-[28px] p-8 md:p-10 transition duration-500 ease-apple hover:-translate-y-1 hover:shadow-lift ${t.tone} ${
                t.big ? "min-h-[320px] md:min-h-[480px]" : "min-h-[220px]"
              }`}
            >
              <div className="relative">
                <p className={`text-[13px] font-semibold uppercase tracking-[0.08em] ${t.big ? "text-brand-400" : "text-brand-600"}`}>
                  {t.eyebrow}
                </p>
                <h3
                  className={`mt-3 font-semibold tracking-[-0.03em] leading-[1.08] ${
                    t.big ? "text-[34px] md:text-[48px] text-white" : "text-[26px] md:text-[32px]"
                  }`}
                >
                  {t.title}
                </h3>
                <p className={`mt-3 max-w-sm text-[17px] leading-relaxed ${t.big ? "text-gray-400" : "text-gray-500"}`}>
                  {t.text}
                </p>
              </div>
              {t.big && <MacroRing />}
              <span
                className={`relative mt-8 inline-flex items-center gap-1 text-[15px] font-medium ${
                  t.big ? "text-white" : "text-brand-700"
                }`}
              >
                {t.cta}
                <span className="text-[1.2em] leading-none transition-transform duration-300 ease-apple group-hover:translate-x-1">›</span>
              </span>
            </Link>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

// Decorative macro split (protein / fat / carbs) drawn as a ring - pure
// ornament for the calculator card, hidden from assistive tech.
function MacroRing() {
  const r = 70;
  const c = 2 * Math.PI * r;
  const arcs = [
    { share: 0.3, color: "#FB8B46" },
    { share: 0.25, color: "#E2365B" },
    { share: 0.45, color: "#FFD3B3" },
  ];
  let offset = 0;
  return (
    <svg
      aria-hidden
      viewBox="0 0 180 180"
      className="pointer-events-none absolute -right-10 -bottom-10 md:right-8 md:bottom-8 w-56 h-56 md:w-64 md:h-64 opacity-90 transition-transform duration-[1200ms] ease-apple group-hover:rotate-12"
    >
      <circle cx="90" cy="90" r={r} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="18" />
      {arcs.map((a, i) => {
        const len = a.share * c - 6;
        const el = (
          <circle
            key={i}
            cx="90"
            cy="90"
            r={r}
            fill="none"
            stroke={a.color}
            strokeWidth="18"
            strokeLinecap="round"
            strokeDasharray={`${len} ${c - len}`}
            strokeDashoffset={-offset}
            transform="rotate(-90 90 90)"
          />
        );
        offset += a.share * c;
        return el;
      })}
    </svg>
  );
}
