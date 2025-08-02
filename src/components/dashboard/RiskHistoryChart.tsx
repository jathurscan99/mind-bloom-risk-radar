
import React, { useState } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { TrendingUp } from 'lucide-react';
import { AssessmentType, ASSESSMENT_TYPES } from '@/types/assessment';

interface RiskHistoryData {
  month: string;
  avg_risk_score: number;
  assessment_count: number;
  predicted_risk_category: string;
  assessment_type?: string;
}

interface RiskHistoryChartProps {
  data: RiskHistoryData[];
  assessmentData?: any[];
}

const RiskHistoryChart: React.FC<RiskHistoryChartProps> = ({ data, assessmentData = [] }) => {
  const [selectedType, setSelectedType] = useState<AssessmentType | 'all'>('all');
  
  // Process assessment data with appropriate time granularity based on type
  const processedData = assessmentData
    .filter(assessment => selectedType === 'all' || assessment.assessment_type === selectedType)
    .reduce((acc, assessment) => {
      let timeKey: string;
      
      // Choose time granularity based on assessment type
      if (selectedType === 'daily') {
        // For daily: group by day
        timeKey = new Date(assessment.created_at).toLocaleDateString('en-US', { 
          month: 'short', 
          day: 'numeric'
        });
      } else if (selectedType === 'weekly') {
        // For weekly: group by week
        const date = new Date(assessment.created_at);
        const weekStart = new Date(date.setDate(date.getDate() - date.getDay()));
        timeKey = `Week ${weekStart.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`;
      } else {
        // For full assessments and 'all': group by month
        timeKey = new Date(assessment.created_at).toLocaleDateString('en-US', { 
          year: 'numeric', 
          month: 'short' 
        });
      }
      
      if (!acc[timeKey]) {
        acc[timeKey] = {
          period: timeKey,
          totalScore: 0,
          count: 0,
          assessments: [],
          date: new Date(assessment.created_at)
        };
      }
      
      // Extract risk score from assessment
      let riskScore = 0;
      if (assessment.risk_probabilities) {
        if (typeof assessment.risk_probabilities === 'object' && assessment.risk_probabilities.score) {
          riskScore = assessment.risk_probabilities.score;
        } else if (typeof assessment.risk_probabilities === 'number') {
          riskScore = assessment.risk_probabilities;
        }
      }
      
      // If no risk score, derive from category
      if (riskScore === 0 && assessment.predicted_risk_category) {
        const categoryToScore: Record<string, number> = {
          'Minimal Risk': 1,
          'Low Risk': 2,
          'Moderate Risk': 3,
          'High Risk': 4,
          'Severe Risk': 5
        };
        riskScore = categoryToScore[assessment.predicted_risk_category] || 0;
      }
      
      acc[timeKey].totalScore += riskScore;
      acc[timeKey].count += 1;
      acc[timeKey].assessments.push(assessment);
      
      return acc;
    }, {} as Record<string, any>);

  // Sort and limit data based on type
  const sortedData = Object.values(processedData)
    .sort((a: any, b: any) => a.date.getTime() - b.date.getTime());

  // Limit data points for better visualization
  let limitedData = sortedData;
  if (selectedType === 'daily') {
    limitedData = sortedData.slice(-14); // Last 14 days
  } else if (selectedType === 'weekly') {
    limitedData = sortedData.slice(-8); // Last 8 weeks
  } else {
    limitedData = sortedData.slice(-12); // Last 12 months
  }

  const chartData = limitedData.map((item: any) => ({
    period: item.period,
    riskScore: item.count > 0 ? Number((item.totalScore / item.count).toFixed(1)) : 0,
    count: item.count
  }));

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center">
          <TrendingUp className="h-5 w-5 mr-2" />
          Risk Level History
        </CardTitle>
        <CardDescription>
          Your mental health risk trends over time
          {selectedType !== 'all' && (
            <span className="ml-2 text-sm font-medium">
              ({ASSESSMENT_TYPES.find(t => t.id === selectedType)?.title})
            </span>
          )}
        </CardDescription>
        <div className="flex flex-wrap gap-2 mt-4">
          <Button
            variant={selectedType === 'all' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setSelectedType('all')}
          >
            All Types
          </Button>
          {ASSESSMENT_TYPES.map((type) => (
            <Button
              key={type.id}
              variant={selectedType === type.id ? 'default' : 'outline'}
              size="sm"
              onClick={() => setSelectedType(type.id)}
            >
              {type.title}
            </Button>
          ))}
        </div>
      </CardHeader>
      <CardContent>
        {chartData.length > 0 ? (
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis 
                dataKey="period" 
                angle={-45}
                textAnchor="end"
                height={60}
                tick={{ fontSize: 12 }}
              />
              <YAxis domain={[0, 5]} tickCount={6} />
               <Tooltip 
                formatter={(value, name, props) => [
                  `Risk Score: ${value}`,
                  `Assessments: ${props.payload?.count || 0}`
                ]}
                labelFormatter={(label) => `Period: ${label}`}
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
            <p className="text-sm">
              {selectedType === 'all' 
                ? 'Complete more assessments to see trends'
                : selectedType === 'daily'
                ? 'Complete daily check-ins to see daily trends'
                : selectedType === 'weekly'
                ? 'Complete weekly reviews to see weekly trends'
                : 'Complete more full assessments to see monthly trends'
              }
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default RiskHistoryChart;
