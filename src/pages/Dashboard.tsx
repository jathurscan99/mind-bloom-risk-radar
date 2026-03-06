/* eslint-disable @typescript-eslint/no-explicit-any */

import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { Brain, TrendingUp, Shield, MessageSquare, Clock, Calendar } from 'lucide-react';
import { Button } from '@/components/ui/button';
import DashboardHeader from "@/components/dashboard/DashboardHeader";
import UserDashboard from "@/components/dashboard/UserDashboard";
import AdminDashboard from "@/components/dashboard/AdminDashboard";
import CommunityLeaderDashboard from "@/components/dashboard/CommunityLeaderDashboard";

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
        .from('federated_sessions')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(1);

      if (assessmentData && assessmentData.length > 0) {
        setLastAssessment(assessmentData[0]);
      }

      // Get assessment history
      const { data: historyData } = await supabase
        .from('federated_sessions')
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

  // Check user role
  const isCommunityLeader = profile?.is_community_leader === true;
  const isAdmin = profile?.is_admin === true;

  const renderDashboard = () => {
    if (isAdmin) {
      return <AdminDashboard user={user} profile={profile} />;
    } else if (isCommunityLeader) {
      return (
        <CommunityLeaderDashboard 
          user={user}
          profile={profile}
          startAssessment={startAssessment}
        />
      );
    } else {
      return (
        <UserDashboard
          user={user}
          profile={profile}
          lastAssessment={lastAssessment}
          assessmentHistory={assessmentHistory}
          userRiskData={userRiskData}
          getRiskBadgeColor={getRiskBadgeColor}
        />
      );
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-green-50">
      <DashboardHeader 
        profile={profile} 
        user={user} 
        onLogout={handleLogout}
        isAdmin={isAdmin}
        isCommunityLeader={isCommunityLeader}
      />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Welcome Section */}
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">
            Welcome to Your Mental Health Journey
          </h1>
          <p className="text-xl text-gray-600 mb-8">
            Choose how you'd like to check in today
          </p>
          
          {/* Action Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 max-w-5xl mx-auto mb-12">
            <div 
              onClick={startAssessment}
              className="bg-white rounded-lg shadow-md p-6 cursor-pointer hover:shadow-lg transition-shadow border border-gray-200"
            >
              <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center mx-auto mb-4">
                <Brain className="h-6 w-6 text-blue-600" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Take Assessment</h3>
              <p className="text-gray-600 text-sm">Start your mental health check-in</p>
            </div>

            <div 
              onClick={() => navigate('/user-dashboard')}
              className="bg-white rounded-lg shadow-md p-6 cursor-pointer hover:shadow-lg transition-shadow border border-gray-200"
            >
              <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center mx-auto mb-4">
                <TrendingUp className="h-6 w-6 text-green-600" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">My Dashboard</h3>
              <p className="text-gray-600 text-sm">View your progress & history</p>
            </div>

            {(isAdmin || isCommunityLeader) && (
              <div 
                onClick={() => navigate('/admin-dashboard')}
                className="bg-white rounded-lg shadow-md p-6 cursor-pointer hover:shadow-lg transition-shadow border border-gray-200"
              >
                <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center mx-auto mb-4">
                  <Shield className="h-6 w-6 text-purple-600" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">Admin Dashboard</h3>
                <p className="text-gray-600 text-sm">Community analytics</p>
              </div>
            )}

            <div 
              onClick={navigateToResources}
              className="bg-white rounded-lg shadow-md p-6 cursor-pointer hover:shadow-lg transition-shadow border border-gray-200"
            >
              <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center mx-auto mb-4">
                <MessageSquare className="h-6 w-6 text-orange-600" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Get Support</h3>
              <p className="text-gray-600 text-sm">Access resources and help</p>
            </div>
          </div>

          {/* Assessment Type Selector */}
          <div className="mb-8">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">Choose Your Assessment Type</h2>
            <p className="text-xl text-gray-600 mb-8">
              Select the assessment that best fits your current needs
            </p>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-4xl mx-auto">
              {/* Daily Check-in */}
              <div className="bg-blue-50 rounded-lg p-6 border border-blue-200">
                <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center mx-auto mb-4">
                  <Clock className="h-6 w-6 text-blue-600" />
                </div>
                <h3 className="text-xl font-semibold text-gray-900 mb-2">Daily Check-in</h3>
                <p className="text-gray-600 text-sm mb-3">2-3 minutes</p>
                <p className="text-gray-700 mb-4">
                  Quick mood and stress assessment for daily monitoring
                </p>
                <p className="text-gray-600 text-sm mb-6">Can be taken daily</p>
                <Button 
                  onClick={() => navigate('/assessment?type=daily')}
                  className="w-full bg-gray-900 hover:bg-gray-800 text-white"
                >
                  Start Assessment
                </Button>
              </div>

              {/* Weekly Review */}
              <div className="bg-green-50 rounded-lg p-6 border border-green-200">
                <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center mx-auto mb-4">
                  <Calendar className="h-6 w-6 text-green-600" />
                </div>
                <h3 className="text-xl font-semibold text-gray-900 mb-2">Weekly Review</h3>
                <p className="text-gray-600 text-sm mb-3">5-7 minutes</p>
                <p className="text-gray-700 mb-4">
                  Comprehensive review including recent patterns and changes
                </p>
                <p className="text-gray-600 text-sm mb-6">Can be taken weekly</p>
                <Button 
                  onClick={() => navigate('/assessment?type=weekly')}
                  className="w-full bg-gray-900 hover:bg-gray-800 text-white"
                >
                  Start Assessment
                </Button>
              </div>

              {/* Full Assessment */}
              <div className="bg-purple-50 rounded-lg p-6 border border-purple-200">
                <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center mx-auto mb-4">
                  <Brain className="h-6 w-6 text-purple-600" />
                </div>
                <h3 className="text-xl font-semibold text-gray-900 mb-2">Full Assessment</h3>
                <p className="text-gray-600 text-sm mb-3">8-10 minutes</p>
                <p className="text-gray-700 mb-4">
                  Complete evaluation including background and history
                </p>
                <p className="text-gray-600 text-sm mb-6">Can be taken monthly</p>
                <Button 
                  onClick={() => navigate('/assessment?type=full')}
                  className="w-full bg-gray-900 hover:bg-gray-800 text-white"
                >
                  Start Assessment
                </Button>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default Dashboard;
