import { Suspense } from "react";
import ProductsCatalogView from "@/components/shop/ProductsCatalogView";

export const metadata = {
  title: "Cửa hàng | THLTW Store",
};

export default function ShopPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-7xl mx-auto px-4 py-14 text-center text-slate-500">
          Đang tải cửa hàng...
        </div>
      }
    >
      <ProductsCatalogView basePath="/shop" />
    </Suspense>
  );
}
