import Head from "next/head";
import Link from "next/link";
import { GetServerSideProps } from "next";
import { useState } from "react";
import { and, desc, eq, like } from "drizzle-orm";
import Container from "../components/container";
import Layout from "../components/layout";
import MoreStories from "../components/more-stories";
import { EmptyResult, ToolHeader } from "../components/tool-ui";
import { MENU_EDGES } from "../lib/menu";
import { SITE_TITLE } from "../lib/constants";
import { db, dbSchema } from "../lib/db";
import { toListingEdge } from "../lib/queries";
import { getUserIdFromRequest } from "../lib/user-auth";

// Półka czytelnika: przepisy zapisane sercem. Strona jest noindex (prywatna
// lista, nieskończone warianty), logowanie przez magic link bez hasła.

type Props = {
  loggedIn: boolean;
  posts: any[];
  // Przykładowe przepisy pokazywane niezalogowanym jako „tak wygląda półka"
  teaser: any[];
  email: string | null;
  blad: boolean;
};

function LoginForm({ blad }: { blad: boolean }) {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim() || state === "sending") return;
    setState("sending");
    try {
      const res = await fetch("/api/konto/magic-link", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), next: "/moje-przepisy/" }),
      });
      if (!res.ok) throw new Error("send failed");
      setState("done");
    } catch {
      setState("error");
    }
  }

  if (state === "done") {
    return (
      <div className="surface p-6 sm:p-7 animate-scale-in">
        <p className="text-[19px] font-semibold tracking-[-0.02em]">Sprawdź skrzynkę</p>
        <p className="text-[15px] text-gray-500 mt-1.5 leading-relaxed">
          Wysłaliśmy Ci link do logowania. Kliknij go, a Twoje zapisane przepisy będą tu na
          Ciebie czekać. Link działa 15 minut.
        </p>
      </div>
    );
  }

  return (
    <>
      {blad && (
        <div className="rounded-2xl bg-red-50 px-5 py-4 mb-4 text-[15px] text-red-700">
          Link wygasł albo był już użyty. Wyślij nowy.
        </div>
      )}
      <div className="surface p-6 sm:p-7">
        <p className="text-[19px] font-semibold tracking-[-0.02em]">Zaloguj się bez hasła</p>
        <p className="text-[15px] text-gray-500 mt-1.5 mb-5 leading-relaxed">
          Podaj email, a wyślemy Ci link do logowania. Jeden klik i gotowe.
        </p>
        <form onSubmit={submit} className="flex flex-col sm:flex-row gap-2">
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="twoj@email.pl"
            aria-label="Adres e-mail"
            className="flex-1 min-w-0 rounded-full bg-white px-5 py-3 text-[17px] ring-1 ring-inset ring-black/[0.08] placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-brand-500 transition"
          />
          <button
            type="submit"
            disabled={state === "sending"}
            className="btn btn-dark btn-lg disabled:opacity-50"
          >
            {state === "sending" ? "Wysyłam…" : "Wyślij link"}
          </button>
        </form>
        {state === "error" && (
          <p className="text-sm text-red-600 mt-2">Nie udało się wysłać. Spróbuj ponownie.</p>
        )}
      </div>
    </>
  );
}

export default function MyRecipes({ loggedIn, posts, teaser, email, blad }: Props) {
  async function logout() {
    try {
      await fetch("/api/konto/wyloguj", { method: "POST" });
    } catch {}
    window.location.href = "/";
  }

  return (
    <Layout menu={MENU_EDGES} preview={false}>
      <Head>
        <title>{`Zapisane przepisy - ${SITE_TITLE}`}</title>
        <meta name="robots" content="noindex, follow" />
      </Head>
      <Container>
        {!loggedIn ? (
          <article>
            <ToolHeader
              eyebrow="Twoja półka"
              title="Zapisane przepisy"
              lead="Zbieraj ulubione jednym kliknięciem serca i miej je zawsze pod ręką: na zakupach, w kuchni i przy planowaniu tygodnia. Bez hasła, bez zakładania konta."
            />
            <div className="mt-10 max-w-xl">
              <LoginForm blad={blad} />
            </div>
            {teaser.length > 0 && (
              <section className="mt-20 md:mt-24">
                <h2 className="text-[24px] md:text-[28px] font-semibold tracking-[-0.025em]">Coś na dobry początek Twojej półki</h2>
                <p className="mt-2 mb-8 text-[15px] text-gray-500">
                  Otwórz dowolny przepis i kliknij „Zapisz przepis”: wyląduje tutaj.
                </p>
                <MoreStories posts={teaser} />
              </section>
            )}
          </article>
        ) : (
          <>
            <ToolHeader eyebrow="Twoja półka" title="Zapisane przepisy" />
            <div className="mt-6 mb-10 flex flex-wrap items-center gap-x-4 gap-y-2">
              <p className="text-[15px] text-gray-500">
                Zalogowano jako <span className="font-medium text-gray-900">{email}</span>
              </p>
              <button type="button" onClick={logout} className="btn btn-secondary !py-2">
                Wyloguj
              </button>
            </div>
            {posts.length > 0 ? (
              <MoreStories posts={posts} />
            ) : (
              <div className="max-w-xl">
                <EmptyResult>
                  <span className="block text-[17px] font-semibold text-gray-900 mb-1">Nie masz jeszcze zapisanych przepisów</span>
                  Kliknij serce przy dowolnym przepisie, a znajdziesz go tutaj.{" "}
                  <Link href="/kategoria/przepisy/" className="link-more">Przeglądaj przepisy</Link>
                </EmptyResult>
              </div>
            )}
          </>
        )}
      </Container>
    </Layout>
  );
}

export const getServerSideProps: GetServerSideProps<Props> = async ({ req, query }) => {
  const blad = query.blad === "link";
  const { users, recipes, savedRecipes } = dbSchema;
  const userId = getUserIdFromRequest(req);

  // Kilka realnych przepisów jako zajawka półki dla niezalogowanych (klik
  // prowadzi do przepisu, gdzie mogą zapisać) - podwójnie jako odkrywanie.
  async function loadTeaser() {
    const rows = await db
      .select()
      .from(recipes)
      .where(and(eq(recipes.status, "published"), like(recipes.uri, "/przepisy/%")))
      .orderBy(desc(recipes.publishedAt))
      .limit(6);
    return rows.map((r) => toListingEdge(r));
  }

  if (!userId) {
    return { props: { loggedIn: false, posts: [], teaser: await loadTeaser(), email: null, blad } };
  }

  const [user] = await db.select().from(users).where(eq(users.id, userId));
  if (!user) {
    // Ważny podpis, ale konto już nie istnieje - pokaż widok logowania
    return { props: { loggedIn: false, posts: [], teaser: await loadTeaser(), email: null, blad } };
  }

  const rows = await db
    .select({ recipe: recipes })
    .from(savedRecipes)
    .innerJoin(recipes, eq(recipes.id, savedRecipes.recipeId))
    .where(and(eq(savedRecipes.userId, userId), eq(recipes.status, "published")))
    .orderBy(desc(savedRecipes.createdAt));

  return {
    props: {
      loggedIn: true,
      posts: rows.map((r) => toListingEdge(r.recipe)),
      teaser: [],
      email: user.email,
      blad,
    },
  };
};
