"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Admin,
  apiFetch,
  getStoredToken,
  Member,
  setStoredToken,
} from "@/lib/api";

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [member, setMember] = useState<Member | null>(null);
  const [admin, setAdmin] = useState<Admin | null>(null);

  useEffect(() => {
    let active = true;

    async function loadSession() {
      const mToken = getStoredToken("member");
      if (mToken) {
        try {
          const res = await apiFetch<{ data: Member }>("/auth/me", {
            auth: "member",
          });
          if (active) setMember(res.data);
        } catch {
          setStoredToken("member", null);
          if (active) setMember(null);
        }
      } else if (active) {
        setMember(null);
      }

      const aToken = getStoredToken("admin");
      if (aToken) {
        try {
          const res = await apiFetch<{ data: Admin }>("/admin/me", {
            auth: "admin",
          });
          if (active) setAdmin(res.data);
        } catch {
          setStoredToken("admin", null);
          if (active) setAdmin(null);
        }
      } else if (active) {
        setAdmin(null);
      }
    }

    loadSession();

    const onAuthChanged = () => {
      loadSession();
    };
    window.addEventListener("thltw-auth-changed", onAuthChanged);
    return () => {
      active = false;
      window.removeEventListener("thltw-auth-changed", onAuthChanged);
    };
  }, [pathname]);

  async function handleMemberLogout() {
    try {
      await apiFetch("/auth/logout", { method: "POST", auth: "member" });
    } catch {
      // ignore
    }
    setStoredToken("member", null);
    setMember(null);
    router.push("/");
  }

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  return (
    <header className="sticky top-0 z-40 bg-white/90 backdrop-blur border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-6">
          <Link href="/" className="flex items-center gap-2.5 group">
            <span className="w-9 h-9 rounded-xl bg-blue-600 text-white font-bold flex items-center justify-center shadow-sm group-hover:bg-blue-700 transition">
              T
            </span>
            <div className="leading-tight">
              <div className="font-bold text-slate-900 tracking-tight">
                THLTW Store
              </div>
              <div className="text-[11px] text-slate-500">
                Công nghệ chính hãng
              </div>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-1">
            <Link
              href="/"
              className={`px-3 py-2 rounded-lg text-sm font-medium transition ${
                isActive("/")
                  ? "bg-blue-50 text-blue-700"
                  : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
              }`}
            >
              Cửa hàng
            </Link>
            <Link
              href="/account"
              className={`px-3 py-2 rounded-lg text-sm font-medium transition ${
                isActive("/account")
                  ? "bg-blue-50 text-blue-700"
                  : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
              }`}
            >
              Tài khoản & OTP
            </Link>
            <Link
              href={admin ? "/admin" : "/admin/login"}
              className={`px-3 py-2 rounded-lg text-sm font-medium transition ${
                isActive("/admin")
                  ? "bg-indigo-50 text-indigo-700"
                  : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
              }`}
            >
              Quản trị {admin ? `(${admin.username})` : ""}
            </Link>
          </nav>
        </div>

        <div className="flex items-center gap-2.5">
          {member ? (
            <>
              <Link
                href="/account"
                className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-medium hover:bg-emerald-100 transition"
              >
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                {member.full_name}
              </Link>
              <button
                onClick={handleMemberLogout}
                className="px-3 py-1.5 rounded-lg text-sm font-medium text-slate-600 hover:text-red-600 hover:bg-red-50 border border-slate-200 transition cursor-pointer"
              >
                Đăng xuất
              </button>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="px-3.5 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-100 transition"
              >
                Đăng nhập
              </Link>
              <Link
                href="/register"
                className="px-3.5 py-2 rounded-lg text-sm font-semibold bg-blue-600 text-white hover:bg-blue-700 shadow-sm transition"
              >
                Đăng ký
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
