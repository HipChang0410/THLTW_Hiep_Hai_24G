import Link from "next/link";
import { postCategories, posts } from "@/data/mock";
import { formatDate } from "@/lib/format";
import PageHeader from "@/components/admin/PageHeader";
import Table from "@/components/admin/Table";

export const metadata = { title: "Quản lý bài viết" };

export default async function AdminPostsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q = "" } = await searchParams;
  const list = posts.filter((p) =>
    p.title.toLowerCase().includes(q.toLowerCase())
  );
  const categoryName = (id: number) =>
    postCategories.find((c) => c.id === id)?.name ?? "—";

  return (
    <div className="space-y-5">
      <PageHeader
        title="Quản lý bài viết"
        subtitle="Danh sách bài viết tin tức công nghệ, khuyến mãi và hướng dẫn"
        actionHref="/posts"
        actionLabel="Xem trang Tin tức ↗"
      />

      <form action="/admin/posts" className="flex gap-2">
        <input
          name="q"
          defaultValue={q}
          placeholder="Tìm tiêu đề bài viết..."
          className="input max-w-xs"
        />
        <button type="submit" className="btn-outline">
          Lọc
        </button>
        {q && (
          <Link href="/admin/posts" className="btn-outline text-xs">
            Xóa lọc
          </Link>
        )}
      </form>

      <Table
        headers={[
          "ID",
          "Tiêu đề",
          "Chủ đề",
          "Ngày đăng",
          "Lượt xem",
          "Trạng thái",
          "Thao tác",
        ]}
      >
        {list.map((p) => (
          <tr key={p.id} className="hover:bg-slate-50">
            <td className="font-mono text-xs text-slate-500">#{p.id}</td>
            <td className="font-semibold text-slate-900 max-w-sm">
              <div className="line-clamp-1">{p.title}</div>
              <div className="text-[11px] text-slate-400 font-mono">
                /posts/{p.slug}
              </div>
            </td>
            <td className="text-xs font-medium text-blue-700">
              {categoryName(p.post_category_id)}
            </td>
            <td className="text-xs text-slate-500 whitespace-nowrap">
              {p.published_at ? (
                formatDate(p.published_at)
              ) : (
                <i className="text-slate-400">Bản nháp</i>
              )}
            </td>
            <td className="text-xs text-slate-600">{p.view_count}</td>
            <td>
              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                  p.status === 1
                    ? "bg-emerald-50 text-emerald-700"
                    : "bg-slate-200 text-slate-600"
                }`}
              >
                {p.status === 1 ? "Hiển thị" : "Ẩn"}
              </span>
            </td>
            <td className="space-x-3 whitespace-nowrap">
              {p.status === 1 && (
                <Link
                  href={`/posts/${p.slug}`}
                  target="_blank"
                  className="text-xs font-bold text-brand hover:underline"
                >
                  Xem ↗
                </Link>
              )}
            </td>
          </tr>
        ))}
      </Table>
    </div>
  );
}
