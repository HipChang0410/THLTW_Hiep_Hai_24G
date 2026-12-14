"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import {
  ApiError,
  apiFetch,
  Coupon,
  formatDateTime,
  formatVnd,
  Member,
  Order,
  ORDER_STATUS_META,
} from "@/lib/api";
import { notifyStoreSync } from "@/lib/sync";

const ORDER_STATUSES: { value: string; label: string; color: string }[] = [
  {
    value: "pending",
    label: "Chờ xác nhận",
    color: "bg-amber-50 text-amber-800 border-amber-200",
  },
  {
    value: "confirmed",
    label: "Đã xác nhận",
    color: "bg-blue-50 text-blue-700 border-blue-200",
  },
  {
    value: "shipping",
    label: "Đang giao",
    color: "bg-indigo-50 text-indigo-700 border-indigo-200",
  },
  {
    value: "completed",
    label: "Hoàn thành",
    color: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  {
    value: "cancelled",
    label: "Đã hủy",
    color: "bg-rose-50 text-rose-700 border-rose-200",
  },
];

const NEXT_STEP: Record<string, { status: string; label: string } | undefined> =
  {
    pending: { status: "confirmed", label: "✓ Xác nhận đơn" },
    confirmed: { status: "shipping", label: "🚚 Giao hàng" },
    shipping: { status: "completed", label: "✔ Hoàn thành" },
  };

export function AdminOrdersTab({
  syncTick,
  initialStatusFilter,
  onToast,
  onDataChanged,
}: {
  syncTick: number;
  initialStatusFilter?: string;
  onToast: (type: "success" | "error", text: string) => void;
  onDataChanged: () => void;
}) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState(initialStatusFilter || "all");
  const [keyword, setKeyword] = useState("");
  const [updatingId, setUpdatingId] = useState<number | null>(null);
  const [detailOrder, setDetailOrder] = useState<Order | null>(null);

  useEffect(() => {
    if (initialStatusFilter) {
      setStatusFilter(initialStatusFilter);
    }
  }, [initialStatusFilter]);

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
      onToast(
        "error",
        err instanceof ApiError ? err.message : "Lỗi tải danh sách đơn hàng."
      );
    } finally {
      setLoading(false);
    }
  }, [statusFilter, keyword, onToast]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders, syncTick]);

  async function handleStatusChange(order: Order, nextStatus: string) {
    if (
      nextStatus === "cancelled" &&
      !window.confirm(
        `Hủy đơn hàng ${order.order_code}? Tồn kho sản phẩm sẽ được hoàn lại tự động.`
      )
    ) {
      return;
    }
    setUpdatingId(order.id);
    try {
      const res = await apiFetch<{ message: string; data?: Order }>(
        `/admin/orders/${order.id}/status`,
        { method: "PATCH", auth: "admin", body: { status: nextStatus } }
      );
      onToast("success", res.message);
      if (detailOrder?.id === order.id && res.data) {
        setDetailOrder(res.data);
      }
      await fetchOrders();
      notifyStoreSync("all", "admin");
      onDataChanged();
    } catch (err) {
      onToast(
        "error",
        err instanceof ApiError
          ? err.message
          : "Không thể cập nhật trạng thái đơn."
      );
    } finally {
      setUpdatingId(null);
    }
  }

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-extrabold text-slate-900">
            Quản lý Đơn hàng ({orders.length})
          </h2>
          <p className="text-xs text-slate-500">
            Cập nhật trạng thái đồng bộ trực tiếp tới khách hàng · Hủy đơn tự
            động hoàn kho
          </p>
        </div>
        <input
          type="text"
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          placeholder="Tìm mã đơn, tên khách, SĐT..."
          className="px-3.5 py-2 rounded-xl border border-slate-300 text-sm w-64 focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />
      </div>

      {/* Status Filter Pills */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setStatusFilter("all")}
          className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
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
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
              statusFilter === s.value
                ? "bg-indigo-600 text-white"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            {s.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="py-12 text-center text-sm text-slate-500">
          Đang tải đơn hàng...
        </div>
      ) : orders.length === 0 ? (
        <div className="py-12 text-center text-sm text-slate-500">
          Chưa có đơn hàng nào khớp bộ lọc.
        </div>
      ) : (
        <div className="space-y-3">
          {orders.map((order) => {
            const st =
              ORDER_STATUSES.find((s) => s.value === order.status) ||
              ORDER_STATUSES[0];
            const nextAction = NEXT_STEP[order.status];

            return (
              <div
                key={order.id}
                className="rounded-2xl border border-slate-200 p-4 space-y-3 hover:border-indigo-200 transition"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono font-extrabold text-slate-900">
                        {order.order_code}
                      </span>
                      <span
                        className={`text-xs px-2.5 py-0.5 rounded-full border font-bold ${st.color}`}
                      >
                        {st.label}
                      </span>
                      {order.coupon && (
                        <span className="text-[11px] px-2 py-0.5 rounded-full bg-purple-50 text-purple-700 font-bold">
                          🎟️ {order.coupon.code}
                        </span>
                      )}
                      <span className="text-[11px] text-slate-400">
                        {formatDateTime(order.created_at)}
                      </span>
                    </div>
                    <div className="text-xs text-slate-600">
                      Khách nhận:{" "}
                      <strong className="text-slate-900">
                        {order.shipping_name}
                      </strong>{" "}
                      ({order.shipping_phone}) · {order.shipping_address}
                    </div>
                    {order.note && (
                      <div className="text-xs text-slate-500 italic">
                        Ghi chú: {order.note}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <div className="text-right mr-1">
                      <div className="text-base font-extrabold text-rose-600">
                        {formatVnd(order.total_amount)}
                      </div>
                      {Number(order.discount_amount) > 0 && (
                        <div className="text-[11px] text-emerald-600 font-medium">
                          Giảm {formatVnd(order.discount_amount)}
                        </div>
                      )}
                    </div>

                    {nextAction && (
                      <button
                        type="button"
                        disabled={updatingId === order.id}
                        onClick={() =>
                          handleStatusChange(order, nextAction.status)
                        }
                        className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition cursor-pointer disabled:opacity-50"
                      >
                        {nextAction.label}
                      </button>
                    )}

                    <select
                      disabled={updatingId === order.id}
                      value={order.status}
                      onChange={(e) => handleStatusChange(order, e.target.value)}
                      className="px-2.5 py-1.5 rounded-xl border border-slate-300 text-xs font-semibold bg-white cursor-pointer disabled:opacity-50"
                    >
                      {ORDER_STATUSES.map((s) => (
                        <option key={s.value} value={s.value}>
                          {s.label}
                        </option>
                      ))}
                    </select>

                    <button
                      type="button"
                      onClick={() => setDetailOrder(order)}
                      className="px-2.5 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-100 text-xs font-semibold text-slate-700 cursor-pointer"
                    >
                      Chi tiết
                    </button>
                  </div>
                </div>

                {order.items && order.items.length > 0 && (
                  <div className="bg-slate-50 rounded-xl p-3 text-xs space-y-1.5">
                    {order.items.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between text-slate-700"
                      >
                        <span>
                          {item.product_name}{" "}
                          <span className="text-slate-400">
                            × {item.quantity}
                          </span>
                        </span>
                        <span className="font-semibold">
                          {formatVnd(item.total)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Admin Order Detail Modal */}
      {detailOrder && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setDetailOrder(null)}
        >
          <div
            className="bg-white rounded-3xl max-w-xl w-full p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <div className="text-xs text-slate-500">Hồ sơ đơn hàng</div>
                <h3 className="text-lg font-mono font-extrabold text-slate-900">
                  {detailOrder.order_code}
                </h3>
                <div className="text-xs text-slate-400">
                  Ngày đặt: {formatDateTime(detailOrder.created_at)}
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

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="bg-slate-50 rounded-2xl p-3.5 space-y-1">
                <div className="font-bold text-slate-800 uppercase text-[11px]">
                  Thông tin giao hàng
                </div>
                <div>
                  <strong>Người nhận:</strong> {detailOrder.shipping_name}
                </div>
                <div>
                  <strong>SĐT:</strong> {detailOrder.shipping_phone}
                </div>
                <div>
                  <strong>Địa chỉ:</strong> {detailOrder.shipping_address}
                </div>
                {detailOrder.note && (
                  <div>
                    <strong>Ghi chú:</strong> {detailOrder.note}
                  </div>
                )}
              </div>

              <div className="bg-slate-50 rounded-2xl p-3.5 space-y-1">
                <div className="font-bold text-slate-800 uppercase text-[11px]">
                  Tài khoản đặt hàng
                </div>
                <div>
                  <strong>Họ tên:</strong>{" "}
                  {detailOrder.member?.full_name || "—"}
                </div>
                <div>
                  <strong>Email:</strong> {detailOrder.member?.email || "—"}
                </div>
                <div>
                  <strong>Trạng thái:</strong>{" "}
                  <span className="font-bold text-indigo-700">
                    {ORDER_STATUS_META[detailOrder.status]?.label ||
                      detailOrder.status}
                  </span>
                </div>
              </div>
            </div>

            <div className="border border-slate-200 rounded-2xl divide-y divide-slate-100 px-4">
              {(detailOrder.items || []).map((item) => (
                <div
                  key={item.id}
                  className="py-2.5 flex items-center justify-between text-sm"
                >
                  <div>
                    <div className="font-semibold text-slate-900">
                      {item.product_name}
                    </div>
                    <div className="text-xs text-slate-500">
                      {formatVnd(item.price)} × {item.quantity}
                    </div>
                  </div>
                  <div className="font-bold text-slate-900">
                    {formatVnd(item.total)}
                  </div>
                </div>
              ))}
            </div>

            <div className="space-y-1 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Tạm tính</span>
                <span>{formatVnd(detailOrder.subtotal)}</span>
              </div>
              <div className="flex justify-between text-emerald-600">
                <span>
                  Giảm giá{" "}
                  {detailOrder.coupon ? `(${detailOrder.coupon.code})` : ""}
                </span>
                <span>−{formatVnd(detailOrder.discount_amount)}</span>
              </div>
              <div className="flex justify-between font-extrabold text-base text-slate-900 pt-2 border-t border-slate-100">
                <span>Tổng thanh toán</span>
                <span className="text-rose-600">
                  {formatVnd(detailOrder.total_amount)}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function AdminCouponsTab({
  syncTick,
  onToast,
  onDataChanged,
}: {
  syncTick: number;
  onToast: (type: "success" | "error", text: string) => void;
  onDataChanged: () => void;
}) {
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [loading, setLoading] = useState(true);
  const [keyword, setKeyword] = useState("");
  const [editing, setEditing] = useState<Coupon | null>(null);
  const [form, setForm] = useState({
    code: "",
    discount_type: "percent" as "percent" | "fixed",
    discount_value: "",
    min_order_amount: "0",
    usage_limit: "",
    expires_at: "",
    status: "1",
  });

  const fetchCoupons = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch<{ data: Coupon[] }>(
        `/admin/coupons?keyword=${encodeURIComponent(keyword.trim())}`,
        { auth: "admin" }
      );
      setCoupons(res.data || []);
    } catch (err) {
      onToast(
        "error",
        err instanceof ApiError ? err.message : "Lỗi tải mã giảm giá."
      );
    } finally {
      setLoading(false);
    }
  }, [keyword, onToast]);

  useEffect(() => {
    fetchCoupons();
  }, [fetchCoupons, syncTick]);

  function resetForm() {
    setEditing(null);
    setForm({
      code: "",
      discount_type: "percent",
      discount_value: "",
      min_order_amount: "0",
      usage_limit: "",
      expires_at: "",
      status: "1",
    });
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    try {
      const payload = {
        code: form.code.trim().toUpperCase(),
        discount_type: form.discount_type,
        discount_value: Number(form.discount_value),
        min_order_amount: Number(form.min_order_amount) || 0,
        usage_limit: form.usage_limit ? Number(form.usage_limit) : null,
        expires_at: form.expires_at || null,
        status: Number(form.status),
      };
      if (editing) {
        const res = await apiFetch<{ message: string }>(
          `/admin/coupons/${editing.id}`,
          { method: "PUT", auth: "admin", body: payload }
        );
        onToast("success", res.message);
      } else {
        const res = await apiFetch<{ message: string }>("/admin/coupons", {
          method: "POST",
          auth: "admin",
          body: payload,
        });
        onToast("success", res.message);
      }
      resetForm();
      await fetchCoupons();
      notifyStoreSync("coupons", "admin");
      onDataChanged();
    } catch (err) {
      onToast(
        "error",
        err instanceof ApiError ? err.message : "Không thể lưu mã giảm giá."
      );
    }
  }

  async function handleToggle(c: Coupon) {
    try {
      const res = await apiFetch<{ message: string }>(
        `/admin/coupons/${c.id}/toggle`,
        { method: "PATCH", auth: "admin" }
      );
      onToast("success", res.message);
      await fetchCoupons();
      notifyStoreSync("coupons", "admin");
      onDataChanged();
    } catch (err) {
      onToast(
        "error",
        err instanceof ApiError ? err.message : "Không thể đổi trạng thái."
      );
    }
  }

  async function handleDelete(c: Coupon) {
    if (!window.confirm(`Xóa mã giảm giá ${c.code}?`)) return;
    try {
      const res = await apiFetch<{ message: string }>(`/admin/coupons/${c.id}`, {
        method: "DELETE",
        auth: "admin",
      });
      onToast("success", res.message);
      if (editing?.id === c.id) resetForm();
      await fetchCoupons();
      notifyStoreSync("coupons", "admin");
      onDataChanged();
    } catch (err) {
      onToast(
        "error",
        err instanceof ApiError ? err.message : "Không thể xóa mã giảm giá."
      );
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
      <form
        onSubmit={handleSave}
        className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3.5 shadow-xs"
      >
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h2 className="font-extrabold text-slate-900">
            {editing ? `Sửa mã ${editing.code}` : "Tạo mã giảm giá"}
          </h2>
          {editing && (
            <button
              type="button"
              onClick={resetForm}
              className="text-xs font-semibold text-slate-500 hover:text-slate-900 cursor-pointer"
            >
              Hủy
            </button>
          )}
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">
            Mã Coupon *
          </label>
          <input
            type="text"
            required
            value={form.code}
            onChange={(e) => setForm({ ...form, code: e.target.value })}
            placeholder="SALE20"
            className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm uppercase font-mono"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Loại giảm
            </label>
            <select
              value={form.discount_type}
              onChange={(e) =>
                setForm({
                  ...form,
                  discount_type: e.target.value as "percent" | "fixed",
                })
              }
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
            >
              <option value="percent">Phần trăm (%)</option>
              <option value="fixed">Số tiền cố định (₫)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Giá trị *
            </label>
            <input
              type="number"
              required
              min={0}
              max={form.discount_type === "percent" ? 100 : undefined}
              value={form.discount_value}
              onChange={(e) =>
                setForm({ ...form, discount_value: e.target.value })
              }
              placeholder={form.discount_type === "percent" ? "10" : "500000"}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Đơn tối thiểu (₫)
            </label>
            <input
              type="number"
              min={0}
              value={form.min_order_amount}
              onChange={(e) =>
                setForm({ ...form, min_order_amount: e.target.value })
              }
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Giới hạn lượt
            </label>
            <input
              type="number"
              min={1}
              value={form.usage_limit}
              onChange={(e) =>
                setForm({ ...form, usage_limit: e.target.value })
              }
              placeholder="Không giới hạn"
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Hạn sử dụng
            </label>
            <input
              type="date"
              value={form.expires_at}
              onChange={(e) => setForm({ ...form, expires_at: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Trạng thái
            </label>
            <select
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
            >
              <option value="1">Kích hoạt</option>
              <option value="0">Tạm tắt</option>
            </select>
          </div>
        </div>

        <button
          type="submit"
          className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm cursor-pointer transition"
        >
          {editing ? "Lưu mã & Đồng bộ Shop" : "Thêm mã & Đồng bộ Shop"}
        </button>
      </form>

      <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-5 space-y-4 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-extrabold text-slate-900">
              Danh sách mã khuyến mãi ({coupons.length})
            </h3>
            <p className="text-xs text-slate-500">
              Mã đang bật sẽ hiển thị trực tiếp ở Trang chủ & Giỏ hàng của khách
            </p>
          </div>
          <input
            type="text"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="Tìm mã coupon..."
            className="px-3 py-1.5 rounded-xl border border-slate-300 text-sm w-48"
          />
        </div>

        {loading ? (
          <div className="py-8 text-center text-sm text-slate-500">
            Đang tải...
          </div>
        ) : coupons.length === 0 ? (
          <div className="py-8 text-center text-sm text-slate-500">
            Chưa có mã khuyến mãi nào.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="border-b border-slate-200 text-xs text-slate-500 uppercase">
                  <th className="py-2 pr-3">Mã / Hạn dùng</th>
                  <th className="py-2 pr-3">Mức giảm</th>
                  <th className="py-2 pr-3">Đơn tối thiểu</th>
                  <th className="py-2 pr-3">Đã dùng</th>
                  <th className="py-2 pr-3">Trạng thái</th>
                  <th className="py-2 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {coupons.map((c) => {
                  const isExpired =
                    c.expires_at && new Date(c.expires_at) < new Date();
                  return (
                    <tr key={c.id} className="hover:bg-slate-50">
                      <td className="py-2.5 pr-3">
                        <div className="font-mono font-extrabold text-indigo-700">
                          {c.code}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {c.expires_at
                            ? `HSD: ${c.expires_at.slice(0, 10)}`
                            : "Không hết hạn"}
                          {isExpired && (
                            <span className="ml-1.5 text-rose-600 font-bold">
                              (Hết hạn)
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-2.5 pr-3 font-bold text-slate-800">
                        {c.discount_type === "percent"
                          ? `${Number(c.discount_value)}%`
                          : formatVnd(c.discount_value)}
                      </td>
                      <td className="py-2.5 pr-3 text-xs text-slate-600">
                        {formatVnd(c.min_order_amount)}
                      </td>
                      <td className="py-2.5 pr-3 text-xs text-slate-600">
                        {c.used_count} / {c.usage_limit ?? "∞"}
                      </td>
                      <td className="py-2.5 pr-3">
                        <button
                          type="button"
                          onClick={() => handleToggle(c)}
                          title="Bấm để bật/tắt mã giảm giá"
                          className={`text-xs px-2.5 py-0.5 rounded-full font-semibold cursor-pointer transition ${
                            c.status === 1
                              ? "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                              : "bg-slate-200 text-slate-600 hover:bg-slate-300"
                          }`}
                        >
                          {c.status === 1 ? "Hoạt động" : "Tạm tắt"}
                        </button>
                      </td>
                      <td className="py-2.5 text-right whitespace-nowrap space-x-2">
                        <button
                          type="button"
                          onClick={() => {
                            setEditing(c);
                            setForm({
                              code: c.code,
                              discount_type: c.discount_type,
                              discount_value: String(c.discount_value),
                              min_order_amount: String(c.min_order_amount ?? 0),
                              usage_limit: c.usage_limit
                                ? String(c.usage_limit)
                                : "",
                              expires_at: c.expires_at
                                ? c.expires_at.slice(0, 10)
                                : "",
                              status: String(c.status),
                            });
                          }}
                          className="text-xs font-semibold text-indigo-600 hover:underline cursor-pointer"
                        >
                          Sửa
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(c)}
                          className="text-xs font-semibold text-rose-600 hover:underline cursor-pointer"
                        >
                          Xóa
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export function AdminMembersTab({
  syncTick,
  onToast,
  onDataChanged,
}: {
  syncTick: number;
  onToast: (type: "success" | "error", text: string) => void;
  onDataChanged: () => void;
}) {
  const [members, setMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(true);
  const [keyword, setKeyword] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const fetchMembers = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (keyword.trim()) params.set("keyword", keyword.trim());
      if (statusFilter !== "all") params.set("status", statusFilter);
      const res = await apiFetch<{ data: Member[] }>(
        `/admin/members?${params.toString()}`,
        { auth: "admin" }
      );
      setMembers(res.data || []);
    } catch (err) {
      onToast(
        "error",
        err instanceof ApiError ? err.message : "Lỗi tải danh sách thành viên."
      );
    } finally {
      setLoading(false);
    }
  }, [keyword, statusFilter, onToast]);

  useEffect(() => {
    fetchMembers();
  }, [fetchMembers, syncTick]);

  async function handleToggle(m: Member) {
    const actionLabel = m.status === 1 ? "khóa" : "mở khóa";
    if (
      !window.confirm(
        `Xác nhận ${actionLabel} tài khoản thành viên "${m.full_name}" (${m.email})?`
      )
    ) {
      return;
    }
    try {
      const res = await apiFetch<{ message: string }>(
        `/admin/members/${m.id}/status`,
        { method: "PATCH", auth: "admin" }
      );
      onToast("success", res.message);
      await fetchMembers();
      onDataChanged();
    } catch (err) {
      onToast(
        "error",
        err instanceof ApiError ? err.message : "Không thể cập nhật trạng thái."
      );
    }
  }

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-extrabold text-slate-900">
            Danh sách Thành viên ({members.length})
          </h2>
          <p className="text-xs text-slate-500">
            Khóa tài khoản sẽ lập tức thu hồi toàn bộ phiên đăng nhập của thành
            viên
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <input
            type="text"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="Tìm tên, email, SĐT..."
            className="px-3 py-1.5 rounded-xl border border-slate-300 text-sm w-56"
          />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-1.5 rounded-xl border border-slate-300 text-xs bg-white font-semibold"
          >
            <option value="all">Mọi trạng thái</option>
            <option value="1">Đang hoạt động</option>
            <option value="0">Đã khóa</option>
          </select>
        </div>
      </div>

      {loading ? (
        <div className="py-8 text-center text-sm text-slate-500">
          Đang tải...
        </div>
      ) : members.length === 0 ? (
        <div className="py-8 text-center text-sm text-slate-500">
          Không tìm thấy thành viên phù hợp.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead>
              <tr className="border-b border-slate-200 text-xs text-slate-500 uppercase">
                <th className="py-2 pr-3">ID</th>
                <th className="py-2 pr-3">Họ tên / Email</th>
                <th className="py-2 pr-3">Điện thoại</th>
                <th className="py-2 pr-3">Địa chỉ</th>
                <th className="py-2 pr-3">Ngày tạo</th>
                <th className="py-2 pr-3">Trạng thái</th>
                <th className="py-2 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {members.map((m) => (
                <tr key={m.id} className="hover:bg-slate-50">
                  <td className="py-2.5 pr-3 font-mono text-xs text-slate-500">
                    #{m.id}
                  </td>
                  <td className="py-2.5 pr-3">
                    <div className="font-semibold text-slate-900">
                      {m.full_name}
                    </div>
                    <div className="text-xs text-slate-400">{m.email}</div>
                  </td>
                  <td className="py-2.5 pr-3 text-xs text-slate-600">
                    {m.phone || "—"}
                  </td>
                  <td className="py-2.5 pr-3 text-xs text-slate-600 max-w-xs truncate">
                    {m.address || "—"}
                  </td>
                  <td className="py-2.5 pr-3 text-xs text-slate-500 whitespace-nowrap">
                    {formatDateTime(m.created_at)}
                  </td>
                  <td className="py-2.5 pr-3">
                    <span
                      className={`text-xs px-2.5 py-0.5 rounded-full font-semibold ${
                        m.status === 1
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-rose-50 text-rose-700"
                      }`}
                    >
                      {m.status === 1 ? "Hoạt động" : "Đã khóa"}
                    </span>
                  </td>
                  <td className="py-2.5 text-right">
                    <button
                      type="button"
                      onClick={() => handleToggle(m)}
                      className={`text-xs font-bold hover:underline cursor-pointer ${
                        m.status === 1 ? "text-rose-600" : "text-emerald-600"
                      }`}
                    >
                      {m.status === 1 ? "Khóa" : "Mở khóa"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
