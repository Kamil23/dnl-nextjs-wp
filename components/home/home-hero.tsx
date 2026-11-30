import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { isBackNav } from "../../lib/back-nav";
import { AUTHOR_AVATAR_URL, SITE_TITLE, SITE_DESCRIPTION } from "../../lib/constants";
import { mediaSrc } from "../../lib/seo";
import SearchHero from "./search-hero";

type Shot = { title: string; uri: string; image: string; isNew?: boolean };

const POPULAR = ["sernik", "owsianka", "kurczak", "naleśniki"];

// Glue the last words with no-break spaces so the tagline breaks as
// "Jak jeść / i nie zwariować?" instead of leaving an orphan
function keepLastWords(s: string, n: number) {
  const w = s.split(" ");
  return w.length <= n ? s : `${w.slice(0, -n).join(" ")} ${w.slice(-n).join("\u00a0")}`;
}

// Rounded down to tens so the claim never overstates
function recipeCountLabel(n: number) {
  return n >= 20 ? `Ponad ${Math.floor(n / 10) * 10}` : "Proste";
}

// Homepage hero, editorial split: a real person's byline, a two-tone display
// H1 (brand + tagline - the old site's H1/H2, so the SEO signal stays), the
// instant search on the left; a mosaic of real recipe photos on the right
// whose tiles slowly cross-fade through the latest dishes.
export default function HomeHero({
  shots,
  recipeCount,
  onSearchActive,
}: {
  shots: Shot[];
  recipeCount: number;
  onSearchActive: (active: boolean) => void;
}) {
  // Coming back from a recipe: the hero is already "there", don't animate it in
  const [enter] = useState(() => !isBackNav());

  // Three tiles, each cycling through its own slice of photos; the newest
  // recipe opens the big tile
  const groups = [0, 1, 2].map((g) => shots.filter((_, i) => i % 3 === g)).filter((g) => g.length > 0);

  return (
    <section className="shell pt-10 md:pt-16 lg:pt-20">
      {/* minmax(0,1fr): the single phone column may never grow past the screen
          (an unbreakable tagline used to push the whole hero 6 px to the right) */}
      <div className="grid grid-cols-[minmax(0,1fr)] lg:grid-cols-[1fr_1.05fr] gap-12 lg:gap-16 items-center">
        <div className={`text-center lg:text-left ${enter ? "animate-fade-up" : ""}`}>
          <Link href="/autor/roksana/" className="group inline-flex items-center gap-3">
            <span className="relative w-10 h-10 shrink-0">
              <Image
                src={AUTHOR_AVATAR_URL}
                alt=""
                fill
                sizes="40px"
                className="rounded-full object-cover"
                priority
              />
            </span>
            <span className="text-[14px] leading-tight">
              <span className="block text-left font-semibold text-gray-900 group-hover:text-brand-700 transition-colors">
                Roksana Cieplicka
              </span>
              <span className="block text-gray-500 text-left">autorka przepisów · @roksanacieplicka</span>
            </span>
          </Link>

          <h1 className="mt-8 text-[clamp(34px,10.6vw,44px)] sm:text-[60px] lg:text-[68px] font-semibold leading-[1.02] tracking-[-0.042em]">
            {/* explicit space: the spans are blocks visually, but the H1's text
                must read "Dieta na luzie. Jak jeść…", not "luzie.Jak" */}
            <span className="block text-gray-900">{`${SITE_TITLE}.`}</span>{" "}
            <span className="block text-gray-400">{keepLastWords(SITE_DESCRIPTION, 3)}</span>
          </h1>

          <p className="mt-6 max-w-[30rem] mx-auto lg:mx-0 text-[17px] md:text-[19px] leading-relaxed text-gray-600">
            {recipeCountLabel(recipeCount)} przepisów z mojej kuchni, każdy z kaloriami i makro na porcję.
            Bez liczenia na siłę.
          </p>

          <div className="relative z-20 mt-9 max-w-[34rem] mx-auto lg:mx-0">
            <SearchHero onActiveChange={onSearchActive} resultsTarget="hero-search-results" />
          </div>

          <p className="mt-4 text-[14px] text-gray-500">
            Często szukane:{" "}
            {POPULAR.map((q, i) => (
              <span key={q}>
                {i > 0 && ", "}
                <Link
                  href={`/szukaj/?q=${encodeURIComponent(q)}`}
                  className="text-gray-900 underline decoration-gray-300 underline-offset-[3px] hover:decoration-gray-900 transition-colors"
                >
                  {q}
                </Link>
              </span>
            ))}
          </p>
        </div>

        {groups.length === 3 && (
          <div className={`grid grid-cols-2 grid-rows-2 gap-3 md:gap-4 h-[380px] sm:h-[480px] lg:h-[580px] ${enter ? "animate-fade-in" : ""}`}>
            <CrossfadeTile shots={groups[0]} offset={0} className="row-span-2" priority sizes="(max-width: 1024px) 50vw, 330px" />
            <CrossfadeTile shots={groups[1]} offset={1600} priority sizes="(max-width: 1024px) 50vw, 330px" />
            <CrossfadeTile shots={groups[2]} offset={3200} priority sizes="(max-width: 1024px) 50vw, 330px" />
          </div>
        )}
      </div>

      {/* Instant-search results render here, full width under the hero */}
      <div id="hero-search-results" />
    </section>
  );
}

