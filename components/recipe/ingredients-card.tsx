import Link from "next/link";
import { useEffect, useState } from "react";
import { scaleIngredient } from "../../lib/quantity";
import { addRecipeItems } from "../../lib/shopping-list";
import { track } from "../../lib/ga-events";
import CookMode from "./cook-mode";
import { useIngredientChecks } from "./use-ingredient-checks";

type Substitution = {
  ingredientText: string;
  substitute: string;
  effect?: string | null;
  kcalDelta?: number | null;
};

// Interactive ingredients: check-off (persisted per recipe in localStorage),
// servings scaler and a screen wake lock for cooking. Ingredients with an
// approved substitution get a 🔁 toggle revealing the swap inline.
export default function IngredientsCard({
  recipe,
  substitutions = [],
}: {
  recipe: any;
  substitutions?: Substitution[];
}) {
  const baseServings: number | null = recipe.servings ?? null;
  const [servings, setServings] = useState(baseServings ?? 1);
  // persisted + shared with cook mode
  const { checked, toggle } = useIngredientChecks(recipe.slug);
  const [openSub, setOpenSub] = useState<Record<string, boolean>>({});
  // ingredientText w zamiennikach to dosłowny rawText pozycji (pilnuje tego generator)
  const subByText = new Map(substitutions.map((s) => [s.ingredientText, s]));

  function toggleSub(key: string, ingredient: string) {
    const next = !openSub[key];
    setOpenSub((o) => ({ ...o, [key]: next }));
    if (next) track("substitution_click", { recipe_id: recipe.id, ingredient });
  }
  const [wakeLockOn, setWakeLockOn] = useState(false);
  const [cookMode, setCookMode] = useState(false);
  const [addedToList, setAddedToList] = useState(false);

  function addToShoppingList() {
    addRecipeItems(
      { id: recipe.id, title: recipe.title, uri: recipe.uri },
      recipe.ingredientGroups.flatMap((g) =>
        g.items.map((i) => scaleIngredient(i, factor))
      )
    );
    setAddedToList(true);
    setTimeout(() => setAddedToList(false), 3000);
    track("add_to_list", { recipe_id: recipe.id });
  }

  function changeServings(next: number) {
    setServings(next);
    track("scale_servings", { recipe_id: recipe.id, servings: next });
  }

  // Screen wake lock - re-acquired on tab return, released on toggle off
  useEffect(() => {
    if (!wakeLockOn) return;
    let lock: any = null;
    let released = false;
    async function acquire() {
      try {
        lock = await (navigator as any).wakeLock?.request("screen");
      } catch {
        setWakeLockOn(false);
      }
    }
    const onVisible = () => {
      if (document.visibilityState === "visible" && !released) acquire();
    };
    acquire();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      released = true;
      document.removeEventListener("visibilitychange", onVisible);
      lock?.release?.().catch(() => {});
    };
  }, [wakeLockOn]);

  const factor = baseServings ? servings / baseServings : 1;

  return (
    <div className="card p-6 md:p-7 print-recipe">
      <div className="flex items-center justify-between gap-3 mb-5">
        <h2 className="text-[24px] font-semibold tracking-[-0.025em]">Składniki</h2>
        {baseServings && (
          <div className="flex items-center gap-0.5 rounded-full bg-gray-50 p-1" aria-label="Liczba porcji">
            <button
              onClick={() => changeServings(Math.max(1, servings - 1))}
              className="w-8 h-8 rounded-full bg-white shadow-bottomSmall text-gray-700 text-lg leading-none hover:bg-gray-100 transition disabled:opacity-40"
              disabled={servings <= 1}
              aria-label="Mniej porcji"
            >
              −
            </button>
            <span className="text-[14px] font-semibold w-[4.5rem] text-center tabular-nums">
              {servings} {servings === 1 ? "porcja" : servings < 5 ? "porcje" : "porcji"}
            </span>
            <button
              onClick={() => changeServings(servings + 1)}
              className="w-8 h-8 rounded-full bg-white shadow-bottomSmall text-gray-700 text-lg leading-none hover:bg-gray-100 transition"
              aria-label="Więcej porcji"
            >
              +
            </button>
          </div>
        )}
      </div>

      {recipe.ingredientGroups.map((group, gi) => (
        <div key={gi} className="mb-4 last:mb-0">
          {group.title && (
            <h3 className="text-[12px] font-semibold text-gray-500 uppercase tracking-[0.08em] mt-5 mb-2">
              {group.title}
            </h3>
          )}
          <ul className="-mx-2">
            {group.items.map((item, ii) => {
              const key = `${gi}-${ii}`;
              const isChecked = !!checked[key];
              const sub = subByText.get(item);
              return (
                <li key={key}>
                  <label className="flex items-start gap-3 cursor-pointer rounded-2xl px-2 py-2 hover:bg-gray-50 transition group">
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => toggle(key)}
                      className="peer sr-only"
                    />
                    {/* Custom round check, iOS Reminders style */}
                    <span
                      aria-hidden
                      className={`mt-[3px] w-[18px] h-[18px] shrink-0 rounded-full flex items-center justify-center transition duration-300 ease-apple peer-focus-visible:ring-2 peer-focus-visible:ring-brand-500 peer-focus-visible:ring-offset-2 ${
                        isChecked ? "bg-brand-600 scale-100" : "ring-[1.5px] ring-inset ring-gray-300 group-hover:ring-gray-400"
                      }`}
                    >
                      {isChecked && (
                        <svg viewBox="0 0 12 12" className="w-2.5 h-2.5 text-white" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="m2.5 6.2 2.3 2.3 4.7-5" />
                        </svg>
                      )}
                    </span>
                    <span
                      className={`text-[16px] leading-[1.45] transition-colors ${
                        isChecked ? "text-gray-400 line-through decoration-gray-300" : "text-gray-800"
                      }`}
                    >
                      {scaleIngredient(item, factor)}
                    </span>
                    {sub && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          toggleSub(key, item);
                        }}
                        title="Zobacz, czym zastąpić"
                        aria-expanded={!!openSub[key]}
                        className={`ml-auto shrink-0 rounded-full px-2.5 py-1 text-[12px] font-medium transition ${
                          openSub[key]
                            ? "bg-brand-600 text-white"
                            : "bg-brand-50 text-brand-700 hover:bg-brand-100"
                        }`}
                      >
                        zamień
                      </button>
                    )}
                  </label>
                  {sub && openSub[key] && (
                    <div className="ml-9 mr-2 mb-2 rounded-2xl bg-gray-50 px-3.5 py-2.5 text-[14px] animate-scale-in">
                      <span className="font-medium text-gray-800">{sub.substitute}</span>
                      {sub.effect && <span className="text-gray-600"> · {sub.effect}</span>}
                      {sub.kcalDelta != null && sub.kcalDelta !== 0 && (
                        <span
                          className={`ml-1.5 font-semibold ${
                            sub.kcalDelta < 0 ? "text-emerald-600" : "text-brand-700"
                          }`}
                        >
                          {sub.kcalDelta > 0 ? "+" : ""}
                          {sub.kcalDelta} kcal
                        </span>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      ))}

      {baseServings && factor !== 1 && (
        <p className="text-[12px] text-gray-500 mt-3">
          Ilości przeliczone z {baseServings} na {servings} porcji. Składniki bez
          podanej liczby zostają bez zmian.
        </p>
      )}

      {recipe.steps.length > 0 && (
        <button
          onClick={() => setCookMode(true)}
          className="btn btn-dark btn-lg mt-6 w-full print:hidden"
        >
          Tryb gotowania krok po kroku
        </button>
      )}
      {cookMode && (
        <CookMode recipe={recipe} factor={factor} onClose={() => setCookMode(false)} />
      )}

      <button
        onClick={addToShoppingList}
        className={`btn btn-lg mt-2.5 w-full print:hidden ${
          addedToList ? "bg-emerald-50 text-emerald-700" : "btn-secondary"
        }`}
      >
        {addedToList ? (
          <>
            ✓ Dodano!{" "}
            <Link href="/lista-zakupow/" className="underline">
              Zobacz listę
            </Link>
          </>
        ) : (
          "Dodaj do listy zakupów"
        )}
      </button>

      <div className="border-t border-gray-100 mt-6 pt-4 flex items-center justify-between gap-3 print:hidden">
        <label className="flex items-center gap-2.5 text-[14px] text-gray-600 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={wakeLockOn}
            onChange={(e) => setWakeLockOn(e.target.checked)}
            className="peer sr-only"
          />
          {/* iOS-style switch */}
          <span
            aria-hidden
            className={`relative w-9 h-[22px] rounded-full transition-colors duration-300 peer-focus-visible:ring-2 peer-focus-visible:ring-brand-500 peer-focus-visible:ring-offset-2 ${
              wakeLockOn ? "bg-emerald-500" : "bg-gray-200"
            }`}
          >
            <span
              className={`absolute top-[2px] left-[2px] w-[18px] h-[18px] rounded-full bg-white shadow-small transition-transform duration-300 ease-apple ${
                wakeLockOn ? "translate-x-[14px]" : ""
              }`}
            />
          </span>
          Nie wygaszaj ekranu
        </label>
        <button
          onClick={() => window.print()}
          className="text-[14px] text-gray-500 hover:text-gray-900 transition-colors"
        >
          Drukuj
        </button>
      </div>
    </div>
  );
}
