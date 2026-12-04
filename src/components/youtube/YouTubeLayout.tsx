import { ReactNode, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  Clock3,
  Compass,
  Download,
  Heart,
  History,
  Home,
  Music2,
  Settings,
  Tv,
  User,
  Video,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { YouTubeHeader } from "./YouTubeHeader";
import { YouTubeMobileNav } from "./YouTubeMobileNav";

const mainItems = [
  { label: "Home", path: "/", icon: Home },
  { label: "Explore", path: "/search", icon: Compass },
  { label: "Live TV", path: "/live", icon: Tv },
  { label: "Music", path: "/music", icon: Music2 },
];

const libraryItems = [
  { label: "Your channel", path: "/my-channel", icon: Video },
  { label: "History", path: "/history", icon: History },
  { label: "Favorites", path: "/favorites", icon: Heart },
  { label: "Downloads", path: "/downloads", icon: Download },
  { label: "Settings", path: "/settings", icon: Settings },
];

const railItems = [mainItems[0], mainItems[1], mainItems[2], libraryItems[2], { label: "You", path: "/profile", icon: User }];

export function YouTubeLayout({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const isActive = (path: string) => path === "/" ? location.pathname === "/" : location.pathname.startsWith(path);
  const open = (path: string) => {
    navigate(path);
    setMobileOpen(false);
  };
  const toggleMenu = () => {
    if (window.matchMedia("(min-width: 768px)").matches) setCollapsed((value) => !value);
    else setMobileOpen(true);
  };

  const navButton = ({ label, path, icon: Icon }: typeof mainItems[number], compact = false) => (
    <button
      type="button"
      key={path}
      onClick={() => open(path)}
      className={cn(
        "flex w-full items-center rounded-xl text-sm transition-colors hover:bg-secondary",
        compact ? "flex-col gap-1 px-1 py-4 text-[10px]" : "gap-5 px-4 py-2敢说.5",
        isActive(path) && "bg-secondary font-semibold",
      )}
    >
      <Icon className={cn("shrink-0", compact ? "h-5 w-5" : "h-5 w-5")} />
      <span className="truncate">{label}</span>
    </button>
  );

  return (
    <div className="min-h-screen bg-background text-foreground">
      <YouTubeHeader onMenu={toggleMenu} />

      <aside className={cn("fixed bottom-0 left-0 top-14 z-30 hidden w-20 overflow-y-auto bg-background px-1 md:block", !collapsed && "md:hidden")}>
        {railItems.map((item) => navButton(item, true))}
      </aside>

      <aside className={cn("fixed bottom-0 left-0 top-14 z-30 hidden w-60 overflow-y-auto bg-background px-3 pb-6 md:block", collapsed && "md:hidden")}>
        <div className="space-y-1 py-2">{mainItems.map((item) => navButton(item))}</div>
        <div className="my-3 border-t border-border" />
        <p className="px-4 py-2 text-sm font-semibold">Library</p>
        <div className="space-y-1">{libraryItems.map((item) => navButton(item))}</div>
        <div className="my-3 border-t border-border" />
        <div className="px-4 text-xs leading-6 text-muted-foreground">
          <button type="button" onClick={() => open("/help")} className="mr-3 hover:text-foreground">Help</button>
          <button type="button" onClick={() => open("/terms")} className="mr-3 hover:text-foreground">Terms</button>
          <button type="button" onClick={() => open("/privacy")} className="hover:text-foreground">Privacy</button>
          <p className="mt-3">SONI TV · SG GROUP</p>
        </div>
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-[70] md:hidden">
          <button type="button" aria-label="Close navigation" onClick={() => setMobileOpen(false)} className="absolute inset-0 bg-background/70 backdrop-blur-sm" />
          <aside className="relative h-full w-72 max-w-[85vw] overflow-y-auto bg-background p-3 shadow-2xl">
            <div className="mb-3 flex items-center justify-between px-2 py-1">
              <span className="text-lg font-bold">SONI TV</span>
              <button type="button" aria-label="Close navigation" onClick={() => setMobileOpen(false)} className="rounded-full p-2 hover:bg-secondary"><X className="h-5 w-5" /></button>
            </div>
            <div className="space-y-1">{mainItems.map((item) => navButton(item))}</div>
            <div className="my-3 border-t border-border" />
            <div className="space-y-1">{libraryItems.map((item) => navButton(item))}</div>
          </aside>
        </div>
      )}

      <main className={cn("min-h-screen pb-20 pt-14 transition-[padding] md:pb-8", collapsed ? "md:pl-20" : "md:pl-60")}>
        {children}
      </main>
      <YouTubeMobileNav />
    </div>
  );
}
