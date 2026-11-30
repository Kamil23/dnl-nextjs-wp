import Head from "next/head";
import Link from "next/link";
import { GetServerSideProps } from "next";
import { eq } from "drizzle-orm";
import Container from "../../components/container";
import { StatusMessage } from "../../components/tool-ui";
import Layout from "../../components/layout";
import { MENU_EDGES } from "../../lib/menu";
import { MAGNETS } from "../../lib/server/newsletter";

type Props = {
  state: "confirmed" | "unsubscribed" | "error";
  magnetTitle: string | null;
  magnetFile: string | null;
};

// Landing for the double opt-in flow: confirmation (with the magnet download),
// unsubscribe farewell and invalid-link fallback. Never indexed.
export default function NewsletterGotowe({ state, magnetTitle, magnetFile }: Props) {
  return (
    <Layout menu={MENU_EDGES} preview={false}>
      <Head>
        <title>Newsletter - Dieta na luzie</title>
        <meta name="robots" content="noindex, nofollow" />
      </Head>
      <Container>
        {state === "confirmed" ? (
          <StatusMessage
            tone="success"
            title="Zapis potwierdzony!"
            actions={
              <>
                {magnetFile && (
                  <a href={magnetFile} className="btn btn-primary btn-lg">
                    Pobierz PDF: {magnetTitle}
                  </a>
                )}
                <Link href="/przepisy/" className={magnetFile ? "link-more" : "btn btn-dark btn-lg"}>
                  Przeglądaj przepisy
                </Link>
              </>
            }
          >
            {magnetFile
              ? "Twój prezent jest gotowy. Wysłałam Ci go też mailem, żeby nie zginął."
              : magnetTitle
                ? "Jesteś na liście oczekujących Planera. Odezwę się, gdy będzie gotowy do testów!"
                : "Od teraz będziesz dostawać nowe przepisy i sezonowe pomysły prosto na maila."}
          </StatusMessage>
        ) : state === "unsubscribed" ? (
          <StatusMessage
            tone="info"
            title="Wypisano z newslettera"
            actions={<Link href="/" className="btn btn-dark btn-lg">Strona główna</Link>}
          >
            Szkoda, ale rozumiem. Przepisy i tak zawsze znajdziesz na stronie. Gdybyś zmieniła zdanie, zapis jest w stopce.
          </StatusMessage>
        ) : (
          <StatusMessage
            tone="warning"
            title="Ten link nie działa"
            actions={<Link href="/" className="btn btn-dark btn-lg">Strona główna</Link>}
          >
            Link potwierdzający mógł wygasnąć albo został już użyty w inny sposób. Zapisz się jeszcze raz, a wyślemy nowy.
          </StatusMessage>
        )}
      </Container>
    </Layout>
  );
}

export const getServerSideProps: GetServerSideProps<Props> = async ({ query }) => {
  if (query.w) return { props: { state: "unsubscribed", magnetTitle: null, magnetFile: null } };
  const token = String(query.t || "");
  if (!/^[0-9a-f]{48}$/.test(token)) {
    return { props: { state: "error", magnetTitle: null, magnetFile: null } };
  }
  const { db, dbSchema } = await import("../../lib/db");
  const [sub] = await db
    .select()
    .from(dbSchema.subscribers)
    .where(eq(dbSchema.subscribers.token, token));
  if (!sub || sub.status !== "confirmed") {
    return { props: { state: "error", magnetTitle: null, magnetFile: null } };
  }
  const m = sub.magnet ? MAGNETS[sub.magnet] : null;
  return {
    props: {
      state: "confirmed",
      magnetTitle: m?.title ?? null,
      magnetFile: m?.file ?? null,
    },
  };
};
