import Head from 'next/head'
import { DEFAULT_OG_IMAGE } from '../../lib/og'
import Link from 'next/link'
import { useMemo, useState } from 'react'
import Container from '../../components/container'
import Layout from '../../components/layout'
import NewsletterSignup from '../../components/newsletter-signup'
import { BigStat, EmptyResult, NumberField, ResultCard, ResultRow, Segmented, SelectField, ToolHeader, ToolLayout, ToolSection } from '../../components/tool-ui'
import { MENU_EDGES } from '../../lib/menu'
import { SITE_TITLE, SITE_URL } from '../../lib/constants'
import {
  INGREDIENTS,
  GROUP_LABELS,
  MEASURES,
  getIngredientBySlug,
  measureToGrams,
  gramsToMeasure,
  measureForm,
  formatMeasureValue,
  formatGrams,
  type IngredientGroup,
  type MeasureKey,
} from '../../lib/measures'

// Konwerter miar kuchennych - narzędzie + hub linkujący wszystkie
// programmatic landingi /konwerter/[skladnik] (internal linking dla SEO).

const GROUP_ORDER: IngredientGroup[] = ['maki', 'cukry', 'nabial-tluszcze', 'suche', 'dodatki']
const MEASURE_KEYS: MeasureKey[] = ['szklanka', 'lyzka', 'lyzeczka']

// Some ingredients have no sensible measure (e.g. no glass of baking powder)
const hasMeasure = (ing: { grams: Partial<Record<MeasureKey, number | null>> }, m: MeasureKey) => ing.grams[m] != null

