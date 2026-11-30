import Link from "next/link";
import { useRouter } from "next/router";
import { useEffect, useRef, useState } from "react";
import { SITE_TITLE, SAVED_EVENT } from "../lib/constants";
import { itemCount, SHOPPING_EVENT } from "../lib/shopping-list";
import { BagIcon, CloseIcon, HeartIcon, MenuIcon, SearchIcon } from "./icons";
import { CATEGORIES } from "../lib/enum";

// Downloads has no content worth surfacing - hidden until there is a plan for it
const HIDDEN_MENU_IDS: string[] = [CATEGORIES.DOWNLOADS];
// "Zapisane" lives in the icon cluster (heart + count), not in the text links
const ICON_PATHS = new Set(["/moje-przepisy/"]);

// Second column of the "Przepisy" flyout: intent-driven entry points (the
// highest-demand niches from the market research) and everyday tools.
const FLYOUT_GOALS = [
  { label: "Wysokobiałkowe", href: "/kolekcje/wysokie-bialko/" },
  { label: "Sycące do 500 kcal", href: "/kolekcje/glp1/" },
  { label: "Co na obiad?", href: "/co-na-obiad/" },
  { label: "Z lodówki", href: "/z-lodowki/" },
];
const FLYOUT_TOOLS = [
  { label: "Kalkulator kalorii", href: "/kalkulator-kalorii/" },
  { label: "Kalkulator makro", href: "/kalkulator-makro/" },
  { label: "Konwerter miar", href: "/konwerter/" },
  { label: "Lista zakupów", href: "/lista-zakupow/" },
];

type MenuNode = {
  id: string;
  label: string;
  path: string;
  parentId: string | null;
  childItems?: { edges: { node: MenuNode }[] };
};

