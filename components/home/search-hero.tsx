import Link from "next/link";
import { useRouter } from "next/router";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import RecipeTile, { type RecipeTileData } from "../recipe-tile";
import { SearchIcon, CloseIcon } from "../icons";

// Focus-panel suggestions, steered by the market research: the highest-demand
// niches (high-protein - driven by the GLP-1 wave - and calorie-aware satiety)
// get top billing and point at STATIC collection pages, so they always work and
// never depend on the search engine being up.
const GOALS = [
  { label: "Co na obiad?", href: "/co-na-obiad/" },
  { label: "Z lodówki", href: "/z-lodowki/" },
  { label: "Wysokobiałkowe", href: "/kolekcje/wysokie-bialko/" },
  { label: "Sycące do 500 kcal", href: "/kolekcje/glp1/" },
];

// Dish ideas run a live search (typo-tolerant); kept to terms that return hits.
const IDEAS = ["owsianka", "sernik", "kurczak", "naleśniki"];

// Browse entry points - static category pages (also work without the engine).
const BROWSE = [
  { label: "Śniadania", path: "/kategoria/przepisy/sniadania/" },
  { label: "Obiad", path: "/kategoria/przepisy/obiad/" },
  { label: "Fit słodycze", path: "/kategoria/przepisy/fit-slodycze/" },
  { label: "Jednoporcjowe", path: "/kategoria/przepisy/jednoporcjowe/" },
];

