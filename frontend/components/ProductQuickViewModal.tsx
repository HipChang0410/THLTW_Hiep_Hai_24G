"use client";

import Link from "next/link";
import { useState } from "react";
import {
  formatVnd,
  getDiscountPercent,
  getEffectivePrice,
  Product,
} from "@/lib/api";
import ProductArtwork from "@/components/ProductArtwork";

interface Props {
  product: Product | null;
  adding?: boolean;
  onClose: () => void;
  onAddToCart: (product: Product, quantity: number) => Promise<void> | void;
}

export default function ProductQuickViewModal({
  product,
  adding = false,
  onClose,
  onAddToCart,
}: Props) {
  const [qty, setQty] = useState(1);

  if (!product) return null;

  const discount = getDiscountPercent(product.price, product.sale_price);
  const effectivePrice = getEffectivePrice(product.price, product.sale_price);
  const outOfStock = product.qty <= 0;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-3xl max-w-2xl w-full p-6 shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-blue-600">
              <span>{product.category?.name || "Sản phẩm"}</span>
              {product.brand?.name && (
                <>
                  <span className="text-slate-300">•</span>
                  <span className="text-slate-600">{product.brand.name}</span>
                </>
              )}
            </div>
            <h3 className="text-xl font-extrabold text-slate-900 mt-1">
              {product.name}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold flex items-center justify-center cursor-pointer shrink-0"
          >
            ✕
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 items-start">
          <div className="relative">
            <ProductArtwork
              name={product.name}
              thumb={product.thumb}
              categorySlug={product.category?.slug}
              brandName={product.brand?.name}
              className="h-56"
            />
            {discount > 0 && (
              <span className="absolute top-3 left-3 px-2.5 py-0.5 rounded-lg bg-rose-600 text-white text-xs font-bold shadow">
                -{discount}%
              </span>
            )}
          </div>

          <div className="space-y-4">
            <div>
              <div className="text-2xl font-extrabold text-rose-600">
                {formatVnd(effectivePrice)}
              </div>
              {discount > 0 && (
                <div className="flex items-center gap-2 mt-0.5 text-xs">
                  <span className="text-slate-400 line-through">
                    {formatVnd(product.price)}
                  </span>
                  <span className="text-emerald-600 font-semibold">
                    Tiết kiệm {formatVnd(product.price - effectivePrice)}
                  </span>
                </div>
              )}
            </div>

            <div className="flex items-center gap-2 text-xs">
              <span
                className={`px-2.5 py-1 rounded-full font-semibold ${
                  outOfStock
                    ? "bg-rose-50 text-rose-700"
                    : "bg-emerald-50 text-emerald-700"
                }`}
              >
                {outOfStock ? "Tạm hết hàng" : `Còn ${product.qty} sản phẩm`}
              </span>
              <span className="px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 font-semibold">
                Bảo hành 12 tháng
              </span>
            </div>

            {product.description && (
              <p className="text-sm text-slate-600 leading-relaxed">
                {product.description}
              </p>
            )}

            <div className="flex items-center gap-3 pt-1">
              <div className="inline-flex items-center border border-slate-300 rounded-xl overflow-hidden bg-slate-50">
                <button
                  type="button"
                  disabled={outOfStock || qty <= 1}
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  className="w-9 h-10 font-bold text-slate-700 hover:bg-slate-200 disabled:opacity-40 cursor-pointer"
                >
                  −
                </button>
                <span className="w-10 text-center text-sm font-bold">
                  {qty}
                </span>
                <button
                  type="button"
                  disabled={outOfStock || qty >= product.qty}
                  onClick={() =>
                    setQty((q) => Math.min(Math.max(1, product.qty), q + 1))
                  }
                  className="w-9 h-10 font-bold text-slate-700 hover:bg-slate-200 disabled:opacity-40 cursor-pointer"
                >
                  +
                </button>
              </div>

              <button
                type="button"
                disabled={outOfStock || adding}
                onClick={async () => {
                  await onAddToCart(product, qty);
                  onClose();
                }}
                className="flex-1 py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold shadow-xs disabled:bg-slate-300 cursor-pointer transition"
              >
                {outOfStock
                  ? "Hết hàng"
                  : adding
                  ? "Đang thêm..."
                  : "Thêm vào giỏ hàng"}
              </button>
            </div>

            <Link
              href={`/products/${product.slug}`}
              onClick={onClose}
              className="block w-full text-center py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 transition"
            >
              Xem chi tiết & thông số đầy đủ →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
