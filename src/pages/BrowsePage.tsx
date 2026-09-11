import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { ArrowLeft, ExternalLink, RotateCw, Globe, AlertTriangle, Home } from 'lucide-react';

interface WebsiteItem {
  id: string;
  name: string;
  url: string;
  logo_url: string | null;
  description: string | null;
}

const BrowsePage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [site, setSite] = useState<WebsiteItem | null>(null);
  const [status, setStatus] = useState<'loading-site' | 'loading-page' | 'ready' | 'error'>('loading-site');
  const [reloadKey, setReloadKey] = useState(0);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { data } = await supabase
        .from('websites')
        .select('id, name, url, logo_url, description')
        .eq('id', id)
        .maybeSingle();
      if (cancelled) return;
      if (!data) { setStatus('error'); return; }
      setSite(data as WebsiteItem);
      setStatus('loading-page');
    })();
    return () => { cancelled = true; };
  }, [id]);

  useEffect(() => {
    if (status !== 'loading-page') return;
    timerRef.current = window.setTimeout(() => setStatus('error'), 12000);
    return () => { if (timerRef.current) window.clearTimeout(timerRef.current); };
  }, [status, reloadKey]);

  const openExternal = () => {
    if (site) window.open(site.url, '_blank', 'noopener,noreferrer');
  };

  const retry = () => {
    setStatus('loading-page');
    setReloadKey(k => k + 1);
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="sticky top-0 z-50 flex items-center gap-2 px-3 h-14 border-b border-border bg-card/95 backdrop-blur">
        <Button variant="ghost" size="icon" onClick={() => navigate(-1)} aria-label="Go back">
          <ArrowLeft className="w-5 h-5" />
        </Button>
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <span className="w-8 h-8 rounded-full overflow-hidden bg-muted flex items-center justify-center shrink-0">
            {site?.logo_url
              ? <img src={site.logo_url} alt="" className="w-full h-full object-cover" />
              : <Globe className="w-4 h-4 text-muted-foreground" />}
          </span>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-foreground truncate">{site?.name || 'Loading…'}</p>
            <p className="text-[11px] text-muted-foreground truncate">{site?.url}</p>
          </div>
        </div>
        <Button variant="ghost" size="icon" onClick={retry} aria-label="Reload">
          <RotateCw className="w-4 h-4" />
        </Button>
        <Button variant="ghost" size="icon" onClick={openExternal} aria-label="Open in browser">
          <ExternalLink className="w-4 h-4" />
        </Button>
      </header>

      <div className="relative flex-1">
        {site && status !== 'error' && (
          <iframe
            key={reloadKey}
            src={site.url}
            title={site.name}
            className="w-full h-[calc(100vh-3.5rem)] border-0 bg-background"
            sandbox="allow-scripts allow-forms allow-popups allow-same-origin"
            referrerPolicy="no-referrer"
            onLoad={() => {
              if (timerRef.current) window.clearTimeout(timerRef.current);
              setStatus('ready');
            }}
          />
        )}

        {status !== 'ready' && status !== 'error' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-background">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary" />
            <p className="text-sm text-muted-foreground">Opening {site?.name || 'website'}…</p>
          </div>
        )}

        {status === 'error' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 px-8 text-center bg-background">
            <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center">
              <AlertTriangle className="w-8 h-8 text-accent" />
            </div>
            <div>
              <p className="font-semibold text-foreground">This website can't open inside the app</p>
              <p className="text-sm text-muted-foreground mt-1">
                {site?.name || 'The site'} blocks in-app viewing or is taking too long to respond.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3">
              {site && (
                <Button onClick={openExternal} className="gap-2">
                  <ExternalLink className="w-4 h-4" /> Open in Browser
                </Button>
              )}
              <Button variant="outline" onClick={retry} className="gap-2">
                <RotateCw className="w-4 h-4" /> Try again
              </Button>
              <Button variant="ghost" onClick={() => navigate('/')} className="gap-2">
                <Home className="w-4 h-4" /> Home
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default BrowsePage;
