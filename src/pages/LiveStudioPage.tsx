import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Camera, CameraOff, Loader2, Mic, MicOff, Radio, RefreshCw, ShieldCheck, Square, Trash2, Video } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Header } from "@/components/Header";
import { BottomNav } from "@/components/BottomNav";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { validLiveTitle } from "@/lib/publicLive";

interface StudioStream {
  id: string;
  title: string;
  description: string | null;
  category: string | null;
  status: string | null;
  approval_status: string;
  stream_url: string;
  created_at: string;
}

const categories = ["Community", "Culture", "Education", "Music", "Religion", "News", "Other"];

async function functionErrorMessage(error: unknown, data: unknown, fallback: string) {
  if (data && typeof data === "object" && "error" in data && typeof data.error === "string") return data.error;
  const response = (error as { context?: Response } | null)?.context;
  if (response) {
    try {
      const body = await response.json();
      if (body && typeof body.error === "string") return body.error;
    } catch { /* Use the standard error below. */ }
  }
  return error instanceof Error ? error.message : fallback;
}

function waitForIce(pc: RTCPeerConnection) {
  if (pc.iceGatheringState === "complete") return Promise.resolve();
  return new Promise<void>((resolve) => {
    const timer = window.setTimeout(done, 8000);
    function done() {
      window.clearTimeout(timer);
      pc.removeEventListener("icegatheringstatechange", check);
      resolve();
    }
    function check() {
      if (pc.iceGatheringState === "complete") done();
    }
    pc.addEventListener("icegatheringstatechange", check);
  });
}

