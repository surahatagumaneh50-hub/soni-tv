import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import Stripe from "https://esm.sh/stripe@18.5.0";
import { createClient } from "npm:@supabase/supabase-js@2.57.2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { courseId } = await req.json();
    if (!courseId) throw new Error("courseId required");

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
      { auth: { persistSession: false } }
    );

    const authHeader = req.headers.get("Authorization");
    if (!authHeader) throw new Error("Not authenticated");
    const token = authHeader.replace("Bearer ", "");
    const { data: userData, error: userErr } = await supabase.auth.getUser(token);
    if (userErr || !userData.user?.email) throw new Error("Not authenticated");
    const user = userData.user;

    const { data: course, error: courseErr } = await supabase
      .from("courses")
      .select("*")
      .eq("id", courseId)
      .single();
    if (courseErr || !course) throw new Error("Course not found");

    if (course.is_free || !course.price_cents || course.price_cents <= 0) {
      // free enrollment
      const { error: enrollErr } = await supabase.from("course_enrollments").upsert({
        user_id: user.id,
        course_id: courseId,
        status: "free",
        amount_paid: 0,
        currency: course.currency,
      }, { onConflict: "user_id,course_id" });
      if (enrollErr) throw enrollErr;
      return new Response(JSON.stringify({ free: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (!Deno.env.get("STRIPE_SECRET_KEY")) {

      return new Response(JSON.stringify({ error: "Payments are not set up yet." }), { status: 503, headers: { ...corsHeaders, "Content-Type": "application/json" } });

    }

    const stripe = new Stripe(Deno.env.get("STRIPE_SECRET_KEY") || "", {
      apiVersion: "2025-08-27.basil",
    });

    const customers = await stripe.customers.list({ email: user.email, limit: 1 });
    const customerId = customers.data[0]?.id;

    const origin = req.headers.get("origin") || "";
    const session = await stripe.checkout.sessions.create({
      customer: customerId,
      customer_email: customerId ? undefined : user.email,
      line_items: [{
        price_data: {
          currency: course.currency,
          product_data: { name: course.title, description: course.description || undefined },
          unit_amount: course.price_cents,
        },
        quantity: 1,
      }],
      mode: "payment",
      success_url: `${origin}/learn-soninke/course/${courseId}?paid=1&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/learn-soninke/course/${courseId}`,
      metadata: { course_id: courseId, user_id: user.id },
    });

    await supabase.from("course_enrollments").upsert({
      user_id: user.id,
      course_id: courseId,
      stripe_session_id: session.id,
      amount_paid: course.price_cents,
      currency: course.currency,
      status: "pending",
    }, { onConflict: "user_id,course_id" });

    return new Response(JSON.stringify({ url: session.url }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : String(e) }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
