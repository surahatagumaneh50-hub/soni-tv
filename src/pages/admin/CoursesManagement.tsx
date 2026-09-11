import { useEffect, useState } from "react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Plus, Trash2, Pencil, GraduationCap, PlayCircle, Loader2, ListVideo } from "lucide-react";

interface Course {
  id: string;
  title: string;
  description: string | null;
  cover_image: string | null;
  price_cents: number;
  currency: string;
  is_free: boolean;
  is_published: boolean;
  level: string | null;
  instructor_name: string | null;
}

interface Module {
  id: string;
  course_id: string;
  title: string;
  description: string | null;
  order_index: number;
}

interface Lesson {
  id: string;
  module_id: string;
  title: string;
  description: string | null;
  video_url: string | null;
  youtube_video_id: string | null;
  duration: string | null;
  is_preview: boolean;
  order_index: number;
}

const emptyCourse: Partial<Course> = {
  title: "",
  description: "",
  cover_image: "",
  price_cents: 0,
  currency: "usd",
  is_free: true,
  is_published: false,
  level: "beginner",
  instructor_name: "",
};

export default function CoursesManagement() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [modules, setModules] = useState<Record<string, Module[]>>({});
  const [lessons, setLessons] = useState<Record<string, Lesson[]>>({});
  const [loading, setLoading] = useState(true);
  const [courseDialog, setCourseDialog] = useState<{ open: boolean; data: Partial<Course> }>({ open: false, data: emptyCourse });
  const [moduleDialog, setModuleDialog] = useState<{ open: boolean; courseId: string; data: Partial<Module> }>({ open: false, courseId: "", data: {} });
  const [lessonDialog, setLessonDialog] = useState<{ open: boolean; moduleId: string; data: Partial<Lesson> }>({ open: false, moduleId: "", data: {} });
  const [saving, setSaving] = useState(false);
  const [playlistDialog, setPlaylistDialog] = useState<{ open: boolean; moduleId: string; url: string; previewFirst: boolean }>({ open: false, moduleId: "", url: "", previewFirst: true });
  const [importing, setImporting] = useState(false);

  const importPlaylist = async () => {
    if (!playlistDialog.url.trim()) return toast.error("Enter a playlist URL");
    setImporting(true);
    const { data, error } = await supabase.functions.invoke("import-course-playlist", {
      body: {
        module_id: playlistDialog.moduleId,
        playlist_url: playlistDialog.url.trim(),
        is_preview_first: playlistDialog.previewFirst,
      },
    });
    setImporting(false);
    if (error) return toast.error(error.message);
    if ((data as any)?.error) return toast.error((data as any).error);
    toast.success(`Imported ${(data as any)?.imported || 0} lessons`);
    setPlaylistDialog({ open: false, moduleId: "", url: "", previewFirst: true });
    fetchAll();
  };

  const fetchAll = async () => {
    setLoading(true);
    const { data: c } = await supabase.from("courses").select("*").order("order_index");
    setCourses((c as Course[]) || []);
    const { data: m } = await supabase.from("course_modules").select("*").order("order_index");
    const byC: Record<string, Module[]> = {};
    (m as Module[] | null)?.forEach(x => { (byC[x.course_id] ||= []).push(x); });
    setModules(byC);
    const { data: l } = await supabase.from("course_lessons").select("*").order("order_index");
    const byM: Record<string, Lesson[]> = {};
    (l as Lesson[] | null)?.forEach(x => { (byM[x.module_id] ||= []).push(x); });
    setLessons(byM);
    setLoading(false);
  };

  useEffect(() => { fetchAll(); }, []);

  const saveCourse = async () => {
    setSaving(true);
    const d = courseDialog.data;
    const payload: any = {
      title: d.title,
      description: d.description,
      cover_image: d.cover_image,
      price_cents: d.is_free ? 0 : Math.round(Number(d.price_cents) || 0),
      currency: d.currency || "usd",
      is_free: !!d.is_free,
      is_published: !!d.is_published,
      level: d.level,
      instructor_name: d.instructor_name,
    };
    const res = d.id
      ? await supabase.from("courses").update(payload).eq("id", d.id)
      : await supabase.from("courses").insert(payload);
    setSaving(false);
    if (res.error) return toast.error(res.error.message);
    toast.success("Course saved");
    setCourseDialog({ open: false, data: emptyCourse });
    fetchAll();
  };

  const deleteCourse = async (id: string) => {
    if (!confirm("Delete this course and all its modules/lessons?")) return;
    const { error } = await supabase.from("courses").delete().eq("id", id);
    if (error) return toast.error(error.message);
    toast.success("Deleted");
    fetchAll();
  };

  const saveModule = async () => {
    setSaving(true);
    const d = moduleDialog.data;
    const payload: any = {
      course_id: moduleDialog.courseId,
      title: d.title,
      description: d.description,
      order_index: Number(d.order_index) || 0,
    };
    const res = d.id
      ? await supabase.from("course_modules").update(payload).eq("id", d.id)
      : await supabase.from("course_modules").insert(payload);
    setSaving(false);
    if (res.error) return toast.error(res.error.message);
    toast.success("Module saved");
    setModuleDialog({ open: false, courseId: "", data: {} });
    fetchAll();
  };

  const deleteModule = async (id: string) => {
    if (!confirm("Delete this module and its lessons?")) return;
    const { error } = await supabase.from("course_modules").delete().eq("id", id);
    if (error) return toast.error(error.message);
    fetchAll();
  };

  const saveLesson = async () => {
    setSaving(true);
    const d = lessonDialog.data;
    let youtube_id: string | null = d.youtube_video_id || null;
    if (d.video_url && d.video_url.includes("youtube")) {
      const m = d.video_url.match(/(?:v=|youtu\.be\/|embed\/)([\w-]{11})/);
      if (m) youtube_id = m[1];
    }
    const payload: any = {
      module_id: lessonDialog.moduleId,
      title: d.title,
      description: d.description,
      video_url: d.video_url,
      youtube_video_id: youtube_id,
      duration: d.duration,
      is_preview: !!d.is_preview,
      order_index: Number(d.order_index) || 0,
    };
    const res = d.id
      ? await supabase.from("course_lessons").update(payload).eq("id", d.id)
      : await supabase.from("course_lessons").insert(payload);
    setSaving(false);
    if (res.error) return toast.error(res.error.message);
    toast.success("Lesson saved");
    setLessonDialog({ open: false, moduleId: "", data: {} });
    fetchAll();
  };

  const deleteLesson = async (id: string) => {
    if (!confirm("Delete this lesson?")) return;
    const { error } = await supabase.from("course_lessons").delete().eq("id", id);
    if (error) return toast.error(error.message);
    fetchAll();
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <GraduationCap className="h-8 w-8 text-primary" />
            <div>
              <h1 className="text-2xl font-bold">Soninke Courses</h1>
              <p className="text-muted-foreground">Create free or paid courses with modules and lessons</p>
            </div>
          </div>
          <Button onClick={() => setCourseDialog({ open: true, data: emptyCourse })}>
            <Plus className="h-4 w-4 mr-2" /> New Course
          </Button>
        </div>

        {loading ? (
          <div className="flex justify-center py-20"><Loader2 className="animate-spin" /></div>
        ) : courses.length === 0 ? (
          <Card><CardContent className="py-16 text-center text-muted-foreground">No courses yet. Click "New Course" to add one.</CardContent></Card>
        ) : (
          <div className="space-y-4">
            {courses.map(course => (
              <Card key={course.id}>
                <CardHeader className="flex-row items-start justify-between gap-4 space-y-0">
                  <div className="flex-1">
                    <CardTitle className="flex items-center gap-2 flex-wrap">
                      {course.title}
                      {course.is_free
                        ? <span className="text-xs bg-green-500/20 text-green-600 px-2 py-0.5 rounded">FREE</span>
                        : <span className="text-xs bg-primary/20 text-primary px-2 py-0.5 rounded">{(course.price_cents / 100).toFixed(2)} {course.currency.toUpperCase()}</span>}
                      {course.is_published
                        ? <span className="text-xs bg-blue-500/20 text-blue-600 px-2 py-0.5 rounded">Published</span>
                        : <span className="text-xs bg-yellow-500/20 text-yellow-600 px-2 py-0.5 rounded">Draft</span>}
                    </CardTitle>
                    {course.description && <p className="text-sm text-muted-foreground mt-1">{course.description}</p>}
                  </div>
                  <div className="flex gap-2">
                    <Button size="sm" variant="outline" onClick={() => setCourseDialog({ open: true, data: course })}><Pencil className="h-4 w-4" /></Button>
                    <Button size="sm" variant="outline" onClick={() => deleteCourse(course.id)}><Trash2 className="h-4 w-4" /></Button>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="font-semibold text-sm">Modules</h4>
                    <Button size="sm" variant="ghost" onClick={() => setModuleDialog({ open: true, courseId: course.id, data: { order_index: (modules[course.id]?.length || 0) } })}>
                      <Plus className="h-4 w-4 mr-1" /> Add Module
                    </Button>
                  </div>
                  {(modules[course.id] || []).length === 0 ? (
                    <p className="text-sm text-muted-foreground">No modules yet.</p>
                  ) : (
                    <Accordion type="multiple" className="w-full">
                      {(modules[course.id] || []).map(mod => (
                        <AccordionItem key={mod.id} value={mod.id}>
                          <AccordionTrigger className="hover:no-underline">
                            <div className="flex items-center justify-between w-full pr-2">
                              <span className="text-left">{mod.title}</span>
                              <span className="text-xs text-muted-foreground">{lessons[mod.id]?.length || 0} lessons</span>
                            </div>
                          </AccordionTrigger>
                          <AccordionContent className="space-y-2">
                            <div className="flex gap-2 pb-2">
                              <Button size="sm" variant="outline" onClick={() => setModuleDialog({ open: true, courseId: course.id, data: mod })}><Pencil className="h-3 w-3 mr-1" /> Edit</Button>
                              <Button size="sm" variant="outline" onClick={() => deleteModule(mod.id)}><Trash2 className="h-3 w-3 mr-1" /> Delete</Button>
                              <Button size="sm" onClick={() => setLessonDialog({ open: true, moduleId: mod.id, data: { order_index: (lessons[mod.id]?.length || 0) } })}><Plus className="h-3 w-3 mr-1" /> Lesson</Button>
                              <Button size="sm" variant="secondary" onClick={() => setPlaylistDialog({ open: true, moduleId: mod.id, url: "", previewFirst: true })}><ListVideo className="h-3 w-3 mr-1" /> Import Playlist</Button>
                            </div>
                            {(lessons[mod.id] || []).map(l => (
                              <div key={l.id} className="flex items-center justify-between gap-2 p-2 rounded bg-muted/50">
                                <div className="flex items-center gap-2 min-w-0">
                                  <PlayCircle className="h-4 w-4 text-primary flex-shrink-0" />
                                  <span className="text-sm truncate">{l.title}</span>
                                  {l.is_preview && <span className="text-[10px] bg-green-500/20 text-green-600 px-1.5 py-0.5 rounded">PREVIEW</span>}
                                </div>
                                <div className="flex gap-1">
                                  <Button size="icon" variant="ghost" onClick={() => setLessonDialog({ open: true, moduleId: mod.id, data: l })}><Pencil className="h-3 w-3" /></Button>
                                  <Button size="icon" variant="ghost" onClick={() => deleteLesson(l.id)}><Trash2 className="h-3 w-3" /></Button>
                                </div>
                              </div>
                            ))}
                          </AccordionContent>
                        </AccordionItem>
                      ))}
                    </Accordion>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Course dialog */}
      <Dialog open={courseDialog.open} onOpenChange={o => setCourseDialog(s => ({ ...s, open: o }))}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{courseDialog.data.id ? "Edit Course" : "New Course"}</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div><Label>Title</Label><Input value={courseDialog.data.title || ""} onChange={e => setCourseDialog(s => ({ ...s, data: { ...s.data, title: e.target.value } }))} /></div>
            <div><Label>Description</Label><Textarea value={courseDialog.data.description || ""} onChange={e => setCourseDialog(s => ({ ...s, data: { ...s.data, description: e.target.value } }))} /></div>
            <div><Label>Cover Image URL</Label><Input value={courseDialog.data.cover_image || ""} onChange={e => setCourseDialog(s => ({ ...s, data: { ...s.data, cover_image: e.target.value } }))} /></div>
            <div className="grid grid-cols-2 gap-2">
              <div><Label>Level</Label><Input value={courseDialog.data.level || ""} onChange={e => setCourseDialog(s => ({ ...s, data: { ...s.data, level: e.target.value } }))} placeholder="beginner" /></div>
              <div><Label>Instructor</Label><Input value={courseDialog.data.instructor_name || ""} onChange={e => setCourseDialog(s => ({ ...s, data: { ...s.data, instructor_name: e.target.value } }))} /></div>
            </div>
            <div className="flex items-center justify-between p-3 border rounded">
              <Label>Free course</Label>
              <Switch checked={!!courseDialog.data.is_free} onCheckedChange={v => setCourseDialog(s => ({ ...s, data: { ...s.data, is_free: v } }))} />
            </div>
            {!courseDialog.data.is_free && (
              <div className="grid grid-cols-2 gap-2">
                <div><Label>Price (in cents)</Label><Input type="number" value={courseDialog.data.price_cents ?? 0} onChange={e => setCourseDialog(s => ({ ...s, data: { ...s.data, price_cents: Number(e.target.value) } }))} placeholder="999 = $9.99" /></div>
                <div><Label>Currency</Label><Input value={courseDialog.data.currency || "usd"} onChange={e => setCourseDialog(s => ({ ...s, data: { ...s.data, currency: e.target.value.toLowerCase() } }))} /></div>
              </div>
            )}
            <div className="flex items-center justify-between p-3 border rounded">
              <Label>Published</Label>
              <Switch checked={!!courseDialog.data.is_published} onCheckedChange={v => setCourseDialog(s => ({ ...s, data: { ...s.data, is_published: v } }))} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCourseDialog({ open: false, data: emptyCourse })}>Cancel</Button>
            <Button onClick={saveCourse} disabled={saving || !courseDialog.data.title}>{saving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Module dialog */}
      <Dialog open={moduleDialog.open} onOpenChange={o => setModuleDialog(s => ({ ...s, open: o }))}>
        <DialogContent>
          <DialogHeader><DialogTitle>{moduleDialog.data.id ? "Edit Module" : "New Module"}</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div><Label>Title</Label><Input value={moduleDialog.data.title || ""} onChange={e => setModuleDialog(s => ({ ...s, data: { ...s.data, title: e.target.value } }))} /></div>
            <div><Label>Description</Label><Textarea value={moduleDialog.data.description || ""} onChange={e => setModuleDialog(s => ({ ...s, data: { ...s.data, description: e.target.value } }))} /></div>
            <div><Label>Order</Label><Input type="number" value={moduleDialog.data.order_index ?? 0} onChange={e => setModuleDialog(s => ({ ...s, data: { ...s.data, order_index: Number(e.target.value) } }))} /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setModuleDialog({ open: false, courseId: "", data: {} })}>Cancel</Button>
            <Button onClick={saveModule} disabled={saving || !moduleDialog.data.title}>{saving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Lesson dialog */}
      <Dialog open={lessonDialog.open} onOpenChange={o => setLessonDialog(s => ({ ...s, open: o }))}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{lessonDialog.data.id ? "Edit Lesson" : "New Lesson"}</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div><Label>Title</Label><Input value={lessonDialog.data.title || ""} onChange={e => setLessonDialog(s => ({ ...s, data: { ...s.data, title: e.target.value } }))} /></div>
            <div><Label>Description</Label><Textarea value={lessonDialog.data.description || ""} onChange={e => setLessonDialog(s => ({ ...s, data: { ...s.data, description: e.target.value } }))} /></div>
            <div><Label>Video URL (YouTube or direct MP4)</Label><Input value={lessonDialog.data.video_url || ""} onChange={e => setLessonDialog(s => ({ ...s, data: { ...s.data, video_url: e.target.value } }))} /></div>
            <div className="grid grid-cols-2 gap-2">
              <div><Label>Duration</Label><Input value={lessonDialog.data.duration || ""} onChange={e => setLessonDialog(s => ({ ...s, data: { ...s.data, duration: e.target.value } }))} placeholder="5:30" /></div>
              <div><Label>Order</Label><Input type="number" value={lessonDialog.data.order_index ?? 0} onChange={e => setLessonDialog(s => ({ ...s, data: { ...s.data, order_index: Number(e.target.value) } }))} /></div>
            </div>
            <div className="flex items-center justify-between p-3 border rounded">
              <div><Label>Free preview</Label><p className="text-xs text-muted-foreground">Playable without purchase</p></div>
              <Switch checked={!!lessonDialog.data.is_preview} onCheckedChange={v => setLessonDialog(s => ({ ...s, data: { ...s.data, is_preview: v } }))} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setLessonDialog({ open: false, moduleId: "", data: {} })}>Cancel</Button>
            <Button onClick={saveLesson} disabled={saving || !lessonDialog.data.title}>{saving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Playlist import dialog */}
      <Dialog open={playlistDialog.open} onOpenChange={o => setPlaylistDialog(s => ({ ...s, open: o }))}>
        <DialogContent>
          <DialogHeader><DialogTitle>Import YouTube Playlist as Lessons</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div>
              <Label>Playlist URL</Label>
              <Input
                placeholder="https://www.youtube.com/playlist?list=PL..."
                value={playlistDialog.url}
                onChange={e => setPlaylistDialog(s => ({ ...s, url: e.target.value }))}
              />
              <p className="text-xs text-muted-foreground mt-1">Every video in the playlist becomes a lesson in this module.</p>
            </div>
            <div className="flex items-center justify-between p-3 border rounded">
              <div>
                <Label>Make first lesson a free preview</Label>
                <p className="text-xs text-muted-foreground">Only applied when the module is empty</p>
              </div>
              <Switch
                checked={playlistDialog.previewFirst}
                onCheckedChange={v => setPlaylistDialog(s => ({ ...s, previewFirst: v }))}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPlaylistDialog({ open: false, moduleId: "", url: "", previewFirst: true })} disabled={importing}>Cancel</Button>
            <Button onClick={importPlaylist} disabled={importing || !playlistDialog.url.trim()}>
              {importing && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}Import
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}
