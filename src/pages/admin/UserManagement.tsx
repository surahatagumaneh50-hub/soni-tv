import { useEffect, useState } from 'react';
import { AdminLayout } from '@/components/admin/AdminLayout';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { supabase } from '@/integrations/supabase/client';
import { Search, Users, Shield, Ban, UserCheck, UserX, Tv, TvMinimal } from 'lucide-react';
import { toast } from 'sonner';
import { Textarea } from '@/components/ui/textarea';
import { useAdmin } from '@/hooks/useAdmin';
import { useAuth } from '@/hooks/useAuth';

type AppRole = 'super_admin' | 'content_admin' | 'moderator' | 'finance_admin' | 'user';

interface Profile {
  id: string;
  display_name: string | null;
  email: string | null;
  avatar_url: string | null;
  country: string | null;
  created_at: string;
  is_blocked: boolean;
  blocked_reason: string | null;
}

interface UserRole {
  user_id: string;
  role: string;
}

const roleLabels: Record<string, string> = {
  super_admin: 'Super Admin',
  content_admin: 'Content Admin',
  moderator: 'Moderator',
  finance_admin: 'Finance Admin',
  user: 'User',
};

const roleDescriptions: Record<string, string> = {
  super_admin: 'Full access to everything including settings & user management',
  content_admin: 'Can manage videos, categories, community & religious content',
  moderator: 'Can moderate comments and community content',
  finance_admin: 'Can manage monetization, subscriptions & analytics',
  user: 'Regular user with no admin access',
};

const roleColors: Record<string, string> = {
  super_admin: 'bg-destructive/20 text-destructive',
  content_admin: 'bg-primary/20 text-primary',
  moderator: 'bg-amber-500/20 text-amber-500',
  finance_admin: 'bg-accent/20 text-accent',
  user: 'bg-muted text-muted-foreground',
};

