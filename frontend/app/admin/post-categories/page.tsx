import Link from "next/link";
import { postCategories, posts } from "@/data/mock";
import PageHeader from "@/components/admin/PageHeader";
import Table from "@/components/admin/Table";
import DemoForm from "@/components/ui/DemoForm";
import Field from "@/components/ui/Field";

export const metadata = { title: "Chủ đề bài viết" };

export default async function AdminPostCategoriesPage({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string }>;
}) {
  const { edit } = await searchParams;
  const editing = postCategories.find((c) => c.id === Number(edit));
  const countPosts = (id: number) =>
    posts.filter((p) => p.post_category_id === id).length;

  return (
    <div>
      <PageHeader
        title="Chủ đề bài viết"
        subtitle="Phân loại bài viết tin tức, khuyến mãi và hướng dẫn trên trang Shop"
      />
      <div className="grid items-start gap-6 lg:grid-cols-[320px_1fr]">
        <DemoForm
          key={editing?.id ?? "new"}
          className="h-fit space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
          message={
            editing
              ? `Đã cập nhật chủ đề "${editing.name}" (dữ liệu tĩnh).`
              : "Đã thêm chủ đề bài viết mới (dữ liệu tĩnh)."
          }
        >
          <h2 className="font-extrabold text-slate-900">
            {editing ? `Sửa: ${editing.name}` : "Thêm chủ đề"}
          </h2>
          <Field label="Tên chủ đề *">
            <input
              name="name"
              defaultValue={editing?.name}
              required
              className="input"
            />
          </Field>
          <Field label="Slug">
            <input
              name="slug"
              defaultValue={editing?.slug}
              className="input font-mono text-xs"
            />
          </Field>
          <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              name="status"
              defaultChecked={editing ? editing.status === 1 : true}
              className="accent-brand"
            />
            <span>Hiển thị</span>
          </label>
          <div className="flex gap-2">
            <button type="submit" className="btn flex-1">
              {editing ? "Cập nhật" : "Thêm mới"}
            </button>
            {editing && (
              <Link href="/admin/post-categories" className="btn-outline">
                Hủy
              </Link>
            )}
          </div>
        </DemoForm>

        <Table
          headers={[
            "ID",
            "Tên chủ đề",
            "Slug",
            "Số bài viết",
            "Trạng thái",
            "Thao tác",
          ]}
        >
          {postCategories.map((c) => (
            <tr key={c.id} className="hover:bg-slate-50">
              <td className="font-mono text-xs text-slate-500">#{c.id}</td>
              <td className="font-semibold text-slate-900">{c.name}</td>
              <td className="text-xs text-slate-500 font-mono">{c.slug}</td>
              <td>{countPosts(c.id)}</td>
              <td>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                    c.status === 1
                      ? "bg-emerald-50 text-emerald-700"
                      : "bg-slate-200 text-slate-600"
                  }`}
                >
                  {c.status === 1 ? "Hiển thị" : "Ẩn"}
                </span>
              </td>
              <td className="space-x-3 whitespace-nowrap">
                <Link
                  href={`/admin/post-categories?edit=${c.id}`}
                  className="text-xs font-bold text-brand hover:underline"
                >
                  Sửa
                </Link>
                <Link
                  href={`/posts?category=${c.slug}`}
                  target="_blank"
                  className="text-xs font-semibold text-slate-500 hover:text-brand"
                >
                  Xem ↗
                </Link>
              </td>
            </tr>
          ))}
        </Table>
      </div>
    </div>
  );
}
