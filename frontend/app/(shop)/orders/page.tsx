"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import {
  ApiError,
  apiFetch,
  formatDateTime,
  formatVnd,
  getStoredToken,
  Order,
  ORDER_STATUS_META,
} from "@/lib/api";
import { notifyStoreSync, subscribeStoreSync } from "@/lib/sync";

const FILTER_TABS = [
  { key: "all", label: "Tất cả" },
  { key: "pending", label: "Chờ xác nhận" },
  { key: "confirmed", label: "Đã xác nhận" },
  { key: "shipping", label: "Đang giao" },
  { key: "completed", label: "Hoàn thành" },
  { key: "cancelled", label: "Đã hủy" },
];

const PROGRESS_STEPS = [
  { step: 1, label: "Đặt hàng" },
  { step: 2, label: "Xác nhận" },
  { step: 3, label: "Đang giao" },
  { step: 4, label: "Hoàn thành" },
];

function OrdersContent() {
  const searchParams = useSearchParams();
  const newlyPlacedCode = searchParams.get("new");

  const [loggedIn, setLoggedIn] = useState(false);
  const [loading, setLoading] = useState(true);
  const [orders, setOrders] = useState<Order[]>([]);
  const [statusFilter, setStatusFilter] = useState("all");
  const [cancellingId, setCancellingId] = useState<number | null>(null);
  const [detailOrder, setDetailOrder] = useState<Order | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [toast, setToast] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const loadOrders = useCallback(async () => {
    if (!getStoredToken("member")) {
      setLoggedIn(false);
      setLoading(false);
      return;
    }
    setLoggedIn(true);
    try {
      const res = await apiFetch<{ data: Order[] }>("/orders", {
        auth: "member",
      });
      setOrders(res.data || []);
    } catch {
      setLoggedIn(false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOrders();
    const unsub = subscribeStoreSync(() => loadOrders());
    const onFocus = () => loadOrders();
    window.addEventListener("focus", onFocus);
    return () => {
      unsub();
      window.removeEventListener("focus", onFocus);
    };
  }, [loadOrders]);

  const counts = useMemo(() => {
    const map: Record<string, number> = { all: orders.length };
    for (const o of orders) {
      map[o.status] = (map[o.status] || 0) + 1;
    }
    return map;
  }, [orders]);

  const filteredOrders = useMemo(() => {
    if (statusFilter === "all") return orders;
    return orders.filter((o) => o.status === statusFilter);
  }, [orders, statusFilter]);

  async function handleOpenDetail(orderId: number) {
    setLoadingDetail(true);
    try {
      const res = await apiFetch<{ data: Order }>(`/orders/${orderId}`, {
        auth: "member",
      });
      setDetailOrder(res.data);
    } catch {
      // ignore
    } finally {
      setLoadingDetail(false);
    }
  }

  async function handleCancelOrder(order: Order) {
    if (
      !window.confirm(
        `Bạn có chắc muốn hủy đơn hàng ${order.order_code}? Số lượng sản phẩm sẽ được hoàn lại kho.`
      )
    ) {
      return;
    }
    setCancellingId(order.id);
    try {
      const res = await apiFetch<{ message: string; data: Order }>(
        `/orders/${order.id}/cancel`,
        { method: "PATCH", auth: "member" }
      );
      setToast({ type: "success", text: res.message });
      setTimeout(() => setToast(null), 5000);
      await loadOrders();
      if (detailOrder?.id === order.id) {
        setDetailOrder(res.data);
      }
      notifyStoreSync("orders", "storefront");
    } catch (err) {
      setToast({
        type: "error",
        text: err instanceof ApiError ? err.message : "Không thể hủy đơn hàng.",
      });
      setTimeout(() => setToast(null), 5000);
    } finally {
      setCancellingId(null);
    }
  }

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-14 text-center text-slate-500">
        Đang tải lịch sử đơn hàng...
      </div>
    );
  }

  if (!loggedIn) {
    return (
      <div className="max-w-md mx-auto px-4 py-16">
        <div className="bg-white rounded-3xl border border-slate-200 p-8 text-center space-y-4 shadow-xs">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-blue-50 text-3xl flex items-center justify-center">
            📦
          </div>
          <h1 className="text-xl font-extrabold text-slate-900">
            Đăng nhập để theo dõi Đơn hàng
          </h1>
          <p className="text-sm text-slate-500">
            Xem trạng thái giao hàng theo thời gian thực và lịch sử mua sắm của
            bạn.
          </p>
          <Link
            href="/login?redirect=/orders"
            className="inline-block px-5 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700"
          >
            Đăng nhập ngay
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <nav className="text-xs text-slate-500 flex items-center gap-1.5 mb-1">
            <Link href="/" className="hover:text-blue-600">
              Trang chủ
            </Link>
            <span>/</span>
            <span className="font-semibold text-slate-800">Đơn hàng</span>
          </nav>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            Lịch sử đơn hàng
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Trạng thái đơn hàng được cập nhật trực tiếp từ hệ thống xử lý đơn
          </p>
        </div>
        <Link
          href="/shop"
          className="self-start sm:self-auto px-4 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-bold hover:bg-blue-700 shadow-xs"
        >
          + Mua thêm sản phẩm
        </Link>
      </div>

      {newlyPlacedCode && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900 flex items-center gap-3">
          <span className="text-xl">🎉</span>
          <div>
            <strong>Đặt hàng thành công!</strong> Mã đơn của bạn là{" "}
            <span className="font-mono font-bold">{newlyPlacedCode}</span>.
            Chúng tôi sẽ xác nhận và giao hàng sớm nhất.
          </div>
        </div>
      )}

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

      {/* Status Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {FILTER_TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setStatusFilter(t.key)}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer inline-flex items-center gap-1.5 ${
              statusFilter === t.key
                ? "bg-slate-900 text-white shadow-xs"
                : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
            }`}
          >
            <span>{t.label}</span>
            <span
              className={`px-1.5 py-0.5 rounded-full text-[10px] ${
                statusFilter === t.key
                  ? "bg-white/20 text-white"
                  : "bg-slate-100 text-slate-600"
              }`}
            >
              {counts[t.key] || 0}
            </span>
          </button>
        ))}
      </div>

      {filteredOrders.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center space-y-3">
          <div className="text-4xl">📦</div>
          <div className="font-bold text-slate-900">
            {orders.length === 0
              ? "Bạn chưa có đơn hàng nào"
              : "Không có đơn hàng nào ở trạng thái này"}
          </div>
          <Link
            href="/shop"
            className="inline-block px-5 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700"
          >
            Mua sắm ngay
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredOrders.map((order) => {
            const st = ORDER_STATUS_META[order.status] || {
              label: order.status,
              cls: "bg-slate-100 text-slate-700 border-slate-200",
              dot: "bg-slate-400",
              step: 0,
            };
            const isHighlighted = newlyPlacedCode === order.order_code;

            return (
              <div
                key={order.id}
                className={`bg-white rounded-3xl border p-5 space-y-4 shadow-xs ${
                  isHighlighted
                    ? "border-emerald-400 ring-2 ring-emerald-100"
                    : "border-slate-200"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono font-extrabold text-slate-900">
                      {order.order_code}
                    </span>
                    <span className="text-xs text-slate-400">
                      · {formatDateTime(order.created_at)}
                    </span>
                    {order.coupon && (
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-purple-50 text-purple-700">
                        🎟️ {order.coupon.code}
                      </span>
                    )}
                  </div>
                  <span
                    className={`text-xs font-bold px-3 py-1 rounded-full border inline-flex items-center gap-1.5 ${st.cls}`}
                  >
                    <span className={`w-1.5 h-1.5 rounded-full ${st.dot}`} />
                    {st.label}
                  </span>
                </div>

                {/* Progress Stepper for active orders */}
                {order.status !== "cancelled" && (
                  <div className="grid grid-cols-4 gap-2">
                    {PROGRESS_STEPS.map((ps) => {
                      const done = st.step >= ps.step;
                      return (
                        <div key={ps.step} className="space-y-1">
                          <div
                            className={`h-1.5 rounded-full ${
                              done ? "bg-blue-600" : "bg-slate-200"
                            }`}
                          />
                          <div
                            className={`text-[11px] font-semibold text-center ${
                              done ? "text-blue-700" : "text-slate-400"
                            }`}
                          >
                            {ps.label}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                <div className="divide-y divide-slate-100">
                  {(order.items || []).map((item) => (
                    <div
                      key={item.id}
                      className="py-2 flex items-center justify-between text-sm gap-3"
                    >
                      <div className="min-w-0">
                        <span className="font-semibold text-slate-900">
                          {item.product_name}
                        </span>
                        <span className="text-slate-500 ml-2 text-xs">
                          × {item.quantity} ({formatVnd(item.price)}/sp)
                        </span>
                      </div>
                      <span className="font-bold text-slate-900 shrink-0">
                        {formatVnd(item.total)}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="bg-slate-50 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                  <div className="text-slate-600 space-y-0.5">
                    <div>
                      <strong>Người nhận:</strong> {order.shipping_name} (
                      {order.shipping_phone})
                    </div>
                    <div>
                      <strong>Địa chỉ:</strong> {order.shipping_address}
                    </div>
                    {order.note && (
                      <div>
                        <strong>Ghi chú:</strong> {order.note}
                      </div>
                    )}
                  </div>
                  <div className="sm:text-right space-y-1.5 shrink-0">
                    <div className="text-slate-500">
                      Tạm tính: {formatVnd(order.subtotal)}
                      {Number(order.discount_amount) > 0 && (
                        <> · Giảm: −{formatVnd(order.discount_amount)}</>
                      )}
                    </div>
                    <div className="text-lg font-extrabold text-rose-600">
                      Tổng: {formatVnd(order.total_amount)}
                    </div>
                    <div className="flex sm:justify-end gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => handleOpenDetail(order.id)}
                        className="px-3 py-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 font-semibold cursor-pointer"
                      >
                        Chi tiết đơn
                      </button>
                      {order.status === "pending" && (
                        <button
                          type="button"
                          disabled={cancellingId === order.id}
                          onClick={() => handleCancelOrder(order)}
                          className="px-3 py-1.5 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 font-semibold cursor-pointer disabled:opacity-50"
                        >
                          {cancellingId === order.id
                            ? "Đang hủy..."
                            : "Hủy đơn hàng"}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Order Detail Modal */}
      {(detailOrder || loadingDetail) && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setDetailOrder(null)}
        >
          <div
            className="bg-white rounded-3xl max-w-xl w-full p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {loadingDetail || !detailOrder ? (
              <div className="py-10 text-center text-slate-500">
                Đang tải chi tiết đơn hàng...
              </div>
            ) : (
              <>
                <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
                  <div>
                    <div className="text-xs text-slate-500">Chi tiết đơn hàng</div>
                    <h3 className="text-lg font-mono font-extrabold text-slate-900">
                      {detailOrder.order_code}
                    </h3>
                    <div className="text-xs text-slate-400">
                      Đặt lúc: {formatDateTime(detailOrder.created_at)}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDetailOrder(null)}
                    className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 font-bold text-slate-600 cursor-pointer"
                  >
                    ✕
                  </button>
                </div>

                <div className="rounded-2xl bg-slate-50 p-4 text-xs space-y-1.5 text-slate-700">
                  <div>
                    <strong>Người nhận:</strong> {detailOrder.shipping_name} —{" "}
                    {detailOrder.shipping_phone}
                  </div>
                  <div>
                    <strong>Địa chỉ giao:</strong> {detailOrder.shipping_address}
                  </div>
                  {detailOrder.coupon && (
                    <div>
                      <strong>Mã khuyến mãi:</strong>{" "}
                      <span className="font-mono font-bold text-blue-700">
                        {detailOrder.coupon.code}
                      </span>
                    </div>
                  )}
                  {detailOrder.note && (
                    <div>
                      <strong>Ghi chú:</strong> {detailOrder.note}
                    </div>
                  )}
                </div>

                <div className="divide-y divide-slate-100 border border-slate-200 rounded-2xl px-4">
                  {(detailOrder.items || []).map((it) => (
                    <div
                      key={it.id}
                      className="py-3 flex items-center justify-between text-sm gap-3"
                    >
                      <div>
                        <div className="font-semibold text-slate-900">
                          {it.product_name}
                        </div>
                        <div className="text-xs text-slate-500">
                          {formatVnd(it.price)} × {it.quantity}
                        </div>
                      </div>
                      <div className="font-bold text-slate-900">
                        {formatVnd(it.total)}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="space-y-1.5 text-sm pt-1">
                  <div className="flex justify-between text-slate-600">
                    <span>Tạm tính</span>
                    <span>{formatVnd(detailOrder.subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-emerald-600">
                    <span>Giảm giá</span>
                    <span>−{formatVnd(detailOrder.discount_amount)}</span>
                  </div>
                  <div className="flex justify-between text-base font-extrabold text-slate-900 pt-2 border-t border-slate-100">
                    <span>Tổng thanh toán</span>
                    <span className="text-rose-600">
                      {formatVnd(detailOrder.total_amount)}
                    </span>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function MemberOrdersPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-5xl mx-auto px-4 py-14 text-center text-slate-500">
          Đang tải đơn hàng...
        </div>
      }
    >
      <OrdersContent />
    </Suspense>
  );
}
