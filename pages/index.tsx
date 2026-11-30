import Head from 'next/head'
import { DEFAULT_OG_IMAGE } from '../lib/og'
import { useState } from 'react'
import { GetStaticProps } from 'next'
import MoreStories from '../components/more-stories'
import Pagination from '../components/pagination'
import Layout from '../components/layout'
import HomeHero from '../components/home/home-hero'
import CategoryTiles from '../components/home/category-tiles'
import AboutBox from '../components/home/about-box'
import SeasonalSection from '../components/home/seasonal-section'
import SectionHeader from '../components/home/section-header'
import ToolsBento from '../components/home/tools-bento'
import ShoppingListPromo from '../components/home/shopping-list-promo'
import TikTokFeed, { formatViews } from '../components/home/tiktok-feed'
import {
  listPublishedRecipes,
  listTopRatedRecipes,
  listThemedRecipes,
  listTikTokVideos,
  listTikTokHits,
  getCategoryTiles,
  toListingEdge,
} from '../lib/queries'
import { MENU_EDGES } from '../lib/menu'
import { getTopReadPaths } from '../lib/server/ga'
import { getSeasonalTheme } from '../lib/seasonal'
import {
  SITE_DESCRIPTION,
  SITE_TITLE,
  SITE_URL,
  HOME_POSTS_PER_PAGE,
  SOCIAL_TIKTOK_URL,
  SOCIAL_INSTAGRAM_URL,
} from '../lib/constants'

// Publisher identity for Google (knowledge panel, sitelinks logo) + site search
// box - the live WP site emitted an Organization block on the homepage; this
// restores that brand signal from our own data.
const HOME_JSONLD = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Organization',
      '@id': `${SITE_URL}/#organization`,
      name: SITE_TITLE,
      url: `${SITE_URL}/`,
      logo: {
        '@type': 'ImageObject',
        url: `${SITE_URL}/favicon/android-chrome-512x512.png`,
        width: 512,
        height: 512,
      },
      sameAs: [SOCIAL_TIKTOK_URL, SOCIAL_INSTAGRAM_URL],
    },
    {
      '@type': 'WebSite',
      '@id': `${SITE_URL}/#website`,
      name: SITE_TITLE,
      url: `${SITE_URL}/`,
      description: SITE_DESCRIPTION,
      inLanguage: 'pl-PL',
      publisher: { '@id': `${SITE_URL}/#organization` },
      // Sitelinks searchbox: Google może pokazać pole szukania pod domeną
      potentialAction: {
        '@type': 'SearchAction',
        target: {
          '@type': 'EntryPoint',
          urlTemplate: `${SITE_URL}/szukaj/?q={search_term_string}`,
        },
        'query-input': 'required name=search_term_string',
      },
    },
  ],
}

export default function Index({ latest, collection, tiles, totalPages, tiktokVideos, tiktokHits, shots, recipeCount }) {
  // While the visitor types a query, the tile results own the page -
  // everything else steps aside so the choice is purely visual
  const [searchActive, setSearchActive] = useState(false)
  const hitViews = tiktokHits.reduce((sum, v) => sum + (v.videoViews ?? 0), 0)
  // "Ostatnio na TikToku" cards link to the recipe - only published ones
  const recentVideos = tiktokVideos.filter((v) => v.published !== false)
  return (
    <Layout menu={MENU_EDGES} preview={false}>
      <Head>
        <title>{`${SITE_TITLE} - ${SITE_DESCRIPTION}`}</title>
        <meta name="description" content={SITE_DESCRIPTION} />
        <meta
          name="robots"
          content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1"
        />
        <link rel="canonical" href={`${SITE_URL}/`} />
        {totalPages > 1 && <link rel="next" href={`${SITE_URL}/page/2/`} />}
        <meta property="og:locale" content="pl_PL" />
        <meta property="og:type" content="website" />
        <meta property="og:title" content={SITE_TITLE} />
        <meta property="og:description" content={SITE_DESCRIPTION} />
        <meta property="og:url" content={`${SITE_URL}/`} />
        <meta property="og:site_name" content={SITE_TITLE} />
        <meta property="og:image" content={DEFAULT_OG_IMAGE.url} />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta name="twitter:card" content="summary_large_image" />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(HOME_JSONLD) }}
        />
      </Head>

      <HomeHero
        shots={shots}
        recipeCount={recipeCount}
        onSearchActive={setSearchActive}
      />

      {!searchActive && (
        <>
          <CategoryTiles tiles={tiles} />

          {collection.posts.length > 0 && (
            <SeasonalSection
              eyebrow={collection.themeKey ? 'Kalendarz smaków' : 'Hity czytelników'}
              title={collection.title}
              subtitle={collection.subtitle}
              moreHref={collection.themeKey ? `/sezon/${collection.themeKey}/` : undefined}
              posts={collection.posts}
            />
          )}

          <section className="shell py-20 md:py-28">
            <SectionHeader
              title="Najnowsze przepisy"
              moreHref="/przepisy/"
              moreLabel="Wszystkie przepisy"
            />
            <div className="mt-10">
              <MoreStories posts={latest} />
            </div>
            <Pagination basePath="/" page={1} totalPages={totalPages} />
          </section>

          <ShoppingListPromo />

          <ToolsBento />

          {(tiktokHits.length > 0 || recentVideos.length > 0) && (
            <section className="bg-black text-white py-20 md:py-28 overflow-hidden">
              {tiktokHits.length > 0 && (
                <>
                  <div className="shell">
                    <SectionHeader
                      dark
                      eyebrow="Na TikToku"
                      title="Przepisy, które obejrzały miliony"
                      lead={
                        hitViews >= 100_000
                          ? `${formatViews(hitViews)} wyświetleń tych filmów. Obejrzyj tutaj, bez wychodzenia ze strony.`
                          : 'Obejrzyj tutaj, bez wychodzenia ze strony.'
                      }
                      moreHref={SOCIAL_TIKTOK_URL}
                      moreLabel="@roksanacieplicka"
                    />
                  </div>
                  <div className="mt-10">
                    <TikTokFeed label="Hity z TikToka" videos={tiktokHits} showViews mode="modal" />
                  </div>
                </>
              )}
              {recentVideos.length > 0 && (
                <>
                  <div className="shell mt-16 md:mt-20">
                    <h3 className="text-[24px] md:text-[28px] font-semibold tracking-[-0.025em] text-white">
                      Ostatnio na TikToku
                    </h3>
                  </div>
                  <div className="mt-6">
                    <TikTokFeed label="Ostatnie z TikToka" videos={recentVideos} mode="recipe" />
                  </div>
                </>
              )}
            </section>
          )}

          <AboutBox />
        </>
      )}
    </Layout>
  )
}

