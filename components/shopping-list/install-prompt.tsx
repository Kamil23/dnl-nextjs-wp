import { useEffect, useState } from "react";

const DISMISSED_KEY = "dnl-pwa-prompt-dismissed";

// Suggests pinning the shopping list to the home screen. Android/Chrome
// exposes beforeinstallprompt so we can trigger the native dialog; iOS
// Safari has no API, so we show a one-line instruction instead. Hidden
// once installed (standalone) or after dismissal.
export default function InstallPrompt() {
  const [deferred, setDeferred] = useState<any>(null);
  const [showIosHint, setShowIosHint] = useState(false);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      if (localStorage.getItem(DISMISSED_KEY)) return;
    } catch {
      return;
    }
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (navigator as any).standalone === true;
    if (standalone) return;

    const onPrompt = (e: Event) => {
      e.preventDefault();
      setDeferred(e);
      setVisible(true);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);

    const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent);
    if (isIos) {
      setShowIosHint(true);
      setVisible(true);
    }
    return () => window.removeEventListener("beforeinstallprompt", onPrompt);
  }, []);

  function dismiss() {
    setVisible(false);
    try {
      localStorage.setItem(DISMISSED_KEY, "1");
    } catch {}
  }

  async function install() {
    if (!deferred) return;
    deferred.prompt();
    try {
      await deferred.userChoice;
    } catch {}
    setDeferred(null);
    dismiss();
  }

  if (!visible) return null;

  return (
    <div className="flex items-center gap-3 surface px-5 py-4 mt-6 text-[15px] text-gray-700">
      {showIosHint ? (
        <p className="flex-1">
          Miej listę zawsze pod ręką. Stuknij{" "}
          <span className="font-semibold">Udostępnij</span> i wybierz{" "}
          <span className="font-semibold">„Do ekranu początkowego"</span>.
        </p>
      ) : (
        <>
          <p className="flex-1">Miej listę zawsze pod ręką na ekranie głównym.</p>
          <button
            onClick={install}
            className="btn btn-dark shrink-0"
          >
            Dodaj skrót
          </button>
        </>
      )}
      <button
        onClick={dismiss}
        aria-label="Zamknij"
        className="w-7 h-7 shrink-0 inline-flex items-center justify-center rounded-full text-gray-400 hover:text-gray-700 hover:bg-gray-200/60 transition"
      >
        <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden><path d="M6 6l12 12M18 6 6 18" /></svg>
      </button>
    </div>
  );
}
