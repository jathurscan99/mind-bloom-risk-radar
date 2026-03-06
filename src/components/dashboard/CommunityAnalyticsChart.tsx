/* eslint-disable @typescript-eslint/no-explicit-any */

import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Users, AlertTriangle } from 'lucide-react';

interface CommunityAnalyticsData {
  community_name: string;
  total_assessments: number;
  high_risk_count: number;
  moderate_risk_count: number;
  low_risk_count: number;
  severe_risk_count: number;
  assessment_month: string;
}

interface CommunityAnalyticsChartProps {
  data: CommunityAnalyticsData[];
  communityName: string;
}

const COLORS = ['#ef4444', '#f97316', '#eab308', '#22c55e'];

const CommunityAnalyticsChart: React.FC<CommunityAnalyticsChartProps> = ({ data, communityName }) => {
  // Process data for risk distribution pie chart
  const totalRiskData = data.reduce((acc, item) => {
    acc.severe += item.severe_risk_count || 0;
    acc.high += item.high_risk_count || 0;
    acc.moderate += item.moderate_risk_count || 0;
    acc.low += item.low_risk_count || 0;
    return acc;
  }, { severe: 0, high: 0, moderate: 0, low: 0 });

  const pieData = [
    { name: 'Severe Risk', value: totalRiskData.severe, color: '#dc2626' },
    { name: 'High Risk', value: totalRiskData.high, color: '#ef4444' },
    { name: 'Moderate Risk', value: totalRiskData.moderate, color: '#f97316' },
    { name: 'Low Risk', value: totalRiskData.low, color: '#eab308' }
  ].filter(item => item.value > 0);

  // Process data for monthly trends
  const monthlyData = data.reduce((acc, item) => {
    if (!item.assessment_month) return acc;
    
    const monthKey = new Date(item.assessment_month).toLocaleDateString('en-US', { 
      year: 'numeric', 
      month: 'short' 
    });
    
    if (!acc[monthKey]) {
      acc[monthKey] = {
        month: monthKey,
        total: 0,
        high: 0,
        moderate: 0,
        low: 0,
        severe: 0
      };
    }
    
    acc[monthKey].total += item.total_assessments || 0;
    acc[monthKey].high += item.high_risk_count || 0;
    acc[monthKey].moderate += item.moderate_risk_count || 0;
    acc[monthKey].low += item.low_risk_count || 0;
    acc[monthKey].severe += item.severe_risk_count || 0;
    
    return acc;
  }, {} as Record<string, any>);

  const barData = Object.values(monthlyData).sort((a: any, b: any) => 
    new Date(a.month).getTime() - new Date(b.month).getTime()
  );

  const totalAssessments = data.reduce((sum, item) => sum + (item.total_assessments || 0), 0);

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Total Assessments</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalAssessments}</div>
            <p className="text-xs text-muted-foreground">Community: {communityName}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">High Risk Members</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">
              {totalRiskData.high + totalRiskData.severe}
            </div>
            <p className="text-xs text-muted-foreground">Need immediate attention</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Risk Distribution</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600">
              {pieData.length > 0 ? `${pieData.length} categories` : 'No data'}
            </div>
            <p className="text-xs text-muted-foreground">Risk levels present</p>
          </CardContent>
        </Card>
      </div>

      {/* Risk Distribution Pie Chart */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <AlertTriangle className="h-5 w-5 mr-2" />
            Community Risk Distribution
          </CardTitle>
          <CardDescription>
            Anonymous overview of community mental health risk levels
          </CardDescription>
        </CardHeader>
        <CardContent>
          {pieData.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {pieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="text-center py-8 text-gray-500">
              <Users className="h-12 w-12 mx-auto mb-4 text-gray-300" />
              <p>No community data available yet</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Monthly Trends Chart */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Users className="h-5 w-5 mr-2" />
            Monthly Assessment Trends
          </CardTitle>
          <CardDescription>
            Community mental health trends over time
          </CardDescription>
        </CardHeader>
        <CardContent>
          {barData.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={barData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="severe" stackId="a" fill="#dc2626" name="Severe Risk" />
                <Bar dataKey="high" stackId="a" fill="#ef4444" name="High Risk" />
                <Bar dataKey="moderate" stackId="a" fill="#f97316" name="Moderate Risk" />
                <Bar dataKey="low" stackId="a" fill="#eab308" name="Low Risk" />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="text-center py-8 text-gray-500">
              <Users className="h-12 w-12 mx-auto mb-4 text-gray-300" />
              <p>No monthly data available yet</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default CommunityAnalyticsChart;
