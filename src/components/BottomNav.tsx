import { Home, Film, Radio, GraduationCap, Users, MoreHorizontal, BookOpen, Music, Settings, Clapperboard } from "lucide-react";
import { useMusicSettings } from "@/hooks/useMusicSettings";
import { cn } from "@/lib/utils";
import { useLocation, useNavigate } from "react-router-dom";
import { useState, useRef, useEffect } from "react";
import { AdBanner } from "@/components/AdBanner";

const navItems = [
  { id: "home", label: "Home", icon: Home, path: "/" },
  { id: "shorts", label: "Shorts", icon: Clapperboard, path: "/shorts" },
  { id: "live", label: "Live", icon: Radio, path: "/live" },
  { id: "music", label: "Music", icon: Music, path: "/music" },
  { id: "community", label: "Community", icon: Users, path: "/community" },
];

const moreItems = [
  { id: "learn", label: "Learn Soninke", icon: GraduationCap, path: "/learn-soninke" },
  { id: "religion", label: "Religion", icon: BookOpen, path: "/religion" },
  { id: "settings", label: "Settings", icon: Settings, path: "/settings" },
];

export function BottomNav() {
  const location = useLocation();
  const navigate = useNavigate();
  const [moreOpen, setMoreOpen] = useState(false);
  const { settings: musicSettings } = useMusicSettings();
  const moreRef = useRef<HTMLDivElement>(null);

  const isActive = (path: string) => {
    if (path === "/") return location.pathname === "/";
    return location.pathname.startsWith(path);
  };

  const isMoreActive = moreItems.some((item) => isActive(item.path));

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (moreRef.current && !moreRef.current.contains(e.target as Node)) {
        setMoreOpen(false);
      }
    };
    if (moreOpen) document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [moreOpen]);

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 safe-area-bottom">
      <div className="bg-card/95 backdrop-blur-lg border-t border-border">
      <div className="flex items-center justify-around py-2 px-1.5">
        {navItems.filter((item) => item.id !== "music" || musicSettings.enabled).map((item) => {
          const Icon = item.icon;
          const active = isActive(item.path);

          return (
            <button
              key={item.id}
              onClick={() => navigate(item.path)}
              className={cn(
                "flex flex-col items-center gap-1 py-2 px-1.5 rounded-xl transition-all duration-300",
                active
                  ? "text-primary"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <div
                className={cn(
                  "relative p-2 rounded-xl transition-all duration-300",
                  active && "bg-primary/15"
                )}
              >
                <Icon
                  className={cn(
                    "w-5 h-5 transition-all",
                    active && "scale-110"
                  )}
                />
                {active && (
                  <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-primary" />
                )}
              </div>
              <span className={cn(
                "text-[10px] font-medium transition-all",
                active ? "text-primary" : "text-muted-foreground"
              )}>
                {item.label}
              </span>
            </button>
          );
        })}

        {/* More menu */}
        <div ref={moreRef} className="relative">
          <button
            onClick={() => setMoreOpen((prev) => !prev)}
            className={cn(
              "flex flex-col items-center gap-1 py-2 px-1.5 rounded-xl transition-all duration-300",
              isMoreActive || moreOpen
                ? "text-primary"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <div
              className={cn(
                "relative p-2 rounded-xl transition-all duration-300",
                (isMoreActive || moreOpen) && "bg-primary/15"
              )}
            >
              <MoreHorizontal className={cn("w-5 h-5 transition-all", (isMoreActive || moreOpen) && "scale-110")} />
              {isMoreActive && !moreOpen && (
                <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-primary" />
              )}
            </div>
            <span className={cn(
              "text-[10px] font-medium transition-all",
              isMoreActive || moreOpen ? "text-primary" : "text-muted-foreground"
            )}>
              More
            </span>
          </button>

          {moreOpen && (
            <div className="absolute bottom-full right-0 mb-2 w-48 bg-card border border-border rounded-xl shadow-xl overflow-hidden animate-in slide-in-from-bottom-2 fade-in duration-200">
              {moreItems.map((item) => {
                const Icon = item.icon;
                const active = isActive(item.path);
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      navigate(item.path);
                      setMoreOpen(false);
                    }}
                    className={cn(
                      "flex items-center gap-3 w-full px-4 py-3 text-sm font-medium transition-colors",
                      active
                        ? "text-primary bg-primary/10"
                        : "text-foreground hover:bg-muted"
                    )}
                  >
                    <Icon className="w-5 h-5" />
                    {item.label}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
      </div>
      <AdBanner />
    </nav>
  );
}
