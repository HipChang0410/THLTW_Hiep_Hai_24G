"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  AdminOverview,
  apiFetch,
  formatDateTime,
  formatVnd,
  ORDER_STATUS_META,
} from "@/lib/api";
import { notifyStoreSync, subscribeStoreSync } from "@/lib/sync";

export default function AdminOverviewPage() {
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);

  const loadOverview = useCallback(async () => {
    try {
      const res = await apiFetch<{ data: AdminOverview }>("/admin/overview", {
        auth: "admin",
      });
      setOverview(res.data);
    } catch {
      // handled by AdminShell
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOverview();
    const unsub = subscribeStoreSync(() => loadOverview());
    return () => unsub();
  }, [loadOverview]);

  async function handleSyncNow() {
    setSyncing(true);
    await loadOverview();
    notifyStoreSync("all", "admin");
    setTimeout(() => setSyncing(false), 300);
  }

  const orderStatusRows = [
    {
      key: "pending",
      label: "Chờ xác nhận",
      count: overview?.orders.pending ?? 0,
      bar: "bg-amber-400",
      pill: "bg-amber-50 text-amber-800 border-amber-200",
    },
    {
      key: "confirmed",
      label: "Đã xác nhận",
      count: overview?.orders.confirmed ?? 0,
      bar: "bg-blue-500",
      pill: "bg-blue-50 text-blue-700 border-blue-200",
    },
    {
      key: "shipping",
      label: "Đang giao",
      count: overview?.orders.shipping ?? 0,
      bar: "bg-indigo-500",
      pill: "bg-indigo-50 text-indigo-700 border-indigo-200",
    },
    {
      key: "completed",
      label: "Hoàn thành",
      count: overview?.orders.completed ?? 0,
      bar: "bg-emerald-500",
      pill: "bg-emerald-50 text-emerald-700 border-emerald-200",
    },
    {
      key: "cancelled",
      label: "Đã hủy",
      count: overview?.orders.cancelled ?? 0,
      bar: "bg-rose-400",
      pill: "bg-rose-50 text-rose-700 border-rose-200",
    },
  ];

  if (loading) {
    return (
      <div className="py-12 text-center text-sm text-slate-500">
        Đang tải dữ liệu tổng quan...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Tổng quan</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Số liệu thống kê thực tế đồng bộ 2 chiều với cửa hàng THLTW Store
          </p>
        </div>
        <button
          type="button"
          disabled={syncing}
          onClick={handleSyncNow}
          className="btn-outline text-xs"
        >
          {syncing ? "Đang đồng bộ..." : "🔄 Đồng bộ dữ liệu"}
        </button>
      </div>

      {/* 4 KPI Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <Link
          href="/admin/orders"
          className="bg-white rounded-2xl border border-slate-200 p-5 hover:border-brand hover:shadow-sm transition"
        >
          <div className="text-xs font-bold text-slate-500 uppercase">
            Doanh thu & Đơn hàng
          </div>
          <div className="text-2xl font-extrabold text-accent mt-1">
            {overview ? formatVnd(overview.orders.revenue) : "—"}
          </div>
          <div className="text-xs text-slate-500 mt-2">
            {overview?.orders.total ?? 0} đơn ·{" "}
            <span className="text-amber-600 font-bold">
              {overview?.orders.pending ?? 0} chờ xác nhận
            </span>
          </div>
        </Link>

        <Link
          href="/admin/products"
          className="bg-white rounded-2xl border border-slate-200 p-5 hover:border-brand hover:shadow-sm transition"
        >
          <div className="text-xs font-bold text-slate-500 uppercase">
            Sản phẩm đang bán
          </div>
          <div className="text-3xl font-extrabold text-slate-900 mt-1">
            {overview?.products.active ?? "—"}
            <span className="text-sm font-normal text-slate-400">
              {" "}
              / {overview?.products.total ?? "—"}
            </span>
          </div>
          <div className="text-xs text-slate-500 mt-2 flex gap-2">
            <span className="text-amber-600 font-semibold">
              ★ {overview?.products.featured ?? 0} nổi bật
            </span>
            <span>·</span>
            <span className="text-rose-600 font-semibold">
              {overview?.products.low_stock ?? 0} sắp hết
            </span>
          </div>
        </Link>

        <Link
          href="/admin/categories"
          className="bg-white rounded-2xl border border-slate-200 p-5 hover:border-brand hover:shadow-sm transition"
        >
          <div className="text-xs font-bold text-slate-500 uppercase">
            Danh mục & Thương hiệu
          </div>
          <div className="text-3xl font-extrabold text-brand mt-1">
            {overview?.categories.active ?? "—"}{" "}
            <span className="text-sm font-normal text-slate-400">DM</span> ·{" "}
            {overview?.brands.active ?? "—"}{" "}
            <span className="text-sm font-normal text-slate-400">TH</span>
          </div>
          <div className="text-xs text-slate-500 mt-2">
            Thùng rác:{" "}
            {(overview?.categories.trashed ?? 0) +
              (overview?.brands.trashed ?? 0)}{" "}
            mục
          </div>
        </Link>

        <Link
          href="/admin/users"
          className="bg-white rounded-2xl border border-slate-200 p-5 hover:border-brand hover:shadow-sm transition"
        >
          <div className="text-xs font-bold text-slate-500 uppercase">
            Thành viên & Khuyến mãi
          </div>
          <div className="text-3xl font-extrabold text-emerald-700 mt-1">
            {overview?.members.total ?? "—"}{" "}
            <span className="text-sm font-normal text-slate-400">KH</span>
          </div>
          <div className="text-xs text-slate-500 mt-2">
            {overview?.coupons.active ?? 0} mã khuyến mãi đang bật
          </div>
        </Link>
      </div>

      {/* Order Status Breakdown */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 shadow-xs">
        <div className="flex items-center justify-between">
          <h2 className="font-extrabold text-slate-900">
            Phân bổ trạng thái đơn hàng
          </h2>
          <Link
            href="/admin/orders"
            className="text-xs font-bold text-brand hover:underline"
          >
            Xem tất cả đơn →
          </Link>
        </div>

        {overview && overview.orders.total > 0 && (
          <div className="h-3 rounded-full bg-slate-100 overflow-hidden flex">
            {orderStatusRows.map((row) => {
              const pct = (row.count / overview.orders.total) * 100;
              if (pct <= 0) return null;
              return (
                <div
                  key={row.key}
                  style={{ width: `${pct}%` }}
                  className={`${row.bar} h-full`}
                />
              );
            })}
          </div>
        )}

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
          {orderStatusRows.map((row) => (
            <Link
              key={row.key}
              href={`/admin/orders?status=${row.key}`}
              className={`p-3 rounded-xl border transition hover:shadow-xs ${row.pill}`}
            >
              <div className="text-xs font-semibold opacity-80">{row.label}</div>
              <div className="text-2xl font-extrabold mt-0.5">{row.count}</div>
            </Link>
          ))}
        </div>
      </div>

      {/* Low stock + Recent orders */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 space-y-3 shadow-xs">
          <div className="flex items-center justify-between">
            <h2 className="font-extrabold text-slate-900">
              ⚠️ Sản phẩm sắp hết kho (≤ 5)
            </h2>
            <Link
              href="/admin/products"
              className="text-xs font-bold text-brand hover:underline"
            >
              Quản lý SP →
            </Link>
          </div>
          {!overview?.low_stock_products ||
          overview.low_stock_products.length === 0 ? (
            <div className="py-8 text-center text-sm text-emerald-700 bg-emerald-50/70 rounded-xl">
              ✓ Tất cả sản phẩm đều còn tồn kho dồi dào!
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {overview.low_stock_products.map((p) => (
                <div
                  key={p.id}
                  className="py-2.5 flex items-center justify-between gap-3 text-sm"
                >
                  <div className="min-w-0">
                    <div className="font-semibold text-slate-900 truncate">
                      {p.name}
                    </div>
                    <div className="text-xs text-slate-500">
                      {p.category?.name || "—"} ·{" "}
                      {formatVnd(p.sale_price ?? p.price)}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                        p.qty === 0
                          ? "bg-rose-100 text-rose-700"
                          : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      Còn {p.qty}
                    </span>
                    <Link
                      href={`/admin/products/${p.id}/edit`}
                      className="px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-brand text-xs font-bold"
                    >
                      Sửa
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-5 space-y-3 shadow-xs">
          <div className="flex items-center justify-between">
            <h2 className="font-extrabold text-slate-900">Đơn hàng gần đây</h2>
            <Link
              href="/admin/orders"
              className="text-xs font-bold text-brand hover:underline"
            >
              Xem tất cả →
            </Link>
          </div>
          {!overview || overview.recent_orders.length === 0 ? (
            <div className="py-8 text-center text-sm text-slate-500">
              Chưa có đơn hàng nào.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {overview.recent_orders.map((o) => {
                const st = ORDER_STATUS_META[o.status] || {
                  label: o.status,
                  cls: "bg-slate-100 text-slate-700 border-slate-200",
                };
                return (
                  <Link
                    key={o.id}
                    href={`/admin/orders/${o.id}`}
                    className="py-3 flex items-center justify-between gap-3 text-sm hover:bg-slate-50 -mx-2 px-2 rounded-xl transition"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-slate-900">
                          {o.order_code}
                        </span>
                        <span
                          className={`text-[11px] font-bold px-2 py-0.5 rounded-full border ${st.cls}`}
                        >
                          {st.label}
                        </span>
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5 truncate">
                        {o.shipping_name} · {o.shipping_phone} ·{" "}
                        {formatDateTime(o.created_at)}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="font-extrabold text-accent">
                        {formatVnd(o.total_amount)}
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
