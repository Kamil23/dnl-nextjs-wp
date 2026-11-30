import Link from "next/link";
import CoverImage from "./cover-image";

// Listing card: photo first, a two-line title, the two facts that decide a
// click (time, kcal) and a two-line excerpt. The excerpt stays for SEO: it is
// most of the indexable text on category / collection / season pages.
export default function PostPreview({
  title,
  coverImage,
  uri,
  protein,
  kcal,
  totalTimeMin,
  excerpt,
  priority = false,
}: {
  title: string;
  coverImage: any;
  uri: string;
  protein?: number | null;
  kcal?: number | null;
  totalTimeMin?: number | null;
  excerpt?: string | null;
  priority?: boolean;
  [key: string]: any;
}) {
  const meta = [totalTimeMin && `${totalTimeMin} min`, kcal && `${kcal} kcal`].filter(Boolean);
  return (
    <article className="group">
      <CoverImage title={title} coverImage={coverImage} uri={uri} protein={protein} priority={priority} />
      <h3 className="mt-4 text-[15px] sm:text-[17px] lg:text-[19px] font-semibold leading-snug tracking-[-0.015em] text-gray-900 line-clamp-2">
        <Link
          href={uri}
          className="transition-colors duration-300 group-hover:text-brand-700"
          dangerouslySetInnerHTML={{ __html: title }}
        />
      </h3>
      {meta.length > 0 && (
        <p className="mt-1 text-[13px] sm:text-[15px] text-gray-500">{meta.join(" · ")}</p>
      )}
      {excerpt && (
        <div
          className="mt-2 text-[13px] sm:text-[14px] leading-relaxed text-gray-500 line-clamp-2 [&_p]:inline"
          dangerouslySetInnerHTML={{ __html: excerpt }}
        />
      )}
    </article>
  );
}
