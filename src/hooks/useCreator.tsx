import { useCallback, useEffect, useState } from 'react';
import { useAuth } from './useAuth';
import { supabase } from '@/integrations/supabase/client';

export interface UserChannel {
  id: string;
  owner_id: string;
  name: string;
  handle: string;
  description: string | null;
  avatar_url: string | null;
  banner_url: string | null;
  is_active: boolean;
  follower_count: number;
  created_at: string;
}

export const useCreator = () => {
  const { user } = useAuth();
  const [isCreator, setIsCreator] = useState(false);
  const [channel, setChannel] = useState<UserChannel | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    if (!user) {
      setIsCreator(false);
      setChannel(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    const [{ data: perm }, { data: ch }] = await Promise.all([
      supabase.from('creator_permissions').select('id').eq('user_id', user.id).maybeSingle(),
      supabase.from('user_channels').select('*').eq('owner_id', user.id).maybeSingle(),
    ]);
    setIsCreator(!!perm);
    setChannel((ch as UserChannel) || null);
    setLoading(false);
  }, [user]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { isCreator, channel, loading, refresh };
};
