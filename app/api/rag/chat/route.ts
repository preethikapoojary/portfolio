import { NextResponse } from "next/server";
import { getServiceSupabase, ok, fail } from "@/lib/adminAuth";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";
import { queryPortfolioRag } from "@/lib/rag";
import { containsUnsafeScript } from "@/utils/validation";

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    const rl = checkRateLimit(`rag:chat:${ip}`, 20, 5 * 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json(
        {
          success: false,
          message: `Too many questions. Please wait ${rl.retryAfterSec}s.`,
        },
        { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
      );
    }

    const body = await req.json();
    const question = String(body?.question || "").trim();
    if (!question) return fail("Question is required", 400);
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
    const result = await queryPortfolioRag(supabase, question);
    return ok(result);
  } catch (err: any) {
    return fail(err?.message || "Failed to answer question", 500);
  }
}
