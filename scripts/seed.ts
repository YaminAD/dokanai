/**
 * DokanAI demo seed
 * ---------------------------------------------------------------------------
 * Creates (or refreshes) one demo seller, store, four products and three orders.
 * Requires NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY, and the SQL
 * from supabase/schema.sql must already be applied to the project.
 *
 * Run with: npm run seed
 */

import { config } from "dotenv";
import { createClient } from "@supabase/supabase-js";

config({ path: ".env.local", quiet: true });
config({ path: ".env", quiet: true });

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

if (!SUPABASE_URL || !SERVICE_ROLE_KEY) {
  console.error(
    [
      "Missing Supabase credentials.",
      "Add NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY to .env.local, then run `npm run seed` again.",
    ].join("\n"),
  );
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const DEMO_EMAIL = process.env.SEED_DEMO_EMAIL?.trim() || "demo@dokanai.app";
const DEMO_PASSWORD = process.env.SEED_DEMO_PASSWORD?.trim() || "demo12345";
const DEMO_STORE_NAME = "Ronger Haat";
const DEMO_SLUG = "ronger-haat";
const DEMO_WHATSAPP = "+8801712345678";

const STORE_ID = "11111111-1111-4111-8111-111111111111";
const PRODUCT_IDS = {
  tote: "22222222-2222-4222-8222-222222222201",
  panjabi: "22222222-2222-4222-8222-222222222202",
  teaSet: "22222222-2222-4222-8222-222222222203",
  cushion: "22222222-2222-4222-8222-222222222204",
};
const ORDER_IDS = {
  newOrder: "33333333-3333-4333-8333-333333333301",
  confirmedOrder: "33333333-3333-4333-8333-333333333302",
  deliveredOrder: "33333333-3333-4333-8333-333333333303",
};

const NOW = Date.now();
const minutesAgo = (minutes: number) => new Date(NOW - minutes * 60 * 1000).toISOString();
const hoursAgo = (hours: number) => new Date(NOW - hours * 60 * 60 * 1000).toISOString();

type DemoProduct = {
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
  status: "active";
  created_at: string;
};

type DemoOrder = {
  id: string;
  store_id: string;
  product_id: string;
  customer_name: string;
  customer_phone: string;
  quantity: number;
  address: string;
  notes: string | null;
  status: "new" | "confirmed" | "delivered";
  created_at: string;
};

const products: DemoProduct[] = [
  {
    id: PRODUCT_IDS.tote,
    store_id: STORE_ID,
    title_en: "Handwoven Jute Tote Bag with Soft Handles",
    title_bn: "নরম হাতলের হাতে বোনা পাটের টোট ব্যাগ",
    description_en:
      "A roomy everyday tote, handwoven from natural jute by local artisans. It is light on the shoulder and has enough space for a notebook, water bottle and daily essentials.\n\nEach bag is made by hand, so the weave and shade can vary slightly from one piece to another. Wipe it clean with a dry cloth and keep it away from heavy rain.",
    description_bn:
      "স্থানীয় কারিগরের হাতে বোনা প্রাকৃতিক পাটের তৈরি প্রশস্ত টোট ব্যাগ। কাঁধে হালকা লাগে এবং খাতা, পানির বোতল ও প্রতিদিনের প্রয়োজনীয় জিনিস সহজেই ধরে।\n\nপ্রতিটি ব্যাগ হাতে তৈরি, তাই বুনন ও রঙে সামান্য পার্থক্য থাকতে পারে। শুকনো কাপড়ে মুছে পরিষ্কার করুন এবং ভারী বৃষ্টি থেকে দূরে রাখুন।",
    price: 850,
    category: "handicraft",
    tags: ["jute bag", "tote bag", "handmade bag", "eco friendly", "পাটের ব্যাগ", "শপিং ব্যাগ"],
    images: ["/demo/jute-tote.svg"],
    status: "active",
    created_at: hoursAgo(28),
  },
  {
    id: PRODUCT_IDS.panjabi,
    store_id: STORE_ID,
    title_en: "Soft Cotton Panjabi with Subtle Neck Embroidery",
    title_bn: "হালকা গলার এমব্রয়ডারিসহ নরম সুতির পাঞ্জাবি",
    description_en:
      "A comfortable cotton panjabi for Eid, family gatherings and everyday wear. The soft fabric keeps you cool in warm weather, and the subtle embroidery on the placket adds a neat finishing touch.\n\nWash it gently by hand or in a machine on a delicate cycle. Dry it in the shade to keep the colour rich for longer.",
    description_bn:
      "ঈদ, পারিবারিক আয়োজন আর প্রতিদিনের ব্যবহারের জন্য আরামদায়ক সুতির পাঞ্জাবি। নরম কাপড় গরম আবহাওয়াতেও আরাম দেয়, আর গলার সূক্ষ্ম এমব্রয়ডারি চেহারায় এনে দেয় পরিপাটি ছোঁয়া।\n\nহাতে বা মেশিনের ডেলিকেট সাইকেলে হালকা করে ধুয়ে নিন। রঙ বেশি দিন ধরে রাখতে ছায়ায় শুকান।",
    price: 1450,
    category: "fashion",
    tags: ["cotton panjabi", "panjabi", "eid outfit", "men fashion", "সুতির পাঞ্জাবি", "পাঞ্জাবি"],
    images: ["/demo/cotton-panjabi.svg"],
    status: "active",
    created_at: hoursAgo(52),
  },
  {
    id: PRODUCT_IDS.teaSet,
    store_id: STORE_ID,
    title_en: "Handmade Ceramic Tea Cup Set (6 Cups)",
    title_bn: "হাতে তৈরি সিরামিক টি কাপ সেট (৬টি কাপ)",
    description_en:
      "A set of six glazed ceramic tea cups made for everyday adda and evening tea. The matte finish feels pleasant in the hand, and the neutral glaze suits both modern and traditional tables.\n\nHand wash with a soft sponge to protect the glaze. Small differences in shape and tone are a natural part of handmade pottery.",
    description_bn:
      "প্রতিদিনের আড্ডা আর বিকেলের চায়ের জন্য ছয়টি গ্লেজড সিরামিক কাপের সেট। ম্যাট ফিনিশ হাতে ধরতে আরাম লাগে, আর নিউট্রাল রঙ আধুনিক ও ঐতিহ্যবাহী—দুই ধরনের টেবিলেই মানায়।\n\nগ্লেজ রক্ষা করতে নরম স্পঞ্জ দিয়ে হাতে ধুয়ে নিন। আকার ও রঙে সামান্য পার্থক্য হাতে তৈরি মাটির পাত্রের স্বাভাবিক বৈশিষ্ট্য।",
    price: 1200,
    category: "home-living",
    tags: ["tea cup set", "ceramic cups", "handmade pottery", "kitchenware", "চায়ের কাপ", "সিরামিক কাপ"],
    images: ["/demo/ceramic-tea-set.svg"],
    status: "active",
    created_at: hoursAgo(76),
  },
  {
    id: PRODUCT_IDS.cushion,
    store_id: STORE_ID,
    title_en: "Nakshi Kantha Cushion Cover (16 × 16 inch)",
    title_bn: "নকশি কাঁথা কুশন কভার (১৬ × ১৬ ইঞ্চি)",
    description_en:
      "A hand-stitched cushion cover in warm mustard, brick red and cream. The running-stitch Nakshi Kantha motif adds a touch of Bangladeshi craft to a sofa, bed or reading corner.\n\nThe cover has a hidden zip and fits a standard 16 × 16 inch cushion insert. Cushion insert is not included. Gentle hand wash separately in cold water and dry in the shade.",
    description_bn:
      "উষ্ণ সরিষা হলুদ, ইটের মতো লাল আর ক্রিম রঙের হাতে সেলাই করা কুশন কভার। রানিং স্টিচের নকশি কাঁথা নকশা সোফা, বিছানা বা পড়ার কোণে যোগ করে বাংলাদেশি হস্তশিল্পের ছোঁয়া।\n\nকভারে লুকানো জিপ আছে এবং এটি ১৬ × ১৬ ইঞ্চির সাধারণ কুশন ইনসার্টে ফিট করে। কুশন ইনসার্ট অন্তর্ভুক্ত নয়। ঠান্ডা পানিতে আলাদা করে হালকা হাতে ধুয়ে ছায়ায় শুকান।",
    price: 650,
    category: "home-living",
    tags: ["nakshi kantha", "cushion cover", "handmade decor", "throw pillow", "নকশি কাঁথা", "কুশন কভার"],
    images: ["/demo/nakshi-kantha.svg"],
    status: "active",
    created_at: hoursAgo(100),
  },
];

const orders: DemoOrder[] = [
  {
    id: ORDER_IDS.newOrder,
    store_id: STORE_ID,
    product_id: PRODUCT_IDS.tote,
    customer_name: "Nusrat Jahan",
    customer_phone: "+8801812345678",
    quantity: 1,
    address: "House 12, Road 4, Dhanmondi, Dhaka 1209",
    notes: "Please call before delivery.",
    status: "new",
    created_at: minutesAgo(8),
  },
  {
    id: ORDER_IDS.confirmedOrder,
    store_id: STORE_ID,
    product_id: PRODUCT_IDS.panjabi,
    customer_name: "Tanvir Ahmed",
    customer_phone: "+8801912345678",
    quantity: 1,
    address: "Flat 3B, Green Villa, Sector 7, Uttara, Dhaka 1230",
    notes: "Eid gift — please pack it nicely.",
    status: "confirmed",
    created_at: hoursAgo(26),
  },
  {
    id: ORDER_IDS.deliveredOrder,
    store_id: STORE_ID,
    product_id: PRODUCT_IDS.teaSet,
    customer_name: "Farzana Akter",
    customer_phone: "+8801612345678",
    quantity: 2,
    address: "House 27, Lane 2, Khulshi, Chattogram 4225",
    notes: null,
    status: "delivered",
    created_at: hoursAgo(50),
  },
];

async function ensureDemoUser(): Promise<string> {
  const { data: created, error: createError } = await supabase.auth.admin.createUser({
    email: DEMO_EMAIL,
    password: DEMO_PASSWORD,
    email_confirm: true,
    user_metadata: { full_name: DEMO_STORE_NAME },
  });

  if (!createError && created.user) {
    return created.user.id;
  }

  // The account may already exist. Find it and make sure the documented
  // password and profile still work on repeated seed runs.
  const { data: listed, error: listError } = await supabase.auth.admin.listUsers({
    page: 1,
    perPage: 1000,
  });
  if (listError) {
    throw new Error(`Could not look up the demo user: ${listError.message}`);
  }

  const existing = listed.users.find(
    (user) => user.email?.toLowerCase() === DEMO_EMAIL.toLowerCase(),
  );
  if (!existing) {
    throw new Error(`Could not create the demo user: ${createError?.message ?? "unknown error"}`);
  }

  const { error: updateError } = await supabase.auth.admin.updateUserById(existing.id, {
    password: DEMO_PASSWORD,
    email_confirm: true,
    user_metadata: { ...(existing.user_metadata ?? {}), full_name: DEMO_STORE_NAME },
  });
  if (updateError) {
    console.warn(`Warning: could not refresh the demo password: ${updateError.message}`);
  }
  return existing.id;
}

async function main() {
  const ownerId = await ensureDemoUser();
  console.log(`Demo seller is ready: ${DEMO_EMAIL}`);

  const { error: storeError } = await supabase.from("stores").upsert(
    {
      id: STORE_ID,
      owner_id: ownerId,
      name: DEMO_STORE_NAME,
      slug: DEMO_SLUG,
      whatsapp_number: DEMO_WHATSAPP,
      logo_url: "/demo/ronger-haat-logo.svg",
    },
    { onConflict: "id" },
  );
  if (storeError) {
    throw new Error(
      `Could not save the demo store: ${storeError.message}. Did you run supabase/schema.sql first?`,
    );
  }

  const { error: productsError } = await supabase
    .from("products")
    .upsert(products, { onConflict: "id" });
  if (productsError) throw new Error(`Could not save demo products: ${productsError.message}`);

  const { error: ordersError } = await supabase.from("orders").upsert(orders, { onConflict: "id" });
  if (ordersError) throw new Error(`Could not save demo orders: ${ordersError.message}`);

  const baseUrl = (process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000").replace(/\/+$/, "");

  console.log("");
  console.log("DokanAI demo seed complete");
  console.log("--------------------------");
  console.log(`Store     : ${DEMO_STORE_NAME} (${products.length} products)`);
  console.log(`Catalog   : ${baseUrl}/s/${DEMO_SLUG}`);
  console.log(`Orders    : ${orders.length} (1 new, 1 confirmed, 1 delivered)`);
  console.log(`Login     : ${baseUrl}/login`);
  console.log(`Email     : ${DEMO_EMAIL}`);
  console.log(`Password  : ${DEMO_PASSWORD}`);
  console.log("");
  console.log("Note: running the seed again resets the demo store's products and orders to these values.");
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`Seed failed: ${message}`);
  process.exit(1);
});
