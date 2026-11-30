import Head from 'next/head'
import Link from 'next/link'
import { useRouter } from 'next/router'
import { useEffect, useState } from 'react'
import Container from '../../components/container'
import { StatusMessage } from '../../components/tool-ui'
import Layout from '../../components/layout'
import { MENU_EDGES } from '../../lib/menu'
import { SITE_TITLE } from '../../lib/constants'
import { mirrorSharedList } from '../../lib/shopping-list'
import { fetchSharedList, rememberList, setSharedListId } from '../../lib/shared-list'

// Join page: opening a shared link makes that session your current list
// (it lands in "Moje listy" too) and drops you on the list page. The
// previous list stays in the registry, nothing is lost.
export default function JoinSharedListPage() {
  const router = useRouter()
  const id = typeof router.query.id === 'string' ? router.query.id : null
  const [gone, setGone] = useState(false)

  useEffect(() => {
    if (!id) return
    let cancelled = false
    let retry: ReturnType<typeof setTimeout>
    const open = () =>
      fetchSharedList(id).then(
        (res) => {
          if (cancelled) return
          if (!res) {
            setGone(true)
            return
          }
          rememberList(id, res.name, res.createdAt)
          setSharedListId(id)
          mirrorSharedList(res.data)
          router.replace('/lista-zakupow/')
        },
        () => {
          // Network hiccup ≠ missing list - keep trying quietly
          if (!cancelled) retry = setTimeout(open, 2500)
        }
      )
    open()
    return () => {
      cancelled = true
      clearTimeout(retry)
    }
  }, [id, router])

  return (
    <Layout menu={MENU_EDGES} preview={false}>
      <Head>
        <title>{`Wspólna lista zakupów - ${SITE_TITLE}`}</title>
        <meta name="robots" content="noindex, nofollow" />
      </Head>
      <Container>
        <article className="max-w-xl mx-auto pt-10 md:pt-16">
          {gone ? (
            <StatusMessage
              tone="warning"
              title="Ta lista już nie istnieje"
              actions={<Link href="/lista-zakupow/" className="btn btn-dark btn-lg">Wróć do swojej listy</Link>}
            >
              Lista wygasła albo została usunięta. Twoje własne listy znajdziesz w zakładce „Moje listy”.
            </StatusMessage>
          ) : (
            <p className="text-center text-[15px] text-gray-500 py-24 animate-pulse">Otwieranie listy…</p>
          )}
        </article>
      </Container>
    </Layout>
  )
}
