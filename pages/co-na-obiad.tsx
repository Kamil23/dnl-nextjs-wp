import Head from "next/head";
import { DEFAULT_OG_IMAGE } from '../lib/og'
import Link from "next/link";
import { GetStaticProps } from "next";
import { useEffect, useMemo, useState } from "react";
import { eq, inArray } from "drizzle-orm";
import Container from "../components/container";
import Layout from "../components/layout";
import { ChipRow, EmptyResult, Segmented, ToggleChip, ToolFaq, ToolHeader } from "../components/tool-ui";
import NewsletterSignup from "../components/newsletter-signup";
import RecipeTile, { type RecipeTileData } from "../components/recipe-tile";
import { db, dbSchema } from "../lib/db";
import { getCategoryByUri, listRecipesInCategoryTree } from "../lib/queries";
import { dietsFromTags, DIET_FACETS } from "../lib/diets";
import { MENU_EDGES } from "../lib/menu";
import { SITE_TITLE, SITE_URL } from "../lib/constants";

// „Co na obiad?" - natychmiastowy losownik obiadów. Pula (kategoria Obiad) jest
// prekomputowana do strony (SSG/ISR), a losowanie dzieje się po stronie klienta,
// więc klik daje wynik w ułamku sekundy, bez API i bez rate-limitów.

const HIGH_PROTEIN_MIN = 25;
const PICKS = 3;

type Dinner = RecipeTileData & { diets: string[] };
type DietOpt = { key: string; label: string };

const FAQ = [
  {
    q: "Co na szybki obiad?",
    a: 'Kliknij „Wylosuj obiad" i włącz chip „do 20 minut" - pokażemy do 3 gotowych pomysłów na obiad w kwadrans z naszych sprawdzonych przepisów.',
  },
  {
    q: "Co na obiad dietetyczny?",
    a: 'Każdy przepis ma podane kalorie i białko na porcję. Włącz „wysokobiałkowy", żeby losować syte obiady z co najmniej 25 g białka - dobre na redukcji.',
  },
  {
    q: "Pomysł na obiad w 15 minut?",
    a: 'Ustaw filtr czasu na „do 20 minut" i losuj - podpowiemy szybkie obiady, które zrobisz po pracy, z czasem przygotowania podanym na karcie.',
  },
  {
    q: "Co na obiad wysokobiałkowy?",
    a: 'Włącz chip „wysokobiałkowy (≥25 g)" - losownik pokaże obiady z wysoką zawartością białka, sycące i idealne po treningu.',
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
    { "@type": "ListItem", position: 2, name: "Co na obiad?", item: `${SITE_URL}/co-na-obiad/` },
  ],
};

function shuffleTake<T>(arr: T[], n: number): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a.slice(0, n);
}

