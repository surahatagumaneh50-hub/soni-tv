import { useEffect, useState } from "react";
import { ArrowLeft, GraduationCap, BookOpen, Lock, Loader2, PlayCircle } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { BottomNav } from "@/components/BottomNav";
import { supabase } from "@/integrations/supabase/client";

interface Course {
  id: string;
  title: string;
  description: string | null;
  cover_image: string | null;
  price_cents: number;
  currency: string;
  is_free: boolean;
  level: string | null;
  instructor_name: string | null;
}

export default function LearnSoninkePage() {
  const navigate = useNavigate();
  const [courses, setCourses] = useState<Course[]>([]);
  const [counts, setCounts] = useState<Record<string, { modules: number; lessons: number }>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const { data } = await supabase
        .from("courses")
        .select("*")
        .eq("is_published", true)
        .order("order_index");
      const list = (data as Course[]) || [];
      setCourses(list);

      if (list.length) {
        const { data: mods } = await supabase
          .from("course_modules")
          .select("id, course_id");
        const moduleIds = (mods || []).map((m: any) => m.id);
        const { data: less } = moduleIds.length
          ? await supabase.from("course_lessons").select("module_id").in("module_id", moduleIds)
          : { data: [] as any[] };
        const c: Record<string, { modules: number; lessons: number }> = {};
        list.forEach(cs => (c[cs.id] = { modules: 0, lessons: 0 }));
        (mods || []).forEach((m: any) => {
          if (c[m.course_id]) c[m.course_id].modules++;
        });
        const modToCourse: Record<string, string> = {};
        (mods || []).forEach((m: any) => (modToCourse[m.id] = m.course_id));
        (less || []).forEach((l: any) => {
          const cid = modToCourse[l.module_id];
          if (cid && c[cid]) c[cid].lessons++;
        });
        setCounts(c);
      }
      setLoading(false);
    })();
  }, []);

  return (
    <div className="min-h-screen bg-background pb-24">
      <header className="sticky top-0 z-40 bg-card/95 backdrop-blur-lg border-b border-border">
        <div className="flex items-center gap-3 px-4 py-3">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div className="flex items-center gap-2">
            <GraduationCap className="h-5 w-5 text-primary" />
            <h1 className="text-lg font-semibold">Learn Soninke</h1>
          </div>
        </div>
      </header>

      <main className="pt-4 px-4">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary to-accent flex items-center justify-center">
            <BookOpen className="w-6 h-6 text-primary-foreground" />
          </div>
          <div>
            <h2 className="text-xl font-bold">Soninke Courses</h2>
            <p className="text-sm text-muted-foreground">
              {courses.length} {courses.length === 1 ? "course" : "courses"} available
            </p>
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center py-20"><Loader2 className="animate-spin text-primary" /></div>
        ) : courses.length === 0 ? (
          <div className="text-center py-20">
            <div className="w-20 h-20 rounded-full bg-muted flex items-center justify-center mx-auto mb-4">
              <GraduationCap className="w-10 h-10 text-muted-foreground" />
            </div>
            <h3 className="text-lg font-semibold">No courses yet</h3>
            <p className="text-sm text-muted-foreground mt-1">Check back soon.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {courses.map((c, i) => (
              <Card
                key={c.id}
                onClick={() => navigate(`/learn-soninke/course/${c.id}`)}
                className="overflow-hidden cursor-pointer active:scale-[0.98] transition-transform animate-fade-up"
                style={{ animationDelay: `${i * 40}ms` }}
              >
                <div className="relative aspect-video bg-muted">
                  {c.cover_image ? (
                    <img src={c.cover_image} alt={c.title} className="w-full h-full object-cover" loading="lazy" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-primary/20 to-accent/20">
                      <GraduationCap className="w-12 h-12 text-primary" />
                    </div>
                  )}
                  <div className="absolute top-2 right-2">
                    {c.is_free ? (
                      <span className="text-xs font-semibold bg-green-500 text-white px-2 py-1 rounded">FREE</span>
                    ) : (
                      <span className="text-xs font-semibold bg-primary text-primary-foreground px-2 py-1 rounded flex items-center gap-1">
                        <Lock className="w-3 h-3" /> {(c.price_cents / 100).toFixed(2)} {c.currency.toUpperCase()}
                      </span>
                    )}
                  </div>
                </div>
                <div className="p-4">
                  <h3 className="font-semibold text-base">{c.title}</h3>
                  {c.description && <p className="text-sm text-muted-foreground line-clamp-2 mt-1">{c.description}</p>}
                  <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground">
                    {c.level && <span className="capitalize">{c.level}</span>}
                    {c.instructor_name && <span>· {c.instructor_name}</span>}
                    <span className="flex items-center gap-1"><PlayCircle className="w-3 h-3" />{counts[c.id]?.lessons || 0} lessons</span>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </main>

      <BottomNav />
    </div>
  );
}
