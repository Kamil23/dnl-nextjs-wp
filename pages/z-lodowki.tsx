import Head from "next/head";
import { DEFAULT_OG_IMAGE } from '../lib/og'
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import Container from "../components/container";
import Layout from "../components/layout";
import { ChipRow, EmptyResult, ToggleChip, ToolFaq, ToolHeader } from "../components/tool-ui";
import RecipeTile, { type RecipeTileData } from "../components/recipe-tile";
import { MENU_EDGES } from "../lib/menu";
import { SITE_TITLE, SITE_URL } from "../lib/constants";

// „Z lodówki" - wpisujesz składniki, które masz pod ręką, a my pokazujemy
// przepisy, które pokrywają ich najwięcej. Strona w pełni kliencka (statyczna):
// każda zmiana chipów odpytuje /api/z-lodowki/ z debouncem ~300 ms.

const SUGESTIE = ["jajka", "twaróg", "kurczak", "cukinia", "banan", "płatki owsiane", "jogurt", "ser"];
const MAX_CHIPS = 8;
const MIN_LEN = 2;
const MAX_LEN = 40;
const DEBOUNCE_MS = 300;

type Hit = RecipeTileData & { matched: string[]; matchedCount: number; total: number };

const FAQ = [
  {
    q: "Co ugotować z tego, co mam w lodówce?",
    a: "Wpisz składniki, które masz (np. kurczak, ryż, brokuł), a pokażemy przepisy z naszej bazy, które wykorzystują ich najwięcej. Najwyżej trafiają te, które pokrywają wszystkie podane składniki, a przy remisie wygrywają lepiej oceniane i lżejsze kalorycznie.",
  },
  {
    q: "Jak działa wyszukiwanie po składnikach?",
    a: "Każdy składnik przeszukujemy osobno w bazie przepisów, z tolerancją literówek. Wyniki łączymy: im więcej Twoich składników występuje w przepisie, tym wyżej się pojawia. Na każdej karcie widzisz oznaczenie, ile składników pasuje.",
  },
  {
    q: "Czy muszę mieć wszystkie składniki?",
    a: 'Nie. Pokazujemy też przepisy dopasowane częściowo, z oznaczeniem „pasuje X z Y". Brakujący dodatek zwykle łatwo zastąpić tym, co masz w kuchni, albo po prostu pominąć.',
  },
];

const faqSchema = {
  "@context": "https://schema.org/",
  "@type": "FAQPage",
  mainEntity: FAQ.map((f) => ({
    "@type": "Question",
    name: f.q,
    acceptedAnswer: { "@type": "Answer", text: f.a },
  })),
};
const breadcrumbSchema = {
  "@context": "https://schema.org/",
  "@type": "BreadcrumbList",
  itemListElement: [
    { "@type": "ListItem", position: 1, name: SITE_TITLE, item: `${SITE_URL}/` },
    { "@type": "ListItem", position: 2, name: "Z lodówki", item: `${SITE_URL}/z-lodowki/` },
  ],
};

