"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  apiFetch,
  ApiError,
  Brand,
  Category,
  formatVnd,
  getStoredToken,
  notifyCartChanged,
  PaginationMeta,
  Product,
} from "@/lib/api";

interface PaginatedProductsResponse {
  data: Product[];
  meta?: PaginationMeta;
  current_page?: number;
  last_page?: number;
  per_page?: number;
  total?: number;
}

export default function ShopPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);

  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");
  const [selectedBrand, setSelectedBrand] = useState("");
  const [onlyFeatured, setOnlyFeatured] = useState(false);
  const [sortBy, setSortBy] = useState("latest");
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [totalProducts, setTotalProducts] = useState(0);

  const [loading, setLoading] = useState(true);
  const [addingId, setAddingId] = useState<number | null>(null);
  const [toast, setToast] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const showToast = (type: "success" | "error", text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 3000);
  };

  useEffect(() => {
    const fetchFilters = async () => {
      try {
        const [catRes, brandRes] = await Promise.all([
          apiFetch<Category[] | { data: Category[] }>("/categories"),
          apiFetch<Brand[] | { data: Brand[] }>("/brands"),
        ]);
        setCategories(Array.isArray(catRes) ? catRes : catRes.data || []);
        setBrands(Array.isArray(brandRes) ? brandRes : brandRes.data || []);
      } catch (err) {
        console.error("Lỗi tải danh mục/thương hiệu:", err);
      }
    };
    fetchFilters();
  }, []);

  useEffect(() => {
    const fetchProducts = async () => {
      setLoading(true);
      try {
        const params = new URLSearchParams();
        if (search.trim()) params.append("search", search.trim());
        if (selectedCategory) params.append("category_id", selectedCategory);
        if (selectedBrand) params.append("brand_id", selectedBrand);
        if (onlyFeatured) params.append("featured", "1");
        if (sortBy !== "latest") params.append("sort", sortBy);
        params.append("page", String(page));

        const res = await apiFetch<Product[] | PaginatedProductsResponse>(
          `/products?${params.toString()}`
        );

        let list: Product[] = [];
        if (Array.isArray(res)) {
          list = res;
          setLastPage(1);
          setTotalProducts(res.length);
        } else {
          list = res.data || [];
          const meta = res.meta || res;
          setLastPage(meta.last_page || 1);
          setTotalProducts(meta.total ?? list.length);
        }

        // Lọc & sắp xếp bổ sung trên client đảm bảo phản hồi tức thì
        if (search.trim()) {
          const kw = search.toLowerCase();
          list = list.filter((p) => p.name.toLowerCase().includes(kw));
        }
        if (selectedCategory) {
          list = list.filter(
            (p) => String(p.category_id ?? p.category?.id) === selectedCategory
          );
        }
        if (selectedBrand) {
          list = list.filter(
            (p) => String(p.brand_id ?? p.brand?.id) === selectedBrand
          );
        }
        if (onlyFeatured) {
          list = list.filter((p) => Boolean(p.featured));
        }

        if (sortBy === "price_asc") {
          list = [...list].sort(
            (a, b) => Number(a.sale_price ?? a.price) - Number(b.sale_price ?? b.price)
          );
        } else if (sortBy === "price_desc") {
          list = [...list].sort(
            (a, b) => Number(b.sale_price ?? b.price) - Number(a.sale_price ?? a.price)
          );
        }

        setProducts(list);
      } catch (err) {
        console.error("Lỗi tải danh sách sản phẩm:", err);
      } finally {
        setLoading(false);
      }
    };

    const timer = setTimeout(fetchProducts, 250);
    return () => clearTimeout(timer);
  }, [search, selectedCategory, selectedBrand, onlyFeatured, sortBy, page]);

  const handleAddToCart = async (product: Product) => {
    if (!getStoredToken("member")) {
      showToast("error", "Vui lòng đăng nhập tài khoản khách hàng để thêm vào giỏ!");
      return;
    }

    if (product.qty <= 0) {
      showToast("error", "Sản phẩm hiện đã hết hàng.");
      return;
    }

    setAddingId(product.id);
    try {
      await apiFetch("/cart/items", {
        method: "POST",
        auth: "member",
        body: { product_id: product.id, quantity: 1 },
      });
      notifyCartChanged();
      showToast("success", `Đã thêm "${product.name}" vào giỏ hàng!`);
    } catch (err) {
      if (err instanceof ApiError) {
        showToast("error", err.message);
      } else {
        showToast("error", "Không thể thêm sản phẩm vào giỏ hàng.");
      }
    } finally {
      setAddingId(null);
    }
  };

  const resolveThumb = (thumb: string | null, name: string) => {
    if (!thumb) {
      return `https://placehold.co/600x450/e2e8f0/475569?text=${encodeURIComponent(name)}`;
    }
    if (thumb.startsWith("http")) return thumb;
    return `http://127.0.0.1:8000/storage/${thumb.replace(/^\/+/, "")}`;
  };

  const resetFilters = () => {
    setSearch("");
    setSelectedCategory("");
    setSelectedBrand("");
    setOnlyFeatured(false);
    setSortBy("latest");
    setPage(1);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 px-4 py-3 rounded-xl shadow-lg text-sm font-medium text-white ${
            toast.type === "success" ? "bg-emerald-600" : "bg-rose-600"
          }`}
        >
          {toast.text}
        </div>
      )}

      {/* Banner đầu trang Shop */}
      <div className="bg-gradient-to-r from-blue-700 to-indigo-700 rounded-2xl p-6 sm:p-8 text-white mb-8 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-widest text-blue-200 font-semibold mb-1">
              THLTW Store Catalog
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
              Cửa hàng thiết bị công nghệ
            </h1>
            <p className="text-blue-100 text-sm mt-1.5">
              Áp dụng mã{" "}
              <span className="font-mono font-bold bg-white/20 px-2 py-0.5 rounded">
                GIAM50K
              </span>{" "}
              tại bước thanh toán để nhận ưu đãi trực tiếp
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/cart"
              className="px-4 py-2.5 rounded-xl bg-white text-blue-700 font-semibold text-sm hover:bg-blue-50 transition"
            >
              Giỏ hàng của bạn →
            </Link>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        {/* Sidebar Bộ lọc */}
        <aside className="lg:col-span-1">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-5 sticky top-20">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="font-bold text-slate-800">Bộ lọc sản phẩm</h2>
              <button
                type="button"
                onClick={resetFilters}
                className="text-xs font-medium text-blue-600 hover:underline"
              >
                Đặt lại
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                Tìm theo tên
              </label>
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Nhập tên sản phẩm..."
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                Danh mục
              </label>
              <select
                value={selectedCategory}
                onChange={(e) => {
                  setSelectedCategory(e.target.value);
                  setPage(1);
                }}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Tất cả danh mục</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                Thương hiệu
              </label>
              <select
                value={selectedBrand}
                onChange={(e) => {
                  setSelectedBrand(e.target.value);
                  setPage(1);
                }}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Tất cả thương hiệu</option>
                {brands.map((brand) => (
                  <option key={brand.id} value={brand.id}>
                    {brand.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                Sắp xếp
              </label>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="latest">Mới nhất</option>
                <option value="price_asc">Giá: Thấp đến cao</option>
                <option value="price_desc">Giá: Cao đến thấp</option>
              </select>
            </div>

            <label className="flex items-center gap-2.5 pt-1 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={onlyFeatured}
                onChange={(e) => {
                  setOnlyFeatured(e.target.checked);
                  setPage(1);
                }}
                className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
              />
              <span className="text-sm font-medium text-slate-700">
                Chỉ hiện sản phẩm nổi bật
              </span>
            </label>
          </div>
        </aside>

        {/* Lưới danh sách sản phẩm */}
        <section className="lg:col-span-3">
          <div className="flex items-center justify-between mb-4">
            <p className="text-sm text-slate-600">
              Hiển thị{" "}
              <span className="font-bold text-slate-900">{products.length}</span> /{" "}
              {totalProducts} sản phẩm
            </p>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div
                  key={n}
                  className="bg-white rounded-2xl border border-slate-200 p-4 animate-pulse space-y-3"
                >
                  <div className="aspect-[4/3] bg-slate-200 rounded-xl" />
                  <div className="h-4 bg-slate-200 rounded w-1/2" />
                  <div className="h-5 bg-slate-200 rounded w-4/5" />
                  <div className="h-9 bg-slate-200 rounded-xl" />
                </div>
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
              <p className="text-slate-600 font-medium">
                Không tìm thấy sản phẩm nào phù hợp với bộ lọc.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="mt-4 px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-medium hover:bg-blue-700"
              >
                Xóa bộ lọc
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {products.map((product) => {
                  const hasSale =
                    product.sale_price !== null &&
                    Number(product.sale_price) > 0 &&
                    Number(product.sale_price) < Number(product.price);
                  const outOfStock = product.qty <= 0;

                  return (
                    <div
                      key={product.id}
                      className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-md transition flex flex-col"
                    >
                      <div className="aspect-[4/3] bg-slate-100 relative overflow-hidden">
                        <img
                          src={resolveThumb(product.thumb, product.name)}
                          alt={product.name}
                          className="w-full h-full object-cover hover:scale-105 transition duration-300"
                        />
                        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                          {hasSale && (
                            <span className="bg-rose-600 text-white text-xs font-bold px-2.5 py-1 rounded-lg shadow-sm">
                              Giảm giá
                            </span>
                          )}
                          {product.featured && (
                            <span className="bg-amber-500 text-white text-xs font-bold px-2.5 py-1 rounded-lg shadow-sm">
                              Nổi bật
                            </span>
                          )}
                        </div>
                        {outOfStock && (
                          <div className="absolute inset-0 bg-slate-900/50 flex items-center justify-center">
                            <span className="bg-white text-slate-900 text-xs font-bold px-3 py-1.5 rounded-lg">
                              Hết hàng
                            </span>
                          </div>
                        )}
                      </div>

                      <div className="p-4 flex-1 flex flex-col">
                        <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
                          <span>{product.category?.name || "Danh mục"}</span>
                          {product.brand?.name && (
                            <span className="font-semibold text-blue-600">
                              {product.brand.name}
                            </span>
                          )}
                        </div>

                        <h3 className="font-semibold text-slate-900 line-clamp-2 mb-1">
                          {product.name}
                        </h3>

                        {product.description && (
                          <p className="text-xs text-slate-500 line-clamp-2 mb-3">
                            {product.description}
                          </p>
                        )}

                        <div className="mt-auto pt-3 border-t border-slate-100">
                          <div className="flex items-center justify-between mb-3">
                            {hasSale ? (
                              <div className="flex items-baseline gap-2">
                                <span className="text-base font-bold text-rose-600">
                                  {formatVnd(Number(product.sale_price))}
                                </span>
                                <span className="text-xs text-slate-400 line-through">
                                  {formatVnd(Number(product.price))}
                                </span>
                              </div>
                            ) : (
                              <span className="text-base font-bold text-slate-900">
                                {formatVnd(Number(product.price))}
                              </span>
                            )}
                            <span className="text-xs text-slate-400">
                              Kho: {product.qty}
                            </span>
                          </div>

                          <button
                            type="button"
                            disabled={addingId === product.id || outOfStock}
                            onClick={() => handleAddToCart(product)}
                            className="w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white text-sm font-semibold transition"
                          >
                            {outOfStock
                              ? "Tạm hết hàng"
                              : addingId === product.id
                              ? "Đang thêm..."
                              : "+ Thêm vào giỏ hàng"}
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Phân trang */}
              {lastPage > 1 && (
                <div className="mt-8 flex items-center justify-center gap-2">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-sm font-medium text-slate-700 disabled:opacity-40 hover:bg-slate-50"
                  >
                    ← Trước
                  </button>
                  <span className="px-4 py-2 text-sm font-semibold text-slate-700">
                    Trang {page} / {lastPage}
                  </span>
                  <button
                    type="button"
                    disabled={page >= lastPage}
                    onClick={() => setPage((p) => Math.min(lastPage, p + 1))}
                    className="px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-sm font-medium text-slate-700 disabled:opacity-40 hover:bg-slate-50"
                  >
                    Sau →
                  </button>
                </div>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  );
}