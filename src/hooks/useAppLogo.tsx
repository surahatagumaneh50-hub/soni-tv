import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';

const DEFAULT_LOGO = '/logo.png';

export function useAppLogo() {
  const [logoUrl, setLogoUrl] = useState(DEFAULT_LOGO);

  useEffect(() => {
    const fetchLogo = async () => {
      const { data } = await supabase
        .from('app_settings')
        .select('value')
        .eq('key', 'app_logo')
        .single();

      if (data?.value && typeof data.value === 'string' && data.value.trim() !== '') {
        setLogoUrl(data.value);
      }
    };

    fetchLogo();

    // Listen for realtime changes
    const channel = supabase
      .channel('app_logo_changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'app_settings', filter: 'key=eq.app_logo' },
        (payload: any) => {
          const newValue = payload.new?.value;
          if (newValue && typeof newValue === 'string' && newValue.trim() !== '') {
            setLogoUrl(newValue);
          } else {
            setLogoUrl(DEFAULT_LOGO);
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  return logoUrl;
}
