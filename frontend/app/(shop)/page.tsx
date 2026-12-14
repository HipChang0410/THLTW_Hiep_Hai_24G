"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import {
  ApiError,
  apiFetch,
  Brand,
  Category,
  Coupon,
  formatVnd,
  getDiscountPercent,
  getEffectivePrice,
  getStoredToken,
  notifyCartChanged,
  PaginationMeta,
  Product,
} from "@/lib/api";
import { subscribeStoreSync } from "@/lib/sync";
import ProductArtwork from "@/components/ProductArtwork";
import ProductCard from "@/components/ProductCard";
import ProductQuickViewModal from "@/components/ProductQuickViewModal";
import PostCard from "@/components/shop/PostCard";
import { posts as mockPosts } from "@/data/mock";

const TRUST_ITEMS = [
  {
    icon: "🛡️",
    title: "Chính hãng 100%",
    desc: "Nguyên seal, đầy đủ hóa đơn VAT",
  },
  {
    icon: "⚡",
    title: "Giao nhanh 2H",
    desc: "Miễn phí nội thành đơn từ 500K",
  },
  {
    icon: "🔄",
    title: "Đổi mới 30 ngày",
    desc: "1 đổi 1 nếu có lỗi nhà sản xuất",
  },
  {
    icon: "💳",
    title: "Bảo hành 12 tháng",
    desc: "Trung tâm ủy quyền toàn quốc",
  },
];

