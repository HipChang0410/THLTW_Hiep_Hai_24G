"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";
import {
  apiFetch,
  CartData,
  Category,
  getStoredToken,
  Member,
  setStoredToken,
} from "@/lib/api";
import { menus, settings } from "@/data/mock";

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [member, setMember] = useState<Member | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [cartQty, setCartQty] = useState(0);
  const [searchInput, setSearchInput] = useState("");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const headerMenus = menus
    .filter((m) => m.position === "header" && m.status === 1)
    .sort((a, b) => a.sort_order - b.sort_order);

  useEffect(() => {
    let active = true;

    async function loadCategories() {
      try {
        const res = await apiFetch<{ data: Category[] }>("/categories");
        if (active) setCategories(res.data || []);
      } catch {
        // ignore
      }
    }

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

    loadCategories();
    loadSession();
    setMobileMenuOpen(false);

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

  function handleSearchSubmit(e: FormEvent) {
    e.preventDefault();
    const q = searchInput.trim();
    if (q) {
      router.push(`/products?q=${encodeURIComponent(q)}`);
    } else {
      router.push("/products");
    }
    setMobileMenuOpen(false);
  }

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
      {/* Top Utility Bar */}
      <div className="bg-slate-900 text-slate-200 text-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4 truncate">
            <span className="inline-flex items-center gap-1.5 text-emerald-400 font-semibold">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              Miễn phí vận chuyển đơn từ 500.000₫
            </span>
            <span className="hidden sm:inline text-slate-400">•</span>
            <span className="hidden sm:inline text-slate-300">
              Bảo hành chính hãng 12 tháng · Đổi mới 30 ngày
            </span>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <span className="hidden sm:inline text-slate-400">
              Hotline: <strong className="text-white">{settings.hotline}</strong>
            </span>
            <a
              href="/admin"
              target="_blank"
              rel="noopener noreferrer"
              className="px-2.5 py-0.5 rounded-full bg-white/10 hover:bg-brand text-indigo-200 hover:text-white font-semibold transition inline-flex items-center gap-1"
            >
              <span>Quản trị</span>
              <span className="text-[10px]">↗</span>
            </a>
          </div>
        </div>
      </div>

      {/* Main Header Row */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Brand */}
        <Link href="/" className="flex items-center gap-2.5 group shrink-0">
          <span className="w-9 h-9 rounded-xl bg-brand text-white font-extrabold flex items-center justify-center shadow-sm group-hover:scale-105 transition">
            T
          </span>
          <div className="leading-tight">
            <div className="font-extrabold text-slate-900 tracking-tight text-base">
              {settings.site_name}
            </div>
            <div className="text-[11px] text-slate-500 font-medium">
              Công nghệ chính hãng
            </div>
          </div>
        </Link>

        {/* Global Search Bar (Desktop) */}
        <form
          onSubmit={handleSearchSubmit}
          className="hidden lg:flex flex-1 max-w-md relative"
        >
          <input
            type="text"
            name="q"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Tìm iPhone, MacBook, Samsung, phụ kiện..."
            className="w-full pl-4 pr-11 py-2 rounded-xl bg-slate-100 border border-transparent focus:bg-white focus:border-brand focus:ring-2 focus:ring-brand/20 text-sm text-slate-900 placeholder:text-slate-400 outline-none transition"
          />
          <button
            type="submit"
            aria-label="Tìm kiếm"
            className="absolute right-1.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg bg-brand hover:opacity-90 text-white flex items-center justify-center transition cursor-pointer"
          >
            <svg
              className="w-4 h-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
            >
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" strokeLinecap="round" />
            </svg>
          </button>
        </form>

        {/* Main Navigation (Desktop) */}
        <nav className="hidden md:flex items-center gap-1">
          {headerMenus.map((m) => (
            <Link
              key={m.id}
              href={m.link}
              className={`px-3 py-2 rounded-xl text-sm font-semibold transition ${
                isActive(m.link) ||
                (m.link === "/products" && isActive("/shop"))
                  ? "bg-blue-50 text-brand"
                  : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
              }`}
            >
              {m.name}
            </Link>
          ))}
        </nav>

        {/* Actions */}
        <div className="flex items-center gap-2 shrink-0">
          <Link
            href="/cart"
            className={`relative inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-sm font-semibold transition ${
              isActive("/cart") || isActive("/checkout")
                ? "border-blue-300 bg-blue-50 text-brand"
                : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            <svg
              className="w-4 h-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <circle cx="9" cy="20" r="1.5" />
              <circle cx="17" cy="20" r="1.5" />
              <path d="M3 4h2l2.4 11.2a2 2 0 0 0 2 1.6h8.2a2 2 0 0 0 1.9-1.4L21 8H6" />
            </svg>
            <span className="hidden sm:inline">Giỏ hàng</span>
            {cartQty > 0 && (
              <span className="px-1.5 py-0.5 min-w-5 text-center text-[11px] font-bold rounded-full bg-accent text-white leading-none">
                {cartQty}
              </span>
            )}
          </Link>

          {member ? (
            <div className="hidden sm:flex items-center gap-1.5">
              <Link
                href="/account"
                className={`flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-full border text-sm font-semibold transition ${
                  isActive("/account")
                    ? "bg-blue-50 border-blue-200 text-brand"
                    : "bg-slate-50 border-slate-200 text-slate-800 hover:bg-slate-100"
                }`}
              >
                <span className="w-7 h-7 rounded-full bg-brand text-white text-xs font-bold flex items-center justify-center">
                  {member.full_name.charAt(0).toUpperCase()}
                </span>
                <span className="max-w-[100px] truncate">
                  {member.full_name}
                </span>
              </Link>
              <button
                type="button"
                onClick={handleMemberLogout}
                className="px-2.5 py-2 rounded-xl text-xs font-semibold text-slate-500 hover:text-rose-600 hover:bg-rose-50 border border-slate-200 transition cursor-pointer"
              >
                Thoát
              </button>
            </div>
          ) : (
            <div className="hidden sm:flex items-center gap-1.5">
              <Link
                href="/login"
                className="px-3 py-2 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-100 transition"
              >
                Đăng nhập
              </Link>
              <Link href="/register" className="btn py-2 px-3.5">
                Đăng ký
              </Link>
            </div>
          )}

          {/* Mobile Hamburger */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="Mở menu"
            className="md:hidden p-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            <svg
              className="w-5 h-5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              {mobileMenuOpen ? (
                <path d="M6 6l12 12M6 18L18 6" strokeLinecap="round" />
              ) : (
                <path d="M4 7h16M4 12h16M4 17h16" strokeLinecap="round" />
              )}
            </svg>
          </button>
        </div>
      </div>

      {/* Thanh danh mục */}
      <div className="border-t border-slate-100 bg-slate-50/90">
        <ul className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center gap-5 overflow-x-auto py-2 text-xs sm:text-sm whitespace-nowrap">
          <li>
            <Link
              href="/products"
              className="font-bold text-slate-800 hover:text-brand transition"
            >
              Tất cả sản phẩm
            </Link>
          </li>
          {categories.map((cat) => (
            <li key={cat.id}>
              <Link
                href={`/products?category=${cat.slug}`}
                className="font-medium text-slate-600 hover:text-brand transition"
              >
                {cat.name}
              </Link>
            </li>
          ))}
          <li>
            <Link
              href="/products?sale=1"
              className="font-bold text-accent hover:underline"
            >
              🔥 Đang giảm giá
            </Link>
          </li>
          <li className="ml-auto hidden md:block">
            <Link
              href="/account/orders"
              className="text-xs font-semibold text-slate-500 hover:text-brand"
            >
              📦 Đơn hàng của tôi
            </Link>
          </li>
        </ul>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-3 shadow-lg">
          <form onSubmit={handleSearchSubmit} className="flex gap-2">
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Tìm sản phẩm..."
              className="input flex-1"
            />
            <button type="submit" className="btn">
              Tìm
            </button>
          </form>

          <div className="grid grid-cols-2 gap-2">
            {headerMenus.map((m) => (
              <Link
                key={m.id}
                href={m.link}
                className="px-3 py-2.5 rounded-xl bg-slate-50 text-sm font-semibold text-slate-800"
              >
                {m.name}
              </Link>
            ))}
            <Link
              href="/account"
              className="px-3 py-2.5 rounded-xl bg-slate-50 text-sm font-semibold text-slate-800"
            >
              Tài khoản
            </Link>
            <Link
              href="/account/orders"
              className="px-3 py-2.5 rounded-xl bg-slate-50 text-sm font-semibold text-slate-800"
            >
              Đơn hàng của tôi
            </Link>
          </div>

          <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
            {member ? (
              <>
                <span className="text-sm font-semibold text-slate-800 truncate">
                  Xin chào, {member.full_name}
                </span>
                <button
                  type="button"
                  onClick={handleMemberLogout}
                  className="px-3 py-1.5 rounded-lg bg-rose-50 text-rose-600 text-xs font-semibold"
                >
                  Đăng xuất
                </button>
              </>
            ) : (
              <div className="flex gap-2 w-full">
                <Link href="/login" className="btn-outline flex-1">
                  Đăng nhập
                </Link>
                <Link href="/register" className="btn flex-1">
                  Đăng ký
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
