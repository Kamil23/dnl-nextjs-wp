import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useIngredientChecks } from "./use-ingredient-checks";
import { track } from "../../lib/ga-events";
import { createPortal } from "react-dom";
import NewsletterSignup from "../newsletter-signup";
import { scaleIngredient } from "../../lib/quantity";
import { useWakeLock } from "../../lib/use-wake-lock";
import { stripEmoji } from "../../lib/strip-emoji";
import { ArrowRightIcon, CloseIcon, PlayIcon } from "../icons";
import { CheckCircle } from "../shopping-list/item-visuals";

// Fullscreen step-by-step cooking mode: one step per screen, big type,
// keyboard/tap/swipe navigation, auto wake lock and timers detected in step
// text ("gotować 6 minut" -> a live 6:00 countdown with a gong).
// Look: Apple-style full-screen sheet (iOS Timer / Fitness onboarding),
// readable from a metre away on a phone propped against a jar.

const EASE = "cubic-bezier(0.28, 0.11, 0.32, 1)"; // = ease-apple

function detectTimerSeconds(text: string): number | null {
  const m = text.match(/(\d+)\s*(godzin|godz)/i);
  const h = m ? parseInt(m[1], 10) : 0;
  const m2 = text.match(/(\d+)(?:\s*[-–]\s*\d+)?\s*min/i);
  const min = m2 ? parseInt(m2[1], 10) : 0;
  const total = h * 3600 + min * 60;
  return total >= 60 ? total : null;
}

function gong() {
  try {
    const ctx = new AudioContext();
    [0, 0.3, 0.6].forEach((delay) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = 880;
      gain.gain.setValueAtTime(0.4, ctx.currentTime + delay);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + delay + 0.25);
      osc.connect(gain).connect(ctx.destination);
      osc.start(ctx.currentTime + delay);
      osc.stop(ctx.currentTime + delay + 0.3);
    });
  } catch {}
}

// ── Small glyphs not in components/icons ─────────────────────────────────
function PauseGlyph({ className = "w-5 h-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden>
      <rect x="6.5" y="5" width="3.6" height="14" rx="1.2" />
      <rect x="13.9" y="5" width="3.6" height="14" rx="1.2" />
    </svg>
  );
}

function RestartGlyph({ className = "w-5 h-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
      <path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3" />
      <path d="M4.5 4.5v3.8h3.8" />
    </svg>
  );
}

function StarGlyph({ className = "w-8 h-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden>
      <path d="M12 3.2l2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 16.6l-5.2 2.8 1-5.9-4.3-4.1 5.9-.8L12 3.2z" />
    </svg>
  );
}

