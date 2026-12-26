import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Promotes any `scheduled` blog posts whose `scheduled_at` timestamp has passed
 * to `published` so scheduled posts go live automatically without an external cron.
 */
export async function publishDueScheduledBlogs(supabase: SupabaseClient) {
  const nowIso = new Date().toISOString();
  const { data: duePosts } = await supabase
    .from("blog_posts")
    .select("id, scheduled_at")
    .eq("status", "scheduled")
    .eq("is_archived", false)
    .not("scheduled_at", "is", null)
    .lte("scheduled_at", nowIso);

  if (!duePosts?.length) return;

  await Promise.all(
    duePosts.map((post) =>
      supabase
        .from("blog_posts")
        .update({
          status: "published",
          published_at: post.scheduled_at || nowIso,
          updated_at: nowIso,
        })
        .eq("id", post.id)
    )
  );
}
