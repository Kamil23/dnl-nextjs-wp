import Link from "next/link";
import Reveal from "../reveal";

// Section opener used across the homepage: small brand-colored eyebrow, a
// large tight headline, optional lead and a "Zobacz wszystkie ›" link.
export default function SectionHeader({
  eyebrow,
  title,
  lead,
  moreHref,
  moreLabel = "Zobacz wszystkie",
  dark = false,
  center = false,
}: {
  eyebrow?: string;
  title: string;
  lead?: string;
  moreHref?: string;
  moreLabel?: string;
  dark?: boolean;
  center?: boolean;
}) {
  return (
    <Reveal
      className={`flex flex-col gap-4 ${center ? "items-center text-center" : "md:flex-row md:items-end md:justify-between"}`}
    >
      <div className={center ? "max-w-2xl" : "max-w-3xl"}>
        {eyebrow && <p className={`eyebrow mb-3 ${dark ? "!text-brand-400" : ""}`}>{eyebrow}</p>}
        <h2 className={`section-title ${dark ? "!text-white" : ""}`}>{title}</h2>
        {lead && <p className={`section-lead ${dark ? "!text-gray-400" : ""} ${center ? "mx-auto" : ""}`}>{lead}</p>}
      </div>
      {moreHref && (
        <Link
          href={moreHref}
          className={`link-more shrink-0 ${dark ? "!text-brand-400 hover:!text-brand-300" : ""}`}
        >
          {moreLabel}
        </Link>
      )}
    </Reveal>
  );
}
