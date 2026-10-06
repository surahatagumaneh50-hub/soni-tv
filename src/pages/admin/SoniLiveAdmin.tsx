import { useEffect, useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { useAdmin } from "@/hooks/useAdmin";
import { LiveControl } from "@/components/admin/soni/LiveControl";
import { ProgramsAdmin } from "@/components/admin/soni/ProgramsAdmin";
import { ScheduleAdmin } from "@/components/admin/soni/ScheduleAdmin";
import { AdsAdmin } from "@/components/admin/soni/AdsAdmin";
import { PlaylistAdmin } from "@/components/admin/soni/PlaylistAdmin";
import { CloudflareAdmin } from "@/components/admin/soni/CloudflareAdmin";
import { useLiveSettings, useProgramsAndSchedule } from "@/hooks/useSoniLive";
import { db, isAdActive, TvAd } from "@/lib/soniLive";

const Card = ({ label, value, tone = "text-foreground" }: { label: string; value: string; tone?: string }) => (
  <div className="rounded-xl border border-border bg-card p-4">
    <p className="text-xs font-bold tracking-widest text-muted-foreground">{label}</p>
    <p className={`mt-1 text-lg font-bold truncate ${tone}`}>{value}</p>
  </div>
);

const Dashboard = () => {
  const { settings } = useLiveSettings(10000);
  const { current, next } = useProgramsAndSchedule();
  const [ads, setAds] = useState(0);
  const [total, setTotal] = useState(0);
  useEffect(() => {
    db.from("tv_ads").select("*").then(({ data }: { data: TvAd[] | null }) => setAds((data ?? []).filter((a) => isAdActive(a)).length));
    db.from("tv_programs").select("id", { count: "exact", head: true }).then(({ count }: { count: number | null }) => setTotal(count ?? 0));
  }, []);
  const st = settings?.status ?? "offline";
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
      <Card label="LIVE STATUS" value={st.toUpperCase()} tone={st === "live" ? "text-destructive" : st === "error" ? "text-destructive" : "text-foreground"} />
      <Card label="CURRENT PROGRAM" value={current?.program?.title ?? "—"} />
      <Card label="NEXT PROGRAM" value={next?.program?.title ?? "—"} />
      <Card label="ACTIVE ADS" value={String(ads)} />
      <Card label="TOTAL PROGRAMS" value={String(total)} />
    </div>
  );
};

const Activity = () => {
  const [rows, setRows] = useState<{ id: string; action: string; created_at: string; details: unknown }[]>([]);
  useEffect(() => {
    db.from("activity_logs").select("*").in("entity_type", ["tv_live", "tv_program", "tv_ad", "tv_schedule", "cloudflare"]).order("created_at", { ascending: false }).limit(100)
      .then(({ data }: { data: typeof rows | null }) => setRows(data ?? []));
  }, []);
  return (
    <div className="rounded-xl border border-border divide-y divide-border">
      {rows.map((r) => (
        <div key={r.id} className="p-3 text-sm flex gap-3"><span className="w-40 text-muted-foreground shrink-0">{new Date(r.created_at).toLocaleString()}</span><span className="font-medium text-foreground">{r.action}</span><span className="text-muted-foreground truncate">{r.details ? JSON.stringify(r.details) : ""}</span></div>
      ))}
      {!rows.length && <p className="p-4 text-sm text-muted-foreground">No activity yet.</p>}
    </div>
  );
};

const ApiDocs = () => {
  const url = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/soni-live-api`;
  return (
    <div className="space-y-3 max-w-3xl text-sm">
      <p className="text-muted-foreground">Public read-only endpoint for the main Soninke TV app. No key needed beyond the public app key header.</p>
      <pre className="rounded-xl bg-card border border-border p-4 overflow-x-auto text-xs">{`GET ${url}
Header: apikey: ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}

Response:
{
  "status": "live",            // offline | starting | live | error
  "isLive": true,
  "title": "Soninke TV Live",
  "description": "...",
  "streamUrl": "https://.../video.m3u8",   // null unless live
  "thumbnailUrl": "",
  "currentProgram": { "title": "...", "start": "ISO", "end": "ISO" } | null,
  "nextProgram":    { "title": "...", "start": "ISO", "end": "ISO" } | null,
  "updatedAt": "ISO"
}`}</pre>
    </div>
  );
};

const SoniLiveAdmin = () => {
  const { roles } = useAdmin();
  const has = (...r: string[]) => roles.some((x) => r.includes(x));
  const canLive = has("super_admin", "content_admin");
  const isSuper = has("super_admin");
  return (
    <AdminLayout>
      <h1 className="text-2xl font-bold text-foreground mb-4">SONI TV LIVE</h1>
      <Tabs defaultValue="dashboard">
        <TabsList className="flex-wrap h-auto">
          <TabsTrigger value="dashboard">Dashboard</TabsTrigger>
          {canLive && <TabsTrigger value="live">Live Control</TabsTrigger>}
          {canLive && <TabsTrigger value="playlist">Playlist Channel</TabsTrigger>}
          <TabsTrigger value="programs">Programs</TabsTrigger>
          <TabsTrigger value="schedule">Schedule</TabsTrigger>
          {canLive && <TabsTrigger value="ads">Advertisements</TabsTrigger>}
          {isSuper && <TabsTrigger value="cloudflare">Cloudflare</TabsTrigger>}
          {isSuper && <TabsTrigger value="activity">Activity</TabsTrigger>}
          {isSuper && <TabsTrigger value="api">API</TabsTrigger>}
        </TabsList>
        <div className="mt-5">
          <TabsContent value="dashboard"><Dashboard /></TabsContent>
          {canLive && <TabsContent value="live"><LiveControl /></TabsContent>}
          {canLive && <TabsContent value="playlist"><PlaylistAdmin /></TabsContent>}
          <TabsContent value="programs"><ProgramsAdmin /></TabsContent>
          <TabsContent value="schedule"><ScheduleAdmin /></TabsContent>
          {canLive && <TabsContent value="ads"><AdsAdmin /></TabsContent>}
          {isSuper && <TabsContent value="cloudflare"><CloudflareAdmin /></TabsContent>}
          {isSuper && <TabsContent value="activity"><Activity /></TabsContent>}
          {isSuper && <TabsContent value="api"><ApiDocs /></TabsContent>}
        </div>
      </Tabs>
    </AdminLayout>
  );
};
export default SoniLiveAdmin;
