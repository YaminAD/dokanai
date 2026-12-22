import "server-only";
import { CATEGORY_META, CONDITION_PROMPT, CATEGORY_VALUES } from "../catalog";
import { toAbsoluteUrl } from "../utils";
import {
  generateListingInputSchema,
  type GenerateListingInput,
} from "../validation";
import { buildMockGeneration } from "./mock";
import {
  AI_LIMIT_REACHED_ERROR,
  getAiUsage,
  incrementAiGeneration,
} from "./usage";
import {
  generationResultSchema,
  listingOutputSchema,
  type GenerationResult,
  type ProductListing,
} from "./schema";

/**
 * The single server-side entry point for AI listing generation.
 *
 * Input  : GenerateListingInput (1-3 public image URLs, condition, optional hints)
 * Output : GenerationResult ({ listing: ProductListing, meta: { source, provider, model, notice? } })
 *
 * If AI_PROVIDER=mock, or no API key is configured, or the provider fails,
 * an editable hardcoded sample draft is returned instead of throwing.
 * The UI can read meta.source / meta.notice to explain what happened.
 */

type ProviderName = "openai" | "openrouter" | "groq" | "gemini";

type ProviderConfig = {
  defaultModel: string;
  keyEnvNames: string[];
};

const PROVIDERS: Record<ProviderName, ProviderConfig> = {
  openai: {
    defaultModel: "gpt-4o-mini",
    keyEnvNames: ["AI_API_KEY", "OPENAI_API_KEY"],
  },
  openrouter: {
    defaultModel: "openai/gpt-4o-mini",
    keyEnvNames: ["AI_API_KEY", "OPENROUTER_API_KEY"],
  },
  groq: {
    defaultModel: "llama-3.1-8b-instant",
    keyEnvNames: ["AI_API_KEY", "GROQ_API_KEY"],
  },
  gemini: {
    defaultModel: "gemini-2.0-flash",
    keyEnvNames: ["AI_API_KEY", "GEMINI_API_KEY"],
  },
};

const SYSTEM_PROMPT = `You are DokanAI, a careful product-listing assistant for small e-commerce sellers in Bangladesh.
You receive 1-3 product photos and a few details. Write a complete, honest listing that the seller can edit and publish.

Return ONLY one valid JSON object. No markdown, no code fences, no extra text.
The JSON object must have exactly these keys:
{
  "title_en": "clear English product title, 3-100 characters, no ALL CAPS",
  "title_bn": "natural Bangla product title, 3-100 characters",
  "description_en": "2 short paragraphs in simple English, 40-140 words total, use \\n\\n between paragraphs",
  "description_bn": "2 short paragraphs in natural Bangla, 40-120 words total, use \\n\\n between paragraphs",
  "category": "one of: ${CATEGORY_VALUES.join(", ")}",
  "tags": ["5 to 8 unique lowercase search tags, no # symbol; include 2-3 Bangla tags and 3-5 English tags"],
  "price_min": 0,
  "price_max": 0
}

Rules:
- Describe only what is visible or given. Do not invent brand names, certifications, warranties, organic status or medical benefits.
- Mention material, colour, size or quantity only when you can reasonably see it or the seller told you. Keep descriptions useful but modest.
- Prices are integers in Bangladeshi Taka (BDT) for the local market. Give a realistic range for the stated condition and category. price_max must be greater than or equal to price_min.
- category must be exactly one of the allowed category keys.
- Bangla must be natural and easy to read, not a word-for-word translation.
- Tags should be phrases buyers would search for. Use lowercase.`;

function providerKey(config: ProviderConfig): string | null {
  for (const envName of config.keyEnvNames) {
    const value = process.env[envName]?.trim();
    if (value) return value;
  }
  return null;
}

function stripCodeFence(value: string): string {
  return value
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
}

function buildUserPrompt(input: GenerateListingInput): string {
  const categoryHint = input.categoryHint
    ? `${input.categoryHint} (${CATEGORY_META[input.categoryHint].en})`
    : "Not sure — choose the best fit from the photos and details.";
  const details = input.extraDetails?.trim() || "No extra details were given.";
  return [
    "Create a product listing from the attached photo(s).",
    `Condition: ${CONDITION_PROMPT[input.condition]}.`,
    `Category hint: ${categoryHint}.`,
    `Seller's extra details: ${details}`,
    "Remember: return only the JSON object described in the system instruction.",
  ].join("\n");
}

function mimeTypeForUrl(url: string): string {
  const lower = url.split("?")[0].toLowerCase();
  if (lower.endsWith(".png")) return "image/png";
  if (lower.endsWith(".webp")) return "image/webp";
  if (lower.endsWith(".svg")) return "image/svg+xml";
  return "image/jpeg";
}

type OpenAiResponse = {
  choices?: Array<{ message?: { content?: string | Array<{ type?: string; text?: string }> } }>;
  error?: { message?: string };
};

type GeminiResponse = {
  candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  error?: { message?: string };
};

