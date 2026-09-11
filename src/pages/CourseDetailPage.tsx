import { useEffect, useState } from "react";
import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, PlayCircle, Lock, CheckCircle2, Loader2, GraduationCap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { BottomNav } from "@/components/BottomNav";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";

interface Course {
  id: string; title: string; description: string | null; cover_image: string | null;
  price_cents: number; currency: string; is_free: boolean; level: string | null; instructor_name: string | null;
}
interface Module { id: string; title: string; description: string | null; order_index: number; }
interface Lesson {
  id: string; module_id: string; title: string; description: string | null;
  video_url: string | null; youtube_video_id: string | null; duration: string | null; is_preview: boolean; order_index: number;
}

export default function CourseDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [sp, setSp] = useSearchParams();
  const { user } = useAuth();

  const [course, setCourse] = useState<Course | null>(null);
  const [modules, setModules] = useState<Module[]>([]);
  const [lessons, setLessons] = useState<Record<string, Lesson[]>>({});
  const [enrolled, setEnrolled] = useState(false);
  const [loading, setLoading] = useState(true);
  const [purchasing, setPurchasing] = useState(false);
  const [activeLesson, setActiveLesson] = useState<Lesson | null>(null);
  const [completed, setCompleted] = useState<Set<string>>(new Set());

  const load = async () => {
    if (!id) return;
    setLoading(true);
    const { data: c } = await supabase.from("courses").select("*").eq("id", id).single();
    setCourse(c as Course | null);
    const { data: m } = await supabase.from("course_modules").select("*").eq("course_id", id).order("order_index");
    const mods = (m as Module[]) || [];
    setModules(mods);
    if (mods.length) {
      const { data: l } = await supabase.from("course_lessons").select("*").in("module_id", mods.map(x => x.id)).order("order_index");
      const by: Record<string, Lesson[]> = {};
      (l as Lesson[] | null)?.forEach(x => { (by[x.module_id] ||= []).push(x); });
      setLessons(by);
    }
    if (user) {
      const { data: e } = await supabase
        .from("course_enrollments")
        .select("status")
        .eq("course_id", id)
        .eq("user_id", user.id)
        .in("status", ["paid", "free"])
        .maybeSingle();
      setEnrolled(!!e);
      const { data: comps } = await supabase
        .from("lesson_completions")
        .select("lesson_id")
        .eq("user_id", user.id)
        .eq("course_id", id);
      setCompleted(new Set((comps || []).map((c: any) => c.lesson_id)));
    } else {
      setEnrolled(false);
      setCompleted(new Set());
    }
    setLoading(false);
  };

  useEffect(() => { load(); /* eslint-disable-next-line */ }, [id, user?.id]);

  // Verify payment after redirect
  useEffect(() => {
    const sid = sp.get("session_id");
    if (sp.get("paid") === "1" && sid) {
      (async () => {
        const { data, error } = await supabase.functions.invoke("verify-course-purchase", { body: { sessionId: sid } });
        if (error) toast.error("Could not verify payment");
        else if (data?.paid) { toast.success("Payment confirmed. Enjoy the course!"); load(); }
        sp.delete("paid"); sp.delete("session_id"); setSp(sp, { replace: true });
      })();
    }
    // eslint-disable-next-line
  }, []);

  const canPlay = (lesson: Lesson) => enrolled || course?.is_free || lesson.is_preview;

  const enroll = async () => {
    if (!user) { navigate("/auth"); return; }
    if (!course) return;
    setPurchasing(true);
    const { data, error } = await supabase.functions.invoke("create-course-checkout", { body: { courseId: course.id } });
    setPurchasing(false);
    if (error) return toast.error(error.message);
    if ((data as any)?.free) { toast.success("Enrolled!"); load(); return; }
    if ((data as any)?.url) window.open((data as any).url, "_blank");
  };

  const toggleComplete = async (lesson: Lesson) => {
    if (!user || !id) return;
    const isDone = completed.has(lesson.id);
    if (isDone) {
      const { error } = await supabase.from("lesson_completions").delete()
        .eq("user_id", user.id).eq("lesson_id", lesson.id);
      if (error) return toast.error("Could not update");
      const s = new Set(completed); s.delete(lesson.id); setCompleted(s);
    } else {
      const { error } = await supabase.from("lesson_completions").insert({
        user_id: user.id, lesson_id: lesson.id, course_id: id,
      });
      if (error) return toast.error("Could not update");
      setCompleted(new Set(completed).add(lesson.id));
      toast.success("Lesson completed!");
    }
  };

  const totalLessons = Object.values(lessons).reduce((n, arr) => n + arr.length, 0);
  const progressPct = totalLessons ? Math.round((completed.size / totalLessons) * 100) : 0;

  if (loading) return <div className="min-h-screen flex items-center justify-center bg-background"><Loader2 className="animate-spin text-primary" /></div>;
  if (!course) return <div className="min-h-screen flex items-center justify-center bg-background text-muted-foreground">Course not found</div>;

  return (
    <div className="min-h-screen bg-background pb-24">
      <header className="sticky top-0 z-40 bg-card/95 backdrop-blur-lg border-b border-border">
        <div className="flex items-center gap-3 px-4 py-3">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)}><ArrowLeft className="h-5 w-5" /></Button>
          <h1 className="text-base font-semibold truncate">{course.title}</h1>
        </div>
      </header>

      <main className="px-4 pt-4 space-y-4">
        {/* Player / cover */}
        <div className="aspect-video w-full bg-muted rounded-xl overflow-hidden">
          {activeLesson && canPlay(activeLesson) ? (
            activeLesson.youtube_video_id ? (
              <iframe
                src={`https://www.youtube.com/embed/${activeLesson.youtube_video_id}?autoplay=1`}
                className="w-full h-full" allow="autoplay; encrypted-media" allowFullScreen
              />
            ) : (
              <video src={activeLesson.video_url || ""} controls autoPlay controlsList="nodownload" className="w-full h-full" />
            )
          ) : course.cover_image ? (
            <img src={course.cover_image} className="w-full h-full object-cover" alt={course.title} />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-primary/20 to-accent/20">
              <GraduationCap className="w-16 h-16 text-primary" />
            </div>
          )}
        </div>

        <div>
          <div className="flex items-start justify-between gap-3 flex-wrap">
            <h2 className="text-xl font-bold">{course.title}</h2>
            {enrolled ? (
              <span className="flex items-center gap-1 text-sm text-green-600 font-medium"><CheckCircle2 className="w-4 h-4" /> Enrolled</span>
            ) : course.is_free ? (
              <span className="text-sm font-semibold bg-green-500/20 text-green-600 px-2 py-1 rounded">FREE</span>
            ) : (
              <span className="text-sm font-semibold bg-primary/20 text-primary px-2 py-1 rounded">
                {(course.price_cents / 100).toFixed(2)} {course.currency.toUpperCase()}
              </span>
            )}
          </div>
          {course.description && <p className="text-sm text-muted-foreground mt-2">{course.description}</p>}
          <div className="flex items-center gap-2 mt-2 text-xs text-muted-foreground">
            {course.level && <span className="capitalize">{course.level}</span>}
            {course.instructor_name && <span>· {course.instructor_name}</span>}
          </div>
        </div>

        {!enrolled && (
          <Button onClick={enroll} disabled={purchasing} className="w-full h-12 text-base">
            {purchasing && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
            {course.is_free ? "Enroll for Free" : `Buy for ${(course.price_cents / 100).toFixed(2)} ${course.currency.toUpperCase()}`}
          </Button>
        )}

        {enrolled && totalLessons > 0 && (
          <div className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground">Progress · {completed.size} / {totalLessons} lessons</span>
              <span className="font-medium">{progressPct}%</span>
            </div>
            <div className="h-2 bg-muted rounded-full overflow-hidden">
              <div className="h-full bg-primary transition-all" style={{ width: `${progressPct}%` }} />
            </div>
          </div>
        )}


        <Card className="p-2">
          <Accordion type="multiple" defaultValue={modules.map(m => m.id)}>
            {modules.map(mod => (
              <AccordionItem key={mod.id} value={mod.id}>
                <AccordionTrigger className="px-2 hover:no-underline">
                  <div className="text-left">
                    <div className="font-medium">{mod.title}</div>
                    <div className="text-xs text-muted-foreground">{lessons[mod.id]?.length || 0} lessons</div>
                  </div>
                </AccordionTrigger>
                <AccordionContent>
                  <div className="space-y-1">
                    {(lessons[mod.id] || []).map(l => {
                      const locked = !canPlay(l);
                      const done = completed.has(l.id);
                      return (
                        <div
                          key={l.id}
                          className={`w-full flex items-center justify-between gap-2 p-3 rounded-lg transition-colors ${activeLesson?.id === l.id ? "bg-primary/10" : "hover:bg-muted"}`}
                        >
                          <button
                            onClick={() => locked ? toast.error("Enroll to unlock this lesson") : setActiveLesson(l)}
                            className="flex items-center gap-2 min-w-0 flex-1 text-left"
                          >
                            {done ? <CheckCircle2 className="w-4 h-4 text-green-500 flex-shrink-0" /> : locked ? <Lock className="w-4 h-4 text-muted-foreground flex-shrink-0" /> : <PlayCircle className="w-4 h-4 text-primary flex-shrink-0" />}
                            <span className={`text-sm truncate ${done ? "text-muted-foreground line-through" : ""}`}>{l.title}</span>
                            {l.is_preview && !enrolled && <span className="text-[10px] bg-green-500/20 text-green-600 px-1.5 py-0.5 rounded">PREVIEW</span>}
                          </button>
                          <div className="flex items-center gap-2 flex-shrink-0">
                            {l.duration && <span className="text-xs text-muted-foreground">{l.duration}</span>}
                            {!locked && enrolled && (
                              <Button size="sm" variant={done ? "secondary" : "outline"} className="h-7 px-2 text-xs" onClick={() => toggleComplete(l)}>
                                {done ? "Done" : "Mark"}
                              </Button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                    {(lessons[mod.id] || []).length === 0 && <p className="text-sm text-muted-foreground px-3 py-2">No lessons yet.</p>}
                  </div>
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </Card>
      </main>

      <BottomNav />
    </div>
  );
}
