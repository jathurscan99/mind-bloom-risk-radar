
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import ChatWidget from "@/components/ChatWidget";
import DashboardHeader from "@/components/dashboard/DashboardHeader";
import DashboardCards from "@/components/dashboard/DashboardCards";
import AssessmentHistoryList from "@/components/dashboard/AssessmentHistoryList";
import DashboardQuickActions from "@/components/dashboard/DashboardQuickActions";
import CommunityLeaderDashboard from "@/components/dashboard/CommunityLeaderDashboard";
import RiskHistoryChart from "@/components/dashboard/RiskHistoryChart";

const Dashboard = () => {
  const [user, setUser] = useState<any>(null);
  const [profile, setProfile] = useState<any>(null);
  const [lastAssessment, setLastAssessment] = useState<any>(null);
  const [assessmentHistory, setAssessmentHistory] = useState<any[]>([]);
  const [userRiskData, setUserRiskData] = useState<any[]>([]);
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

      // Get latest assessment
      const { data: assessmentData } = await supabase
        .from('assessments')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(1);

      if (assessmentData && assessmentData.length > 0) {
        setLastAssessment(assessmentData[0]);
      }

      // Get assessment history
      const { data: historyData } = await supabase
        .from('assessments')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(5);

      setAssessmentHistory(historyData || []);

      // Get user risk trends
      const { data: riskData } = await supabase
        .from('user_risk_trends')
        .select('*')
        .eq('user_id', user.id)
        .order('month', { ascending: false });

      setUserRiskData(riskData || []);

      // Profile section
      const { data: profileData } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .maybeSingle();

      setProfile(profileData);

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

  const startAssessment = () => {
    navigate('/assessment');
  };

  const navigateToHistory = () => {
    navigate('/history');
  };

  const navigateToResources = () => {
    navigate('/resources');
  };

  const getRiskBadgeColor = (category: string) => {
    switch (category) {
      case 'High Risk': return 'bg-red-100 text-red-800';
      case 'Severe Risk': return 'bg-red-200 text-red-900';
      case 'Moderate Risk': return 'bg-orange-100 text-orange-800';
      case 'Low Risk': return 'bg-yellow-100 text-yellow-800';
      case 'Minimal Risk': return 'bg-green-100 text-green-800';
      default: return 'bg-gray-100 text-gray-800';
    }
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
          <p>Loading your dashboard...</p>
        </div>
      </div>
    );
  }

  // Check if user is a community leader
  const isCommunityLeader = profile?.is_community_leader === true;

  return (
    <div className="min-h-screen bg-gray-50">
      <DashboardHeader profile={profile} user={user} onLogout={handleLogout} />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col lg:flex-row gap-8 items-start">
          <div className="flex-1 w-full">
            {isCommunityLeader ? (
              <CommunityLeaderDashboard 
                user={user}
                profile={profile}
                startAssessment={startAssessment}
              />
            ) : (
              <>
                <DashboardCards
                  lastAssessment={lastAssessment}
                  profile={profile}
                  assessmentHistory={assessmentHistory}
                  startAssessment={startAssessment}
                  getRiskBadgeColor={getRiskBadgeColor}
                />
                
                {/* User Risk History Chart */}
                <div className="mb-8">
                  <RiskHistoryChart data={userRiskData} />
                </div>
                
                <AssessmentHistoryList
                  assessmentHistory={assessmentHistory}
                  navigateToHistory={navigateToHistory}
                  startAssessment={startAssessment}
                  getRiskBadgeColor={getRiskBadgeColor}
                />
                <DashboardQuickActions
                  startAssessment={startAssessment}
                  navigateToHistory={navigateToHistory}
                  navigateToResources={navigateToResources}
                />
              </>
            )}
          </div>
          {/* Chat UI column */}
          <div className="w-full lg:w-[400px] flex-shrink-0">
            <ChatWidget />
          </div>
        </div>
      </main>
    </div>
  );
};

export default Dashboard;
