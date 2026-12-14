export function formatPrice(value: number | string | null | undefined): string {
  if (value === null || value === undefined || value === "") return "Liên hệ";
  const num = Number(value);
  if (Number.isNaN(num)) return "Liên hệ";
  return new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  }).format(num);
}

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso.replace(" ", "T"));
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString("vi-VN", {
    dateStyle: "short",
    timeStyle: "short",
  });
}
