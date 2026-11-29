import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { getServiceSupabase, fail, logAdminActivity } from "@/lib/adminAuth";
import { getClientIp } from "@/lib/rateLimit";
import { verifyTurnstileToken } from "@/lib/turnstile";
import {
  clearLoginLockout,
  getLoginLockoutStatus,
  recordFailedLoginAttempt,
} from "@/lib/loginLockout";
import { EMAIL_RE, containsUnsafeScript } from "@/utils/validation";

function formatLockMessage(retryAfterSec: number) {
  const mins = Math.floor(retryAfterSec / 60);
  const secs = retryAfterSec % 60;
  const formatted = `${mins}:${String(secs).padStart(2, "0")}`;
  return `Too many wrong password attempts. Login is locked for ${formatted}.`;
}

export async function GET(req: Request) {
  const ip = getClientIp(req);
  const { searchParams } = new URL(req.url);
  const email = String(searchParams.get("email") || "").trim().toLowerCase();
  const status = await getLoginLockoutStatus(ip, email || undefined);
  return NextResponse.json({ success: true, data: status });
}

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    const body = await req.json();
    const email = String(body?.email || "").trim().toLowerCase();
    const password = String(body?.password || "");
    const turnstileToken = body?.turnstileToken;

    const currentLock = await getLoginLockoutStatus(ip, email);
    if (currentLock.locked) {
      return NextResponse.json(
        {
          success: false,
          message: formatLockMessage(currentLock.retryAfterSec),
          retryAfterSec: currentLock.retryAfterSec,
          lockedUntil: currentLock.lockedUntil,
          attemptsRemaining: 0,
        },
        { status: 429, headers: { "Retry-After": String(currentLock.retryAfterSec) } }
      );
    }

    if (!email || !password) {
      return fail("Email and password are required", 400);
    }
    if (
      !EMAIL_RE.test(email) ||
      containsUnsafeScript(email) ||
      containsUnsafeScript(password) ||
      password.length > 256
    ) {
      return fail("Invalid email or password format", 400);
    }

    const turnstile = await verifyTurnstileToken(turnstileToken, ip);
    if (!turnstile.ok) {
      return fail(turnstile.message || "Bot verification failed", 400);
    }

    const anonClient = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      { auth: { autoRefreshToken: false, persistSession: false } }
    );

    const { data, error } = await anonClient.auth.signInWithPassword({ email, password });
    if (error || !data?.session || !data?.user) {
      const updated = await recordFailedLoginAttempt(ip, email);
      if (updated.locked) {
        return NextResponse.json(
          {
            success: false,
            message: formatLockMessage(updated.retryAfterSec),
            retryAfterSec: updated.retryAfterSec,
            lockedUntil: updated.lockedUntil,
            attemptsRemaining: 0,
          },
          { status: 429, headers: { "Retry-After": String(updated.retryAfterSec) } }
        );
      }
      return NextResponse.json(
        {
          success: false,
          message: `Invalid email or password. ${updated.attemptsRemaining} ${
            updated.attemptsRemaining === 1 ? "attempt" : "attempts"
          } remaining before a 2-minute lockout.`,
          attemptsRemaining: updated.attemptsRemaining,
        },
        { status: 401 }
      );
    }

    const serviceClient = getServiceSupabase();
    const { data: adminRow } = await serviceClient
      .from("admin_users")
      .select("id")
      .eq("id", data.user.id)
      .maybeSingle();

    const isAdmin = !!adminRow || data.user.app_metadata?.is_admin === true;
    if (!isAdmin) {
      const updated = await recordFailedLoginAttempt(ip, email);
      if (updated.locked) {
        return NextResponse.json(
          {
            success: false,
            message: formatLockMessage(updated.retryAfterSec),
            retryAfterSec: updated.retryAfterSec,
            lockedUntil: updated.lockedUntil,
            attemptsRemaining: 0,
          },
          { status: 429, headers: { "Retry-After": String(updated.retryAfterSec) } }
        );
      }
      return fail("Unauthorized: not an admin account", 403);
    }

    await clearLoginLockout(ip, email);

    await logAdminActivity(
      { id: data.user.id, email: data.user.email || email },
      "LOGIN",
      "Auth",
      `Admin signed in (${data.user.email || email})`
    );

    return NextResponse.json({
      success: true,
      data: {
        session: {
          access_token: data.session.access_token,
          refresh_token: data.session.refresh_token,
        },
        admin: {
          id: data.user.id,
          email: data.user.email,
          name: data.user.user_metadata?.name || data.user.email?.split("@")[0] || "Admin",
        },
      },
    });
  } catch (err: any) {
    return fail(err.message || "Sign in failed", 500);
  }
}
