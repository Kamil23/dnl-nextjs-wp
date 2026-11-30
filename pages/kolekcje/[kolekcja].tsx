import Head from 'next/head'
import { DEFAULT_OG_IMAGE } from '../../lib/og'
import Link from 'next/link'
import { GetStaticPaths, GetStaticProps } from 'next'
import Container from '../../components/container'
import MoreStories from '../../components/more-stories'
import Layout from '../../components/layout'
import { EmptyResult, ToolFaq, ToolHeader } from '../../components/tool-ui'
import { przepisow } from '../../lib/plural'
import NewsletterSignup from '../../components/newsletter-signup'
import { toListingEdge, listHighProteinRecipes, listGlp1FriendlyRecipes } from '../../lib/queries'
import { getCollection, COLLECTION_SLUGS, type CollectionDef } from '../../lib/collections'
import { MENU_EDGES } from '../../lib/menu'
import { SITE_TITLE, SITE_URL } from '../../lib/constants'

// Definicje kolekcji (treść, SEO, FAQ) żyją w lib/collections.ts - jedno źródło
// prawdy dla tej strony i sitemapy. Tu zostają tylko loadery: który zestaw
// przepisów należy do danej kolekcji (makra per porcja decydują).
const LOADERS: Record<string, () => Promise<any[]>> = {
  'wysokie-bialko': () => listHighProteinRecipes(),
  glp1: () => listGlp1FriendlyRecipes(),
}

export default function CollectionPage({ slug, def, posts }: { slug: string; def: CollectionDef; posts: any[] }) {
  const canonical = `${SITE_URL}/kolekcje/${slug}/`

  const faqSchema = def.faq
    ? {
        '@context': 'https://schema.org/',
        '@type': 'FAQPage',
        mainEntity: def.faq.map((f) => ({
          '@type': 'Question',
          name: f.q,
          acceptedAnswer: { '@type': 'Answer', text: f.a },
        })),
      }
    : null

  return (
    <Layout menu={MENU_EDGES} preview={false}>
      <Head>
        <title>{`${def.seoTitle} - ${SITE_TITLE}`}</title>
        <meta name="description" content={def.description} />
        <meta
          name="robots"
          content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1"
        />
        <link rel="canonical" href={canonical} />
        <meta property="og:locale" content="pl_PL" />
        <meta property="og:title" content={`${def.h1} - ${SITE_TITLE}`} />
        <meta property="og:description" content={def.description} />
        <meta property="og:url" content={canonical} />
        <meta property="og:site_name" content={SITE_TITLE} />
        <meta property="og:image" content={DEFAULT_OG_IMAGE.url} />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta name="twitter:card" content="summary_large_image" />
        {faqSchema && (
          <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
        )}
      </Head>
      <Container>
        <ToolHeader eyebrow="Kolekcja" title={def.h1} lead={def.intro[0]} />
        {def.intro.slice(1).map((p) => (
          <p key={p.slice(0, 24)} className="mt-4 max-w-2xl text-[17px] leading-relaxed text-gray-500">
            {p}
          </p>
        ))}
        {def.notes?.map((n) => (
          <p key={n.slice(0, 24)} className="mt-6 max-w-2xl surface !rounded-2xl px-5 py-4 text-[13px] leading-relaxed text-gray-500">
            {n}
          </p>
        ))}

        {posts.length > 0 ? (
          <div className="mt-12">
            <p className="text-[14px] text-gray-500 mb-5 tabular-nums">
              {posts.length} {przepisow(posts.length)} w kolekcji
            </p>
            <MoreStories posts={posts} eager={3} />
          </div>
        ) : (
          <div className="mt-12 max-w-2xl">
            <EmptyResult>
              Kolekcja dopiero się zbiera - nowe przepisy z odpowiednimi makrami trafiają tu automatycznie. Zobacz wszystkie{' '}
              <Link href="/kategoria/przepisy/" className="link-more">przepisy</Link>
            </EmptyResult>
          </div>
        )}

        {def.faq && <ToolFaq items={def.faq} />}

        <div className="mt-16 max-w-3xl">
          <NewsletterSignup source="kolekcje" />
        </div>
      </Container>
    </Layout>
  )
}

export const getStaticProps: GetStaticProps = async ({ params }) => {
  const slug = params?.kolekcja as string
  const def = getCollection(slug)
  const loader = LOADERS[slug]
  if (!def || !loader) return { notFound: true }

  const recipes = await loader()

  return {
    props: {
      slug,
      def,
      posts: recipes.map(toListingEdge),
    },
    revalidate: 3600,
  }
}

export const getStaticPaths: GetStaticPaths = async () => {
  return {
    paths: COLLECTION_SLUGS.map((k) => ({ params: { kolekcja: k } })),
    fallback: 'blocking',
  }
}
