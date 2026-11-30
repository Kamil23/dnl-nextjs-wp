import Link from "next/link";
import { otherCalculators } from "../lib/calculators";
import { ToolSection } from "./tool-ui";

// "Inne kalkulatory" cross-link block shown at the bottom of every calculator
// page. Internal linking between the tools helps them rank as a cluster.
export default function CalculatorLinks({ current }: { current: string }) {
  const others = otherCalculators(current);
  return (
    <ToolSection title="Inne kalkulatory" className="!max-w-none">
      <ul className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {others.map((c) => (
          <li key={c.slug}>
            <Link
              href={`/${c.slug}/`}
              className="group flex h-full flex-col surface p-5 transition duration-500 ease-apple hover:bg-gray-100 hover:-translate-y-0.5"
            >
              <span className="w-10 h-10 rounded-2xl bg-white shadow-bottomSmall flex items-center justify-center text-[20px]" aria-hidden>
                {c.emoji}
              </span>
              <span className="mt-4 text-[15px] font-semibold tracking-[-0.015em] text-gray-900">{c.title}</span>
              <span className="mt-1 text-[13px] leading-relaxed text-gray-500 line-clamp-2">{c.blurb}</span>
            </Link>
          </li>
        ))}
      </ul>
    </ToolSection>
  );
}
