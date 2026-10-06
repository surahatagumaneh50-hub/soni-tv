import { sendPush } from "@/lib/webPush";
import { useEffect, useState } from 'react';
import { AdminLayout } from '@/components/admin/AdminLayout';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { supabase } from '@/integrations/supabase/client';
import { Bell, Plus, Send, Clock, Users, Globe, Trash2 } from 'lucide-react';
import { toast } from 'sonner';

interface Notification {
  id: string;
  title: string;
  message: string;
  target_type: string;
  target_value: string | null;
  scheduled_at: string | null;
  sent_at: string | null;
  status: string;
  created_at: string;
}

const Notifications = () => {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  
  const [form, setForm] = useState({
    title: '',
    message: '',
    target_type: 'all',
    target_value: '',
  });

  useEffect(() => {
    fetchNotifications();
  }, []);

  const fetchNotifications = async () => {
    const { data, error } = await supabase
      .from('notifications')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      toast.error('Failed to fetch notifications');
    } else {
      setNotifications(data || []);
    }
    setLoading(false);
  };

  const handleSend = async () => {
    if (!form.title || !form.message) {
      toast.error('Please fill in required fields');
      return;
    }

    const { error } = await supabase.from('notifications').insert({
      title: form.title,
      message: form.message,
      target_type: form.target_type,
      target_value: form.target_value || null,
      status: 'sent',
      sent_at: new Date().toISOString(),
    });

    if (error) {
      toast.error('Failed to send notification');
    } else {
      const { data: pr } = await sendPush(form.title, form.message, '/notifications');
      toast.success(`Notification sent!${pr?.sent != null ? ` Pop-up delivered to ${pr.sent} device(s).` : ''}`);
      setShowModal(false);
      setForm({ title: '', message: '', target_type: 'all', target_value: '' });
      fetchNotifications();
    }
  };

  const deleteNotification = async (notificationId: string) => {
    if (!confirm('Are you sure you want to delete this notification?')) return;

    const { error } = await supabase.from('notifications').delete().eq('id', notificationId);

    if (error) {
      toast.error('Failed to delete notification');
    } else {
      toast.success('Notification deleted');
      fetchNotifications();
    }
  };

  const statusColors: Record<string, string> = {
    draft: 'bg-muted text-muted-foreground',
    scheduled: 'bg-amber-500/20 text-amber-500',
    sent: 'bg-green-500/20 text-green-500',
    cancelled: 'bg-destructive/20 text-destructive',
  };

  const targetIcons: Record<string, any> = {
    all: Globe,
    country: Globe,
    language: Globe,
    subscription: Users,
    specific: Users,
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Notifications</h1>
            <p className="text-muted-foreground">Send push notifications to users</p>
          </div>
          <Button onClick={() => setShowModal(true)}>
            <Plus className="w-4 h-4 mr-2" />
            New Notification
          </Button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Card variant="elevated" className="p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                <Bell className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">{notifications.length}</p>
                <p className="text-sm text-muted-foreground">Total Sent</p>
              </div>
            </div>
          </Card>
          <Card variant="elevated" className="p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-amber-500/10 flex items-center justify-center">
                <Clock className="w-5 h-5 text-amber-500" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">
                  {notifications.filter(n => n.status === 'scheduled').length}
                </p>
                <p className="text-sm text-muted-foreground">Scheduled</p>
              </div>
            </div>
          </Card>
          <Card variant="elevated" className="p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-green-500/10 flex items-center justify-center">
                <Send className="w-5 h-5 text-green-500" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">
                  {notifications.filter(n => n.status === 'sent').length}
                </p>
                <p className="text-sm text-muted-foreground">Delivered</p>
              </div>
            </div>
          </Card>
        </div>

        {/* Notifications List */}
        <Card variant="elevated" className="overflow-hidden">
          {loading ? (
            <div className="p-8 text-center">
              <p className="text-muted-foreground">Loading notifications...</p>
            </div>
          ) : notifications.length > 0 ? (
            <div className="divide-y divide-border">
              {notifications.map((notification) => {
                const TargetIcon = targetIcons[notification.target_type] || Globe;
                return (
                  <div 
                    key={notification.id} 
                    className="p-4 hover:bg-muted/50 transition-colors"
                  >
                    <div className="flex items-start gap-4">
                      <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                        <Bell className="w-5 h-5 text-primary" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className="font-medium text-foreground">{notification.title}</h3>
                          <span className={`px-2 py-0.5 rounded text-xs font-medium ${statusColors[notification.status]}`}>
                            {notification.status}
                          </span>
                        </div>
                        <p className="text-sm text-muted-foreground line-clamp-2">{notification.message}</p>
                        <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <TargetIcon className="w-3 h-3" />
                            {notification.target_type === 'all' ? 'All users' : notification.target_value}
                          </span>
                          <span>
                            {notification.sent_at 
                              ? `Sent ${new Date(notification.sent_at).toLocaleString()}`
                              : `Created ${new Date(notification.created_at).toLocaleString()}`
                            }
                          </span>
                        </div>
                      </div>
                      <Button 
                        size="sm" 
                        variant="ghost" 
                        className="text-destructive"
                        onClick={() => deleteNotification(notification.id)}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="p-12 text-center">
              <Bell className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="font-semibold text-foreground">No notifications</h3>
              <p className="text-muted-foreground mt-1">Send your first notification</p>
              <Button className="mt-4" onClick={() => setShowModal(true)}>
                <Plus className="w-4 h-4 mr-2" />
                New Notification
              </Button>
            </div>
          )}
        </Card>

        {/* Modal */}
        {showModal && (
          <div className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <Card variant="elevated" className="w-full max-w-lg p-6">
              <h2 className="text-xl font-bold text-foreground mb-4">Send Notification</h2>
              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium text-foreground">Title *</label>
                  <Input
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    placeholder="Notification title"
                    className="mt-1"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium text-foreground">Message *</label>
                  <textarea
                    value={form.message}
                    onChange={(e) => setForm({ ...form, message: e.target.value })}
                    placeholder="Notification message"
                    className="mt-1 w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground resize-none"
                    rows={3}
                  />
                </div>
                <div>
                  <label className="text-sm font-medium text-foreground">Target Audience</label>
                  <select
                    value={form.target_type}
                    onChange={(e) => setForm({ ...form, target_type: e.target.value })}
                    className="mt-1 w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground"
                  >
                    <option value="all">All Users</option>
                    <option value="country">By Country</option>
                    <option value="language">By Language</option>
                    <option value="subscription">Premium Subscribers</option>
                  </select>
                </div>
                {form.target_type !== 'all' && form.target_type !== 'subscription' && (
                  <div>
                    <label className="text-sm font-medium text-foreground">Target Value</label>
                    <Input
                      value={form.target_value}
                      onChange={(e) => setForm({ ...form, target_value: e.target.value })}
                      placeholder={form.target_type === 'country' ? 'e.g., Mali, Senegal' : 'e.g., Soninke, French'}
                      className="mt-1"
                    />
                  </div>
                )}
              </div>
              <div className="flex gap-3 mt-6">
                <Button variant="outline" className="flex-1" onClick={() => setShowModal(false)}>
                  Cancel
                </Button>
                <Button className="flex-1" onClick={handleSend}>
                  <Send className="w-4 h-4 mr-2" />
                  Send Now
                </Button>
              </div>
            </Card>
          </div>
        )}
      </div>
    </AdminLayout>
  );
};

export default Notifications;
