import Link from "next/link";
import { ChevronRightIcon } from "./icons";

// basePath: "/" for the homepage, "/kategoria/przepisy/sniadania/" for archives
export default function Pagination({ basePath, page, totalPages }) {
  if (totalPages <= 1) return null;

  const pageHref = (n: number) => (n <= 1 ? basePath : `${basePath}page/${n}/`);

  return (
    <nav className="mt-16 flex items-center justify-center gap-3" aria-label="Paginacja">
      {page > 1 ? (
        <Link href={pageHref(page - 1)} className="btn btn-secondary">
          <ChevronRightIcon className="w-3.5 h-3.5 rotate-180" /> Poprzednia
        </Link>
      ) : null}
      <span className="px-3 text-[14px] text-gray-500 tabular-nums">
        Strona {page} z {totalPages}
      </span>
      {page < totalPages ? (
        <Link href={pageHref(page + 1)} className="btn btn-dark">
          Następna <ChevronRightIcon className="w-3.5 h-3.5" />
        </Link>
      ) : null}
    </nav>
  );
}
