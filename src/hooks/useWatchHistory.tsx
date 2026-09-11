import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';

interface WatchHistoryItem {
  id: string;
  video_id: string;
  video_title: string;
  video_thumbnail: string | null;
  video_duration: string | null;
  watched_seconds: number;
  total_seconds: number;
  progress_percent: number;
  last_watched_at: string;
}

export const useWatchHistory = () => {
  const { user } = useAuth();
  const [history, setHistory] = useState<WatchHistoryItem[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchHistory = useCallback(async () => {
    if (!user) {
      setHistory([]);
      return;
    }

    setLoading(true);
    const { data, error } = await supabase
      .from('watch_history')
      .select('*')
      .eq('user_id', user.id)
      .order('last_watched_at', { ascending: false })
      .limit(50);

    if (!error && data) {
      setHistory(data);
    }
    setLoading(false);
  }, [user]);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  const addToHistory = async (video: {
    video_id: string;
    video_title: string;
    video_thumbnail?: string;
    video_duration?: string;
    watched_seconds?: number;
    total_seconds?: number;
  }) => {
    if (!user) return;

    const progress = video.total_seconds && video.watched_seconds
      ? Math.round((video.watched_seconds / video.total_seconds) * 100)
      : 0;

    const { error } = await supabase
      .from('watch_history')
      .upsert({
        user_id: user.id,
        video_id: video.video_id,
        video_title: video.video_title,
        video_thumbnail: video.video_thumbnail || null,
        video_duration: video.video_duration || null,
        watched_seconds: video.watched_seconds || 0,
        total_seconds: video.total_seconds || 0,
        progress_percent: progress,
        last_watched_at: new Date().toISOString(),
      }, {
        onConflict: 'user_id,video_id',
      });

    if (!error) {
      fetchHistory();
    }
  };

  const clearHistory = async () => {
    if (!user) return;

    await supabase
      .from('watch_history')
      .delete()
      .eq('user_id', user.id);

    setHistory([]);
  };

  return {
    history,
    loading,
    addToHistory,
    clearHistory,
    refreshHistory: fetchHistory,
  };
};
