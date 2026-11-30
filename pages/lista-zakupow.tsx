import Head from 'next/head'
import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import Container from '../components/container'
import Layout from '../components/layout'
import InstallPrompt from '../components/shopping-list/install-prompt'
import ListEditor from '../components/shopping-list/list-editor'
import { ShareAndroidIcon, ShareIosIcon } from '../components/icons'
import { MENU_EDGES } from '../lib/menu'
import { SITE_TITLE, SITE_URL } from '../lib/constants'
import ListSeoContent, { LIST_SEO, listJsonLd } from '../components/shopping-list/seo-content'
import { type ListOp, type ShoppingItem } from '../lib/shopping-list-ops'
import { ListStatus } from '../components/shopping-list/item-visuals'
import {
  ensureSession,
  mirrorSharedList,
  mutate,
  queueOp,
  readList,
  SHOPPING_EVENT,
  syncNow,
} from '../lib/shopping-list'
import { OUTBOX_EVENT, pending } from '../lib/list-outbox'
import {
  clearSharedListId,
  fetchSharedList,
  forgetList,
  getClientId,
  getMyLists,
  getSharedListId,
  listDisplayName,
  rememberList,
  sendTyping,
  subscribeSharedList,
  type SavedList,
} from '../lib/shared-list'

// Auto-cleanup horizon: a shopping trip is over after this long
const CLEAR_CHECKED_AFTER_MS = 12 * 60 * 60 * 1000