export default function ZLodowki() {
  const [chips, setChips] = useState<string[]>([]);
  const [input, setInput] = useState("");
  const [hits, setHits] = useState<Hit[]>([]);
  const [loading, setLoading] = useState(false);
  // czy dla bieżącego zestawu chipów przyszła już odpowiedź (steruje pustym stanem)
  const [searched, setSearched] = useState(false);
  // znacznik żądania: późniejszy zestaw chipów unieważnia wcześniejsze odpowiedzi
  const seq = useRef(0);

  function addChips(values: string[]) {
    const next = [...chips];
    for (const raw of values) {
      const v = raw.trim();
      if (v.length < MIN_LEN || v.length > MAX_LEN) continue;
      if (next.length >= MAX_CHIPS) break;
      if (next.some((c) => c.toLowerCase() === v.toLowerCase())) continue;
      next.push(v);
    }
    if (next.length === chips.length) return;
    setChips(next);
    (window as any).gtag?.("event", "ingredient_search", { count: next.length });
  }

  function removeChip(chip: string) {
    setChips(chips.filter((c) => c !== chip));
  }

  // Przecinek w polu od razu zamienia wpisany fragment na chip(y)
  function onInputChange(value: string) {
    if (!value.includes(",")) {
      setInput(value);
      return;
    }
    const parts = value.split(",");
    const rest = parts.pop() ?? "";
    addChips(parts);
    setInput(rest);
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter") {
      e.preventDefault();
      if (input.trim()) {
        addChips([input]);
        setInput("");
      }
    }
  }

  useEffect(() => {
    if (chips.length === 0) {
      seq.current++;
      setHits([]);
      setLoading(false);
      setSearched(false);
      return;
    }
    const id = ++seq.current;
    setLoading(true);
    const t = setTimeout(() => {
      fetch(`/api/z-lodowki/?skladniki=${encodeURIComponent(chips.join(","))}`)
        .then((r) => r.json())
        .then((data) => {
          if (seq.current !== id) return;
          setHits(Array.isArray(data?.hits) ? data.hits : []);
          setSearched(true);
        })
        .catch(() => {
          if (seq.current !== id) return;
          setHits([]);
          setSearched(true);
        })
        .finally(() => {
          if (seq.current === id) setLoading(false);
        });
    }, DEBOUNCE_MS);
    return () => clearTimeout(t);
  }, [chips]);

  const dostepneSugestie = SUGESTIE.filter(
    (s) => !chips.some((c) => c.toLowerCase() === s.toLowerCase())
  );

  return (
    <Layout menu={MENU_EDGES} preview={false}>
      <Head>
        <title>{`Co ugotować z tego, co mam? Z lodówki - ${SITE_TITLE}`}</title>
        <meta
          name="description"
          content="Wpisz składniki, które masz w lodówce (np. kurczak, ryż, brokuł), a pokażemy przepisy, które je wykorzystują: z kaloriami, białkiem i czasem przygotowania. Za darmo."
        />
        <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1" />
        <link rel="canonical" href={`${SITE_URL}/z-lodowki/`} />
        <meta property="og:locale" content="pl_PL" />
        <meta property="og:title" content={`Co ugotować z tego, co mam? Z lodówki - ${SITE_TITLE}`} />
        <meta property="og:url" content={`${SITE_URL}/z-lodowki/`} />
        <meta property="og:site_name" content={SITE_TITLE} />
        <meta property="og:image" content={DEFAULT_OG_IMAGE.url} />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta name="twitter:card" content="summary_large_image" />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }} />
      </Head>
      <Container>
        <ToolHeader
          eyebrow="Szukaj po składnikach"
          title="Z lodówki"
          lead="Wpisz, co masz pod ręką, a pokażemy, co z tego ugotujesz. Im więcej Twoich składników pasuje do przepisu, tym wyżej trafia on na listę: z kaloriami, białkiem i czasem przygotowania na karcie."
        />

        <div className="mt-10 md:mt-12 surface p-5 sm:p-7 md:p-8 max-w-3xl">
          <label htmlFor="skladnik" className="block text-[13px] font-medium text-gray-600 mb-2">
            Twoje składniki
          </label>
          {/* Token field: chosen ingredients live inside the input, like Mail recipients */}
          <div className="flex flex-wrap items-center gap-2 rounded-2xl bg-white p-2 pl-3 ring-1 ring-inset ring-black/[0.06] transition focus-within:ring-2 focus-within:ring-brand-500">
            {chips.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => removeChip(c)}
                aria-label={`Usuń składnik ${c}`}
                className="inline-flex items-center gap-1.5 rounded-full bg-gray-900 pl-3 pr-2 py-1.5 text-[14px] font-medium text-white hover:bg-black transition"
              >
                {c}
                <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 text-white/70" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
                  <path d="M6 6l12 12M18 6 6 18" />
                </svg>
              </button>
            ))}
            <input
              id="skladnik"
              value={input}
              onChange={(e) => onInputChange(e.target.value)}
              onKeyDown={onKeyDown}
              placeholder={chips.length ? "Dodaj kolejny…" : "np. kurczak, i naciśnij Enter"}
              enterKeyHint="enter"
              autoComplete="off"
              className="min-w-[10rem] flex-1 bg-transparent px-1 py-2 text-[17px] text-gray-900 placeholder:text-gray-400 focus:outline-none"
            />
          </div>
          <p className="mt-2 text-[12px] text-gray-500">
            Enter lub przecinek dodaje składnik. Możesz podać do {MAX_CHIPS} składników.
          </p>

          {dostepneSugestie.length > 0 && chips.length < MAX_CHIPS && (
            <div className="mt-5">
              <ChipRow label="Na przykład">
                {dostepneSugestie.map((sug) => (
                  <ToggleChip key={sug} onClick={() => addChips([sug])}>
                    {sug}
                  </ToggleChip>
                ))}
              </ChipRow>
            </div>
          )}
        </div>

        <div className="mt-10">
          {chips.length > 0 && (
            <p className={`text-[14px] mb-5 tabular-nums ${loading ? "text-gray-400" : "text-gray-500"}`}>
              {loading ? "Szukam…" : searched ? `Znaleziono: ${hits.length}` : ""}
            </p>
          )}

          {hits.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-10">
              {hits.map((h) => (
                <div key={h.uri} className="relative">
                  <span
                    title={`Pasuje: ${h.matched.join(", ")}`}
                    className={`pointer-events-none absolute right-3 top-3 z-10 rounded-full px-2.5 py-1 text-[12px] font-semibold backdrop-blur-md ${
                      h.matchedCount === h.total ? "bg-emerald-600 text-white" : "bg-white/85 text-gray-900"
                    }`}
                  >
                    pasuje {h.matchedCount} z {h.total}
                  </span>
                  <RecipeTile recipe={h} />
                </div>
              ))}
            </div>
          ) : chips.length > 0 && searched && !loading ? (
            <EmptyResult>Nic nie znalazłam. Spróbuj mniejszej liczby składników albo prostszych nazw.</EmptyResult>
          ) : null}
        </div>

        <ToolFaq items={FAQ} />

        <p className="mt-10 max-w-3xl text-[15px] text-gray-500">
          Wolisz szukać po nazwie? Skorzystaj z{" "}
          <Link href="/szukaj/" className="link-more">wyszukiwarki przepisów</Link>{" "}
          albo{" "}
          <Link href="/co-na-obiad/" className="link-more">wylosuj obiad</Link>
        </p>
      </Container>
    </Layout>
  );
}
