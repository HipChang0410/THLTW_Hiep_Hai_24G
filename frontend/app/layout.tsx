import type { Metadata } from "next";
import { Be_Vietnam_Pro } from "next/font/google";
import "./globals.css";
import Navbar from "@/components/Navbar";

const beVietnam = Be_Vietnam_Pro({
  variable: "--font-be-vietnam",
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "THLTW Store — Cửa hàng công nghệ (Laravel + Next.js)",
  description:
    "Ứng dụng web thương mại điện tử Thực hành Lập trình Web — kết nối Laravel 12 Sanctum API.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi" className={`${beVietnam.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-slate-50 text-slate-900">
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
      </body>
    </html>
  );
}
