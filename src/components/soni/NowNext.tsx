import { Airing, fmtTime } from "@/lib/soniLive";

const Row = ({ label, a, tone }: { label: string; a: Airing | null; tone: string }) => (
  <div className="rounded-xl border border-border bg-card p-4">
    <p className={`text-xs font-bold tracking-widest ${tone}`}>{label}</p>
    {a ? (
      <>
        <p className="mt-1 font-semibold text-foreground">{a.program?.title ?? "Program"}</p>
        <p className="text-xs text-muted-foreground">{fmtTime(a.start)} – {fmtTime(a.end)}</p>
      </>
    ) : <p className="mt-1 text-sm text-muted-foreground">Nothing scheduled</p>}
  </div>
);

export const NowNext = ({ current, next, upcoming }: { current: Airing | null; next: Airing | null; upcoming: Airing[] }) => (
  <div className="grid gap-3 md:grid-cols-3">
    <Row label="NOW" a={current} tone="text-accent" />
    <Row label="NEXT" a={next} tone="text-primary" />
    <div className="rounded-xl border border-border bg-card p-4">
      <p className="text-xs font-bold tracking-widest text-muted-foreground">UPCOMING</p>
      {upcoming.length ? upcoming.slice(0, 3).map((u, i) => (
        <p key={i} className="mt-1 text-sm text-foreground truncate"><span className="text-muted-foreground">{fmtTime(u.start)}</span> · {u.program?.title}</p>
      )) : <p className="mt-1 text-sm text-muted-foreground">Nothing scheduled</p>}
    </div>
  </div>
);
