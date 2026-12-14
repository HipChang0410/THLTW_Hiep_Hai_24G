// Dữ liệu nội dung trang tin tức, trang đơn, menu, banner, liên hệ, cấu hình và kho
// Các module Sản phẩm, Danh mục, Thương hiệu, Giỏ hàng, Đơn hàng, Khuyến mãi, Thành viên, Admin
// đã kết nối trực tiếp Laravel API; dữ liệu bên dưới phục vụ Tin tức, Trang đơn, Menu, Banner, Liên hệ, Cấu hình, Kho.

export interface SiteSettings {
  site_name: string;
  hotline: string;
  email: string;
  address: string;
  facebook: string;
  shipping_fee: number;
  free_shipping_from: number;
}

export interface PostCategory {
  id: number;
  name: string;
  slug: string;
  status: number;
}

export interface Post {
  id: number;
  post_category_id: number;
  title: string;
  slug: string;
  summary: string;
  content: string;
  thumbnail: string | null;
  view_count: number;
  status: number;
  published_at: string | null;
}

export interface StaticPageItem {
  id: number;
  title: string;
  slug: string;
  content: string;
  status: number;
  updated_at: string;
}

export interface MenuItem {
  id: number;
  parent_id: number | null;
  name: string;
  link: string;
  position: "header" | "footer" | "sidebar";
  sort_order: number;
  status: number;
}

export interface BannerItem {
  id: number;
  title: string;
  image: string | null;
  link: string;
  position: "slider" | "sidebar" | "footer";
  sort_order: number;
  status: number;
}

export interface ContactItem {
  id: number;
  full_name: string;
  email: string;
  phone: string | null;
  subject: string;
  message: string;
  status: number;
  reply_note: string | null;
  created_at: string;
}

export interface StockReceipt {
  id: number;
  code: string;
  type: "in" | "out";
  supplier: string | null;
  reason: string | null;
  total_amount: number;
  admin: string;
  created_at: string;
}

export const settings: SiteSettings = {
  site_name: "THLTW Store",
  hotline: "1800 2424",
  email: "hotro@thltwstore.vn",
  address: "12 Nguyễn Văn Bảo, Gò Vấp, TP.HCM",
  facebook: "https://facebook.com/thltwstore",
  shipping_fee: 30000,
  free_shipping_from: 500000,
};

export const postCategories: PostCategory[] = [
  { id: 1, name: "Tin công nghệ", slug: "tin-cong-nghe", status: 1 },
  { id: 2, name: "Khuyến mãi", slug: "khuyen-mai", status: 1 },
  { id: 3, name: "Hướng dẫn", slug: "huong-dan", status: 1 },
];

