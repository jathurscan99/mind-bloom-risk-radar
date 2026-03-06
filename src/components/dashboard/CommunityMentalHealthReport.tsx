import React from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, BarChart, Bar, PieChart, Pie, Cell } from 'recharts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Brain, TrendingUp, TrendingDown, Users, AlertTriangle, RefreshCw, Activity, BarChart3 } from 'lucide-react';
import { useCommunityMentalHealthData, CommunityMentalHealthDataPoint } from '@/hooks/useCommunityMentalHealthData';

interface CommunityMentalHealthReportProps {
  communityName: string;
}

// Updated to match the actual data keys from your hook
const INDICATOR_COLORS = {
  anxiety: '#ef4444',      // red-500
  bipolar: '#f97316',      // orange-500
  depression: '#8b5cf6',   // violet-500
  normal: '#22c55e',       // green-500
  'personality disorder': '#ec4899', // pink-500
  stress: '#f59e0b',       // amber-500
  suicidal: '#dc2626',     // red-600
};

// Display names for better labels
const INDICATOR_LABELS = {
  anxiety: 'Anxiety',
  bipolar: 'Bipolar',
  depression: 'Depression',
  normal: 'Normal',
  'personality disorder': 'Personality Disorder',
  stress: 'Stress',
  suicidal: 'Suicidal',
};

const RISK_LEVELS = {
  low: { color: '#22c55e', label: 'Low Risk' },
  medium: { color: '#f59e0b', label: 'Medium Risk' },
  high: { color: '#ef4444', label: 'High Risk' }
};

