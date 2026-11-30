import Link from "next/link";

export default function Categories({ categories }) {
  if (!categories.edges.length) return null;
  return (
    <span className="inline-flex flex-wrap gap-x-2">
      {categories.edges.map((category, index) => (
        <Link
          href={category.node.uri}
          key={index}
          className="text-[13px] font-semibold uppercase tracking-[0.08em] text-brand-600 hover:text-brand-800 transition-colors"
        >
          {category.node.name}
        </Link>
      ))}
    </span>
  );
}
