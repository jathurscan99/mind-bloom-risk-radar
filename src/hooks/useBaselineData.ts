import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import type { BaselineData } from '@/types/assessment';
import type { Database } from '@/integrations/supabase/types';

export const useBaselineData = (userId: string | undefined) => {
  const [baselineData, setBaselineData] = useState<BaselineData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!userId) return;

    const fetchBaselineData = async () => {
      try {

        const { data, error } = await supabase
          .from('federated_sessions')
          .select('id, created_at, risk_category, model_used, confidence_level')
          .order('created_at', { ascending: false })
          .limit(1);

        if (error) {
          console.error('Error fetching baseline data:', error);
          return;
        }

        if (data && data.length > 0) {
          const localBaseline = localStorage.getItem('baselineData');
          if (localBaseline) {
            setBaselineData(JSON.parse(localBaseline) as BaselineData);
          }
        }
      } catch (error) {
        console.error('Error fetching baseline data:', error);
      } finally {
        setLoading(false);
      }
    };


    fetchBaselineData();
  }, [userId]);

  const getDefaultBaselineData = (): BaselineData => ({
    Mental_Health_History: 'No' as Database['public']['Enums']['yes_no_maybe_type'],
    family_history: 'No' as Database['public']['Enums']['yes_no_type'],
    mental_health_interview: 'No' as Database['public']['Enums']['yes_no_maybe_type'],
    care_options: 'Yes' as Database['public']['Enums']['yes_no_maybe_type'],
    treatment: 'No' as Database['public']['Enums']['yes_no_type'],
    self_employed: 'No' as Database['public']['Enums']['yes_no_type']
  });

  return {
    baselineData: baselineData || getDefaultBaselineData(),
    hasBaselineData: !!baselineData,
    loading
  };
};