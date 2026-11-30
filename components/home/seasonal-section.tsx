import Image from "next/image";
import Link from "next/link";
import { mediaSrc } from "../../lib/seo";
import { stripEmoji } from "../../lib/strip-emoji";
import Carousel from "./carousel";
import SectionHeader from "./section-header";

type Edge = {
  node: {
    title: string;
    uri: string;
    featuredImage?: { node: { sourceUrl: string } } | null;
    protein?: number | null;
    kcal?: number | null;
    totalTimeMin?: number | null;
  };
};

// Curated row ("Kalendarz smaków" or "Hity czytelników") as a full-bleed grey
// band with large portrait cards in a snap carousel.
export default function SeasonalSection({
  eyebrow,
  title,
  subtitle,
  moreHref,
  posts,
}: {
  eyebrow: string;
  title: string;
  subtitle?: string;
  moreHref?: string;
  posts: Edge[];
}) {
  return (
    <section className="bg-gray-50 py-20 md:py-28 overflow-hidden">
      <div className="shell">
        <SectionHeader eyebrow={eyebrow} title={stripEmoji(title)} lead={subtitle} moreHref={moreHref} />
      </div>
      <div className="mt-10">
        <Carousel label={stripEmoji(title)}>
          {posts.map(({ node }) => (
            <FeatureCard key={node.uri} node={node} />
          ))}
        </Carousel>
      </div>
    </section>
  );
}

function FeatureCard({ node }: Edge) {
  const meta = [node.totalTimeMin && `${node.totalTimeMin} min`, node.kcal && `${node.kcal} kcal`].filter(Boolean);
  const img = node.featuredImage?.node.sourceUrl;
  return (
    <Link
      href={node.uri}
      className="group snap-start shrink-0 w-[78vw] max-w-[340px] sm:w-[320px] md:w-[340px] rounded-[28px] bg-white overflow-hidden shadow-card transition duration-500 ease-apple hover:shadow-lift hover:-translate-y-1"
    >
      <div className="relative aspect-[4/5] overflow-hidden bg-gray-100">
        {img && (
          <Image
            src={mediaSrc(img)}
            alt={node.title}
            fill
            sizes="340px"
            className="object-cover transition-transform duration-[1200ms] ease-apple group-hover:scale-[1.05]"
          />
        )}
        {node.protein ? <span className="chip-glass absolute top-4 left-4">{node.protein} g białka</span> : null}
      </div>
      <div className="p-5 pb-6">
        <h3
          className="text-[19px] font-semibold leading-snug tracking-[-0.02em] text-gray-900 line-clamp-2"
          dangerouslySetInnerHTML={{ __html: node.title }}
        />
        {meta.length > 0 && <p className="mt-1.5 text-[14px] text-gray-500">{meta.join(" · ")}</p>}
      </div>
    </Link>
  );
}
