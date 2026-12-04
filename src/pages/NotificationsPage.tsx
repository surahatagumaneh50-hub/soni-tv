import { Header } from "@/components/Header";
import { BottomNav } from "@/components/BottomNav";
import { useAuth } from "@/hooks/useAuth";
import { usePushNotifications } from "@/hooks/usePushNotifications";
import { enablePush, pushSupported } from "@/lib/webPush";
import { Bell, ArrowLeft, Check, Trash2, Video, Crown, Megaphone, BellRing } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { PushPreferences } from "@/components/notifications/PushPreferences";

interface Notification {
  id: string;
  title: string;
  message: string;
  target_type: string | null;
  sent_at: string | null;
  created_at: string;
}

const NotificationsPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  usePushNotifications();
  const isSupported = pushSupported();
  const [isEnabled, setIsEnabled] = useState(() => typeof window !== "undefined" && localStorage.getItem("pushEnabled") === "1" && "Notification" in window && Notification.permission === "granted");
  const requestPermission = async () => {
    const r = await enablePush();
    if (r === "registered") { setIsEnabled(true); toast.success("Pop-up notifications are on"); }
    else if (r === "open-in-new-tab") toast.error("Open the app in its own tab (or the installed app) to turn on notifications.");
    else if (r === "denied") toast.error("Notifications are blocked. Allow them in your browser's site settings.");
    else if (r === "unsupported") toast.error("This browser can't show pop-up notifications. On iPhone, add the app to your home screen first.");
    else toast.error("Could not turn on notifications. Please try again.");
  };
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [readNotifications, setReadNotifications] = useState<Set<string>>(new Set());

  useEffect(() => {
    fetchNotifications();
    // Load read notifications from localStorage
    const stored = localStorage.getItem('readNotifications');
    if (stored) {
      setReadNotifications(new Set(JSON.parse(stored)));
    }
  }, []);

  const fetchNotifications = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('notifications')
      .select('*')
      .eq('status', 'sent')
      .order('sent_at', { ascending: false })
      .limit(50);

    if (!error && data) {
      setNotifications(data);
    }
    setLoading(false);
  };

  const markAsRead = (id: string) => {
    const newRead = new Set(readNotifications);
    newRead.add(id);
    setReadNotifications(newRead);
    localStorage.setItem('readNotifications', JSON.stringify([...newRead]));
  };

  const markAllAsRead = () => {
    const allIds = notifications.map(n => n.id);
    const newRead = new Set([...readNotifications, ...allIds]);
    setReadNotifications(newRead);
    localStorage.setItem('readNotifications', JSON.stringify([...newRead]));
    toast.success('All notifications marked as read');
  };

  const getNotificationIcon = (type: string | null) => {
    switch (type) {
      case 'new_content':
        return <Video className="w-5 h-5" />;
      case 'premium':
        return <Crown className="w-5 h-5" />;
      default:
        return <Megaphone className="w-5 h-5" />;
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString();
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-background pb-24">
        <Header />
        <main className="pt-20 px-4 flex flex-col items-center justify-center min-h-[60vh]">
          <Bell className="w-16 h-16 text-muted-foreground mb-4" />
          <h1 className="text-xl font-bold text-foreground mb-2">Sign in to see notifications</h1>
          <p className="text-muted-foreground text-center mb-4">Stay updated with new content and features</p>
          <Button variant="hero" onClick={() => navigate('/auth')}>
            Sign In
          </Button>
        </main>
        <BottomNav />
      </div>
    );
  }

  const unreadCount = notifications.filter(n => !readNotifications.has(n.id)).length;

  return (
    <div className="min-h-screen bg-background pb-24">
      <Header />
      
      <main className="pt-20 px-4">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <button 
              onClick={() => navigate(-1)}
              className="p-2 rounded-full hover:bg-muted transition-colors"
            >
              <ArrowLeft className="w-5 h-5 text-foreground" />
            </button>
            <div>
              <h1 className="text-xl font-bold text-foreground">Notifications</h1>
              <p className="text-sm text-muted-foreground">
                {unreadCount > 0 ? `${unreadCount} unread` : 'All caught up'}
              </p>
            </div>
          </div>
          {notifications.length > 0 && unreadCount > 0 && (
            <Button variant="ghost" size="sm" onClick={markAllAsRead}>
              <Check className="w-4 h-4 mr-1" />
              Mark all read
            </Button>
          )}
        </div>

        {/* Push Notification Banner */}
        {isSupported && !isEnabled && (
          <div className="mb-4 p-4 rounded-xl bg-primary/10 border border-primary/20">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center">
                <BellRing className="w-5 h-5 text-primary" />
              </div>
              <div className="flex-1">
                <h3 className="font-medium text-foreground">Enable Push Notifications</h3>
                <p className="text-sm text-muted-foreground">Get instant alerts for new content</p>
              </div>
              <Button size="sm" variant="hero" onClick={requestPermission}>
                Enable
              </Button>
            </div>
          </div>
        )}

        {isSupported && isEnabled && <div className="mb-4"><PushPreferences /></div>}

        {loading ? (
          <div className="flex justify-center py-12">
            <div className="animate-pulse text-primary">Loading...</div>
          </div>
        ) : notifications.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16">
            <Bell className="w-16 h-16 text-muted-foreground mb-4" />
            <h2 className="text-lg font-semibold text-foreground mb-2">No notifications yet</h2>
            <p className="text-muted-foreground text-center">
              We'll notify you about new content and updates
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {notifications.map((notification) => {
              const isRead = readNotifications.has(notification.id);
              return (
                <div 
                  key={notification.id}
                  onClick={() => markAsRead(notification.id)}
                  className={`flex gap-3 p-4 rounded-xl transition-colors cursor-pointer ${
                    isRead 
                      ? 'bg-card border border-border' 
                      : 'bg-primary/5 border border-primary/20'
                  }`}
                >
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${
                    isRead ? 'bg-muted text-muted-foreground' : 'bg-primary/20 text-primary'
                  }`}>
                    {getNotificationIcon(notification.target_type)}
                  </div>
                  
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className={`font-medium line-clamp-1 ${
                        isRead ? 'text-foreground' : 'text-primary'
                      }`}>
                        {notification.title}
                      </h3>
                      {!isRead && (
                        <span className="w-2 h-2 rounded-full bg-primary flex-shrink-0 mt-2" />
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground line-clamp-2 mt-0.5">
                      {notification.message}
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      {formatDate(notification.sent_at || notification.created_at)}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      <BottomNav />
    </div>
  );
};

export default NotificationsPage;
