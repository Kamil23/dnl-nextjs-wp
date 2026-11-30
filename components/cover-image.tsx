import Image from "next/image";
import Link from "next/link";
import { mediaSrc } from "../lib/seo";

interface Props {
  title: string;
  coverImage: {
    node: {
      sourceUrl: string;
    };
  };
  uri?: string;
  // białko na porcję (g) - plakietka w rogu zdjęcia; ukryta gdy brak danych
  protein?: number | null;
  priority?: boolean;
}

// Photo frame shared by listing cards (uri set → square, links to the post)
// and the article header (no uri → wide 16:9 hero).
export default function CoverImage({ title, coverImage, uri, protein, priority }: Props) {
  const src = coverImage?.node.sourceUrl ? mediaSrc(coverImage.node.sourceUrl) : null;
  const frame = (
    <div
      className={`relative overflow-hidden bg-gray-100 ${
        uri ? "aspect-square rounded-[22px] lg:rounded-[28px]" : "-mx-5 sm:mx-0 aspect-[4/3] sm:aspect-[16/9] sm:rounded-[28px]"
      }`}
    >
      {src && (
        <Image
          fill
          priority={priority}
          alt={`Zdjęcie poglądowe dla ${title}`}
          src={src}
          sizes={uri ? "(max-width: 768px) 50vw, 380px" : "(max-width: 1200px) 100vw, 1200px"}
          className="object-cover transition-transform duration-[900ms] ease-apple group-hover:scale-[1.04]"
        />
      )}
      {protein ? (
        <span className="chip-glass absolute top-3 left-3 z-10">{protein} g białka</span>
      ) : null}
    </div>
  );
  return uri ? (
    <Link href={uri} aria-label={title} tabIndex={-1} className="block">
      {frame}
    </Link>
  ) : (
    frame
  );
}
