import Link from "next/link";
import { postCategories, posts } from "@/data/mock";
import { paginate } from "@/lib/paginate";
import PostCard from "@/components/shop/PostCard";
import Pagination from "@/components/ui/Pagination";

export const metadata = { title: "Tin tức" };

export default async function PostsPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; page?: string }>;
}) {
  const { category = "", page } = await searchParams;
  const current = postCategories.find((c) => c.slug === category);

  const list = posts
    .filter((p) => p.status === 1 && p.published_at)
    .filter((p) => !current || p.post_category_id === current.id)
    .sort((a, b) =>
      (b.published_at || "").localeCompare(a.published_at || "")
    );

  const { data, meta } = paginate(list, page, 6);

  const tabCls = (active: boolean) =>
    `rounded-full border px-4 py-1.5 text-xs sm:text-sm font-semibold transition ${
      active
        ? "border-brand bg-brand text-white shadow-xs"
        : "border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
    }`;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      <div>
        <nav className="text-xs text-slate-500 flex items-center gap-1.5 mb-1.5">
          <Link href="/" className="hover:text-brand">
            Trang chủ
          </Link>
          <span>/</span>
          <span className="font-semibold text-slate-800">Tin tức</span>
        </nav>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
          {current?.name ?? "Tin tức công nghệ & Khuyến mãi"}
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Đánh giá sản phẩm, mẹo sử dụng và thông tin ưu đãi mới nhất từ THLTW
          Store
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        <Link href="/posts" className={tabCls(!current)}>
          Tất cả
        </Link>
        {postCategories.map((c) => (
          <Link
            key={c.id}
            href={`/posts?category=${c.slug}`}
            className={tabCls(current?.id === c.id)}
          >
            {c.name}
          </Link>
        ))}
      </div>

      {data.length === 0 ? (
        <div className="rounded-3xl border border-slate-200 bg-white py-14 text-center text-slate-500">
          Chưa có bài viết nào trong chủ đề này.
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {data.map((p) => (
            <PostCard key={p.id} post={p} />
          ))}
        </div>
      )}

      <Pagination
        meta={meta}
        basePath="/posts"
        query={category ? { category } : {}}
      />
    </div>
  );
}
