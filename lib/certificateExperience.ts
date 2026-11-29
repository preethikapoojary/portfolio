import { getServiceSupabase } from "@/lib/adminAuth";

export async function getCertificateExperienceMap(): Promise<Record<string, string>> {
  try {
    const supabase = getServiceSupabase();
    const { data } = await supabase
      .from("site_settings")
      .select("seo")
      .limit(1)
      .maybeSingle();
    const map = data?.seo?.certificateExperienceMap;
    return map && typeof map === "object" ? map : {};
  } catch {
    return {};
  }
}

export async function setCertificateExperienceSlug(
  certSlugOrId: string,
  experienceSlug: string
) {
  if (!certSlugOrId) return;
  try {
    const supabase = getServiceSupabase();
    const { data: settingsRow } = await supabase
      .from("site_settings")
      .select("id, seo")
      .limit(1)
      .maybeSingle();
    if (!settingsRow?.id) return;
    const prevMap =
      settingsRow.seo?.certificateExperienceMap &&
      typeof settingsRow.seo.certificateExperienceMap === "object"
        ? { ...settingsRow.seo.certificateExperienceMap }
        : {};
    if (experienceSlug) {
      prevMap[certSlugOrId] = experienceSlug;
    } else {
      delete prevMap[certSlugOrId];
    }
    await supabase
      .from("site_settings")
      .update({
        seo: {
          ...(settingsRow.seo || {}),
          certificateExperienceMap: prevMap,
        },
      })
      .eq("id", settingsRow.id);
  } catch {
    // non-fatal
  }
}

export function attachExperienceSlug<T extends { id?: string; slug?: string; experienceSlug?: string }>(
  items: T[],
  map: Record<string, string>
): T[] {
  return items.map((item) => {
    const resolved =
      item.experienceSlug ||
      (item.slug ? map[item.slug] : "") ||
      (item.id ? map[item.id] : "") ||
      "";
    return { ...item, experienceSlug: resolved };
  });
}
