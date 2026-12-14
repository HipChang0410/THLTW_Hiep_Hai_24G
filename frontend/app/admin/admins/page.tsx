"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { Admin, ApiError, apiFetch, formatDateTime } from "@/lib/api";
import PageHeader from "@/components/admin/PageHeader";

export default function AdminAccountsPage() {
  const [me, setMe] = useState<Admin | null>(null);
  const [admins, setAdmins] = useState<Admin[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [toast, setToast] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [form, setForm] = useState({
    username: "",
    full_name: "",
    email: "",
    password: "",
    password_confirmation: "",
    role: "editor",
  });

  const showToast = useCallback((type: "success" | "error", text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 4000);
  }, []);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [meRes, listRes] = await Promise.all([
        apiFetch<{ data: Admin }>("/admin/me", { auth: "admin" }),
        apiFetch<{ data: Admin[] }>("/admin/admins", { auth: "admin" }),
      ]);
      setMe(meRes.data);
      setAdmins(listRes.data || []);
    } catch (err) {
      showToast(
        "error",
        err instanceof ApiError ? err.message : "Lỗi tải danh sách quản trị."
      );
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    setCreating(true);
    try {
      const res = await apiFetch<{ message: string }>("/admin/register", {
        method: "POST",
        auth: "admin",
        body: { ...form, email: form.email.trim() || null },
      });
      showToast("success", res.message || "Tạo tài khoản quản trị thành công.");
      setForm({
        username: "",
        full_name: "",
        email: "",
        password: "",
        password_confirmation: "",
        role: "editor",
      });
      await loadData();
    } catch (err) {
      showToast(
        "error",
        err instanceof ApiError
          ? err.message
          : "Không thể tạo tài khoản quản trị."
      );
    } finally {
      setCreating(false);
    }
  }

  async function handleToggle(target: Admin) {
    const label = target.status === 1 ? "khóa" : "mở khóa";
    if (!window.confirm(`Xác nhận ${label} tài khoản @${target.username}?`)) {
      return;
    }
    try {
      const res = await apiFetch<{ message: string }>(
        `/admin/admins/${target.id}/status`,
        { method: "PATCH", auth: "admin" }
      );
      showToast("success", res.message);
      await loadData();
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
        title="Tài khoản Quản trị viên"
        subtitle="Cấp mới và quản lý trạng thái các tài khoản trong hệ thống Admin"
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

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={handleCreate}
          className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-6 space-y-4 shadow-xs"
        >
          <h2 className="font-extrabold text-slate-900 border-b border-slate-100 pb-3">
            Tạo tài khoản Quản trị mới
          </h2>

          <div className="grid sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Username *
              </label>
              <input
                required
                value={form.username}
                onChange={(e) => setForm({ ...form, username: e.target.value })}
                className="input"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Họ tên *
              </label>
              <input
                required
                value={form.full_name}
                onChange={(e) =>
                  setForm({ ...form, full_name: e.target.value })
                }
                className="input"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Email
              </label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="input"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Vai trò
              </label>
              <select
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value })}
                className="input"
              >
                <option value="editor">Editor</option>
                <option value="sale">Sale</option>
                <option value="admin">Admin</option>
              </select>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Mật khẩu *
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                className="input"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Xác nhận mật khẩu *
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={form.password_confirmation}
                onChange={(e) =>
                  setForm({ ...form, password_confirmation: e.target.value })
                }
                className="input"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={creating}
            className="btn w-full py-2.5"
          >
            {creating ? "Đang tạo..." : "Tạo tài khoản Quản trị"}
          </button>
        </form>

        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-5 space-y-4 shadow-xs">
          <h2 className="font-extrabold text-slate-900">
            Danh sách Quản trị viên ({admins.length})
          </h2>

          {loading ? (
            <div className="py-8 text-center text-sm text-slate-500">
              Đang tải...
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead>
                  <tr className="border-b border-slate-200 text-xs text-slate-500 uppercase">
                    <th className="py-2 pr-3">Tài khoản</th>
                    <th className="py-2 pr-3">Vai trò</th>
                    <th className="py-2 pr-3">Đăng nhập gần nhất</th>
                    <th className="py-2 pr-3">Trạng thái</th>
                    <th className="py-2 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {admins.map((a) => {
                    const isSelf = me?.id === a.id;
                    return (
                      <tr key={a.id} className="hover:bg-slate-50">
                        <td className="py-2.5 pr-3">
                          <div className="font-semibold text-slate-900 flex items-center gap-1.5">
                            <span>{a.full_name}</span>
                            {isSelf && (
                              <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-indigo-100 text-indigo-700 font-bold">
                                Bạn
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-slate-400">
                            @{a.username}
                            {a.email ? ` · ${a.email}` : ""}
                          </div>
                        </td>
                        <td className="py-2.5 pr-3">
                          <span className="text-xs font-bold uppercase px-2 py-0.5 rounded-lg bg-slate-100 text-slate-700">
                            {a.role}
                          </span>
                        </td>
                        <td className="py-2.5 pr-3 text-xs text-slate-500">
                          {formatDateTime(a.last_login)}
                        </td>
                        <td className="py-2.5 pr-3">
                          <span
                            className={`text-xs px-2.5 py-0.5 rounded-full font-semibold ${
                              a.status === 1
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-rose-50 text-rose-700"
                            }`}
                          >
                            {a.status === 1 ? "Hoạt động" : "Đã khóa"}
                          </span>
                        </td>
                        <td className="py-2.5 text-right">
                          {isSelf ? (
                            <span className="text-xs text-slate-400">—</span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleToggle(a)}
                              className={`text-xs font-bold hover:underline cursor-pointer ${
                                a.status === 1
                                  ? "text-accent"
                                  : "text-emerald-600"
                              }`}
                            >
                              {a.status === 1 ? "Khóa" : "Mở khóa"}
                            </button>
                          )}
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
