import Image from "next/image";
import Link from "next/link";
import { mediaSrc } from "../../lib/seo";
import Reveal from "../reveal";
import SectionHeader from "./section-header";

import { przepisow } from "../../lib/plural";

// Bento grid: the biggest category gets a 2×2 hero tile, the closing
// "Wszystkie przepisy" tile spans two columns, the rest fill the rhythm.
// getCategoryTiles() keeps the count a multiple of 4; with exactly 8 tiles
// the layout is 4 + 6 + 2 = 12 cells (three full rows on desktop).
export default function CategoryTiles({ tiles }) {
  if (!tiles?.length) return null;
  const bento = tiles.length === 8;
  return (
    <section className="shell py-20 md:py-28">
      <SectionHeader title="Czego szukasz?" />
      <div className="mt-10 grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4 lg:auto-rows-[220px]">
        {tiles.map((t, i) => {
          const hero = bento && i === 0;
          const wide = bento && i === tiles.length - 1;
          return (
            <Reveal
              key={t.uri}
              delay={Math.min(i, 6) * 60}
              className={`${hero ? "col-span-2 lg:row-span-2" : ""} ${wide ? "col-span-2" : ""}`}
            >
              <Link
                href={t.uri}
                className={`group relative block h-full overflow-hidden rounded-[24px] bg-gradient-to-br from-brand-200 via-brand-300 to-rose-300 ${
                  hero ? "aspect-[16/11] lg:aspect-auto" : wide ? "aspect-[2/1] lg:aspect-auto" : "aspect-square lg:aspect-auto"
                }`}
              >
                {t.image && (
                  <Image
                    src={mediaSrc(t.image)}
                    alt={t.name}
                    fill
                    sizes={hero || wide ? "(max-width: 1024px) 100vw, 50vw" : "(max-width: 1024px) 50vw, 25vw"}
                    className="object-cover transition-transform duration-[1200ms] ease-apple group-hover:scale-[1.05]"
                  />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/10 to-transparent" />
                <div className={`absolute inset-x-0 bottom-0 text-white ${hero ? "p-6 md:p-8" : "p-4 md:p-5"}`}>
                  <div
                    className={`font-semibold tracking-[-0.025em] leading-tight ${
                      hero ? "text-[28px] md:text-[40px]" : "text-[17px] md:text-[21px]"
                    }`}
                  >
                    {t.name}
                  </div>
                  <div className={`mt-1 text-white/75 ${hero ? "text-[15px]" : "text-[13px]"}`}>
                    {t.count} {przepisow(t.count)}
                    {(hero || wide) && (
                      <span className="ml-3 inline-flex items-center gap-1 font-medium text-white transition-transform duration-300 group-hover:translate-x-1">
                        Zobacz ›
                      </span>
                    )}
                  </div>
                </div>
              </Link>
            </Reveal>
          );
        })}
      </div>
    </section>
  );
}
