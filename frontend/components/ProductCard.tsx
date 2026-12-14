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
      <div className="group bg-white rounded-3xl border border-zinc-200/80 p-4 hover:border-zinc-400 hover:shadow-[0_18px_40px_-15px_rgba(17,17,20,0.12)] transition duration-300 flex flex-col sm:flex-row gap-5">
        <Link
          href={`/products/${product.slug}`}
          className="relative sm:w-56 shrink-0 block"
        >
          <ProductArtwork
            name={product.name}
            thumb={product.thumb}
            categorySlug={product.category?.slug}
            brandName={product.brand?.name}
            className="h-48 sm:h-full"
          />
          {discount > 0 && (
            <span className="absolute top-3 left-3 px-2.5 py-0.5 rounded-full bg-rose-600 text-white text-xs font-extrabold shadow-sm">
              -{discount}%
            </span>
          )}
          {product.featured && (
            <span className="absolute top-3 right-3 px-2.5 py-0.5 rounded-full bg-amber-400 text-zinc-950 text-[11px] font-extrabold">
              ★ HOT
            </span>
          )}
        </Link>

        <div className="flex-1 flex flex-col justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              {product.category?.name && (
                <span className="text-rose-600 font-bold uppercase tracking-wider text-[11px]">
                  {product.category.name}
                </span>
              )}
              {product.brand?.name && (
                <>
                  <span className="text-zinc-300">•</span>
                  <span className="text-zinc-500 font-semibold">
                    {product.brand.name}
                  </span>
                </>
              )}
              <span className="ml-auto text-xs font-semibold">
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
              className="block mt-1.5 text-lg font-extrabold text-zinc-950 group-hover:text-rose-600 transition tracking-tight"
            >
              {product.name}
            </Link>

            {product.description && (
              <p className="text-sm text-zinc-500 mt-1.5 line-clamp-2 leading-relaxed">
                {product.description}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-zinc-100">
            <div>
              <div className="text-xl font-black text-rose-600 tabular-nums">
                {formatVnd(effectivePrice)}
              </div>
              {discount > 0 && (
                <div className="flex items-center gap-2 text-xs">
                  <span className="text-zinc-400 line-through tabular-nums">
                    {formatVnd(product.price)}
                  </span>
                  <span className="text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded-full">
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
                  className="px-4 py-2 rounded-full border border-zinc-200 text-zinc-700 hover:border-zinc-900 text-xs font-bold transition cursor-pointer"
                >
                  Xem nhanh
                </button>
              )}
              <button
                type="button"
                disabled={outOfStock || adding}
                onClick={() => onAddToCart(product)}
                className="px-5 py-2 rounded-full bg-zinc-950 hover:bg-rose-600 text-white text-xs font-bold shadow-xs disabled:opacity-50 disabled:cursor-not-allowed transition cursor-pointer"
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
    <div className="group bg-white rounded-3xl border border-zinc-200/80 p-3.5 hover:border-zinc-400 hover:-translate-y-1 hover:shadow-[0_18px_40px_-15px_rgba(17,17,20,0.12)] transition duration-300 flex flex-col">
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
          <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-rose-600 text-white text-[11px] font-extrabold shadow-sm">
            -{discount}%
          </span>
        )}
        {product.featured && (
          <span className="absolute top-2.5 right-2.5 px-2.5 py-0.5 rounded-full bg-amber-400 text-zinc-950 text-[10px] font-extrabold shadow-xs tracking-wide">
            ★ NỔI BẬT
          </span>
        )}
        {onQuickView && !outOfStock && (
          <button
            type="button"
            onClick={() => onQuickView(product)}
            title="Xem nhanh sản phẩm"
            className="absolute bottom-2.5 right-2.5 opacity-0 group-hover:opacity-100 translate-y-1 group-hover:translate-y-0 px-3 py-1 rounded-full bg-white/95 hover:bg-zinc-950 hover:text-white text-zinc-900 text-[11px] font-bold shadow-md backdrop-blur transition duration-200 cursor-pointer"
          >
            Xem nhanh
          </button>
        )}
        {outOfStock && (
          <div className="absolute inset-0 rounded-2xl bg-zinc-950/55 backdrop-blur-[1px] flex items-center justify-center">
            <span className="px-3.5 py-1 rounded-full bg-white text-zinc-950 text-xs font-extrabold shadow">
              Tạm hết hàng
            </span>
          </div>
        )}
      </div>

      <div className="pt-3.5 px-0.5 flex-1 flex flex-col justify-between gap-3">
        <div>
          <div className="flex items-center justify-between gap-2 text-[11px]">
            <span className="text-rose-600 font-bold uppercase tracking-wider truncate">
              {product.category?.name || "Công nghệ"}
            </span>
            <span
              className={`shrink-0 font-semibold ${
                outOfStock
                  ? "text-rose-500"
                  : lowStock
                  ? "text-amber-600"
                  : "text-zinc-400"
              }`}
            >
              {outOfStock ? "Hết hàng" : `Còn ${product.qty}`}
            </span>
          </div>

          <Link
            href={`/products/${product.slug}`}
            className="block font-extrabold text-zinc-950 group-hover:text-rose-600 line-clamp-2 mt-1 leading-snug text-[15px] tracking-tight transition"
          >
            {product.name}
          </Link>

          {product.description && (
            <p className="text-xs text-zinc-500 line-clamp-2 mt-1 leading-relaxed">
              {product.description}
            </p>
          )}
        </div>

        <div className="pt-3 border-t border-zinc-100 space-y-2.5">
          <div className="flex items-baseline justify-between gap-2">
            <div>
              <div className="text-lg font-black text-rose-600 tabular-nums leading-tight">
                {formatVnd(effectivePrice)}
              </div>
              {discount > 0 ? (
                <div className="text-xs text-zinc-400 line-through tabular-nums">
                  {formatVnd(product.price)}
                </div>
              ) : (
                <div className="text-[11px] text-emerald-700 font-semibold">
                  Chính hãng VN/A · Trả góp 0%
                </div>
              )}
            </div>
            <div className="flex items-center gap-0.5 text-[11px] font-bold text-amber-500 shrink-0">
              <span>★</span>
              <span className="text-zinc-600">4.9</span>
            </div>
          </div>

          <button
            type="button"
            disabled={outOfStock || adding}
            onClick={() => onAddToCart(product)}
            className="w-full py-2.5 px-3 rounded-full bg-zinc-950 hover:bg-rose-600 text-white text-xs font-bold shadow-xs disabled:bg-zinc-200 disabled:text-zinc-500 disabled:cursor-not-allowed transition cursor-pointer flex items-center justify-center gap-1.5"
          >
            {outOfStock
              ? "Tạm hết hàng"
              : adding
              ? "Đang thêm..."
              : "+ Thêm vào giỏ hàng"}
          </button>
        </div>
      </div>
    </div>
  );
}
