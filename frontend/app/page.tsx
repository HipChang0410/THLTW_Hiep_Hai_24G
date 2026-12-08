"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ApiError,
  apiFetch,
  Brand,
  Category,
  formatVnd,
  getStoredToken,
  notifyCartChanged,
  PaginationMeta,
  Product,
} from "@/lib/api";
import { subscribeStoreSync } from "@/lib/sync";

function getDiscountPercent(price: number, salePrice: number | null): number {
  if (!salePrice || salePrice >= price || price <= 0) return 0;
  return Math.round(((price - salePrice) / price) * 100);
}

function ProductArtwork({ product }: { product: Product }) {
  const [imgFailed, setImgFailed] = useState(false);
  const hasValidUrl =
    Boolean(product.thumb) &&
    /^https?:\/\//i.test(product.thumb || "") &&
    !imgFailed;

  if (hasValidUrl && product.thumb) {
    return (
      <div className="relative h-44 w-full rounded-xl bg-slate-100 overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={product.thumb}
          alt={product.name}
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
        />
        <span className="absolute bottom-2 left-2 text-[11px] font-medium bg-black/55 text-white px-2.5 py-0.5 rounded-full backdrop-blur-sm">
          {product.brand?.name || "Chính hãng"}
        </span>
      </div>
    );
  }

  const catSlug = product.category?.slug || "";
  const isLaptop = catSlug.includes("laptop") || catSlug.includes("macbook");
  const isAudio =
    catSlug.includes("tai-nghe") || product.name.toLowerCase().includes("loa");
  const isAccessory =
    catSlug.includes("phu-kien") ||
    catSlug.includes("sac") ||
    catSlug.includes("op-lung");

  const gradient = isLaptop
    ? "from-indigo-500 via-blue-600 to-sky-500"
    : isAudio
    ? "from-violet-600 via-purple-600 to-fuchsia-500"
    : isAccessory
    ? "from-emerald-500 via-teal-600 to-cyan-500"
    : "from-slate-800 via-slate-700 to-blue-700";

  return (
    <div
      className={`relative h-44 w-full rounded-xl bg-gradient-to-br ${gradient} flex flex-col items-center justify-center p-4 text-white overflow-hidden`}
    >
      <div className="absolute -right-6 -top-6 w-24 h-24 rounded-full bg-white/10" />
      <div className="absolute -left-6 -bottom-6 w-20 h-20 rounded-full bg-white/10" />

      {isLaptop ? (
        <svg className="w-14 h-14 opacity-90" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
          <rect x="3" y="4" width="18" height="12" rx="2" />
          <path d="M2 20h20" strokeLinecap="round" />
        </svg>
      ) : isAudio ? (
        <svg className="w-14 h-14 opacity-90" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M4 14v-2a8 8 0 0 1 16 0v2" />
          <rect x="3" y="13" width="4" height="7" rx="1.5" />
          <rect x="17" y="13" width="4" height="7" rx="1.5" />
        </svg>
      ) : isAccessory ? (
        <svg className="w-14 h-14 opacity-90" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M13 2 3 14h7l-1 8 10-12h-7l1-8Z" strokeLinejoin="round" />
        </svg>
      ) : (
        <svg className="w-14 h-14 opacity-90" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
          <rect x="6" y="2" width="12" height="20" rx="2.5" />
          <path d="M11 18h2" strokeLinecap="round" />
        </svg>
      )}

      <span className="mt-2 text-xs font-medium bg-black/25 px-2.5 py-0.5 rounded-full backdrop-blur-sm">
        {product.brand?.name || "Chính hãng"}
      </span>
    </div>
  );
}

