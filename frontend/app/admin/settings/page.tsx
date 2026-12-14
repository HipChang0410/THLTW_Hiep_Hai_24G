import { settings, SiteSettings } from "@/data/mock";
import PageHeader from "@/components/admin/PageHeader";
import DemoForm from "@/components/ui/DemoForm";
import Field from "@/components/ui/Field";

export const metadata = { title: "Cấu hình website" };

const FIELDS: {
  key: keyof SiteSettings;
  label: string;
  type?: string;
}[] = [
  { key: "site_name", label: "Tên website" },
  { key: "hotline", label: "Hotline" },
  { key: "email", label: "Email liên hệ" },
  { key: "address", label: "Địa chỉ" },
  { key: "facebook", label: "Facebook" },
  { key: "shipping_fee", label: "Phí vận chuyển (đ)", type: "number" },
  {
    key: "free_shipping_from",
    label: "Miễn phí vận chuyển từ (đ)",
    type: "number",
  },
];

export default function AdminSettingsPage() {
  return (
    <div>
      <PageHeader
        title="Cấu hình website"
        subtitle="Thiết lập thông tin cửa hàng, hotline, địa chỉ và chính sách phí vận chuyển"
      />
      <DemoForm
        className="max-w-2xl space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
        message="Đã lưu cấu hình website thành công."
      >
        <div className="grid gap-4 sm:grid-cols-2">
          {FIELDS.map((f) => (
            <Field key={f.key} label={f.label}>
              <input
                type={f.type ?? "text"}
                name={`settings[${f.key}]`}
                defaultValue={String(settings[f.key])}
                className="input"
              />
            </Field>
          ))}
        </div>
        <Field label="Logo cửa hàng">
          <input type="file" name="logo" accept="image/*" className="input" />
        </Field>
        <button type="submit" className="btn px-6 py-2.5">
          Lưu cấu hình
        </button>
      </DemoForm>
    </div>
  );
}
