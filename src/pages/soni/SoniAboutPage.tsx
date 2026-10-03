import { SoniShell } from "@/components/soni/SoniShell";

const SoniAboutPage = () => (
  <SoniShell title="About">
    <div className="max-w-2xl space-y-4">
      <h1 className="text-3xl font-black text-foreground">SONI TV <span className="text-accent">LIVE</span></h1>
      <p className="text-muted-foreground">by SONINKE TV — watch Soninke TV live online with news, culture, entertainment, education and live programs.</p>
      <p className="text-muted-foreground">Install it on Android: open this page in Chrome, tap the ⋮ menu, then "Add to Home screen" / "Install app". On iPhone: Safari → Share → "Add to Home Screen".</p>
    </div>
  </SoniShell>
);
export default SoniAboutPage;
