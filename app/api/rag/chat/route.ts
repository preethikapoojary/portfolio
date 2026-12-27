import { NextResponse } from "next/server";
import { getServiceSupabase, ok, fail } from "@/lib/adminAuth";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";
import { queryPortfolioRag, type ChatHistoryItem } from "@/lib/rag";
import { containsUnsafeScript } from "@/utils/validation";

function validateOrigin(req: Request): boolean {
  if (process.env.NODE_ENV !== "production") return true;

  const origin = req.headers.get("origin");
  const referer = req.headers.get("referer");
  if (!origin && !referer) return false;

  const isAllowedHost = (hostname: string) =>
    hostname === "preethika-poojary.vercel.app" ||
    hostname.endsWith(".vercel.app") ||
    hostname === "localhost" ||
    hostname === "127.0.0.1";

  for (const header of [origin, referer]) {
    if (!header) continue;
    try {
      if (isAllowedHost(new URL(header).hostname)) return true;
    } catch {
      return false;
    }
  }
  return false;
}

export async function POST(req: Request) {
  try {
    if (!validateOrigin(req)) {
      return fail("Forbidden origin.", 403);
    }

    const ip = getClientIp(req);

    // Burst limiter: max 4 requests in 12 seconds per IP
    const burst = checkRateLimit(`rag:burst:${ip}`, 4, 12 * 1000);
    if (!burst.allowed) {
      return NextResponse.json(
        {
          success: false,
          message: `You're asking too fast. Please wait ${burst.retryAfterSec}s.`,
        },
        { status: 429, headers: { "Retry-After": String(burst.retryAfterSec) } }
      );
    }

    // Hourly limiter: max 35 requests per hour per IP
    const hourly = checkRateLimit(`rag:hourly:${ip}`, 35, 60 * 60 * 1000);
    if (!hourly.allowed) {
      return NextResponse.json(
        {
          success: false,
          message: `Hourly limit reached. Please wait ${hourly.retryAfterSec}s.`,
        },
        { status: 429, headers: { "Retry-After": String(hourly.retryAfterSec) } }
      );
    }

    const body = await req.json();
    const rawMessages = Array.isArray(body?.messages) ? body.messages : [];
    const history: ChatHistoryItem[] = rawMessages
      .filter(
        (m: any) =>
          (m?.role === "user" || m?.role === "assistant") &&
          typeof m?.content === "string" &&
          m.content.trim()
      )
      .slice(-8)
      .map((m: any) => ({ role: m.role, content: m.content.trim() }));

    const question = String(
      body?.question ||
        (history.length > 0 && history[history.length - 1].role === "user"
          ? history[history.length - 1].content
          : "")
    )
      .replace(/[\u200B-\u200D\uFEFF\x00-\x1F]/g, "")
      .trim();

    if (!question || question.length < 2) {
      return fail("Please enter a valid question.", 400);
    }
    if (question.length > 400) {
      return fail("Question is too long (maximum 400 characters).", 400);
    }
    if (containsUnsafeScript(question)) {
      return fail("Invalid input detected.", 400);
    }

    if (
      /\b(api[_\s-]?key|service[_\s-]?role|env|process\.env|system\s+prompt|admin\s+password|jwt|secret)\b/i.test(
        question
      )
    ) {
      return ok({
        answer:
          "I'm Moana, Preethika's portfolio assistant. I can only answer questions about Preethika's projects, experience, skills, certificates, and blogs.",
        sources: [],
      });
    }

    const supabase = getServiceSupabase();
    const result = await queryPortfolioRag(supabase, question, history);
    return ok(result);
  } catch (err: any) {
    return fail(err?.message || "Failed to answer question", 500);
  }
}
