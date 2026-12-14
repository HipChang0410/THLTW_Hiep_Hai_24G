"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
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
  { value: "shipping", label: "Đang giao hàng" },
  { value: "completed", label: "Hoàn thành" },
  { value: "cancelled", label: "Đã hủy" },
];

export default function AdminOrderDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params?.id;

  const [order, setOrder] = useState<Order | null>(null);
  const [nextStatus, setNextStatus] = useState("confirmed");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const loadOrder = useCallback(async () => {
    if (!id) return;
    try {
      const res = await apiFetch<{ data: Order }>(`/admin/orders/${id}`, {
        auth: "admin",
      });
      setOrder(res.data);
      setNextStatus(res.data.status);
    } catch {
      setError(`Không tìm thấy đơn hàng #${id}.`);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadOrder();
  }, [loadOrder]);

  async function handleUpdateStatus() {
    if (!order) return;
    if (
      nextStatus === "cancelled" &&
      !window.confirm(
        `Hủy đơn hàng ${order.order_code}? Tồn kho sẽ được hoàn lại tự động.`
      )
    ) {
      return;
    }
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      const res = await apiFetch<{ message: string; data: Order }>(
        `/admin/orders/${order.id}/status`,
        { method: "PATCH", auth: "admin", body: { status: nextStatus } }
      );
      setOrder(res.data);
      setNotice(res.message);
      notifyStoreSync("all", "admin");
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Không thể cập nhật trạng thái."
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="py-12 text-center text-sm text-slate-500">
        Đang tải chi tiết đơn hàng...
      </div>
    );
  }

  if (!order) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center space-y-3">
        <div className="font-bold text-slate-900">
          {error || "Không tìm thấy đơn hàng"}
        </div>
        <Link href="/admin/orders" className="btn text-xs">
          ← Danh sách đơn hàng
        </Link>
      </div>
    );
  }

  const st = ORDER_STATUS_META[order.status] || {
    label: order.status,
    cls: "bg-slate-100 text-slate-700 border-slate-200",
  };
  const isFinal = order.status === "completed" || order.status === "cancelled";

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Đơn hàng ${order.order_code}`}
        subtitle={`Đặt lúc ${formatDateTime(order.created_at)}`}
        actionHref="/admin/orders"
        actionLabel="← Danh sách đơn hàng"
      />

      {notice && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800">
          ✓ {notice}
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700">
          {error}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[1fr_340px] items-start">
        {/* Danh sách sản phẩm trong đơn */}
        <section className="space-y-4">
          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3">Sản phẩm</th>
                  <th className="px-4 py-3">Đơn giá</th>
                  <th className="px-4 py-3 text-center">SL</th>
                  <th className="px-4 py-3 text-right">Thành tiền</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(order.items || []).map((item) => (
                  <tr key={item.id}>
                    <td className="px-4 py-3 font-semibold text-slate-900">
                      {item.product_name}
                    </td>
                    <td className="px-4 py-3">{formatVnd(item.price)}</td>
                    <td className="px-4 py-3 text-center">{item.quantity}</td>
                    <td className="px-4 py-3 text-right font-bold">
                      {formatVnd(item.total)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-1.5 text-sm shadow-xs">
            <div className="flex justify-between text-slate-600">
              <span>Tạm tính</span>
              <span>{formatVnd(order.subtotal)}</span>
            </div>
            <div className="flex justify-between text-emerald-600">
              <span>
                Giảm giá {order.coupon ? `(${order.coupon.code})` : ""}
              </span>
              <span>−{formatVnd(order.discount_amount)}</span>
            </div>
            <div className="flex justify-between pt-2 border-t border-slate-100 text-lg font-extrabold">
              <span>Tổng cộng</span>
              <span className="text-accent">{formatVnd(order.total_amount)}</span>
            </div>
          </div>
        </section>

        {/* Thông tin giao hàng & xử lý đơn */}
        <aside className="space-y-4">
          <div className="space-y-2 rounded-2xl border border-slate-200 bg-white p-5 text-sm shadow-xs">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <span className="font-extrabold text-slate-900">
                Thông tin người nhận
              </span>
              <span
                className={`text-xs font-bold px-2.5 py-0.5 rounded-full border ${st.cls}`}
              >
                {st.label}
              </span>
            </div>
            <p className="text-slate-800 font-semibold">
              {order.shipping_name} – {order.shipping_phone}
            </p>
            <p className="text-xs text-slate-600">{order.shipping_address}</p>
            {order.note && (
              <p className="text-xs text-slate-500 italic bg-slate-50 p-2.5 rounded-xl">
                Ghi chú: {order.note}
              </p>
            )}
            {order.member && (
              <div className="pt-2 border-t border-slate-100 text-xs text-slate-500">
                Tài khoản:{" "}
                <Link
                  href={`/admin/users/${order.member.id}`}
                  className="font-bold text-brand hover:underline"
                >
                  {order.member.full_name} ({order.member.email})
                </Link>
              </div>
            )}
          </div>

          <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 text-sm shadow-xs">
            <p className="font-extrabold text-slate-900">
              {isFinal ? "Trạng thái cuối (có thể mở lại)" : "Xử lý đơn hàng"}
            </p>
            <select
              value={nextStatus}
              onChange={(e) => setNextStatus(e.target.value)}
              className="input"
            >
              {ORDER_STATUSES.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
            <button
              type="button"
              disabled={saving || nextStatus === order.status}
              onClick={handleUpdateStatus}
              className="btn w-full py-2.5"
            >
              {saving ? "Đang cập nhật..." : "Cập nhật trạng thái"}
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}
