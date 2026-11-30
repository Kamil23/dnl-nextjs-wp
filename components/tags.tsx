import Link from "next/link";

export default function Tags({ tags }) {
  return (
    <div className="max-w-prose mx-auto print:hidden">
      <div className="mt-12 flex flex-wrap items-center gap-2">
        {tags.edges.map(({ node }) => (
          <Link
            key={node.slug ?? node.name}
            href={node.slug ? `/tag/${node.slug}/` : "#"}
            className="chip bg-gray-50 text-gray-600 hover:bg-gray-100 hover:text-gray-900"
          >
            #{node.name}
          </Link>
        ))}
      </div>
    </div>
  );
}
