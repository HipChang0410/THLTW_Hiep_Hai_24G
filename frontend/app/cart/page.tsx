"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useCallback, useEffect, useState } from "react";
import {
  ApiError,
  apiFetch,
  AppliedCouponData,
  CartData,
  formatVnd,
  getStoredToken,
  Member,
  notifyCartChanged,
  Order,
} from "@/lib/api";
import { notifyStoreSync } from "@/lib/sync";

const SAMPLE_COUPONS = [
  { code: "GIAM10", desc: "Giảm 10% (đơn từ 1.000.000đ)" },
  { code: "GIAM500K", desc: "Giảm 500.000đ (đơn từ 5.000.000đ)" },
  { code: "WELCOME100K", desc: "Giảm 100.000đ (đơn từ 500.000đ)" },
];

export default function CartPage() {
  const router = useRouter();
  const [loggedIn, setLoggedIn] = useState(false);
  const [loading, setLoading] = useState(true);
  const [cart, setCart] = useState<CartData | null>(null);

  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<AppliedCouponData | null>(
    null
  );
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [toast, setToast] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const [orderForm, setOrderForm] = useState({
    shipping_name: "",
    shipping_phone: "",
    shipping_address: "",
    note: "",
  });

  const showToast = (type: "success" | "error", text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 5000);
  };

  const loadCart = useCallback(async () => {
    if (!getStoredToken("member")) {
      setLoggedIn(false);
      setLoading(false);
      return;
    }
    setLoggedIn(true);
    try {
      const [cartRes, meRes] = await Promise.all([
        apiFetch<{ data: CartData }>("/cart", { auth: "member" }),
        apiFetch<{ data: Member }>("/auth/me", { auth: "member" }),
      ]);
      setCart(cartRes.data);
      setOrderForm((prev) => ({
        ...prev,
        shipping_name: prev.shipping_name || meRes.data.full_name || "",
        shipping_phone: prev.shipping_phone || meRes.data.phone || "",
        shipping_address: prev.shipping_address || meRes.data.address || "",
      }));
    } catch {
      setLoggedIn(false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCart();
  }, [loadCart]);

  async function handleUpdateQty(productId: number, quantity: number) {
    if (quantity < 1) return;
    setBusyAction(`qty-${productId}`);
    try {
      const res = await apiFetch<{ data: CartData; message?: string }>(
        "/cart/items",
        { method: "PUT", auth: "member", body: { product_id: productId, quantity } }
      );
      setCart(res.data);
      setAppliedCoupon(null);
      notifyCartChanged();
    } catch (err) {
      showToast(
        "error",
        err instanceof ApiError ? err.message : "Không thể cập nhật số lượng."
      );
    } finally {
      setBusyAction(null);
    }
  }

  async function handleRemoveItem(productId: number) {
    setBusyAction(`del-${productId}`);
    try {
      const res = await apiFetch<{ data: CartData; message?: string }>(
        `/cart/items/${productId}`,
        { method: "DELETE", auth: "member" }
      );
      setCart(res.data);
      setAppliedCoupon(null);
      notifyCartChanged();
      showToast("success", res.message || "Đã xóa sản phẩm khỏi giỏ hàng.");
    } catch (err) {
      showToast(
        "error",
        err instanceof ApiError ? err.message : "Không thể xóa sản phẩm."
      );
    } finally {
      setBusyAction(null);
    }
  }

  async function handleClearCart() {
    setBusyAction("clear");
    try {
      const res = await apiFetch<{ data: CartData; message?: string }>("/cart", {
        method: "DELETE",
        auth: "member",
      });
      setCart(res.data);
      setAppliedCoupon(null);
      setCouponInput("");
      notifyCartChanged();
      showToast("success", res.message || "Đã xóa toàn bộ giỏ hàng.");
    } catch (err) {
      showToast(
        "error",
        err instanceof ApiError ? err.message : "Không thể xóa giỏ hàng."
      );
    } finally {
      setBusyAction(null);
    }
  }

  async function handleApplyCoupon(codeOverride?: string) {
    const code = (codeOverride ?? couponInput).trim().toUpperCase();
    if (!code) return;
    setBusyAction("coupon");
    try {
      const res = await apiFetch<{ data: AppliedCouponData; message?: string }>(
        "/orders/apply-coupon",
        { method: "POST", auth: "member", body: { coupon_code: code } }
      );
      setAppliedCoupon(res.data);
      setCouponInput(res.data.coupon_code);
      showToast("success", res.message || "Áp mã khuyến mãi thành công.");
    } catch (err) {
      setAppliedCoupon(null);
      showToast(
        "error",
        err instanceof ApiError ? err.message : "Mã khuyến mãi không hợp lệ."
      );
    } finally {
      setBusyAction(null);
    }
  }

  async function handlePlaceOrder(e: FormEvent) {
    e.preventDefault();
    setBusyAction("order");
    try {
      const res = await apiFetch<{ data: Order; message?: string }>("/orders", {
        method: "POST",
        auth: "member",
        body: {
          ...orderForm,
          coupon_code: appliedCoupon?.coupon_code || null,
        },
      });
      notifyCartChanged();
      notifyStoreSync("orders", "storefront");
      showToast(
        "success",
        `${res.message || "Đặt hàng thành công"} (${res.data.order_code})`
      );
      router.push("/orders");
    } catch (err) {
      showToast(
        "error",
        err instanceof ApiError ? err.message : "Đặt hàng thất bại."
      );
    } finally {
      setBusyAction(null);
    }
  }

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-14 text-center text-slate-500">
        Đang tải giỏ hàng...
      </div>
    );
  }

  if (!loggedIn) {
    return (
      <div className="max-w-md mx-auto px-4 py-14">
        <div className="bg-white rounded-3xl border border-slate-200 p-8 text-center space-y-4">
          <div className="text-4xl">🛒</div>
          <h1 className="text-xl font-bold text-slate-900">
            Đăng nhập để sử dụng Giỏ hàng
          </h1>
          <p className="text-sm text-slate-500">
            Các API giỏ hàng, khuyến mãi và đặt hàng yêu cầu token thành viên.
          </p>
          <div className="flex justify-center gap-3 pt-2">
            <Link
              href="/login"
              className="px-5 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700"
            >
              Đăng nhập ngay
            </Link>
            <Link
              href="/"
              className="px-5 py-2.5 rounded-xl border border-slate-300 text-slate-700 text-sm font-semibold hover:bg-slate-50"
            >
              Xem sản phẩm
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const isEmpty = !cart || cart.items.length === 0;
  const subtotal = cart?.subtotal ?? 0;
  const discount = appliedCoupon ? appliedCoupon.discount_amount : 0;
  const finalTotal = Math.max(0, subtotal - discount);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Giỏ hàng của bạn{" "}
            {cart && cart.total_items > 0 && (
              <span className="text-base font-normal text-slate-500">
                ({cart.total_items} sản phẩm)
              </span>
            )}
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Đồng bộ API: <code>GET/DELETE /api/cart</code> ·{" "}
            <code>POST/PUT /api/cart/items</code> ·{" "}
            <code>DELETE /api/cart/items/&#123;product_id&#125;</code> ·{" "}
            <code>POST /api/orders/apply-coupon</code> ·{" "}
            <code>POST /api/orders</code>
          </p>
        </div>

        <div className="flex gap-2">
          <Link
            href="/"
            className="px-4 py-2 rounded-xl border border-slate-300 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            + Tiếp tục mua sắm
          </Link>
          {!isEmpty && (
            <button
              onClick={handleClearCart}
              disabled={busyAction === "clear"}
              className="px-4 py-2 rounded-xl border border-rose-200 bg-rose-50 text-rose-700 text-sm font-semibold hover:bg-rose-100 cursor-pointer disabled:opacity-50"
            >
              {busyAction === "clear" ? "Đang xóa..." : "Xóa toàn bộ giỏ"}
            </button>
          )}
        </div>
      </div>

      {toast && (
        <div
          className={`rounded-xl px-4 py-3 text-sm font-medium border ${
            toast.type === "success"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-red-50 border-red-200 text-red-700"
          }`}
        >
          {toast.text}
        </div>
      )}

      {isEmpty ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center space-y-4">
          <div className="text-5xl">🛍️</div>
          <h2 className="text-lg font-bold text-slate-900">
            Giỏ hàng đang trống
          </h2>
          <p className="text-sm text-slate-500">
            Hãy quay lại trang Cửa hàng và bấm{" "}
            <strong>&ldquo;+ Giỏ&rdquo;</strong> trên sản phẩm bạn muốn mua.
          </p>
          <Link
            href="/"
            className="inline-block px-5 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700"
          >
            Khám phá sản phẩm
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Cart items + Coupon */}
          <div className="lg:col-span-7 space-y-5">
            <div className="bg-white rounded-3xl border border-slate-200 divide-y divide-slate-100 overflow-hidden">
              {cart.items.map((item) => (
                <div
                  key={item.id}
                  className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1 flex-1">
                    <h3 className="font-semibold text-slate-900">
                      {item.product_name}
                    </h3>
                    <div className="text-sm font-bold text-rose-600">
                      {formatVnd(item.unit_price)}
                      <span className="text-xs font-normal text-slate-400 ml-2">
                        (Kho còn: {item.stock_available})
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-4">
                    <div className="inline-flex items-center border border-slate-300 rounded-xl overflow-hidden bg-slate-50">
                      <button
                        type="button"
                        disabled={
                          item.quantity <= 1 ||
                          busyAction === `qty-${item.product_id}`
                        }
                        onClick={() =>
                          handleUpdateQty(item.product_id, item.quantity - 1)
                        }
                        className="w-8 h-8 flex items-center justify-center font-bold text-slate-700 hover:bg-slate-200 disabled:opacity-40 cursor-pointer"
                      >
                        −
                      </button>
                      <span className="w-10 text-center text-sm font-semibold text-slate-900">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        disabled={busyAction === `qty-${item.product_id}`}
                        onClick={() =>
                          handleUpdateQty(item.product_id, item.quantity + 1)
                        }
                        className="w-8 h-8 flex items-center justify-center font-bold text-slate-700 hover:bg-slate-200 disabled:opacity-40 cursor-pointer"
                      >
                        +
                      </button>
                    </div>

                    <div className="text-right min-w-[110px]">
                      <div className="font-bold text-slate-900 text-sm">
                        {formatVnd(item.line_total)}
                      </div>
                      <button
                        type="button"
                        disabled={busyAction === `del-${item.product_id}`}
                        onClick={() => handleRemoveItem(item.product_id)}
                        className="text-xs font-medium text-rose-600 hover:underline mt-0.5 cursor-pointer"
                      >
                        Xóa
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Coupon Box */}
            <div className="bg-white rounded-3xl border border-slate-200 p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-bold text-slate-900">Mã khuyến mãi</h2>
                {appliedCoupon && (
                  <button
                    type="button"
                    onClick={() => {
                      setAppliedCoupon(null);
                      setCouponInput("");
                    }}
                    className="text-xs font-semibold text-rose-600 hover:underline cursor-pointer"
                  >
                    Gỡ mã {appliedCoupon.coupon_code}
                  </button>
                )}
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                  placeholder="Nhập mã khuyến mãi (vd: GIAM10)..."
                  className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-mono uppercase focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <button
                  type="button"
                  disabled={busyAction === "coupon" || !couponInput.trim()}
                  onClick={() => handleApplyCoupon()}
                  className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold disabled:opacity-50 cursor-pointer"
                >
                  {busyAction === "coupon" ? "Đang áp..." : "Áp dụng"}
                </button>
              </div>

              {appliedCoupon && (
                <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-xs text-emerald-800">
                  ✓ Đang áp dụng mã <strong>{appliedCoupon.coupon_code}</strong>{" "}
                  — giảm{" "}
                  <strong>{formatVnd(appliedCoupon.discount_amount)}</strong>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {SAMPLE_COUPONS.map((cp) => (
                  <button
                    key={cp.code}
                    type="button"
                    onClick={() => handleApplyCoupon(cp.code)}
                    className={`text-left p-2.5 rounded-xl border transition cursor-pointer ${
                      appliedCoupon?.coupon_code === cp.code
                        ? "border-emerald-400 bg-emerald-50"
                        : "border-slate-200 bg-slate-50 hover:border-blue-300"
                    }`}
                  >
                    <div className="font-mono font-bold text-xs text-blue-700">
                      {cp.code}
                    </div>
                    <div className="text-[11px] text-slate-600 mt-0.5">
                      {cp.desc}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Right: Summary & Order Form */}
          <div className="lg:col-span-5">
            <form
              onSubmit={handlePlaceOrder}
              className="bg-white rounded-3xl border border-slate-200 p-6 space-y-5 sticky top-20"
            >
              <h2 className="text-lg font-bold text-slate-900">
                Thông tin đặt hàng
              </h2>

              <div className="space-y-2.5 text-sm pb-4 border-b border-slate-100">
                <div className="flex justify-between text-slate-600">
                  <span>Tạm tính ({cart.total_items} sản phẩm)</span>
                  <span className="font-medium text-slate-900">
                    {formatVnd(subtotal)}
                  </span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>
                    Giảm giá{" "}
                    {appliedCoupon ? `(${appliedCoupon.coupon_code})` : ""}
                  </span>
                  <span className="font-medium text-emerald-600">
                    −{formatVnd(discount)}
                  </span>
                </div>
                <div className="flex justify-between text-base font-bold text-slate-900 pt-2 border-t border-slate-100">
                  <span>Tổng thanh toán</span>
                  <span className="text-rose-600 text-lg">
                    {formatVnd(finalTotal)}
                  </span>
                </div>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Tên người nhận *
                  </label>
                  <input
                    type="text"
                    required
                    value={orderForm.shipping_name}
                    onChange={(e) =>
                      setOrderForm({
                        ...orderForm,
                        shipping_name: e.target.value,
                      })
                    }
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Số điện thoại nhận hàng *
                  </label>
                  <input
                    type="text"
                    required
                    value={orderForm.shipping_phone}
                    onChange={(e) =>
                      setOrderForm({
                        ...orderForm,
                        shipping_phone: e.target.value,
                      })
                    }
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Địa chỉ giao hàng *
                  </label>
                  <input
                    type="text"
                    required
                    value={orderForm.shipping_address}
                    onChange={(e) =>
                      setOrderForm({
                        ...orderForm,
                        shipping_address: e.target.value,
                      })
                    }
                    placeholder="Số nhà, đường, quận/huyện, tỉnh/thành..."
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Ghi chú đơn hàng
                  </label>
                  <textarea
                    rows={2}
                    value={orderForm.note}
                    onChange={(e) =>
                      setOrderForm({ ...orderForm, note: e.target.value })
                    }
                    placeholder="Ví dụ: Giao giờ hành chính..."
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={busyAction === "order"}
                className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm shadow-sm disabled:opacity-50 transition cursor-pointer"
              >
                {busyAction === "order"
                  ? "Đang xử lý đặt hàng..."
                  : `Đặt hàng ngay (${formatVnd(finalTotal)})`}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
