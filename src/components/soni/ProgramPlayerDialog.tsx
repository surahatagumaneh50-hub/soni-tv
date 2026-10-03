import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { HlsPlayer } from "./HlsPlayer";
import { Program } from "@/lib/soniLive";

export const ProgramPlayerDialog = ({ program, onClose }: { program: Program | null; onClose: () => void }) => (
  <Dialog open={!!program} onOpenChange={(o) => !o && onClose()}>
    <DialogContent className="max-w-4xl p-0 overflow-hidden">
      <DialogTitle className="sr-only">{program?.title}</DialogTitle>
      {program && (program.video_url ? (
        <HlsPlayer src={program.video_url} poster={program.thumbnail_url} className="aspect-video w-full" />
      ) : <div className="aspect-video flex items-center justify-center text-muted-foreground">This program has no video yet.</div>)}
      {program && <div className="p-4"><h3 className="font-bold text-foreground">{program.title}</h3><p className="text-sm text-muted-foreground mt-1">{program.description}</p></div>}
    </DialogContent>
  </Dialog>
);