export default function HomePage() {
  const router = useRouter();
  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [featured, setFeatured] = useState<Product[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [page, setPage] = useState(1);

  const [activeCategorySlug, setActiveCategorySlug] = useState<string>("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [addingId, setAddingId] = useState<number | null>(null);
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [syncVersion, setSyncVersion] = useState(0);
  const [syncBanner, setSyncBanner] = useState<string | null>(null);
  const [cartNotice, setCartNotice] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const loadCatalogMeta = useCallback(async () => {
    try {
      const [catRes, brandRes, featRes, couponRes] = await Promise.all([
        apiFetch<{ data: Category[] }>("/categories"),
        apiFetch<{ data: Brand[] }>("/brands?per_page=20"),
        apiFetch<{ data: Product[] }>("/products/featured"),
        apiFetch<{ data: Coupon[] }>("/coupons").catch(() => ({ data: [] })),
      ]);
      setCategories(catRes.data || []);
      setBrands(brandRes.data || []);
      setFeatured(featRes.data || []);
      setCoupons(couponRes.data || []);
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "Không thể kết nối tới máy chủ cửa hàng."
      );
    }
  }, []);

  useEffect(() => {
    loadCatalogMeta();
  }, [loadCatalogMeta, syncVersion]);

  useEffect(() => {
    const unsub = subscribeStoreSync((evt) => {
      if (evt.source === "admin") {
        setSyncVersion((v) => v + 1);
        setSyncBanner("Dữ liệu cửa hàng vừa được cập nhật mới nhất!");
        setTimeout(() => setSyncBanner(null), 4000);
      }
    });
    const onFocus = () => setSyncVersion((v) => v + 1);
    window.addEventListener("focus", onFocus);
    return () => {
      unsub();
      window.removeEventListener("focus", onFocus);
    };
  }, []);

  useEffect(() => {
    let active = true;
    async function loadProducts() {
      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams({
          page: String(page),
          per_page: "8",
          sort: "latest",
        });
        if (activeCategorySlug !== "all") {
          params.set("category", activeCategorySlug);
        }
        const res = await apiFetch<{ data: Product[]; meta: PaginationMeta }>(
          `/products?${params.toString()}`
        );
        if (!active) return;
        setProducts(res.data || []);
        setMeta(res.meta || null);
      } catch (e) {
        if (active) {
          setError(
            e instanceof Error ? e.message : "Lỗi tải danh sách sản phẩm."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    loadProducts();
    return () => {
      active = false;
    };
  }, [page, activeCategorySlug, syncVersion]);

  async function handleAddToCart(product: Product, quantity = 1) {
    if (!getStoredToken("member")) {
      router.push("/login?redirect=/cart");
      return;
    }
    setAddingId(product.id);
    try {
      await apiFetch("/cart/items", {
        method: "POST",
        auth: "member",
        body: { product_id: product.id, quantity },
      });
      notifyCartChanged();
      setCartNotice({
        type: "success",
        text: `Đã thêm ${quantity} × "${product.name}" vào giỏ hàng!`,
      });
      setTimeout(() => setCartNotice(null), 4000);
    } catch (err) {
      setCartNotice({
        type: "error",
        text:
          err instanceof ApiError
            ? err.message
            : "Không thể thêm sản phẩm vào giỏ hàng.",
      });
      setTimeout(() => setCartNotice(null), 4000);
    } finally {
      setAddingId(null);
    }
  }

  function handleCopyCoupon(code: string) {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(code).catch(() => {});
    }
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2500);
  }

  const heroSpotlight = featured[0] || products[0] || null;
  const heroDiscount = heroSpotlight
    ? getDiscountPercent(heroSpotlight.price, heroSpotlight.sale_price)
    : 0;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-12">
      {/* Live Sync Banner */}
      {syncBanner && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800 flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <span>{syncBanner}</span>
        </div>
      )}

      {error && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* Toast Notice */}
      {cartNotice && (
        <div
          className={`fixed bottom-5 right-5 z-50 rounded-2xl px-4 py-3 text-sm font-medium shadow-xl border flex items-center gap-3 ${
            cartNotice.type === "success"
              ? "bg-emerald-600 text-white border-emerald-700"
              : "bg-rose-600 text-white border-rose-700"
          }`}
        >
          <span>{cartNotice.text}</span>
          {cartNotice.type === "success" && (
            <Link
              href="/cart"
              className="px-3 py-1 rounded-lg bg-white text-emerald-700 text-xs font-bold hover:bg-emerald-50"
            >
              Xem giỏ
            </Link>
          )}
        </div>
      )}

      {/* HERO SHOWCASE */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-950 via-blue-950 to-indigo-900 text-white p-6 sm:p-10 lg:p-12 shadow-xl">
        <div className="absolute -right-24 -top-24 w-96 h-96 rounded-full bg-blue-500/20 blur-3xl pointer-events-none" />
        <div className="absolute -left-16 -bottom-24 w-80 h-80 rounded-full bg-indigo-500/20 blur-3xl pointer-events-none" />

        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-5">
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-white/10 border border-white/15 text-xs font-semibold text-blue-100 backdrop-blur">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              Siêu hội công nghệ · Ưu đãi lên đến 30% hôm nay
            </div>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-[1.12]">
              Thiết bị công nghệ chính hãng,{" "}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-sky-300 to-indigo-200">
                giá tốt mỗi ngày
              </span>
            </h1>
            <p className="text-slate-300 text-sm sm:text-base leading-relaxed max-w-xl">
              Khám phá bộ sưu tập iPhone, Samsung Galaxy, MacBook, Laptop Gaming
              và phụ kiện cao cấp. Giao nhanh toàn quốc, bảo hành chính hãng 12
              tháng và áp mã giảm giá trực tiếp tại giỏ hàng.
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <Link
                href="/products"
                className="px-6 py-3 rounded-xl bg-white text-slate-950 font-bold text-sm hover:bg-blue-50 transition shadow-md inline-flex items-center gap-2"
              >
                <span>Mua sắm ngay</span>
                <span>→</span>
              </Link>
              <Link
                href="/products?sale=1"
                className="px-6 py-3 rounded-xl bg-blue-600/80 hover:bg-blue-600 text-white font-semibold text-sm border border-white/20 transition"
              >
                Săn deal giảm giá
              </Link>
              <Link
                href="/cart"
                className="px-5 py-3 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold text-sm border border-white/15 transition"
              >
                Giỏ hàng & Ưu đãi
              </Link>
            </div>
          </div>

          {/* Live Flagship Spotlight Card */}
          {heroSpotlight && (
            <div className="lg:col-span-5">
              <div className="rounded-3xl bg-white/10 border border-white/15 backdrop-blur-md p-4 sm:p-5 space-y-4 shadow-2xl">
                <div className="flex items-center justify-between text-xs">
                  <span className="px-2.5 py-1 rounded-full bg-amber-400 text-slate-950 font-extrabold">
                    ★ GỢI Ý NỔI BẬT
                  </span>
                  {heroDiscount > 0 && (
                    <span className="px-2.5 py-1 rounded-full bg-rose-500 text-white font-bold">
                      Giảm {heroDiscount}%
                    </span>
                  )}
                </div>

                <Link
                  href={`/products/${heroSpotlight.slug}`}
                  className="block group"
                >
                  <ProductArtwork
                    name={heroSpotlight.name}
                    thumb={heroSpotlight.thumb}
                    categorySlug={heroSpotlight.category?.slug}
                    brandName={heroSpotlight.brand?.name}
                    className="h-48"
                  />
                </Link>

                <div className="space-y-1">
                  <div className="text-xs text-blue-200 font-medium">
                    {heroSpotlight.category?.name} · {heroSpotlight.brand?.name}
                  </div>
                  <Link
                    href={`/products/${heroSpotlight.slug}`}
                    className="block font-bold text-lg text-white hover:text-sky-200 line-clamp-1 transition"
                  >
                    {heroSpotlight.name}
                  </Link>
                </div>

                <div className="flex items-center justify-between gap-3 pt-1">
                  <div>
                    <div className="text-xl font-extrabold text-amber-300">
                      {formatVnd(
                        getEffectivePrice(
                          heroSpotlight.price,
                          heroSpotlight.sale_price
                        )
                      )}
                    </div>
                    {heroDiscount > 0 && (
                      <div className="text-xs text-slate-300 line-through">
                        {formatVnd(heroSpotlight.price)}
                      </div>
                    )}
                  </div>
                  <button
                    type="button"
                    disabled={
                      heroSpotlight.qty <= 0 || addingId === heroSpotlight.id
                    }
                    onClick={() => handleAddToCart(heroSpotlight, 1)}
                    className="px-4 py-2.5 rounded-xl bg-white text-slate-950 hover:bg-blue-50 font-bold text-xs shadow transition cursor-pointer disabled:opacity-50"
                  >
                    {addingId === heroSpotlight.id
                      ? "Đang thêm..."
                      : "Mua ngay +"}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* TRUST STRIP */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
        {TRUST_ITEMS.map((t) => (
          <div
            key={t.title}
            className="bg-white rounded-2xl border border-slate-200/90 p-4 flex items-center gap-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
          >
            <div className="w-11 h-11 rounded-xl bg-blue-50 text-xl flex items-center justify-center shrink-0">
              {t.icon}
            </div>
            <div className="min-w-0">
              <div className="font-bold text-slate-900 text-sm truncate">
                {t.title}
              </div>
              <div className="text-xs text-slate-500 line-clamp-1">
                {t.desc}
              </div>
            </div>
          </div>
        ))}
      </section>

      {/* CATEGORY SHOWCASE */}
      {categories.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">
                Danh mục sản phẩm
              </h2>
              <p className="text-sm text-slate-500 mt-0.5">
                Chọn nhanh nhóm thiết bị phù hợp với nhu cầu của bạn
              </p>
            </div>
            <Link
              href="/products"
              className="text-sm font-semibold text-brand hover:underline shrink-0"
            >
              Xem tất cả →
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {categories.map((cat) => (
              <Link
                key={cat.id}
                href={`/products?category=${cat.slug}`}
                className="group bg-white rounded-2xl border border-slate-200/90 p-5 hover:border-blue-300 hover:shadow-md transition flex flex-col justify-between gap-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-blue-50 to-indigo-100 text-blue-700 font-bold flex items-center justify-center text-lg group-hover:scale-105 transition">
                    {cat.slug.includes("dien-thoai")
                      ? "📱"
                      : cat.slug.includes("laptop")
                      ? "💻"
                      : cat.slug.includes("tai-nghe")
                      ? "🎧"
                      : "⚡"}
                  </div>
                  <span className="text-xs font-semibold text-slate-400 group-hover:text-blue-600 transition">
                    →
                  </span>
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 group-hover:text-blue-700 transition">
                    {cat.name}
                  </h3>
                  {cat.children && cat.children.length > 0 ? (
                    <p className="text-xs text-slate-500 mt-1 line-clamp-1">
                      {cat.children.map((c) => c.name).join(" · ")}
                    </p>
                  ) : (
                    cat.description && (
                      <p className="text-xs text-slate-500 mt-1 line-clamp-1">
                        {cat.description}
                      </p>
                    )
                  )}
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* LIVE COUPON STRIP */}
      {coupons.length > 0 && (
        <section className="rounded-3xl bg-gradient-to-r from-indigo-50 via-blue-50 to-sky-50 border border-blue-200/70 p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">
                🎟️ Mã ưu đãi đang áp dụng
              </h2>
              <p className="text-xs sm:text-sm text-slate-600">
                Sao chép mã và áp dụng ngay tại bước thanh toán Giỏ hàng
              </p>
            </div>
            <Link
              href="/cart"
              className="text-xs font-bold text-blue-700 hover:underline"
            >
              Dùng ngay tại Giỏ hàng →
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {coupons.slice(0, 6).map((cp) => (
              <div
                key={cp.id}
                className="bg-white rounded-2xl border border-blue-200/80 p-4 flex items-center justify-between gap-3 shadow-xs"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-extrabold text-sm text-blue-700">
                      {cp.code}
                    </span>
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-rose-50 text-rose-600">
                      {cp.discount_type === "percent"
                        ? `-${Number(cp.discount_value)}%`
                        : `-${formatVnd(cp.discount_value)}`}
                    </span>
                  </div>
                  <div className="text-xs text-slate-500 mt-1">
                    {Number(cp.min_order_amount) > 0
                      ? `Đơn từ ${formatVnd(cp.min_order_amount)}`
                      : "Áp dụng cho mọi đơn hàng"}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopyCoupon(cp.code)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold shrink-0 transition cursor-pointer ${
                    copiedCode === cp.code
                      ? "bg-emerald-600 text-white"
                      : "bg-slate-900 hover:bg-blue-600 text-white"
                  }`}
                >
                  {copiedCode === cp.code ? "Đã chép ✓" : "Sao chép"}
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* FEATURED PRODUCTS */}
      {featured.length > 0 && (
        <section id="featured" className="space-y-5">
          <div className="flex items-end justify-between gap-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-rose-600">
                Hot Deals
              </span>
              <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">
                Sản phẩm nổi bật
              </h2>
            </div>
            <Link
              href="/products?featured=1"
              className="text-sm font-semibold text-brand hover:underline shrink-0"
            >
              Xem thêm nổi bật →
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {featured.slice(0, 8).map((item) => (
              <ProductCard
                key={item.id}
                product={item}
                adding={addingId === item.id}
                onAddToCart={(p) => handleAddToCart(p, 1)}
                onQuickView={(p) => setQuickViewProduct(p)}
              />
            ))}
          </div>
        </section>
      )}

      {/* BRAND SHOWCASE */}
      {brands.length > 0 && (
        <section className="bg-white rounded-3xl border border-slate-200/90 p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-extrabold text-slate-900">
              Thương hiệu phân phối chính hãng
            </h2>
            <Link
              href="/products"
              className="text-xs font-semibold text-brand hover:underline"
            >
              Tất cả thương hiệu →
            </Link>
          </div>
          <div className="flex flex-wrap gap-2.5">
            {brands.map((brand) => (
              <Link
                key={brand.id}
                href={`/products?brand=${brand.slug}`}
                className="px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-blue-50 hover:border-blue-300 hover:text-blue-700 text-sm font-bold text-slate-800 transition"
              >
                {brand.name}
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* EXPLORE LATEST PRODUCTS */}
      <section className="space-y-5">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">
              Khám phá sản phẩm mới{" "}
              {meta && (
                <span className="text-sm font-medium text-slate-400">
                  ({meta.total} sản phẩm)
                </span>
              )}
            </h2>
            <p className="text-sm text-slate-500 mt-0.5">
              Lọc nhanh theo danh mục hoặc chuyển sang trang Cửa hàng để lọc giá
              & sắp xếp chi tiết
            </p>
          </div>

          <Link
            href="/products"
            className="self-start md:self-auto px-4 py-2 rounded-xl bg-slate-900 hover:bg-brand text-white text-xs font-bold transition"
          >
            Mở bộ lọc Sản phẩm đầy đủ →
          </Link>
        </div>

        {/* Quick Category Tabs */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setActiveCategorySlug("all");
              setPage(1);
            }}
            className={`px-3.5 py-2 rounded-full text-xs font-bold transition cursor-pointer ${
              activeCategorySlug === "all"
                ? "bg-blue-600 text-white shadow-xs"
                : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-100"
            }`}
          >
            Tất cả
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => {
                setActiveCategorySlug(cat.slug);
                setPage(1);
              }}
              className={`px-3.5 py-2 rounded-full text-xs font-bold transition cursor-pointer ${
                activeCategorySlug === cat.slug
                  ? "bg-blue-600 text-white shadow-xs"
                  : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-100"
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {Array.from({ length: 8 }).map((_, i) => (
              <div
                key={i}
                className="h-80 rounded-2xl bg-white border border-slate-200 p-4 animate-pulse"
              >
                <div className="h-44 bg-slate-200 rounded-xl" />
                <div className="h-4 bg-slate-200 rounded mt-4 w-3/4" />
                <div className="h-4 bg-slate-200 rounded mt-2 w-1/2" />
              </div>
            ))}
          </div>
        ) : products.length === 0 ? (
          <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center space-y-3">
            <div className="text-4xl">🔍</div>
            <div className="font-bold text-slate-900">
              Chưa có sản phẩm trong danh mục này
            </div>
            <button
              type="button"
              onClick={() => setActiveCategorySlug("all")}
              className="px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold cursor-pointer"
            >
              Xem tất cả sản phẩm
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {products.map((item) => (
              <ProductCard
                key={item.id}
                product={item}
                adding={addingId === item.id}
                onAddToCart={(p) => handleAddToCart(p, 1)}
                onQuickView={(p) => setQuickViewProduct(p)}
              />
            ))}
          </div>
        )}

        {meta && meta.last_page > 1 && (
          <div className="flex items-center justify-center gap-2 pt-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="px-4 py-2 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-slate-700 disabled:opacity-40 hover:bg-slate-50 cursor-pointer disabled:cursor-not-allowed"
            >
              ← Trước
            </button>
            <span className="px-4 py-2 text-sm font-semibold text-slate-700">
              Trang {meta.current_page} / {meta.last_page}
            </span>
            <button
              type="button"
              disabled={page >= meta.last_page}
              onClick={() => setPage((p) => Math.min(meta.last_page, p + 1))}
              className="px-4 py-2 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-slate-700 disabled:opacity-40 hover:bg-slate-50 cursor-pointer disabled:cursor-not-allowed"
            >
              Sau →
            </button>
          </div>
        )}
      </section>

      {/* Tin tức mới */}
      <section className="space-y-5">
        <div className="flex items-end justify-between gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-brand">
              Blog công nghệ
            </span>
            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">
              Tin tức mới
            </h2>
          </div>
          <Link
            href="/posts"
            className="text-sm font-semibold text-brand hover:underline shrink-0"
          >
            Xem tất cả bài viết →
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {mockPosts
            .filter((p) => p.status === 1 && p.published_at)
            .sort((a, b) =>
              (b.published_at || "").localeCompare(a.published_at || "")
            )
            .slice(0, 3)
            .map((post) => (
              <PostCard key={post.id} post={post} />
            ))}
        </div>
      </section>

      {/* Quick View Modal */}
      <ProductQuickViewModal
        product={quickViewProduct}
        adding={quickViewProduct ? addingId === quickViewProduct.id : false}
        onClose={() => setQuickViewProduct(null)}
        onAddToCart={handleAddToCart}
      />
    </div>
  );
}
