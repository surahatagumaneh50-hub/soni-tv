import { supabase } from "@/integrations/supabase/client";

interface NotificationPayload {
  title: string;
  message: string;
  target_type?: string;
  target_value?: string;
}

export async function sendNotification(payload: NotificationPayload) {
  const { error } = await supabase.from('notifications').insert({
    title: payload.title,
    message: payload.message,
    target_type: payload.target_type || 'all',
    target_value: payload.target_value || null,
    status: 'sent',
    sent_at: new Date().toISOString(),
  });

  return { error };
}

export async function notifyVideoPublished(videoTitle: string, category: string) {
  return sendNotification({
    title: '🎬 New Video Available!',
    message: `"${videoTitle}" is now available in ${category}. Watch it now!`,
    target_type: 'all',
  });
}

export async function notifyLiveStreamStarted(streamTitle: string) {
  return sendNotification({
    title: '🔴 Live Now!',
    message: `"${streamTitle}" is now live! Tune in now!`,
    target_type: 'all',
  });
}
