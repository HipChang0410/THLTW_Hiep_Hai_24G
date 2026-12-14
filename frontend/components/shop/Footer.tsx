import Link from "next/link";
import { menus, settings } from "@/data/mock";

export default function Footer() {
  const footerMenus = menus
    .filter((m) => m.position === "footer" && m.status === 1)
    .sort((a, b) => a.sort_order - b.sort_order);

  return (
    <footer className="bg-slate-950 text-slate-300 mt-16 border-t border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
        <div className="space-y-3">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-brand text-white font-extrabold flex items-center justify-center">
              T
            </span>
            <div>
              <div className="font-extrabold text-white tracking-tight">
                {settings.site_name}
              </div>
              <div className="text-xs text-slate-400">
                Hệ thống bán lẻ công nghệ
              </div>
            </div>
          </div>
          <p className="text-xs text-slate-400 leading-relaxed">
            Chuyên cung cấp điện thoại, laptop, tai nghe và phụ kiện công nghệ
            chính hãng với mức giá cạnh tranh, bảo hành uy tín toàn quốc.
          </p>
        </div>

        <div className="space-y-3">
          <h3 className="text-sm font-bold text-white">Khám phá cửa hàng</h3>
          <ul className="space-y-2 text-xs text-slate-400">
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
                Điện thoại chính hãng
              </Link>
            </li>
            <li>
              <Link
                href="/products?category=laptop"
                className="hover:text-white transition"
              >
                Laptop & MacBook
              </Link>
            </li>
            <li>
              <Link
                href="/products?sale=1"
                className="hover:text-white transition"
              >
                Ưu đãi giảm giá sốc
              </Link>
            </li>
            <li>
              <Link href="/posts" className="hover:text-white transition">
                Tin tức công nghệ
              </Link>
            </li>
          </ul>
        </div>

        <div className="space-y-3">
          <h3 className="text-sm font-bold text-white">
            Thông tin & Chính sách
          </h3>
          <ul className="space-y-2 text-xs text-slate-400">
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
                className="text-indigo-400 hover:text-indigo-300 transition"
              >
                Trang Quản trị Admin ↗
              </a>
            </li>
          </ul>
        </div>

        <div className="space-y-3">
          <h3 className="text-sm font-bold text-white">Liên hệ</h3>
          <ul className="space-y-2 text-xs text-slate-400">
            <li>
              Hotline: <strong className="text-white">{settings.hotline}</strong>
            </li>
            <li>
              Email: <strong className="text-white">{settings.email}</strong>
            </li>
            <li>Địa chỉ: {settings.address}</li>
            <li>Miễn phí giao hàng đơn từ 500.000₫</li>
          </ul>
        </div>
      </div>

      <div className="border-t border-slate-800/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <p>© 2026 {settings.site_name}. Mọi quyền được bảo lưu.</p>
          <p>Thanh toán linh hoạt · Giao hàng toàn quốc</p>
        </div>
      </div>
    </footer>
  );
}
