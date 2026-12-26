import {
  getServiceSupabase,
  verifyAdminRequest,
  unauthorizedResponse,
  ok,
  fail,
  logAdminActivity,
} from "@/lib/adminAuth";
import { syncAllPortfolioRag } from "@/lib/rag";

export async function GET(req: Request) {
  const admin = await verifyAdminRequest(req);
  if (!admin) return unauthorizedResponse();

  try {
    const supabase = getServiceSupabase();
    const { count, error } = await supabase
      .from("rag_documents")
      .select("id", { count: "exact", head: true });
    if (error) return fail(error.message, 500);

    const { data: latest } = await supabase
      .from("rag_documents")
      .select("updated_at")
      .order("updated_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    return ok({
      count: count || 0,
      lastSyncedAt: latest?.updated_at || null,
    });
  } catch (err: any) {
    return fail(err?.message || "Failed to load RAG status", 500);
  }
}

export async function POST(req: Request) {
  const admin = await verifyAdminRequest(req);
  if (!admin) return unauthorizedResponse();

  try {
    const supabase = getServiceSupabase();
    const result = await syncAllPortfolioRag(supabase);
    await logAdminActivity(
      admin,
      "SYNC",
      "RAG",
      `Synced ${result.count} portfolio knowledge chunks to pgvector`
    );
    return ok(result);
  } catch (err: any) {
    return fail(err?.message || "Failed to sync RAG knowledge base", 500);
  }
}
