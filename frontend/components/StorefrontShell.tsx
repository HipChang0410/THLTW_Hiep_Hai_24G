"use client";

import { usePathname } from "next/navigation";
import Navbar from "@/components/Navbar";

export default function StorefrontShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const isAdminPortal = pathname.startsWith("/admin");

  if (isAdminPortal) {
    return <div className="min-h-screen flex flex-col bg-slate-100">{children}</div>;
  }

  return (
    <>
      <Navbar />
      <main className="flex-1">{children}</main>
      <footer className="border-t border-slate-200 bg-white mt-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-sm text-slate-500">
          <p className="font-medium text-slate-700">
            THLTW Store — Dự án Thực hành Lập trình Web (229221)
          </p>
          <p>Backend Laravel Sanctum API · Frontend Next.js + Tailwind CSS</p>
        </div>
      </footer>
    </>
  );
}