export const posts: Post[] = [
  {
    id: 1,
    post_category_id: 1,
    title: "iPhone 16 Pro Max có gì mới? Đánh giá chi tiết chip A18 Pro",
    slug: "iphone-16-co-gi-moi",
    summary:
      "Tổng hợp các nâng cấp đáng giá nhất trên thế hệ iPhone 16: chip A18 Pro tiến trình 3nm, nút Camera Control và thời lượng pin ấn tượng.",
    content:
      "<p>Thế hệ <b>iPhone 16</b> đánh dấu bước nhảy vọt về hiệu năng AI và nhiếp ảnh di động với vi xử lý A18 / A18 Pro mới nhất từ Apple.</p><p>Nút <b>Camera Control</b> chuyên dụng ở cạnh phải cho phép chụp ảnh, quay phim và điều chỉnh thu phóng mượt mà chỉ với một thao tác chạm vuốt.</p><p>Hiện sản phẩm đã có mặt đầy đủ phiên bản VN/A tại hệ thống THLTW Store kèm bảo hành chính hãng 12 tháng và ưu đãi giảm giá trực tiếp khi áp mã tại giỏ hàng.</p>",
    thumbnail: null,
    view_count: 342,
    status: 1,
    published_at: "2026-12-08T08:00:00",
  },
  {
    id: 2,
    post_category_id: 2,
    title: "Giảm đến 10% cho Laptop & MacBook mùa tựu trường",
    slug: "giam-gia-laptop-tuu-truong",
    summary:
      "Nhập mã GIAM10 hoặc GIAM500K ngay tại giỏ hàng để nhận ưu đãi giảm trực tiếp cho các dòng MacBook Air M3, MacBook Pro và Asus ROG.",
    content:
      "<p>Chương trình ưu đãi đặc biệt dành cho học sinh, sinh viên và nhân viên văn phòng khi nâng cấp thiết bị học tập – làm việc.</p><p>Áp dụng đồng thời mã khuyến mãi <b>GIAM10</b> (giảm 10% đơn từ 1.000.000₫) và <b>GIAM500K</b> (giảm thẳng 500.000₫ cho đơn từ 5.000.000₫).</p><p>Hỗ trợ giao hàng nhanh miễn phí cho đơn từ 500.000₫ và chính sách đổi mới 30 ngày nếu phát sinh lỗi nhà sản xuất.</p>",
    thumbnail: null,
    view_count: 218,
    status: 1,
    published_at: "2026-12-10T09:30:00",
  },
  {
    id: 3,
    post_category_id: 3,
    title: "Cách chọn tai nghe chống ồn chủ động (ANC) phù hợp nhu cầu",
    slug: "cach-chon-tai-nghe-chong-on",
    summary:
      "So sánh AirPods Pro 2 USB-C và Sony WH-1000XM5 giúp bạn chọn đúng mẫu tai nghe chống ồn cho học tập, di chuyển và làm việc.",
    content:
      "<p>Công nghệ <b>Chống ồn chủ động (ANC)</b> giúp loại bỏ tiếng ồn môi trường như tiếng xe cộ, máy lạnh văn phòng hay tiếng trò chuyện xung quanh.</p><p>Nếu bạn ưu tiên sự nhỏ gọn bỏ túi và hệ sinh thái Apple, <b>AirPods Pro 2 USB-C</b> là lựa chọn hàng đầu. Ngược lại, nếu cần chụp tai êm ái và chống ồn đỉnh cao cho chuyến bay dài, <b>Sony WH-1000XM5</b> sẽ vượt trội hơn.</p><p>Hãy kiểm tra thêm thời lượng pin, chuẩn kết nối Bluetooth đa điểm và khả năng xuyên âm trước khi quyết định mua.</p>",
    thumbnail: null,
    view_count: 165,
    status: 1,
    published_at: "2026-12-12T14:00:00",
  },
  {
    id: 4,
    post_category_id: 1,
    title: "Galaxy AI trên Samsung Galaxy S24 Ultra hỗ trợ tiếng Việt ra sao?",
    slug: "galaxy-ai-tren-samsung-s24-ultra",
    summary:
      "Trải nghiệm Khoanh tròn để tìm kiếm, phiên dịch cuộc gọi trực tiếp và tóm tắt ghi chú thông minh bằng tiếng Việt cực mượt.",
    content:
      "<p><b>Galaxy AI</b> là điểm nhấn lớn nhất trên Samsung Galaxy S24 Ultra, hỗ trợ đầy đủ tiếng Việt trong cả phiên dịch văn bản, ghi âm lẫn tóm tắt bài viết.</p><p>Kết hợp cùng bút S-Pen tích hợp, người dùng có thể ghi chú nhanh trong buổi học hoặc cuộc họp rồi tự động định dạng thành biên bản gọn gàng.</p>",
    thumbnail: null,
    view_count: 148,
    status: 1,
    published_at: "2026-12-11T11:15:00",
  },
  {
    id: 5,
    post_category_id: 1,
    title: "So sánh MacBook Air M3 và MacBook Pro M3 Pro: Nên chọn bản nào?",
    slug: "so-sanh-macbook-air-m3-va-pro",
    summary:
      "Phân tích hiệu năng, màn hình, thời lượng pin và mức giá chênh lệch để sinh viên CNTT chọn máy tối ưu ngân sách.",
    content:
      "<p>MacBook Air M3 nổi bật với trọng lượng siêu nhẹ và thời lượng pin 18 giờ, rất lý tưởng cho lập trình web, văn phòng và di chuyển hằng ngày.</p><p>Trong khi đó, MacBook Pro 14 M3 Pro trang bị màn hình Liquid Retina XDR 120Hz, quạt tản nhiệt chủ động và RAM 18GB mặc định cho tác vụ dựng phim, Docker và AI nặng.</p>",
    thumbnail: null,
    view_count: 194,
    status: 1,
    published_at: "2026-12-09T16:45:00",
  },
  {
    id: 6,
    post_category_id: 3,
    title: "Hướng dẫn chọn củ sạc nhanh GaN an toàn cho laptop và điện thoại",
    slug: "huong-dan-chon-cu-sac-nhanh-gan",
    summary:
      "Giải thích công suất 30W, 67W, 100W và cách chọn cáp USB-C đạt chuẩn Power Delivery để bảo vệ pin thiết bị.",
    content:
      "<p>Công nghệ bán dẫn <b>GaN (Gallium Nitride)</b> giúp củ sạc có kích thước nhỏ gọn hơn 40% nhưng vẫn đạt công suất cao 67W–100W và tỏa nhiệt ít hơn.</p><p>Khi sạc đồng thời laptop và điện thoại, hãy chọn củ sạc có phân bổ dòng thông minh như <b>Anker GaNPrime 67W</b> đi kèm cáp hỗ trợ 100W có chip E-Marker.</p>",
    thumbnail: null,
    view_count: 98,
    status: 1,
    published_at: "2026-12-07T10:20:00",
  },
  {
    id: 7,
    post_category_id: 1,
    title: "Xu hướng laptop gaming mỏng nhẹ 2026 (Bản nháp)",
    slug: "xu-huong-laptop-gaming-mong-nhe-2026",
    summary: "Bài viết đang được biên tập bởi đội ngũ nội dung.",
    content: "<p>Nội dung đang hoàn thiện...</p>",
    thumbnail: null,
    view_count: 0,
    status: 0,
    published_at: null,
  },
];

