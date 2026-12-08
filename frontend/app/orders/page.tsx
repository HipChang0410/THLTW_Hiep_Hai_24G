"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { apiFetch, formatVnd, getStoredToken, Order } from "@/lib/api";
import { subscribeStoreSync } from "@/lib/sync";

const STATUS_META: Record<string, { label: string; cls: string }> = {
  pending: {
    label: "Chờ xác nhận",
    cls: "bg-amber-50 text-amber-800 border-amber-200",
  },
  confirmed: {
    label: "Đã xác nhận",
    cls: "bg-blue-50 text-blue-700 border-blue-200",
  },
  shipping: {
    label: "Đang giao hàng",
    cls: "bg-indigo-50 text-indigo-700 border-indigo-200",
  },
  completed: {
    label: "Hoàn thành",
    cls: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  cancelled: {
    label: "Đã hủy",
    cls: "bg-rose-50 text-rose-700 border-rose-200",
  },
};

export default function MemberOrdersPage() {
  const [loggedIn, setLoggedIn] = useState(false);
  const [loading, setLoading] = useState(true);
  const [orders, setOrders] = useState<Order[]>([]);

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

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-14 text-center text-slate-500">
        Đang tải danh sách đơn hàng...
      </div>
    );
  }

  if (!loggedIn) {
    return (
      <div className="max-w-md mx-auto px-4 py-14">
        <div className="bg-white rounded-3xl border border-slate-200 p-8 text-center space-y-4">
          <div className="text-4xl">📦</div>
          <h1 className="text-xl font-bold text-slate-900">
            Đăng nhập để xem Đơn hàng
          </h1>
          <Link
            href="/login"
            className="inline-block px-5 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700"
          >
            Đăng nhập ngay
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Lịch sử đơn hàng của bạn
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            API: <code>GET /api/orders</code> ·{" "}
            <code>GET /api/orders/&#123;id&#125;</code>
          </p>
        </div>
        <Link
          href="/"
          className="px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700"
        >
          Mua thêm sản phẩm
        </Link>
      </div>

      {orders.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center space-y-3">
          <div className="text-4xl">📦</div>
          <div className="font-bold text-slate-900">
            Bạn chưa có đơn hàng nào
          </div>
          <Link
            href="/cart"
            className="inline-block px-4 py-2 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Đi tới giỏ hàng
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => {
            const st = STATUS_META[order.status] || {
              label: order.status,
              cls: "bg-slate-100 text-slate-700 border-slate-200",
            };
            return (
              <div
                key={order.id}
                className="bg-white rounded-3xl border border-slate-200 p-5 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
                  <div>
                    <span className="font-mono font-bold text-slate-900">
                      {order.order_code}
                    </span>
                    <span className="text-xs text-slate-400 ml-2">
                      {order.created_at?.slice(0, 19).replace("T", " ")}
                    </span>
                  </div>
                  <span
                    className={`text-xs font-semibold px-3 py-1 rounded-full border ${st.cls}`}
                  >
                    {st.label}
                  </span>
                </div>

                <div className="divide-y divide-slate-100">
                  {(order.items || []).map((item) => (
                    <div
                      key={item.id}
                      className="py-2 flex items-center justify-between text-sm"
                    >
                      <div>
                        <span className="font-medium text-slate-900">
                          {item.product_name}
                        </span>
                        <span className="text-slate-500 ml-2">
                          × {item.quantity}
                        </span>
                      </div>
                      <span className="font-semibold text-slate-900">
                        {formatVnd(Number(item.total))}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="bg-slate-50 rounded-2xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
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
                  <div className="sm:text-right space-y-0.5">
                    <div className="text-slate-500">
                      Tạm tính: {formatVnd(Number(order.subtotal))} · Giảm:{" "}
                      {formatVnd(Number(order.discount_amount))}
                    </div>
                    <div className="text-base font-bold text-rose-600">
                      Tổng: {formatVnd(Number(order.total_amount))}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
