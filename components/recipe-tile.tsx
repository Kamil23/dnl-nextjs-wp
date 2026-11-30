import Image from "next/image";
import Link from "next/link";
import { mediaSrc } from "../lib/seo";

// Big clickable recipe tile for instant-search results: photo-first,
// with the facts that drive the choice (time, kcal, protein, rating).
export type RecipeTileData = {
  title: string;
  uri: string;
  heroImage?: string | null;
  lead?: string | null;
  kcal?: number | null;
  protein?: number | null;
  totalTimeMin?: number | null;
  ratingValue?: number | null;
};

export default function RecipeTile({ recipe }: { recipe: RecipeTileData }) {
  const meta = [
    recipe.totalTimeMin && `${recipe.totalTimeMin} min`,
    recipe.kcal && `${recipe.kcal} kcal`,
    recipe.protein && `${Math.round(Number(recipe.protein))} g białka`,
  ].filter(Boolean) as string[];

  return (
    <Link href={recipe.uri} className="group block">
      <div className="relative aspect-[4/3] rounded-[22px] overflow-hidden bg-gray-100">
        {recipe.heroImage && (
          <Image
            src={mediaSrc(recipe.heroImage)}
            alt={recipe.title}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            className="object-cover transition-transform duration-[900ms] ease-apple group-hover:scale-[1.04]"
          />
        )}
        {recipe.ratingValue ? (
          <span className="chip-glass absolute top-3 left-3">
            <span className="text-brand-500">★</span> {Number(recipe.ratingValue).toFixed(1)}
          </span>
        ) : null}
      </div>
      <h3 className="mt-4 text-[19px] font-semibold leading-snug tracking-[-0.02em] text-gray-900 transition-colors duration-300 group-hover:text-brand-700">
        {recipe.title}
      </h3>
      {meta.length > 0 && <p className="mt-1 text-[14px] text-gray-500">{meta.join(" · ")}</p>}
      {recipe.lead && (
        <p className="mt-2 text-[15px] leading-relaxed text-gray-500 line-clamp-2">{recipe.lead}</p>
      )}
    </Link>
  );
}
