"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { apiFetch, formatVnd, Product } from "@/lib/api";
import { stockReceipts } from "@/data/mock";
import { formatDate, formatPrice } from "@/lib/format";
import PageHeader from "@/components/admin/PageHeader";
import Table from "@/components/admin/Table";

export default function AdminStockPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    apiFetch<{ data: Product[] }>("/admin/products?per_page=100", {
      auth: "admin",
    })
      .then((res) => {
        if (active) setProducts(res.data || []);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const lowStock = products.filter((p) => p.qty <= 10);

  return (
    <div className="space-y-8">
      <PageHeader
        title="Kho hàng — Lịch sử nhập / xuất & Tồn kho"
        subtitle="Theo dõi phiếu nhập/xuất kho và số lượng tồn thực tế đồng bộ từ CSDL sản phẩm"
        actionHref="/admin/products"
        actionLabel="Cập nhật tồn kho SP →"
      />

      {/* Lịch sử phiếu nhập / xuất */}
      <section className="space-y-3">
        <h2 className="text-lg font-extrabold text-slate-900">
          Lịch sử phiếu nhập / xuất kho
        </h2>
        <Table
          headers={[
            "Mã phiếu",
            "Loại",
            "Nhà cung cấp / Lý do",
            "Tổng tiền",
            "Người lập",
            "Ngày lập",
          ]}
        >
          {stockReceipts.map((r) => (
            <tr key={r.id} className="hover:bg-slate-50">
              <td className="font-mono font-bold text-slate-900">{r.code}</td>
              <td>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                    r.type === "in"
                      ? "bg-emerald-50 text-emerald-700"
                      : "bg-amber-50 text-amber-800"
                  }`}
                >
                  {r.type === "in" ? "Phiếu nhập" : "Phiếu xuất"}
                </span>
              </td>
              <td className="text-slate-700">{r.supplier ?? r.reason}</td>
              <td className="font-semibold text-slate-900">
                {formatPrice(r.total_amount)}
              </td>
              <td className="text-xs text-slate-600">{r.admin}</td>
              <td className="text-xs text-slate-500 whitespace-nowrap">
                {formatDate(r.created_at)}
              </td>
            </tr>
          ))}
        </Table>
      </section>

      {/* Tồn kho sản phẩm thực tế */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-extrabold text-slate-900">
            Tồn kho sản phẩm thực tế ({products.length} sản phẩm ·{" "}
            <span className="text-amber-600">{lowStock.length} tồn ≤ 10</span>)
          </h2>
        </div>

        {loading ? (
          <div className="rounded-2xl border border-slate-200 bg-white py-10 text-center text-sm text-slate-500">
            Đang tải dữ liệu tồn kho...
          </div>
        ) : (
          <Table
            headers={[
              "ID",
              "Sản phẩm",
              "Danh mục",
              "Giá bán",
              "Tồn kho",
              "Thao tác",
            ]}
          >
            {[...products]
              .sort((a, b) => a.qty - b.qty)
              .map((p) => (
                <tr key={p.id} className="hover:bg-slate-50">
                  <td className="font-mono text-xs text-slate-500">#{p.id}</td>
                  <td className="font-semibold text-slate-900">{p.name}</td>
                  <td className="text-xs text-slate-600">
                    {p.category?.name || "—"}
                  </td>
                  <td className="text-xs font-bold text-accent">
                    {formatVnd(p.sale_price ?? p.price)}
                  </td>
                  <td>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                        p.qty === 0
                          ? "bg-rose-100 text-rose-700"
                          : p.qty <= 10
                          ? "bg-amber-100 text-amber-800"
                          : "bg-emerald-50 text-emerald-700"
                      }`}
                    >
                      {p.qty}
                    </span>
                  </td>
                  <td>
                    <Link
                      href={`/admin/products/${p.id}/edit`}
                      className="text-xs font-bold text-brand hover:underline"
                    >
                      Điều chỉnh kho →
                    </Link>
                  </td>
                </tr>
              ))}
          </Table>
        )}
      </section>
    </div>
  );
}
