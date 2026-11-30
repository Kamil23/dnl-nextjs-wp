import Head from 'next/head'
import { GetStaticPaths, GetStaticProps } from 'next'
import Container from '../components/container'
import InfiniteRecipes from '../components/infinite-recipes'
import PostBody from '../components/post-body'
import MoreStories from '../components/more-stories'
import PostHeader from '../components/post-header'
import PostTitle from '../components/post-title'
import CategoryNav from '../components/category-nav'
import { ToolHeader } from '../components/tool-ui'
import { przepisow } from '../lib/plural'
import SectionHeader from '../components/home/section-header'
import Layout from '../components/layout'
import Tags from '../components/tags'
import RecipeHero from '../components/recipe/recipe-hero'
import SearchHero from '../components/home/search-hero'
import IngredientsCard from '../components/recipe/ingredients-card'
import StepsList from '../components/recipe/steps-list'
import MacroTable from '../components/recipe/macro-table'
import TikTokEmbed from '../components/recipe/tiktok-embed'
import ShareCard from '../components/recipe/share-card'
import RatingWidget from '../components/recipe/rating-widget'
import SponsorCard from '../components/recipe/sponsor-card'
import CommentsSection from '../components/recipe/comments-section'
import { stripRecipeBlocks } from '../lib/recipe-parser'
import {
  getRecipeByUri,
  getPageByUri,
  getAllRecipeUris,
  getAllPageUris,
  getRedirectBySource,
  listRecipeArchive,
  listPublishedRecipes,
  toLegacyPost,
  toListingEdge,
} from '../lib/queries'
import { buildSeoForRecipe, buildSeoForPage, pagedSeo } from '../lib/seo'
import { MENU_EDGES } from '../lib/menu'
import { SITE_URL, CATEGORY_POSTS_PER_PAGE } from '../lib/constants'
import ShareBtns from '../components/share-btns'
import Breadcrumbs from '../components/breadcrumbs'
import RecipeSchema from '../components/recipe-schema'
import NewsletterSignup from '../components/newsletter-signup'
import WpSeo from '../components/wp-seo'
import SubstitutionsCard from '../components/recipe/substitutions-card'
import { listApprovedSubstitutions } from '../lib/substitutions'

// Sweet-category slugs pick the "fit słodycze" magnet; everything else gets
// the quick-meals one (matches the intent of the organic top pages)
const SWEET_CATEGORY_SLUGS = new Set(['fit-ciasta', 'fit-slodycze', 'slodycze-domowe', 'wypieki'])

