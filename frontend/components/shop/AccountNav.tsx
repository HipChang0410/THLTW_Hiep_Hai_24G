import Link from "next/link";

const items = [
  { href: "/account", label: "Thông tin tài khoản & OTP", icon: "👤" },
  { href: "/account/orders", label: "Đơn hàng của tôi", icon: "📦" },
  { href: "/cart", label: "Giỏ hàng", icon: "🛒" },
];

export default function AccountNav({ active }: { active: string }) {
  return (
    <nav className="h-fit space-y-1 rounded-2xl border border-slate-200 bg-white p-3 text-sm shadow-xs">
      <div className="px-3 py-1.5 text-xs font-bold uppercase tracking-wide text-slate-400">
        Tài khoản
      </div>
      {items.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          className={`flex items-center gap-2 rounded-xl px-3 py-2.5 font-semibold transition ${
            active === item.href
              ? "bg-brand text-white shadow-xs"
              : "text-slate-700 hover:bg-slate-100"
          }`}
        >
          <span>{item.icon}</span>
          <span>{item.label}</span>
        </Link>
      ))}
    </nav>
  );
}
