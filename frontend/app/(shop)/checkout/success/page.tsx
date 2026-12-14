import Link from "next/link";
import { formatPrice } from "@/lib/format";

export const metadata = { title: "Đặt hàng thành công" };

const PAYMENT_TEXT: Record<string, string> = {
  COD: "Bạn sẽ thanh toán bằng tiền mặt trực tiếp cho nhân viên giao hàng khi nhận máy.",
  banking:
    "Vui lòng chuyển khoản theo thông tin tài khoản bên dưới. Đơn hàng sẽ được xác nhận ngay khi shop nhận được tiền.",
  momo: "Đơn hàng của bạn được ghi nhận thanh toán qua ví MoMo. Nhân viên sẽ liên hệ xác nhận trong ít phút.",
};

export default async function CheckoutSuccessPage({
  searchParams,
}: {
  searchParams: Promise<{ code?: string; method?: string; total?: string }>;
}) {
  const { code = "ORD-DEMO", method = "COD", total = "0" } = await searchParams;
  const totalNum = Number(total) || 0;

  return (
    <div className="max-w-xl mx-auto px-4 py-12">
      <div className="space-y-5 rounded-3xl border border-slate-200 bg-white p-7 sm:p-9 text-center shadow-sm">
        <div className="w-16 h-16 mx-auto rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center text-3xl font-extrabold">
          ✓
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
          Đặt hàng thành công!
        </h1>
        <p className="text-sm sm:text-base text-slate-700">
          Mã đơn hàng: <b className="font-mono text-slate-900">{code}</b>
          {totalNum > 0 && (
            <>
              {" "}
              · Tổng tiền:{" "}
              <b className="text-accent">{formatPrice(totalNum)}</b>
            </>
          )}
        </p>

        <p className="text-sm text-slate-600">
          {PAYMENT_TEXT[method] || PAYMENT_TEXT.COD}
        </p>

        {method === "banking" && (
          <div className="rounded-2xl border border-dashed border-blue-300 bg-blue-50/60 p-4 text-left text-sm space-y-1.5 text-slate-700">
            <p className="font-bold text-slate-900">
              Thông tin chuyển khoản VietQR
            </p>
            <p>
              Ngân hàng: <b>Vietcombank</b> · Số tài khoản:{" "}
              <b className="font-mono">0123456789</b>
            </p>
            <p>
              Chủ tài khoản: <b>CÔNG TY TNHH THLTW STORE</b>
            </p>
            <p>
              Nội dung chuyển khoản:{" "}
              <b className="font-mono text-brand">{code}</b>
            </p>
          </div>
        )}

        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <Link href="/account/orders" className="btn">
            Xem đơn hàng của tôi
          </Link>
          <Link href="/products" className="btn-outline">
            Tiếp tục mua sắm
          </Link>
        </div>
      </div>
    </div>
  );
}
