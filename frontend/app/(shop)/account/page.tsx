"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";
import {
  ApiError,
  apiFetch,
  formatCountdown,
  formatDateTime,
  getStoredToken,
  Member,
  setStoredToken,
} from "@/lib/api";
import AccountNav from "@/components/shop/AccountNav";

export default function MemberAccountPage() {
  const router = useRouter();
  const [member, setMember] = useState<Member | null>(null);
  const [loadingProfile, setLoadingProfile] = useState(true);

  // Editable Profile state
  const [profileForm, setProfileForm] = useState({
    full_name: "",
    phone: "",
    address: "",
  });
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMsg, setProfileMsg] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // OTP 2-step state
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
        if (active) {
          setMember(res.data);
          setProfileForm({
            full_name: res.data.full_name || "",
            phone: res.data.phone || "",
            address: res.data.address || "",
          });
        }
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

  useEffect(() => {
    if (expiresIn <= 0 && resendCooldown <= 0) return;
    const timer = setInterval(() => {
      setExpiresIn((s) => (s > 0 ? s - 1 : 0));
      setResendCooldown((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [expiresIn, resendCooldown]);

  async function handleSaveProfile(e: FormEvent) {
    e.preventDefault();
    setSavingProfile(true);
    setProfileMsg(null);
    try {
      const res = await apiFetch<{ message: string; data: Member }>("/auth/me", {
        method: "PUT",
        auth: "member",
        body: {
          full_name: profileForm.full_name.trim(),
          phone: profileForm.phone.trim() || null,
          address: profileForm.address.trim() || null,
        },
      });
      setMember(res.data);
      setProfileMsg({ type: "success", text: res.message });
      window.dispatchEvent(new Event("thltw-auth-changed"));
      setTimeout(() => setProfileMsg(null), 4000);
    } catch (err) {
      setProfileMsg({
        type: "error",
        text:
          err instanceof ApiError
            ? err.message
            : "Không thể cập nhật thông tin.",
      });
    } finally {
      setSavingProfile(false);
    }
  }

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
      <div className="max-w-md mx-auto px-4 py-16">
        <div className="bg-white rounded-3xl border border-slate-200 p-8 text-center space-y-4 shadow-xs">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-blue-50 text-3xl flex items-center justify-center">
            🔐
          </div>
          <h1 className="text-xl font-extrabold text-slate-900">
            Bạn chưa đăng nhập
          </h1>
          <p className="text-sm text-slate-500">
            Đăng nhập để quản lý thông tin cá nhân, địa chỉ giao hàng và bảo mật
            tài khoản bằng OTP.
          </p>
          <div className="flex justify-center gap-3 pt-2">
            <Link
              href="/login?redirect=/account"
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
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <nav className="text-xs text-slate-500 flex items-center gap-1.5 mb-1">
            <Link href="/" className="hover:text-blue-600">
              Trang chủ
            </Link>
            <span>/</span>
            <span className="font-semibold text-slate-800">Tài khoản</span>
          </nav>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            Tài khoản của tôi
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/orders"
            className="px-4 py-2 rounded-xl border border-slate-300 bg-white text-slate-700 text-sm font-semibold hover:bg-slate-50"
          >
            📦 Đơn hàng của tôi
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="px-4 py-2 rounded-xl border border-rose-200 bg-rose-50 text-rose-700 text-sm font-semibold hover:bg-rose-100 transition cursor-pointer"
          >
            Đăng xuất
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-[230px_1fr] gap-6 items-start">
        <AccountNav active="/account" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Editable Profile Card */}
        <div className="lg:col-span-5 bg-white rounded-3xl border border-slate-200 p-6 space-y-5 shadow-xs">
          <div className="flex items-center gap-4 pb-4 border-b border-slate-100">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white font-extrabold text-xl flex items-center justify-center shadow-sm">
              {member.full_name.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0">
              <h2 className="font-extrabold text-lg text-slate-900 truncate">
                {member.full_name}
              </h2>
              <div className="text-xs text-slate-500 truncate">
                {member.email}
              </div>
              <div className="flex items-center gap-2 mt-1">
                <span className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-semibold">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                  Đang hoạt động
                </span>
                <span className="text-[11px] text-slate-400">
                  Tham gia: {formatDateTime(member.created_at)}
                </span>
              </div>
            </div>
          </div>

          {profileMsg && (
            <div
              className={`rounded-xl px-3.5 py-2.5 text-xs font-semibold border ${
                profileMsg.type === "success"
                  ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                  : "bg-rose-50 border-rose-200 text-rose-700"
              }`}
            >
              {profileMsg.text}
            </div>
          )}

          <form onSubmit={handleSaveProfile} className="space-y-3.5">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Họ và tên *
              </label>
              <input
                type="text"
                required
                value={profileForm.full_name}
                onChange={(e) =>
                  setProfileForm({ ...profileForm, full_name: e.target.value })
                }
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Số điện thoại
              </label>
              <input
                type="text"
                value={profileForm.phone}
                onChange={(e) =>
                  setProfileForm({ ...profileForm, phone: e.target.value })
                }
                placeholder="0912345678"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Địa chỉ giao hàng mặc định
              </label>
              <textarea
                rows={2}
                value={profileForm.address}
                onChange={(e) =>
                  setProfileForm({ ...profileForm, address: e.target.value })
                }
                placeholder="Số nhà, đường, quận/huyện, tỉnh/thành..."
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <button
              type="submit"
              disabled={savingProfile}
              className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-blue-600 text-white font-semibold text-sm transition cursor-pointer disabled:opacity-50"
            >
              {savingProfile ? "Đang lưu..." : "Cập nhật hồ sơ"}
            </button>
          </form>
        </div>

        {/* 2-Step OTP Change Password Card */}
        <div className="lg:col-span-7 bg-white rounded-3xl border border-slate-200 p-6 space-y-5 shadow-xs">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900">
              Bảo mật & Đổi mật khẩu qua OTP Email
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Xác thực 2 bước an toàn — mã OTP 6 chữ số có hiệu lực trong 5 phút
            </p>
          </div>

          {changeSuccess && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800 font-medium">
              ✓ {changeSuccess} (Các phiên đăng nhập trên thiết bị khác đã được
              đăng xuất để bảo mật.)
            </div>
          )}

          {/* Step 1 */}
          <form
            onSubmit={handleSendOtp}
            className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-bold text-slate-800">
                Bước 1 — Xác minh mật khẩu hiện tại
              </span>
              {expiresIn > 0 && (
                <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-full bg-amber-100 text-amber-800">
                  Hết hạn sau {formatCountdown(expiresIn)}
                </span>
              )}
            </div>

            {otpError && (
              <div className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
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
              <div className="text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl p-3 space-y-1">
                <div className="font-semibold">{otpSentMsg}</div>
                <div className="text-emerald-700">
                  Lưu ý môi trường local: kiểm tra mã OTP 6 chữ số trong{" "}
                  <code>backend/storage/logs/laravel.log</code>.
                </div>
              </div>
            )}
          </form>

          {/* Step 2 */}
          {otpSentMsg && (
            <form
              onSubmit={handleChangePassword}
              className="p-4 rounded-2xl bg-blue-50/50 border border-blue-200 space-y-4"
            >
              <div className="text-sm font-bold text-slate-800">
                Bước 2 — Nhập mã OTP & mật khẩu mới
              </div>

              {changeError && (
                <div className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
                  {changeError}
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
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
                  <p className="text-xs text-rose-600 mt-1">
                    {changeFieldErrors.otp[0]}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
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
                    <p className="text-xs text-rose-600 mt-1">
                      {changeFieldErrors.password[0]}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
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
                className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm shadow-sm disabled:opacity-50 transition cursor-pointer"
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
    </div>
  );
}
