import Link from "next/link";

interface PaginationProps {
  meta: { current_page: number; last_page: number };
  basePath: string;
  query?: Record<string, string | number | undefined>;
}

export default function Pagination({
  meta,
  basePath,
  query = {},
}: PaginationProps) {
  const { current_page, last_page } = meta;
  if (last_page <= 1) return null;

  const hrefFor = (page: number) => {
    const params = new URLSearchParams();
    Object.entries(query).forEach(([k, v]) => {
      if (v !== undefined && v !== null && String(v) !== "") {
        params.set(k, String(v));
      }
    });
    params.set("page", String(page));
    return `${basePath}?${params.toString()}`;
  };

  const pages = Array.from({ length: last_page }, (_, i) => i + 1);
  const base =
    "rounded-xl border px-3.5 py-1.5 text-sm font-semibold transition";

  return (
    <nav className="mt-6 flex flex-wrap justify-center gap-1.5">
      {current_page > 1 && (
        <Link
          href={hrefFor(current_page - 1)}
          className={`${base} bg-white border-slate-200 text-slate-700 hover:bg-slate-50`}
        >
          «
        </Link>
      )}
      {pages.map((p) => (
        <Link
          key={p}
          href={hrefFor(p)}
          className={`${base} ${
            p === current_page
              ? "border-brand bg-brand text-white shadow-xs"
              : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
          }`}
        >
          {p}
        </Link>
      ))}
      {current_page < last_page && (
        <Link
          href={hrefFor(current_page + 1)}
          className={`${base} bg-white border-slate-200 text-slate-700 hover:bg-slate-50`}
        >
          »
        </Link>
      )}
    </nav>
  );
}
