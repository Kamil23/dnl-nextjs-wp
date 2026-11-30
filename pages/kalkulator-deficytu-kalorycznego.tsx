import Head from 'next/head'
import { DEFAULT_OG_IMAGE } from '../lib/og'
import Link from 'next/link'
import { useState } from 'react'
import Container from '../components/container'
import Layout from '../components/layout'
import NewsletterSignup from '../components/newsletter-signup'
import CalculatorLinks from '../components/calculator-links'
import BodyForm from '../components/body-form'
import { BigStat, EmptyResult, ResultCard, ResultRow, Segmented, ToolFaq, ToolHeader, ToolLayout } from '../components/tool-ui'
import { MENU_EDGES } from '../lib/menu'
import { SITE_TITLE, SITE_URL } from '../lib/constants'
import {
  ACTIVITY_LEVELS,
  mifflinBmr,
  tdee,
  validBody,
  deficitTarget,
  weeklyLoss,
  DEFICIT_TIERS,
  type Sex,
} from '../lib/nutrition'

// Dedicated calorie-deficit page - "kalkulator deficytu kalorycznego" is a
// distinct high-volume query from "kalkulator kalorii", worth its own URL.

const FAQ = [
  {
    q: 'Jaki deficyt kaloryczny jest bezpieczny?',
    a: 'Najczęściej zaleca się deficyt 10–20% względem całkowitego zapotrzebowania (CPM). Głębszy deficyt daje szybsze efekty, ale zwiększa ryzyko utraty mięśni, spadku energii i efektu jo-jo.',
  },
  {
    q: 'Ile można schudnąć w tydzień?',
    a: 'Zdrowe tempo to zwykle 0,3–0,7 kg tygodniowo. 1 kg tkanki tłuszczowej to około 7700 kcal, więc deficyt 500 kcal dziennie daje w przybliżeniu 0,45 kg na tydzień.',
  },
  {
    q: 'Czy można jeść za mało?',
    a: 'Tak. Zbyt niska podaż (poniżej ok. 1200 kcal u kobiet i 1500 u mężczyzn) utrudnia dostarczenie składników odżywczych i bywa niemożliwa do utrzymania. Nasz kalkulator nie schodzi poniżej tych wartości.',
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

function formatKgWeek(kg: number) {
  return `${kg.toFixed(2).replace('.', ',')} kg/tydz.`
}

export default function DeficitCalculator() {
  const [sex, setSex] = useState<Sex>('k')
  const [age, setAge] = useState('')
  const [weight, setWeight] = useState('')
  const [height, setHeight] = useState('')
  const [activity, setActivity] = useState(2)

  const a = parseInt(age, 10)
  const w = parseFloat(weight.replace(',', '.'))
  const h = parseFloat(height.replace(',', '.'))
  const valid = validBody(a, w, h)

  const bmr = valid ? mifflinBmr(sex, w, h, a) : null
  const cpm = bmr ? tdee(bmr, ACTIVITY_LEVELS[activity].factor) : null

  return (
    <Layout menu={MENU_EDGES} preview={false}>
      <Head>
        <title>{`Kalkulator deficytu kalorycznego - ${SITE_TITLE}`}</title>
        <meta name="description" content="Policz, ile kalorii jeść, żeby schudnąć. Kalkulator deficytu kalorycznego pokazuje docelowe kalorie i prognozę tempa chudnięcia dla lekkiego, umiarkowanego i agresywnego deficytu." />
        <meta
          name="robots"
          content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1"
        />
        <link rel="canonical" href={`${SITE_URL}/kalkulator-deficytu-kalorycznego/`} />
        <meta property="og:locale" content="pl_PL" />
        <meta property="og:title" content={`Kalkulator deficytu kalorycznego - ${SITE_TITLE}`} />
        <meta property="og:url" content={`${SITE_URL}/kalkulator-deficytu-kalorycznego/`} />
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
            title="Kalkulator deficytu kalorycznego"
            lead="Żeby chudnąć, trzeba jeść mniej, niż wynosi dzienne zapotrzebowanie. Policz swój deficyt i zobacz, ile kalorii jeść oraz jak szybko zejdzie waga przy różnym tempie."
          />
          <ToolLayout
            form={
              <BodyForm
                sex={sex} setSex={setSex} age={age} setAge={setAge} weight={weight} setWeight={setWeight}
                height={height} setHeight={setHeight} activity={activity} setActivity={setActivity}
              />
            }
            result={
              cpm ? (
                <>
                  <ResultCard>
                    <BigStat label="Twoje zapotrzebowanie (CPM)" value={cpm} unit="kcal" note="tyle jesz, żeby utrzymać wagę" />
                    <p className="mt-7 text-[13px] font-medium text-gray-500">Ile jeść, żeby chudnąć</p>
                    <div className="mt-1 divide-y divide-gray-100">
                      {DEFICIT_TIERS.map((t) => {
                        const target = deficitTarget(cpm, t.pct, sex)
                        const realDeficit = cpm - target.kcal
                        return (
                          <ResultRow
                            key={t.key}
                            title={t.label}
                            sub={`~${formatKgWeek(weeklyLoss(realDeficit))}${target.floored ? ' · ograniczono do minimum' : ''}`}
                            value={target.kcal}
                            unit="kcal"
                            valueSub={`−${realDeficit} kcal/dzień`}
                          />
                        )
                      })}
                    </div>
                    <p className="mt-6 text-[15px] text-gray-500">
                      Chcesz rozłożyć te kalorie na białko, tłuszcze i węgle?{' '}
                      <Link href="/kalkulator-makro/" className="link-more">Kalkulator makro</Link>
                    </p>
                  </ResultCard>
                  <div className="mt-4">
                    <NewsletterSignup source="kalkulator" />
                  </div>
                </>
              ) : (
                <EmptyResult>Uzupełnij dane, a wynik pojawi się automatycznie.</EmptyResult>
              )
            }
          />
          <ToolFaq items={FAQ} />
          <CalculatorLinks current="kalkulator-deficytu-kalorycznego" />
        </article>
      </Container>
    </Layout>
  )
}
