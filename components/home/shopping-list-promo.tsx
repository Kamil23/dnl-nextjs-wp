import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import Reveal from "../reveal";
import type { ShoppingItem } from "../../lib/shopping-list-ops";
import {
  AllDoneBanner,
  CheckCircle,
  ItemText,
  ListStatus,
  TypingDots,
  useFlip,
} from "../shopping-list/item-visuals";

// Promo for the shared shopping list. The two phones render the list with
// the SAME building blocks as /lista-zakupow/ (rows, round checks, "ktoś
// pisze" dots, "W koszyku" section, FLIP slide) at real iPhone size (375 px
// layout, CSS-scaled into the mockup), driven by a scripted timeline that
// replays what really happens: a change made on one phone shows up on the
// other a moment later. Anonymous, like the product - only "2 osoby na
// liście", never who did what.

const SERNIK = { id: 0, title: "Sernik na zimno", uri: "#" };
const START: ShoppingItem[] = [
  { id: "1", title: "Twaróg półtłusty 250 g", checked: false, recipe: SERNIK },
  { id: "2", title: "Jogurt naturalny 0%", checked: false, recipe: SERNIK },
  { id: "3", title: "Płatki owsiane", checked: false },
  { id: "4", title: "Banany", checked: false },
  { id: "5", title: "Gorzka czekolada 70%", checked: false },
];
const ADDED: ShoppingItem = { id: "6", title: "Truskawki 500 g", checked: false };

type PhoneKey = "mine" | "other";
type Action = { do: "reset" } | { do: "check"; id: string } | { do: "add" } | { do: "typing"; on: boolean };
type Event = { at: number; phone: PhoneKey | "both"; action: Action; origin?: boolean };

// Each change lands on the phone where it was made (origin: shows a tap),
// then ~650 ms later on the other one - the live sync, slowed to be readable
const SYNC = 650;
const peer = (p: PhoneKey): PhoneKey => (p === "mine" ? "other" : "mine");
const step = (at: number, phone: PhoneKey, action: Action): Event[] => [
  { at, phone, action, origin: true },
  { at: at + SYNC, phone: peer(phone), action },
];
const TIMELINE: Event[] = [
  { at: 0, phone: "both", action: { do: "reset" } },
  ...step(1200, "other", { do: "check", id: "3" }),
  ...step(3200, "mine", { do: "check", id: "1" }),
  // typing on the other phone -> "ktoś pisze" dots on yours, then the item
  { at: 5000, phone: "mine", action: { do: "typing", on: true } },
  { at: 6600, phone: "other", action: { do: "add" } },
  { at: 6600 + SYNC, phone: "mine", action: { do: "typing", on: false } },
  { at: 6600 + SYNC, phone: "mine", action: { do: "add" } },
  ...step(8800, "other", { do: "check", id: "4" }),
  ...step(10400, "mine", { do: "check", id: "2" }),
  ...step(11800, "other", { do: "check", id: "5" }),
  ...step(13200, "mine", { do: "check", id: "6" }),
];
const LOOP = 17500;

type PhoneState = { items: ShoppingItem[]; typing: boolean; tap: string | null };
const initial = (): PhoneState => ({ items: START, typing: false, tap: null });

function apply(state: PhoneState, a: Action, origin: boolean): PhoneState {
  switch (a.do) {
    case "reset":
      return initial();
    case "check":
      return {
        ...state,
        items: state.items.map((i) => (i.id === a.id ? { ...i, checked: true } : i)),
        tap: origin ? a.id : null,
      };
    case "add":
      // new items land at the end of the unchecked part, like the real list
      return state.items.some((i) => i.id === ADDED.id)
        ? state
        : {
            ...state,
            items: [...state.items.filter((i) => !i.checked), ADDED, ...state.items.filter((i) => i.checked)],
            tap: null,
          };
    case "typing":
      return { ...state, typing: a.on };
  }
}

const FEATURES = [
  { title: "Na żywo", text: "Każda zmiana pojawia się od razu u wszystkich osób na liście." },
  { title: "Bez zakładania konta", text: "Wystarczy wysłać link. Kto go ma, ten dopisuje i odhacza." },
  { title: "Składniki z przepisu", text: "Jednym kliknięciem, w ilościach przeliczonych na Twoje porcje." },
  { title: "Działa bez zasięgu", text: "Odhaczaj nawet w piwnicy marketu. Zmiany wyślą się same, gdy wróci sieć." },
];

