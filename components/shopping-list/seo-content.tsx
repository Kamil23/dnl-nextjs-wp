import Link from "next/link";
import { SITE_TITLE, SITE_URL } from "../../lib/constants";

// Indexable landing content for /lista-zakupow/. The page itself is a client
// app (the list lives in localStorage + a live session), so without this the
// server HTML would be an empty list. Rendered below the app: first-time
// visitors and Google get the explanation, regulars scroll past it.
// FAQ answers must match FAQ_JSONLD word for word (Google's guideline).

export const LIST_SEO = {
  path: "/lista-zakupow/",
  title: `Wspólna lista zakupów online bez logowania - ${SITE_TITLE}`,
  description:
    "Darmowa lista zakupów na telefon, którą dzielisz z domownikami. Zmiany widać od razu u wszystkich, bez zakładania konta. Składniki z przepisów dodasz jednym kliknięciem.",
  ogImage: `${SITE_URL}/og/lista-zakupow.png`,
};

const STEPS = [
  {
    title: "Dopisz produkty",
    text: "Wpisz, czego potrzebujesz, albo dodaj składniki prosto z przepisu. Ilości przeliczą się na liczbę porcji, którą wybierzesz.",
  },
  {
    title: "Wyślij link",
    text: "Stuknij „Udostępnij” i wyślij link domownikom: SMS-em, w Messengerze albo na WhatsAppie. Nikt nie musi zakładać konta.",
  },
  {
    title: "Róbcie zakupy razem",
    text: "Każdy odhacza to, co włożył do koszyka. Lista odświeża się na żywo u wszystkich, więc nic się nie dubluje.",
  },
];

export const FAQ = [
  {
    q: "Czy lista zakupów jest darmowa?",
    a: "Tak. Lista zakupów na dietanaluzie.pl jest całkowicie darmowa i nie wymaga zakładania konta.",
  },
  {
    q: "Czy muszę zakładać konto, żeby udostępnić listę?",
    a: "Nie. Wystarczy wysłać link do listy. Każdy, kto go otworzy, może dopisywać i odhaczać produkty bez logowania.",
  },
  {
    q: "Jak działa wspólna lista zakupów na żywo?",
    a: "Wszystkie osoby z linkiem widzą tę samą listę. Gdy ktoś doda albo odhaczy produkt, zmiana pojawia się od razu u pozostałych. Widać też, ile osób ma listę otwartą w tej chwili.",
  },
  {
    q: "Jak dodać składniki z przepisu do listy zakupów?",
    a: "Na stronie dowolnego przepisu kliknij „Dodaj do listy zakupów”. Składniki trafią na listę w ilościach przeliczonych na wybraną liczbę porcji, z podpisem, z którego przepisu pochodzą.",
  },
  {
    q: "Czy lista działa w sklepie bez zasięgu?",
    a: "Tak. Dodaj listę do ekranu głównego telefonu, a otworzy się jak aplikacja także tam, gdzie nie ma zasięgu. Możesz wtedy normalnie odhaczać i dopisywać produkty, a zmiany wyślą się same, gdy wróci internet.",
  },
  {
    q: "Czy mogę mieć kilka list zakupów?",
    a: "Tak. Możesz założyć osobne listy, na przykład na weekend i na imprezę. Wszystkie listy, które otworzysz, znajdziesz w sekcji „Moje listy”.",
  },
];

export function listJsonLd() {
  const url = `${SITE_URL}${LIST_SEO.path}`;
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebApplication",
        "@id": `${url}#app`,
        name: `Lista zakupów ${SITE_TITLE}`,
        url,
        description: LIST_SEO.description,
        applicationCategory: "LifestyleApplication",
        operatingSystem: "Android, iOS, Windows, macOS",
        browserRequirements: "Wymaga przeglądarki z obsługą JavaScript",
        inLanguage: "pl-PL",
        isAccessibleForFree: true,
        offers: { "@type": "Offer", price: "0", priceCurrency: "PLN" },
        featureList: [
          "Wspólna lista zakupów na żywo",
          "Udostępnianie linkiem bez zakładania konta",
          "Dodawanie składników z przepisów z przeliczeniem porcji",
          "Działanie offline po dodaniu do ekranu głównego",
        ],
        image: LIST_SEO.ogImage,
        publisher: { "@id": `${SITE_URL}/#organization` },
      },
      {
        "@type": "FAQPage",
        "@id": `${url}#faq`,
        mainEntity: FAQ.map((f) => ({
          "@type": "Question",
          name: f.q,
          acceptedAnswer: { "@type": "Answer", text: f.a },
        })),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Strona główna", item: `${SITE_URL}/` },
          { "@type": "ListItem", position: 2, name: "Lista zakupów", item: url },
        ],
      },
    ],
  };
}

export default function ListSeoContent() {
  return (
    <section className="mt-24 md:mt-32 border-t border-gray-200 pt-16 md:pt-20" aria-labelledby="jak-dziala">
      <h2 id="jak-dziala" className="text-[28px] md:text-[34px] font-semibold tracking-[-0.03em] leading-tight">
        Wspólna lista zakupów, która działa na żywo
      </h2>
      <p className="mt-4 text-[17px] leading-relaxed text-gray-600">
        Jedna lista dla całego domu: Ty dopisujesz produkty, ktoś inny odhacza je w sklepie, a zmiany widać od razu
        na każdym telefonie. Bez aplikacji do instalowania i bez zakładania konta.
      </p>

      <ol className="mt-10 surface divide-y divide-gray-200/70">
        {STEPS.map((s, i) => (
          <li key={s.title} className="flex gap-4 p-5 md:p-6">
            <span className="w-8 h-8 shrink-0 rounded-full bg-white text-[15px] font-semibold text-gray-900 shadow-bottomSmall flex items-center justify-center tabular-nums">
              {i + 1}
            </span>
            <div>
              <h3 className="text-[17px] font-semibold tracking-[-0.015em] leading-8">{s.title}</h3>
              <p className="mt-0.5 text-[15px] leading-relaxed text-gray-500">{s.text}</p>
            </div>
          </li>
        ))}
      </ol>

      <h2 className="mt-16 text-[24px] md:text-[28px] font-semibold tracking-[-0.025em]">Najczęstsze pytania</h2>
      <div className="mt-4 divide-y divide-gray-200 border-y border-gray-200">
        {FAQ.map((f) => (
          <details key={f.q} className="group py-4">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[17px] font-medium text-gray-900 [&::-webkit-details-marker]:hidden">
              <h3 className="font-medium">{f.q}</h3>
              <span className="text-gray-400 text-[22px] leading-none transition-transform duration-300 group-open:rotate-45" aria-hidden>
                +
              </span>
            </summary>
            <p className="mt-3 text-[15px] leading-relaxed text-gray-600">{f.a}</p>
          </details>
        ))}
      </div>

      <p className="mt-10 text-[15px] text-gray-500">
        Szukasz, co ugotować z listy?{" "}
        <Link href="/co-na-obiad/" className="link-more">
          Wylosuj obiad
        </Link>{" "}
        albo{" "}
        <Link href="/przepisy/" className="link-more">
          przejrzyj przepisy
        </Link>
      </p>
    </section>
  );
}