// Recipes and static pages live at their original WordPress permalinks -
// the URL set is the SEO contract with Google and never changes.
export default function Content({
  kind,
  recipe,
  post,
  page,
  morePosts,
  introHtml,
  seo,
  listingTitle,
  listingCount,
  pageNum,
  totalPages,
  substitutions,
}) {
  // Articles always use the article template, whatever data they carry
  const isArticle = kind === 'recipe' && recipe.uri.startsWith('/artykuly/')
  const structured =
    kind === 'recipe' &&
    !isArticle &&
    (recipe.ingredientGroups.some((g) => g.items.length > 0) || recipe.steps.length > 0)

  return (
    <Layout menu={MENU_EDGES} preview={false}>
      <Container>
        <WpSeo seo={seo} />
        {kind === 'recipe' && structured ? (
          <>
            <article>
              <RecipeSchema recipe={recipe} />
              <div className="print:hidden">
                <Breadcrumbs categories={post.categories.edges} title={post.title} />
              </div>
              <div className="mt-6 md:mt-8">
                <RecipeHero recipe={recipe} />
              </div>

              <section
                id="przepis"
                className="mt-16 md:mt-24 grid grid-cols-[minmax(0,1fr)] lg:grid-cols-[minmax(0,400px)_minmax(0,1fr)] gap-10 lg:gap-14 items-start scroll-mt-20"
              >
                <div className="lg:sticky lg:top-20">
                  <IngredientsCard recipe={recipe} substitutions={substitutions ?? []} />
                  <SponsorCard sponsor={recipe.sponsor} />
                  <div className="mt-4 hidden lg:block">
                    <NewsletterSignup
                      source={
                        recipe.categories.some((c) => SWEET_CATEGORY_SLUGS.has(c.slug))
                          ? 'recipe-slodkie'
                          : 'recipe-slone'
                      }
                    />
                  </div>
                </div>
                <div>
                  <StepsList steps={recipe.steps} />
                  <MacroTable recipe={recipe} />
                  <SubstitutionsCard items={substitutions ?? []} />
                  {recipe.videoUrl && (
                    <div id="wideo" className="scroll-mt-20">
                      <TikTokEmbed url={recipe.videoUrl} title={recipe.title} poster={recipe.heroImage} />
                    </div>
                  )}
                  <RatingWidget recipeId={recipe.id} rating={recipe.rating} />
                  <ShareCard url={post.link} mediaUrl={post.featuredImage?.node.sourceUrl} title={post.title} />
                  <div className="mt-4 lg:hidden">
                    <NewsletterSignup
                      source={
                        recipe.categories.some((c) => SWEET_CATEGORY_SLUGS.has(c.slug))
                          ? 'recipe-slodkie'
                          : 'recipe-slone'
                      }
                    />
                  </div>
                </div>
              </section>

              {introHtml && (
                <div className="print:hidden mt-20 md:mt-28">
                  <h2 className="text-[28px] md:text-[32px] font-semibold tracking-[-0.025em] mb-2 max-w-prose mx-auto">
                    Kilka słów o tym przepisie
                  </h2>
                  <PostBody content={introHtml} />
                </div>
              )}

              <div className="print:hidden mt-20 max-w-prose mx-auto">
                <CommentsSection recipeId={recipe.id} comments={recipe.comments} />
              </div>

              <div className="print:hidden">
                <footer>
                  {post.tags.edges.length > 0 && <Tags tags={post.tags} />}
                </footer>
              </div>
            </article>

            <div className="print:hidden mt-24 md:mt-32">
              {morePosts.length > 0 && (
                <section className="mb-20 md:mb-28">
                  <SectionHeader title="Zobacz też" moreHref="/przepisy/" moreLabel="Wszystkie przepisy" />
                  <div className="mt-10">
                    <MoreStories posts={morePosts} />
                  </div>
                </section>
              )}
              <SearchHero compact />
            </div>
          </>
        ) : kind === 'recipe' ? (
          <>
            <article>
              <RecipeSchema recipe={recipe} />
              <Breadcrumbs categories={post.categories.edges} title={post.title} />
              <PostHeader
                title={post.title}
                coverImage={post.featuredImage}
                date={post.date}
                author={post.author}
                categories={post.categories}
              />
              <PostBody content={post.content} />
              <footer>
                {post.tags.edges.length > 0 && <Tags tags={post.tags} />}
              </footer>
              <ShareBtns url={post.link} mediaUrl={post.featuredImage?.node.sourceUrl} title={post.title} />
              <div className="mt-20 max-w-prose mx-auto">
                <CommentsSection recipeId={recipe.id} comments={recipe.comments} />
              </div>
            </article>

            <div className="print:hidden mt-24 md:mt-32">
              {morePosts.length > 0 && (
                <section className="mb-20 md:mb-28">
                  <SectionHeader title="Zobacz też" moreHref="/przepisy/" moreLabel="Wszystkie przepisy" />
                  <div className="mt-10">
                    <MoreStories posts={morePosts} />
                  </div>
                </section>
              )}
              <SearchHero compact />
            </div>
          </>
        ) : kind === 'listing' ? (
          <article>
            <Head>
              {pageNum > 1 && (
                <link
                  rel="prev"
                  href={
                    pageNum === 2
                      ? `${SITE_URL}/przepisy/`
                      : `${SITE_URL}/przepisy/page/${pageNum - 1}/`
                  }
                />
              )}
              {pageNum < totalPages && (
                <link rel="next" href={`${SITE_URL}/przepisy/page/${pageNum + 1}/`} />
              )}
            </Head>
            <ToolHeader
              eyebrow="Wszystkie przepisy"
              title={listingTitle}
              lead={listingCount ? `${listingCount} ${przepisow(listingCount)}, każdy z kaloriami i makro na porcję.` : undefined}
            />
            <CategoryNav active="/przepisy/" />
            <div className="mt-10" />
            <InfiniteRecipes
              key={pageNum}
              initialPosts={morePosts}
              startPage={pageNum}
              totalPages={totalPages}
              basePath="/przepisy/"
            />
          </article>
        ) : (
          <article className="max-w-prose mx-auto">
            <PostTitle center={false}>{page.title}</PostTitle>
            <div className="mt-8 [&>div]:max-w-none">
              <PostBody content={page.contentHtml} />
            </div>
          </article>
        )}
      </Container>
    </Layout>
  )
}

