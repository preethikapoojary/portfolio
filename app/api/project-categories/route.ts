import { NextResponse } from "next/server";
import {
  getServiceSupabase,
  verifyAdminRequest,
  unauthorizedResponse,
  fail,
} from "@/lib/adminAuth";

const DEFAULT_CATEGORIES = [
  "Full-Stack / AI & EdTech",
  "Machine Learning",
  "DBMS / Database Management",
  "Machine Learning / Data Science",
  "Desktop Application / Software Development",
];

function uniqueCategories(items: string[]) {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const raw of items) {
    const val = String(raw || "").trim();
    if (!val) continue;
    const key = val.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      result.push(val);
    }
  }
  return result;
}

async function readCategoriesFromSupabase() {
  const supabase = getServiceSupabase();

  // 1. Try dedicated project_categories table first
  const { data: tableRows, error: tableErr } = await supabase
    .from("project_categories")
    .select("name, order")
    .order("order", { ascending: true })
    .order("name", { ascending: true });

  const { data: projectRows } = await supabase
    .from("projects")
    .select("category")
    .eq("is_archived", false);

  const fromProjects = (projectRows || [])
    .map((p: any) => p.category)
    .filter(Boolean);

  if (!tableErr && Array.isArray(tableRows)) {
    const fromTable = tableRows.map((r: any) => r.name).filter(Boolean);
    return {
      source: "table" as const,
      categories: uniqueCategories([...fromTable, ...fromProjects]),
    };
  }

  // 2. Fallback: store & read in site_settings.seo.projectCategories + projects.category
  const { data: settingsRow } = await supabase
    .from("site_settings")
    .select("id, seo")
    .limit(1)
    .maybeSingle();

  const stored = Array.isArray(settingsRow?.seo?.projectCategories)
    ? settingsRow.seo.projectCategories
    : [];

  const merged = uniqueCategories([
    ...stored,
    ...fromProjects,
    ...(stored.length === 0 && fromProjects.length === 0 ? DEFAULT_CATEGORIES : []),
  ]);

  return {
    source: "settings" as const,
    settingsRow,
    categories: merged,
  };
}

export async function GET() {
  try {
    const { categories } = await readCategoriesFromSupabase();
    return NextResponse.json({ success: true, data: categories });
  } catch (err: any) {
    return fail(err.message || "Failed to load project categories", 500);
  }
}

export async function POST(req: Request) {
  const admin = await verifyAdminRequest(req);
  if (!admin) return unauthorizedResponse();

  try {
    const body = await req.json();
    const name = String(body?.name || "").trim();
    if (!name) {
      return fail("Category name is required", 400);
    }

    const supabase = getServiceSupabase();
    const state = await readCategoriesFromSupabase();

    if (state.source === "table") {
      const existing = state.categories.find(
        (c) => c.toLowerCase() === name.toLowerCase()
      );
      if (!existing) {
        const { error } = await supabase
          .from("project_categories")
          .insert({ name, order: state.categories.length });
        if (error) throw error;
      }
      const updated = await readCategoriesFromSupabase();
      return NextResponse.json({ success: true, data: updated.categories });
    }

    const nextCategories = uniqueCategories([...state.categories, name]);
    if (state.settingsRow?.id) {
      const nextSeo = {
        ...(state.settingsRow.seo || {}),
        projectCategories: nextCategories,
      };
      const { error } = await supabase
        .from("site_settings")
        .update({ seo: nextSeo })
        .eq("id", state.settingsRow.id);
      if (error) throw error;
    }

    return NextResponse.json({ success: true, data: nextCategories });
  } catch (err: any) {
    return fail(err.message || "Failed to add project category", 500);
  }
}
