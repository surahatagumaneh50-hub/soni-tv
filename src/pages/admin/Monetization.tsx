import { useEffect, useState } from 'react';
import { AdminLayout } from '@/components/admin/AdminLayout';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { supabase } from '@/integrations/supabase/client';
import { CreditCard, DollarSign, Users, TrendingUp, Plus, Edit, Trash2 } from 'lucide-react';
import { toast } from 'sonner';

interface SubscriptionPlan {
  id: string;
  name: string;
  description: string | null;
  price: number;
  currency: string;
  duration_days: number;
  features: any;
  is_active: boolean;
  created_at: string;
}

const Monetization = () => {
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingPlan, setEditingPlan] = useState<SubscriptionPlan | null>(null);
  const [subscriptionStats, setSubscriptionStats] = useState({ active: 0, total: 0, revenue: 0 });
  
  const [form, setForm] = useState({
    name: '',
    description: '',
    price: '',
    duration_days: '30',
    is_active: true,
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    
    const { data: planData, error: planError } = await supabase
      .from('subscription_plans')
      .select('*')
      .order('price', { ascending: true });

    const { count: activeSubs } = await supabase
      .from('user_subscriptions')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'active');

    const { count: totalSubs } = await supabase
      .from('user_subscriptions')
      .select('*', { count: 'exact', head: true });

    if (planError) {
      toast.error('Failed to fetch plans');
    } else {
      setPlans(planData || []);
    }

    setSubscriptionStats({
      active: activeSubs || 0,
      total: totalSubs || 0,
      revenue: 0, // Would calculate from actual subscription data
    });

    setLoading(false);
  };

  const handleSave = async () => {
    if (!form.name || !form.price) {
      toast.error('Please fill in required fields');
      return;
    }

    if (editingPlan) {
      const { error } = await supabase
        .from('subscription_plans')
        .update({
          name: form.name,
          description: form.description,
          price: parseFloat(form.price),
          duration_days: parseInt(form.duration_days),
          is_active: form.is_active,
        })
        .eq('id', editingPlan.id);

      if (error) {
        toast.error('Failed to update plan');
      } else {
        toast.success('Plan updated');
        closeModal();
        fetchData();
      }
    } else {
      const { error } = await supabase.from('subscription_plans').insert({
        name: form.name,
        description: form.description,
        price: parseFloat(form.price),
        duration_days: parseInt(form.duration_days),
        is_active: form.is_active,
        currency: 'XOF',
      });

      if (error) {
        toast.error('Failed to add plan');
      } else {
        toast.success('Plan added');
        closeModal();
        fetchData();
      }
    }
  };

  const togglePlanStatus = async (plan: SubscriptionPlan) => {
    const { error } = await supabase
      .from('subscription_plans')
      .update({ is_active: !plan.is_active })
      .eq('id', plan.id);

    if (error) {
      toast.error('Failed to update plan');
    } else {
      toast.success(plan.is_active ? 'Plan deactivated' : 'Plan activated');
      fetchData();
    }
  };

  const deletePlan = async (planId: string) => {
    if (!confirm('Are you sure you want to delete this plan?')) return;

    const { error } = await supabase.from('subscription_plans').delete().eq('id', planId);

    if (error) {
      toast.error('Failed to delete plan');
    } else {
      toast.success('Plan deleted');
      fetchData();
    }
  };

  const openEditModal = (plan: SubscriptionPlan) => {
    setEditingPlan(plan);
    setForm({
      name: plan.name,
      description: plan.description || '',
      price: plan.price.toString(),
      duration_days: plan.duration_days.toString(),
      is_active: plan.is_active,
    });
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingPlan(null);
    setForm({ name: '', description: '', price: '', duration_days: '30', is_active: true });
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Monetization</h1>
            <p className="text-muted-foreground">Manage subscriptions and revenue</p>
          </div>
          <Button onClick={() => setShowModal(true)}>
            <Plus className="w-4 h-4 mr-2" />
            Add Plan
          </Button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          <Card variant="elevated" className="p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-accent/10 flex items-center justify-center">
                <DollarSign className="w-5 h-5 text-accent" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">
                  {subscriptionStats.revenue.toLocaleString()} XOF
                </p>
                <p className="text-sm text-muted-foreground">Total Revenue</p>
              </div>
            </div>
          </Card>
          <Card variant="elevated" className="p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                <CreditCard className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">{subscriptionStats.active}</p>
                <p className="text-sm text-muted-foreground">Active Subs</p>
              </div>
            </div>
          </Card>
          <Card variant="elevated" className="p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-muted flex items-center justify-center">
                <Users className="w-5 h-5 text-muted-foreground" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">{subscriptionStats.total}</p>
                <p className="text-sm text-muted-foreground">Total Subs</p>
              </div>
            </div>
          </Card>
          <Card variant="elevated" className="p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-green-500/10 flex items-center justify-center">
                <TrendingUp className="w-5 h-5 text-green-500" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">{plans.filter(p => p.is_active).length}</p>
                <p className="text-sm text-muted-foreground">Active Plans</p>
              </div>
            </div>
          </Card>
        </div>

        {/* Subscription Plans */}
        <div>
          <h2 className="text-lg font-semibold text-foreground mb-4">Subscription Plans</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {loading ? (
              Array(3).fill(0).map((_, i) => (
                <Card key={i} variant="elevated" className="p-6 animate-pulse">
                  <div className="h-6 bg-muted rounded w-1/2 mb-4" />
                  <div className="h-10 bg-muted rounded w-3/4 mb-2" />
                  <div className="h-4 bg-muted rounded w-1/2" />
                </Card>
              ))
            ) : plans.length > 0 ? (
              plans.map((plan) => (
                <Card 
                  key={plan.id} 
                  variant={plan.is_active ? 'elevated' : 'default'}
                  className={`p-6 relative ${!plan.is_active && 'opacity-60'}`}
                >
                  {!plan.is_active && (
                    <span className="absolute top-2 right-2 px-2 py-1 bg-muted text-muted-foreground text-xs rounded">
                      Inactive
                    </span>
                  )}
                  <h3 className="font-semibold text-foreground">{plan.name}</h3>
                  <div className="mt-2">
                    <span className="text-3xl font-bold text-primary">
                      {plan.price.toLocaleString()}
                    </span>
                    <span className="text-muted-foreground ml-1">{plan.currency}</span>
                  </div>
                  <p className="text-sm text-muted-foreground mt-1">
                    {plan.duration_days} days
                  </p>
                  {plan.description && (
                    <p className="text-sm text-muted-foreground mt-3">{plan.description}</p>
                  )}
                  <div className="flex items-center gap-2 mt-4">
                    <Button 
                      size="sm" 
                      variant={plan.is_active ? 'outline' : 'default'}
                      onClick={() => togglePlanStatus(plan)}
                    >
                      {plan.is_active ? 'Deactivate' : 'Activate'}
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => openEditModal(plan)}>
                      <Edit className="w-4 h-4" />
                    </Button>
                    <Button 
                      size="sm" 
                      variant="ghost" 
                      className="text-destructive"
                      onClick={() => deletePlan(plan.id)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </Card>
              ))
            ) : (
              <Card variant="elevated" className="col-span-full p-12 text-center">
                <CreditCard className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="font-semibold text-foreground">No subscription plans</h3>
                <p className="text-muted-foreground mt-1">Create your first plan</p>
                <Button className="mt-4" onClick={() => setShowModal(true)}>
                  <Plus className="w-4 h-4 mr-2" />
                  Add Plan
                </Button>
              </Card>
            )}
          </div>
        </div>

        {/* Modal */}
        {showModal && (
          <div className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <Card variant="elevated" className="w-full max-w-md p-6">
              <h2 className="text-xl font-bold text-foreground mb-4">
                {editingPlan ? 'Edit Plan' : 'Add New Plan'}
              </h2>
              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium text-foreground">Name *</label>
                  <Input
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="Premium Monthly"
                    className="mt-1"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium text-foreground">Description</label>
                  <textarea
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    placeholder="Plan description"
                    className="mt-1 w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground resize-none"
                    rows={2}
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium text-foreground">Price (XOF) *</label>
                    <Input
                      type="number"
                      value={form.price}
                      onChange={(e) => setForm({ ...form, price: e.target.value })}
                      placeholder="2500"
                      className="mt-1"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium text-foreground">Duration (days) *</label>
                    <Input
                      type="number"
                      value={form.duration_days}
                      onChange={(e) => setForm({ ...form, duration_days: e.target.value })}
                      placeholder="30"
                      className="mt-1"
                    />
                  </div>
                </div>
                <label className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.is_active}
                    onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
                    className="w-4 h-4 rounded border-border"
                  />
                  <span className="text-foreground">Active</span>
                </label>
              </div>
              <div className="flex gap-3 mt-6">
                <Button variant="outline" className="flex-1" onClick={closeModal}>
                  Cancel
                </Button>
                <Button className="flex-1" onClick={handleSave}>
                  {editingPlan ? 'Save Changes' : 'Add Plan'}
                </Button>
              </div>
            </Card>
          </div>
        )}
      </div>
    </AdminLayout>
  );
};

export default Monetization;