export default function HomePage() {
  const router = useRouter();
  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [featured, setFeatured] = useState<Product[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [page, setPage] = useState(1);

  const [selectedCategorySlug, setSelectedCategorySlug] = useState<string>("all");
  const [selectedBrandSlug, setSelectedBrandSlug] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [cartNotice, setCartNotice] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [addingId, setAddingId] = useState<number | null>(null);

  const [detailProduct, setDetailProduct] = useState<Product | null>(null);
  const [detailQty, setDetailQty] = useState(1);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [syncVersion, setSyncVersion] = useState(0);
  const [syncBanner, setSyncBanner] = useState<string | null>(null);

  const loadCatalogMeta = useCallback(async () => {
    try {
      const [catRes, brandRes, featRes] = await Promise.all([
        apiFetch<{ data: Category[] }>("/categories"),
        apiFetch<{ data: Brand[] }>("/brands"),
        apiFetch<{ data: Product[] }>("/products/featured"),
      ]);
      setCategories(catRes.data || []);
      setBrands(brandRes.data || []);
      setFeatured(featRes.data || []);
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "Không thể kết nối tới API Laravel (http://127.0.0.1:8000)."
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
        setSyncBanner("Đã đồng bộ dữ liệu mới nhất từ trang Quản trị Admin!");
        setTimeout(() => setSyncBanner(null), 4000);
      }
    });
    const onFocus = () => {
      setSyncVersion((v) => v + 1);
    };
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
          per_page: "12",
          sort: "latest",
        });
        if (selectedCategorySlug !== "all") {
          params.set("category", selectedCategorySlug);
        }
        if (selectedBrandSlug !== "all") {
          params.set("brand", selectedBrandSlug);
        }
        if (search.trim()) {
          params.set("keyword", search.trim());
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
            e instanceof Error
              ? e.message
              : "Lỗi tải danh sách sản phẩm từ API."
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
  }, [page, selectedCategorySlug, selectedBrandSlug, search, syncVersion]);

  const flatCategories = useMemo(() => {
    const list: { slug: string; name: string; isChild?: boolean }[] = [];
    for (const cat of categories) {
      list.push({ slug: cat.slug, name: cat.name });
      for (const child of cat.children || []) {
        list.push({ slug: child.slug, name: child.name, isChild: true });
      }
    }
    return list;
  }, [categories]);

  const filteredProducts = products;

  async function openProductDetail(slug: string) {
    setLoadingDetail(true);
    setDetailQty(1);
    try {
      const res = await apiFetch<{ data: Product }>(`/products/${slug}`);
      setDetailProduct(res.data);
    } catch {
      // ignore
    } finally {
      setLoadingDetail(false);
    }
  }

  async function handleAddToCart(product: Product, quantity = 1) {
    if (!getStoredToken("member")) {
      router.push("/login");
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
            : "Không thể thêm vào giỏ hàng.",
      });
      setTimeout(() => setCartNotice(null), 4000);
    } finally {
      setAddingId(null);
    }
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-10">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-slate-900 via-blue-900 to-indigo-900 text-white p-7 sm:p-10 shadow-lg">
        <div className="max-w-2xl space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 text-xs font-medium backdrop-blur">
            <span className="w-2 h-2 rounded-full bg-emerald-400" />
            Kết nối trực tiếp Laravel Sanctum API (Phần 1 → Phần 3)
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight leading-tight">
            Cửa hàng Công nghệ THLTW
          </h1>
          <p className="text-slate-200 text-sm sm:text-base leading-relaxed">
            Trải nghiệm đầy đủ API công khai (Danh mục, Thương hiệu, Sản phẩm),
            xác thực Thành viên kèm đổi mật khẩu OTP qua email, và Trang quản
            trị CRUD được bảo vệ bằng Bearer Token.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              href="/login"
              className="px-5 py-2.5 rounded-xl bg-white text-slate-900 font-semibold text-sm hover:bg-blue-50 transition shadow-sm"
            >
              Đăng nhập thành viên
            </Link>
            <Link
              href="/account"
              className="px-5 py-2.5 rounded-xl bg-blue-600/80 hover:bg-blue-600 text-white font-semibold text-sm border border-white/20 transition"
            >
              Đổi mật khẩu OTP
            </Link>
            <a
              href="/admin"
              target="_blank"
              rel="noopener noreferrer"
              className="px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold text-sm border border-white/20 transition inline-flex items-center gap-1.5"
            >
              <span>Vào trang Quản trị</span>
              <span>↗</span>
            </a>
          </div>
        </div>
      </section>

      {syncBanner && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800 flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <span>{syncBanner}</span>
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {cartNotice && (
        <div
          className={`fixed bottom-5 right-5 z-50 rounded-2xl px-4 py-3 text-sm font-medium shadow-lg border flex items-center gap-3 ${
            cartNotice.type === "success"
              ? "bg-emerald-600 text-white border-emerald-700"
              : "bg-rose-600 text-white border-rose-700"
          }`}
        >
          <span>{cartNotice.text}</span>
          {cartNotice.type === "success" && (
            <Link
              href="/cart"
              className="px-2.5 py-1 rounded-lg bg-white text-emerald-700 text-xs font-bold hover:bg-emerald-50"
            >
              Xem giỏ
            </Link>
          )}
        </div>
      )}

      {/* Featured Products */}
      {featured.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold text-slate-900">
                Sản phẩm nổi bật
              </h2>
              <p className="text-sm text-slate-500">
                Nguồn: <code className="text-xs bg-slate-100 px-1.5 py-0.5 rounded">GET /api/products/featured</code>
              </p>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {featured.slice(0, 4).map((item) => {
              const discount = getDiscountPercent(item.price, item.sale_price);
              return (
                <button
                  key={item.id}
                  onClick={() => openProductDetail(item.slug)}
                  className="text-left group bg-white rounded-2xl border border-slate-200 p-3.5 hover:border-blue-300 hover:shadow-md transition flex flex-col cursor-pointer"
                >
                  <div className="relative">
                    <ProductArtwork product={item} />
                    {discount > 0 && (
                      <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-lg bg-rose-600 text-white text-xs font-bold shadow">
                        -{discount}%
                      </span>
                    )}
                    <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-lg bg-amber-400 text-slate-900 text-[11px] font-bold">
                      Nổi bật
                    </span>
                  </div>
                  <div className="pt-3 flex-1 flex flex-col justify-between gap-2">
                    <div>
                      <div className="text-xs text-blue-600 font-medium">
                        {item.category?.name}
                      </div>
                      <h3 className="font-semibold text-slate-900 group-hover:text-blue-700 line-clamp-2 mt-0.5">
                        {item.name}
                      </h3>
                    </div>
                    <div>
                      <div className="text-base font-bold text-rose-600">
                        {formatVnd(item.sale_price ?? item.price)}
                      </div>
                      {item.sale_price && item.sale_price < item.price && (
                        <div className="text-xs text-slate-400 line-through">
                          {formatVnd(item.price)}
                        </div>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Filter Bar + All Products */}
      <section className="space-y-5">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold text-slate-900">
                Tất cả sản phẩm{" "}
                {meta && (
                  <span className="text-sm font-normal text-slate-500">
                    ({meta.total} sản phẩm)
                  </span>
                )}
              </h2>
              <p className="text-xs text-slate-500">
                Nguồn: <code>GET /api/products?page={page}&per_page=12</code> · <code>GET /api/categories</code> · <code>GET /api/brands</code>
              </p>
            </div>
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Tìm tên sản phẩm toàn cửa hàng..."
              className="w-full md:w-72 px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Category filter */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide mr-1">
              Danh mục:
            </span>
            <button
              onClick={() => {
                setSelectedCategorySlug("all");
                setPage(1);
              }}
              className={`px-3 py-1.5 rounded-full text-xs font-medium transition cursor-pointer ${
                selectedCategorySlug === "all"
                  ? "bg-blue-600 text-white"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
            >
              Tất cả
            </button>
            {flatCategories.map((c) => (
              <button
                key={c.slug}
                onClick={() => {
                  setSelectedCategorySlug(c.slug);
                  setPage(1);
                }}
                className={`px-3 py-1.5 rounded-full text-xs font-medium transition cursor-pointer ${
                  selectedCategorySlug === c.slug
                    ? "bg-blue-600 text-white"
                    : c.isChild
                    ? "bg-slate-50 text-slate-600 border border-slate-200 hover:bg-slate-100"
                    : "bg-slate-100 text-slate-800 hover:bg-slate-200"
                }`}
              >
                {c.isChild ? `↳ ${c.name}` : c.name}
              </button>
            ))}
          </div>

          {/* Brand filter */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide mr-1">
              Thương hiệu:
            </span>
            <button
              onClick={() => {
                setSelectedBrandSlug("all");
                setPage(1);
              }}
              className={`px-3 py-1 rounded-lg text-xs font-medium transition cursor-pointer ${
                selectedBrandSlug === "all"
                  ? "bg-slate-900 text-white"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
            >
              Tất cả
            </button>
            {brands.map((b) => (
              <button
                key={b.id}
                onClick={() => {
                  setSelectedBrandSlug(b.slug);
                  setPage(1);
                }}
                className={`px-3 py-1 rounded-lg text-xs font-medium transition cursor-pointer ${
                  selectedBrandSlug === b.slug
                    ? "bg-slate-900 text-white"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                {b.name}
              </button>
            ))}
          </div>
        </div>

        {/* Product Grid */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {Array.from({ length: 8 }).map((_, i) => (
              <div
                key={i}
                className="h-72 rounded-2xl bg-white border border-slate-200 p-4 animate-pulse"
              >
                <div className="h-40 bg-slate-200 rounded-xl" />
                <div className="h-4 bg-slate-200 rounded mt-4 w-3/4" />
                <div className="h-4 bg-slate-200 rounded mt-2 w-1/2" />
              </div>
            ))}
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-slate-500">
            Không tìm thấy sản phẩm nào khớp bộ lọc trên trang hiện tại.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {filteredProducts.map((item) => {
              const discount = getDiscountPercent(item.price, item.sale_price);
              return (
                <button
                  key={item.id}
                  onClick={() => openProductDetail(item.slug)}
                  className="text-left group bg-white rounded-2xl border border-slate-200 p-3.5 hover:border-blue-300 hover:shadow-md transition flex flex-col cursor-pointer"
                >
                  <div className="relative">
                    <ProductArtwork product={item} />
                    {discount > 0 && (
                      <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-lg bg-rose-600 text-white text-xs font-bold shadow">
                        -{discount}%
                      </span>
                    )}
                  </div>
                  <div className="pt-3 flex-1 flex flex-col justify-between gap-2">
                    <div>
                      <div className="flex items-center justify-between text-xs text-slate-500">
                        <span className="text-blue-600 font-medium">
                          {item.category?.name}
                        </span>
                        <span>Kho: {item.qty}</span>
                      </div>
                      <h3 className="font-semibold text-slate-900 group-hover:text-blue-700 line-clamp-2 mt-1">
                        {item.name}
                      </h3>
                      {item.description && (
                        <p className="text-xs text-slate-500 line-clamp-2 mt-1">
                          {item.description}
                        </p>
                      )}
                    </div>
                    <div className="pt-2 border-t border-slate-100 flex items-end justify-between gap-2">
                      <div>
                        <div className="text-base font-bold text-rose-600">
                          {formatVnd(item.sale_price ?? item.price)}
                        </div>
                        {item.sale_price && item.sale_price < item.price && (
                          <div className="text-xs text-slate-400 line-through">
                            {formatVnd(item.price)}
                          </div>
                        )}
                      </div>
                      <span
                        role="button"
                        tabIndex={0}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleAddToCart(item, 1);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            e.stopPropagation();
                            handleAddToCart(item, 1);
                          }
                        }}
                        className="px-2.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition shrink-0"
                      >
                        {addingId === item.id ? "..." : "+ Giỏ"}
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {/* Pagination */}
        {meta && meta.last_page > 1 && (
          <div className="flex items-center justify-center gap-2 pt-2">
            <button
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="px-4 py-2 rounded-xl border border-slate-300 bg-white text-sm font-medium text-slate-700 disabled:opacity-40 hover:bg-slate-50 cursor-pointer disabled:cursor-not-allowed"
            >
              Trang trước
            </button>
            <span className="px-4 py-2 text-sm font-medium text-slate-700">
              Trang {meta.current_page} / {meta.last_page}
            </span>
            <button
              disabled={page >= meta.last_page}
              onClick={() => setPage((p) => Math.min(meta.last_page, p + 1))}
              className="px-4 py-2 rounded-xl border border-slate-300 bg-white text-sm font-medium text-slate-700 disabled:opacity-40 hover:bg-slate-50 cursor-pointer disabled:cursor-not-allowed"
            >
              Trang sau
            </button>
          </div>
        )}
      </section>

      {/* Product Detail Modal */}
      {(detailProduct || loadingDetail) && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setDetailProduct(null)}
        >
          <div
            className="bg-white rounded-3xl max-w-xl w-full p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {loadingDetail || !detailProduct ? (
              <div className="py-12 text-center text-slate-500">
                Đang tải chi tiết sản phẩm...
              </div>
            ) : (
              <>
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <span className="text-xs font-semibold text-blue-600 uppercase">
                      {detailProduct.category?.name} · {detailProduct.brand?.name}
                    </span>
                    <h3 className="text-xl font-bold text-slate-900 mt-0.5">
                      {detailProduct.name}
                    </h3>
                  </div>
                  <button
                    onClick={() => setDetailProduct(null)}
                    className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold cursor-pointer"
                  >
                    ✕
                  </button>
                </div>

                <ProductArtwork product={detailProduct} />

                <div className="flex items-baseline gap-3">
                  <span className="text-2xl font-bold text-rose-600">
                    {formatVnd(detailProduct.sale_price ?? detailProduct.price)}
                  </span>
                  {detailProduct.sale_price &&
                    detailProduct.sale_price < detailProduct.price && (
                      <span className="text-sm text-slate-400 line-through">
                        {formatVnd(detailProduct.price)}
                      </span>
                    )}
                  <span className="ml-auto text-xs px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 font-medium">
                    Còn {detailProduct.qty} sản phẩm
                  </span>
                </div>

                {detailProduct.description && (
                  <p className="text-sm font-medium text-slate-700">
                    {detailProduct.description}
                  </p>
                )}
                {detailProduct.content && (
                  <p className="text-sm text-slate-600 leading-relaxed bg-slate-50 rounded-xl p-3.5">
                    {detailProduct.content}
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-slate-100">
                  <div className="inline-flex items-center border border-slate-300 rounded-xl overflow-hidden bg-slate-50">
                    <button
                      type="button"
                      onClick={() => setDetailQty((q) => Math.max(1, q - 1))}
                      className="w-9 h-9 font-bold text-slate-700 hover:bg-slate-200 cursor-pointer"
                    >
                      −
                    </button>
                    <span className="w-10 text-center text-sm font-semibold">
                      {detailQty}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setDetailQty((q) => Math.min(detailProduct.qty || 1, q + 1))
                      }
                      className="w-9 h-9 font-bold text-slate-700 hover:bg-slate-200 cursor-pointer"
                    >
                      +
                    </button>
                  </div>
                  <button
                    type="button"
                    disabled={addingId === detailProduct.id}
                    onClick={async () => {
                      await handleAddToCart(detailProduct, detailQty);
                      setDetailProduct(null);
                    }}
                    className="flex-1 py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold cursor-pointer disabled:opacity-50"
                  >
                    {addingId === detailProduct.id
                      ? "Đang thêm..."
                      : "Thêm vào giỏ hàng"}
                  </button>
                </div>

                <div className="text-xs text-slate-400">
                  Slug API: <code>GET /api/products/{detailProduct.slug}</code>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
