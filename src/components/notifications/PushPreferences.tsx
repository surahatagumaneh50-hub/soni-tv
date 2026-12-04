import { useEffect, useState } from "react";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { currentEndpoint, getPushPrefs, savePushPrefs, type PushPrefs } from "@/lib/webPush";

const hours = Array.from({ length: 24 }, (_, h) => h);
const label = (h: number) => `${String(h).padStart(2, "0")}:00`;

export function PushPreferences() {
  const [endpoint, setEndpoint] = useState<string | null>(null);
  const [prefs, setPrefs] = useState<PushPrefs | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    (async () => {
      const ep = await currentEndpoint();
      if (!ep) return;
      setEndpoint(ep);
      const p = await getPushPrefs(ep);
      setPrefs(p ?? { notify_live: true, notify_announcements: true, quiet_start: null, quiet_end: null, timezone: "UTC" });
    })();
  }, []);

  if (!endpoint || !prefs) return null;
  const quietOn = prefs.quiet_start != null && prefs.quiet_end != null;

  const save = async () => {
    setSaving(true);
    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
    const { error } = await savePushPrefs(endpoint, { ...prefs, timezone });
    setSaving(false);
    if (error) toast.error("Could not save your choices"); else toast.success("Notification choices saved");
  };

  const Row = ({ title, desc, checked, onChange }: { title: string; desc: string; checked: boolean; onChange: (v: boolean) => void }) => (
    <label className="flex items-center justify-between gap-3 py-2">
      <span><span className="block font-medium">{title}</span><span className="block text-xs text-muted-foreground">{desc}</span></span>
      <Switch checked={checked} onCheckedChange={onChange} aria-label={title} />
    </label>
  );

  return (
    <div className="rounded-2xl border bg-card p-4 space-y-2">
      <h3 className="font-semibold">What you receive</h3>
      <Row title="Live TV" desc="When SONI TV goes live" checked={prefs.notify_live} onChange={(v) => setPrefs({ ...prefs, notify_live: v })} />
      <Row title="Announcements" desc="News and messages from SONI TV" checked={prefs.notify_announcements} onChange={(v) => setPrefs({ ...prefs, notify_announcements: v })} />
      <h3 className="font-semibold pt-2">When you receive them</h3>
      <Row title="Quiet hours" desc="No pop-ups during these hours (your local time)" checked={quietOn}
        onChange={(v) => setPrefs({ ...prefs, quiet_start: v ? 22 : null, quiet_end: v ? 7 : null })} />
      {quietOn && (
        <div className="flex items-center gap-2 text-sm">
          <span>From</span>
          <select aria-label="Quiet from" className="rounded-md border bg-background px-2 py-1" value={prefs.quiet_start!} onChange={(e) => setPrefs({ ...prefs, quiet_start: Number(e.target.value) })}>
            {hours.map((h) => <option key={h} value={h}>{label(h)}</option>)}
          </select>
          <span>to</span>
          <select aria-label="Quiet to" className="rounded-md border bg-background px-2 py-1" value={prefs.quiet_end!} onChange={(e) => setPrefs({ ...prefs, quiet_end: Number(e.target.value) })}>
            {hours.map((h) => <option key={h} value={h}>{label(h)}</option>)}
          </select>
        </div>
      )}
      <Button onClick={save} disabled={saving} className="w-full mt-2">{saving ? "Saving…" : "Save choices"}</Button>
    </div>
  );
}
