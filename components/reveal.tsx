import { createElement, useEffect, useRef, type ReactNode } from "react";
import { isBackNav } from "../lib/back-nav";

// Łagodne „wjechanie” sekcji przy scrollu (fade + 32 px w górę), jak na
// apple.com. Ukrycie działa tylko z klasą .js na <html> (patrz index.css),
// więc boty i przeglądarki bez JS widzą treść od razu. Animuje się raz.
export default function Reveal({
  as = "div",
  delay = 0,
  className = "",
  children,
  id,
}: {
  as?: keyof JSX.IntrinsicElements;
  delay?: number;
  className?: string;
  children: ReactNode;
  id?: string;
}) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    // Back/forward: show the page as it was left, no entrance animation
    if (isBackNav()) {
      el.classList.add("reveal-instant", "is-visible");
      return;
    }
    if (typeof IntersectionObserver === "undefined") {
      el.classList.add("is-visible");
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            e.target.classList.add("is-visible");
            io.unobserve(e.target);
          }
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return createElement(
    as,
    {
      ref,
      id,
      className: `reveal ${className}`,
      style: delay ? ({ "--reveal-delay": `${delay}ms` } as React.CSSProperties) : undefined,
    },
    children
  );
}
