export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000/api";

export const API_ORIGIN = API_BASE_URL.replace(/\/api\/?$/, "");

export const MEMBER_TOKEN_KEY = "thltw_member_token";
export const ADMIN_TOKEN_KEY = "thltw_admin_token";

export interface Category {
  id: number;
  parent_id: number | null;
  name: string;
  slug: string;
  description: string | null;
  image: string | null;
  sort_order: number;
  status?: number;
  created_at?: string | null;
  updated_at?: string | null;
  deleted_at?: string | null;
  parent?: Category | null;
  children?: Category[];
}

export interface Brand {
  id: number;
  name: string;
  slug: string;
  image: string | null;
  description: string | null;
  sort_order: number;
  status?: number;
  created_at?: string | null;
  updated_at?: string | null;
  deleted_at?: string | null;
}

export interface Product {
  id: number;
  category_id?: number;
  brand_id?: number | null;
  name: string;
  slug: string;
  thumb: string | null;
  price: number;
  sale_price: number | null;
  description: string | null;
  content: string | null;
  qty: number;
  status?: number;
  featured: boolean;
  category?: Category | null;
  brand?: Brand | null;
  created_at?: string | null;
  updated_at?: string | null;
}

export interface Coupon {
  id: number;
  code: string;
  discount_type: "percent" | "fixed";
  discount_value: number | string;
  min_order_amount: number | string;
  usage_limit: number | null;
  used_count: number;
  expires_at: string | null;
  status: number;
  created_at?: string | null;
}

export interface AdminOverview {
  products: {
    total: number;
    active: number;
    hidden: number;
    featured: number;
    low_stock: number;
  };
  categories: { total: number; active: number; trashed?: number };
  brands: { total: number; active: number; trashed?: number };
  coupons: { total: number; active: number };
  orders: {
    total: number;
    pending: number;
    confirmed?: number;
    shipping?: number;
    completed: number;
    cancelled?: number;
    revenue: number;
  };
  members: { total: number; active?: number; locked?: number };
  admins?: { total: number };
  low_stock_products?: Product[];
  recent_orders: Order[];
  synced_at: string;
}

export interface Member {
  id: number;
  full_name: string;
  email: string;
  phone: string | null;
  address: string | null;
  avatar: string | null;
  status: number;
  created_at: string | null;
}

export interface Admin {
  id: number;
  username: string;
  full_name: string;
  email: string | null;
  role: "admin" | "editor" | "sale" | string;
  status: number;
  last_login: string | null;
  created_at: string | null;
}

export interface PaginationMeta {
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
}

export interface CartItem {
  id: number;
  product_id: number;
  product_name: string;
  product_slug?: string;
  thumb: string | null;
  original_price?: number;
  unit_price: number;
  quantity: number;
  stock_available: number;
  line_total: number;
}

export interface CartData {
  cart_id: number;
  items: CartItem[];
  total_items: number;
  subtotal: number;
}

export interface AppliedCouponData {
  coupon_code: string;
  subtotal: number;
  discount_amount: number;
  total_amount: number;
}

export interface OrderItem {
  id: number;
  order_id: number;
  product_id: number;
  product_name: string;
  price: number | string;
  quantity: number;
  total: number | string;
}

export interface Order {
  id: number;
  order_code: string;
  member_id: number;
  coupon_id: number | null;
  subtotal: number | string;
  discount_amount: number | string;
  total_amount: number | string;
  shipping_name: string;
  shipping_phone: string;
  shipping_address: string;
  note: string | null;
  status: string;
  created_at: string | null;
  items?: OrderItem[];
  member?: {
    id: number;
    full_name: string;
    email: string;
    phone: string | null;
  } | null;
  coupon?: {
    id: number;
    code: string;
  } | null;
}

export const ORDER_STATUS_META: Record<
  string,
  { label: string; cls: string; dot: string; step: number }
> = {
  pending: {
    label: "Chờ xác nhận",
    cls: "bg-amber-50 text-amber-800 border-amber-200",
    dot: "bg-amber-500",
    step: 1,
  },
  confirmed: {
    label: "Đã xác nhận",
    cls: "bg-blue-50 text-blue-700 border-blue-200",
    dot: "bg-blue-500",
    step: 2,
  },
  shipping: {
    label: "Đang giao hàng",
    cls: "bg-indigo-50 text-indigo-700 border-indigo-200",
    dot: "bg-indigo-500",
    step: 3,
  },
  completed: {
    label: "Hoàn thành",
    cls: "bg-emerald-50 text-emerald-700 border-emerald-200",
    dot: "bg-emerald-500",
    step: 4,
  },
  cancelled: {
    label: "Đã hủy",
    cls: "bg-rose-50 text-rose-700 border-rose-200",
    dot: "bg-rose-500",
    step: 0,
  },
};

