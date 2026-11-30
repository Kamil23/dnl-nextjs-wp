import Head from 'next/head'
import { DEFAULT_OG_IMAGE } from '../lib/og'
import Link from 'next/link'
import { useState } from 'react'
import Container from '../components/container'
import Layout from '../components/layout'
import NewsletterSignup from '../components/newsletter-signup'
import CalculatorLinks from '../components/calculator-links'
import BodyForm from '../components/body-form'
import { BigStat, EmptyResult, ResultCard, ResultRow, ToolFaq, ToolHeader, ToolLayout } from '../components/tool-ui'
import { MENU_EDGES } from '../lib/menu'
import { SITE_TITLE, SITE_URL } from '../lib/constants'
import { ACTIVITY_LEVELS, mifflinBmr, tdee, validBody, type Sex } from '../lib/nutrition'

// Own BMR/CPM calculator (Mifflin-St Jeor) - replaces the old WP plugin page
// at the same URL, same title/description as the live site.

const FAQ = [
  {
    q: 'Czym różni się BMR od CPM?',
    a: 'BMR (podstawowa przemiana materii) to kalorie, które organizm zużywa w spoczynku na podtrzymanie funkcji życiowych. CPM (całkowita przemiana materii) to BMR pomnożone przez współczynnik aktywności - czyli ile realnie potrzebujesz przy swoim trybie życia.',
  },
  {
    q: 'Ile kalorii jeść, żeby schudnąć?',
    a: 'Najczęściej celuje się w deficyt 10–20% względem CPM. Dokładne wartości i tempo chudnięcia policzysz w kalkulatorze deficytu kalorycznego.',
  },
  {
    q: 'Jak dokładny jest wzór Mifflina-St Jeor?',
    a: 'To jeden z najdokładniejszych wzorów szacunkowych dla populacji ogólnej, ale wynik jest orientacyjny - realne zapotrzebowanie zależy też od masy mięśniowej, genetyki i stanu zdrowia.',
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

export default function CalorieCalculator() {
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
        <title>{`Kalkulator kalorii (BMR i CPM) - ${SITE_TITLE}`}</title>
        <meta name="description" content="Oblicz podstawową przemianę materii (BMR) i całkowite dzienne zapotrzebowanie kaloryczne (CPM) wzorem Mifflina-St Jeor. Za darmo, bez rejestracji." />
        <meta
          name="robots"
          content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1"
        />
        <link rel="canonical" href={`${SITE_URL}/kalkulator-kalorii/`} />
        <meta property="og:locale" content="pl_PL" />
        <meta property="og:title" content={`Kalkulator kalorii (BMR i CPM) - ${SITE_TITLE}`} />
        <meta property="og:url" content={`${SITE_URL}/kalkulator-kalorii/`} />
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
            title="Kalkulator kalorii"
            lead="Oblicz swoją podstawową przemianę materii (BMR) i całkowite dzienne zapotrzebowanie kaloryczne (CPM) według wzoru Mifflina-St Jeor."
          />
          <ToolLayout
            form={
              <BodyForm
                sex={sex} setSex={setSex} age={age} setAge={setAge} weight={weight} setWeight={setWeight}
                height={height} setHeight={setHeight} activity={activity} setActivity={setActivity}
              />
            }
            result={
              bmr && cpm ? (
                <>
                  <ResultCard>
                    <BigStat label="Całkowite zapotrzebowanie (CPM)" value={cpm} unit="kcal" note="tyle jesz dziennie, żeby utrzymać wagę" />
                    <div className="mt-6 border-t border-gray-100 divide-y divide-gray-100">
                      <ResultRow title="BMR" sub="podstawowa przemiana materii" value={bmr} unit="kcal" />
                      <ResultRow title="Chcesz schudnąć?" sub="deficyt ok. 15%" value={Math.round(cpm * 0.85)} unit="kcal" />
                      <ResultRow title="Budujesz masę?" sub="nadwyżka ok. 10%" value={Math.round(cpm * 1.1)} unit="kcal" />
                    </div>
                    <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2">
                      <Link href="/kalkulator-deficytu-kalorycznego/" className="link-more">Policz deficyt dokładnie</Link>
                      <Link href="/kalkulator-makro/" className="link-more">Rozłóż na makro</Link>
                    </div>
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
          <CalculatorLinks current="kalkulator-kalorii" />
        </article>
      </Container>
    </Layout>
  )
}
