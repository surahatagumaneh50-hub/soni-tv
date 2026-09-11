import { useEffect, useState } from "react";
import { Header } from "@/components/Header";
import { BottomNav } from "@/components/BottomNav";
import { Heart, CheckCircle, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useNavigate, useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";

const DonationSuccessPage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const sessionId = searchParams.get("session_id");
  const [verifying, setVerifying] = useState(true);
  const [donationInfo, setDonationInfo] = useState<{
    donor_name?: string;
    amount?: number;
  } | null>(null);

  useEffect(() => {
    if (sessionId) {
      supabase.functions
        .invoke("verify-donation", { body: { session_id: sessionId } })
        .then(({ data }) => {
          if (data?.success) {
            setDonationInfo({
              donor_name: data.donor_name,
              amount: data.amount,
            });
          }
        })
        .finally(() => setVerifying(false));
    } else {
      setVerifying(false);
    }
  }, [sessionId]);

  return (
    <div className="min-h-screen bg-background pb-24">
      <Header />
      <main className="pt-20 px-4 max-w-lg mx-auto flex flex-col items-center justify-center min-h-[60vh]">
        {verifying ? (
          <div className="text-center">
            <Loader2 className="w-12 h-12 animate-spin text-primary mx-auto mb-4" />
            <p className="text-muted-foreground">Verifying your donation...</p>
          </div>
        ) : (
          <div className="text-center">
            <div className="w-24 h-24 rounded-full bg-gradient-to-br from-green-500/20 to-primary/20 flex items-center justify-center mx-auto mb-6">
              <CheckCircle className="w-14 h-14 text-green-500" />
            </div>
            <h1 className="text-3xl font-extrabold text-foreground mb-2">
              Thank You! 🙏
            </h1>
            {donationInfo?.donor_name && (
              <p className="text-lg font-semibold text-primary mb-1">
                {donationInfo.donor_name}
              </p>
            )}
            {donationInfo?.amount && (
              <p className="text-2xl font-bold text-foreground mb-4">
                €{(donationInfo.amount / 100).toFixed(2)}
              </p>
            )}
            <p className="text-muted-foreground max-w-sm mx-auto mb-8">
              Your generous donation helps preserve Soninke culture and supports Islamic education, community media, and language learning for future generations.
            </p>

            <div className="rounded-xl bg-primary/5 border border-primary/20 p-4 mb-8">
              <p className="text-sm text-foreground font-medium">
                🙏 Aniché — Your support means the world to the Soninke community
              </p>
            </div>

            <div className="flex gap-3">
              <Button onClick={() => navigate("/")} variant="outline" className="flex-1 rounded-xl">
                Go Home
              </Button>
              <Button onClick={() => navigate("/donate")} className="flex-1 rounded-xl gap-2">
                <Heart className="w-4 h-4" />
                Donate Again
              </Button>
            </div>
          </div>
        )}
      </main>
      <BottomNav />
    </div>
  );
};

export default DonationSuccessPage;
