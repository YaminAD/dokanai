import { getAuthUser } from "@/lib/auth";
import { buildCsv, csvResponse } from "@/lib/csv";
import { getMyStore, getStoreOrders } from "@/lib/data";

export const dynamic = "force-dynamic";

const HEADERS = [
  "order_id",
  "product_title",
  "customer_name",
  "customer_phone",
  "quantity",
  "address",
  "notes",
  "status",
  "created_at",
];

export async function GET() {
  const user = await getAuthUser();
  if (!user) {
    return new Response("Unauthorized", { status: 401 });
  }

  const store = await getMyStore();
  if (!store) {
    return new Response("Store not found", { status: 404 });
  }

  const orders = await getStoreOrders(store.id);
  const rows = orders.map((order) => [
    order.id,
    order.product?.title_en || order.product?.title_bn || "",
    order.customer_name,
    order.customer_phone,
    order.quantity,
    order.address,
    order.notes ?? "",
    order.status,
    order.created_at,
  ]);

  const csv = buildCsv(HEADERS, rows);
  const date = new Date().toISOString().slice(0, 10);
  return csvResponse(csv, `dokanai-orders-${store.slug}-${date}.csv`);
}
