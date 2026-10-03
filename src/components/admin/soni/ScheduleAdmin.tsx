import { useEffect, useState } from "react";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "@/hooks/use-toast";
import { db, logActivity, Program, ScheduleEntry } from "@/lib/soniLive";

export const ScheduleAdmin = () => {
  const [programs, setPrograms] = useState<Program[]>([]);
  const [items, setItems] = useState<ScheduleEntry[]>([]);
  const today = new Date().toISOString().slice(0, 10);
  const [f, setF] = useState({ program_id: "", air_date: today, start_time: "18:00", end_time: "19:00", repeat: "once" });
  const load = async () => {
    const [p, s] = await Promise.all([db.from("tv_programs").select("*").order("title"), db.from("tv_schedule").select("*").order("air_date").order("start_time")]);
    setPrograms(p.data ?? []); setItems(s.data ?? []);
  };
  useEffect(() => { load(); }, []);
  const name = (id: string) => programs.find((p) => p.id === id)?.title ?? "—";

  const add = async () => {
    if (!f.program_id) return toast({ title: "Choose a program", variant: "destructive" });
    if (f.start_time === f.end_time) return toast({ title: "Start and end time must differ", variant: "destructive" });
    const { error } = await db.from("tv_schedule").insert(f);
    if (error) return toast({ title: "Could not add", description: error.message, variant: "destructive" });
    await logActivity("Scheduled Program", "tv_schedule", null, { program: name(f.program_id) }); load();
  };
  const del = async (id: string) => { await db.from("tv_schedule").delete().eq("id", id); load(); };

  return (
    <div className="space-y-4">
      <div className="grid gap-3 md:grid-cols-6 items-end rounded-xl border border-border p-4">
        <label className="text-sm md:col-span-2">Program<select className="w-full h-10 rounded-md border border-input bg-background px-2" value={f.program_id} onChange={(e) => setF({ ...f, program_id: e.target.value })}><option value="">Select…</option>{programs.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}</select></label>
        <label className="text-sm">Date<Input type="date" value={f.air_date} onChange={(e) => setF({ ...f, air_date: e.target.value })} /></label>
        <label className="text-sm">Start<Input type="time" value={f.start_time} onChange={(e) => setF({ ...f, start_time: e.target.value })} /></label>
        <label className="text-sm">End<Input type="time" value={f.end_time} onChange={(e) => setF({ ...f, end_time: e.target.value })} /></label>
        <label className="text-sm">Repeat<select className="w-full h-10 rounded-md border border-input bg-background px-2" value={f.repeat} onChange={(e) => setF({ ...f, repeat: e.target.value })}><option value="once">Once</option><option value="daily">Daily</option><option value="weekly">Weekly</option></select></label>
        <Button onClick={add} className="md:col-span-6">Add to Schedule</Button>
      </div>
      <div className="rounded-xl border border-border divide-y divide-border">
        {items.map((s) => (
          <div key={s.id} className="flex items-center gap-3 p-3 text-sm">
            <span className="w-28 text-muted-foreground">{s.air_date}</span>
            <span className="w-28 text-muted-foreground">{s.start_time.slice(0, 5)}–{s.end_time.slice(0, 5)}</span>
            <span className="flex-1 font-medium text-foreground truncate">{name(s.program_id)}</span>
            <span className="text-xs uppercase text-primary">{s.repeat}</span>
            <Button size="icon" variant="ghost" onClick={() => del(s.id)} aria-label="Delete"><Trash2 className="w-4 h-4 text-destructive" /></Button>
          </div>
        ))}
        {!items.length && <p className="p-4 text-sm text-muted-foreground">Nothing scheduled.</p>}
      </div>
    </div>
  );
};
