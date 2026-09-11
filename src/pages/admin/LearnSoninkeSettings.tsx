import { useState, useEffect } from "react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { BookOpen, ExternalLink, Save, RefreshCw, BarChart3 } from "lucide-react";

interface LearnSoninkeSettings {
  enabled: boolean;
  url: string;
  maintenance_mode: boolean;
  maintenance_message: string;
  kids_mode_enabled: boolean;
}

interface AnalyticsData {
  total_opens: number;
  total_errors: number;
  external_opens: number;
}

const defaultSettings: LearnSoninkeSettings = {
  enabled: true,
  url: "https://soninke-language-learning.base44.app",
  maintenance_mode: false,
  maintenance_message: "Learn Soninke is temporarily unavailable for maintenance.",
  kids_mode_enabled: true
};

export default function LearnSoninkeSettings() {
  const [settings, setSettings] = useState<LearnSoninkeSettings>(defaultSettings);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [analytics, setAnalytics] = useState<AnalyticsData>({
    total_opens: 0,
    total_errors: 0,
    external_opens: 0
  });

  useEffect(() => {
    fetchSettings();
    fetchAnalytics();
  }, []);

  const fetchSettings = async () => {
    try {
      const { data, error } = await supabase
        .from('app_settings')
        .select('value')
        .eq('key', 'learn_soninke')
        .single();

      if (data && !error) {
        setSettings({ ...defaultSettings, ...(data.value as object) });
      }
    } catch (error) {
      console.error('Error fetching settings:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchAnalytics = async () => {
    try {
      // Get total opens
      const { count: opensCount } = await supabase
        .from('activity_logs')
        .select('*', { count: 'exact', head: true })
        .eq('entity_type', 'learn_soninke')
        .eq('action', 'learn_soninke_opened');

      // Get total errors
      const { count: errorsCount } = await supabase
        .from('activity_logs')
        .select('*', { count: 'exact', head: true })
        .eq('entity_type', 'learn_soninke')
        .eq('action', 'learn_soninke_error');

      // Get external opens
      const { count: externalCount } = await supabase
        .from('activity_logs')
        .select('*', { count: 'exact', head: true })
        .eq('entity_type', 'learn_soninke')
        .eq('action', 'learn_soninke_external');

      setAnalytics({
        total_opens: opensCount || 0,
        total_errors: errorsCount || 0,
        external_opens: externalCount || 0
      });
    } catch (error) {
      console.error('Error fetching analytics:', error);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const { data: existing } = await supabase
        .from('app_settings')
        .select('id')
        .eq('key', 'learn_soninke')
        .single();

      const settingsJson = JSON.parse(JSON.stringify(settings));

      if (existing) {
        await supabase
          .from('app_settings')
          .update({ value: settingsJson, updated_at: new Date().toISOString() })
          .eq('key', 'learn_soninke');
      } else {
        await supabase
          .from('app_settings')
          .insert([{ key: 'learn_soninke', value: settingsJson }]);
      }

      toast.success('Settings saved successfully');
    } catch (error) {
      console.error('Error saving settings:', error);
      toast.error('Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  const toggleEnabled = async (enabled: boolean) => {
    setSettings(prev => ({ ...prev, enabled }));
  };

  const toggleMaintenanceMode = async (maintenance_mode: boolean) => {
    setSettings(prev => ({ ...prev, maintenance_mode }));
  };

  const toggleKidsMode = async (kids_mode_enabled: boolean) => {
    setSettings(prev => ({ ...prev, kids_mode_enabled }));
  };

  if (loading) {
    return (
      <AdminLayout>
        <div className="flex items-center justify-center h-64">
          <RefreshCw className="h-8 w-8 animate-spin text-primary" />
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <BookOpen className="h-8 w-8 text-primary" />
            <div>
              <h1 className="text-2xl font-bold">Learn Soninke Settings</h1>
              <p className="text-muted-foreground">Manage the Learn Soninke WebView feature</p>
            </div>
          </div>
          <Button onClick={handleSave} disabled={saving}>
            {saving ? (
              <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <Save className="h-4 w-4 mr-2" />
            )}
            Save Settings
          </Button>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          {/* Main Settings */}
          <Card>
            <CardHeader>
              <CardTitle>Feature Settings</CardTitle>
              <CardDescription>Control the Learn Soninke feature availability</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Enable Learn Soninke</Label>
                  <p className="text-sm text-muted-foreground">
                    Show Learn Soninke tab in navigation
                  </p>
                </div>
                <Switch
                  checked={settings.enabled}
                  onCheckedChange={toggleEnabled}
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Maintenance Mode</Label>
                  <p className="text-sm text-muted-foreground">
                    Show maintenance message instead of WebView
                  </p>
                </div>
                <Switch
                  checked={settings.maintenance_mode}
                  onCheckedChange={toggleMaintenanceMode}
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Kids Mode Support</Label>
                  <p className="text-sm text-muted-foreground">
                    Enable restricted mode for Kids Mode
                  </p>
                </div>
                <Switch
                  checked={settings.kids_mode_enabled}
                  onCheckedChange={toggleKidsMode}
                />
              </div>
            </CardContent>
          </Card>

          {/* Analytics Card */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BarChart3 className="h-5 w-5" />
                Analytics
              </CardTitle>
              <CardDescription>Usage statistics for Learn Soninke</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-3 gap-4">
                <div className="text-center p-4 bg-primary/10 rounded-lg">
                  <p className="text-2xl font-bold text-primary">{analytics.total_opens}</p>
                  <p className="text-sm text-muted-foreground">Total Opens</p>
                </div>
                <div className="text-center p-4 bg-destructive/10 rounded-lg">
                  <p className="text-2xl font-bold text-destructive">{analytics.total_errors}</p>
                  <p className="text-sm text-muted-foreground">Load Errors</p>
                </div>
                <div className="text-center p-4 bg-secondary rounded-lg">
                  <p className="text-2xl font-bold">{analytics.external_opens}</p>
                  <p className="text-sm text-muted-foreground">External Opens</p>
                </div>
              </div>
              <Button variant="outline" size="sm" className="w-full mt-4" onClick={fetchAnalytics}>
                <RefreshCw className="h-4 w-4 mr-2" />
                Refresh Analytics
              </Button>
            </CardContent>
          </Card>

          {/* URL Configuration */}
          <Card className="md:col-span-2">
            <CardHeader>
              <CardTitle>WebView Configuration</CardTitle>
              <CardDescription>Configure the Learn Soninke WebView URL and messages</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="url">WebView URL</Label>
                <div className="flex gap-2">
                  <Input
                    id="url"
                    value={settings.url}
                    onChange={(e) => setSettings(prev => ({ ...prev, url: e.target.value }))}
                    placeholder="https://soninke-language-learning.base44.app"
                  />
                  <Button variant="outline" size="icon" onClick={() => window.open(settings.url, '_blank')}>
                    <ExternalLink className="h-4 w-4" />
                  </Button>
                </div>
                <p className="text-sm text-muted-foreground">
                  The URL that will be loaded in the WebView
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="maintenance_message">Maintenance Message</Label>
                <Textarea
                  id="maintenance_message"
                  value={settings.maintenance_message}
                  onChange={(e) => setSettings(prev => ({ ...prev, maintenance_message: e.target.value }))}
                  placeholder="Enter the message to display during maintenance..."
                  rows={3}
                />
                <p className="text-sm text-muted-foreground">
                  This message will be shown when maintenance mode is enabled
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Preview Card */}
          <Card className="md:col-span-2">
            <CardHeader>
              <CardTitle>Preview</CardTitle>
              <CardDescription>See how Learn Soninke will appear to users</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="border rounded-lg overflow-hidden bg-muted/50">
                <div className="bg-card border-b p-3 flex items-center gap-3">
                  <div className="w-8 h-8 rounded bg-primary/10 flex items-center justify-center">
                    <BookOpen className="h-4 w-4 text-primary" />
                  </div>
                  <span className="font-medium">Learn Soninke</span>
                  {settings.maintenance_mode && (
                    <span className="ml-auto text-xs bg-yellow-500/20 text-yellow-600 px-2 py-1 rounded">
                      Maintenance
                    </span>
                  )}
                  {!settings.enabled && (
                    <span className="ml-auto text-xs bg-destructive/20 text-destructive px-2 py-1 rounded">
                      Disabled
                    </span>
                  )}
                </div>
                <div className="h-48 flex items-center justify-center text-muted-foreground">
                  {!settings.enabled ? (
                    <p>Feature is disabled</p>
                  ) : settings.maintenance_mode ? (
                    <p className="text-center px-4">{settings.maintenance_message}</p>
                  ) : (
                    <p>WebView will load: {settings.url}</p>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </AdminLayout>
  );
}
