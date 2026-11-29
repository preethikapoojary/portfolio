import type { Metadata } from "next";
import ExperienceDetail from "@/components/public/pages/ExperienceDetail";
import { getServiceSupabase } from "@/lib/adminAuth";
import { buildShareMetadata, getSiteProfileSeo } from "@/lib/seo";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const fallback = await getSiteProfileSeo();
  try {
    const supabase = getServiceSupabase();
    const { data } = await supabase
      .from("experience")
      .select("role, company, description, cover_image, attachments, certificate, proof_file")
      .eq("slug", slug)
      .eq("is_archived", false)
      .maybeSingle();

    if (!data) return {};
    const plainDesc = String(data.description || "")
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 180);
    const imageUrl =
      data.cover_image?.url ||
      data.attachments?.[0]?.url ||
      data.certificate?.url ||
      data.proof_file?.url ||
      fallback.imageUrl;

    return buildShareMetadata({
      title: data.company ? `${data.role} — ${data.company}` : data.role,
      description: plainDesc || fallback.description,
      path: `/experience/${slug}`,
      imageUrl,
    });
  } catch {
    return {};
  }
}

export default function Page() {
  return <ExperienceDetail />;
}
