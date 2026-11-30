import Image from "next/image";
import { useState } from "react";
import { isBackNav } from "../../lib/back-nav";
import Link from "next/link";
import { mediaSrc } from "../../lib/seo";
import SaveRecipeButton from "../save-recipe-button";
import { ArrowRightIcon, PlayIcon } from "../icons";

function Stars({ value }: { value: number }) {
  return (
    <span className="text-brand-500 tracking-[0.05em]" aria-hidden>
      {Array.from({ length: 5 }, (_, i) => (i < Math.round(value) ? "★" : "☆")).join("")}
    </span>
  );
}

const DIFFICULTY_LABELS = { latwy: "Łatwy", sredni: "Średni", trudny: "Trudny" };

// Tailwind needs literal class names - no template-built grid-cols-N
const SM_COLS = { 1: "sm:grid-cols-1", 2: "sm:grid-cols-2", 3: "sm:grid-cols-3", 4: "sm:grid-cols-4" };

function porcje(n: number) {
  if (n === 1) return "porcja";
  const t = n % 10;
  const h = n % 100;
  return t >= 2 && t <= 4 && (h < 12 || h > 14) ? "porcje" : "porcji";
}

// Macro split by ENERGY (4/9/4 kcal per gram), drawn as one segmented bar -
// the "at a glance" view of what a portion is made of.
function MacroBar({ protein, fat, carbs }: { protein: number; fat: number; carbs: number }) {
  const parts = [
    { key: "Białko", g: protein, kcal: protein * 4, color: "bg-brand-500" },
    { key: "Tłuszcz", g: fat, kcal: fat * 9, color: "bg-rose-400" },
    { key: "Węglowodany", g: carbs, kcal: carbs * 4, color: "bg-brand-200" },
  ];
  const total = parts.reduce((s, p) => s + p.kcal, 0);
  if (!total) return null;
  return (
    <div>
      <div className="flex h-2 w-full gap-[3px]" aria-hidden>
        {parts.map((p) =>
          p.kcal > 0 ? (
            <span
              key={p.key}
              className={`${p.color} h-full rounded-full`}
              style={{ width: `${(p.kcal / total) * 100}%` }}
            />
          ) : null
        )}
      </div>
      <dl className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-[13px] text-gray-500">
        {parts.map((p) => (
          <div key={p.key} className="flex items-center gap-1.5">
            <span className={`h-2 w-2 rounded-full ${p.color}`} aria-hidden />
            <dt>{p.key}</dt>
            <dd className="font-semibold text-gray-900 tabular-nums">{Math.round(p.g)} g</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

// Recipe hero, Apple product-page style: photo, a big tight title, a quiet
// rating line, and a spec strip of large numbers (time, kcal, protein,
// servings) separated by hairlines, then the macro bar and the actions.
export default function RecipeHero({ recipe }) {
  const [enter] = useState(() => !isBackNav());
  const servings = recipe.servings ?? null;
  const specs = [
    recipe.totalTimeMin && { value: String(recipe.totalTimeMin), unit: "min", label: "czas" },
    recipe.kcal && { value: String(recipe.kcal), unit: "kcal", label: "na porcję" },
    recipe.protein && { value: String(Math.round(Number(recipe.protein))), unit: "g", label: "białka" },
    servings
      ? { value: String(servings), unit: "", label: porcje(servings) }
      : recipe.difficulty && { value: DIFFICULTY_LABELS[recipe.difficulty], unit: "", label: "trudność" },
  ].filter(Boolean) as { value: string; unit: string; label: string }[];

  const categories = recipe.categories.filter((c) => c.name !== "Przepisy");
  const hasMacros = recipe.protein || recipe.fat || recipe.carbs;

  return (
    <section className="grid grid-cols-[minmax(0,1fr)] md:grid-cols-[1.05fr_1fr] gap-8 md:gap-12 lg:gap-16 items-center">
      {recipe.heroImage && (
        <div className={`relative -mx-5 sm:mx-0 aspect-[4/4.2] sm:aspect-square md:aspect-[4/5] lg:aspect-square sm:rounded-[28px] md:rounded-[32px] overflow-hidden bg-gray-100 ${enter ? "animate-scale-in" : ""}`}>
          {/* Self-hosted /uploads/* media: absolute in prod (Caddy serves it,
              the optimizer can't self-fetch a relative path), relative in dev.
              See mediaSrc(). */}
          <Image
            src={mediaSrc(recipe.heroImage)}
            alt={`Zdjęcie: ${recipe.title}`}
            fill
            priority
            sizes="(max-width: 768px) 100vw, 600px"
            className="object-cover"
          />
        </div>
      )}
      <div>
        {categories.length > 0 && (
          <p className="flex flex-wrap gap-x-4 gap-y-1 text-[13px] font-semibold uppercase tracking-[0.08em] text-brand-600 mb-4">
            {categories.map((c) => (
              <Link key={c.uri} href={c.uri} className="hover:text-brand-800 transition-colors">
                {c.name}
              </Link>
            ))}
          </p>
        )}
        <h1 className="text-[36px] sm:text-[44px] lg:text-[56px] font-semibold leading-[1.04] tracking-[-0.035em] text-gray-900">
          {recipe.title}
        </h1>
        {recipe.rating && (
          <a
            href="#ocena"
            className="mt-4 inline-flex items-center gap-2 text-[15px] text-gray-500 hover:text-gray-900 transition-colors"
          >
            <Stars value={recipe.rating.value} />
            <strong className="font-semibold text-gray-900">{Number(recipe.rating.value).toFixed(1)}</strong>
            <span>· {recipe.rating.count} ocen</span>
          </a>
        )}
        {recipe.lead && (
          <p className="mt-5 text-[17px] md:text-[19px] leading-relaxed text-gray-500 line-clamp-4">{recipe.lead}</p>
        )}

        {specs.length > 0 && (
          <dl className={`mt-8 grid grid-cols-2 ${SM_COLS[Math.min(specs.length, 4)]} gap-y-5 border-y border-gray-200 py-5`}>
            {specs.map((s, i) => (
              <div
                key={s.label}
                className={`flex flex-col-reverse px-4 border-l border-gray-200 first:border-l-0 first:pl-0 ${
                  i === 2 ? "border-l-0 pl-0 sm:border-l sm:pl-4" : ""
                }`}
              >
                <dt className="mt-2 text-[13px] text-gray-500">{s.label}</dt>
                <dd className="text-[28px] lg:text-[32px] font-semibold leading-none tracking-[-0.03em] text-gray-900 tabular-nums">
                  {s.value}
                  {s.unit && (
                    <span className="ml-1 text-[15px] font-medium tracking-normal text-gray-500">{s.unit}</span>
                  )}
                </dd>
              </div>
            ))}
          </dl>
        )}

        {hasMacros && (
          <div className="mt-6">
            <MacroBar
              protein={Number(recipe.protein) || 0}
              fat={Number(recipe.fat) || 0}
              carbs={Number(recipe.carbs) || 0}
            />
          </div>
        )}

        <div className="mt-8 grid grid-cols-2 gap-3 sm:flex sm:flex-wrap sm:items-start print:hidden">
          <a href="#przepis" className="btn btn-primary btn-lg col-span-2 sm:col-span-1">
            Przejdź do przepisu
            <ArrowRightIcon className="w-4 h-4 rotate-90" />
          </a>
          {recipe.videoUrl && (
            <a href="#wideo" className="btn btn-secondary btn-lg">
              <PlayIcon className="w-3.5 h-3.5" /> Wideo
            </a>
          )}
          <SaveRecipeButton recipeId={recipe.id} className={recipe.videoUrl ? "" : "col-span-2 sm:col-span-1"} />
        </div>
      </div>
    </section>
  );
}
