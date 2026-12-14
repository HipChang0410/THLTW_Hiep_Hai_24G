"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChangeEvent, FormEvent, useEffect, useState } from "react";
import {
  ApiError,
  apiFetch,
  apiUploadImage,
  Brand,
  Category,
  Product,
} from "@/lib/api";
import { notifyStoreSync } from "@/lib/sync";
import ProductArtwork from "@/components/ProductArtwork";

export default function ProductForm({ product }: { product?: Product }) {
  const router = useRouter();
  const isEdit = Boolean(product);

  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  const [form, setForm] = useState({
    name: product?.name || "",
    slug: product?.slug || "",
    category_id: product?.category_id
      ? String(product.category_id)
      : product?.category?.id
      ? String(product.category.id)
      : "",
    brand_id: product?.brand_id
      ? String(product.brand_id)
      : product?.brand?.id
      ? String(product.brand.id)
      : "",
    price: product ? String(product.price) : "",
    sale_price:
      product?.sale_price !== null && product?.sale_price !== undefined
        ? String(product.sale_price)
        : "",
    qty: product ? String(product.qty) : "10",
    thumb: product?.thumb || "",
    description: product?.description || "",
    content: product?.content || "",
    status: product ? String(product.status ?? 1) : "1",
    featured: Boolean(product?.featured),
  });

  useEffect(() => {
    let active = true;
    async function loadRefs() {
      try {
        const [cRes, bRes] = await Promise.all([
          apiFetch<{ data: Category[] }>("/admin/categories?all=1", {
            auth: "admin",
          }),
          apiFetch<{ data: Brand[] }>("/admin/brands?all=1", { auth: "admin" }),
        ]);
        if (active) {
          setCategories(cRes.data || []);
          setBrands(bRes.data || []);
        }
      } catch {
        // ignore
      }
    }
    loadRefs();
    return () => {
      active = false;
    };
  }, []);

  async function handleFileUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError(null);
    try {
      const uploaded = await apiUploadImage(file);
      setForm((prev) => ({ ...prev, thumb: uploaded.url }));
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Không thể tải ảnh lên."
      );
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setFieldErrors({});

    const priceNum = Number(form.price);
    const saleNum = form.sale_price.trim() ? Number(form.sale_price) : null;
    if (saleNum !== null && saleNum > priceNum) {
      setError("Giá khuyến mãi phải nhỏ hơn hoặc bằng giá gốc.");
      return;
    }

    setSaving(true);
    try {
      const payload: Record<string, unknown> = {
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
      if (form.slug.trim()) {
        payload.slug = form.slug.trim();
      }

      if (isEdit && product) {
        await apiFetch(`/admin/products/${product.id}`, {
          method: "PUT",
          auth: "admin",
          body: payload,
        });
      } else {
        await apiFetch("/admin/products", {
          method: "POST",
          auth: "admin",
          body: payload,
        });
      }

      notifyStoreSync("products", "admin");
      router.push("/admin/products");
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
        setFieldErrors(err.errors || {});
      } else {
        setError("Không thể lưu sản phẩm.");
      }
    } finally {
      setSaving(false);
    }
  }

  const catObj = categories.find((c) => String(c.id) === form.category_id);
  const brandObj = brands.find((b) => String(b.id) === form.brand_id);

  return (
    <form
      onSubmit={handleSubmit}
      className="max-w-4xl space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
    >
      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 font-medium">
          {error}
        </div>
      )}

      {/* Image Preview + Upload */}
      <div className="flex flex-wrap items-center gap-4 p-4 rounded-2xl bg-slate-50 border border-slate-200/80">
        <ProductArtwork
          name={form.name || "Sản phẩm mới"}
          thumb={form.thumb}
          categorySlug={catObj?.slug}
          brandName={brandObj?.name}
          size="sm"
        />
        <div className="flex-1 min-w-[200px] space-y-2">
          <div className="text-xs font-bold text-slate-700">
            Ảnh đại diện sản phẩm
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label className="btn py-1.5 px-3 text-xs">
              <span>{uploading ? "Đang tải lên..." : "📷 Chọn ảnh từ máy"}</span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                disabled={uploading}
                onChange={handleFileUpload}
                className="hidden"
              />
            </label>
            <input
              type="text"
              value={form.thumb}
              onChange={(e) => setForm({ ...form, thumb: e.target.value })}
              placeholder="Hoặc dán URL hình ảnh (https://...)"
              className="input flex-1 min-w-[220px] py-1.5 text-xs"
            />
          </div>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">
            Tên sản phẩm *
          </label>
          <input
            name="name"
            required
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="Ví dụ: iPhone 16 Pro Max 256GB"
            className="input"
          />
          {fieldErrors.name && (
            <p className="text-xs text-rose-600 mt-1">{fieldErrors.name[0]}</p>
          )}
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">
            Slug (để trống tự tạo từ tên)
          </label>
          <input
            name="slug"
            value={form.slug}
            onChange={(e) => setForm({ ...form, slug: e.target.value })}
            placeholder="iphone-16-pro-max-256gb"
            className="input font-mono text-xs"
          />
          {fieldErrors.slug && (
            <p className="text-xs text-rose-600 mt-1">{fieldErrors.slug[0]}</p>
          )}
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">
            Danh mục *
          </label>
          <select
            name="category_id"
            required
            value={form.category_id}
            onChange={(e) => setForm({ ...form, category_id: e.target.value })}
            className="input"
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
            name="brand_id"
            value={form.brand_id}
            onChange={(e) => setForm({ ...form, brand_id: e.target.value })}
            className="input"
          >
            <option value="">-- Chọn thương hiệu --</option>
            {brands.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">
            Giá bán (₫) *
          </label>
          <input
            type="number"
            name="price"
            min={0}
            step={1000}
            required
            value={form.price}
            onChange={(e) => setForm({ ...form, price: e.target.value })}
            className="input"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">
            Giá khuyến mãi (₫)
          </label>
          <input
            type="number"
            name="sale_price"
            min={0}
            step={1000}
            value={form.sale_price}
            onChange={(e) => setForm({ ...form, sale_price: e.target.value })}
            className="input"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">
            Số lượng tồn *
          </label>
          <input
            type="number"
            name="qty"
            min={0}
            required
            value={form.qty}
            onChange={(e) => setForm({ ...form, qty: e.target.value })}
            className="input"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">
            Trạng thái hiển thị
          </label>
          <select
            name="status"
            value={form.status}
            onChange={(e) => setForm({ ...form, status: e.target.value })}
            className="input"
          >
            <option value="1">Hiển thị trên Shop</option>
            <option value="0">Ẩn khỏi Shop</option>
          </select>
        </div>
      </div>

      <div>
        <label className="block text-xs font-bold text-slate-700 mb-1">
          Mô tả ngắn
        </label>
        <textarea
          name="description"
          rows={2}
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
          className="input"
        />
      </div>

      <div>
        <label className="block text-xs font-bold text-slate-700 mb-1">
          Nội dung chi tiết
        </label>
        <textarea
          name="content"
          rows={4}
          value={form.content}
          onChange={(e) => setForm({ ...form, content: e.target.value })}
          className="input"
        />
      </div>

      <label className="flex items-center gap-2 text-sm font-semibold text-slate-700 cursor-pointer">
        <input
          type="checkbox"
          checked={form.featured}
          onChange={(e) => setForm({ ...form, featured: e.target.checked })}
          className="w-4 h-4 accent-brand rounded"
        />
        <span>Đánh dấu là Sản phẩm nổi bật ★</span>
      </label>

      <div className="flex flex-wrap gap-3 pt-2 border-t border-slate-100">
        <button
          type="submit"
          disabled={saving || uploading}
          className="btn px-6 py-2.5"
        >
          {saving
            ? "Đang lưu..."
            : isEdit
            ? "Cập nhật & Đồng bộ Shop"
            : "Thêm mới & Đồng bộ Shop"}
        </button>
        <Link href="/admin/products" className="btn-outline px-5 py-2.5">
          Quay lại danh sách
        </Link>
      </div>
    </form>
  );
}
