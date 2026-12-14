"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useCallback, useEffect, useState } from "react";
import {
  ApiError,
  apiFetch,
  AppliedCouponData,
  CartData,
  Coupon,
  formatVnd,
  getStoredToken,
  Member,
  notifyCartChanged,
  Order,
} from "@/lib/api";
import { notifyStoreSync, subscribeStoreSync } from "@/lib/sync";
import ProductArtwork from "@/components/ProductArtwork";

export default function CartPage() {
  const router = useRouter();
  const [loggedIn, setLoggedIn] = useState(false);
  const [loading, setLoading] = useState(true);
  const [cart, setCart] = useState<CartData | null>(null);
  const [coupons, setCoupons] = useState<Coupon[]>([]);

  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<AppliedCouponData | null>(
    null
  );
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [toast, setToast] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const [paymentMethod, setPaymentMethod] = useState<"cod" | "bank">("cod");
  const [orderForm, setOrderForm] = useState({
    shipping_name: "",
    shipping_phone: "",
    shipping_address: "",
    note: "",
  });

  const showToast = useCallback((type: "success" | "error", text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 5000);
  }, []);

  const loadCartAndCoupons = useCallback(async () => {
    const couponPromise = apiFetch<{ data: Coupon[] }>("/coupons").catch(() => ({
      data: [] as Coupon[],
    }));

    if (!getStoredToken("member")) {
      const cRes = await couponPromise;
      setCoupons(cRes.data || []);
      setLoggedIn(false);
      setLoading(false);
      return;
    }

    setLoggedIn(true);
    try {
      const [cartRes, meRes, couponRes] = await Promise.all([
        apiFetch<{ data: CartData }>("/cart", { auth: "member" }),
        apiFetch<{ data: Member }>("/auth/me", { auth: "member" }),
        couponPromise,
      ]);
      setCart(cartRes.data);
      setCoupons(couponRes.data || []);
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
    loadCartAndCoupons();
    const unsub = subscribeStoreSync(() => loadCartAndCoupons());
    return () => unsub();
  }, [loadCartAndCoupons]);

  async function handleUpdateQty(productId: number, quantity: number) {
    if (quantity < 1) return;
    setBusyAction(`qty-${productId}`);
    try {
      const res = await apiFetch<{ data: CartData; message?: string }>(
        "/cart/items",
        {
          method: "PUT",
          auth: "member",
          body: { product_id: productId, quantity },
        }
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
    if (!window.confirm("Bạn có chắc muốn xóa toàn bộ sản phẩm trong giỏ?")) {
      return;
    }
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
      const paymentLabel =
        paymentMethod === "bank"
          ? "[Chuyển khoản ngân hàng]"
          : "[Thanh toán khi nhận hàng - COD]";
      const composedNote = orderForm.note.trim()
        ? `${paymentLabel} ${orderForm.note.trim()}`
        : paymentLabel;

      const res = await apiFetch<{ data: Order; message?: string }>("/orders", {
        method: "POST",
        auth: "member",
        body: {
          shipping_name: orderForm.shipping_name.trim(),
          shipping_phone: orderForm.shipping_phone.trim(),
          shipping_address: orderForm.shipping_address.trim(),
          note: composedNote,
          coupon_code: appliedCoupon?.coupon_code || null,
        },
      });
      notifyCartChanged();
      notifyStoreSync("orders", "storefront");
      const params = new URLSearchParams({
        code: res.data.order_code,
        method: paymentMethod === "bank" ? "banking" : "COD",
        total: String(res.data.total_amount),
      });
      router.push(`/checkout/success?${params.toString()}`);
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
        Đang tải giỏ hàng của bạn...
      </div>
    );
  }

  if (!loggedIn) {
    return (
      <div className="max-w-md mx-auto px-4 py-16">
        <div className="bg-white rounded-3xl border border-slate-200 p-8 text-center space-y-4 shadow-xs">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-blue-50 text-3xl flex items-center justify-center">
            🛒
          </div>
          <h1 className="text-xl font-extrabold text-slate-900">
            Đăng nhập để xem Giỏ hàng
          </h1>
          <p className="text-sm text-slate-500">
            Vui lòng đăng nhập tài khoản thành viên để thêm sản phẩm, áp mã giảm
            giá và tiến hành đặt hàng.
          </p>
          <div className="flex justify-center gap-3 pt-2">
            <Link
              href="/login?redirect=/cart"
              className="px-5 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700"
            >
              Đăng nhập ngay
            </Link>
            <Link
              href="/shop"
              className="px-5 py-2.5 rounded-xl border border-slate-300 text-slate-700 text-sm font-semibold hover:bg-slate-50"
            >
              Tiếp tục xem hàng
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
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <nav className="text-xs text-slate-500 flex items-center gap-1.5 mb-1">
            <Link href="/" className="hover:text-blue-600">
              Trang chủ
            </Link>
            <span>/</span>
            <span className="font-semibold text-slate-800">Giỏ hàng</span>
          </nav>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            Giỏ hàng & Thanh toán{" "}
            {cart && cart.total_items > 0 && (
              <span className="text-base font-medium text-slate-500">
                ({cart.total_items} sản phẩm)
              </span>
            )}
          </h1>
        </div>

        <div className="flex gap-2">
          <Link
            href="/shop"
            className="px-4 py-2 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            ← Tiếp tục mua sắm
          </Link>
          {!isEmpty && (
            <button
              type="button"
              onClick={handleClearCart}
              disabled={busyAction === "clear"}
              className="px-4 py-2 rounded-xl border border-rose-200 bg-rose-50 text-rose-700 text-sm font-semibold hover:bg-rose-100 cursor-pointer disabled:opacity-50"
            >
              {busyAction === "clear" ? "Đang xóa..." : "Xóa tất cả"}
            </button>
          )}
        </div>
      </div>

      {toast && (
        <div
          className={`rounded-2xl px-4 py-3 text-sm font-medium border ${
            toast.type === "success"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-rose-50 border-rose-200 text-rose-700"
          }`}
        >
          {toast.text}
        </div>
      )}

      {isEmpty ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-14 text-center space-y-4">
          <div className="text-5xl">🛍️</div>
          <h2 className="text-xl font-extrabold text-slate-900">
            Giỏ hàng của bạn đang trống
          </h2>
          <p className="text-sm text-slate-500 max-w-md mx-auto">
            Khám phá hàng loạt sản phẩm công nghệ chính hãng đang có ưu đãi hấp
            dẫn tại THLTW Store.
          </p>
          <Link
            href="/shop"
            className="inline-block px-6 py-3 rounded-xl bg-blue-600 text-white text-sm font-bold hover:bg-blue-700 shadow-xs"
          >
            Khám phá cửa hàng ngay
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Cart items + Live Coupons */}
          <div className="lg:col-span-7 space-y-5">
            <div className="bg-white rounded-3xl border border-slate-200 divide-y divide-slate-100 overflow-hidden shadow-xs">
              {cart.items.map((item) => {
                const productHref = item.product_slug
                  ? `/products/${item.product_slug}`
                  : "/shop";
                return (
                  <div
                    key={item.id}
                    className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-4 min-w-0 flex-1">
                      <Link href={productHref} className="shrink-0">
                        <ProductArtwork
                          name={item.product_name}
                          thumb={item.thumb}
                          size="sm"
                        />
                      </Link>
                      <div className="min-w-0 space-y-1">
                        <Link
                          href={productHref}
                          className="font-bold text-slate-900 hover:text-blue-700 line-clamp-2 transition"
                        >
                          {item.product_name}
                        </Link>
                        <div className="flex flex-wrap items-center gap-2 text-sm">
                          <span className="font-bold text-rose-600">
                            {formatVnd(item.unit_price)}
                          </span>
                          {item.original_price &&
                            item.original_price > item.unit_price && (
                              <span className="text-xs text-slate-400 line-through">
                                {formatVnd(item.original_price)}
                              </span>
                            )}
                          <span className="text-xs text-slate-400">
                            · Kho còn {item.stock_available}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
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
                        <span className="w-10 text-center text-sm font-bold text-slate-900">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          disabled={
                            item.quantity >= item.stock_available ||
                            busyAction === `qty-${item.product_id}`
                          }
                          onClick={() =>
                            handleUpdateQty(item.product_id, item.quantity + 1)
                          }
                          className="w-8 h-8 flex items-center justify-center font-bold text-slate-700 hover:bg-slate-200 disabled:opacity-40 cursor-pointer"
                        >
                          +
                        </button>
                      </div>

                      <div className="text-right min-w-[110px]">
                        <div className="font-extrabold text-slate-900 text-sm">
                          {formatVnd(item.line_total)}
                        </div>
                        <button
                          type="button"
                          disabled={busyAction === `del-${item.product_id}`}
                          onClick={() => handleRemoveItem(item.product_id)}
                          className="text-xs font-semibold text-rose-600 hover:underline mt-0.5 cursor-pointer"
                        >
                          Xóa
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Live Coupons Box */}
            <div className="bg-white rounded-3xl border border-slate-200 p-5 space-y-4 shadow-xs">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-bold text-slate-900">
                    🎟️ Mã giảm giá & Khuyến mãi
                  </h2>
                  <p className="text-xs text-slate-500">
                    Chọn mã bên dưới hoặc nhập mã ưu đãi của bạn
                  </p>
                </div>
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
                  placeholder="Nhập mã giảm giá..."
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
                <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-xs text-emerald-800 font-medium">
                  ✓ Đang áp dụng mã <strong>{appliedCoupon.coupon_code}</strong>{" "}
                  — tiết kiệm{" "}
                  <strong>{formatVnd(appliedCoupon.discount_amount)}</strong>
                </div>
              )}

              {coupons.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {coupons.map((cp) => {
                    const minAmt = Number(cp.min_order_amount || 0);
                    const eligible = subtotal >= minAmt;
                    const isApplied = appliedCoupon?.coupon_code === cp.code;
                    return (
                      <button
                        key={cp.id}
                        type="button"
                        onClick={() => handleApplyCoupon(cp.code)}
                        className={`text-left p-3 rounded-2xl border transition cursor-pointer ${
                          isApplied
                            ? "border-emerald-400 bg-emerald-50"
                            : eligible
                            ? "border-blue-200 bg-blue-50/40 hover:border-blue-400"
                            : "border-slate-200 bg-slate-50 opacity-75 hover:opacity-100"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono font-extrabold text-xs text-blue-700">
                            {cp.code}
                          </span>
                          <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-rose-100 text-rose-700">
                            {cp.discount_type === "percent"
                              ? `Giảm ${Number(cp.discount_value)}%`
                              : `Giảm ${formatVnd(cp.discount_value)}`}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-600 mt-1">
                          {minAmt > 0
                            ? eligible
                              ? `Đủ điều kiện (đơn từ ${formatVnd(minAmt)})`
                              : `Cần thêm ${formatVnd(
                                  minAmt - subtotal
                                )} để áp mã`
                            : "Áp dụng mọi đơn hàng"}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Right: Summary & Checkout Form */}
          <div className="lg:col-span-5">
            <form
              onSubmit={handlePlaceOrder}
              className="bg-white rounded-3xl border border-slate-200 p-6 space-y-5 sticky top-24 shadow-xs"
            >
              <h2 className="text-lg font-extrabold text-slate-900">
                Thông tin giao hàng & Thanh toán
              </h2>

              <div className="space-y-2.5 text-sm pb-4 border-b border-slate-100">
                <div className="flex justify-between text-slate-600">
                  <span>Tạm tính ({cart.total_items} sản phẩm)</span>
                  <span className="font-semibold text-slate-900">
                    {formatVnd(subtotal)}
                  </span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Phí vận chuyển</span>
                  <span className="font-semibold text-emerald-600">
                    Miễn phí
                  </span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>
                    Giảm giá{" "}
                    {appliedCoupon ? `(${appliedCoupon.coupon_code})` : ""}
                  </span>
                  <span className="font-semibold text-emerald-600">
                    −{formatVnd(discount)}
                  </span>
                </div>
                <div className="flex justify-between text-base font-extrabold text-slate-900 pt-2.5 border-t border-slate-100">
                  <span>Tổng thanh toán</span>
                  <span className="text-rose-600 text-xl">
                    {formatVnd(finalTotal)}
                  </span>
                </div>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Họ tên người nhận *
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
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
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
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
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
                    placeholder="Số nhà, đường, phường/xã, quận/huyện, tỉnh/thành..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Phương thức thanh toán
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setPaymentMethod("cod")}
                      className={`p-2.5 rounded-xl border text-xs font-semibold text-left transition cursor-pointer ${
                        paymentMethod === "cod"
                          ? "border-blue-500 bg-blue-50 text-blue-800"
                          : "border-slate-200 text-slate-600 hover:bg-slate-50"
                      }`}
                    >
                      💵 Thanh toán COD
                    </button>
                    <button
                      type="button"
                      onClick={() => setPaymentMethod("bank")}
                      className={`p-2.5 rounded-xl border text-xs font-semibold text-left transition cursor-pointer ${
                        paymentMethod === "bank"
                          ? "border-blue-500 bg-blue-50 text-blue-800"
                          : "border-slate-200 text-slate-600 hover:bg-slate-50"
                      }`}
                    >
                      🏦 Chuyển khoản
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Ghi chú đơn hàng
                  </label>
                  <textarea
                    rows={2}
                    value={orderForm.note}
                    onChange={(e) =>
                      setOrderForm({ ...orderForm, note: e.target.value })
                    }
                    placeholder="Ví dụ: Giao giờ hành chính, gọi trước khi giao..."
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={busyAction === "order"}
                className="w-full py-3.5 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-sm shadow-sm disabled:opacity-50 transition cursor-pointer"
              >
                {busyAction === "order"
                  ? "Đang xử lý đơn hàng..."
                  : `Đặt hàng ngay · ${formatVnd(finalTotal)}`}
              </button>
              <Link
                href="/checkout"
                className="block w-full text-center py-2.5 rounded-2xl border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs font-bold transition"
              >
                Hoặc chuyển sang trang Thanh toán (COD / Chuyển khoản / MoMo) →
              </Link>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
