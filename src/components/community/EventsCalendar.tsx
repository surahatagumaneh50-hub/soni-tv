import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Calendar } from '@/components/ui/calendar';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Calendar as CalendarIcon, MapPin, Clock } from 'lucide-react';
import { format, isSameDay, startOfMonth, endOfMonth, addMonths } from 'date-fns';

interface EventsCalendarProps {
  locationId?: string;
}

const EventsCalendar = ({ locationId }: EventsCalendarProps) => {
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(new Date());
  const [currentMonth, setCurrentMonth] = useState(new Date());

  const { data: events, isLoading } = useQuery({
    queryKey: ['community_events', locationId, currentMonth],
    queryFn: async () => {
      const monthStart = startOfMonth(currentMonth);
      const monthEnd = endOfMonth(addMonths(currentMonth, 1));

      let query = supabase
        .from('community_events')
        .select(`
          *,
          locations (country, city, diaspora_group)
        `)
        .eq('status', 'approved')
        .gte('event_date', monthStart.toISOString())
        .lte('event_date', monthEnd.toISOString())
        .order('event_date', { ascending: true });

      if (locationId) {
        query = query.eq('location_id', locationId);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data;
    }
  });

  const eventDates = events?.map(e => new Date(e.event_date)) || [];
  
  const selectedDayEvents = events?.filter(e => 
    selectedDate && isSameDay(new Date(e.event_date), selectedDate)
  ) || [];

  const upcomingEvents = events?.filter(e => 
    new Date(e.event_date) >= new Date()
  ).slice(0, 5) || [];

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-80 w-full rounded-lg" />
        <Skeleton className="h-40 w-full rounded-lg" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Calendar */}
      <Card>
        <CardContent className="p-4">
          <Calendar
            mode="single"
            selected={selectedDate}
            onSelect={setSelectedDate}
            onMonthChange={setCurrentMonth}
            className="rounded-md w-full"
            modifiers={{
              hasEvent: eventDates
            }}
            modifiersStyles={{
              hasEvent: {
                backgroundColor: 'hsl(var(--primary))',
                color: 'hsl(var(--primary-foreground))',
                borderRadius: '50%'
              }
            }}
          />
        </CardContent>
      </Card>

      {/* Selected Day Events */}
      {selectedDate && selectedDayEvents.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-lg flex items-center gap-2">
              <CalendarIcon className="w-5 h-5" />
              {format(selectedDate, 'MMMM d, yyyy')}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {selectedDayEvents.map((event) => (
              <div 
                key={event.id} 
                className="p-3 bg-muted rounded-lg"
              >
                <h4 className="font-semibold">{event.title}</h4>
                {event.description && (
                  <p className="text-sm text-muted-foreground mt-1 line-clamp-2">
                    {event.description}
                  </p>
                )}
                <div className="flex flex-wrap items-center gap-3 mt-2 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {format(new Date(event.event_date), 'h:mm a')}
                  </span>
                  {event.venue && (
                    <span className="flex items-center gap-1">
                      <MapPin className="w-3 h-3" />
                      {event.venue}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Upcoming Events */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-lg">Upcoming Events</CardTitle>
        </CardHeader>
        <CardContent>
          {upcomingEvents.length === 0 ? (
            <p className="text-muted-foreground text-sm py-4 text-center">
              No upcoming events
            </p>
          ) : (
            <div className="space-y-3">
              {upcomingEvents.map((event) => {
                const location = event.locations;
                const locationText = location 
                  ? location.city 
                    ? `${location.city}, ${location.country}` 
                    : location.country
                  : null;

                return (
                  <div 
                    key={event.id} 
                    className="flex gap-4 p-3 bg-muted/50 rounded-lg hover:bg-muted transition-colors cursor-pointer"
                    onClick={() => setSelectedDate(new Date(event.event_date))}
                  >
                    <div className="flex-shrink-0 w-14 text-center">
                      <div className="text-2xl font-bold text-primary">
                        {format(new Date(event.event_date), 'd')}
                      </div>
                      <div className="text-xs text-muted-foreground uppercase">
                        {format(new Date(event.event_date), 'MMM')}
                      </div>
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="font-semibold truncate">{event.title}</h4>
                      <div className="flex flex-wrap items-center gap-2 mt-1 text-xs text-muted-foreground">
                        <span>{format(new Date(event.event_date), 'h:mm a')}</span>
                        {locationText && (
                          <>
                            <span>•</span>
                            <span>{locationText}</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default EventsCalendar;
