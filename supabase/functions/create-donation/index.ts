import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import Stripe from "https://esm.sh/stripe@18.5.0";
import { createClient } from "npm:@supabase/supabase-js@2.57.2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const DONATION_PRICES: Record<number, string> = {
  200: "price_1T8n0BRJUBsVqZRATnF2DyhK",
  500: "price_1T8n13RJUBsVqZRAu2Yh3Ley",
  1000: "price_1T8n2hRJUBsVqZRA2fcwpNrb",
  2000: "price_1T8oLhRJUBsVqZRA9ktWGoOg",
  5000: "price_1T8oNDRJUBsVqZRArGWHm4yw",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  const supabaseClient = createClient(
    Deno.env.get("SUPABASE_URL") ?? "",
    Deno.env.get("SUPABASE_ANON_KEY") ?? ""
  );

  const supabaseAdmin = createClient(
    Deno.env.get("SUPABASE_URL") ?? "",
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
    { auth: { persistSession: false } }
  );

  try {
    const { amount_cents } = await req.json();
    if (!amount_cents || amount_cents < 100) {
      throw new Error("Minimum donation is €1");
    }

    if (!Deno.env.get("STRIPE_SECRET_KEY")) {

      return new Response(JSON.stringify({ error: "Payments are not set up yet." }), { status: 503, headers: { ...corsHeaders, "Content-Type": "application/json" } });

    }

    const stripe = new Stripe(Deno.env.get("STRIPE_SECRET_KEY") || "", {
      apiVersion: "2025-08-27.basil",
    });

    // Check if user is authenticated (optional for donations)
    let user = null;
    let customerId: string | undefined;
    const authHeader = req.headers.get("Authorization");
    if (authHeader) {
      const token = authHeader.replace("Bearer ", "");
      const { data } = await supabaseClient.auth.getUser(token);
      user = data.user;

      if (user?.email) {
        const customers = await stripe.customers.list({ email: user.email, limit: 1 });
        if (customers.data.length > 0) {
          customerId = customers.data[0].id;
        }
      }
    }

    const origin = req.headers.get("origin") || "https://soninke-tv.lovable.app";
    const priceId = DONATION_PRICES[amount_cents];
    const lineItem = priceId
      ? { price: priceId, quantity: 1 }
      : {
          price_data: {
            currency: "eur",
            product_data: { name: `Soninke TV Donation - €${(amount_cents / 100).toFixed(2)}` },
            unit_amount: amount_cents,
          },
          quantity: 1,
        };

    const sessionParams: any = {
      line_items: [lineItem],
      mode: "payment",
      success_url: `${origin}/donation-success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/donate`,
      metadata: {
        user_id: user?.id || "anonymous",
        donation: "true",
      },
    };

    if (customerId) {
      sessionParams.customer = customerId;
    } else if (user?.email) {
      sessionParams.customer_email = user.email;
    }

    const session = await stripe.checkout.sessions.create(sessionParams);

    // Record pending donation
    await supabaseAdmin.from("donations").insert({
      user_id: user?.id || null,
      amount: amount_cents,
      currency: "eur",
      stripe_session_id: session.id,
      donor_email: user?.email || null,
      status: "pending",
    });

    return new Response(JSON.stringify({ url: session.url }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 200,
    });
  } catch (error) {
    const msg = error instanceof Error ? error.message : "Unknown error";
    return new Response(JSON.stringify({ error: msg }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 500,
    });
  }
});
