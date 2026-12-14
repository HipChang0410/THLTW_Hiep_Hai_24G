import Link from "next/link";
import { settings } from "@/data/mock";
import DemoForm from "@/components/ui/DemoForm";
import Field from "@/components/ui/Field";

export const metadata = { title: "Liên hệ" };

export default function ContactPage() {
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      <div>
        <nav className="text-xs text-slate-500 flex items-center gap-1.5 mb-1">
          <Link href="/" className="hover:text-brand">
            Trang chủ
          </Link>
          <span>/</span>
          <span className="font-semibold text-slate-800">Liên hệ</span>
        </nav>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
          Liên hệ & Hỗ trợ khách hàng
        </h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Gửi yêu cầu tư vấn sản phẩm, bảo hành hoặc hợp tác cho đội ngũ{" "}
          {settings.site_name}
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-[1fr_1.5fr] items-start">
        <section className="space-y-4 rounded-3xl border border-slate-200 bg-white p-6 text-sm shadow-xs">
          <h2 className="text-lg font-extrabold text-slate-900">
            Thông tin liên hệ
          </h2>
          <div className="space-y-3 text-slate-600">
            <div className="p-3.5 rounded-2xl bg-slate-50">
              <div className="text-xs font-bold text-slate-400 uppercase">
                Địa chỉ showroom
              </div>
              <div className="font-semibold text-slate-900 mt-0.5">
                {settings.address}
              </div>
            </div>
            <div className="p-3.5 rounded-2xl bg-slate-50">
              <div className="text-xs font-bold text-slate-400 uppercase">
                Hotline tư vấn (Miễn phí)
              </div>
              <div className="font-extrabold text-brand text-base mt-0.5">
                {settings.hotline}
              </div>
            </div>
            <div className="p-3.5 rounded-2xl bg-slate-50">
              <div className="text-xs font-bold text-slate-400 uppercase">
                Email hỗ trợ
              </div>
              <div className="font-semibold text-slate-900 mt-0.5">
                {settings.email}
              </div>
            </div>
            <div className="p-3.5 rounded-2xl bg-slate-50">
              <div className="text-xs font-bold text-slate-400 uppercase">
                Giờ làm việc
              </div>
              <div className="font-semibold text-slate-900 mt-0.5">
                08:00 – 22:00 (Tất cả các ngày trong tuần)
              </div>
            </div>
          </div>
        </section>

        <DemoForm
          className="space-y-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-xs"
          message="Cảm ơn bạn đã liên hệ! Đội ngũ THLTW Store đã ghi nhận và sẽ phản hồi sớm nhất."
        >
          <h2 className="text-lg font-extrabold text-slate-900">
            Gửi tin nhắn cho chúng tôi
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Họ tên *">
              <input
                name="full_name"
                required
                placeholder="Nguyễn Văn A"
                className="input"
              />
            </Field>
            <Field label="Email *">
              <input
                type="email"
                name="email"
                required
                placeholder="email@example.com"
                className="input"
              />
            </Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Số điện thoại">
              <input name="phone" placeholder="0912345678" className="input" />
            </Field>
            <Field label="Tiêu đề">
              <input
                name="subject"
                placeholder="Tư vấn sản phẩm / Bảo hành..."
                className="input"
              />
            </Field>
          </div>
          <Field label="Nội dung *">
            <textarea
              name="message"
              rows={5}
              required
              placeholder="Nhập chi tiết nội dung bạn cần hỗ trợ..."
              className="input"
            />
          </Field>
          <button type="submit" className="btn px-6 py-2.5">
            Gửi liên hệ
          </button>
        </DemoForm>
      </div>
    </div>
  );
}
