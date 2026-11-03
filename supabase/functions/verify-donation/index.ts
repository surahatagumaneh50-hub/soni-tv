import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import Stripe from "https://esm.sh/stripe@18.5.0";
import { createClient } from "npm:@supabase/supabase-js@2.57.2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { session_id } = await req.json();
    if (!session_id) throw new Error("Missing session_id");

    if (!Deno.env.get("STRIPE_SECRET_KEY")) {

      return new Response(JSON.stringify({ error: "Payments are not set up yet." }), { status: 503, headers: { ...corsHeaders, "Content-Type": "application/json" } });

    }

    const stripe = new Stripe(Deno.env.get("STRIPE_SECRET_KEY") || "", {
      apiVersion: "2025-08-27.basil",
    });

    const session = await stripe.checkout.sessions.retrieve(session_id);

    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
      { auth: { persistSession: false } }
    );

    if (session.payment_status === "paid") {
      // Update donation status
      await supabaseAdmin
        .from("donations")
        .update({
          status: "completed",
          stripe_payment_intent_id: session.payment_intent as string,
          donor_email: session.customer_details?.email || null,
          donor_name: session.customer_details?.name || null,
        })
        .eq("stripe_session_id", session_id);

      // Mark user as donor if they have an account
      const userId = session.metadata?.user_id;
      if (userId && userId !== "anonymous") {
        await supabaseAdmin
          .from("profiles")
          .update({ is_donor: true })
          .eq("id", userId);
      }

      return new Response(JSON.stringify({ 
        success: true, 
        status: "paid",
        donor_name: session.customer_details?.name,
        amount: session.amount_total,
      }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ success: false, status: session.payment_status }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    const msg = error instanceof Error ? error.message : "Unknown error";
    return new Response(JSON.stringify({ error: msg }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 500,
    });
  }
});
