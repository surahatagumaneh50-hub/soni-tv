import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { supabaseForUser } from "../supabase";

export default defineTool({
  name: "list_live_channels",
  title: "List live channels",
  description: "List SONI TV live channels and their current status (live, scheduled, ended).",
  inputSchema: {
    status: z.string().trim().optional().describe("Optional status filter, e.g. live or scheduled."),
    limit: z.number().int().min(1).max(50).optional().describe("Maximum channels to return (default 20)."),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async ({ status, limit }, ctx) => {
    const supabase = supabaseForUser(ctx);
    let query = supabase
      .from("live_streams")
      .select("id, title, description, category, status, logo_url, thumbnail_url, scheduled_at, viewer_count")
      .order("created_at", { ascending: false })
      .limit(limit ?? 20);
    if (status) query = query.eq("status", status);

    const { data, error } = await query;
    if (error) return { content: [{ type: "text", text: error.message }], isError: true };
    return {
      content: [{ type: "text", text: JSON.stringify(data ?? [], null, 2) }],
      structuredContent: { channels: data ?? [] },
    };
  },
});
