import { MutableRefObject, useEffect, useLayoutEffect, useRef } from "react";
import { osobaPlural, type ShoppingItem } from "../../lib/shopping-list-ops";

// Visual building blocks shared by the real list (ListEditor) and the
// homepage promo (ListPreview) - the promo must look and move exactly like
// the product, so both render from the same pieces.

// iOS Reminders-style round check
export function CheckCircle({ checked, className = "" }: { checked: boolean; className?: string }) {
  return (
    <span
      aria-hidden
      className={`w-[22px] h-[22px] shrink-0 rounded-full flex items-center justify-center transition duration-300 ease-apple ${
        checked ? "bg-brand-600" : "ring-[1.5px] ring-inset ring-gray-300 group-hover:ring-gray-400"
      } ${className}`}
    >
      {checked && (
        <svg viewBox="0 0 12 12" className="w-3 h-3 text-white" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="m2.5 6.2 2.3 2.3 4.7-5" />
        </svg>
      )}
    </span>
  );
}

// Title + optional "z przepisu" line; `recipeLink` renders the latter as a
// link (real list) or plain text (promo, where nothing is clickable)
export function ItemText({
  item,
  recipeLink,
}: {
  item: ShoppingItem;
  recipeLink?: (children: React.ReactNode) => React.ReactNode;
}) {
  const sub = item.recipe ? `z przepisu: ${item.recipe.title}` : null;
  return (
    <>
      <span
        className={`block text-[17px] leading-snug transition-colors duration-300 ${
          item.checked ? "text-gray-400 line-through decoration-gray-300" : "text-gray-900"
        }`}
      >
        {item.title}
      </span>
      {sub && (
        <span className={`block mt-0.5 text-[13px] truncate ${item.checked ? "text-gray-400" : "text-gray-500"}`}>
          {recipeLink ? recipeLink(sub) : sub}
        </span>
      )}
    </>
  );
}

// "Ktoś pisze…" - three dots in the row where the new item will land
export function TypingDots() {
  return (
    <div className="flex items-center gap-3 py-3" aria-label="Ktoś dodaje pozycję">
      <span className="w-[22px] h-[22px] rounded-full ring-[1.5px] ring-inset ring-gray-200 shrink-0" aria-hidden />
      <div className="flex gap-1">
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            style={{ animationDelay: `${i * 0.18}s` }}
            className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce"
          />
        ))}
      </div>
    </div>
  );
}

// Live status line under the title: who's here, how far the trip is, and
// whether changes made without signal are still waiting to be sent
export type SyncState = "offline" | "saving" | null;

export function ListStatus({
  online,
  total,
  checked,
  sync = null,
  queued = 0,
}: {
  online: number;
  total: number;
  checked: number;
  sync?: SyncState;
  queued?: number;
}) {
  return (
    <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[14px] text-gray-500" aria-live="polite">
      {sync === "offline" && (
        <span className="inline-flex items-center gap-1.5 font-medium text-gray-700">
          <span className="h-2 w-2 rounded-full bg-gray-400" aria-hidden />
          {queued > 0 ? "Bez zasięgu · zmiany wyślą się, gdy wróci" : "Bez zasięgu"}
        </span>
      )}
      {sync === "saving" && (
        <span className="inline-flex items-center gap-1.5 font-medium text-gray-700">
          <span className="h-2 w-2 rounded-full bg-brand-500 animate-pulse" aria-hidden />
          Zapisywanie…
        </span>
      )}
      {sync !== "offline" && online > 1 && (
        <span className="inline-flex items-center gap-1.5 font-medium text-emerald-600">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75 animate-ping" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
          </span>
          {online} {osobaPlural(online)} na liście
        </span>
      )}
      {total > 0 && (
        <span className="tabular-nums">
          {checked > 0 ? `${checked} z ${total} w koszyku` : `${total} ${total === 1 ? "pozycja" : total < 5 ? "pozycje" : "pozycji"}`}
        </span>
      )}
    </p>
  );
}

export function AllDoneBanner() {
  return (
    <div className="rounded-2xl bg-emerald-50 text-emerald-700 text-[15px] font-semibold text-center py-3 px-4 mb-2 animate-scale-in">
      Wszystko w koszyku!
    </div>
  );
}

// FLIP animation for the two lists: on each change, fly every [data-flip-id]
// row from where it was to where it landed. Rects are read BEFORE any animation
// starts (so they're clean layout positions, untouched by a running transform)
// and stored for the next diff. `skip` suppresses one pass (drag drops, which
// @hello-pangea/dnd already animates itself).
const useIsomorphicLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;

export function useFlip<T extends HTMLElement = HTMLDivElement>(dep: unknown, skip?: MutableRefObject<boolean>) {
  const ref = useRef<T>(null);
  const prev = useRef<Map<string, { left: number; top: number }>>(new Map());
  useIsomorphicLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const nodes = Array.from(el.querySelectorAll<HTMLElement>("[data-flip-id]"));
    // Positions relative to the list itself, not the viewport - otherwise a
    // scroll between two changes reads as movement and every row flies
    const box = el.getBoundingClientRect();
    const rects = new Map<string, { left: number; top: number }>();
    for (const n of nodes) {
      const r = n.getBoundingClientRect();
      rects.set(n.dataset.flipId!, { left: r.left - box.left, top: r.top - box.top });
    }

    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    // Inside a CSS-scaled container (the promo phones) screen pixels !=
    // layout pixels - divide the delta back into the element's own space
    const scale = el.offsetWidth ? box.width / el.offsetWidth : 1;
    if (!skip?.current && !reduce) {
      for (const n of nodes) {
        const id = n.dataset.flipId!;
        const old = prev.current.get(id);
        const rect = rects.get(id)!;
        if (!old) continue;
        const dx = (old.left - rect.left) / scale;
        const dy = (old.top - rect.top) / scale;
        if (Math.abs(dx) > 1 || Math.abs(dy) > 1) {
          n.animate(
            [{ transform: `translate(${dx}px, ${dy}px)` }, { transform: "translate(0, 0)" }],
            { duration: 420, easing: "cubic-bezier(0.28, 0.11, 0.32, 1)" }
          );
        }
      }
    }
    if (skip) skip.current = false;
    prev.current = rects;
  }, [dep]);
  return ref;
}