export const pages: StaticPageItem[] = [
  {
    id: 1,
    title: "Giới thiệu THLTW Store",
    slug: "gioi-thieu",
    content:
      "<p><b>THLTW Store</b> là hệ thống bán lẻ sản phẩm công nghệ chính hãng (điện thoại, laptop, tai nghe và phụ kiện) được xây dựng trên nền tảng Next.js 16 và Laravel 12 Sanctum API.</p><p>Chúng tôi cam kết 100% sản phẩm nguyên seal, đầy đủ hóa đơn VAT, bảo hành chính hãng 12 tháng và hỗ trợ kỹ thuật tận tâm từ đội ngũ chuyên viên.</p>",
    status: 1,
    updated_at: "2026-12-01T08:00:00",
  },
  {
    id: 2,
    title: "Chính sách đổi trả & bảo hành",
    slug: "chinh-sach-doi-tra",
    content:
      "<p>Khách hàng được quyền <b>đổi mới 1 đổi 1 trong vòng 30 ngày</b> kể từ ngày nhận hàng nếu sản phẩm phát sinh lỗi phần cứng từ nhà sản xuất.</p><p>Mọi sản phẩm điện thoại, laptop, tai nghe chính hãng đều được bảo hành <b>12 tháng</b> tại các trung tâm bảo hành ủy quyền trên toàn quốc.</p><p>Sản phẩm đổi trả cần còn nguyên hộp, đầy đủ phụ kiện đi kèm và không có dấu hiệu rơi vỡ, vào nước.</p>",
    status: 1,
    updated_at: "2026-12-01T08:00:00",
  },
  {
    id: 3,
    title: "Hướng dẫn mua hàng & thanh toán",
    slug: "huong-dan-mua-hang",
    content:
      "<p><b>Bước 1:</b> Tìm kiếm hoặc lọc sản phẩm theo danh mục, thương hiệu, mức giá tại trang Sản phẩm.</p><p><b>Bước 2:</b> Xem chi tiết thông số, chọn số lượng và bấm <b>Thêm vào giỏ</b> hoặc <b>Mua ngay</b>.</p><p><b>Bước 3:</b> Kiểm tra giỏ hàng, áp mã khuyến mãi (nếu có) rồi chuyển sang trang Thanh toán.</p><p><b>Bước 4:</b> Điền thông tin giao hàng, chọn hình thức thanh toán (COD, Chuyển khoản ngân hàng hoặc Ví MoMo) và bấm <b>Đặt hàng</b>. Bạn có thể theo dõi trạng thái đơn trực tiếp tại mục <b>Đơn hàng của tôi</b>.</p>",
    status: 1,
    updated_at: "2026-12-01T08:00:00",
  },
];