// iOS Timer-like control: ring shows time left, one tap starts / pauses,
// after the gong one tap starts the countdown again.
function Timer({ seconds }: { seconds: number }) {
  const [left, setLeft] = useState(seconds);
  const [running, setRunning] = useState(false);
  const done = left === 0;

  useEffect(() => {
    if (!running || done) return;
    const t = setInterval(() => {
      setLeft((s) => {
        if (s <= 1) {
          gong();
          setRunning(false);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [running, done]);

  const mm = Math.floor(left / 60);
  const ss = String(left % 60).padStart(2, "0");
  const started = running || left < seconds;
  const status = done ? "Czas minął!" : running ? "Odliczam" : started ? "Pauza" : "Minutnik";
  const action = done ? "Od nowa" : running ? "Pauza" : started ? "Wznów" : "Start";

  // Progress ring (r = 25 in a 56 px box)
  const C = 2 * Math.PI * 25;
  const frac = left / seconds;

  return (
    <button
      type="button"
      onClick={() => (done ? (setLeft(seconds), setRunning(true)) : setRunning(!running))}
      aria-label={`${status} ${mm}:${ss}. ${action}`}
      className={`mt-8 flex w-full items-center gap-4 rounded-3xl p-3 pr-5 text-left transition duration-300 ease-apple active:scale-[0.98] sm:w-auto sm:min-w-[340px] ${
        done ? "bg-emerald-50" : "bg-gray-50 hover:bg-gray-100"
      }`}
    >
      <span className="relative h-14 w-14 shrink-0">
        <svg viewBox="0 0 56 56" className="absolute inset-0 -rotate-90" aria-hidden>
          <circle cx="28" cy="28" r="25" fill="none" strokeWidth="3" className={done ? "stroke-emerald-200" : "stroke-gray-200"} />
          <circle
            cx="28"
            cy="28"
            r="25"
            fill="none"
            strokeWidth="3"
            strokeLinecap="round"
            strokeDasharray={C}
            strokeDashoffset={C * (1 - frac)}
            className="stroke-brand-600 transition-[stroke-dashoffset] duration-1000 ease-linear motion-reduce:transition-none"
          />
        </svg>
        <span
          className={`absolute inset-[7px] flex items-center justify-center rounded-full text-white transition-colors duration-300 ${
            done ? "bg-emerald-500 motion-safe:animate-pulse" : running ? "bg-gray-900" : "bg-brand-600"
          }`}
        >
          {done ? <RestartGlyph /> : running ? <PauseGlyph /> : <PlayIcon className="ml-0.5 h-5 w-5" />}
        </span>
      </span>
      <span className="min-w-0">
        <span
          className={`block text-[13px] font-semibold uppercase tracking-[0.08em] ${
            done ? "text-emerald-700" : "text-gray-500"
          }`}
          aria-live="polite"
        >
          {status}
        </span>
        <span className="mt-0.5 block text-[40px] font-semibold leading-none tracking-[-0.035em] tabular-nums text-gray-900">
          {mm}:{ss}
        </span>
      </span>
      <span className={`ml-auto text-[15px] font-medium ${done ? "text-emerald-700" : "text-gray-500"}`} aria-hidden>
        {action}
      </span>
    </button>
  );
}

export default function CookMode({ recipe, factor, onClose }) {
  const [idx, setIdx] = useState(-1); // -1 = ingredients screen, total = finish screen
  const steps = recipe.steps;
  const total = steps.length;
  const touch = useRef<{ x: number; y: number } | null>(null);
  const cookedTracked = useRef(false);
  const dialogRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const screenRef = useRef<HTMLDivElement>(null);
  const prevIdx = useRef(idx);
  // Ingredient check-off for this session (the card below keeps its own list)
  // same saved ticks as the ingredients card on the recipe page
  const { checked: have, toggle: toggleHave } = useIngredientChecks(recipe.slug);
  // Finish-screen rating: the warmest possible moment to ask (they just ate it)
  const [rated, setRated] = useState(false);
  const [rating, setRating] = useState(false);
  const [hover, setHover] = useState(0);

  async function rate(value: number) {
    setRating(true);
    try {
      await fetch("/api/oceny", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ recipeId: recipe.id, value }),
      });
      setRated(true);
      track("rating_given", { recipe_id: recipe.id, value, source: "cook-mode" });
    } catch {
      /* silent - the classic widget below the recipe still works */
    } finally {
      setRating(false);
    }
  }

  const next = useCallback(() => setIdx((i) => Math.min(i + 1, total)), [total]);
  const prev = useCallback(() => setIdx((i) => Math.max(i - 1, -1)), []);

  // Keyboard: arrows/space navigate, Esc exits, Tab stays inside the sheet.
  // Typing in a field (newsletter e-mail) keeps its own arrows and space.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      const tag = t?.tagName;
      const isInput = tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || !!t?.isContentEditable;
      const isTextField =
        isInput && !(tag === "INPUT" && ["checkbox", "radio"].includes((t as HTMLInputElement).type));

      if (e.key === "Escape") {
        onClose();
        return;
      }
      if (e.key === "Tab" && dialogRef.current) {
        const f = Array.from(
          dialogRef.current.querySelectorAll<HTMLElement>(
            'button:not([disabled]), a[href], input:not([disabled]):not([tabindex="-1"]), [tabindex]:not([tabindex="-1"])'
          )
        );
        if (!f.length) return;
        const first = f[0];
        const last = f[f.length - 1];
        const active = document.activeElement;
        if (e.shiftKey && (active === first || active === dialogRef.current)) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && (active === last || !dialogRef.current.contains(active))) {
          e.preventDefault();
          first.focus();
        }
        return;
      }
      if (isTextField) return;
      if (e.key === " " && isInput) return; // space toggles an ingredient checkbox
      if (e.key === "ArrowRight" || e.key === " ") {
        e.preventDefault();
        next();
      } else if (e.key === "ArrowLeft") prev();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [next, prev, onClose]);

  // Screen stays awake for the whole session (Wake Lock + video fallback)
  useWakeLock();

  useEffect(() => {
    document.body.style.overflow = "hidden";
    track("cook_mode_start", { recipe_id: recipe.id });
    // Focus the sheet on open, give focus back to the opener on close
    const opener = document.activeElement as HTMLElement | null;
    dialogRef.current?.focus({ preventScroll: true });
    return () => {
      document.body.style.overflow = "";
      opener?.focus?.({ preventScroll: true });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // North Star (strategia): dotarcie do ekranu finiszu liczymy jako "ugotowane"
  useEffect(() => {
    if (idx === total && !cookedTracked.current) {
      cookedTracked.current = true;
      track("cooked", { recipe_id: recipe.id });
    }
  }, [idx, total, recipe.id]);

  // Screen change: back to the top, then a short slide in the direction of travel
  useEffect(() => {
    const dir = Math.sign(idx - prevIdx.current);
    prevIdx.current = idx;
    scrollRef.current?.scrollTo({ top: 0 });
    const el = screenRef.current;
    if (!dir || !el?.animate) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    el.animate(
      [
        { opacity: 0, transform: `translateX(${dir * 28}px)` },
        { opacity: 1, transform: "translateX(0)" },
      ],
      { duration: 420, easing: EASE }
    );
  }, [idx]);

  const step = idx >= 0 && idx < total ? steps[idx] : null;
  const timerSeconds = useMemo(() => (step ? detectTimerSeconds(step.body) : null), [step]);
  const title = stripEmoji(recipe.title || "");
  const counter = idx === -1 ? "Składniki" : idx === total ? "Gotowe" : `Krok ${idx + 1} z ${total}`;
  const segments = [-1, ...steps.map((_, i) => i), total];

  // Portal to <body>: this component mounts inside the lg:sticky
  // ingredients column, and position:sticky creates a stacking context, so
  // z-[100] alone still painted under later siblings (the video iframe)
  return createPortal(
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label={`Tryb gotowania: ${title}`}
      tabIndex={-1}
      className="fixed inset-0 z-[100] flex flex-col bg-white text-gray-900 outline-none animate-fade-in motion-reduce:animate-none print:hidden"
      onTouchStart={(e) => (touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY })}
      onTouchEnd={(e) => {
        if (touch.current === null) return;
        const dx = e.changedTouches[0].clientX - touch.current.x;
        const dy = e.changedTouches[0].clientY - touch.current.y;
        touch.current = null;
        // Horizontal swipes only: a slanted scroll of a long list must not flip the step
        if (Math.abs(dx) < Math.abs(dy)) return;
        if (dx < -50) next();
        if (dx > 50) prev();
      }}
    >
      <div ref={scrollRef} className="flex flex-1 flex-col overflow-y-auto overscroll-contain">
        {/* ── Top bar: title, counter, close; progress segments under it ── */}
        <header className="glass sticky top-0 z-10 border-b border-black/[0.06] pt-[env(safe-area-inset-top)]">
          <div className="mx-auto flex w-full max-w-[720px] items-center gap-4 px-5 pt-3">
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13px] text-gray-500">{title}</p>
              <p className="text-[17px] font-semibold tracking-[-0.02em] tabular-nums" aria-live="polite">
                {counter}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Zamknij tryb gotowania (Esc)"
              title="Zamknij (Esc)"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gray-900/[0.06] text-gray-900 transition duration-300 ease-apple hover:bg-gray-900/10 active:scale-95"
            >
              <CloseIcon className="h-5 w-5" />
            </button>
          </div>
          <nav aria-label="Kroki" className="mx-auto flex w-full max-w-[720px] gap-1 px-5 pb-1 pt-1">
            {segments.map((i) => {
              const label = i === -1 ? "Składniki" : i === total ? "Koniec" : `Krok ${i + 1}`;
              return (
                <button
                  key={i}
                  type="button"
                  onClick={() => setIdx(i)}
                  aria-label={label}
                  aria-current={i === idx ? "step" : undefined}
                  className="group flex-1 py-2.5"
                >
                  <span className="block h-1 overflow-hidden rounded-full bg-gray-200 transition-colors group-hover:bg-gray-300">
                    <span
                      className={`block h-full origin-left rounded-full bg-brand-600 transition-transform duration-500 ease-apple motion-reduce:transition-none ${
                        i <= idx ? "scale-x-100" : "scale-x-0"
                      }`}
                    />
                  </span>
                </button>
              );
            })}
          </nav>
        </header>

        {/* ── Current screen ── */}
        <main className="flex flex-1 flex-col px-5 py-8 sm:px-8 md:py-12">
          <div ref={screenRef} className="mx-auto my-auto w-full max-w-[720px]">
            {idx === -1 && (
              <div>
                <p className="eyebrow mb-3">Zanim zaczniesz</p>
                <h2 className="text-[34px] font-semibold leading-[1.08] tracking-[-0.035em] md:text-[44px]">
                  Składniki
                </h2>
                <p className="mt-2 text-[17px] text-gray-500">Odhacz to, co masz już pod ręką.</p>
                <div className="surface mt-6 px-2 py-2 md:mt-8">
                  {recipe.ingredientGroups.map((group, gi) => (
                    <div key={gi}>
                      {group.title && (
                        <p className="px-3 pb-1 pt-4 text-[13px] font-semibold uppercase tracking-[0.08em] text-gray-500">
                          {group.title}
                        </p>
                      )}
                      <ul>
                        {group.items.map((item, ii) => {
                          const key = `${gi}-${ii}`;
                          const on = !!have[key];
                          return (
                            <li key={key}>
                              <label className="group flex cursor-pointer items-start gap-4 rounded-2xl px-3 py-3 transition hover:bg-white/70">
                                <input
                                  type="checkbox"
                                  checked={on}
                                  onChange={() => toggleHave(key)}
                                  className="peer sr-only"
                                />
                                <CheckCircle
                                  checked={on}
                                  className="mt-[4px] peer-focus-visible:ring-2 peer-focus-visible:ring-brand-500 peer-focus-visible:ring-offset-2"
                                />
                                <span
                                  className={`text-[20px] leading-[1.4] transition-colors duration-300 md:text-[22px] ${
                                    on ? "text-gray-400 line-through decoration-gray-300" : "text-gray-900"
                                  }`}
                                >
                                  {scaleIngredient(item, factor)}
                                </span>
                              </label>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  ))}
                </div>
                <p className="mt-6 text-center text-[15px] text-gray-500">
                  Przesuń / strzałka w prawo, aby zacząć
                </p>
              </div>
            )}

            {step && (
              <article>
                {step.image && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={step.image}
                    alt={step.title || `Krok ${idx + 1}`}
                    className="mb-6 max-h-[28vh] w-auto max-w-full rounded-3xl object-cover md:max-h-[32vh]"
                  />
                )}
                <div className="flex items-start gap-4">
                  <span
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-600 text-[20px] font-semibold tabular-nums text-white md:h-14 md:w-14 md:text-[24px]"
                    aria-hidden
                  >
                    {idx + 1}
                  </span>
                  {step.title ? (
                    <h2 className="min-w-0 pt-[6px] text-[26px] font-semibold leading-[1.15] tracking-[-0.03em] md:pt-[9px] md:text-[34px]">
                      {step.title}
                    </h2>
                  ) : (
                    <p className="eyebrow self-center">
                      Krok {idx + 1} z {total}
                    </p>
                  )}
                </div>
                <p
                  className="mt-5 text-[23px] leading-[1.45] tracking-[-0.015em] text-gray-900 sm:text-[26px] md:text-[30px] md:leading-[1.4]"
                >
                  {step.body}
                </p>
                {step.tip && (
                  <p className="mt-6 rounded-2xl bg-brand-50 px-5 py-4 text-[17px] leading-relaxed text-brand-900 md:text-[19px]">
                    <span className="font-semibold">Wskazówka: </span>
                    {step.tip}
                  </p>
                )}
                {timerSeconds && <Timer key={idx} seconds={timerSeconds} />}
              </article>
            )}

            {idx === total && (
              <div className="mx-auto max-w-md text-center">
                <span className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-brand-600 text-white shadow-glow motion-safe:animate-scale-in">
                  <svg viewBox="0 0 24 24" className="h-10 w-10" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                    <path d="m5 12.5 4.5 4.5L19 7.5" />
                  </svg>
                </span>
                <h2 className="mt-6 text-[44px] font-semibold leading-none tracking-[-0.04em] md:text-[56px]">
                  Smacznego!
                </h2>
                {rated ? (
                  <p className="mt-4 text-[19px] font-medium text-brand-700" aria-live="polite">
                    Dzięki za ocenę!
                  </p>
                ) : (
                  <>
                    <p className="mt-4 text-[19px] text-gray-500">Udało się? Oceń przepis:</p>
                    <div className="mt-3 flex justify-center gap-1" onMouseLeave={() => setHover(0)}>
                      {[1, 2, 3, 4, 5].map((v) => (
                        <button
                          key={v}
                          type="button"
                          onClick={() => rate(v)}
                          disabled={rating}
                          aria-label={`Oceń na ${v}`}
                          onMouseEnter={() => setHover(v)}
                          onFocus={() => setHover(v)}
                          onBlur={() => setHover(0)}
                          className={`flex h-12 w-12 items-center justify-center rounded-full transition duration-300 ease-apple hover:scale-110 active:scale-95 disabled:opacity-40 ${
                            hover >= v ? "text-brand-500" : "text-gray-300"
                          }`}
                        >
                          <StarGlyph className="h-9 w-9" />
                        </button>
                      ))}
                    </div>
                  </>
                )}
                <div className="mt-10 text-left">
                  <NewsletterSignup source="cook-mode" compact />
                </div>
              </div>
            )}
          </div>
        </main>

        {/* ── Bottom bar: big Wstecz / Dalej, safe-area aware; long steps scroll under it ── */}
        <footer className="glass sticky bottom-0 z-10 border-t border-black/[0.06] px-5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <div className="mx-auto grid w-full max-w-[720px] grid-cols-2 gap-3">
            <button
              type="button"
              onClick={prev}
              disabled={idx === -1}
              className="btn btn-secondary btn-lg h-14 w-full disabled:pointer-events-none disabled:opacity-40"
            >
              <ArrowRightIcon className="h-5 w-5 rotate-180" />
              Wstecz
            </button>
            {idx === total ? (
              <button type="button" onClick={onClose} className="btn btn-dark btn-lg h-14 w-full">
                Zamknij
              </button>
            ) : (
              <button type="button" onClick={next} className="btn btn-primary btn-lg h-14 w-full">
                {idx === -1 ? "Zaczynamy" : idx === total - 1 ? "Gotowe" : "Dalej"}
                <ArrowRightIcon className="h-5 w-5" />
              </button>
            )}
          </div>
        </footer>
      </div>
    </div>,
    document.body
  );
}
