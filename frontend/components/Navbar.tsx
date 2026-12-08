"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Admin,
  apiFetch,
  CartData,
  getStoredToken,
  Member,
  setStoredToken,
} from "@/lib/api";

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [member, setMember] = useState<Member | null>(null);
  const [admin, setAdmin] = useState<Admin | null>(null);
  const [cartQty, setCartQty] = useState(0);

  useEffect(() => {
    let active = true;

    async function loadSession() {
      const mToken = getStoredToken("member");
      if (mToken) {
        try {
          const [meRes, cartRes] = await Promise.all([
            apiFetch<{ data: Member }>("/auth/me", { auth: "member" }),
            apiFetch<{ data: CartData }>("/cart", { auth: "member" }),
          ]);
          if (active) {
            setMember(meRes.data);
            setCartQty(cartRes.data?.total_items ?? 0);
          }
        } catch {
          setStoredToken("member", null);
          if (active) {
            setMember(null);
            setCartQty(0);
          }
        }
      } else if (active) {
        setMember(null);
        setCartQty(0);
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

    async function refreshCartOnly() {
      if (!getStoredToken("member")) {
        if (active) setCartQty(0);
        return;
      }
      try {
        const cartRes = await apiFetch<{ data: CartData }>("/cart", {
          auth: "member",
        });
        if (active) setCartQty(cartRes.data?.total_items ?? 0);
      } catch {
        // ignore
      }
    }

    loadSession();

    const onAuthChanged = () => loadSession();
    const onCartChanged = () => refreshCartOnly();
    window.addEventListener("thltw-auth-changed", onAuthChanged);
    window.addEventListener("thltw-cart-changed", onCartChanged);
    return () => {
      active = false;
      window.removeEventListener("thltw-auth-changed", onAuthChanged);
      window.removeEventListener("thltw-cart-changed", onCartChanged);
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
    setCartQty(0);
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
              href="/cart"
              className={`px-3 py-2 rounded-lg text-sm font-medium transition inline-flex items-center gap-1.5 ${
                isActive("/cart")
                  ? "bg-blue-50 text-blue-700"
                  : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
              }`}
            >
              Giỏ hàng
              {cartQty > 0 && (
                <span className="px-1.5 py-0.5 text-[11px] font-bold rounded-full bg-rose-600 text-white leading-none">
                  {cartQty}
                </span>
              )}
            </Link>
            <Link
              href="/orders"
              className={`px-3 py-2 rounded-lg text-sm font-medium transition ${
                isActive("/orders")
                  ? "bg-blue-50 text-blue-700"
                  : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
              }`}
            >
              Đơn hàng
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
            <a
              href={admin ? "/admin" : "/admin/login"}
              target="_blank"
              rel="noopener noreferrer"
              className={`px-3 py-2 rounded-lg text-sm font-medium transition inline-flex items-center gap-1.5 ${
                isActive("/admin")
                  ? "bg-indigo-50 text-indigo-700"
                  : "text-indigo-700 bg-indigo-50/70 hover:bg-indigo-100 border border-indigo-200/70"
              }`}
              title="Mở trang Quản trị Admin ở tab mới"
            >
              <span>Quản trị {admin ? `(${admin.username})` : ""}</span>
              <span className="text-xs opacity-75">↗</span>
            </a>
          </nav>
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            href="/cart"
            className="md:hidden px-2.5 py-1.5 rounded-lg border border-slate-200 text-sm font-medium text-slate-700"
          >
            🛒 {cartQty}
          </Link>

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
