import { useEffect, useState } from "react";
import SocialShareButtons from "../share-buttons";

// Share section designed into the recipe layout: native share (mobile)
// + round social buttons + copy-link, inside a warm gradient card.
export default function ShareCard({ url, mediaUrl, title }) {
  const [copied, setCopied] = useState(false);
  // navigator is browser-only: deciding during render causes a hydration
  // mismatch (SSR has no button, client does) which breaks React's event
  // binding for the whole page - detect after mount instead
  const [canNativeShare, setCanNativeShare] = useState(false);
  useEffect(() => {
    setCanNativeShare(typeof navigator.share === "function");
  }, []);

  async function nativeShare() {
    try {
      await navigator.share({ title, url });
    } catch {}
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  }

  return (
    <div className="mt-4 surface p-8 md:p-10 text-center print:hidden">
      <h2 className="text-[24px] md:text-[28px] font-semibold tracking-[-0.025em] mb-1.5">
        Podziel się przepisem
      </h2>
      <p className="text-[15px] text-gray-500 mb-6">
        Wyślij ten przepis komuś, kto powinien go ugotować.
      </p>
      <div className="flex items-center justify-center gap-3 flex-wrap">
        {canNativeShare && (
          <button
            onClick={nativeShare}
            className="btn btn-dark h-12 px-6"
          >
            Udostępnij
          </button>
        )}
        <SocialShareButtons url={url} mediaUrl={mediaUrl} title={title} />
        <button
          onClick={copyLink}
          className="h-12 w-12 rounded-full bg-white ring-1 ring-black/[0.06] text-gray-800 hover:ring-gray-400 transition text-[15px] font-semibold"
          title="Kopiuj link"
          aria-label="Kopiuj link do przepisu"
        >
          {copied ? "✓" : <LinkGlyph />}
        </button>
      </div>
      {copied && <p className="text-[13px] text-emerald-600 mt-4">Link skopiowany</p>}
    </div>
  );
}

function LinkGlyph() {
  return (
    <svg viewBox="0 0 24 24" className="w-5 h-5 mx-auto" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1 1" />
      <path d="M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1-1" />
    </svg>
  );
}
