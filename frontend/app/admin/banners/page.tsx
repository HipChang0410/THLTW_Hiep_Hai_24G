import Link from "next/link";
import { banners } from "@/data/mock";
import PageHeader from "@/components/admin/PageHeader";
import Table from "@/components/admin/Table";
import DemoForm from "@/components/ui/DemoForm";
import Field from "@/components/ui/Field";

export const metadata = { title: "Quản lý banner" };

const POS_LABEL: Record<string, string> = {
  slider: "Slider trang chủ",
  sidebar: "Cột bên",
  footer: "Chân trang",
};

export default async function AdminBannersPage({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string }>;
}) {
  const { edit } = await searchParams;
  const editing = banners.find((b) => b.id === Number(edit));

  return (
    <div className="space-y-5">
      <PageHeader
        title="Quản lý banner"
        subtitle="Cấu hình banner quảng cáo tại Slider trang chủ, Cột bên và Chân trang"
      />

      <div className="grid items-start gap-6 lg:grid-cols-[320px_1fr]">
        <DemoForm
          key={editing?.id ?? "new"}
          className="h-fit space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
          message={
            editing
              ? `Đã cập nhật banner "${editing.title}" (dữ liệu tĩnh).`
              : "Đã thêm banner mới (dữ liệu tĩnh)."
          }
        >
          <h2 className="font-extrabold text-slate-900">
            {editing ? "Sửa banner" : "Thêm banner"}
          </h2>
          <Field label="Tiêu đề *">
            <input
              name="title"
              defaultValue={editing?.title}
              required
              className="input"
            />
          </Field>
          <Field label="Ảnh banner">
            <input type="file" name="image" accept="image/*" className="input" />
          </Field>
          <Field label="Liên kết">
            <input
              name="link"
              defaultValue={editing?.link}
              placeholder="/products"
              className="input font-mono text-xs"
            />
          </Field>
          <Field label="Vị trí">
            <select
              name="position"
              defaultValue={editing?.position ?? "slider"}
              className="input"
            >
              <option value="slider">Slider trang chủ</option>
              <option value="sidebar">Cột bên</option>
              <option value="footer">Chân trang</option>
            </select>
          </Field>
          <div className="flex gap-2">
            <button type="submit" className="btn flex-1">
              {editing ? "Cập nhật" : "Thêm mới"}
            </button>
            {editing && (
              <Link href="/admin/banners" className="btn-outline">
                Hủy
              </Link>
            )}
          </div>
        </DemoForm>

        <Table
          headers={[
            "Thứ tự",
            "Tiêu đề",
            "Vị trí",
            "Liên kết",
            "Trạng thái",
            "Thao tác",
          ]}
        >
          {banners.map((b) => (
            <tr key={b.id} className="hover:bg-slate-50">
              <td className="font-mono text-xs text-slate-500">
                {b.sort_order}
              </td>
              <td className="font-semibold text-slate-900">{b.title}</td>
              <td className="text-xs text-slate-600">
                {POS_LABEL[b.position] || b.position}
              </td>
              <td className="text-xs font-mono text-brand">{b.link}</td>
              <td>
                <span className="rounded-full px-2.5 py-0.5 text-xs font-semibold bg-emerald-50 text-emerald-700">
                  {b.status === 1 ? "Hiển thị" : "Ẩn"}
                </span>
              </td>
              <td className="whitespace-nowrap">
                <Link
                  href={`/admin/banners?edit=${b.id}`}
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