const LiveStudioPage = () => {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const videoRef = useRef<HTMLVideoElement>(null);
  const mediaRef = useRef<MediaStream | null>(null);
  const peerRef = useRef<RTCPeerConnection | null>(null);
  const [streams, setStreams] = useState<StudioStream[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [cameraReady, setCameraReady] = useState(false);
  const [broadcasting, setBroadcasting] = useState(false);
  const [micOn, setMicOn] = useState(true);
  const [cameraOn, setCameraOn] = useState(true);
  const [form, setForm] = useState({ title: "", description: "", category: "Community" });
  const selected = streams.find((stream) => stream.id === selectedId) ?? null;

  const loadStreams = useCallback(async () => {
    if (!user) return;
    const { data, error } = await supabase.from("live_streams").select("id,title,description,category,status,approval_status,stream_url,created_at").eq("owner_id", user.id).order("created_at", { ascending: false });
    if (error) toast.error(error.message);
    const rows = (data ?? []) as StudioStream[];
    setStreams(rows);
    setSelectedId((current) => current && rows.some((row) => row.id === current) ? current : rows[0]?.id ?? null);
    setLoading(false);
  }, [user]);

  useEffect(() => {
    if (!authLoading && !user) navigate("/auth", { replace: true });
    if (user) loadStreams();
  }, [authLoading, user, navigate, loadStreams]);

  useEffect(() => {
    if (!user || broadcasting) return;
    const timer = window.setInterval(loadStreams, 10000);
    return () => window.clearInterval(timer);
  }, [user, broadcasting, loadStreams]);

  useEffect(() => {
    if (videoRef.current && mediaRef.current) videoRef.current.srcObject = mediaRef.current;
  }, [cameraReady, selectedId]);

  const stopPublishing = useCallback(async (notify = true) => {
    peerRef.current?.close();
    peerRef.current = null;
    mediaRef.current?.getTracks().forEach((track) => track.stop());
    mediaRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    setCameraReady(false);
    setBroadcasting(false);
    if (selectedId) {
      const { error } = await supabase.functions.invoke("public-live", { body: { action: "stop", streamId: selectedId } });
      if (error && notify) toast.error(error.message);
    }
    await loadStreams();
  }, [selectedId, loadStreams]);

  useEffect(() => () => {
    peerRef.current?.close();
    mediaRef.current?.getTracks().forEach((track) => track.stop());
  }, []);

  useEffect(() => {
    if (!broadcasting || !selectedId) return;
    const heartbeat = window.setInterval(async () => {
      if (peerRef.current?.connectionState === "failed") {
        toast.error("The broadcast connection was interrupted.");
        await stopPublishing(false);
        return;
      }
      const { error } = await supabase.functions.invoke("public-live", { body: { action: "heartbeat", streamId: selectedId } });
      if (error) {
        toast.error("This broadcast was ended or is no longer approved.");
        await stopPublishing(false);
      }
    }, 30000);
    return () => window.clearInterval(heartbeat);
  }, [broadcasting, selectedId, stopPublishing]);

  const createBroadcast = async () => {
    if (!validLiveTitle(form.title)) {
      toast.error("Use a title between 3 and 100 characters.");
      return;
    }
    setBusy(true);
    const { data, error } = await supabase.functions.invoke("public-live", { body: { action: "create", ...form } });
    setBusy(false);
    if (error) {
      toast.error(await functionErrorMessage(error, data, "Could not create the broadcast."));
      return;
    }
    if ((data as { notConfigured?: boolean } | null)?.notConfigured) {
      toast.info((data as { error: string }).error);
      return;
    }
    const stream = (data as { stream?: StudioStream } | null)?.stream;
    if (stream) {
      setStreams((current) => [stream, ...current]);
      setSelectedId(stream.id);
      setForm({ title: "", description: "", category: "Community" });
      toast.success("Broadcast created. It is now waiting for admin approval.");
    }
  };

  const prepareCamera = async () => {
    setBusy(true);
    try {
      mediaRef.current?.getTracks().forEach((track) => track.stop());
      const media = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 } }, audio: true });
      mediaRef.current = media;
      if (videoRef.current) videoRef.current.srcObject = media;
      setMicOn(true);
      setCameraOn(true);
      setCameraReady(true);
    } catch (error) {
      toast.error(error instanceof Error ? `Camera unavailable: ${error.message}` : "Allow camera and microphone access to go live.");
    } finally {
      setBusy(false);
    }
  };

  const startBroadcast = async () => {
    if (!selected || selected.approval_status !== "approved") return;
    setBusy(true);
    let peer: RTCPeerConnection | null = null;
    try {
      if (!mediaRef.current) throw new Error("Prepare your camera first.");
      const { data: credentialData, error: credentialError } = await supabase.functions.invoke("public-live", { body: { action: "credentials", streamId: selected.id } });
      if (credentialError || !credentialData?.whipUrl) throw new Error(credentialData?.error || credentialError?.message || "Could not retrieve broadcast access.");

      peer = new RTCPeerConnection();
      peerRef.current = peer;
      mediaRef.current.getTracks().forEach((track) => peer!.addTrack(track, mediaRef.current!));
      await peer.setLocalDescription(await peer.createOffer());
      await waitForIce(peer);
      const response = await fetch(credentialData.whipUrl, { method: "POST", headers: { "Content-Type": "application/sdp" }, body: peer.localDescription?.sdp });
      if (!response.ok) throw new Error(`Cloudflare declined the camera connection (${response.status}).`);
      await peer.setRemoteDescription({ type: "answer", sdp: await response.text() });

      const { data, error } = await supabase.functions.invoke("public-live", { body: { action: "start", streamId: selected.id } });
      if (error) throw new Error(data?.error || error.message);
      setBroadcasting(true);
      toast.success("Your camera is connected and your broadcast is LIVE.");
      await loadStreams();
    } catch (error) {
      peer?.close();
      peerRef.current = null;
      toast.error(error instanceof Error ? error.message : "Could not start broadcasting.");
    } finally {
      setBusy(false);
    }
  };

  const deleteBroadcast = async () => {
    if (!selected || !confirm("Delete this broadcast and its streaming access?")) return;
    setBusy(true);
    if (broadcasting) await stopPublishing(false);
    const { data, error } = await supabase.functions.invoke("public-live", { body: { action: "delete", streamId: selected.id } });
    setBusy(false);
    if (error) toast.error(await functionErrorMessage(error, data, "Could not delete the broadcast."));
    else {
      toast.success("Broadcast deleted");
      setSelectedId(null);
      await loadStreams();
    }
  };

  const toggleMic = () => {
    const next = !micOn;
    mediaRef.current?.getAudioTracks().forEach((track) => { track.enabled = next; });
    setMicOn(next);
  };
  const toggleCamera = () => {
    const next = !cameraOn;
    mediaRef.current?.getVideoTracks().forEach((track) => { track.enabled = next; });
    setCameraOn(next);
  };

  return (
    <div className="min-h-screen bg-background pb-24">
      <Header />
      <main className="mx-auto max-w-6xl px-4 pt-20">
        <button onClick={() => navigate("/live")} className="mb-4 flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" />Live TV</button>
        <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div><h1 className="text-2xl font-black">Your live studio</h1><p className="text-sm text-muted-foreground">Broadcast your camera to the SONI TV community.</p></div>
          <Button variant="outline" onClick={loadStreams}><RefreshCw className="mr-2 h-4 w-4" />Refresh status</Button>
        </div>

        <div className="grid gap-5 lg:grid-cols-[1.5fr_1fr]">
          <Card variant="elevated" className="overflow-hidden">
            <div className="relative aspect-video bg-muted">
              <video ref={videoRef} autoPlay muted playsInline className="h-full w-full object-cover" />
              {!cameraReady && <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center"><Video className="mb-3 h-12 w-12 text-muted-foreground" /><p className="font-medium">Camera preview is off</p><p className="mt-1 text-sm text-muted-foreground">Your camera stays private until you choose Go live.</p></div>}
              {broadcasting && <span className="absolute left-3 top-3 flex items-center gap-1 rounded bg-destructive px-2 py-1 text-xs font-bold text-destructive-foreground"><Radio className="h-3 w-3" />LIVE</span>}
            </div>
            <div className="p-4">
              {selected ? (
                <>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-lg font-bold">{selected.title}</h2>
                    <span className="rounded-full bg-secondary px-2 py-1 text-xs font-medium">{selected.approval_status === "approved" ? "Approved" : selected.approval_status === "rejected" ? "Not approved" : "Waiting for approval"}</span>
                  </div>
                  {selected.approval_status === "pending" && <p className="mt-3 rounded-xl border border-primary/20 bg-primary/10 p-3 text-sm"><ShieldCheck className="mr-2 inline h-4 w-4 text-primary" />An admin must approve this broadcast before you can go live publicly.</p>}
                  {selected.approval_status === "rejected" && <p className="mt-3 rounded-xl border border-destructive/20 bg-destructive/10 p-3 text-sm">This broadcast was not approved. You can delete it and create a new one.</p>}
                  <div className="mt-4 flex flex-wrap gap-2">
                    {!cameraReady ? <Button onClick={prepareCamera} disabled={busy || selected.approval_status !== "approved"}><Camera className="mr-2 h-4 w-4" />Prepare camera</Button> : !broadcasting ? <Button onClick={startBroadcast} disabled={busy || selected.approval_status !== "approved"}>{busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Radio className="mr-2 h-4 w-4" />}Go live</Button> : <Button variant="destructive" onClick={() => stopPublishing()}><Square className="mr-2 h-4 w-4" />End live</Button>}
                    {cameraReady && <><Button variant="outline" size="icon" onClick={toggleMic} aria-label={micOn ? "Mute microphone" : "Unmute microphone"}>{micOn ? <Mic className="h-4 w-4" /> : <MicOff className="h-4 w-4" />}</Button><Button variant="outline" size="icon" onClick={toggleCamera} aria-label={cameraOn ? "Turn camera off" : "Turn camera on"}>{cameraOn ? <Camera className="h-4 w-4" /> : <CameraOff className="h-4 w-4" />}</Button></>}
                    {!broadcasting && <Button variant="ghost" size="icon" onClick={deleteBroadcast} disabled={busy} aria-label="Delete broadcast"><Trash2 className="h-4 w-4 text-destructive" /></Button>}
                  </div>
                </>
              ) : <p className="text-sm text-muted-foreground">Create a broadcast to prepare your studio.</p>}
            </div>
          </Card>

          <div className="space-y-5">
            <Card variant="elevated" className="p-5">
              <h2 className="font-bold">New broadcast</h2>
              <div className="mt-4 space-y-3">
                <div><label htmlFor="live-title" className="text-sm font-medium">Title</label><Input id="live-title" value={form.title} maxLength={100} onChange={(event) => setForm({ ...form, title: event.target.value })} placeholder="What will you share live?" className="mt-1" /></div>
                <div><label htmlFor="live-description" className="text-sm font-medium">Description</label><textarea id="live-description" value={form.description} maxLength={1000} onChange={(event) => setForm({ ...form, description: event.target.value })} rows={3} className="mt-1 w-full resize-none rounded-lg border border-border bg-background px-3 py-2 text-sm" placeholder="Tell viewers what to expect" /></div>
                <div><label htmlFor="live-category" className="text-sm font-medium">Category</label><select id="live-category" value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })} className="mt-1 h-10 w-full rounded-md border border-input bg-background px-3 text-sm">{categories.map((category) => <option key={category}>{category}</option>)}</select></div>
                <Button className="w-full" onClick={createBroadcast} disabled={busy}>{busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Radio className="mr-2 h-4 w-4" />}Create broadcast</Button>
                <p className="text-xs leading-5 text-muted-foreground">Requires Cloudflare Stream and admin approval. Streaming may use Cloudflare paid minutes.</p>
              </div>
            </Card>

            {streams.length > 1 && <Card variant="elevated" className="p-5"><h2 className="mb-3 font-bold">Your broadcasts</h2><div className="space-y-2">{streams.map((stream) => <button key={stream.id} onClick={() => { if (!broadcasting) setSelectedId(stream.id); }} disabled={broadcasting} className={`w-full rounded-xl border p-3 text-left ${selectedId === stream.id ? "border-primary bg-primary/10" : "border-border"}`}><span className="block truncate text-sm font-medium">{stream.title}</span><span className="text-xs capitalize text-muted-foreground">{stream.approval_status} · {stream.status}</span></button>)}</div></Card>}
          </div>
        </div>
        {loading && <div className="py-10 text-center"><Loader2 className="mx-auto h-6 w-6 animate-spin" /></div>}
      </main>
      <BottomNav />
    </div>
  );
};

export default LiveStudioPage;
