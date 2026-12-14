import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center gap-4 px-4 text-center">
      <div className="w-20 h-20 rounded-3xl bg-blue-50 text-brand flex items-center justify-center text-4xl font-extrabold shadow-xs">
        404
      </div>
      <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
        Không tìm thấy trang bạn yêu cầu
      </h1>
      <p className="text-sm text-slate-500 max-w-md">
        Đường dẫn có thể đã bị thay đổi hoặc nội dung không còn tồn tại trên hệ
        thống THLTW Store.
      </p>
      <div className="flex flex-wrap justify-center gap-3 pt-2">
        <Link href="/" className="btn">
          ← Về trang chủ
        </Link>
        <Link href="/products" className="btn-outline">
          Xem tất cả sản phẩm
        </Link>
      </div>
    </div>
  );
}
