import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';

interface FavoriteItem {
  id: string;
  video_id: string;
  video_title: string;
  video_thumbnail: string | null;
  video_duration: string | null;
  created_at: string;
}

export const useFavorites = () => {
  const { user } = useAuth();
  const [favorites, setFavorites] = useState<FavoriteItem[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchFavorites = useCallback(async () => {
    if (!user) {
      setFavorites([]);
      return;
    }

    setLoading(true);
    const { data, error } = await supabase
      .from('favorites')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });

    if (!error && data) {
      setFavorites(data);
    }
    setLoading(false);
  }, [user]);

  useEffect(() => {
    fetchFavorites();
  }, [fetchFavorites]);

  const addToFavorites = async (video: {
    video_id: string;
    video_title: string;
    video_thumbnail?: string;
    video_duration?: string;
  }) => {
    if (!user) return { error: new Error('Not authenticated') };

    const { error } = await supabase
      .from('favorites')
      .insert({
        user_id: user.id,
        video_id: video.video_id,
        video_title: video.video_title,
        video_thumbnail: video.video_thumbnail || null,
        video_duration: video.video_duration || null,
      });

    if (!error) {
      fetchFavorites();
    }

    return { error };
  };

  const removeFromFavorites = async (videoId: string) => {
    if (!user) return;

    await supabase
      .from('favorites')
      .delete()
      .eq('user_id', user.id)
      .eq('video_id', videoId);

    setFavorites(prev => prev.filter(f => f.video_id !== videoId));
  };

  const isFavorite = (videoId: string) => {
    return favorites.some(f => f.video_id === videoId);
  };

  const toggleFavorite = async (video: {
    video_id: string;
    video_title: string;
    video_thumbnail?: string;
    video_duration?: string;
  }) => {
    if (isFavorite(video.video_id)) {
      await removeFromFavorites(video.video_id);
    } else {
      await addToFavorites(video);
    }
  };

  return {
    favorites,
    loading,
    addToFavorites,
    removeFromFavorites,
    isFavorite,
    toggleFavorite,
    refreshFavorites: fetchFavorites,
  };
};
