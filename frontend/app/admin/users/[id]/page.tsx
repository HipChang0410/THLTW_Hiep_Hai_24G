"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import {
  apiFetch,
  formatDateTime,
  formatVnd,
  Member,
  Order,
  ORDER_STATUS_META,
} from "@/lib/api";
import PageHeader from "@/components/admin/PageHeader";

interface MemberWithOrders extends Member {
  orders: Order[];
}

export default function AdminUserDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params?.id;

  const [member, setMember] = useState<MemberWithOrders | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    let active = true;
    async function load() {
      try {
        const res = await apiFetch<{ data: MemberWithOrders }>(
          `/admin/members/${id}`,
          { auth: "admin" }
        );
        if (active) setMember(res.data);
      } catch {
        if (active) setError(`Không tìm thấy thành viên #${id}.`);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return (
      <div className="py-12 text-center text-sm text-slate-500">
        Đang tải hồ sơ thành viên...
      </div>
    );
  }

  if (error || !member) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center space-y-3">
        <div className="font-bold text-slate-900">
          {error || "Không tìm thấy thành viên"}
        </div>
        <Link href="/admin/users" className="btn text-xs">
          ← Danh sách thành viên
        </Link>
      </div>
    );
  }

  const totalSpent = member.orders
    .filter((o) => o.status !== "cancelled")
    .reduce((sum, o) => sum + Number(o.total_amount), 0);

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Thành viên #${member.id} — ${member.full_name}`}
        subtitle={member.email}
        actionHref="/admin/users"
        actionLabel="← Danh sách thành viên"
      />

      <div className="grid gap-6 lg:grid-cols-[340px_1fr] items-start">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4 shadow-xs text-sm">
          <div className="flex items-center gap-3 pb-3 border-b border-slate-100">
            <div className="w-12 h-12 rounded-2xl bg-brand text-white font-extrabold text-lg flex items-center justify-center">
              {member.full_name.charAt(0).toUpperCase()}
            </div>
            <div>
              <div className="font-bold text-slate-900">{member.full_name}</div>
              <span
                className={`text-xs px-2 py-0.5 rounded-full font-semibold ${
                  member.status === 1
                    ? "bg-emerald-50 text-emerald-700"
                    : "bg-rose-50 text-rose-700"
                }`}
              >
                {member.status === 1 ? "Hoạt động" : "Bị khóa"}
              </span>
            </div>
          </div>

          <dl className="space-y-2.5 text-xs">
            <div className="flex justify-between gap-2">
              <dt className="text-slate-500">Email</dt>
              <dd className="font-semibold text-slate-900">{member.email}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-slate-500">Điện thoại</dt>
              <dd className="font-semibold text-slate-900">
                {member.phone || "—"}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-slate-500">Địa chỉ</dt>
              <dd className="font-semibold text-slate-900 text-right">
                {member.address || "—"}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-slate-500">Ngày đăng ký</dt>
              <dd className="font-semibold text-slate-900">
                {formatDateTime(member.created_at)}
              </dd>
            </div>
            <div className="flex justify-between gap-2 pt-2 border-t border-slate-100">
              <dt className="text-slate-500">Tổng số đơn hàng</dt>
              <dd className="font-bold text-slate-900">
                {member.orders.length} đơn
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-slate-500">Tổng chi tiêu</dt>
              <dd className="font-extrabold text-accent">
                {formatVnd(totalSpent)}
              </dd>
            </div>
          </dl>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4 shadow-xs">
          <h2 className="font-extrabold text-slate-900">
            Lịch sử đơn hàng của thành viên ({member.orders.length})
          </h2>

          {member.orders.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-500">
              Thành viên này chưa có đơn hàng nào.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead>
                  <tr className="border-b border-slate-200 text-xs text-slate-500 uppercase">
                    <th className="py-2 pr-3">Mã đơn</th>
                    <th className="py-2 pr-3">Ngày đặt</th>
                    <th className="py-2 pr-3">Tổng tiền</th>
                    <th className="py-2 pr-3">Trạng thái</th>
                    <th className="py-2 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {member.orders.map((o) => {
                    const st = ORDER_STATUS_META[o.status] || {
                      label: o.status,
                      cls: "bg-slate-100 text-slate-700 border-slate-200",
                    };
                    return (
                      <tr key={o.id} className="hover:bg-slate-50">
                        <td className="py-2.5 pr-3 font-mono font-bold text-slate-900">
                          {o.order_code}
                        </td>
                        <td className="py-2.5 pr-3 text-xs text-slate-500">
                          {formatDateTime(o.created_at)}
                        </td>
                        <td className="py-2.5 pr-3 font-bold text-accent">
                          {formatVnd(o.total_amount)}
                        </td>
                        <td className="py-2.5 pr-3">
                          <span
                            className={`text-xs font-bold px-2.5 py-0.5 rounded-full border ${st.cls}`}
                          >
                            {st.label}
                          </span>
                        </td>
                        <td className="py-2.5 text-right">
                          <Link
                            href={`/admin/orders/${o.id}`}
                            className="text-xs font-bold text-brand hover:underline"
                          >
                            Xem đơn →
                          </Link>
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
    </div>
  );
}
