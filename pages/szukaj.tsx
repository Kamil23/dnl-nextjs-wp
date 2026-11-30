import Head from 'next/head'
import { GetServerSideProps } from 'next'
import { useRouter } from 'next/router'
import { useEffect, useRef, useState } from 'react'
import Container from '../components/container'
import MoreStories from '../components/more-stories'
import { ChipRow, EmptyResult, Segmented, ToggleChip, ToolHeader } from '../components/tool-ui'
import { CloseIcon, SearchIcon } from '../components/icons'
import Layout from '../components/layout'
import {
  searchEnabled,
  searchMeiliFull,
  availableDietKeys,
  KCAL_BUCKETS,
  TIME_BUCKETS,
  HIGH_PROTEIN_MIN,
  type FacetCounts,
} from '../lib/search'
import { logSearch } from '../lib/server/search-log'
import { DIET_FACETS } from '../lib/diets'
import { MENU_EDGES } from '../lib/menu'
import { SITE_TITLE } from '../lib/constants'

// A recipe "card" - the minimal shape both the Meili hit and the Postgres row
// map to, so results render the same whichever path produced them.
type Card = {
  title: string
  uri: string
  heroImage: string | null
  lead: string | null
  protein?: number | null
}

function cardToEdge(c: Card) {
  return {
    node: {
      title: c.title,
      excerpt: c.lead ? `<p>${c.lead}</p>` : '',
      uri: c.uri,
      slug: c.uri,
      date: null,
      featuredImage: c.heroImage ? { node: { sourceUrl: c.heroImage } } : null,
      author: { node: { name: 'Roksana', firstName: null, lastName: null, avatar: { url: '' } } },
      protein: c.protein != null ? Math.round(Number(c.protein)) : null,
    },
  }
}

