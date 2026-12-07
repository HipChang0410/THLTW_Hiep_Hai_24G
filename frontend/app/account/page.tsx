"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";
import {
  ApiError,
  apiFetch,
  formatCountdown,
  getStoredToken,
  Member,
  setStoredToken,
} from "@/lib/api";

export default function MemberAccountPage() {
  const router = useRouter();
  const [member, setMember] = useState<Member | null>(null);
  const [loadingProfile, setLoadingProfile] = useState(true);

  // OTP 2-step state (Mục 8.8)
  const [currentPassword, setCurrentPassword] = useState("");
  const [sendingOtp, setSendingOtp] = useState(false);
  const [otpSentMsg, setOtpSentMsg] = useState<string | null>(null);
  const [otpError, setOtpError] = useState<string | null>(null);
  const [expiresIn, setExpiresIn] = useState(0);
  const [resendCooldown, setResendCooldown] = useState(0);

  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [changingPass, setChangingPass] = useState(false);
  const [changeSuccess, setChangeSuccess] = useState<string | null>(null);
  const [changeError, setChangeError] = useState<string | null>(null);
  const [changeFieldErrors, setChangeFieldErrors] = useState<
    Record<string, string[]>
  >({});

  useEffect(() => {
    let active = true;
    async function loadMe() {
      const token = getStoredToken("member");
      if (!token) {
        setLoadingProfile(false);
        return;
      }
      try {
        const res = await apiFetch<{ data: Member }>("/auth/me", {
          auth: "member",
        });
        if (active) setMember(res.data);
      } catch {
        setStoredToken("member", null);
        if (active) setMember(null);
      } finally {
        if (active) setLoadingProfile(false);
      }
    }
    loadMe();
    return () => {
      active = false;
    };
  }, []);

  // Countdown timers for OTP expiry (300s) and resend button (60s)
  useEffect(() => {
    if (expiresIn <= 0 && resendCooldown <= 0) return;
    const timer = setInterval(() => {
      setExpiresIn((s) => (s > 0 ? s - 1 : 0));
      setResendCooldown((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [expiresIn, resendCooldown]);

  async function handleSendOtp(e?: FormEvent) {
    if (e) e.preventDefault();
    setSendingOtp(true);
    setOtpError(null);
    setChangeSuccess(null);

    try {
      const res = await apiFetch<{ message: string; expires_in: number }>(
        "/auth/password/otp",
        {
          method: "POST",
          auth: "member",
          body: { current_password: currentPassword },
        }
      );
      setOtpSentMsg(res.message);
      setExpiresIn(res.expires_in || 300);
      setResendCooldown(60);
    } catch (err) {
      setOtpError(
        err instanceof ApiError ? err.message : "Không thể gửi mã OTP."
      );
    } finally {
      setSendingOtp(false);
    }
  }

  async function handleChangePassword(e: FormEvent) {
    e.preventDefault();
    setChangingPass(true);
    setChangeError(null);
    setChangeFieldErrors({});
    setChangeSuccess(null);

    try {
      const res = await apiFetch<{ message: string }>("/auth/password", {
        method: "PUT",
        auth: "member",
        body: {
          otp,
          password: newPassword,
          password_confirmation: confirmPassword,
        },
      });
      setChangeSuccess(res.message);
      setCurrentPassword("");
      setOtp("");
      setNewPassword("");
      setConfirmPassword("");
      setOtpSentMsg(null);
      setExpiresIn(0);
    } catch (err) {
      if (err instanceof ApiError) {
        setChangeError(err.message);
        setChangeFieldErrors(err.errors || {});
      } else {
        setChangeError("Không thể đổi mật khẩu.");
      }
    } finally {
      setChangingPass(false);
    }
  }

  async function handleLogout() {
    try {
      await apiFetch("/auth/logout", { method: "POST", auth: "member" });
    } catch {
      // ignore
    }
    setStoredToken("member", null);
    setMember(null);
    router.push("/login");
  }

  if (loadingProfile) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-14 text-center text-slate-500">
        Đang tải thông tin tài khoản...
      </div>
    );
  }

  if (!member) {
    return (
      <div className="max-w-md mx-auto px-4 py-14">
        <div className="bg-white rounded-3xl border border-slate-200 p-8 text-center space-y-4">
          <div className="text-4xl">🔐</div>
          <h1 className="text-xl font-bold text-slate-900">
            Bạn chưa đăng nhập thành viên
          </h1>
          <p className="text-sm text-slate-500">
            Vui lòng đăng nhập để xem thông tin cá nhân và sử dụng tính năng đổi
            mật khẩu bằng OTP qua email.
          </p>
          <div className="flex justify-center gap-3 pt-2">
            <Link
              href="/login"
              className="px-5 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700"
            >
              Đăng nhập
            </Link>
            <Link
              href="/register"
              className="px-5 py-2.5 rounded-xl border border-slate-300 text-slate-700 text-sm font-semibold hover:bg-slate-50"
            >
              Đăng ký
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Tài khoản thành viên
          </h1>
          <p className="text-sm text-slate-500">
            Xác thực qua Sanctum Bearer Token (<code>GET /api/auth/me</code>)
          </p>
        </div>
        <button
          onClick={handleLogout}
          className="self-start sm:self-auto px-4 py-2 rounded-xl border border-red-200 bg-red-50 text-red-700 text-sm font-semibold hover:bg-red-100 transition cursor-pointer"
        >
          Đăng xuất (POST /auth/logout)
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Profile Card */}
        <div className="lg:col-span-2 bg-white rounded-3xl border border-slate-200 p-6 space-y-5 h-fit">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-blue-600 text-white font-bold text-xl flex items-center justify-center">
              {member.full_name.charAt(0).toUpperCase()}
            </div>
            <div>
              <h2 className="font-bold text-lg text-slate-900">
                {member.full_name}
              </h2>
              <span className="inline-flex items-center gap-1.5 text-xs px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-medium">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                Đang hoạt động
              </span>
            </div>
          </div>

          <dl className="space-y-3 text-sm border-t border-slate-100 pt-4">
            <div className="flex justify-between gap-2">
              <dt className="text-slate-500">ID</dt>
              <dd className="font-medium text-slate-900">#{member.id}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-slate-500">Email</dt>
              <dd className="font-medium text-slate-900 break-all text-right">
                {member.email}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-slate-500">Điện thoại</dt>
              <dd className="font-medium text-slate-900">
                {member.phone || "Chưa cập nhật"}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-slate-500">Địa chỉ</dt>
              <dd className="font-medium text-slate-900 text-right">
                {member.address || "Chưa cập nhật"}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-slate-500">Ngày tạo</dt>
              <dd className="font-medium text-slate-900">
                {member.created_at || "—"}
              </dd>
            </div>
          </dl>
        </div>

        {/* 2-Step OTP Change Password Card */}
        <div className="lg:col-span-3 bg-white rounded-3xl border border-slate-200 p-6 space-y-5">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Đổi mật khẩu xác thực OTP qua email (2 bước)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Bước 1: <code>POST /api/auth/password/otp</code> · Bước 2:{" "}
              <code>PUT /api/auth/password</code>
            </p>
          </div>

          {changeSuccess && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800 font-medium">
              ✓ {changeSuccess} (Mọi thiết bị đăng nhập khác đã được đăng xuất.)
            </div>
          )}

          {/* Step 1: Current password + Send OTP */}
          <form
            onSubmit={handleSendOtp}
            className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3"
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-slate-800">
                Bước 1 — Xác minh mật khẩu hiện tại & gửi OTP
              </span>
              {expiresIn > 0 && (
                <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-full bg-amber-100 text-amber-800">
                  Hết hạn sau {formatCountdown(expiresIn)}
                </span>
              )}
            </div>

            {otpError && (
              <div className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                {otpError}
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-2.5">
              <input
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Nhập mật khẩu hiện tại..."
                className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <button
                type="submit"
                disabled={sendingOtp || resendCooldown > 0}
                className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold disabled:opacity-50 transition cursor-pointer shrink-0"
              >
                {sendingOtp
                  ? "Đang gửi..."
                  : resendCooldown > 0
                  ? `Gửi lại (${resendCooldown}s)`
                  : otpSentMsg
                  ? "Gửi lại mã OTP"
                  : "Gửi mã OTP"}
              </button>
            </div>

            {otpSentMsg && (
              <div className="text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg p-3 space-y-1">
                <div className="font-semibold">{otpSentMsg}</div>
                <div className="text-emerald-700">
                  Mẹo (chế độ <code>MAIL_MAILER=log</code>): xem mã 6 chữ số ở
                  cuối file <code>backend/storage/logs/laravel.log</code>.
                </div>
              </div>
            )}
          </form>

          {/* Step 2: Enter OTP & New Password */}
          {otpSentMsg && (
            <form
              onSubmit={handleChangePassword}
              className="p-4 rounded-2xl bg-blue-50/40 border border-blue-200 space-y-4"
            >
              <div className="text-sm font-semibold text-slate-800">
                Bước 2 — Nhập mã OTP & đặt mật khẩu mới
              </div>

              {changeError && (
                <div className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                  {changeError}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Mã OTP (6 chữ số)
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  required
                  value={otp}
                  onChange={(e) =>
                    setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))
                  }
                  placeholder="000000"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-center font-mono text-lg tracking-[0.4em] focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                {changeFieldErrors.otp && (
                  <p className="text-xs text-red-600 mt-1">
                    {changeFieldErrors.otp[0]}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Mật khẩu mới (tối thiểu 6 ký tự)
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="••••••"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  {changeFieldErrors.password && (
                    <p className="text-xs text-red-600 mt-1">
                      {changeFieldErrors.password[0]}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Xác nhận mật khẩu mới
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="••••••"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={changingPass || expiresIn <= 0}
                className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm shadow-sm disabled:opacity-50 transition cursor-pointer"
              >
                {changingPass
                  ? "Đang đổi mật khẩu..."
                  : "Xác nhận OTP & Đổi mật khẩu"}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
