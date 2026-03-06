/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Users, Brain, TrendingUp, AlertTriangle, Calendar, BarChart3 } from "lucide-react";
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import CommunityAnalyticsChart from "./CommunityAnalyticsChart";
import RiskTrendChart from "./RiskTrendChart";
import CommunityMentalHealthReport from "./CommunityMentalHealthReport";

interface AdminDashboardProps {
  user: any;
  profile: any;
}

const AdminDashboard: React.FC<AdminDashboardProps> = ({ user, profile }) => {
  const [communityStats, setCommunityStats] = useState<any>(null);
  const [communityAnalytics, setCommunityAnalytics] = useState<any[]>([]);
  const [filteredAssessments, setFilteredAssessments] = useState<any[]>([]);
  const [selectedCommunity, setSelectedCommunity] = useState<string>('');
  const [selectedDepartment, setSelectedDepartment] = useState<string>('all');
  const [selectedJobRole, setSelectedJobRole] = useState<string>('all');
  const [assessmentTypeFilter, setAssessmentTypeFilter] = useState<string>('all');
  const [communities, setCommunities] = useState<string[]>([]);
  const [departments, setDepartments] = useState<string[]>([]);
  const [jobRoles, setJobRoles] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    loadCommunities();
  }, []);

  useEffect(() => {
    if (selectedCommunity) {
      loadAdminData();
      loadJobRoles();
    }
  }, [selectedCommunity, selectedDepartment, selectedJobRole, assessmentTypeFilter]);

  const loadCommunities = async () => {
    try {
      // Get communities the user has access to
      if (profile?.is_admin) {
        // Admins can see all communities
        const { data: allProfiles } = await supabase
          .from('profiles')
          .select('community')
          .not('community', 'is', null);
        
        const uniqueCommunities = [...new Set(allProfiles?.map(p => p.community).filter(Boolean))] as string[];
        setCommunities(uniqueCommunities);
        
        // Set first community as default if none selected
        if (uniqueCommunities.length > 0 && !selectedCommunity) {
          setSelectedCommunity(uniqueCommunities[0]);
        }
      } else if (profile?.is_community_leader) {
        // Community leaders can only see their own community
        const userCommunity = profile?.community;
        if (userCommunity) {
          setCommunities([userCommunity]);
          setSelectedCommunity(userCommunity);
        }
      }
    } catch (error) {
      console.error('Error loading communities:', error);
      toast({
        title: "Error",
        description: "Failed to load communities",
        variant: "destructive",
      });
    }
  };

  const loadJobRoles = async () => {
    try {
      if (!selectedCommunity) return;
      
      // Get job roles from profiles in the selected community
      const { data: communityProfiles } = await supabase
        .from('profiles')
        .select('job_role')
        .eq('community', selectedCommunity)
        .not('job_role', 'is', null);
      
      const uniqueJobRoles = [...new Set(communityProfiles?.map(p => p.job_role).filter(Boolean))] as string[];
      setJobRoles(uniqueJobRoles);
    } catch (error) {
      console.error('Error loading job roles:', error);
    }
  };

  const loadAdminData = async () => {
    try {
      setLoading(true);

      if (!selectedCommunity) {
        setDepartments([]);
        setCommunityStats({
          totalAssessments: 0,
          uniqueUsers: 0,
          riskCounts: {},
          departments: 0,
          highRiskUsers: 0
        });
        setCommunityAnalytics([]);
        return;
      }

      // Get all users from the selected community
      const { data: communityProfiles } = await supabase
        .from('profiles')
        .select('id, department, job_role')
        .eq('community', selectedCommunity);

      // Get all federated sessions
      const { data: allFederatedData, error: federatedError } = await supabase
        .from('federated_sessions')
        .select('*')
        .order('created_at', { ascending: false });

      if (federatedError) {
        console.error('Error fetching federated sessions:', federatedError);
        throw federatedError;
      }

      // Create maps of user_id to department and job_role
      const userDepartmentMap = new Map();
      const userJobRoleMap = new Map();
      communityProfiles?.forEach(profile => {
        if (profile.department) {
          userDepartmentMap.set(profile.id, profile.department);
        }
        if (profile.job_role) {
          userJobRoleMap.set(profile.id, profile.job_role);
        }
      });

      // Filter federated data to only include users from the selected community and add department/job_role info
      const communityUserIds = new Set(communityProfiles?.map(p => p.id) || []);
      const enrichedFederatedData = (allFederatedData || [])
        .filter(session => communityUserIds.has(session.user_id))
        .map(session => ({
          ...session,
          department: userDepartmentMap.get(session.user_id),
          job_role: userJobRoleMap.get(session.user_id)
        }));

      // Extract unique departments from the community
      const uniqueDepartments = [...new Set(communityProfiles
        ?.map(profile => profile.department)
        .filter(Boolean)
      )] as string[];
      setDepartments(uniqueDepartments);

      // Filter by selected department
      let filteredAssessments = enrichedFederatedData;
      if (selectedDepartment !== 'all') {
        filteredAssessments = filteredAssessments.filter((session: any) => 
          session.department === selectedDepartment
        );
      }

      // Filter by selected job role
      if (selectedJobRole !== 'all') {
        filteredAssessments = filteredAssessments.filter((session: any) => 
          session.job_role === selectedJobRole
        );
      }

      // Filter by assessment type
      if (assessmentTypeFilter !== 'all') {
        filteredAssessments = filteredAssessments.filter((session: any) => 
          session.assessment_type === assessmentTypeFilter
        );
      }

      // Store filtered assessments in state for use by other components
      setFilteredAssessments(filteredAssessments);

      if (filteredAssessments.length > 0) {
        // Calculate overall stats
        const totalAssessments = filteredAssessments.length;
        const uniqueUsers = new Set(filteredAssessments.map((a: any) => a.user_id)).size;
        
        const riskCounts = filteredAssessments.reduce((acc: any, assessment: any) => {
          const risk = assessment.risk_category || 'Unknown';
          acc[risk] = (acc[risk] || 0) + 1;
          return acc;
        }, {});

        // Calculate unique high risk users
        const highRiskUsers = new Set();
        filteredAssessments.forEach((assessment: any) => {
          if (assessment.risk_category === 'High Risk' || assessment.risk_category === 'Severe Risk') {
            highRiskUsers.add(assessment.user_id);
          }
        });

        setCommunityStats({
          totalAssessments,
          uniqueUsers,
          riskCounts,
          departments: uniqueDepartments.length,
          highRiskUsers: highRiskUsers.size
        });

        // Generate analytics data from assessments
        const monthlyData = filteredAssessments.reduce((acc: any, assessment: any) => {
          const month = new Date(assessment.created_at).toISOString().substring(0, 7);
          if (!acc[month]) {
            acc[month] = {
              assessment_month: month + '-01',
              total_assessments: 0,
              low_risk_count: 0,
              moderate_risk_count: 0,
              high_risk_count: 0,
              severe_risk_count: 0
            };
          }
          acc[month].total_assessments++;
          
          const riskKey = assessment.risk_category?.toLowerCase().replace(' ', '_') + '_count';
          if (acc[month][riskKey] !== undefined) {
            acc[month][riskKey]++;
          }
          
          return acc;
        }, {});

        setCommunityAnalytics(Object.values(monthlyData).slice(0, 12));
      } else {
        setCommunityStats({
          totalAssessments: 0,
          uniqueUsers: 0,
          riskCounts: {},
          departments: uniqueDepartments.length,
          highRiskUsers: 0
        });
        setCommunityAnalytics([]);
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
      {/* Header with Filters */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold">Admin Dashboard</h2>
          <p className="text-muted-foreground">Anonymous community mental health insights</p>
        </div>
        <div className="flex gap-4 flex-wrap">
          <Select value={selectedCommunity} onValueChange={setSelectedCommunity}>
            <SelectTrigger className="w-48">
              <SelectValue placeholder="Select Community" />
            </SelectTrigger>
            <SelectContent>
              {communities.map((community) => (
                <SelectItem key={community} value={community}>
                  {community}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={selectedDepartment} onValueChange={setSelectedDepartment}>
            <SelectTrigger className="w-48">
              <SelectValue placeholder="Select Department" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Departments</SelectItem>
              {departments.map((department) => (
                <SelectItem key={department} value={department}>
                  {department}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={selectedJobRole} onValueChange={setSelectedJobRole}>
            <SelectTrigger className="w-48">
              <SelectValue placeholder="Select Job Role" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Job Roles</SelectItem>
              {jobRoles.map((jobRole) => (
                <SelectItem key={jobRole} value={jobRole}>
                  {jobRole}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={assessmentTypeFilter} onValueChange={setAssessmentTypeFilter}>
            <SelectTrigger className="w-48">
              <SelectValue placeholder="Select Assessment Type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Types</SelectItem>
              <SelectItem value="full">Full Assessment</SelectItem>
              <SelectItem value="weekly">Weekly Assessment</SelectItem>
              <SelectItem value="daily">Daily Assessment</SelectItem>
            </SelectContent>
          </Select>
        </div>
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
              {communityStats?.highRiskUsers || 0}
            </div>
            <p className="text-xs text-muted-foreground">Requiring attention</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center">
              <BarChart3 className="h-4 w-4 mr-2 text-primary" />
              Departments
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-primary">{communityStats?.departments || 0}</div>
            <p className="text-xs text-muted-foreground">Active departments</p>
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
            Anonymous breakdown of mental health risk levels in {selectedCommunity}
            {selectedDepartment !== 'all' && ` - ${selectedDepartment} department`}
            {selectedJobRole !== 'all' && ` - ${selectedJobRole} role`}
            {assessmentTypeFilter !== 'all' && ` for ${assessmentTypeFilter} assessments`}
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

      {/* Risk Trend Analysis */}
      <RiskTrendChart 
        data={filteredAssessments}
        communityName={selectedCommunity}
        assessmentType={assessmentTypeFilter}
      />

      {/* Community Analytics Chart */}
      <CommunityAnalyticsChart 
        data={communityAnalytics}
        communityName={selectedCommunity}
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
       {/* Mental Health Indicators Report */}
       {selectedCommunity && (
        <CommunityMentalHealthReport communityName={selectedCommunity} />
      )}
    </div>
  );
};

export default AdminDashboard;