// Your list. Every list is a live shared session (created lazily on the
// first item), so there is no local/shared split - the share button just
// hands out the link. Other lists you joined live in "Moje listy".
export default function ShoppingListPage() {
  const [list, setList] = useState<ShoppingItem[]>([])
  const [id, setId] = useState<string | null>(null)
  const [name, setName] = useState<string | null>(null)
  const [online, setOnline] = useState(0)
  const [peerTyping, setPeerTyping] = useState(false)
  const [myLists, setMyLists] = useState<SavedList[]>([])
  const [copied, setCopied] = useState(false)
  // Platform share glyph (iOS square-with-arrow vs Material nodes) -
  // decided after mount so SSR and hydration render the same thing
  const [isIos, setIsIos] = useState(false)
  // Bumped to force a fresh SSE subscription after a transient "gone"
  const [reconnectNonce, setReconnectNonce] = useState(0)
  // Outbox status for the status line: queued ops + browser connectivity
  const [queued, setQueued] = useState(0)
  const [isOnline, setIsOnline] = useState(true)
  const [slowSave, setSlowSave] = useState(false)
  const cleanedRef = useRef(false)
  const typingClearRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const typingStopRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const typingSentAtRef = useRef(0)

  // Everything flows through localStorage + SHOPPING_EVENT: mutations and
  // SSE mirrors both write there, this effect just reads
  useEffect(() => {
    const refresh = () => {
      setList(readList())
      setId(getSharedListId())
      setMyLists(getMyLists())
    }
    refresh()
    window.addEventListener(SHOPPING_EVENT, refresh)
    setIsIos(/iphone|ipad|ipod/i.test(navigator.userAgent))
    // Offline shell + installability for the PWA (prod only - on dev the SW
    // cache serves stale webpack chunks and breaks Fast Refresh)
    if (process.env.NODE_ENV === 'production') {
      navigator.serviceWorker?.register('/sw.js').catch(() => {})
    }
    return () => window.removeEventListener(SHOPPING_EVENT, refresh)
  }, [])

  useEffect(() => {
    const refresh = () => {
      setQueued(pending(getSharedListId()).length)
      setIsOnline(navigator.onLine)
    }
    refresh()
    window.addEventListener(OUTBOX_EVENT, refresh)
    window.addEventListener(SHOPPING_EVENT, refresh)
    window.addEventListener('online', refresh)
    window.addEventListener('offline', refresh)
    return () => {
      window.removeEventListener(OUTBOX_EVENT, refresh)
      window.removeEventListener(SHOPPING_EVENT, refresh)
      window.removeEventListener('online', refresh)
      window.removeEventListener('offline', refresh)
    }
  }, [])

  // Show "Zapisywanie…" only when a send is overdue (> 1.2 s), so a normal
  // tick on good signal doesn't flash a status
  useEffect(() => {
    if (!queued) {
      setSlowSave(false)
      return
    }
    const t = setTimeout(() => setSlowSave(true), 1200)
    return () => clearTimeout(t)
  }, [queued])

  // Reminders-style cleanup: items checked off longer than 12h ago are a
  // finished shopping trip - clear them once per visit
  useEffect(() => {
    if (cleanedRef.current) return
    const cutoff = Date.now() - CLEAR_CHECKED_AFTER_MS
    if (list.some((i) => i.checked && (i.checkedAt ?? 0) < cutoff)) {
      cleanedRef.current = true
      mutate({ op: 'clearChecked', checkedBefore: cutoff })
    }
  }, [list])

  // Live subscription to my own session
  useEffect(() => {
    if (!id) return
    return subscribeSharedList(id, {
      onList: (data) => mirrorSharedList(data, id),
      // Live connection (re)established = network is back: push the queue
      onOpen: () => syncNow(),
      onMeta: (meta) => {
        setName(meta.name)
        rememberList(id, meta.name, meta.createdAt)
        setMyLists(getMyLists())
      },
      onPresence: (count) => setOnline(count),
      onTyping: (payload) => {
        if (payload.clientId === getClientId()) return
        if (typingClearRef.current) clearTimeout(typingClearRef.current)
        setPeerTyping(payload.typing)
        if (payload.typing) {
          typingClearRef.current = setTimeout(() => setPeerTyping(false), 6000)
        }
      },
      onGone: async () => {
        // Dropping the list is destructive - double-check it truly expired
        // before acting (a flaky connection must not orphan the session)
        try {
          if ((await fetchSharedList(id)) !== null) {
            setReconnectNonce((n) => n + 1)
            return
          }
        } catch {
          setReconnectNonce((n) => n + 1)
          return
        }
        // Session really expired - the localStorage cache survives and the
        // next mutation recreates a fresh session from it
        forgetList(id)
        clearSharedListId()
        setId(null)
        setName(null)
        setOnline(0)
        setMyLists(getMyLists())
      },
    })
  }, [id, reconnectNonce])

  function handleTyping(typing: boolean) {
    if (!id) return
    if (typingStopRef.current) clearTimeout(typingStopRef.current)
    if (!typing) {
      sendTyping(id, false)
      return
    }
    const now = Date.now()
    if (now - typingSentAtRef.current > 2500) {
      typingSentAtRef.current = now
      sendTyping(id, true)
    }
    typingStopRef.current = setTimeout(() => sendTyping(id, false), 4000)
  }

  async function rename(newName: string) {
    const trimmed = newName.trim()
    if (!trimmed) return
    setName(trimmed)
    try {
      const listId = await ensureSession()
      rememberList(listId, trimmed)
      queueOp(listId, { op: 'rename', name: trimmed })
    } catch {}
  }

  async function shareLink() {
    try {
      const listId = await ensureSession()
      const url = `${window.location.origin}/lista-zakupow/${listId}/`
      if (navigator.share) {
        await navigator.share({ title: name || 'Lista zakupów', url })
      } else {
        await navigator.clipboard.writeText(url)
        setCopied(true)
        setTimeout(() => setCopied(false), 2000)
      }
    } catch {}
  }

  // Fresh empty list: just detach the current session - the next added
  // item lazily creates a new one. The old list stays in "Moje listy".
  function newList() {
    clearSharedListId()
    mirrorSharedList([])
    setName(null)
    setOnline(0)
    setPeerTyping(false)
  }

  return (
    <Layout menu={MENU_EDGES} preview={false}>
      <Head>
        {/* SSR (what Google sees) has no list name yet -> the SEO title; a
            named list swaps in its own name client-side for the tab */}
        <title>{name ? `${name} - ${SITE_TITLE}` : LIST_SEO.title}</title>
        <meta name="description" content={LIST_SEO.description} />
        <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1" />
        <link rel="canonical" href={`${SITE_URL}${LIST_SEO.path}`} />
        <meta property="og:locale" content="pl_PL" />
        <meta property="og:type" content="website" />
        <meta property="og:title" content={LIST_SEO.title} />
        <meta property="og:description" content={LIST_SEO.description} />
        <meta property="og:url" content={`${SITE_URL}${LIST_SEO.path}`} />
        <meta property="og:site_name" content={SITE_TITLE} />
        <meta property="og:image" content={LIST_SEO.ogImage} />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta name="twitter:card" content="summary_large_image" />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(listJsonLd()) }}
        />
        {/* The shopping list is its own "app": amber cart icons override
            the site-wide dnl set (same keys as in Meta) */}
        <link
          key="apple-touch-icon"
          rel="apple-touch-icon"
          sizes="180x180"
          href="/favicon/lista/apple-touch-icon.png"
        />
        <link
          key="icon-32"
          rel="icon"
          type="image/png"
          sizes="32x32"
          href="/favicon/lista/favicon-32x32.png"
        />
        <link
          key="icon-16"
          rel="icon"
          type="image/png"
          sizes="16x16"
          href="/favicon/lista/favicon-16x16.png"
        />
      </Head>
      <Container>
        <article className="max-w-xl mx-auto pt-10 md:pt-16">
          <div className="flex items-start justify-between gap-4">
            <EditableTitle name={name} onRename={rename} />
            {/* Sharing is THE feature of this list - a real button, not a hint icon */}
            <button
              onClick={shareLink}
              className={`btn shrink-0 mt-1 max-sm:px-4 max-sm:py-2 ${copied ? 'bg-emerald-50 text-emerald-700' : 'btn-dark'}`}
            >
              {copied ? (
                'Skopiowano link'
              ) : (
                <>
                  {isIos ? <ShareIosIcon className="w-4 h-4" /> : <ShareAndroidIcon className="w-4 h-4" />}
                  Udostępnij
                </>
              )}
            </button>
          </div>

          <div className="mt-2 mb-6 min-h-[21px]">
            <ListStatus
              online={online}
              total={list.length}
              checked={list.filter((i) => i.checked).length}
              queued={queued}
              sync={!isOnline ? 'offline' : slowSave ? 'saving' : null}
            />
          </div>

          <ListEditor
            items={list}
            dispatch={(op: ListOp) => mutate(op)}
            onTyping={handleTyping}
            typingActive={peerTyping}
          />

          {list.length === 0 ? (
            <div className="mt-2 surface p-6 text-center">
              <p className="text-[15px] leading-relaxed text-gray-600">
                Dopisz coś powyżej albo dodaj składniki z dowolnego przepisu przyciskiem{' '}
                <span className="font-semibold text-gray-900">„Dodaj do listy zakupów”</span>, od razu
                w ilościach na Twoje porcje.
              </p>
              <Link href="/przepisy/" className="link-more mt-4">
                Przeglądaj przepisy
              </Link>
            </div>
          ) : (
            <p className="mt-4 text-[13px] text-gray-500 text-center">
              Lista działa na żywo: wyślij link, a każdy zobaczy zmiany od razu.
            </p>
          )}

          {myLists.length > 0 && (
            <section className="mt-16">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-[22px] font-semibold tracking-[-0.022em]">Moje listy</h2>
                {(id || list.length === 0) && (
                  <button onClick={newList} className="text-[15px] font-medium text-brand-700 hover:text-brand-800 transition">
                    Nowa lista
                  </button>
                )}
              </div>
              {/* iOS grouped list: one rounded surface, hairline-separated rows */}
              <ul className="surface overflow-hidden divide-y divide-gray-200/70">
                {myLists.map((l) => {
                  const isCurrent = l.id === id
                  return (
                    <li key={l.id} className="group flex items-center gap-3 px-5 py-3.5">
                      {isCurrent ? (
                        <span className="flex-1 text-[17px] text-gray-900 truncate">
                          {listDisplayName(l, myLists)}
                        </span>
                      ) : (
                        <Link
                          href={`/lista-zakupow/${l.id}/`}
                          className="flex-1 text-[17px] text-gray-900 hover:text-brand-700 transition truncate"
                        >
                          {listDisplayName(l, myLists)}
                        </Link>
                      )}
                      {isCurrent ? (
                        <span className="text-[13px] text-gray-500">otwarta</span>
                      ) : (
                        <button
                          onClick={() => {
                            forgetList(l.id)
                            setMyLists(getMyLists())
                          }}
                          aria-label={`Usuń listę ${l.name || ''} z moich list`}
                          className="text-[13px] text-gray-400 hover:text-red-500 transition sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100"
                        >
                          Usuń
                        </button>
                      )}
                    </li>
                  )
                })}
              </ul>
            </section>
          )}

          <InstallPrompt />

          <ListSeoContent />
        </article>
      </Container>
    </Layout>
  )
}

