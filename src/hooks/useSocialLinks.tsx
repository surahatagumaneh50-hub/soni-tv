import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';

export interface SocialLinks {
  email: string;
  whatsapp: string;
  tiktok: string;
  youtube: string;
  instagram: string;
  whatsapp_channel: string;
  telegram: string;
}

const DEFAULT_LINKS: SocialLinks = {
  email: 'surahatagumaneh95@gmail.com',
  whatsapp: '+34641149273',
  tiktok: '',
  youtube: '',
  instagram: '',
  whatsapp_channel: '',
  telegram: '',
};

export function useSocialLinks() {
  const [links, setLinks] = useState<SocialLinks>(DEFAULT_LINKS);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetch = async () => {
      const { data } = await supabase
        .from('app_settings')
        .select('value')
        .eq('key', 'social_links')
        .single();

      if (data?.value && typeof data.value === 'object') {
        setLinks({ ...DEFAULT_LINKS, ...(data.value as Partial<SocialLinks>) });
      }
      setLoading(false);
    };

    fetch();

    const channel = supabase
      .channel('social_links_changes')
      .on('postgres_changes', {
        event: '*', schema: 'public', table: 'app_settings', filter: 'key=eq.social_links'
      }, (payload: any) => {
        const val = payload.new?.value;
        if (val && typeof val === 'object') {
          setLinks({ ...DEFAULT_LINKS, ...(val as Partial<SocialLinks>) });
        }
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, []);

  return { links, loading };
}
