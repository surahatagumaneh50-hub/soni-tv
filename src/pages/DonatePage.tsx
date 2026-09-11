import { useState } from "react";
import { Header } from "@/components/Header";
import { BottomNav } from "@/components/BottomNav";
import { useAuth } from "@/hooks/useAuth";
import { Heart, ArrowLeft, Loader2, Shield, CreditCard } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

const DONATION_AMOUNTS = [
  { value: 200, label: "€2" },
  { value: 500, label: "€5" },
  { value: 1000, label: "€10" },
  { value: 2000, label: "€20" },
  { value: 5000, label: "€50" },
];

const DonatePage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [selectedAmount, setSelectedAmount] = useState<number | null>(1000);
  const [customAmount, setCustomAmount] = useState("");
  const [isCustom, setIsCustom] = useState(false);
  const [loading, setLoading] = useState(false);

  const getAmountCents = () => {
    if (isCustom) {
      const parsed = parseFloat(customAmount);
      if (isNaN(parsed) || parsed < 1) return null;
      return Math.round(parsed * 100);
    }
    return selectedAmount;
  };

  const handleDonate = async () => {
    const amountCents = getAmountCents();
    if (!amountCents) {
      toast.error("Please enter a valid amount (minimum €1)");
      return;
    }

    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("create-donation", {
        body: { amount_cents: amountCents },
      });

      if (error) throw error;
      if (data?.url) {
        window.open(data.url, "_blank");
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to start donation");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background pb-24">
      <Header />

      <main className="pt-20 px-4 max-w-lg mx-auto">
        {/* Back button */}
        <div className="flex items-center gap-3 mb-6">
          <button
            onClick={() => navigate(-1)}
            className="p-2 rounded-full hover:bg-muted transition-colors"
          >
            <ArrowLeft className="w-5 h-5 text-foreground" />
          </button>
          <h1 className="text-xl font-bold text-foreground">Support SONI TV</h1>
        </div>

        {/* Hero */}
        <div className="text-center py-6">
          <div className="w-20 h-20 rounded-full bg-gradient-to-br from-destructive/80 to-primary flex items-center justify-center mx-auto mb-4 shadow-lg shadow-destructive/20">
            <Heart className="w-10 h-10 text-white fill-white" />
          </div>
          <h2 className="text-2xl font-extrabold text-foreground">
            Support <span className="text-primary">Soninke Culture</span>
          </h2>
          <p className="text-muted-foreground mt-2 max-w-xs mx-auto">
            Your donation helps us provide Islamic lessons, Soninke music, language learning, and community news. Thank you for supporting the Soninke community.
          </p>
        </div>

        {/* Impact section */}
        <div className="grid grid-cols-3 gap-3 mb-8">
          {[
            { emoji: "🎥", label: "New Content" },
            { emoji: "🌍", label: "Global Reach" },
            { emoji: "📚", label: "Culture" },
          ].map((item) => (
            <div
              key={item.label}
              className="flex flex-col items-center p-3 rounded-xl bg-muted/50 border border-border"
            >
              <span className="text-2xl mb-1">{item.emoji}</span>
              <span className="text-xs font-medium text-muted-foreground">{item.label}</span>
            </div>
          ))}
        </div>

        {/* Donation Amounts */}
        <h3 className="font-semibold text-foreground mb-3">Choose an amount</h3>
        <div className="grid grid-cols-3 gap-3 mb-4">
          {DONATION_AMOUNTS.map((amt) => (
            <button
              key={amt.value}
              onClick={() => {
                setSelectedAmount(amt.value);
                setIsCustom(false);
                setCustomAmount("");
              }}
              className={`p-4 rounded-2xl border-2 text-center font-bold text-lg transition-all ${
                !isCustom && selectedAmount === amt.value
                  ? "border-primary bg-primary/10 text-primary shadow-lg shadow-primary/10"
                  : "border-border bg-card text-foreground hover:border-muted-foreground/30"
              }`}
            >
              {amt.label}
            </button>
          ))}
          <button
            onClick={() => {
              setIsCustom(true);
              setSelectedAmount(null);
            }}
            className={`p-4 rounded-2xl border-2 text-center font-bold transition-all ${
              isCustom
                ? "border-primary bg-primary/10 text-primary shadow-lg shadow-primary/10"
                : "border-border bg-card text-foreground hover:border-muted-foreground/30"
            }`}
          >
            Other
          </button>
        </div>

        {/* Custom amount input */}
        {isCustom && (
          <div className="mb-6">
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-lg font-bold text-muted-foreground">€</span>
              <Input
                type="number"
                min="1"
                step="0.01"
                placeholder="Enter amount"
                value={customAmount}
                onChange={(e) => setCustomAmount(e.target.value)}
                className="pl-10 h-14 text-lg font-semibold rounded-2xl"
              />
            </div>
            <p className="text-xs text-muted-foreground mt-1">Minimum donation: €1</p>
          </div>
        )}

        {/* Donate Button */}
        <Button
          onClick={handleDonate}
          disabled={loading || (!isCustom && !selectedAmount) || (isCustom && !customAmount)}
          className="w-full h-14 text-lg font-bold gap-2 bg-gradient-to-r from-destructive/80 to-primary text-primary-foreground rounded-2xl mb-4"
        >
          {loading ? (
            <Loader2 className="w-5 h-5 animate-spin" />
          ) : (
            <Heart className="w-5 h-5" />
          )}
          {loading
            ? "Processing..."
            : `Donate ${
                isCustom
                  ? customAmount ? `€${customAmount}` : ""
                  : selectedAmount ? `€${(selectedAmount / 100).toFixed(0)}` : ""
              }`}
        </Button>

        {/* Security badges */}
        <div className="flex items-center justify-center gap-4 mb-8">
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Shield className="w-4 h-4" />
            Secure Payment
          </div>
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <CreditCard className="w-4 h-4" />
            Powered by Stripe
          </div>
        </div>

        {!user && (
          <div className="rounded-2xl border border-border bg-card p-4 text-center mb-6">
            <p className="text-sm text-muted-foreground">
              <button onClick={() => navigate("/auth")} className="text-primary font-medium underline">
                Sign in
              </button>{" "}
              to receive a donor badge on your profile!
            </p>
          </div>
        )}

        {/* Thank you note */}
        <div className="rounded-xl bg-primary/5 border border-primary/20 p-4 text-center">
          <p className="text-sm text-foreground font-medium">
            🙏 Aniché — Thank you for supporting the Soninke community
          </p>
        </div>
      </main>

      <BottomNav />
    </div>
  );
};

export default DonatePage;