export default function CoNaObiad({
  dinners,
  availableDiets,
  initialPicks,
}: {
  dinners: Dinner[];
  availableDiets: DietOpt[];
  initialPicks: Dinner[];
}) {
  const [czas, setCzas] = useState("");
  const [bialko, setBialko] = useState(false);
  const [dieta, setDieta] = useState("");
  const [picks, setPicks] = useState<Dinner[]>(initialPicks);

  // Rotate on every visit. The page is static (ISR 1h), so initialPicks would
  // otherwise be the same top-3 for everyone until the next rebuild. SSR still
  // paints initialPicks (no hydration mismatch); we swap to a fresh random trio
  // right after mount.
  useEffect(() => {
    if (dinners.length) setPicks(shuffleTake(dinners, PICKS));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filtered = useMemo(
    () =>
      dinners.filter((d) => {
        if (czas && !(d.totalTimeMin != null && d.totalTimeMin <= parseInt(czas, 10))) return false;
        if (bialko && !(d.protein != null && Number(d.protein) >= HIGH_PROTEIN_MIN)) return false;
        if (dieta && !d.diets.includes(dieta)) return false;
        return true;
      }),
    [dinners, czas, bialko, dieta]
  );

  function roll(pool = filtered) {
    setPicks(shuffleTake(pool, PICKS));
  }

  // zmiana filtra od razu przelicza propozycje
  function apply(next: { czas?: string; bialko?: boolean; dieta?: string }) {
    const nc = next.czas ?? czas;
    const nb = next.bialko ?? bialko;
    const nd = next.dieta ?? dieta;
    setCzas(nc);
    setBialko(nb);
    setDieta(nd);
    const pool = dinners.filter((d) => {
      if (nc && !(d.totalTimeMin != null && d.totalTimeMin <= parseInt(nc, 10))) return false;
      if (nb && !(d.protein != null && Number(d.protein) >= HIGH_PROTEIN_MIN)) return false;
      if (nd && !d.diets.includes(nd)) return false;
      return true;
    });
    roll(pool);
  }

  return (
    <Layout menu={MENU_EDGES} preview={false}>
      <Head>
        <title>{`Co na obiad? Losownik pomysłów na obiad - ${SITE_TITLE}`}</title>
        <meta
          name="description"
          content="Nie wiesz, co na obiad? Kliknij i wylosuj do 3 gotowych pomysłów na obiad z naszych przepisów. Zawęź do szybkich (do 20–30 min) lub wysokobiałkowych. Za darmo."
        />
        <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1" />
        <link rel="canonical" href={`${SITE_URL}/co-na-obiad/`} />
        <meta property="og:locale" content="pl_PL" />
        <meta property="og:title" content={`Co na obiad? Losownik pomysłów na obiad - ${SITE_TITLE}`} />
        <meta property="og:url" content={`${SITE_URL}/co-na-obiad/`} />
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
          eyebrow="Losownik"
          title="Co na obiad?"
          lead="Odwieczny problem rozwiązany w sekundę. Kliknij, a wylosujemy do 3 gotowych pomysłów na obiad z naszych przepisów - z czasem, kaloriami i białkiem na porcję. Nie pasuje? Losuj dalej."
        />

        <div className="mt-10 md:mt-12 surface p-5 sm:p-7 md:p-8">
          <div className="flex flex-col lg:flex-row lg:items-end gap-6 lg:gap-10">
            <div className="flex-1 space-y-5">
              <Segmented
                label="Czas przygotowania"
                value={czas}
                onChange={(v) => apply({ czas: v })}
                options={[
                  { value: "", label: "Dowolnie" },
                  { value: "20", label: "do 20 min" },
                  { value: "30", label: "do 30 min" },
                ]}
              />
              <ChipRow label="Dodatkowo">
                <ToggleChip active={bialko} onClick={() => apply({ bialko: !bialko })}>
                  Wysokobiałkowy ≥{HIGH_PROTEIN_MIN} g
                </ToggleChip>
                {availableDiets.map((d) => (
                  <ToggleChip key={d.key} active={dieta === d.key} onClick={() => apply({ dieta: dieta === d.key ? "" : d.key })}>
                    {d.label}
                  </ToggleChip>
                ))}
              </ChipRow>
            </div>
            <div className="lg:text-right">
              <button onClick={() => roll()} disabled={!filtered.length} className="btn btn-primary btn-lg w-full lg:w-auto disabled:opacity-50">
                {picks.length ? "Losuj ponownie" : "Wylosuj obiad"}
              </button>
              <p className="mt-2 text-[13px] text-gray-500 tabular-nums">{filtered.length} obiadów pasuje do wyboru</p>
            </div>
          </div>
        </div>

        <div className="mt-10">
          {picks.length > 0 ? (
            <div key={picks.map((p) => p.uri).join("|")} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-10">
              {picks.map((d, i) => (
                <div key={d.uri} className="animate-fade-up" style={{ animationDelay: `${i * 90}ms` }}>
                  <RecipeTile recipe={d} />
                </div>
              ))}
            </div>
          ) : (
            <EmptyResult>Brak obiadów pod te filtry - poluzuj wybór i losuj ponownie.</EmptyResult>
          )}
        </div>

        <div className="mt-16 max-w-3xl">
          <NewsletterSignup source="kolekcje" />
        </div>

        <ToolFaq items={FAQ} />

        <p className="mt-10 max-w-3xl text-[15px] text-gray-500">
          Szukasz konkretów? Zajrzyj do{" "}
          <Link href="/kategoria/przepisy/obiad/" className="link-more">wszystkich obiadów</Link>{" "}
          albo do{" "}
          <Link href="/kolekcje/wysokie-bialko/" className="link-more">przepisów wysokobiałkowych</Link>
        </p>
      </Container>
    </Layout>
  );
}

export const getStaticProps: GetStaticProps = async () => {
  const cat = await getCategoryByUri("/kategoria/przepisy/obiad/");
  if (!cat) {
    return { props: { dinners: [], availableDiets: [], initialPicks: [] }, revalidate: 3600 };
  }

  const recipes = await listRecipesInCategoryTree(cat.id);
  const ids = recipes.map((r) => r.id);

  // Diety per przepis z tagów (jedno zapytanie), przez wspólny mapper lib/diets.
  const { recipeTags, tags } = dbSchema;
  const tagRows = ids.length
    ? await db
        .select({ recipeId: recipeTags.recipeId, slug: tags.slug, name: tags.name })
        .from(recipeTags)
        .innerJoin(tags, eq(tags.id, recipeTags.tagId))
        .where(inArray(recipeTags.recipeId, ids))
    : [];
  const tagsByRecipe = new Map<number, string[]>();
  for (const t of tagRows) {
    const arr = tagsByRecipe.get(t.recipeId) ?? [];
    arr.push(t.slug, t.name);
    tagsByRecipe.set(t.recipeId, arr);
  }

  const dinners: Dinner[] = recipes.map((r) => ({
    title: r.title,
    uri: r.uri,
    heroImage: r.heroImage,
    kcal: r.kcal,
    protein: r.protein != null ? Math.round(Number(r.protein)) : null,
    totalTimeMin: r.totalTimeMin,
    ratingValue: r.legacyRatingValue != null ? Number(r.legacyRatingValue) : null,
    diets: dietsFromTags(tagsByRecipe.get(r.id) ?? []),
  }));

  const availableDiets: DietOpt[] = DIET_FACETS.filter((d) =>
    dinners.some((x) => x.diets.includes(d.key))
  ).map((d) => ({ key: d.key, label: d.label }));

  // 3 najlepiej oceniane - deterministycznie, dla pierwszego paintu (bez hydration mismatch)
  const initialPicks = [...dinners]
    .sort((a, b) => (Number(b.ratingValue) || 0) - (Number(a.ratingValue) || 0))
    .slice(0, PICKS);

  return {
    props: JSON.parse(JSON.stringify({ dinners, availableDiets, initialPicks })),
    revalidate: 3600,
  };
};
