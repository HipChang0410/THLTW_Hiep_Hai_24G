"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { FormEvent, Suspense, useCallback, useEffect, useState } from "react";
import { ApiError, apiFetch, Category } from "@/lib/api";
import { notifyStoreSync } from "@/lib/sync";
import PageHeader from "@/components/admin/PageHeader";

function AdminCategoriesContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const editParam = searchParams.get("edit");

  const [trashMode, setTrashMode] = useState(false);
  const [keyword, setKeyword] = useState("");
  const [categories, setCategories] = useState<Category[]>([]);
  const [allCategories, setAllCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Category | null>(null);
  const [toast, setToast] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [form, setForm] = useState({
    name: "",
    parent_id: "",
    description: "",
    sort_order: "0",
    status: "1",
  });

  const showToast = useCallback((type: "success" | "error", text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 4000);
  }, []);

  const fetchCategories = useCallback(async () => {
    setLoading(true);
    try {
      const endpoint = trashMode
        ? `/admin/categories/trashed?per_page=50&keyword=${encodeURIComponent(
            keyword
          )}`
        : `/admin/categories?per_page=50&keyword=${encodeURIComponent(
            keyword
          )}`;
      const [listRes, allRes] = await Promise.all([
        apiFetch<{ data: Category[] }>(endpoint, { auth: "admin" }),
        apiFetch<{ data: Category[] }>("/admin/categories?all=1", {
          auth: "admin",
        }),
      ]);
      setCategories(listRes.data || []);
      setAllCategories(allRes.data || []);
    } catch (err) {
      showToast(
        "error",
        err instanceof ApiError ? err.message : "Lỗi tải danh mục."
      );
    } finally {
      setLoading(false);
    }
  }, [trashMode, keyword, showToast]);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  // Đọc tham số ?edit=<id> khi bấm Sửa
  useEffect(() => {
    if (!editParam) {
      setEditing(null);
      setForm({
        name: "",
        parent_id: "",
        description: "",
        sort_order: "0",
        status: "1",
      });
      return;
    }
    const found = allCategories.find((c) => c.id === Number(editParam));
    if (found) {
      setEditing(found);
      setForm({
        name: found.name,
        parent_id: found.parent_id ? String(found.parent_id) : "",
        description: found.description || "",
        sort_order: String(found.sort_order ?? 0),
        status: String(found.status ?? 1),
      });
    }
  }, [editParam, allCategories]);

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    try {
      const payload = {
        name: form.name.trim(),
        parent_id: form.parent_id ? Number(form.parent_id) : null,
        description: form.description.trim() || null,
        sort_order: Number(form.sort_order) || 0,
        status: Number(form.status),
      };
      if (editing) {
        const res = await apiFetch<{ message?: string }>(
          `/admin/categories/${editing.id}`,
          { method: "PUT", auth: "admin", body: payload }
        );
        showToast("success", res.message || "Cập nhật danh mục thành công.");
      } else {
        const res = await apiFetch<{ message?: string }>("/admin/categories", {
          method: "POST",
          auth: "admin",
          body: payload,
        });
        showToast("success", res.message || "Thêm danh mục thành công.");
      }
      router.replace("/admin/categories");
      setEditing(null);
      setForm({
        name: "",
        parent_id: "",
        description: "",
        sort_order: "0",
        status: "1",
      });
      await fetchCategories();
      notifyStoreSync("categories", "admin");
    } catch (err) {
      showToast(
        "error",
        err instanceof ApiError ? err.message : "Không thể lưu danh mục."
      );
    }
  }

  async function handleToggle(c: Category) {
    try {
      const res = await apiFetch<{ message: string }>(
        `/admin/categories/${c.id}/toggle`,
        { method: "PATCH", auth: "admin" }
      );
      showToast("success", res.message);
      await fetchCategories();
      notifyStoreSync("categories", "admin");
    } catch (err) {
      showToast(
        "error",
        err instanceof ApiError ? err.message : "Không thể đổi trạng thái."
      );
    }
  }

  async function handleDelete(id: number, force = false) {
    if (
      force &&
      !window.confirm("Xóa vĩnh viễn danh mục này? Không thể hoàn tác!")
    ) {
      return;
    }
    try {
      const url = force
        ? `/admin/categories/${id}/force`
        : `/admin/categories/${id}`;
      const res = await apiFetch<{ message: string }>(url, {
        method: "DELETE",
        auth: "admin",
      });
      showToast("success", res.message);
      await fetchCategories();
      notifyStoreSync("categories", "admin");
    } catch (err) {
      showToast(
        "error",
        err instanceof ApiError ? err.message : "Không thể xóa danh mục."
      );
    }
  }

  async function handleRestore(id: number) {
    try {
      const res = await apiFetch<{ message: string }>(
        `/admin/categories/${id}/restore`,
        { method: "PATCH", auth: "admin" }
      );
      showToast("success", res.message);
      await fetchCategories();
      notifyStoreSync("categories", "admin");
    } catch (err) {
      showToast(
        "error",
        err instanceof ApiError ? err.message : "Không thể khôi phục."
      );
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Quản lý danh mục"
        subtitle="Hỗ trợ phân cấp cha/con, xóa mềm (Thùng rác), khôi phục và đồng bộ ngay lên Shop"
      />

      {toast && (
        <div
          className={`rounded-xl px-4 py-3 text-sm font-semibold border ${
            toast.type === "success"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-rose-50 border-rose-200 text-rose-700"
          }`}
        >
          {toast.text}
        </div>
      )}

      <div className="grid items-start gap-6 lg:grid-cols-[340px_1fr]">
        <form
          onSubmit={handleSave}
          className="h-fit space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="font-extrabold text-slate-900">
              {editing ? `Sửa: ${editing.name}` : "Thêm danh mục"}
            </h2>
            {editing && (
              <Link
                href="/admin/categories"
                className="text-xs font-semibold text-slate-500 hover:text-slate-900"
              >
                Hủy
              </Link>
            )}
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Tên danh mục *
            </label>
            <input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Ví dụ: Đồng hồ thông minh"
              className="input"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Danh mục cha
            </label>
            <select
              value={form.parent_id}
              onChange={(e) => setForm({ ...form, parent_id: e.target.value })}
              className="input"
            >
              <option value="">— Danh mục gốc —</option>
              {allCategories
                .filter((c) => !editing || c.id !== editing.id)
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Mô tả
            </label>
            <textarea
              rows={2}
              value={form.description}
              onChange={(e) =>
                setForm({ ...form, description: e.target.value })
              }
              className="input"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Thứ tự
              </label>
              <input
                type="number"
                min={0}
                value={form.sort_order}
                onChange={(e) =>
                  setForm({ ...form, sort_order: e.target.value })
                }
                className="input"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Trạng thái
              </label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className="input"
              >
                <option value="1">Hiển thị</option>
                <option value="0">Ẩn</option>
              </select>
            </div>
          </div>

          <button type="submit" className="btn w-full py-2.5">
            {editing ? "Cập nhật & Đồng bộ" : "Thêm mới & Đồng bộ"}
          </button>
        </form>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setTrashMode(false)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                  !trashMode
                    ? "bg-slate-900 text-white"
                    : "bg-slate-100 text-slate-700"
                }`}
              >
                Danh sách hiện tại
              </button>
              <button
                type="button"
                onClick={() => setTrashMode(true)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                  trashMode
                    ? "bg-rose-600 text-white"
                    : "bg-slate-100 text-slate-700"
                }`}
              >
                Thùng rác (Xóa mềm)
              </button>
            </div>
            <input
              type="text"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="Tìm tên danh mục..."
              className="input w-56 py-1.5"
            />
          </div>

          {loading ? (
            <div className="py-8 text-center text-sm text-slate-500">
              Đang tải...
            </div>
          ) : categories.length === 0 ? (
            <div className="py-8 text-center text-sm text-slate-500">
              {trashMode
                ? "Thùng rác danh mục đang trống."
                : "Không có danh mục nào."}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead>
                  <tr className="border-b border-slate-200 text-xs text-slate-500 uppercase">
                    <th className="py-2 pr-3">ID</th>
                    <th className="py-2 pr-3">Tên danh mục / Slug</th>
                    <th className="py-2 pr-3">Cha</th>
                    <th className="py-2 pr-3">Trạng thái</th>
                    <th className="py-2 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {categories.map((c) => (
                    <tr key={c.id} className="hover:bg-slate-50">
                      <td className="py-2.5 pr-3 font-mono text-xs text-slate-500">
                        #{c.id}
                      </td>
                      <td className="py-2.5 pr-3">
                        <div className="font-semibold text-slate-900">
                          {c.name}
                        </div>
                        <div className="text-xs text-slate-400">{c.slug}</div>
                      </td>
                      <td className="py-2.5 pr-3 text-xs text-slate-600">
                        {c.parent?.name || "—"}
                      </td>
                      <td className="py-2.5 pr-3">
                        {!trashMode ? (
                          <button
                            type="button"
                            onClick={() => handleToggle(c)}
                            className={`text-xs px-2.5 py-0.5 rounded-full font-semibold cursor-pointer ${
                              c.status === 1
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-slate-200 text-slate-600"
                            }`}
                          >
                            {c.status === 1 ? "Hiển thị" : "Ẩn"}
                          </button>
                        ) : (
                          <span className="text-xs px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 font-semibold">
                            Đã xóa
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 text-right space-x-3 whitespace-nowrap">
                        {!trashMode ? (
                          <>
                            <Link
                              href={`/admin/categories?edit=${c.id}`}
                              className="text-xs font-bold text-brand hover:underline"
                            >
                              Sửa
                            </Link>
                            <button
                              type="button"
                              onClick={() => handleDelete(c.id, false)}
                              className="text-xs font-bold text-accent hover:underline cursor-pointer"
                            >
                              Xóa mềm
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => handleRestore(c.id)}
                              className="text-xs font-bold text-emerald-600 hover:underline cursor-pointer"
                            >
                              Khôi phục
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDelete(c.id, true)}
                              className="text-xs font-bold text-accent hover:underline cursor-pointer"
                            >
                              Xóa hẳn
                            </button>
                          </>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function AdminCategoriesPage() {
  return (
    <Suspense
      fallback={
        <div className="py-10 text-center text-sm text-slate-500">
          Đang tải...
        </div>
      }
    >
      <AdminCategoriesContent />
    </Suspense>
  );
}
