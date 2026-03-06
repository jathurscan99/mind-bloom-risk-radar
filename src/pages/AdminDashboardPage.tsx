/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import DashboardHeader from "@/components/dashboard/DashboardHeader";
import AdminDashboard from "@/components/dashboard/AdminDashboard";

const AdminDashboardPage = () => {
  const [user, setUser] = useState<any>(null);
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    getUser();
  }, []);

  const getUser = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        navigate('/login');
        return;
      }
      setUser(user);

      // Profile section
      const { data: profileData } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .maybeSingle();

      setProfile(profileData);

      // Check if user has admin/community leader permissions
      if (!profileData?.is_admin && !profileData?.is_community_leader) {
        toast({
          title: "Access Denied",
          description: "You don't have permission to view this page.",
          variant: "destructive",
        });
        navigate('/dashboard');
        return;
      }

    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to load dashboard data. Please try refreshing the page.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate('/login');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <span className="inline-block mb-4">
            <svg className="animate-pulse w-8 h-8 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <circle cx="12" cy="12" r="10" strokeWidth="4"></circle>
            </svg>
          </span>
          <p>Loading admin dashboard...</p>
        </div>
      </div>
    );
  }

  // Check user role
  const isCommunityLeader = profile?.is_community_leader === true;
  const isAdmin = profile?.is_admin === true;

  return (
    <div className="min-h-screen bg-background">
      <DashboardHeader 
        profile={profile} 
        user={user} 
        onLogout={handleLogout}
        isAdmin={isAdmin}
        isCommunityLeader={isCommunityLeader}
      />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <AdminDashboard user={user} profile={profile} />
      </main>
    </div>
  );
};

export default AdminDashboardPage;