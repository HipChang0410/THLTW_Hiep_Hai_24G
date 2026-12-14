"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import {
  ApiError,
  apiFetch,
  formatVnd,
  getDiscountPercent,
  getEffectivePrice,
  getStoredToken,
  notifyCartChanged,
  Product,
} from "@/lib/api";
import ProductArtwork from "@/components/ProductArtwork";
import ProductCard from "@/components/ProductCard";

function ProductDetailContent() {
  const params = useParams<{ slug: string }>();
  const router = useRouter();
  const slug = params?.slug;

  const [product, setProduct] = useState<Product | null>(null);
  const [related, setRelated] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [qty, setQty] = useState(1);
  const [adding, setAdding] = useState(false);
  const [addingRelatedId, setAddingRelatedId] = useState<number | null>(null);
  const [notice, setNotice] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  useEffect(() => {
    if (!slug) return;
    let active = true;
    async function load() {
      setLoading(true);
      setError(null);
      setQty(1);
      try {
        const res = await apiFetch<{ data: Product }>(`/products/${slug}`);
        if (!active) return;
        setProduct(res.data);

        if (res.data.category?.slug) {
          const relRes = await apiFetch<{ data: Product[] }>(
            `/products?category=${encodeURIComponent(
              res.data.category.slug
            )}&per_page=5`
          );
          if (active) {
            setRelated(
              (relRes.data || [])
                .filter((p) => p.id !== res.data.id)
                .slice(0, 4)
            );
          }
        }
      } catch (e) {
        if (active) {
          setError(
            e instanceof ApiError
              ? e.message
              : "Không tìm thấy sản phẩm này hoặc sản phẩm đã ngừng kinh doanh."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [slug]);

  async function addItem(
    target: Product,
    quantity: number,
    goCheckout = false
  ) {
    if (!getStoredToken("member")) {
      router.push(`/login?redirect=/products/${target.slug}`);
      return;
    }
    const isMain = product && target.id === product.id;
    if (isMain) setAdding(true);
    else setAddingRelatedId(target.id);

    try {
      await apiFetch("/cart/items", {
        method: "POST",
        auth: "member",
        body: { product_id: target.id, quantity },
      });
      notifyCartChanged();
      if (goCheckout) {
        router.push("/cart");
        return;
      }
      setNotice({
        type: "success",
        text: `Đã thêm ${quantity} × "${target.name}" vào giỏ hàng!`,
      });
      setTimeout(() => setNotice(null), 4000);
    } catch (err) {
      setNotice({
        type: "error",
        text:
          err instanceof ApiError
            ? err.message
            : "Không thể thêm vào giỏ hàng.",
      });
      setTimeout(() => setNotice(null), 4000);
    } finally {
      if (isMain) setAdding(false);
      else setAddingRelatedId(null);
    }
  }

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 animate-pulse">
          <div className="lg:col-span-5 h-96 bg-slate-200 rounded-3xl" />
          <div className="lg:col-span-7 space-y-4">
            <div className="h-6 bg-slate-200 rounded w-1/3" />
            <div className="h-10 bg-slate-200 rounded w-3/4" />
            <div className="h-12 bg-slate-200 rounded w-1/2" />
            <div className="h-28 bg-slate-200 rounded" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center space-y-4">
        <div className="text-5xl">😕</div>
        <h1 className="text-xl font-bold text-slate-900">
          Không tìm thấy sản phẩm
        </h1>
        <p className="text-sm text-slate-500">{error}</p>
        <Link
          href="/shop"
          className="inline-block px-5 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700"
        >
          ← Quay lại Cửa hàng
        </Link>
      </div>
    );
  }

  const discount = getDiscountPercent(product.price, product.sale_price);
  const effectivePrice = getEffectivePrice(product.price, product.sale_price);
  const outOfStock = product.qty <= 0;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-12">
      {/* Breadcrumb */}
      <nav className="text-xs sm:text-sm text-slate-500 flex flex-wrap items-center gap-1.5">
        <Link href="/" className="hover:text-blue-600">
          Trang chủ
        </Link>
        <span>/</span>
        <Link href="/shop" className="hover:text-blue-600">
          Cửa hàng
        </Link>
        {product.category && (
          <>
            <span>/</span>
            <Link
              href={`/shop?category=${product.category.slug}`}
              className="hover:text-blue-600"
            >
              {product.category.name}
            </Link>
          </>
        )}
        <span>/</span>
        <span className="font-semibold text-slate-800">{product.name}</span>
      </nav>

      {notice && (
        <div
          className={`fixed bottom-5 right-5 z-50 rounded-2xl px-4 py-3 text-sm font-medium shadow-xl border flex items-center gap-3 ${
            notice.type === "success"
              ? "bg-emerald-600 text-white border-emerald-700"
              : "bg-rose-600 text-white border-rose-700"
          }`}
        >
          <span>{notice.text}</span>
          {notice.type === "success" && (
            <Link
              href="/cart"
              className="px-3 py-1 rounded-lg bg-white text-emerald-700 text-xs font-bold"
            >
              Xem giỏ
            </Link>
          )}
        </div>
      )}

      {/* Main Product Section */}
      <section className="bg-white rounded-3xl border border-slate-200 p-5 sm:p-8 shadow-xs">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left: Product Visual */}
          <div className="lg:col-span-5 relative">
            <ProductArtwork
              name={product.name}
              thumb={product.thumb}
              categorySlug={product.category?.slug}
              brandName={product.brand?.name}
              size="lg"
            />
            {discount > 0 && (
              <span className="absolute top-4 left-4 px-3 py-1 rounded-xl bg-rose-600 text-white text-sm font-extrabold shadow-md">
                -{discount}%
              </span>
            )}
            {product.featured && (
              <span className="absolute top-4 right-4 px-3 py-1 rounded-xl bg-amber-400 text-slate-950 text-xs font-extrabold shadow">
                ★ Nổi bật
              </span>
            )}
          </div>

          {/* Right: Info & Actions */}
          <div className="lg:col-span-7 space-y-5">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                {product.category && (
                  <Link
                    href={`/shop?category=${product.category.slug}`}
                    className="px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 hover:bg-blue-100"
                  >
                    {product.category.name}
                  </Link>
                )}
                {product.brand && (
                  <Link
                    href={`/shop?brand=${product.brand.slug}`}
                    className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 hover:bg-slate-200"
                  >
                    Thương hiệu: {product.brand.name}
                  </Link>
                )}
                <span
                  className={`px-2.5 py-1 rounded-full ${
                    outOfStock
                      ? "bg-rose-50 text-rose-700"
                      : "bg-emerald-50 text-emerald-700"
                  }`}
                >
                  {outOfStock
                    ? "Tạm hết hàng"
                    : `Còn hàng (${product.qty} sản phẩm)`}
                </span>
              </div>

              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 leading-tight">
                {product.name}
              </h1>
            </div>

            {/* Price Box */}
            <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-4 sm:p-5 flex flex-wrap items-baseline gap-3">
              <span className="text-3xl font-extrabold text-rose-600">
                {formatVnd(effectivePrice)}
              </span>
              {discount > 0 && (
                <>
                  <span className="text-base text-slate-400 line-through">
                    {formatVnd(product.price)}
                  </span>
                  <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-rose-100 text-rose-700">
                    Tiết kiệm {formatVnd(product.price - effectivePrice)}
                  </span>
                </>
              )}
            </div>

            {product.description && (
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                {product.description}
              </p>
            )}

            {/* Quantity & CTA Buttons */}
            <div className="space-y-3 pt-1">
              <div className="flex items-center gap-3">
                <span className="text-sm font-semibold text-slate-700">
                  Số lượng:
                </span>
                <div className="inline-flex items-center border border-slate-300 rounded-xl overflow-hidden bg-slate-50">
                  <button
                    type="button"
                    disabled={outOfStock || qty <= 1}
                    onClick={() => setQty((q) => Math.max(1, q - 1))}
                    className="w-10 h-10 font-bold text-slate-700 hover:bg-slate-200 disabled:opacity-40 cursor-pointer"
                  >
                    −
                  </button>
                  <span className="w-12 text-center text-sm font-bold">
                    {qty}
                  </span>
                  <button
                    type="button"
                    disabled={outOfStock || qty >= product.qty}
                    onClick={() =>
                      setQty((q) => Math.min(Math.max(1, product.qty), q + 1))
                    }
                    className="w-10 h-10 font-bold text-slate-700 hover:bg-slate-200 disabled:opacity-40 cursor-pointer"
                  >
                    +
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <button
                  type="button"
                  disabled={outOfStock || adding}
                  onClick={() => addItem(product, qty, true)}
                  className="py-3.5 px-6 rounded-2xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-sm shadow-sm disabled:bg-slate-300 transition cursor-pointer"
                >
                  {outOfStock ? "Tạm hết hàng" : "Mua ngay"}
                </button>
                <button
                  type="button"
                  disabled={outOfStock || adding}
                  onClick={() => addItem(product, qty, false)}
                  className="py-3.5 px-6 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm shadow-sm disabled:bg-slate-300 transition cursor-pointer"
                >
                  {adding ? "Đang thêm..." : "+ Thêm vào giỏ hàng"}
                </button>
              </div>
            </div>

            {/* Store Commitments */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-3 border-t border-slate-100 text-xs text-slate-600">
              <div className="flex items-center gap-2 bg-slate-50 rounded-xl p-3">
                <span>🛡️</span>
                <span>Bảo hành chính hãng 12 tháng</span>
              </div>
              <div className="flex items-center gap-2 bg-slate-50 rounded-xl p-3">
                <span>🔄</span>
                <span>Lỗi 1 đổi 1 trong 30 ngày</span>
              </div>
              <div className="flex items-center gap-2 bg-slate-50 rounded-xl p-3">
                <span>🚚</span>
                <span>Giao hàng toàn quốc, kiểm hàng</span>
              </div>
            </div>
          </div>
        </div>

        {/* Detailed Content */}
        {product.content && (
          <div className="mt-8 pt-8 border-t border-slate-100 space-y-3">
            <h2 className="text-lg font-extrabold text-slate-900">
              Mô tả chi tiết sản phẩm
            </h2>
            <div className="bg-slate-50 rounded-2xl p-5 text-sm text-slate-700 leading-relaxed whitespace-pre-line">
              {product.content}
            </div>
          </div>
        )}
      </section>

      {/* Related Products */}
      {related.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-extrabold text-slate-900">
              Sản phẩm cùng danh mục
            </h2>
            {product.category && (
              <Link
                href={`/shop?category=${product.category.slug}`}
                className="text-sm font-semibold text-blue-600 hover:underline"
              >
                Xem thêm →
              </Link>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {related.map((item) => (
              <ProductCard
                key={item.id}
                product={item}
                adding={addingRelatedId === item.id}
                onAddToCart={(p) => addItem(p, 1, false)}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

export default function ProductDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-7xl mx-auto px-4 py-14 text-center text-slate-500">
          Đang tải thông tin sản phẩm...
        </div>
      }
    >
      <ProductDetailContent />
    </Suspense>
  );
}
