import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Globe } from 'lucide-react';

interface WebsiteItem {
  id: string;
  name: string;
  url: string;
  logo_url: string | null;
  category: string;
}

export const WebsitesRow = () => {
  const [sites, setSites] = useState<WebsiteItem[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  const fetchSites = async () => {
    const { data } = await supabase
      .from('websites')
      .select('id, name, url, logo_url, category')
      .eq('is_active', true)
      .order('sort_order', { ascending: true });
    setSites((data as WebsiteItem[]) || []);
    setLoading(false);
  };

  useEffect(() => {
    fetchSites();
    const channel = supabase
      .channel('websites-row')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'websites' }, fetchSites)
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, []);

  if (loading || sites.length === 0) return null;

  return (
    <section className="mt-5">
      <h2 className="px-4 text-lg font-bold text-foreground mb-3">🌐 Soninke Websites</h2>
      <div className="flex gap-4 overflow-x-auto px-4 pb-2 scrollbar-hide snap-x">
        {sites.map((site) => (
          <button
            key={site.id}
            onClick={() => navigate(`/browse/${site.id}`)}
            className="flex flex-col items-center gap-2 shrink-0 snap-start group"
            aria-label={`Open ${site.name}`}
          >
            <span className="p-[3px] rounded-full bg-gradient-to-tr from-primary via-accent to-primary group-active:scale-95 transition-transform">
              <span className="block p-[2px] rounded-full bg-background">
                <span className="block w-16 h-16 md:w-20 md:h-20 rounded-full overflow-hidden bg-muted flex items-center justify-center">
                  {site.logo_url ? (
                    <img
                      src={site.logo_url}
                      alt={`${site.name} logo`}
                      loading="lazy"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <Globe className="w-7 h-7 text-muted-foreground" />
                  )}
                </span>
              </span>
            </span>
            <span className="text-xs md:text-sm text-foreground max-w-[5.5rem] truncate text-center">
              {site.name}
            </span>
          </button>
        ))}
      </div>
    </section>
  );
};