export const getStaticProps: GetStaticProps = async ({ params }) => {
  const segments = Array.isArray(params.uri) ? params.uri : [params.uri]
  const uri = `/${segments.join('/')}/`

  // /przepisy/ is the recipe archive (a WP query-loop page on the old site,
  // canonical → /kategoria/przepisy/) - render it as the standard tile
  // listing instead of the raw block HTML. /przepisy/<slug>/ stays a recipe.
  const isRecipeArchive =
    segments[0] === 'przepisy' &&
    (segments.length === 1 || (segments.length === 3 && segments[1] === 'page'))

  if (isRecipeArchive) {
    let pageNum = 1
    if (segments.length === 3) {
      pageNum = parseInt(segments[2], 10)
      if (!Number.isInteger(pageNum) || pageNum < 2) {
        return { notFound: true, revalidate: 60 }
      }
    }

    const allRecipes = await listRecipeArchive()

    const totalPages = Math.max(1, Math.ceil(allRecipes.length / CATEGORY_POSTS_PER_PAGE))
    const pageRecipes = allRecipes.slice(
      (pageNum - 1) * CATEGORY_POSTS_PER_PAGE,
      pageNum * CATEGORY_POSTS_PER_PAGE
    )
    if (pageNum > 1 && pageRecipes.length === 0) {
      return { notFound: true, revalidate: 60 }
    }

    const wpPage = await getPageByUri('/przepisy/')
    const seo = buildSeoForPage(wpPage ?? { title: 'Przepisy', uri: '/przepisy/' })

    return {
      props: {
        kind: 'listing',
        listingTitle: wpPage?.title ?? 'Przepisy',
        listingCount: allRecipes.length,
        morePosts: pageRecipes.map(toListingEdge),
        pageNum,
        totalPages,
        seo: JSON.parse(JSON.stringify(pagedSeo(seo, pageNum, totalPages))),
      },
      revalidate: 60,
    }
  }

  const recipe = await getRecipeByUri(uri)
  if (recipe) {
    const all = await listPublishedRecipes()
    const morePosts = all
      .filter((r) => r.uri !== recipe.uri)
      .slice(0, 6)
      .map(toListingEdge)
    const substitutions = await listApprovedSubstitutions(recipe.id)

    return {
      props: {
        kind: 'recipe',
        recipe: JSON.parse(JSON.stringify(recipe)),
        post: JSON.parse(JSON.stringify(toLegacyPost(recipe, SITE_URL))),
        morePosts,
        introHtml: recipe.contentHtml ? stripRecipeBlocks(recipe.contentHtml) : null,
        seo: JSON.parse(JSON.stringify(buildSeoForRecipe(recipe))),
        substitutions: JSON.parse(JSON.stringify(substitutions)),
      },
      revalidate: 60,
    }
  }

  const page = await getPageByUri(uri)
  if (page) {
    return {
      props: {
        kind: 'page',
        page: JSON.parse(JSON.stringify(page)),
        morePosts: [],
        seo: JSON.parse(JSON.stringify(buildSeoForPage(page))),
      },
      revalidate: 60,
    }
  }

  // Nothing lives here - honour a curated redirect (old WP URLs, slug
  // collisions from re-imports) before giving up with a 404
  const redirect = await getRedirectBySource(uri)
  if (redirect) {
    return {
      redirect: { destination: redirect.targetPath, permanent: redirect.permanent },
      revalidate: 60,
    }
  }

  return { notFound: true, revalidate: 60 }
}

export const getStaticPaths: GetStaticPaths = async () => {
  const [recipeUris, pageUris] = await Promise.all([
    getAllRecipeUris(),
    getAllPageUris(),
  ])

  return {
    paths: [...recipeUris, ...pageUris].map(({ uri }) => ({
      params: { uri: uri.split('/').filter(Boolean) },
    })),
    fallback: 'blocking',
  }
}
