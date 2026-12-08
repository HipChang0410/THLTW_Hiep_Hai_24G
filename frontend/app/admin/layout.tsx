import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Admin Portal — Quản trị THLTW Store",
  description:
    "Trang quản trị độc lập đồng bộ thời gian thực với Cửa hàng THLTW Store.",
};

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
