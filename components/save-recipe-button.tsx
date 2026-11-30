import { useEffect, useState } from "react";
import { SAVED_EVENT } from "../lib/constants";
import { HeartIcon } from "./icons";

// Serce "Zapisz przepis". Zalogowani togglują zapis przez POST /api/zapisane
// (optymistycznie, bez czekania na serwer). Niezalogowanym klik rozwija mały
// box z mailem: wysyłamy magic link i po powrocie użytkownik ląduje z powrotem
// na tej samej stronie. Przycisk renderuje się od razu w stanie domyślnym,
// a prawdziwy stan dociąga się po hydracji - zero skoku layoutu.
export default function SaveRecipeButton({
  recipeId,
  className = "",
}: {
  recipeId: number;
  className?: string;
}) {
  // null = jeszcze nie wiemy (GET w drodze); klik i tak zadziała sensownie
  const [loggedIn, setLoggedIn] = useState<boolean | null>(null);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [panelOpen, setPanelOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [mailState, setMailState] = useState<"idle" | "sending" | "done" | "error">("idle");

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/zapisane?recipeId=${recipeId}`)
      .then((r) => r.json())
      .then((data) => {
        if (cancelled) return;
        setLoggedIn(!!data.loggedIn);
        setSaved(!!data.saved);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [recipeId]);

  async function toggle() {
    if (busy) return;
    if (loggedIn === false) {
      setPanelOpen((v) => !v);
      return;
    }
    // loggedIn === true albo jeszcze nieznany: strzelamy POST-em,
    // ewentualne 401 otworzy box logowania
    const optimistic = loggedIn === true;
    const prev = saved;
    if (optimistic) setSaved(!prev);
    setBusy(true);
    try {
      const res = await fetch("/api/zapisane", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ recipeId }),
      });
      if (res.status === 401) {
        if (optimistic) setSaved(prev);
        setLoggedIn(false);
        setPanelOpen(true);
        return;
      }
      if (!res.ok) throw new Error("save failed");
      const data = await res.json();
      setLoggedIn(true);
      setSaved(!!data.saved);
      // Odśwież licznik "Zapisane" w nawigacji bez przeładowania
      window.dispatchEvent(new Event(SAVED_EVENT));
      if (data.saved) {
        (window as any).gtag?.("event", "recipe_saved", { recipe_id: recipeId });
      }
    } catch {
      if (optimistic) setSaved(prev);
    } finally {
      setBusy(false);
    }
  }

  async function sendLink(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim() || mailState === "sending") return;
    setMailState("sending");
    try {
      const res = await fetch("/api/konto/magic-link", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), next: window.location.pathname }),
      });
      if (!res.ok) throw new Error("send failed");
      setMailState("done");
    } catch {
      setMailState("error");
    }
  }

  return (
    <div className={className}>
      <button
        type="button"
        onClick={toggle}
        disabled={busy}
        aria-pressed={saved}
        className={`btn btn-lg w-full sm:w-auto disabled:opacity-60 ${
          saved ? "bg-brand-50 text-brand-700 hover:bg-brand-100" : "btn-secondary"
        }`}
      >
        <span aria-hidden="true" className={saved ? "text-brand-600 [&_path]:fill-current" : "text-gray-500"}>
          <HeartIcon className="w-[18px] h-[18px]" />
        </span>
        {saved ? "Zapisano" : "Zapisz przepis"}
      </button>

      {panelOpen && loggedIn === false && (
        <div className="mt-3 max-w-md rounded-3xl bg-gray-50 p-5 animate-scale-in">
          {mailState === "done" ? (
            <p className="text-sm text-gray-700">
              <span className="font-semibold">Sprawdź skrzynkę:</span> wysłaliśmy link do
              logowania.
            </p>
          ) : (
            <>
              <p className="text-sm text-gray-700 mb-2">
                Podaj email, a wyślemy Ci link do logowania. Bez hasła i bez zakładania konta.
              </p>
              <form onSubmit={sendLink} className="flex flex-col sm:flex-row gap-2">
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="twoj@email.pl"
                  className="flex-1 rounded-full bg-white px-4 py-2.5 text-[15px] ring-1 ring-inset ring-black/[0.08] focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
                <button
                  type="submit"
                  disabled={mailState === "sending"}
                  className="btn btn-dark disabled:opacity-50"
                >
                  {mailState === "sending" ? "Wysyłam…" : "Wyślij link"}
                </button>
              </form>
              {mailState === "error" && (
                <p className="text-sm text-red-600 mt-2">Nie udało się wysłać. Spróbuj ponownie.</p>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
