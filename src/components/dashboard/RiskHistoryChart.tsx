/* eslint-disable @typescript-eslint/no-explicit-any */

import React, { useState } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { TrendingUp, Shield, Database, Info } from 'lucide-react';
import { AssessmentType, ASSESSMENT_TYPES } from '@/types/assessment';

interface RiskHistoryData {
  month: string;
  average_risk_score?: number;
  avg_risk_score?: number;
  assessment_count: number;
  risk_category?: string;
  predicted_risk_category?: string;
  assessment_type?: string;
}

interface RiskHistoryChartProps {
  data?: RiskHistoryData[];
  federatedSessions?: any[];
  localAssessments?: any[];
  assessmentData?: any[];
}

const RiskHistoryChart: React.FC<RiskHistoryChartProps> = ({ 
  data = [], 
  federatedSessions = [], 
  localAssessments = [],
  assessmentData = [] 
}) => {
  const [selectedType, setSelectedType] = useState<AssessmentType | 'all'>('all');
  
  // Combine federated sessions and local assessments
  const getCombinedAssessments = () => {
    const combined: any[] = [];
    
    // Add federated sessions
    federatedSessions.forEach(session => {
      combined.push({
        id: session.session_id || session.id,
        created_at: session.timestamp,
        timestamp: session.timestamp,
        risk_category: session.risk_category,
        predicted_risk_category: session.risk_category,
        assessment_type: session.assessment_type,
       // risk_score_range: session.risk_score_range,
        source: 'federated',
        risk_score: session.risk_score,
        risk_probabilities: {
          score: session.risk_score}
      });
    });
    
    // Add local assessments
    localAssessments.forEach(local => {
      // Check if we already have this session from federated data
      const existingFederated = combined.find(c => 
        Math.abs(new Date(c.created_at).getTime() - new Date(local.timestamp).getTime()) < 60000
      );
      
      if (!existingFederated) {
        combined.push({
          id: local.id,
          created_at: local.timestamp,
          timestamp: local.timestamp,
          risk_category: local.risk_category,
          predicted_risk_category: local.risk_category,
          assessment_type: local.assessment_type,
          risk_score: local.risk_score,
          source: 'local',
          risk_probabilities: {
            score: local.risk_score
          }
        });
      } else {
        // Enrich with local data
        existingFederated.risk_score = local.risk_score;
        existingFederated.source = 'combined';
        existingFederated.risk_probabilities = { score: local.risk_score };
      }
    });
    
    // Fallback to assessmentData if provided
    if (combined.length === 0 && assessmentData.length > 0) {
      return assessmentData;
    }
    
    return combined.sort((a, b) => 
      new Date(a.created_at || a.timestamp).getTime() - 
      new Date(b.created_at || b.timestamp).getTime()
    );
  };

  const allAssessments = getCombinedAssessments();
  
  // Process assessment data with appropriate time granularity based on type
  const processedData = allAssessments
    .filter(assessment => selectedType === 'all' || assessment.assessment_type === selectedType)
    .reduce((acc, assessment) => {
      const assessmentDate = new Date(assessment.created_at || assessment.timestamp);
      let timeKey: string;
      
      // Choose time granularity based on assessment type
      if (selectedType === 'daily') {
        // For daily: group by day
        timeKey = assessmentDate.toLocaleDateString('en-US', { 
          month: 'short', 
          day: 'numeric',
          year: '2-digit'
        });
      } else if (selectedType === 'weekly') {
        // For weekly: group by week - FIXED VERSION
        const assessmentDate = new Date(assessment.created_at || assessment.timestamp);
        
        // Get the start of the week (Sunday)
        const dayOfWeek = assessmentDate.getDay();
        const weekStart = new Date(assessmentDate);
        weekStart.setDate(assessmentDate.getDate() - dayOfWeek);
        weekStart.setHours(0, 0, 0, 0); // Reset time to start of day
        
        // Create a consistent week identifier
        const weekStartStr = weekStart.toISOString().split('T')[0]; // YYYY-MM-DD format
        const weekDisplay = `Week of ${weekStart.toLocaleDateString('en-US', { 
          month: 'short', 
          day: 'numeric',
          year: 'numeric'
        })}`;
        
        timeKey = weekStartStr; // Use ISO date as key for grouping
        
        if (!acc[timeKey]) {
          acc[timeKey] = {
            period: weekDisplay, // Display name
            totalScore: 0,
            count: 0,
            assessments: [],
            date: weekStart, // Use week start for sorting
            sources: new Set()
          };
        }
      
      } else {
        // For full assessments and 'all': group by month
        timeKey = assessmentDate.toLocaleDateString('en-US', { 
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
          date: new Date(assessment.created_at || assessment.timestamp),
          sources: new Set()
        };
      }
      
      // Extract risk score from assessment
      let riskScore = 0;
      
      if (assessment.risk_score) {
        riskScore = assessment.risk_score;
      } else if (assessment.risk_probabilities) {
        if (typeof assessment.risk_probabilities === 'object' && assessment.risk_probabilities.score) {
          riskScore = assessment.risk_probabilities.score;
        } else if (typeof assessment.risk_probabilities === 'number') {
          riskScore = assessment.risk_probabilities;
        }
      }
      
      // If no risk score, derive from category
      if (riskScore === 0 && (assessment.predicted_risk_category || assessment.risk_category)) {
        const categoryToScore: Record<string, number> = {
          'Minimal Risk': 1,
          'Low Risk': 2,
          'Moderate Risk': 3,
          'High Risk': 4,
          'Severe Risk': 5
        };
        riskScore = categoryToScore[assessment.predicted_risk_category || assessment.risk_category] || 2.5;
      }
      
      acc[timeKey].totalScore += riskScore;
      acc[timeKey].count += 1;
      acc[timeKey].assessments.push(assessment);
      acc[timeKey].sources.add(assessment.source || 'unknown');
      
      return acc;
    }, {} as Record<string, any>);

  // Fallback to provided data if no assessments
  let chartData: any[] = [];
  
  if (Object.keys(processedData).length > 0) {
    // Sort and limit data based on type
    const sortedData = Object.values(processedData)
      .sort((a: any, b: any) => a.date.getTime() - b.date.getTime());

    // Limit data points for better visualization
    let limitedData = sortedData;
    if (selectedType === 'daily') {
      limitedData = sortedData.slice(-14); 
    } else if (selectedType === 'weekly') {
      limitedData = sortedData.slice(-8); 
    } else {
      limitedData = sortedData.slice(-12); 
    }

    chartData = limitedData.map((item: any) => ({
      period: item.period,
      riskScore: item.count > 0 ? Number((item.totalScore / item.count).toFixed(1)) : 0,
      count: item.count,
      sources: Array.from(item.sources).join(', ')
    }));
  } else if (data.length > 0) {
    // Use provided data as fallback
    chartData = data.map(item => ({
      period: new Date(item.month).toLocaleDateString('en-US', { 
        year: 'numeric', 
        month: 'short' 
      }),
      riskScore: item.average_risk_score || item.avg_risk_score || 0,
      count: item.assessment_count || 0,
      sources: 'legacy'
    }));
  }

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white p-3 border rounded-lg shadow-lg">
          <p className="font-medium">{`Period: ${label}`}</p>
          <p className="text-blue-600">{`Risk Score: ${payload[0].value}`}</p>
          <p className="text-gray-600">{`Assessments: ${payload[0].payload.count}`}</p>
          {payload[0].payload.sources && payload[0].payload.sources !== 'legacy' && (
            <p className="text-xs text-gray-500">{`Sources: ${payload[0].payload.sources}`}</p>
          )}
        </div>
      );
    }
    return null;
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <span className="flex items-center">
            <TrendingUp className="h-5 w-5 mr-2" />
            Risk Level History
          </span>
          <div className="flex items-center text-xs text-gray-500">
            <Shield className="h-3 w-3 mr-1" />
            Federated Learning
          </div>
        </CardTitle>
        <CardDescription>
          Your mental health risk trends over time
          {selectedType !== 'all' && (
            <span className="ml-2 text-sm font-medium">
              ({ASSESSMENT_TYPES.find(t => t.id === selectedType)?.title})
            </span>
          )}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {/* Privacy Notice */}
        <div className="flex items-center p-2 bg-blue-50 rounded-md border border-blue-200 mb-4">
          <Info className="h-4 w-4 text-blue-600 mr-2 flex-shrink-0" />
          <div className="text-xs text-blue-800">
            <span className="font-medium">Privacy Protected:</span> Chart data combines federated metadata with your local browser storage. Raw responses never stored centrally.
          </div>
        </div>
        
        <div className="flex flex-wrap gap-2 mb-4">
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

        {chartData.length > 0 ? (
          <div className="space-y-4">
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
                <YAxis domain={[0, 'dataMax + 1']} tickCount={6} />
                <Tooltip content={<CustomTooltip />} />
                <Line 
                  type="monotone" 
                  dataKey="riskScore" 
                  stroke="#3b82f6" 
                  strokeWidth={2}
                  dot={{ fill: '#3b82f6' }}
                />
              </LineChart>
            </ResponsiveContainer>
            
            {/* Data Source Indicator */}
            <div className="flex justify-between items-center text-xs text-gray-500 pt-2 border-t">
              <div className="flex items-center space-x-4">
                <div className="flex items-center">
                  <Shield className="h-3 w-3 mr-1 text-blue-500" />
                  Federated: {federatedSessions.length}
                </div>
                <div className="flex items-center">
                  <Database className="h-3 w-3 mr-1 text-green-500" />
                  Local: {localAssessments.length}
                </div>
              </div>
              <div>
                Total Points: {chartData.length}
              </div>
            </div>
          </div>
        ) : (
          <div className="text-center py-8 text-gray-500">
            <div className="flex justify-center mb-4">
              <div className="relative">
                <TrendingUp className="h-12 w-12 text-gray-300" />
                <Shield className="h-5 w-5 text-blue-500 absolute -top-1 -right-1" />
              </div>
            </div>
            <p className="font-medium mb-2">No risk history data available yet</p>
            <p className="text-sm mb-2">
              {selectedType === 'all' 
                ? 'Complete more assessments to see trends'
                : selectedType === 'daily'
                ? 'Complete daily check-ins to see daily trends'
                : selectedType === 'weekly'
                ? 'Complete weekly reviews to see weekly trends'
                : 'Complete more full assessments to see monthly trends'
              }
            </p>
            <p className="text-xs text-gray-400">
              Powered by federated learning for privacy-protected analytics
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default RiskHistoryChart;