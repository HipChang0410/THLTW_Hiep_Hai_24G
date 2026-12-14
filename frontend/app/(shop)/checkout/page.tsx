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
import { settings } from "@/data/mock";

export default function CheckoutPage() {
  const router = useRouter();
  const [loggedIn, setLoggedIn] = useState(false);
  const [loading, setLoading] = useState(true);
  const [cart, setCart] = useState<CartData | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [couponCode, setCouponCode] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<AppliedCouponData | null>(
    null
  );
  const [couponMsg, setCouponMsg] = useState<string | null>(null);

  const [form, setForm] = useState({
    receiver_name: "",
    receiver_phone: "",
    receiver_email: "",
    receiver_address: "",
    note: "",
    payment_method: "COD" as "COD" | "banking" | "momo",
  });

  const loadData = useCallback(async () => {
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
      setForm((prev) => ({
        ...prev,
        receiver_name: prev.receiver_name || meRes.data.full_name || "",
        receiver_phone: prev.receiver_phone || meRes.data.phone || "",
        receiver_email: prev.receiver_email || meRes.data.email || "",
        receiver_address: prev.receiver_address || meRes.data.address || "",
      }));
    } catch {
      setLoggedIn(false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleApplyCoupon() {
    const code = couponCode.trim().toUpperCase();
    if (!code) return;
    setCouponMsg(null);
    try {
      const res = await apiFetch<{ data: AppliedCouponData; message?: string }>(
        "/orders/apply-coupon",
        { method: "POST", auth: "member", body: { coupon_code: code } }
      );
      setAppliedCoupon(res.data);
      setCouponCode(res.data.coupon_code);
      setCouponMsg(res.message || "Áp mã thành công!");
    } catch (err) {
      setAppliedCoupon(null);
      setCouponMsg(
        err instanceof ApiError ? err.message : "Mã khuyến mãi không hợp lệ."
      );
    }
  }

  async function handlePlaceOrder(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const pmLabels = {
        COD: "[COD - Thanh toán khi nhận hàng]",
        banking: "[Chuyển khoản ngân hàng]",
        momo: "[Ví MoMo]",
      };
      const fullNote = form.note.trim()
        ? `${pmLabels[form.payment_method]} ${form.note.trim()}`
        : pmLabels[form.payment_method];

      const res = await apiFetch<{ data: Order }>("/orders", {
        method: "POST",
        auth: "member",
        body: {
          shipping_name: form.receiver_name.trim(),
          shipping_phone: form.receiver_phone.trim(),
          shipping_address: form.receiver_address.trim(),
          note: fullNote,
          coupon_code: appliedCoupon?.coupon_code || null,
        },
      });

      notifyCartChanged();
      notifyStoreSync("orders", "storefront");

      const params = new URLSearchParams({
        code: res.data.order_code,
        method: form.payment_method,
        total: String(res.data.total_amount),
      });
      router.push(`/checkout/success?${params.toString()}`);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Không thể đặt hàng. Vui lòng thử lại."
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-14 text-center text-slate-500">
        Đang tải trang thanh toán...
      </div>
    );
  }

  if (!loggedIn) {
    return (
      <div className="max-w-md mx-auto px-4 py-16">
        <div className="bg-white rounded-3xl border border-slate-200 p-8 text-center space-y-4">
          <div className="text-4xl">💳</div>
          <h1 className="text-xl font-extrabold text-slate-900">
            Đăng nhập để Thanh toán
          </h1>
          <Link href="/login?redirect=/checkout" className="btn">
            Đăng nhập ngay
          </Link>
        </div>
      </div>
    );
  }

  if (!cart || cart.items.length === 0) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center space-y-4">
        <div className="text-5xl">🛒</div>
        <h1 className="text-xl font-extrabold text-slate-900">
          Giỏ hàng của bạn đang trống
        </h1>
        <Link href="/products" className="btn">
          Chọn sản phẩm ngay
        </Link>
      </div>
    );
  }

  const subtotal = cart.subtotal;
  const shippingFee =
    subtotal >= settings.free_shipping_from ? 0 : settings.shipping_fee;
  const discount = appliedCoupon ? appliedCoupon.discount_amount : 0;
  const finalTotal = Math.max(0, subtotal - discount + shippingFee);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      <div>
        <nav className="text-xs text-slate-500 flex items-center gap-1.5 mb-1">
          <Link href="/" className="hover:text-brand">
            Trang chủ
          </Link>
          <span>/</span>
          <Link href="/cart" className="hover:text-brand">
            Giỏ hàng
          </Link>
          <span>/</span>
          <span className="font-semibold text-slate-800">Thanh toán</span>
        </nav>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
          Thanh toán đơn hàng
        </h1>
      </div>

      {error && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      <form onSubmit={handlePlaceOrder} className="space-y-4">
        <div className="grid gap-6 lg:grid-cols-[1fr_380px] items-start">
          {/* Thông tin giao hàng & phương thức thanh toán */}
          <section className="space-y-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-xs">
            <h2 className="text-lg font-extrabold text-slate-900">
              Thông tin giao hàng
            </h2>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Họ tên người nhận *
              </label>
              <input
                name="receiver_name"
                required
                value={form.receiver_name}
                onChange={(e) =>
                  setForm({ ...form, receiver_name: e.target.value })
                }
                className="input"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Số điện thoại *
                </label>
                <input
                  name="receiver_phone"
                  required
                  value={form.receiver_phone}
                  onChange={(e) =>
                    setForm({ ...form, receiver_phone: e.target.value })
                  }
                  className="input"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Email nhận thông báo
                </label>
                <input
                  type="email"
                  name="receiver_email"
                  value={form.receiver_email}
                  onChange={(e) =>
                    setForm({ ...form, receiver_email: e.target.value })
                  }
                  className="input"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Địa chỉ giao hàng *
              </label>
              <input
                name="receiver_address"
                required
                value={form.receiver_address}
                onChange={(e) =>
                  setForm({ ...form, receiver_address: e.target.value })
                }
                placeholder="Số nhà, đường, phường/xã, quận/huyện, tỉnh/thành..."
                className="input"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Ghi chú
              </label>
              <textarea
                name="note"
                rows={3}
                value={form.note}
                onChange={(e) => setForm({ ...form, note: e.target.value })}
                placeholder="Ví dụ: Giao giờ hành chính..."
                className="input"
              />
            </div>

            <div className="pt-2 border-t border-slate-100 space-y-2.5">
              <p className="text-sm font-bold text-slate-900">
                Phương thức thanh toán
              </p>
              <label className="flex items-center gap-3 p-3 rounded-xl border border-slate-200 hover:border-brand cursor-pointer text-sm">
                <input
                  type="radio"
                  name="payment_method"
                  value="COD"
                  checked={form.payment_method === "COD"}
                  onChange={() => setForm({ ...form, payment_method: "COD" })}
                  className="accent-brand"
                />
                <span>
                  <b>Thanh toán khi nhận hàng (COD)</b> — Kiểm tra hàng trước
                  khi trả tiền
                </span>
              </label>
              <label className="flex items-center gap-3 p-3 rounded-xl border border-slate-200 hover:border-brand cursor-pointer text-sm">
                <input
                  type="radio"
                  name="payment_method"
                  value="banking"
                  checked={form.payment_method === "banking"}
                  onChange={() =>
                    setForm({ ...form, payment_method: "banking" })
                  }
                  className="accent-brand"
                />
                <span>
                  <b>Chuyển khoản ngân hàng (Vietcombank / VietQR)</b>
                </span>
              </label>
              <label className="flex items-center gap-3 p-3 rounded-xl border border-slate-200 hover:border-brand cursor-pointer text-sm">
                <input
                  type="radio"
                  name="payment_method"
                  value="momo"
                  checked={form.payment_method === "momo"}
                  onChange={() => setForm({ ...form, payment_method: "momo" })}
                  className="accent-brand"
                />
                <span>
                  <b>Ví điện tử MoMo</b> — Thanh toán nhanh qua QR MoMo
                </span>
              </label>
            </div>
          </section>

          {/* Tóm tắt đơn hàng */}
          <aside className="h-fit space-y-4 rounded-3xl border border-slate-200 bg-white p-6 text-sm shadow-xs sticky top-24">
            <h2 className="text-lg font-extrabold text-slate-900">
              Đơn hàng của bạn ({cart.total_items} sp)
            </h2>

            <div className="divide-y divide-slate-100 max-h-60 overflow-y-auto pr-1">
              {cart.items.map((item) => (
                <div
                  key={item.id}
                  className="py-2.5 flex justify-between gap-2 text-xs sm:text-sm"
                >
                  <span className="text-slate-700">
                    {item.product_name}{" "}
                    <b className="text-slate-900">× {item.quantity}</b>
                  </span>
                  <span className="font-semibold text-slate-900 shrink-0">
                    {formatVnd(item.line_total)}
                  </span>
                </div>
              ))}
            </div>

            {/* Coupon Input */}
            <div className="pt-2 border-t border-slate-100 space-y-2">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                  placeholder="Mã khuyến mãi (GIAM10...)"
                  className="input flex-1 font-mono uppercase text-xs"
                />
                <button
                  type="button"
                  onClick={handleApplyCoupon}
                  className="btn-outline text-xs shrink-0"
                >
                  Áp mã
                </button>
              </div>
              {couponMsg && (
                <p
                  className={`text-xs font-medium ${
                    appliedCoupon ? "text-emerald-600" : "text-rose-600"
                  }`}
                >
                  {couponMsg}
                </p>
              )}
            </div>

            <div className="space-y-2 border-t border-slate-100 pt-3">
              <div className="flex justify-between text-slate-600">
                <span>Tạm tính</span>
                <span>{formatVnd(subtotal)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Phí vận chuyển</span>
                <span className={shippingFee === 0 ? "text-emerald-600 font-semibold" : ""}>
                  {shippingFee === 0 ? "Miễn phí" : formatVnd(shippingFee)}
                </span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-emerald-600 font-semibold">
                  <span>Giảm giá ({appliedCoupon?.coupon_code})</span>
                  <span>−{formatVnd(discount)}</span>
                </div>
              )}
              <div className="flex justify-between border-t border-slate-100 pt-3 text-base font-extrabold">
                <span>Tổng cộng</span>
                <span className="text-accent text-xl">
                  {formatVnd(finalTotal)}
                </span>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="btn w-full py-3 text-sm font-bold"
            >
              {submitting ? "Đang xử lý đặt hàng..." : "Xác nhận Đặt hàng"}
            </button>
            <Link href="/cart" className="btn-outline w-full text-xs">
              ← Quay lại giỏ hàng
            </Link>
          </aside>
        </div>
      </form>
    </div>
  );
}
