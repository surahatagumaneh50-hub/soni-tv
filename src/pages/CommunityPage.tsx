import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, Globe, MapPin, Filter } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import AnnouncementsList from '@/components/community/AnnouncementsList';
import NewsList from '@/components/community/NewsList';
import CommunityVideosList from '@/components/community/CommunityVideosList';
import EventsCalendar from '@/components/community/EventsCalendar';

const CommunityPage = () => {
  const navigate = useNavigate();
  const [selectedLocation, setSelectedLocation] = useState<string>('all');
  const [activeTab, setActiveTab] = useState('announcements');

  const { data: locations } = useQuery({
    queryKey: ['locations'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('locations')
        .select('*')
        .order('country');
      if (error) throw error;
      return data;
    }
  });

  return (
    <div className="min-h-screen bg-background pb-24">
      {/* Header */}
      <div className="sticky top-0 z-40 bg-background/95 backdrop-blur-sm border-b border-border">
        <div className="flex items-center justify-between p-4">
          <div className="flex items-center gap-3">
            <button onClick={() => navigate(-1)} className="p-2 hover:bg-accent rounded-full">
              <ChevronLeft className="w-5 h-5" />
            </button>
            <div>
              <h1 className="text-xl font-bold">Community Hub</h1>
              <p className="text-xs text-muted-foreground">Soninke Community Worldwide</p>
            </div>
          </div>
          <Globe className="w-6 h-6 text-primary" />
        </div>

        {/* Location Filter */}
        <div className="px-4 pb-3">
          <Select value={selectedLocation} onValueChange={setSelectedLocation}>
            <SelectTrigger className="w-full">
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4" />
                <SelectValue placeholder="Filter by location" />
              </div>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Locations</SelectItem>
              {locations?.map((loc) => (
                <SelectItem key={loc.id} value={loc.id}>
                  {loc.city ? `${loc.city}, ${loc.country}` : loc.country}
                  {loc.diaspora_group && ` (${loc.diaspora_group})`}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="w-full justify-start px-4 bg-transparent border-b rounded-none h-auto pb-0">
            <TabsTrigger 
              value="announcements" 
              className="data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none pb-3"
            >
              📢 Announcements
            </TabsTrigger>
            <TabsTrigger 
              value="news" 
              className="data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none pb-3"
            >
              📰 News
            </TabsTrigger>
            <TabsTrigger 
              value="videos" 
              className="data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none pb-3"
            >
              🎥 Videos
            </TabsTrigger>
            <TabsTrigger 
              value="events" 
              className="data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none pb-3"
            >
              🗓️ Events
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {/* Content */}
      <div className="p-4">
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsContent value="announcements" className="mt-0">
            <AnnouncementsList locationId={selectedLocation === 'all' ? undefined : selectedLocation} />
          </TabsContent>
          <TabsContent value="news" className="mt-0">
            <NewsList locationId={selectedLocation === 'all' ? undefined : selectedLocation} />
          </TabsContent>
          <TabsContent value="videos" className="mt-0">
            <CommunityVideosList locationId={selectedLocation === 'all' ? undefined : selectedLocation} />
          </TabsContent>
          <TabsContent value="events" className="mt-0">
            <EventsCalendar locationId={selectedLocation === 'all' ? undefined : selectedLocation} />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default CommunityPage;
