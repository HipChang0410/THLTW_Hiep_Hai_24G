"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useCallback, useEffect, useState } from "react";
import {
  Admin,
  ApiError,
  apiFetch,
  Brand,
  Category,
  getStoredToken,
  setStoredToken,
} from "@/lib/api";

type AdminTab = "categories" | "brands" | "create-admin";

export default function AdminDashboardPage() {
  const router = useRouter();
  const [admin, setAdmin] = useState<Admin | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [tab, setTab] = useState<AdminTab>("categories");
  const [toast, setToast] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Categories state
  const [catTrashMode, setCatTrashMode] = useState(false);
  const [catKeyword, setCatKeyword] = useState("");
  const [categories, setCategories] = useState<Category[]>([]);
  const [allCategories, setAllCategories] = useState<Category[]>([]);
  const [loadingCats, setLoadingCats] = useState(false);
  const [editingCat, setEditingCat] = useState<Category | null>(null);
  const [catForm, setCatForm] = useState({
    name: "",
    parent_id: "",
    description: "",
    sort_order: "0",
    status: "1",
  });

  // Brands state
  const [brandTrashMode, setBrandTrashMode] = useState(false);
  const [brandKeyword, setBrandKeyword] = useState("");
  const [brands, setBrands] = useState<Brand[]>([]);
  const [loadingBrands, setLoadingBrands] = useState(false);
  const [editingBrand, setEditingBrand] = useState<Brand | null>(null);
  const [brandForm, setBrandForm] = useState({
    name: "",
    description: "",
    sort_order: "0",
    status: "1",
  });

  // Create new admin state
  const [newAdminForm, setNewAdminForm] = useState({
    username: "",
    full_name: "",
    email: "",
    password: "",
    password_confirmation: "",
    role: "editor",
  });
  const [creatingAdmin, setCreatingAdmin] = useState(false);

  const showToast = (type: "success" | "error", text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 5000);
  };

  useEffect(() => {
    let active = true;
    async function verifyAdmin() {
      const token = getStoredToken("admin");
      if (!token) {
        setCheckingAuth(false);
        return;
      }
      try {
        const res = await apiFetch<{ data: Admin }>("/admin/me", {
          auth: "admin",
        });
        if (active) setAdmin(res.data);
      } catch {
        setStoredToken("admin", null);
        if (active) setAdmin(null);
      } finally {
        if (active) setCheckingAuth(false);
      }
    }
    verifyAdmin();
    return () => {
      active = false;
    };
  }, []);

  const fetchCategories = useCallback(async () => {
    setLoadingCats(true);
    try {
      const endpoint = catTrashMode
        ? `/admin/categories/trashed?per_page=50&keyword=${encodeURIComponent(catKeyword)}`
        : `/admin/categories?per_page=50&keyword=${encodeURIComponent(catKeyword)}`;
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
      setLoadingCats(false);
    }
  }, [catTrashMode, catKeyword]);

  const fetchBrands = useCallback(async () => {
    setLoadingBrands(true);
    try {
      const endpoint = brandTrashMode
        ? `/admin/brands/trashed?per_page=50&keyword=${encodeURIComponent(brandKeyword)}`
        : `/admin/brands?per_page=50&keyword=${encodeURIComponent(brandKeyword)}`;
      const res = await apiFetch<{ data: Brand[] }>(endpoint, {
        auth: "admin",
      });
      setBrands(res.data || []);
    } catch (err) {
      showToast(
        "error",
        err instanceof ApiError ? err.message : "Lỗi tải thương hiệu."
      );
    } finally {
      setLoadingBrands(false);
    }
  }, [brandTrashMode, brandKeyword]);

  useEffect(() => {
    if (!admin) return;
    if (tab === "categories") fetchCategories();
    if (tab === "brands") fetchBrands();
  }, [admin, tab, fetchCategories, fetchBrands]);

  async function handleAdminLogout() {
    try {
      await apiFetch("/admin/logout", { method: "POST", auth: "admin" });
    } catch {
      // ignore
    }
    setStoredToken("admin", null);
    setAdmin(null);
    router.push("/admin/login");
  }

  // Category CRUD handlers
  async function handleSaveCategory(e: FormEvent) {
    e.preventDefault();
    try {
      const payload = {
        name: catForm.name,
        parent_id: catForm.parent_id ? Number(catForm.parent_id) : null,
        description: catForm.description || null,
        sort_order: Number(catForm.sort_order) || 0,
        status: Number(catForm.status),
      };
      if (editingCat) {
        const res = await apiFetch<{ message?: string }>(
          `/admin/categories/${editingCat.id}`,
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
      setEditingCat(null);
      setCatForm({
        name: "",
        parent_id: "",
        description: "",
        sort_order: "0",
        status: "1",
      });
      fetchCategories();
    } catch (err) {
      showToast(
        "error",
        err instanceof ApiError ? err.message : "Không thể lưu danh mục."
      );
    }
  }

  async function handleDeleteCategory(id: number, force = false) {
    try {
      const url = force
        ? `/admin/categories/${id}/force`
        : `/admin/categories/${id}`;
      const res = await apiFetch<{ message: string }>(url, {
        method: "DELETE",
        auth: "admin",
      });
      showToast("success", res.message);
      fetchCategories();
    } catch (err) {
      showToast(
        "error",
        err instanceof ApiError ? err.message : "Không thể xóa danh mục."
      );
    }
  }

  async function handleRestoreCategory(id: number) {
    try {
      const res = await apiFetch<{ message: string }>(
        `/admin/categories/${id}/restore`,
        { method: "PATCH", auth: "admin" }
      );
      showToast("success", res.message);
      fetchCategories();
    } catch (err) {
      showToast(
        "error",
        err instanceof ApiError ? err.message : "Không thể khôi phục."
      );
    }
  }

  // Brand CRUD handlers
  async function handleSaveBrand(e: FormEvent) {
    e.preventDefault();
    try {
      const payload = {
        name: brandForm.name,
        description: brandForm.description || null,
        sort_order: Number(brandForm.sort_order) || 0,
        status: Number(brandForm.status),
      };
      if (editingBrand) {
        const res = await apiFetch<{ message?: string }>(
          `/admin/brands/${editingBrand.id}`,
          { method: "PUT", auth: "admin", body: payload }
        );
        showToast("success", res.message || "Cập nhật thương hiệu thành công.");
      } else {
        const res = await apiFetch<{ message?: string }>("/admin/brands", {
          method: "POST",
          auth: "admin",
          body: payload,
        });
        showToast("success", res.message || "Thêm thương hiệu thành công.");
      }
      setEditingBrand(null);
      setBrandForm({ name: "", description: "", sort_order: "0", status: "1" });
      fetchBrands();
    } catch (err) {
      showToast(
        "error",
        err instanceof ApiError ? err.message : "Không thể lưu thương hiệu."
      );
    }
  }

  async function handleDeleteBrand(id: number, force = false) {
    try {
      const url = force ? `/admin/brands/${id}/force` : `/admin/brands/${id}`;
      const res = await apiFetch<{ message: string }>(url, {
        method: "DELETE",
        auth: "admin",
      });
      showToast("success", res.message);
      fetchBrands();
    } catch (err) {
      showToast(
        "error",
        err instanceof ApiError ? err.message : "Không thể xóa thương hiệu."
      );
    }
  }

  async function handleRestoreBrand(id: number) {
    try {
      const res = await apiFetch<{ message: string }>(
        `/admin/brands/${id}/restore`,
        { method: "PATCH", auth: "admin" }
      );
      showToast("success", res.message);
      fetchBrands();
    } catch (err) {
      showToast(
        "error",
        err instanceof ApiError ? err.message : "Không thể khôi phục."
      );
    }
  }

  // Create Admin handler
  async function handleCreateAdmin(e: FormEvent) {
    e.preventDefault();
    setCreatingAdmin(true);
    try {
      const res = await apiFetch<{ message: string }>("/admin/register", {
        method: "POST",
        auth: "admin",
        body: {
          ...newAdminForm,
          email: newAdminForm.email.trim() || null,
        },
      });
      showToast("success", res.message || "Tạo tài khoản quản trị thành công.");
      setNewAdminForm({
        username: "",
        full_name: "",
        email: "",
        password: "",
        password_confirmation: "",
        role: "editor",
      });
    } catch (err) {
      showToast(
        "error",
        err instanceof ApiError
          ? err.message
          : "Không thể tạo tài khoản quản trị."
      );
    } finally {
      setCreatingAdmin(false);
    }
  }

  if (checkingAuth) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-14 text-center text-slate-500">
        Đang xác thực quyền Quản trị viên...
      </div>
    );
  }

  if (!admin) {
    return (
      <div className="max-w-md mx-auto px-4 py-14">
        <div className="bg-white rounded-3xl border border-slate-200 p-8 text-center space-y-4">
          <div className="text-4xl">🛡️</div>
          <h1 className="text-xl font-bold text-slate-900">
            Khu vực dành riêng cho Quản trị viên
          </h1>
          <p className="text-sm text-slate-500">
            Tất cả API <code>/api/admin/*</code> được bảo vệ bởi{" "}
            <code>auth:sanctum</code> + <code>user.type:admin</code>.
          </p>
          <Link
            href="/admin/login"
            className="inline-block px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700"
          >
            Đăng nhập Quản trị
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header */}
      <div className="bg-white rounded-3xl border border-slate-200 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold text-slate-900">
              Bảng điều khiển Quản trị
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold uppercase bg-indigo-100 text-indigo-700">
              {admin.role}
            </span>
          </div>
          <p className="text-sm text-slate-500 mt-1">
            Xin chào <strong>{admin.full_name}</strong> ({admin.username}) ·
            Đăng nhập gần nhất: {admin.last_login || "—"}
          </p>
        </div>
        <button
          onClick={handleAdminLogout}
          className="self-start sm:self-auto px-4 py-2 rounded-xl border border-red-200 bg-red-50 text-red-700 text-sm font-semibold hover:bg-red-100 transition cursor-pointer"
        >
          Đăng xuất Admin
        </button>
      </div>

      {/* Toast */}
      {toast && (
        <div
          className={`rounded-xl px-4 py-3 text-sm font-medium border ${
            toast.type === "success"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-red-50 border-red-200 text-red-700"
          }`}
        >
          {toast.text}
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setTab("categories")}
          className={`px-4 py-2.5 rounded-xl text-sm font-semibold transition cursor-pointer ${
            tab === "categories"
              ? "bg-indigo-600 text-white shadow-sm"
              : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50"
          }`}
        >
          Quản lý Danh mục
        </button>
        <button
          onClick={() => setTab("brands")}
          className={`px-4 py-2.5 rounded-xl text-sm font-semibold transition cursor-pointer ${
            tab === "brands"
              ? "bg-indigo-600 text-white shadow-sm"
              : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50"
          }`}
        >
          Quản lý Thương hiệu
        </button>
        <button
          onClick={() => setTab("create-admin")}
          className={`px-4 py-2.5 rounded-xl text-sm font-semibold transition cursor-pointer ${
            tab === "create-admin"
              ? "bg-indigo-600 text-white shadow-sm"
              : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50"
          }`}
        >
          Tạo tài khoản Quản trị
        </button>
      </div>

      {/* TAB 1: CATEGORIES */}
      {tab === "categories" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Form */}
          <form
            onSubmit={handleSaveCategory}
            className="bg-white rounded-3xl border border-slate-200 p-5 space-y-4 h-fit"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-slate-900">
                {editingCat ? `Sửa danh mục #${editingCat.id}` : "Thêm danh mục"}
              </h2>
              {editingCat && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingCat(null);
                    setCatForm({
                      name: "",
                      parent_id: "",
                      description: "",
                      sort_order: "0",
                      status: "1",
                    });
                  }}
                  className="text-xs text-slate-500 hover:text-slate-900 cursor-pointer"
                >
                  Hủy sửa
                </button>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Tên danh mục *
              </label>
              <input
                type="text"
                required
                value={catForm.name}
                onChange={(e) => setCatForm({ ...catForm, name: e.target.value })}
                placeholder="Ví dụ: Đồng hồ thông minh"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Danh mục cha
              </label>
              <select
                value={catForm.parent_id}
                onChange={(e) =>
                  setCatForm({ ...catForm, parent_id: e.target.value })
                }
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
              >
                <option value="">— Danh mục gốc —</option>
                {allCategories
                  .filter((c) => !editingCat || c.id !== editingCat.id)
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Mô tả
              </label>
              <textarea
                rows={2}
                value={catForm.description}
                onChange={(e) =>
                  setCatForm({ ...catForm, description: e.target.value })
                }
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Thứ tự
                </label>
                <input
                  type="number"
                  min={0}
                  value={catForm.sort_order}
                  onChange={(e) =>
                    setCatForm({ ...catForm, sort_order: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Trạng thái
                </label>
                <select
                  value={catForm.status}
                  onChange={(e) =>
                    setCatForm({ ...catForm, status: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                >
                  <option value="1">Hiển thị (1)</option>
                  <option value="0">Ẩn (0)</option>
                </select>
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm cursor-pointer"
            >
              {editingCat ? "Lưu thay đổi" : "Thêm danh mục"}
            </button>
          </form>

          {/* Table */}
          <div className="lg:col-span-2 bg-white rounded-3xl border border-slate-200 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex gap-2">
                <button
                  onClick={() => setCatTrashMode(false)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                    !catTrashMode
                      ? "bg-slate-900 text-white"
                      : "bg-slate-100 text-slate-700"
                  }`}
                >
                  Danh sách hiện tại
                </button>
                <button
                  onClick={() => setCatTrashMode(true)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                    catTrashMode
                      ? "bg-rose-600 text-white"
                      : "bg-slate-100 text-slate-700"
                  }`}
                >
                  Thùng rác (Xóa mềm)
                </button>
              </div>
              <input
                type="text"
                value={catKeyword}
                onChange={(e) => setCatKeyword(e.target.value)}
                placeholder="Tìm tên danh mục..."
                className="px-3 py-1.5 rounded-xl border border-slate-300 text-sm w-56"
              />
            </div>

            {loadingCats ? (
              <div className="py-8 text-center text-sm text-slate-500">
                Đang tải...
              </div>
            ) : categories.length === 0 ? (
              <div className="py-8 text-center text-sm text-slate-500">
                {catTrashMode
                  ? "Thùng rác danh mục đang trống."
                  : "Không có danh mục nào."}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs text-slate-500 uppercase">
                      <th className="py-2 pr-3">ID</th>
                      <th className="py-2 pr-3">Tên / Slug</th>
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
                          <span
                            className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                              c.status === 1
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-slate-100 text-slate-600"
                            }`}
                          >
                            {c.status === 1 ? "Hiện" : "Ẩn"}
                          </span>
                        </td>
                        <td className="py-2.5 text-right space-x-2 whitespace-nowrap">
                          {!catTrashMode ? (
                            <>
                              <button
                                onClick={() => {
                                  setEditingCat(c);
                                  setCatForm({
                                    name: c.name,
                                    parent_id: c.parent_id
                                      ? String(c.parent_id)
                                      : "",
                                    description: c.description || "",
                                    sort_order: String(c.sort_order ?? 0),
                                    status: String(c.status ?? 1),
                                  });
                                }}
                                className="text-xs font-semibold text-blue-600 hover:underline cursor-pointer"
                              >
                                Sửa
                              </button>
                              <button
                                onClick={() => handleDeleteCategory(c.id, false)}
                                className="text-xs font-semibold text-rose-600 hover:underline cursor-pointer"
                              >
                                Xóa mềm
                              </button>
                            </>
                          ) : (
                            <>
                              <button
                                onClick={() => handleRestoreCategory(c.id)}
                                className="text-xs font-semibold text-emerald-600 hover:underline cursor-pointer"
                              >
                                Khôi phục
                              </button>
                              <button
                                onClick={() => handleDeleteCategory(c.id, true)}
                                className="text-xs font-semibold text-rose-600 hover:underline cursor-pointer"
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
      )}

      {/* TAB 2: BRANDS */}
      {tab === "brands" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <form
            onSubmit={handleSaveBrand}
            className="bg-white rounded-3xl border border-slate-200 p-5 space-y-4 h-fit"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-slate-900">
                {editingBrand
                  ? `Sửa thương hiệu #${editingBrand.id}`
                  : "Thêm thương hiệu"}
              </h2>
              {editingBrand && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingBrand(null);
                    setBrandForm({
                      name: "",
                      description: "",
                      sort_order: "0",
                      status: "1",
                    });
                  }}
                  className="text-xs text-slate-500 hover:text-slate-900 cursor-pointer"
                >
                  Hủy sửa
                </button>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Tên thương hiệu *
              </label>
              <input
                type="text"
                required
                value={brandForm.name}
                onChange={(e) =>
                  setBrandForm({ ...brandForm, name: e.target.value })
                }
                placeholder="Ví dụ: Oppo"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Mô tả
              </label>
              <textarea
                rows={2}
                value={brandForm.description}
                onChange={(e) =>
                  setBrandForm({ ...brandForm, description: e.target.value })
                }
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Thứ tự
                </label>
                <input
                  type="number"
                  min={0}
                  value={brandForm.sort_order}
                  onChange={(e) =>
                    setBrandForm({ ...brandForm, sort_order: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Trạng thái
                </label>
                <select
                  value={brandForm.status}
                  onChange={(e) =>
                    setBrandForm({ ...brandForm, status: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                >
                  <option value="1">Hiển thị (1)</option>
                  <option value="0">Ẩn (0)</option>
                </select>
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm cursor-pointer"
            >
              {editingBrand ? "Lưu thay đổi" : "Thêm thương hiệu"}
            </button>
          </form>

          <div className="lg:col-span-2 bg-white rounded-3xl border border-slate-200 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex gap-2">
                <button
                  onClick={() => setBrandTrashMode(false)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                    !brandTrashMode
                      ? "bg-slate-900 text-white"
                      : "bg-slate-100 text-slate-700"
                  }`}
                >
                  Danh sách hiện tại
                </button>
                <button
                  onClick={() => setBrandTrashMode(true)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                    brandTrashMode
                      ? "bg-rose-600 text-white"
                      : "bg-slate-100 text-slate-700"
                  }`}
                >
                  Thùng rác (Xóa mềm)
                </button>
              </div>
              <input
                type="text"
                value={brandKeyword}
                onChange={(e) => setBrandKeyword(e.target.value)}
                placeholder="Tìm tên thương hiệu..."
                className="px-3 py-1.5 rounded-xl border border-slate-300 text-sm w-56"
              />
            </div>

            {loadingBrands ? (
              <div className="py-8 text-center text-sm text-slate-500">
                Đang tải...
              </div>
            ) : brands.length === 0 ? (
              <div className="py-8 text-center text-sm text-slate-500">
                {brandTrashMode
                  ? "Thùng rác thương hiệu đang trống."
                  : "Không có thương hiệu nào."}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs text-slate-500 uppercase">
                      <th className="py-2 pr-3">ID</th>
                      <th className="py-2 pr-3">Tên / Slug</th>
                      <th className="py-2 pr-3">Trạng thái</th>
                      <th className="py-2 text-right">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {brands.map((b) => (
                      <tr key={b.id} className="hover:bg-slate-50">
                        <td className="py-2.5 pr-3 font-mono text-xs text-slate-500">
                          #{b.id}
                        </td>
                        <td className="py-2.5 pr-3">
                          <div className="font-semibold text-slate-900">
                            {b.name}
                          </div>
                          <div className="text-xs text-slate-400">{b.slug}</div>
                        </td>
                        <td className="py-2.5 pr-3">
                          <span
                            className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                              b.status === 1
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-slate-100 text-slate-600"
                            }`}
                          >
                            {b.status === 1 ? "Hiện" : "Ẩn"}
                          </span>
                        </td>
                        <td className="py-2.5 text-right space-x-2 whitespace-nowrap">
                          {!brandTrashMode ? (
                            <>
                              <button
                                onClick={() => {
                                  setEditingBrand(b);
                                  setBrandForm({
                                    name: b.name,
                                    description: b.description || "",
                                    sort_order: String(b.sort_order ?? 0),
                                    status: String(b.status ?? 1),
                                  });
                                }}
                                className="text-xs font-semibold text-blue-600 hover:underline cursor-pointer"
                              >
                                Sửa
                              </button>
                              <button
                                onClick={() => handleDeleteBrand(b.id, false)}
                                className="text-xs font-semibold text-rose-600 hover:underline cursor-pointer"
                              >
                                Xóa mềm
                              </button>
                            </>
                          ) : (
                            <>
                              <button
                                onClick={() => handleRestoreBrand(b.id)}
                                className="text-xs font-semibold text-emerald-600 hover:underline cursor-pointer"
                              >
                                Khôi phục
                              </button>
                              <button
                                onClick={() => handleDeleteBrand(b.id, true)}
                                className="text-xs font-semibold text-rose-600 hover:underline cursor-pointer"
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
      )}

      {/* TAB 3: CREATE ADMIN */}
      {tab === "create-admin" && (
        <div className="max-w-xl bg-white rounded-3xl border border-slate-200 p-6 space-y-5">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Tạo tài khoản quản trị mới
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              API: <code>POST /api/admin/register</code> — Chỉ quản trị viên có{" "}
              <code>role = admin</code> mới được phép thực hiện.
            </p>
          </div>

          <form onSubmit={handleCreateAdmin} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Tên đăng nhập (username) *
                </label>
                <input
                  type="text"
                  required
                  value={newAdminForm.username}
                  onChange={(e) =>
                    setNewAdminForm({ ...newAdminForm, username: e.target.value })
                  }
                  placeholder="editor2"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Vai trò (role)
                </label>
                <select
                  value={newAdminForm.role}
                  onChange={(e) =>
                    setNewAdminForm({ ...newAdminForm, role: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                >
                  <option value="editor">editor (Biên tập)</option>
                  <option value="sale">sale (Bán hàng)</option>
                  <option value="admin">admin (Toàn quyền)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Họ và tên *
                </label>
                <input
                  type="text"
                  required
                  value={newAdminForm.full_name}
                  onChange={(e) =>
                    setNewAdminForm({
                      ...newAdminForm,
                      full_name: e.target.value,
                    })
                  }
                  placeholder="Biên tập viên"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Email (không bắt buộc)
                </label>
                <input
                  type="email"
                  value={newAdminForm.email}
                  onChange={(e) =>
                    setNewAdminForm({ ...newAdminForm, email: e.target.value })
                  }
                  placeholder="editor2@thltw.local"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Mật khẩu (tối thiểu 6 ký tự) *
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={newAdminForm.password}
                  onChange={(e) =>
                    setNewAdminForm({ ...newAdminForm, password: e.target.value })
                  }
                  placeholder="123456"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Xác nhận mật khẩu *
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={newAdminForm.password_confirmation}
                  onChange={(e) =>
                    setNewAdminForm({
                      ...newAdminForm,
                      password_confirmation: e.target.value,
                    })
                  }
                  placeholder="123456"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={creatingAdmin}
              className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm disabled:opacity-50 cursor-pointer"
            >
              {creatingAdmin ? "Đang tạo..." : "Tạo tài khoản quản trị"}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
