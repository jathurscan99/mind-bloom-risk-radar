/* eslint-disable @typescript-eslint/no-explicit-any */
import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts';
import { TrendingUp, TrendingDown, Minus } from "lucide-react";

interface RiskTrendData {
  date: string;
  avgRiskScore: number;
  assessmentCount: number;
  riskCategory: string;
}

interface RiskTrendChartProps {
  data: any[];
  communityName: string;
  assessmentType: string;
}

const RiskTrendChart: React.FC<RiskTrendChartProps> = ({ 
  data, 
  communityName, 
  assessmentType 
}) => {
  // Process data to create time series for risk trends
  const processRiskTrend = () => {
    const timeSeriesData = data.reduce((acc: any, assessment: any) => {
      const date = new Date(assessment.created_at).toISOString().substring(0, 10);
      
      if (!acc[date]) {
        acc[date] = {
          date,
          totalScore: 0,
          count: 0,
          riskScores: []
        };
      }
      
      // Convert risk category to numeric score for trend analysis
      const riskScore = getRiskScore(assessment.risk_category);
      acc[date].totalScore += riskScore;
      acc[date].count += 1;
      acc[date].riskScores.push(riskScore);
      
      return acc;
    }, {});

    // Convert to array and calculate averages
    const trendData = Object.values(timeSeriesData).map((day: any) => ({
      date: day.date,
      avgRiskScore: Math.round((day.totalScore / day.count) * 100) / 100,
      assessmentCount: day.count,
      riskCategory: getRiskCategoryFromScore(day.totalScore / day.count)
    })).sort((a: any, b: any) => new Date(a.date).getTime() - new Date(b.date).getTime());

    return trendData.slice(-30); // Show last 30 days
  };

  const getRiskScore = (riskCategory: string): number => {
    switch (riskCategory) {
      case 'Minimal Risk': return 1;
      case 'Low Risk': return 2;
      case 'Moderate Risk': return 3;
      case 'High Risk': return 4;
      case 'Severe Risk': return 5;
      default: return 0;
    }
  };

  const getRiskCategoryFromScore = (score: number): string => {
    if (score >= 4.5) return 'Severe Risk';
    if (score >= 3.5) return 'High Risk';
    if (score >= 2.5) return 'Moderate Risk';
    if (score >= 1.5) return 'Low Risk';
    return 'Minimal Risk';
  };

  const chartData = processRiskTrend();
  
  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-US', { 
      month: 'short', 
      day: 'numeric' 
    });
  };

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-background border rounded-lg p-3 shadow-lg">
          <p className="font-medium">{formatDate(label)}</p>
          <p className="text-sm">
            <span className="text-primary">Risk Score:</span> {data.avgRiskScore}/5
          </p>
          <p className="text-sm">
            <span className="text-muted-foreground">Category:</span> {data.riskCategory}
          </p>
          <p className="text-xs text-muted-foreground">
            {data.assessmentCount} assessment{data.assessmentCount !== 1 ? 's' : ''}
          </p>
        </div>
      );
    }
    return null;
  };

  const calculateTrend = () => {
    if (chartData.length < 2) return 'stable';
    
    const recent = chartData.slice(-7); // Last 7 days
    const earlier = chartData.slice(-14, -7); // Previous 7 days
    
    if (recent.length === 0 || earlier.length === 0) return 'stable';
    
    const recentAvg = recent.reduce((sum, day) => sum + day.avgRiskScore, 0) / recent.length;
    const earlierAvg = earlier.reduce((sum, day) => sum + day.avgRiskScore, 0) / earlier.length;
    
    if (recentAvg > earlierAvg + 0.2) return 'increasing';
    if (recentAvg < earlierAvg - 0.2) return 'decreasing';
    return 'stable';
  };

  const trend = calculateTrend();
  
  const getTrendIcon = () => {
    switch (trend) {
      case 'increasing': return <TrendingUp className="h-4 w-4 text-destructive" />;
      case 'decreasing': return <TrendingDown className="h-4 w-4 text-green-600" />;
      default: return <Minus className="h-4 w-4 text-muted-foreground" />;
    }
  };

  const getTrendColor = () => {
    switch (trend) {
      case 'increasing': return 'text-destructive';
      case 'decreasing': return 'text-green-600';
      default: return 'text-muted-foreground';
    }
  };

  if (chartData.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            {getTrendIcon()}
            <span className="ml-2">Risk Trend Analysis</span>
          </CardTitle>
          <CardDescription>
            30-day risk score trends for {communityName}
            {assessmentType !== 'all' && ` (${assessmentType} assessments)`}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="h-64 flex items-center justify-center text-muted-foreground">
            No trend data available for the selected filters
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center">
            {getTrendIcon()}
            <span className="ml-2">Risk Trend Analysis</span>
          </div>
          <div className={`text-sm font-medium ${getTrendColor()}`}>
            {trend === 'increasing' && 'Risk Increasing'}
            {trend === 'decreasing' && 'Risk Decreasing'}
            {trend === 'stable' && 'Risk Stable'}
          </div>
        </CardTitle>
        <CardDescription>
          30-day risk score trends for {communityName}
          {assessmentType !== 'all' && ` (${assessmentType} assessments)`}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={chartData} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
            <XAxis 
              dataKey="date" 
              tickFormatter={formatDate}
              className="text-xs"
            />
            <YAxis 
              domain={[0, 5]}
              tickFormatter={(value) => value.toFixed(1)}
              className="text-xs"
            />
            <Tooltip content={<CustomTooltip />} />
            
            {/* Reference lines for risk thresholds */}
            <ReferenceLine y={3.5} stroke="hsl(var(--destructive))" strokeDasharray="5 5" opacity={0.6} />
            <ReferenceLine y={2.5} stroke="hsl(var(--warning))" strokeDasharray="5 5" opacity={0.6} />
            
            <Line 
              type="monotone" 
              dataKey="avgRiskScore" 
              stroke="hsl(var(--primary))" 
              strokeWidth={3}
              dot={{ fill: 'hsl(var(--primary))', strokeWidth: 2, r: 4 }}
              activeDot={{ r: 6, fill: 'hsl(var(--primary))' }}
            />
          </LineChart>
        </ResponsiveContainer>
        
        <div className="mt-4 grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
          <div className="text-center p-3 bg-muted/50 rounded-lg">
            <p className="font-medium text-destructive">High Risk Line</p>
            <p className="text-xs text-muted-foreground">Score ≥ 3.5</p>
          </div>
          <div className="text-center p-3 bg-muted/50 rounded-lg">
            <p className="font-medium text-warning">Moderate Risk Line</p>
            <p className="text-xs text-muted-foreground">Score ≥ 2.5</p>
          </div>
          <div className="text-center p-3 bg-muted/50 rounded-lg">
            <p className="font-medium">Current Trend</p>
            <p className={`text-xs ${getTrendColor()}`}>
              {trend.charAt(0).toUpperCase() + trend.slice(1)}
            </p>
          </div>
          <div className="text-center p-3 bg-muted/50 rounded-lg">
            <p className="font-medium">Data Points</p>
            <p className="text-xs text-muted-foreground">{chartData.length} days</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default RiskTrendChart;