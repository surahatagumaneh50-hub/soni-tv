import { Header } from "@/components/Header";
import { BottomNav } from "@/components/BottomNav";
import { useAuth } from "@/hooks/useAuth";
import { Download, ArrowLeft, Wifi } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";

const DownloadsPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();

  if (!user) {
    return (
      <div className="min-h-screen bg-background pb-24">
        <Header />
        <main className="pt-20 px-4 flex flex-col items-center justify-center min-h-[60vh]">
          <Download className="w-16 h-16 text-muted-foreground mb-4" />
          <h1 className="text-xl font-bold text-foreground mb-2">Sign in to access downloads</h1>
          <p className="text-muted-foreground text-center mb-4">Download videos to watch offline</p>
          <Button variant="hero" onClick={() => navigate('/auth')}>
            Sign In
          </Button>
        </main>
        <BottomNav />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-24">
      <Header />
      
      <main className="pt-20 px-4">
        {/* Header */}
        <div className="flex items-center gap-3 mb-6">
          <button 
            onClick={() => navigate(-1)}
            className="p-2 rounded-full hover:bg-muted transition-colors"
          >
            <ArrowLeft className="w-5 h-5 text-foreground" />
          </button>
          <div>
            <h1 className="text-xl font-bold text-foreground">Downloads</h1>
            <p className="text-sm text-muted-foreground">0 videos</p>
          </div>
        </div>

        {/* Coming Soon Banner */}
        <div className="rounded-2xl overflow-hidden bg-gradient-to-r from-muted via-muted/50 to-muted border border-border p-6 mb-6">
          <div className="flex flex-col items-center text-center">
            <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mb-4">
              <Download className="w-8 h-8 text-primary" />
            </div>
            <h3 className="font-bold text-lg text-foreground mb-2">Coming Soon</h3>
            <p className="text-sm text-muted-foreground mb-4">
              Download videos to watch offline — this feature is coming soon!
            </p>
          </div>
        </div>

        {/* Empty State */}
        <div className="flex flex-col items-center justify-center py-12">
          <div className="w-20 h-20 rounded-full bg-muted flex items-center justify-center mb-4">
            <Wifi className="w-10 h-10 text-muted-foreground" />
          </div>
          <h2 className="text-lg font-semibold text-foreground mb-2">No downloads yet</h2>
          <p className="text-muted-foreground text-center max-w-xs">
            Download your favorite videos to watch them anytime, even without internet connection
          </p>
        </div>

        {/* How it works */}
        <div className="mt-8 p-4 rounded-xl bg-muted/50">
          <h3 className="font-semibold text-foreground mb-3">How to download videos</h3>
          <div className="space-y-3">
            <div className="flex items-start gap-3">
              <span className="w-6 h-6 rounded-full bg-primary text-primary-foreground text-sm font-bold flex items-center justify-center flex-shrink-0">1</span>
              <p className="text-sm text-muted-foreground">Upgrade to Premium subscription</p>
            </div>
            <div className="flex items-start gap-3">
              <span className="w-6 h-6 rounded-full bg-primary text-primary-foreground text-sm font-bold flex items-center justify-center flex-shrink-0">2</span>
              <p className="text-sm text-muted-foreground">Find a video you want to download</p>
            </div>
            <div className="flex items-start gap-3">
              <span className="w-6 h-6 rounded-full bg-primary text-primary-foreground text-sm font-bold flex items-center justify-center flex-shrink-0">3</span>
              <p className="text-sm text-muted-foreground">Tap the download button below the video</p>
            </div>
          </div>
        </div>
      </main>

      <BottomNav />
    </div>
  );
};

export default DownloadsPage;
