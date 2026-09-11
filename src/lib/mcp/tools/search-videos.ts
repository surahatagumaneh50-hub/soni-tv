import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { supabaseForUser } from "../supabase";

export default defineTool({
  name: "search_videos",
  title: "Search videos",
  description:
    "Search SONI TV videos by title or description. Returns native videos and imported YouTube videos.",
  inputSchema: {
    query: z.string().trim().min(1).describe("Search text to match against video titles and descriptions."),
    category: z.string().trim().optional().describe("Optional category filter, e.g. Movies, Music, Religion."),
    limit: z.number().int().min(1).max(50).optional().describe("Maximum results per source (default 10)."),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async ({ query, category, limit }, ctx) => {
    const supabase = supabaseForUser(ctx);
    const max = limit ?? 10;
    const like = `%${query}%`;

    let nativeQuery = supabase
      .from("videos")
      .select("id, title, description, category, thumbnail_url, duration, view_count")
      .or(`title.ilike.${like},description.ilike.${like}`)
      .limit(max);
    if (category) nativeQuery = nativeQuery.eq("category", category);

    let ytQuery = supabase
      .from("youtube_videos")
      .select("id, youtube_id, title, description, category, thumbnail_url, channel_name")
      .or(`title.ilike.${like},description.ilike.${like}`)
      .limit(max);
    if (category) ytQuery = ytQuery.eq("category", category);

    const [native, youtube] = await Promise.all([nativeQuery, ytQuery]);
    if (native.error) return { content: [{ type: "text", text: native.error.message }], isError: true };
    if (youtube.error) return { content: [{ type: "text", text: youtube.error.message }], isError: true };

    const results = {
      videos: native.data ?? [],
      youtube_videos: youtube.data ?? [],
    };
    return {
      content: [{ type: "text", text: JSON.stringify(results, null, 2) }],
      structuredContent: results,
    };
  },
});
