import { getAuthUser } from "@/lib/auth";
import { buildCsv, csvResponse } from "@/lib/csv";
import { getMyStore, getStoreProducts } from "@/lib/data";

export const dynamic = "force-dynamic";

const HEADERS = [
  "id",
  "store_id",
  "title_en",
  "title_bn",
  "description_en",
  "description_bn",
  "price",
  "category",
  "tags",
  "images",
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

  const products = await getStoreProducts(store.id);
  const rows = products.map((product) => [
    product.id,
    product.store_id,
    product.title_en,
    product.title_bn,
    product.description_en,
    product.description_bn,
    product.price,
    product.category,
    product.tags.join("; "),
    product.images.join(" | "),
    product.status,
    product.created_at,
  ]);

  const csv = buildCsv(HEADERS, rows);
  const date = new Date().toISOString().slice(0, 10);
  return csvResponse(csv, `dokanai-products-${store.slug}-${date}.csv`);
}
