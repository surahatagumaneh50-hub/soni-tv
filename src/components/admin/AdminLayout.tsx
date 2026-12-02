import { ReactNode, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useAdmin } from '@/hooks/useAdmin';
import {
  LayoutDashboard, Film, Radio, FolderTree, Users,
  MessageSquare, CreditCard, BarChart3, Settings, Bell,
  Menu, X, LogOut, ChevronDown, Shield, Tv, BookOpen, Globe, GraduationCap, Megaphone, Youtube, Heart, Music, Link2
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useAppLogo } from '@/hooks/useAppLogo';

interface AdminLayoutProps {
  children: ReactNode;
}

const navItems = [
  { icon: LayoutDashboard, label: 'Dashboard', path: '/admin', roles: ['super_admin', 'content_admin', 'moderator', 'finance_admin'] },
  { icon: LayoutDashboard, label: 'Home Layout & AI', path: '/admin/home-layout', roles: ['super_admin'] },
  { icon: Film, label: 'Hero Slides', path: '/admin/hero', roles: ['super_admin', 'content_admin'] },
  { icon: Film, label: 'Content', path: '/admin/content', roles: ['super_admin', 'content_admin', 'moderator'] },
  { icon: Globe, label: 'Community', path: '/admin/community', roles: ['super_admin', 'content_admin', 'moderator'] },
  { icon: BookOpen, label: 'Religion', path: '/admin/religion', roles: ['super_admin', 'content_admin'] },
  { icon: Tv, label: 'Soni TV', path: '/admin/soni-tv', roles: ['super_admin', 'content_admin'] },
  { icon: GraduationCap, label: 'Learn Soninke', path: '/admin/learn-soninke', roles: ['super_admin', 'content_admin'] },
  { icon: GraduationCap, label: 'Courses', path: '/admin/courses', roles: ['super_admin', 'content_admin'] },
  { icon: Radio, label: 'Live TV', path: '/admin/live', roles: ['super_admin', 'content_admin'] },
  { icon: Tv, label: 'SONI TV LIVE', path: '/admin/soni-live', roles: ['super_admin', 'content_admin', 'editor'] },
  { icon: FolderTree, label: 'Categories', path: '/admin/categories', roles: ['super_admin', 'content_admin'] },
  { icon: Users, label: 'Users', path: '/admin/users', roles: ['super_admin'] },
  { icon: MessageSquare, label: 'Comments', path: '/admin/comments', roles: ['super_admin', 'content_admin', 'moderator'] },
  { icon: CreditCard, label: 'Monetization', path: '/admin/monetization', roles: ['super_admin', 'finance_admin'] },
  { icon: BarChart3, label: 'Analytics', path: '/admin/analytics', roles: ['super_admin', 'finance_admin'] },
  { icon: Bell, label: 'Notifications', path: '/admin/notifications', roles: ['super_admin'] },
  { icon: Settings, label: 'Settings', path: '/admin/settings', roles: ['super_admin'] },
  { icon: Megaphone, label: 'Ad Banner', path: '/admin/ad-banner', roles: ['super_admin', 'content_admin'] },
  { icon: Youtube, label: 'YouTube Discovery', path: '/admin/youtube', roles: ['super_admin', 'content_admin'] },
  { icon: Link2, label: 'Websites', path: '/admin/websites', roles: ['super_admin', 'content_admin'] },
  { icon: Music, label: 'Music', path: '/admin/music', roles: ['super_admin', 'content_admin'] },
  { icon: Heart, label: 'Donations', path: '/admin/donations', roles: ['super_admin', 'finance_admin'] },
];

export const AdminLayout = ({ children }: AdminLayoutProps) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, profile, signOut } = useAuth();
  const { roles, isSuperAdmin } = useAdmin();
  const logoUrl = useAppLogo();

  const handleSignOut = async () => {
    await signOut();
    navigate('/');
  };

  const filteredNavItems = navItems.filter(item => 
    item.roles.some(role => roles.includes(role as any))
  );

  return (
    <div className="min-h-screen bg-background flex">
      {/* Sidebar */}
      <aside className={cn(
        "fixed inset-y-0 left-0 z-50 w-64 bg-card border-r border-border transform transition-transform duration-200 lg:translate-x-0 flex flex-col",
        sidebarOpen ? "translate-x-0" : "-translate-x-full"
      )}>
        {/* Logo */}
        <div className="h-16 flex items-center gap-3 px-4 border-b border-border shrink-0">
          <img src={logoUrl} alt="SONI TV" className="w-10 h-10 rounded-xl object-cover" />
          <div>
            <h1 className="font-bold text-foreground">SONI TV</h1>
            <p className="text-xs text-muted-foreground">Admin Panel</p>
          </div>
          <button 
            className="lg:hidden ml-auto"
            onClick={() => setSidebarOpen(false)}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable content */}
        <div className="flex-1 overflow-y-auto p-4 space-y-1">
          {filteredNavItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;
            return (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => setSidebarOpen(false)}
                className={cn(
                  "flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors",
                  isActive 
                    ? "bg-primary text-primary-foreground" 
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                )}
              >
                <Icon className="w-5 h-5" />
                <span className="font-medium">{item.label}</span>
              </Link>
            );
          })}

          {/* Profile & Logout inside scroll */}
          <div className="mt-4 pt-4 border-t border-border">
            <div className="flex items-center gap-3 mb-3 px-3">
              <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center">
                <span className="text-primary font-bold">
                  {profile?.display_name?.[0] || user?.email?.[0]?.toUpperCase() || 'A'}
                </span>
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-medium text-foreground truncate">
                  {profile?.display_name || 'Admin'}
                </p>
                <p className="text-xs text-muted-foreground truncate">
                  {isSuperAdmin ? 'Super Admin' : 'Admin'}
                </p>
              </div>
            </div>
            <Button 
              variant="outline" 
              className="w-full" 
              onClick={handleSignOut}
            >
              <LogOut className="w-4 h-4 mr-2" />
              Sign Out
            </Button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 lg:ml-64">
        {/* Top Bar */}
        <header className="h-16 border-b border-border bg-card/50 backdrop-blur-sm sticky top-0 z-40 flex items-center px-4 gap-4">
          <button 
            className="lg:hidden p-2 hover:bg-muted rounded-lg"
            onClick={() => setSidebarOpen(true)}
          >
            <Menu className="w-5 h-5" />
          </button>
          
          <div className="flex-1" />
          
          <Link to="/">
            <Button variant="outline" size="sm">
              View App
            </Button>
          </Link>
        </header>

        {/* Page Content */}
        <main className="p-6">
          {children}
        </main>
      </div>

      {/* Overlay */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 bg-background/80 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}
    </div>
  );
};
