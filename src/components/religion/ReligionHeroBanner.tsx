import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { BookOpen, ChevronLeft, ChevronRight } from 'lucide-react';

interface Banner {
  id: string;
  image_url: string;
  link_url: string;
  alt_text: string;
}

const ReligionHeroBanner = () => {
  const [banners, setBanners] = useState<Banner[]>([]);
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    const fetchBanners = async () => {
      const { data } = await supabase
        .from('religion_banners')
        .select('id, image_url, link_url, alt_text')
        .eq('is_active', true)
        .order('sort_order', { ascending: true });
      if (data && data.length > 0) setBanners(data);
    };
    fetchBanners();
  }, []);

  // Auto-advance
  useEffect(() => {
    if (banners.length <= 1) return;
    const timer = setInterval(() => setCurrent(c => (c + 1) % banners.length), 5000);
    return () => clearInterval(timer);
  }, [banners.length]);

  const goTo = useCallback((idx: number) => {
    setCurrent(((idx % banners.length) + banners.length) % banners.length);
  }, [banners.length]);

  // Fallback static banner if no DB banners
  if (banners.length === 0) {
    return (
      <div className="relative rounded-2xl overflow-hidden mb-6 bg-gradient-to-br from-emerald-900 to-emerald-700">
        <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1564769625905-50e93615e769?w=800')] bg-cover bg-center opacity-30" />
        <div className="relative p-6 text-center">
          <BookOpen className="w-12 h-12 mx-auto mb-3 text-emerald-300" />
          <h1 className="text-2xl font-bold text-white mb-2">دين - Religion</h1>
          <p className="text-emerald-100 text-sm">Quran, Islamic audio & spiritual lessons</p>
        </div>
      </div>
    );
  }

  const banner = banners[current];

  const Wrapper = banner.link_url ? 'a' : 'div';
  const wrapperProps = banner.link_url ? { href: banner.link_url, target: '_blank', rel: 'noopener noreferrer' } : {};

  return (
    <div className="relative rounded-2xl overflow-hidden mb-6 group">
      <Wrapper {...wrapperProps} className="block">
        <img
          src={banner.image_url}
          alt={banner.alt_text || 'Religion banner'}
          className="w-full h-40 sm:h-52 object-cover transition-transform duration-500"
        />
      </Wrapper>

      {banners.length > 1 && (
        <>
          <button
            onClick={() => goTo(current - 1)}
            className="absolute left-2 top-1/2 -translate-y-1/2 bg-black/40 hover:bg-black/60 text-white rounded-full p-1.5 opacity-0 group-hover:opacity-100 transition-opacity"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            onClick={() => goTo(current + 1)}
            className="absolute right-2 top-1/2 -translate-y-1/2 bg-black/40 hover:bg-black/60 text-white rounded-full p-1.5 opacity-0 group-hover:opacity-100 transition-opacity"
          >
            <ChevronRight className="w-4 h-4" />
          </button>

          <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex gap-1.5">
            {banners.map((_, i) => (
              <button
                key={i}
                onClick={() => setCurrent(i)}
                className={`w-2 h-2 rounded-full transition-all ${i === current ? 'bg-white w-4' : 'bg-white/50'}`}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
};

export default ReligionHeroBanner;
