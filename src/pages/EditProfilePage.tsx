import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Camera, Loader2, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";

const EditProfilePage = () => {
  const navigate = useNavigate();
  const { user, profile, loading } = useAuth();
  const fileRef = useRef<HTMLInputElement>(null);
  const [form, setForm] = useState({ display_name: "", username: "", bio: "", phone: "", country: "", avatar_url: "" });
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  useEffect(() => { if (!loading && !user) navigate("/auth"); }, [loading, user, navigate]);
  useEffect(() => {
    if (profile) setForm({
      display_name: profile.display_name ?? "", username: (profile as any).username ?? "", bio: (profile as any).bio ?? "",
      phone: profile.phone ?? "", country: profile.country ?? "", avatar_url: profile.avatar_url ?? "",
    });
  }, [profile]);

  const uploadAvatar = async (f: File) => {
    if (!user) return;
    if (!f.type.startsWith("image/")) return toast.error("Please choose an image");
    if (f.size > 5 * 1024 * 1024) return toast.error("Photo must be under 5 MB");
    setUploading(true);
    const path = `${user.id}/${crypto.randomUUID()}.${f.name.split(".").pop() || "jpg"}`;
    const { error } = await supabase.storage.from("avatars").upload(path, f, { contentType: f.type, upsert: true });
    if (error) { setUploading(false); return toast.error(error.message); }
    const { data } = await supabase.storage.from("avatars").createSignedUrl(path, 60 * 60 * 24 * 365 * 5);
    setUploading(false);
    if (data?.signedUrl) setForm((p) => ({ ...p, avatar_url: data.signedUrl }));
  };

  const save = async () => {
    if (!user) return;
    const username = form.username.trim().toLowerCase();
    if (username && !/^[a-z0-9_.]{3,30}$/.test(username)) return toast.error("Username: 3–30 letters, numbers, _ or .");
    setSaving(true);
    const payload = {
      id: user.id, email: user.email, display_name: form.display_name.trim() || null, username: username || null,
      bio: form.bio.trim() || null, phone: form.phone.trim() || null, country: form.country.trim() || null, avatar_url: form.avatar_url || null,
    };
    const { error } = await supabase.from("profiles").upsert(payload as any);
    setSaving(false);
    if (error) return toast.error(error.message.includes("duplicate") ? "That username is taken" : error.message);
    toast.success("Profile saved");
    window.location.assign("/profile");
  };

  const set = (k: keyof typeof form) => (e: any) => setForm({ ...form, [k]: e.target.value });

  return (
    <div className="min-h-screen bg-background pb-10">
      <div className="flex items-center gap-3 p-4 border-b border-border">
        <button onClick={() => navigate(-1)} className="p-2 rounded-full hover:bg-muted" aria-label="Back"><ArrowLeft className="w-5 h-5" /></button>
        <h1 className="text-lg font-bold">Edit profile</h1>
      </div>
      <div className="max-w-lg mx-auto p-4 space-y-4">
        <div className="flex flex-col items-center gap-2">
          <button onClick={() => fileRef.current?.click()} className="relative w-24 h-24 rounded-full overflow-hidden bg-muted flex items-center justify-center" aria-label="Change photo">
            {form.avatar_url ? <img src={form.avatar_url} alt="" className="w-full h-full object-cover" /> : <User className="w-10 h-10 text-muted-foreground" />}
            <span className="absolute bottom-0 inset-x-0 bg-background/70 py-1 flex justify-center">{uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Camera className="w-4 h-4" />}</span>
          </button>
          <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) uploadAvatar(f); e.target.value = ""; }} />
          <span className="text-xs text-muted-foreground">Tap to change photo</span>
        </div>
        <div><Label>Name</Label><Input value={form.display_name} onChange={set("display_name")} /></div>
        <div><Label>Username</Label><Input value={form.username} onChange={set("username")} placeholder="your_name" /></div>
        <div><Label>Bio</Label><Textarea value={form.bio} onChange={set("bio")} maxLength={300} /></div>
        <div><Label>Phone</Label><Input value={form.phone} onChange={set("phone")} /></div>
        <div><Label>Country</Label><Input value={form.country} onChange={set("country")} /></div>
        <Button className="w-full" onClick={save} disabled={saving || uploading}>{saving && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}Save</Button>
      </div>
    </div>
  );
};

export default EditProfilePage;
