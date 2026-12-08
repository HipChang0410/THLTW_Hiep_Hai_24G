"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { Admin, ApiError, apiFetch, setStoredToken } from "@/lib/api";

export default function AdminLoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const res = await apiFetch<{
        message: string;
        token: string;
        admin: Admin;
      }>("/admin/login", {
        method: "POST",
        body: { username, password },
      });

      setStoredToken("admin", res.token);
      router.push("/admin");
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Không thể kết nối tới server API."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-900 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-3xl shadow-2xl border border-slate-200/80 p-8 space-y-6">
        <div className="space-y-2 text-center">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-indigo-600 text-white font-bold text-2xl shadow-md">
            🛡️
          </div>
          <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-indigo-50 text-indigo-700 text-xs font-semibold">
            THLTW ADMIN PORTAL
          </div>
          <h1 className="text-2xl font-bold text-slate-900">
            Đăng nhập Quản trị viên
          </h1>
          <p className="text-sm text-slate-500">
            Cổng quản trị độc lập · Đồng bộ trực tiếp với Cửa hàng
          </p>
        </div>

        <div className="rounded-xl bg-indigo-50 border border-indigo-100 p-3 text-xs text-indigo-800 flex items-center justify-between gap-2">
          <div>
            <div className="font-semibold">Tài khoản Admin mẫu:</div>
            <div>username: admin / password: 123456</div>
          </div>
          <button
            type="button"
            onClick={() => {
              setUsername("admin");
              setPassword("123456");
            }}
            className="px-2.5 py-1.5 rounded-lg bg-indigo-600 text-white font-medium hover:bg-indigo-700 cursor-pointer shrink-0"
          >
            Điền nhanh
          </button>
        </div>

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Tên đăng nhập (username)
            </label>
            <input
              type="text"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="admin"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Mật khẩu
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm shadow-sm disabled:opacity-50 transition cursor-pointer"
          >
            {loading ? "Đang xác thực..." : "Vào Cổng Quản trị"}
          </button>
        </form>

        <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
          <a href="/" className="hover:text-indigo-600 font-medium">
            ← Về Trang chủ Cửa hàng
          </a>
          <span className="font-mono text-[11px] text-slate-400">
            /api/admin/login
          </span>
        </div>
      </div>
    </div>
  );
}
