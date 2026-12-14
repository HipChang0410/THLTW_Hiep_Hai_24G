import PageHeader from "@/components/admin/PageHeader";
import ProductForm from "@/components/admin/ProductForm";

export const metadata = { title: "Thêm sản phẩm" };

export default function CreateProductPage() {
  return (
    <div>
      <PageHeader
        title="Thêm sản phẩm mới"
        subtitle="Lưu xong sẽ tự động đồng bộ ngay lên Trang chủ & trang Sản phẩm"
      />
      <ProductForm />
    </div>
  );
}