export function notifyCartChanged() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("thltw-cart-changed"));
  }
}

export class ApiError extends Error {
  status: number;
  errors?: Record<string, string[]>;

  constructor(
    message: string,
    status: number,
    errors?: Record<string, string[]>
  ) {
    super(message);
    this.status = status;
    this.errors = errors;
  }
}

export function getStoredToken(type: "member" | "admin"): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(
    type === "member" ? MEMBER_TOKEN_KEY : ADMIN_TOKEN_KEY
  );
}

export function setStoredToken(type: "member" | "admin", token: string | null) {
  if (typeof window === "undefined") return;
  const key = type === "member" ? MEMBER_TOKEN_KEY : ADMIN_TOKEN_KEY;
  if (token) {
    localStorage.setItem(key, token);
  } else {
    localStorage.removeItem(key);
  }
  window.dispatchEvent(new Event("thltw-auth-changed"));
}

export async function apiFetch<T = unknown>(
  path: string,
  options: {
    method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
    body?: Record<string, unknown>;
    auth?: "member" | "admin" | "none";
    token?: string | null;
  } = {}
): Promise<T> {
  const { method = "GET", body, auth = "none", token } = options;

  const headers: Record<string, string> = {
    Accept: "application/json",
  };

  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
  }

  const resolvedToken =
    token !== undefined
      ? token
      : auth !== "none"
      ? getStoredToken(auth)
      : null;

  if (resolvedToken) {
    headers["Authorization"] = `Bearer ${resolvedToken}`;
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
    cache: "no-store",
  });

  let payload: Record<string, unknown> = {};
  try {
    payload = (await response.json()) as Record<string, unknown>;
  } catch {
    payload = {};
  }

  if (!response.ok) {
    const message =
      (typeof payload.message === "string" && payload.message) ||
      `Lỗi máy chủ (HTTP ${response.status})`;
    const errors = payload.errors as Record<string, string[]> | undefined;
    throw new ApiError(message, response.status, errors);
  }

  return payload as T;
}

export async function apiUploadImage(
  file: File
): Promise<{ path: string; url: string }> {
  const token = getStoredToken("admin");
  const formData = new FormData();
  formData.append("image", file);

  const headers: Record<string, string> = {
    Accept: "application/json",
  };
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE_URL}/admin/upload`, {
    method: "POST",
    headers,
    body: formData,
  });

  let payload: Record<string, unknown> = {};
  try {
    payload = (await response.json()) as Record<string, unknown>;
  } catch {
    payload = {};
  }

  if (!response.ok) {
    const message =
      (typeof payload.message === "string" && payload.message) ||
      "Không thể tải ảnh lên.";
    throw new ApiError(
      message,
      response.status,
      payload.errors as Record<string, string[]> | undefined
    );
  }

  return payload.data as { path: string; url: string };
}

export function resolveImageUrl(path: string | null | undefined): string | null {
  if (!path) return null;
  const trimmed = path.trim();
  if (!trimmed) return null;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (trimmed.startsWith("/uploads/") || trimmed.startsWith("uploads/")) {
    return `${API_ORIGIN}/${trimmed.replace(/^\/+/, "")}`;
  }
  if (trimmed.startsWith("/storage/") || trimmed.startsWith("storage/")) {
    return `${API_ORIGIN}/${trimmed.replace(/^\/+/, "")}`;
  }
  return null;
}

export function getEffectivePrice(
  price: number,
  salePrice: number | null | undefined
): number {
  if (salePrice && salePrice > 0 && salePrice < price) {
    return salePrice;
  }
  return price;
}

export function getDiscountPercent(
  price: number,
  salePrice: number | null | undefined
): number {
  if (!salePrice || salePrice <= 0 || salePrice >= price || price <= 0) {
    return 0;
  }
  return Math.round(((price - salePrice) / price) * 100);
}

export function formatVnd(amount: number | string | null | undefined): string {
  if (amount === null || amount === undefined || amount === "") return "Liên hệ";
  const num = Number(amount);
  if (Number.isNaN(num)) return "Liên hệ";
  return new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  }).format(num);
}

export function formatDateTime(value: string | null | undefined): string {
  if (!value) return "—";
  const d = new Date(value.replace(" ", "T"));
  if (Number.isNaN(d.getTime())) return value.slice(0, 19).replace("T", " ");
  return d.toLocaleString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatCountdown(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}
