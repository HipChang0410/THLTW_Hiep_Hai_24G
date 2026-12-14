"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const groups = [
  {
    title: "",
    items: [{ href: "/admin", label: "Tổng quan", icon: "📊" }],
  },
  {
    title: "Bán hàng",
    items: [
      { href: "/admin/orders", label: "Đơn hàng", icon: "🧾" },
      { href: "/admin/promotions", label: "Khuyến mãi", icon: "🎟️" },
      { href: "/admin/users", label: "Thành viên", icon: "👥" },
    ],
  },
  {
    title: "Sản phẩm",
    items: [
      { href: "/admin/products", label: "Sản phẩm", icon: "📦" },
      { href: "/admin/categories", label: "Danh mục", icon: "🗂️" },
      { href: "/admin/brands", label: "Thương hiệu", icon: "🏷️" },
      { href: "/admin/stock", label: "Kho hàng", icon: "🏭" },
    ],
  },
  {
    title: "Nội dung",
    items: [
      { href: "/admin/post-categories", label: "Chủ đề bài viết", icon: "📑" },
      { href: "/admin/posts", label: "Bài viết", icon: "✍️" },
      { href: "/admin/pages", label: "Trang đơn", icon: "📄" },
      { href: "/admin/menus", label: "Menu", icon: "🧭" },
      { href: "/admin/banners", label: "Banner", icon: "🖼️" },
    ],
  },
  {
    title: "Hệ thống",
    items: [
      { href: "/admin/contacts", label: "Liên hệ", icon: "✉️" },
      { href: "/admin/settings", label: "Cấu hình", icon: "⚙️" },
      { href: "/admin/admins", label: "Tài khoản Admin", icon: "🛡️" },
    ],
  },
];

export default function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const isActive = (href: string) =>
    href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);

  return (
    <aside className="w-60 shrink-0 bg-slate-950 text-slate-300 flex flex-col border-r border-slate-800 min-h-full">
      <div className="h-16 px-5 flex items-center gap-3 border-b border-slate-800/80 shrink-0">
        <span className="w-9 h-9 rounded-xl bg-brand text-white font-extrabold flex items-center justify-center shadow">
          A
        </span>
        <div className="leading-tight">
          <div className="font-extrabold text-white text-sm tracking-tight">
            THLTW Admin
          </div>
          <div className="text-[11px] text-indigo-300">Quản trị cửa hàng</div>
        </div>
      </div>

      <nav className="flex-1 space-y-4 px-3 py-4 overflow-y-auto">
        {groups.map((g) => (
          <div key={g.title || "home"} className="space-y-0.5">
            {g.title && (
              <p className="mb-1 px-3 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                {g.title}
              </p>
            )}
            {g.items.map((item) => {
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={onNavigate}
                  className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium transition ${
                    active
                      ? "bg-brand text-white shadow-xs"
                      : "text-slate-300 hover:bg-slate-800/80 hover:text-white"
                  }`}
                >
                  <span className="text-base leading-none">{item.icon}</span>
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </div>
        ))}
      </nav>
    </aside>
  );
}
