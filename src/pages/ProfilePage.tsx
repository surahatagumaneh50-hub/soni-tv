import { Header } from "@/components/Header";
import { BottomNav } from "@/components/BottomNav";
import { useAuth } from "@/hooks/useAuth";
import { useWatchHistory } from "@/hooks/useWatchHistory";
import { useFavorites } from "@/hooks/useFavorites";
import { useCreator } from "@/hooks/useCreator";
import { 
  User, Settings, Heart, Clock, Download, 
  LogOut, ChevronRight, Bell, GraduationCap, Tv
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";

const ProfilePage = () => {
  const navigate = useNavigate();
  const { user, profile, signOut, loading } = useAuth();
  const { history } = useWatchHistory();
  const { favorites } = useFavorites();

  const handleSignOut = async () => {
    await signOut();
    toast.success("Signed out successfully");
  };

  const { isCreator } = useCreator();

  const menuItems = [
    ...(isCreator ? [{ icon: Tv, label: "My Channel", path: "/my-channel" }] : []),
    { icon: GraduationCap, label: "My Courses", path: "/my-courses" },
    { icon: Heart, label: "My Favorites", count: favorites.length, path: "/favorites" },
    { icon: Clock, label: "Watch History", count: history.length, path: "/history" },
    { icon: Download, label: "Downloads", count: 0, path: "/downloads" },
    { icon: Bell, label: "Notifications", badge: true, path: "/notifications" },
    { icon: Settings, label: "Settings", path: "/settings" },
  ];

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-pulse text-primary">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-24">
      <Header />
      
      <main className="pt-20 px-4">
        {/* Profile Header */}
        <div className="flex flex-col items-center py-6">
          <div className="w-24 h-24 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center shadow-lg shadow-primary/30">
            {profile?.avatar_url ? (
              <img 
                src={profile.avatar_url} 
                alt="Profile" 
                className="w-full h-full rounded-full object-cover"
              />
            ) : (
              <User className="w-12 h-12 text-primary-foreground" />
            )}
          </div>
          
          {user ? (
            <>
              <h1 className="text-xl font-bold text-foreground mt-4">
                {profile?.display_name || user.email?.split('@')[0] || 'User'}
              </h1>
              <p className="text-sm text-muted-foreground">{user.email}</p>
              <div className="flex items-center gap-2 mt-2">
                {profile?.is_donor ? (
                  <span className="px-2 py-0.5 bg-destructive/20 text-destructive text-xs rounded-full flex items-center gap-1">
                    <Heart className="w-3 h-3 fill-current" /> Donor
                  </span>
                ) : (
                  <span className="px-2 py-0.5 bg-primary/20 text-primary text-xs rounded-full">
                    Free Account
                  </span>
                )}
              </div>
            </>
          ) : (
            <>
              <h1 className="text-xl font-bold text-foreground mt-4">Guest User</h1>
              <p className="text-sm text-muted-foreground">Sign in to sync your data</p>
              <Button 
                variant="hero" 
                size="lg" 
                className="mt-4 w-full max-w-xs"
                onClick={() => navigate('/auth')}
              >
                Sign In / Create Account
              </Button>
            </>
          )}
        </div>

        {/* Donate Banner */}
        <div className="rounded-2xl overflow-hidden bg-gradient-to-r from-destructive/10 via-primary/10 to-accent/10 border border-primary/30 p-5 mb-6">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-xl bg-destructive/20 flex items-center justify-center flex-shrink-0">
              <Heart className="w-6 h-6 text-destructive" />
            </div>
            <div className="flex-1">
              <h3 className="font-bold text-foreground">Support SONI TV</h3>
              <p className="text-sm text-muted-foreground mt-1">
                Help us preserve and share Soninke culture
              </p>
              <div className="flex gap-2 mt-3">
                <Button variant="gold" size="sm" onClick={() => navigate('/donate')}>
                  Donate Now
                </Button>
              </div>
            </div>
          </div>
        </div>

        {/* Menu Items */}
        <div className="space-y-1">
          {menuItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.label}
                onClick={() => navigate(item.path)}
                className="w-full flex items-center gap-4 p-4 rounded-xl hover:bg-muted/50 transition-colors group"
              >
                <div className="w-10 h-10 rounded-xl bg-muted flex items-center justify-center group-hover:bg-primary/10 transition-colors">
                  <Icon className="w-5 h-5 text-muted-foreground group-hover:text-primary transition-colors" />
                </div>
                <span className="flex-1 text-left font-medium text-foreground">{item.label}</span>
                {item.count !== undefined && (
                  <span className="text-sm text-muted-foreground">{item.count}</span>
                )}
                {item.badge && (
                  <span className="w-2 h-2 rounded-full bg-destructive" />
                )}
                <ChevronRight className="w-5 h-5 text-muted-foreground" />
              </button>
            );
          })}
        </div>

        {/* Sign Out */}
        {user && (
          <button 
            onClick={handleSignOut}
            className="w-full flex items-center gap-4 p-4 mt-4 rounded-xl text-destructive hover:bg-destructive/10 transition-colors"
          >
            <div className="w-10 h-10 rounded-xl bg-destructive/10 flex items-center justify-center">
              <LogOut className="w-5 h-5" />
            </div>
            <span className="font-medium">Sign Out</span>
          </button>
        )}

        {/* App Version */}
        <p className="text-center text-xs text-muted-foreground mt-8">
          SONI TV v1.0.0 • Made for Soninke people worldwide
        </p>
      </main>

      <BottomNav />
    </div>
  );
};

export default ProfilePage;
