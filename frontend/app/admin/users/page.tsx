"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { ApiError, apiFetch, formatDateTime, Member } from "@/lib/api";
import PageHeader from "@/components/admin/PageHeader";

export default function AdminUsersPage() {
  const [members, setMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(true);
  const [keyword, setKeyword] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [toast, setToast] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const showToast = useCallback((type: "success" | "error", text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 4000);
  }, []);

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
      showToast(
        "error",
        err instanceof ApiError ? err.message : "Lỗi tải danh sách thành viên."
      );
    } finally {
      setLoading(false);
    }
  }, [keyword, statusFilter, showToast]);

  useEffect(() => {
    fetchMembers();
  }, [fetchMembers]);

  async function handleToggle(m: Member) {
    const label = m.status === 1 ? "khóa" : "mở khóa";
    if (!window.confirm(`Xác nhận ${label} tài khoản "${m.full_name}"?`)) return;
    try {
      const res = await apiFetch<{ message: string }>(
        `/admin/members/${m.id}/status`,
        { method: "PATCH", auth: "admin" }
      );
      showToast("success", res.message);
      fetchMembers();
    } catch (err) {
      showToast(
        "error",
        err instanceof ApiError ? err.message : "Không thể cập nhật trạng thái."
      );
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Quản lý thành viên"
        subtitle="Xem hồ sơ, lịch sử mua hàng của từng thành viên và khóa/mở khóa tài khoản"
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

      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3 shadow-xs">
        <div className="flex flex-wrap gap-2">
          <input
            type="text"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="Tìm tên, email, SĐT..."
            className="input w-64"
          />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="input w-auto"
          >
            <option value="all">Mọi trạng thái</option>
            <option value="1">Hoạt động</option>
            <option value="0">Bị khóa</option>
          </select>
        </div>
        <span className="text-xs font-semibold text-slate-500">
          Tổng: {members.length} thành viên
        </span>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
        {loading ? (
          <div className="py-10 text-center text-sm text-slate-500">
            Đang tải...
          </div>
        ) : members.length === 0 ? (
          <div className="py-10 text-center text-sm text-slate-500">
            Không có thành viên nào phù hợp.
          </div>
        ) : (
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">ID</th>
                <th className="px-4 py-3">Họ tên</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Điện thoại</th>
                <th className="px-4 py-3">Ngày đăng ký</th>
                <th className="px-4 py-3">Trạng thái</th>
                <th className="px-4 py-3 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {members.map((m) => (
                <tr key={m.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-mono text-xs text-slate-500">
                    #{m.id}
                  </td>
                  <td className="px-4 py-3 font-semibold text-slate-900">
                    {m.full_name}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600">
                    {m.email}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600">
                    {m.phone || "—"}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-500 whitespace-nowrap">
                    {formatDateTime(m.created_at)}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        m.status === 1
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-rose-50 text-rose-700"
                      }`}
                    >
                      {m.status === 1 ? "Hoạt động" : "Bị khóa"}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right space-x-3 whitespace-nowrap">
                    <Link
                      href={`/admin/users/${m.id}`}
                      className="text-xs font-bold text-brand hover:underline"
                    >
                      Chi tiết
                    </Link>
                    <button
                      type="button"
                      onClick={() => handleToggle(m)}
                      className={`text-xs font-bold hover:underline cursor-pointer ${
                        m.status === 1 ? "text-accent" : "text-emerald-600"
                      }`}
                    >
                      {m.status === 1 ? "Khóa" : "Mở khóa"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
