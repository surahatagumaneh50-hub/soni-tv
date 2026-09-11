import { useRef, useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { UploadCloud, X, Film, Image as ImageIcon } from 'lucide-react';

const TEN_YEARS = 60 * 60 * 24 * 365 * 10;

type Kind = 'video' | 'short';

interface Props {
  kind: Kind;
  channelId: string;
  channelName: string;
  userId: string;
  onPublished: () => void;
}

export const UploadStudio = ({ kind, channelId, channelName, userId, onPublished }: Props) => {
  const isShort = kind === 'short';
  const videoInput = useRef<HTMLInputElement>(null);
  const thumbInput = useRef<HTMLInputElement>(null);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState(isShort ? 'Shorts' : 'Community');
  const [tags, setTags] = useState<string[]>([]);
  const [tagDraft, setTagDraft] = useState('');
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [thumbFile, setThumbFile] = useState<File | null>(null);
  const [thumbPreview, setThumbPreview] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const [busy, setBusy] = useState(false);

  const addTag = () => {
    const t = tagDraft.trim().replace(/^#/, '');
    if (!t) return;
    if (tags.length >= 10) { toast.error('Up to 10 tags'); return; }
    if (!tags.includes(t)) setTags([...tags, t]);
    setTagDraft('');
  };

  const pickThumb = (file: File | null) => {
    setThumbFile(file);
    setThumbPreview(file ? URL.createObjectURL(file) : null);
  };

  const uploadFile = async (file: File, folder: string) => {
    const ext = file.name.split('.').pop() || 'bin';
    const path = `${userId}/${folder}/${crypto.randomUUID()}.${ext}`;
    const { error } = await supabase.storage.from('channel-media').upload(path, file, {
      cacheControl: '3600',
      upsert: false,
    });
    if (error) throw error;
    const { data, error: signErr } = await supabase.storage
      .from('channel-media')
      .createSignedUrl(path, TEN_YEARS);
    if (signErr || !data) throw signErr || new Error('Could not link file');
    return data.signedUrl;
  };

  const reset = () => {
    setTitle(''); setDescription(''); setTags([]); setTagDraft('');
    setVideoFile(null); pickThumb(null); setProgress(0);
    if (videoInput.current) videoInput.current.value = '';
    if (thumbInput.current) thumbInput.current.value = '';
  };

  const publish = async () => {
    if (!title.trim()) { toast.error('Add a title'); return; }
    if (!videoFile) { toast.error('Choose a video file'); return; }
    setBusy(true);
    try {
      setProgress(20);
      const videoUrl = await uploadFile(videoFile, isShort ? 'shorts' : 'videos');
      setProgress(65);
      const thumbUrl = thumbFile ? await uploadFile(thumbFile, 'thumbnails') : null;
      setProgress(85);

      const { error } = isShort
        ? await supabase.from('shorts').insert([{
            title: title.trim(),
            description: description.trim() || null,
            video_url: videoUrl,
            thumbnail_url: thumbUrl,
            category,
            tags,
            channel_id: channelId,
            created_by: userId,
            creator_name: channelName,
            is_visible: true,
          }])
        : await supabase.from('videos').insert([{
            title: title.trim(),
            description: description.trim() || null,
            video_url: videoUrl,
            thumbnail_url: thumbUrl,
            category,
            tags,
            channel_id: channelId,
            created_by: userId,
            status: 'published',
            published_at: new Date().toISOString(),
          }]);
      if (error) throw error;
      setProgress(100);
      toast.success(isShort ? 'Short published' : 'Video published');
      reset();
      onPublished();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Upload failed');
    } finally {
      setBusy(false);
      setProgress(0);
    }
  };

  return (
    <Card variant="elevated" className="p-4 space-y-4">
      <h3 className="font-semibold text-foreground flex items-center gap-2">
        <UploadCloud className="w-4 h-4 text-primary" />
        {isShort ? 'Upload a short' : 'Upload a video'}
      </h3>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label>{isShort ? 'Vertical video file' : 'Video file'}</Label>
          <label className="flex flex-col items-center justify-center gap-2 border-2 border-dashed border-border rounded-lg p-6 cursor-pointer hover:border-primary transition-colors text-center">
            <Film className="w-6 h-6 text-muted-foreground" />
            <span className="text-sm text-muted-foreground break-all">
              {videoFile ? videoFile.name : 'Tap to select a video'}
            </span>
            <input
              ref={videoInput}
              type="file"
              accept="video/*"
              className="hidden"
              onChange={(e) => setVideoFile(e.target.files?.[0] ?? null)}
            />
          </label>
        </div>

        <div className="space-y-2">
          <Label>Thumbnail (optional)</Label>
          <label className="flex flex-col items-center justify-center gap-2 border-2 border-dashed border-border rounded-lg p-3 cursor-pointer hover:border-primary transition-colors text-center min-h-[7.5rem]">
            {thumbPreview ? (
              <img src={thumbPreview} alt="Thumbnail preview" className="max-h-24 rounded object-cover" />
            ) : (
              <>
                <ImageIcon className="w-6 h-6 text-muted-foreground" />
                <span className="text-sm text-muted-foreground">Tap to select an image</span>
              </>
            )}
            <input
              ref={thumbInput}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => pickThumb(e.target.files?.[0] ?? null)}
            />
          </label>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor={`${kind}-title`}>Title</Label>
        <Input id={`${kind}-title`} maxLength={120} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Give it a clear title" />
      </div>

      <div className="space-y-2">
        <Label htmlFor={`${kind}-desc`}>Description</Label>
        <Textarea id={`${kind}-desc`} rows={3} maxLength={2000} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Tell viewers about this upload" />
      </div>

      <div className="space-y-2">
        <Label htmlFor={`${kind}-cat`}>Category</Label>
        <Input id={`${kind}-cat`} value={category} onChange={(e) => setCategory(e.target.value)} />
      </div>

      <div className="space-y-2">
        <Label htmlFor={`${kind}-tags`}>Tags</Label>
        <div className="flex gap-2">
          <Input
            id={`${kind}-tags`}
            value={tagDraft}
            placeholder="Add a tag and press Enter"
            onChange={(e) => setTagDraft(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); addTag(); } }}
          />
          <Button type="button" variant="outline" onClick={addTag}>Add</Button>
        </div>
        {tags.length > 0 && (
          <div className="flex flex-wrap gap-2 pt-1">
            {tags.map((t) => (
              <Badge key={t} variant="secondary" className="gap-1">
                #{t}
                <button type="button" onClick={() => setTags(tags.filter((x) => x !== t))} aria-label={`Remove tag ${t}`}>
                  <X className="w-3 h-3" />
                </button>
              </Badge>
            ))}
          </div>
        )}
      </div>

      {busy && <Progress value={progress} />}

      <div className="flex gap-2">
        <Button onClick={publish} disabled={busy}>{busy ? 'Publishing...' : 'Publish'}</Button>
        <Button variant="ghost" onClick={reset} disabled={busy}>Clear</Button>
      </div>
    </Card>
  );
};
