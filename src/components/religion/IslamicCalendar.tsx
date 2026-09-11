import { useState, useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Star, Moon } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

interface HijriDate {
  day: number;
  month: { number: number; en: string; ar: string };
  year: number;
  designation: { abbreviated: string; expanded: string };
  weekday: { en: string; ar: string };
}

interface IslamicEvent {
  id: string;
  name: string;
  name_arabic: string;
  hijri_month: number;
  hijri_day: number;
  description: string;
}

const hijriMonths = [
  { en: "Muharram", ar: "محرم" }, { en: "Safar", ar: "صفر" },
  { en: "Rabi' I", ar: "ربيع الأول" }, { en: "Rabi' II", ar: "ربيع الثاني" },
  { en: "Jumada I", ar: "جمادى الأولى" }, { en: "Jumada II", ar: "جمادى الآخرة" },
  { en: "Rajab", ar: "رجب" }, { en: "Sha'ban", ar: "شعبان" },
  { en: "Ramadan", ar: "رمضان" }, { en: "Shawwal", ar: "شوال" },
  { en: "Dhul Qa'dah", ar: "ذو القعدة" }, { en: "Dhul Hijjah", ar: "ذو الحجة" },
];

const IslamicCalendar = () => {
  const [hijriDate, setHijriDate] = useState<HijriDate | null>(null);
  const [gregorianDate, setGregorianDate] = useState("");
  const [loading, setLoading] = useState(true);
  const [upcomingEvents, setUpcomingEvents] = useState<IslamicEvent[]>([]);

  useEffect(() => {
    const init = async () => {
      try {
        // Fetch Hijri date and DB events in parallel
        const today = new Date();
        const dateStr = `${today.getDate()}-${today.getMonth() + 1}-${today.getFullYear()}`;

        const [hijriRes, eventsRes] = await Promise.all([
          fetch(`https://api.aladhan.com/v1/gpiToH/${dateStr}`),
          supabase.from('islamic_events').select('*').eq('is_active', true).order('sort_order'),
        ]);

        const hijriData = await hijriRes.json();
        const dbEvents: IslamicEvent[] = (eventsRes.data || []) as any;

        if (hijriData.code === 200) {
          setHijriDate(hijriData.data.hijri);
          setGregorianDate(
            `${hijriData.data.gregorian.weekday.en}, ${hijriData.data.gregorian.day} ${hijriData.data.gregorian.month.en} ${hijriData.data.gregorian.year}`
          );

          const cm = hijriData.data.hijri.month.number;
          const cd = parseInt(hijriData.data.hijri.day);

          const sorted = dbEvents
            .map(e => ({ ...e, daysAway: calcDays(cm, cd, e.hijri_month, e.hijri_day) }))
            .sort((a, b) => a.daysAway - b.daysAway)
            .slice(0, 4);

          setUpcomingEvents(sorted);
        }
      } catch (err) {
        console.error('Error:', err);
      } finally {
        setLoading(false);
      }
    };
    init();
  }, []);

  const calcDays = (cm: number, cd: number, em: number, ed: number) => {
    const cur = (cm - 1) * 30 + cd;
    let evt = (em - 1) * 30 + ed;
    if (evt < cur) evt += 354;
    return evt - cur;
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-40 bg-muted animate-pulse rounded-lg" />
        {[...Array(4)].map((_, i) => <div key={i} className="h-20 bg-muted animate-pulse rounded-lg" />)}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Current Hijri Date */}
      <Card className="bg-gradient-to-br from-indigo-600 to-purple-700 border-none text-white overflow-hidden relative">
        <div className="absolute top-0 right-0 opacity-10">
          <Moon className="w-32 h-32 -mt-8 -mr-8" />
        </div>
        <CardContent className="pt-6 relative">
          <div className="text-center">
            <p className="text-indigo-200 text-sm">{gregorianDate}</p>
            <div className="my-4">
              <h2 className="text-4xl font-bold">{hijriDate?.day}</h2>
              <p className="text-xl mt-1">{hijriDate?.month.en}</p>
              <p className="text-2xl font-arabic text-indigo-200">{hijriDate?.month.ar}</p>
            </div>
            <div className="flex items-center justify-center gap-2">
              <span className="text-lg">{hijriDate?.year}</span>
              <span className="text-sm text-indigo-200">{hijriDate?.designation.abbreviated}</span>
            </div>
            <p className="text-sm text-indigo-200 mt-2">
              {hijriDate?.weekday.en} • {hijriDate?.weekday.ar}
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Upcoming Events */}
      <div>
        <h3 className="font-semibold mb-3 flex items-center gap-2">
          <Star className="w-4 h-4 text-yellow-500" />
          Upcoming Islamic Events
        </h3>
        <div className="space-y-3">
          {upcomingEvents.length === 0 ? (
            <p className="text-center py-6 text-muted-foreground">No upcoming events</p>
          ) : upcomingEvents.map((event) => (
            <Card key={event.id}>
              <CardContent className="p-4">
                <div className="flex items-start justify-between">
                  <div>
                    <h4 className="font-medium">{event.name}</h4>
                    <p className="text-sm text-muted-foreground font-arabic">{event.name_arabic}</p>
                    <p className="text-xs text-muted-foreground mt-1">{event.description}</p>
                  </div>
                  <span className="text-xs bg-primary/10 text-primary px-2 py-1 rounded-full">
                    {event.hijri_day}/{event.hijri_month}
                  </span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      {/* Islamic Months */}
      <div>
        <h3 className="font-semibold mb-3">Islamic Months</h3>
        <div className="grid grid-cols-3 gap-2 text-center">
          {hijriMonths.map((month, index) => (
            <Card key={index} className={hijriDate?.month.number === index + 1 ? 'bg-primary text-primary-foreground' : 'bg-card'}>
              <CardContent className="p-2">
                <p className="text-xs font-medium">{month.en}</p>
                <p className="text-xs opacity-70">{month.ar}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
};

export default IslamicCalendar;