// Instant search: typing renders a grid of big recipe tiles right under
// the box (the rest of the homepage steps aside via onActiveChange) -
// the user picks by photo instead of reading a dropdown.
// Default = the bare search pill for the homepage hero (the headline lives in
// HomeHero); `compact` = a self-contained band for recipe pages.
// `resultsTarget`: id of an element to portal the results grid into (the
// split hero keeps the box in a narrow column but shows results full width).
export default function SearchHero({
  onActiveChange,
  compact = false,
  resultsTarget,
  align = "center",
}: {
  onActiveChange?: (active: boolean) => void;
  compact?: boolean;
  resultsTarget?: string;
  align?: "center" | "left";
}) {
  const [portalEl, setPortalEl] = useState<HTMLElement | null>(null);
  useEffect(() => {
    if (resultsTarget) setPortalEl(document.getElementById(resultsTarget));
  }, [resultsTarget]);
  const router = useRouter();
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<RecipeTileData[]>([]);
  const [searching, setSearching] = useState(false);
  const [focused, setFocused] = useState(false);
  const latest = useRef("");

  const active = q.trim().length >= 2;
  // Show the idea panel only while the empty box has focus.
  const showIdeas = focused && !active;

  useEffect(() => {
    onActiveChange?.(active);
    if (!active) {
      setHits([]);
      return;
    }
    setSearching(true);
    const query = q.trim();
    latest.current = query;
    const t = setTimeout(async () => {
      try {
        const res = await fetch(`/api/szukaj/?q=${encodeURIComponent(query)}&limit=12`);
        const data = await res.json();
        // ignore responses that arrive after a newer query
        if (latest.current === query) setHits(data.hits ?? []);
      } catch {
      } finally {
        if (latest.current === query) setSearching(false);
      }
    }, 250);
    return () => clearTimeout(t);
  }, [q, active, onActiveChange]);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const query = q.trim();
    // Empty box → do nothing (stay on the page; the idea panel guides the
    // user). Only a real query goes to the full results page.
    if (query) router.push(`/szukaj/?q=${encodeURIComponent(query)}`);
  }

  const box = (
    <div className={`relative w-full max-w-[600px] text-left ${align === "center" ? "mx-auto" : ""}`}>
      <form
        onSubmit={submit}
        className={`flex items-center gap-2 rounded-full bg-white p-1.5 pl-5 ring-1 transition duration-300 ease-apple ${
          focused
            ? "ring-2 ring-brand-500 shadow-lift"
            : "ring-black/[0.08] shadow-card hover:shadow-lift"
        }`}
      >
        <SearchIcon className="w-5 h-5 text-gray-400 shrink-0" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onFocus={() => setFocused(true)}
          // delay so a click on a suggestion registers before the panel hides
          onBlur={() => setTimeout(() => setFocused(false), 150)}
          placeholder="Sernik, kurczak, śniadanie…"
          className="min-w-0 flex-1 bg-transparent py-2.5 text-[17px] text-gray-900 placeholder:text-gray-400 focus:outline-none"
          aria-label="Szukaj przepisu"
          enterKeyHint="search"
        />
        {active ? (
          <button
            type="button"
            onClick={() => setQ("")}
            className="w-11 h-11 inline-flex items-center justify-center rounded-full text-gray-500 hover:bg-gray-100 transition shrink-0"
            aria-label="Wyczyść wyszukiwanie"
          >
            <CloseIcon className="w-5 h-5" />
          </button>
        ) : (
          <button type="submit" className="btn btn-dark h-11 px-6 shrink-0">
            Szukaj
          </button>
        )}
      </form>

      {/* Idea panel floats over the content instead of pushing it down */}
      <div
        className={`absolute inset-x-0 top-full z-30 mt-3 origin-top rounded-3xl bg-white/95 backdrop-blur-xl p-5 shadow-lift ring-1 ring-black/[0.05] transition duration-300 ease-apple ${
          showIdeas ? "opacity-100 scale-100" : "opacity-0 scale-[0.98] pointer-events-none"
        }`}
        aria-hidden={!showIdeas}
      >
        <PanelLabel>Szukasz pod cel?</PanelLabel>
        <div className="flex flex-wrap gap-2 mb-5">
          {GOALS.map((g) => (
            <Link key={g.href} href={g.href} tabIndex={showIdeas ? 0 : -1} className="chip bg-brand-50 text-brand-800 hover:bg-brand-100">
              {g.label}
            </Link>
          ))}
        </div>
        <PanelLabel>Może na to masz ochotę?</PanelLabel>
        <div className="flex flex-wrap gap-2 mb-5">
          {IDEAS.map((s) => (
            <button
              key={s}
              type="button"
              tabIndex={showIdeas ? 0 : -1}
              onMouseDown={() => setQ(s)}
              className="chip bg-gray-50 text-gray-800 hover:bg-gray-100"
            >
              {s}
            </button>
          ))}
        </div>
        <PanelLabel>Albo przeglądaj</PanelLabel>
        <div className="flex flex-wrap gap-x-5 gap-y-1 text-[15px]">
          {BROWSE.map((c) => (
            <Link key={c.path} href={c.path} tabIndex={showIdeas ? 0 : -1} className="link-more">
              {c.label}
            </Link>
          ))}
        </div>
      </div>
    </div>
  );

  const results = active && (
    <section className={compact ? "mt-12 text-left" : "mt-16 mb-8 text-left"} aria-live="polite">
      <div className="flex items-baseline justify-between mb-8 flex-wrap gap-3">
        <h2 className="text-[28px] md:text-[32px] font-semibold tracking-[-0.025em]">
          {searching && hits.length === 0
            ? "Szukam…"
            : hits.length > 0
              ? `Wyniki dla „${q.trim()}”`
              : `Nic nie znalazłam dla „${q.trim()}”`}
        </h2>
        {hits.length > 0 && (
          <Link href={`/szukaj/?q=${encodeURIComponent(q.trim())}`} className="link-more">
            Filtry i wszystkie wyniki
          </Link>
        )}
      </div>

      {hits.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-10">
          {hits.map((h) => (
            <RecipeTile key={h.uri} recipe={h} />
          ))}
        </div>
      ) : (
        !searching && (
          <p className="text-[17px] text-gray-500">
            Spróbuj prościej, np. „sernik”, „kurczak”, „owsianka”. Literówki nie przeszkadzają.
          </p>
        )
      )}
    </section>
  );

  if (compact) {
    return (
      <section className="surface px-5 py-14 md:py-16 text-center">
        <h2 className="text-[28px] md:text-[40px] font-semibold tracking-[-0.03em] leading-tight mb-2">
          Szukasz czegoś innego?
        </h2>
        <p className="text-[17px] text-gray-500 mb-8">Ponad sto przepisów, każdy z kaloriami i makro.</p>
        {box}
        {results}
      </section>
    );
  }

  return (
    <>
      {box}
      {resultsTarget ? portalEl && results && createPortal(results, portalEl) : results}
    </>
  );
}

function PanelLabel({ children }: { children: React.ReactNode }) {
  return <p className="text-[12px] font-medium text-gray-500 mb-2.5">{children}</p>;
}
