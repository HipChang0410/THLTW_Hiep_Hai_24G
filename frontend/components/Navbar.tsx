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
    <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-xl border-b border-zinc-200/80 shadow-[0_4px_24px_-12px_rgba(17,17,20,0.08)]">
      {/* Obsidian Top Announcement Strip */}
      <div className="bg-zinc-950 text-zinc-300 text-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-9 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 truncate">
            <span className="inline-flex items-center gap-1.5 font-semibold text-white">
              <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse" />
              Miễn phí vận chuyển đơn từ 500.000₫
            </span>
            <span className="hidden md:inline text-zinc-600">|</span>
            <span className="hidden md:inline text-zinc-400">
              Thu cũ đổi mới · Bảo hành chính hãng 12 tháng · 1 đổi 1 trong 30
              ngày
            </span>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <span className="hidden sm:inline text-zinc-400">
              Hotline:{" "}
              <strong className="text-white tracking-wide">
                {settings.hotline}
              </strong>
            </span>
            <a
              href="/admin"
              target="_blank"
              rel="noopener noreferrer"
              className="px-2.5 py-0.5 rounded-full bg-white/10 hover:bg-rose-600 text-zinc-200 hover:text-white font-semibold transition inline-flex items-center gap-1"
            >
              <span>Quản trị</span>
              <span className="text-[10px]">↗</span>
            </a>
          </div>
        </div>
      </div>

      {/* Main Navigation Row */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-[68px] flex items-center justify-between gap-4">
        {/* Distinctive Flagship Brand Mark */}
        <Link href="/" className="flex items-center gap-2.5 group shrink-0">
          <span className="w-10 h-10 rounded-2xl bg-zinc-950 text-white font-black text-lg flex items-center justify-center shadow-sm group-hover:bg-rose-600 transition relative">
            T
            <span className="w-2 h-2 rounded-full bg-rose-500 group-hover:bg-amber-300 absolute -top-0.5 -right-0.5 ring-2 ring-white" />
          </span>
          <div className="leading-tight">
            <div className="font-black text-zinc-950 tracking-[-0.03em] text-lg flex items-center gap-1">
              <span>{settings.site_name}</span>
            </div>
            <div className="text-[11px] text-zinc-500 font-medium tracking-wide">
              FLAGSHIP TECH STORE
            </div>
          </div>
        </Link>

        {/* Pill Search Bar */}
        <form
          onSubmit={handleSearchSubmit}
          className="hidden lg:flex flex-1 max-w-md relative"
        >
          <input
            type="text"
            name="q"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Tìm iPhone 16 Pro, MacBook M3, Sony XM5..."
            className="w-full pl-4 pr-12 py-2.5 rounded-full bg-zinc-100/90 border border-zinc-200/70 focus:bg-white focus:border-zinc-900 focus:ring-2 focus:ring-zinc-900/10 text-sm text-zinc-900 placeholder:text-zinc-400 outline-none transition"
          />
          <button
            type="submit"
            aria-label="Tìm kiếm"
            className="absolute right-1.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-zinc-950 hover:bg-rose-600 text-white flex items-center justify-center transition cursor-pointer"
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

        {/* Desktop Nav Links */}
        <nav className="hidden md:flex items-center gap-1">
          {headerMenus.map((m) => {
            const active =
              isActive(m.link) || (m.link === "/products" && isActive("/shop"));
            return (
              <Link
                key={m.id}
                href={m.link}
                className={`px-3.5 py-2 rounded-full text-sm font-semibold transition ${
                  active
                    ? "bg-zinc-950 text-white shadow-xs"
                    : "text-zinc-600 hover:text-zinc-950 hover:bg-zinc-100"
                }`}
              >
                {m.name}
              </Link>
            );
          })}
        </nav>

        {/* Right Actions */}
        <div className="flex items-center gap-2 shrink-0">
          <Link
            href="/cart"
            className={`relative inline-flex items-center gap-2 px-3.5 py-2 rounded-full border text-sm font-semibold transition ${
              isActive("/cart") || isActive("/checkout")
                ? "border-rose-300 bg-rose-50 text-rose-700"
                : "border-zinc-200 bg-white text-zinc-800 hover:border-zinc-900"
            }`}
          >
            <svg
              className="w-4 h-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" />
              <path d="M3 6h18" />
              <path d="M16 10a4 4 0 0 1-8 0" />
            </svg>
            <span className="hidden sm:inline">Giỏ hàng</span>
            {cartQty > 0 && (
              <span className="px-1.5 py-0.5 min-w-5 text-center text-[11px] font-bold rounded-full bg-rose-600 text-white leading-none">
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
                    ? "bg-rose-50 border-rose-200 text-rose-700"
                    : "bg-zinc-50 border-zinc-200 text-zinc-800 hover:border-zinc-400"
                }`}
              >
                <span className="w-7 h-7 rounded-full bg-zinc-950 text-white text-xs font-bold flex items-center justify-center">
                  {member.full_name.charAt(0).toUpperCase()}
                </span>
                <span className="max-w-[96px] truncate">{member.full_name}</span>
              </Link>
              <button
                type="button"
                onClick={handleMemberLogout}
                className="px-3 py-2 rounded-full text-xs font-semibold text-zinc-500 hover:text-rose-600 hover:bg-rose-50 border border-zinc-200 transition cursor-pointer"
              >
                Thoát
              </button>
            </div>
          ) : (
            <div className="hidden sm:flex items-center gap-1.5">
              <Link
                href="/login"
                className="px-3.5 py-2 rounded-full text-sm font-semibold text-zinc-700 hover:bg-zinc-100 transition"
              >
                Đăng nhập
              </Link>
              <Link
                href="/register"
                className="px-4 py-2 rounded-full text-sm font-semibold bg-rose-600 hover:bg-rose-700 text-white shadow-xs transition"
              >
                Đăng ký
              </Link>
            </div>
          )}

          {/* Mobile Hamburger */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="Mở menu"
            className="md:hidden p-2 rounded-full border border-zinc-200 text-zinc-700 hover:bg-zinc-100 cursor-pointer"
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

      {/* Category Rail */}
      <div className="border-t border-zinc-100 bg-[#faf9f7]/90">
        <ul className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center gap-2 overflow-x-auto py-2 text-xs whitespace-nowrap">
          <li>
            <Link
              href="/products"
              className="inline-flex items-center px-3 py-1 rounded-full font-bold text-zinc-900 bg-white border border-zinc-200 hover:border-zinc-900 transition"
            >
              Tất cả sản phẩm
            </Link>
          </li>
          {categories.map((cat) => (
            <li key={cat.id}>
              <Link
                href={`/products?category=${cat.slug}`}
                className="inline-flex items-center px-3 py-1 rounded-full font-semibold text-zinc-600 hover:text-zinc-950 hover:bg-white hover:shadow-2xs transition"
              >
                {cat.name}
              </Link>
            </li>
          ))}
          <li>
            <Link
              href="/products?sale=1"
              className="inline-flex items-center gap-1 px-3 py-1 rounded-full font-bold text-rose-600 bg-rose-50 border border-rose-200/70 hover:bg-rose-600 hover:text-white transition"
            >
              <span>🔥</span>
              <span>Flash Sale</span>
            </Link>
          </li>
          <li className="ml-auto hidden md:block">
            <Link
              href="/account/orders"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-500 hover:text-zinc-950 transition"
            >
              <span>📦</span>
              <span>Tra cứu đơn hàng</span>
            </Link>
          </li>
        </ul>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-zinc-200 bg-white px-4 py-4 space-y-3 shadow-xl">
          <form onSubmit={handleSearchSubmit} className="flex gap-2">
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Tìm sản phẩm..."
              className="input flex-1"
            />
            <button type="submit" className="btn-dark">
              Tìm
            </button>
          </form>

          <div className="grid grid-cols-2 gap-2">
            {headerMenus.map((m) => (
              <Link
                key={m.id}
                href={m.link}
                className="px-3.5 py-2.5 rounded-xl bg-zinc-50 text-sm font-semibold text-zinc-800"
              >
                {m.name}
              </Link>
            ))}
            <Link
              href="/account"
              className="px-3.5 py-2.5 rounded-xl bg-zinc-50 text-sm font-semibold text-zinc-800"
            >
              Tài khoản
            </Link>
            <Link
              href="/account/orders"
              className="px-3.5 py-2.5 rounded-xl bg-zinc-50 text-sm font-semibold text-zinc-800"
            >
              Đơn hàng
            </Link>
          </div>

          <div className="pt-2 border-t border-zinc-100 flex items-center justify-between gap-2">
            {member ? (
              <>
                <span className="text-sm font-semibold text-zinc-800 truncate">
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
