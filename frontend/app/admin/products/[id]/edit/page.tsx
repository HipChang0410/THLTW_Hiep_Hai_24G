"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { apiFetch, Product } from "@/lib/api";
import PageHeader from "@/components/admin/PageHeader";
import ProductForm from "@/components/admin/ProductForm";

export default function EditProductPage() {
  const params = useParams<{ id: string }>();
  const id = params?.id;

  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    let active = true;
    async function load() {
      try {
        const res = await apiFetch<{ data: Product }>(`/admin/products/${id}`, {
          auth: "admin",
        });
        if (active) setProduct(res.data);
      } catch {
        if (active) setError(`Không tìm thấy sản phẩm #${id}.`);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return (
      <div className="py-12 text-center text-sm text-slate-500">
        Đang tải thông tin sản phẩm #{id}...
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center space-y-3">
        <div className="font-bold text-slate-900">
          {error || "Không tìm thấy sản phẩm"}
        </div>
        <Link href="/admin/products" className="btn text-xs">
          ← Quay lại danh sách sản phẩm
        </Link>
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title={`Sửa sản phẩm #${product.id}`}
        subtitle={product.name}
      />
      <ProductForm product={product} />
    </div>
  );
}
