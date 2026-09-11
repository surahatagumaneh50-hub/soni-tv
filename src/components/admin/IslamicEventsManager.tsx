import { useState, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { supabase } from '@/integrations/supabase/client';
import { Plus, Trash2, Edit, Save, X, Star, Moon } from 'lucide-react';
import { toast } from 'sonner';

interface IslamicEvent {
  id: string;
  name: string;
  name_arabic: string;
  hijri_month: number;
  hijri_day: number;
  description: string;
  is_active: boolean;
  sort_order: number;
}

const hijriMonths = [
  'Muharram', 'Safar', "Rabi' I", "Rabi' II", 'Jumada I', 'Jumada II',
  'Rajab', "Sha'ban", 'Ramadan', 'Shawwal', "Dhul Qa'dah", 'Dhul Hijjah',
];

const IslamicEventsManager = () => {
  const [events, setEvents] = useState<IslamicEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({
    name: '', name_arabic: '', hijri_month: 1, hijri_day: 1, description: '',
  });

  useEffect(() => { fetchEvents(); }, []);

  const fetchEvents = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('islamic_events')
      .select('*')
      .order('sort_order', { ascending: true });
    if (!error) setEvents(data || []);
    setLoading(false);
  };

  const handleAdd = async () => {
    if (!form.name.trim()) { toast.error('Event name is required'); return; }
    const { error } = await supabase.from('islamic_events').insert({
      name: form.name, name_arabic: form.name_arabic,
      hijri_month: form.hijri_month, hijri_day: form.hijri_day,
      description: form.description, sort_order: events.length + 1,
    });
    if (error) toast.error('Failed to add event');
    else { toast.success('Event added'); resetForm(); fetchEvents(); }
  };

  const handleUpdate = async (id: string) => {
    if (!form.name.trim()) { toast.error('Event name is required'); return; }
    const { error } = await supabase.from('islamic_events').update({
      name: form.name, name_arabic: form.name_arabic,
      hijri_month: form.hijri_month, hijri_day: form.hijri_day,
      description: form.description,
    }).eq('id', id);
    if (error) toast.error('Failed to update');
    else { toast.success('Event updated'); resetForm(); fetchEvents(); }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this event?')) return;
    const { error } = await supabase.from('islamic_events').delete().eq('id', id);
    if (error) toast.error('Failed to delete');
    else { toast.success('Event deleted'); fetchEvents(); }
  };

  const toggleActive = async (id: string, current: boolean) => {
    await supabase.from('islamic_events').update({ is_active: !current }).eq('id', id);
    fetchEvents();
  };

  const startEdit = (event: IslamicEvent) => {
    setEditingId(event.id);
    setShowAdd(false);
    setForm({
      name: event.name, name_arabic: event.name_arabic,
      hijri_month: event.hijri_month, hijri_day: event.hijri_day,
      description: event.description,
    });
  };

  const resetForm = () => {
    setEditingId(null);
    setShowAdd(false);
    setForm({ name: '', name_arabic: '', hijri_month: 1, hijri_day: 1, description: '' });
  };

  if (loading) return <div className="text-center py-8 text-muted-foreground">Loading events...</div>;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold flex items-center gap-2">
          <Moon className="w-5 h-5 text-indigo-500" />
          Islamic Events ({events.length})
        </h3>
        <Button size="sm" onClick={() => { resetForm(); setShowAdd(true); }}>
          <Plus className="w-4 h-4 mr-1" /> Add Event
        </Button>
      </div>

      {/* Add/Edit Form */}
      {(showAdd || editingId) && (
        <Card className="p-4 border-primary/30">
          <h4 className="font-medium mb-3">{editingId ? 'Edit Event' : 'Add New Event'}</h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input placeholder="Event name (English)" value={form.name}
              onChange={e => setForm(p => ({ ...p, name: e.target.value }))} />
            <Input placeholder="Event name (Arabic)" value={form.name_arabic} dir="rtl"
              onChange={e => setForm(p => ({ ...p, name_arabic: e.target.value }))} />
            <div>
              <label className="text-xs text-muted-foreground">Hijri Month</label>
              <select className="w-full mt-1 rounded-md border bg-background px-3 py-2 text-sm"
                value={form.hijri_month} onChange={e => setForm(p => ({ ...p, hijri_month: Number(e.target.value) }))}>
                {hijriMonths.map((m, i) => <option key={i} value={i + 1}>{i + 1} - {m}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs text-muted-foreground">Hijri Day</label>
              <Input type="number" min={1} max={30} value={form.hijri_day}
                onChange={e => setForm(p => ({ ...p, hijri_day: Number(e.target.value) }))} />
            </div>
            <div className="sm:col-span-2">
              <Input placeholder="Description" value={form.description}
                onChange={e => setForm(p => ({ ...p, description: e.target.value }))} />
            </div>
          </div>
          <div className="flex gap-2 mt-3">
            <Button size="sm" variant="outline" onClick={resetForm}><X className="w-4 h-4 mr-1" /> Cancel</Button>
            <Button size="sm" onClick={() => editingId ? handleUpdate(editingId) : handleAdd()}>
              <Save className="w-4 h-4 mr-1" /> {editingId ? 'Save' : 'Add'}
            </Button>
          </div>
        </Card>
      )}

      {/* Events List */}
      <div className="space-y-2">
        {events.map(event => (
          <Card key={event.id} className={`p-3 ${!event.is_active ? 'opacity-50' : ''}`}>
            <div className="flex items-center justify-between">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <Star className="w-4 h-4 text-yellow-500 shrink-0" />
                  <span className="font-medium truncate">{event.name}</span>
                  {event.name_arabic && (
                    <span className="text-sm text-muted-foreground">{event.name_arabic}</span>
                  )}
                </div>
                <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground">
                  <span>{hijriMonths[event.hijri_month - 1]} {event.hijri_day}</span>
                  <span>•</span>
                  <span>{event.description}</span>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0 ml-2">
                <Switch checked={event.is_active} onCheckedChange={() => toggleActive(event.id, event.is_active)} />
                <Button size="icon" variant="ghost" onClick={() => startEdit(event)}>
                  <Edit className="w-4 h-4" />
                </Button>
                <Button size="icon" variant="ghost" className="text-destructive" onClick={() => handleDelete(event.id)}>
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </Card>
        ))}
        {events.length === 0 && (
          <p className="text-center py-6 text-muted-foreground">No events yet. Add your first Islamic event.</p>
        )}
      </div>
    </div>
  );
};

export default IslamicEventsManager;