export default function Converter() {
  const [slug, setSlug] = useState('maka-pszenna')
  const [amount, setAmount] = useState('1')
  const [measure, setMeasure] = useState<MeasureKey>('szklanka')
  const [gramsInput, setGramsInput] = useState('100')

  const ing = getIngredientBySlug(slug)!

  const forward = useMemo(() => {
    const a = parseFloat(amount.replace(',', '.'))
    if (!Number.isFinite(a) || a <= 0) return null
    const g = measureToGrams(ing, measure, a)
    return g == null ? null : g
  }, [ing, amount, measure])

  const reverse = useMemo(() => {
    const g = parseFloat(gramsInput.replace(',', '.'))
    if (!Number.isFinite(g) || g <= 0) return null
    return MEASURE_KEYS.map((m) => {
      const v = gramsToMeasure(ing, m, g)
      return v == null ? null : { measure: m, value: v }
    })
  }, [ing, gramsInput])

  const byGroup = useMemo(
    () =>
      GROUP_ORDER.map((g) => ({
        group: g,
        items: INGREDIENTS.filter((i) => i.group === g),
      })),
    []
  )

  return (
    <Layout menu={MENU_EDGES} preview={false}>
      <Head>
        <title>{`Konwerter miar kuchennych: szklanka, łyżka, łyżeczka na gramy - ${SITE_TITLE}`}</title>
        <meta
          name="description"
          content="Ile gramów waży szklanka mąki, łyżka cukru czy łyżeczka kakao? Przelicz szklanki, łyżki i łyżeczki na gramy - i odwrotnie."
        />
        <meta
          name="robots"
          content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1"
        />
        <link rel="canonical" href={`${SITE_URL}/konwerter/`} />
        <meta property="og:locale" content="pl_PL" />
        <meta property="og:title" content={`Konwerter miar kuchennych - ${SITE_TITLE}`} />
        <meta property="og:url" content={`${SITE_URL}/konwerter/`} />
        <meta property="og:site_name" content={SITE_TITLE} />
        <meta property="og:image" content={DEFAULT_OG_IMAGE.url} />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta name="twitter:card" content="summary_large_image" />
      </Head>
      <Container>
        <article>
          <ToolHeader
            eyebrow="Narzędzia"
            title="Konwerter miar"
            lead="Szklanka to nie jednostka. Szklanka mąki to 160 g, a szklanka cukru już 220 g - dlatego przepisy „na oko” potrafią zepsuć wypiek. Wybierz składnik i przelicz miarę na gramy albo odwrotnie."
          />

          <ToolLayout
            form={
              <div className="space-y-6">
                <h2 className="text-[19px] font-semibold tracking-[-0.02em]">Miara → gramy</h2>
                <SelectField label="Składnik" value={slug} onChange={setSlug}>
                  {byGroup.map(({ group, items }) => (
                    <optgroup key={group} label={GROUP_LABELS[group]}>
                      {items.map((i) => (
                        <option key={i.slug} value={i.slug}>
                          {i.name}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </SelectField>
                <Segmented<MeasureKey>
                  label="Miara (płaska)"
                  value={measure}
                  onChange={setMeasure}
                  options={MEASURE_KEYS.map((m) => ({ value: m, label: MEASURES[m].label }))}
                />
                <NumberField label="Ile" value={amount} onChange={setAmount} unit={measureForm(measure, parseFloat(amount.replace(',', '.')) || 1)} placeholder="1,5" />
              </div>
            }
            result={
              forward != null ? (
                <ResultCard>
                  <BigStat
                    label={`${formatMeasureValue(parseFloat(amount.replace(',', '.')) || 0)} ${measureForm(measure, parseFloat(amount.replace(',', '.')) || 0)} ${ing.nameGen}`}
                    value={formatGrams(forward)}
                    unit="g"
                  />
                  <Link href={`/konwerter/${ing.slug}/`} className="link-more mt-6">
                    Pełna tabela: {ing.name.toLowerCase()}
                  </Link>
                </ResultCard>
              ) : (
                <EmptyResult>
                  {hasMeasure(ing, measure)
                    ? 'Podaj ilość, a wynik pojawi się automatycznie.'
                    : `Tej miary nie podajemy dla składnika „${ing.name.toLowerCase()}”. Wybierz: ${MEASURE_KEYS.filter((m) => hasMeasure(ing, m))
                        .map((m) => MEASURES[m].label)
                        .join(' albo ')}.`}
                </EmptyResult>
              )
            }
          />

          <ToolLayout
            form={
              <div className="space-y-6">
                <h2 className="text-[19px] font-semibold tracking-[-0.02em]">Gramy → miary</h2>
                <NumberField label={`${ing.nameGen.charAt(0).toUpperCase() + ing.nameGen.slice(1)} (gramy)`} value={gramsInput} onChange={setGramsInput} unit="g" placeholder="250" />
                <p className="text-[13px] text-gray-500">Składnik wybierasz wyżej, w przeliczniku miar na gramy.</p>
              </div>
            }
            result={
              reverse && reverse.some(Boolean) ? (
                <ResultCard>
                  <p className="text-[13px] font-medium text-gray-500">
                    {formatGrams(parseFloat(gramsInput.replace(',', '.')))} g {ing.nameGen} to około
                  </p>
                  <div className="mt-1 divide-y divide-gray-100">
                    {reverse.filter(Boolean).map(({ measure: m, value }) => (
                      <ResultRow key={m} title={MEASURES[m].label.charAt(0).toUpperCase() + MEASURES[m].label.slice(1)} value={formatMeasureValue(value)} unit={measureForm(m, value)} />
                    ))}
                  </div>
                </ResultCard>
              ) : (
                <EmptyResult>Podaj gramy, a pokażemy odpowiedniki w miarach.</EmptyResult>
              )
            }
          />

          <div className="mt-10 max-w-3xl">
            <NewsletterSignup source="konwerter" />
          </div>

          <ToolSection title="Ile gramów ma szklanka, łyżka i łyżeczka? Tabele dla składników" className="!max-w-none">
            <p className="text-[15px] text-gray-500 -mt-2 mb-8">Kliknij składnik, żeby zobaczyć pełną tabelę przeliczników w obie strony.</p>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {byGroup.map(({ group, items }) => (
                <div key={group} className="surface p-6">
                  <h3 className="text-[13px] font-semibold uppercase tracking-[0.08em] text-gray-500 mb-3">{GROUP_LABELS[group]}</h3>
                  <ul className="space-y-1.5">
                    {items.map((i) => (
                      <li key={i.slug}>
                        <Link href={`/konwerter/${i.slug}/`} className="text-[15px] text-gray-800 hover:text-brand-700 transition-colors">
                          {i.name}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </ToolSection>
        </article>
      </Container>
    </Layout>
  )
}
