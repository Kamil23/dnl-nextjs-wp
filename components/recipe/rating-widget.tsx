import { useEffect, useState } from "react";
import { track } from "../../lib/ga-events";

// Star voting: one vote per reader (server dedups by fingerprint, we also
// remember the vote locally to show it after a revisit).
export default function RatingWidget({ recipeId, rating }) {
  const [hover, setHover] = useState(0);
  const [myVote, setMyVote] = useState(0);
  const [agg, setAgg] = useState(rating);
  const [busy, setBusy] = useState(false);
  const [thanks, setThanks] = useState(false);
  const storageKey = `dnl-rating-${recipeId}`;

  useEffect(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) setMyVote(parseInt(saved, 10));
    } catch {}
  }, [storageKey]);

  async function vote(value: number) {
    if (busy) return;
    setBusy(true);
    setMyVote(value);
    try {
      localStorage.setItem(storageKey, String(value));
    } catch {}
    const res = await fetch("/api/oceny/", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ recipeId, value }),
    });
    if (res.ok) {
      const data = await res.json();
      if (data.count > 0) setAgg({ value: data.value, count: data.count });
      setThanks(true);
      track("rating_given", { recipe_id: recipeId, value, source: "widget" });
    }
    setBusy(false);
  }

  // Idle state shows the current average; hover and the reader's own vote win
  const display = hover || myVote || (agg ? Math.round(Number(agg.value)) : 0);

  return (
    <div id="ocena" className="mt-10 scroll-mt-24 surface p-8 md:p-10 text-center print:hidden">
      <h2 className="text-[24px] md:text-[28px] font-semibold tracking-[-0.025em] mb-1.5">Jak Ci smakowało?</h2>
      <p className="text-[15px] text-gray-500 mb-6">
        {agg
          ? `Średnia ${Number(agg.value).toFixed(1)} na podstawie ${agg.count} ocen`
          : "Bądź pierwszą osobą, która oceni!"}
      </p>
      <div
        className="flex justify-center gap-1.5 text-[40px] leading-none select-none"
        onMouseLeave={() => setHover(0)}
        role="radiogroup"
        aria-label="Oceń przepis w skali 1-5"
      >
        {[1, 2, 3, 4, 5].map((v) => (
          <button
            key={v}
            onClick={() => vote(v)}
            onMouseEnter={() => setHover(v)}
            role="radio"
            aria-checked={myVote === v}
            aria-label={`${v} ${v === 1 ? "gwiazdka" : "gwiazdki"}`}
            className={`transition duration-300 ease-spring hover:scale-125 ${
              v <= display ? "text-brand-500" : "text-gray-300"
            }`}
          >
            ★
          </button>
        ))}
      </div>
      {thanks && (
        <p className="text-[15px] text-emerald-600 mt-4 animate-fade-in">Dziękujemy za Twoją ocenę!</p>
      )}
    </div>
  );
}
