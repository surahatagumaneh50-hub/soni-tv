import { FormEvent, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Bell, Menu, Play, Plus, Search, User } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useAuth } from "@/hooks/useAuth";

interface YouTubeHeaderProps {
  onMenu?: () => void;
}

export function YouTubeHeader({ onMenu }: YouTubeHeaderProps) {
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const [query, setQuery] = useState("");

  const submitSearch = (event: FormEvent) => {
    event.preventDefault();
    const value = query.trim();
    if (value) navigate(`/search?q=${encodeURIComponent(value)}`);
  };

  return (
    <header className="fixed inset-x-0 top-0 z-50 h-14 border-b border-border/60 bg-background/95 backdrop-blur-md">
      <div className="flex h-full items-center gap-2 px-2 sm:px-4">
        {onMenu && (
          <button
            type="button"
            aria-label="Open navigation"
            onClick={onMenu}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-colors hover:bg-secondary"
          >
            <Menu className="h-5 w-5" />
          </button>
        )}

        <button
          type="button"
          onClick={() => navigate("/")}
          className="flex shrink-0 items-center gap-1.5"
          aria-label="SONI TV home"
        >
          <span className="flex h-7 w-10 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <Play className="ml-0.5 h-4 w-4 fill-current" />
          </span>
          <span className="hidden text-lg font-bold tracking-tight min-[380px]:block">SONI TV</span>
        </button>

        <form onSubmit={submitSearch} className="mx-auto hidden w-full max-w-xl md:flex">
          <label htmlFor="youtube-style-search" className="sr-only">Search SONI TV</label>
          <input
            id="youtube-style-search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search videos, music, channels and playlists"
            className="h-10 min-w-0 flex-1 rounded-l-full border border-border bg-background px-4 text-sm outline-none placeholder:text-muted-foreground focus:border-primary"
          />
          <button
            type="submit"
            aria-label="Search"
            className="flex h-10 w-16 items-center justify-center rounded-r-full border border-l-0 border-border bg-secondary transition-colors hover:bg-muted"
          >
            <Search className="h-5 w-5" />
          </button>
        </form>

        <div className="ml-auto flex shrink-0 items-center gap-0.5 sm:gap-1">
          <button
            type="button"
            aria-label="Search"
            onClick={() => navigate("/search")}
            className="flex h-10 w-10 items-center justify-center rounded-full transition-colors hover:bg-secondary md:hidden"
          >
            <Search className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={() => navigate(user ? "/my-channel/uploads" : "/auth")}
            className="hidden h-10 items-center gap-2 rounded-full bg-secondary px-4 text-sm font-medium transition-colors hover:bg-muted sm:flex"
          >
            <Plus className="h-5 w-5" /> Create
          </button>
          <button
            type="button"
            aria-label="Notifications"
            onClick={() => navigate("/notifications")}
            className="flex h-10 w-10 items-center justify-center rounded-full transition-colors hover:bg-secondary"
          >
            <Bell className="h-5 w-5" />
          </button>
          {user ? (
            <button
              type="button"
              aria-label="Your profile"
              onClick={() => navigate("/profile")}
              className="ml-1 rounded-full transition-transform hover:scale-105"
            >
              <Avatar className="h-8 w-8">
                <AvatarImage src={profile?.avatar_url || undefined} alt="Your profile" />
                <AvatarFallback className="bg-primary text-xs font-bold text-primary-foreground">
                  {profile?.display_name?.[0] || user.email?.[0]?.toUpperCase() || "U"}
                </AvatarFallback>
              </Avatar>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => navigate("/auth")}
              className="ml-1 flex h-9 items-center gap-2 rounded-full border border-border px-3 text-sm font-medium text-primary transition-colors hover:bg-secondary"
            >
              <User className="h-4 w-4" /> <span className="hidden sm:inline">Sign in</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
