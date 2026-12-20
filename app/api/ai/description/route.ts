import { NextRequest, NextResponse } from "next/server";
import { getAuth } from "@/lib/auth-guard";
import { generateText, isAiConfigured } from "@/lib/gemini";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import serverCatchError from "@/lib/server-catch-error";

const SYSTEM_PROMPT =
  "You write concise, appealing product descriptions for an online store. " +
  "Reply with plain text only: 2-3 sentences, 35-60 words, no markdown, " +
  "no quotes, no emojis, no price mentions.";

// Generate a product description from its title (admin only).
export async function POST(req: NextRequest) {
  try {
    const auth = await getAuth("admin");
    if (auth.error) return auth.error;

    if (!isAiConfigured()) {
      return NextResponse.json(
        { message: "AI is not configured. Add GEMINI_API_KEY to .env.local." },
        { status: 503 }
      );
    }

    const limiter = rateLimit(
      `ai-description:${auth.session.user.id}:${clientIp(req)}`,
      15,
      60 * 1000
    );
    if (!limiter.ok) {
      return NextResponse.json(
        { message: `Too many AI requests. Try again in ${limiter.retryAfter}s.` },
        { status: 429 }
      );
    }

    const body = await req.json().catch(() => ({}));
    const title = String(body?.title ?? "").trim();
    if (title.length < 2 || title.length > 120) {
      return NextResponse.json(
        { message: "Enter a product name first (2-120 characters)." },
        { status: 400 }
      );
    }

    const price = Number(body?.price);
    const discount = Number(body?.discount);
    const details = [
      `Product name: ${title}`,
      Number.isFinite(price) && price > 0 ? `Price: ₹${price}` : null,
      Number.isFinite(discount) && discount > 0 ? `Discount: ${discount}%` : null,
    ]
      .filter(Boolean)
      .join("\n");

    let text: string;
    try {
      text = await generateText({
        system: SYSTEM_PROMPT,
        prompt: details,
        maxOutputTokens: 200,
      });
    } catch (error) {
      console.error("[api] ai description failed:", error);
      return NextResponse.json(
        { message: "AI is unavailable right now. Please try again." },
        { status: 502 }
      );
    }

    const description = text
      .replace(/^["'“”]+|["'“”]+$/g, "")
      .replace(/\s+/g, " ")
      .slice(0, 600);

    return NextResponse.json({ description });
  } catch (error) {
    return serverCatchError(error);
  }
}