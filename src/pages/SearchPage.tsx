import { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Search, X, Film, Music, Radio, Youtube, Tv, ListVideo, Loader2, PlayCircle } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { VideoCard } from '@/components/VideoCard';
import { supabase } from '@/integrations/supabase/client';
import { Video } from '@/data/mockContent';
import { BottomNav } from '@/components/BottomNav';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { usePlayQueue } from '@/hooks/usePlayQueue';
import { useTheme } from '@/hooks/useTheme';
import { YouTubeLayout } from '@/components/youtube/YouTubeLayout';

type TabId = 'all' | 'videos' | 'music' | 'live' | 'channels' | 'playlists' | 'youtube';

interface YTItem {
  type: 'video' | 'channel' | 'playlist';
  id: string;
  title: string;
  description?: string;
  thumbnail?: string;
  channelTitle?: string;
  channelId?: string;
  duration?: string | null;
}

const SearchPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { startQueue } = usePlayQueue();
  const { design } = useTheme();
  const [query, setQuery] = useState(searchParams.get('q') || '');
  const [results, setResults] = useState<Video[]>([]);
  const [ytVideos, setYtVideos] = useState<YTItem[]>([]);
  const [channels, setChannels] = useState<YTItem[]>([]);
  const [appChannels, setAppChannels] = useState<{ id: string; name: string; handle: string; avatar_url: string | null; follower_count: number }[]>([]);
  const [playlists, setPlaylists] = useState<YTItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [ytLoading, setYtLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<TabId>('all');

  // Browsing a channel / playlist inside the app
  const [browse, setBrowse] = useState<{ title: string; items: YTItem[] } | null>(null);
  const [browseLoading, setBrowseLoading] = useState(false);

  const ytSearch = async (q: string, type: 'video' | 'channel' | 'playlist') => {
    const { data, error } = await supabase.functions.invoke('youtube-search', {
      body: { action: 'search', q, type, maxResults: 20 },
    });
    if (error) return [] as YTItem[];
    return (data?.items || []) as YTItem[];
  };

  const performSearch = async (searchQuery: string) => {
    if (!searchQuery.trim()) {
      setResults([]);
      setYtVideos([]);
      setChannels([]);
      setPlaylists([]);
      return;
    }

    setLoading(true);

    try {
      const YOUTUBE_TO_APP_CATEGORY: Record<string, string> = {
        'Movies': 'movies',
        'Music': 'music',
        'Songs & Nasheeds': 'music',
        'Community': 'community',
        'News & Community': 'community',
        'Religion': 'religion',
        'Quran in Soninke': 'religion',
        'Islamic Lessons': 'religion',
        'Culture': 'culture',
        'History & Culture': 'histories',
        'Histories': 'histories',
        'Language Learning': 'education',
        'Kids Content': 'kids',
      };

      // In-app content: native videos, imported YouTube videos, live streams,
      // plus saved channels and playlists.
      const [
        { data: videos },
        { data: ytLibrary },
        { data: streams },
        { data: dbChannels },
        { data: dbReligionChannels },
        { data: dbPlaylists },
        { data: dbReligionPlaylists },
        { data: soniChannels },
      ] = await Promise.all([
        supabase.from('videos').select('*').eq('status', 'published').ilike('title', `%${searchQuery}%`).limit(20),
        supabase.from('youtube_videos').select('*').eq('status', 'approved').ilike('title', `%${searchQuery}%`).limit(20),
        supabase.from('live_streams').select('*').ilike('title', `%${searchQuery}%`).limit(10),
        supabase.from('youtube_channels').select('*').eq('is_active', true).ilike('channel_name', `%${searchQuery}%`).limit(10),
        supabase.from('religion_channels').select('*').eq('is_active', true).ilike('channel_name', `%${searchQuery}%`).limit(10),
        supabase.from('youtube_playlists').select('*').eq('is_active', true).ilike('playlist_name', `%${searchQuery}%`).limit(10),
        supabase.from('religion_playlists').select('*').eq('is_active', true).ilike('playlist_name', `%${searchQuery}%`).limit(10),
        supabase.from('user_channels').select('id, name, handle, avatar_url, follower_count').eq('is_active', true).or(`name.ilike.%${searchQuery}%,handle.ilike.%${searchQuery}%`).limit(12),
      ]);
      setAppChannels((soniChannels as any[]) || []);

      const formattedVideos: Video[] = (videos || []).map(v => ({
        id: v.id,
        title: v.title,
        thumbnail: v.thumbnail_url || '',
        duration: v.duration || '0m',
        views: `${v.view_count || 0}`,
        category: v.category,
        isLive: v.is_live,
        videoUrl: v.video_url || '',
      }));

      const formattedYouTube: Video[] = (ytLibrary || []).map((v: any) => ({
        id: `yt-${v.youtube_video_id}`,
        title: v.title,
        thumbnail: v.thumbnail_url || `https://img.youtube.com/vi/${v.youtube_video_id}/hqdefault.jpg`,
        duration: v.duration || '0:00',
        views: `${v.youtube_view_count || 0}`,
        category: YOUTUBE_TO_APP_CATEGORY[v.category] || v.category?.toLowerCase() || 'culture',
        isLive: false,
        videoUrl: `https://www.youtube.com/watch?v=${v.youtube_video_id}`,
      }));

      const formattedStreams: Video[] = (streams || []).map(s => ({
        id: s.id,
        title: s.title,
        thumbnail: s.thumbnail_url || '',
        duration: s.status === 'live' ? 'LIVE' : 'OFFLINE',
        views: `${s.viewer_count || 0} watching`,
        category: s.category || 'live',
        isLive: true,
        videoUrl: s.stream_url || '',
      }));

      const combined = [...formattedVideos, ...formattedYouTube];
      let allResults = [...combined, ...formattedStreams];

      if (activeTab === 'videos') {
        allResults = combined.filter(v => v.category !== 'music');
      } else if (activeTab === 'music') {
        allResults = combined.filter(v => v.category === 'music');
      } else if (activeTab === 'live') {
        allResults = formattedStreams;
      }

      setResults(allResults);

      const savedChannels: YTItem[] = [...(dbChannels || []), ...(dbReligionChannels || [])].map((c: any) => ({
        type: 'channel' as const,
        id: c.channel_id,
        title: c.channel_name,
        thumbnail: c.thumbnail_url,
        description: 'In your library',
      }));
      const savedPlaylists: YTItem[] = [...(dbPlaylists || []), ...(dbReligionPlaylists || [])].map((p: any) => ({
        type: 'playlist' as const,
        id: p.playlist_id,
        title: p.playlist_name,
        thumbnail: p.thumbnail_url,
        description: 'In your library',
      }));
      setChannels(savedChannels);
      setPlaylists(savedPlaylists);
    } catch (error) {
      console.error('Search error:', error);
    } finally {
      setLoading(false);
    }

    // Global YouTube search (rendered inside the app)
    setYtLoading(true);
    try {
      const [v, c, p] = await Promise.all([
        ytSearch(searchQuery, 'video'),
        ytSearch(searchQuery, 'channel'),
        ytSearch(searchQuery, 'playlist'),
      ]);
      setYtVideos(v);
      setChannels(prev => {
        const ids = new Set(prev.map(i => i.id));
        return [...prev, ...c.filter(i => !ids.has(i.id))];
      });
      setPlaylists(prev => {
        const ids = new Set(prev.map(i => i.id));
        return [...prev, ...p.filter(i => !ids.has(i.id))];
      });
    } catch (e) {
      console.error('YouTube search error:', e);
    } finally {
      setYtLoading(false);
    }
  };

  useEffect(() => {
    const q = searchParams.get('q');
    if (q) {
      setQuery(q);
      performSearch(q);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams, activeTab]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) {
      setSearchParams({ q: query });
      performSearch(query);
    }
  };

  const clearSearch = () => {
    setQuery('');
    setResults([]);
    setYtVideos([]);
    setChannels([]);
    setPlaylists([]);
    setSearchParams({});
  };

  const getVideoRoute = (video: Video): string => {
    if (video.isLive || video.category === 'live') {
      return `/live/${video.id}`;
    }
    return `/watch/${video.id}`;
  };

  const openYouTubeVideo = (item: YTItem) => {
    const params = new URLSearchParams({ title: item.title, thumb: item.thumbnail || '' });
    navigate(`/watch/yt-${item.id}?${params.toString()}`);
  };

  const playFrom = (index: number) => {
    if (!browse?.items.length) return;
    const items = browse.items.map((v) => ({ id: v.id, title: v.title, thumbnail: v.thumbnail }));
    setBrowse(null);
    startQueue(items, index, browse.title);
  };

  const openBrowse = async (item: YTItem) => {
    setBrowse({ title: item.title, items: [] });
    setBrowseLoading(true);
    const { data } = await supabase.functions.invoke('youtube-search', {
      body: item.type === 'channel'
        ? { action: 'channelVideos', channelId: item.id, maxResults: 24 }
        : { action: 'playlistVideos', playlistId: item.id, maxResults: 24 },
    });
    setBrowse({ title: item.title, items: (data?.items || []) as YTItem[] });
    setBrowseLoading(false);
  };

  const tabs = [
    { id: 'all', label: 'All', icon: Search },
    { id: 'videos', label: 'Videos', icon: Film },
    { id: 'music', label: 'Music', icon: Music },
    { id: 'live', label: 'Live', icon: Radio },
    { id: 'channels', label: 'Channels', icon: Tv },
    { id: 'playlists', label: 'Playlists', icon: ListVideo },
    { id: 'youtube', label: 'YouTube', icon: Youtube },
  ] as const;

  const showInApp = ['all', 'videos', 'music', 'live'].includes(activeTab);
  const showChannels = activeTab === 'all' || activeTab === 'channels';
  const showPlaylists = activeTab === 'all' || activeTab === 'playlists';
  const showYouTube = activeTab === 'all' || activeTab === 'youtube';

  const hasAnything =
    (showInApp && results.length > 0) ||
    (showChannels && (channels.length > 0 || appChannels.length > 0)) ||
    (showPlaylists && playlists.length > 0) ||
    (showYouTube && ytVideos.length > 0);

  const ItemRow = ({ item, onClick, rounded }: { item: YTItem; onClick: () => void; rounded?: boolean }) => (
    <button
      onClick={onClick}
      className="w-full flex items-center gap-3 p-2 rounded-lg hover:bg-muted/60 transition-colors text-left"
    >
      <img
        src={item.thumbnail || ''}
        alt={item.title}
        loading="lazy"
        className={`w-24 h-16 object-cover bg-muted flex-shrink-0 ${rounded ? 'rounded-full w-16 h-16' : 'rounded-md'}`}
      />
      <div className="min-w-0 flex-1">
        <p className="font-semibold text-foreground text-sm line-clamp-2">{item.title}</p>
        <p className="text-xs text-muted-foreground line-clamp-1 mt-0.5">
          {item.channelTitle || item.description || ''}
        </p>
      </div>
      <PlayCircle className="w-5 h-5 text-muted-foreground flex-shrink-0" />
    </button>
  );

  const page = (
    <div className={`min-h-screen bg-background ${design === 'youtube' ? 'pb-8' : 'pb-24'}`}>
      {/* Search Header */}
      <div className={`sticky z-30 bg-background border-b border-border ${design === 'youtube' ? 'top-14' : 'top-0'}`}>
        <form onSubmit={handleSearch} className={`p-4 ${design === 'youtube' ? 'md:hidden' : ''}`}>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
            <Input
              type="text"
              placeholder="Search videos, channels, playlists, YouTube..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="pl-10 pr-10 h-12 bg-muted/50"
              autoFocus
            />
            {query && (
              <button
                type="button"
                onClick={clearSearch}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                <X className="w-5 h-5" />
              </button>
            )}
          </div>
        </form>

        {/* Tabs */}
        <div className="flex gap-2 px-4 pb-3 overflow-x-auto">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <Button
                key={tab.id}
                variant={activeTab === tab.id ? 'default' : 'outline'}
                size="sm"
                className="flex-shrink-0 gap-1.5"
                onClick={() => setActiveTab(tab.id)}
              >
                <Icon className="w-4 h-4" />
                {tab.label}
              </Button>
            );
          })}
        </div>
      </div>

      {/* Results */}
      <div className="p-4 max-w-5xl mx-auto">
        {loading ? (
          <div className="flex justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
          </div>
        ) : query ? (
          <div className="space-y-8">
            {showInApp && results.length > 0 && (
              <section>
                <h2 className="text-sm font-bold text-foreground mb-3">In SONI TV ({results.length})</h2>
                <div className="space-y-3">
                  {results.map((video) => (
                    <VideoCard
                      key={video.id}
                      video={video}
                      variant="horizontal"
                      onClick={() => navigate(getVideoRoute(video))}
                    />
                  ))}
                </div>
              </section>
            )}

            {showChannels && appChannels.length > 0 && (
              <section>
                <h2 className="text-sm font-bold text-foreground mb-3 flex items-center gap-2">
                  <Tv className="w-4 h-4" /> SONI TV Channels
                </h2>
                <div className="space-y-1 md:grid md:grid-cols-2 md:gap-2 md:space-y-0">
                  {appChannels.map((c) => (
                    <button
                      key={c.id}
                      onClick={() => navigate(`/channel/${c.handle}`)}
                      className="w-full flex items-center gap-3 p-2 rounded-lg hover:bg-muted/60 transition-colors text-left"
                    >
                      <div className="w-16 h-16 rounded-full bg-muted overflow-hidden flex items-center justify-center flex-shrink-0">
                        {c.avatar_url
                          ? <img src={c.avatar_url} alt={`${c.name} logo`} loading="lazy" className="w-full h-full object-cover" />
                          : <Tv className="w-5 h-5 text-muted-foreground" />}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold text-foreground text-sm line-clamp-1">{c.name}</p>
                        <p className="text-xs text-muted-foreground line-clamp-1 mt-0.5">
                          @{c.handle} • {c.follower_count} follower{c.follower_count === 1 ? '' : 's'}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              </section>
            )}

            {showChannels && channels.length > 0 && (
              <section>
                <h2 className="text-sm font-bold text-foreground mb-3 flex items-center gap-2">
                  <Tv className="w-4 h-4" /> YouTube & library channels
                </h2>
                <div className="space-y-1 md:grid md:grid-cols-2 md:gap-2 md:space-y-0">
                  {channels.map((c) => (
                    <ItemRow key={`ch-${c.id}`} item={c} rounded onClick={() => openBrowse(c)} />
                  ))}
                </div>
              </section>
            )}

            {showPlaylists && playlists.length > 0 && (
              <section>
                <h2 className="text-sm font-bold text-foreground mb-3 flex items-center gap-2">
                  <ListVideo className="w-4 h-4" /> Playlists
                </h2>
                <div className="space-y-1 md:grid md:grid-cols-2 md:gap-2 md:space-y-0">
                  {playlists.map((p) => (
                    <ItemRow key={`pl-${p.id}`} item={p} onClick={() => openBrowse(p)} />
                  ))}
                </div>
              </section>
            )}

            {showYouTube && (
              <section>
                <h2 className="text-sm font-bold text-foreground mb-3 flex items-center gap-2">
                  <Youtube className="w-4 h-4" /> From YouTube
                </h2>
                {ytLoading ? (
                  <div className="flex items-center gap-2 text-muted-foreground text-sm py-4">
                    <Loader2 className="w-4 h-4 animate-spin" /> Searching YouTube...
                  </div>
                ) : ytVideos.length > 0 ? (
                  <div className="space-y-1 md:grid md:grid-cols-2 md:gap-2 md:space-y-0">
                    {ytVideos.map((v) => (
                      <ItemRow key={`yt-${v.id}`} item={v} onClick={() => openYouTubeVideo(v)} />
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">No YouTube results.</p>
                )}
              </section>
            )}

            {!hasAnything && !ytLoading && (
              <div className="text-center py-12">
                <Search className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="font-semibold text-foreground">No results found</h3>
                <p className="text-muted-foreground mt-1">Try different keywords</p>
              </div>
            )}
          </div>
        ) : (
          <div className="text-center py-12">
            <Search className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="font-semibold text-foreground">Search for content</h3>
            <p className="text-muted-foreground mt-1">Videos, channels, playlists and YouTube — all inside the app</p>
          </div>
        )}
      </div>

      {/* Channel / playlist browser */}
      <Dialog open={!!browse} onOpenChange={(o) => !o && setBrowse(null)}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="line-clamp-2 pr-6">{browse?.title}</DialogTitle>
          </DialogHeader>
          {browseLoading ? (
            <div className="flex items-center gap-2 text-muted-foreground text-sm py-8 justify-center">
              <Loader2 className="w-4 h-4 animate-spin" /> Loading videos...
            </div>
          ) : browse?.items.length ? (
            <div className="space-y-1">
              <div className="flex items-center justify-between pb-2">
                <p className="text-xs text-muted-foreground">{browse.items.length} videos</p>
                <Button size="sm" className="gap-1.5" onClick={() => playFrom(0)}>
                  <ListVideo className="w-4 h-4" /> Play all
                </Button>
              </div>
              {browse.items.map((v, index) => (
                <ItemRow
                  key={v.id}
                  item={v}
                  onClick={() => playFrom(index)}
                />
              ))}
            </div>

          ) : (
            <p className="text-sm text-muted-foreground py-6 text-center">No videos found.</p>
          )}
        </DialogContent>
      </Dialog>

      {design !== 'youtube' && <BottomNav />}
    </div>
  );

  return design === 'youtube' ? <YouTubeLayout>{page}</YouTubeLayout> : page;
};

export default SearchPage;
