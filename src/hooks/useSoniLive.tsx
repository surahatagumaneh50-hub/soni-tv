import { useEffect, useMemo, useState } from "react";
import { airingsFor, db, fetchLiveSettings, LiveSettings, nowNext, Program, ScheduleEntry } from "@/lib/soniLive";

export const useLiveSettings = (pollMs = 20000) => {
  const [settings, setSettings] = useState<LiveSettings | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let alive = true;
    const load = async () => { const s = await fetchLiveSettings(); if (alive) { setSettings(s); setLoading(false); } };
    load();
    const t = setInterval(load, pollMs);
    return () => { alive = false; clearInterval(t); };
  }, [pollMs]);
  return { settings, loading };
};

export const useProgramsAndSchedule = () => {
  const [programs, setPrograms] = useState<Program[]>([]);
  const [entries, setEntries] = useState<ScheduleEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    Promise.all([
      db.from("tv_programs").select("*").eq("status", "published").order("sort_order").order("created_at", { ascending: false }),
      db.from("tv_schedule").select("*"),
    ]).then(([p, s]: { data: unknown[] | null }[]) => {
      setPrograms((p.data ?? []) as Program[]);
      setEntries((s.data ?? []) as ScheduleEntry[]);
      setLoading(false);
    });
    const t = setInterval(() => setTick((x) => x + 1), 60000);
    return () => clearInterval(t);
  }, []);
  const airings = useMemo(() => airingsFor(entries, programs), [entries, programs, tick]); // eslint-disable-line react-hooks/exhaustive-deps
  const nn = useMemo(() => nowNext(airings), [airings]);
  return { programs, entries, airings, loading, ...nn };
};
