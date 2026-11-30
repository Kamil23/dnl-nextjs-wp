import Head from 'next/head'
import { DEFAULT_OG_IMAGE } from '../../lib/og'
import Link from 'next/link'
import { GetStaticPaths, GetStaticProps } from 'next'
import Container from '../../components/container'
import Layout from '../../components/layout'
import MoreStories from '../../components/more-stories'
import { EmptyResult, ToolHeader } from '../../components/tool-ui'
import { MENU_EDGES } from '../../lib/menu'
import { SITE_TITLE, SITE_URL } from '../../lib/constants'
import { getThemeByKey, THEMES } from '../../lib/seasonal'
import { listThemedRecipes, toListingEdge } from '../../lib/queries'

// Landing page of a "Kalendarz smaków" period: every recipe of the theme,
// curated sezon-* tags first. Indexed on purpose. Seasonal queries
// ("przepisy na tłusty czwartek") build rank all year and peak on time.
export default function SeasonPage({ theme, posts }) {
  return (
    <Layout menu={MENU_EDGES} preview={false}>
      <Head>
        <title>{`${theme.title} - ${SITE_TITLE}`}</title>
        <meta name="description" content={theme.description} />
        <meta
          name="robots"
          content="index, follow, max-image-preview:large, max-snippet:-1"
        />
        <link rel="canonical" href={`${SITE_URL}/sezon/${theme.key}/`} />
        <meta property="og:locale" content="pl_PL" />
        <meta property="og:type" content="website" />
        <meta property="og:title" content={theme.title} />
        <meta property="og:description" content={theme.description} />
        <meta property="og:url" content={`${SITE_URL}/sezon/${theme.key}/`} />
        <meta property="og:site_name" content={SITE_TITLE} />
        <meta property="og:image" content={DEFAULT_OG_IMAGE.url} />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta name="twitter:card" content="summary_large_image" />
      </Head>
      <Container>
        <article>
          <ToolHeader eyebrow="Kalendarz smaków" title={theme.title} lead={theme.description} />
          <div className="mt-10 md:mt-12">
            {posts.length > 0 ? (
              <MoreStories posts={posts} eager={3} />
            ) : (
              <EmptyResult>
                Przepisy na ten okres już wkrótce. Zajrzyj do{' '}
                <Link href="/przepisy/" className="link-more">wszystkich przepisów</Link>
              </EmptyResult>
            )}
          </div>
        </article>
      </Container>
    </Layout>
  )
}

export const getStaticPaths: GetStaticPaths = async () => ({
  paths: THEMES.map((t) => ({ params: { key: t.key } })),
  fallback: false,
})

export const getStaticProps: GetStaticProps = async ({ params }) => {
  const theme = getThemeByKey(String(params.key))
  if (!theme) return { notFound: true }
  const recipes = await listThemedRecipes(theme, 100)
  return {
    props: { theme, posts: recipes.map(toListingEdge) },
    revalidate: 300,
  }
}
