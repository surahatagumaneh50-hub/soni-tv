import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { supabaseForUser } from "../supabase";

export default defineTool({
  name: "add_favorite",
  title: "Add a favorite",
  description: "Save a video to the signed-in SONI TV user's favorites.",
  inputSchema: {
    video_id: z.string().trim().min(1).describe("The video id (native video id or YouTube id)."),
    video_title: z.string().trim().min(1).describe("Title of the video to display in favorites."),
    video_thumbnail: z.string().trim().optional().describe("Optional thumbnail URL."),
    video_duration: z.string().trim().optional().describe("Optional duration label, e.g. 12:04."),
  },
  annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  handler: async ({ video_id, video_title, video_thumbnail, video_duration }, ctx) => {
    if (!ctx.isAuthenticated()) {
      return { content: [{ type: "text", text: "Not authenticated" }], isError: true };
    }
    const supabase = supabaseForUser(ctx);
    const { data, error } = await supabase
      .from("favorites")
      .insert({
        user_id: ctx.getUserId(),
        video_id,
        video_title,
        video_thumbnail: video_thumbnail ?? null,
        video_duration: video_duration ?? null,
      })
      .select()
      .maybeSingle();

    if (error) return { content: [{ type: "text", text: error.message }], isError: true };
    return {
      content: [{ type: "text", text: `Saved "${video_title}" to favorites.` }],
      structuredContent: { favorite: data },
    };
  },
});