export const CommunityMentalHealthReport: React.FC<CommunityMentalHealthReportProps> = ({ communityName }) => {
  const { data, stats, loading, error, refreshData, getTrendAnalysis } = useCommunityMentalHealthData(communityName);

  // Get trend analysis
  const trends = getTrendAnalysis();

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Brain className="h-5 w-5 mr-2" />
            Community Mental Health Trends
          </CardTitle>
          <CardDescription>Loading community data from anonymous interactions...</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center h-[400px]">
            <div className="flex flex-col items-center space-y-2">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
              <div className="text-muted-foreground">Analyzing community trends...</div>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }
  

  if (error) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Brain className="h-5 w-5 mr-2" />
            Community Mental Health Trends
          </CardTitle>
          <CardDescription>Error loading community data</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col items-center justify-center h-[400px] space-y-4">
            <AlertTriangle className="h-12 w-12 text-destructive" />
            <div className="text-center">
              <p className="text-lg font-semibold">Unable to load community data</p>
              <p className="text-muted-foreground">{error}</p>
              <Button onClick={refreshData} className="mt-4" variant="outline">
                <RefreshCw className="h-4 w-4 mr-2" />
                Try Again
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!data.length) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Brain className="h-5 w-5 mr-2" />
            Community Mental Health Trends - {communityName}
          </CardTitle>
          <CardDescription>Anonymous aggregated mental health indicators from chat interactions</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col items-center justify-center h-[400px] space-y-4">
            <BarChart3 className="h-16 w-16 text-muted-foreground" />
            <div className="text-center">
              <p className="text-lg font-semibold">No community data available yet</p>
              <p className="text-muted-foreground">
                Mental health insights will appear here as community members interact with the AI assistant.
              </p>
              {stats && (
                <div className="mt-4 space-y-2">
                  <p className="text-sm text-muted-foreground">
                    Community has {stats.totalUsers} members
                  </p>
                  <Button onClick={refreshData} variant="outline" size="sm">
                    <RefreshCw className="h-4 w-4 mr-2" />
                    Check for Updates
                  </Button>
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  // Calculate summary statistics
  const latestData = data[data.length - 1];
  const totalInteractions = data.reduce((sum, d) => sum + d.interaction_count, 0);
  const avgNormal = data.reduce((sum, d) => sum + d.normal, 0) / data.length;
  const avgStress = data.reduce((sum, d) => sum + d.stress, 0) / data.length;
  const avgAnxiety = data.reduce((sum, d) => sum + d.anxiety, 0) / data.length;
  const avgDepression = data.reduce((sum, d) => sum + d.depression, 0) / data.length;
  const avgHighRisk = data.reduce((sum, d) => sum + d.suicidal, 0) / data.length;

  // Calculate risk level
  const getRiskLevel = () => {
    const riskScore = avgHighRisk + (avgDepression * 0.7) + (avgAnxiety * 0.5);
    if (riskScore < 0.05) return 'low';
    if (riskScore < 0.15) return 'medium';
    return 'high';
  };

  const riskLevel = getRiskLevel();

  // Prepare pie chart data
  const pieData = [
    { name: 'Normal', value: latestData.normal, color: INDICATOR_COLORS.normal },
    { name: 'Stress', value: latestData.stress, color: INDICATOR_COLORS.stress },
    { name: 'Anxiety', value: latestData.anxiety, color: INDICATOR_COLORS.anxiety },
    { name: 'Depression', value: latestData.depression, color: INDICATOR_COLORS.depression },
    { name: 'Other', value: latestData.bipolar + latestData['personality disorder'] + latestData.suicidal, color: '#6b7280' }
  ].filter(item => item.value > 0.01); // Only show items > 1%

  return (
    <div className="space-y-6">
      {/* Header with Refresh */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold">Community Mental Health Report</h2>
          <p className="text-muted-foreground">
            {communityName} • Last updated {stats?.lastUpdated ? new Date(stats.lastUpdated).toLocaleString() : 'recently'}
          </p>
        </div>
        <Button onClick={refreshData} variant="outline" size="sm" disabled={loading}>
          <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center">
              <Users className="h-4 w-4 mr-2 text-primary" />
              Community Activity
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-primary">{totalInteractions}</div>
            <p className="text-xs text-muted-foreground">
              {stats?.totalUsers || 0} total members • {stats?.activeUsers || 0} active
            </p>
            {trends && (
              <div className="flex items-center mt-1">
                {trends.engagement > 0 ? (
                  <TrendingUp className="h-3 w-3 text-green-500 mr-1" />
                ) : (
                  <TrendingDown className="h-3 w-3 text-red-500 mr-1" />
                )}
                <span className="text-xs text-muted-foreground">
                  {trends.engagement > 0 ? 'Increasing' : 'Decreasing'} activity
                </span>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center">
              <TrendingUp className="h-4 w-4 mr-2 text-green-600" />
              Positive Wellbeing
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              {(avgNormal * 100).toFixed(1)}%
            </div>
            <p className="text-xs text-muted-foreground">Average normal mood indicators</p>
            {trends && (
              <div className="flex items-center mt-1">
                {trends.normal > 0 ? (
                  <TrendingUp className="h-3 w-3 text-green-500 mr-1" />
                ) : (
                  <TrendingDown className="h-3 w-3 text-red-500 mr-1" />
                )}
                <span className="text-xs text-muted-foreground">
                  {Math.abs(trends.normal * 100).toFixed(1)}% change
                </span>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center">
              <Activity className="h-4 w-4 mr-2 text-orange-600" />
              Stress Indicators
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600">
              {((avgStress + avgAnxiety) * 100).toFixed(1)}%
            </div>
            <p className="text-xs text-muted-foreground">Stress + anxiety indicators</p>
            {trends && (
              <div className="flex items-center mt-1">
                {(trends.stress + trends.anxiety) > 0 ? (
                  <TrendingUp className="h-3 w-3 text-red-500 mr-1" />
                ) : (
                  <TrendingDown className="h-3 w-3 text-green-500 mr-1" />
                )}
                <span className="text-xs text-muted-foreground">
                  {Math.abs((trends.stress + trends.anxiety) * 100).toFixed(1)}% change
                </span>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center">
              <AlertTriangle className={`h-4 w-4 mr-2 text-${RISK_LEVELS[riskLevel].color.replace('#', '')}`} />
              Risk Assessment
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center space-x-2">
              <Badge 
                variant="outline" 
                className={`border-[${RISK_LEVELS[riskLevel].color}] text-[${RISK_LEVELS[riskLevel].color}]`}
              >
                {RISK_LEVELS[riskLevel].label}
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {(avgHighRisk * 100).toFixed(1)}% high-risk indicators
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Brain className="h-5 w-5 mr-2" />
            Community Mental Health Trends - {communityName}
          </CardTitle>
          <CardDescription>
            Aggregated analysis from {stats?.dataPoints || totalInteractions} anonymous interactions over the last 14 days
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="trends" className="w-full">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="trends">Trend Analysis</TabsTrigger>
              <TabsTrigger value="distribution">Current Distribution</TabsTrigger>
              <TabsTrigger value="overview">Overview</TabsTrigger>
            </TabsList>
            
            <TabsContent value="trends">
              <ResponsiveContainer width="100%" height={500}>
                <LineChart data={data} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis 
                    dataKey="date" 
                    fontSize={12}
                    tick={{ fill: 'hsl(var(--foreground))' }}
                  />
                  <YAxis 
                    domain={[0, 1]}
                    tickFormatter={(value) => `${(value * 100).toFixed(0)}%`}
                    fontSize={12}
                    tick={{ fill: 'hsl(var(--foreground))' }}
                  />
                  <Tooltip 
                    formatter={(value: number, name: string) => [
                      `${(value * 100).toFixed(1)}%`, 
                      INDICATOR_LABELS[name as keyof typeof INDICATOR_LABELS] || name
                    ]}
                    labelFormatter={(label) => `Date: ${label}`}
                    contentStyle={{
                      backgroundColor: 'hsl(var(--background))',
                      border: '1px solid hsl(var(--border))',
                      borderRadius: '6px'
                    }}
                  />
                  <Legend 
                    formatter={(value) => INDICATOR_LABELS[value as keyof typeof INDICATOR_LABELS] || value}
                  />
                  
                  {Object.entries(INDICATOR_COLORS).map(([indicator, color]) => (
                    <Line
                      key={indicator}
                      type="monotone"
                      dataKey={indicator}
                      stroke={color}
                      strokeWidth={indicator === 'normal' ? 3 : 2}
                      dot={{ fill: color, strokeWidth: 2, r: indicator === 'normal' ? 5 : 4 }}
                      activeDot={{ r: 6, stroke: color, strokeWidth: 2 }}
                    />
                  ))}
                </LineChart>
              </ResponsiveContainer>
            </TabsContent>
            
            <TabsContent value="distribution">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <ResponsiveContainer width="100%" height={400}>
                  <BarChart data={[latestData]} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                    <XAxis dataKey="date" fontSize={12} />
                    <YAxis 
                      tickFormatter={(value) => `${(value * 100).toFixed(0)}%`}
                      tick={{ fill: 'hsl(var(--foreground))', fontSize: 12 }}
                    />
                    <Tooltip 
                      formatter={(value: number, name: string) => [
                        `${(value * 100).toFixed(1)}%`, 
                        INDICATOR_LABELS[name as keyof typeof INDICATOR_LABELS] || name
                      ]}
                      contentStyle={{
                        backgroundColor: 'hsl(var(--background))',
                        border: '1px solid hsl(var(--border))',
                        borderRadius: '6px'
                      }}
                    />
                    <Legend 
                      formatter={(value) => INDICATOR_LABELS[value as keyof typeof INDICATOR_LABELS] || value}
                    />
                    
                    {Object.entries(INDICATOR_COLORS).map(([indicator, color]) => (
                      <Bar
                        key={indicator}
                        dataKey={indicator}
                        fill={color}
                        radius={[4, 4, 0, 0]}
                      />
                    ))}
                  </BarChart>
                </ResponsiveContainer>

                <ResponsiveContainer width="100%" height={400}>
                  <PieChart>
                    <Pie
                      data={pieData}
                      cx="50%"
                      cy="50%"
                      outerRadius={120}
                      dataKey="value"
                      label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(1)}%`}
                    >
                      {pieData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip 
                      formatter={(value: number) => [`${(value * 100).toFixed(1)}%`, 'Percentage']}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </TabsContent>

            <TabsContent value="overview">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Key Insights</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex justify-between items-center">
                      <span className="text-sm">Most Common State:</span>
                      <Badge variant="outline">
                        {Object.entries(latestData)
                          .filter(([key]) => key !== 'date' && key !== 'timestamp' && key !== 'interaction_count')
                          .reduce((a, b) => 
                            (latestData[a[0] as keyof typeof latestData] as number) > (latestData[b[0] as keyof typeof latestData] as number) ? a : b
                          )[0]}
                      </Badge>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm">Data Quality:</span>
                      <Badge variant={totalInteractions > 100 ? "default" : "secondary"}>
                        {totalInteractions > 100 ? "High" : "Building"}
                      </Badge>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm">Community Health:</span>
                      <Badge variant={avgNormal > 0.4 ? "default" : "destructive"}>
                        {avgNormal > 0.4 ? "Stable" : "Needs Attention"}
                      </Badge>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Recommendations</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {avgHighRisk > 0.05 && (
                      <div className="text-sm text-orange-700 bg-orange-50 p-3 rounded">
                        Consider community wellness initiatives - elevated risk indicators detected.
                      </div>
                    )}
                    {avgStress > 0.3 && (
                      <div className="text-sm text-blue-700 bg-blue-50 p-3 rounded">
                        High stress levels detected - stress management resources may be beneficial.
                      </div>
                    )}
                    {avgNormal > 0.5 && (
                      <div className="text-sm text-green-700 bg-green-50 p-3 rounded">
                        Positive mental health trends - continue current community practices.
                      </div>
                    )}
                    {totalInteractions < 50 && (
                      <div className="text-sm text-gray-700 bg-gray-50 p-3 rounded">
                        More data needed for comprehensive analysis - encourage community engagement.
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
      

      {/* Data Privacy Notice */}
      <Card className="border-blue-200 bg-blue-50/50">
        <CardContent className="pt-6">
          <div className="flex items-start space-x-3">
            <div className="w-2 h-2 rounded-full bg-blue-500 mt-2 flex-shrink-0" />
            <div>
              <h4 className="font-medium text-blue-900">Privacy & Data Protection</h4>
              <p className="text-sm text-blue-700 mt-1">
                This report displays anonymous, aggregated mental health indicators from community interactions. 
                No individual conversations or personal data are shown. All analysis respects user privacy and 
                cannot be traced back to specific community members. Data is automatically anonymized before aggregation.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default CommunityMentalHealthReport;