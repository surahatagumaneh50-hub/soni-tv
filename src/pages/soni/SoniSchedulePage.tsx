import { SoniShell } from "@/components/soni/SoniShell";
import { NowNext } from "@/components/soni/NowNext";
import { useProgramsAndSchedule } from "@/hooks/useSoniLive";
import { fmtTime } from "@/lib/soniLive";

const SoniSchedulePage = () => {
  const { airings, current, next, upcoming } = useProgramsAndSchedule();
  const now = new Date();
  const future = airings.filter((a) => a.end > now);
  const byDay = new Map<string, typeof future>();
  future.forEach((a) => {
    const k = a.start.toLocaleDateString([], { weekday: "long", month: "short", day: "numeric" });
    byDay.set(k, [...(byDay.get(k) ?? []), a]);
  });
  return (
    <SoniShell title="Schedule">
      <h1 className="text-2xl font-bold text-foreground mb-4">TV Schedule</h1>
      <NowNext current={current} next={next} upcoming={upcoming} />
      <div className="mt-6 space-y-6">
        {[...byDay.entries()].map(([day, list]) => (
          <section key={day}>
            <h2 className="font-bold text-primary mb-2">{day}</h2>
            <div className="rounded-xl border border-border divide-y divide-border bg-card">
              {list.map((a, i) => {
                const live = a.start <= now && a.end > now;
                return (
                  <div key={i} className="flex items-center gap-4 p-3">
                    <span className="w-28 text-sm text-muted-foreground shrink-0">{fmtTime(a.start)} – {fmtTime(a.end)}</span>
                    <span className="font-medium text-foreground flex-1 truncate">{a.program?.title ?? "Program"}</span>
                    {live && <span className="text-xs font-bold text-accent">NOW</span>}
                  </div>
                );
              })}
            </div>
          </section>
        ))}
        {!byDay.size && <p className="text-muted-foreground">No programs scheduled yet.</p>}
      </div>
    </SoniShell>
  );
};
export default SoniSchedulePage;
