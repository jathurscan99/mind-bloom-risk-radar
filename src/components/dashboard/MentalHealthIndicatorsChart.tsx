import React from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export interface MentalHealthDataPoint {
  timestamp: string;
  date: string;
  Anxiety: number;
  Bipolar: number;
  Depression: number;
  Normal: number;
  'Personality disorder': number;
  Stress: number;
  Suicidal: number;
}

interface MentalHealthIndicatorsChartProps {
  data: MentalHealthDataPoint[];
}

const INDICATOR_COLORS = {
  Anxiety: '#ef4444',      // red-500
  Bipolar: '#f97316',      // orange-500
  Depression: '#8b5cf6',   // violet-500
  Normal: '#22c55e',       // green-500
  'Personality disorder': '#ec4899', // pink-500
  Stress: '#f59e0b',       // amber-500
  Suicidal: '#dc2626',     // red-600
};

export const MentalHealthIndicatorsChart: React.FC<MentalHealthIndicatorsChartProps> = ({ data }) => {
  if (!data.length) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Mental Health Indicators</CardTitle>
          <CardDescription>
            Track mental health patterns from chat interactions over time
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center h-[300px] text-muted-foreground">
            Start chatting to see your mental health indicators trend
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Mental Health Indicators</CardTitle>
        <CardDescription>
          AI-powered analysis from your chat interactions ({data.length} data points)
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={400}>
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
                name
              ]}
              labelFormatter={(label) => `Date: ${label}`}
              contentStyle={{
                backgroundColor: 'hsl(var(--background))',
                border: '1px solid hsl(var(--border))',
                borderRadius: '6px'
              }}
            />
            <Legend />
            
            {Object.entries(INDICATOR_COLORS).map(([indicator, color]) => (
              <Line
                key={indicator}
                type="monotone"
                dataKey={indicator}
                stroke={color}
                strokeWidth={2}
                dot={{ fill: color, strokeWidth: 2, r: 4 }}
                activeDot={{ r: 6, stroke: color, strokeWidth: 2 }}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
};