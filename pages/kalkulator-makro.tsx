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
  macroSplit,
  type Sex,
  type MacroGoal,
} from '../lib/nutrition'

// Macro calculator - takes body metrics + goal, derives calories, splits into
// protein / fat / carbs. Protein anchored to bodyweight (matters for the
// high-protein & GLP-1 audience the kolekcje pages already target).

const GOALS: { key: MacroGoal; label: string; factor: number }[] = [
  { key: 'redukcja', label: 'Redukcja (chudnięcie)', factor: 0.8 },
  { key: 'utrzymanie', label: 'Utrzymanie wagi', factor: 1 },
  { key: 'masa', label: 'Budowa masy', factor: 1.1 },
]

// Short labels for the segmented control (full labels stay in GOALS)
const GOAL_SHORT: Record<MacroGoal, string> = { redukcja: 'Redukcja', utrzymanie: 'Utrzymanie', masa: 'Masa' }

const FAQ = [
  {
    q: 'Ile białka dziennie jeść?',
    a: 'Przy aktywnym trybie życia i redukcji zwykle celuje się w 1,6–2,2 g białka na kilogram masy ciała. Nasz kalkulator przyjmuje 2,0 g/kg na redukcji, 1,8 g/kg na masie i 1,6 g/kg przy utrzymaniu.',
  },
  {
    q: 'Jak rozłożyć makroskładniki?',
    a: 'Najpierw ustalamy białko (na podstawie wagi), potem tłuszcze (25–30% kalorii), a węglowodany dopełniają resztę energii. 1 g białka i węglowodanów to 4 kcal, 1 g tłuszczu to 9 kcal.',
  },
  {
    q: 'Czy makro są ważniejsze niż kalorie?',
    a: 'O zmianie masy ciała decyduje bilans kaloryczny. Makroskładniki wpływają na sytość, skład ciała i samopoczucie - dlatego warto pilnować obu naraz.',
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

export default function MacroCalculator() {
  const [sex, setSex] = useState<Sex>('k')
  const [age, setAge] = useState('')
  const [weight, setWeight] = useState('')
  const [height, setHeight] = useState('')
  const [activity, setActivity] = useState(2)
  const [goalKey, setGoalKey] = useState<MacroGoal>('redukcja')

  const a = parseInt(age, 10)
  const w = parseFloat(weight.replace(',', '.'))
  const h = parseFloat(height.replace(',', '.'))
  const valid = validBody(a, w, h)

  const goal = GOALS.find((g) => g.key === goalKey)!
  const bmr = valid ? mifflinBmr(sex, w, h, a) : null
  const cpm = bmr ? tdee(bmr, ACTIVITY_LEVELS[activity].factor) : null
  const kcal = cpm ? Math.round(cpm * goal.factor) : null
  const macros = kcal && valid ? macroSplit(kcal, goalKey, w) : null

  const MACRO_ROWS = macros
    ? [
        { label: 'Białko', grams: macros.protein, kcal: macros.protein * 4, bar: 'bg-brand-500' },
        { label: 'Tłuszcze', grams: macros.fat, kcal: macros.fat * 9, bar: 'bg-rose-400' },
        { label: 'Węglowodany', grams: macros.carbs, kcal: macros.carbs * 4, bar: 'bg-brand-200' },
      ]
    : []

  return (
    <Layout menu={MENU_EDGES} preview={false}>
      <Head>
        <title>{`Kalkulator makroskładników - ${SITE_TITLE}`}</title>
        <meta name="description" content="Policz zapotrzebowanie na białko, tłuszcze i węglowodany. Kalkulator makro dobiera makroskładniki pod Twój cel: redukcję, utrzymanie lub budowę masy." />
        <meta
          name="robots"
          content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1"
        />
        <link rel="canonical" href={`${SITE_URL}/kalkulator-makro/`} />
        <meta property="og:locale" content="pl_PL" />
        <meta property="og:title" content={`Kalkulator makroskładników - ${SITE_TITLE}`} />
        <meta property="og:url" content={`${SITE_URL}/kalkulator-makro/`} />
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
            title="Kalkulator makroskładników"
            lead="Ustal, ile białka, tłuszczu i węglowodanów jeść dziennie pod swój cel. Kalkulator liczy zapotrzebowanie kaloryczne i rozkłada je na makro."
          />
          <ToolLayout
            form={
              <BodyForm
                sex={sex} setSex={setSex} age={age} setAge={setAge} weight={weight} setWeight={setWeight}
                height={height} setHeight={setHeight} activity={activity} setActivity={setActivity}
              >
                <Segmented<MacroGoal>
                  label="Cel"
                  value={goalKey}
                  onChange={setGoalKey}
                  options={GOALS.map((g) => ({ value: g.key, label: GOAL_SHORT[g.key] }))}
                />
              </BodyForm>
            }
            result={
              macros && kcal ? (
                <>
                  <ResultCard>
                    <BigStat label={`Cel kaloryczny · ${GOALS.find((g) => g.key === goalKey)!.label.toLowerCase()}`} value={kcal} unit="kcal / dzień" />
                    {/* energy split bar, same colours as the recipe page */}
                    <div className="mt-6 flex h-2 w-full gap-[3px]" aria-hidden>
                      {MACRO_ROWS.map((m) => (
                        <span key={m.label} className={`${m.bar} h-full rounded-full`} style={{ width: `${(m.kcal / kcal) * 100}%` }} />
                      ))}
                    </div>
                    <div className="mt-3 divide-y divide-gray-100">
                      {MACRO_ROWS.map((m) => (
                        <ResultRow key={m.label} accent={m.bar} title={m.label} value={m.grams} unit="g" valueSub={`${Math.round(m.kcal)} kcal`} />
                      ))}
                    </div>
                    <p className="mt-6 text-[15px] text-gray-500">
                      Szukasz przepisów pod te makro?{' '}
                      <Link href="/kolekcje/wysokie-bialko/" className="link-more">Wysokobiałkowe przepisy</Link>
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
          <CalculatorLinks current="kalkulator-makro" />
        </article>
      </Container>
    </Layout>
  )
}
