import { NextResponse } from "next/server";
import { getServiceSupabase, ok, publicOk, fail, logAdminActivity } from "@/lib/adminAuth";
import { resolveUniqueSlug } from "@/lib/crudHandler";
import { rowToCamel, rowsToCamel } from "@/lib/mappers";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";
import { verifyTurnstileToken } from "@/lib/turnstile";
import {
  EMAIL_RE,
  containsUnsafeScript,
  isSafeMediaUrl,
  isValidGitHubUrl,
  isValidLinkedInUrl,
  isValidPortfolioUrl,
  sanitizePlainText,
} from "@/utils/validation";

export async function GET() {
  try {
    const supabase = getServiceSupabase();
    const { data, error } = await supabase
      .from("testimonials")
      .select("*")
      .eq("status", "approved")
      .eq("is_visible", true)
      .eq("is_archived", false)
      .order("order", { ascending: true })
      .order("created_at", { ascending: false });

    if (error) return fail(error.message, 500);
    return publicOk(rowsToCamel(data), 15, 60);
  } catch (err: any) {
    return fail(err.message || "Failed to fetch testimonials", 500);
  }
}

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    const rl = checkRateLimit(`testimonials:ip:${ip}`, 5, 15 * 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json(
        {
          success: false,
          message: `Too many submissions. Please wait ${rl.retryAfterSec}s before trying again.`,
        },
        { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
      );
    }

    const body = await req.json();
    const {
      name,
      role = "",
      email = "",
      linkedinUrl = "",
      githubUrl = "",
      portfolioUrl = "",
      message,
      avatar = { url: null, publicId: null, alt: "" },
      rating = 5,
      turnstileToken,
    } = body;

    if (!name?.trim() || !role?.trim() || !message?.trim()) {
      return fail("Name, role, and message are required", 400);
    }
    if (
      [name, role, email, linkedinUrl, githubUrl, portfolioUrl, message, avatar?.url].some(
        containsUnsafeScript
      )
    ) {
      return fail("Invalid input detected. Scripts and HTML tags are not allowed.", 400);
    }

    const cleanEmail = sanitizePlainText(email, 180).toLowerCase();
    if (!cleanEmail || !EMAIL_RE.test(cleanEmail)) {
      return fail("A valid email address is required", 400);
    }
    const cleanLinkedin = String(linkedinUrl || "").trim();
    if (!isValidLinkedInUrl(cleanLinkedin)) {
      return fail("A valid LinkedIn profile URL (https://www.linkedin.com/in/...) is required", 400);
    }
    const cleanGithub = String(githubUrl || "").trim();
    if (cleanGithub && !isValidGitHubUrl(cleanGithub)) {
      return fail("GitHub URL must start with https://github.com/", 400);
    }
    const cleanPortfolio = String(portfolioUrl || "").trim();
    if (cleanPortfolio && !isValidPortfolioUrl(cleanPortfolio)) {
      return fail("Portfolio URL must start with https:// and be a valid website link", 400);
    }
    if (!isSafeMediaUrl(avatar?.url)) {
      return fail("Invalid avatar URL", 400);
    }

    const cleanName = sanitizePlainText(name, 120);
    const cleanRole = sanitizePlainText(role, 120);
    const rawCleanMessage = sanitizePlainText(message, 2000);
    if (!cleanName || !cleanRole || !rawCleanMessage) {
      return fail("Name, role, and message cannot be empty", 400);
    }
    if (rawCleanMessage.length > 280) {
      return fail("Testimonial message must be 280 characters or less.", 400);
    }
    const cleanMessage = rawCleanMessage;

    const turnstile = await verifyTurnstileToken(turnstileToken, ip);
    if (!turnstile.ok) {
      return fail(turnstile.message || "Bot verification failed", 400);
    }

    const supabase = getServiceSupabase();
    const resolvedSlug = await resolveUniqueSlug(supabase, "testimonials", undefined, cleanName);
    if (resolvedSlug.error || !resolvedSlug.slug) {
      return fail(resolvedSlug.error || "Failed to generate unique slug", 400);
    }

    const { data, error } = await supabase
      .from("testimonials")
      .insert({
        name: cleanName,
        slug: resolvedSlug.slug,
        role: cleanRole,
        email: cleanEmail,
        linkedin_url: cleanLinkedin,
        github_url: cleanGithub,
        portfolio_url: cleanPortfolio,
        message: cleanMessage,
        avatar: {
          url: avatar?.url || null,
          publicId: avatar?.publicId || null,
          alt: sanitizePlainText(avatar?.alt || cleanName, 120),
        },
        rating: Math.min(5, Math.max(1, Number(rating) || 5)),
        status: "pending",
        is_visible: true,
      })
      .select()
      .single();

    if (error) return fail(error.message, 400);

    await logAdminActivity(
      { email: cleanEmail || "Visitor" },
      "TESTIMONIAL_RECEIVED",
      "Testimonial",
      `Received testimonial from ${cleanName}`,
      data?.id
    );

    return ok(rowToCamel(data), 201);
  } catch (err: any) {
    return fail(err.message || "Failed to submit testimonial", 500);
  }
}
