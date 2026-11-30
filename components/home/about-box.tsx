import Image from "next/image";
import Link from "next/link";
import { AUTHOR_AVATAR_URL, SOCIAL_TIKTOK_URL, SOCIAL_INSTAGRAM_URL } from "../../lib/constants";
import Reveal from "../reveal";

// Personal note from the author, set like an Apple keynote quote: a lot of
// air, a big calm sentence, two quiet actions.
export default function AboutBox() {
  return (
    <section className="shell pt-24 md:pt-32">
      <Reveal className="mx-auto max-w-3xl text-center">
        <div className="relative mx-auto w-24 h-24 md:w-28 md:h-28">
          <div aria-hidden className="absolute -inset-1.5 rounded-full bg-gradient-to-tr from-brand-400 via-brand-500 to-rose-500" />
          <Image
            src={AUTHOR_AVATAR_URL}
            alt="Roksana - autorka bloga Dieta na luzie"
            fill
            sizes="112px"
            className="rounded-full object-cover ring-4 ring-white"
          />
        </div>
        <h2 className="mt-8 section-title">Cześć, jestem Roksana</h2>
        <p className="mt-6 text-[19px] md:text-[24px] leading-[1.45] tracking-[-0.015em] text-gray-500">
          Gotuję prosto i na luzie: serniki i ciasta bez pieczenia, domowe wersje ulubionych słodyczy,
          owsianki na dobre rano i obiady z jednego garnka, które ogarniesz po pracy.{" "}
          <span className="text-gray-900">
            Nowe przepisy najpierw lądują na TikToku, a tu zbieram je wszystkie, z kaloriami i makro.
          </span>
        </p>
        <div className="mt-10 flex flex-wrap justify-center gap-3">
          <a href={SOCIAL_TIKTOK_URL} target="_blank" rel="noreferrer" className="btn btn-dark btn-lg">
            Obserwuj na TikToku
          </a>
          <a href={SOCIAL_INSTAGRAM_URL} target="_blank" rel="noreferrer" className="btn btn-secondary btn-lg">
            Instagram
          </a>
        </div>
        <Link href="/autor/roksana/" className="link-more mt-6">
          Więcej o mnie
        </Link>
      </Reveal>
    </section>
  );
}
