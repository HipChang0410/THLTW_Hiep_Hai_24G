import { Suspense } from "react";
import ProductsCatalogView from "@/components/shop/ProductsCatalogView";

export const metadata = {
  title: "Sản phẩm | THLTW Store",
};

export default function ProductsPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-7xl mx-auto px-4 py-14 text-center text-slate-500">
          Đang tải danh sách sản phẩm...
        </div>
      }
    >
      <ProductsCatalogView basePath="/products" />
    </Suspense>
  );
}
