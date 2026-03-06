import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';


export interface CommunityMentalHealthDataPoint {
  date: string;
  timestamp: string;
  anxiety: number;
  bipolar: number;
  depression: number;
  normal: number;
  'personality disorder': number;
  stress: number;
  suicidal: number;
  interaction_count: number;
}

export interface CommunityStats {
  totalUsers: number;
  activeUsers: number; 
  dataPoints: number;
  lastUpdated: string;
}

export const useCommunityMentalHealthData = (communityName: string) => {
  const [data, setData] = useState<CommunityMentalHealthDataPoint[]>([]);
  const [stats, setStats] = useState<CommunityStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchCommunityData = async () => {
      if (!communityName) {
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError(null);

        const { data: communityMentalHealthData, error: dataError } = await supabase
          .from('community_mental_health_data')
          .select('*')
          .eq('community', communityName)
          .gte('timestamp', new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString()) // Last 14 days
          .order('timestamp', { ascending: true });

        if (dataError) throw dataError;

        if (!communityMentalHealthData || communityMentalHealthData.length === 0) {
          setData([]);
          setStats({
            totalUsers: 0,
            activeUsers: 0,
            dataPoints: 0,
            lastUpdated: new Date().toISOString()
          });
          setLoading(false);
          return;
        }
        
        // Group data by date and calculate averages
        const dailyData = new Map<string, {
          timestamp: string;
          indicators: {
            anxiety: number[];
            bipolar: number[];
            depression: number[];
            normal: number[];
            personality_disorder: number[];
            stress: number[];
            suicidal: number[];
          };
          count: number;
        }>();

        communityMentalHealthData.forEach(record => {
          const date = new Date(record.timestamp);
          const hourKey = new Date(record.timestamp).toLocaleString('en-US', {
            month: 'short',
            day: 'numeric',
            hour: '2-digit'
          });

          const dateKey = date.toLocaleDateString('en-US', { 
            month: 'short', 
            day: 'numeric'
          });

          if (!dailyData.has(dateKey)) {
            dailyData.set(dateKey, {
              timestamp: record.timestamp,
              indicators: {
                anxiety: [],
                bipolar: [],
                depression: [],
                normal: [],
                personality_disorder: [],
                stress: [],
                suicidal: []
              },
              count: 0
            });
          }

          const dayData = dailyData.get(dateKey)!;
          dayData.indicators.anxiety.push(record.anxiety);
          dayData.indicators.bipolar.push(record.bipolar);
          dayData.indicators.depression.push(record.depression);
          dayData.indicators.normal.push(record.normal);
          dayData.indicators.personality_disorder.push(record.personality_disorder);
          dayData.indicators.stress.push(record.stress);
          dayData.indicators.suicidal.push(record.suicidal);
          dayData.count++;
        });

        // Calculate averages for each day
        const processedData: CommunityMentalHealthDataPoint[] = Array.from(dailyData.entries()).map(([date, dayData]) => {
          const calculateAverage = (values: number[]) => 
            values.reduce((sum, val) => sum + val, 0) / values.length;

          return {
            date,
            timestamp: dayData.timestamp,
            anxiety: calculateAverage(dayData.indicators.anxiety),
            bipolar: calculateAverage(dayData.indicators.bipolar),
            depression: calculateAverage(dayData.indicators.depression),
            normal: calculateAverage(dayData.indicators.normal),
            'personality disorder': calculateAverage(dayData.indicators.personality_disorder),
            stress: calculateAverage(dayData.indicators.stress),
            suicidal: calculateAverage(dayData.indicators.suicidal),
            interaction_count: dayData.count
          };
        }).sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());

        // Get community stats
        const { data: communityUsers, error: usersError } = await supabase
          .from('profiles')
          .select('id, updated_at')
          .eq('community', communityName);

        if (usersError) {
          console.error('Error fetching community users:', usersError);
        }

        const totalUsers = communityUsers?.length || 0;
        const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
        
        // Count users who have contributed data in the last 7 days
        const { count: activeUsersCount, error: activeUsersError } = await supabase
          .from('community_mental_health_data')
          .select('*', { count: 'exact', head: true })
          .eq('community', communityName)
          .gte('timestamp', sevenDaysAgo.toISOString());

        if (activeUsersError) {
          console.error('Error counting active users:', activeUsersError);
        }

        setStats({
          totalUsers,
          activeUsers: activeUsersCount || 0,
          dataPoints: communityMentalHealthData.length,
          lastUpdated: new Date().toISOString()
        });

        setData(processedData);

      } catch (err) {
        console.error('Error fetching community mental health data:', err);
        setError(err instanceof Error ? err.message : 'Failed to load community data');
      } finally {
        setLoading(false);
      }
    };

    fetchCommunityData();
  }, [communityName]);

  // Refresh data manually
  const refreshData = () => {
    if (communityName) {
      setLoading(true);
      setError(null);
    
      const timer = setTimeout(() => {
        window.location.reload(); 
      }, 100);
      return () => clearTimeout(timer);
    }
  };

  // Get trend analysis for the community
  const getTrendAnalysis = () => {
    if (data.length < 7) return null;

    const recent = data.slice(-3); // Last 3 days
    const previous = data.slice(-7, -3); // Previous 4 days

    if (previous.length === 0) return null;

    const calculateAverage = (dataset: CommunityMentalHealthDataPoint[], key: keyof CommunityMentalHealthDataPoint) => {
      return dataset.reduce((sum, d) => sum + (d[key] as number), 0) / dataset.length;
    };

    return {
      anxiety: calculateAverage(recent, 'anxiety') - calculateAverage(previous, 'anxiety'),
      depression: calculateAverage(recent, 'depression') - calculateAverage(previous, 'depression'),
      stress: calculateAverage(recent, 'stress') - calculateAverage(previous, 'stress'),
      normal: calculateAverage(recent, 'normal') - calculateAverage(previous, 'normal'),
      engagement: calculateAverage(recent, 'interaction_count') - calculateAverage(previous, 'interaction_count')
    };
  };

  return { 
    data, 
    stats,
    loading, 
    error, 
    refreshData,
    getTrendAnalysis
  };
};