// A visible, clickable filter pill - surfaces every search capability up front
// (so users don't have to guess they can type "do 500 kcal") and shows a live
// count of how many recipes match, updated as they search.
// Search results are intentionally noindex - endless parameter combinations
// would only dilute the crawl budget.
export default function Search({ initialCards, initialCounts, initialTotal, dietOptions, params, searchOk }) {
  const router = useRouter()

  const [q, setQ] = useState(params.q ?? '')
  const [filters, setFilters] = useState({
    kategoria: params.kategoria ?? '',
    dieta: params.dieta ?? '',
    kcal: params.kcal ?? '',
    czas: params.czas ?? '',
    bialko: params.bialko ?? '',
    sort: params.sort ?? '',
  })
  const [cards, setCards] = useState<Card[]>(initialCards)
  const [counts, setCounts] = useState<FacetCounts | null>(initialCounts)
  const [total, setTotal] = useState<number>(initialTotal)
  const [loading, setLoading] = useState(false)

  // Skip the first effect run - the server already delivered matching results.
  const hydrated = useRef(false)
  const debounce = useRef<ReturnType<typeof setTimeout>>()

  function run(nextQ: string, nextFilters: typeof filters) {
    // Meilisearch-only: every query and filter change goes through the Meili
    // proxy - no Postgres path.
    const usp = new URLSearchParams({ facets: '1' })
    if (nextQ) usp.set('q', nextQ)
    Object.entries(nextFilters).forEach(([k, v]) => v && usp.set(k, v))
    setLoading(true)
    fetch(`/api/szukaj/?${usp.toString()}`)
      .then((r) => r.json())
      .then((data) => {
        setCards(data.hits ?? [])
        setCounts(data.counts ?? null)
        setTotal(data.total ?? (data.hits?.length ?? 0))
      })
      .catch(() => {})
      .finally(() => setLoading(false))

    // Keep the URL shareable/back-navigable without re-running SSR.
    const urlQuery: Record<string, string> = { q: nextQ, ...nextFilters }
    Object.keys(urlQuery).forEach((k) => !urlQuery[k] && delete urlQuery[k])
    router.replace({ pathname: '/szukaj/', query: urlQuery }, undefined, { shallow: true })
  }

  // Debounced text query
  useEffect(() => {
    if (!hydrated.current) { hydrated.current = true; return }
    clearTimeout(debounce.current)
    debounce.current = setTimeout(() => run(q, filters), 220)
    return () => clearTimeout(debounce.current)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q])

  function setFilter(patch: Partial<typeof filters>) {
    const next = { ...filters, ...patch }
    setFilters(next)
    run(q, next) // filters apply immediately
  }

  // Clicking an active pill again clears that filter (single-select per group).
  function toggle(key: keyof typeof filters, value: string) {
    setFilter({ [key]: filters[key] === value ? '' : value })
  }

  const anyFilter = Boolean(
    filters.kategoria || filters.dieta || filters.kcal || filters.czas || filters.bialko || filters.sort
  )

  function clearAll() {
    const cleared = { kategoria: '', dieta: '', kcal: '', czas: '', bialko: '', sort: '' }
    setFilters(cleared)
    run(q, cleared)
  }

  const posts = cards.map(cardToEdge)

  return (
    <Layout menu={MENU_EDGES} preview={false}>
      <Head>
        <title>{`Szukaj${q ? `: ${q}` : ''} - ${SITE_TITLE}`}</title>
        <meta name="robots" content="noindex, follow" />
      </Head>
      <Container>
        <ToolHeader eyebrow="Przepisy" title="Szukaj przepisu" />

        <div className="mt-8 flex max-w-[600px] items-center gap-3 rounded-full bg-white py-1.5 pl-5 pr-2 ring-1 ring-black/[0.08] shadow-card transition focus-within:ring-2 focus-within:ring-brand-500 focus-within:shadow-lift">
          <SearchIcon className="w-5 h-5 text-gray-400 shrink-0" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Wpisz nazwę lub składnik, np. cukinia, twaróg…"
            aria-label="Szukaj przepisu"
            enterKeyHint="search"
            className="min-w-0 flex-1 bg-transparent py-2.5 text-[17px] text-gray-900 placeholder:text-gray-400 focus:outline-none"
          />
          {q && (
            <button type="button" onClick={() => setQ('')} aria-label="Wyczyść" className="w-10 h-10 inline-flex items-center justify-center rounded-full text-gray-500 hover:bg-gray-100 transition">
              <CloseIcon className="w-5 h-5" />
            </button>
          )}
        </div>

        {!q && (
          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-[14px]">
            <span className="text-gray-500">Na przykład:</span>
            {['owsianka', 'kurczak', 'sernik', 'cukinia', 'twaróg'].map((s) => (
              <button key={s} type="button" onClick={() => setQ(s)} className="link-more">
                {s}
              </button>
            ))}
          </div>
        )}

        {/* Każda możliwość wyszukiwarki widoczna wprost, z licznikiem na żywo */}
        <div className="mt-8 surface p-5 sm:p-6 space-y-4">
          <ChipRow label="Kalorie">
            {KCAL_BUCKETS.map((b) => (
              <ToggleChip
                key={b}
                active={filters.kcal === String(b)}
                count={counts?.kcal?.[b]}
                disabled={!!counts && counts.kcal?.[b] === 0 && filters.kcal !== String(b)}
                onClick={() => toggle('kcal', String(b))}
              >
                do {b} kcal
              </ToggleChip>
            ))}
          </ChipRow>
          <ChipRow label="Czas">
            {TIME_BUCKETS.map((b) => (
              <ToggleChip
                key={b}
                active={filters.czas === String(b)}
                count={counts?.time?.[b]}
                disabled={!!counts && counts.time?.[b] === 0 && filters.czas !== String(b)}
                onClick={() => toggle('czas', String(b))}
              >
                {b === 60 ? 'do godziny' : `do ${b} minut`}
              </ToggleChip>
            ))}
          </ChipRow>
          <ChipRow label="Dieta">
            <ToggleChip
              active={filters.bialko === '1'}
              count={counts?.protein}
              onClick={() => setFilter({ bialko: filters.bialko === '1' ? '' : '1' })}
            >
              Wysokobiałkowe ≥{HIGH_PROTEIN_MIN}g
            </ToggleChip>
            {dietOptions.map((d) => (
              <ToggleChip
                key={d.key}
                active={filters.dieta === d.key}
                count={counts?.diet?.[d.key]}
                onClick={() => toggle('dieta', d.key)}
              >
                {d.label}
              </ToggleChip>
            ))}
          </ChipRow>
        </div>

        <div className="mt-5 mb-8 flex flex-wrap items-end justify-between gap-4">
          <div className="w-full sm:w-auto sm:min-w-[26rem]">
            <Segmented
              label="Sortuj"
              value={filters.sort}
              onChange={(v) => setFilter({ sort: v })}
              options={[
                { value: '', label: 'Najnowsze' },
                { value: 'oceny', label: 'Najlepiej oceniane' },
                { value: 'najszybsze', label: 'Najszybsze' },
              ]}
            />
          </div>
          {anyFilter && (
            <button type="button" onClick={clearAll} className="link-more">
              Wyczyść filtry
            </button>
          )}
        </div>

        {!searchOk && posts.length === 0 && !loading ? (
          <p className="text-gray-500">
            Wyszukiwarka jest chwilowo niedostępna. Spróbuj odświeżyć stronę za moment.
          </p>
        ) : posts.length > 0 ? (
          <>
            <p className={`text-[14px] mb-5 tabular-nums ${loading ? 'text-gray-400' : 'text-gray-500'}`}>
              {loading ? 'Szukam…' : `Znaleziono: ${total}`}
            </p>
            <MoreStories posts={posts} />
          </>
        ) : (
          loading ? (
            <p className="text-gray-500">Szukam…</p>
          ) : (
            <EmptyResult>Nic nie znaleziono. Spróbuj innej frazy albo wyczyść filtry.</EmptyResult>
          )
        )}
      </Container>
    </Layout>
  )
}

