import Link from "next/link";
import DemoForm from "@/components/ui/DemoForm";
import Field from "@/components/ui/Field";

export const metadata = { title: "Quên mật khẩu" };

export default function ForgotPasswordPage() {
  return (
    <div className="max-w-md mx-auto px-4 py-12">
      <div className="rounded-3xl border border-slate-200 bg-white p-7 sm:p-8 shadow-sm space-y-5">
        <div className="text-center space-y-1.5">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-blue-50 text-2xl">
            🔑
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            Quên mật khẩu
          </h1>
          <p className="text-sm text-slate-500">
            Nhập email đã đăng ký, chúng tôi sẽ gửi liên kết đặt lại mật khẩu
            cho bạn.
          </p>
        </div>

        <DemoForm
          className="space-y-4"
          message="Đã gửi yêu cầu đặt lại mật khẩu tới email của bạn. Vui lòng kiểm tra hộp thư."
        >
          <Field label="Email đăng ký *">
            <input
              type="email"
              name="email"
              required
              placeholder="an.nguyen@example.com"
              className="input"
            />
          </Field>
          <button type="submit" className="btn w-full py-2.5">
            Gửi liên kết đặt lại
          </button>
        </DemoForm>

        <div className="text-center text-sm text-slate-500 pt-2 border-t border-slate-100">
          <Link href="/login" className="font-bold text-brand hover:underline">
            ← Quay lại đăng nhập
          </Link>
        </div>
      </div>
    </div>
  );
}
