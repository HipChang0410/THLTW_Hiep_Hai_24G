"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useState } from "react";
import {
  ApiError,
  apiFetch,
  formatDateTime,
  formatVnd,
  Order,
  ORDER_STATUS_META,
} from "@/lib/api";
import { notifyStoreSync } from "@/lib/sync";
import PageHeader from "@/components/admin/PageHeader";

const ORDER_STATUSES = [
  { value: "pending", label: "Chờ xác nhận" },
  { value: "confirmed", label: "Đã xác nhận" },
  { value: "shipping", label: "Đang giao" },
  { value: "completed", label: "Hoàn thành" },
  { value: "cancelled", label: "Đã hủy" },
];

function AdminOrdersContent() {
  const searchParams = useSearchParams();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState(
    searchParams.get("status") || "all"
  );
  const [keyword, setKeyword] = useState(searchParams.get("q") || "");
  const [updatingId, setUpdatingId] = useState<number | null>(null);
  const [toast, setToast] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const showToast = useCallback((type: "success" | "error", text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 4000);
  }, []);

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (statusFilter !== "all") params.set("status", statusFilter);
      if (keyword.trim()) params.set("keyword", keyword.trim());
      const res = await apiFetch<{ data: Order[] }>(
        `/admin/orders?${params.toString()}`,
        { auth: "admin" }
      );
      setOrders(res.data || []);
    } catch (err) {
      showToast(
        "error",
        err instanceof ApiError ? err.message : "Lỗi tải đơn hàng."
      );
    } finally {
      setLoading(false);
    }
  }, [statusFilter, keyword, showToast]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  async function handleStatusChange(order: Order, nextStatus: string) {
    if (
      nextStatus === "cancelled" &&
      !window.confirm(
        `Hủy đơn hàng ${order.order_code}? Tồn kho sẽ được hoàn lại tự động.`
      )
    ) {
      return;
    }
    setUpdatingId(order.id);
    try {
      const res = await apiFetch<{ message: string }>(
        `/admin/orders/${order.id}/status`,
        { method: "PATCH", auth: "admin", body: { status: nextStatus } }
      );
      showToast("success", res.message);
      await fetchOrders();
      notifyStoreSync("all", "admin");
    } catch (err) {
      showToast(
        "error",
        err instanceof ApiError ? err.message : "Không thể cập nhật trạng thái."
      );
    } finally {
      setUpdatingId(null);
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title={`Quản lý đơn hàng (${orders.length})`}
        subtitle="Đồng bộ trực tiếp với tài khoản khách hàng · Hủy đơn tự động hoàn kho"
      />

      {toast && (
        <div
          className={`rounded-xl px-4 py-3 text-sm font-semibold border ${
            toast.type === "success"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-rose-50 border-rose-200 text-rose-700"
          }`}
        >
          {toast.text}
        </div>
      )}

      <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <input
            type="text"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="Tìm mã đơn, tên khách, SĐT..."
            className="input w-64"
          />
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setStatusFilter("all")}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                statusFilter === "all"
                  ? "bg-slate-900 text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              Tất cả
            </button>
            {ORDER_STATUSES.map((s) => (
              <button
                key={s.value}
                type="button"
                onClick={() => setStatusFilter(s.value)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                  statusFilter === s.value
                    ? "bg-brand text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
        {loading ? (
          <div className="py-10 text-center text-sm text-slate-500">
            Đang tải đơn hàng...
          </div>
        ) : orders.length === 0 ? (
          <div className="py-10 text-center text-sm text-slate-500">
            Không có đơn hàng nào khớp bộ lọc.
          </div>
        ) : (
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">Mã đơn</th>
                <th className="px-4 py-3">Người nhận</th>
                <th className="px-4 py-3">Điện thoại</th>
                <th className="px-4 py-3">Tổng tiền</th>
                <th className="px-4 py-3">Ngày đặt</th>
                <th className="px-4 py-3">Trạng thái</th>
                <th className="px-4 py-3 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {orders.map((o) => {
                const st = ORDER_STATUS_META[o.status] || {
                  label: o.status,
                  cls: "bg-slate-100 text-slate-700 border-slate-200",
                };
                return (
                  <tr key={o.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-mono font-bold text-slate-900">
                      {o.order_code}
                      {o.coupon && (
                        <span className="ml-1.5 text-[10px] px-1.5 py-0.5 rounded-full bg-purple-50 text-purple-700 font-bold">
                          {o.coupon.code}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-900">
                      {o.shipping_name}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {o.shipping_phone}
                    </td>
                    <td className="px-4 py-3 font-bold text-accent whitespace-nowrap">
                      {formatVnd(o.total_amount)}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500 whitespace-nowrap">
                      {formatDateTime(o.created_at)}
                    </td>
                    <td className="px-4 py-3">
                      <select
                        disabled={updatingId === o.id}
                        value={o.status}
                        onChange={(e) => handleStatusChange(o, e.target.value)}
                        className={`text-xs font-bold px-2.5 py-1 rounded-full border cursor-pointer ${st.cls}`}
                      >
                        {ORDER_STATUSES.map((s) => (
                          <option key={s.value} value={s.value}>
                            {s.label}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <Link
                        href={`/admin/orders/${o.id}`}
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
        )}
      </div>
    </div>
  );
}

export default function AdminOrdersPage() {
  return (
    <Suspense
      fallback={
        <div className="py-10 text-center text-sm text-slate-500">
          Đang tải...
        </div>
      }
    >
      <AdminOrdersContent />
    </Suspense>
  );
}
