import Link from "next/link";
import { menus } from "@/data/mock";
import PageHeader from "@/components/admin/PageHeader";
import Table from "@/components/admin/Table";
import DemoForm from "@/components/ui/DemoForm";
import Field from "@/components/ui/Field";

export const metadata = { title: "Quản lý menu" };

const POSITIONS: Record<string, string> = {
  header: "Đầu trang",
  footer: "Chân trang",
  sidebar: "Cột bên",
};

export default async function AdminMenusPage({
  searchParams,
}: {
  searchParams: Promise<{ position?: string; edit?: string }>;
}) {
  const { position = "header", edit } = await searchParams;
  const list = menus
    .filter((m) => m.position === position)
    .sort((a, b) => a.sort_order - b.sort_order);
  const editing = menus.find((m) => m.id === Number(edit));

  return (
    <div className="space-y-5">
      <PageHeader
        title="Quản lý menu"
        subtitle="Cấu trúc menu 2 cấp theo 3 vị trí hiển thị: Đầu trang, Chân trang và Cột bên"
      />

      <div className="flex flex-wrap gap-2">
        {Object.entries(POSITIONS).map(([key, label]) => (
          <Link
            key={key}
            href={`/admin/menus?position=${key}`}
            className={key === position ? "btn" : "btn-outline"}
          >
            {label}
          </Link>
        ))}
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[320px_1fr]">
        <DemoForm
          key={`${position}-${editing?.id ?? "new"}`}
          className="h-fit space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
          message={
            editing
              ? `Đã cập nhật mục menu "${editing.name}" (dữ liệu tĩnh).`
              : "Đã thêm mục menu mới (dữ liệu tĩnh)."
          }
        >
          <h2 className="font-extrabold text-slate-900">
            {editing ? `Sửa: ${editing.name}` : "Thêm mục menu"}
          </h2>
          <Field label="Tên hiển thị *">
            <input
              name="name"
              defaultValue={editing?.name}
              required
              className="input"
            />
          </Field>
          <Field label="Liên kết">
            <input
              name="link"
              defaultValue={editing?.link}
              placeholder="/products"
              className="input font-mono text-xs"
            />
          </Field>
          <Field label="Menu cha">
            <select
              name="parent_id"
              defaultValue={editing?.parent_id ?? ""}
              className="input"
            >
              <option value="">-- Không (menu cấp 1) --</option>
              {list
                .filter((m) => !m.parent_id)
                .map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
            </select>
          </Field>
          <Field label="Thứ tự">
            <input
              type="number"
              name="sort_order"
              defaultValue={editing?.sort_order ?? 0}
              className="input"
            />
          </Field>
          <input type="hidden" name="position" value={position} />
          <div className="flex gap-2">
            <button type="submit" className="btn flex-1">
              {editing ? "Cập nhật" : "Thêm mới"}
            </button>
            {editing && (
              <Link
                href={`/admin/menus?position=${position}`}
                className="btn-outline"
              >
                Hủy
              </Link>
            )}
          </div>
        </DemoForm>

        <Table headers={["Thứ tự", "Tên", "Liên kết", "Trạng thái", "Thao tác"]}>
          {list.map((m) => (
            <tr key={m.id} className="hover:bg-slate-50">
              <td className="font-mono text-xs text-slate-500">
                {m.sort_order}
              </td>
              <td className="font-semibold text-slate-900">
                {m.parent_id ? "— " : ""}
                {m.name}
              </td>
              <td className="text-xs font-mono text-brand">{m.link}</td>
              <td>
                <span className="rounded-full px-2.5 py-0.5 text-xs font-semibold bg-emerald-50 text-emerald-700">
                  {m.status === 1 ? "Hiển thị" : "Ẩn"}
                </span>
              </td>
              <td className="space-x-3 whitespace-nowrap">
                <Link
                  href={`/admin/menus?position=${position}&edit=${m.id}`}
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
