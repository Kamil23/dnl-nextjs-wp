import Link from 'next/link'
import Container from '../components/container'
import Layout from '../components/layout'
import { MENU_EDGES } from '../lib/menu'

// Branded 404 - a renamed/removed slug should land the visitor (and a crawler)
// back inside the site, not on Next's bare default error page.
export default function NotFound() {
  return (
    <Layout menu={MENU_EDGES} preview={false}>
      <Container>
        <section className="min-h-[52vh] flex flex-col items-center justify-center text-center py-24">
          <p className="text-[96px] md:text-[140px] font-semibold leading-none tracking-[-0.05em] text-gradient mb-6">404</p>
          <h1 className="text-[32px] md:text-[44px] font-semibold tracking-[-0.03em] leading-tight mb-4">
            Nie znaleźliśmy tej strony
          </h1>
          <p className="text-[17px] md:text-[19px] text-gray-500 max-w-md mb-10">
            Ten przepis mógł zmienić adres albo go u nas nie ma. Zajrzyj do
            wszystkich przepisów, poszukaj czegoś dobrego, albo wróć na start.
          </p>
          <div className="flex flex-wrap gap-3 justify-center">
            <Link
              href="/"
              className="btn btn-dark"
            >
              Strona główna
            </Link>
            <Link
              href="/przepisy/"
              className="btn btn-secondary"
            >
              Wszystkie przepisy
            </Link>
            <Link
              href="/szukaj/"
              className="btn btn-secondary"
            >
              Szukaj
            </Link>
          </div>
        </section>
      </Container>
    </Layout>
  )
}
