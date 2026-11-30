import Link from 'next/link'
import Container from '../components/container'
import Layout from '../components/layout'
import { MENU_EDGES } from '../lib/menu'

// Branded 500 - keep the brand and a way back even when the server errors.
export default function ServerError() {
  return (
    <Layout menu={MENU_EDGES} preview={false}>
      <Container>
        <section className="min-h-[56vh] flex flex-col items-center justify-center text-center py-24">
          <p className="text-[96px] md:text-[140px] font-semibold leading-none tracking-[-0.05em] text-gradient mb-6">500</p>
          <h1 className="text-[32px] md:text-[44px] font-semibold tracking-[-0.03em] leading-tight mb-4">Coś poszło nie tak</h1>
          <p className="text-[17px] md:text-[19px] text-gray-500 max-w-md mb-10">
            Po naszej stronie wystąpił błąd. Spróbuj odświeżyć stronę za chwilę, albo wróć na stronę główną.
          </p>
          <div className="flex flex-wrap gap-3 justify-center">
            <Link href="/" className="btn btn-dark">Strona główna</Link>
            <Link href="/przepisy/" className="btn btn-secondary">Wszystkie przepisy</Link>
          </div>
        </section>
      </Container>
    </Layout>
  )
}
