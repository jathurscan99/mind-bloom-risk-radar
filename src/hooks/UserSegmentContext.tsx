// contexts/UserSegmentContext.tsx
import React, { createContext, useContext, useEffect, useState } from 'react';
import { useAuth } from './AuthProvider';
import { supabase } from '@/integrations/supabase/client';

export interface UserSegment {
  communityName: string;
  department?: string;
  jobRole?: string;
}

interface UserSegmentContextType {
  segment: UserSegment | null;
  loading: boolean;
  error: string | null;
}

const UserSegmentContext = createContext<UserSegmentContextType>({
  segment: null,
  loading: true,
  error: null,
});

export const useUserSegment = () => {
  const context = useContext(UserSegmentContext);
  if (!context) {
    throw new Error('useUserSegment must be used within a UserSegmentProvider');
  }
  return context;
};

interface UserSegmentProviderProps {
  children: React.ReactNode;
}

export const UserSegmentProvider: React.FC<UserSegmentProviderProps> = ({ children }) => {
  const { user, loading: authLoading } = useAuth();
  const [segment, setSegment] = useState<UserSegment | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchProfile = async () => {
      if (authLoading) return;

      setError(null);

      if (!user) {
        // User is logged out
        setSegment(null);
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        const { data: profile, error: profileError } = await supabase
          .from('profiles')
          .select('community, department, job_role')
          .eq('id', user.id)
          .single();

        if (profileError) {
          console.error('Profile fetch error:', profileError);
          setError('Failed to load user profile');
          setSegment(null);
          return;
        }

        if (!profile?.community) {
          setError('Community not assigned in your profile');
          setSegment(null);
          return;
        }

        setSegment({
          communityName: profile.community,
          department: profile.department || undefined,
          jobRole: profile.job_role || undefined,
        });
      } catch (err) {
        console.error('Unexpected error fetching profile:', err);
        setError('Unexpected error loading profile');
        setSegment(null);
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, [user, authLoading]);

  return (
    <UserSegmentContext.Provider value={{ segment, loading, error }}>
      {children}
    </UserSegmentContext.Provider>
  );
};