// Freshlist's tap-to-edit list title with confirm/cancel
function EditableTitle({
  name,
  onRename,
}: {
  name: string | null
  onRename: (name: string) => void
}) {
  const [editing, setEditing] = useState(false)
  const [value, setValue] = useState(name || '')

  useEffect(() => setValue(name || ''), [name])

  if (editing) {
    return (
      <div className="flex items-center gap-3 flex-1 min-w-0">
        <input
          type="text"
          autoFocus
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              onRename(value)
              setEditing(false)
            }
            if (e.key === 'Escape') {
              setValue(name || '')
              setEditing(false)
            }
          }}
          className="flex-1 min-w-0 text-[30px] sm:text-[36px] md:text-[44px] font-semibold tracking-[-0.035em] leading-tight border-b-2 border-brand-500 focus:outline-none bg-transparent"
        />
        <button
          onClick={() => {
            onRename(value)
            setEditing(false)
          }}
          className="text-[15px] font-semibold text-brand-700 shrink-0"
        >
          Gotowe
        </button>
      </div>
    )
  }

  return (
    <h1
      onClick={() => setEditing(true)}
      title="Kliknij, aby zmienić nazwę"
      className="min-w-0 text-[30px] sm:text-[36px] md:text-[44px] font-semibold tracking-[-0.035em] leading-tight cursor-text hover:text-gray-600 transition-colors"
    >
      {name || 'Lista zakupów'}
    </h1>
  )
}
