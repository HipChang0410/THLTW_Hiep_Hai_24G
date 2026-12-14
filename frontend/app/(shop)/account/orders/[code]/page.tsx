"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import {
  ApiError,
  apiFetch,
  formatDateTime,
  formatVnd,
  getStoredToken,
  Order,
  ORDER_STATUS_META,
} from "@/lib/api";
import { notifyStoreSync } from "@/lib/sync";
import AccountNav from "@/components/shop/AccountNav";

export default function AccountOrderDetailPage() {
  const params = useParams<{ code: string }>();
  const code = decodeURIComponent(params?.code || "");

  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const loadOrder = useCallback(async () => {
    if (!getStoredToken("member")) {
      setError("Vui lòng đăng nhập để xem chi tiết đơn hàng.");
      setLoading(false);
      return;
    }
    try {
      const res = await apiFetch<{ data: Order[] }>("/orders", {
        auth: "member",
      });
      const found = (res.data || []).find(
        (o) => o.order_code === code || String(o.id) === code
      );
      if (!found) {
        setError(`Không tìm thấy đơn hàng có mã "${code}".`);
        setOrder(null);
      } else {
        const detail = await apiFetch<{ data: Order }>(`/orders/${found.id}`, {
          auth: "member",
        });
        setOrder(detail.data);
      }
    } catch {
      setError("Không thể tải chi tiết đơn hàng.");
    } finally {
      setLoading(false);
    }
  }, [code]);

  useEffect(() => {
    loadOrder();
  }, [loadOrder]);

  async function handleCancel() {
    if (!order) return;
    if (
      !window.confirm(
        `Xác nhận hủy đơn hàng ${order.order_code}? Tồn kho sẽ được hoàn lại.`
      )
    ) {
      return;
    }
    setCancelling(true);
    try {
      const res = await apiFetch<{ message: string; data: Order }>(
        `/orders/${order.id}/cancel`,
        { method: "PATCH", auth: "member" }
      );
      setOrder(res.data);
      setNotice(res.message);
      notifyStoreSync("orders", "storefront");
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Không thể hủy đơn hàng."
      );
    } finally {
      setCancelling(false);
    }
  }

  const st = order
    ? ORDER_STATUS_META[order.status] || {
        label: order.status,
        cls: "bg-slate-100 text-slate-700 border-slate-200",
      }
    : null;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
      <div className="grid gap-6 md:grid-cols-[240px_1fr] items-start">
        <AccountNav active="/account/orders" />

        <section className="space-y-5">
          {loading ? (
            <div className="rounded-3xl border border-slate-200 bg-white p-10 text-center text-slate-500">
              Đang tải chi tiết đơn hàng...
            </div>
          ) : error || !order ? (
            <div className="rounded-3xl border border-slate-200 bg-white p-10 text-center space-y-3">
              <div className="text-4xl">😕</div>
              <div className="font-bold text-slate-900">
                {error || "Không tìm thấy đơn hàng"}
              </div>
              <Link href="/account/orders" className="btn text-xs">
                ← Quay lại Đơn hàng của tôi
              </Link>
            </div>
          ) : (
            <div className="rounded-3xl border border-slate-200 bg-white p-6 space-y-5 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
                <div>
                  <div className="text-xs text-slate-400">Chi tiết đơn hàng</div>
                  <h1 className="text-xl font-mono font-extrabold text-slate-900">
                    Đơn hàng {order.order_code}
                  </h1>
                </div>
                {st && (
                  <span
                    className={`text-xs font-bold px-3 py-1 rounded-full border ${st.cls}`}
                  >
                    {st.label}
                  </span>
                )}
              </div>

              {notice && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 font-medium">
                  ✓ {notice}
                </div>
              )}

              <div className="rounded-2xl bg-slate-50 p-4 text-sm text-slate-700 space-y-1">
                <div>
                  <b>Ngày đặt:</b> {formatDateTime(order.created_at)}
                </div>
                <div>
                  <b>Người nhận:</b> {order.shipping_name} –{" "}
                  {order.shipping_phone}
                </div>
                <div>
                  <b>Địa chỉ:</b> {order.shipping_address}
                </div>
                {order.note && (
                  <div>
                    <b>Ghi chú:</b> {order.note}
                  </div>
                )}
              </div>

              <div className="overflow-x-auto rounded-2xl border border-slate-200">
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
                        <td className="px-4 py-3 text-center">
                          {item.quantity}
                        </td>
                        <td className="px-4 py-3 text-right font-bold">
                          {formatVnd(item.total)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="space-y-1 text-right text-sm">
                <div className="text-slate-500">
                  Tạm tính: {formatVnd(order.subtotal)}
                  {Number(order.discount_amount) > 0 && (
                    <> · Giảm giá: −{formatVnd(order.discount_amount)}</>
                  )}
                </div>
                <div className="text-xl font-extrabold text-accent">
                  Tổng cộng: {formatVnd(order.total_amount)}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100">
                <Link href="/account/orders" className="btn-outline text-xs">
                  ← Danh sách đơn hàng
                </Link>
                {order.status === "pending" && (
                  <button
                    type="button"
                    disabled={cancelling}
                    onClick={handleCancel}
                    className="px-4 py-2 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold cursor-pointer disabled:opacity-50"
                  >
                    {cancelling ? "Đang hủy..." : "Hủy đơn hàng"}
                  </button>
                )}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
