import Link from "next/link";
import { MENU_EDGES } from "../lib/menu";

// Recipe category switcher under listing headers - the same categories as
// the nav flyout, one tap away. Scrolls sideways on phones.
const RECIPES = MENU_EDGES.find((e) => e.node.childItems?.edges?.length)?.node;
const ITEMS = RECIPES
  ? [{ label: "Wszystkie", path: "/przepisy/" }, ...RECIPES.childItems.edges.map((e) => ({ label: e.node.label, path: e.node.path }))]
  : [];

export default function CategoryNav({ active }: { active: string }) {
  if (!ITEMS.length) return null;
  const isActive = (path: string) =>
    path === "/przepisy/" ? active === "/przepisy/" || active === "/kategoria/przepisy/" : active === path;
  return (
    <nav aria-label="Kategorie przepisów" className="mt-8 -mx-5 px-5 sm:mx-0 sm:px-0 overflow-x-auto no-scrollbar">
      <ul className="flex gap-2 w-max sm:w-auto sm:flex-wrap">
        {ITEMS.map((i) => (
          <li key={i.path}>
            <Link
              href={i.path}
              aria-current={isActive(i.path) ? "page" : undefined}
              className={`inline-flex rounded-full px-4 py-2 text-[14px] font-medium whitespace-nowrap transition duration-300 ease-apple ${
                isActive(i.path) ? "bg-gray-900 text-white" : "bg-gray-50 text-gray-800 hover:bg-gray-100"
              }`}
            >
              {i.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
