import type { Locale } from "./locale";

export const CATEGORY_VALUES = [
  "fashion",
  "home-living",
  "beauty-care",
  "food",
  "handicraft",
  "electronics",
  "kids-toys",
  "agriculture",
  "other",
] as const;

export type Category = (typeof CATEGORY_VALUES)[number];

export const CONDITION_VALUES = ["new", "like_new", "used", "refurbished"] as const;
export type Condition = (typeof CONDITION_VALUES)[number];

export const CONDITION_MULTIPLIER: Record<Condition, number> = {
  new: 1,
  like_new: 0.8,
  used: 0.55,
  refurbished: 0.7,
};

export const CONDITION_PROMPT: Record<Condition, string> = {
  new: "Brand new, unused",
  like_new: "Like new, used only a few times",
  used: "Previously used, in working condition",
  refurbished: "Repaired or refurbished and working",
};

type CategoryMeta = {
  en: string;
  bn: string;
  baseMin: number;
  baseMax: number;
  keywords: readonly string[];
};

export const CATEGORY_META: Record<Category, CategoryMeta> = {
  fashion: {
    en: "Fashion & Clothing",
    bn: "ফ্যাশন ও পোশাক",
    baseMin: 500,
    baseMax: 2500,
    keywords: ["panjabi", "kurti", "saree", "shirt", "dress", "tote", "bag", "cloth", "পাঞ্জাবি", "শাড়ি", "কুর্তি", "ব্যাগ"],
  },
  "home-living": {
    en: "Home & Living",
    bn: "ঘর ও সংসার",
    baseMin: 400,
    baseMax: 2500,
    keywords: ["cushion", "bedcover", "ceramic", "cup", "tea", "kitchen", "decor", "kantha", "pot", "home", "কুশন", "কাপ", "ঘর"],
  },
  "beauty-care": {
    en: "Beauty & Personal Care",
    bn: "রূপচর্চা ও ব্যক্তিগত যত্ন",
    baseMin: 250,
    baseMax: 1500,
    keywords: ["soap", "cream", "oil", "hair", "skin", "lotion", "perfume", "attar", "cosmetic", "beauty", "তেল", "সাবান", "ক্রিম"],
  },
  food: {
    en: "Food & Homemade",
    bn: "খাবার ও ঘরের তৈরি",
    baseMin: 150,
    baseMax: 1200,
    keywords: ["food", "pickle", "achar", "honey", "mango", "spice", "masala", "sweets", "mishti", "cake", "ghee", "আচার", "মধু", "মিষ্টি", "মশলা"],
  },
  handicraft: {
    en: "Handicrafts & Art",
    bn: "হস্তশিল্প ও শিল্পকর্ম",
    baseMin: 300,
    baseMax: 3000,
    keywords: ["handmade", "handicraft", "jute", "nakshi", "kantha", "clay", "terracotta", "bamboo", "wood", "craft", "painting", "পাট", "হস্তশিল্প", "নকশি"],
  },
  electronics: {
    en: "Electronics & Gadgets",
    bn: "ইলেকট্রনিক্স ও গ্যাজেট",
    baseMin: 500,
    baseMax: 5000,
    keywords: ["charger", "cable", "earbud", "headphone", "speaker", "lamp", "light", "fan", "power bank", "gadget", "চার্জার", "কেবল", "লাইট"],
  },
  "kids-toys": {
    en: "Kids & Toys",
    bn: "শিশু ও খেলনা",
    baseMin: 250,
    baseMax: 2000,
    keywords: ["toy", "kids", "baby", "doll", "puzzle", "game", "children", "book", "খেলনা", "শিশু", "বাচ্চা"],
  },
  agriculture: {
    en: "Plants & Agriculture",
    bn: "গাছপালা ও কৃষি",
    baseMin: 150,
    baseMax: 1500,
    keywords: ["plant", "tree", "seed", "sapling", "fertilizer", "flower", "nursery", "gardening", "গাছ", "চারা", "ফুল", "বীজ"],
  },
  other: {
    en: "Other",
    bn: "অন্যান্য",
    baseMin: 300,
    baseMax: 2000,
    keywords: [],
  },
};

export const CATEGORY_OPTIONS = CATEGORY_VALUES.map((value) => ({
  value,
  en: CATEGORY_META[value].en,
  bn: CATEGORY_META[value].bn,
}));

export function isCategory(value: string): value is Category {
  return (CATEGORY_VALUES as readonly string[]).includes(value);
}

export function getCategoryLabel(value: string, locale: Locale): string {
  if (!isCategory(value)) return value;
  return CATEGORY_META[value][locale];
}
