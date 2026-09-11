import { useEffect, useState } from 'react';
import { AdminLayout } from '@/components/admin/AdminLayout';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { supabase } from '@/integrations/supabase/client';
import { Settings, Save, Globe, Bell, Palette, Server, Share2 } from 'lucide-react';
import { toast } from 'sonner';

const AppSettings = () => {
  const [settings, setSettings] = useState<Record<string, any>>({
    app_name: 'SONI TV',
    app_logo: '',
    splash_text: 'Soninke content for all',
    default_language: 'soninke',
    supported_languages: ['soninke', 'french', 'english'],
    notification_enabled: true,
    cdn_url: '',
  });

  const [socialLinks, setSocialLinks] = useState({
    email: 'surahatagumaneh95@gmail.com',
    whatsapp: '+34641149273',
    tiktok: '',
    youtube: '',
    instagram: '',
    whatsapp_channel: '',
    telegram: '',
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    const { data, error } = await supabase.from('app_settings').select('*');

    if (!error && data) {
      const settingsMap: Record<string, any> = {};
      data.forEach(item => {
        if (item.key === 'social_links') {
          if (item.value && typeof item.value === 'object') {
            setSocialLinks(prev => ({ ...prev, ...(item.value as any) }));
          }
        } else {
          settingsMap[item.key] = item.value;
        }
      });
      setSettings(prev => ({ ...prev, ...settingsMap }));
    }
    setLoading(false);
  };

  const saveSetting = async (key: string, value: any) => {
    const { data: existing } = await supabase
      .from('app_settings')
      .select('id')
      .eq('key', key)
      .single();

    if (existing) {
      const { error } = await supabase
        .from('app_settings')
        .update({ value, updated_at: new Date().toISOString() })
        .eq('key', key);
      if (error) { toast.error('Failed to save setting'); return false; }
    } else {
      const { error } = await supabase
        .from('app_settings')
        .insert({ key, value });
      if (error) { toast.error('Failed to save setting'); return false; }
    }
    return true;
  };

  const handleSaveAll = async () => {
    setSaving(true);
    for (const [key, value] of Object.entries(settings)) {
      await saveSetting(key, value);
    }
    await saveSetting('social_links', socialLinks);
    setSaving(false);
    toast.success('All settings saved');
  };

  if (loading) {
    return (
      <AdminLayout>
        <div className="flex items-center justify-center h-64">
          <p className="text-muted-foreground">Loading settings...</p>
        </div>
      </AdminLayout>
    );
  }

  const socialFields = [
    { key: 'email', label: 'Support Email', placeholder: 'email@example.com' },
    { key: 'whatsapp', label: 'WhatsApp Number', placeholder: '+34641149273' },
    { key: 'tiktok', label: 'TikTok URL', placeholder: 'https://tiktok.com/@yourpage' },
    { key: 'youtube', label: 'YouTube URL', placeholder: 'https://youtube.com/@yourchannel' },
    { key: 'instagram', label: 'Instagram URL', placeholder: 'https://instagram.com/yourpage' },
    { key: 'whatsapp_channel', label: 'WhatsApp Channel URL', placeholder: 'https://whatsapp.com/channel/...' },
    { key: 'telegram', label: 'Telegram URL', placeholder: 'https://t.me/yourchannel' },
  ];

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground">App Settings</h1>
            <p className="text-muted-foreground">Configure your application</p>
          </div>
          <Button onClick={handleSaveAll} disabled={saving}>
            <Save className="w-4 h-4 mr-2" />
            {saving ? 'Saving...' : 'Save All'}
          </Button>
        </div>

        {/* General Settings */}
        <Card variant="elevated" className="p-6">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
              <Settings className="w-5 h-5 text-primary" />
            </div>
            <div>
              <h2 className="font-semibold text-foreground">General Settings</h2>
              <p className="text-sm text-muted-foreground">Basic app configuration</p>
            </div>
          </div>
          <div className="grid gap-4">
            <div>
              <label className="text-sm font-medium text-foreground">App Name</label>
              <Input value={settings.app_name} onChange={(e) => setSettings({ ...settings, app_name: e.target.value })} placeholder="SONI TV" className="mt-1" />
            </div>
            <div>
              <label className="text-sm font-medium text-foreground">App Logo URL</label>
              <Input value={settings.app_logo} onChange={(e) => setSettings({ ...settings, app_logo: e.target.value })} placeholder="https://... (leave empty for default logo)" className="mt-1" />
              <div className="mt-3 flex items-center gap-3">
                <img src={settings.app_logo || '/logo.png'} alt="Logo preview" className="w-14 h-14 rounded-xl object-cover border border-border" />
                <p className="text-xs text-muted-foreground">{settings.app_logo ? 'Current logo preview' : 'Using default logo'}</p>
              </div>
            </div>
            <div>
              <label className="text-sm font-medium text-foreground">Splash Screen Text</label>
              <Input value={settings.splash_text} onChange={(e) => setSettings({ ...settings, splash_text: e.target.value })} placeholder="Welcome message" className="mt-1" />
            </div>
          </div>
        </Card>

        {/* Social Links & Contact */}
        <Card variant="elevated" className="p-6">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-primary/20 to-accent/20 flex items-center justify-center">
              <Share2 className="w-5 h-5 text-primary" />
            </div>
            <div>
              <h2 className="font-semibold text-foreground">Social Links & Contact</h2>
              <p className="text-sm text-muted-foreground">Manage your social media and contact info</p>
            </div>
          </div>
          <div className="grid gap-4">
            {socialFields.map(({ key, label, placeholder }) => (
              <div key={key}>
                <label className="text-sm font-medium text-foreground">{label}</label>
                <Input
                  value={(socialLinks as any)[key]}
                  onChange={(e) => setSocialLinks(prev => ({ ...prev, [key]: e.target.value }))}
                  placeholder={placeholder}
                  className="mt-1"
                />
              </div>
            ))}
          </div>
        </Card>

        {/* Language Settings */}
        <Card variant="elevated" className="p-6">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-lg bg-accent/10 flex items-center justify-center">
              <Globe className="w-5 h-5 text-accent" />
            </div>
            <div>
              <h2 className="font-semibold text-foreground">Language Settings</h2>
              <p className="text-sm text-muted-foreground">Configure supported languages</p>
            </div>
          </div>
          <div className="grid gap-4">
            <div>
              <label className="text-sm font-medium text-foreground">Default Language</label>
              <select
                value={settings.default_language}
                onChange={(e) => setSettings({ ...settings, default_language: e.target.value })}
                className="mt-1 w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground"
              >
                <option value="soninke">Soninke</option>
                <option value="french">French</option>
                <option value="english">English</option>
              </select>
            </div>
            <div>
              <label className="text-sm font-medium text-foreground mb-2 block">Supported Languages</label>
              <div className="flex flex-wrap gap-2">
                {['soninke', 'french', 'english', 'arabic'].map((lang) => (
                  <label key={lang} className="flex items-center gap-2 px-3 py-2 rounded-lg border border-border cursor-pointer hover:bg-muted">
                    <input
                      type="checkbox"
                      checked={settings.supported_languages?.includes(lang)}
                      onChange={(e) => {
                        const langs = settings.supported_languages || [];
                        if (e.target.checked) {
                          setSettings({ ...settings, supported_languages: [...langs, lang] });
                        } else {
                          setSettings({ ...settings, supported_languages: langs.filter((l: string) => l !== lang) });
                        }
                      }}
                      className="w-4 h-4"
                    />
                    <span className="capitalize text-foreground">{lang}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>
        </Card>

        {/* Notification Settings */}
        <Card variant="elevated" className="p-6">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-lg bg-blue-500/10 flex items-center justify-center">
              <Bell className="w-5 h-5 text-blue-500" />
            </div>
            <div>
              <h2 className="font-semibold text-foreground">Notification Settings</h2>
              <p className="text-sm text-muted-foreground">Configure push notifications</p>
            </div>
          </div>
          <div className="grid gap-4">
            <label className="flex items-center justify-between p-4 rounded-lg border border-border">
              <div>
                <p className="font-medium text-foreground">Enable Push Notifications</p>
                <p className="text-sm text-muted-foreground">Send notifications to users</p>
              </div>
              <input
                type="checkbox"
                checked={settings.notification_enabled}
                onChange={(e) => setSettings({ ...settings, notification_enabled: e.target.checked })}
                className="w-5 h-5"
              />
            </label>
          </div>
        </Card>

        {/* Technical Settings */}
        <Card variant="elevated" className="p-6">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-lg bg-green-500/10 flex items-center justify-center">
              <Server className="w-5 h-5 text-green-500" />
            </div>
            <div>
              <h2 className="font-semibold text-foreground">Technical Settings</h2>
              <p className="text-sm text-muted-foreground">Advanced configuration</p>
            </div>
          </div>
          <div className="grid gap-4">
            <div>
              <label className="text-sm font-medium text-foreground">Video CDN URL</label>
              <Input value={settings.cdn_url} onChange={(e) => setSettings({ ...settings, cdn_url: e.target.value })} placeholder="https://cdn.example.com" className="mt-1" />
              <p className="text-xs text-muted-foreground mt-1">Leave empty to use default storage</p>
            </div>
          </div>
        </Card>
      </div>
    </AdminLayout>
  );
};

export default AppSettings;
