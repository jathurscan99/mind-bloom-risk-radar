import { useState, useEffect, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Prediction } from '@/hooks/useMentalHealthClassifier';
import { MentalHealthDataPoint } from '@/components/dashboard/MentalHealthIndicatorsChart';

const STORAGE_KEY = 'mental_health_indicators';
const PENDING_SEND_KEY = 'mental_health_pending_send'; 
const BATCH_WINDOW_MS = 10 *30* 1000; 

export const useMentalHealthData = (
  communityName: string,
  userSegment?: { department?: string; jobRole?: string }
) => {
  const [data, setData] = useState<MentalHealthDataPoint[]>([]);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);
  const retryIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Load from localStorage on mount
  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      try {
        const parsedData = JSON.parse(stored);
        setData(parsedData);
      } catch (error) {
        console.error('Error loading mental health data:', error);
      }
    }
  }, []);

  // Save to localStorage when data changes
  useEffect(() => {
    if (data.length > 0) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    }
  }, [data]);

  // 🔥 NEW: Retry failed batch sends
  const retryPendingSend = async () => {
    const pending = localStorage.getItem(PENDING_SEND_KEY);
    if (!pending) return;

    try {
      const batch: MentalHealthDataPoint[] = JSON.parse(pending);
      await sendBatchToCommunity(batch);
      console.log('Attempting to send batch to community:', {
        communityName,
        batchLength: batch.length,
        userSegment,
        firstItem: batch[0]
      });
      // If successful, clear pending
      localStorage.removeItem(PENDING_SEND_KEY);
    } catch (err) {
      // Keep in pending — will retry again
      console.warn('Retry failed, will try again later');
    }
  };

  // 🔥 Start retry loop (every 30s)
  useEffect(() => {
    retryIntervalRef.current = setInterval(retryPendingSend, 30_000);
    return () => {
      if (retryIntervalRef.current) clearInterval(retryIntervalRef.current);
    };
  }, [communityName, userSegment?.department, userSegment?.jobRole]);

  // 🔥 Send batch of predictions as ONE aggregated record
  const sendBatchToCommunity = async (batch: MentalHealthDataPoint[]) => {
    if (batch.length === 0 || !communityName) return;

    const avg = batch.reduce(
      (acc, p) => ({
        Anxiety: acc.Anxiety + p.Anxiety,
        Bipolar: acc.Bipolar + p.Bipolar,
        Depression: acc.Depression + p.Depression,
        Normal: acc.Normal + p.Normal,
        'Personality disorder': acc['Personality disorder'] + p['Personality disorder'],
        Stress: acc.Stress + p.Stress,
        Suicidal: acc.Suicidal + p.Suicidal,
      }),
      {
        Anxiety: 0,
        Bipolar: 0,
        Depression: 0,
        Normal: 0,
        'Personality disorder': 0,
        Stress: 0,
        Suicidal: 0,
      }
    );

    const count = batch.length;
    const timestamp = batch[batch.length - 1].timestamp;

    const payload = {
      community: communityName,
      department: userSegment?.department || null,
      job_role: userSegment?.jobRole || null,
      timestamp,
      anxiety: avg.Anxiety / count,
      bipolar: avg.Bipolar / count,
      depression: avg.Depression / count,
      normal: avg.Normal / count,
      personality_disorder: avg['Personality disorder'] / count,
      stress: avg.Stress / count,
      suicidal: avg.Suicidal / count,
      interaction_count: count,
    };

    try {
      const { error } = await supabase
        .from('community_mental_health_data')
        .insert(payload);

      if (error) throw error;
      console.log('Hourly batch sent to community:', payload);
    } catch (err) {
      console.error(' Failed to send hourly batch:', err);
      localStorage.setItem(PENDING_SEND_KEY, JSON.stringify(batch));
      throw err; // so caller knows it failed
    }
  };

  // Schedule next batch send
  const scheduleNextSend = () => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);

    timeoutRef.current = setTimeout(async () => {
      const currentData = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
      if (currentData.length > 0) {
        try {
          await sendBatchToCommunity(currentData);
          // Clear local data after SUCCESSFUL send
          //localStorage.removeItem(STORAGE_KEY);
          setData([]);
        } catch (err) {
          //  Failed — data remains in localStorage for next cycle
          // (and also saved in PENDING_SEND_KEY for retries)
          console.warn('Batch send failed, will retry in next cycle or via retry loop');
        }
      }
      // Schedule next hour
      scheduleNextSend();
    }, BATCH_WINDOW_MS);
  };

  // Start the hourly cycle on mount
  useEffect(() => {
    scheduleNextSend();
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      if (retryIntervalRef.current) clearInterval(retryIntervalRef.current);
    };
  }, [communityName, userSegment?.department, userSegment?.jobRole]);

  const addDataPoint = (predictions: Prediction[]) => {
    const now = new Date();
    const timestamp = now.toISOString();
    const date = now.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });

    const indicators = {
      Anxiety: 0,
      Bipolar: 0,
      Depression: 0,
      Normal: 0,
      'Personality disorder': 0,
      Stress: 0,
      Suicidal: 0,
    };

    predictions.forEach(pred => {
      if (pred.label in indicators) {
        indicators[pred.label as keyof typeof indicators] = pred.probability;
      }
    });

    const newDataPoint: MentalHealthDataPoint = {
      timestamp,
      date,
      ...indicators,
    };

    setData(prev => {
      const updated = [...prev, newDataPoint].slice(-50);
      return updated;
    });
  };

  const clearData = () => {
    setData([]);
    localStorage.removeItem(STORAGE_KEY);
    //localStorage.removeItem(PENDING_SEND_KEY); 
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      scheduleNextSend();
    }
  };

  return {
    data,
    addDataPoint,
    clearData,
  };
};