import { Search, Bell, Heart, Settings, User, LogIn } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAdmin } from "@/hooks/useAdmin";
import { useAuth } from "@/hooks/useAuth";
import { Link, useNavigate } from "react-router-dom";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useAppLogo } from "@/hooks/useAppLogo";
import { useTheme } from "@/hooks/useTheme";
import { YouTubeHeader } from "@/components/youtube/YouTubeHeader";

export function Header() {
  const { isAdmin } = useAdmin();
  const { user, profile } = useAuth();
  const navigate = useNavigate();
  const logoUrl = useAppLogo();
  const { design } = useTheme();

  if (design === "youtube") return <YouTubeHeader />;

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-gradient-to-b from-background via-background/80 to-transparent">
      <div className="flex items-center justify-between px-4 py-3">
        {/* Logo */}
        <div className="flex items-center gap-2">
          <img src={logoUrl} alt="SONI TV" className="w-10 h-10 rounded-xl object-cover shadow-lg shadow-primary/30" />
          <div>
            <h1 className="text-lg font-extrabold text-foreground leading-none">
              SONI<span className="text-primary">TV</span>
            </h1>
            <p className="text-[10px] text-muted-foreground font-medium">Soninke Streaming</p>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-1 sm:gap-2">
          <Button variant="ghost" size="icon" className="relative" onClick={() => navigate('/search')}>
            <Search className="w-5 h-5" />
          </Button>
          <Button variant="ghost" size="icon" className="relative" onClick={() => navigate('/notifications')}>
            <Bell className="w-5 h-5" />
            <span className="absolute top-2 right-2 w-2 h-2 bg-destructive rounded-full" />
          </Button>
          {isAdmin && (
            <Button variant="ghost" size="icon" asChild>
              <Link to="/admin">
                <Settings className="w-5 h-5" />
              </Link>
            </Button>
          )}
          {user ? (
            <Button 
              variant="ghost" 
              size="icon" 
              className="relative"
              onClick={() => navigate('/profile')}
            >
              <Avatar className="w-8 h-8">
                <AvatarImage src={profile?.avatar_url || undefined} />
                <AvatarFallback className="bg-primary/20 text-primary text-sm font-medium">
                  {profile?.display_name?.[0] || user.email?.[0]?.toUpperCase() || 'U'}
                </AvatarFallback>
              </Avatar>
            </Button>
          ) : (
            <Button 
              variant="ghost" 
              size="icon"
              onClick={() => navigate('/auth')}
            >
              <LogIn className="w-5 h-5" />
            </Button>
          )}
          <Button variant="gold" size="sm" className="gap-1.5 hidden sm:flex" onClick={() => navigate('/donate')}>
            <Heart className="w-4 h-4" />
            Donate
          </Button>
        </div>
      </div>
    </header>
  );
}
