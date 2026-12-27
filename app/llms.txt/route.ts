import { NextResponse } from "next/server";
import { getServiceSupabase } from "@/lib/adminAuth";
import { SITE_URL, DEFAULT_DESCRIPTION } from "@/lib/seo";

export const revalidate = 3600;

export async function GET() {
  try {
    const supabase = getServiceSupabase();
    const [aboutRes, projRes, expRes, certRes, blogRes, testRes] =
      await Promise.all([
        supabase.from("about").select("*").limit(1).maybeSingle(),
        supabase
          .from("projects")
          .select("title, slug, category, short_description, technologies")
          .eq("is_visible", true)
          .eq("is_archived", false)
          .order("order", { ascending: true }),
        supabase
          .from("experience")
          .select("entry_type, role, title, company, slug")
          .eq("is_visible", true)
          .eq("is_archived", false)
          .order("order", { ascending: true }),
        supabase
          .from("certificates")
          .select("title, issuer, slug")
          .eq("is_visible", true)
          .eq("is_archived", false)
          .order("order", { ascending: true }),
        supabase
          .from("blog_posts")
          .select("title, slug, excerpt, read_min")
          .eq("status", "published")
          .eq("is_archived", false)
          .order("published_at", { ascending: false }),
        supabase
          .from("testimonials")
          .select("name, role, slug, message")
          .eq("status", "approved")
          .eq("is_visible", true)
          .eq("is_archived", false)
          .order("order", { ascending: true }),
      ]);

    const about = aboutRes.data;
    const eduList: any[] = Array.isArray(about?.education) ? about.education : [];
    const skillsList: any[] = Array.isArray(about?.skills) ? about.skills : [];
    const socialList: any[] = Array.isArray(about?.social_links)
      ? about.social_links
      : [];

    const fullName = about?.name || "Preethika Poojary";
    const lines: string[] = [
      `# ${fullName}`,
      "",
      `> ${about?.title || DEFAULT_DESCRIPTION}`,
      "",
      `Website: ${SITE_URL}`,
      about?.email ? `Email: ${about.email}` : "",
      about?.location ? `Location: ${about.location}` : "",
      ...socialList
        .filter((s) => s?.platform && s?.url)
        .map((s) => `${s.platform}: ${s.url}`),
      "",
      "## About",
      about?.about_me || "",
      about?.career_objective ? `\nCareer Objective: ${about.career_objective}` : "",
      "",
      "## Education",
      ...eduList.map(
        (e) =>
          `- ${e.institution || ""} — ${[e.degree, e.field].filter(Boolean).join(" in ")}${e.grade ? ` (${e.grade})` : ""}`
      ),
      "",
      "## Skills",
      skillsList.map((s) => s?.name).filter(Boolean).join(", "),
      "",
      "## Projects",
      ...(projRes.data || []).map(
        (p) =>
          `- [${p.title}](${SITE_URL}/projects/${p.slug}) (${p.category || "Project"}): ${p.short_description || ""}${
            Array.isArray(p.technologies) && p.technologies.length
              ? ` [Tech: ${p.technologies.join(", ")}]`
              : ""
          }`
      ),
      "",
      "## Experience & Hackathons",
      ...(expRes.data || []).map((e) => {
        const label = e.role || e.title || e.company;
        const link = e.slug ? `${SITE_URL}/experience/${e.slug}` : `${SITE_URL}/experience`;
        return `- [${label}](${link})${e.company ? ` @ ${e.company}` : ""}`;
      }),
      "",
      "## Certificates",
      ...(certRes.data || []).map(
        (c) =>
          `- [${c.title}](${SITE_URL}/certificates/${c.slug})${c.issuer ? ` — ${c.issuer}` : ""}`
      ),
      "",
      ...(blogRes.data?.length
        ? [
            "## Blog Articles",
            ...blogRes.data.map(
              (b) =>
                `- [${b.title}](${SITE_URL}/blog/${b.slug}) (${b.read_min || 5} min read): ${b.excerpt || ""}`
            ),
            "",
          ]
        : []),
      ...(testRes.data?.length
        ? [
            "## Testimonials",
            ...testRes.data.map(
              (t) =>
                `- [${t.name}](${SITE_URL}/testimonials/${t.slug})${t.role ? ` (${t.role})` : ""}: "${t.message}"`
            ),
            "",
          ]
        : []),
      "## Pages",
      `- Home: ${SITE_URL}/`,
      `- About: ${SITE_URL}/about`,
      `- Projects: ${SITE_URL}/projects`,
      `- Experience: ${SITE_URL}/experience`,
      `- Certificates: ${SITE_URL}/certificates`,
      `- Testimonials: ${SITE_URL}/testimonials`,
      `- Blog: ${SITE_URL}/blog`,
      `- Contact: ${SITE_URL}/contact`,
      `- Moana AI Assistant: ${SITE_URL}/moana`,
      `- Sitemap: ${SITE_URL}/sitemap.xml`,
    ];

    return new NextResponse(lines.filter((l) => l !== undefined).join("\n"), {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "public, max-age=3600",
      },
    });
  } catch {
    return new NextResponse(
      `# Preethika Poojary\n\nPersonal portfolio: ${SITE_URL}\n`,
      { headers: { "Content-Type": "text/plain; charset=utf-8" } }
    );
  }
}
