"use client";

import Link from "next/link";
import {
  formatVnd,
  getDiscountPercent,
  getEffectivePrice,
  Product,
} from "@/lib/api";
import ProductArtwork from "@/components/ProductArtwork";

interface ProductCardProps {
  product: Product;
  layout?: "grid" | "list";
  adding?: boolean;
  onAddToCart: (product: Product) => void;
  onQuickView?: (product: Product) => void;
}

export default function ProductCard({
  product,
  layout = "grid",
  adding = false,
  onAddToCart,
  onQuickView,
}: ProductCardProps) {
  const discount = getDiscountPercent(product.price, product.sale_price);
  const effectivePrice = getEffectivePrice(product.price, product.sale_price);
  const outOfStock = product.qty <= 0;
  const lowStock = product.qty > 0 && product.qty <= 5;

  if (layout === "list") {
    return (
      <div className="group bg-white rounded-2xl border border-slate-200/90 p-4 hover:border-blue-300 hover:shadow-md transition flex flex-col sm:flex-row gap-5">
        <Link
          href={`/products/${product.slug}`}
          className="relative sm:w-52 shrink-0 block"
        >
          <ProductArtwork
            name={product.name}
            thumb={product.thumb}
            categorySlug={product.category?.slug}
            brandName={product.brand?.name}
            className="h-44 sm:h-full"
          />
          {discount > 0 && (
            <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-lg bg-rose-600 text-white text-xs font-bold shadow">
              -{discount}%
            </span>
          )}
          {product.featured && (
            <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-lg bg-amber-400 text-slate-900 text-[11px] font-bold">
              Nổi bật
            </span>
          )}
        </Link>

        <div className="flex-1 flex flex-col justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              {product.category?.name && (
                <span className="text-blue-600 font-semibold">
                  {product.category.name}
                </span>
              )}
              {product.brand?.name && (
                <>
                  <span className="text-slate-300">•</span>
                  <span className="text-slate-500 font-medium">
                    {product.brand.name}
                  </span>
                </>
              )}
              <span className="ml-auto text-xs font-medium">
                {outOfStock ? (
                  <span className="text-rose-600">Hết hàng</span>
                ) : lowStock ? (
                  <span className="text-amber-600">Chỉ còn {product.qty}</span>
                ) : (
                  <span className="text-emerald-600">Còn {product.qty} sp</span>
                )}
              </span>
            </div>

            <Link
              href={`/products/${product.slug}`}
              className="block mt-1.5 text-lg font-bold text-slate-900 group-hover:text-blue-700 transition"
            >
              {product.name}
            </Link>

            {product.description && (
              <p className="text-sm text-slate-500 mt-1.5 line-clamp-2 leading-relaxed">
                {product.description}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100">
            <div>
              <div className="text-xl font-bold text-rose-600">
                {formatVnd(effectivePrice)}
              </div>
              {discount > 0 && (
                <div className="flex items-center gap-2 text-xs">
                  <span className="text-slate-400 line-through">
                    {formatVnd(product.price)}
                  </span>
                  <span className="text-emerald-600 font-semibold">
                    Tiết kiệm {formatVnd(product.price - effectivePrice)}
                  </span>
                </div>
              )}
            </div>

            <div className="flex items-center gap-2">
              {onQuickView && (
                <button
                  type="button"
                  onClick={() => onQuickView(product)}
                  className="px-3.5 py-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-semibold transition cursor-pointer"
                >
                  Xem nhanh
                </button>
              )}
              <button
                type="button"
                disabled={outOfStock || adding}
                onClick={() => onAddToCart(product)}
                className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-xs disabled:opacity-50 disabled:cursor-not-allowed transition cursor-pointer"
              >
                {outOfStock
                  ? "Hết hàng"
                  : adding
                  ? "Đang thêm..."
                  : "+ Thêm vào giỏ"}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="group bg-white rounded-2xl border border-slate-200/90 p-3.5 hover:border-blue-300 hover:shadow-lg hover:-translate-y-0.5 transition duration-200 flex flex-col">
      <div className="relative">
        <Link href={`/products/${product.slug}`} className="block">
          <ProductArtwork
            name={product.name}
            thumb={product.thumb}
            categorySlug={product.category?.slug}
            brandName={product.brand?.name}
          />
        </Link>

        {discount > 0 && (
          <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-lg bg-rose-600 text-white text-xs font-bold shadow">
            -{discount}%
          </span>
        )}
        {product.featured && (
          <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-lg bg-amber-400 text-slate-900 text-[11px] font-bold shadow-xs">
            ★ Nổi bật
          </span>
        )}
        {outOfStock && (
          <div className="absolute inset-0 rounded-2xl bg-slate-900/50 backdrop-blur-[1px] flex items-center justify-center">
            <span className="px-3 py-1 rounded-full bg-white text-slate-900 text-xs font-bold shadow">
              Tạm hết hàng
            </span>
          </div>
        )}
      </div>

      <div className="pt-3.5 flex-1 flex flex-col justify-between gap-2.5">
        <div>
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="text-blue-600 font-semibold truncate">
              {product.category?.name || "Công nghệ"}
            </span>
            <span
              className={`shrink-0 font-medium ${
                outOfStock
                  ? "text-rose-500"
                  : lowStock
                  ? "text-amber-600"
                  : "text-slate-400"
              }`}
            >
              {outOfStock ? "Hết hàng" : `Kho: ${product.qty}`}
            </span>
          </div>

          <Link
            href={`/products/${product.slug}`}
            className="block font-bold text-slate-900 group-hover:text-blue-700 line-clamp-2 mt-1 leading-snug transition"
          >
            {product.name}
          </Link>

          {product.description && (
            <p className="text-xs text-slate-500 line-clamp-2 mt-1 leading-relaxed">
              {product.description}
            </p>
          )}
        </div>

        <div className="pt-2.5 border-t border-slate-100 space-y-2.5">
          <div className="flex items-baseline justify-between gap-2">
            <div>
              <div className="text-base font-extrabold text-rose-600">
                {formatVnd(effectivePrice)}
              </div>
              {discount > 0 ? (
                <div className="text-xs text-slate-400 line-through">
                  {formatVnd(product.price)}
                </div>
              ) : (
                <div className="text-[11px] text-emerald-600 font-medium">
                  Chính hãng VN/A
                </div>
              )}
            </div>
            {onQuickView && (
              <button
                type="button"
                onClick={() => onQuickView(product)}
                title="Xem nhanh sản phẩm"
                className="p-2 rounded-xl border border-slate-200 text-slate-500 hover:text-blue-600 hover:border-blue-200 hover:bg-blue-50/60 transition cursor-pointer"
              >
                <svg
                  className="w-4 h-4"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" />
                  <circle cx="12" cy="12" r="3" />
                </svg>
              </button>
            )}
          </div>

          <button
            type="button"
            disabled={outOfStock || adding}
            onClick={() => onAddToCart(product)}
            className="w-full py-2 px-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-xs disabled:bg-slate-200 disabled:text-slate-500 disabled:cursor-not-allowed transition cursor-pointer flex items-center justify-center gap-1.5"
          >
            {outOfStock ? (
              "Tạm hết hàng"
            ) : adding ? (
              "Đang thêm..."
            ) : (
              <>
                <span>+ Thêm vào giỏ</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
