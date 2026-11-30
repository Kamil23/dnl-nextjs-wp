import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronRightIcon } from "../icons";

// Horizontal snap carousel in the apple.com "Get to know" style: the track
// bleeds to the viewport edge but its first card lines up with the page
// grid; round grey arrow buttons sit under the track on the right.
export default function Carousel({
  children,
  label,
  dark = false,
}: {
  children: ReactNode;
  label: string;
  dark?: boolean;
}) {
  const track = useRef<HTMLDivElement>(null);
  const [edge, setEdge] = useState({ start: true, end: false });

  const update = useCallback(() => {
    const el = track.current;
    if (!el) return;
    setEdge({
      start: el.scrollLeft < 8,
      end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 8,
    });
  }, []);

  useEffect(() => {
    update();
    const el = track.current;
    if (!el) return;
    el.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      el.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [update]);

  const scrollBy = (dir: 1 | -1) => {
    const el = track.current;
    if (!el) return;
    el.scrollBy({ left: dir * Math.max(el.clientWidth * 0.8, 280), behavior: "smooth" });
  };

  const btn = dark
    ? "bg-white/10 text-white hover:bg-white/20 disabled:opacity-30"
    : "bg-gray-900/[0.06] text-gray-700 hover:bg-gray-900/10 disabled:opacity-40";

  return (
    <div>
      <div
        ref={track}
        role="region"
        aria-label={label}
        className="no-scrollbar flex gap-4 md:gap-5 overflow-x-auto snap-x snap-mandatory scroll-smooth pb-2
          [scroll-padding-inline:max(1.25rem,calc((100vw-1200px)/2+2rem))]
          px-[max(1.25rem,calc((100vw-1200px)/2+2rem))]"
      >
        {children}
      </div>
      <div className="shell mt-6 hidden md:flex justify-end gap-3">
        <button
          type="button"
          onClick={() => scrollBy(-1)}
          disabled={edge.start}
          className={`w-9 h-9 rounded-full inline-flex items-center justify-center transition ${btn}`}
          aria-label="Przewiń w lewo"
        >
          <ChevronRightIcon className="w-4 h-4 rotate-180" />
        </button>
        <button
          type="button"
          onClick={() => scrollBy(1)}
          disabled={edge.end}
          className={`w-9 h-9 rounded-full inline-flex items-center justify-center transition ${btn}`}
          aria-label="Przewiń w prawo"
        >
          <ChevronRightIcon className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
