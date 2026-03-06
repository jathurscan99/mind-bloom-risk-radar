/* eslint-disable @typescript-eslint/no-explicit-any */

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { Shield, Users, TrendingUp, AlertTriangle } from 'lucide-react';
import CommunityAnalyticsChart from './CommunityAnalyticsChart';
import DepartmentAnalyticsChart from './DepartmentAnalyticsChart';
import RiskHistoryChart from './RiskHistoryChart';

interface CommunityLeaderDashboardProps {
  user: any;
  profile: any;
  startAssessment: () => void;
}

const CommunityLeaderDashboard: React.FC<CommunityLeaderDashboardProps> = ({ 
  user, 
  profile, 
  startAssessment 
}) => {
  const [communityData, setCommunityData] = useState<any[]>([]);
  const [userRiskData, setUserRiskData] = useState<any[]>([]);
  const [communityMembers, setCommunityMembers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    if (user && profile?.is_community_leader) {
      loadCommunityData();
      loadUserRiskData();
    }
  }, []);

  const loadCommunityData = async () => {
    try {
      // Get community memberships where user is a leader
      const { data: memberships, error: membershipError } = await supabase
        .from('community_memberships')
        .select('*')
        .eq('user_id', user.id)
        .eq('is_leader', true);

      if (membershipError) throw membershipError;

      if (memberships && memberships.length > 0) {
        const communityName = memberships[0].community_name;
        
        // Get community analytics
        const { data: analytics, error: analyticsError } = await supabase
          .from('community_analytics')
          .select('*')
          .eq('community_name', communityName);

        if (analyticsError) {
          console.error('Analytics error:', analyticsError);
        } else {
          setCommunityData(analytics || []);
        }

        // Get community members
        const { data: members, error: membersError } = await supabase
          .from('community_memberships')
          .select('*')
          .eq('community_name', communityName);

        if (membersError) {
          console.error('Members error:', membersError);
        } else {
          setCommunityMembers(members || []);
        }
      }
    } catch (error: any) {
      console.error('Error loading community data:', error);
      toast({
        title: "Error",
        description: "Failed to load community data. Please try refreshing.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const loadUserRiskData = async () => {
    try {
      const { data: riskData, error } = await supabase
        .from('user_risk_trends')
        .select('*')
        .eq('user_id', user.id)
        .order('month', { ascending: false });

      if (error) {
        console.error('Risk data error:', error);
      } else {
        setUserRiskData(riskData || []);
      }
    } catch (error: any) {
      console.error('Error loading user risk data:', error);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="text-center">
          <Shield className="h-8 w-8 text-blue-600 animate-pulse mx-auto mb-4" />
          <p>Loading community dashboard...</p>
        </div>
      </div>
    );
  }

  const communityName = profile?.community || 'Your Community';

  return (
    <div className="space-y-8">
      {/* Community Leader Header */}
      <Card className="bg-gradient-to-r from-blue-50 to-purple-50 border-blue-200">
        <CardHeader>
          <CardTitle className="flex items-center">
            <Shield className="h-6 w-6 mr-2 text-blue-600" />
            Community Leader Dashboard
          </CardTitle>
          <CardDescription>
            Managing community: <strong>{communityName}</strong>
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-4">
            <Button onClick={startAssessment} className="flex items-center">
              <TrendingUp className="h-4 w-4 mr-2" />
              Take Personal Assessment
            </Button>
            <div className="flex items-center text-sm text-gray-600">
              <Users className="h-4 w-4 mr-1" />
              {communityMembers.length} community members
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Personal Risk History */}
      <RiskHistoryChart data={userRiskData} />

      {/* Community Analytics */}
      <div>
        <div className="mb-4">
          <h3 className="text-lg font-semibold flex items-center">
            <Users className="h-5 w-5 mr-2" />
            Community Analytics
          </h3>
          <p className="text-sm text-gray-600">
            Anonymous overview of your community's mental health trends
          </p>
        </div>
        <CommunityAnalyticsChart data={communityData} communityName={communityName} />
      </div>

      {/* Department Analytics */}
      <DepartmentAnalyticsChart communityName={communityName} />

      {/* Community Resources */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <AlertTriangle className="h-5 w-5 mr-2" />
            Community Resources
          </CardTitle>
          <CardDescription>
            Tools and resources for community mental health support
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 border rounded-lg">
              <h4 className="font-medium mb-2">Crisis Support Protocol</h4>
              <p className="text-sm text-gray-600 mb-3">
                Guidelines for supporting community members in crisis situations.
              </p>
              <Button variant="outline" size="sm">
                View Protocol
              </Button>
            </div>
            <div className="p-4 border rounded-lg">
              <h4 className="font-medium mb-2">Mental Health Resources</h4>
              <p className="text-sm text-gray-600 mb-3">
                Curated list of mental health resources and referral contacts.
              </p>
              <Button variant="outline" size="sm">
                View Resources
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default CommunityLeaderDashboard;
