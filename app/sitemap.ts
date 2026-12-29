import type { MetadataRoute } from "next";
import { getServiceSupabase } from "@/lib/adminAuth";
import { SITE_URL } from "@/lib/seo";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticRoutes: MetadataRoute.Sitemap = [
    { path: "", freq: "weekly" as const, priority: 1.0 },
    { path: "/about", freq: "monthly" as const, priority: 0.9 },
    { path: "/projects", freq: "weekly" as const, priority: 0.9 },
    { path: "/experience", freq: "weekly" as const, priority: 0.9 },
    { path: "/certificates", freq: "monthly" as const, priority: 0.8 },
    { path: "/testimonials", freq: "weekly" as const, priority: 0.8 },
    { path: "/blog", freq: "weekly" as const, priority: 0.8 },
    { path: "/contact", freq: "monthly" as const, priority: 0.8 },
    { path: "/masha", freq: "monthly" as const, priority: 0.7 },
  ].map(({ path, freq, priority }) => ({
    url: `${SITE_URL}${path}`,
    lastModified: new Date(),
    changeFrequency: freq,
    priority,
  }));

  try {
    const supabase = getServiceSupabase();
    const [projectsRes, expRes, certsRes, blogRes, testRes] = await Promise.all([
      supabase
        .from("projects")
        .select("slug, updated_at")
        .eq("is_visible", true)
        .eq("is_archived", false),
      supabase
        .from("experience")
        .select("slug, updated_at")
        .eq("is_visible", true)
        .eq("is_archived", false),
      supabase
        .from("certificates")
        .select("slug, updated_at")
        .eq("is_visible", true)
        .eq("is_archived", false),
      supabase
        .from("blog_posts")
        .select("slug, updated_at")
        .eq("status", "published")
        .eq("is_archived", false),
      supabase
        .from("testimonials")
        .select("slug, updated_at")
        .eq("status", "approved")
        .eq("is_visible", true)
        .eq("is_archived", false),
    ]);

    const toEntries = (
      rows: any[] | null,
      prefix: string,
      priority: number
    ): MetadataRoute.Sitemap =>
      (rows || [])
        .filter((r) => r?.slug)
        .map((r) => ({
          url: `${SITE_URL}${prefix}/${r.slug}`,
          lastModified: r.updated_at ? new Date(r.updated_at) : new Date(),
          changeFrequency: "monthly",
          priority,
        }));

    return [
      ...staticRoutes,
      ...toEntries(projectsRes.data, "/projects", 0.8),
      ...toEntries(expRes.data, "/experience", 0.75),
      ...toEntries(certsRes.data, "/certificates", 0.65),
      ...toEntries(blogRes.data, "/blog", 0.75),
      ...toEntries(testRes.data, "/testimonials", 0.6),
    ];
  } catch {
    return staticRoutes;
  }
}
