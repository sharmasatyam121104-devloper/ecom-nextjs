import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import ProductModel from "@/models/product.model";
import { generateText, isAiConfigured } from "@/lib/gemini";
import getPrice from "@/lib/priceCalculate";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import serverCatchError from "@/lib/server-catch-error";

const SYSTEM_PROMPT = `You convert shopping search queries into JSON filters for an online store catalog. Prices are in Indian Rupees (INR) and apply to the discounted selling price.
Respond ONLY with JSON in this exact shape:
{"keywords": string[], "minPrice": number|null, "maxPrice": number|null, "sort": "relevance"|"price_asc"|"price_desc"|"newest"}
Rules:
- keywords: 1-3 short lowercase words likely to appear in a product title or description (e.g. "headphones", "watch"). Use [] when the query mentions no product type.
- minPrice / maxPrice: numbers in rupees, or null when not mentioned.
- sort: "price_asc" for cheapest / lowest / budget, "price_desc" for most expensive / premium, "newest" for latest / new, otherwise "relevance".`;

type SortOption = "relevance" | "price_asc" | "price_desc" | "newest";

interface AiFilters {
  keywords: string[];
  minPrice: number | null;
  maxPrice: number | null;
  sort: SortOption;
}

interface ProductDoc {
  title: string;
  description?: string;
  price: number;
  discount?: number;
  [key: string]: unknown;
}

const SORT_OPTIONS: SortOption[] = [
  "relevance",
  "price_asc",
  "price_desc",
  "newest",
];

function normalizeFilters(raw: unknown): AiFilters {
  const obj =
    raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};

  const keywords = Array.isArray(obj.keywords)
    ? obj.keywords
        .map((word) => String(word).toLowerCase().trim())
        .filter((word) => word.length >= 2)
        .slice(0, 4)
    : [];

  const toPrice = (value: unknown): number | null => {
    const num = Number(value);
    return Number.isFinite(num) && num >= 0 ? num : null;
  };

  let minPrice = toPrice(obj.minPrice);
  let maxPrice = toPrice(obj.maxPrice);
  if (minPrice !== null && maxPrice !== null && minPrice > maxPrice) {
    [minPrice, maxPrice] = [maxPrice, minPrice];
  }

  const sort = SORT_OPTIONS.includes(obj.sort as SortOption)
    ? (obj.sort as SortOption)
    : "relevance";

  return { keywords, minPrice, maxPrice, sort };
}

function buildSummary(filters: AiFilters): string {
  const parts: string[] = [];
  if (filters.keywords.length) parts.push(`Keywords: ${filters.keywords.join(", ")}`);
  if (filters.minPrice !== null && filters.maxPrice !== null) {
    parts.push(
      `₹${filters.minPrice.toLocaleString("en-IN")}–₹${filters.maxPrice.toLocaleString("en-IN")}`
    );
  } else if (filters.maxPrice !== null) {
    parts.push(`under ₹${filters.maxPrice.toLocaleString("en-IN")}`);
  } else if (filters.minPrice !== null) {
    parts.push(`over ₹${filters.minPrice.toLocaleString("en-IN")}`);
  }
  if (filters.sort === "price_asc") parts.push("cheapest first");
  if (filters.sort === "price_desc") parts.push("priciest first");
  if (!parts.length) parts.push("no specific filters");
  return parts.join(" · ");
}

// Natural-language product search: the model only turns the query into
// filters; matching always runs against the live catalog in MongoDB.
export async function POST(req: NextRequest) {
  try {
    if (!isAiConfigured()) {
      return NextResponse.json(
        { message: "AI search is not configured. Add GEMINI_API_KEY to .env.local." },
        { status: 503 }
      );
    }

    const limiter = rateLimit(`ai-search:${clientIp(req)}`, 20, 60 * 1000);
    if (!limiter.ok) {
      return NextResponse.json(
        { message: `Too many AI searches. Try again in ${limiter.retryAfter}s.` },
        { status: 429 }
      );
    }

    const body = await req.json().catch(() => ({}));
    const query = String(body?.query ?? "").trim();
    if (query.length < 2 || query.length > 200) {
      return NextResponse.json(
        { message: "Type a search query (2-200 characters)." },
        { status: 400 }
      );
    }

    let rawText: string;
    try {
      rawText = await generateText({
        system: SYSTEM_PROMPT,
        prompt: `Query: ${query}`,
        json: true,
        temperature: 0.1,
        maxOutputTokens: 200,
      });
    } catch (error) {
      console.error("[api] ai search failed:", error);
      return NextResponse.json(
        { message: "AI search is unavailable right now. Try the normal search." },
        { status: 502 }
      );
    }

    let filters: AiFilters;
    try {
      const cleaned = rawText.replace(/^```(?:json)?\s*|\s*```$/g, "");
      filters = normalizeFilters(JSON.parse(cleaned));
    } catch {
      return NextResponse.json(
        { message: "AI search could not understand that query. Try rephrasing it." },
        { status: 422 }
      );
    }

    await connectDB();
    const docs = await ProductModel.find()
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();
    const products = JSON.parse(JSON.stringify(docs)) as ProductDoc[];

    const priceOf = (product: ProductDoc) =>
      getPrice(product.price, product.discount || 0);

    const matched = products.filter((product) => {
      const finalPrice = priceOf(product);
      if (filters.minPrice !== null && finalPrice < filters.minPrice) return false;
      if (filters.maxPrice !== null && finalPrice > filters.maxPrice) return false;
      if (!filters.keywords.length) return true;
      const haystack = `${product.title} ${product.description ?? ""}`.toLowerCase();
      return filters.keywords.some((keyword) => haystack.includes(keyword));
    });

    if (filters.sort === "price_asc") {
      matched.sort((a, b) => priceOf(a) - priceOf(b));
    } else if (filters.sort === "price_desc") {
      matched.sort((a, b) => priceOf(b) - priceOf(a));
    }

    return NextResponse.json({
      products: matched.slice(0, 24),
      totalNoProduct: matched.length,
      interpretation: { ...filters, summary: buildSummary(filters) },
    });
  } catch (error) {
    return serverCatchError(error);
  }
}