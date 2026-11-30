import Avatar from "./avatar";
import Date from "./date";
import CoverImage from "./cover-image";
import Categories from "./categories";
import { stripEmoji } from "../lib/strip-emoji";

// Article header: centered eyebrow + display title + byline, then a wide
// rounded cover - the editorial layout of Apple Newsroom.
export default function PostHeader({ title, coverImage, date, author, categories }) {
  return (
    <header className="pt-10 md:pt-16">
      <div className="max-w-3xl mx-auto text-center">
        <Categories categories={categories} />
        <h1
          className="mt-4 text-[36px] sm:text-[48px] lg:text-[56px] font-semibold leading-[1.06] tracking-[-0.035em] text-gray-900"
          dangerouslySetInnerHTML={{ __html: stripEmoji(String(title ?? "")) }}
        />
        <div className="mt-6 flex items-center justify-center gap-3 text-[14px] text-gray-500">
          <Avatar author={author} />
          <span aria-hidden>·</span>
          <Date dateString={date} />
        </div>
      </div>
      {coverImage && (
        <div className="mt-10 md:mt-14 mb-12 md:mb-16">
          <CoverImage title={title} coverImage={coverImage} priority />
        </div>
      )}
    </header>
  );
}
