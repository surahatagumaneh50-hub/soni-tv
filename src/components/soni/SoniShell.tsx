import { ReactNode, useEffect, useState } from "react";
import { NavLink } from "react-router-dom";
import { Header } from "@/components/Header";
import { BottomNav } from "@/components/BottomNav";
import { db, isAdActive, TvAd } from "@/lib/soniLive";
import { AdSlot } from "./AdSlot";

const links = [
  { to: "/soni-live", label: "Home", end: true },
  { to: "/soni-live/watch", label: "Live" },
  { to: "/soni-live/programs", label: "Programs" },
  { to: "/soni-live/schedule", label: "Schedule" },
  { to: "/soni-live/about", label: "About" },
];

export const useTvAds = () => {
  const [ads, setAds] = useState<TvAd[]>([]);
  useEffect(() => {
    db.from("tv_ads").select("*").eq("enabled", true).then(({ data }: { data: TvAd[] | null }) =>
      setAds((data ?? []).filter((a) => isAdActive(a))));
  }, []);
  return ads;
};

export const SoniShell = ({ children, title }: { children: ReactNode; title?: string }) => {
  const ads = useTvAds();
  useEffect(() => {
    const prev = document.title;
    document.title = title ? `${title} – SONI TV LIVE` : "SONI TV LIVE – Watch Soninke TV Live";
    return () => { document.title = prev; };
  }, [title]);

  return (
    <div className="min-h-screen bg-background pb-24">
      <Header />
      <div className="pt-16">
        <AdSlot ads={ads} position="above_nav" />
        <nav className="sticky top-16 z-30 bg-background/90 backdrop-blur border-b border-border">
          <div className="max-w-7xl mx-auto px-4 flex items-center gap-1 overflow-x-auto">
            <span className="mr-3 py-3 font-black tracking-tight text-foreground whitespace-nowrap">
              SONI TV <span className="text-accent">LIVE</span>
            </span>
            {links.map((l) => (
              <NavLink key={l.to} to={l.to} end={l.end}
                className={({ isActive }) => `px-3 py-3 text-sm font-semibold whitespace-nowrap border-b-2 transition-colors ${isActive ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"}`}>
                {l.label}
              </NavLink>
            ))}
          </div>
        </nav>
        <AdSlot ads={ads} position="below_nav" />
        <main className="max-w-7xl mx-auto px-4 py-5">{children}</main>
      </div>
      <BottomNav />
    </div>
  );
};
