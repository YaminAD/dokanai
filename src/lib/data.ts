import "server-only";
import { getAuthUser } from "./auth";
import { isSupabaseConfigured } from "./supabase/config";
import { createClient } from "./supabase/server";
import type {
  DashboardStats,
  Order,
  OrderStatus,
  OrderWithProduct,
  Product,
  Store,
} from "./types";
import { getDhakaDayKeys, dhakaDayKey } from "./utils";

export async function getMyStore(): Promise<Store | null> {
  const user = await getAuthUser();
  if (!user) return null;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("stores")
    .select("*")
    .eq("owner_id", user.id)
    .maybeSingle();

  if (error) {
    console.error("[DokanAI][data] Could not load the seller's store", error.message);
    return null;
  }
  return (data as Store | null) ?? null;
}

export async function getStoreProducts(storeId: string): Promise<Product[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("products")
    .select("*")
    .eq("store_id", storeId)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("[DokanAI][data] Could not load products", error.message);
    return [];
  }
  return (data ?? []) as Product[];
}

export async function getStoreOrders(storeId: string): Promise<OrderWithProduct[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("orders")
    .select("*, product:products(id, title_en, title_bn, images, price)")
    .eq("store_id", storeId)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("[DokanAI][data] Could not load orders", error.message);
    return [];
  }
  return (data ?? []) as OrderWithProduct[];
}

export async function getProductForEdit(storeId: string, productId: string): Promise<Product | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("products")
    .select("*")
    .eq("id", productId)
    .eq("store_id", storeId)
    .maybeSingle();

  if (error) {
    console.error("[DokanAI][data] Could not load the product", error.message);
    return null;
  }
  return (data as Product | null) ?? null;
}

export function buildDashboardStats(products: Product[], orders: Order[]): DashboardStats {
  const dayKeys = getDhakaDayKeys(7);
  const todayKey = dhakaDayKey(new Date());
  const counts = new Map<string, number>(dayKeys.map((key) => [key, 0]));

  for (const order of orders) {
    const key = dhakaDayKey(new Date(order.created_at));
    if (counts.has(key)) counts.set(key, (counts.get(key) ?? 0) + 1);
  }

  const statusCount = (status: OrderStatus) => orders.filter((order) => order.status === status).length;
  const daily = dayKeys.map((key) => ({ key, count: counts.get(key) ?? 0, isToday: key === todayKey }));

  return {
    totalProducts: products.length,
    activeProducts: products.filter((product) => product.status === "active").length,
    newOrders: statusCount("new"),
    confirmedOrders: statusCount("confirmed"),
    deliveredOrders: statusCount("delivered"),
    todayOrders: daily.find((day) => day.isToday)?.count ?? 0,
    daily,
  };
}

export async function getCatalogBySlug(
  slug: string,
): Promise<{ store: Store; products: Product[] } | null> {
  if (!isSupabaseConfigured()) return null;
  const supabase = await createClient();

  const { data: store, error: storeError } = await supabase
    .from("stores")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();

  if (storeError) {
    console.error("[DokanAI][data] Could not load catalog store", storeError.message);
    return null;
  }
  if (!store) return null;

  const typedStore = store as Store;
  const { data: products, error: productsError } = await supabase
    .from("products")
    .select("*")
    .eq("store_id", typedStore.id)
    .eq("status", "active")
    .order("created_at", { ascending: false });

  if (productsError) {
    console.error("[DokanAI][data] Could not load catalog products", productsError.message);
    return { store: typedStore, products: [] };
  }

  return { store: typedStore, products: (products ?? []) as Product[] };
}

export async function getPublicProduct(productId: string): Promise<{ product: Product; store: Store } | null> {
  if (!isSupabaseConfigured()) return null;
  const supabase = await createClient();

  const { data: product, error: productError } = await supabase
    .from("products")
    .select("*")
    .eq("id", productId)
    .eq("status", "active")
    .maybeSingle();

  if (productError) {
    console.error("[DokanAI][data] Could not load the public product", productError.message);
    return null;
  }
  if (!product) return null;

  const typedProduct = product as Product;
  const { data: store, error: storeError } = await supabase
    .from("stores")
    .select("*")
    .eq("id", typedProduct.store_id)
    .maybeSingle();

  if (storeError || !store) return null;
  return { product: typedProduct, store: store as Store };
}
