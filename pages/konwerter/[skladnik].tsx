import Head from 'next/head'
import { DEFAULT_OG_IMAGE } from '../../lib/og'
import Link from 'next/link'
import { GetStaticPaths, GetStaticProps } from 'next'
import Container from '../../components/container'
import Layout from '../../components/layout'
import NewsletterSignup from '../../components/newsletter-signup'
import { TABLE, ToolFaq, ToolHeader, ToolSection } from '../../components/tool-ui'
import { MENU_EDGES } from '../../lib/menu'
import { SITE_TITLE, SITE_URL } from '../../lib/constants'
import {
  INGREDIENTS,
  GROUP_LABELS,
  MEASURES,
  getIngredientBySlug,
  gramsToMeasure,
  measureForm,
  formatMeasureValue,
  formatGrams,
  type Ingredient,
  type MeasureKey,
} from '../../lib/measures'

// Programmatic landingi konwertera: jeden statyczny adres na składnik,
// celuje w long-tail "szklanka mąki ile gramów", "łyżka kakao ile gramów".
// Treść generowana z lib/measures + FAQPage JSON-LD (citaty w AI search).

const MEASURE_KEYS: MeasureKey[] = ['szklanka', 'lyzka', 'lyzeczka']

const COMMON_GRAMS = [25, 50, 100, 150, 200, 250, 300, 400, 500]

function hasMeasure(ing: Ingredient, m: MeasureKey) {
  return ing.grams[m] != null
}

