import Head from 'next/head'
import { DEFAULT_OG_IMAGE } from '../lib/og'
import { useState } from 'react'
import Container from '../components/container'
import Layout from '../components/layout'
import NewsletterSignup from '../components/newsletter-signup'
import CalculatorLinks from '../components/calculator-links'
import { BigStat, EmptyResult, NumberField, ResultCard, SelectField, TABLE, ToolFaq, ToolHeader, ToolLayout, ToolSection } from '../components/tool-ui'
import { MENU_EDGES } from '../lib/menu'
import { SITE_TITLE, SITE_URL } from '../lib/constants'
import { GI_PRODUCTS, glycemicLoad, glBand, giBand } from '../lib/nutrition'

// Glycemic-load calculator. GI alone ignores portion size; GL = GI × carbs/100
// answers "how much will this portion actually spike me" - the number that
// matters for the insulin-resistance audience the research flagged as a gap.

const FAQ = [
  {
    q: 'Czym różni się indeks glikemiczny od ładunku glikemicznego?',
    a: 'Indeks glikemiczny (IG) mówi, jak szybko dany produkt podnosi cukier, ale nie uwzględnia porcji. Ładunek glikemiczny (ŁG) łączy IG z ilością węglowodanów w Twojej porcji, więc lepiej oddaje realny wpływ posiłku na glukozę.',
  },
  {
    q: 'Jak obliczyć ładunek glikemiczny?',
    a: 'ŁG = IG × węglowodany przyswajalne (g) ÷ 100. Przykład: 150 g banana (IG 51, ~23 g węgli/100 g) to 51 × 34,5 ÷ 100 ≈ 17,6 - ładunek średni.',
  },
  {
    q: 'Jakie wartości ładunku glikemicznego są niskie?',
    a: 'Dla pojedynczej porcji: ŁG poniżej 10 to niski, 10–19 średni, 20 i więcej wysoki. Przy insulinooporności zwykle celuje się w posiłki o niskim i średnim ładunku.',
  },
]

const faqSchema = {
  '@context': 'https://schema.org/',
  '@type': 'FAQPage',
  mainEntity: FAQ.map((f) => ({
    '@type': 'Question',
    name: f.q,
    acceptedAnswer: { '@type': 'Answer', text: f.a },
  })),
}

const BAND_COLORS: Record<string, string> = {
  niski: 'text-emerald-600',
  sredni: 'text-brand-700',
  wysoki: 'text-red-600',
}

export default function GlycemicCalculator() {
  const [productSlug, setProductSlug] = useState(GI_PRODUCTS[0].slug)
  const [portion, setPortion] = useState('150')

  const product = GI_PRODUCTS.find((p) => p.slug === productSlug)!
  const grams = parseFloat(portion.replace(',', '.'))
  const valid = grams > 0 && grams < 2000

  const carbsInPortion = valid ? (product.carbsPer100g * grams) / 100 : null
  const gl = carbsInPortion != null ? glycemicLoad(product.gi, carbsInPortion) : null
  const band = gl != null ? glBand(gl) : null

  return (
    <Layout menu={MENU_EDGES} preview={false}>
      <Head>
        <title>{`Kalkulator ładunku glikemicznego (IG) - ${SITE_TITLE}`}</title>
        <meta name="description" content="Policz ładunek glikemiczny porcji na podstawie indeksu glikemicznego i ilości węglowodanów. Przydatne przy insulinooporności i cukrzycy. Tabela IG popularnych produktów." />
        <meta
          name="robots"
          content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1"
        />
        <link rel="canonical" href={`${SITE_URL}/kalkulator-indeksu-glikemicznego/`} />
        <meta property="og:locale" content="pl_PL" />
        <meta property="og:title" content={`Kalkulator ładunku glikemicznego (IG) - ${SITE_TITLE}`} />
        <meta property="og:url" content={`${SITE_URL}/kalkulator-indeksu-glikemicznego/`} />
        <meta property="og:site_name" content={SITE_TITLE} />
        <meta property="og:image" content={DEFAULT_OG_IMAGE.url} />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta name="twitter:card" content="summary_large_image" />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      </Head>
      <Container>
        <article>
          <ToolHeader
            eyebrow="Kalkulator"
            title="Kalkulator ładunku glikemicznego"
            lead={
              <>
                Indeks glikemiczny (IG) nie uwzględnia wielkości porcji - dlatego liczy się{' '}
                <strong className="font-semibold text-gray-700">ładunek glikemiczny</strong> (ŁG). Wybierz produkt i podaj ile go
                zjadasz, a policzymy realny wpływ na poziom cukru.
              </>
            }
          />
          <ToolLayout
            form={
              <div className="space-y-6">
                <SelectField label="Produkt" value={productSlug} onChange={setProductSlug}>
                  {GI_PRODUCTS.map((p) => (
                    <option key={p.slug} value={p.slug}>
                      {p.name} (IG {p.gi})
                    </option>
                  ))}
                </SelectField>
                <NumberField label="Porcja" value={portion} onChange={setPortion} unit="g" placeholder="150" />
              </div>
            }
            result={
              gl != null && band && carbsInPortion != null ? (
                <>
                  <ResultCard>
                    <BigStat
                      label="Ładunek glikemiczny porcji"
                      value={gl.toFixed(1).replace('.', ',')}
                      tone={BAND_COLORS[band.key]}
                      note={<span className={`font-semibold ${BAND_COLORS[band.key]}`}>ładunek {band.label}</span>}
                    />
                    <p className="mt-6 text-[15px] leading-relaxed text-gray-600">
                      Porcja {Math.round(grams)} g zawiera ok. {carbsInPortion.toFixed(0)} g węglowodanów. Indeks glikemiczny produktu to{' '}
                      {product.gi} ({giBand(product.gi).label}).
                    </p>
                  </ResultCard>
                  <div className="mt-4">
                    <NewsletterSignup source="kalkulator" />
                  </div>
                </>
              ) : (
                <EmptyResult>Podaj poprawną wielkość porcji, a wynik pojawi się automatycznie.</EmptyResult>
              )
            }
          />

          <ToolSection title="Indeks glikemiczny popularnych produktów">
            <div className={TABLE.wrap}>
              <div className="overflow-x-auto">
                <table className={TABLE.table}>
                  <thead className={TABLE.head}>
                    <tr>
                      <th className={TABLE.th}>Produkt</th>
                      <th className={`${TABLE.th} text-right`}>IG</th>
                      <th className={`${TABLE.th} text-right`}>Węgle / 100 g</th>
                    </tr>
                  </thead>
                  <tbody className={TABLE.body}>
                    {GI_PRODUCTS.map((p) => (
                      <tr key={p.slug}>
                        <td className={TABLE.td}>{p.name}</td>
                        <td className={`${TABLE.td} text-right font-semibold tabular-nums ${BAND_COLORS[giBand(p.gi).key]}`}>{p.gi}</td>
                        <td className={`${TABLE.td} text-right text-gray-600 tabular-nums`}>{p.carbsPer100g} g</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
            <p className="text-[13px] text-gray-500 mt-3">
              Wartości orientacyjne - IG zmienia się z dojrzałością, obróbką i stopniem ugotowania produktu.
            </p>
          </ToolSection>

          <ToolFaq items={FAQ} />
          <CalculatorLinks current="kalkulator-indeksu-glikemicznego" />
        </article>
      </Container>
    </Layout>
  )
}
