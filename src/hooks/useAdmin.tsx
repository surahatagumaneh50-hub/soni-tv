import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { useAuth } from './useAuth';
import { supabase } from '@/integrations/supabase/client';

type AppRole = 'super_admin' | 'content_admin' | 'moderator' | 'finance_admin' | 'editor' | 'user';

interface AdminContextType {
  isAdmin: boolean;
  isSuperAdmin: boolean;
  isContentAdmin: boolean;
  isModerator: boolean;
  isFinanceAdmin: boolean;
  roles: AppRole[];
  loading: boolean;
  checkRole: (role: AppRole) => boolean;
}

const AdminContext = createContext<AdminContextType | undefined>(undefined);

export const AdminProvider = ({ children }: { children: ReactNode }) => {
  const { user } = useAuth();
  const [roles, setRoles] = useState<AppRole[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const fetchRoles = async () => {
      setLoading(true);
      if (!user) {
        if (!cancelled) {
          setRoles([]);
          setLoading(false);
        }
        return;
      }

      const { data, error } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', user.id);

      if (cancelled) return;
      if (!error && data) {
        setRoles(data.map(r => r.role as AppRole));
      } else {
        setRoles([]);
      }
      setLoading(false);
    };

    fetchRoles();
    return () => { cancelled = true; };
  }, [user]);

  const checkRole = (role: AppRole) => roles.includes(role);

  const isAdmin = roles.some(r => 
    ['super_admin', 'content_admin', 'moderator', 'finance_admin', 'editor'].includes(r)
  );

  return (
    <AdminContext.Provider value={{
      isAdmin,
      isSuperAdmin: checkRole('super_admin'),
      isContentAdmin: checkRole('content_admin'),
      isModerator: checkRole('moderator'),
      isFinanceAdmin: checkRole('finance_admin'),
      roles,
      loading,
      checkRole,
    }}>
      {children}
    </AdminContext.Provider>
  );
};

export const useAdmin = () => {
  const context = useContext(AdminContext);
  if (context === undefined) {
    throw new Error('useAdmin must be used within an AdminProvider');
  }
  return context;
};
