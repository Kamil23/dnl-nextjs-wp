import Link from 'next/link'
import NewsletterSignup from './newsletter-signup'
import { resetConsent } from './cookie-consent'
import { InstagramIcon, TikTokIcon } from './icons'
import { SITE_TITLE, SITE_DESCRIPTION, SOCIAL_TIKTOK_URL, SOCIAL_INSTAGRAM_URL } from '../lib/constants'

// Apple-style footer: a calm newsletter band, then columns of small grey
// links separated by hairlines. Every link the old footer had is kept.
const COLUMNS = [
  {
    title: 'Przepisy',
    links: [
      { label: 'Wszystkie przepisy', href: '/kategoria/przepisy/' },
      { label: 'Śniadania', href: '/kategoria/przepisy/sniadania/' },
      { label: 'Obiad', href: '/kategoria/przepisy/obiad/' },
      { label: 'Fit słodycze', href: '/kategoria/przepisy/fit-slodycze/' },
      { label: 'Fit ciasta', href: '/kategoria/przepisy/fit-ciasta/' },
    ],
  },
  {
    title: 'Pod cel',
    links: [
      { label: 'Wysokie białko', href: '/kolekcje/wysokie-bialko/' },
      { label: 'Sycące do 500 kcal', href: '/kolekcje/glp1/' },
      { label: 'Co na obiad?', href: '/co-na-obiad/' },
      { label: 'Z lodówki', href: '/z-lodowki/' },
    ],
  },
  {
    title: 'Narzędzia',
    links: [
      { label: 'Kalkulator kalorii', href: '/kalkulator-kalorii/' },
      { label: 'Kalkulatory', href: '/kalkulatory/' },
      { label: 'Konwerter miar', href: '/konwerter/' },
      { label: 'Lista zakupów', href: '/lista-zakupow/' },
    ],
  },
  {
    title: 'Dieta na luzie',
    links: [
      { label: 'O autorce', href: '/autor/roksana/' },
      { label: 'Artykuły', href: '/kategoria/artykuly/' },
      { label: 'Zapisane przepisy', href: '/moje-przepisy/' },
    ],
  },
]

export default function Footer() {
  return (
    <footer className="print:hidden bg-gray-50">
      <section className="shell py-20 md:py-28">
        <NewsletterSignup source="stopka" variant="feature" />
      </section>

      <div className="shell text-[12px] leading-[1.6] text-gray-500">
        <div className="border-t border-gray-300/70 pt-10 pb-8 grid grid-cols-2 md:grid-cols-[1.4fr_repeat(4,1fr)] gap-x-6 gap-y-8">
          <div className="col-span-2 md:col-span-1">
            <Link
              href="/"
              className="text-[17px] font-semibold tracking-[-0.03em] text-gray-900"
            >
              dieta na luzie
            </Link>
            <p className="mt-3 max-w-[16rem]">
              {SITE_DESCRIPTION} Proste przepisy z kaloriami i makro, bez liczenia na siłę.
            </p>
            <div className="mt-4 flex gap-2">
              <a
                href={SOCIAL_TIKTOK_URL}
                target="_blank"
                rel="noreferrer"
                aria-label="TikTok - @roksanacieplicka"
                className="w-9 h-9 inline-flex items-center justify-center rounded-full bg-white text-gray-700 ring-1 ring-black/5 hover:text-gray-900 hover:ring-black/15 transition"
              >
                <TikTokIcon className="w-4 h-4" />
              </a>
              <a
                href={SOCIAL_INSTAGRAM_URL}
                target="_blank"
                rel="noreferrer"
                aria-label="Instagram - @roksanacieplicka"
                className="w-9 h-9 inline-flex items-center justify-center rounded-full bg-white text-gray-700 ring-1 ring-black/5 hover:text-gray-900 hover:ring-black/15 transition"
              >
                <InstagramIcon className="w-4 h-4" />
              </a>
            </div>
          </div>
          {COLUMNS.map((col) => (
            <nav key={col.title} aria-label={col.title}>
              <p className="font-semibold text-gray-900 mb-2">{col.title}</p>
              <ul className="space-y-1.5">
                {col.links.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} className="hover:text-gray-900 hover:underline underline-offset-2">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
        <div className="border-t border-gray-300/70 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p>
            © {new Date().getFullYear()} {SITE_TITLE}. Wszelkie prawa zastrzeżone.
          </p>
          <div className="flex flex-wrap gap-x-5 gap-y-1">
            <Link href="/polityka-prywatnosci/" className="hover:text-gray-900 hover:underline underline-offset-2">
              Polityka prywatności
            </Link>
            <Link href="/regulamin/" className="hover:text-gray-900 hover:underline underline-offset-2">
              Regulamin
            </Link>
            <button onClick={resetConsent} className="hover:text-gray-900 hover:underline underline-offset-2">
              Ustawienia cookies
            </button>
          </div>
        </div>
      </div>
    </footer>
  )
}