export default function IngredientConverter({ ing, similar }: { ing: Ingredient; similar: Ingredient[] }) {
  const canonical = `${SITE_URL}/konwerter/${ing.slug}/`
  const applicable = MEASURE_KEYS.filter((m) => hasMeasure(ing, m))
  const reverseRows = COMMON_GRAMS.filter(
    (g) => ing.grams.lyzeczka == null || g >= (ing.grams.lyzeczka as number) * 3
  )

  // Zdanie o łyżce/łyżeczce składane z dostępnych miar (część składników,
  // np. płatki kukurydziane, nie ma sensownej łyżeczki - wtedy bez niej)
  const spoonAnswer =
    `Płaska łyżka ${ing.nameGen} (15 ml) to około ${formatGrams(ing.grams.lyzka!)} g` +
    (ing.grams.lyzeczka != null
      ? `, a łyżeczka (5 ml) - ${formatGrams(ing.grams.lyzeczka)} g.`
      : `.`)

  const faq =
    ing.grams.szklanka != null
      ? [
          {
            q: `Ile gramów waży szklanka ${ing.nameGen}?`,
            a: `Płaska szklanka ${ing.nameGen} (250 ml) to około ${formatGrams(ing.grams.szklanka)} g.`,
          },
          { q: `Ile waży łyżka ${ing.nameGen}?`, a: spoonAnswer },
        ]
      : [{ q: `Ile waży łyżka ${ing.nameGen}?`, a: spoonAnswer }]
  const faqAll = [
    ...faq,
    {
      q: 'Czy te przeliczniki są dokładne?',
      a: 'To wartości orientacyjne dla domowych, płaskich miar - realnie różnice sięgają ±5–10% w zależności od sposobu nakładania i wilgotności produktu. W wypiekach, gdzie liczy się precyzja, najlepiej trzymać się gramów.',
    },
  ]

  const faqSchema = {
    '@context': 'https://schema.org/',
    '@type': 'FAQPage',
    mainEntity: faqAll.map((f) => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: f.a },
    })),
  }
  const breadcrumbSchema = {
    '@context': 'https://schema.org/',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: SITE_TITLE, item: `${SITE_URL}/` },
      { '@type': 'ListItem', position: 2, name: 'Konwerter miar', item: `${SITE_URL}/konwerter/` },
      { '@type': 'ListItem', position: 3, name: ing.name, item: canonical },
    ],
  }

  return (
    <Layout menu={MENU_EDGES} preview={false}>
      <Head>
        <title>
          {ing.grams.szklanka != null
            ? `Szklanka ${ing.nameGen} – ile to gramów? - ${SITE_TITLE}`
            : `${ing.name} – ile gramów w łyżce i łyżeczce? - ${SITE_TITLE}`}
        </title>
        <meta
          name="description"
          content={
            ing.grams.szklanka != null
              ? `Szklanka ${ing.nameGen} to ${ing.grams.szklanka} g. Tabela przeliczników szklanka–gramy dla ${ing.nameGen}: łyżki, łyżeczki i odwrotnie.`
              : `Łyżka ${ing.nameGen} to ${ing.grams.lyzka} g, łyżeczka ${ing.grams.lyzeczka} g. Tabela przeliczników ${ing.nameGen}.`
          }
        />
        <meta
          name="robots"
          content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1"
        />
        <link rel="canonical" href={canonical} />
        <meta property="og:locale" content="pl_PL" />
        <meta property="og:title" content={`${ing.name} w gramach - ${SITE_TITLE}`} />
        <meta property="og:url" content={canonical} />
        <meta property="og:site_name" content={SITE_TITLE} />
        <meta property="og:image" content={DEFAULT_OG_IMAGE.url} />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta name="twitter:card" content="summary_large_image" />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }} />
      </Head>
      <Container>
        <article>
          <ToolHeader
            eyebrow="Konwerter miar"
            title={
              ing.grams.szklanka != null
                ? `Szklanka ${ing.nameGen} – ile to gramów?`
                : `${ing.name} – ile gramów?`
            }
            lead={
              ing.grams.szklanka != null
                ? `Szklanka ${ing.nameGen} to ${ing.grams.szklanka} g. Poniżej pełna tabela przeliczników: szklanki, łyżki i łyżeczki na gramy - oraz gramy na miary, gdy przepis pisze „${ing.grams.szklanka} g”, a Ty chcesz odmierzyć bez wagi.`
                : `${ing.name} odmierzasz w małych ilościach: płaska łyżka to ${ing.grams.lyzka} g, a łyżeczka ${ing.grams.lyzeczka} g. W tabeli poniżej też kierunek odwrotny - gramy na miary.`
            }
          >
            <nav aria-label="Okruszki" className="mb-6 flex flex-wrap items-center gap-x-1.5 text-[12px] text-gray-500">
              <Link href="/konwerter/" className="hover:text-gray-900 transition-colors">Konwerter miar</Link>
              <span aria-hidden>›</span>
              <span className="text-gray-900">{ing.name}</span>
            </nav>
          </ToolHeader>

          {/* Quick answer: one big number per measure, the thing people search for */}
          <div className={`mt-10 md:mt-14 grid gap-2 sm:gap-3 ${applicable.length === 3 ? 'grid-cols-3' : 'grid-cols-2'}`}>
            {applicable.map((m, i) => (
              <div key={m} className={i === 0 ? 'rounded-[22px] sm:rounded-[28px] bg-gray-900 p-4 sm:p-7 text-white' : 'surface !rounded-[22px] sm:!rounded-[28px] p-4 sm:p-7'}>
                <p className={`text-[12px] sm:text-[13px] font-medium ${i === 0 ? 'text-gray-400' : 'text-gray-500'}`}>
                  1 {MEASURES[m].label} <span className="hidden sm:inline opacity-70">({MEASURES[m].ml} ml, płaska)</span>
                </p>
                <p className="mt-1 text-[30px] sm:text-[52px] font-semibold leading-none tracking-[-0.04em] tabular-nums">
                  {formatGrams(ing.grams[m]!)}
                  <span className={`ml-1.5 text-[17px] font-medium tracking-normal ${i === 0 ? 'text-gray-400' : 'text-gray-500'}`}>g</span>
                </p>
              </div>
            ))}
          </div>

          <ToolSection title="Miary na gramy">
            <div className={TABLE.wrap}>
              <table className={TABLE.table}>
                <thead className={TABLE.head}>
                  <tr>
                    <th className={TABLE.th}>Miara (płaska)</th>
                    <th className={`${TABLE.th} text-right`}>Gramy</th>
                  </tr>
                </thead>
                <tbody className={TABLE.body}>
                  {applicable.map((m) => (
                    <tr key={m}>
                      <td className={`${TABLE.td} capitalize`}>{MEASURES[m].label}</td>
                      <td className={`${TABLE.td} text-right font-semibold tabular-nums`}>{formatGrams(ing.grams[m]!)} g</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </ToolSection>

          <ToolSection title={`${ing.nameGen.charAt(0).toUpperCase() + ing.nameGen.slice(1)} - gramy na miary`}>
            <div className={TABLE.wrap}>
              <div className="overflow-x-auto">
                <table className={TABLE.table}>
                  <thead className={TABLE.head}>
                    <tr>
                      <th className={TABLE.th}>Ilość</th>
                      {applicable.map((m) => (
                        <th key={m} className={`${TABLE.th} text-right capitalize`}>
                          {MEASURES[m].label}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className={TABLE.body}>
                    {reverseRows.map((g) => (
                      <tr key={g}>
                        <td className={`${TABLE.td} font-semibold tabular-nums whitespace-nowrap`}>{g} g</td>
                        {applicable.map((m) => {
                          const v = gramsToMeasure(ing, m, g)!
                          return (
                            <td key={m} className={`${TABLE.td} text-right text-gray-600 tabular-nums whitespace-nowrap`}>
                              ~{formatMeasureValue(v)}
                              {/* phones: the unit is in the column header */}
                              <span className="hidden sm:inline"> {measureForm(m, v)}</span>
                            </td>
                          )
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </ToolSection>

          <ToolFaq items={faqAll} />

          <div className="mt-16 max-w-3xl">
            <NewsletterSignup source="konwerter" />
          </div>

          <ToolSection title={`Inne składniki: ${GROUP_LABELS[ing.group].toLowerCase()}`}>
            <ul className="flex flex-wrap gap-2">
              {similar.map((sim) => (
                <li key={sim.slug}>
                  <Link href={`/konwerter/${sim.slug}/`} className="chip bg-gray-50 text-gray-800 hover:bg-gray-100">
                    {sim.name}
                  </Link>
                </li>
              ))}
              <li>
                <Link href="/konwerter/" className="chip text-brand-700 hover:bg-brand-50">
                  Wszystkie składniki ›
                </Link>
              </li>
            </ul>
          </ToolSection>
        </article>
      </Container>
    </Layout>
  )
}

export const getStaticProps: GetStaticProps = async ({ params }) => {
  const ing = getIngredientBySlug(params?.skladnik as string)
  if (!ing) return { notFound: true }

  const similar = INGREDIENTS.filter((i) => i.group === ing!.group && i.slug !== ing!.slug)

  return {
    props: { ing, similar },
  }
}

export const getStaticPaths: GetStaticPaths = async () => {
  return {
    paths: INGREDIENTS.map((i) => ({ params: { skladnik: i.slug } })),
    fallback: false,
  }
}
