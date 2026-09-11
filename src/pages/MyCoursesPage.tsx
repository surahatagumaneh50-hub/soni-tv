import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, GraduationCap, CheckCircle2, Loader2, PlayCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { BottomNav } from "@/components/BottomNav";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

interface EnrolledCourse {
  courseId: string;
  title: string;
  description: string | null;
  cover_image: string | null;
  status: string;
  enrolledAt: string;
  totalLessons: number;
  completedLessons: number;
}

export default function MyCoursesPage() {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const [items, setItems] = useState<EnrolledCourse[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (authLoading) return;
    if (!user) { navigate("/auth"); return; }
    (async () => {
      setLoading(true);
      const { data: enrollments } = await supabase
        .from("course_enrollments")
        .select("course_id, status, created_at, courses(id, title, description, cover_image)")
        .eq("user_id", user.id)
        .in("status", ["paid", "free"])
        .order("created_at", { ascending: false });

      const list: EnrolledCourse[] = [];
      for (const e of (enrollments || []) as any[]) {
        if (!e.courses) continue;
        const { data: mods } = await supabase
          .from("course_modules")
          .select("id")
          .eq("course_id", e.course_id);
        const modIds = (mods || []).map((m: any) => m.id);
        let totalLessons = 0;
        if (modIds.length) {
          const { count } = await supabase
            .from("course_lessons")
            .select("id", { count: "exact", head: true })
            .in("module_id", modIds);
          totalLessons = count || 0;
        }
        const { count: completed } = await supabase
          .from("lesson_completions")
          .select("id", { count: "exact", head: true })
          .eq("user_id", user.id)
          .eq("course_id", e.course_id);
        list.push({
          courseId: e.course_id,
          title: e.courses.title,
          description: e.courses.description,
          cover_image: e.courses.cover_image,
          status: e.status,
          enrolledAt: e.created_at,
          totalLessons,
          completedLessons: completed || 0,
        });
      }
      setItems(list);
      setLoading(false);
    })();
  }, [user, authLoading, navigate]);

  return (
    <div className="min-h-screen bg-background pb-24">
      <header className="sticky top-0 z-40 bg-card/95 backdrop-blur-lg border-b border-border">
        <div className="flex items-center gap-3 px-4 py-3">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <h1 className="text-base font-semibold">My Courses</h1>
        </div>
      </header>

      <main className="px-4 pt-4 space-y-3">
        {loading ? (
          <div className="flex justify-center py-16"><Loader2 className="animate-spin text-primary" /></div>
        ) : items.length === 0 ? (
          <Card className="p-8 text-center">
            <GraduationCap className="w-12 h-12 mx-auto text-muted-foreground mb-3" />
            <p className="text-sm text-muted-foreground mb-4">You haven't enrolled in any courses yet.</p>
            <Button onClick={() => navigate("/learn-soninke")}>Browse Courses</Button>
          </Card>
        ) : (
          items.map(c => {
            const pct = c.totalLessons ? Math.round((c.completedLessons / c.totalLessons) * 100) : 0;
            const done = pct === 100 && c.totalLessons > 0;
            return (
              <Card
                key={c.courseId}
                className="p-3 cursor-pointer hover:bg-muted/40 transition-colors"
                onClick={() => navigate(`/learn-soninke/course/${c.courseId}`)}
              >
                <div className="flex gap-3">
                  <div className="w-24 h-24 rounded-lg overflow-hidden bg-muted flex-shrink-0">
                    {c.cover_image ? (
                      <img src={c.cover_image} className="w-full h-full object-cover" alt={c.title} />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-primary/20 to-accent/20">
                        <GraduationCap className="w-8 h-8 text-primary" />
                      </div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="font-semibold truncate">{c.title}</h3>
                      {done && <CheckCircle2 className="w-4 h-4 text-green-500 flex-shrink-0" />}
                    </div>
                    {c.description && (
                      <p className="text-xs text-muted-foreground line-clamp-2 mt-1">{c.description}</p>
                    )}
                    <div className="mt-2 space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-muted-foreground">
                          {c.completedLessons} / {c.totalLessons} lessons
                        </span>
                        <span className="font-medium">{pct}%</span>
                      </div>
                      <Progress value={pct} className="h-1.5" />
                    </div>
                    <Button size="sm" variant="ghost" className="mt-2 h-7 px-2 text-xs">
                      <PlayCircle className="w-3.5 h-3.5 mr-1" />
                      {done ? "Review" : c.completedLessons > 0 ? "Continue" : "Start"}
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })
        )}
      </main>

      <BottomNav />
    </div>
  );
}
