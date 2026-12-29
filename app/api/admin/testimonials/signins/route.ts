import {
  getServiceSupabase,
  verifyAdminRequest,
  unauthorizedResponse,
  ok,
  fail,
} from "@/lib/adminAuth";

export async function GET(req: Request) {
  const admin = await verifyAdminRequest(req);
  if (!admin) return unauthorizedResponse();

  try {
    const supabase = getServiceSupabase();
    const { data, error } = await supabase
      .from("testimonial_signins")
      .select("id, email, name, avatar_url, first_login_at, last_login_at, login_count")
      .order("last_login_at", { ascending: false });

    if (error) return fail(error.message, 500);
    return ok(data || []);
  } catch (err: any) {
    return fail(err?.message || "Failed to load signed-in users", 500);
  }
}
