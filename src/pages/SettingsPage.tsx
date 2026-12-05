import { Header } from "@/components/Header";
import { BottomNav } from "@/components/BottomNav";
import { useAuth } from "@/hooks/useAuth";
import { useTheme } from "@/hooks/useTheme";
import { useLanguage, languageLabels, Language } from "@/hooks/useLanguage";
import { usePushNotifications } from "@/hooks/usePushNotifications";
import { 
  ArrowLeft, User, Bell, Globe, Moon, Shield, 
  Smartphone, HelpCircle, FileText, Mail, ChevronRight,
  Volume2, Wifi, Check, Headphones, AlertCircle
} from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { useNavigate } from "react-router-dom";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import { useMusicPrefs, backgroundUnavailableReason, type Quality } from "@/hooks/useMusicPrefs";
import { useMusicSettings } from "@/hooks/useMusicSettings";


const SettingsPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { theme, toggleTheme, design, setDesign } = useTheme();
  const { language, setLanguage, t } = useLanguage();
  const { isEnabled, isSupported, requestPermission } = usePushNotifications();
  const [showLangPicker, setShowLangPicker] = useState(false);
  const { prefs, update: updatePrefs } = useMusicPrefs();
  const { settings: musicAdmin } = useMusicSettings();
  const bgReason = backgroundUnavailableReason();
  const bgBlockedByAdmin = !musicAdmin.background_playback_enabled;

  
  const [settings, setSettings] = useState({
    pushNotifications: false,
    emailNotifications: false,
    autoplay: true,
    wifiOnly: false,
    soundEffects: true,
  });

  useEffect(() => {
    setSettings(prev => ({ ...prev, pushNotifications: isEnabled }));
  }, [isEnabled]);

  const handleToggle = async (key: keyof typeof settings) => {
    if (key === 'pushNotifications') {
      if (!isSupported) {
        toast.error(t('notSupported'));
        return;
      }
      if (!isEnabled) {
        const granted = await requestPermission();
        setSettings(prev => ({ ...prev, pushNotifications: granted }));
      } else {
        toast.info(t('disableNotifBrowser'));
      }
      return;
    }
    
    setSettings(prev => {
      const newSettings = { ...prev, [key]: !prev[key] };
      toast.success(`${key.replace(/([A-Z])/g, ' $1').trim()} ${newSettings[key] ? t('enabled') : t('disabled')}`);
      return newSettings;
    });
  };

  const handleDarkModeToggle = () => {
    toggleTheme();
    toast.success(`${t('darkMode')} ${theme === 'dark' ? t('disabled') : t('enabled')}`);
  };

  const handleLanguageChange = (lang: Language) => {
    setLanguage(lang);
    setShowLangPicker(false);
    toast.success(`${languageLabels[lang]}`);
  };

  const settingsSections = [
    {
      title: t("account"),
      items: [
        { icon: User, label: t("editProfile"), action: () => navigate('/profile/edit'), chevron: true },
        { icon: Mail, label: t("email"), value: user?.email || t('notSignedIn'), chevron: false },
      ]
    },
    {
      title: t("notifications"),
      items: [
        { icon: Bell, label: t("pushNotifications"), toggle: 'pushNotifications' as const },
        { icon: Mail, label: t("emailNotifications"), toggle: 'emailNotifications' as const },
      ]
    },
    {
      title: t("playback"),
      items: [
        { icon: Smartphone, label: t("autoplayVideos"), toggle: 'autoplay' as const },
        { icon: Wifi, label: t("downloadWifiOnly"), toggle: 'wifiOnly' as const },
        { icon: Volume2, label: t("soundEffects"), toggle: 'soundEffects' as const },
      ]
    },
    {
      title: t("appearance"),
      items: [
        { icon: Moon, label: t("darkMode"), darkToggle: true },
        { icon: Globe, label: t("language"), value: languageLabels[language], action: () => setShowLangPicker(true), chevron: true },
      ]
    },
    {
      title: t("support"),
      items: [
        { icon: HelpCircle, label: t("helpCenter"), action: () => navigate('/help'), chevron: true },
        { icon: FileText, label: t("termsOfService"), action: () => navigate('/terms'), chevron: true },
        { icon: Shield, label: t("privacyPolicy"), action: () => navigate('/privacy'), chevron: true },
      ]
    },
  ];

  return (
    <div className="min-h-screen bg-background pb-24">
      <Header />
      
      <main className="pt-20 px-4">
        <div className="flex items-center gap-3 mb-6">
          <button onClick={() => navigate(-1)} className="p-2 rounded-full hover:bg-muted transition-colors">
            <ArrowLeft className="w-5 h-5 text-foreground" />
          </button>
          <h1 className="text-xl font-bold text-foreground">{t("settings")}</h1>
        </div>

        <div className="space-y-6">
          <div>
            <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-2 px-1">Design</h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {([
                { id: "classic", name: "Classic", description: "Original look", sw: ["bg-[hsl(20_14%_8%)]", "bg-[hsl(18_75%_55%)]", "bg-[hsl(42_85%_55%)]"] },
                { id: "modern", name: "Modern", description: "Clean & minimal", sw: ["bg-[hsl(222_22%_6%)]", "bg-[hsl(199_89%_56%)]", "bg-[hsl(330_85%_64%)]"] },
                { id: "youtube", name: "YouTube Style", description: "Video-first layout", sw: ["bg-secondary", "bg-destructive", "bg-foreground"] },
              ] as const).map((d) => (
                <button
                  key={d.id}
                  onClick={() => { setDesign(d.id); toast.success(`${d.name} design selected`); }}
                  className={`rounded-2xl border-2 p-3 text-left transition-colors bg-card ${design === d.id ? "border-primary" : "border-border"}`}
                >
                  <div className="flex gap-1.5 mb-3">
                    {d.sw.map((c) => <span key={c} className={`h-8 flex-1 rounded-lg ${c}`} />)}
                  </div>
                  <span className="font-semibold text-foreground">{d.name}</span>
                  <p className="text-xs text-muted-foreground">{d.description}</p>
                </button>
              ))}
            </div>
          </div>
          {settingsSections.map((section) => (
            <div key={section.title}>
              <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-2 px-1">
                {section.title}
              </h2>
              <div className="bg-card rounded-xl border border-border overflow-hidden">
                {section.items.map((item, index) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={item.label}
                      onClick={item.action}
                      className={`flex items-center gap-4 p-4 ${
                        item.action ? 'cursor-pointer hover:bg-muted/50' : ''
                      } ${index !== section.items.length - 1 ? 'border-b border-border' : ''}`}
                    >
                      <div className="w-10 h-10 rounded-xl bg-muted flex items-center justify-center">
                        <Icon className="w-5 h-5 text-muted-foreground" />
                      </div>
                      <span className="flex-1 font-medium text-foreground">{item.label}</span>
                      
                      {item.toggle && (
                        <Switch 
                          checked={settings[item.toggle]}
                          onCheckedChange={() => handleToggle(item.toggle)}
                        />
                      )}

                      {item.darkToggle && (
                        <Switch
                          checked={theme === "dark"}
                          onCheckedChange={handleDarkModeToggle}
                        />
                      )}
                      
                      {item.value && (
                        <span className="text-sm text-muted-foreground">{item.value}</span>
                      )}
                      
                      {item.chevron && (
                        <ChevronRight className="w-5 h-5 text-muted-foreground" />
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}

          {/* Music playback */}
          <div>
            <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-2 px-1">
              Music playback
            </h2>
            <div className="bg-card rounded-xl border border-border overflow-hidden">
              {(bgBlockedByAdmin || bgReason) && (
                <div className="flex gap-3 p-4 border-b border-border bg-muted/40">
                  <AlertCircle className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                  <p className="text-xs text-muted-foreground">
                    {bgBlockedByAdmin
                      ? "Background playback is currently turned off by the SONI TV team."
                      : bgReason}
                  </p>
                </div>
              )}

              <div className="flex items-center gap-4 p-4 border-b border-border">
                <div className="w-10 h-10 rounded-xl bg-muted flex items-center justify-center">
                  <Headphones className="w-5 h-5 text-muted-foreground" />
                </div>
                <div className="flex-1">
                  <p className="font-medium text-foreground">Background playback</p>
                  <p className="text-xs text-muted-foreground">Keep music playing when you leave the app or lock the screen</p>
                </div>
                <Switch
                  checked={prefs.backgroundPlayback && !bgBlockedByAdmin}
                  disabled={bgBlockedByAdmin}
                  onCheckedChange={(v) => {
                    updatePrefs({ backgroundPlayback: v });
                    toast.success(`Background playback ${v ? t("enabled") : t("disabled")}`);
                  }}
                />
              </div>

              {([
                { key: "autoplayNext" as const, label: "Autoplay next song", desc: "Continue to the next track automatically" },
                { key: "wifiOnly" as const, label: "Wi-Fi only streaming", desc: "Avoid using mobile data for music" },
                { key: "dataSaver" as const, label: "Data saver mode", desc: "Lower quality to save data and battery" },
                { key: "crossfade" as const, label: "Crossfade", desc: "Blend the end of a song into the next one" },
                { key: "gapless" as const, label: "Gapless playback", desc: "Remove silence between tracks" },
                { key: "autoResumeHeadset" as const, label: "Auto resume after headset connect", desc: "Resume when headphones reconnect" },
              ]).map((row) => (
                <div key={row.key} className="flex items-center gap-4 p-4 border-b border-border">
                  <div className="w-10 h-10 rounded-xl bg-muted flex items-center justify-center">
                    <Volume2 className="w-5 h-5 text-muted-foreground" />
                  </div>
                  <div className="flex-1">
                    <p className="font-medium text-foreground">{row.label}</p>
                    <p className="text-xs text-muted-foreground">{row.desc}</p>
                  </div>
                  <Switch checked={prefs[row.key]} onCheckedChange={(v) => updatePrefs({ [row.key]: v })} />
                </div>
              ))}

              <div className="p-4 border-b border-border">
                <p className="font-medium text-foreground mb-2">Playback quality</p>
                <div className="flex flex-wrap gap-2">
                  {(musicAdmin.allowed_qualities as Quality[]).map((q) => (
                    <button
                      key={q}
                      onClick={() => updatePrefs({ quality: q })}
                      className={`px-3 py-1.5 rounded-full text-sm capitalize border transition-colors ${
                        prefs.quality === q
                          ? "bg-primary text-primary-foreground border-primary"
                          : "border-border text-muted-foreground hover:bg-muted"
                      }`}
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>

              <div className="p-4">
                <p className="font-medium text-foreground mb-2">Sleep timer</p>
                <div className="flex flex-wrap gap-2">
                  {[0, 15, 30, 45, 60].map((m) => (
                    <button
                      key={m}
                      onClick={() => updatePrefs({ sleepTimer: m })}
                      className={`px-3 py-1.5 rounded-full text-sm border transition-colors ${
                        prefs.sleepTimer === m
                          ? "bg-primary text-primary-foreground border-primary"
                          : "border-border text-muted-foreground hover:bg-muted"
                      }`}
                    >
                      {m === 0 ? "Off" : `${m} min`}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>


        {/* Language Picker Modal */}
        {showLangPicker && (
          <div className="fixed inset-0 z-[60] flex items-end justify-center" onClick={() => setShowLangPicker(false)}>
            <div className="absolute inset-0 bg-black/50" />
            <div
              className="relative w-full max-w-md bg-card rounded-t-2xl border-t border-border p-6 animate-slide-in"
              onClick={(e) => e.stopPropagation()}
            >
              <h3 className="text-lg font-bold text-foreground mb-4">{t("selectLanguage")}</h3>
              <div className="space-y-1">
                {(Object.keys(languageLabels) as Language[]).map((lang) => (
                  <button
                    key={lang}
                    onClick={() => handleLanguageChange(lang)}
                    className={`flex items-center justify-between w-full px-4 py-3 rounded-xl text-left transition-colors ${
                      language === lang ? "bg-primary/15 text-primary" : "text-foreground hover:bg-muted"
                    }`}
                  >
                    <span className="font-medium">{languageLabels[lang]}</span>
                    {language === lang && <Check className="w-5 h-5 text-primary" />}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        <div className="mt-8 text-center">
          <p className="text-sm text-muted-foreground">SONI TV v1.0.0</p>
          <p className="text-xs text-muted-foreground mt-1">Made with ❤️ for Soninke people worldwide</p>
        </div>
      </main>

      <BottomNav />
    </div>
  );
};

export default SettingsPage;
