import Link from "next/link";
import DemoForm from "@/components/ui/DemoForm";
import Field from "@/components/ui/Field";

export const metadata = { title: "Đặt lại mật khẩu" };

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string; email?: string }>;
}) {
  const { token = "", email = "" } = await searchParams;

  return (
    <div className="max-w-md mx-auto px-4 py-12">
      <div className="rounded-3xl border border-slate-200 bg-white p-7 sm:p-8 shadow-sm space-y-5">
        <div className="text-center space-y-1.5">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-emerald-50 text-2xl">
            🔐
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            Đặt lại mật khẩu mới
          </h1>
          <p className="text-sm text-slate-500">
            Nhập mật khẩu mới tối thiểu 6 ký tự cho tài khoản của bạn.
          </p>
        </div>

        <DemoForm
          className="space-y-4"
          message="Đặt lại mật khẩu thành công! Bạn có thể đăng nhập bằng mật khẩu mới."
        >
          <input type="hidden" name="token" value={token} />
          <Field label="Email *">
            <input
              type="email"
              name="email"
              defaultValue={email}
              required
              className="input"
            />
          </Field>
          <Field label="Mật khẩu mới *">
            <input
              type="password"
              name="password"
              required
              minLength={6}
              placeholder="••••••"
              className="input"
            />
          </Field>
          <Field label="Nhập lại mật khẩu mới *">
            <input
              type="password"
              name="password_confirmation"
              required
              minLength={6}
              placeholder="••••••"
              className="input"
            />
          </Field>
          <button type="submit" className="btn w-full py-2.5">
            Đặt lại mật khẩu
          </button>
        </DemoForm>

        <div className="text-center text-sm text-slate-500 pt-2 border-t border-slate-100">
          <Link href="/login" className="font-bold text-brand hover:underline">
            ← Về trang đăng nhập
          </Link>
        </div>
      </div>
    </div>
  );
}
