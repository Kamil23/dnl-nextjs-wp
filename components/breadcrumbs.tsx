import Link from "next/link";
import { ChevronRightIcon } from "./icons";

// Quiet 12 px trail above the content, like apple.com's product breadcrumbs.
export default function Breadcrumbs({ categories, title }) {
  const parentCategory = categories.find((cat) => !cat.node.parentId);
  const [childCategory] = categories.filter((cat) => cat.node.parentId);
  const crumbs = [
    { href: "/", label: "Strona główna" },
    parentCategory && { href: parentCategory.node.uri, label: parentCategory.node.name },
    childCategory && { href: childCategory.node.uri, label: childCategory.node.name },
  ].filter(Boolean) as { href: string; label: string }[];
  return (
    <nav aria-label="Okruszki" className="pt-6 md:pt-8">
      <ol className="flex items-center gap-x-1.5 gap-y-1 overflow-hidden whitespace-nowrap md:flex-wrap md:whitespace-normal text-[12px] text-gray-500">
        {crumbs.map((c, i) => (
          <li key={c.href} className="inline-flex items-center gap-1.5">
            <Link href={c.href} className="hover:text-gray-900 transition-colors">
              {c.label}
            </Link>
            {/* the last chevron leads to the page title, shown from md only */}
            <ChevronRightIcon className={`w-2.5 h-2.5 text-gray-400 ${i === crumbs.length - 1 ? "hidden md:block" : ""}`} />
          </li>
        ))}
        <li className="hidden md:block text-gray-900 truncate max-w-[60vw]" aria-current="page">
          <span dangerouslySetInnerHTML={{ __html: title }} />
        </li>
      </ol>
    </nav>
  );
}
