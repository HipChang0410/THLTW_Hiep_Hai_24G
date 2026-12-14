"use client";

import Link from "next/link";
import { Admin } from "@/lib/api";

export default function Topbar({
  admin,
  onLogout,
  onToggleMobile,
}: {
  admin: Admin | null;
  onLogout: () => void;
  onToggleMobile: () => void;
}) {
  return (
    <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-6 h-16 gap-3">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onToggleMobile}
          aria-label="Mở menu quản trị"
          className="lg:hidden p-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-100 cursor-pointer"
        >
          ☰
        </button>
        <Link
          href="/"
          target="_blank"
          className="text-sm font-semibold text-slate-500 hover:text-brand transition inline-flex items-center gap-1"
        >
          <span>← Xem trang shop</span>
          <span className="text-xs">↗</span>
        </Link>
      </div>

      <div className="flex items-center gap-3 text-sm">
        {admin && (
          <span className="hidden sm:inline text-slate-600">
            Xin chào,{" "}
            <b className="text-slate-900">{admin.full_name || admin.username}</b>{" "}
            <span className="text-xs px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 font-bold uppercase ml-1">
              {admin.role}
            </span>
          </span>
        )}
        <button
          type="button"
          onClick={onLogout}
          className="btn-outline py-1.5 px-3 text-xs text-rose-600 border-rose-200 hover:bg-rose-50"
        >
          Đăng xuất
        </button>
      </div>
    </header>
  );
}
