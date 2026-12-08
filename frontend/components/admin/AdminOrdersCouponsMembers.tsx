"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import {
  ApiError,
  apiFetch,
  Coupon,
  formatVnd,
  Member,
  Order,
} from "@/lib/api";
import { notifyStoreSync } from "@/lib/sync";

const ORDER_STATUSES: { value: string; label: string; color: string }[] = [
  { value: "pending", label: "Chờ xác nhận", color: "bg-amber-50 text-amber-700 border-amber-200" },
  { value: "confirmed", label: "Đã xác nhận", color: "bg-blue-50 text-blue-700 border-blue-200" },
  { value: "shipping", label: "Đang giao", color: "bg-indigo-50 text-indigo-700 border-indigo-200" },
  { value: "completed", label: "Hoàn thành", color: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  { value: "cancelled", label: "Đã hủy", color: "bg-rose-50 text-rose-700 border-rose-200" },
];

export function AdminOrdersTab({
  syncTick,
  onToast,
  onDataChanged,
}: {
  syncTick: number;
  onToast: (type: "success" | "error", text: string) => void;
  onDataChanged: () => void;
}) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("all");
  const [keyword, setKeyword] = useState("");
  const [updatingId, setUpdatingId] = useState<number | null>(null);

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
    setUpdatingId(order.id);
    try {
      const res = await apiFetch<{ message: string }>(
        `/admin/orders/${order.id}/status`,
        { method: "PATCH", auth: "admin", body: { status: nextStatus } }
      );
      onToast("success", res.message);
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
          <h2 className="font-bold text-slate-900">
            Quản lý Đơn hàng ({orders.length})
          </h2>
          <p className="text-xs text-slate-500">
            Đồng bộ trực tiếp với trang Đơn hàng của khách — hủy đơn tự động hoàn tồn kho
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <input
            type="text"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="Tìm mã đơn, tên, SĐT..."
            className="px-3 py-1.5 rounded-xl border border-slate-300 text-sm w-52"
          />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-1.5 rounded-xl border border-slate-300 text-sm bg-white"
          >
            <option value="all">Tất cả trạng thái</option>
            {ORDER_STATUSES.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {loading ? (
        <div className="py-10 text-center text-sm text-slate-500">
          Đang tải đơn hàng...
        </div>
      ) : orders.length === 0 ? (
        <div className="py-10 text-center text-sm text-slate-500">
          Chưa có đơn hàng nào khớp bộ lọc.
        </div>
      ) : (
        <div className="space-y-3">
          {orders.map((order) => {
            const st =
              ORDER_STATUSES.find((s) => s.value === order.status) ||
              ORDER_STATUSES[0];
            return (
              <div
                key={order.id}
                className="rounded-2xl border border-slate-200 p-4 space-y-3 hover:border-indigo-200 transition"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-slate-900">
                        {order.order_code}
                      </span>
                      <span
                        className={`text-xs px-2.5 py-0.5 rounded-full border font-semibold ${st.color}`}
                      >
                        {st.label}
                      </span>
                      {order.coupon && (
                        <span className="text-[11px] px-2 py-0.5 rounded-full bg-purple-50 text-purple-700 font-semibold">
                          Mã: {order.coupon.code}
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-slate-500">
                      Khách hàng:{" "}
                      <strong className="text-slate-700">
                        {order.shipping_name}
                      </strong>{" "}
                      ({order.shipping_phone}) · {order.shipping_address}
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <div className="text-base font-bold text-rose-600">
                        {formatVnd(Number(order.total_amount))}
                      </div>
                      {Number(order.discount_amount) > 0 && (
                        <div className="text-[11px] text-emerald-600">
                          Giảm {formatVnd(Number(order.discount_amount))}
                        </div>
                      )}
                    </div>
                    <select
                      disabled={updatingId === order.id}
                      value={order.status}
                      onChange={(e) => handleStatusChange(order, e.target.value)}
                      className="px-3 py-1.5 rounded-xl border border-slate-300 text-xs font-semibold bg-white cursor-pointer disabled:opacity-50"
                    >
                      {ORDER_STATUSES.map((s) => (
                        <option key={s.value} value={s.value}>
                          {s.label}
                        </option>
                      ))}
                    </select>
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
                          {formatVnd(Number(item.total))}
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
      const res = await apiFetch<{ data: Coupon[] }>("/admin/coupons", {
        auth: "admin",
      });
      setCoupons(res.data || []);
    } catch (err) {
      onToast(
        "error",
        err instanceof ApiError ? err.message : "Lỗi tải mã giảm giá."
      );
    } finally {
      setLoading(false);
    }
  }, [onToast]);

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

  async function handleDelete(c: Coupon) {
    if (!window.confirm(`Xóa mã giảm giá ${c.code}?`)) return;
    try {
      const res = await apiFetch<{ message: string }>(`/admin/coupons/${c.id}`, {
        method: "DELETE",
        auth: "admin",
      });
      onToast("success", res.message);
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
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <form
        onSubmit={handleSave}
        className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3.5 h-fit shadow-xs"
      >
        <div className="flex items-center justify-between">
          <h2 className="font-bold text-slate-900">
            {editing ? `Sửa mã ${editing.code}` : "Tạo mã giảm giá"}
          </h2>
          {editing && (
            <button
              type="button"
              onClick={resetForm}
              className="text-xs text-slate-500 hover:text-slate-900 cursor-pointer"
            >
              Hủy
            </button>
          )}
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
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
            <label className="block text-xs font-semibold text-slate-700 mb-1">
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
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Giá trị *
            </label>
            <input
              type="number"
              required
              min={0}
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
            <label className="block text-xs font-semibold text-slate-700 mb-1">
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
            <label className="block text-xs font-semibold text-slate-700 mb-1">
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
            <label className="block text-xs font-semibold text-slate-700 mb-1">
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
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Trạng thái
            </label>
            <select
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
            >
              <option value="1">Kích hoạt (1)</option>
              <option value="0">Tắt (0)</option>
            </select>
          </div>
        </div>

        <button
          type="submit"
          className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm cursor-pointer"
        >
          {editing ? "Lưu mã giảm giá" : "Thêm mã giảm giá"}
        </button>
      </form>

      <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-5 space-y-4 shadow-xs">
        <h3 className="font-bold text-slate-900">
          Danh sách mã khuyến mãi ({coupons.length})
        </h3>
        {loading ? (
          <div className="py-8 text-center text-sm text-slate-500">
            Đang tải...
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="border-b border-slate-200 text-xs text-slate-500 uppercase">
                  <th className="py-2 pr-3">Mã</th>
                  <th className="py-2 pr-3">Mức giảm</th>
                  <th className="py-2 pr-3">Đơn tối thiểu</th>
                  <th className="py-2 pr-3">Đã dùng</th>
                  <th className="py-2 pr-3">Trạng thái</th>
                  <th className="py-2 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {coupons.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50">
                    <td className="py-2.5 pr-3 font-mono font-bold text-indigo-700">
                      {c.code}
                    </td>
                    <td className="py-2.5 pr-3 font-semibold text-slate-800">
                      {c.discount_type === "percent"
                        ? `${Number(c.discount_value)}%`
                        : formatVnd(Number(c.discount_value))}
                    </td>
                    <td className="py-2.5 pr-3 text-xs text-slate-600">
                      {formatVnd(Number(c.min_order_amount))}
                    </td>
                    <td className="py-2.5 pr-3 text-xs text-slate-600">
                      {c.used_count} / {c.usage_limit ?? "∞"}
                    </td>
                    <td className="py-2.5 pr-3">
                      <span
                        className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                          c.status === 1
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {c.status === 1 ? "Hoạt động" : "Tắt"}
                      </span>
                    </td>
                    <td className="py-2.5 text-right whitespace-nowrap space-x-2">
                      <button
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
                        onClick={() => handleDelete(c)}
                        className="text-xs font-semibold text-rose-600 hover:underline cursor-pointer"
                      >
                        Xóa
                      </button>
                    </td>
                  </tr>
                ))}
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
}: {
  syncTick: number;
  onToast: (type: "success" | "error", text: string) => void;
}) {
  const [members, setMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(true);
  const [keyword, setKeyword] = useState("");

  const fetchMembers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch<{ data: Member[] }>(
        `/admin/members?keyword=${encodeURIComponent(keyword.trim())}`,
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
  }, [keyword, onToast]);

  useEffect(() => {
    fetchMembers();
  }, [fetchMembers, syncTick]);

  async function handleToggle(m: Member) {
    try {
      const res = await apiFetch<{ message: string }>(
        `/admin/members/${m.id}/status`,
        { method: "PATCH", auth: "admin" }
      );
      onToast("success", res.message);
      fetchMembers();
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
          <h2 className="font-bold text-slate-900">
            Danh sách Thành viên ({members.length})
          </h2>
          <p className="text-xs text-slate-500">
            Tài khoản khách hàng đăng ký từ Trang chủ Cửa hàng
          </p>
        </div>
        <input
          type="text"
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          placeholder="Tìm tên, email, SĐT..."
          className="px-3 py-1.5 rounded-xl border border-slate-300 text-sm w-60"
        />
      </div>

      {loading ? (
        <div className="py-8 text-center text-sm text-slate-500">
          Đang tải...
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
                  <td className="py-2.5 pr-3">
                    <span
                      className={`text-xs px-2 py-0.5 rounded-full font-medium ${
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
                      onClick={() => handleToggle(m)}
                      className={`text-xs font-semibold hover:underline cursor-pointer ${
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
