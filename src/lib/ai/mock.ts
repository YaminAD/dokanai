import "server-only";
import {
  CATEGORY_META,
  CONDITION_MULTIPLIER,
  type Category,
  type Condition,
} from "../catalog";
import type { GenerationResult } from "./schema";
import type { GenerateListingInput } from "../validation";

type MockSample = {
  title_en: string;
  title_bn: string;
  description_en: string;
  description_bn: string;
  tags: string[];
  price_min: number;
  price_max: number;
};

/**
 * Hardcoded, editable sample drafts. They are used when no AI key is configured
 * or when the provider fails, so the whole listing flow still works.
 */
const MOCK_SAMPLES: Record<Category, MockSample> = {
  handicraft: {
    title_en: "Handwoven Jute Tote Bag with Soft Handles",
    title_bn: "নরম হাতলের হাতে বোনা পাটের টোট ব্যাগ",
    description_en:
      "A roomy everyday tote, handwoven from natural jute by local artisans. It is light on the shoulder and has enough space for a notebook, water bottle and daily essentials.\n\nEach bag is made by hand, so the weave and shade can vary slightly from one piece to another. Wipe it clean with a dry cloth and keep it away from heavy rain.",
    description_bn:
      "স্থানীয় কারিগরের হাতে বোনা প্রাকৃতিক পাটের তৈরি প্রশস্ত টোট ব্যাগ। কাঁধে হালকা লাগে এবং খাতা, পানির বোতল ও প্রতিদিনের প্রয়োজনীয় জিনিস সহজেই ধরে।\n\nপ্রতিটি ব্যাগ হাতে তৈরি, তাই বুনন ও রঙে সামান্য পার্থক্য থাকতে পারে। শুকনো কাপড়ে মুছে পরিষ্কার করুন এবং ভারী বৃষ্টি থেকে দূরে রাখুন।",
    tags: ["jute bag", "tote bag", "handmade bag", "eco friendly", "পাটের ব্যাগ", "শপিং ব্যাগ"],
    price_min: 700,
    price_max: 950,
  },
  fashion: {
    title_en: "Soft Cotton Panjabi with Subtle Neck Embroidery",
    title_bn: "হালকা গলার এমব্রয়ডারিসহ নরম সুতির পাঞ্জাবি",
    description_en:
      "A comfortable cotton panjabi for Eid, family gatherings and everyday wear. The soft fabric keeps you cool in warm weather, and the subtle embroidery on the placket adds a neat finishing touch.\n\nWash it gently by hand or in a machine on a delicate cycle. Dry it in the shade to keep the colour rich for longer.",
    description_bn:
      "ঈদ, পারিবারিক আয়োজন আর প্রতিদিনের ব্যবহারের জন্য আরামদায়ক সুতির পাঞ্জাবি। নরম কাপড় গরম আবহাওয়াতেও আরাম দেয়, আর গলার সূক্ষ্ম এমব্রয়ডারি চেহারায় এনে দেয় পরিপাটি ছোঁয়া।\n\nহাতে বা মেশিনের ডেলিকেট সাইকেলে হালকা করে ধুয়ে নিন। রঙ বেশি দিন ধরে রাখতে ছায়ায় শুকান।",
    tags: ["cotton panjabi", "panjabi", "eid outfit", "men fashion", "সুতির পাঞ্জাবি", "পাঞ্জাবি"],
    price_min: 1250,
    price_max: 1750,
  },
  "home-living": {
    title_en: "Handmade Ceramic Tea Cup Set (6 Cups)",
    title_bn: "হাতে তৈরি সিরামিক টি কাপ সেট (৬টি কাপ)",
    description_en:
      "A set of six glazed ceramic tea cups made for everyday adda and evening tea. The matte finish feels pleasant in the hand, and the neutral glaze suits both modern and traditional tables.\n\nHand wash with a soft sponge to protect the glaze. Small differences in shape and tone are a natural part of handmade pottery.",
    description_bn:
      "প্রতিদিনের আড্ডা আর বিকেলের চায়ের জন্য ছয়টি গ্লেজড সিরামিক কাপের সেট। ম্যাট ফিনিশ হাতে ধরতে আরাম লাগে, আর নিউট্রাল রঙ আধুনিক ও ঐতিহ্যবাহী—দুই ধরনের টেবিলেই মানায়।\n\nগ্লেজ রক্ষা করতে নরম স্পঞ্জ দিয়ে হাতে ধুয়ে নিন। আকার ও রঙে সামান্য পার্থক্য হাতে তৈরি মাটির পাত্রের স্বাভাবিক বৈশিষ্ট্য।",
    tags: ["tea cup set", "ceramic cups", "handmade pottery", "kitchenware", "চায়ের কাপ", "সিরামিক কাপ"],
    price_min: 1100,
    price_max: 1450,
  },
  "beauty-care": {
    title_en: "Cold-Pressed Coconut Hair Oil (150 ml)",
    title_bn: "কোল্ড-প্রেসড নারিকেল চুলের তেল (১৫০ মিলি)",
    description_en:
      "A simple hair oil made from cold-pressed coconut oil with no added colour or fragrance. A light massage before washing helps tame dryness and leaves hair feeling soft.\n\nStore in a cool, dark place and keep the cap tight. Do a small patch test first if you have sensitive skin.",
    description_bn:
      "কোল্ড-প্রেসড নারিকেল তেল থেকে তৈরি সাধারণ চুলের তেল; কোনো অতিরিক্ত রঙ বা সুগন্ধি মেশানো হয়নি। চুল ধোয়ার আগে হালকা মালিশ শুষ্কতা কমাতে সাহায্য করে এবং চুল নরম রাখে।\n\nঠান্ডা ও অন্ধকার জায়গায় ঢাকনা ভালো করে বন্ধ করে রাখুন। সংবেদনশীল ত্বক হলে আগে অল্প জায়গায় পরীক্ষা করে নিন।",
    tags: ["coconut oil", "hair oil", "cold pressed", "natural care", "নারিকেল তেল", "চুলের তেল"],
    price_min: 320,
    price_max: 420,
  },
  food: {
    title_en: "Homemade Mango Pickle (400 g)",
    title_bn: "ঘরে তৈরি আমের আচার (৪০০ গ্রাম)",
    description_en:
      "A tangy, slightly spicy mango pickle made in small batches with raw mango, mustard oil and everyday spices. It pairs well with dal-bhat, khichuri or paratha.\n\nUse a dry spoon every time and keep the jar closed. No preservatives are added, so enjoy it within a few months of opening.",
    description_bn:
      "কাঁচা আম, সরিষার তেল আর ঘরোয়া মশলা দিয়ে অল্প অল্প করে তৈরি টক-ঝাল আমের আচার। ডাল-ভাত, খিচুড়ি বা পরোটার সঙ্গে দারুণ লাগে।\n\nপ্রতিবার শুকনো চামচ ব্যবহার করুন এবং কৌটা বন্ধ রাখুন। কোনো প্রিজারভেটিভ মেশানো হয়নি, তাই খোলার পর কয়েক মাসের মধ্যে খেয়ে নিন।",
    tags: ["mango pickle", "homemade achar", "deshi food", "pickle", "আমের আচার", "ঘরের আচার"],
    price_min: 260,
    price_max: 340,
  },
  electronics: {
    title_en: "Fast-Charging USB-C Cable (1.5 m, Braided)",
    title_bn: "ফাস্ট-চার্জিং USB-C কেবল (১.৫ মিটার, ব্রেইডেড)",
    description_en:
      "A durable braided USB-C cable for charging phones and small gadgets every day. The 1.5 metre length is handy beside the bed or on a desk, and the reinforced ends are made for daily plugging and unplugging.\n\nWorks with standard USB-C chargers. Check that your phone uses a USB-C port before ordering.",
    description_bn:
      "প্রতিদিন ফোন ও ছোট গ্যাজেট চার্জ করার জন্য টেকসই ব্রেইডেড USB-C কেবল। ১.৫ মিটার লম্বা হওয়ায় বিছানার পাশে বা টেবিলে সুবিধা হয়, আর মজবুত প্রান্তবারবার লাগানো-খোলার উপযোগী।\n\nসাধারণ USB-C চার্জারের সঙ্গে কাজ করে। অর্ডারের আগে দেখে নিন আপনার ফোনে USB-C পোর্ট আছে কি না।",
    tags: ["usb c cable", "fast charging", "phone charger", "braided cable", "টাইপ সি কেবল", "চার্জিং কেবল"],
    price_min: 280,
    price_max: 380,
  },
  "kids-toys": {
    title_en: "Wooden Stacking Block Set for Kids",
    title_bn: "শিশুদের জন্য কাঠের স্ট্যাকিং ব্লক সেট",
    description_en:
      "A colourful set of smooth wooden blocks that invites toddlers to stack, sort and build. It helps little hands practise grip and coordination while they play.\n\nRecommended for children aged three and above. Wipe with a damp cloth. Adult supervision is advised during play.",
    description_bn:
      "রঙিন ও মসৃণ কাঠের ব্লকের সেট, যা শিশুদের সাজানো, সাজিয়ে খেলা ও বানানোর আনন্দ দেয়। খেলার মধ্যেই ছোট হাত ধরার কৌশল ও সমন্বয় অনুশীলন হয়।\n\nতিন বছর ও তার বেশি বয়সী শিশুদের জন্য। ভেজা কাপড়ে মুছে নিন। খেলার সময় বড়দের নজর রাখা ভালো।",
    tags: ["wooden toys", "stacking blocks", "kids gift", "toddler toy", "কাঠের খেলনা", "শিশুদের খেলনা"],
    price_min: 550,
    price_max: 750,
  },
  agriculture: {
    title_en: "Terracotta Flower Pot Set (3 Pots)",
    title_bn: "মাটির ফুলের টব সেট (৩টি টব)",
    description_en:
      "Three breathable terracotta pots for indoor plants, herbs or balcony flowers. The natural clay colour looks lovely on a windowsill, and the drainage hole at the base helps protect roots from excess water.\n\nHandmade pots may have slight marks and shade variations. Saucers are not included.",
    description_bn:
      "ঘরের গাছ, ভেষজ বা বারান্দার ফুলের জন্য বায়ু চলাচলযোগ্য তিনটি মাটির টব। প্রাকৃতিক মাটির রঙ জানালার পাশে দারুণ লাগে, আর নিচের ছিদ্র বাড়তি পানি বের হয়ে শিকড়কে রক্ষা করে।\n\nহাতে তৈরি টবের রঙ ও গড়নে সামান্য পার্থক্য থাকতে পারে। প্লেট অন্তর্ভুক্ত নয়।",
    tags: ["terracotta pot", "flower pot", "plant pot", "balcony garden", "মাটির টব", "ফুলের টব"],
    price_min: 420,
    price_max: 560,
  },
  other: {
    title_en: "Everyday Cotton Shopping Bag with Zip",
    title_bn: "জিপসহ প্রতিদিনের সুতি শপিং ব্যাগ",
    description_en:
      "A soft cotton shopping bag with a zip closure and two sturdy handles. It folds down small enough to keep in a handbag, then opens up for market trips, books or a quick weekend outing.\n\nMachine wash cold with similar colours and line dry in the shade.",
    description_bn:
      "জিপ ও দুটি মজবুত হাতলসহ নরম সুতির শপিং ব্যাগ। ভাঁজ করে হাতের ব্যাগে সহজেই রাখা যায়, আবার বাজার, বই বা সপ্তাহান্তের ছোট ভ্রমণে খুলে ব্যবহার করা যায়।\n\nঠান্ডা পানিতে একই রঙের কাপড়ের সঙ্গে ধুয়ে ছায়ায় শুকান।",
    tags: ["cotton bag", "shopping bag", "zip tote", "everyday bag", "সুতির ব্যাগ", "শপিং ব্যাগ"],
    price_min: 350,
    price_max: 480,
  },
};