const UserManagement = () => {
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [roles, setRoles] = useState<UserRole[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedUser, setSelectedUser] = useState<Profile | null>(null);
  const [showRoleModal, setShowRoleModal] = useState(false);
  const [showBlockModal, setShowBlockModal] = useState(false);
  const [selectedRole, setSelectedRole] = useState('user');
  const [blockReason, setBlockReason] = useState('');
  const [creatorIds, setCreatorIds] = useState<string[]>([]);
  const [channels, setChannels] = useState<{ id: string; owner_id: string; name: string; handle: string; follower_count: number }[]>([]);
  const { isSuperAdmin } = useAdmin();
  const { user: currentUser } = useAuth();

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);

    const [
      { data: profileData, error: profileError },
      { data: roleData, error: roleError },
      { data: creatorData },
      { data: channelData },
    ] = await Promise.all([
      supabase.from('profiles').select('*').order('created_at', { ascending: false }),
      supabase.from('user_roles').select('user_id, role'),
      supabase.from('creator_permissions').select('user_id'),
      supabase.from('user_channels').select('id, owner_id, name, handle, follower_count'),
    ]);

    if (profileError || roleError) {
      toast.error('Failed to fetch data');
    } else {
      setProfiles((profileData as Profile[]) || []);
      setRoles(roleData || []);
      setCreatorIds((creatorData || []).map(c => c.user_id));
      setChannels(channelData || []);
    }
    setLoading(false);
  };

  const toggleCreator = async (profile: Profile) => {
    if (!isSuperAdmin) {
      toast.error('Only Super Admins can grant channel access');
      return;
    }
    const isCreator = creatorIds.includes(profile.id);
    if (isCreator) {
      const { error } = await supabase.from('creator_permissions').delete().eq('user_id', profile.id);
      if (error) { toast.error('Failed to revoke channel access'); return; }
      toast.success('Channel access revoked');
    } else {
      const { error } = await supabase
        .from('creator_permissions')
        .insert([{ user_id: profile.id, granted_by: currentUser?.id ?? null }]);
      if (error) { toast.error('Failed to grant channel access'); return; }
      toast.success('Channel access granted — the user can now create a channel');
    }
    fetchData();
  };

  const getUserRole = (userId: string) => {
    const userRole = roles.find(r => r.user_id === userId);
    return userRole?.role || 'user';
  };

  const openRoleModal = (user: Profile) => {
    setSelectedUser(user);
    setSelectedRole(getUserRole(user.id));
    setShowRoleModal(true);
  };

  const openBlockModal = (user: Profile) => {
    setSelectedUser(user);
    setBlockReason(user.blocked_reason || '');
    setShowBlockModal(true);
  };

  const assignRole = async () => {
    if (!selectedUser) return;
    const roleValue = selectedRole as AppRole;
    const existingRole = roles.find(r => r.user_id === selectedUser.id);

    if (roleValue === 'user' && existingRole) {
      // Remove role entry (they become a regular user)
      const { error } = await supabase
        .from('user_roles')
        .delete()
        .eq('user_id', selectedUser.id);
      if (error) { toast.error('Failed to remove role'); return; }
    } else if (existingRole) {
      const { error } = await supabase
        .from('user_roles')
        .update({ role: roleValue })
        .eq('user_id', selectedUser.id);
      if (error) { toast.error('Failed to update role'); return; }
    } else if (roleValue !== 'user') {
      const { error } = await supabase
        .from('user_roles')
        .insert([{ user_id: selectedUser.id, role: roleValue }]);
      if (error) { toast.error('Failed to assign role'); return; }
    }

    toast.success(`Role updated to ${roleLabels[roleValue]}`);
    setShowRoleModal(false);
    fetchData();
  };

  const toggleBlock = async () => {
    if (!selectedUser) return;
    const newBlocked = !selectedUser.is_blocked;

    const { error } = await supabase
      .from('profiles')
      .update({
        is_blocked: newBlocked,
        blocked_reason: newBlocked ? blockReason : null,
      })
      .eq('id', selectedUser.id);

    if (error) {
      toast.error('Failed to update user status');
      return;
    }

    toast.success(newBlocked ? 'User has been blocked' : 'User has been unblocked');
    setShowBlockModal(false);
    setBlockReason('');
    fetchData();
  };

  const filteredProfiles = profiles.filter(profile =>
    profile.display_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    profile.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    profile.id.includes(searchQuery)
  );

  const blockedCount = profiles.filter(p => p.is_blocked).length;

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">User Management</h1>
          <p className="text-muted-foreground">Manage users, assign roles & block accounts</p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {[
            { icon: Users, label: 'Total Users', value: profiles.length, color: 'text-primary', bg: 'bg-primary/10' },
            { icon: Shield, label: 'Super Admins', value: roles.filter(r => r.role === 'super_admin').length, color: 'text-destructive', bg: 'bg-destructive/10' },
            { icon: Shield, label: 'Staff', value: roles.filter(r => ['content_admin', 'moderator', 'finance_admin'].includes(r.role)).length, color: 'text-amber-500', bg: 'bg-amber-500/10' },
            { icon: UserCheck, label: 'Active', value: profiles.length - blockedCount, color: 'text-green-500', bg: 'bg-green-500/10' },
            { icon: Ban, label: 'Blocked', value: blockedCount, color: 'text-destructive', bg: 'bg-destructive/10' },
          ].map(stat => (
            <Card key={stat.label} variant="elevated" className="p-3">
              <div className="flex items-center gap-2">
                <div className={`w-8 h-8 rounded-lg ${stat.bg} flex items-center justify-center`}>
                  <stat.icon className={`w-4 h-4 ${stat.color}`} />
                </div>
                <div>
                  <p className="text-lg font-bold text-foreground">{loading ? '...' : stat.value}</p>
                  <p className="text-xs text-muted-foreground">{stat.label}</p>
                </div>
              </div>
            </Card>
          ))}
        </div>

        {/* Search */}
        <Card variant="elevated" className="p-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search by name or user ID..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
        </Card>

        {/* Users Table */}
        <Card variant="elevated" className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="text-left text-sm text-muted-foreground border-b border-border">
                  <th className="p-4 font-medium">User</th>
                  <th className="p-4 font-medium">Country</th>
                  <th className="p-4 font-medium">Role</th>
                  <th className="p-4 font-medium">Status</th>
                  <th className="p-4 font-medium">Channel</th>
                  <th className="p-4 font-medium">Joined</th>
                  <th className="p-4 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="text-sm">
                {loading ? (
                  Array(5).fill(0).map((_, i) => (
                    <tr key={i} className="border-b border-border">
                      <td className="p-4"><div className="flex items-center gap-3"><div className="w-10 h-10 rounded-full bg-muted animate-pulse" /><div className="h-4 bg-muted rounded w-32 animate-pulse" /></div></td>
                      <td className="p-4"><div className="h-4 bg-muted rounded w-20 animate-pulse" /></td>
                      <td className="p-4"><div className="h-4 bg-muted rounded w-24 animate-pulse" /></td>
                      <td className="p-4"><div className="h-4 bg-muted rounded w-16 animate-pulse" /></td>
                      <td className="p-4"><div className="h-4 bg-muted rounded w-24 animate-pulse" /></td>
                      <td className="p-4"><div className="h-4 bg-muted rounded w-20 animate-pulse" /></td>
                      <td className="p-4"><div className="h-4 bg-muted rounded w-20 animate-pulse" /></td>
                    </tr>
                  ))
                ) : filteredProfiles.length > 0 ? (
                  filteredProfiles.map((profile) => {
                    const role = getUserRole(profile.id);
                    return (
                      <tr key={profile.id} className={`border-b border-border hover:bg-muted/50 transition-colors ${profile.is_blocked ? 'opacity-60' : ''}`}>
                        <td className="p-4">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center relative">
                              {profile.avatar_url ? (
                                <img src={profile.avatar_url} alt="" className="w-full h-full rounded-full object-cover" />
                              ) : (
                                <span className="text-primary font-bold">
                                  {profile.display_name?.[0]?.toUpperCase() || 'U'}
                                </span>
                              )}
                              {profile.is_blocked && (
                                <div className="absolute -bottom-0.5 -right-0.5 w-4 h-4 bg-destructive rounded-full flex items-center justify-center">
                                  <Ban className="w-2.5 h-2.5 text-destructive-foreground" />
                                </div>
                              )}
                            </div>
                            <div>
                              <p className="font-medium text-foreground">{profile.display_name || 'Unknown'}</p>
                              <p className="text-xs text-muted-foreground">{profile.email || profile.id.slice(0, 8) + '...'}</p>
                            </div>
                          </div>
                        </td>
                        <td className="p-4 text-foreground">{profile.country || '-'}</td>
                        <td className="p-4">
                          <span className={`px-2 py-1 rounded text-xs font-medium ${roleColors[role]}`}>
                            {roleLabels[role]}
                          </span>
                        </td>
                        <td className="p-4">
                          {profile.is_blocked ? (
                            <span className="px-2 py-1 rounded text-xs font-medium bg-destructive/20 text-destructive">
                              Blocked
                            </span>
                          ) : (
                            <span className="px-2 py-1 rounded text-xs font-medium bg-green-500/20 text-green-500">
                              Active
                            </span>
                          )}
                        </td>
                        <td className="p-4">
                          {(() => {
                            const channel = channels.find(c => c.owner_id === profile.id);
                            if (channel) {
                              return (
                                <span className="px-2 py-1 rounded text-xs font-medium bg-primary/20 text-primary">
                                  @{channel.handle} • {channel.follower_count}
                                </span>
                              );
                            }
                            return creatorIds.includes(profile.id) ? (
                              <span className="px-2 py-1 rounded text-xs font-medium bg-amber-500/20 text-amber-500">Approved</span>
                            ) : (
                              <span className="text-xs text-muted-foreground">—</span>
                            );
                          })()}
                        </td>
                        <td className="p-4 text-muted-foreground">
                          {new Date(profile.created_at).toLocaleDateString()}
                        </td>
                        <td className="p-4">
                          <div className="flex items-center gap-1">
                            <Button size="sm" variant="ghost" onClick={() => openRoleModal(profile)} title="Manage Role">
                              <Shield className="w-4 h-4" />
                            </Button>
                            {isSuperAdmin && (
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => toggleCreator(profile)}
                                title={creatorIds.includes(profile.id) ? 'Revoke channel access' : 'Allow this user to create a channel'}
                                className={creatorIds.includes(profile.id) ? 'text-primary' : ''}
                              >
                                {creatorIds.includes(profile.id) ? <Tv className="w-4 h-4" /> : <TvMinimal className="w-4 h-4" />}
                              </Button>
                            )}
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => openBlockModal(profile)}
                              title={profile.is_blocked ? 'Unblock User' : 'Block User'}
                              className={profile.is_blocked ? 'text-green-500 hover:text-green-600' : 'text-destructive hover:text-destructive'}
                            >
                              {profile.is_blocked ? <UserCheck className="w-4 h-4" /> : <UserX className="w-4 h-4" />}
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={7} className="p-8 text-center text-muted-foreground">
                      No users found
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </Card>

        {/* Role Modal */}
        {showRoleModal && selectedUser && (
          <div className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <Card variant="elevated" className="w-full max-w-md p-6">
              <h2 className="text-xl font-bold text-foreground mb-2">Assign Role</h2>
              <p className="text-muted-foreground mb-4 text-sm">
                User: <span className="text-foreground font-medium">{selectedUser.display_name || selectedUser.id.slice(0, 8)}</span>
              </p>
              <div className="space-y-2">
                {Object.entries(roleLabels).map(([value, label]) => (
                  <label
                    key={value}
                    className={`flex items-start gap-3 p-3 rounded-lg border cursor-pointer transition-colors ${
                      selectedRole === value ? 'border-primary bg-primary/10' : 'border-border hover:bg-muted'
                    }`}
                  >
                    <input type="radio" name="role" value={value} checked={selectedRole === value}
                      onChange={(e) => setSelectedRole(e.target.value)} className="sr-only" />
                    <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center mt-0.5 ${
                      selectedRole === value ? 'border-primary' : 'border-muted-foreground'
                    }`}>
                      {selectedRole === value && <div className="w-2 h-2 rounded-full bg-primary" />}
                    </div>
                    <div>
                      <span className={`font-medium text-sm ${selectedRole === value ? 'text-foreground' : 'text-muted-foreground'}`}>
                        {label}
                      </span>
                      <p className="text-xs text-muted-foreground mt-0.5">{roleDescriptions[value]}</p>
                    </div>
                  </label>
                ))}
              </div>
              <div className="flex gap-3 mt-6">
                <Button variant="outline" className="flex-1" onClick={() => setShowRoleModal(false)}>Cancel</Button>
                <Button className="flex-1" onClick={assignRole}>Save Role</Button>
              </div>
            </Card>
          </div>
        )}

        {/* Block/Unblock Modal */}
        {showBlockModal && selectedUser && (
          <div className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <Card variant="elevated" className="w-full max-w-md p-6">
              <h2 className="text-xl font-bold text-foreground mb-2">
                {selectedUser.is_blocked ? 'Unblock User' : 'Block User'}
              </h2>
              <p className="text-muted-foreground mb-4 text-sm">
                User: <span className="text-foreground font-medium">{selectedUser.display_name || selectedUser.id.slice(0, 8)}</span>
              </p>

              {selectedUser.is_blocked ? (
                <p className="text-sm text-muted-foreground mb-2">
                  This user is currently blocked.
                  {selectedUser.blocked_reason && (
                    <span className="block mt-1">Reason: <span className="text-foreground">{selectedUser.blocked_reason}</span></span>
                  )}
                  Unblocking will restore their access to the app.
                </p>
              ) : (
                <div className="space-y-3">
                  <p className="text-sm text-destructive font-medium">
                    Blocking this user will prevent them from accessing the app.
                  </p>
                  <div>
                    <label className="text-sm font-medium text-foreground mb-1 block">
                      Reason (optional)
                    </label>
                    <Textarea
                      value={blockReason}
                      onChange={(e) => setBlockReason(e.target.value)}
                      placeholder="Why is this user being blocked?"
                      rows={3}
                    />
                  </div>
                </div>
              )}

              <div className="flex gap-3 mt-6">
                <Button variant="outline" className="flex-1" onClick={() => { setShowBlockModal(false); setBlockReason(''); }}>
                  Cancel
                </Button>
                <Button
                  className="flex-1"
                  variant={selectedUser.is_blocked ? 'default' : 'destructive'}
                  onClick={toggleBlock}
                >
                  {selectedUser.is_blocked ? 'Unblock User' : 'Block User'}
                </Button>
              </div>
            </Card>
          </div>
        )}
      </div>
    </AdminLayout>
  );
};

export default UserManagement;
