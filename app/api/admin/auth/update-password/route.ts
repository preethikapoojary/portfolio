import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import {
  getServiceSupabase,
  verifyAdminRequest,
  unauthorizedResponse,
  ok,
  fail,
  logAdminActivity,
} from "@/lib/adminAuth";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";
import { containsUnsafeScript } from "@/utils/validation";

const TEN_MINUTES_MS = 10 * 60 * 1000;

async function isFreshRecoverySession(adminId: string): Promise<boolean> {
  const serviceClient = getServiceSupabase();
  const { data } = await serviceClient.auth.admin.getUserById(adminId);
  const sentAt = data?.user?.recovery_sent_at;
  if (!sentAt) return false;
  const ageMs = Date.now() - new Date(sentAt).getTime();
  return ageMs >= 0 && ageMs <= TEN_MINUTES_MS;
}

function validateStrongPassword(password: string): string | null {
  if (password.length < 8) return "Password must be at least 8 characters long.";
  if (password.length > 256) return "Password is too long.";
  if (containsUnsafeScript(password)) {
    return "Password cannot contain unsafe scripts or null bytes.";
  }
  if (!/[A-Z]/.test(password)) {
    return "Password must include at least one uppercase letter (A-Z).";
  }
  if (!/[a-z]/.test(password)) {
    return "Password must include at least one lowercase letter (a-z).";
  }
  if (!/[0-9]/.test(password)) {
    return "Password must include at least one number (0-9).";
  }
  if (!/[^A-Za-z0-9]/.test(password)) {
    return "Password must include at least one special character (e.g. !@#$%^&*).";
  }
  return null;
}

async function checkPasswordMatchesCurrent(
  email: string,
  candidatePassword: string
): Promise<boolean> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey || !email || !candidatePassword) return false;

  const anonClient = createClient(url, anonKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { error } = await anonClient.auth.signInWithPassword({
    email,
    password: candidatePassword,
  });
  return !error;
}

export async function GET(req: Request) {
  const admin = await verifyAdminRequest(req);
  if (!admin) return unauthorizedResponse();

  const isRecovery = await isFreshRecoverySession(admin.id);
  return ok({ valid: true, isRecovery });
}

export async function POST(req: Request) {
  const admin = await verifyAdminRequest(req);
  if (!admin) return unauthorizedResponse();

  try {
    const ip = getClientIp(req);
    const rl = checkRateLimit(`update-pwd:${admin.id}:${ip}`, 5, 15 * 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json(
        {
          success: false,
          message: `Too many password update attempts. Please wait ${rl.retryAfterSec}s.`,
        },
        { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
      );
    }

    const body = await req.json();
    const currentPassword = String(body?.currentPassword || "");
    const password = String(body?.password || "");

    const isRecovery = await isFreshRecoverySession(admin.id);

    // If not in a fresh recovery link flow, require & verify current password
    if (!isRecovery) {
      if (!currentPassword) {
        return fail("Please enter your current password.", 400);
      }
      const currentValid = await checkPasswordMatchesCurrent(admin.email, currentPassword);
      if (!currentValid) {
        return fail("Current password is incorrect.", 403);
      }
      if (password === currentPassword) {
        return fail("New password is the same as your old password.", 400);
      }
    }

    const strengthError = validateStrongPassword(password);
    if (strengthError) {
      return fail(strengthError, 400);
    }

    // Even in recovery flow, ensure the new password is not the same as the old one
    const sameAsOld = await checkPasswordMatchesCurrent(admin.email, password);
    if (sameAsOld) {
      return fail("New password is the same as your old password.", 400);
    }

    const serviceClient = getServiceSupabase();
    const { error } = await serviceClient.auth.admin.updateUserById(admin.id, { password });
    if (error) return fail(error.message, 400);

    // Revoke all active sessions for this admin across every device
    const authHeader = req.headers.get("authorization") || req.headers.get("Authorization") || "";
    const accessToken = authHeader.replace(/^Bearer\s+/i, "").trim();
    let signedOutAllDevices = false;
    if (accessToken) {
      const { error: signOutError } = await serviceClient.auth.admin.signOut(accessToken, "global");
      if (!signOutError) {
        signedOutAllDevices = true;
      }
    }

    await logAdminActivity(
      admin,
      "UPDATE",
      "Security",
      isRecovery
        ? "Updated admin password via recovery link (all devices signed out)"
        : "Updated admin password from Security tab (all devices signed out)",
      admin.id
    );
    return ok({ updated: true, signedOutAllDevices });
  } catch (err: any) {
    return fail(err.message || "Unable to update password", 500);
  }
}
