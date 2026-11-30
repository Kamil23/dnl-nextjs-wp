import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { mediaSrc } from "../../lib/seo";
import { CloseIcon, PlayIcon, TikTokIcon } from "../icons";
import Carousel from "./carousel";

export type TikTokFeedItem = {
  id: number;
  title: string;
  uri: string;
  heroImage: string | null;
  videoUrl: string;
  videoViews?: number | null;
  // false = recipe still a draft: show the video, never link the recipe page
  published?: boolean;
};

// Polish short numbers: 2 800 000 -> "2,8 mln", 279 300 -> "279 tys."
export function formatViews(n: number): string {
  if (n >= 1_000_000) {
    const v = n / 1_000_000;
    return `${(v >= 10 ? Math.round(v) : Math.round(v * 10) / 10).toLocaleString("pl-PL")} mln`;
  }
  if (n >= 1_000) return `${Math.round(n / 1_000).toLocaleString("pl-PL")} tys.`;
  return n.toLocaleString("pl-PL");
}

function CardInner({ v, showViews }: { v: TikTokFeedItem; showViews: boolean }) {
  return (
    <>
      {v.heroImage && (
        <Image
          src={mediaSrc(v.heroImage)}
          alt={v.title}
          fill
          sizes="240px"
          className="object-cover transition-transform duration-[1200ms] ease-apple group-hover:scale-[1.06]"
        />
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/5 to-black/20" />
      {showViews && v.videoViews != null && (
        <span className="absolute top-3 left-3 inline-flex items-center gap-1 rounded-full bg-black/40 backdrop-blur-md text-white text-[12px] font-semibold px-2.5 py-1">
          <PlayIcon className="w-2.5 h-2.5" />
          {formatViews(v.videoViews)}
        </span>
      )}
      <span className="absolute top-3 right-3 text-white/90">
        <TikTokIcon className="w-4 h-4" />
      </span>
      <span className="absolute inset-0 flex items-center justify-center">
        <span className="w-14 h-14 rounded-full bg-white/20 backdrop-blur-md ring-1 ring-white/30 text-white flex items-center justify-center transition duration-500 ease-apple group-hover:scale-110 group-hover:bg-white group-hover:text-gray-900">
          <PlayIcon className="w-5 h-5 ml-0.5" />
        </span>
      </span>
      <span className="absolute bottom-0 inset-x-0 p-4 text-left text-white text-[14px] font-semibold leading-snug line-clamp-2">
        {v.title}
      </span>
    </>
  );
}

// In-page lightbox with TikTok's Player v1 (autoplay) and a CTA to the
// recipe - the visitor watches without leaving the site
function VideoModal({ video, onClose }: { video: TikTokFeedItem; onClose: () => void }) {
  const videoId = video.videoUrl.match(/video\/(\d+)/)?.[1];

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [onClose]);

  if (!videoId) return null;
  return (
    <div
      className="fixed inset-0 z-[60] bg-black/85 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Wideo: ${video.title}`}
    >
      <div className="relative animate-scale-in" onClick={(e) => e.stopPropagation()}>
        <iframe
          src={`https://www.tiktok.com/player/v1/${videoId}?autoplay=1&rel=0&description=0`}
          className="w-[325px] h-[578px] max-h-[78vh] rounded-[28px] border-0 bg-black"
          allow="autoplay; encrypted-media; fullscreen"
          title={`TikTok: ${video.title}`}
        />
        <div className="mt-4 flex items-center justify-between gap-3">
          {video.published !== false ? (
            <Link href={video.uri} className="btn btn-primary">
              Zobacz przepis
            </Link>
          ) : (
            <span className="text-[14px] text-white/70">Przepis już wkrótce</span>
          )}
          <button onClick={onClose} className="btn bg-white/10 text-white hover:bg-white/20">
            <CloseIcon className="w-4 h-4" /> Zamknij
          </button>
        </div>
      </div>
    </div>
  );
}

// Lightweight TikTok strip: our own recipe photos as 9:16 cards with a
// play overlay. Nothing external loads until interaction. Two modes:
// - "recipe": the card goes to the recipe page, straight to its video
//   section (latest videos = recipes we published)
// - "modal": the card opens an in-page player with a recipe CTA (hits)
// Rendered on a dark band (see pages/index.tsx), Apple "TV+"-style.
export default function TikTokFeed({
  label,
  videos,
  showViews = false,
  mode = "recipe",
}: {
  label: string;
  videos: TikTokFeedItem[];
  showViews?: boolean;
  mode?: "recipe" | "modal";
}) {
  const [playing, setPlaying] = useState<TikTokFeedItem | null>(null);
  // "recipe" cards link to the recipe page - drafts would be 404 links
  const items = mode === "recipe" ? videos.filter((v) => v.published !== false) : videos;
  if (items.length === 0) return null;

  const cardCls =
    "group relative snap-start shrink-0 w-[44vw] max-w-[240px] sm:w-[220px] md:w-[240px] aspect-[9/16] rounded-[24px] overflow-hidden bg-white/5";

  return (
    <>
      <Carousel label={label} dark>
        {items.map((v) =>
          mode === "recipe" ? (
            <Link key={v.id} href={`${v.uri}#wideo`} aria-label={`Przepis „${v.title}” z wideo`} className={cardCls}>
              <CardInner v={v} showViews={showViews} />
            </Link>
          ) : (
            <button key={v.id} onClick={() => setPlaying(v)} aria-label={`Odtwórz „${v.title}”`} className={cardCls}>
              <CardInner v={v} showViews={showViews} />
            </button>
          )
        )}
      </Carousel>
      {playing && <VideoModal video={playing} onClose={() => setPlaying(null)} />}
    </>
  );
}
