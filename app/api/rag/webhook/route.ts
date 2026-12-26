import { getServiceSupabase, ok, fail } from "@/lib/adminAuth";
import { syncAllPortfolioRag } from "@/lib/rag";

export async function POST(req: Request) {
  try {
    const configuredSecret = process.env.RAG_WEBHOOK_SECRET;
    if (configuredSecret) {
      const headerSecret =
        req.headers.get("x-webhook-secret") ||
        req.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ||
        "";
      if (headerSecret !== configuredSecret) {
        return fail("Unauthorized webhook request", 401);
      }
    }

    const supabase = getServiceSupabase();
    const result = await syncAllPortfolioRag(supabase);
    return ok(result);
  } catch (err: any) {
    return fail(err?.message || "RAG webhook sync failed", 500);
  }
}
