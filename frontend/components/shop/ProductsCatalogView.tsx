"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ApiError,
  apiFetch,
  Brand,
  Category,
  getStoredToken,
  notifyCartChanged,
  PaginationMeta,
  Product,
} from "@/lib/api";
import { subscribeStoreSync } from "@/lib/sync";
import ProductCard from "@/components/ProductCard";
import ProductQuickViewModal from "@/components/ProductQuickViewModal";

const PRICE_PRESETS = [
  { label: "Tất cả mức giá", value: "", min: "", max: "" },
  { label: "Dưới 5 triệu", value: "0-5000000", min: "0", max: "5000000" },
  {
    label: "5 – 20 triệu",
    value: "5000000-20000000",
    min: "5000000",
    max: "20000000",
  },
  { label: "Trên 20 triệu", value: "20000000-", min: "20000000", max: "" },
];

const SORT_OPTIONS = [
  { value: "latest", label: "Mới nhất" },
  { value: "featured", label: "Nổi bật nhất" },
  { value: "price_asc", label: "Giá tăng dần" },
  { value: "price_desc", label: "Giá giảm dần" },
  { value: "discount", label: "Giảm giá nhiều nhất" },
];

export default function ProductsCatalogView({
  basePath = "/products",
}: {
  basePath?: string;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);

  // Read URL params (supports both doc's ?q= / ?price= / ?sale=1 and ?keyword= / ?min_price= / ?on_sale=1)
  const initialQ = searchParams.get("q") || searchParams.get("keyword") || "";
  const initialCategory = searchParams.get("category") || "all";
  const initialBrand = searchParams.get("brand") || "all";
  const initialPriceParam = searchParams.get("price") || "";
  const [parsedMin, parsedMax] = initialPriceParam.includes("-")
    ? initialPriceParam.split("-", 2)
    : ["", ""];
  const initialMin = searchParams.get("min_price") || parsedMin || "";
  const initialMax = searchParams.get("max_price") || parsedMax || "";
  const initialSort = searchParams.get("sort") || "latest";
  const initialSale =
    searchParams.get("sale") === "1" || searchParams.get("on_sale") === "1";
  const initialInStock = searchParams.get("in_stock") === "1";
  const initialFeatured = searchParams.get("featured") === "1";
  const initialPage = Number(searchParams.get("page") || "1") || 1;

  const [keyword, setKeyword] = useState(initialQ);
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [selectedBrand, setSelectedBrand] = useState(initialBrand);
  const [minPrice, setMinPrice] = useState(initialMin);
  const [maxPrice, setMaxPrice] = useState(initialMax);
  const [sort, setSort] = useState(initialSort);
  const [onSale, setOnSale] = useState(initialSale);
  const [inStock, setInStock] = useState(initialInStock);
  const [featuredOnly, setFeaturedOnly] = useState(initialFeatured);
  const [page, setPage] = useState(initialPage);
  const [layout, setLayout] = useState<"grid" | "list">("grid");
  const [showMobileFilter, setShowMobileFilter] = useState(false);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [addingId, setAddingId] = useState<number | null>(null);
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);
  const [syncVersion, setSyncVersion] = useState(0);
  const [cartNotice, setCartNotice] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Sync local state when URL changes externally (Header search / category bar)
  useEffect(() => {
    const q = searchParams.get("q") || searchParams.get("keyword") || "";
    const cat = searchParams.get("category") || "all";
    const br = searchParams.get("brand") || "all";
    const pr = searchParams.get("price") || "";
    const [pMin, pMax] = pr.includes("-") ? pr.split("-", 2) : ["", ""];
    setKeyword(q);
    setSelectedCategory(cat);
    setSelectedBrand(br);
    setMinPrice(searchParams.get("min_price") || pMin || "");
    setMaxPrice(searchParams.get("max_price") || pMax || "");
    setSort(searchParams.get("sort") || "latest");
    setOnSale(
      searchParams.get("sale") === "1" || searchParams.get("on_sale") === "1"
    );
    setInStock(searchParams.get("in_stock") === "1");
    setFeaturedOnly(searchParams.get("featured") === "1");
    setPage(Number(searchParams.get("page") || "1") || 1);
  }, [searchParams]);

  // Đồng bộ bộ lọc lên URL
  const syncUrl = useCallback(
    (overrides?: {
      q?: string;
      category?: string;
      brand?: string;
      min_price?: string;
      max_price?: string;
      sort?: string;
      sale?: boolean;
      in_stock?: boolean;
      featured?: boolean;
      page?: number;
    }) => {
      const nextQ = overrides?.q ?? keyword;
      const nextCat = overrides?.category ?? selectedCategory;
      const nextBr = overrides?.brand ?? selectedBrand;
      const nextMin = overrides?.min_price ?? minPrice;
      const nextMax = overrides?.max_price ?? maxPrice;
      const nextSort = overrides?.sort ?? sort;
      const nextSale = overrides?.sale ?? onSale;
      const nextStock = overrides?.in_stock ?? inStock;
      const nextFeat = overrides?.featured ?? featuredOnly;
      const nextPage = overrides?.page ?? page;

      const params = new URLSearchParams();
      if (nextQ.trim()) params.set("q", nextQ.trim());
      if (nextCat !== "all") params.set("category", nextCat);
      if (nextBr !== "all") params.set("brand", nextBr);
      if (nextMin || nextMax) params.set("price", `${nextMin}-${nextMax}`);
      if (nextSale) params.set("sale", "1");
      if (nextStock) params.set("in_stock", "1");
      if (nextFeat) params.set("featured", "1");
      if (nextSort && nextSort !== "latest") params.set("sort", nextSort);
      if (nextPage > 1) params.set("page", String(nextPage));

      const qs = params.toString();
      router.replace(qs ? `${basePath}?${qs}` : basePath, { scroll: false });
    },
    [
      router,
      basePath,
      keyword,
      selectedCategory,
      selectedBrand,
      minPrice,
      maxPrice,
      sort,
      onSale,
      inStock,
      featuredOnly,
      page,
    ]
  );

  const loadMeta = useCallback(async () => {
    try {
      const [catRes, brandRes] = await Promise.all([
        apiFetch<{ data: Category[] }>("/categories"),
        apiFetch<{ data: Brand[] }>("/brands?per_page=50"),
      ]);
      setCategories(catRes.data || []);
      setBrands(brandRes.data || []);
    } catch {
      // handled in product load
    }
  }, []);

  useEffect(() => {
    loadMeta();
  }, [loadMeta, syncVersion]);

  useEffect(() => {
    const unsub = subscribeStoreSync((evt) => {
      if (evt.source === "admin") setSyncVersion((v) => v + 1);
    });
    return () => unsub();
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
          sort,
        });
        if (keyword.trim()) params.set("q", keyword.trim());
        if (selectedCategory !== "all") params.set("category", selectedCategory);
        if (selectedBrand !== "all") params.set("brand", selectedBrand);
        if (minPrice.trim()) params.set("min_price", minPrice.trim());
        if (maxPrice.trim()) params.set("max_price", maxPrice.trim());
        if (onSale) params.set("sale", "1");
        if (inStock) params.set("in_stock", "1");
        if (featuredOnly) params.set("featured", "1");

        const res = await apiFetch<{ data: Product[]; meta: PaginationMeta }>(
          `/products?${params.toString()}`
        );
        if (!active) return;
        setProducts(res.data || []);
        setMeta(res.meta || null);
      } catch (e) {
        if (active) {
          setError(
            e instanceof Error ? e.message : "Không thể tải danh sách sản phẩm."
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
  }, [
    page,
    keyword,
    selectedCategory,
    selectedBrand,
    minPrice,
    maxPrice,
    sort,
    onSale,
    inStock,
    featuredOnly,
    syncVersion,
  ]);

  const flatCategories = useMemo(() => {
    const list: { slug: string; name: string; isChild?: boolean }[] = [];
    for (const c of categories) {
      list.push({ slug: c.slug, name: c.name });
      for (const child of c.children || []) {
        list.push({ slug: child.slug, name: child.name, isChild: true });
      }
    }
    return list;
  }, [categories]);

  const activeCategoryName = useMemo(() => {
    return flatCategories.find((c) => c.slug === selectedCategory)?.name;
  }, [flatCategories, selectedCategory]);

  const pageTitle = keyword.trim()
    ? `Kết quả cho "${keyword.trim()}"`
    : activeCategoryName || "Tất cả sản phẩm";

  const hasActiveFilters =
    keyword.trim() !== "" ||
    selectedCategory !== "all" ||
    selectedBrand !== "all" ||
    minPrice !== "" ||
    maxPrice !== "" ||
    onSale ||
    inStock ||
    featuredOnly;

  function resetAllFilters() {
    setKeyword("");
    setSelectedCategory("all");
    setSelectedBrand("all");
    setMinPrice("");
    setMaxPrice("");
    setSort("latest");
    setOnSale(false);
    setInStock(false);
    setFeaturedOnly(false);
    setPage(1);
    router.replace(basePath);
  }

  async function handleAddToCart(product: Product, quantity = 1) {
    if (!getStoredToken("member")) {
      router.push(`/login?redirect=${encodeURIComponent(basePath)}`);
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

  const filterSidebar = (
    <div className="space-y-5">
      {/* Search */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2.5">
        <label className="text-xs font-bold text-slate-800 uppercase tracking-wide block">
          Tìm kiếm
        </label>
        <input
          type="text"
          value={keyword}
          onChange={(e) => {
            setKeyword(e.target.value);
            setPage(1);
            syncUrl({ q: e.target.value, page: 1 });
          }}
          placeholder="Tên sản phẩm, dòng máy..."
          className="input"
        />
      </div>

      {/* Category Tree */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2.5">
        <div className="text-xs font-bold text-slate-800 uppercase tracking-wide">
          Danh mục
        </div>
        <div className="space-y-1">
          <button
            type="button"
            onClick={() => {
              setSelectedCategory("all");
              setPage(1);
              syncUrl({ category: "all", page: 1 });
            }}
            className={`w-full text-left px-3 py-2 rounded-xl text-sm font-semibold transition cursor-pointer ${
              selectedCategory === "all"
                ? "bg-brand text-white"
                : "text-slate-700 hover:bg-slate-100"
            }`}
          >
            Tất cả danh mục
          </button>
          {flatCategories.map((cat) => (
            <button
              key={cat.slug}
              type="button"
              onClick={() => {
                setSelectedCategory(cat.slug);
                setPage(1);
                syncUrl({ category: cat.slug, page: 1 });
              }}
              className={`w-full text-left py-1.5 rounded-xl text-sm transition cursor-pointer ${
                cat.isChild ? "pl-6 pr-3 text-xs" : "px-3 font-semibold"
              } ${
                selectedCategory === cat.slug
                  ? "bg-blue-50 text-brand font-bold"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              {cat.isChild ? `↳ ${cat.name}` : cat.name}
            </button>
          ))}
        </div>
      </div>

      {/* Brands */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2.5">
        <div className="text-xs font-bold text-slate-800 uppercase tracking-wide">
          Thương hiệu
        </div>
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => {
              setSelectedBrand("all");
              setPage(1);
              syncUrl({ brand: "all", page: 1 });
            }}
            className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition cursor-pointer ${
              selectedBrand === "all"
                ? "bg-slate-900 text-white"
                : "bg-slate-100 text-slate-700 hover:bg-slate-200"
            }`}
          >
            Tất cả
          </button>
          {brands.map((b) => (
            <button
              key={b.id}
              type="button"
              onClick={() => {
                setSelectedBrand(b.slug);
                setPage(1);
                syncUrl({ brand: b.slug, page: 1 });
              }}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition cursor-pointer ${
                selectedBrand === b.slug
                  ? "bg-slate-900 text-white"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
            >
              {b.name}
            </button>
          ))}
        </div>
      </div>

      {/* Price Range */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
        <div className="text-xs font-bold text-slate-800 uppercase tracking-wide">
          Mức giá
        </div>
        <div className="space-y-1">
          {PRICE_PRESETS.map((preset) => {
            const active = minPrice === preset.min && maxPrice === preset.max;
            return (
              <button
                key={preset.label}
                type="button"
                onClick={() => {
                  setMinPrice(preset.min);
                  setMaxPrice(preset.max);
                  setPage(1);
                  syncUrl({
                    min_price: preset.min,
                    max_price: preset.max,
                    page: 1,
                  });
                }}
                className={`w-full text-left px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                  active
                    ? "bg-blue-50 text-brand border border-blue-200"
                    : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
        <div className="grid grid-cols-2 gap-2 pt-1">
          <input
            type="number"
            min={0}
            step={500000}
            value={minPrice}
            onChange={(e) => {
              setMinPrice(e.target.value);
              setPage(1);
              syncUrl({ min_price: e.target.value, page: 1 });
            }}
            placeholder="Từ (₫)"
            className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs"
          />
          <input
            type="number"
            min={0}
            step={500000}
            value={maxPrice}
            onChange={(e) => {
              setMaxPrice(e.target.value);
              setPage(1);
              syncUrl({ max_price: e.target.value, page: 1 });
            }}
            placeholder="Đến (₫)"
            className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs"
          />
        </div>
      </div>

      {/* Bộ lọc nhanh */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2.5">
        <div className="text-xs font-bold text-slate-800 uppercase tracking-wide">
          Tùy chọn lọc
        </div>
        <label className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer font-medium">
          <input
            type="checkbox"
            name="sale"
            value="1"
            checked={onSale}
            onChange={(e) => {
              setOnSale(e.target.checked);
              setPage(1);
              syncUrl({ sale: e.target.checked, page: 1 });
            }}
            className="w-4 h-4 accent-brand rounded"
          />
          <span>Chỉ hiện sản phẩm đang giảm giá</span>
        </label>
        <label className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
          <input
            type="checkbox"
            checked={inStock}
            onChange={(e) => {
              setInStock(e.target.checked);
              setPage(1);
              syncUrl({ in_stock: e.target.checked, page: 1 });
            }}
            className="w-4 h-4 accent-brand rounded"
          />
          <span>Chỉ sản phẩm còn hàng</span>
        </label>
        <label className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
          <input
            type="checkbox"
            checked={featuredOnly}
            onChange={(e) => {
              setFeaturedOnly(e.target.checked);
              setPage(1);
              syncUrl({ featured: e.target.checked, page: 1 });
            }}
            className="w-4 h-4 accent-brand rounded"
          />
          <span>Chỉ sản phẩm nổi bật ★</span>
        </label>
      </div>

      {hasActiveFilters && (
        <button
          type="button"
          onClick={resetAllFilters}
          className="w-full py-2.5 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold transition cursor-pointer"
        >
          ✕ Xóa lọc
        </button>
      )}
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <nav className="text-xs text-slate-500 flex items-center gap-1.5 mb-1.5">
            <Link href="/" className="hover:text-brand">
              Trang chủ
            </Link>
            <span>/</span>
            <span className="font-semibold text-slate-800">Sản phẩm</span>
          </nav>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            {pageTitle}
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            {meta
              ? `Tìm thấy ${meta.total} sản phẩm phù hợp`
              : "Khám phá toàn bộ sản phẩm công nghệ chính hãng"}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowMobileFilter((v) => !v)}
          className="lg:hidden self-start btn-outline"
        >
          {showMobileFilter ? "Ẩn bộ lọc" : "⚙️ Bộ lọc sản phẩm"}
        </button>
      </div>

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
              className="px-3 py-1 rounded-lg bg-white text-emerald-700 text-xs font-bold"
            >
              Xem giỏ
            </Link>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <aside
          className={`lg:col-span-3 ${
            showMobileFilter ? "block" : "hidden lg:block"
          }`}
        >
          {filterSidebar}
        </aside>

        <div className="lg:col-span-9 space-y-5">
          {/* Toolbar */}
          <div className="bg-white rounded-2xl border border-slate-200 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="text-sm text-slate-600">
              Hiển thị{" "}
              <strong className="text-slate-900">{products.length}</strong> /{" "}
              <strong className="text-slate-900">{meta?.total ?? 0}</strong> sản
              phẩm
            </div>

            <div className="flex items-center gap-2.5">
              <label className="text-xs font-semibold text-slate-500 hidden sm:inline">
                Sắp xếp:
              </label>
              <select
                value={sort}
                onChange={(e) => {
                  setSort(e.target.value);
                  setPage(1);
                  syncUrl({ sort: e.target.value, page: 1 });
                }}
                className="px-3 py-1.5 rounded-xl border border-slate-300 bg-white text-xs sm:text-sm font-medium text-slate-800"
              >
                {SORT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>

              <div className="hidden sm:flex items-center border border-slate-200 rounded-xl p-0.5 bg-slate-50">
                <button
                  type="button"
                  onClick={() => setLayout("grid")}
                  title="Dạng lưới"
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                    layout === "grid"
                      ? "bg-white text-brand shadow-xs"
                      : "text-slate-500"
                  }`}
                >
                  ⊞
                </button>
                <button
                  type="button"
                  onClick={() => setLayout("list")}
                  title="Dạng danh sách"
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                    layout === "list"
                      ? "bg-white text-brand shadow-xs"
                      : "text-slate-500"
                  }`}
                >
                  ☰
                </button>
              </div>
            </div>
          </div>

          {error && (
            <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
              {error}
            </div>
          )}

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
              {Array.from({ length: 6 }).map((_, i) => (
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
              <div className="text-5xl">🔍</div>
              <h2 className="text-lg font-bold text-slate-900">
                Không có sản phẩm phù hợp
              </h2>
              <p className="text-sm text-slate-500">
                Hãy thử thay đổi từ khóa hoặc xóa bớt bộ lọc hiện tại.
              </p>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="btn"
                >
                  Xóa lọc
                </button>
              )}
            </div>
          ) : layout === "list" ? (
            <div className="space-y-4">
              {products.map((item) => (
                <ProductCard
                  key={item.id}
                  product={item}
                  layout="list"
                  adding={addingId === item.id}
                  onAddToCart={(p) => handleAddToCart(p, 1)}
                  onQuickView={(p) => setQuickViewProduct(p)}
                />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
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

          {/* Pagination preserving all filter params on URL */}
          {meta && meta.last_page > 1 && (
            <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => {
                  const next = Math.max(1, page - 1);
                  setPage(next);
                  syncUrl({ page: next });
                }}
                className="btn-outline"
              >
                « Trước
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
                    className={`w-10 h-10 rounded-xl text-sm font-bold transition cursor-pointer ${
                      p === meta.current_page
                        ? "bg-brand text-white shadow-xs"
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
                className="btn-outline"
              >
                Sau »
              </button>
            </div>
          )}
        </div>
      </div>

      <ProductQuickViewModal
        product={quickViewProduct}
        adding={quickViewProduct ? addingId === quickViewProduct.id : false}
        onClose={() => setQuickViewProduct(null)}
        onAddToCart={handleAddToCart}
      />
    </div>
  );
}
