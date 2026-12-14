"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useState } from "react";
import {
  ApiError,
  apiFetch,
  Brand,
  Category,
  formatVnd,
  PaginationMeta,
  Product,
} from "@/lib/api";
import { notifyStoreSync } from "@/lib/sync";
import PageHeader from "@/components/admin/PageHeader";
import ProductArtwork from "@/components/ProductArtwork";

function AdminProductsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [products, setProducts] = useState<Product[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const [q, setQ] = useState(searchParams.get("q") || "");
  const [categoryId, setCategoryId] = useState(
    searchParams.get("category_id") || ""
  );
  const [brandId, setBrandId] = useState(searchParams.get("brand_id") || "");
  const [status, setStatus] = useState(searchParams.get("status") || "");
  const [perPage, setPerPage] = useState(
    Number(searchParams.get("per_page") || "10") || 10
  );
  const [page, setPage] = useState(Number(searchParams.get("page") || "1") || 1);

  const showToast = useCallback((type: "success" | "error", text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 4000);
  }, []);

  const syncUrl = useCallback(
    (overrides?: {
      q?: string;
      category_id?: string;
      brand_id?: string;
      status?: string;
      per_page?: number;
      page?: number;
    }) => {
      const params = new URLSearchParams();
      const nextQ = overrides?.q ?? q;
      const nextCat = overrides?.category_id ?? categoryId;
      const nextBr = overrides?.brand_id ?? brandId;
      const nextSt = overrides?.status ?? status;
      const nextPP = overrides?.per_page ?? perPage;
      const nextPage = overrides?.page ?? page;

      if (nextQ.trim()) params.set("q", nextQ.trim());
      if (nextCat) params.set("category_id", nextCat);
      if (nextBr) params.set("brand_id", nextBr);
      if (nextSt !== "") params.set("status", nextSt);
      if (nextPP !== 10) params.set("per_page", String(nextPP));
      if (nextPage > 1) params.set("page", String(nextPage));

      const qs = params.toString();
      router.replace(qs ? `/admin/products?${qs}` : "/admin/products", {
        scroll: false,
      });
    },
    [router, q, categoryId, brandId, status, perPage, page]
  );

  useEffect(() => {
    Promise.all([
      apiFetch<{ data: Category[] }>("/admin/categories?all=1", {
        auth: "admin",
      }),
      apiFetch<{ data: Brand[] }>("/admin/brands?all=1", { auth: "admin" }),
    ])
      .then(([c, b]) => {
        setCategories(c.data || []);
        setBrands(b.data || []);
      })
      .catch(() => {});
  }, []);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        per_page: String(perPage),
      });
      if (q.trim()) params.set("keyword", q.trim());
      if (categoryId) params.set("category_id", categoryId);
      if (brandId) params.set("brand_id", brandId);
      if (status !== "") params.set("status", status);

      const res = await apiFetch<{ data: Product[]; meta: PaginationMeta }>(
        `/admin/products?${params.toString()}`,
        { auth: "admin" }
      );
      setProducts(res.data || []);
      setMeta(res.meta || null);
    } catch (err) {
      showToast(
        "error",
        err instanceof ApiError ? err.message : "Không thể tải sản phẩm."
      );
    } finally {
      setLoading(false);
    }
  }, [page, perPage, q, categoryId, brandId, status, showToast]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  async function handleToggle(p: Product, field: "status" | "featured") {
    try {
      const res = await apiFetch<{ message?: string }>(
        `/admin/products/${p.id}/toggle`,
        { method: "PATCH", auth: "admin", body: { field } }
      );
      showToast("success", res.message || "Đã cập nhật trạng thái.");
      await loadProducts();
      notifyStoreSync("products", "admin");
    } catch (err) {
      showToast(
        "error",
        err instanceof ApiError ? err.message : "Không thể cập nhật."
      );
    }
  }

  async function handleDelete(p: Product) {
    if (!window.confirm(`Xác nhận xóa sản phẩm "${p.name}"?`)) return;
    try {
      const res = await apiFetch<{ message: string }>(
        `/admin/products/${p.id}`,
        { method: "DELETE", auth: "admin" }
      );
      showToast("success", res.message);
      await loadProducts();
      notifyStoreSync("products", "admin");
    } catch (err) {
      showToast(
        "error",
        err instanceof ApiError ? err.message : "Không thể xóa sản phẩm."
      );
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Quản lý sản phẩm"
        subtitle="Đồng bộ trực tiếp với Cửa hàng — bấm Sửa để mở trang chỉnh sửa chi tiết"
        actionHref="/admin/products/create"
        actionLabel="+ Thêm sản phẩm"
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

      {/* Filter & Per-Page Toolbar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3 shadow-xs">
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
              syncUrl({ q: e.target.value, page: 1 });
            }}
            placeholder="Tìm tên sản phẩm, slug..."
            className="input w-56"
          />
          <select
            value={categoryId}
            onChange={(e) => {
              setCategoryId(e.target.value);
              setPage(1);
              syncUrl({ category_id: e.target.value, page: 1 });
            }}
            className="input w-auto"
          >
            <option value="">Tất cả danh mục</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <select
            value={brandId}
            onChange={(e) => {
              setBrandId(e.target.value);
              setPage(1);
              syncUrl({ brand_id: e.target.value, page: 1 });
            }}
            className="input w-auto"
          >
            <option value="">Tất cả thương hiệu</option>
            {brands.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
              syncUrl({ status: e.target.value, page: 1 });
            }}
            className="input w-auto"
          >
            <option value="">Mọi trạng thái</option>
            <option value="1">Hiển thị</option>
            <option value="0">Ẩn</option>
          </select>
        </div>

        {/* Chọn số dòng mỗi trang */}
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-600">
          <span>Số dòng mỗi trang:</span>
          <select
            name="per_page"
            value={perPage}
            onChange={(e) => {
              const nextPP = Number(e.target.value);
              setPerPage(nextPP);
              setPage(1);
              syncUrl({ per_page: nextPP, page: 1 });
            }}
            className="input w-20 py-1.5"
          >
            <option value={5}>5</option>
            <option value={10}>10</option>
            <option value={20}>20</option>
          </select>
        </div>
      </div>

      {/* Products Table */}
      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
        {loading ? (
          <div className="py-12 text-center text-sm text-slate-500">
            Đang tải danh sách sản phẩm...
          </div>
        ) : products.length === 0 ? (
          <div className="py-12 text-center text-sm text-slate-500">
            Không có sản phẩm nào phù hợp.
          </div>
        ) : (
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">ID</th>
                <th className="px-4 py-3">Sản phẩm</th>
                <th className="px-4 py-3">Danh mục</th>
                <th className="px-4 py-3">Thương hiệu</th>
                <th className="px-4 py-3">Giá</th>
                <th className="px-4 py-3 text-center">Tồn</th>
                <th className="px-4 py-3 text-center">Trạng thái / ★</th>
                <th className="px-4 py-3 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {products.map((p) => (
                <tr key={p.id} className="hover:bg-slate-50/80">
                  <td className="px-4 py-3 font-mono text-xs text-slate-500">
                    #{p.id}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3 min-w-[200px]">
                      <ProductArtwork
                        name={p.name}
                        thumb={p.thumb}
                        categorySlug={p.category?.slug}
                        brandName={p.brand?.name}
                        size="xs"
                      />
                      <div className="min-w-0">
                        <div className="font-semibold text-slate-900 line-clamp-1">
                          {p.name}
                        </div>
                        <div className="text-[11px] text-slate-400 truncate">
                          {p.slug}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-xs font-medium text-blue-700">
                    {p.category?.name || "—"}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600">
                    {p.brand?.name || "—"}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <div className="font-bold text-accent text-xs">
                      {formatVnd(p.sale_price ?? p.price)}
                    </div>
                    {p.sale_price && p.sale_price < p.price && (
                      <div className="text-[11px] text-slate-400 line-through">
                        {formatVnd(p.price)}
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-3 text-center">
                    <span
                      className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                        p.qty === 0
                          ? "bg-rose-100 text-rose-700"
                          : p.qty <= 5
                          ? "bg-amber-100 text-amber-800"
                          : "bg-slate-100 text-slate-700"
                      }`}
                    >
                      {p.qty}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-center whitespace-nowrap space-x-1">
                    <button
                      type="button"
                      onClick={() => handleToggle(p, "status")}
                      className={`text-xs px-2.5 py-0.5 rounded-full font-semibold cursor-pointer ${
                        p.status === 1
                          ? "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                          : "bg-slate-200 text-slate-600 hover:bg-slate-300"
                      }`}
                    >
                      {p.status === 1 ? "Hiển thị" : "Ẩn"}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggle(p, "featured")}
                      className={`text-xs px-2 py-0.5 rounded-full font-semibold cursor-pointer ${
                        p.featured
                          ? "bg-amber-100 text-amber-800"
                          : "bg-slate-100 text-slate-400"
                      }`}
                    >
                      ★
                    </button>
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap space-x-3">
                    {p.status === 1 && (
                      <a
                        href={`/products/${p.slug}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs font-semibold text-slate-500 hover:text-brand"
                      >
                        Xem ↗
                      </a>
                    )}
                    <Link
                      href={`/admin/products/${p.id}/edit`}
                      className="text-xs font-bold text-brand hover:underline"
                    >
                      Sửa
                    </Link>
                    <button
                      type="button"
                      onClick={() => handleDelete(p)}
                      className="text-xs font-bold text-accent hover:underline cursor-pointer"
                    >
                      Xóa
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Pagination */}
      {meta && (
        <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-slate-500">
          <span>
            Tổng: <b className="text-slate-900">{meta.total}</b> sản phẩm (Trang{" "}
            {meta.current_page} / {meta.last_page})
          </span>
          {meta.last_page > 1 && (
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => {
                  const next = Math.max(1, page - 1);
                  setPage(next);
                  syncUrl({ page: next });
                }}
                className="btn-outline py-1.5 px-3 text-xs"
              >
                «
              </button>
              {Array.from({ length: meta.last_page }, (_, idx) => idx + 1).map(
                (p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => {
                      setPage(p);
                      syncUrl({ page: p });
                    }}
                    className={`w-8 h-8 rounded-lg text-xs font-bold cursor-pointer ${
                      p === meta.current_page
                        ? "bg-brand text-white"
                        : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    {p}
                  </button>
                )
              )}
              <button
                type="button"
                disabled={page >= meta.last_page}
                onClick={() => {
                  const next = Math.min(meta.last_page, page + 1);
                  setPage(next);
                  syncUrl({ page: next });
                }}
                className="btn-outline py-1.5 px-3 text-xs"
              >
                »
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function AdminProductsPage() {
  return (
    <Suspense
      fallback={
        <div className="py-10 text-center text-sm text-slate-500">
          Đang tải...
        </div>
      }
    >
      <AdminProductsContent />
    </Suspense>
  );
}
