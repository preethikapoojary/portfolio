import { getServiceSupabase, ok, fail } from "@/lib/adminAuth";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    const rl = checkRateLimit(`testimonial-signin:${ip}`, 15, 5 * 60 * 1000);
    if (!rl.allowed) {
      return fail(`Too many sign-in requests. Please wait ${rl.retryAfterSec}s.`, 429);
    }

    const body = await req.json();
    const accessToken = String(body?.accessToken || "").trim();
    if (!accessToken) {
      return fail("Google access token is required", 400);
    }

    // Verify directly with Google's userinfo endpoint so email cannot be spoofed
    const userRes = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
      headers: { Authorization: `Bearer ${accessToken}` },
      cache: "no-store",
    });
    if (!userRes.ok) {
      return fail("Invalid or expired Google token", 401);
    }
    const payload = await userRes.json();
    const email = String(payload?.email || "").trim().toLowerCase();
    const emailVerified =
      payload?.email_verified === true || payload?.email_verified === "true";
    if (!email || !emailVerified) {
      return fail("Verified Google email is required", 401);
    }

    const name = String(payload?.name || "").trim();
    const avatarUrl = String(payload?.picture || "").trim();
    const nowIso = new Date().toISOString();

    const supabase = getServiceSupabase();

    // Check if user has signed in before to preserve first_login_at & increment login_count
    const { data: existing } = await supabase
      .from("testimonial_signins")
      .select("id, login_count, first_login_at")
      .eq("email", email)
      .maybeSingle();

    if (existing) {
      const { error: updErr } = await supabase
        .from("testimonial_signins")
        .update({
          name,
          avatar_url: avatarUrl,
          last_login_at: nowIso,
          login_count: (Number(existing.login_count) || 1) + 1,
        })
        .eq("id", existing.id);
      if (updErr) {
        return fail(updErr.message, 500);
      }
    } else {
      const { error: insErr } = await supabase
        .from("testimonial_signins")
        .insert({
          email,
          name,
          avatar_url: avatarUrl,
          first_login_at: nowIso,
          last_login_at: nowIso,
          login_count: 1,
        });
      if (insErr) {
        return fail(insErr.message, 500);
      }
    }

    // Record in activity_logs so it also appears in Admin → Logs
    await supabase.from("activity_logs").insert({
      action: "SIGN_IN",
      resource: "Testimonials",
      details: `${name || email} (${email}) signed in with Google on /testimonials`,
    });

    return ok({ recorded: true, email, name, avatarUrl });
  } catch (err: any) {
    return fail(err?.message || "Failed to record sign-in", 500);
  }
}
