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

const HERO_SLIDES = [
  {
    eyebrow: "FLAGSHIP 2026 · MỞ BÁN CHÍNH HÃNG",
    title: "iPhone 16 Pro Max",
    highlight: "Titan Tự Nhiên",
    desc: "Chip A18 Pro tiến trình 3nm, nút Camera Control chuyên nghiệp, ưu đãi giảm trực tiếp 2.000.000₫ cùng mã giảm giá tại giỏ.",
    ctaLabel: "Mua ngay iPhone 16",
    ctaHref: "/products?category=iphone",
    secondaryHref: "/products?sale=1",
    image: "/images/products/smartphone-pro.jpg",
    badge: "Giảm đến 2.000.000₫",
    priceLabel: "Từ 21.490.000₫",
    glow: "from-rose-600/30 via-amber-500/15 to-transparent",
  },
  {
    eyebrow: "HIỆU NĂNG CHUYÊN NGHIỆP",
    title: "MacBook Pro & Air M3",
    highlight: "Mỏng Nhẹ Vượt Trội",
    desc: "Thời lượng pin lên đến 18 giờ, màn hình sắc nét chuẩn màu đồ họa — lựa chọn số 1 cho lập trình viên và sáng tạo nội dung.",
    ctaLabel: "Khám phá MacBook",
    ctaHref: "/products?category=macbook",
    secondaryHref: "/products?category=laptop",
    image: "/images/products/laptop-pro.jpg",
    badge: "Trả góp 0% · Tặng mã GIAM500K",
    priceLabel: "Từ 25.490.000₫",
    glow: "from-indigo-500/30 via-sky-500/15 to-transparent",
  },
  {
    eyebrow: "ÂM THANH HI-RES CHỐNG ỒN ĐỈNH CAO",
    title: "Sony WH-1000XM5",
    highlight: "Đắm Chìm Tuyệt Đối",
    desc: "Chống ồn chủ động đa micro hàng đầu thị trường, thiết kế siêu êm nhẹ, pin 30 giờ nghe nhạc liên tục.",
    ctaLabel: "Xem tai nghe ngay",
    ctaHref: "/products?category=tai-nghe",
    secondaryHref: "/products?sale=1",
    image: "/images/products/headphones-anc.jpg",
    badge: "Flash Sale -18%",
    priceLabel: "Chỉ 6.990.000₫",
    glow: "from-fuchsia-600/30 via-rose-500/15 to-transparent",
  },
];

const TRUST_ITEMS = [
  {
    icon: "🛡️",
    title: "Chính hãng 100%",
    desc: "Nguyên seal VN/A, hóa đơn VAT đầy đủ",
  },
  {
    icon: "⚡",
    title: "Giao siêu tốc 2H",
    desc: "Miễn phí vận chuyển đơn từ 500.000₫",
  },
  {
    icon: "🔄",
    title: "Lỗi 1 đổi 1 — 30 ngày",
    desc: "Đổi mới nhanh chóng không chờ đợi",
  },
  {
    icon: "💳",
    title: "Bảo hành 12 tháng",
    desc: "Trung tâm ủy quyền toàn quốc",
  },
];

function getCategoryThumb(slug: string): string {
  const s = slug.toLowerCase();
  if (s.includes("laptop") || s.includes("macbook")) {
    return "/images/products/laptop-pro.jpg";
  }
  if (s.includes("tai-nghe")) {
    return "/images/products/headphones-anc.jpg";
  }
  if (s.includes("phu-kien") || s.includes("sac") || s.includes("op-lung")) {
    return "/images/products/accessory-gan.jpg";
  }
  return "/images/products/smartphone-pro.jpg";
}

