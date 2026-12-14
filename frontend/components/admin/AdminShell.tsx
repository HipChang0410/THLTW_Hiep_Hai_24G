"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ReactNode, useEffect, useState } from "react";
import { Admin, apiFetch, getStoredToken, setStoredToken } from "@/lib/api";
import Sidebar from "./Sidebar";
import Topbar from "./Topbar";

export default function AdminShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [admin, setAdmin] = useState<Admin | null>(null);
  const [checking, setChecking] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);

  const isLoginPage = pathname === "/admin/login";

  useEffect(() => {
    if (isLoginPage) {
      setChecking(false);
      return;
    }
    let active = true;
    async function verify() {
      const token = getStoredToken("admin");
      if (!token) {
        if (active) {
          setAdmin(null);
          setChecking(false);
        }
        return;
      }
      try {
        const res = await apiFetch<{ data: Admin }>("/admin/me", {
          auth: "admin",
        });
        if (active) setAdmin(res.data);
      } catch {
        setStoredToken("admin", null);
        if (active) setAdmin(null);
      } finally {
        if (active) setChecking(false);
      }
    }
    verify();
    return () => {
      active = false;
    };
  }, [isLoginPage, pathname]);

  async function handleLogout() {
    try {
      await apiFetch("/admin/logout", { method: "POST", auth: "admin" });
    } catch {
      // ignore
    }
    setStoredToken("admin", null);
    setAdmin(null);
    router.push("/admin/login");
  }

  // Trang /admin/login không hiển thị Sidebar và Topbar
  if (isLoginPage) {
    return <main className="min-h-screen">{children}</main>;
  }

  if (checking) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-300 flex items-center justify-center text-sm">
        Đang xác thực quyền Quản trị viên...
      </div>
    );
  }

  if (!admin) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-900 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-3xl border border-slate-200 p-8 text-center space-y-4 shadow-2xl">
          <div className="text-4xl">🛡️</div>
          <h1 className="text-xl font-extrabold text-slate-900">
            Cổng Quản trị THLTW Store
          </h1>
          <p className="text-sm text-slate-500">
            Vui lòng đăng nhập bằng tài khoản Quản trị viên để truy cập khu vực
            quản lý.
          </p>
          <div className="flex flex-col gap-2 pt-2">
            <Link href="/admin/login" className="btn w-full py-2.5">
              Đăng nhập Quản trị
            </Link>
            <Link href="/" className="btn-outline w-full py-2 text-xs">
              ← Quay về Trang chủ Cửa hàng
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-slate-100">
      <div className="hidden lg:flex">
        <Sidebar />
      </div>

      {/* Mobile Drawer Sidebar */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden bg-slate-950/60 flex"
          onClick={() => setMobileOpen(false)}
        >
          <div onClick={(e) => e.stopPropagation()} className="h-full">
            <Sidebar onNavigate={() => setMobileOpen(false)} />
          </div>
        </div>
      )}

      <div className="flex flex-1 flex-col min-w-0">
        <Topbar
          admin={admin}
          onLogout={handleLogout}
          onToggleMobile={() => setMobileOpen((v) => !v)}
        />
        <main className="flex-1 p-4 sm:p-6 lg:p-7 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
