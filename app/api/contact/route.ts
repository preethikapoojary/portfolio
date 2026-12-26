import { NextResponse } from "next/server";
import { getServiceSupabase, ok, fail, logAdminActivity } from "@/lib/adminAuth";
import { rowToCamel } from "@/lib/mappers";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";
import { verifyTurnstileToken } from "@/lib/turnstile";
import {
  EMAIL_RE,
  containsUnsafeScript,
  isValidGitHubUrl,
  isValidLinkedInUrl,
  isValidPortfolioUrl,
  sanitizePlainText,
} from "@/utils/validation";

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    const rl = checkRateLimit(`contact:ip:${ip}`, 5, 15 * 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json(
        {
          success: false,
          message: `Too many messages sent. Please wait ${rl.retryAfterSec}s before trying again.`,
        },
        { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
      );
    }

    const body = await req.json();
    const {
      name,
      email,
      subject = "",
      purpose = "",
      company = "",
      linkedinUrl = "",
      githubUrl = "",
      portfolioUrl = "",
      message,
      turnstileToken,
    } = body;

    if (!name?.trim() || !email?.trim() || !message?.trim()) {
      return fail("Name, email, and message are required", 400);
    }

    if (
      [name, email, subject, purpose, company, linkedinUrl, githubUrl, portfolioUrl, message].some(
        containsUnsafeScript
      )
    ) {
      return fail("Invalid input detected. Scripts and HTML tags are not allowed.", 400);
    }

    const cleanEmail = sanitizePlainText(email, 180).toLowerCase();
    if (!EMAIL_RE.test(cleanEmail)) {
      return fail("Please provide a valid email address", 400);
    }

    const cleanLinkedin = String(linkedinUrl || "").trim();
    if (cleanLinkedin && !isValidLinkedInUrl(cleanLinkedin)) {
      return fail(
        "LinkedIn URL must start with https://www.linkedin.com/in/ or https://linkedin.com/in/",
        400
      );
    }

    const cleanGithub = String(githubUrl || "").trim();
    if (cleanGithub && !isValidGitHubUrl(cleanGithub)) {
      return fail("GitHub URL must start with https://github.com/", 400);
    }

    const cleanPortfolio = String(portfolioUrl || "").trim();
    if (cleanPortfolio && !isValidPortfolioUrl(cleanPortfolio)) {
      return fail("Portfolio URL must start with https:// and be a valid website link", 400);
    }

    const cleanName = sanitizePlainText(name, 120);
    const cleanPurpose = sanitizePlainText(purpose, 80);
    const cleanSubject = sanitizePlainText(subject, 120) || cleanPurpose;
    const cleanCompany = sanitizePlainText(company, 160);
    const cleanMessage = sanitizePlainText(message, 4000);

    if (!cleanName || !cleanMessage) {
      return fail("Name and message cannot be empty", 400);
    }
    if (cleanMessage.length > 300) {
      return fail("Message must be 300 characters or less.", 400);
    }

    const turnstile = await verifyTurnstileToken(turnstileToken, ip);
    if (!turnstile.ok) {
      return fail(turnstile.message || "Bot verification failed", 400);
    }

    const supabase = getServiceSupabase();
    const { data, error } = await supabase
      .from("contact_messages")
      .insert({
        name: cleanName,
        email: cleanEmail,
        subject: cleanSubject,
        purpose: cleanPurpose,
        company: cleanCompany,
        linkedin_url: cleanLinkedin,
        github_url: cleanGithub,
        portfolio_url: cleanPortfolio,
        message: cleanMessage,
      })
      .select()
      .single();

    if (error) return fail(error.message, 500);

    await logAdminActivity(
      { email: cleanEmail },
      "MESSAGE_RECEIVED",
      "ContactMessage",
      `Received message from ${cleanName} (${cleanEmail})`,
      data?.id
    );

    return ok(rowToCamel(data), 201);
  } catch (err: any) {
    return fail(err.message || "Failed to send message", 500);
  }
}
