"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  apiFetch,
  formatDateTime,
  formatVnd,
  getStoredToken,
  Order,
  ORDER_STATUS_META,
} from "@/lib/api";
import { subscribeStoreSync } from "@/lib/sync";
import AccountNav from "@/components/shop/AccountNav";

const FILTER_TABS = [
  { key: "all", label: "Tất cả" },
  { key: "pending", label: "Chờ xác nhận" },
  { key: "confirmed", label: "Đã xác nhận" },
  { key: "shipping", label: "Đang giao" },
  { key: "completed", label: "Hoàn thành" },
  { key: "cancelled", label: "Đã hủy" },
];

export default function AccountOrdersPage() {
  const [loggedIn, setLoggedIn] = useState(false);
  const [loading, setLoading] = useState(true);
  const [orders, setOrders] = useState<Order[]>([]);
  const [statusFilter, setStatusFilter] = useState("all");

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
    return () => unsub();
  }, [loadOrders]);

  const filteredOrders = useMemo(() => {
    if (statusFilter === "all") return orders;
    return orders.filter((o) => o.status === statusFilter);
  }, [orders, statusFilter]);

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-14 text-center text-slate-500">
        Đang tải đơn hàng của bạn...
      </div>
    );
  }

  if (!loggedIn) {
    return (
      <div className="max-w-md mx-auto px-4 py-16">
        <div className="bg-white rounded-3xl border border-slate-200 p-8 text-center space-y-4">
          <div className="text-4xl">📦</div>
          <h1 className="text-xl font-extrabold text-slate-900">
            Đăng nhập để xem Đơn hàng của tôi
          </h1>
          <Link href="/login?redirect=/account/orders" className="btn">
            Đăng nhập ngay
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
      <div className="grid gap-6 md:grid-cols-[240px_1fr] items-start">
        <AccountNav active="/account/orders" />

        <section className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-2xl font-extrabold text-slate-900">
                Đơn hàng của tôi ({orders.length})
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                Bấm vào Chi tiết để theo dõi tiến trình và hủy đơn chờ xác nhận
              </p>
            </div>
            <Link href="/products" className="btn text-xs">
              + Mua thêm sản phẩm
            </Link>
          </div>

          <div className="flex flex-wrap gap-2">
            {FILTER_TABS.map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => setStatusFilter(t.key)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                  statusFilter === t.key
                    ? "bg-slate-900 text-white"
                    : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {filteredOrders.length === 0 ? (
            <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center space-y-3">
              <div className="text-4xl">📦</div>
              <div className="font-bold text-slate-900">
                Không có đơn hàng nào
              </div>
              <Link href="/products" className="btn text-xs">
                Mua sắm ngay
              </Link>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3">Mã đơn</th>
                    <th className="px-4 py-3">Ngày đặt</th>
                    <th className="px-4 py-3">Tổng tiền</th>
                    <th className="px-4 py-3">Trạng thái</th>
                    <th className="px-4 py-3 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredOrders.map((o) => {
                    const st = ORDER_STATUS_META[o.status] || {
                      label: o.status,
                      cls: "bg-slate-100 text-slate-700 border-slate-200",
                    };
                    return (
                      <tr key={o.id} className="hover:bg-slate-50">
                        <td className="px-4 py-3 font-mono font-bold text-slate-900">
                          {o.order_code}
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-500 whitespace-nowrap">
                          {formatDateTime(o.created_at)}
                        </td>
                        <td className="px-4 py-3 font-bold text-accent whitespace-nowrap">
                          {formatVnd(o.total_amount)}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`text-xs font-bold px-2.5 py-0.5 rounded-full border ${st.cls}`}
                          >
                            {st.label}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <Link
                            href={`/account/orders/${encodeURIComponent(
                              o.order_code
                            )}`}
                            className="text-xs font-bold text-brand hover:underline"
                          >
                            Chi tiết →
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
