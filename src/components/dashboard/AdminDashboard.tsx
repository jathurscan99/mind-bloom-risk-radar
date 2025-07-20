import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Users, Brain, TrendingUp, AlertTriangle, Calendar, BarChart3 } from "lucide-react";
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import CommunityAnalyticsChart from "./CommunityAnalyticsChart";

interface AdminDashboardProps {
  user: any;
  profile: any;
}

const AdminDashboard: React.FC<AdminDashboardProps> = ({ user, profile }) => {
  const [communityStats, setCommunityStats] = useState<any>(null);
  const [communityAnalytics, setCommunityAnalytics] = useState<any[]>([]);
  const [selectedCommunity, setSelectedCommunity] = useState<string>('all');
  const [communities, setCommunities] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    loadAdminData();
  }, [selectedCommunity]);

  const loadAdminData = async () => {
    try {
      setLoading(true);

      // Get all communities
      const { data: communitiesData } = await supabase
        .from('assessments')
        .select('community')
        .not('community', 'is', null);
      
      const uniqueCommunities = [...new Set(communitiesData?.map(item => item.community).filter(Boolean))];
      setCommunities(uniqueCommunities);

      // Get community statistics
      let statsQuery = supabase
        .from('assessments')
        .select(`
          predicted_risk_category,
          created_at,
          community,
          user_id
        `);

      if (selectedCommunity !== 'all') {
        statsQuery = statsQuery.eq('community', selectedCommunity);
      }

      const { data: assessmentsData } = await statsQuery;

      if (assessmentsData) {
        // Calculate overall stats
        const totalAssessments = assessmentsData.length;
        const uniqueUsers = new Set(assessmentsData.map(a => a.user_id)).size;
        
        const riskCounts = assessmentsData.reduce((acc: any, assessment) => {
          const risk = assessment.predicted_risk_category || 'Unknown';
          acc[risk] = (acc[risk] || 0) + 1;
          return acc;
        }, {});

        setCommunityStats({
          totalAssessments,
          uniqueUsers,
          riskCounts,
          communities: uniqueCommunities.length
        });

        // Get community analytics data
        const { data: analyticsData } = await supabase
          .from('community_analytics')
          .select('*')
          .order('assessment_month', { ascending: false })
          .limit(12);

        setCommunityAnalytics(analyticsData || []);
      }

    } catch (error) {
      console.error('Error loading admin data:', error);
      toast({
        title: "Error",
        description: "Failed to load admin dashboard data",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const getRiskColor = (riskCategory: string) => {
    switch (riskCategory) {
      case 'High Risk': return 'destructive';
      case 'Severe Risk': return 'destructive';
      case 'Moderate Risk': return 'default';
      case 'Low Risk': return 'secondary';
      case 'Minimal Risk': return 'outline';
      default: return 'outline';
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <Brain className="h-8 w-8 animate-pulse text-primary mx-auto mb-4" />
          <p>Loading admin dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header with Community Filter */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold">Admin Dashboard</h2>
          <p className="text-muted-foreground">Anonymous community mental health insights</p>
        </div>
        <Select value={selectedCommunity} onValueChange={setSelectedCommunity}>
          <SelectTrigger className="w-48">
            <SelectValue placeholder="Select Community" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Communities</SelectItem>
            {communities.map((community) => (
              <SelectItem key={community} value={community}>
                {community}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center">
              <Users className="h-4 w-4 mr-2 text-primary" />
              Total Users
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-primary">{communityStats?.uniqueUsers || 0}</div>
            <p className="text-xs text-muted-foreground">Anonymous users tracked</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center">
              <Brain className="h-4 w-4 mr-2 text-primary" />
              Total Assessments
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-primary">{communityStats?.totalAssessments || 0}</div>
            <p className="text-xs text-muted-foreground">Completed assessments</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center">
              <AlertTriangle className="h-4 w-4 mr-2 text-destructive" />
              High Risk Users
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-destructive">
              {(communityStats?.riskCounts?.['High Risk'] || 0) + (communityStats?.riskCounts?.['Severe Risk'] || 0)}
            </div>
            <p className="text-xs text-muted-foreground">Requiring attention</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center">
              <BarChart3 className="h-4 w-4 mr-2 text-primary" />
              Communities
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-primary">{communityStats?.communities || 0}</div>
            <p className="text-xs text-muted-foreground">Active communities</p>
          </CardContent>
        </Card>
      </div>

      {/* Risk Distribution */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <TrendingUp className="h-5 w-5 mr-2" />
            Risk Distribution Overview
          </CardTitle>
          <CardDescription>
            Anonymous breakdown of mental health risk levels across {selectedCommunity === 'all' ? 'all communities' : selectedCommunity}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            {Object.entries(communityStats?.riskCounts || {}).map(([risk, count]) => (
              <div key={risk} className="text-center p-4 border rounded-lg">
                <Badge variant={getRiskColor(risk)} className="mb-2">
                  {risk}
                </Badge>
                <div className="text-2xl font-bold">{count as number}</div>
                <div className="text-xs text-muted-foreground">
                  {((count as number) / communityStats?.totalAssessments * 100).toFixed(1)}%
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Community Analytics Chart */}
      <CommunityAnalyticsChart 
        data={communityAnalytics}
        communityName={selectedCommunity === 'all' ? 'All Communities' : selectedCommunity}
      />

      {/* Recent Trends */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Calendar className="h-5 w-5 mr-2" />
            Recent Assessment Activity
          </CardTitle>
          <CardDescription>
            Latest assessment trends and patterns (anonymized data)
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {communityAnalytics.slice(0, 5).map((month, index) => (
              <div key={index} className="flex justify-between items-center p-3 border rounded">
                <div>
                  <p className="font-medium">
                    {new Date(month.assessment_month).toLocaleDateString('en-US', { 
                      year: 'numeric', 
                      month: 'long' 
                    })}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {month.total_assessments} assessments completed
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-medium">
                    High Risk: {month.high_risk_count + month.severe_risk_count}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {((month.high_risk_count + month.severe_risk_count) / month.total_assessments * 100).toFixed(1)}%
                  </p>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default AdminDashboard;