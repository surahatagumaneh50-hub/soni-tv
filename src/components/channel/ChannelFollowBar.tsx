import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { Tv, Users } from 'lucide-react';

interface ChannelInfo {
  id: string;
  name: string;
  handle: string;
  avatar_url: string | null;
  follower_count: number;
  owner_id: string;
}

export const ChannelFollowBar = ({ channelId }: { channelId: string }) => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [channel, setChannel] = useState<ChannelInfo | null>(null);
  const [following, setFollowing] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const { data } = await supabase
      .from('user_channels')
      .select('id, name, handle, avatar_url, follower_count, owner_id')
      .eq('id', channelId)
      .maybeSingle();
    if (!data) return;
    setChannel(data as ChannelInfo);
    if (user) {
      const { data: f } = await supabase
        .from('channel_followers')
        .select('id')
        .eq('channel_id', channelId)
        .eq('user_id', user.id)
        .maybeSingle();
      setFollowing(!!f);
    } else {
      setFollowing(false);
    }
  }, [channelId, user]);

  useEffect(() => { load(); }, [load]);

  if (!channel) return null;

  const openChannel = () => navigate(`/channel/${channel.handle}`);

  const toggleFollow = async () => {
    if (!user) { navigate(`/auth?next=/channel/${channel.handle}`); return; }
    setBusy(true);
    if (following) {
      const { error } = await supabase.from('channel_followers').delete()
        .eq('channel_id', channel.id).eq('user_id', user.id);
      setBusy(false);
      if (error) { toast.error('Could not unfollow'); return; }
      setFollowing(false);
      setChannel({ ...channel, follower_count: Math.max(channel.follower_count - 1, 0) });
    } else {
      const { error } = await supabase.from('channel_followers')
        .insert([{ channel_id: channel.id, user_id: user.id }]);
      setBusy(false);
      if (error) { toast.error('Could not follow'); return; }
      setFollowing(true);
      setChannel({ ...channel, follower_count: channel.follower_count + 1 });
      toast.success(`Following ${channel.name}`);
    }
  };

  return (
    <div className="flex items-center gap-3">
      <button onClick={openChannel} className="flex items-center gap-3 min-w-0 flex-1 text-left">
        <div className="w-11 h-11 rounded-full bg-muted overflow-hidden flex items-center justify-center flex-shrink-0">
          {channel.avatar_url
            ? <img src={channel.avatar_url} alt={`${channel.name} logo`} className="w-full h-full object-cover" />
            : <Tv className="w-5 h-5 text-muted-foreground" />}
        </div>
        <div className="min-w-0">
          <p className="font-semibold text-foreground text-sm truncate">{channel.name}</p>
          <p className="text-xs text-muted-foreground flex items-center gap-1">
            <Users className="w-3 h-3" /> {channel.follower_count} follower{channel.follower_count === 1 ? '' : 's'}
          </p>
        </div>
      </button>
      {user?.id !== channel.owner_id && (
        <Button size="sm" disabled={busy} variant={following ? 'outline' : 'default'} onClick={toggleFollow}>
          {following ? 'Following' : 'Follow'}
        </Button>
      )}
    </div>
  );
};
