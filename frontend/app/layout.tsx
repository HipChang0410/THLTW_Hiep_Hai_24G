import type { Metadata } from "next";
import { Be_Vietnam_Pro } from "next/font/google";
import "./globals.css";
import StorefrontShell from "@/components/StorefrontShell";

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
        <StorefrontShell>{children}</StorefrontShell>
      </body>
    </html>
  );
}