export default function HomePage() {
  const router = useRouter();
  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [featured, setFeatured] = useState<Product[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [page, setPage] = useState(1);

  const [slideIdx, setSlideIdx] = useState(0);
  const [flashSeconds, setFlashSeconds] = useState(2 * 3600 + 44 * 60 + 52);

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

  // Auto-rotate hero slider every 6 seconds
  useEffect(() => {
    const id = setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 6000);
    return () => clearInterval(id);
  }, []);

  // Flash sale live countdown
  useEffect(() => {
    const id = setInterval(() => {
      setFlashSeconds((s) => (s > 0 ? s - 1 : 2 * 3600 + 59 * 60 + 59));
    }, 1000);
    return () => clearInterval(id);
  }, []);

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

  const activeSlide = HERO_SLIDES[slideIdx];
  const flashH = String(Math.floor(flashSeconds / 3600)).padStart(2, "0");
  const flashM = String(Math.floor((flashSeconds % 3600) / 60)).padStart(
    2,
    "0"
  );
  const flashS = String(flashSeconds % 60).padStart(2, "0");

  const flashDeals = [...featured]
    .sort(
      (a, b) =>
        getDiscountPercent(b.price, b.sale_price) -
        getDiscountPercent(a.price, a.sale_price)
    )
    .slice(0, 4);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-14">
      {syncBanner && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800 flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <span>{syncBanner}</span>
        </div>
      )}

      {error && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          {error}
        </div>
      )}

      {cartNotice && (
        <div
          className={`fixed bottom-5 right-5 z-50 rounded-2xl px-4 py-3 text-sm font-semibold shadow-2xl border flex items-center gap-3 ${
            cartNotice.type === "success"
              ? "bg-zinc-950 text-white border-zinc-800"
              : "bg-rose-600 text-white border-rose-700"
          }`}
        >
          <span>{cartNotice.text}</span>
          {cartNotice.type === "success" && (
            <Link
              href="/cart"
              className="px-3 py-1 rounded-full bg-rose-600 text-white text-xs font-bold hover:bg-rose-500"
            >
              Xem giỏ →
            </Link>
          )}
        </div>
      )}

      {/* BENTO HERO SHOWCASE */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Main Interactive Flagship Slider (8 cols) */}
        <div className="lg:col-span-8 relative overflow-hidden rounded-[28px] bg-zinc-950 text-white p-6 sm:p-9 lg:p-10 shadow-xl flex flex-col justify-between min-h-[430px]">
          <div
            className={`absolute -right-24 -top-24 w-[420px] h-[420px] rounded-full bg-gradient-to-br ${activeSlide.glow} blur-3xl pointer-events-none transition-all duration-700`}
          />
          <div className="absolute -left-20 -bottom-24 w-72 h-72 rounded-full bg-rose-600/15 blur-3xl pointer-events-none" />

          <div className="relative z-10 grid grid-cols-1 md:grid-cols-12 gap-6 items-center flex-1">
            <div className="md:col-span-7 space-y-4">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[11px] font-bold tracking-wider text-rose-300 uppercase backdrop-blur">
                <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse" />
                {activeSlide.eyebrow}
              </div>

              <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-black tracking-[-0.03em] leading-[1.08]">
                {activeSlide.title}
                <span className="block text-transparent bg-clip-text bg-gradient-to-r from-rose-400 via-amber-300 to-rose-200 mt-1">
                  {activeSlide.highlight}
                </span>
              </h1>

              <p className="text-zinc-300 text-sm leading-relaxed max-w-md">
                {activeSlide.desc}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link
                  href={activeSlide.ctaHref}
                  className="px-6 py-3 rounded-full bg-rose-600 hover:bg-rose-500 text-white font-bold text-sm shadow-lg shadow-rose-600/30 transition inline-flex items-center gap-2"
                >
                  <span>{activeSlide.ctaLabel}</span>
                  <span>→</span>
                </Link>
                <Link
                  href={activeSlide.secondaryHref}
                  className="px-5 py-3 rounded-full bg-white/10 hover:bg-white/20 text-white font-semibold text-sm border border-white/15 transition"
                >
                  Xem ưu đãi
                </Link>
              </div>
            </div>

            {/* Studio Floating Product Visual */}
            <div className="md:col-span-5 flex flex-col items-center">
              <div className="relative w-full max-w-[280px] rounded-3xl bg-[#f3f4f6] p-2 shadow-2xl border border-white/20 animate-float-slow">
                <span className="absolute -top-3 left-3 z-10 px-3 py-1 rounded-full bg-amber-400 text-zinc-950 text-[11px] font-extrabold shadow-md">
                  {activeSlide.badge}
                </span>
                <div className="aspect-square rounded-2xl overflow-hidden bg-[#f3f4f6]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={activeSlide.image}
                    alt={activeSlide.title}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="mt-2 px-2 py-1 flex items-center justify-between text-zinc-900">
                  <span className="text-xs font-bold text-zinc-500">
                    Giá ưu đãi
                  </span>
                  <span className="text-sm font-black text-rose-600 tabular-nums">
                    {activeSlide.priceLabel}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Slide Controls */}
          <div className="relative z-10 flex items-center justify-between pt-6 mt-4 border-t border-white/10">
            <div className="flex items-center gap-2">
              {HERO_SLIDES.map((s, idx) => (
                <button
                  key={s.title}
                  type="button"
                  onClick={() => setSlideIdx(idx)}
                  aria-label={`Slide ${idx + 1}`}
                  className={`h-2 rounded-full transition-all cursor-pointer ${
                    idx === slideIdx
                      ? "w-8 bg-rose-500"
                      : "w-2 bg-white/30 hover:bg-white/60"
                  }`}
                />
              ))}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  setSlideIdx(
                    (i) => (i - 1 + HERO_SLIDES.length) % HERO_SLIDES.length
                  )
                }
                aria-label="Slide trước"
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white text-xs font-bold flex items-center justify-center cursor-pointer transition"
              >
                ←
              </button>
              <button
                type="button"
                onClick={() => setSlideIdx((i) => (i + 1) % HERO_SLIDES.length)}
                aria-label="Slide tiếp"
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white text-xs font-bold flex items-center justify-center cursor-pointer transition"
              >
                →
              </button>
            </div>
          </div>
        </div>

        {/* Right Side Stacked Bento Promo Cards (4 cols) */}
        <div className="lg:col-span-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-5">
          {/* Promo 1: Gaming Laptop */}
          <Link
            href="/products?category=laptop"
            className="group relative overflow-hidden rounded-[26px] bg-gradient-to-br from-rose-600 via-rose-700 to-zinc-950 text-white p-6 flex items-center justify-between gap-4 shadow-lg hover:shadow-xl transition"
          >
            <div className="space-y-2 z-10 max-w-[60%]">
              <span className="inline-block px-2.5 py-0.5 rounded-full bg-white/20 text-[10px] font-extrabold uppercase tracking-wider">
                Gaming & Đồ họa
              </span>
              <h2 className="text-xl font-black leading-tight tracking-tight">
                Laptop ROG & MacBook Pro
              </h2>
              <p className="text-xs text-rose-100">
                Giảm tới 3.000.000₫ · Tặng kèm phụ kiện
              </p>
              <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-300 pt-1 group-hover:translate-x-1 transition">
                Xem ngay →
              </span>
            </div>
            <div className="w-28 h-28 rounded-2xl overflow-hidden bg-[#f3f4f6] shadow-xl shrink-0 ring-2 ring-white/20 group-hover:scale-105 transition duration-300">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/products/laptop-gaming.jpg"
                alt="Laptop Gaming"
                className="w-full h-full object-cover"
              />
            </div>
          </Link>

          {/* Promo 2: Phụ kiện & Sạc nhanh */}
          <Link
            href="/products?category=phu-kien"
            className="group relative overflow-hidden rounded-[26px] bg-white border border-zinc-200/90 p-6 flex items-center justify-between gap-4 shadow-xs hover:border-zinc-900 hover:shadow-md transition"
          >
            <div className="space-y-2 z-10 max-w-[60%]">
              <span className="inline-block px-2.5 py-0.5 rounded-full bg-zinc-950 text-white text-[10px] font-extrabold uppercase tracking-wider">
                Phụ kiện Chính hãng
              </span>
              <h2 className="text-xl font-black text-zinc-950 leading-tight tracking-tight">
                Sạc GaN, Loa & Chuột êm
              </h2>
              <p className="text-xs text-zinc-500">
                Anker, Sony, Xiaomi chỉ từ 250.000₫
              </p>
              <span className="inline-flex items-center gap-1 text-xs font-bold text-rose-600 pt-1 group-hover:translate-x-1 transition">
                Săn phụ kiện →
              </span>
            </div>
            <div className="w-28 h-28 rounded-2xl overflow-hidden bg-[#f3f4f6] shadow-sm shrink-0 border border-zinc-200 group-hover:scale-105 transition duration-300">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/products/accessory-gan.jpg"
                alt="Phụ kiện Anker"
                className="w-full h-full object-cover"
              />
            </div>
          </Link>
        </div>
      </section>

      {/* TRUST / USP STRIP */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {TRUST_ITEMS.map((t) => (
          <div
            key={t.title}
            className="bg-white rounded-2xl border border-zinc-200/80 p-4 flex items-center gap-3.5 hover:border-zinc-400 transition"
          >
            <div className="w-11 h-11 rounded-2xl bg-zinc-100 text-xl flex items-center justify-center shrink-0">
              {t.icon}
            </div>
            <div className="min-w-0">
              <div className="font-extrabold text-zinc-950 text-sm truncate">
                {t.title}
              </div>
              <div className="text-xs text-zinc-500 line-clamp-1">{t.desc}</div>
            </div>
          </div>
        ))}
      </section>

      {/* VISUAL CATEGORY SHOWCASE */}
      {categories.length > 0 && (
        <section className="space-y-5">
          <div className="flex items-end justify-between gap-4">
            <div>
              <span className="text-[11px] font-extrabold uppercase tracking-widest text-rose-600">
                Danh mục nổi bật
              </span>
              <h2 className="text-2xl sm:text-3xl font-black text-zinc-950 tracking-[-0.02em]">
                Mua sắm theo ngành hàng
              </h2>
            </div>
            <Link
              href="/products"
              className="text-xs sm:text-sm font-bold text-zinc-900 hover:text-rose-600 transition shrink-0"
            >
              Tất cả sản phẩm →
            </Link>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {categories.map((cat) => (
              <Link
                key={cat.id}
                href={`/products?category=${cat.slug}`}
                className="group bg-white rounded-3xl border border-zinc-200/80 p-4 hover:border-zinc-900 hover:shadow-lg hover:-translate-y-0.5 transition flex items-center gap-4"
              >
                <div className="w-20 h-20 rounded-2xl overflow-hidden bg-[#f3f4f6] shrink-0">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={getCategoryThumb(cat.slug)}
                    alt={cat.name}
                    className="w-full h-full object-cover group-hover:scale-110 transition duration-500"
                  />
                </div>
                <div className="min-w-0">
                  <h3 className="font-extrabold text-zinc-950 group-hover:text-rose-600 transition text-base">
                    {cat.name}
                  </h3>
                  <p className="text-xs text-zinc-500 mt-0.5 line-clamp-2">
                    {cat.children && cat.children.length > 0
                      ? cat.children.map((c) => c.name).join(" · ")
                      : cat.description || "Chính hãng 100%"}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* OBSIDIAN FLASH SALE ARENA WITH LIVE COUNTDOWN */}
      {flashDeals.length > 0 && (
        <section className="relative overflow-hidden rounded-[32px] bg-zinc-950 p-6 sm:p-8 lg:p-10 shadow-2xl space-y-6">
          <div className="absolute -top-24 right-1/4 w-96 h-96 rounded-full bg-rose-600/20 blur-3xl pointer-events-none" />
          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-4">
              <div>
                <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-widest text-amber-400">
                  <span>⚡</span>
                  <span>Ưu đãi giới hạn hôm nay</span>
                </div>
                <h2 className="text-2xl sm:text-3xl font-black text-white tracking-[-0.02em]">
                  FLASH SALE GIÁ SỐC
                </h2>
              </div>

              {/* Live Countdown Pill */}
              <div className="flex items-center gap-1.5 bg-white/10 border border-white/15 rounded-2xl px-3.5 py-2 backdrop-blur">
                <span className="text-[11px] font-semibold text-zinc-300 mr-1">
                  Kết thúc sau
                </span>
                <span className="px-2 py-1 rounded-lg bg-rose-600 text-white font-mono font-extrabold text-sm tabular-nums">
                  {flashH}
                </span>
                <span className="text-white font-bold">:</span>
                <span className="px-2 py-1 rounded-lg bg-rose-600 text-white font-mono font-extrabold text-sm tabular-nums">
                  {flashM}
                </span>
                <span className="text-white font-bold">:</span>
                <span className="px-2 py-1 rounded-lg bg-rose-600 text-white font-mono font-extrabold text-sm tabular-nums">
                  {flashS}
                </span>
              </div>
            </div>

            <Link
              href="/products?sale=1"
              className="self-start md:self-auto px-5 py-2.5 rounded-full bg-white hover:bg-rose-600 text-zinc-950 hover:text-white text-xs font-extrabold transition"
            >
              Xem tất cả deal giảm giá →
            </Link>
          </div>

          <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {flashDeals.map((item) => {
              const disc = getDiscountPercent(item.price, item.sale_price);
              const eff = getEffectivePrice(item.price, item.sale_price);
              return (
                <div
                  key={item.id}
                  className="group bg-white rounded-3xl p-3.5 flex flex-col justify-between gap-3 hover:-translate-y-1 transition duration-300 shadow-lg"
                >
                  <div>
                    <div className="relative">
                      <Link href={`/products/${item.slug}`} className="block">
                        <ProductArtwork
                          name={item.name}
                          thumb={item.thumb}
                          categorySlug={item.category?.slug}
                          brandName={item.brand?.name}
                        />
                      </Link>
                      {disc > 0 && (
                        <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-rose-600 text-white text-xs font-extrabold shadow">
                          -{disc}%
                        </span>
                      )}
                    </div>
                    <div className="pt-3 px-0.5">
                      <Link
                        href={`/products/${item.slug}`}
                        className="font-extrabold text-zinc-950 group-hover:text-rose-600 line-clamp-2 text-sm leading-snug transition"
                      >
                        {item.name}
                      </Link>
                      <div className="mt-2 flex items-baseline gap-2">
                        <span className="text-lg font-black text-rose-600 tabular-nums">
                          {formatVnd(eff)}
                        </span>
                        {disc > 0 && (
                          <span className="text-xs text-zinc-400 line-through tabular-nums">
                            {formatVnd(item.price)}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2.5 px-0.5">
                    <div className="space-y-1">
                      <div className="flex justify-between text-[11px] font-semibold">
                        <span className="text-rose-600">🔥 Đang bán chạy</span>
                        <span className="text-zinc-500">Còn {item.qty} suất</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-rose-100 overflow-hidden">
                        <div className="h-full w-3/4 rounded-full bg-gradient-to-r from-rose-600 to-amber-500" />
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={item.qty <= 0 || addingId === item.id}
                      onClick={() => handleAddToCart(item, 1)}
                      className="w-full py-2.5 rounded-full bg-zinc-950 hover:bg-rose-600 text-white text-xs font-bold transition cursor-pointer disabled:opacity-50"
                    >
                      {addingId === item.id ? "Đang thêm..." : "Săn deal ngay +"}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* PERFORATED VOUCHER TICKETS */}
      {coupons.length > 0 && (
        <section className="space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <span className="text-[11px] font-extrabold uppercase tracking-widest text-rose-600">
                Kho mã giảm giá
              </span>
              <h2 className="text-2xl sm:text-3xl font-black text-zinc-950 tracking-[-0.02em]">
                Săn Voucher — Giảm thêm tại giỏ
              </h2>
            </div>
            <Link
              href="/cart"
              className="text-xs sm:text-sm font-bold text-rose-600 hover:underline"
            >
              Áp mã ngay tại Giỏ hàng →
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {coupons.slice(0, 6).map((cp) => (
              <div
                key={cp.id}
                className="relative flex overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-xs hover:border-rose-300 hover:shadow-md transition"
              >
                {/* Left Colored Stub */}
                <div className="w-28 bg-zinc-950 text-white p-4 flex flex-col items-center justify-center text-center shrink-0 relative border-r-2 border-dashed border-zinc-200">
                  <span className="text-[10px] uppercase font-bold text-zinc-400 tracking-wider">
                    Giảm
                  </span>
                  <span className="text-lg font-black text-amber-400 leading-tight mt-0.5">
                    {cp.discount_type === "percent"
                      ? `${Number(cp.discount_value)}%`
                      : formatVnd(cp.discount_value).replace(" ₫", "đ")}
                  </span>
                </div>

                {/* Right Ticket Body */}
                <div className="flex-1 p-4 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="font-mono font-black text-sm text-zinc-950 tracking-wide">
                      {cp.code}
                    </div>
                    <div className="text-xs text-zinc-500 mt-0.5">
                      {Number(cp.min_order_amount) > 0
                        ? `Đơn từ ${formatVnd(cp.min_order_amount)}`
                        : "Mọi đơn hàng"}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopyCoupon(cp.code)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-bold shrink-0 transition cursor-pointer ${
                      copiedCode === cp.code
                        ? "bg-emerald-600 text-white"
                        : "bg-rose-50 text-rose-600 hover:bg-rose-600 hover:text-white"
                    }`}
                  >
                    {copiedCode === cp.code ? "Đã chép ✓" : "Lưu mã"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* EXPLORE PRODUCTS WITH SEGMENTED TABS */}
      <section className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <span className="text-[11px] font-extrabold uppercase tracking-widest text-rose-600">
              Bộ sưu tập mới
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-zinc-950 tracking-[-0.02em]">
              Khám phá sản phẩm{" "}
              {meta && (
                <span className="text-base font-semibold text-zinc-400">
                  ({meta.total})
                </span>
              )}
            </h2>
          </div>

          <Link
            href="/products"
            className="self-start md:self-auto px-5 py-2.5 rounded-full bg-zinc-950 hover:bg-rose-600 text-white text-xs font-bold transition"
          >
            Mở bộ lọc đầy đủ →
          </Link>
        </div>

        {/* Segmented Category Filter Pills */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setActiveCategorySlug("all");
              setPage(1);
            }}
            className={`px-4 py-2 rounded-full text-xs font-bold transition cursor-pointer ${
              activeCategorySlug === "all"
                ? "bg-zinc-950 text-white shadow-xs"
                : "bg-white border border-zinc-200 text-zinc-700 hover:border-zinc-900"
            }`}
          >
            Tất cả sản phẩm
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => {
                setActiveCategorySlug(cat.slug);
                setPage(1);
              }}
              className={`px-4 py-2 rounded-full text-xs font-bold transition cursor-pointer ${
                activeCategorySlug === cat.slug
                  ? "bg-rose-600 text-white shadow-xs"
                  : "bg-white border border-zinc-200 text-zinc-700 hover:border-zinc-900"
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
                className="h-80 rounded-3xl bg-white border border-zinc-200 p-4 animate-pulse"
              >
                <div className="h-48 bg-zinc-200 rounded-2xl" />
                <div className="h-4 bg-zinc-200 rounded mt-4 w-3/4" />
                <div className="h-4 bg-zinc-200 rounded mt-2 w-1/2" />
              </div>
            ))}
          </div>
        ) : products.length === 0 ? (
          <div className="bg-white rounded-3xl border border-zinc-200 p-12 text-center space-y-3">
            <div className="text-4xl">🔍</div>
            <div className="font-bold text-zinc-900">
              Chưa có sản phẩm trong danh mục này
            </div>
            <button
              type="button"
              onClick={() => setActiveCategorySlug("all")}
              className="btn"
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
              className="px-4 py-2 rounded-full border border-zinc-300 bg-white text-xs font-bold text-zinc-700 disabled:opacity-40 hover:border-zinc-900 cursor-pointer"
            >
              ← Trang trước
            </button>
            <span className="px-4 py-2 text-xs font-bold text-zinc-600">
              Trang {meta.current_page} / {meta.last_page}
            </span>
            <button
              type="button"
              disabled={page >= meta.last_page}
              onClick={() => setPage((p) => Math.min(meta.last_page, p + 1))}
              className="px-4 py-2 rounded-full border border-zinc-300 bg-white text-xs font-bold text-zinc-700 disabled:opacity-40 hover:border-zinc-900 cursor-pointer"
            >
              Trang sau →
            </button>
          </div>
        )}
      </section>

      {/* BRAND WALL */}
      {brands.length > 0 && (
        <section className="rounded-3xl bg-white border border-zinc-200/80 p-6 sm:p-7 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-black text-zinc-950 tracking-tight">
              Đối tác thương hiệu chính hãng
            </h2>
            <Link
              href="/products"
              className="text-xs font-bold text-rose-600 hover:underline"
            >
              Xem tất cả →
            </Link>
          </div>
          <div className="flex flex-wrap gap-2.5">
            {brands.map((brand) => (
              <Link
                key={brand.id}
                href={`/products?brand=${brand.slug}`}
                className="px-5 py-2.5 rounded-full border border-zinc-200 bg-zinc-50 hover:bg-zinc-950 hover:border-zinc-950 hover:text-white text-sm font-extrabold text-zinc-800 transition"
              >
                {brand.name}
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* TECH MAGAZINE / NEWS */}
      <section className="space-y-5">
        <div className="flex items-end justify-between gap-4">
          <div>
            <span className="text-[11px] font-extrabold uppercase tracking-widest text-rose-600">
              Tạp chí công nghệ
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-zinc-950 tracking-[-0.02em]">
              Tin tức & Đánh giá mới
            </h2>
          </div>
          <Link
            href="/posts"
            className="text-xs sm:text-sm font-bold text-zinc-900 hover:text-rose-600 transition shrink-0"
          >
            Xem tất cả bài viết →
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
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
