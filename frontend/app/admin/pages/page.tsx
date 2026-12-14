import Link from "next/link";
import { pages } from "@/data/mock";
import { formatDate } from "@/lib/format";
import PageHeader from "@/components/admin/PageHeader";
import Table from "@/components/admin/Table";
import DemoForm from "@/components/ui/DemoForm";
import Field from "@/components/ui/Field";

export const metadata = { title: "Quản lý trang đơn" };

export default async function AdminPagesPage({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string }>;
}) {
  const { edit } = await searchParams;
  const editing = pages.find((p) => p.id === Number(edit));

  return (
    <div className="space-y-5">
      <PageHeader
        title="Quản lý trang đơn"
        subtitle="Quản lý các trang tĩnh: Giới thiệu, Chính sách đổi trả, Hướng dẫn mua hàng"
      />

      <div className="grid items-start gap-6 lg:grid-cols-[340px_1fr]">
        <DemoForm
          key={editing?.id ?? "new"}
          className="h-fit space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
          message={
            editing
              ? `Đã lưu trang "${editing.title}" (dữ liệu tĩnh).`
              : "Đã thêm trang đơn mới (dữ liệu tĩnh)."
          }
        >
          <h2 className="font-extrabold text-slate-900">
            {editing ? `Sửa: ${editing.title}` : "Thêm trang đơn"}
          </h2>
          <Field label="Tiêu đề *">
            <input
              name="title"
              defaultValue={editing?.title}
              required
              className="input"
            />
          </Field>
          <Field label="Slug">
            <input
              name="slug"
              defaultValue={editing?.slug}
              placeholder="chinh-sach-bao-hanh"
              className="input font-mono text-xs"
            />
          </Field>
          <Field label="Nội dung (HTML)">
            <textarea
              name="content"
              rows={4}
              defaultValue={editing?.content}
              className="input text-xs"
            />
          </Field>
          <div className="flex gap-2">
            <button type="submit" className="btn flex-1">
              {editing ? "Cập nhật" : "Thêm mới"}
            </button>
            {editing && (
              <Link href="/admin/pages" className="btn-outline">
                Hủy
              </Link>
            )}
          </div>
        </DemoForm>

        <Table
          headers={[
            "ID",
            "Tiêu đề",
            "Đường dẫn",
            "Cập nhật",
            "Trạng thái",
            "Thao tác",
          ]}
        >
          {pages.map((p) => (
            <tr key={p.id} className="hover:bg-slate-50">
              <td className="font-mono text-xs text-slate-500">#{p.id}</td>
              <td className="font-semibold text-slate-900">{p.title}</td>
              <td>
                <Link
                  href={`/pages/${p.slug}`}
                  target="_blank"
                  className="text-xs font-mono font-semibold text-brand hover:underline"
                >
                  /pages/{p.slug} ↗
                </Link>
              </td>
              <td className="text-xs text-slate-500 whitespace-nowrap">
                {formatDate(p.updated_at)}
              </td>
              <td>
                <span className="rounded-full px-2.5 py-0.5 text-xs font-semibold bg-emerald-50 text-emerald-700">
                  {p.status === 1 ? "Hiển thị" : "Ẩn"}
                </span>
              </td>
              <td className="whitespace-nowrap">
                <Link
                  href={`/admin/pages?edit=${p.id}`}
                  className="text-xs font-bold text-brand hover:underline"
                >
                  Sửa
                </Link>
              </td>
            </tr>
          ))}
        </Table>
      </div>
    </div>
  );
}
