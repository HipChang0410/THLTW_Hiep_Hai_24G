"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useCallback, useEffect, useState } from "react";
import {
  Admin,
  AdminOverview,
  ApiError,
  apiFetch,
  Brand,
  Category,
  formatVnd,
  getStoredToken,
  setStoredToken,
} from "@/lib/api";
import { notifyStoreSync, subscribeStoreSync } from "@/lib/sync";
import AdminProductsTab from "@/components/admin/AdminProductsTab";
import {
  AdminCouponsTab,
  AdminMembersTab,
  AdminOrdersTab,
} from "@/components/admin/AdminOrdersCouponsMembers";

type AdminTab =
  | "overview"
  | "products"
  | "categories"
  | "brands"
  | "orders"
  | "coupons"
  | "members"
  | "create-admin";

export default function AdminDashboardPage() {
  const router = useRouter();
  const [admin, setAdmin] = useState<Admin | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [tab, setTab] = useState<AdminTab>("overview");
  const [syncTick, setSyncTick] = useState(0);
  const [lastSyncedAt, setLastSyncedAt] = useState<string>("");
  const [syncingNow, setSyncingNow] = useState(false);

  const [toast, setToast] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Overview state
  const [overview, setOverview] = useState<AdminOverview | null>(null);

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
  const [allBrands, setAllBrands] = useState<Brand[]>([]);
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

  const showToast = useCallback((type: "success" | "error", text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 5000);
  }, []);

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

  const fetchOverviewAndRefs = useCallback(async () => {
    try {
      const [ovRes, allCatRes, allBrandRes] = await Promise.all([
        apiFetch<{ data: AdminOverview }>("/admin/overview", { auth: "admin" }),
        apiFetch<{ data: Category[] }>("/admin/categories?all=1", {
          auth: "admin",
        }),
        apiFetch<{ data: Brand[] }>("/admin/brands?all=1", { auth: "admin" }),
      ]);
      setOverview(ovRes.data);
      setAllCategories(allCatRes.data || []);
      setAllBrands(allBrandRes.data || []);
      setLastSyncedAt(
        new Date().toLocaleTimeString("vi-VN", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        })
      );
    } catch {
      // ignore if unauthenticated
    }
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
  }, [catTrashMode, catKeyword, showToast]);

  const fetchBrands = useCallback(async () => {
    setLoadingBrands(true);
    try {
      const endpoint = brandTrashMode
        ? `/admin/brands/trashed?per_page=50&keyword=${encodeURIComponent(brandKeyword)}`
        : `/admin/brands?per_page=50&keyword=${encodeURIComponent(brandKeyword)}`;
      const [listRes, allRes] = await Promise.all([
        apiFetch<{ data: Brand[] }>(endpoint, { auth: "admin" }),
        apiFetch<{ data: Brand[] }>("/admin/brands?all=1", { auth: "admin" }),
      ]);
      setBrands(listRes.data || []);
      setAllBrands(allRes.data || []);
    } catch (err) {
      showToast(
        "error",
        err instanceof ApiError ? err.message : "Lỗi tải thương hiệu."
      );
    } finally {
      setLoadingBrands(false);
    }
  }, [brandTrashMode, brandKeyword, showToast]);

  useEffect(() => {
    if (!admin) return;
    fetchOverviewAndRefs();
  }, [admin, syncTick, fetchOverviewAndRefs]);

  useEffect(() => {
    if (!admin) return;
    if (tab === "categories") fetchCategories();
    if (tab === "brands") fetchBrands();
  }, [admin, tab, syncTick, fetchCategories, fetchBrands]);

  // Lắng nghe sự kiện đồng bộ từ Trang chủ (ví dụ khách vừa đặt hàng -> tồn kho & đơn hàng cập nhật ngay)
  useEffect(() => {
    if (!admin) return;
    const unsub = subscribeStoreSync((evt) => {
      if (evt.source === "storefront") {
        setSyncTick((t) => t + 1);
      }
    });
    const onFocus = () => {
      fetchOverviewAndRefs();
    };
    window.addEventListener("focus", onFocus);
    return () => {
      unsub();
      window.removeEventListener("focus", onFocus);
    };
  }, [admin, fetchOverviewAndRefs]);

  async function handleManualSync() {
    setSyncingNow(true);
    await fetchOverviewAndRefs();
    setSyncTick((t) => t + 1);
    notifyStoreSync("all", "admin");
    setTimeout(() => {
      setSyncingNow(false);
      showToast("success", "Đã đồng bộ toàn bộ dữ liệu giữa Admin và Trang chủ!");
    }, 300);
  }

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
      await fetchCategories();
      await fetchOverviewAndRefs();
      notifyStoreSync("categories", "admin");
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
      await fetchCategories();
      await fetchOverviewAndRefs();
      notifyStoreSync("categories", "admin");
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
      await fetchCategories();
      await fetchOverviewAndRefs();
      notifyStoreSync("categories", "admin");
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
      await fetchBrands();
      await fetchOverviewAndRefs();
      notifyStoreSync("brands", "admin");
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
      await fetchBrands();
      await fetchOverviewAndRefs();
      notifyStoreSync("brands", "admin");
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
      await fetchBrands();
      await fetchOverviewAndRefs();
      notifyStoreSync("brands", "admin");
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
      <div className="min-h-screen bg-slate-950 text-slate-300 flex items-center justify-center">
        Đang xác thực quyền Quản trị viên...
      </div>
    );
  }

  if (!admin) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-900 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-3xl border border-slate-200 p-8 text-center space-y-4 shadow-2xl">
          <div className="text-4xl">🛡️</div>
          <h1 className="text-xl font-bold text-slate-900">
            Cổng Quản trị Độc lập (Admin Portal)
          </h1>
          <p className="text-sm text-slate-500">
            Vui lòng đăng nhập bằng tài khoản Quản trị viên để quản lý và đồng bộ
            sản phẩm, danh mục, thương hiệu và đơn hàng.
          </p>
          <div className="flex flex-col gap-2 pt-2">
            <Link
              href="/admin/login"
              className="w-full py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700"
            >
              Đăng nhập Quản trị
            </Link>
            <a
              href="/"
              className="w-full py-2 rounded-xl border border-slate-200 text-slate-600 text-xs font-medium hover:bg-slate-50"
            >
              ← Quay về Trang chủ Cửa hàng
            </a>
          </div>
        </div>
      </div>
    );
  }

  const navItems: {
    id: AdminTab;
    label: string;
    icon: string;
    badge?: number;
  }[] = [
    { id: "overview", label: "Tổng quan", icon: "📊" },
    {
      id: "products",
      label: "Sản phẩm",
      icon: "📦",
      badge: overview?.products.total,
    },
    {
      id: "categories",
      label: "Danh mục",
      icon: "🗂️",
      badge: overview?.categories.total,
    },
    {
      id: "brands",
      label: "Thương hiệu",
      icon: "🏷️",
      badge: overview?.brands.total,
    },
    {
      id: "orders",
      label: "Đơn hàng",
      icon: "🧾",
      badge: overview?.orders.total,
    },
    {
      id: "coupons",
      label: "Mã giảm giá",
      icon: "🎟️",
      badge: overview?.coupons.total,
    },
    {
      id: "members",
      label: "Thành viên",
      icon: "👥",
      badge: overview?.members.total,
    },
    { id: "create-admin", label: "Tài khoản Admin", icon: "🛡️" },
  ];

  const activeNav = navItems.find((n) => n.id === tab);

  return (
    <div className="min-h-screen flex bg-slate-100">
      {/* Dedicated Dark Admin Sidebar */}
      <aside className="w-64 bg-slate-950 text-slate-200 hidden lg:flex flex-col shrink-0 border-r border-slate-800">
        <div className="h-16 px-5 flex items-center gap-3 border-b border-slate-800/80">
          <span className="w-9 h-9 rounded-xl bg-indigo-600 text-white font-bold flex items-center justify-center shadow">
            A
          </span>
          <div className="leading-tight">
            <div className="font-bold text-white tracking-tight text-sm">
              THLTW Admin
            </div>
            <div className="text-[11px] text-indigo-300">
              Cổng quản trị độc lập
            </div>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setTab(item.id)}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition cursor-pointer ${
                  active
                    ? "bg-indigo-600 text-white shadow-sm"
                    : "text-slate-300 hover:bg-slate-800/80 hover:text-white"
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <span>{item.icon}</span>
                  <span>{item.label}</span>
                </span>
                {item.badge !== undefined && (
                  <span
                    className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                      active
                        ? "bg-white/20 text-white"
                        : "bg-slate-800 text-slate-300"
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800 space-y-2.5">
          <a
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white transition"
          >
            <span>Mở Trang chủ Cửa hàng</span>
            <span>↗</span>
          </a>
          <div className="flex items-center justify-between px-1 pt-1">
            <div className="min-w-0">
              <div className="text-xs font-semibold text-white truncate">
                {admin.full_name}
              </div>
              <div className="text-[11px] text-slate-400 truncate">
                @{admin.username} · {admin.role}
              </div>
            </div>
            <button
              onClick={handleAdminLogout}
              className="text-xs font-semibold text-rose-400 hover:text-rose-300 cursor-pointer shrink-0"
            >
              Thoát
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Admin Header */}
        <header className="sticky top-0 z-30 bg-white border-b border-slate-200 px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <h1 className="text-lg font-bold text-slate-900 truncate">
              {activeNav?.icon} {activeNav?.label}
            </h1>
            <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-medium">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              Đồng bộ Trang chủ {lastSyncedAt ? `(${lastSyncedAt})` : ""}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleManualSync}
              disabled={syncingNow}
              className="px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-xs font-semibold transition cursor-pointer disabled:opacity-50"
            >
              {syncingNow ? "Đang đồng bộ..." : "🔄 Đồng bộ ngay"}
            </button>
            <a
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition"
            >
              Xem Cửa hàng ↗
            </a>
            <button
              onClick={handleAdminLogout}
              className="lg:hidden px-3 py-1.5 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 text-xs font-semibold cursor-pointer"
            >
              Đăng xuất
            </button>
          </div>
        </header>

        {/* Mobile Nav Pills */}
        <div className="lg:hidden bg-white border-b border-slate-200 px-4 py-2.5 flex gap-2 overflow-x-auto">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setTab(item.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer ${
                tab === item.id
                  ? "bg-indigo-600 text-white"
                  : "bg-slate-100 text-slate-700"
              }`}
            >
              {item.icon} {item.label}
            </button>
          ))}
        </div>

        {/* Workspace Body */}
        <div className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-[1440px] w-full mx-auto">
          {toast && (
            <div
              className={`rounded-xl px-4 py-3 text-sm font-medium border shadow-xs ${
                toast.type === "success"
                  ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                  : "bg-red-50 border-red-200 text-red-700"
              }`}
            >
              {toast.text}
            </div>
          )}

          {/* TAB: OVERVIEW */}
          {tab === "overview" && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                <button
                  onClick={() => setTab("products")}
                  className="text-left bg-white rounded-2xl border border-slate-200 p-5 hover:border-indigo-300 hover:shadow-sm transition cursor-pointer"
                >
                  <div className="text-xs font-semibold text-slate-500 uppercase">
                    Sản phẩm trên Cửa hàng
                  </div>
                  <div className="text-3xl font-bold text-slate-900 mt-1">
                    {overview?.products.active ?? "—"}
                    <span className="text-sm font-normal text-slate-400">
                      {" "}
                      / {overview?.products.total ?? "—"}
                    </span>
                  </div>
                  <div className="text-xs text-slate-500 mt-2 flex gap-2">
                    <span className="text-amber-600 font-medium">
                      ★ {overview?.products.featured ?? 0} nổi bật
                    </span>
                    <span>·</span>
                    <span className="text-rose-600 font-medium">
                      {overview?.products.low_stock ?? 0} sắp hết
                    </span>
                  </div>
                </button>

                <button
                  onClick={() => setTab("orders")}
                  className="text-left bg-white rounded-2xl border border-slate-200 p-5 hover:border-indigo-300 hover:shadow-sm transition cursor-pointer"
                >
                  <div className="text-xs font-semibold text-slate-500 uppercase">
                    Doanh thu & Đơn hàng
                  </div>
                  <div className="text-2xl font-bold text-rose-600 mt-1">
                    {overview ? formatVnd(overview.orders.revenue) : "—"}
                  </div>
                  <div className="text-xs text-slate-500 mt-2">
                    {overview?.orders.total ?? 0} đơn ·{" "}
                    <span className="text-amber-600 font-semibold">
                      {overview?.orders.pending ?? 0} chờ xử lý
                    </span>
                  </div>
                </button>

                <button
                  onClick={() => setTab("categories")}
                  className="text-left bg-white rounded-2xl border border-slate-200 p-5 hover:border-indigo-300 hover:shadow-sm transition cursor-pointer"
                >
                  <div className="text-xs font-semibold text-slate-500 uppercase">
                    Danh mục & Thương hiệu
                  </div>
                  <div className="text-3xl font-bold text-indigo-700 mt-1">
                    {overview?.categories.active ?? "—"}{" "}
                    <span className="text-base font-normal text-slate-400">
                      DM
                    </span>{" "}
                    · {overview?.brands.active ?? "—"}{" "}
                    <span className="text-base font-normal text-slate-400">
                      TH
                    </span>
                  </div>
                  <div className="text-xs text-slate-500 mt-2">
                    Hiển thị đồng bộ bộ lọc Trang chủ
                  </div>
                </button>

                <button
                  onClick={() => setTab("members")}
                  className="text-left bg-white rounded-2xl border border-slate-200 p-5 hover:border-indigo-300 hover:shadow-sm transition cursor-pointer"
                >
                  <div className="text-xs font-semibold text-slate-500 uppercase">
                    Thành viên & Mã giảm giá
                  </div>
                  <div className="text-3xl font-bold text-emerald-700 mt-1">
                    {overview?.members.total ?? "—"}{" "}
                    <span className="text-base font-normal text-slate-400">
                      KH
                    </span>
                  </div>
                  <div className="text-xs text-slate-500 mt-2">
                    {overview?.coupons.active ?? 0} mã khuyến mãi đang bật
                  </div>
                </button>
              </div>

              {/* Quick Actions & Recent Orders */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3 shadow-xs">
                  <h2 className="font-bold text-slate-900">
                    Thao tác nhanh đồng bộ
                  </h2>
                  <p className="text-xs text-slate-500">
                    Mọi thay đổi tại đây sẽ tự động cập nhật sang tab Trang chủ
                    Cửa hàng mà không cần tải lại thủ công.
                  </p>
                  <div className="grid grid-cols-1 gap-2 pt-1">
                    <button
                      onClick={() => setTab("products")}
                      className="w-full py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold text-left flex items-center justify-between cursor-pointer"
                    >
                      <span>📦 Quản lý & Thêm Sản phẩm</span>
                      <span>→</span>
                    </button>
                    <button
                      onClick={() => setTab("categories")}
                      className="w-full py-2.5 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-sm font-semibold text-left flex items-center justify-between cursor-pointer"
                    >
                      <span>🗂️ Quản lý Danh mục</span>
                      <span>→</span>
                    </button>
                    <button
                      onClick={() => setTab("brands")}
                      className="w-full py-2.5 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-sm font-semibold text-left flex items-center justify-between cursor-pointer"
                    >
                      <span>🏷️ Quản lý Thương hiệu</span>
                      <span>→</span>
                    </button>
                    <button
                      onClick={() => setTab("orders")}
                      className="w-full py-2.5 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-sm font-semibold text-left flex items-center justify-between cursor-pointer"
                    >
                      <span>🧾 Xử lý Đơn hàng</span>
                      <span>→</span>
                    </button>
                  </div>
                </div>

                <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-5 space-y-3 shadow-xs">
                  <div className="flex items-center justify-between">
                    <h2 className="font-bold text-slate-900">
                      Đơn hàng gần đây
                    </h2>
                    <button
                      onClick={() => setTab("orders")}
                      className="text-xs font-semibold text-indigo-600 hover:underline cursor-pointer"
                    >
                      Xem tất cả →
                    </button>
                  </div>
                  {!overview || overview.recent_orders.length === 0 ? (
                    <div className="py-8 text-center text-sm text-slate-500">
                      Chưa có đơn hàng nào.
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-100">
                      {overview.recent_orders.map((o) => (
                        <div
                          key={o.id}
                          className="py-3 flex items-center justify-between gap-3 text-sm"
                        >
                          <div>
                            <div className="font-mono font-bold text-slate-900">
                              {o.order_code}
                            </div>
                            <div className="text-xs text-slate-500">
                              {o.shipping_name} · {o.shipping_phone}
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="font-bold text-rose-600">
                              {formatVnd(Number(o.total_amount))}
                            </div>
                            <div className="text-[11px] uppercase font-semibold text-slate-500">
                              {o.status}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB: PRODUCTS */}
          {tab === "products" && (
            <AdminProductsTab
              categories={allCategories}
              brands={allBrands}
              syncTick={syncTick}
              onToast={showToast}
              onDataChanged={fetchOverviewAndRefs}
            />
          )}

          {/* TAB: CATEGORIES */}
          {tab === "categories" && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <form
                onSubmit={handleSaveCategory}
                className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 h-fit shadow-xs"
              >
                <div className="flex items-center justify-between">
                  <h2 className="font-bold text-slate-900">
                    {editingCat
                      ? `Sửa danh mục #${editingCat.id}`
                      : "Thêm danh mục"}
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
                    onChange={(e) =>
                      setCatForm({ ...catForm, name: e.target.value })
                    }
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
                  {editingCat
                    ? "Lưu thay đổi & Đồng bộ"
                    : "Thêm danh mục & Đồng bộ"}
                </button>
              </form>

              <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-5 space-y-4 shadow-xs">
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
                              <div className="text-xs text-slate-400">
                                {c.slug}
                              </div>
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
                                    className="text-xs font-semibold text-indigo-600 hover:underline cursor-pointer"
                                  >
                                    Sửa
                                  </button>
                                  <button
                                    onClick={() =>
                                      handleDeleteCategory(c.id, false)
                                    }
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
                                    onClick={() =>
                                      handleDeleteCategory(c.id, true)
                                    }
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

          {/* TAB: BRANDS */}
          {tab === "brands" && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <form
                onSubmit={handleSaveBrand}
                className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 h-fit shadow-xs"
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
                      setBrandForm({
                        ...brandForm,
                        description: e.target.value,
                      })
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
                        setBrandForm({
                          ...brandForm,
                          sort_order: e.target.value,
                        })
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
                  {editingBrand
                    ? "Lưu thay đổi & Đồng bộ"
                    : "Thêm thương hiệu & Đồng bộ"}
                </button>
              </form>

              <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-5 space-y-4 shadow-xs">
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
                          <th className="py-2 pr-3">Thứ tự</th>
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
                              <div className="text-xs text-slate-400">
                                {b.slug}
                              </div>
                            </td>
                            <td className="py-2.5 pr-3 text-xs text-slate-600">
                              {b.sort_order}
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
                                    className="text-xs font-semibold text-indigo-600 hover:underline cursor-pointer"
                                  >
                                    Sửa
                                  </button>
                                  <button
                                    onClick={() =>
                                      handleDeleteBrand(b.id, false)
                                    }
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
                                    onClick={() =>
                                      handleDeleteBrand(b.id, true)
                                    }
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

          {/* TAB: ORDERS */}
          {tab === "orders" && (
            <AdminOrdersTab
              syncTick={syncTick}
              onToast={showToast}
              onDataChanged={fetchOverviewAndRefs}
            />
          )}

          {/* TAB: COUPONS */}
          {tab === "coupons" && (
            <AdminCouponsTab
              syncTick={syncTick}
              onToast={showToast}
              onDataChanged={fetchOverviewAndRefs}
            />
          )}

          {/* TAB: MEMBERS */}
          {tab === "members" && (
            <AdminMembersTab syncTick={syncTick} onToast={showToast} />
          )}

          {/* TAB: CREATE ADMIN */}
          {tab === "create-admin" && (
            <form
              onSubmit={handleCreateAdmin}
              className="max-w-xl bg-white rounded-2xl border border-slate-200 p-6 space-y-4 shadow-xs"
            >
              <div>
                <h2 className="font-bold text-slate-900">
                  Tạo tài khoản Quản trị viên mới
                </h2>
                <p className="text-xs text-slate-500">
                  API: <code>POST /api/admin/register</code>
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Username *
                  </label>
                  <input
                    type="text"
                    required
                    value={newAdminForm.username}
                    onChange={(e) =>
                      setNewAdminForm({
                        ...newAdminForm,
                        username: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Họ tên *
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
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Email
                  </label>
                  <input
                    type="email"
                    value={newAdminForm.email}
                    onChange={(e) =>
                      setNewAdminForm({
                        ...newAdminForm,
                        email: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Vai trò (Role)
                  </label>
                  <select
                    value={newAdminForm.role}
                    onChange={(e) =>
                      setNewAdminForm({ ...newAdminForm, role: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                  >
                    <option value="editor">Editor</option>
                    <option value="sale">Sale</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Mật khẩu *
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={newAdminForm.password}
                    onChange={(e) =>
                      setNewAdminForm({
                        ...newAdminForm,
                        password: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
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
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={creatingAdmin}
                className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold disabled:opacity-50 cursor-pointer"
              >
                {creatingAdmin ? "Đang tạo..." : "Tạo tài khoản Quản trị"}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
