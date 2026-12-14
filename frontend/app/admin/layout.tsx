import type { Metadata } from "next";
import AdminShell from "@/components/admin/AdminShell";

export const metadata: Metadata = {
  title: {
    default: "Quản trị",
    template: "%s | Admin — THLTW Store",
  },
  description:
    "Cổng quản trị độc lập đồng bộ thời gian thực với Cửa hàng THLTW Store.",
};

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <AdminShell>{children}</AdminShell>;
}
