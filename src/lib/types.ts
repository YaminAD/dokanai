export type ProductStatus = "active" | "draft";
export type OrderStatus = "new" | "confirmed" | "delivered";

export interface Store {
  id: string;
  owner_id: string;
  name: string;
  slug: string;
  whatsapp_number: string;
  logo_url: string | null;
  ai_generation_limit: number;
  ai_generations_used_this_month: number;
  ai_usage_reset_at: string | null;
  created_at: string;
}

export interface AiUsage {
  limit: number;
  used: number;
  remaining: number;
  resetAt: string | null;
}

export interface Product {
  id: string;
  store_id: string;
  title_en: string;
  title_bn: string;
  description_en: string;
  description_bn: string;
  price: number;
  category: string;
  tags: string[];
  images: string[];
  status: ProductStatus;
  created_at: string;
}

export interface Order {
  id: string;
  store_id: string;
  product_id: string | null;
  customer_name: string;
  customer_phone: string;
  quantity: number;
  address: string;
  notes: string | null;
  status: OrderStatus;
  created_at: string;
}

export type OrderProductSummary = Pick<Product, "id" | "title_en" | "title_bn" | "images" | "price">;

export interface OrderWithProduct extends Order {
  product: OrderProductSummary | null;
}

export interface DailyOrderCount {
  key: string;
  count: number;
  isToday: boolean;
}

export interface DashboardStats {
  totalProducts: number;
  activeProducts: number;
  newOrders: number;
  confirmedOrders: number;
  deliveredOrders: number;
  todayOrders: number;
  daily: DailyOrderCount[];
}

export interface ActionFailure {
  ok: false;
  error: string;
  message?: string;
  fieldErrors?: Record<string, string[] | undefined>;
}

export type ActionResult<T extends Record<string, unknown> = Record<never, never>> =
  | ({ ok: true } & T)
  | ActionFailure;

export type OrderActionState =
  | { status: "idle" }
  | { status: "success"; orderId: string; whatsappUrl: string }
  | { status: "error"; error: string; fieldErrors?: Record<string, string[] | undefined> };

export type AuthClaimsUser = {
  id: string;
  email: string | null;
  fullName: string | null;
  avatarUrl: string | null;
};
