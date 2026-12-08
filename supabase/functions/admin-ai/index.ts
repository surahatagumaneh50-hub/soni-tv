import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { createClient } from "npm:@supabase/supabase-js@2";
import { streamResponse, GatewayError } from "npm:@lovable.dev/ai-gateway@0.1.21";
import type {} from "../_shared/ai-gateway/models.d.ts";
import { z } from "npm:zod@3";

const Body = z.object({ idea: z.string().min(3).max(1000), mode: z.enum(["promo", "section"]).optional(), type: z.enum(["shop", "apps", "announcements", "ads", "links"]).optional() });
const json = (d: unknown, status = 200) => new Response(JSON.stringify(d), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    const url = Deno.env.get("SUPABASE_URL")!;
    const auth = req.headers.get("Authorization") ?? "";
    const userClient = createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!, { global: { headers: { Authorization: auth } } });
    const { data: u } = await userClient.auth.getUser(auth.replace("Bearer ", ""));
    if (!u?.user) return json({ error: "Not signed in" }, 401);
    const { data: isAdmin } = await userClient.rpc("is_admin", { _user_id: u.user.id });
    if (!isAdmin) return json({ error: "Admins only" }, 403);
    const parsed = Body.safeParse(await req.json());
    if (!parsed.success) return json({ error: "Please describe your idea (3–1000 characters)." }, 400);

    const isSection = parsed.data.mode === "section";
    const sectionSchema = { type: "object", additionalProperties: false, required: ["title", "subtitle", "items"], properties: {
      title: { type: "string", description: "max 40 characters" }, subtitle: { type: "string", description: "max 80 characters" },
      items: { type: "array", description: "3 to 6 items", items: { type: "object", additionalProperties: false, required: ["title", "text", "button_label", "price"], properties: {
        title: { type: "string" }, text: { type: "string", description: "max 100 characters" }, button_label: { type: "string", description: "max 16 characters" }, price: { type: "string", description: "only for shop, else empty" } } } } } };
    const stream = await streamResponse({
      model: "openai/gpt-6-astra",
      instructions: isSection
        ? `You draft home page sections of type "${parsed.data.type ?? "shop"}" for SONI TV, a Soninke streaming app. Never invent real prices unless the admin gave them; leave price empty otherwise. Reply in the admin's language.`
        : "You write short promotional cards for SONI TV, a Soninke streaming app. Reply in the same language as the admin's idea.",
      input: parsed.data.idea,
      text: isSection ? { format: { type: "json_schema", name: "section", strict: true, schema: sectionSchema } } : { format: { type: "json_schema", name: "promo", strict: true, schema: {
        type: "object", additionalProperties: false, required: ["title", "text", "button_label"],
        properties: {
          title: { type: "string", description: "max 40 characters" },
          text: { type: "string", description: "max 120 characters" },
          button_label: { type: "string", description: "max 18 characters" },
        } } } },
    });
    let out = "";
    for await (const ev of stream) if (ev.type === "response.output_text.delta") out += ev.delta;
    return json(JSON.parse(out));
  } catch (e) {
    console.error(e);
    if (e instanceof GatewayError && e.httpStatus === 402) return json({ error: "AI credits have run out." });
    if (e instanceof GatewayError && e.httpStatus === 429) return json({ error: "AI is busy, try again in a minute." });
    return json({ error: "AI could not write this right now." });
  }
});