export default function ShoppingListPromo() {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const [mine, setMine] = useState<PhoneState>(initial);
  const [other, setOther] = useState<PhoneState>(initial);

  // Play only while the phones are on screen
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.25 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!visible) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const still: PhoneState = {
        ...initial(),
        items: START.map((i) => (i.id === "1" || i.id === "3" ? { ...i, checked: true } : i)),
      };
      setMine(still);
      setOther(still);
      return;
    }
    let timers: ReturnType<typeof setTimeout>[] = [];
    const run = () => {
      timers = TIMELINE.map((ev) =>
        setTimeout(() => {
          const origin = !!ev.origin;
          if (ev.phone !== "other") setMine((s) => apply(s, ev.action, origin));
          if (ev.phone !== "mine") setOther((s) => apply(s, ev.action, origin));
        }, ev.at)
      );
      timers.push(setTimeout(run, LOOP));
    };
    run();
    return () => timers.forEach(clearTimeout);
  }, [visible]);

  return (
    <section id="lista-zakupow-promo" className="bg-gray-50 py-20 md:py-28 overflow-hidden">
      <div className="shell grid lg:grid-cols-[1fr_1.1fr] gap-14 lg:gap-12 items-center">
        <Reveal>
          <p className="eyebrow mb-3">Lista zakupów</p>
          <h2 className="section-title">
            Jedna lista na całe zakupy.
            <span className="block text-gray-400">Dla wszystkich w domu.</span>
          </h2>
          <p className="section-lead">
            Ty w markecie, ktoś inny w warzywniaku, a lista jest jedna. Wyślij link i róbcie zakupy razem,
            bez dublowania i telefonów „a masz już mleko?”.
          </p>

          <dl className="mt-10 grid sm:grid-cols-2 gap-x-8 gap-y-6">
            {FEATURES.map((f) => (
              <div key={f.title} className="border-t border-gray-300/70 pt-4">
                <dt className="text-[17px] font-semibold tracking-[-0.015em] text-gray-900">{f.title}</dt>
                <dd className="mt-1 text-[15px] leading-relaxed text-gray-500">{f.text}</dd>
              </div>
            ))}
          </dl>

          <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-3">
            <Link href="/lista-zakupow/" className="btn btn-primary btn-lg">
              Załóż wspólną listę
            </Link>
            <span className="text-[14px] text-gray-500">Za darmo, bez logowania.</span>
          </div>
        </Reveal>

        <div ref={ref} className="relative mx-auto flex items-start justify-center gap-5 lg:gap-6" aria-hidden>
          <Phone state={mine} />
          <div className="hidden sm:block mt-14">
            <Phone state={other} />
          </div>
        </div>
      </div>
    </section>
  );
}

// iPhone-ish frame; the screen is laid out at 375 px and scaled down, so
// type sizes and spacing are exactly what someone sees on their phone
const SCREEN_W = 375;
const SCREEN_H = 780;
const SCALE = 0.66;

function Phone({ state }: { state: PhoneState }) {
  const listRef = useFlip<HTMLDivElement>(state.items);
  const unchecked = state.items.filter((i) => !i.checked);
  const checked = state.items.filter((i) => i.checked);
  const allDone = checked.length === state.items.length;

  return (
    <div className="shrink-0 rounded-[42px] bg-gray-900 p-[8px] shadow-lift ring-1 ring-black/10">
      <div className="relative overflow-hidden rounded-[34px] bg-white" style={{ width: SCREEN_W * SCALE, height: SCREEN_H * SCALE }}>
        <div style={{ width: SCREEN_W, height: SCREEN_H, transform: `scale(${SCALE})`, transformOrigin: "top left" }}>
          {/* status bar + Dynamic Island */}
          <div className="relative flex items-center justify-between px-8 pt-4 text-[15px] font-semibold text-gray-900">
            <span>9:41</span>
            <span className="absolute left-1/2 top-3 -translate-x-1/2 h-[32px] w-[112px] rounded-full bg-gray-900" />
            <span className="tracking-[0.1em]">•••</span>
          </div>

          <div ref={listRef} className="px-5 pt-10">
            <div className="flex items-start justify-between gap-3">
              <p className="text-[30px] font-semibold tracking-[-0.035em] leading-tight text-gray-900">Na weekend</p>
              <span className="btn btn-dark mt-1">Udostępnij</span>
            </div>
            <div className="mt-2 mb-4">
              <ListStatus online={2} total={state.items.length} checked={checked.length} />
            </div>

            {allDone && <AllDoneBanner />}

            <ul>
              {unchecked.map((item) => (
                <Row key={item.id} item={item} tapped={state.tap === item.id} />
              ))}
            </ul>
            {state.typing && <TypingDots />}
            <div className="flex items-center gap-3 py-3 border-b border-gray-100">
              <span className="w-[22px] h-[22px] shrink-0 rounded-full bg-gray-100 text-gray-500 flex items-center justify-center">
                <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
                  <path d="M12 5v14M5 12h14" />
                </svg>
              </span>
              <span className="text-[17px] text-gray-400">Dodaj produkt</span>
            </div>

            {checked.length > 0 && (
              <>
                <p className="mt-8 mb-1 text-[13px] font-medium text-gray-500">W koszyku · {checked.length}</p>
                <ul>
                  {checked.map((item) => (
                    <Row key={item.id} item={item} tapped={state.tap === item.id} />
                  ))}
                </ul>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function Row({ item, tapped }: { item: ShoppingItem; tapped: boolean }) {
  return (
    <li data-flip-id={item.id} className="flex items-start gap-3 py-3 border-b border-gray-100 bg-white">
      <span className="relative mt-[1px]">
        <CheckCircle checked={item.checked} />
        {/* finger-tap ripple on the phone where the change was made */}
        {tapped && <span className="absolute -inset-2 rounded-full bg-brand-500/30 animate-[ping_0.9s_cubic-bezier(0,0,0.2,1)_1_forwards]" />}
      </span>
      <div className="flex-1 min-w-0">
        <ItemText item={item} />
      </div>
    </li>
  );
}