export const getServerSideProps: GetServerSideProps = async ({ query, req }) => {
  const params = {
    q: typeof query.q === 'string' ? query.q : '',
    kategoria: typeof query.kategoria === 'string' ? query.kategoria : '',
    dieta: typeof query.dieta === 'string' ? query.dieta : '',
    kcal: typeof query.kcal === 'string' ? query.kcal : '',
    bialko: typeof query.bialko === 'string' ? query.bialko : '',
    czas: typeof query.czas === 'string' ? query.czas : '',
    sort: typeof query.sort === 'string' ? query.sort : '',
  }

  // Meilisearch-only. No Postgres path: if Meili is unavailable the page renders
  // empty and flags it, rather than silently falling back to a weaker engine.
  let initialCards: Card[] = []
  let initialCounts: FacetCounts | null = null
  let initialTotal = 0
  let searchOk = false

  const selection = {
    categorySlug: params.kategoria || undefined,
    maxKcal: parseInt(params.kcal, 10) || undefined,
    maxTime: parseInt(params.czas, 10) || undefined,
    minProtein: params.bialko === '1' ? HIGH_PROTEIN_MIN : undefined,
    diet: params.dieta || undefined,
  }

  if (searchEnabled()) {
    try {
      const result = await searchMeiliFull(params.q, selection, params.sort || undefined)
      initialCards = result.hits.map((h) => ({ title: h.title, uri: h.uri, heroImage: h.heroImage, lead: h.lead, protein: h.protein }))
      initialCounts = result.counts
      initialTotal = result.total
      searchOk = true // an empty result set is still a valid answer
    } catch {
      // Meili errored - leave searchOk=false so the UI shows an unavailable note.
    }
  }

  await logSearch(params.q, initialTotal, 'szukaj', req)

  // Only offer diet filters that actually match something (recipes aren't
  // diet-tagged yet). null → show all once diets exist.
  const availableKeys = searchOk ? await availableDietKeys() : null
  const dietOptions = DIET_FACETS
    .filter((d) => availableKeys === null || availableKeys.includes(d.key))
    .map((d) => ({ key: d.key, label: d.label }))

  return {
    props: {
      initialCards,
      initialCounts,
      initialTotal,
      dietOptions,
      params,
      searchOk,
    },
  }
}