async function callOpenAiCompatible(
  provider: "openai" | "openrouter" | "groq",
  apiKey: string,
  model: string,
  input: GenerateListingInput,
): Promise<string> {
  const endpoints: Record<"openai" | "openrouter" | "groq", string> = {
    openai: "https://api.openai.com/v1/chat/completions",
    openrouter: "https://openrouter.ai/api/v1/chat/completions",
    groq: "https://api.groq.com/openai/v1/chat/completions",
  };
  const imageUrls = input.images.map(toAbsoluteUrl);

  const response = await fetch(endpoints[provider], {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      temperature: 0.4,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        {
          role: "user",
          content: [
            { type: "text", text: buildUserPrompt(input) },
            ...imageUrls.map((url) => ({ type: "image_url", image_url: { url } })),
          ],
        },
      ],
    }),
    signal: AbortSignal.timeout(25_000),
    cache: "no-store",
  });

  const payload = (await response.json().catch(() => null)) as OpenAiResponse | null;
  if (!response.ok) {
    throw new Error(`${provider} returned HTTP ${response.status}: ${payload?.error?.message ?? "unknown error"}`);
  }
  const content = payload?.choices?.[0]?.message?.content;
  if (typeof content === "string") return content;
  if (Array.isArray(content)) {
    return content.map((part) => part.text ?? "").join("");
  }
  throw new Error(`${provider} returned an empty response`);
}

async function fetchInlineImage(url: string): Promise<{ mimeType: string; data: string }> {
  const absolute = toAbsoluteUrl(url);
  const response = await fetch(absolute, { signal: AbortSignal.timeout(10_000), cache: "no-store" });
  if (!response.ok) throw new Error(`Could not load product image (HTTP ${response.status})`);
  const headerType = response.headers.get("content-type")?.split(";")[0]?.trim();
  const mimeType = headerType?.startsWith("image/") ? headerType : mimeTypeForUrl(absolute);
  const buffer = await response.arrayBuffer();
  if (buffer.byteLength > 8 * 1024 * 1024) throw new Error("Product image is too large for Gemini inline input");
  return { mimeType, data: Buffer.from(buffer).toString("base64") };
}

async function callGemini(
  apiKey: string,
  model: string,
  input: GenerateListingInput,
): Promise<string> {
  const inlineImages = await Promise.all(input.images.map(fetchInlineImage));
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;

  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": apiKey,
    },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
      contents: [
        {
          role: "user",
          parts: [
            { text: buildUserPrompt(input) },
            ...inlineImages.map((image) => ({
              inlineData: { mimeType: image.mimeType, data: image.data },
            })),
          ],
        },
      ],
      generationConfig: {
        temperature: 0.4,
        responseMimeType: "application/json",
      },
    }),
    signal: AbortSignal.timeout(25_000),
    cache: "no-store",
  });

  const payload = (await response.json().catch(() => null)) as GeminiResponse | null;
  if (!response.ok) {
    throw new Error(`gemini returned HTTP ${response.status}: ${payload?.error?.message ?? "unknown error"}`);
  }
  const content = payload?.candidates?.[0]?.content?.parts?.map((part) => part.text ?? "").join("") ?? "";
  if (!content.trim()) throw new Error("gemini returned an empty response");
  return content;
}

function normalizeListing(raw: unknown): ProductListing {
  return listingOutputSchema.parse(raw);
}

async function buildListing(parsedInput: GenerateListingInput): Promise<GenerationResult> {
  const requestedProvider = (process.env.AI_PROVIDER ?? "openai").trim().toLowerCase();

  if (requestedProvider === "mock") {
    return buildMockGeneration(parsedInput, "mock_mode");
  }

  if (!(requestedProvider in PROVIDERS)) {
    console.warn(`[DokanAI][ai] Unknown AI_PROVIDER "${requestedProvider}". Using the sample draft.`);
    return buildMockGeneration(parsedInput, "provider_error");
  }

  const provider = requestedProvider as ProviderName;
  const config = PROVIDERS[provider];
  const apiKey = providerKey(config);
  if (!apiKey) {
    return buildMockGeneration(parsedInput, "missing_api_key");
  }

  const model = process.env.AI_MODEL?.trim() || config.defaultModel;

  try {
    const rawText =
      provider === "gemini"
        ? await callGemini(apiKey, model, parsedInput)
        : await callOpenAiCompatible(provider, apiKey, model, parsedInput);
    const rawJson: unknown = JSON.parse(stripCodeFence(rawText));
    const listing = normalizeListing(rawJson);
    return generationResultSchema.parse({
      listing,
      meta: { source: "ai", provider, model },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown AI provider error";
    console.warn(`[DokanAI][ai] Provider "${provider}" failed, using the sample draft instead: ${message}`);
    return buildMockGeneration(parsedInput, "provider_error");
  }
}

export async function generateProductListing(input: GenerateListingInput): Promise<GenerationResult> {
  const parsedInput = generateListingInputSchema.parse(input);

  // Per-store monthly cap. This runs before the provider (and before the mock
  // draft) so a seller over the limit never triggers a provider call.
  const usage = await getAiUsage();
  if (usage && usage.used >= usage.limit) {
    throw new Error(AI_LIMIT_REACHED_ERROR);
  }

  const result = await buildListing(parsedInput);

  // Count only successful generations, including mock drafts and fallbacks.
  await incrementAiGeneration();
  return result;
}
