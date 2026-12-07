"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { ApiError, apiFetch, Member, setStoredToken } from "@/lib/api";

export default function MemberLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setFieldErrors({});

    try {
      const res = await apiFetch<{
        message: string;
        token: string;
        token_type: string;
        member: Member;
      }>("/auth/login", {
        method: "POST",
        body: { email, password },
      });

      setStoredToken("member", res.token);
      router.push("/account");
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
        setFieldErrors(err.errors || {});
      } else {
        setError("Không thể kết nối tới server API.");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-md mx-auto px-4 py-12">
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-7 space-y-6">
        <div className="space-y-1.5 text-center">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 font-bold text-xl">
            👤
          </div>
          <h1 className="text-2xl font-bold text-slate-900">
            Đăng nhập thành viên
          </h1>
          <p className="text-sm text-slate-500">
            API: <code className="bg-slate-100 px-1.5 py-0.5 rounded text-xs">POST /api/auth/login</code>
          </p>
        </div>

        <div className="rounded-xl bg-blue-50 border border-blue-100 p-3 text-xs text-blue-800 flex items-center justify-between gap-2">
          <div>
            <div className="font-semibold">Tài khoản mẫu:</div>
            <div>an.nguyen@example.com / 123456</div>
          </div>
          <button
            type="button"
            onClick={() => {
              setEmail("an.nguyen@example.com");
              setPassword("123456");
            }}
            className="px-2.5 py-1.5 rounded-lg bg-blue-600 text-white font-medium hover:bg-blue-700 cursor-pointer shrink-0"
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
              Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="an.nguyen@example.com"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            {fieldErrors.email && (
              <p className="text-xs text-red-600 mt-1">{fieldErrors.email[0]}</p>
            )}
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
              placeholder="••••••••"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            {fieldErrors.password && (
              <p className="text-xs text-red-600 mt-1">
                {fieldErrors.password[0]}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm shadow-sm disabled:opacity-50 transition cursor-pointer"
          >
            {loading ? "Đang đăng nhập..." : "Đăng nhập"}
          </button>
        </form>

        <div className="pt-2 border-t border-slate-100 text-center text-sm text-slate-600 space-y-2">
          <p>
            Chưa có tài khoản?{" "}
            <Link
              href="/register"
              className="font-semibold text-blue-600 hover:underline"
            >
              Đăng ký ngay
            </Link>
          </p>
          <p className="text-xs text-slate-400">
            Bạn là quản trị viên?{" "}
            <Link href="/admin/login" className="text-indigo-600 hover:underline">
              Đăng nhập trang Quản trị
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