// One mosaic tile: stacked photos, the active one fades in every ~5 s. The
// caption names (and links) the dish currently on screen.
function CrossfadeTile({
  shots,
  offset,
  className = "",
  priority = false,
  sizes,
}: {
  shots: Shot[];
  offset: number;
  className?: string;
  priority?: boolean;
  sizes: string;
}) {
  const [active, setActive] = useState(0);
  // Frames that may be in the DOM: the visible one + the next (preloaded
  // for the fade). The rest of the 9 photos never download up front.
  const [loaded, setLoaded] = useState(() => new Set([0, 1 % shots.length]));

  useEffect(() => {
    if (shots.length < 2) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let start: ReturnType<typeof setTimeout>;
    let interval: ReturnType<typeof setInterval>;
    const advance = () =>
      setActive((a) => {
        const next = (a + 1) % shots.length;
        setLoaded((l) => new Set(l).add(next).add((next + 1) % shots.length));
        return next;
      });
    // Start rotating only after the first interaction: Chrome finalizes LCP
    // at the first input/scroll, so photos fading in before that would each
    // become a new, later LCP candidate (measured: 2.5 s -> 7 s on mobile).
    const begin = () => {
      cleanupListeners();
      start = setTimeout(() => {
        advance();
        interval = setInterval(advance, 5200);
      }, 1800 + offset);
    };
    const events = ["scroll", "pointermove", "pointerdown", "keydown", "touchstart"] as const;
    const cleanupListeners = () => events.forEach((e) => window.removeEventListener(e, begin));
    events.forEach((e) => window.addEventListener(e, begin, { once: true, passive: true }));
    return () => {
      cleanupListeners();
      clearTimeout(start);
      clearInterval(interval);
    };
  }, [shots.length, offset]);

  const current = shots[active];
  return (
    <Link
      href={current.uri}
      className={`group relative block overflow-hidden rounded-[24px] md:rounded-[28px] bg-gray-100 ${className}`}
      aria-label={current.title}
    >
      {shots.map((s, i) =>
        loaded.has(i) ? (
        <Image
          key={s.uri}
          src={mediaSrc(s.image)}
          alt={i === active ? s.title : ""}
          fill
          priority={priority && i === 0}
          sizes={sizes}
          className={`object-cover transition-[opacity,transform] duration-[1400ms] ease-apple ${
            i === active ? "opacity-100 scale-100" : "opacity-0 scale-[1.04]"
          } group-hover:scale-[1.03]`}
        />
        ) : null
      )}
      <span className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/45 to-transparent" />
      {current.isNew && (
        <span key={`new-${current.uri}`} className="chip-glass absolute top-3 left-3 md:top-4 md:left-4 animate-fade-in">
          Nowość
        </span>
      )}
      <span
        key={current.uri}
        className="absolute left-3 right-3 bottom-3 md:left-4 md:bottom-4 text-[13px] md:text-[14px] font-semibold leading-snug text-white animate-fade-in line-clamp-2"
        // the photo cross-fades over 1.4 s: show the new caption halfway through
        style={{ animationDelay: active ? "700ms" : "0ms" }}
      >
        {current.title}
      </span>
    </Link>
  );
}