export const getStaticProps: GetStaticProps = async () => {
  const theme = getSeasonalTheme()
  const [all, topRated, themed, tiles, tiktokVideos, tiktokHits, topRead] = await Promise.all([
    listPublishedRecipes(),
    listTopRatedRecipes(8),
    listThemedRecipes(theme, 8),
    getCategoryTiles(),
    listTikTokVideos(8),
    listTikTokHits(8),
    getTopReadPaths(30),
  ])

  // "Kalendarz smaków": the seasonal theme owns the section when it has a
  // full row of matches. Otherwise fall back to "Hity czytelników" -
  // most-read last 30 days (GA4), or all-time top-rated until GA has data.
  let collection
  if (themed.length >= 4) {
    collection = {
      themeKey: theme.key,
      title: theme.title,
      subtitle: theme.subtitle,
      posts: themed.map(toListingEdge),
    }
  } else {
    const byUri = new Map(all.map((r) => [r.uri, r]))
    const mostRead = (topRead ?? [])
      .map(({ path }) => byUri.get(path.replace(/\?.*$/, '')))
      .filter(Boolean)
      .slice(0, 8)
    const useGa = mostRead.length >= 3
    collection = {
      themeKey: null,
      title: 'Hity czytelników ⭐',
      subtitle: useGa
        ? 'Najczęściej czytane przepisy w ostatnim miesiącu'
        : 'Najlepiej oceniane przepisy wszech czasów',
      posts: (useGa ? mostRead : topRated.slice(0, 8)).map(toListingEdge),
    }
  }

  // Hero mosaic: the 9 newest recipes with a photo (3 tiles x 3 frames),
  // so every publish shows up on the homepage within the ISR window.
  // Recipes from the last 14 days get a "Nowość" badge.
  const recipesOnly = all.filter((r) => !r.uri.startsWith('/artykuly/') && r.heroImage)
  const NEW_MS = 14 * 24 * 60 * 60 * 1000
  const shots = recipesOnly.slice(0, 9).map((r) => ({
    title: r.title,
    uri: r.uri,
    image: r.heroImage,
    isNew: !!r.publishedAt && Date.now() - r.publishedAt.getTime() < NEW_MS,
  }))

  return {
    props: {
      shots,
      recipeCount: recipesOnly.length,
      // Articles keep their place in the /page/N/ archive but don't belong
      // in the "Najnowsze przepisy" showcase
      latest: all
        .filter((r) => !r.uri.startsWith('/artykuly/'))
        .slice(0, HOME_POSTS_PER_PAGE)
        .map(toListingEdge),
      collection,
      tiles: JSON.parse(JSON.stringify(tiles)),
      totalPages: Math.ceil(all.length / HOME_POSTS_PER_PAGE),
      tiktokVideos,
      tiktokHits,
    },
    revalidate: 60,
  }
}
