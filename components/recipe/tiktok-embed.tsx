import Image from "next/image";
import { useState } from "react";
import { mediaSrc } from "../../lib/seo";

// Facade embed: looks like a ready player (real video frame as the poster),
// but TikTok's heavy iframe + cookies load only on click - good Core Web
// Vitals and the click doubles as consent (GDPR).
export default function TikTokEmbed({
  url,
  title,
  poster,
}: {
  url: string;
  title: string;
  poster?: string | null;
}) {
  const [loaded, setLoaded] = useState(false);
  const videoId = url.match(/video\/(\d+)/)?.[1];
  if (!videoId) return null;

  return (
    // id + scroll margin: homepage TikTok cards deep-link straight here
    <div
      id="wideo"
      className="mt-10 scroll-mt-24 rounded-[28px] bg-black p-6 md:p-10 print:hidden"
    >
      <p className="text-[13px] font-semibold uppercase tracking-[0.08em] text-brand-400 mb-2 text-center">Wideo</p>
      <h2 className="text-[24px] md:text-[28px] font-semibold tracking-[-0.025em] text-white mb-6 text-center">Zobacz, jak to zrobić</h2>
      {loaded ? (
        // Player v1 honors autoplay (embed/v2 does not), so the poster
        // click starts playback right away instead of showing a second
        // play button; the allow attribute is required for it to work
        <iframe
          src={`https://www.tiktok.com/player/v1/${videoId}?autoplay=1&rel=0&description=0`}
          className="w-full max-w-[325px] h-[578px] mx-auto rounded-[22px] border-0 block"
          allow="autoplay; encrypted-media; fullscreen"
          title={`TikTok: ${title}`}
        />
      ) : (
        <button
          onClick={() => setLoaded(true)}
          className="group relative block w-full max-w-[325px] h-[578px] mx-auto rounded-[22px] overflow-hidden bg-gray-900"
          aria-label="Odtwórz wideo z TikToka"
        >
          {poster && (
            <Image
              src={mediaSrc(poster)}
              alt=""
              fill
              sizes="325px"
              className="object-cover opacity-90 group-hover:opacity-75 transition"
            />
          )}
          <span className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/20" />
          <span className="absolute inset-0 flex items-center justify-center">
            <span className="w-16 h-16 rounded-full bg-white/20 backdrop-blur-md ring-1 ring-white/30 text-white flex items-center justify-center transition duration-500 ease-apple group-hover:scale-110 group-hover:bg-white group-hover:text-gray-900">
              <svg viewBox="0 0 24 24" fill="currentColor" className="w-6 h-6 ml-1" aria-hidden><path d="M8 5.14v13.72c0 .77.83 1.25 1.5.86l10.6-6.86c.62-.4.62-1.32 0-1.72L9.5 4.28c-.67-.39-1.5.09-1.5.86z" /></svg>
            </span>
          </span>
          <span className="absolute bottom-4 inset-x-4 text-center text-white text-xs">
            Kliknięcie uruchomi odtwarzacz TikTok
            <span className="block text-white/60">(TikTok może zapisać pliki cookie)</span>
          </span>
        </button>
      )}
    </div>
  );
}
