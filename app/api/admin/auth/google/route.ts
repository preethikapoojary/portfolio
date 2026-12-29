import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { getServiceSupabase, fail, logAdminActivity } from "@/lib/adminAuth";
import { getClientIp } from "@/lib/rateLimit";
import { verifyTurnstileToken } from "@/lib/turnstile";
import { clearLoginLockout, getLoginLockoutStatus } from "@/lib/loginLockout";

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    const currentLock = await getLoginLockoutStatus(ip);
    if (currentLock.locked) {
      return NextResponse.json(
        {
          success: false,
          message: `Login is locked. Try again in ${currentLock.retryAfterSec}s.`,
          retryAfterSec: currentLock.retryAfterSec,
          lockedUntil: currentLock.lockedUntil,
        },
        { status: 429, headers: { "Retry-After": String(currentLock.retryAfterSec) } }
      );
    }

    const body = await req.json();
    const credential = String(body?.credential || "").trim();
    const accessToken = String(body?.accessToken || "").trim();
    const silentCheck = Boolean(body?.silentCheck);
    const turnstileToken = body?.turnstileToken;

    if (!credential && !accessToken) {
      return fail("Google credential is required", 400);
    }

    if (!silentCheck) {
      const turnstile = await verifyTurnstileToken(turnstileToken, ip);
      if (!turnstile.ok) {
        return fail(turnstile.message || "Bot verification failed", 400);
      }
    }

    let email = "";
    let emailVerified = false;

    if (credential) {
      // Verify Google ID token directly with Google's tokeninfo endpoint
      const googleRes = await fetch(
        `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`,
        { cache: "no-store" }
      );
      if (!googleRes.ok) {
        return fail("Invalid or expired Google Sign-In token", 401);
      }
      const gPayload = await googleRes.json();

      const expectedClientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
      if (expectedClientId && gPayload?.aud !== expectedClientId) {
        return fail("Google Sign-In client mismatch", 401);
      }
      emailVerified =
        gPayload?.email_verified === true || gPayload?.email_verified === "true";
      email = String(gPayload?.email || "").trim().toLowerCase();
    } else {
      // Verify Google OAuth access token via Google's userinfo endpoint
      const userRes = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
        headers: { Authorization: `Bearer ${accessToken}` },
        cache: "no-store",
      });
      if (!userRes.ok) {
        return fail("Invalid or expired Google Sign-In session", 401);
      }
      const uPayload = await userRes.json();
      emailVerified =
        uPayload?.email_verified === true || uPayload?.email_verified === "true";
      email = String(uPayload?.email || "").trim().toLowerCase();
    }

    if (!email || !emailVerified) {
      return fail("Verified Google email is required", 401);
    }

    const serviceSupabase = getServiceSupabase();
    const { data: adminRow } = await serviceSupabase
      .from("admin_users")
      .select("id, email")
      .ilike("email", email)
      .maybeSingle();

    if (!adminRow) {
      if (silentCheck) {
        return NextResponse.json({ success: true, data: { isAdmin: false } });
      }
      return fail("This Google account is not authorized for Admin access.", 403);
    }

    // Mint a real Supabase Auth session for the verified admin user
    const { data: linkData, error: linkErr } =
      await serviceSupabase.auth.admin.generateLink({
        type: "magiclink",
        email: adminRow.email,
      });

    const hashedToken = linkData?.properties?.hashed_token;
    if (linkErr || !hashedToken) {
      return fail(linkErr?.message || "Failed to initialize admin session", 500);
    }

    const anonClient = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      { auth: { persistSession: false, autoRefreshToken: false } }
    );

    const { data: verified, error: verifyErr } = await anonClient.auth.verifyOtp({
      token_hash: hashedToken,
      type: "magiclink",
    });

    if (verifyErr || !verified?.session) {
      return fail(verifyErr?.message || "Failed to verify admin session", 500);
    }

    await clearLoginLockout(ip, adminRow.email);
    await logAdminActivity(
      { id: adminRow.id, email: adminRow.email },
      "LOGIN",
      "Auth",
      `Admin logged in with Google (${adminRow.email})`
    );

    return NextResponse.json({
      success: true,
      data: {
        isAdmin: true,
        session: {
          access_token: verified.session.access_token,
          refresh_token: verified.session.refresh_token,
        },
        user: { id: adminRow.id, email: adminRow.email },
      },
    });
  } catch (err: any) {
    return fail(err?.message || "Google Sign-In failed", 500);
  }
}
