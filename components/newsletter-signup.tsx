import Link from "next/link";
import { useRef, useState } from "react";
import { track } from "../lib/ga-events";

type Source =
  | "recipe-slodkie"
  | "recipe-slone"
  | "kalkulator"
  | "cook-mode"
  | "stopka"
  | "konwerter"
  | "kolekcje";

// Cloudflare Turnstile guards the footer variant only: the footer sits on every
// page, so it is the form spambots find. The CF script and widget load lazily on
// first focus to stay off the critical path. No site key configured → no captcha
// (dev, or before the keys land in .env).
const TURNSTILE_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
const TURNSTILE_SRC = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

declare global {
  interface Window {
    turnstile?: { render: (el: HTMLElement, opts: Record<string, unknown>) => string };
  }
}

const COPY: Record<Source, { emoji: string; title: string; text: string; cta: string }> = {
  "recipe-slodkie": {
    emoji: "🍰",
    title: "10 fit słodyczy bez pieczenia",
    text: "Zostaw mail, a wyślę Ci PDF z przepisami, które robią furorę na TikToku. Zero pieczenia, pełne makro.",
    cta: "Wyślij mi PDF",
  },
  "recipe-slone": {
    emoji: "🍕",
    title: "Szybkie fit posiłki: 10 przepisów",
    text: "PDF z pomysłami na obiady i kolacje w kwadrans. Zostaw mail, wysyłam od razu.",
    cta: "Wyślij mi PDF",
  },
  kalkulator: {
    emoji: "📅",
    title: "Tydzień jedzenia pod Twój wynik?",
    text: "Buduję Planer, który ułoży Ci menu z moich przepisów pod Twoje kalorie, z gotową listą zakupów. Zapisz się, dostaniesz dostęp jako pierwsza(-y).",
    cta: "Zapisz mnie na listę",
  },
  "cook-mode": {
    emoji: "💌",
    title: "Chcesz więcej takich przepisów?",
    text: "Nowe przepisy z rolek i sezonowe pomysły, prosto na maila.",
    cta: "Zapisuję się",
  },
  stopka: {
    emoji: "💌",
    title: "Nowe przepisy prosto na maila",
    text: "Co dwa tygodnie: nowości z rolek i sezonowe pomysły.",
    cta: "Zapisuję się",
  },
  konwerter: {
    emoji: "💌",
    title: "Więcej kulinarnych ściąg?",
    text: "Nowe przepisy, tabele przeliczników i sezonowe pomysły prosto na maila.",
    cta: "Zapisuję się",
  },
  kolekcje: {
    emoji: "💌",
    title: "Chcesz więcej takich przepisów?",
    text: "Nowe przepisy z tej kolekcji trafiają też do newslettera - zapisz się, żeby nic nie przegapić.",
    cta: "Zapisuję się",
  },
};