const ORDER: Category[] = [
  "handicraft",
  "fashion",
  "home-living",
  "beauty-care",
  "food",
  "electronics",
  "kids-toys",
  "agriculture",
  "other",
];

function pickCategory(input: GenerateListingInput): Category {
  if (input.categoryHint) return input.categoryHint;
  const text = (input.extraDetails ?? "").toLowerCase();
  if (text) {
    for (const category of ORDER) {
      if (CATEGORY_META[category].keywords.some((keyword) => text.includes(keyword.toLowerCase()))) {
        return category;
      }
    }
  }
  return "handicraft";
}

function roundPrice(value: number): number {
  if (value < 100) return Math.max(10, Math.round(value / 5) * 5);
  if (value < 1000) return Math.round(value / 10) * 10;
  return Math.round(value / 50) * 50;
}

export function buildMockGeneration(
  input: GenerateListingInput,
  notice: GenerationResult["meta"]["notice"] = "missing_api_key",
): GenerationResult {
  const category = pickCategory(input);
  const sample = MOCK_SAMPLES[category];
  const condition: Condition = input.condition;
  const multiplier = CONDITION_MULTIPLIER[condition];

  const priceMin = roundPrice(sample.price_min * multiplier);
  const priceMax = Math.max(priceMin + 10, roundPrice(sample.price_max * multiplier));

  return {
    listing: {
      title_en: sample.title_en,
      title_bn: sample.title_bn,
      description_en: sample.description_en,
      description_bn: sample.description_bn,
      category,
      tags: sample.tags.slice(0, 8),
      price_min: priceMin,
      price_max: priceMax,
    },
    meta: {
      source: "mock",
      provider: "mock",
      model: "sample-draft-v1",
      notice,
    },
  };
}

