import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';
import { supabase } from '@/integrations/supabase/client';
import { Users, TrendingUp, AlertTriangle, Building2 } from 'lucide-react';

interface DepartmentAnalytics {
  department: string;
  total_assessments: number;
  high_risk_count: number;
  moderate_risk_count: number;
  low_risk_count: number;
  severe_risk_count: number;
  assessment_month: string;
}

interface DepartmentAnalyticsChartProps {
  communityName: string;
}

const DepartmentAnalyticsChart: React.FC<DepartmentAnalyticsChartProps> = ({ communityName }) => {
  const [analyticsData, setAnalyticsData] = useState<DepartmentAnalytics[]>([]);
  const [selectedDepartment, setSelectedDepartment] = useState<string>('all');
  const [departments, setDepartments] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  const riskColors = {
    low_risk_count: '#10b981',
    moderate_risk_count: '#f59e0b', 
    high_risk_count: '#f97316',
    severe_risk_count: '#ef4444'
  };

  useEffect(() => {
    fetchDepartmentAnalytics();
  }, [communityName]);

  const fetchDepartmentAnalytics = async () => {
    try {
      setLoading(true);
      
      // First, get all profiles with departments in this community
      const { data: profiles, error: profilesError } = await supabase
        .from('profiles')
        .select('id, department, community')
        .eq('community', communityName)
        .not('department', 'is', null);

      if (profilesError) throw profilesError;

      if (!profiles || profiles.length === 0) {
        setAnalyticsData([]);
        setDepartments([]);
        return;
      }

      // Get assessments for these users
      const userIds = profiles.map(p => p.id);
      const { data: assessments, error: assessmentsError } = await supabase
        .from('federated_sessions')
        .select('user_id, risk_category, created_at')
        .in('user_id', userIds);

      if (assessmentsError) throw assessmentsError;

      // Process the data to create department analytics
      const departmentStats: Record<string, DepartmentAnalytics> = {};
      
      profiles.forEach(profile => {
        if (!departmentStats[profile.department!]) {
          departmentStats[profile.department!] = {
            department: profile.department!,
            total_assessments: 0,
            high_risk_count: 0,
            moderate_risk_count: 0,
            low_risk_count: 0,
            severe_risk_count: 0,
            assessment_month: new Date().toISOString()
          };
        }
      });

      // Count assessments by department and risk level
      assessments?.forEach(assessments => {
        const profile = profiles.find(p => p.id === assessments.user_id);
        if (profile && profile.department) {
          const stats = departmentStats[profile.department];
          stats.total_assessments++;
          
          switch (assessments.risk_category) {
            case 'Low Risk':
              stats.low_risk_count++;
              break;
            case 'Moderate Risk':
              stats.moderate_risk_count++;
              break;
            case 'High Risk':
              stats.high_risk_count++;
              break;
            case 'Severe Risk':
              stats.severe_risk_count++;
              break;
          }
        }
      });

      const analyticsArray = Object.values(departmentStats);
      setAnalyticsData(analyticsArray);
      
      // Extract unique departments
      const uniqueDepartments = Object.keys(departmentStats);
      setDepartments(uniqueDepartments);
      
    } catch (error) {
      console.error('Error fetching department analytics:', error);
    } finally {
      setLoading(false);
    }
  };

  // Process data for visualization
  const processedData = React.useMemo(() => {
    let filteredData = analyticsData;
    
    if (selectedDepartment !== 'all') {
      filteredData = analyticsData.filter(item => item.department === selectedDepartment);
    }

    // Aggregate data by department
    const departmentTotals = filteredData.reduce((acc, item) => {
      const dept = item.department;
      if (!acc[dept]) {
        acc[dept] = {
          department: dept,
          total_assessments: 0,
          low_risk_count: 0,
          moderate_risk_count: 0,
          high_risk_count: 0,
          severe_risk_count: 0
        };
      }
      
      acc[dept].total_assessments += item.total_assessments || 0;
      acc[dept].low_risk_count += item.low_risk_count || 0;
      acc[dept].moderate_risk_count += item.moderate_risk_count || 0;
      acc[dept].high_risk_count += item.high_risk_count || 0;
      acc[dept].severe_risk_count += item.severe_risk_count || 0;
      
      return acc;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    }, {} as Record<string, any>);

    return Object.values(departmentTotals);
  }, [analyticsData, selectedDepartment]);

  // Calculate summary statistics
  const summaryStats = React.useMemo(() => {
    const totals = processedData.reduce(
      (acc, dept) => ({
        totalAssessments: acc.totalAssessments + dept.total_assessments,
        totalHighRisk: acc.totalHighRisk + dept.high_risk_count + dept.severe_risk_count,
        totalDepartments: acc.totalDepartments + 1
      }),
      { totalAssessments: 0, totalHighRisk: 0, totalDepartments: 0 }
    );

    return {
      ...totals,
      riskPercentage: totals.totalAssessments > 0 
        ? ((totals.totalHighRisk / totals.totalAssessments) * 100).toFixed(1)
        : '0'
    };
  }, [processedData]);

  // Prepare pie chart data for risk distribution
  const pieChartData = React.useMemo(() => {
    const totals = processedData.reduce(
      (acc, dept) => ({
        Low: acc.Low + dept.low_risk_count,
        Moderate: acc.Moderate + dept.moderate_risk_count,
        High: acc.High + dept.high_risk_count,
        Severe: acc.Severe + dept.severe_risk_count
      }),
      { Low: 0, Moderate: 0, High: 0, Severe: 0 }
    );

    return Object.entries(totals)
      .filter(([_, value]) => (value as number) > 0)
      .map(([name, value]) => ({ name, value }));
  }, [processedData]);

  const pieColors = ['#10b981', '#f59e0b', '#f97316', '#ef4444'];

  if (loading) {
    return (
      <Card>
        <CardContent className="p-8">
          <div className="flex items-center justify-center">
            <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header and Department Filter */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold">Department Analytics</h2>
          <p className="text-muted-foreground">Mental health insights by department</p>
        </div>
        
        <Select value={selectedDepartment} onValueChange={setSelectedDepartment}>
          <SelectTrigger className="w-[200px]">
            <SelectValue placeholder="Select department" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Departments</SelectItem>
            {departments.map((dept) => (
              <SelectItem key={dept} value={dept}>
                {dept}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center space-x-2">
              <Building2 className="h-5 w-5 text-primary" />
              <div className="space-y-1">
                <p className="text-sm font-medium text-muted-foreground">Departments</p>
                <p className="text-2xl font-bold">{summaryStats.totalDepartments}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center space-x-2">
              <Users className="h-5 w-5 text-blue-600" />
              <div className="space-y-1">
                <p className="text-sm font-medium text-muted-foreground">Total Assessments</p>
                <p className="text-2xl font-bold">{summaryStats.totalAssessments}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center space-x-2">
              <AlertTriangle className="h-5 w-5 text-orange-600" />
              <div className="space-y-1">
                <p className="text-sm font-medium text-muted-foreground">High Risk Cases</p>
                <p className="text-2xl font-bold">{summaryStats.totalHighRisk}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center space-x-2">
              <TrendingUp className="h-5 w-5 text-green-600" />
              <div className="space-y-1">
                <p className="text-sm font-medium text-muted-foreground">Risk Rate</p>
                <p className="text-2xl font-bold">{summaryStats.riskPercentage}%</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Department Comparison Bar Chart */}
        <Card>
          <CardHeader>
            <CardTitle>Assessment Distribution by Department</CardTitle>
            <CardDescription>
              Total assessments across {selectedDepartment === 'all' ? 'all departments' : selectedDepartment}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={processedData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis 
                  dataKey="department" 
                  angle={-45}
                  textAnchor="end"
                  height={80}
                  interval={0}
                />
                <YAxis />
                <Tooltip />
                <Bar dataKey="total_assessments" fill="#8884d8" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Risk Distribution Pie Chart */}
        <Card>
          <CardHeader>
            <CardTitle>Risk Level Distribution</CardTitle>
            <CardDescription>
              Breakdown of risk levels across {selectedDepartment === 'all' ? 'all departments' : selectedDepartment}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={pieChartData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {pieChartData.map((_, index) => (
                    <Cell key={`cell-${index}`} fill={pieColors[index % pieColors.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Detailed Department Table */}
      <Card>
        <CardHeader>
          <CardTitle>Department Details</CardTitle>
          <CardDescription>Detailed breakdown by department and risk level</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b">
                  <th className="text-left p-2">Department</th>
                  <th className="text-left p-2">Total</th>
                  <th className="text-left p-2">Low Risk</th>
                  <th className="text-left p-2">Moderate</th>
                  <th className="text-left p-2">High Risk</th>
                  <th className="text-left p-2">Severe</th>
                </tr>
              </thead>
              <tbody>
                {processedData.map((dept) => (
                  <tr key={dept.department} className="border-b">
                    <td className="p-2 font-medium">{dept.department}</td>
                    <td className="p-2">
                      <Badge variant="secondary">{dept.total_assessments}</Badge>
                    </td>
                    <td className="p-2">
                      <Badge variant="secondary" className="bg-green-100 text-green-800">
                        {dept.low_risk_count}
                      </Badge>
                    </td>
                    <td className="p-2">
                      <Badge variant="secondary" className="bg-yellow-100 text-yellow-800">
                        {dept.moderate_risk_count}
                      </Badge>
                    </td>
                    <td className="p-2">
                      <Badge variant="secondary" className="bg-orange-100 text-orange-800">
                        {dept.high_risk_count}
                      </Badge>
                    </td>
                    <td className="p-2">
                      <Badge variant="secondary" className="bg-red-100 text-red-800">
                        {dept.severe_risk_count}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          
          {processedData.length === 0 && (
            <div className="text-center py-8 text-muted-foreground">
              No data available for the selected department.
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default DepartmentAnalyticsChart;