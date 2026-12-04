import { Compass, Heart, Home, Tv, User } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";
import { cn } from "@/lib/utils";

const items = [
  { label: "Home", path: "/", icon: Home },
  { label: "Explore", path: "/search", icon: Compass },
  { label: "Live TV", path: "/live", icon: Tv },
  { label: "Favorites", path: "/favorites", icon: Heart },
  { label: "You", path: "/profile", icon: User },
];

export function YouTubeMobileNav() {
  const location = useLocation();
  const navigate = useNavigate();

  return (
    <nav className="safe-area-bottom fixed inset-x-0 bottom-0 z-50 border-t border-border bg-background/95 backdrop-blur-md md:hidden">
      <div className="flex h-16 items-stretch justify-around">
        {items.map(({ label, path, icon: Icon }) => {
          const active = path === "/" ? location.pathname === "/" : location.pathname.startsWith(path);
          return (
            <button
              type="button"
              key={path}
              onClick={() => navigate(path)}
              className={cn(
                "flex min-w-0 flex-1 flex-col items-center justify-center gap-1 px-1 transition-colors",
                active ? "text-foreground" : "text-muted-foreground hover:text-foreground",
              )}
            >
              <Icon className={cn("h-5 w-5", active && label === "Favorites" && "fill-current")} />
              <span className="truncate text-[10px] font-medium">{label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
