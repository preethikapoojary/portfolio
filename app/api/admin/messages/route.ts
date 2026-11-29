import {
  getServiceSupabase,
  verifyAdminRequest,
  unauthorizedResponse,
  ok,
  fail,
} from "@/lib/adminAuth";
import { rowsToCamel } from "@/lib/mappers";

export async function GET(req: Request) {
  const admin = await verifyAdminRequest(req);
  if (!admin) return unauthorizedResponse();

  const { searchParams } = new URL(req.url);
  const isReadParam = searchParams.get("isRead");

  const supabase = getServiceSupabase();
  let query = supabase
    .from("contact_messages")
    .select("*")
    .eq("is_archived", false);

  if (isReadParam === "true") {
    query = query.eq("is_read", true);
  } else if (isReadParam === "false") {
    query = query.eq("is_read", false);
  }

  const { data, error } = await query.order("created_at", { ascending: false });

  if (error) return fail(error.message, 500);
  return ok(rowsToCamel(data));
}
