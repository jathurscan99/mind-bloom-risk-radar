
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
  // Process assessment data to show monthly trends by type
  const processedData = assessmentData
    .filter(assessment => selectedType === 'all' || assessment.assessment_type === selectedType)
    .reduce((acc, assessment) => {
      const monthKey = new Date(assessment.created_at).toLocaleDateString('en-US', { 
        year: 'numeric', 
        month: 'short' 
      });
      
      if (!acc[monthKey]) {
        acc[monthKey] = {
          month: monthKey,
          totalScore: 0,
          count: 0,
          assessments: []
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
      
      acc[monthKey].totalScore += riskScore;
      acc[monthKey].count += 1;
      acc[monthKey].assessments.push(assessment);
      
      return acc;
    }, {} as Record<string, any>);

  const chartData = Object.values(processedData).map((item: any) => ({
    month: item.month,
    riskScore: item.count > 0 ? (item.totalScore / item.count).toFixed(2) : 0,
    count: item.count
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
              <XAxis dataKey="month" />
              <YAxis domain={[0, 4]} />
               <Tooltip 
                formatter={(value, name, props) => [
                  `Risk Score: ${value}`,
                  `Assessments: ${props.payload?.count || 0}`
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
            <p className="text-sm">
              {selectedType === 'all' 
                ? 'Complete more assessments to see trends'
                : `Complete more ${ASSESSMENT_TYPES.find(t => t.id === selectedType)?.title} assessments to see trends`
              }
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default RiskHistoryChart;
