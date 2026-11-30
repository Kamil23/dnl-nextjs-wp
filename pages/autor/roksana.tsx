import Head from 'next/head'
import Link from 'next/link'
import { GetStaticProps } from 'next'
import Container from '../../components/container'
import Layout from '../../components/layout'
import Image from 'next/image'
import SectionHeader from '../../components/home/section-header'
import MoreStories from '../../components/more-stories'
import { listTopRatedRecipes, toListingEdge } from '../../lib/queries'
import { MENU_EDGES } from '../../lib/menu'
import {
  SITE_TITLE,
  SITE_URL,
  AUTHOR_NAME,
  AUTHOR_PAGE_PATH,
  AUTHOR_AVATAR_URL,
  SOCIAL_TIKTOK_URL,
  SOCIAL_INSTAGRAM_URL,
} from '../../lib/constants'

// Encja autorki (Person) - kotwica E-E-A-T dla Recipe JSON-LD i sygnał
// autorskości dla Google/AI. Statyczna, treść biura trzymamy w kodzie
// dopóki nie powstanie panel "o mnie" w adminie.

const BIO = [
  'Cześć, jestem Roksana. Gotuję na luzie - bez wagi co do grama tam, gdzie może być na oko, i z gramem tam, gdzie decyduje o wszystkim. Na dietanaluzie.pl pokazuję, że zdrowe jedzenie nie wymaga rewolucji ani specjalnych sklepów: wystarczy kilka dobrych nawyków i przepisy, które wychodzą za pierwszym razem.',
  'Każdy przepis na tej stronie przechodzi przez moją kuchnię zanim trafi na bloga - gotuję go, fotografuję i opisuję tak, jak sama bym chciała przeczytać. Makra liczę do każdego przepisu, a oceny pod nimi pochodzą od osób, które naprawdę ugotowały.',
]

const PERSON_SCHEMA = {
  '@context': 'https://schema.org/',
  '@type': 'Person',
  name: AUTHOR_NAME,
  url: `${SITE_URL}${AUTHOR_PAGE_PATH}`,
  image: `${SITE_URL}${AUTHOR_AVATAR_URL}`,
  jobTitle: 'Autorka bloga kulinarnego',
  worksFor: { '@type': 'Organization', name: SITE_TITLE, url: `${SITE_URL}/` },
  description:
    'Autorka bloga dietanaluzie.pl - przepisy zdrowej kuchni bez komplikacji, testowane we własnej kuchni.',
  sameAs: [SOCIAL_INSTAGRAM_URL, SOCIAL_TIKTOK_URL],
}

export default function AuthorPage({ posts }: { posts: any[] }) {
  const canonical = `${SITE_URL}${AUTHOR_PAGE_PATH}`

  return (
    <Layout menu={MENU_EDGES} preview={false}>
      <Head>
        <title>{`${AUTHOR_NAME} – o autorce - ${SITE_TITLE}`}</title>
        <meta
          name="description"
          content={`${AUTHOR_NAME} - autorka bloga ${SITE_TITLE}. Przepisy testowane we własnej kuchni, makra policzone do każdej porcji.`}
        />
        <meta
          name="robots"
          content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1"
        />
        <link rel="canonical" href={canonical} />
        <meta property="og:locale" content="pl_PL" />
        <meta property="og:type" content="profile" />
        <meta property="og:title" content={`${AUTHOR_NAME} – o autorce - ${SITE_TITLE}`} />
        <meta property="og:url" content={canonical} />
        <meta property="og:image" content={`${SITE_URL}${AUTHOR_AVATAR_URL}`} />
        <meta property="og:site_name" content={SITE_TITLE} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(PERSON_SCHEMA) }} />
      </Head>
      <Container>
        <article>
          <div className="pt-10 md:pt-16 grid md:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] gap-10 md:gap-14 lg:gap-20 items-center">
            <div className="relative aspect-[4/5] max-w-sm md:max-w-none w-full overflow-hidden rounded-[32px] bg-gray-100 animate-scale-in">
              <Image src={AUTHOR_AVATAR_URL} alt={AUTHOR_NAME} fill priority sizes="(max-width: 768px) 384px, 480px" className="object-cover" />
            </div>
            <div>
              <p className="eyebrow mb-3">Autorka</p>
              <h1 className="text-[40px] sm:text-[52px] lg:text-[60px] font-semibold leading-[1.04] tracking-[-0.04em]">{AUTHOR_NAME}</h1>
              <p className="mt-2 text-[17px] text-gray-500">za {SITE_TITLE.toLowerCase()}</p>
              <div className="mt-8 space-y-4">
                {BIO.map((p) => (
                  <p key={p.slice(0, 24)} className="text-[17px] md:text-[19px] leading-relaxed text-gray-600">
                    {p}
                  </p>
                ))}
              </div>
              <div className="mt-9 flex flex-wrap items-center gap-3">
                <a href={SOCIAL_TIKTOK_URL} target="_blank" rel="noreferrer" className="btn btn-dark btn-lg">
                  TikTok
                </a>
                <a href={SOCIAL_INSTAGRAM_URL} target="_blank" rel="noreferrer" className="btn btn-secondary btn-lg">
                  Instagram
                </a>
                <Link href="/kategoria/przepisy/" className="link-more ml-2">
                  Wszystkie przepisy
                </Link>
              </div>
            </div>
          </div>

          {posts.length > 0 && (
            <section className="mt-24 md:mt-32">
              <SectionHeader title="Najlepiej oceniane przepisy" moreHref="/przepisy/" moreLabel="Wszystkie przepisy" />
              <div className="mt-10">
                <MoreStories posts={posts.slice(0, 6)} />
              </div>
            </section>
          )}
        </article>
      </Container>
    </Layout>
  )
}

export const getStaticProps: GetStaticProps = async () => {
  const recipes = await listTopRatedRecipes(4)
  return {
    props: { posts: recipes.map(toListingEdge) },
    revalidate: 3600,
  }
}
