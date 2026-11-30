import Head from 'next/head'
import { DEFAULT_OG_IMAGE } from '../lib/og'
import { useState } from 'react'
import Container from '../components/container'
import Layout from '../components/layout'
import NewsletterSignup from '../components/newsletter-signup'
import CalculatorLinks from '../components/calculator-links'
import { BigStat, EmptyResult, NumberField, ResultCard, TABLE, ToolFaq, ToolHeader, ToolLayout, ToolSection } from '../components/tool-ui'
import { MENU_EDGES } from '../lib/menu'
import { SITE_TITLE, SITE_URL } from '../lib/constants'
import { bmi, bmiBand, healthyWeightRange, BMI_BANDS } from '../lib/nutrition'

// BMI is one of the highest-volume health queries in Polish; standalone page
// with its own canonical + FAQ schema so it can rank (and get cited) on its own.

const FAQ = [
  {
    q: 'Jak obliczyć BMI?',
    a: 'BMI = masa ciała (kg) podzielona przez wzrost (m) do kwadratu. Przykład: przy 65 kg i 170 cm to 65 / (1,7 × 1,7) = 22,5.',
  },
  {
    q: 'Jakie BMI jest prawidłowe?',
    a: 'Za wagę prawidłową uznaje się BMI od 18,5 do 24,9. Poniżej 18,5 to niedowaga, 25–29,9 nadwaga, a 30 i więcej otyłość.',
  },
  {
    q: 'Czy BMI jest wiarygodne?',
    a: 'BMI to szybki wskaźnik przesiewowy, ale nie odróżnia mięśni od tłuszczu ani nie uwzględnia rozkładu tkanki. U osób bardzo umięśnionych lub w ciąży bywa mylące - traktuj go orientacyjnie.',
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
  niedowaga: 'text-sky-600',
  norma: 'text-emerald-600',
  nadwaga: 'text-brand-700',
  otylosc: 'text-red-600',
}

// Horizontal BMI scale (15-40) with the four bands and a marker at the result
const SCALE_MIN = 15
const SCALE_MAX = 40
const SCALE_BANDS = [
  { to: 18.5, cls: 'bg-sky-400' },
  { to: 25, cls: 'bg-emerald-500' },
  { to: 30, cls: 'bg-brand-400' },
  { to: SCALE_MAX, cls: 'bg-red-500' },
]
function BmiScale({ value }: { value: number }) {
  const pct = (v: number) => ((Math.min(Math.max(v, SCALE_MIN), SCALE_MAX) - SCALE_MIN) / (SCALE_MAX - SCALE_MIN)) * 100
  let from = SCALE_MIN
  return (
    <div className="mt-7" aria-hidden>
      <div className="relative">
        <div className="flex h-2 gap-[3px]">
          {SCALE_BANDS.map((b) => {
            const w = pct(b.to) - pct(from)
            from = b.to
            return <span key={b.to} className={`${b.cls} h-full rounded-full`} style={{ width: `${w}%` }} />
          })}
        </div>
        <span
          className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-4 h-4 rounded-full bg-white ring-[3px] ring-gray-900 shadow transition-[left] duration-500 ease-apple"
          style={{ left: `${pct(value)}%` }}
        />
      </div>
      {/* threshold labels sit exactly under the band boundaries */}
      <div className="relative mt-2 h-4 text-[12px] text-gray-500 tabular-nums">
        {[18.5, 25, 30].map((t) => (
          <span key={t} className="absolute -translate-x-1/2" style={{ left: `${pct(t)}%` }}>
            {String(t).replace('.', ',')}
          </span>
        ))}
      </div>
    </div>
  )
}

export default function BmiCalculator() {
  const [weight, setWeight] = useState('')
  const [height, setHeight] = useState('')

  const w = parseFloat(weight.replace(',', '.'))
  const h = parseFloat(height.replace(',', '.'))
  const valid = w > 20 && w < 400 && h > 100 && h < 250

  const value = valid ? bmi(w, h) : null
  const band = value != null ? bmiBand(value) : null
  const range = valid ? healthyWeightRange(h) : null

  return (
    <Layout menu={MENU_EDGES} preview={false}>
      <Head>
        <title>{`Kalkulator BMI - ${SITE_TITLE}`}</title>
        <meta name="description" content="Oblicz BMI (wskaźnik masy ciała) online. Podaj wagę i wzrost, a zobaczysz swój wynik, kategorię i zakres wagi prawidłowej. Za darmo, bez rejestracji." />
        <meta
          name="robots"
          content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1"
        />
        <link rel="canonical" href={`${SITE_URL}/kalkulator-bmi/`} />
        <meta property="og:locale" content="pl_PL" />
        <meta property="og:title" content={`Kalkulator BMI - ${SITE_TITLE}`} />
        <meta property="og:url" content={`${SITE_URL}/kalkulator-bmi/`} />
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
            title="Kalkulator BMI"
            lead="BMI (wskaźnik masy ciała) to szybki sposób sprawdzenia, czy Twoja waga mieści się w normie dla Twojego wzrostu. Podaj dwie wartości, a wynik policzy się od razu."
          />
          <ToolLayout
            form={
              <div className="grid grid-cols-2 gap-3">
                <NumberField label="Waga" value={weight} onChange={setWeight} unit="kg" placeholder="65" />
                <NumberField label="Wzrost" value={height} onChange={setHeight} unit="cm" placeholder="170" />
              </div>
            }
            result={
              value != null && band && range ? (
                <>
                  <ResultCard>
                    <BigStat label="Twoje BMI" value={value.toFixed(1).replace('.', ',')} tone={BAND_COLORS[band.key]} note={<span className={`font-semibold ${BAND_COLORS[band.key]}`}>{band.label}</span>} />
                    <BmiScale value={value} />
                    <p className="mt-6 text-[15px] leading-relaxed text-gray-600">
                      Waga prawidłowa dla wzrostu {Math.round(h)} cm to ok.{' '}
                      <strong className="font-semibold text-gray-900">{range[0]}–{range[1]} kg</strong> (BMI 18,5–24,9).
                    </p>
                  </ResultCard>
                  <div className="mt-4">
                    <NewsletterSignup source="kalkulator" />
                  </div>
                </>
              ) : (
                <EmptyResult>Uzupełnij wagę i wzrost, a wynik pojawi się automatycznie.</EmptyResult>
              )
            }
          />

          <ToolSection title="Zakresy BMI">
            <div className={TABLE.wrap}>
              <table className={TABLE.table}>
                <thead className={TABLE.head}>
                  <tr>
                    <th className={TABLE.th}>Kategoria</th>
                    <th className={`${TABLE.th} text-right`}>BMI</th>
                  </tr>
                </thead>
                <tbody className={TABLE.body}>
                  {BMI_BANDS.map((b) => (
                    <tr key={b.key}>
                      <td className={`${TABLE.td} font-medium ${BAND_COLORS[b.key]}`}>{b.label}</td>
                      <td className={`${TABLE.td} text-right text-gray-600 tabular-nums`}>
                        {(b.min === 0 ? `< ${b.max}` : b.max === Infinity ? `≥ ${b.min}` : `${b.min} – ${(b.max - 0.1).toFixed(1)}`).replace(/\./g, ',')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </ToolSection>

          <ToolFaq items={FAQ} />
          <CalculatorLinks current="kalkulator-bmi" />
        </article>
      </Container>
    </Layout>
  )
}