export const menus: MenuItem[] = [
  { id: 1, parent_id: null, name: "Trang chủ", link: "/", position: "header", sort_order: 1, status: 1 },
  { id: 2, parent_id: null, name: "Sản phẩm", link: "/products", position: "header", sort_order: 2, status: 1 },
  { id: 3, parent_id: null, name: "Tin tức", link: "/posts", position: "header", sort_order: 3, status: 1 },
  { id: 4, parent_id: null, name: "Liên hệ", link: "/contact", position: "header", sort_order: 4, status: 1 },
  { id: 5, parent_id: null, name: "Giới thiệu", link: "/pages/gioi-thieu", position: "footer", sort_order: 1, status: 1 },
  { id: 6, parent_id: null, name: "Chính sách đổi trả", link: "/pages/chinh-sach-doi-tra", position: "footer", sort_order: 2, status: 1 },
  { id: 7, parent_id: null, name: "Hướng dẫn mua hàng", link: "/pages/huong-dan-mua-hang", position: "footer", sort_order: 3, status: 1 },
  { id: 8, parent_id: null, name: "Ưu đãi đang giảm giá", link: "/products?sale=1", position: "sidebar", sort_order: 1, status: 1 },
];

export const banners: BannerItem[] = [
  {
    id: 1,
    title: "Công nghệ chính hãng – Giá tốt mỗi ngày",
    image: null,
    link: "/products",
    position: "slider",
    sort_order: 1,
    status: 1,
  },
  {
    id: 2,
    title: "Laptop mùa tựu trường giảm đến 10%",
    image: null,
    link: "/products?category=laptop",
    position: "slider",
    sort_order: 2,
    status: 1,
  },
  {
    id: 3,
    title: "Phụ kiện sạc nhanh Anker ưu đãi sốc",
    image: null,
    link: "/products?category=phu-kien",
    position: "sidebar",
    sort_order: 3,
    status: 1,
  },
];

export const contacts: ContactItem[] = [
  {
    id: 1,
    full_name: "Ngô Thị Lan",
    email: "lan.ngo@gmail.com",
    phone: "0967890123",
    subject: "Tư vấn laptop học lập trình",
    message: "Mình cần tìm laptop tầm 20–25 triệu pin tốt để học CNTT, shop tư vấn giúp nhé.",
    status: 0,
    reply_note: null,
    created_at: "2026-12-12T10:00:00",
  },
  {
    id: 2,
    full_name: "Bùi Văn Nam",
    email: "nam.bui@gmail.com",
    phone: "0911223344",
    subject: "Hỗ trợ bảo hành tai nghe",
    message: "Tai nghe AirPods Pro 2 mua tháng trước cần kiểm tra cổng sạc.",
    status: 1,
    reply_note: "Đã gọi điện hướng dẫn khách mang đến trung tâm bảo hành gần nhất.",
    created_at: "2026-12-10T15:30:00",
  },
];

export const stockReceipts: StockReceipt[] = [
  {
    id: 1,
    code: "PN2612010001",
    type: "in",
    supplier: "Công ty Phân phối FPT Trading",
    reason: null,
    total_amount: 320000000,
    admin: "Quản trị viên",
    created_at: "2026-12-01T09:00:00",
  },
  {
    id: 2,
    code: "PN2612080002",
    type: "in",
    supplier: "Digiworld Việt Nam",
    reason: null,
    total_amount: 145000000,
    admin: "Quản trị viên",
    created_at: "2026-12-08T10:30:00",
  },
  {
    id: 3,
    code: "PX2612100001",
    type: "out",
    supplier: null,
    reason: "Xuất trả hàng lỗi bảo hành về nhà cung cấp",
    total_amount: 18500000,
    admin: "Quản trị viên",
    created_at: "2026-12-10T14:00:00",
  },
];
