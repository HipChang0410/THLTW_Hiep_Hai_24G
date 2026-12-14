"use client";

import { ChangeEvent, FormEvent, useCallback, useEffect, useState } from "react";
import {
  ApiError,
  apiFetch,
  apiUploadImage,
  Brand,
  Category,
  formatVnd,
  PaginationMeta,
  Product,
} from "@/lib/api";
import { notifyStoreSync } from "@/lib/sync";
import ProductArtwork from "@/components/ProductArtwork";

interface Props {
  categories: Category[];
  brands: Brand[];
  syncTick: number;
  initialEditProductId?: number | null;
  onClearInitialEdit?: () => void;
  onToast: (type: "success" | "error", text: string) => void;
  onDataChanged: () => void;
}

const emptyForm = {
  name: "",
  category_id: "",
  brand_id: "",
  price: "",
  sale_price: "",
  qty: "10",
  thumb: "",
  description: "",
  content: "",
  status: "1",
  featured: false,
};

export default function AdminProductsTab({
  categories,
  brands,
  syncTick,
  initialEditProductId,
  onClearInitialEdit,
  onToast,
  onDataChanged,
}: Props) {
  const [products, setProducts] = useState<Product[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [keyword, setKeyword] = useState("");
  const [filterCat, setFilterCat] = useState("");
  const [filterBrand, setFilterBrand] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [editing, setEditing] = useState<Product | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        per_page: "20",
      });
      if (keyword.trim()) params.set("keyword", keyword.trim());
      if (filterCat) params.set("category_id", filterCat);
      if (filterBrand) params.set("brand_id", filterBrand);
      if (filterStatus !== "") params.set("status", filterStatus);

      const res = await apiFetch<{ data: Product[]; meta?: PaginationMeta }>(
        `/admin/products?${params.toString()}`,
        { auth: "admin" }
      );
      setProducts(res.data || []);
      setMeta(res.meta || null);
    } catch (err) {
      onToast(
        "error",
        err instanceof ApiError ? err.message : "Lỗi tải danh sách sản phẩm."
      );
    } finally {
      setLoading(false);
    }
  }, [page, keyword, filterCat, filterBrand, filterStatus, onToast]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts, syncTick]);

  const startEdit = useCallback((p: Product) => {
    setEditing(p);
    setFieldErrors({});
    setForm({
      name: p.name,
      category_id: p.category_id
        ? String(p.category_id)
        : p.category?.id
        ? String(p.category.id)
        : "",
      brand_id: p.brand_id
        ? String(p.brand_id)
        : p.brand?.id
        ? String(p.brand.id)
        : "",
      price: String(p.price ?? 0),
      sale_price:
        p.sale_price !== null && p.sale_price !== undefined
          ? String(p.sale_price)
          : "",
      qty: String(p.qty ?? 0),
      thumb: p.thumb || "",
      description: p.description || "",
      content: p.content || "",
      status: String(p.status ?? 1),
      featured: Boolean(p.featured),
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  // Load requested product directly when coming from Dashboard low-stock alert
  useEffect(() => {
    if (!initialEditProductId) return;
    let active = true;
    async function loadOne() {
      try {
        const res = await apiFetch<{ data: Product }>(
          `/admin/products/${initialEditProductId}`,
          { auth: "admin" }
        );
        if (active && res.data) {
          startEdit(res.data);
          onClearInitialEdit?.();
        }
      } catch {
        // ignore
      }
    }
    loadOne();
    return () => {
      active = false;
    };
  }, [initialEditProductId, startEdit, onClearInitialEdit]);

  function resetForm() {
    setEditing(null);
    setFieldErrors({});
    setForm(emptyForm);
  }

  async function handleFileUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const uploaded = await apiUploadImage(file);
      setForm((prev) => ({ ...prev, thumb: uploaded.url }));
      onToast("success", "Đã tải ảnh sản phẩm lên thành công.");
    } catch (err) {
      onToast(
        "error",
        err instanceof ApiError ? err.message : "Không thể tải ảnh lên."
      );
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    setFieldErrors({});

    const priceNum = Number(form.price);
    const saleNum = form.sale_price.trim() ? Number(form.sale_price) : null;
    if (saleNum !== null && saleNum > priceNum) {
      setFieldErrors({
        sale_price: ["Giá khuyến mãi phải nhỏ hơn hoặc bằng giá gốc."],
      });
      onToast("error", "Giá khuyến mãi phải nhỏ hơn hoặc bằng giá gốc.");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        category_id: Number(form.category_id),
        brand_id: form.brand_id ? Number(form.brand_id) : null,
        price: priceNum,
        sale_price: saleNum,
        qty: Number(form.qty),
        thumb: form.thumb.trim() || null,
        description: form.description.trim() || null,
        content: form.content.trim() || null,
        status: Number(form.status),
        featured: form.featured ? 1 : 0,
      };

      if (editing) {
        const res = await apiFetch<{ message?: string }>(
          `/admin/products/${editing.id}`,
          { method: "PUT", auth: "admin", body: payload }
        );
        onToast("success", res.message || "Đã cập nhật sản phẩm.");
      } else {
        const res = await apiFetch<{ message?: string }>("/admin/products", {
          method: "POST",
          auth: "admin",
          body: payload,
        });
        onToast("success", res.message || "Đã thêm sản phẩm mới.");
      }

      resetForm();
      await fetchProducts();
      notifyStoreSync("products", "admin");
      onDataChanged();
    } catch (err) {
      if (err instanceof ApiError) {
        setFieldErrors(err.errors || {});
        onToast("error", err.message);
      } else {
        onToast("error", "Không thể lưu sản phẩm.");
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleToggle(p: Product, field: "status" | "featured") {
    try {
      const res = await apiFetch<{ message?: string }>(
        `/admin/products/${p.id}/toggle`,
        { method: "PATCH", auth: "admin", body: { field } }
      );
      onToast("success", res.message || "Đã cập nhật trạng thái.");
      await fetchProducts();
      notifyStoreSync("products", "admin");
      onDataChanged();
    } catch (err) {
      onToast(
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
      onToast("success", res.message);
      if (editing?.id === p.id) resetForm();
      await fetchProducts();
      notifyStoreSync("products", "admin");
      onDataChanged();
    } catch (err) {
      onToast(
        "error",
        err instanceof ApiError ? err.message : "Không thể xóa sản phẩm."
      );
    }
  }

  const selectedCatObj = categories.find(
    (c) => String(c.id) === form.category_id
  );
  const selectedBrandObj = brands.find((b) => String(b.id) === form.brand_id);

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      {/* Create / Edit Form */}
      <form
        onSubmit={handleSave}
        className="xl:col-span-4 bg-white rounded-2xl border border-slate-200 p-5 space-y-3.5 shadow-xs"
      >
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <h2 className="font-extrabold text-slate-900">
              {editing ? `Sửa sản phẩm #${editing.id}` : "Thêm sản phẩm mới"}
            </h2>
            <p className="text-xs text-slate-500">
              Tự động đồng bộ ngay lên Trang chủ & Cửa hàng
            </p>
          </div>
          {editing && (
            <button
              type="button"
              onClick={resetForm}
              className="text-xs font-semibold text-slate-600 hover:text-slate-900 px-2.5 py-1 rounded-lg bg-slate-100 cursor-pointer"
            >
              Hủy sửa
            </button>
          )}
        </div>

        {/* Live Image Preview */}
        <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200/80">
          <ProductArtwork
            name={form.name || "Sản phẩm mới"}
            thumb={form.thumb}
            categorySlug={selectedCatObj?.slug}
            brandName={selectedBrandObj?.name}
            size="sm"
          />
          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="text-xs font-bold text-slate-700">
              Ảnh đại diện sản phẩm
            </div>
            <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer transition">
              <span>{uploading ? "Đang tải lên..." : "📷 Tải ảnh từ máy"}</span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                disabled={uploading}
                onChange={handleFileUpload}
                className="hidden"
              />
            </label>
            <div className="text-[11px] text-slate-400">
              JPG, PNG, WEBP ≤ 4MB hoặc dán URL bên dưới
            </div>
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">
            URL hình ảnh (tùy chọn)
          </label>
          <input
            type="text"
            value={form.thumb}
            onChange={(e) => setForm({ ...form, thumb: e.target.value })}
            placeholder="https://... hoặc tải từ máy ở trên"
            className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">
            Tên sản phẩm *
          </label>
          <input
            type="text"
            required
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="Ví dụ: iPhone 16 Pro Max 256GB"
            className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
          {fieldErrors.name && (
            <p className="text-xs text-rose-600 mt-1">{fieldErrors.name[0]}</p>
          )}
          {fieldErrors.slug && (
            <p className="text-xs text-rose-600 mt-1">{fieldErrors.slug[0]}</p>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Danh mục *
            </label>
            <select
              required
              value={form.category_id}
              onChange={(e) =>
                setForm({ ...form, category_id: e.target.value })
              }
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
            >
              <option value="">-- Chọn danh mục --</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.parent_id ? `↳ ${c.name}` : c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Thương hiệu
            </label>
            <select
              value={form.brand_id}
              onChange={(e) => setForm({ ...form, brand_id: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
            >
              <option value="">-- Không chọn --</option>
              {brands.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Giá gốc (₫) *
            </label>
            <input
              type="number"
              required
              min={0}
              step="1000"
              value={form.price}
              onChange={(e) => setForm({ ...form, price: e.target.value })}
              placeholder="25000000"
              className="w-full px-2.5 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Giá KM (₫)
            </label>
            <input
              type="number"
              min={0}
              step="1000"
              value={form.sale_price}
              onChange={(e) => setForm({ ...form, sale_price: e.target.value })}
              placeholder="22990000"
              className="w-full px-2.5 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Tồn kho *
            </label>
            <input
              type="number"
              required
              min={0}
              value={form.qty}
              onChange={(e) => setForm({ ...form, qty: e.target.value })}
              className="w-full px-2.5 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
        </div>
        {fieldErrors.sale_price && (
          <p className="text-xs text-rose-600">{fieldErrors.sale_price[0]}</p>
        )}

        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">
            Mô tả ngắn
          </label>
          <textarea
            rows={2}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Tóm tắt tính năng nổi bật..."
            className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">
            Nội dung chi tiết
          </label>
          <textarea
            rows={3}
            value={form.content}
            onChange={(e) => setForm({ ...form, content: e.target.value })}
            placeholder="Thông số kỹ thuật, chính sách bảo hành..."
            className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
          />
        </div>

        <div className="grid grid-cols-2 gap-3 items-center pt-1">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Trạng thái hiển thị
            </label>
            <select
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
            >
              <option value="1">Hiển thị trên Shop</option>
              <option value="0">Ẩn khỏi Shop</option>
            </select>
          </div>
          <label className="flex items-center gap-2 pt-5 cursor-pointer select-none text-sm font-semibold text-slate-700">
            <input
              type="checkbox"
              checked={form.featured}
              onChange={(e) => setForm({ ...form, featured: e.target.checked })}
              className="w-4 h-4 rounded accent-indigo-600"
            />
            Nổi bật ★
          </label>
        </div>

        <button
          type="submit"
          disabled={saving || uploading}
          className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm shadow-xs disabled:opacity-50 transition cursor-pointer"
        >
          {saving
            ? "Đang lưu & đồng bộ..."
            : editing
            ? "Lưu thay đổi & Đồng bộ"
            : "Thêm sản phẩm & Đồng bộ"}
        </button>
      </form>

      {/* Product Table */}
      <div className="xl:col-span-8 bg-white rounded-2xl border border-slate-200 p-5 space-y-4 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div>
            <h3 className="font-extrabold text-slate-900">
              Danh sách sản phẩm ({meta?.total ?? products.length})
            </h3>
            <p className="text-xs text-slate-500">
              Bấm Hiện/Ẩn hoặc ★ để đồng bộ trực tiếp lên Trang chủ Cửa hàng
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={keyword}
              onChange={(e) => {
                setKeyword(e.target.value);
                setPage(1);
              }}
              placeholder="Tìm tên sản phẩm..."
              className="px-3 py-1.5 rounded-xl border border-slate-300 text-sm w-44"
            />
            <select
              value={filterCat}
              onChange={(e) => {
                setFilterCat(e.target.value);
                setPage(1);
              }}
              className="px-2.5 py-1.5 rounded-xl border border-slate-300 text-xs bg-white"
            >
              <option value="">Tất cả danh mục</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <select
              value={filterBrand}
              onChange={(e) => {
                setFilterBrand(e.target.value);
                setPage(1);
              }}
              className="px-2.5 py-1.5 rounded-xl border border-slate-300 text-xs bg-white"
            >
              <option value="">Tất cả thương hiệu</option>
              {brands.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
            <select
              value={filterStatus}
              onChange={(e) => {
                setFilterStatus(e.target.value);
                setPage(1);
              }}
              className="px-2.5 py-1.5 rounded-xl border border-slate-300 text-xs bg-white"
            >
              <option value="">Mọi trạng thái</option>
              <option value="1">Đang hiện</option>
              <option value="0">Đang ẩn</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div className="py-12 text-center text-sm text-slate-500">
            Đang tải danh sách sản phẩm...
          </div>
        ) : products.length === 0 ? (
          <div className="py-12 text-center text-sm text-slate-500">
            Không có sản phẩm nào phù hợp.
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead>
                  <tr className="border-b border-slate-200 text-xs text-slate-500 uppercase">
                    <th className="py-2 pr-3">Sản phẩm</th>
                    <th className="py-2 pr-3">Danh mục / Hãng</th>
                    <th className="py-2 pr-3">Giá bán</th>
                    <th className="py-2 pr-3 text-center">Kho</th>
                    <th className="py-2 pr-3 text-center">Hiển thị / ★</th>
                    <th className="py-2 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {products.map((p) => (
                    <tr
                      key={p.id}
                      className={`hover:bg-slate-50/80 ${
                        editing?.id === p.id ? "bg-indigo-50/50" : ""
                      }`}
                    >
                      <td className="py-2.5 pr-3">
                        <div className="flex items-center gap-3 min-w-[200px] max-w-[260px]">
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
                              #{p.id} · {p.slug}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-2.5 pr-3 text-xs">
                        <div className="font-semibold text-blue-700">
                          {p.category?.name || "—"}
                        </div>
                        <div className="text-slate-500">
                          {p.brand?.name || "—"}
                        </div>
                      </td>
                      <td className="py-2.5 pr-3 whitespace-nowrap">
                        <div className="font-bold text-rose-600 text-xs">
                          {formatVnd(p.sale_price ?? p.price)}
                        </div>
                        {p.sale_price && p.sale_price < p.price && (
                          <div className="text-[11px] text-slate-400 line-through">
                            {formatVnd(p.price)}
                          </div>
                        )}
                      </td>
                      <td className="py-2.5 pr-3 text-center">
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
                      <td className="py-2.5 pr-3 text-center whitespace-nowrap space-x-1">
                        <button
                          type="button"
                          onClick={() => handleToggle(p, "status")}
                          title="Chuyển Hiện / Ẩn trên Cửa hàng"
                          className={`text-[11px] px-2.5 py-0.5 rounded-full font-semibold cursor-pointer transition ${
                            p.status === 1
                              ? "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                              : "bg-slate-200 text-slate-600 hover:bg-slate-300"
                          }`}
                        >
                          {p.status === 1 ? "Hiện" : "Ẩn"}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggle(p, "featured")}
                          title="Bật/tắt Sản phẩm nổi bật"
                          className={`text-[11px] px-2 py-0.5 rounded-full font-semibold cursor-pointer transition ${
                            p.featured
                              ? "bg-amber-100 text-amber-800 hover:bg-amber-200"
                              : "bg-slate-100 text-slate-400 hover:bg-slate-200"
                          }`}
                        >
                          ★
                        </button>
                      </td>
                      <td className="py-2.5 text-right whitespace-nowrap space-x-2">
                        {p.status === 1 && (
                          <a
                            href={`/products/${p.slug}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            title="Mở trang sản phẩm trên Shop"
                            className="text-xs font-semibold text-slate-500 hover:text-blue-600"
                          >
                            ↗
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => startEdit(p)}
                          className="text-xs font-semibold text-indigo-600 hover:underline cursor-pointer"
                        >
                          Sửa
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(p)}
                          className="text-xs font-semibold text-rose-600 hover:underline cursor-pointer"
                        >
                          Xóa
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {meta && meta.last_page > 1 && (
              <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
                <span className="text-slate-500">
                  Trang {meta.current_page} / {meta.last_page} (Tổng{" "}
                  {meta.total} sản phẩm)
                </span>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 font-semibold disabled:opacity-40 cursor-pointer"
                  >
                    ← Trước
                  </button>
                  <button
                    type="button"
                    disabled={page >= meta.last_page}
                    onClick={() =>
                      setPage((p) => Math.min(meta.last_page, p + 1))
                    }
                    className="px-3 py-1.5 rounded-lg border border-slate-200 font-semibold disabled:opacity-40 cursor-pointer"
                  >
                    Sau →
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
