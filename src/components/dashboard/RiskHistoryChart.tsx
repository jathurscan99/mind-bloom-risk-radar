
import React from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { TrendingUp } from 'lucide-react';

interface RiskHistoryData {
  month: string;
  avg_risk_score: number;
  assessment_count: number;
  predicted_risk_category: string;
}

interface RiskHistoryChartProps {
  data: RiskHistoryData[];
}

const RiskHistoryChart: React.FC<RiskHistoryChartProps> = ({ data }) => {
  // Process data to show monthly trends
  const processedData = data.reduce((acc, item) => {
    const monthKey = new Date(item.month).toLocaleDateString('en-US', { 
      year: 'numeric', 
      month: 'short' 
    });
    
    if (!acc[monthKey]) {
      acc[monthKey] = {
        month: monthKey,
        avgRiskScore: 0,
        totalAssessments: 0
      };
    }
    
    acc[monthKey].avgRiskScore += item.avg_risk_score * item.assessment_count;
    acc[monthKey].totalAssessments += item.assessment_count;
    
    return acc;
  }, {} as Record<string, any>);

  const chartData = Object.values(processedData).map((item: any) => ({
    month: item.month,
    riskScore: item.totalAssessments > 0 ? (item.avgRiskScore / item.totalAssessments).toFixed(2) : 0
  })).sort((a, b) => new Date(a.month).getTime() - new Date(b.month).getTime());

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center">
          <TrendingUp className="h-5 w-5 mr-2" />
          Risk Level History
        </CardTitle>
        <CardDescription>
          Your mental health risk trends over time
        </CardDescription>
      </CardHeader>
      <CardContent>
        {chartData.length > 0 ? (
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="month" />
              <YAxis domain={[0, 4]} />
              <Tooltip 
                formatter={(value) => [
                  `Risk Score: ${value}`,
                  'Risk Level'
                ]}
                labelFormatter={(label) => `Month: ${label}`}
              />
              <Line 
                type="monotone" 
                dataKey="riskScore" 
                stroke="#3b82f6" 
                strokeWidth={2}
                dot={{ fill: '#3b82f6' }}
              />
            </LineChart>
          </ResponsiveContainer>
        ) : (
          <div className="text-center py-8 text-gray-500">
            <TrendingUp className="h-12 w-12 mx-auto mb-4 text-gray-300" />
            <p>No risk history data available yet</p>
            <p className="text-sm">Complete more assessments to see trends</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default RiskHistoryChart;
