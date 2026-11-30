import Head from 'next/head'
import { DEFAULT_OG_IMAGE } from '../lib/og'
import Link from 'next/link'
import Container from '../components/container'
import Layout from '../components/layout'
import { ToolHeader } from '../components/tool-ui'
import { MENU_EDGES } from '../lib/menu'
import { SITE_TITLE, SITE_URL } from '../lib/constants'
import { CALCULATORS } from '../lib/calculators'

// Hub linking every calculator - a landing for "kalkulatory dietetyczne" and
// the internal-linking anchor that ties the tool cluster together.

export default function CalculatorsHub() {
  return (
    <Layout menu={MENU_EDGES} preview={false}>
      <Head>
        <title>{`Kalkulatory dietetyczne - ${SITE_TITLE}`}</title>
        <meta name="description" content="Darmowe kalkulatory dietetyczne: kalorii (BMR/CPM), deficytu kalorycznego, makroskładników, BMI i ładunku glikemicznego. Bez rejestracji." />
        <meta
          name="robots"
          content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1"
        />
        <link rel="canonical" href={`${SITE_URL}/kalkulatory/`} />
        <meta property="og:locale" content="pl_PL" />
        <meta property="og:title" content={`Kalkulatory dietetyczne - ${SITE_TITLE}`} />
        <meta property="og:url" content={`${SITE_URL}/kalkulatory/`} />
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
            title="Kalkulatory dietetyczne"
            lead="Darmowe narzędzia, które policzą za Ciebie kalorie, deficyt, makro, BMI i ładunek glikemiczny. Bez logowania - wpisujesz dane, wynik pojawia się od razu."
          />
          <ul className="mt-10 md:mt-14 grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {CALCULATORS.map((c) => (
              <li key={c.slug}>
                <Link
                  href={`/${c.slug}/`}
                  className="group flex h-full flex-col surface p-6 md:p-7 transition duration-500 ease-apple hover:bg-gray-100 hover:-translate-y-0.5"
                >
                  <span className="w-11 h-11 rounded-2xl bg-white shadow-bottomSmall flex items-center justify-center text-[22px] mb-5" aria-hidden>
                    {c.emoji}
                  </span>
                  <span className="text-[19px] font-semibold tracking-[-0.02em] mb-1.5">{c.title}</span>
                  <span className="text-[15px] leading-relaxed text-gray-500">{c.blurb}</span>
                  <span className="link-more mt-auto pt-4">Otwórz</span>
                </Link>
              </li>
            ))}
            <li>
              <Link
                href="/konwerter/"
                className="group flex h-full flex-col rounded-3xl bg-gray-900 p-6 md:p-7 text-white transition duration-500 ease-apple hover:-translate-y-0.5 hover:shadow-lift"
              >
                <span className="w-11 h-11 rounded-2xl bg-white/10 flex items-center justify-center text-[22px] mb-5" aria-hidden>
                  🥄
                </span>
                <span className="text-[19px] font-semibold tracking-[-0.02em] mb-1.5">Konwerter miar</span>
                <span className="text-[15px] leading-relaxed text-gray-400">Szklanki, łyżki i łyżeczki na gramy dla prawie 100 składników.</span>
                <span className="mt-auto pt-4 text-[15px] font-medium text-brand-400">Otwórz ›</span>
              </Link>
            </li>
          </ul>
        </article>
      </Container>
    </Layout>
  )
}
