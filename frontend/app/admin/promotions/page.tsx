"use client";

import { useCallback, useState } from "react";
import PageHeader from "@/components/admin/PageHeader";
import { AdminCouponsTab } from "@/components/admin/AdminOrdersCouponsMembers";

export default function AdminPromotionsPage() {
  const [tick, setTick] = useState(0);
  const [toast, setToast] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const showToast = useCallback((type: "success" | "error", text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 4000);
  }, []);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Quản lý khuyến mãi"
        subtitle="Tạo, sửa, bật/tắt mã giảm giá — đồng bộ trực tiếp với Trang chủ & Giỏ hàng"
      />

      {toast && (
        <div
          className={`rounded-xl px-4 py-3 text-sm font-semibold border ${
            toast.type === "success"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-rose-50 border-rose-200 text-rose-700"
          }`}
        >
          {toast.text}
        </div>
      )}

      <AdminCouponsTab
        syncTick={tick}
        onToast={showToast}
        onDataChanged={() => setTick((t) => t + 1)}
      />
    </div>
  );
}
