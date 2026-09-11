import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { supabaseForUser } from "../supabase";

export default defineTool({
  name: "list_courses",
  title: "List Soninke courses",
  description: "List published Learn Soninke courses with price, level and language.",
  inputSchema: {
    only_free: z.boolean().optional().describe("When true, return only free courses."),
    limit: z.number().int().min(1).max(50).optional().describe("Maximum courses to return (default 20)."),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async ({ only_free, limit }, ctx) => {
    const supabase = supabaseForUser(ctx);
    let query = supabase
      .from("courses")
      .select("id, title, description, instructor_name, level, language, is_free, price_cents, currency, cover_image")
      .eq("is_published", true)
      .order("order_index", { ascending: true })
      .limit(limit ?? 20);
    if (only_free) query = query.eq("is_free", true);

    const { data, error } = await query;
    if (error) return { content: [{ type: "text", text: error.message }], isError: true };
    return {
      content: [{ type: "text", text: JSON.stringify(data ?? [], null, 2) }],
      structuredContent: { courses: data ?? [] },
    };
  },
});
