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
    const { data: rows, error: rowsErr } = await supabase
      .from("rag_documents")
      .select("source_table, updated_at");
    if (rowsErr) return fail(rowsErr.message, 500);

    const breakdown: Record<string, number> = {};
    let lastSyncedAt: string | null = null;
    for (const row of rows || []) {
      const tbl = String(row.source_table || "other");
      breakdown[tbl] = (breakdown[tbl] || 0) + 1;
      if (row.updated_at && (!lastSyncedAt || row.updated_at > lastSyncedAt)) {
        lastSyncedAt = row.updated_at;
      }
    }

    return ok({
      count: (rows || []).length,
      breakdown,
      lastSyncedAt,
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
