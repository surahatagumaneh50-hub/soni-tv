import { useRef, useState } from "react";
import { Loader2, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";

/** Paste an image link or upload a picture from the device. */
export const ImageField = ({ value, onChange, placeholder = "Image URL" }: { value: string; onChange: (v: string) => void; placeholder?: string }) => {
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const upload = async (f: File) => {
    if (!f.type.startsWith("image/")) return toast({ title: "Please choose an image file", variant: "destructive" });
    if (f.size > 8 * 1024 * 1024) return toast({ title: "Image must be under 8 MB", variant: "destructive" });
    setBusy(true);
    const path = `tv/${crypto.randomUUID()}.${f.name.split(".").pop() || "jpg"}`;
    const { error } = await supabase.storage.from("ad-banners").upload(path, f, { contentType: f.type });
    setBusy(false);
    if (error) return toast({ title: "Upload failed", description: error.message, variant: "destructive" });
    onChange(supabase.storage.from("ad-banners").getPublicUrl(path).data.publicUrl);
  };
  return (
    <div className="flex gap-2 items-center">
      {value && <img src={value} alt="" className="w-12 h-12 rounded object-cover border border-border shrink-0" />}
      <Input placeholder={placeholder} value={value} onChange={(e) => onChange(e.target.value)} />
      <input ref={ref} type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) upload(f); e.target.value = ""; }} />
      <Button type="button" variant="outline" size="sm" onClick={() => ref.current?.click()} disabled={busy}>
        {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}<span className="ml-1">Upload</span>
      </Button>
    </div>
  );
};
