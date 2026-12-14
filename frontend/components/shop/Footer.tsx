import Link from "next/link";
import { menus, settings } from "@/data/mock";

export default function Footer() {
  const footerMenus = menus
    .filter((m) => m.position === "footer" && m.status === 1)
    .sort((a, b) => a.sort_order - b.sort_order);

  return (
    <footer className="bg-zinc-950 text-zinc-400 mt-20 border-t border-zinc-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10">
        <div className="space-y-4">
          <div className="flex items-center gap-2.5">
            <span className="w-10 h-10 rounded-2xl bg-rose-600 text-white font-black text-lg flex items-center justify-center">
              T
            </span>
            <div>
              <div className="font-black text-white tracking-tight text-base">
                {settings.site_name}
              </div>
              <div className="text-[11px] text-zinc-500 tracking-wider">
                FLAGSHIP TECH STORE
              </div>
            </div>
          </div>
          <p className="text-xs leading-relaxed text-zinc-400">
            Hệ thống bán lẻ công nghệ chính hãng: iPhone, Samsung Galaxy,
            MacBook, Laptop Gaming, Âm thanh Hi-Res và Phụ kiện cao cấp.
          </p>
          <div className="flex items-center gap-2 text-xs">
            <span className="px-2.5 py-1 rounded-full bg-zinc-900 border border-zinc-800 text-zinc-300">
              VN/A Chính hãng
            </span>
            <span className="px-2.5 py-1 rounded-full bg-zinc-900 border border-zinc-800 text-zinc-300">
              VAT 100%
            </span>
          </div>
        </div>

        <div className="space-y-3.5">
          <h3 className="text-sm font-bold text-white tracking-tight">
            Khám phá cửa hàng
          </h3>
          <ul className="space-y-2 text-xs">
            <li>
              <Link href="/products" className="hover:text-white transition">
                Tất cả sản phẩm
              </Link>
            </li>
            <li>
              <Link
                href="/products?category=dien-thoai"
                className="hover:text-white transition"
              >
                Điện thoại Flagship
              </Link>
            </li>
            <li>
              <Link
                href="/products?category=laptop"
                className="hover:text-white transition"
              >
                MacBook & Laptop Gaming
              </Link>
            </li>
            <li>
              <Link
                href="/products?sale=1"
                className="text-rose-400 hover:text-rose-300 font-semibold transition"
              >
                Flash Sale hôm nay
              </Link>
            </li>
            <li>
              <Link href="/posts" className="hover:text-white transition">
                Tạp chí công nghệ
              </Link>
            </li>
          </ul>
        </div>

        <div className="space-y-3.5">
          <h3 className="text-sm font-bold text-white tracking-tight">
            Chính sách & Hỗ trợ
          </h3>
          <ul className="space-y-2 text-xs">
            {footerMenus.map((m) => (
              <li key={m.id}>
                <Link href={m.link} className="hover:text-white transition">
                  {m.name}
                </Link>
              </li>
            ))}
            <li>
              <Link href="/contact" className="hover:text-white transition">
                Liên hệ hỗ trợ
              </Link>
            </li>
            <li>
              <Link
                href="/account/orders"
                className="hover:text-white transition"
              >
                Tra cứu đơn hàng
              </Link>
            </li>
            <li>
              <a
                href="/admin"
                target="_blank"
                rel="noopener noreferrer"
                className="text-rose-400 hover:text-rose-300 font-semibold transition"
              >
                Trang Quản trị Admin ↗
              </a>
            </li>
          </ul>
        </div>

        <div className="space-y-3.5">
          <h3 className="text-sm font-bold text-white tracking-tight">
            Tổng đài & Showroom
          </h3>
          <div className="space-y-2.5 text-xs">
            <div className="p-3 rounded-2xl bg-zinc-900 border border-zinc-800">
              <div className="text-zinc-500">Hotline mua hàng (8:00 – 22:00)</div>
              <div className="text-lg font-black text-white mt-0.5 tracking-wide">
                {settings.hotline}
              </div>
            </div>
            <div>
              Email: <strong className="text-zinc-200">{settings.email}</strong>
            </div>
            <div>Showroom: {settings.address}</div>
          </div>
        </div>
      </div>

      <div className="border-t border-zinc-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-zinc-500">
          <p>© 2026 {settings.site_name}. All rights reserved.</p>
          <p>Giao hàng toàn quốc · Thanh toán COD / VietQR / MoMo</p>
        </div>
      </div>
    </footer>
  );
}