// variant "card": sidebar/inline box; "feature": big centered band (footer)
export default function NewsletterSignup({
  source,
  compact = false,
  variant = "card",
}: {
  source: Source;
  compact?: boolean;
  variant?: "card" | "feature";
}) {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [error, setError] = useState("");
  // Anti-bot: honeypot value (must stay empty) + mount time, checked server-side
  const [website, setWebsite] = useState("");
  const [mountedAt] = useState(() => Date.now());
  const captcha = source === "stopka" && !!TURNSTILE_SITE_KEY;
  const captchaRef = useRef<HTMLDivElement>(null);
  const captchaMounted = useRef(false);
  const [captchaToken, setCaptchaToken] = useState("");
  const c = COPY[source];

  function mountCaptcha() {
    if (!captcha || captchaMounted.current || !captchaRef.current) return;
    captchaMounted.current = true;
    const render = () =>
      window.turnstile?.render(captchaRef.current!, {
        sitekey: TURNSTILE_SITE_KEY,
        appearance: "interaction-only",
        size: "flexible",
        callback: (t: string) => setCaptchaToken(t),
        "expired-callback": () => setCaptchaToken(""),
      });
    if (window.turnstile) {
      render();
      return;
    }
    const s = document.createElement("script");
    s.src = TURNSTILE_SRC;
    s.async = true;
    s.onload = render;
    document.head.appendChild(s);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim()) return;
    if (captcha && !captchaToken) {
      setState("error");
      setError("Chwila, trwa weryfikacja antybotowa. Spróbuj za moment.");
      return;
    }
    setState("sending");
    setError("");
    try {
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          source,
          hp: website,
          ts: mountedAt,
          cf: captchaToken || undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Coś poszło nie tak");
      setState("done");
      track("newsletter_signup", { source });
    } catch (err: any) {
      setState("error");
      setError(err.message || "Coś poszło nie tak. Spróbuj ponownie.");
    }
  }

  const feature = variant === "feature";

  if (state === "done") {
    return (
      <div className={feature ? "text-center py-2 print:hidden" : `surface ${compact ? "p-5" : "p-7"} print:hidden`}>
        <p className={`font-semibold tracking-tight ${feature ? "text-[28px] md:text-[32px]" : "text-[19px]"}`}>
          Sprawdź skrzynkę
        </p>
        <p className="text-[15px] text-gray-500 mt-2">
          Wysłałam Ci maila z linkiem potwierdzającym. Kliknij go, a wszystko ruszy.
        </p>
      </div>
    );
  }

  const honeypot = (
    <input
      type="text"
      name="website"
      value={website}
      onChange={(e) => setWebsite(e.target.value)}
      tabIndex={-1}
      autoComplete="off"
      aria-hidden="true"
      style={{ position: "absolute", left: "-9999px", width: 1, height: 1, opacity: 0 }}
    />
  );
  const legal = (
    <p className={`text-[12px] text-gray-500 mt-3 ${feature ? "text-center" : ""}`}>
      Zapisując się akceptujesz{" "}
      <Link href="/polityka-prywatnosci/" className="underline underline-offset-2 hover:text-gray-900">
        politykę prywatności
      </Link>
      . Wypiszesz się jednym klikiem.
    </p>
  );

  if (feature) {
    return (
      <div className="text-center print:hidden">
        <p className="text-[32px] md:text-[44px] font-semibold tracking-[-0.03em] leading-[1.08]">{c.title}</p>
        <p className="text-[17px] md:text-[19px] text-gray-500 mt-3 max-w-md mx-auto">{c.text}</p>
        {/* Input z przyciskiem w środku - jedna pigułka jak w formularzach Apple */}
        <form
          onSubmit={submit}
          className="relative mt-8 mx-auto max-w-md flex items-center rounded-full bg-white ring-1 ring-black/[0.08] shadow-card p-1.5 focus-within:ring-2 focus-within:ring-brand-500 transition"
        >
          {honeypot}
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            onFocus={mountCaptcha}
            placeholder="twoj@email.pl"
            aria-label="Adres e-mail"
            className="flex-1 min-w-0 bg-transparent pl-4 pr-2 py-2 text-[17px] placeholder:text-gray-400 focus:outline-none"
          />
          <button type="submit" disabled={state === "sending"} className="btn btn-primary disabled:opacity-50">
            {state === "sending" ? "Wysyłam…" : c.cta}
          </button>
        </form>
        {captcha && <div ref={captchaRef} className="mt-2 max-w-md mx-auto empty:hidden" />}
        {state === "error" && <p className="text-sm text-red-600 mt-3">{error}</p>}
        {legal}
      </div>
    );
  }

  return (
    <div className={`surface ${compact ? "p-5" : "p-7"} print:hidden`}>
      <p className="text-[13px] font-semibold uppercase tracking-[0.08em] text-brand-600 mb-2">
        Za darmo
      </p>
      <p className={`font-semibold tracking-[-0.02em] leading-snug ${compact ? "text-[17px]" : "text-[21px]"}`}>
        {c.title}
      </p>
      <p className="text-[15px] text-gray-500 mt-2 mb-5 leading-relaxed">{c.text}</p>
      {/* flex-wrap zamiast sztywnego rzędu: w wąskich kontenerach (kolumna
          przepisu ~400px) przycisk łamie się pod input zamiast wystawać poza kafelek */}
      <form onSubmit={submit} className="flex flex-wrap gap-2">
        {honeypot}
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          onFocus={mountCaptcha}
          placeholder="twoj@email.pl"
          aria-label="Adres e-mail"
          className="flex-1 min-w-[11rem] rounded-full bg-white px-4 py-2.5 text-[15px] ring-1 ring-inset ring-black/[0.08] placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-brand-500 transition"
        />
        <button type="submit" disabled={state === "sending"} className="btn btn-dark disabled:opacity-50">
          {state === "sending" ? "Wysyłam…" : c.cta}
        </button>
      </form>
      {captcha && <div ref={captchaRef} className="mt-2 empty:hidden" />}
      {state === "error" && <p className="text-sm text-red-600 mt-2">{error}</p>}
      {legal}
    </div>
  );
}