// Apple-style global nav: a 52 px frosted bar that stays on top, wordmark
// left, quiet text links centered, icon actions right. "Przepisy" opens a
// full-width flyout with big category links; on mobile a full-screen sheet.
export default function Intro({ menu }) {
  const { asPath, events } = useRouter();
  const [scrolled, setScrolled] = useState(false);
  const [flyout, setFlyout] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const closeTimer = useRef<ReturnType<typeof setTimeout>>();

  const items: MenuNode[] = (menu ?? [])
    .map((e) => e.node)
    .filter((n) => !n.parentId && !HIDDEN_MENU_IDS.includes(n.id));
  const textLinks = items.filter((n) => !ICON_PATHS.has(n.path));
  const recipes = items.find((n) => n.childItems?.edges?.length);
  const categories = recipes?.childItems?.edges.map((e) => e.node) ?? [];

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Close every overlay on navigation and on Escape
  useEffect(() => {
    const close = () => {
      setFlyout(false);
      setMobileOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    events.on("routeChangeStart", close);
    document.addEventListener("keydown", onKey);
    return () => {
      events.off("routeChangeStart", close);
      document.removeEventListener("keydown", onKey);
    };
  }, [events]);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  const openFlyout = () => {
    clearTimeout(closeTimer.current);
    setFlyout(true);
  };
  const scheduleClose = () => {
    clearTimeout(closeTimer.current);
    closeTimer.current = setTimeout(() => setFlyout(false), 160);
  };

  const isActive = (path: string) => path !== "/" && asPath.startsWith(path);
  const solid = scrolled || flyout || mobileOpen;

  return (
    <>
      <header
        className={`sticky top-0 z-50 print:hidden transition-[background-color,box-shadow] duration-500 ease-apple ${
          solid ? "glass shadow-[0_1px_0_rgba(0,0,0,0.06)]" : "bg-white/0"
        }`}
        onMouseLeave={scheduleClose}
      >
        <nav className="shell flex h-[52px] items-center justify-between gap-3 sm:gap-6" aria-label="Główna nawigacja">
          <Link
            href="/"
            className="shrink-0 text-[19px] font-semibold tracking-[-0.03em] text-gray-900"
            aria-label={`${SITE_TITLE} - strona główna`}
          >
            dieta na luzie
          </Link>

          <ul className="hidden lg:flex items-center gap-1 text-[13px]">
            {textLinks.map((n) => {
              const hasFlyout = n.id === recipes?.id;
              return (
                <li key={n.id} onMouseEnter={hasFlyout ? openFlyout : () => setFlyout(false)}>
                  <Link
                    href={n.path}
                    onFocus={hasFlyout ? openFlyout : undefined}
                    aria-expanded={hasFlyout ? flyout : undefined}
                    className={`rounded-full px-3 py-1.5 transition-colors duration-300 ${
                      isActive(n.path) || (hasFlyout && flyout)
                        ? "text-gray-900"
                        : "text-gray-600 hover:text-gray-900"
                    }`}
                  >
                    {n.label}
                  </Link>
                </li>
              );
            })}
          </ul>

          <div className="flex items-center gap-0.5 -mr-2" onMouseEnter={() => setFlyout(false)}>
            <IconLink href="/szukaj/" label="Szukaj przepisu">
              <SearchIcon className="w-[19px] h-[19px]" />
            </IconLink>
            <SavedLink />
            <ShoppingLink />
            <button
              type="button"
              onClick={() => setMobileOpen((o) => !o)}
              className="lg:hidden w-10 h-10 inline-flex items-center justify-center rounded-full text-gray-800 hover:bg-gray-900/5 transition"
              aria-label={mobileOpen ? "Zamknij menu" : "Otwórz menu"}
              aria-expanded={mobileOpen}
            >
              {mobileOpen ? <CloseIcon className="w-5 h-5" /> : <MenuIcon className="w-5 h-5" />}
            </button>
          </div>
        </nav>

        {/* Desktop flyout */}
        <div
          className={`hidden lg:block absolute inset-x-0 top-full overflow-hidden bg-white/95 backdrop-blur-xl transition-[max-height,opacity] duration-500 ease-apple ${
            flyout ? "max-h-[420px] opacity-100" : "max-h-0 opacity-0 pointer-events-none"
          }`}
          onMouseEnter={openFlyout}
        >
          <div className="shell grid grid-cols-[1.3fr_1fr_1fr] gap-12 pt-8 pb-12">
            <FlyoutColumn title="Kategorie" big>
              {recipes && (
                <FlyoutLink href={recipes.path} big>
                  Wszystkie przepisy
                </FlyoutLink>
              )}
              {categories.map((c) => (
                <FlyoutLink key={c.id} href={c.path} big>
                  {c.label}
                </FlyoutLink>
              ))}
            </FlyoutColumn>
            <FlyoutColumn title="Pod cel">
              {FLYOUT_GOALS.map((g) => (
                <FlyoutLink key={g.href} href={g.href}>
                  {g.label}
                </FlyoutLink>
              ))}
            </FlyoutColumn>
            <FlyoutColumn title="Narzędzia">
              {FLYOUT_TOOLS.map((g) => (
                <FlyoutLink key={g.href} href={g.href}>
                  {g.label}
                </FlyoutLink>
              ))}
            </FlyoutColumn>
          </div>
        </div>

      </header>

      {/* Mobile sheet - outside <header>: its backdrop-filter would become the
          containing block of this fixed layer and collapse it to 52 px */}
      <div
        className={`lg:hidden fixed inset-x-0 top-[52px] bottom-0 z-40 bg-white transition-[opacity,visibility] duration-300 ${
          mobileOpen ? "opacity-100 visible" : "opacity-0 invisible"
        }`}
      >
        <div className="shell h-full overflow-y-auto pt-6 pb-16">
          <ul className="space-y-1">
            {textLinks.map((n, i) => (
              <li
                key={n.id}
                className={`transition duration-500 ease-apple ${
                  mobileOpen ? "opacity-100 translate-y-0" : "opacity-0 -translate-y-2"
                }`}
                style={{ transitionDelay: mobileOpen ? `${60 + i * 35}ms` : "0ms" }}
              >
                <Link
                  href={n.path}
                  className="block py-2 text-[28px] font-semibold tracking-[-0.025em] text-gray-900"
                >
                  {n.label}
                </Link>
              </li>
            ))}
          </ul>
          {categories.length > 0 && (
            <div
              className={`mt-8 transition duration-500 ease-apple ${mobileOpen ? "opacity-100" : "opacity-0"}`}
              style={{ transitionDelay: mobileOpen ? "320ms" : "0ms" }}
            >
              <p className="text-[12px] font-medium uppercase tracking-[0.08em] text-gray-500 mb-3">Kategorie</p>
              <div className="flex flex-wrap gap-2">
                {categories.map((c) => (
                  <Link key={c.id} href={c.path} className="chip bg-gray-50 text-gray-800">
                    {c.label}
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Page dim behind the desktop flyout */}
      <div
        aria-hidden
        className={`hidden lg:block fixed inset-0 z-40 bg-white/40 backdrop-blur-[6px] transition-opacity duration-500 ${
          flyout ? "opacity-100" : "opacity-0 pointer-events-none"
        }`}
        onMouseEnter={scheduleClose}
      />
    </>
  );
}

function FlyoutColumn({ title, big = false, children }) {
  return (
    <div>
      <p className="text-[12px] text-gray-500 mb-3">{title}</p>
      <ul className={big ? "space-y-1.5" : "space-y-2"}>{children}</ul>
    </div>
  );
}

function FlyoutLink({ href, big = false, children }) {
  return (
    <li>
      <Link
        href={href}
        className={
          big
            ? "text-[24px] font-semibold tracking-[-0.022em] text-gray-900 hover:text-brand-600 transition-colors"
            : "text-[14px] font-medium text-gray-700 hover:text-brand-600 transition-colors"
        }
      >
        {children}
      </Link>
    </li>
  );
}

function IconLink({
  href,
  label,
  children,
  badge,
}: {
  href: string;
  label: string;
  children: React.ReactNode;
  badge?: number;
}) {
  return (
    <Link
      href={href}
      aria-label={label}
      className="relative w-10 h-10 inline-flex items-center justify-center rounded-full text-gray-800 hover:bg-gray-900/5 transition"
    >
      {children}
      {badge ? (
        <span className="absolute top-1 right-0.5 min-w-[17px] h-[17px] px-1 rounded-full bg-brand-600 text-white text-[10px] font-semibold leading-[17px] text-center animate-scale-in">
          {badge}
        </span>
      ) : null}
    </Link>
  );
}

// "Zapisane": heart + live count. State is read AFTER mount (SSR and first
// client render show no number - zero hydration mismatch), refreshed on save.
function SavedLink() {
  const [count, setCount] = useState(0);
  useEffect(() => {
    let cancelled = false;
    const refresh = () =>
      fetch("/api/zapisane")
        .then((r) => r.json())
        .then((d) => {
          if (!cancelled) setCount(d.loggedIn && Array.isArray(d.ids) ? d.ids.length : 0);
        })
        .catch(() => {});
    refresh();
    window.addEventListener(SAVED_EVENT, refresh);
    return () => {
      cancelled = true;
      window.removeEventListener(SAVED_EVENT, refresh);
    };
  }, []);
  return (
    <IconLink href="/moje-przepisy/" label="Zapisane przepisy" badge={count}>
      <HeartIcon className="w-[19px] h-[19px]" />
    </IconLink>
  );
}

// Count is read from localStorage AFTER mount (SSR renders no badge)
function ShoppingLink() {
  const [count, setCount] = useState(0);
  useEffect(() => {
    const refresh = () => setCount(itemCount());
    refresh();
    window.addEventListener(SHOPPING_EVENT, refresh);
    return () => window.removeEventListener(SHOPPING_EVENT, refresh);
  }, []);
  return (
    <IconLink href="/lista-zakupow/" label="Listy zakupów" badge={count}>
      <BagIcon className="w-[19px] h-[19px]" />
    </IconLink>
  );
}
